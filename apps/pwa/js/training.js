/**
 * Der Trainingsmodus: eine Einheit aus dem Plan Satz für Satz abarbeiten.
 *
 * Je Satz Gewicht, Wiederholungen und Wiederholungen in Reserve, ein Haken
 * zum Abschliessen, danach läuft die Pause. Darunter steht, was beim letzten
 * Mal war. Die Felder sind mit dem letzten Mal vorbelegt: wer jede Woche
 * dieselben 60 kg eintippt, trackt nach drei Wochen nicht mehr.
 *
 * RIR statt einer geschätzten Maximalkraft in der Tabelle. Die App steuert
 * die Anstrengung über Reserve, und eine Zahl wie "10RM 55,5" sagt beim
 * Training nichts, was man im Satz danach anders machen würde.
 *
 * Der Entwurf wird bei jeder Eingabe gespeichert. Ein Anruf mitten im
 * Training schliesst auf dem iPhone die App, und eine Einheit, die danach weg
 * ist, wird nicht nochmal eingetragen.
 *
 * Alles bis `trainingStarten` fasst weder `document` noch `window` an und ist
 * ohne Browser getestet.
 */
import { alternativen, bestesGewicht, letzteEinheit, positionFuer, steigerung, uebungErlaubt } from "@daevo/core";
import { UEBUNGEN } from "./uebungen-daten.js";
import { LAST_EINHEITEN, MENGE_EINHEITEN, bestesSatz, masseVon, satzText, standardIst, standardMasse } from "./masse.js";
import { spueren } from "./haptik.js";
import { pauseMitteilung, pauseMitteilungAus } from "./nativ.js";
import { fotoPfad, GERAETE, uebungenFiltern, vorschauPfad } from "./uebungen.js";
import { STANDARD_WUNSCH, positionVerschieben, tauschListe, uebungTauschen } from "./plaene.js";
import { fortschrittHtml } from "./uebungskurve.js";

const nachId = new Map(UEBUNGEN.map((u) => [u.id, u]));
const esc = (text) => String(text ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Ein Jahr Protokoll reicht für jede Auswertung und hält den Speicher klein. */
export const LOG_TAGE = 400;

/** Liest eine Zahl aus einem Feld, auch mit Komma. Leer ist null, nicht null Kilo. */
export function zahlAus(text) {
  const t = String(text ?? "").trim().replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

const komma = (n) => (n === null || n === undefined ? "" : String(n).replace(".", ","));

export { LAST_EINHEITEN, MENGE_EINHEITEN, masseVon, satzText, standardMasse } from "./masse.js";

/** Ändert die Einheit einer Spalte für eine Übung. Die Werte der anderen Einheit bleiben im Satz, falls jemand zurückwechselt. */
export function masseSetzen(entwurf, ui, art, wert) {
  const tabelle = art === "last" ? LAST_EINHEITEN : MENGE_EINHEITEN;
  if (!tabelle[wert]) return entwurf;
  return mitUebung(entwurf, ui, (u) => ({ ...u, masse: { ...masseVon(u), [art]: wert } }));
}

/**
 * Das letzte Mal einer Übung. `letzteEinheit` im Kern kennt nur Sätze mit
 * Wiederholungen und übersähe einen Plank in Sekunden. Steht als Letztes
 * ein Eintrag mit eigenen Massen, gilt er, sonst der aus dem Kern.
 */
export function letztesMal(log, id, vor) {
  let roh = null;
  for (const e of Array.isArray(log) ? log : []) {
    if (e?.uebung !== id || e.anderesGym || !e.saetze?.length || (vor && !(e.datum < vor))) continue;
    if (!roh || e.datum >= roh.datum) roh = e;
  }
  if (roh?.masse && !standardIst(masseVon(roh))) return roh;
  return letzteEinheit(log, id, vor);
}

/**
 * Die jüngste Notiz zu einer Übung vor einem Tag. Notizen sind meist
 * Einstellungen am Gerät, Sitzhöhe oder Griff, und die gelten beim nächsten
 * Mal wieder. Deshalb wandert die letzte in das neue Training.
 */
export function letzteNotiz(log, id, vor) {
  let treffer = null;
  for (const e of Array.isArray(log) ? log : []) {
    // "Sitz auf 4" gilt nur an der eigenen Maschine.
    if (e?.uebung !== id || e.anderesGym || !e.notiz || (vor && !(e.datum < vor))) continue;
    if (!treffer || e.datum >= treffer.datum) treffer = e;
  }
  return treffer?.notiz ?? "";
}

/*
 * Wörter, an denen eine Notiz nach Schmerz klingt. Bewusst eng: "Sitz auf 4"
 * darf keinen Hinweis auslösen, sonst wird er überlesen, wenn er zählt.
 * Verglichen wird ohne Umlaute, beide Seiten durch dieselbe Faltung.
 */
const SCHMERZ = /\b(schmerz\w*|tut\s+weh|weh\s+getan|wehgetan|zieh(t|en)|gezogen|reingefahren|eingefahren|eingeklemmt|klemmt|stech\w*|sticht|zwick\w*|zerr\w*|gezerrt|verletz\w*|verdreht|umgeknickt|knackt|autsch|aua|probleme?\s+(mit|im|in|an))\b/;

function falten(text) {
  return String(text ?? "").toLowerCase().replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss");
}

/**
 * Hat die letzte Notiz einer Übung Schmerz gemeldet, steht beim nächsten Mal
 * ein Hinweis über den Sätzen. Eine Notiz im Feld liest man nicht, ein
 * Hinweis in Farbe schon. Kein Verbot: die App kennt die Ursache nicht.
 */
export function schmerzHinweis(notiz) {
  const text = String(notiz ?? "").trim();
  if (!text || !SCHMERZ.test(falten(text))) return "";
  const kurz = text.length > 90 ? `${text.slice(0, 88).trimEnd()}…` : text;
  return `Letztes Mal notiert: „${kurz}". Geh den ersten Satz leichter an und spür nach. Tut es wieder weh, lass die Übung heute weg oder tausch sie über die drei Punkte.`;
}

/** Setzt die Notiz einer Übung im Entwurf, höchstens 500 Zeichen. */
export function notizSetzen(entwurf, ui, text) {
  const notiz = String(text ?? "").slice(0, 500);
  return mitUebung(entwurf, ui, (u) => ({ ...u, notiz }));
}

/** Die Zielwiederholungen als Zahl für die Vorbelegung: das untere Ende des Bereichs. */
function zielWdh(wdh) {
  const m = /^(\d+)/.exec(String(wdh));
  return m ? Number(m[1]) : null;
}

/**
 * Legt den Entwurf für eine Einheit an. Je Satz die Werte des letzten Mals
 * an derselben Stelle, sonst die Zielwiederholungen und die Zielreserve.
 */
export function entwurfNeu(plan, ei, log, heute, jetzt = new Date().toISOString()) {
  const einheit = plan.einheiten[ei];
  if (!einheit) return null;
  return {
    ei, titel: einheit.titel, datum: heute, start: jetzt, aktiv: 0,
    uebungen: einheit.positionen.map((p) => uebungImEntwurf(p, log, heute)),
  };
}

/* ---------- Freies Training ---------- */

/**
 * Ein Training ohne Plan. Wer heute etwas anderes macht als geplant, oder
 * gar keinen Plan hat, soll trotzdem jeden Satz festhalten können. Ohne das
 * stünde im Protokoll nur, was der Plan vorsah, und die Prüfung nach acht
 * Wochen rechnete mit der halben Wahrheit.
 *
 * Gespeichert wird genauso wie eine Einheit aus dem Plan, nur unter dem
 * Titel "Freies Training". Damit zählt jeder Satz für den Fortschritt der
 * Übung, egal in welchem Training er gemacht wurde.
 */
export const FREI_TITEL = "Freies Training";

export function entwurfFrei(heute, jetzt = new Date().toISOString()) {
  return { ei: -1, frei: true, titel: FREI_TITEL, datum: heute, start: jetzt, aktiv: 0, uebungen: [] };
}

/**
 * Nimmt eine Übung dazu. Die Dosis kommt aus derselben Regel wie beim Plan,
 * `positionFuer`. War die Übung schon einmal dran, kommen so viele Sätze wie
 * beim letzten Mal, vorbelegt mit dessen Werten. Steht sie schon im
 * Training, springt die Ansicht nur zu ihr.
 */
export function uebungHinzu(entwurf, id, log, wunsch = STANDARD_WUNSCH) {
  const u = nachId.get(id);
  if (!u) return entwurf;
  const schon = entwurf.uebungen.findIndex((x) => x.id === id);
  if (schon >= 0) return { ...entwurf, aktiv: schon };
  const p = positionFuer(u, wunsch);
  const letzt = letztesMal(log, id, entwurf.datum);
  const pos = letzt ? { ...p, saetze: Math.max(1, Math.min(8, letzt.saetze.length)) } : p;
  const uebungen = [...entwurf.uebungen, uebungImEntwurf(pos, log, entwurf.datum)];
  return { ...entwurf, uebungen, aktiv: uebungen.length - 1 };
}

/**
 * Setzt den Vorschlag aus `steigerung` in die Sätze, die noch offen sind.
 * Abgehakte bleiben, wie sie gemacht wurden.
 */
export function steigerungUebernehmen(entwurf, ui, vorschlag) {
  if (!vorschlag) return entwurf;
  const uebungen = entwurf.uebungen.map((u, i) => i !== ui ? u : {
    ...u,
    saetze: u.saetze.map((x) => x.fertig ? x : {
      ...x,
      kg: vorschlag.kg ?? x.kg,
      wdh: vorschlag.wdh ?? x.wdh,
    }),
  });
  return { ...entwurf, uebungen };
}

export function uebungRaus(entwurf, ui) {
  // Ging der Partner, ist der Rest keine Verbindung mehr.
  const uebungen = ohneEinzelne(entwurf.uebungen.filter((_, i) => i !== ui));
  return { ...entwurf, uebungen, aktiv: Math.max(0, Math.min(entwurf.aktiv, uebungen.length - 1)) };
}

/**
 * Was sich hinzufügen lässt, nach Suchtext, Ort und Beschwerden. Ohne
 * Suchtext stehen die zuletzt gemachten Übungen vorn: wer frei trainiert,
 * macht meist, was er kennt.
 */
export function auswahlListe(text, entwurf, log, wunsch = STANDARD_WUNSCH, grenze = 30) {
  const drin = new Set(entwurf.uebungen.map((u) => u.id));
  const zuletzt = [];
  for (const e of [...log].sort((a, b) => b.datum.localeCompare(a.datum))) if (!zuletzt.includes(e.uebung)) zuletzt.push(e.uebung);
  const rang = (u) => { const i = zuletzt.indexOf(u.id); return i < 0 ? Infinity : i; };
  return uebungenFiltern({ text })
    .filter((u) => !drin.has(u.id) && uebungErlaubt(u, wunsch))
    // Mit Suchtext gilt die Reihenfolge der Suche, der beste Treffer oben.
    .sort((a, b) => (String(text ?? "").trim() ? 0 : rang(a) - rang(b) || a.name.localeCompare(b.name, "de")))
    .slice(0, grenze)
    .map((u) => ({ ...u, zuletzt: zuletzt.includes(u.id) }));
}

function uebungImEntwurf(p, log, heute) {
  const letzt = letztesMal(log, p.id, heute);
  // Die Masse vom letzten Mal, sonst die, die zur Übung passt.
  // Das letzte Mal gilt zuerst, dann die Masse, die im Plan steht oder dem Coach gesagt wurde, sonst die, die zur Übung passt.
  const masse = letzt?.masse ? masseVon(letzt) : p.masse ? masseVon(p) : standardMasse(nachId.get(p.id), p, p.name);
  const mitWdh = masse.menge === "wdh";
  const notiz = letzteNotiz(log, p.id, heute);
  return {
    id: p.id, name: p.name, ...(p.superset ? { superset: p.superset } : {}), ...(notiz ? { notiz } : {}),
    ...(standardIst(masse) ? {} : { masse }),
    ziel: { saetze: p.saetze, wdh: p.wdh, reserve: p.reserve, pauseSek: p.pauseSek },
    saetze: Array.from({ length: p.saetze }, (_, i) => {
      const vorher = letzt?.saetze[i] ?? letzt?.saetze[letzt.saetze.length - 1];
      const satz = {
        kg: vorher ? vorher.kg : null,
        wdh: mitWdh ? (vorher ? vorher.wdh : zielWdh(p.wdh)) : null,
        rir: mitWdh ? p.reserve : null,
        fertig: false,
      };
      if (!mitWdh) satz.menge = vorher?.menge ?? (["sek", "m"].includes(masse.menge) ? zielWdh(p.wdh) : null);
      if (!["kg", "ohne"].includes(masse.last)) satz.last = vorher?.last ?? null;
      return satz;
    }),
  };
}

/** Ändert einen Wert. Gibt einen neuen Entwurf zurück, der alte bleibt unberührt. */
export function satzSetzen(entwurf, ui, si, feld, wert) {
  // Ein Tippfehler wie 9999 Wiederholungen stünde für immer in der Kurve.
  if (typeof wert === "number") wert = Math.min(wert, feld === "wdh" ? 300 : feld === "kg" ? 1000 : wert);
  return mitUebung(entwurf, ui, (u) => ({
    ...u, saetze: u.saetze.map((s, i) => (i === si ? { ...s, [feld]: wert } : s)),
  }));
}

export function satzAbhaken(entwurf, ui, si) {
  const s = entwurf.uebungen[ui]?.saetze[si];
  if (!s) return entwurf;
  return satzSetzen(entwurf, ui, si, "fertig", !s.fertig);
}

/**
 * Wohin es nach einem abgehakten Satz im Supersatz geht. Steht in derselben
 * Gruppe hinter dieser Übung noch derselbe Satz offen, geht es ohne Pause
 * dorthin. Sonst kommt die Pause, und danach geht es zurück an die erste
 * Übung der Gruppe mit offenem Satz. Ohne Supersatz `null`: dann bleibt
 * alles wie bisher.
 */
export function supersatzWeiter(entwurf, ui, si) {
  const u = entwurf.uebungen[ui];
  if (!u?.superset) return null;
  const gruppe = entwurf.uebungen.map((x, i) => ({ x, i })).filter(({ x }) => x.superset === u.superset);
  if (gruppe.length < 2) return null;
  const danach = gruppe.find(({ x, i }) => i > ui && x.saetze[si] && !x.saetze[si].fertig);
  if (danach) return { ziel: danach.i, pause: false };
  const zurueck = gruppe.find(({ x }) => x.saetze.some((s) => !s.fertig));
  return { ziel: zurueck ? zurueck.i : ui, pause: true };
}

/** Eine Marke, die nur noch eine Übung trägt, ist kein Supersatz. */
function ohneEinzelne(liste) {
  return liste.map((u) => {
    if (!u.superset || liste.some((x) => x !== u && x.superset === u.superset)) return u;
    const { superset, ...rest } = u;
    return rest;
  });
}

const markenSetzen = (liste, ids, marke) => ohneEinzelne(liste.map((u) => (ids.includes(u.id) ? { ...u, superset: marke } : u)));

/**
 * Verbindet zwei Übungen zum Supersatz und stellt sie hintereinander. Im
 * Training aus dem Plan gilt es wie ein Tausch auch dort. Steht eine der
 * beiden nicht im Plan, weil sie nur heute dazukam, bleibt der Plan, und
 * verschoben wird nichts: die Stellen im Training müssen zu denen im Plan
 * passen, sonst träfe der nächste Tausch dort die falsche Übung.
 */
export function supersatzVerbinden(entwurf, plan, ui, mit) {
  const a = entwurf.uebungen[ui], b = entwurf.uebungen[mit];
  if (!a || !b || a === b) return { entwurf, plan };
  const da = new Set(entwurf.uebungen.map((u) => u.superset));
  const marke = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].find((m) => !da.has(m)) ?? `S${entwurf.uebungen.length}`;
  const positionen = entwurf.frei ? null : plan?.einheiten?.[entwurf.ei]?.positionen;
  const imPlan = positionen?.[ui]?.id === a.id && positionen?.[mit]?.id === b.id;
  let r = { entwurf, plan };
  if (entwurf.frei || imPlan) r = uebungVerschieben(entwurf, plan, mit, mit < ui ? ui : ui + 1);
  const ids = [a.id, b.id];
  const neu = { ...r.entwurf, uebungen: markenSetzen(r.entwurf.uebungen, ids, marke) };
  neu.aktiv = neu.uebungen.findIndex((u) => u.id === a.id);
  return { entwurf: neu, plan: imPlan ? planPositionen(r.plan, entwurf.ei, (pos) => markenSetzen(pos, ids, marke)) : r.plan };
}

/** Trennt den Supersatz der Übung wieder, im Plan ebenso. */
export function supersatzLoesen(entwurf, plan, ui) {
  const marke = entwurf.uebungen[ui]?.superset;
  if (!marke) return { entwurf, plan };
  const ids = entwurf.uebungen.filter((u) => u.superset === marke).map((u) => u.id);
  const ohne = (liste) => liste.map((u) => {
    if (!ids.includes(u.id) || u.superset !== marke) return u;
    const { superset, ...rest } = u;
    return rest;
  });
  return {
    entwurf: { ...entwurf, uebungen: ohne(entwurf.uebungen) },
    plan: !entwurf.frei && plan?.einheiten?.[entwurf.ei] ? planPositionen(plan, entwurf.ei, ohne) : plan,
  };
}

const planPositionen = (plan, ei, aendern) => ({
  ...plan, einheiten: plan.einheiten.map((e, i) => (i === ei ? { ...e, positionen: aendern(e.positionen) } : e)),
});

export function satzDazu(entwurf, ui) {
  return mitUebung(entwurf, ui, (u) => {
    const letzt = u.saetze[u.saetze.length - 1];
    const neu = { kg: letzt?.kg ?? null, wdh: letzt?.wdh ?? null, rir: letzt?.rir ?? u.ziel.reserve, fertig: false };
    if (letzt && "menge" in letzt) neu.menge = letzt.menge;
    if (letzt && "last" in letzt) neu.last = letzt.last;
    return { ...u, saetze: [...u.saetze, neu] };
  });
}

/** Ohne `si` fällt der letzte Satz weg, sonst genau dieser. Einer bleibt immer. */
export function satzWeg(entwurf, ui, si) {
  return mitUebung(entwurf, ui, (u) => {
    if (u.saetze.length <= 1) return u;
    const weg = Number.isInteger(si) && si >= 0 && si < u.saetze.length ? si : u.saetze.length - 1;
    return { ...u, saetze: u.saetze.filter((_, i) => i !== weg) };
  });
}

function mitUebung(entwurf, ui, aendern) {
  return { ...entwurf, uebungen: entwurf.uebungen.map((u, i) => (i === ui ? aendern(u) : u)) };
}

/**
 * Tauscht eine Übung im laufenden Training und im Plan. Die Sätze fangen neu
 * an, denn 80 kg Bankdrücken sagen über Kurzhanteln nichts.
 */
export function entwurfTauschen(entwurf, plan, ui, neueId, log) {
  const u = nachId.get(neueId);
  const alt = entwurf.uebungen[ui];
  if (!u || !alt) return { entwurf, plan };
  // Ersetzt werden darf durch jede Übung, nicht nur durch dieselbe Bewegung.
  // Ist es eine andere, kommen Wiederholungen, Reserve und Pause aus der
  // Regel für diese Übung: ein Curl in den Wiederholungen einer Kniebeuge
  // wäre falsch dosiert. Die Zahl der Sätze bleibt, die hat der Plan gesetzt.
  const vorher = nachId.get(alt.id);
  const anders = !vorher || vorher.pattern !== u.pattern;
  const dosis = anders ? positionFuer(u, plan?.wunsch ?? STANDARD_WUNSCH) : null;
  const ziel = dosis
    ? { saetze: alt.ziel.saetze, wdh: dosis.wdh, pauseSek: dosis.pauseSek, reserve: dosis.reserve }
    : { saetze: alt.ziel.saetze, wdh: alt.ziel.wdh, pauseSek: alt.ziel.pauseSek, reserve: alt.ziel.reserve };
  if (entwurf.frei) {
    const p = { id: u.id, name: u.name, ...ziel, ...(alt.superset ? { superset: alt.superset } : {}) };
    return { plan, entwurf: mitUebung(entwurf, ui, () => uebungImEntwurf(p, log, entwurf.datum)) };
  }
  let neuerPlan = uebungTauschen(plan, entwurf.ei, ui, neueId);
  if (dosis) {
    neuerPlan = { ...neuerPlan, einheiten: neuerPlan.einheiten.map((e, i) => (i !== entwurf.ei ? e : {
      ...e, positionen: e.positionen.map((q, j) => (j === ui ? { ...q, wdh: ziel.wdh, pauseSek: ziel.pauseSek, reserve: ziel.reserve } : q)),
    })) };
  }
  const p = neuerPlan.einheiten[entwurf.ei]?.positionen[ui];
  if (!p || p.id !== neueId) return { entwurf, plan };
  return { plan: neuerPlan, entwurf: mitUebung(entwurf, ui, () => uebungImEntwurf(p, log, entwurf.datum)) };
}

/**
 * Verschiebt eine Übung im laufenden Training. Die aktive Übung bleibt aktiv,
 * auch wenn sie dabei die Stelle wechselt: wer die dritte Übung nach vorn
 * zieht, weil das Gerät frei ist, steht danach nicht plötzlich woanders. Im
 * Training aus dem Plan wandert die Übung dort mit, sonst passte die Stelle
 * im Plan beim Tauschen nicht mehr zur Stelle im Training.
 */
export function uebungVerschieben(entwurf, plan, von, nach) {
  const n = entwurf.uebungen.length;
  if (von === nach || von < 0 || nach < 0 || von >= n || nach >= n) return { entwurf, plan };
  const liste = [...entwurf.uebungen];
  const aktiv = liste[entwurf.aktiv];
  const [u] = liste.splice(von, 1);
  liste.splice(nach, 0, u);
  const neu = { ...entwurf, uebungen: liste, aktiv: Math.max(0, liste.indexOf(aktiv)) };
  const neuerPlan = !entwurf.frei && plan && entwurf.ei >= 0 ? positionVerschieben(plan, entwurf.ei, von, nach) : plan;
  return { entwurf: neu, plan: neuerPlan };
}

/**
 * Was daevo statt einer Übung vorschlägt: dieselbe Bewegung, nach Ort,
 * Beschwerden und Niveau gefiltert. Die ersten drei, damit es eine Wahl ist
 * und keine Liste.
 */
export function ersatzVorschlaege(plan, ei, id, entwurf = null) {
  if (entwurf?.frei) {
    const ersatzPlan = { wunsch: plan?.wunsch ?? STANDARD_WUNSCH, einheiten: [{ positionen: entwurf.uebungen }] };
    return alternativen(ersatzPlan, 0, id, UEBUNGEN).slice(0, 3);
  }
  return tauschListe(plan, ei, id).slice(0, 3);
}

/**
 * Die Auswahl zum Hinzufügen oder Ersetzen: ein Suchfeld und die Liste
 * darunter. Beim Ersetzen steht die ganze Datenbank zur Wahl, nach Ort und
 * Beschwerden gefiltert, nicht nur die drei Vorschläge.
 */
export function auswahlHtml(liste, text = "", modus = "dazu", fuer = "", imTraining = []) {
  const kopf = modus === "super" ? `Supersatz: ${esc(fuer)} und` : modus === "ersatz" ? `${esc(fuer)} ersetzen durch` : "Übung hinzufügen";
  return `<div class="tr-auswahl">
      <p class="tr-menue-titel">${kopf}</p>
      ${imTraining.length ? `<div class="tr-auswahl-liste tr-schon">${auswahlListeHtml(imTraining, modus)}</div><p class="tr-menue-titel">Neue Übung dazu</p>` : ""}
      <input type="search" class="tr-suche" data-tr-suche placeholder="Übung, Muskel oder Gerät" value="${esc(text)}" autocomplete="off" autocapitalize="none" spellcheck="false">
      <div class="tr-auswahl-liste" data-tr-treffer>${auswahlListeHtml(liste, modus)}</div>
      ${modus !== "dazu" ? '<button type="button" class="tr-ersatz tr-abbruch" data-tr-ersatzzu><b>Abbrechen</b></button>' : ""}
    </div>`;
}

export function auswahlListeHtml(liste, modus = "dazu") {
  if (!liste.length) return '<p class="tr-leer">Keine passende Übung gefunden.</p>';
  const attr = modus === "ersatz" ? "data-tr-ersatz" : modus === "super" ? "data-tr-partner" : "data-tr-dazu";
  return liste.map((u) => `<button type="button" class="tr-wahl" ${attr}="${esc(u.id)}">`
    + (u.pattern || u.equipment ? `<img src="${esc(vorschauPfad(u))}" alt="" loading="lazy" decoding="async" width="40" height="50">` : "")
    + `<span><b>${esc(u.name)}</b><small>${esc(GERAETE[u.equipment] ?? u.equipment ?? "")}${u.zuletzt ? " · zuletzt gemacht" : ""}</small></span></button>`).join("");
}

/**
 * Schreibt die abgehakten Sätze ins Protokoll. Ein Satz ohne Wiederholungen
 * zählt nicht, ein Satz ohne Gewicht zählt als Körpergewicht. Eine Übung
 * ohne einen einzigen fertigen Satz fehlt: nicht gemacht ist nicht null.
 */
export function entwurfAbschliessen(entwurf, log, jetzt = Date.now()) {
  const eintraege = entwurf.uebungen
    .map((u) => {
      const m = masseVon(u);
      if (standardIst(m)) {
        return {
          datum: entwurf.datum, uebung: u.id, einheit: entwurf.titel,
          saetze: u.saetze.filter((s) => s.fertig && s.wdh > 0).map((s) => ({ kg: s.kg ?? 0, wdh: s.wdh, rir: s.rir ?? null })),
        };
      }
      // Andere Masse: Kilo und Wiederholungen nur, wenn die Spalte sie
      // trägt. Ein Satz ohne Wiederholungen gilt für Steigerung und Kurve
      // nicht, und genau so soll es sein.
      const mitWdh = m.menge === "wdh";
      const gemacht = (s) => s.fertig && (mitWdh ? s.wdh > 0 : Number(s.menge) > 0);
      return {
        datum: entwurf.datum, uebung: u.id, einheit: entwurf.titel, masse: m,
        saetze: u.saetze.filter(gemacht).map((s) => {
          const satz = { kg: m.last === "kg" ? (s.kg ?? 0) : 0, wdh: mitWdh ? s.wdh : 0, rir: mitWdh ? (s.rir ?? null) : null };
          if (!mitWdh) satz.menge = Number(s.menge);
          if (!["kg", "ohne"].includes(m.last) && s.last !== null && s.last !== undefined) satz.last = Number(s.last);
          return satz;
        }),
      };
    })
    .filter((e) => e.saetze.length)
    .map((e) => {
      const notiz = String(entwurf.uebungen.find((u) => u.id === e.uebung)?.notiz ?? "").trim();
      return { ...e, ...(notiz ? { notiz } : {}), ...(entwurf.anderesGym ? { anderesGym: true } : {}) };
    });
  // Dieselbe Übung am selben Tag in derselben Einheit ersetzt den alten Eintrag.
  // Wer die Einheit zweimal beendet, hat sie nicht zweimal gemacht.
  const schluessel = (e) => `${e.datum}|${e.einheit}|${e.uebung}`;
  const neu = new Set(eintraege.map(schluessel));
  const grenze = new Date(Date.parse(`${entwurf.datum}T00:00:00Z`) - LOG_TAGE * 86_400_000).toISOString().slice(0, 10);
  const naechster = [...log.filter((e) => !neu.has(schluessel(e)) && e.datum >= grenze), ...eintraege];
  const minuten = Math.max(1, Math.round((jetzt - Date.parse(entwurf.start)) / 60000));
  return { log: naechster, eintraege, minuten: Math.min(minuten, 240), saetze: eintraege.reduce((s, e) => s + e.saetze.length, 0) };
}

/**
 * Ein früheres Training als Entwurf, so wie es im Training aussah: alle
 * Sätze abgehakt, mit Massen und Notizen. Der Nutzer will ein altes
 * Training so ansehen, als hätte er es gerade offen, und dort auch einen
 * vergessenen Satz nachtragen können.
 */
export function entwurfAusLog(log, datum, einheit, wunsch = STANDARD_WUNSCH) {
  const eintraege = (Array.isArray(log) ? log : []).filter((e) => e.datum === datum && (e.einheit ?? "") === (einheit ?? ""));
  if (!eintraege.length) return null;
  const uebungen = eintraege.map((e) => {
    const info = nachId.get(e.uebung);
    const p = info ? positionFuer(info, wunsch) : { saetze: e.saetze.length, wdh: "8-12", reserve: 2, pauseSek: 90 };
    const masse = masseVon(e);
    return {
      id: e.uebung, name: info?.name ?? e.uebung,
      ...(standardIst(masse) ? {} : { masse }),
      ...(e.notiz ? { notiz: e.notiz } : {}),
      ziel: { saetze: e.saetze.length, wdh: p.wdh, reserve: p.reserve, pauseSek: p.pauseSek },
      saetze: e.saetze.map((x) => {
        const satz = x.offen ? { kg: x.offen.kg ?? null, wdh: x.offen.wdh ?? null, rir: null, fertig: true } : { kg: x.kg ?? null, wdh: x.wdh || null, rir: x.rir ?? null, fertig: true };
        if (x.menge !== undefined) satz.menge = x.menge;
        if (x.last !== undefined) satz.last = x.last;
        return satz;
      }),
    };
  });
  return { ei: -1, frei: true, rueckblick: true, ...(eintraege.some((e) => e.anderesGym) ? { anderesGym: true } : {}), titel: einheit ?? "", datum, start: null, aktiv: 0, uebungen };
}

/**
 * Speichert ein korrigiertes früheres Training. Alle Einträge dieses Tages
 * und dieser Einheit werden ersetzt, damit eine entfernte Übung auch aus dem
 * Protokoll verschwindet.
 */
export function rueckblickSpeichern(entwurf, log) {
  const rest = (Array.isArray(log) ? log : []).filter((e) => !(e.datum === entwurf.datum && (e.einheit ?? "") === (entwurf.titel ?? "")));
  return entwurfAbschliessen(entwurf, rest).log;
}

/** Ob im Entwurf schon etwas passiert ist. Ein leerer Entwurf wird ohne Rückfrage verworfen. */
export const entwurfBegonnen = (entwurf) => Boolean(entwurf?.uebungen?.some((u) => u.saetze.some((s) => s.fertig)));

const datumKurz = (iso) => {
  const d = new Date(`${iso}T12:00:00Z`);
  return d.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
};

/* ---------- Darstellung ---------- */

/** Das Ziel unter dem Namen, in den Massen der Übung. "20-60s Wdh" stand vorher beim Plank. */
export function zielText(u, masse = masseVon(u)) {
  const bereich = String(u.ziel.wdh ?? "").replace(/\s*(s|sek|sekunden)\s*$/i, "");
  if (masse.menge === "wdh") return `${u.ziel.saetze} × ${u.ziel.wdh} Wdh · ${u.ziel.reserve} RIR`;
  if (masse.menge === "sek") return `${u.ziel.saetze} × ${bereich} Sek`;
  if (masse.menge === "min") return `${u.ziel.saetze} × in Minuten${masse.last === "stufe" ? " · Intensität als Stufe" : ""}`;
  return `${u.ziel.saetze} × in Metern`;
}

function kopfKnopf(art, text, offen) {
  return `<button type="button" class="tr-einheit tr-masse" data-tr-einheit="${art}" aria-expanded="${offen === art}" aria-label="Einheit ändern, jetzt ${esc(text)}">${esc(text)}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3"/></svg></button>`;
}

function einheitWahlHtml(art, masse) {
  const tabelle = art === "last" ? LAST_EINHEITEN : MENGE_EINHEITEN;
  const jetzt = masse[art];
  return `<div class="tr-einheiten" role="menu" aria-label="${art === "last" ? "Erste Spalte" : "Zweite Spalte"}">`
    + Object.entries(tabelle).map(([k, e]) => `<button type="button" role="menuitemradio" aria-checked="${k === jetzt}" class="chip tr-masse${k === jetzt ? " an" : ""}" data-tr-masse="${art}:${k}" aria-label="${esc(e.name)}">${esc(e.wahl)}</button>`).join("")
    + "</div>";
}

/** Das letzte Mal als Tabelle in den Massen von damals. */
function vorherTabelle(letzt) {
  const m = masseVon(letzt);
  if (standardIst(m)) {
    return `<div class="tr-vorher-kopf"><span>#</span><span>KG</span><span>WDH</span><span>RIR</span></div>
        ${letzt.saetze.map((s, i) => `<div class="tr-vorher-zeile"><span>${i + 1}</span><span>${esc(komma(s.kg))}</span><span>${s.wdh}</span><span>${s.rir ?? ""}</span></div>`).join("")}`;
  }
  return letzt.saetze.map((s, i) => `<div class="tr-vorher-zeile tr-vorher-text"><span>${i + 1}</span><span>${esc(satzText(s, m))}</span></div>`).join("");
}

export function trainingHtml(entwurf, log, { menue = false, vorschlaege = [], pause = null, waehlen = false, auswahl = [], suche = "", ersetzen = false, verbinden = false, entwicklung = false, einheitWahl = null } = {}) {
  const u = entwurf.uebungen[entwurf.aktiv];
  if (!u) {
    return `<p class="tr-erstes">Freies Training ohne Plan. Nimm die Übungen dazu, die du heute machst. Jeder Satz wird gespeichert und zählt für deinen Fortschritt.</p>${auswahlHtml(auswahl, suche)}`;
  }
  const info = nachId.get(u.id);
  const leiste = entwurf.uebungen.map((x, i) => {
    const bild = nachId.get(x.id);
    const fertig = x.saetze.length && x.saetze.every((s) => s.fertig);
    return `<button type="button" class="tr-daumen${i === entwurf.aktiv ? " an" : ""}${fertig ? " fertig" : ""}" data-tr-gehe="${i}" aria-label="${esc(x.name)}, lange drücken zum Verschieben">`
      + (bild ? `<img src="${esc(vorschauPfad(bild))}" alt="" loading="lazy" decoding="async" draggable="false">` : `<span>${esc(x.name.slice(0, 1))}</span>`)
      + "</button>"
      + (x.superset && entwurf.uebungen[i + 1]?.superset === x.superset ? '<i class="tr-band" aria-hidden="true"></i>' : "");
  }).join("") + `<button type="button" class="tr-daumen tr-plus${waehlen ? " an" : ""}" data-tr-waehlen aria-label="Übung hinzufügen"><span>+</span></button>`;
  const geraet = info ? GERAETE[info.equipment] ?? info.equipment : "";
  const masse = masseVon(u);
  const L = LAST_EINHEITEN[masse.last];
  const M = MENGE_EINHEITEN[masse.menge];
  const mitWdh = masse.menge === "wdh";
  const lastFeld = masse.last === "kg" ? "kg" : "last";
  const mengeFeld = mitWdh ? "wdh" : "menge";
  const zeilen = u.saetze.map((s, si) => `<div class="tr-satz${s.fertig ? " fertig" : ""}">
      <span class="tr-nr">${u.saetze.length > 1 ? `<button type="button" class="tr-satz-x" data-tr-satzweg="${si}" aria-label="Satz ${si + 1} entfernen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button>` : ""}${si + 1}</span>
      ${masse.last === "ohne" ? '<span class="tr-ohne" aria-hidden="true">–</span>' : `<input class="tr-feld" inputmode="decimal" enterkeyhint="next" aria-label="${esc(L.name)} Satz ${si + 1}" placeholder="${esc(L.platz)}" value="${esc(komma(s[lastFeld]))}" data-tr-feld="${lastFeld}" data-si="${si}">`}
      <input class="tr-feld" inputmode="${masse.menge === "wdh" || masse.menge === "sek" ? "numeric" : "decimal"}" enterkeyhint="${mitWdh ? "next" : "done"}" aria-label="${esc(M.name)} Satz ${si + 1}" placeholder="${esc(M.platz)}" value="${esc(komma(s[mengeFeld]))}" data-tr-feld="${mengeFeld}" data-si="${si}">
      ${mitWdh ? `<input class="tr-feld" inputmode="numeric" enterkeyhint="done" aria-label="Wiederholungen in Reserve Satz ${si + 1}" placeholder="RIR" value="${esc(komma(s.rir))}" data-tr-feld="rir" data-si="${si}">` : "<span></span>"}
      <button type="button" class="tr-haken" data-tr-haken="${si}" aria-pressed="${s.fertig}" aria-label="Satz ${si + 1} ${s.fertig ? "offen setzen" : "abschliessen"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
    </div>`).join("");
  const letzt = letztesMal(log, u.id, entwurf.datum);
  // Was heute dran ist, gerechnet aus dem letzten Mal. Übernehmen setzt nur
  // die offenen Sätze, die Felder sind ohnehin mit dem letzten Mal vorbelegt.
  // Die Steigerung kennt nur Kilo und Wiederholungen. Für Sekunden oder
  // Minuten rät sie nichts.
  const st = standardIst(masse) && !entwurf.anderesGym ? steigerung(letzt, u.ziel.wdh, u.ziel.reserve) : null;
  const steigernHtml = st
    ? `<div class="tr-steigern"><p>${esc(st.text)}</p>${st.kg !== null || st.wdh !== null ? '<button type="button" class="pl-mini" data-tr-steigern>Übernehmen</button>' : ""}</div>`
    : "";
  // Das schwerste Gewicht, das es je gab, damit man weiß, wogegen man antritt.
  const rekord = standardIst(masse) ? bestesGewicht(log, u.id) : null;
  const sonst = standardIst(masse) ? null : bestesSatz(log, u.id, masse);
  const bestes = rekord
    ? `<p class="tr-bestes"><span>Bestes Gewicht</span><b>${esc(komma(rekord.kg))} kg × ${rekord.wdh}</b><small>${esc(datumKurz(rekord.datum))}</small></p>`
    : sonst
      ? `<p class="tr-bestes"><span>Bestwert</span><b>${esc(satzText(sonst.satz, masse))}</b><small>${esc(datumKurz(sonst.datum))}</small></p>`
      : "";
  const vorher = letzt
    ? `${steigernHtml}${bestes}<div class="tr-vorher"><p>${esc(datumKurz(letzt.datum))}${letzt.einheit ? ` · ${esc(letzt.einheit)}` : ""}</p>
        ${vorherTabelle(letzt)}</div>`
    : entwurf.rueckblick ? "" : `<p class="tr-erstes">Das erste Mal mit dieser Übung. Ab dem nächsten Mal steht hier, was du gemacht hast.</p>`;
  const LUPE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
  // Ersatz: Foto, Name, Gerät in der Akzentfarbe. Linien statt grauer Kästen, die gesuchte Übung als einzige gefüllte Fläche.
  const ersatzZeile = (v, i) => {
    const b = nachId.get(v.id);
    return `<button type="button" role="menuitem" class="tr-ersatz tr-wahl" data-tr-ersatz="${esc(v.id)}">
        <span class="tr-wahl-bild">${b ? `<img src="${esc(vorschauPfad(b))}" alt="" loading="lazy" decoding="async">` : `<span>${esc(v.name.slice(0, 1))}</span>`}</span>
        <span class="tr-wahl-text"><b>${esc(v.name)}</b><span>${esc(GERAETE[v.equipment] ?? v.equipment)}</span></span>
        ${i === 0 ? '<em class="tr-tipp">Vorschlag</em>' : ""}</button>`;
  };
  const menueHtml = menue
    ? `<div class="tr-menue" role="menu">
        <p class="tr-menue-titel">Ersetzen durch</p>
        ${vorschlaege.length
          ? `<div class="tr-ersatzliste">${vorschlaege.map(ersatzZeile).join("")}</div>`
          : "<p class=\"tr-leer\">Für diese Bewegung gibt es keine andere Übung, die zu Ort, Niveau und Beschwerden passt.</p>"}
        <button type="button" role="menuitem" class="tr-ersatz tr-suche-knopf" data-tr-ersatzsuche>${LUPE}<span><b>Andere Übung suchen</b><small>Alle Übungen, nach Name, Muskel oder Gerät</small></span></button>
        <p class="tr-menue-hinweis">${entwurf.rueckblick ? "Der Tausch gilt nur für dieses frühere Training." : entwurf.frei ? "Der Tausch gilt für dieses Training." : "Der Tausch gilt ab jetzt auch im Plan."}</p>
        <div class="tr-weitere">
          <button type="button" role="menuitem" class="tr-ersatz" data-tr-anleitung="${esc(u.id)}"><b>Anleitung ansehen</b></button>
          ${entwurf.rueckblick ? '<button type="button" role="menuitem" class="tr-ersatz" data-tr-karte><b>Muskelkarte und Teilen</b></button>' : ""}
          ${entwurf.frei ? `<button type="button" role="menuitem" class="tr-ersatz tr-entfernen" data-tr-raus><b>Aus diesem Training entfernen</b></button>` : ""}
        </div>
      </div>`
    : "";
  // Im Rückblick zählt die Notiz von damals nicht als Warnung für heute.
  const warnung = entwurf.rueckblick ? "" : schmerzHinweis(letzteNotiz(log, u.id, entwurf.datum));
  if (waehlen) return `<div class="tr-leiste">${leiste}</div>${auswahlHtml(auswahl, suche, verbinden ? "super" : ersetzen ? "ersatz" : "dazu", u.name, verbinden ? partnerWahl(entwurf) : [])}`;
  // Wo man in der Einheit steht, als Zahl und als Balken. Die Daumen allein
  // sagen das nicht, sobald die Leiste breiter als der Bildschirm ist.
  const n = entwurf.uebungen.length;
  const partner = u.superset ? entwurf.uebungen.filter((x) => x !== u && x.superset === u.superset).map((x) => x.name) : [];
  const partnerHtml = partner.length ? `<p class="tr-supersatz">Supersatz mit ${esc(partner.join(" und "))}</p>` : "";
  const fortschritt = `<div class="tr-fortschritt"><span>Übung ${entwurf.aktiv + 1} von ${n}</span><i style="--anteil:${((entwurf.aktiv + 1) / n).toFixed(3)}"></i></div>`;
  const titel = `<div class="tr-titelzeile"><h2 class="tr-name">${esc(u.name)}</h2>
      <button type="button" class="tr-mehr" data-tr-menue aria-expanded="${menue}" aria-label="Übung ersetzen oder Anleitung"><i></i><i></i><i></i></button></div>
    <p class="tr-ziel">${esc(geraet)}${geraet ? " · " : ""}${esc(zielText(u, masse))}</p>${partnerHtml}`;
  // Das Foto trägt die Übung, Name und Ziel stehen darauf. Ohne Foto in der
  // Datenbank bleibt die Zeile ohne Bild, ein leerer Kasten wäre schlimmer.
  const kopf = info && !info.ohneFoto
    ? `<div class="tr-held"><img src="${esc(fotoPfad(info))}" alt="" decoding="async"><div class="tr-held-text">${titel}</div></div>`
    : titel;
  return `${fortschritt}<div class="tr-leiste">${leiste}</div>
    ${kopf}
    ${warnung ? `<p class="tr-warnung" role="note"><b>Achtung</b>${esc(warnung)}</p>` : ""}
    <div class="tr-tabelle">
      <div class="tr-kopf"><span>#</span>${kopfKnopf("last", masse.last === "ohne" ? "KG" : L.kopf, einheitWahl)}${kopfKnopf("menge", M.kopf, einheitWahl)}<span>${mitWdh ? "RIR" : ""}</span><span></span></div>
      ${einheitWahl ? einheitWahlHtml(einheitWahl, masse) : ""}
      ${zeilen}
      <div class="tr-satzknoepfe"><button type="button" class="tr-satz-plus" data-tr-satz="dazu" aria-label="Satz hinzufügen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg></button></div>
      ${entwurf.rueckblick ? '<button type="button" class="ghost tr-super-knopf" data-tr-dauer-aendern>Dauer ändern</button>' : partner.length
        ? '<button type="button" class="ghost tr-super-knopf" data-tr-trennen>Supersatz lösen</button>'
        : '<button type="button" class="ghost tr-super-knopf" data-tr-verbinden>Als Supersatz verbinden</button>'}
    </div>
    <label class="tr-notiz"><span>Notiz</span><textarea rows="1" maxlength="500" data-tr-notiz placeholder="Etwa Sitz auf 4, Griff eng, Schulter zieht">${esc(u.notiz ?? "")}</textarea></label>
    <div class="pl-gym tr-gym"><div><b id="trGymName">Anderes Gym</b><p>${entwurf.anderesGym ? "Diese Gewichte zählen nicht für Verlauf und Steigerung." : "Andere Maschinen, andere Gewichte."}</p></div><button type="button" class="schalter" role="switch" data-tr-gym aria-checked="${Boolean(entwurf.anderesGym)}" aria-labelledby="trGymName"></button></div>
    ${menueHtml}
    ${vorher}
    ${letzt ? `<details class="tr-entwicklung" data-tr-entwicklung${entwicklung ? " open" : ""}><summary>Fortschritt ansehen</summary>${entwicklung ? fortschrittHtml(log, u.id, entwurf.datum) : ""}</details>` : ""}
    <p class="tr-rir-hilfe">${mitWdh ? "RIR: Wiederholungen, die noch gegangen wären. " : ""}Ein Tipp auf ${esc(mitWdh ? "KG oder WDH" : `${L.kopf} oder ${M.kopf}`)} wechselt die Einheit.</p>
`;
}

/** "Wie lange hast du trainiert?", wenn die gestoppte Zeit nur das Eintippen war. */
export function dauerHtml(minuten, rueckblick = false) {
  const nah = [30, 45, 60, 75, 90];
  return `<div class="tr-dauer"><h2>Wie lange hast du trainiert?</h2>
      ${rueckblick ? "" : "<p>Du hast die Sätze nachgetragen. Geschätzt aus Sätzen und Pausen, ändere es, wenn es nicht stimmt.</p>"}
      <label><input type="number" inputmode="numeric" min="1" max="300" value="${minuten}" data-tr-minuten aria-label="Dauer in Minuten"><span>Minuten</span></label>
      <div class="tr-dauer-wahl">${nah.map((m) => `<button type="button" class="chip${m === minuten ? " an" : ""}" data-tr-dauer="${m}" aria-pressed="${m === minuten}">${m}</button>`).join("")}</div></div>`;
}

/** Die anderen Übungen dieses Trainings, die noch keinen Partner haben. */
function partnerWahl(entwurf) {
  return entwurf.uebungen.filter((x, i) => i !== entwurf.aktiv && !x.superset).map((x) => ({ ...(nachId.get(x.id) ?? {}), id: x.id, name: x.name }));
}

/** Pause und Weiter. Steht unter dem Blatt und nicht im Scrollbereich, sonst liegt sie über den Sätzen. */
export function fussHtml(entwurf, pause = null, waehlen = false) {
  const u = entwurf.uebungen[entwurf.aktiv];
  if (!u) return "";
  const letzteUebung = entwurf.aktiv === entwurf.uebungen.length - 1;
  const zeit = pause ? `${Math.floor(pause.rest / 60)}:${String(pause.rest % 60).padStart(2, "0")}` : "";
  // Bei offener Auswahl nur die Pause: "Weitere Übung" unter der Auswahl
  // wäre ein Knopf für das, was man gerade schon tut.
  const weiter = letzteUebung ? (entwurf.rueckblick ? "Speichern" : entwurf.frei ? "Weitere Übung" : "Training beenden") : "Nächste Übung";
  // Im Rückblick gibt es keine Pause, das Training ist vorbei.
  if (entwurf.rueckblick) return `<button type="button" class="tr-weiter" data-tr-weiter>${weiter}</button>`;
  return `<button type="button" class="tr-pause${pause ? " laeuft" : ""}" data-tr-pause aria-label="${pause ? "Pause beenden" : `Pause starten, ${u.ziel.pauseSek} Sekunden`}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 13V9M10 3h4"/></svg>${pause ? `<b>${zeit}</b>` : ""}</button>
    ${waehlen ? "" : `<button type="button" class="tr-weiter" data-tr-weiter>${weiter}</button>`}`;
}

/**
 * Das Gewicht des ersten Satzes gilt meist für alle. Es wandert in die
 * folgenden Sätze, solange dort nichts steht und sie nicht abgehakt sind.
 */
export function gewichtWeitergeben(entwurf, ui, si, feld = "kg") {
  const u = entwurf.uebungen[ui];
  const wert = u?.saetze[si]?.[feld];
  if (wert === null || wert === undefined) return entwurf;
  return mitUebung(entwurf, ui, (x) => ({
    ...x, saetze: x.saetze.map((s, i) => (i > si && !s.fertig && (s[feld] === null || s[feld] === undefined) ? { ...s, [feld]: wert } : s)),
  }));
}

/* ---------- Oberfläche ---------- */

/**
 * `plan` liest und schreibt den gespeicherten Plan, `log` das Protokoll,
 * `entwurfSpeicher` die laufende Einheit. `fertig` bekommt Titel und Minuten,
 * damit die App das Training in den Tag schreibt.
 */
export function trainingStarten({ plan: planSpeicher, log: logSpeicher, entwurfSpeicher, heute, oeffne, melde, fertig, geaendert, getauscht, verschoben, korrigiert, abschluss, pauseGeaendert, begonnen, nachtrag, dauer, gym = { lesen: () => false, schreiben: () => {} } }) {
  const blatt = document.getElementById("trainingBlatt");
  const inhalt = document.getElementById("trainingInhalt");
  const fuss = document.getElementById("trainingFuss");
  const titel = document.getElementById("trainingTitel");
  let entwurf = entwurfSpeicher.lesen();
  let menue = false;
  let pause = null;
  let uhr = 0;
  // Ob die Auswahl zum Hinzufügen offen ist, und was im Suchfeld steht.
  let waehlen = false;
  let suche = "";
  // Ob die Auswahl die aktive Übung ersetzt statt eine dazu zu nehmen.
  let ersetzen = false;
  /** Minuten, solange die Frage nach der Dauer offen ist. */
  let dauerFrage = null;
  let beendet = false;
  /** Ob die Auswahl gerade einen Partner für den Supersatz sucht. */
  let verbinden = false;
  // Ob der Fortschritt aufgeklappt ist. Er bleibt offen, solange man im
  // Training ist: jeder Haken zeichnet neu, und ein Abschnitt, der danach
  // zuklappt, ist bei jedem Satz neu zu öffnen.
  let entwicklung = false;
  // Welche Spalte gerade ihre Einheit wählt, "last" oder "menge".
  let einheitWahl = null;
  // Ein laufendes Training, solange ein früheres zum Ansehen offen ist. Der
  // Rückblick liegt nur im Speicher der Seite und nie im Entwurf: sonst
  // stünde nach einem Anruf das Training von Samstag als laufendes da.
  let laufend = null;
  // Fürs laufende Training gilt der Schalter des Tages, im Rückblick der
  // gespeicherte Stand. Eine einzige Quelle, sonst sagten Plan, Uhr und
  // Training Verschiedenes.
  const mitGym = (e) => (!e || e.rueckblick ? e : { ...e, anderesGym: Boolean(gym.lesen(e.datum)) });
  const wunsch = () => planSpeicher.lesen()?.wunsch ?? STANDARD_WUNSCH;
  const auswahl = () => (entwurf ? auswahlListe(suche, entwurf, logSpeicher.lesen(), wunsch()) : []);

  const merken = () => { if (!entwurf?.rueckblick) entwurfSpeicher.schreiben(entwurf); };
  // Das Menü steht unter den Sätzen. Beim Öffnen springt die Ansicht hin, sonst liegt es unterhalb des Bildschirms.
  let zumMenue = false;
  const zeichnen = () => {
    if (!entwurf) return;
    titel.textContent = entwurf.rueckblick
      ? `${entwurf.titel || "Training"}, ${new Date(`${entwurf.datum}T12:00:00`).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" })}`
      : entwurf.titel;
    document.getElementById("trainingEnde").textContent = entwurf.rueckblick ? "Speichern" : "Beenden";
    if (dauerFrage !== null) {
      inhalt.innerHTML = dauerHtml(dauerFrage, entwurf.rueckblick);
      fuss.innerHTML = '<button type="button" class="tr-weiter" data-tr-dauer-ok>Speichern</button>';
      fuss.hidden = false;
      return;
    }
    const plan = planSpeicher.lesen();
    const u = entwurf.uebungen[entwurf.aktiv];
    const offenWahl = waehlen || !u;
    inhalt.innerHTML = trainingHtml(mitGym(entwurf), logSpeicher.lesen(), {
      menue, pause, entwicklung, einheitWahl, waehlen: offenWahl, suche, ersetzen: ersetzen && Boolean(u), verbinden: verbinden && Boolean(u), auswahl: offenWahl ? auswahl() : [],
      vorschlaege: menue && u && (plan || entwurf.frei) ? ersatzVorschlaege(plan, entwurf.ei, u.id, entwurf) : [],
    });
    fuss.innerHTML = fussHtml(entwurf, pause, offenWahl);
    // Ohne Übung gibt es weder Pause noch Weiter. Eine leere Leiste sähe aus
    // wie ein Knopf, der nicht geladen hat.
    fuss.hidden = !fuss.innerHTML;
    if (zumMenue) { zumMenue = false; inhalt.querySelector(".tr-menue")?.scrollIntoView({ block: "start", behavior: "smooth" }); }
  };
  const pauseStopp = () => { clearInterval(uhr); if (pause) { pauseMitteilungAus(); pauseGeaendert?.(null); } pause = null; };
  const pauseStart = (sek) => {
    clearInterval(uhr);
    // Gerechnet wird gegen das Ende und nicht durch Abzählen. Im Hintergrund
    // hält iOS die Uhr der Seite an, und wer nach zwei Minuten zurückkommt,
    // sähe sonst noch die alte Restzeit.
    const ende = Date.now() + sek * 1000;
    pause = { rest: sek };
    pauseMitteilung(sek, entwurf?.uebungen[entwurf.aktiv]?.name ?? "");
    pauseGeaendert?.(ende);
    uhr = setInterval(() => {
      pause.rest = Math.max(0, Math.round((ende - Date.now()) / 1000));
      if (pause.rest <= 0) {
        pauseStopp();
        spueren("hinweis");
        melde("Pause vorbei");
      }
      const knopf = fuss.querySelector("[data-tr-pause] b");
      if (knopf && pause) knopf.textContent = `${Math.floor(pause.rest / 60)}:${String(pause.rest % 60).padStart(2, "0")}`;
      else zeichnen();
    }, 1000);
  };
  // Ein neues Training meldet sich einmal, für Uhr und Kalender. Fortsetzen
  // und Ansehen melden nichts.
  let gemeldet = "";
  const oeffnen = () => {
    blatt.hidden = false; zeichnen();
    if (entwurf && !entwurf.rueckblick && !entwurf.nachtrag && gemeldet !== `${entwurf.datum}|${entwurf.titel}|${entwurf.start}`) {
      gemeldet = `${entwurf.datum}|${entwurf.titel}|${entwurf.start}`;
      begonnen?.(entwurf);
    }
  };
  const schliessen = () => {
    pauseStopp(); menue = false; dauerFrage = null; if (verbinden) { verbinden = false; waehlen = false; } blatt.hidden = true;
    if (entwurf?.rueckblick) { entwurf = laufend; laufend = null; waehlen = false; }
    // Geschlossen ist nicht beendet: der Knopf zum Fortsetzen steht beim Plan.
    const offen = document.getElementById("plOffen");
    if (offen) offen.hidden = !entwurf;
  };

  /** Liest das Feld der offenen Frage, leer oder Unsinn gilt nicht. */
  const minutenFeld = () => { const m = Math.round(Number(inhalt.querySelector("[data-tr-minuten]")?.value)); return m >= 1 && m <= 300 ? m : null; };
  const beenden = async (gesagt = null) => {
    if (beendet) return;
    if (dauerFrage !== null && gesagt === null) { gesagt = minutenFeld(); if (!gesagt) { melde("Wie viele Minuten waren es?"); return; } }
    if (entwurf?.rueckblick && gesagt) {
      dauer?.setzen(entwurf.datum, entwurf.titel, gesagt);
      dauerFrage = null;
      melde("Dauer geändert");
      zeichnen();
      return;
    }
    if (entwurf?.rueckblick) {
      logSpeicher.schreiben(rueckblickSpeichern(entwurf, logSpeicher.lesen()));
      korrigiert?.();
      melde("Training gespeichert");
      schliessen();
      return;
    }
    if (!entwurfBegonnen(entwurf)) {
      entwurfSpeicher.schreiben(null);
      entwurf = null;
      schliessen();
      return;
    }
    const r = entwurfAbschliessen(mitGym(entwurf), logSpeicher.lesen());
    logSpeicher.schreiben(r.log);
    let ausHealth = null;
    if (gesagt) r.minuten = gesagt;
    else if (nachtrag) {
      beendet = true;
      const n = await Promise.resolve(nachtrag({ entwurf, minuten: r.minuten, saetze: r.saetze })).catch(() => null);
      beendet = false;
      if (!entwurf) return;
      if (n?.training) { ausHealth = n.training; r.minuten = Math.round(Number(n.training.minutes)); }
      else if (n?.frage) { dauerFrage = n.frage; pauseStopp(); zeichnen(); inhalt.scrollTop = 0; return; }
    }
    // Der Abschluss zeigt, was gespeichert ist. Eine Meldung darüber wäre
    // derselbe Satz zweimal.
    fertig({ titel: entwurf.titel, datum: entwurf.datum, start: entwurf.start, minuten: r.minuten, saetze: r.saetze, eintraege: r.eintraege, ausHealth, nachgetragen: Boolean(gesagt) });
    entwurfSpeicher.schreiben(null);
    entwurf = null;
    schliessen();
    spueren("erfolg");
  };

  inhalt.addEventListener("input", (event) => {
    // Die Suche zeichnet nur die Liste neu. Das Feld selbst bliebe sonst
    // nach jedem Buchstaben ohne Fokus.
    if (event.target.matches("[data-tr-suche]")) {
      suche = event.target.value;
      const liste = inhalt.querySelector("[data-tr-treffer]");
      if (liste) liste.innerHTML = auswahlListeHtml(auswahl(), verbinden ? "super" : ersetzen ? "ersatz" : "dazu");
      return;
    }
    if (event.target.matches("[data-tr-notiz]") && entwurf) {
      entwurf = notizSetzen(entwurf, entwurf.aktiv, event.target.value);
      merken();
      return;
    }
    const feld = event.target.closest("[data-tr-feld]");
    if (!feld || !entwurf) return;
    entwurf = satzSetzen(entwurf, entwurf.aktiv, Number(feld.dataset.si), feld.dataset.trFeld, zahlAus(feld.value));
    merken();
  });
  inhalt.addEventListener("change", (event) => {
    const feld = event.target.closest('[data-tr-feld="kg"], [data-tr-feld="last"]');
    if (!feld || !entwurf) return;
    const name = feld.dataset.trFeld;
    entwurf = gewichtWeitergeben(entwurf, entwurf.aktiv, Number(feld.dataset.si), name);
    merken();
    // Nur die Felder setzen, nicht neu zeichnen: wer vom Gewicht ins Feld
    // für die Wiederholungen tippt, verlöre sonst den Fokus und die Eingabe.
    entwurf.uebungen[entwurf.aktiv].saetze.forEach((s, si) => {
      const f = inhalt.querySelector(`[data-tr-feld="${name}"][data-si="${si}"]`);
      if (f && f !== document.activeElement && f.value === "" && s[name] !== null && s[name] !== undefined) f.value = komma(s[name]);
    });
  });
  const supersatzUebernehmen = (r) => {
    const vorher = planSpeicher.lesen();
    entwurf = r.entwurf;
    if (!entwurf.frei && r.plan && JSON.stringify(r.plan) !== JSON.stringify(vorher)) { planSpeicher.schreiben(r.plan); geaendert?.(); }
    if (entwurf.frei && !entwurf.rueckblick) verschoben?.(entwurf.titel, entwurf.uebungen.map((u) => u.id));
    spueren("leicht");
  };
  const klick = (event) => {
    if (!entwurf) return;
    // Nach dem Ziehen kommt noch ein Klick auf den Daumen. Der würde die
    // gerade verschobene Übung öffnen, obwohl niemand darauf getippt hat.
    if (nachZiehen) { nachZiehen = false; return; }
    const z = (sel) => event.target.closest(sel);
    let k;
    if (z("[data-tr-dauer-ok]")) { beenden(); return; }
    if ((k = z("[data-tr-dauer]"))) { dauerFrage = Number(k.dataset.trDauer); zeichnen(); return; }
    if (z("[data-tr-dauer-aendern]")) { dauerFrage = dauer?.lesen(entwurf.datum, entwurf.titel) ?? 60; zeichnen(); inhalt.scrollTop = 0; return; }
    if (z("[data-tr-gym]")) {
      if (entwurf.rueckblick) entwurf = { ...entwurf, anderesGym: !entwurf.anderesGym };
      else gym.schreiben(!gym.lesen(entwurf.datum), entwurf.datum);
      spueren("leicht");
    }
    else if ((k = z("[data-tr-einheit]"))) { einheitWahl = einheitWahl === k.dataset.trEinheit ? null : k.dataset.trEinheit; menue = false; }
    else if ((k = z("[data-tr-masse]"))) {
      const [art, wert] = k.dataset.trMasse.split(":");
      entwurf = masseSetzen(entwurf, entwurf.aktiv, art, wert);
      einheitWahl = null;
      spueren("leicht");
    }
    else if ((k = z("[data-tr-gehe]"))) { entwurf = { ...entwurf, aktiv: Number(k.dataset.trGehe) }; menue = false; waehlen = false; ersetzen = false; verbinden = false; einheitWahl = null; }
    else if (z("[data-tr-waehlen]")) { waehlen = !waehlen || ersetzen || verbinden; ersetzen = false; verbinden = false; menue = false; suche = ""; }
    else if (z("[data-tr-ersatzsuche]")) { waehlen = true; ersetzen = true; verbinden = false; menue = false; suche = ""; inhalt.scrollTop = 0; }
    else if (z("[data-tr-ersatzzu]")) { waehlen = false; ersetzen = false; verbinden = false; suche = ""; }
    else if (z("[data-tr-verbinden]")) { waehlen = true; verbinden = true; ersetzen = false; menue = false; suche = ""; inhalt.scrollTop = 0; }
    else if ((k = z("[data-tr-partner]"))) {
      const ui = entwurf.aktiv, id = k.dataset.trPartner;
      if (!entwurf.uebungen.some((x) => x.id === id)) entwurf = uebungHinzu(entwurf, id, logSpeicher.lesen(), wunsch());
      supersatzUebernehmen(supersatzVerbinden(entwurf, planSpeicher.lesen(), ui, entwurf.uebungen.findIndex((x) => x.id === id)));
      const [a, b] = entwurf.uebungen.filter((x) => x.superset === entwurf.uebungen[entwurf.aktiv].superset);
      melde(`Supersatz: ${a.name} und ${b.name}`);
      waehlen = false; verbinden = false; suche = ""; inhalt.scrollTop = 0;
    } else if (z("[data-tr-trennen]")) { supersatzUebernehmen(supersatzLoesen(entwurf, planSpeicher.lesen(), entwurf.aktiv)); melde("Supersatz gelöst"); }
    else if ((k = z("[data-tr-dazu]"))) {
      entwurf = uebungHinzu(entwurf, k.dataset.trDazu, logSpeicher.lesen(), wunsch());
      waehlen = false; suche = ""; inhalt.scrollTop = 0;
    } else if (z("[data-tr-raus]")) { entwurf = uebungRaus(entwurf, entwurf.aktiv); menue = false; }
    else if ((k = z("[data-tr-haken]"))) {
      const si = Number(k.dataset.trHaken);
      const warFertig = entwurf.uebungen[entwurf.aktiv].saetze[si].fertig;
      entwurf = satzAbhaken(entwurf, entwurf.aktiv, si);
      if (!warFertig) {
        spueren("leicht");
        // Im Supersatz geht es ohne Pause zur Partnerübung, die Pause kommt
        // nach beiden.
        const weiter = supersatzWeiter(entwurf, entwurf.aktiv, si);
        if (weiter && !weiter.pause) {
          entwurf = { ...entwurf, aktiv: weiter.ziel };
          melde(`Supersatz: weiter mit ${entwurf.uebungen[weiter.ziel].name}`);
          merken(); zeichnen(); inhalt.scrollTop = 0;
          return;
        }
        pauseStart(entwurf.uebungen[entwurf.aktiv].ziel.pauseSek);
        const sprung = weiter && weiter.ziel !== entwurf.aktiv;
        if (weiter) entwurf = { ...entwurf, aktiv: weiter.ziel };
        // Nur der eben abgehakte Satz springt. Alle fertigen bei jedem
        // Neuzeichnen springen zu lassen, wäre Lärm.
        merken(); zeichnen();
        if (!sprung) inhalt.querySelector(`[data-tr-haken="${si}"]`)?.classList.add("gerade");
        else inhalt.scrollTop = 0;
        return;
      }
    } else if ((k = z("[data-tr-satzweg]"))) {
      entwurf = satzWeg(entwurf, entwurf.aktiv, Number(k.dataset.trSatzweg));
    } else if ((k = z("[data-tr-satz]"))) {
      entwurf = k.dataset.trSatz === "dazu" ? satzDazu(entwurf, entwurf.aktiv) : satzWeg(entwurf, entwurf.aktiv);
    } else if (z("[data-tr-menue]")) { menue = !menue; zumMenue = menue; }
    else if (z("[data-tr-steigern]")) {
      const u = entwurf.uebungen[entwurf.aktiv];
      entwurf = steigerungUebernehmen(entwurf, entwurf.aktiv, steigerung(letzteEinheit(logSpeicher.lesen(), u.id, entwurf.datum), u.ziel.wdh, u.ziel.reserve));
      spueren("leicht");
    }
    else if ((k = z("[data-tr-ersatz]"))) {
      const plan = planSpeicher.lesen();
      if (plan || entwurf.frei) {
        const altId = entwurf.uebungen[entwurf.aktiv]?.id;
        const r = entwurfTauschen(entwurf, plan, entwurf.aktiv, k.dataset.trErsatz, logSpeicher.lesen());
        entwurf = r.entwurf;
        if (entwurf.frei && !entwurf.rueckblick && altId && entwurf.uebungen[entwurf.aktiv]?.id !== altId) getauscht?.(entwurf.titel, altId, entwurf.uebungen[entwurf.aktiv].id);
        if (!entwurf.frei) { planSpeicher.schreiben(r.plan); geaendert?.(); }
        melde(`Ersetzt durch ${entwurf.uebungen[entwurf.aktiv].name}`);
      }
      menue = false; waehlen = false; ersetzen = false; suche = "";
    } else if (z("[data-tr-karte]")) { const { datum, titel: t } = entwurf; schliessen(); abschluss?.(datum, t); return; }
    else if ((k = z("[data-tr-anleitung]"))) { merken(); schliessen(); oeffne(k.dataset.trAnleitung); return; }
    else if (z("[data-tr-pause]")) { if (pause) pauseStopp(); else pauseStart(entwurf.uebungen[entwurf.aktiv].ziel.pauseSek); }
    else if (z("[data-tr-weiter]")) {
      // Im freien Training gibt es kein Ende der Liste: die letzte Übung führt
      // zur Auswahl, beendet wird oben.
      if (entwurf.aktiv >= entwurf.uebungen.length - 1) {
        if (!entwurf.frei || entwurf.rueckblick) { beenden(); return; }
        waehlen = true; verbinden = false; suche = ""; menue = false;
        merken(); zeichnen();
        return;
      }
      entwurf = { ...entwurf, aktiv: entwurf.aktiv + 1 };
      menue = false;
      inhalt.scrollTop = 0;
    } else return;
    merken();
    zeichnen();
  };
  inhalt.addEventListener("click", klick);
  // "toggle" steigt nicht auf, deshalb in der Einfangphase. Gerechnet wird
  // erst beim Aufklappen, sonst liefe die Kurve bei jedem Haken mit.
  inhalt.addEventListener("toggle", (event) => {
    const d = event.target;
    if (!d.matches?.("[data-tr-entwicklung]") || d.open === entwicklung) return;
    entwicklung = d.open;
    if (entwicklung) zeichnen();
  }, true);
  fuss.addEventListener("click", klick);

  // Verschieben: lange auf einen Daumen drücken, dann seitlich ziehen. Wer
  // vorher den Finger bewegt, will die Leiste scrollen, und das bleibt so.
  let nachZiehen = false;
  let zug = null;
  const ZEIT = 420;
  const zugEnde = (uebernehmen) => {
    if (!zug) return;
    clearTimeout(zug.timer);
    const { aktivZug, von, nach, knopf, leiste } = zug;
    zug = null;
    if (!aktivZug) return;
    knopf.classList.remove("zieht");
    knopf.style.transform = "";
    leiste.classList.remove("sortieren");
    leiste.querySelectorAll(".tr-daumen").forEach((d) => { d.style.transform = ""; });
    nachZiehen = true;
    setTimeout(() => { nachZiehen = false; }, 400);
    if (!uebernehmen || nach === von) return;
    const r = uebungVerschieben(entwurf, planSpeicher.lesen(), von, nach);
    entwurf = r.entwurf;
    if (!entwurf.frei && r.plan) { planSpeicher.schreiben(r.plan); geaendert?.(); }
    if (entwurf.frei && !entwurf.rueckblick) verschoben?.(entwurf.titel, entwurf.uebungen.map((u) => u.id));
    spueren("leicht");
    merken();
    zeichnen();
  };
  inhalt.addEventListener("pointerdown", (event) => {
    const knopf = event.target.closest(".tr-daumen[data-tr-gehe]");
    if (!knopf || !entwurf) return;
    const leiste = knopf.parentElement;
    const daumen = [...leiste.querySelectorAll(".tr-daumen[data-tr-gehe]")];
    const von = daumen.indexOf(knopf);
    zug = { knopf, leiste, daumen, von, nach: von, x0: event.clientX, y0: event.clientY, aktivZug: false, id: event.pointerId,
      mitten: daumen.map((d) => { const b = d.getBoundingClientRect(); return b.left + b.width / 2; }),
      breite: knopf.getBoundingClientRect().width + 8 };
    zug.timer = setTimeout(() => {
      if (!zug) return;
      zug.aktivZug = true;
      knopf.classList.add("zieht");
      leiste.classList.add("sortieren");
      try { knopf.setPointerCapture(zug.id); } catch { /* ohne Fang läuft es über die Leiste weiter */ }
      spueren("leicht");
    }, ZEIT);
  });
  inhalt.addEventListener("pointermove", (event) => {
    if (!zug || event.pointerId !== zug.id) return;
    const dx = event.clientX - zug.x0;
    if (!zug.aktivZug) {
      if (Math.abs(dx) > 8 || Math.abs(event.clientY - zug.y0) > 8) { clearTimeout(zug.timer); zug = null; }
      return;
    }
    zug.knopf.style.transform = `translateX(${dx}px) scale(1.08)`;
    // Ziel ist der Platz, dessen Mitte dem Finger am nächsten liegt.
    const x = zug.mitten[zug.von] + dx;
    let nach = 0;
    zug.mitten.forEach((m, i) => { if (Math.abs(m - x) < Math.abs(zug.mitten[nach] - x)) nach = i; });
    zug.nach = nach;
    zug.daumen.forEach((d, i) => {
      if (i === zug.von) return;
      const schiebt = zug.von < nach ? (i > zug.von && i <= nach ? -1 : 0) : (i < zug.von && i >= nach ? 1 : 0);
      d.style.transform = schiebt ? `translateX(${schiebt * zug.breite}px)` : "";
    });
  });
  // Während des Ziehens darf die Seite nicht scrollen. Das geht auf iOS nur
  // über touchmove mit passive false.
  inhalt.addEventListener("touchmove", (event) => { if (zug?.aktivZug) event.preventDefault(); }, { passive: false });
  inhalt.addEventListener("pointerup", () => zugEnde(true));
  inhalt.addEventListener("pointercancel", () => zugEnde(false));
  // Ein langer Druck öffnet auf iOS sonst das Menü für das Bild.
  inhalt.addEventListener("contextmenu", (event) => { if (event.target.closest(".tr-daumen")) event.preventDefault(); });
  document.getElementById("trainingZu").addEventListener("click", schliessen);
  document.getElementById("trainingEnde").addEventListener("click", () => beenden());

  return {
    /** Startet eine Einheit. Ein laufender Entwurf derselben Einheit wird fortgesetzt. */
    starten(ei) {
      if (entwurf?.rueckblick) { entwurf = laufend; laufend = null; }
      const plan = planSpeicher.lesen();
      if (!plan) return;
      if (!(entwurf && entwurf.ei === ei && entwurf.datum === heute())) {
        if (entwurfBegonnen(entwurf)) melde(`${entwurf.titel} war noch offen und ist verworfen`);
        entwurf = entwurfNeu(plan, ei, logSpeicher.lesen(), heute());
      }
      menue = false;
      merken();
      oeffnen();
    },
    /** Ein freies Training ohne Plan. Ein offenes von heute wird fortgesetzt. `nachtrag`: es ist schon vorbei. */
    frei({ nachtrag: schonVorbei = false } = {}) {
      if (entwurf?.rueckblick) { entwurf = laufend; laufend = null; }
      if (!(entwurf?.frei && entwurf.datum === heute())) {
        if (entwurfBegonnen(entwurf)) melde(`${entwurf.titel} war noch offen und ist verworfen`);
        entwurf = { ...entwurfFrei(heute()), ...(schonVorbei ? { nachtrag: true } : {}) };
      }
      menue = false; waehlen = false; suche = "";
      merken();
      oeffnen();
    },
    /**
     * Eine fertige Einheit, die nicht im Plan steht, etwa das Training für
     * heute. Läuft wie ein freies Training: Ersetzen und Entfernen ändern den
     * Plan nicht.
     */
    einheit(e) {
      if (entwurf?.rueckblick) { entwurf = laufend; laufend = null; }
      if (entwurfBegonnen(entwurf) && !(entwurf.frei && entwurf.titel === e.titel && entwurf.datum === heute())) {
        melde(`${entwurf.titel} war noch offen und ist verworfen`);
      }
      const neu = entwurfNeu({ einheiten: [e] }, 0, logSpeicher.lesen(), heute());
      entwurf = { ...neu, ei: -1, frei: true };
      menue = false; waehlen = false; suche = "";
      merken();
      oeffnen();
    },
    /** Ein früheres Training zum Ansehen und Korrigieren. Ein laufendes bleibt erhalten. */
    ansehen(datum, einheit) {
      const alt = entwurfAusLog(logSpeicher.lesen(), datum, einheit, wunsch());
      if (!alt) return;
      if (!entwurf?.rueckblick) laufend = entwurf;
      entwurf = alt;
      menue = false; waehlen = false; suche = ""; einheitWahl = null; entwicklung = false;
      oeffnen();
    },
    /**
     * Ein neuer Stand von aussen, von der Uhr. `fuehren` bekommt den
     * laufenden Entwurf und gibt den neuen zurück. Ein offenes Blatt zeichnet
     * neu, ein geschlossenes bleibt zu.
     */
    vonAussen(fuehren) {
      if (entwurf?.rueckblick) laufend = fuehren(laufend);
      else entwurf = fuehren(entwurf);
      merken();
      if (!blatt.hidden && !entwurf?.rueckblick) zeichnen();
      const offenKnopf = document.getElementById("plOffen");
      if (offenKnopf && blatt.hidden) offenKnopf.hidden = !entwurf;
    },
    /** Auf der Uhr beendet: hier nicht noch einmal speichern, nur schliessen. */
    vonUhrBeendet(titelUhr, datum) {
      const e = entwurf?.rueckblick ? laufend : entwurf;
      if (!e || e.titel !== titelUhr || e.datum !== datum) return;
      if (entwurf?.rueckblick) laufend = null;
      else { entwurf = null; if (!blatt.hidden) schliessen(); }
      entwurfSpeicher.schreiben(null);
    },
    /** Ein offener Entwurf von heute, etwa nach einem Neustart der App. */
    offen: () => { const e = entwurf?.rueckblick ? laufend : entwurf; return e && e.datum === heute() ? e : null; },
    fortsetzen() { if (entwurf?.rueckblick) { entwurf = laufend; laufend = null; } if (entwurf) oeffnen(); },
  };
}
