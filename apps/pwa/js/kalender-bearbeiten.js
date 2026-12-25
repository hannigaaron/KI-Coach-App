/**
 * Termine aus der Kalenderansicht anlegen, ändern, verschieben und löschen.
 *
 * Zwei Wege, und der Nutzer merkt den Unterschied nur an einer Zeile:
 *
 * - In der iPhone App mit verbundenem Kalender geht jede Änderung über
 *   `KalenderPlugin.swift` in EventKit. Dort liegt der Termin im echten
 *   Kalender, und iOS gleicht ihn mit Google oder Outlook ab, wenn der
 *   Kalender dort liegt. Eine eigene Anbindung je Anbieter braucht es nicht.
 * - Im Browser, in der Demo und ohne verbundenen Kalender liegt der Termin
 *   nur in daevo, als Quelle "daevo". Er zählt überall in der App mit,
 *   Briefing, Überschneidungen, Mahlzeiten, aber er steht in keinem
 *   anderen Kalender. Das sagt die Ansicht dazu.
 *
 * Was in der Ansicht der Nutzer selbst tut, ist das Ja. Deshalb geht
 * `bestaetigt` mit, auch bei fremden Terminen. Bei einer Serie ändert sich
 * nur dieses eine Vorkommen.
 *
 * Kein `document`, kein `window`: das Modul läuft auch in den Tests.
 */
import { istNativ } from "./konfig.js";
import { store } from "./storage.js";
import { nativAufruf } from "./nativ.js";
import { kannSchreiben, zielKalenderId } from "./kalender-schreiben.js";
import { kalenderAbgleichen } from "./kalender-sync.js";
import { kalenderFenster, kalenderTermineSetzen } from "./assistant.js";

export const LOKAL_QUELLE = "daevo";

/** Woher ein Termin kommt: von daevo (lokal oder im Kalender angelegt) oder von aussen. */
export function terminHerkunft(t) {
  if (t.quelle === LOKAL_QUELLE) return "lokal";
  if (t.daevo) return "daevo";
  return "fremd";
}

/**
 * Ob sich ein Termin hier ändern lässt, und wenn nicht, warum. Der Grund steht
 * in der Ansicht, damit ein gesperrter Termin nicht wie ein kaputter aussieht.
 */
export function bearbeitbar(t, nativ = kannSchreiben()) {
  if (t.quelle === LOKAL_QUELLE) return { ja: true };
  if (nativ && t.eid) {
    return t.schreibbar === false
      ? { ja: false, grund: "Dieser Kalender ist auf deinem iPhone nur lesbar." }
      : { ja: true };
  }
  const woher = t.quelle ? `aus „${t.quelle}“` : "von aussen";
  return { ja: false, grund: `Dieser Termin kommt ${woher}. In der iPhone App mit verbundenem Kalender kannst du ihn ändern.` };
}

/** Ob neue Termine im echten Kalender landen oder nur in daevo. */
export function zielText(nativ = kannSchreiben()) {
  return nativ
    ? "Landet in deinem Kalender auf dem iPhone und gleicht sich mit Google oder Outlook ab."
    : "Bleibt in daevo. Im echten Kalender steht er erst, wenn du in der iPhone App deinen Kalender verbindest.";
}

const neueKennung = () => `daevo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function pruefen({ titel, von, bis, ganztags }) {
  if (!String(titel ?? "").trim()) return "Gib dem Termin einen Titel.";
  if (!Number.isFinite(von) || !Number.isFinite(bis)) return "Beginn und Ende fehlen.";
  if (bis <= von) return "Das Ende liegt vor dem Beginn.";
  if (ganztags) return bis - von > 60 * 86400000 ? "Länger als 60 Tage trage ich nichts am Stück ein." : "";
  // Eine Stunde Luft: am Tag der Zeitumstellung hat ein ganzer Tag 25.
  if (bis - von > 25 * 3600000) return "Ein Termin mit Uhrzeit dauert höchstens einen Tag. Ganze Tage sagst du mir im Chat, zum Beispiel: Urlaub von Montag bis Freitag.";
  return "";
}

function lokaleTermine() {
  return (store.getKalender().termine || []).filter((t) => t.quelle === LOKAL_QUELLE);
}

/** Schreibt die lokalen Termine zurück. Ausserhalb des Fensters fällt der Speicher sie sonst still heraus. */
function lokalSetzen(liste) {
  kalenderTermineSetzen(LOKAL_QUELLE, liste.map(({ quelle, ...rest }) => rest), { art: "lokal" });
}

function imFenster(von, bis) {
  const f = kalenderFenster();
  return bis > f.von && von < f.bis;
}

async function nachNativ(methode, daten) {
  try {
    const r = await nativAufruf("Kalender", methode, daten);
    return { ok: true, r };
  } catch (e) {
    return { ok: false, text: e?.message || String(e) };
  }
}

async function neuLesen() {
  try { await kalenderAbgleichen({ zwang: true }); } catch { /* der Stand von vorher bleibt */ }
}

/**
 * Legt einen Termin an. Gibt `{ ok, text, undo }` zurück: `undo` nimmt genau
 * diese Änderung zurück und ist nur da, wenn sie gelang.
 */
export async function terminAnlegen({ titel, von, bis, ort = "", ganztags = false }) {
  const fehler = pruefen({ titel, von, bis, ganztags });
  if (fehler) return { ok: false, text: fehler };
  const sauber = String(titel).trim().slice(0, 120);
  if (kannSchreiben()) {
    const e = await nachNativ("anlegen", { titel: sauber, von, bis, ort, ...(ganztags ? { ganztags: true } : {}), kalender: zielKalenderId(), notiz: "Angelegt in daevo." });
    if (!e.ok) return { ok: false, text: e.text };
    await neuLesen();
    const eid = e.r?.eid;
    return {
      ok: true, text: `„${sauber}“ steht in deinem Kalender.`,
      undo: eid ? async () => { await nachNativ("loeschen", { eid, alt: von, bestaetigt: true }); await neuLesen(); } : undefined,
    };
  }
  if (!imFenster(von, bis)) return { ok: false, text: "Weiter als drei Monate voraus kann ich einen Termin in daevo noch nicht merken. Im echten Kalender geht es in der iPhone App." };
  const uid = neueKennung();
  lokalSetzen([...lokaleTermine(), { uid, titel: sauber, ort, von, bis, ganztags, lokal: true }]);
  return { ok: true, text: `„${sauber}“ ist in daevo gemerkt.`, undo: async () => lokalSetzen(lokaleTermine().filter((t) => t.uid !== uid)) };
}

/** Ändert Titel, Ort und Zeit. `neu` trägt nur, was sich ändert. */
export async function terminAendern(t, neu) {
  const werte = { titel: neu.titel ?? t.titel, ort: neu.ort ?? t.ort ?? "", von: neu.von ?? t.von, bis: neu.bis ?? t.bis };
  const fehler = pruefen({ ...werte, ganztags: t.ganztags });
  if (fehler) return { ok: false, text: fehler };
  const frei = bearbeitbar(t);
  if (!frei.ja) return { ok: false, text: frei.grund };
  const vorher = { titel: t.titel, ort: t.ort ?? "", von: t.von, bis: t.bis };
  const titel = String(werte.titel).trim().slice(0, 120);
  if (t.quelle === LOKAL_QUELLE) {
    if (!imFenster(werte.von, werte.bis)) return { ok: false, text: "Weiter als drei Monate voraus kann ich einen Termin in daevo noch nicht merken." };
    lokalSetzen(lokaleTermine().map((x) => (x.uid === t.uid ? { ...x, titel, ort: werte.ort, von: werte.von, bis: werte.bis } : x)));
    return { ok: true, text: "Gespeichert.", undo: async () => lokalSetzen(lokaleTermine().map((x) => (x.uid === t.uid ? { ...x, ...vorher } : x))) };
  }
  const e = await nachNativ("aendern", { eid: t.eid, alt: t.von, titel, ort: werte.ort, von: werte.von, bis: werte.bis, bestaetigt: true });
  if (!e.ok) return { ok: false, text: e.text };
  await neuLesen();
  const eid = e.r?.eid || t.eid;
  return {
    ok: true, text: "Gespeichert, auch in deinem Kalender.",
    undo: async () => { await nachNativ("aendern", { eid, alt: werte.von, ...vorher, bestaetigt: true }); await neuLesen(); },
  };
}

/** Löscht einen Termin. Rückgängig legt ihn neu an: Notizen und Teilnehmer des alten kommen nicht mit. */
export async function terminLoeschen(t) {
  const frei = bearbeitbar(t);
  if (!frei.ja) return { ok: false, text: frei.grund };
  const alt = { titel: t.titel, von: t.von, bis: t.bis, ort: t.ort ?? "" };
  if (t.quelle === LOKAL_QUELLE) {
    lokalSetzen(lokaleTermine().filter((x) => x.uid !== t.uid));
    return { ok: true, text: `„${t.titel}“ ist gelöscht.`, undo: async () => lokalSetzen([...lokaleTermine(), { ...t }]) };
  }
  const e = await nachNativ("loeschen", { eid: t.eid, alt: t.von, bestaetigt: true });
  if (!e.ok) return { ok: false, text: e.text };
  await neuLesen();
  return { ok: true, text: `„${t.titel}“ ist gelöscht.`, undo: async () => { await terminAnlegen(alt); } };
}

/** Todoist öffnen: in der iPhone App direkt die App, sonst die Webseite. */
export async function todoistOeffnen(nativ = istNativ()) {
  const web = "https://app.todoist.com/app/today";
  if (nativ) {
    const r = await nachNativ("appOeffnen", { adresse: "todoist://", ersatz: web });
    if (r.ok) return true;
  }
  if (typeof window !== "undefined") window.open(web, "_blank", "noopener");
  return true;
}

