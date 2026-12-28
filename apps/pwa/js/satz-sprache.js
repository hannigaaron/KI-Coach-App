/**
 * Trainingssätze und Planänderungen aus dem Gespräch.
 *
 * Gelesen wird der Satz in `packages/core/src/satzsprache.ts`, hier wird er
 * ausgeführt, für den Regelweg und für die KI auf demselben Weg.
 *
 * Drei Regeln:
 *
 * - Was gemacht wurde, steht danach im selben Protokoll wie ein Training aus
 *   dem Trainingsmodus: Kurve, Muskelkarte und Steigerung lesen dort.
 * - Fehlt eine Zahl, wird sie nicht geraten. Der Satz steht mit `offen` im
 *   Protokoll, zählt für den Muskel und noch nicht für die Kurve, und die
 *   Antwort fragt danach.
 * - "Heute stattdessen" ändert nur heute. Der Plan ändert sich nur, wenn der
 *   Satz eine Änderung am Plan ist.
 *
 * Fasst weder `document` noch `window` an.
 */
import { bestesGewicht, foldUmlauts, planNachrechnen, positionFuer, tagWort, uebungErlaubt } from "@daevo/core";
import { NICHT_GESPEICHERT } from "@daevo/coach";
import { store, todayIso } from "./storage.js";
import { laufendesTraining, uebungZuName } from "./assistant.js";
import { UEBUNGEN } from "./uebungen-daten.js";
import { STANDARD_WUNSCH, gespeicherterPlan, uebungEntfernen, uebungHinzufuegen, uebungParameterSetzen, uebungTauschen } from "./plaene.js";
import { FREI_TITEL, letztesMal, uebungHinzu } from "./training.js";
import { aktiverPlan, bestellteEinheit, naechsteEinheit, planEinheitFuer } from "./vorhaben.js";
import { masseVon, satzText, standardIst, standardMasse } from "./masse.js";

const nachId = new Map(UEBUNGEN.map((u) => [u.id, u]));
const falte = (s) => foldUmlauts(String(s ?? "").toLowerCase()).replace(/[^a-z0-9]+/g, " ").trim();
const komma = (n) => String(Math.round(Number(n) * 100) / 100).replace(".", ",");
const logLesen = () => (Array.isArray(store.getSettings().trainingslog) ? store.getSettings().trainingslog : []);
const wunschLesen = () => store.getSettings().plan?.wunsch ?? STANDARD_WUNSCH;
const nameVon = (id) => nachId.get(id)?.name ?? id;
const ids = (liste) => liste.map((x) => x.id);

/* Was zuletzt geschrieben wurde: für "rückgängig" und für die nachgereichte Zahl. */
let rueckweg = null;
let offen = null;
let zuletzt = null;
export function satzGedaechtnisLeeren() { rueckweg = null; offen = null; zuletzt = null; }

/** Der Stand vor der Änderung. Nur für das nächste "rückgängig", danach gilt er nicht mehr. */
function merken(tag, text) {
  const s = store.getSettings();
  const vorher = { trainingslog: s.trainingslog, plan: s.plan, planKurz: s.planKurz, heuteTraining: s.heuteTraining, heuteVerlauf: s.heuteVerlauf, trainingDauer: s.trainingDauer };
  const trainings = tag ? structuredClone(store.getDay(tag).trainings || []) : null;
  rueckweg = {
    text,
    undo: () => {
      const neu = { ...store.getSettings() };
      for (const [k, v] of Object.entries(vorher)) if (v === undefined) delete neu[k]; else neu[k] = v;
      store.setSettings(neu);
      if (trainings) store.setDay(tag, { ...store.getDay(tag), trainings });
    },
  };
}

const wortPasst = (w, n) => n === w || (Math.min(w.length, n.length) >= 4 && (n.startsWith(w) || w.startsWith(n)) && Math.abs(n.length - w.length) <= 4) || (w.length >= 5 && n.includes(w));
const KLEIN = new Set(["am", "an", "mit", "der", "die", "das", "den", "dem", "im", "auf", "und", "beim", "bei"]);
const stamm = (w) => w.replace(/(en|n|s|e)$/, "");
/** Alle gesagten Wörter stehen im Namen. `genau`: als eigenes Wort, "Bankdrücken" also nicht in "Schrägbankdrücken". */
const alleWorte = (gesagt, name, genau = true) => {
  const n = falte(name).split(" ");
  const w = falte(gesagt).split(" ").filter((x) => x.length > 1 && !KLEIN.has(x));
  return w.length > 0 && w.every((x) => n.some((y) => stamm(x) === stamm(y) || (/^kabel/.test(x) && /^kabel/.test(y)) || (!genau && wortPasst(x, y))));
};

/**
 * Welche Übung gemeint ist. Zuerst die aus der Einheit, dann die, die er
 * zuletzt gemacht hat, erst dann die Datenbank: wer "Rudern" sagt und Rudern
 * am Kabel im Plan hat, meint dieses.
 */
export function gemeinteUebung(gesagt, positionen = [], log = [], vomPlan = false) {
  const direkt = uebungZuName(gesagt, wunschLesen());
  const imPlan = positionen.find((p) => p.id === direkt?.id) ?? positionen.find((p) => falte(p.name) === falte(gesagt));
  if (imPlan) return { id: imPlan.id, name: imPlan.name };
  // Ist ausdrücklich vom Plan die Rede, reicht der Wortteil: "nimm Bankdrücken
  // raus" meint das Schrägbankdrücken, wenn es das einzige ist. Beim Eintragen
  // nicht, 80 kg flach sind keine 80 kg schräg.
  for (const genau of vomPlan ? [true, false] : [true]) {
    const aehnlich = positionen.filter((p) => alleWorte(gesagt, p.name, genau));
    if (aehnlich.length === 1) return { id: aehnlich[0].id, name: aehnlich[0].name };
  }
  const genau = direkt && [direkt.name, direkt.nameEn, ...(direkt.alias ?? [])].some((n) => falte(n) === falte(gesagt));
  if (!genau) {
    const frueher = [...log].sort((a, b) => String(b.datum).localeCompare(String(a.datum))).find((e) => nachId.has(e.uebung) && alleWorte(gesagt, nameVon(e.uebung)));
    if (frueher) return { id: frueher.uebung, name: nameVon(frueher.uebung) };
  }
  return direkt ? { id: direkt.id, name: direkt.name } : null;
}

/** Nennt der Satz eine Einheit des Plans beim Namen, "Push" oder "Oberkörper 2"? */
function einheitImSatz(einheiten, satz) {
  const s = ` ${falte(satz)} `;
  const voll = einheiten.filter((e) => s.includes(` ${falte(e.titel)} `));
  if (voll.length) return voll;
  const wort = einheiten.filter((e) => { const w = falte(e.titel).split(" ")[0]; return w.length >= 4 && w !== "training" && s.split(" ").some((x) => x.startsWith(w)); });
  return wort;
}

/** Die Einheit, auf die sich der Satz bezieht: genannt, sonst die mit den meisten genannten Übungen, sonst die von diesem Tag. */
function einheitDesTages(auftrag, tag) {
  const s = store.getSettings();
  const bestellt = bestellteEinheit(s, tag)?.einheit ?? null;
  const plan = aktiverPlan(s, tag);
  const dran = bestellt ?? planEinheitFuer(s, store.getProfile(), tag, todayIso())
    ?? plan?.einheiten?.[naechsteEinheit(plan, logLesen().filter((e) => e.datum < tag))] ?? null;
  const alle = [...(dran ? [dran] : []), ...(plan?.einheiten ?? []).filter((e) => e !== dran)];
  const genannt = einheitImSatz(alle, auftrag.satz ?? "");
  if (genannt.length === 1) return genannt[0];
  const treffer = (e) => [...auftrag.uebungen.map((u) => u.name), ...auftrag.weggelassen].filter((n) => {
    const u = gemeinteUebung(n, e.positionen, [], Boolean(auftrag.plan));
    return u && e.positionen.some((p) => p.id === u.id);
  }).length;
  let beste = dran, wert = dran ? treffer(dran) : 0;
  // Eine einzelne Übung, die zufällig in einer anderen Einheit steht, macht das
  // Training nicht zu dieser Einheit. Sonst rückte der Plan an der falschen Stelle weiter.
  for (const e of alle) { const n = treffer(e); if (n > wert && (auftrag.plan || n >= 2)) { beste = e; wert = n; } }
  return beste;
}

/** Ein Satz fürs Protokoll. Fehlt Gewicht oder Zahl, steht das Gesagte in `offen` und der Satz zählt noch nicht für die Kurve. */
function satzBauen(id, a, einheit, rir) {
  const koerper = nachId.get(id)?.equipment === "bodyweight";
  if (einheit) return { kg: a.kg ?? 0, wdh: 0, rir: null, menge: a.menge };
  const kg = a.kg ?? (koerper ? 0 : undefined);
  if (kg !== undefined && a.wdh) return { kg, wdh: a.wdh, rir: rir ?? null };
  return { kg: 0, wdh: 0, rir: null, offen: { ...(kg !== undefined && !(koerper && a.kg === undefined) ? { kg } : {}), ...(a.wdh ? { wdh: a.wdh } : {}) } };
}

const satzFehlt = (e) => e.saetze.some((x) => x.offen);

/** "3 x 8 mit 80 kg", oder jeder Satz einzeln, wenn sie verschieden sind. */
function saetzeText(e) {
  const n = e.saetze.length;
  const anzahl = `${n} ${n === 1 ? "Satz" : "Sätze"}`;
  if (satzFehlt(e)) {
    const o = e.saetze[0].offen ?? {};
    return `${anzahl}${o.wdh ? ` mit ${o.wdh} Wiederholungen` : ""}${o.kg !== undefined ? ` mit ${komma(o.kg)} kg` : ""}`;
  }
  const m = masseVon(e);
  if (!standardIst(m)) {
    const t = e.saetze.map((x) => satzText(x, m));
    return new Set(t).size === 1 ? `${n} x ${t[0]}` : t.join(", ");
  }
  const kgs = new Set(e.saetze.map((x) => x.kg)), w = new Set(e.saetze.map((x) => x.wdh));
  const last = (kg) => (kg > 0 ? `${komma(kg)} kg` : "Körpergewicht");
  if (kgs.size === 1 && w.size === 1) return `${n} x ${e.saetze[0].wdh}, ${last(e.saetze[0].kg)}`;
  if (kgs.size === 1) return `${e.saetze.map((x) => x.wdh).join(", ")} mit ${last(e.saetze[0].kg)}`;
  const gruppen = [];
  for (const x of e.saetze) {
    const g = gruppen[gruppen.length - 1];
    if (g && g.kg === x.kg && g.wdh === x.wdh) g.n++; else gruppen.push({ kg: x.kg, wdh: x.wdh, n: 1 });
  }
  return gruppen.map((g) => `${g.n} x ${g.wdh} mit ${last(g.kg)}`).join(", ");
}

const minutenAus = (eintraege) => planNachrechnen({ wunsch: wunschLesen(), einheiten: [{ titel: "", fokus: "", dauerMin: 0, positionen: eintraege.map((e) => {
  const u = nachId.get(e.uebung);
  const p = u ? positionFuer(u, wunschLesen()) : { id: e.uebung, name: e.uebung, wdh: "10", pauseSek: 90, reserve: 2 };
  return { ...p, saetze: e.saetze.length };
}) }] }, UEBUNGEN).einheiten[0].dauerMin;

/**
 * Hält den Eintrag im Tag zum Protokoll aktuell. Es gibt nur einen je Tag aus
 * dem Gespräch: wer nach jeder Übung etwas sagt, hat ein Training gemacht und
 * nicht sechs. Hat er schon ein Krafttraining eingetragen, bleibt dieses.
 */
function tagNachziehen(tag, titel, minutenGesagt) {
  const tagDaten = store.getDay(tag);
  const trainings = tagDaten.trainings || [];
  const eigener = trainings.find((t) => t.ausChat);
  if (!eigener && trainings.some((t) => t.type === "strength")) return "";
  const eintraege = logLesen().filter((e) => e.datum === tag);
  if (!eintraege.length) { store.setDay(tag, { ...tagDaten, trainings: trainings.filter((t) => t !== eigener) }); return ""; }
  const minuten = minutenGesagt ?? (eigener?.gesagt ? eigener.minutes : minutenAus(eintraege));
  const jetzt = new Date();
  const start = new Date(jetzt.getTime() - minuten * 60000);
  const at = eigener?.at ?? (tag !== todayIso() ? "12:00" : (start.getDate() === jetzt.getDate() ? start : jetzt).toTimeString().slice(0, 5));
  const neu = { id: eigener?.id ?? `chat-${tag}`, type: "strength", minutes: minuten, at, note: titel, ausChat: true, ...(minutenGesagt || eigener?.gesagt ? { gesagt: true } : {}) };
  store.setDay(tag, { ...tagDaten, trainings: [...trainings.filter((t) => t !== eigener), neu] });
  store.setSettings({ ...store.getSettings(), trainingDauer: { ...(store.getSettings().trainingDauer ?? {}), [`${tag}|${titel}`]: minuten } });
  return minutenGesagt ? `Als Krafttraining mit ${minuten} Minuten im Tag.` : `Als Krafttraining im Tag, nach Sätzen gerechnet rund ${minuten} Minuten.`;
}

function frageNach(eintraege) {
  const ohne = eintraege.filter(satzFehlt);
  if (!ohne.length) return "";
  const brauchtKg = (e) => e.saetze.some((x) => x.offen && x.offen.kg === undefined && nachId.get(e.uebung)?.equipment !== "bodyweight");
  const brauchtWdh = (e) => e.saetze.some((x) => x.offen && !x.offen.wdh);
  const log = logLesen();
  const letzte = ohne.some((e) => letztesMal(log, e.uebung, e.datum));
  const wieLetztes = letzte ? " „Wie letztes Mal“ geht auch." : "";
  if (ohne.length === 1) {
    const e = ohne[0], kg = brauchtKg(e), w = brauchtWdh(e);
    return `${kg && w ? "Wie viele Wiederholungen und wie viel Gewicht" : kg ? "Mit wie viel Gewicht" : "Wie viele Wiederholungen"} bei ${nameVon(e.uebung)}?${wieLetztes}`;
  }
  return `Zahlen fehlen noch bei ${ohne.length > 3 ? `${ohne.length} Übungen` : ohne.map((e) => nameVon(e.uebung)).join(", ").replace(/, ([^,]+)$/, " und $1")}. Sag zum Beispiel: ${nameVon(ohne[0].uebung)} 3x8 mit 60 kg.${wieLetztes}`;
}

/** Füllt einen Eintrag mit den Werten vom letzten Mal, Satz für Satz. */
function wieLetztesMal(e, log) {
  const l = letztesMal(log, e.uebung, e.datum);
  if (!l) return e;
  const gut = l.saetze.filter((x) => !x.offen);
  if (!gut.length) return e;
  return { ...e, ...(l.masse ? { masse: l.masse } : {}), saetze: e.saetze.map((x, i) => (x.offen ? { ...gut[Math.min(i, gut.length - 1)], ...(x.offen.wdh ? { wdh: x.offen.wdh } : {}), ...(x.offen.kg !== undefined ? { kg: x.offen.kg } : {}) } : x)) };
}

function protokollieren(a) {
  const tag = /^\d{4}-\d{2}-\d{2}$/.test(String(a.tag || "")) ? a.tag : todayIso();
  if (tag > todayIso()) return `${NICHT_GESPEICHERT} Das liegt in der Zukunft. Sag es mir nach dem Training.`;
  const log = logLesen();
  const einheit = einheitDesTages(a, tag);
  // Nur gesagt, was fehlte: ob er den Rest gemacht hat, steht nicht im Satz.
  if (!a.uebungen.length && a.weggelassen.length && !a.plan) {
    return `${NICHT_GESPEICHERT} Hast du den Rest der Einheit gemacht, sag: alles aus dem Plan gemacht außer ${a.weggelassen.join(" und ")}.`;
  }
  // "Push komplett gemacht", und im Plan gibt es kein Push.
  const partie = /\b(push|pull|beine|oberkoerper|unterkoerper|ganzkoerper)\b/.exec(falte(a.satz))?.[1];
  if (a.plan === "ganz" && partie && !falte(einheit?.titel).includes(partie.slice(0, 4))) {
    const titel = (aktiverPlan(store.getSettings(), tag)?.einheiten ?? []).map((e) => e.titel);
    return titel.length ? `${NICHT_GESPEICHERT} So eine Einheit steht nicht in deinem Plan. Drin sind: ${titel.join(", ")}.` : null;
  }
  const positionen = einheit?.positionen ?? [];
  if (a.plan === "ganz" && !positionen.length) {
    return a.uebungen.length || a.weggelassen.length ? null : `${NICHT_GESPEICHERT} Du hast noch keinen Trainingsplan. Sag mir die Übungen, zum Beispiel: Bankdrücken 3x8 80 kg.`;
  }
  const finde = (n) => gemeinteUebung(n, positionen, log, Boolean(a.plan));
  const weg = a.weggelassen.map((n) => gemeinteUebung(n, positionen, log, true)).filter(Boolean);
  // "Alles außer Kniebeugen", und Kniebeugen stehen nicht im Plan: dann ist
  // eine andere Übung gemeint, und still alles einzutragen wäre falsch.
  const fremd = a.plan === "ganz" ? weg.find((w) => !positionen.some((p) => p.id === w.id)) : null;
  if (fremd) return `${NICHT_GESPEICHERT} ${fremd.name} steht nicht in ${einheit.titel}. Welche hast du ausgelassen? Drin sind: ${positionen.map((p) => p.name).join(", ")}.`;
  const unbekannt = [];
  let gemacht = [];
  for (const u of a.uebungen) {
    const x = finde(u.name);
    if (x) gemacht.push({ ...u, ...x }); else unbekannt.push(u.name);
  }
  const leer = (p) => ({ id: p.id, name: p.name, saetze: [] });
  if (a.plan === "ganz") gemacht = [...positionen.filter((p) => !weg.some((w) => w.id === p.id) && !gemacht.some((g) => g.id === p.id)).map(leer), ...gemacht];
  else if (a.erste) gemacht = [...positionen.slice(0, a.erste).filter((p) => !gemacht.some((g) => g.id === p.id)).map(leer), ...gemacht];

  // Ohne Satzzahl gilt die aus dem Plan. Steht die Übung dort nicht, wird gefragt.
  const ohneAnzahl = [];
  const neu = [];
  for (const g of gemacht) {
    const n = g.saetze.length || g.anzahl || positionen.find((p) => p.id === g.id)?.saetze || (a.letztesMal ? letztesMal(log, g.id, tag)?.saetze.length : 0);
    if (!n) { ohneAnzahl.push(g.name); continue; }
    const roh = Array.from({ length: Math.max(n, g.saetze.length) }, (_, i) => g.saetze[i] ?? (g.saetze.length ? g.saetze[g.saetze.length - 1] : {}));
    // Eine Haltezeit ohne Angabe bleibt offen wie ein fehlendes Gewicht.
    const masse = g.einheit ? { last: roh.some((x) => x.kg) ? "kg" : "ohne", menge: g.einheit } : null;
    let e = { datum: tag, uebung: g.id, ...(masse ? { masse } : {}), saetze: roh.map((x) => satzBauen(g.id, x, g.einheit, g.rir)) };
    if (!masse && satzFehlt(e)) {
      const std = standardMasse(nachId.get(g.id), positionen.find((p) => p.id === g.id), g.name);
      if (std.menge !== "wdh") e = { ...e, masse: std };
    }
    if (a.letztesMal) e = wieLetztesMal(e, log);
    neu.push(e);
  }
  if (!neu.length) {
    if (ohneAnzahl.length) return `${NICHT_GESPEICHERT} Wie viele Sätze ${ohneAnzahl.join(" und ")}, und mit welchem Gewicht? Zum Beispiel: ${ohneAnzahl[0]} 3x10 mit 20 kg.`;
    return null;
  }

  // Läuft das Training gerade im Trainingsmodus, gehört der Satz dorthin.
  // Sonst stünde er zweimal da, sobald jemand auf Beenden tippt.
  const entwurf = store.getSettings().trainingEntwurf;
  if (entwurf && entwurf.datum === tag && tag === todayIso()) return insLaufende(neu, log);

  const bezug = einheit && (a.plan || neu.some((e) => ids(positionen).includes(e.uebung)) || weg.some((w) => ids(positionen).includes(w.id)));
  const letzterTitel = [...log].reverse().find((e) => e.datum === tag)?.einheit;
  const titel = bezug ? einheit.titel : letzterTitel ?? FREI_TITEL;

  if (store.getSettings().anderesGym === tag) for (const e of neu) e.anderesGym = true;
  merken(tag, "Das Training steht wieder so wie vorher.");
  let naechster = [...log];
  const doppelt = [];
  const geschrieben = [];
  for (const e of neu) {
    const i = naechster.findIndex((x) => x.datum === tag && x.uebung === e.uebung);
    const alt = naechster[i];
    if (!alt) { const f = { ...e, einheit: titel }; naechster.push(f); geschrieben.push(f); continue; }
    // "Die Beinpresse waren 140 Kilo" nach dem Eintrag: nur eine Zahl, kein neuer
    // Satz. Vorher stand ein fünfter ohne Wiederholungen da.
    const nur = e.saetze.length === 1 ? e.saetze[0].offen : null;
    if (nur && !satzFehlt(alt) && zuletzt?.tag === tag && /\b(war|waren|warens|hatte|hatten|sondern|statt|falsch|richtig)\b/i.test(a.satz ?? "") && !/\b(noch|nochmal|weitere)\b/i.test(a.satz ?? "")) {
      const f = { ...alt, saetze: alt.saetze.map((x) => ({ ...x, ...nur })) };
      naechster[i] = f; geschrieben.push(f); continue;
    }
    if (satzFehlt(alt) && !satzFehlt(e)) { const f = { ...alt, ...e, einheit: alt.einheit }; naechster[i] = f; geschrieben.push(f); continue; }
    if (JSON.stringify(alt.saetze).includes(JSON.stringify(e.saetze).slice(1, -1)) && !/\b(noch|nochmal|weitere)\b/i.test(a.satz ?? "")) { doppelt.push(nameVon(e.uebung)); continue; }
    const f = { ...alt, saetze: [...alt.saetze, ...e.saetze] };
    naechster[i] = f; geschrieben.push(f);
  }
  if (!geschrieben.length) { rueckweg = null; return `${NICHT_GESPEICHERT} ${doppelt.join(", ")} steht mit genau diesen Sätzen schon drin. Waren es mehr, sag: noch 3x8 dazu.`; }
  store.setSettings({ ...store.getSettings(), trainingslog: naechster });
  const tagZeile = tagNachziehen(tag, titel, a.minuten);

  const wann = tag === todayIso() ? "" : `, ${tagWort(tag, todayIso())}`;
  const zeilen = [`Im Protokoll${bezug ? ` unter ${titel}` : ""}${wann}:`, ...geschrieben.map((e) => `- ${nameVon(e.uebung)}: ${saetzeText(e)}`)];
  const rekord = geschrieben.find((e) => {
    if (e.masse || satzFehlt(e)) return false;
    const vorher = bestesGewicht(log, e.uebung);
    return vorher && Math.max(...e.saetze.map((x) => x.kg)) > vorher.kg;
  });
  if (rekord) zeilen.push(`${komma(Math.max(...rekord.saetze.map((x) => x.kg)))} kg bei ${nameVon(rekord.uebung)} ist dein schwerster Satz bisher.`);
  if (a.plan || weg.length) {
    const fertig = new Set(naechster.filter((e) => e.datum === tag).map((e) => e.uebung));
    const aus = positionen.filter((p) => !fertig.has(p.id)).map((p) => p.name);
    if (bezug && aus.length) zeilen.push(`Ausgelassen: ${aus.slice(0, 4).join(", ")}${aus.length > 4 ? ` und ${aus.length - 4} weitere` : ""}. Dein Plan bleibt, wie er ist.`);
  }
  if (tagZeile) zeilen.push(tagZeile);
  if (doppelt.length) zeilen.push(`${doppelt.join(", ")} stand schon so drin.`);
  if (unbekannt.length) zeilen.push(`${unbekannt.join(", ")} kenne ich nicht, das fehlt.`);
  if (ohneAnzahl.length) zeilen.push(`Wie viele Sätze ${ohneAnzahl.join(" und ")}? Das fehlt noch.`);
  const frage = frageNach(geschrieben);
  if (frage) zeilen.push(frage);
  zuletzt = { tag, uebungen: geschrieben.map((e) => e.uebung) };
  offen = frage ? { tag, uebungen: geschrieben.filter(satzFehlt).map((e) => e.uebung) } : null;
  return zeilen.join("\n");
}

/** Hakt die Sätze im laufenden Training ab. */
function insLaufende(neu, log) {
  const erledigt = [], ohneZahl = [];
  laufendesTraining((entwurf) => {
    if (!entwurf) return entwurf;
    let e = entwurf;
    for (const g of neu) {
      if (!e.uebungen.some((u) => u.id === g.uebung)) { const aktiv = e.aktiv; e = { ...uebungHinzu(e, g.uebung, log, wunschLesen()), aktiv }; }
      e = { ...e, uebungen: e.uebungen.map((u) => {
        if (u.id !== g.uebung) return u;
        const saetze = [...u.saetze];
        for (const s of g.saetze) {
          let i = saetze.findIndex((x) => !x.fertig);
          if (i < 0) { saetze.push({ ...saetze[saetze.length - 1], fertig: false }); i = saetze.length - 1; }
          const o = s.offen ?? s;
          const satz = { ...saetze[i], ...(o.kg !== undefined ? { kg: o.kg } : {}), ...(o.wdh ? { wdh: o.wdh } : {}), ...(s.rir !== null && s.rir !== undefined ? { rir: s.rir } : {}), ...(s.menge ? { menge: s.menge } : {}) };
          // Ein Haken ohne Gewicht hiesse Körpergewicht. Das setzt er im Training selbst.
          const geht = (satz.wdh > 0 || satz.menge > 0) && (satz.kg !== null || nachId.get(g.uebung)?.equipment === "bodyweight");
          saetze[i] = { ...satz, fertig: geht };
          if (!geht && !ohneZahl.includes(u.name)) ohneZahl.push(u.name);
        }
        return { ...u, saetze };
      }) };
      if (!ohneZahl.includes(nameVon(g.uebung))) erledigt.push(`- ${nameVon(g.uebung)}: ${saetzeText(g)}`);
    }
    return e;
  });
  rueckweg = null;
  return [erledigt.length ? "Im laufenden Training abgehakt:" : `${NICHT_GESPEICHERT} Da fehlt das Gewicht.`, ...erledigt,
    ohneZahl.length ? `Bei ${ohneZahl.join(", ")} fehlt noch das Gewicht, trag es im Training ein.` : ""].filter(Boolean).join("\n");
}

function nachtragen(a) {
  if (!offen) return null;
  const { tag } = offen;
  const log = logLesen();
  const betroffen = log.filter((e) => e.datum === tag && offen.uebungen.includes(e.uebung) && satzFehlt(e));
  if (!betroffen.length) return null;
  if (!a.letztesMal && betroffen.length > 1) return `${NICHT_GESPEICHERT} Welche Übung meinst du? ${betroffen.map((e) => nameVon(e.uebung)).join(", ")}.`;
  const altUndo = rueckweg;
  const fuellen = (e) => {
    if (a.letztesMal) return wieLetztesMal(e, log);
    const x = a.angabe;
    const n = Math.max(e.saetze.length, x.saetze.length);
    return { ...e, ...(x.einheit ? { masse: { last: "ohne", menge: x.einheit } } : {}), saetze: Array.from({ length: n }, (_, i) => {
      const alt = e.saetze[i] ?? e.saetze[e.saetze.length - 1];
      if (!alt.offen) return alt;
      const v = x.saetze[Math.min(i, x.saetze.length - 1)] ?? {};
      return satzBauen(e.uebung, { ...alt.offen, ...v }, x.einheit, x.rir);
    }) };
  };
  const fertig = betroffen.map(fuellen);
  if (a.letztesMal && fertig.every(satzFehlt)) return `${NICHT_GESPEICHERT} Davon gibt es noch kein letztes Mal. Sag mir Wiederholungen und Gewicht.`;
  store.setSettings({ ...store.getSettings(), trainingslog: log.map((e) => fertig[betroffen.indexOf(e)] ?? e) });
  rueckweg = altUndo;
  const frage = frageNach(fertig);
  offen = frage ? { tag, uebungen: fertig.filter(satzFehlt).map((e) => e.uebung) } : null;
  return ["Im Protokoll:", ...fertig.map((e) => `- ${nameVon(e.uebung)}: ${saetzeText(e)}`), frage].filter(Boolean).join("\n");
}

/** "Nein, das war Rudern mit Langhantel": dieselben Sätze unter der richtigen Übung. */
function umbenennen(a) {
  if (!zuletzt) return null;
  const neu = gemeinteUebung(a.neu, []);
  if (!neu) return null;
  const worte = falte(a.neu).split(" ");
  const kandidaten = zuletzt.uebungen.length === 1 ? zuletzt.uebungen
    : zuletzt.uebungen.filter((id) => falte(nameVon(id)).split(" ").some((n) => n.length > 4 && worte.some((w) => stamm(w) === stamm(n))));
  if (kandidaten.length !== 1 || kandidaten[0] === neu.id) return null;
  const log = logLesen();
  const i = log.findIndex((e) => e.datum === zuletzt.tag && e.uebung === kandidaten[0]);
  if (i < 0) return null;
  const j = log.findIndex((e) => e.datum === zuletzt.tag && e.uebung === neu.id);
  const e = { ...log[i], uebung: neu.id };
  const liste = j < 0 ? log.map((x, k) => (k === i ? e : x)) : log.map((x, k) => (k === j ? { ...x, saetze: [...x.saetze, ...e.saetze] } : x)).filter((_, k) => k !== i);
  store.setSettings({ ...store.getSettings(), trainingslog: liste });
  zuletzt = { ...zuletzt, uebungen: zuletzt.uebungen.map((x) => (x === kandidaten[0] ? neu.id : x)) };
  if (offen) offen = { ...offen, uebungen: offen.uebungen.map((x) => (x === kandidaten[0] ? neu.id : x)) };
  return `Im Protokoll geändert:\n- ${neu.name}: ${saetzeText(j < 0 ? e : liste.find((x) => x.datum === zuletzt.tag && x.uebung === neu.id))}`;
}

/* ---------- Plan ---------- */

const posText = (p) => `${p.saetze} x ${p.wdh}`;

/** Wendet die Änderung auf die Einheiten an, in denen sie gilt. Gibt den Plan und die Zeilen der Antwort zurück. */
function aendern(plan, a, einheiten) {
  const zeilen = [];
  let neu = plan;
  // Eine Übung, die dazukommen soll, ist genau die genannte, nicht die ähnliche, die schon dasteht.
  const finde = (n, ei) => (a.aktion === "hinzufuegen" ? gemeinteUebung(n, []) : gemeinteUebung(n, plan.einheiten[ei].positionen, [], true));
  if (a.aktion === "hinzufuegen") {
    const ei = einheiten[0];
    const u = finde(a.uebung, ei);
    if (!u) return { fehler: `${a.uebung} kenne ich nicht.` };
    if (plan.einheiten[ei].positionen.some((p) => p.id === u.id) && !a.saetze && !a.wdh) return { fehler: `${u.name} steht in ${plan.einheiten[ei].titel} schon drin.` };
    neu = uebungHinzufuegen(neu, ei, u.id);
    neu = mitWerten(neu, ei, u.id, a);
    const p = neu.einheiten[ei].positionen.find((x) => x.id === u.id);
    const wunsch = plan.wunsch ?? STANDARD_WUNSCH;
    const warnung = nachId.has(u.id) && !uebungErlaubt(nachId.get(u.id), wunsch) ? " Sie passt nicht zu deinem Ort oder deinen Beschwerden im Plan, achte darauf." : "";
    return { plan: neu, zeilen: [`${u.name} ist dazugekommen, ${posText(p)}, in ${plan.einheiten[ei].titel}.${warnung}`] };
  }
  for (const ei of einheiten) {
    const titel = plan.einheiten[ei].titel;
    const alt = finde(a.uebung, ei);
    const pi = neu.einheiten[ei].positionen.findIndex((p) => p.id === alt?.id);
    if (pi < 0) continue;
    if (a.aktion === "entfernen") {
      if (neu.einheiten[ei].positionen.length < 2) { zeilen.push(`In ${titel} bleibt ${alt.name}, sonst wäre die Einheit leer.`); continue; }
      neu = uebungEntfernen(neu, ei, pi);
      zeilen.push(`${alt.name} ist raus aus ${titel}.`);
    } else if (a.aktion === "tauschen") {
      const n = gemeinteUebung(a.neu, []);
      if (!n) return { fehler: `${a.neu} kenne ich nicht.` };
      if (n.id === alt.id) return { fehler: `${n.name} steht schon drin.` };
      if (neu.einheiten[ei].positionen.some((p) => p.id === n.id)) { zeilen.push(`In ${titel} steht ${n.name} schon, dort ist ${alt.name} geblieben.`); continue; }
      neu = uebungTauschen(neu, ei, pi, n.id);
      neu = mitWerten(neu, ei, n.id, a);
      zeilen.push(`${alt.name} raus, ${n.name} rein, ${posText(neu.einheiten[ei].positionen[pi])}, in ${titel}.`);
    } else {
      const p = neu.einheiten[ei].positionen[pi];
      const saetze = a.mehr ? Math.max(1, Math.min(10, p.saetze + a.mehr)) : a.saetze;
      const r = uebungParameterSetzen({ ...neu, einheiten: [neu.einheiten[ei]] }, { uebung: p.name, saetze, wdh: a.wdh, pauseSek: a.pauseSek });
      if (r.fehler) return { fehler: r.fehler };
      neu = { ...neu, einheiten: neu.einheiten.map((e, i) => (i === ei ? r.plan.einheiten[0] : e)) };
      const q = neu.einheiten[ei].positionen[pi];
      zeilen.push(`${q.name}: jetzt ${posText(q)}${a.pauseSek ? `, Pause ${q.pauseSek >= 60 && q.pauseSek % 30 === 0 ? `${komma(q.pauseSek / 60)} Min.` : `${q.pauseSek} s`}` : ""}, in ${titel}.`);
    }
  }
  return zeilen.length ? { plan: neu, zeilen } : {};
}

function mitWerten(plan, ei, id, a) {
  if (!a.saetze && !a.wdh && !a.pauseSek) return plan;
  return { ...plan, einheiten: plan.einheiten.map((e, i) => (i !== ei ? e : { ...e, positionen: e.positionen.map((p) => (p.id === id ? { ...p, ...(a.saetze ? { saetze: Math.min(10, a.saetze) } : {}), ...(a.wdh ? { wdh: a.wdh } : {}), ...(a.pauseSek ? { pauseSek: a.pauseSek } : {}) } : p)) })) };
}

function planAendern(a) {
  return a.nurHeute ? heuteAendern(a) : dauerhaftAendern(a);
}

function dauerhaftAendern(a) {
  const s = store.getSettings();
  const plan = gespeicherterPlan(s.plan);
  if (!plan) return `${NICHT_GESPEICHERT} Du hast noch keinen Trainingsplan. Leg im Menü unter Trainingsplan einen an, dann ändere ich ihn.`;
  const alle = plan.einheiten.map((_, i) => i);
  const genannt = einheitImSatz(plan.einheiten, a.satz ?? "").map((e) => plan.einheiten.indexOf(e));
  let ziel = genannt.length ? genannt : alle;
  if (a.aktion === "hinzufuegen" && !genannt.length) {
    // Dorthin, wo schon etwas für denselben Muskel steht, sonst müsste er die Einheit nennen.
    const u = gemeinteUebung(a.uebung, []);
    const gruppe = nachId.get(u?.id)?.gruppe;
    const anzahl = (i) => plan.einheiten[i].positionen.filter((p) => nachId.get(p.id)?.gruppe === gruppe).length;
    ziel = [...alle].sort((x, y) => anzahl(y) - anzahl(x) || x - y);
  }
  const r = aendern(plan, a, a.aktion === "hinzufuegen" ? ziel.slice(0, 1) : ziel);
  if (r.fehler) return `${NICHT_GESPEICHERT} ${r.fehler}`;
  if (!r.plan) {
    // Vielleicht steht die Übung nur in der Einheit von heute.
    const ht = bestellteEinheit(s, todayIso())?.einheit;
    if (ht && ht.positionen.some((p) => p.id === gemeinteUebung(a.uebung, ht.positionen, [], true)?.id)) return heuteAendern(a);
    const wo = genannt.length ? genannt.map((i) => plan.einheiten[i].titel).join(", ") : "deinem Plan";
    const drin = [...new Set((genannt.length ? genannt : alle).flatMap((i) => plan.einheiten[i].positionen.map((p) => p.name)))];
    return `${NICHT_GESPEICHERT} ${gemeinteUebung(a.uebung, [])?.name ?? a.uebung} steht nicht in ${wo}. Drin sind: ${drin.slice(0, 8).join(", ")}${drin.length > 8 ? " und weitere" : ""}.`;
  }
  merken(null, "Der Plan steht wieder wie vorher.");
  store.setSettings({ ...store.getSettings(), plan: { ...planNachrechnen(r.plan, UEBUNGEN), bearbeitet: true } });
  return `Im Plan geändert, gilt ab jetzt:\n${r.zeilen.map((z) => `- ${z}`).join("\n")}\nMit „rückgängig“ nimmst du es zurück.`;
}

function heuteAendern(a) {
  const tag = todayIso();
  const s = store.getSettings();
  const alt = bestellteEinheit(s, tag);
  const plan = aktiverPlan(s, tag);
  const genannt = plan?.einheiten?.length ? einheitImSatz(plan.einheiten, a.satz ?? "") : [];
  const basis = alt?.einheit ?? (genannt.length === 1 ? genannt[0] : null) ?? planEinheitFuer(s, store.getProfile(), tag, tag) ?? plan?.einheiten?.[naechsteEinheit(plan, logLesen())];
  if (!basis) return `${NICHT_GESPEICHERT} Für heute steht noch keine Einheit. Sag zum Beispiel: heute Bankdrücken 3x8 und Rudern 3x10.`;
  if (s.trainingEntwurf?.datum === tag) return `${NICHT_GESPEICHERT} Dein Training läuft gerade. Tausch die Übung dort über die drei Punkte.`;
  const r = aendern({ wunsch: wunschLesen(), einheiten: [basis] }, a, [0]);
  if (r.fehler) return `${NICHT_GESPEICHERT} ${r.fehler}`;
  if (!r.plan) return `${NICHT_GESPEICHERT} ${gemeinteUebung(a.uebung, [])?.name ?? a.uebung} steht heute nicht drin. Drin sind: ${basis.positionen.map((p) => p.name).join(", ")}.`;
  const einheit = planNachrechnen(r.plan, UEBUNGEN).einheiten[0];
  merken(null, "Die Einheit für heute steht wieder wie vorher.");
  // Der Titel bleibt der aus dem Plan: so zählt das Training heute als diese
  // Einheit, und der Plan rückt danach weiter.
  const schluessel = alt?.schluessel ?? `eigen-${tag}`;
  const eintrag = { ...(alt ?? { gruppen: [], variante: 0, ersetzt: {}, eigen: true, erstellt: new Date().toISOString() }), tag, schluessel, minuten: einheit.dauerMin, einheit, geaendert: new Date().toISOString() };
  const verlauf = (Array.isArray(s.heuteVerlauf) ? s.heuteVerlauf : []).filter((v) => !(v.tag === tag && v.schluessel === schluessel));
  store.setSettings({ ...store.getSettings(), heuteTraining: eintrag, heuteVerlauf: [...verlauf, eintrag].slice(-20) });
  return `Nur für heute geändert:\n${r.zeilen.map((z) => `- ${z}`).join("\n")}\nDein Plan bleibt. Etwa ${einheit.dauerMin} Minuten.`;
}

/**
 * Führt einen gelesenen Satz aus. `null` heisst: damit kann das Training
 * nichts anfangen, der Aufrufer macht weiter.
 */
export function trainingsSatzAusfuehren(a) {
  if (a.art === "protokoll") return protokollieren(a);
  if (a.art === "plan") return planAendern(a);
  if (a.art === "umbenennen") return umbenennen(a);
  if (a.art === "nachtrag") return nachtragen(a);
  if (a.art === "rueckgaengig") {
    if (!rueckweg) return null;
    const r = rueckweg;
    rueckweg = null; offen = null;
    r.undo();
    return `Zurückgenommen: ${r.text}`;
  }
  return null;
}
