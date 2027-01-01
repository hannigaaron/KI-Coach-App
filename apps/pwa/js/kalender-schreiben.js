/**
 * Trainings in den echten Kalender schreiben und verschieben.
 *
 * Geschrieben wird über `KalenderPlugin.swift`, also über EventKit. Damit
 * landet ein Termin in iCloud, Google oder Outlook, je nachdem, welcher
 * Kalender auf dem iPhone der Standard ist, und iOS gleicht ihn selbst ab.
 *
 * Drei Regeln, und jede steht auch im Plugin:
 * - Was daevo selbst eingetragen hat, verschiebt es ohne Rückfrage.
 * - Fremde Termine nur mit `bestaetigt`, also nach einem Ja. Ein Kundentermin,
 *   der still wandert, ist ein Fehler bei einem echten Menschen.
 * - Gelöscht wird nur, was daevo angelegt hat.
 *
 * Den freien Platz rechnet `freienPlatzFinden` im Kern, nie das Modell. Jede
 * Änderung kommt auf einen Stapel in `settings.kalenderAenderungen` und
 * lässt sich mit einem Satz zurücknehmen.
 *
 * Kein `document`, kein `window`: das Modul läuft auch in den Tests.
 */
import { bereichVon, foldUmlauts, freienPlatzFinden, platzText } from "@daevo/core";
import { istNativ } from "./konfig.js";
import { store } from "./storage.js";
import { nativAufruf } from "./nativ.js";
import { kalenderAbgleichen } from "./kalender-sync.js";
import { sessionsAm, tagAenderung } from "./tag-aenderung.js";

/** Muss zu NICHT_GESPEICHERT in `packages/coach/src/agent.ts` passen. */
const NICHT_GESPEICHERT = "Noch nicht gespeichert.";
const STAPEL_MAX = 20;
/** Eine Mahlzeit aus einem übernommenen Plan, "Abendessen: Lachs mit Reis". */
const MAHLZEITTITEL = /^(fruhstuck|fruehstueck|mittagessen|abendessen|snack)\s*:/;
const TRAININGSTITEL = /\b(training|gym|studio|kraft\w*|workout|einheit|volleyball|laufen|joggen|lauf|cardio|mobility)\b/;
const ART_TITEL = { strength: "Krafttraining", team_sport: "Volleyball", cardio: "Ausdauer", mobility: "Mobilität" };

const uhr = (ms) => new Date(ms).toTimeString().slice(0, 5);
const tagIso = (ms) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const tagBeginn = (iso) => new Date(`${iso}T00:00:00`).getTime();

export function kalenderAenderungen(settings = store.getSettings()) {
  return Array.isArray(settings.kalenderAenderungen) ? settings.kalenderAenderungen : [];
}

let gruppeZaehler = 0;
const gruppeNeu = () => `${Date.now()}-${++gruppeZaehler}`;

function merken(eintrag) {
  const s = store.getSettings();
  const stapel = [...kalenderAenderungen(s), { ...eintrag, am: new Date().toISOString() }].slice(-STAPEL_MAX);
  store.setSettings({ ...s, kalenderAenderungen: stapel });
}

/**
 * Was daevo in den Kalender schreiben darf. Der Nutzer hat es so gesagt:
 * nicht alles, was daevo empfiehlt, sondern ein Training, ein Termin, um den
 * er selbst bittet, oder eine einzelne dringende Aufgabe aus Todoist. Eine
 * Liste von Aufgaben als Block ("Aufgaben: Denise zuerst, dann Slide und
 * Reel") kam vorher in seinen Kalender und machte ihn voll, ohne dass er
 * darum gebeten hatte. Ein Kalender, in dem alles steht, zeigt nichts mehr.
 *
 * Der Prompt sagt dasselbe, aber ein Prompt hilft nur, bis er einmal nicht
 * greift. Deshalb prüft es auch der Code, bevor etwas geschrieben wird.
 */
export function eintragErlaubt(titel, auftrag = {}) {
  const t = foldUmlauts(String(titel || "").toLowerCase());
  const liste = /\b(zuerst|danach)\b|,\s*dann\b|(,[^,]+){2,}/.test(t) || /^(aufgaben|to ?dos?)\b.*[:,]/.test(t);
  if (liste) {
    return `${NICHT_GESPEICHERT} Eine Liste von Aufgaben trage ich nicht in deinen Kalender ein, sonst ist er so voll, dass du den Überblick verlierst. In den Kalender kommt je Termin genau eine Sache.`;
  }
  if (TRAININGSTITEL.test(t) || MAHLZEITTITEL.test(t) || auftrag.erbeten === true || auftrag.aufgabe === true) return null;
  return `${NICHT_GESPEICHERT} Von mir aus trage ich nur Trainings und dringende Aufgaben aus Todoist ein. Alles andere nur, wenn du ausdrücklich darum bittest.`;
}

/** Passt der Termin zur Suche? "training" trifft jede Art von Training. */
function passt(termin, suche) {
  const titel = foldUmlauts(String(termin.titel || "").toLowerCase());
  const s = foldUmlauts(String(suche || "training").toLowerCase());
  if (s === "training" || s === "einheit") return TRAININGSTITEL.test(titel);
  return titel.includes(s);
}

/** Der nächste passende Termin, am genannten Tag oder ab heute. */
export function terminFinden(termine, { suche, tag } = {}, jetzt = Date.now()) {
  const kandidaten = termine
    .filter((t) => !t.ganztags && passt(t, suche))
    .filter((t) => (tag ? tagIso(t.von) === tag : t.bis >= jetzt))
    .sort((a, b) => a.von - b.von);
  return kandidaten[0] ?? null;
}

/** Die Einheit aus dem Profil an diesem Tag, wenn sie nicht im Kalender steht. */
function einheitAmTag(profile, tag) {
  return sessionsAm(profile.sessions, tag)[0] ?? null;
}

function dauerAusProfil(profile) {
  const kraft = (profile.sessions || []).find((s) => s.type === "strength") ?? (profile.sessions || [])[0];
  return kraft ? { minuten: kraft.minutes, uhrzeit: kraft.startsAt, art: kraft.type } : null;
}

/** Der Kalender, den der Nutzer auf der Kalenderseite gewählt hat. Leer heisst: das Plugin wählt, Google vor iCloud. */
export function zielKalenderId(settings = store.getSettings()) {
  return typeof settings.zielKalender === "string" ? settings.zielKalender : "";
}

/** Die Kalender, in die daevo schreiben darf, mit dem, in den es gerade schreibt. Ohne Hülle leer. */
export async function schreibKalender() {
  if (!kannSchreiben()) return [];
  try {
    const r = await nativAufruf("Kalender", "schreibKalender", { kalender: zielKalenderId() });
    return Array.isArray(r?.kalender) ? r.kalender : [];
  } catch {
    return [];
  }
}

const ART_NAME = { google: "Google", icloud: "iCloud", outlook: "Outlook", lokal: "Auf dem iPhone", andere: "Kalender" };

/** Eine Zeile je Kalender für die Auswahl: "Google, aaron@…". */
export function kalenderWahlText(k) {
  const art = ART_NAME[k.art] || "Kalender";
  return k.titel && k.titel !== k.quelle ? `${art}, ${k.titel}` : `${art}, ${k.quelle || k.titel}`;
}

export function kannSchreiben() {
  return istNativ() && store.getSettings().appleKalender === true;
}

const NUR_IPHONE = "Eintragen kann ich nur in der iPhone App mit verbundenem Kalender. Verbinden kannst du ihn im Profil unter Verbindungen.";
const RUECKNAHME = "Sag „mach die Kalenderänderung rückgängig“, dann kommt es zurück.";

async function neuLesen() {
  try { await kalenderAbgleichen({ zwang: true }); } catch { /* der Stand von vorher bleibt */ }
}

/** Gibt einen Satz zurück, wenn nicht verschoben werden darf, sonst null. */
function darfVerschieben(t, auftrag) {
  if (!t.eid || t.schreibbar === false) {
    return `${NICHT_GESPEICHERT} \u201e${t.titel}\u201c liegt in einem Kalender, in den daevo nicht schreiben darf.`;
  }
  if (!t.daevo && auftrag.bestaetigt !== true) {
    return `${NICHT_GESPEICHERT} \u201e${t.titel}\u201c hat nicht daevo eingetragen. Soll ich ihn verschieben? Sag ja, dann mache ich es.`;
  }
  return null;
}

async function verschiebenNativ(t, platz, bestaetigt, gruppe) {
  try {
    await nativAufruf("Kalender", "verschieben", { eid: t.eid, alt: t.von, von: platz.von, bis: platz.bis, bestaetigt });
  } catch (e) {
    return `${NICHT_GESPEICHERT} Verschieben ging nicht: ${e?.message || e}`;
  }
  merken({ art: "verschoben", eid: t.eid, titel: t.titel, vorher: { von: t.von, bis: t.bis }, nachher: { von: platz.von, bis: platz.bis }, gruppe });
  return null;
}

/**
 * "Verschieb den Termin mit Kunde XY auf Freitag 14 Uhr". Das Ziel nennt der
 * Nutzer, also gilt es genau, auch bei einem fremden Termin: die Bitte ist
 * das Ja. Liegt dort ein Training, wandert das Training an den nächsten
 * freien Platz, denn genau das ist die zweite Hälfte dieses Satzes. Ein
 * Training, das daevo eingetragen hat, ohne Rückfrage, ein fremdes nur mit
 * Vorschlag. Liegt dort etwas anderes, wird nichts geschrieben: zwei
 * Kundentermine übereinander legt daevo nicht still an.
 */
async function anGenauesZiel(alt, auftrag, { termine, profile, jetzt }) {
  const dauer = alt.bis - alt.von;
  const tag = auftrag.zielTag || tagIso(alt.von);
  const zeit = auftrag.zielUhrzeit || uhr(alt.von);
  const von = tagBeginn(tag) + (Number(zeit.slice(0, 2)) * 60 + Number(zeit.slice(3, 5))) * 60000;
  const ziel = { tag, von, bis: von + dauer };
  if (von < jetzt) return `${NICHT_GESPEICHERT} ${platzText(ziel)} liegt in der Vergangenheit.`;
  const im = termine.filter((t) => !t.ganztags && t.uid !== alt.uid && t.von < ziel.bis && t.bis > ziel.von);
  const fremd = im.find((t) => !passt(t, "training"));
  if (fremd) {
    return `${NICHT_GESPEICHERT} Um ${zeit} liegt schon \u201e${fremd.titel}\u201c. Soll ich \u201e${alt.titel}\u201c trotzdem dorthin legen oder eine andere Zeit nehmen?`;
  }
  if (!kannSchreiben()) return `${NICHT_GESPEICHERT} ${NUR_IPHONE}`;
  const pruefung = darfVerschieben(alt, auftrag);
  if (pruefung) return pruefung;
  const gruppe = gruppeNeu();
  const fehler = await verschiebenNativ(alt, ziel, auftrag.bestaetigt === true, gruppe);
  if (fehler) return fehler;
  const saetze = [`Verschoben: \u201e${alt.titel}\u201c von ${platzText(alt)} auf ${platzText(ziel)}.`];

  const training = im.find((t) => passt(t, "training"));
  if (training) {
    const belegt = [...termine.filter((t) => t.uid !== alt.uid && t.uid !== training.uid), { ...alt, ...ziel }];
    const platz = freienPlatzFinden({
      termine: belegt, profile,
      wunsch: { minuten: Math.round((training.bis - training.von) / 60000), ab: Math.max(jetzt, tagBeginn(tag)), uhrzeit: uhr(training.von) },
    });
    if (!platz) {
      saetze.push(`Dein \u201e${training.titel}\u201c liegt jetzt darunter, und in den nächsten sieben Tagen finde ich keinen freien Platz dafür.`);
    } else if (training.daevo && training.eid && training.schreibbar !== false) {
      const f = await verschiebenNativ(training, platz, false, gruppe);
      saetze.push(f ? `Dein Training liegt jetzt darunter. ${f}` : `Dein \u201e${training.titel}\u201c lag dort und steht jetzt am ${platzText(platz)}.`);
    } else {
      saetze.push(`Dort lag dein \u201e${training.titel}\u201c. Frei wäre ${platzText(platz)}. Soll ich es dorthin legen?`);
    }
  }
  await neuLesen();
  return `${saetze.join(" ")} ${RUECKNAHME}`;
}

/**
 * Ein Termin, den daevo eingetragen hat, geht ohne Rückfrage raus: er ist
 * daevos eigener, und eine Frage dazu ist eine Aufgabe mehr für den
 * Nutzer. Fremde Termine löscht daevo nie, das prüft auch das Plugin.
 */
async function terminLoeschen(t) {
  if (!t) return `${NICHT_GESPEICHERT} Ich finde dieses Training nicht im Kalender.`;
  if (!t.daevo) {
    return `${NICHT_GESPEICHERT} \u201e${t.titel}\u201c hat nicht daevo eingetragen, und fremde Termine lösche ich nicht. Verschieben kann ich ihn, wenn du sagst wohin.`;
  }
  if (!/training|gym|studio|workout|ganzkörper|ganzkoerper|oberkörper|oberkoerper|unterkörper|unterkoerper|push|pull|beine|volleyball|laufen|cardio|mobility/i.test(String(t.titel || "")) || bereichVon(String(t.titel || "")) === "karriere") {
    return `${NICHT_GESPEICHERT} \u201e${t.titel}\u201c sieht nicht nach einem Training aus, deshalb lösche ich ihn nicht.`;
  }
  if (!kannSchreiben()) return `${NICHT_GESPEICHERT} ${NUR_IPHONE}`;
  try {
    await nativAufruf("Kalender", "loeschen", { eid: t.eid, alt: t.von });
  } catch (e) {
    return `${NICHT_GESPEICHERT} Löschen ging nicht: ${e?.message || e}`;
  }
  merken({ art: "geloescht", eid: t.eid, titel: t.titel, vorher: { von: t.von, bis: t.bis }, gruppe: gruppeNeu() });
  await neuLesen();
  return `Gelöscht: \u201e${t.titel}\u201c am ${platzText(t)} ist aus dem Kalender. ${RUECKNAHME}`;
}

/**
 * Führt einen Auftrag aus `kalenderAuftragAus` oder vom Modell aus. Gibt
 * immer einen Satz zurück. Hat er nichts geschrieben, beginnt er mit
 * NICHT_GESPEICHERT, damit der Coach nicht "eingetragen" sagt.
 */
export async function kalenderTermin(auftrag = {}, { jetzt = Date.now() } = {}) {
  const aktion = auftrag.aktion || "vorschlagen";
  if (aktion === "rueckgaengig") return zuruecknehmen();

  const profile = store.getProfile();
  const termine = store.getKalender().termine || [];
  const alt = aktion === "eintragen" ? null
    : auftrag.eid ? termine.find((t) => t.eid === auftrag.eid && Math.abs(t.von - Number(auftrag.beginn)) < 60000) ?? null
    : terminFinden(termine, auftrag, jetzt);
  if (auftrag.eid && !alt) return `${NICHT_GESPEICHERT} Das Training steht nicht mehr im Kalender.`;
  if (aktion === "loeschen") return terminLoeschen(alt);
  const vorbild = alt ? null : (auftrag.tag ? einheitAmTag(profile, auftrag.tag) : null) ?? dauerAusProfil(profile);
  const minuten = auftrag.minuten
    ?? (alt ? Math.round((alt.bis - alt.von) / 60000) : (vorbild?.minutes ?? vorbild?.minuten));
  if (!minuten) {
    return `${NICHT_GESPEICHERT} Wie lange soll das Training dauern? Im Profil steht keine Einheit, an der ich mich orientieren kann.`;
  }
  const uebernommen = !auftrag.minuten && !alt ? ` Die Dauer von ${minuten} Minuten ist aus deinem Trainingsplan übernommen.` : "";
  const titel = auftrag.titel || alt?.titel || ART_TITEL[vorbild?.type ?? vorbild?.art] || "Training";

  if (aktion === "eintragen") {
    const verbot = eintragErlaubt(titel, auftrag);
    if (verbot) return verbot;
  }

  if (alt && aktion === "verschieben" && (auftrag.zielTag || auftrag.zielUhrzeit)) {
    return anGenauesZiel(alt, auftrag, { termine, profile, jetzt });
  }

  // Fester Wunsch beim Eintragen: genau dort oder gar nicht, statt still
  // eine andere Zeit zu nehmen.
  let platz;
  if (aktion === "eintragen" && auftrag.uhrzeit) {
    const tag = auftrag.tag || tagIso(jetzt);
    const von = tagBeginn(tag) + (Number(auftrag.uhrzeit.slice(0, 2)) * 60 + Number(auftrag.uhrzeit.slice(3, 5))) * 60000;
    const bis = von + minuten * 60000;
    const kollision = termine.find((t) => !t.ganztags && t.von < bis && t.bis > von);
    if (kollision) {
      const frei = freienPlatzFinden({ termine, profile, wunsch: { minuten, ab: tagBeginn(tag), tage: 3, uhrzeit: auftrag.uhrzeit } });
      return `${NICHT_GESPEICHERT} Um ${auftrag.uhrzeit} liegt schon „${kollision.titel}“.`
        + (frei ? ` Frei wäre ${platzText(frei)}. Soll ich es dort eintragen?` : " In den nächsten drei Tagen finde ich keinen freien Platz.");
    }
    platz = { tag, von, bis };
  } else {
    // Wer sagt, dass er es an einem Tag nicht schafft, will einen anderen Tag.
    // Bei einer Überschneidung zählt derselbe Tag noch: das Training soll
    // nur dem neuen Termin ausweichen, nicht ausfallen.
    const ab = alt && auftrag.konflikt ? Math.max(jetzt, tagBeginn(tagIso(alt.von)))
      : alt ? Math.max(jetzt, tagBeginn(tagIso(alt.von)) + 86400000)
      // Steht das Training nicht im Kalender, gilt trotzdem der gewünschte Tag.
      : aktion === "verschieben" && auftrag.zielTag ? Math.max(jetzt, tagBeginn(auftrag.zielTag))
      : aktion === "verschieben" && auftrag.tag ? Math.max(jetzt, tagBeginn(auftrag.tag) + 86400000)
      : Math.max(jetzt, auftrag.tag ? tagBeginn(auftrag.tag) : jetzt);
    const uhrzeit = auftrag.uhrzeit || (!alt && auftrag.zielUhrzeit) || (alt ? uhr(alt.von) : vorbild?.startsAt ?? vorbild?.uhrzeit);
    platz = freienPlatzFinden({ termine, profile, wunsch: { minuten, ab, uhrzeit, ...(alt ? { ohneUid: alt.uid } : {}) } });
    if (!platz) return `${NICHT_GESPEICHERT} In den nächsten sieben Tagen finde ich keinen freien Platz für ${minuten} Minuten.`;
  }

  if (aktion === "vorschlagen") return `Frei wäre ${platzText(platz)}.${uebernommen} Soll ich es eintragen?`;
  // Ohne iPhone Kalender steht das Training in daevo selbst. Vorher hieß es
  // hier "geht nur in der iPhone App", obwohl daevo eigene Termine führt.
  if (!kannSchreiben()) {
    const { terminAnlegen, terminAendern } = await import("./kalender-bearbeiten.js");
    const eigen = alt && aktion === "verschieben" ? await terminAendern(alt, { von: platz.von, bis: platz.bis }) : await terminAnlegen({ titel, von: platz.von, bis: platz.bis });
    if (!eigen.ok) return `${NICHT_GESPEICHERT} ${eigen.text}`;
    return `${aktion === "verschieben" ? "Verschoben" : "Eingetragen"}: ${titel}, ${platzText(platz)}.`;
  }

  if (alt && aktion === "verschieben") {
    const pruefung = darfVerschieben(alt, auftrag);
    if (pruefung) return `${pruefung} Frei wäre ${platzText(platz)}.`;
    const fehler = await verschiebenNativ(alt, platz, auftrag.bestaetigt === true, gruppeNeu());
    if (fehler) return fehler;
    await neuLesen();
    return `Verschoben: \u201e${alt.titel}\u201c von ${platzText(alt)} auf ${platzText(platz)}. ${RUECKNAHME}`;
  }

  try {
    const r = await nativAufruf("Kalender", "anlegen", { titel, von: platz.von, bis: platz.bis, kalender: zielKalenderId() });
    merken({ art: "angelegt", eid: r?.eid || "", titel, nachher: { von: platz.von, bis: platz.bis }, gruppe: gruppeNeu(),
      ...(auftrag.aufgabeId ? { aufgabeId: auftrag.aufgabeId } : {}) });
    await neuLesen();
    return `Eingetragen: „${titel}“ am ${platzText(platz)}${r?.kalender ? ` im Kalender ${r.kalender}` : ""}.${uebernommen} ${RUECKNAHME}`;
  } catch (e) {
    return `${NICHT_GESPEICHERT} Eintragen ging nicht: ${e?.message || e}`;
  }
}

/**
 * Trägt ein schon gemachtes Training in den Kalender, wenn dort zu der Zeit
 * noch keins steht. Für Trainings von der Uhr, die niemand vorher geplant
 * hatte: wer seinen Tag im Kalender liest, soll sehen, dass trainiert wurde.
 * Liegt schon ein Training im Zeitraum, bleibt der Kalender, wie er ist.
 */
export async function trainingNachtragen({ tag, uhrzeit, minuten, art, name = "", notiz = "Von der Apple Watch, eingetragen von daevo." }) {
  if (!kannSchreiben() || !tag || !uhrzeit || !minuten) return null;
  const von = tagBeginn(tag) + (Number(uhrzeit.slice(0, 2)) * 60 + Number(uhrzeit.slice(3, 5))) * 60000;
  const bis = von + Math.round(minuten) * 60000;
  const termine = store.getKalender().termine || [];
  const schonDa = termine.some((t) => t.von < bis && t.bis > von && (t.daevo || /training|gym|studio|volleyball|laufen|workout/i.test(foldUmlauts(String(t.titel || "").toLowerCase()))));
  if (schonDa) return null;
  const titel = `Training: ${name || ART_TITEL[art] || "Training"}`;
  const r = await nativAufruf("Kalender", "anlegen", { titel, von, bis, notiz, kalender: zielKalenderId() });
  merken({ art: "angelegt", eid: r?.eid || "", titel, nachher: { von, bis }, gruppe: gruppeNeu() });
  await neuLesen();
  return r?.eid || "";
}

/**
 * Nimmt den letzten Auftrag zurück. Hat er zwei Termine bewegt, etwa den
 * Kunden und das Training dahinter, kommen beide zurück: der Nutzer hat
 * einen Satz gesagt und nimmt einen Satz zurück.
 */
export async function zuruecknehmen() {
  const stapel = kalenderAenderungen();
  const letzte = stapel[stapel.length - 1];
  if (!letzte) return `${NICHT_GESPEICHERT} daevo hat noch nichts im Kalender geändert, das ich zurücknehmen könnte.`;
  if (!kannSchreiben()) return `${NICHT_GESPEICHERT} ${NUR_IPHONE}`;
  const saetze = [];
  let rest = stapel;
  while (rest.length) {
    const e = rest[rest.length - 1];
    if (e !== letzte && (!letzte.gruppe || e.gruppe !== letzte.gruppe)) break;
    const satz = await eineZuruecknehmen(e);
    if (satz.startsWith(NICHT_GESPEICHERT)) { saetze.push(satz); break; }
    saetze.push(satz);
    rest = rest.slice(0, -1);
    const s = store.getSettings();
    store.setSettings({ ...s, kalenderAenderungen: rest });
  }
  await neuLesen();
  return saetze.join(" ");
}

async function eineZuruecknehmen(letzte) {
  try {
    if (letzte.art === "angelegt") {
      await nativAufruf("Kalender", "loeschen", { eid: letzte.eid, alt: letzte.nachher.von });
    } else if (letzte.art === "geloescht") {
      await nativAufruf("Kalender", "anlegen", { titel: letzte.titel, von: letzte.vorher.von, bis: letzte.vorher.bis, kalender: zielKalenderId() });
    } else {
      // Der Nutzer hat beim Verschieben schon ja gesagt, zurück braucht kein zweites.
      await nativAufruf("Kalender", "verschieben", {
        eid: letzte.eid, alt: letzte.nachher.von, von: letzte.vorher.von, bis: letzte.vorher.bis, bestaetigt: true,
      });
    }
  } catch (e) {
    return `${NICHT_GESPEICHERT} Zurücknehmen ging nicht: ${e?.message || e}`;
  }
  if (letzte.art === "geloescht") return `Zurückgenommen: „${letzte.titel}“ steht wieder am ${platzText(letzte.vorher)}.`;
  return letzte.art === "angelegt"
    ? `Zurückgenommen: „${letzte.titel}“ am ${platzText(letzte.nachher)} ist wieder aus dem Kalender.`
    : `Zurückgenommen: „${letzte.titel}“ steht wieder am ${platzText(letzte.vorher)}.`;
}

/**
 * "Umplanen" aus der Mitteilung der Kalenderwache, `KalenderWache` in
 * `KalenderPlugin.swift`. Erst neu lesen, denn die Mitteilung kann Stunden
 * alt sein und der Störer längst verschoben. Steht das Training nicht mehr
 * im Konflikt, bleibt es, wo es ist.
 */
export async function konfliktUmplanen({ eid, von }, { jetzt = Date.now() } = {}) {
  await neuLesen();
  const termine = store.getKalender().termine || [];
  const training = termine.find((t) => t.eid === eid && Math.abs(t.von - Number(von)) < 60000);
  if (!training) return `${NICHT_GESPEICHERT} Das Training steht nicht mehr im Kalender.`;
  const stoerer = termine.find((t) => t.uid !== training.uid && !t.ganztags && t.von < training.bis && t.bis > training.von);
  if (!stoerer) return `Dein \u201e${training.titel}\u201c überschneidet sich nicht mehr und bleibt am ${platzText(training)}.`;
  return kalenderTermin({ aktion: "verschieben", eid, beginn: training.von, konflikt: true }, { jetzt });
}

/**
 * Die Frage nach zwei überschneidenden Terminen, aus dem frischen Stand des
 * Kalenders und nicht aus dem Text der Mitteilung. Gibt `status` "ok" mit dem
 * Satz für den Chat zurück, sonst "weg" oder "geloest" mit einem Satz für eine
 * kurze Meldung. Die Zeile nennt beide Termine mit Tag, Datum und Uhrzeit, denn
 * der Coach braucht Titel und Tag, um den richtigen Termin zu finden, und bei
 * einer Serie hilft nur das Datum.
 */
export async function termineFragen({ eid, idb, von, vonB } = {}) {
  await neuLesen();
  const termine = store.getKalender().termine || [];
  const finde = (kennung, beginn) => termine.find((t) => t.eid === kennung && Math.abs(t.von - Number(beginn)) < 60000);
  const a = finde(eid, von);
  const b = finde(idb, vonB);
  if (!a || !b) return { status: "weg", text: "Diese Termine stehen nicht mehr in deinem Kalender. Hat sich erledigt." };
  if (!(a.von < b.bis && b.von < a.bis)) return { status: "geloest", text: "Die beiden Termine überschneiden sich nicht mehr. Hat sich erledigt." };
  const tag = new Intl.DateTimeFormat("de-DE", { weekday: "short", day: "numeric", month: "numeric" });
  const zeit = (t) => `${tag.format(new Date(t.von))}, ${uhr(t.von)} bis ${uhr(t.bis)}`;
  return {
    status: "ok",
    text: `Zwei Termine überschneiden sich: \u201e${a.titel}\u201c (${zeit(a)}) und \u201e${b.titel}\u201c (${zeit(b)}).\n\n`
      + "Welchen soll ich verschieben, und wohin? Wenn es so gewollt ist, sag einfach, dass es passt.",
  };
}

/**
 * Eine feste Trainingseinheit im Profil wurde geändert, etwa Montag 17 Uhr
 * auf Dienstag 18 Uhr. Die Termine, die daevo dafür in den nächsten vier
 * Wochen eingetragen hat, wandern mit, jeweils in derselben Woche. Fremde
 * Termine bleiben, wie bei jedem Schreiben ohne Bitte.
 */
export async function einheitImKalenderAnpassen(alt, neu, { jetzt = Date.now() } = {}) {
  if (!kannSchreiben()) return { anzahl: 0, nurIphone: true };
  const termine = store.getKalender().termine || [];
  const ende = jetzt + 28 * 86400000;
  const passend = termine.filter((t) => t.daevo && t.eid && !t.ganztags && t.von >= jetzt && t.von < ende
    && new Date(t.von).getDay() === alt.weekday && uhr(t.von) === alt.startsAt);
  // Montag als Wochenanfang: Sonntag liegt am Ende der Woche, nicht davor.
  const wochenIndex = (tag) => (tag + 6) % 7;
  const gruppe = gruppeNeu();
  let anzahl = 0;
  for (const t of passend) {
    const tag = tagBeginn(tagIso(t.von)) + (wochenIndex(neu.weekday) - wochenIndex(alt.weekday)) * 86400000;
    const [h, m] = neu.startsAt.split(":").map(Number);
    const d = new Date(tag); d.setHours(h, m, 0, 0);
    const von = d.getTime();
    if (von < jetzt) continue;
    const fehler = await verschiebenNativ(t, { von, bis: von + neu.minutes * 60000 }, false, gruppe);
    if (!fehler) anzahl++;
  }
  if (anzahl) await neuLesen();
  return { anzahl };
}

/**
 * Der Trainingsplan aus dem Profil steht auch im echten Kalender.
 *
 * Vorher stand "Krafttraining 14:00" nur in daevo, und wer seinen Tag im
 * Google Kalender liest, sah nichts davon. Was daevo plant, muss dort stehen,
 * sonst taugt es nicht. Für die nächsten 14 Tage wird jede Einheit aus dem
 * Profil eingetragen, an der Uhrzeit des Profils. Liegt dort ein Termin,
 * weicht das Training auf den nächsten freien Platz desselben Tages, nie der
 * Termin (Regel des Nutzers).
 *
 * Nichts wird doppelt angelegt: steht innerhalb einer Stunde schon ein
 * Training im Kalender, von daevo oder der Nutzer selbst, bleibt es dabei.
 * Was der Nutzer danach löscht, legt daevo nicht wieder an, `settings.planKalender`
 * merkt sich je Tag und Einheit, dass es schon einmal dort stand. Läuft bei
 * jeder Änderung am Plan und höchstens alle drei Stunden sonst.
 */
const PLAN_TAGE = 14;
const PLAN_ABSTAND_MS = 3 * 3600000;

export function planUnterschrift(profile) {
  // Mit dem, was unter Mein Plan auf einen anderen Tag gelegt wurde.
  const verlegt = Object.entries(store.getSettings().tagAenderung ?? {})
    .filter(([, ae]) => ae.planEinheit || ae.planWeg).map(([t, ae]) => [t, ae.planEinheit ? ae.planUm : 0, ae.planMin]).sort();
  return JSON.stringify([(profile?.sessions || []).map((s) => [s.type, s.weekday, s.startsAt, s.minutes]), verlegt]);
}

export async function planInDenKalender({ jetzt = Date.now(), zwang = false } = {}) {
  if (!kannSchreiben()) return { angelegt: 0, entfernt: 0 };
  const profile = store.getProfile();
  const sessions = (profile?.sessions || []).filter((x) => /^\d{1,2}:\d{2}$/.test(String(x.startsAt || "")) && Number(x.minutes) > 0);
  // Nur an Tagen, an denen eine Einheit verlegt wurde, zählt die Änderung des
  // Tages. Eine nur verschobene Uhrzeit gilt in der Zeitleiste von daevo.
  const amTag = (tag) => {
    const ae = tagAenderung(tag);
    const w = new Date(`${tag}T12:00:00`).getDay();
    return ae.planEinheit || ae.planWeg ? sessionsAm(sessions, tag) : sessions.filter((e) => e.weekday === w);
  };
  const stand = store.getSettings().planKalender || {};
  const sig = planUnterschrift(profile);
  if (!zwang && stand.sig === sig && jetzt - (stand.at || 0) < PLAN_ABSTAND_MS) return { angelegt: 0, entfernt: 0, uebersprungen: true };

  const termine = store.getKalender().termine || [];
  const keys = { ...(stand.keys || {}) };
  let angelegt = 0, entfernt = 0;

  // Einheiten, die es im Profil nicht mehr gibt: ihre Termine, die daevo
  // angelegt hat und die noch dort stehen, wo daevo sie hingelegt hat, gehen
  // wieder raus. Ein verschobener Termin gehört dem Nutzer.
  const gibtEs = (tag, w, u, art) => amTag(tag).some((x) => x.weekday === w && x.startsAt === u && x.type === art);
  for (const [key, eintrag] of Object.entries(keys)) {
    const [tag, w, u, art] = key.split("|");
    if (tagBeginn(tag) + 86400000 < jetzt) { delete keys[key]; continue; }
    if (gibtEs(tag, Number(w), u, art) || !eintrag?.eid) continue;
    const t = termine.find((x) => x.eid === eintrag.eid);
    delete keys[key];
    // Nur ein Training von daevo geht von selbst wieder raus, nie ein anderer Termin.
    if (!t || !t.daevo || !/^training/i.test(String(t.titel || "")) || Math.abs(t.von - eintrag.von) > 60000 || t.von < jetzt) continue;
    try { await nativAufruf("Kalender", "loeschen", { eid: eintrag.eid, alt: eintrag.von }); entfernt++; } catch { /* schon weg */ }
  }

  for (let i = 0; i < PLAN_TAGE; i++) {
    const d = new Date(jetzt); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i);
    const tag = tagIso(d.getTime());
    for (const x of amTag(tag)) {
      let von = tagBeginn(tag) + (Number(x.startsAt.slice(0, 2)) * 60 + Number(x.startsAt.slice(3, 5))) * 60000;
      let bis = von + Number(x.minutes) * 60000;
      const key = `${tag}|${x.weekday}|${x.startsAt}|${x.type}`;
      if (bis <= jetzt || keys[key]) continue;
      const schonDa = termine.some((t) => !t.ganztags && Math.abs(t.von - von) <= 3600000
        && (t.daevo || bereichVon(String(t.titel || "")) === "fitness"));
      if (schonDa) { keys[key] = { eid: "", von }; continue; }
      // Ein Termin bleibt, wo er ist. Liegt die Einheit auf einem, weicht das
      // Training: an den nächsten freien Platz am selben Tag, so nah wie möglich
      // an der Uhrzeit. Gibt es dort keinen, wird nichts angelegt.
      const puffer = 15 * 60000;
      const belegt = termine.some((t) => !t.ganztags && t.frei !== true && t.von < bis + puffer && t.bis > von - puffer);
      if (belegt) {
        const platz = freienPlatzFinden({
          termine, profile,
          wunsch: { minuten: Number(x.minutes), ab: Math.max(jetzt, tagBeginn(tag)), tage: 1, uhrzeit: x.startsAt },
        });
        if (!platz || platz.tag !== tag) continue;
        von = platz.von; bis = platz.bis;
      }
      try {
        const titel = `Training: ${ART_TITEL[x.type] || "Training"}`;
        const r = await nativAufruf("Kalender", "anlegen", { titel, von, bis, notiz: "Aus deinem Trainingsplan in daevo.", kalender: zielKalenderId() });
        keys[key] = { eid: r?.eid || "", von };
        angelegt++;
      } catch { /* ohne Zugriff bleibt es beim nächsten Lauf offen */ }
    }
  }
  store.setSettings({ ...store.getSettings(), planKalender: { sig, at: jetzt, keys } });
  if (angelegt || entfernt) await neuLesen();
  return { angelegt, entfernt };
}

/**
 * Eine einmalige Erinnerung zusätzlich als Termin von 15 Minuten in den
 * Standardkalender des iPhones, also dorthin, wo auch die Trainings landen.
 * Wer seinen Tag im Google Kalender liest, sieht sie dort, und die Mitteilung
 * von daevo kommt trotzdem. Ohne verbundenen Kalender null, still: die
 * Mitteilung ist das Wesentliche, der Termin eine Zugabe.
 */
export async function erinnerungEintragen({ text, datum, uhrzeit }) {
  if (!kannSchreiben() || !datum || !uhrzeit) return null;
  const von = tagBeginn(datum) + (Number(uhrzeit.slice(0, 2)) * 60 + Number(uhrzeit.slice(3, 5))) * 60000;
  try {
    const r = await nativAufruf("Kalender", "anlegen", {
      titel: `Erinnerung: ${text}`, von, bis: von + 15 * 60000, notiz: "Erinnerung von daevo.", kalender: zielKalenderId(),
    });
    await neuLesen();
    return { eid: r?.eid || "", von, kalender: r?.kalender || "" };
  } catch {
    return null;
  }
}

/** Nimmt den Termin einer gelöschten Erinnerung wieder aus dem Kalender. */
export async function erinnerungAustragen(kalender) {
  if (!kalender?.eid || !istNativ()) return;
  try {
    await nativAufruf("Kalender", "loeschen", { eid: kalender.eid, alt: kalender.von });
    await neuLesen();
  } catch { /* schon weg oder kein Zugriff, die Erinnerung ist trotzdem gelöscht */ }
}

const MAHLZEIT_NAME = { fruehstueck: "Frühstück", mittagessen: "Mittagessen", snack: "Snack", abendessen: "Abendessen" };

/**
 * Übernommene Mahlzeiten als Termine in den Kalender, "Abendessen: Lachs mit
 * Reis" zur eigenen Essenszeit. Je Tag und Art steht höchstens ein Termin
 * von daevo: wer den Plan neu übernimmt, bekommt den alten Termin ersetzt
 * und nicht einen zweiten daneben. Was der Nutzer verschoben hat, bleibt.
 * Mahlzeiten liegen auch über anderen Terminen, denn gegessen wird trotzdem,
 * und ein Kalender, in dem das Mittagessen fehlt, weil um 12:30 ein Call ist,
 * hilft beim Planen nicht.
 */
export async function mahlzeitenEinplanen(liste, { jetzt = Date.now() } = {}) {
  if (!kannSchreiben()) return { angelegt: 0, ersetzt: 0, ohneKalender: true };
  const stand = { ...(store.getSettings().mahlzeitKalender || {}) };
  const termine = store.getKalender().termine || [];
  let angelegt = 0, ersetzt = 0;
  for (const m of liste) {
    if (!m?.tag || !/^\d{1,2}:\d{2}$/.test(String(m.uhrzeit || ""))) continue;
    const von = tagBeginn(m.tag) + (Number(m.uhrzeit.split(":")[0]) * 60 + Number(m.uhrzeit.split(":")[1])) * 60000;
    if (von < jetzt) continue;
    const key = `${m.tag}|${m.art}`;
    const alt = stand[key];
    if (alt?.eid) {
      const t = termine.find((x) => x.eid === alt.eid);
      if (t && Math.abs(t.von - alt.von) <= 60000) {
        try { await nativAufruf("Kalender", "loeschen", { eid: alt.eid, alt: alt.von }); ersetzt++; } catch { /* schon weg */ }
      } else if (t) {
        continue; // selbst verschoben: gehört dem Nutzer
      }
    }
    try {
      const titel = `${MAHLZEIT_NAME[m.art] || "Essen"}: ${m.name}`;
      const r = await nativAufruf("Kalender", "anlegen", {
        titel, von, bis: von + (Number(m.minuten) || 30) * 60000,
        notiz: m.notiz || "Aus deinem Essensplan in daevo.", kalender: zielKalenderId(),
      });
      stand[key] = { eid: r?.eid || "", von, titel };
      angelegt++;
    } catch { /* ohne Zugriff bleibt es offen */ }
  }
  // Vergangene Einträge fallen raus, sonst wächst die Liste ohne Ende.
  for (const [k, v] of Object.entries(stand)) if ((v?.von ?? 0) + 86400000 < jetzt) delete stand[k];
  store.setSettings({ ...store.getSettings(), mahlzeitKalender: stand });
  if (angelegt || ersetzt) await neuLesen();
  return { angelegt, ersetzt };
}
