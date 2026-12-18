/**
 * Was ein Termin "Training" im Kalender wirklich ist.
 *
 * Im Kalender steht oft nur "Training". Für den Betreiber ist das
 * Volleyball, daevo hielt es für Krafttraining und legte es neben den
 * Ganzkörper Plan: "Krafttraining um 20:00, wie geplant, 140 Minuten".
 * Deshalb fragt daevo beim ersten Lesen des Kalenders einmal je Titel, was
 * das für ein Training ist, speichert die Antwort und rechnet danach damit,
 * im Morgen Check-in und beim Abgleich mit dem Plan.
 *
 * Gefragt wird nur bei einem allgemeinen Titel: "Training", "Sport",
 * "Workout". "Volleyball" oder "Beintraining" sagt es schon selbst.
 *
 * Kein `document`, kein `window`: das Modul läuft auch in den Tests.
 */
import { ARTEN, artZuName } from "./aktivitaet.js";

export const ART_NAME = Object.fromEntries(ARTEN.map((a) => [a.id, a.label]));

const falte = (t) => String(t ?? "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");

/** Titel ohne Zahlen, Uhrzeiten und Satzzeichen, zum Vergleichen und als Schlüssel. */
export function titelSchluessel(titel) {
  return falte(titel).replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim();
}

const ALLGEMEIN = new Set(["training", "sport", "workout", "gym", "fitness", "einheit", "trainingseinheit", "sporteinheit", "work", "out"]);

/** Sagt der Titel nichts über die Art? "Training" ja, "Volleyball Training" nein. */
export function istAllgemein(titel) {
  const wort = titelSchluessel(titel).split(" ").filter(Boolean);
  return wort.length > 0 && wort.every((w) => ALLGEMEIN.has(w));
}

/** Die gemerkte Zuordnung zu einem Titel, oder null. */
export function kalenderTrainingArt(settings, titel) {
  const k = titelSchluessel(titel);
  const z = settings?.kalenderTraining;
  if (!k || !z || !Object.hasOwn(z, k)) return null;
  const e = z[k];
  return e && e.art ? e : null;
}

/**
 * Allgemeine Titel im Kalender, nach denen noch nicht gefragt wurde und die
 * noch keine Zuordnung haben. Gelesen werden die letzten 30 und die nächsten
 * 60 Tage, ohne ganztägige Termine und ohne das, was daevo selbst eingetragen
 * hat ("Training: Pull" ist daevos eigenes Training).
 */
export function kalenderTrainingOffen(store, jetzt = Date.now()) {
  const s = store.getSettings?.() || {};
  const gefragt = s.kalenderTrainingGefragt || {};
  const von = jetzt - 30 * 86_400_000;
  const bis = jetzt + 60 * 86_400_000;
  const offen = new Map();
  for (const t of store.getKalender?.().termine || []) {
    const start = Number(t.von);
    if (t.daevo || t.ganztags || !Number.isFinite(start) || start < von || start > bis) continue;
    if (!istAllgemein(t.titel)) continue;
    const k = titelSchluessel(t.titel);
    if (kalenderTrainingArt(s, t.titel) || Object.hasOwn(gefragt, k)) continue;
    const alt = offen.get(k);
    offen.set(k, { titel: String(t.titel).trim(), schluessel: k, anzahl: (alt?.anzahl || 0) + 1 });
  }
  return [...offen.values()].sort((a, b) => b.anzahl - a.anzahl);
}

/** Die Frage, mit Antworten zum Antippen. Der Titel steht in Anführungszeichen, daran erkennt der Regelweg sie wieder. */
export function kalenderTrainingFrage(titel) {
  return {
    text: `Im Kalender steht „${titel}“. Was für ein Training ist das? Ich merke es mir und rechne es künftig richtig, damit es nicht als Krafttraining zählt, wenn es keins ist.`,
    optionen: [
      { label: "Volleyball", text: "Volleyball" },
      { label: "Krafttraining", text: "Krafttraining" },
      { label: "Ausdauer", text: "Laufen" },
      { label: "Yoga oder Mobilität", text: "Yoga" },
    ],
  };
}

/** Merkt, dass die Frage gestellt ist, damit sie nicht wiederkommt. */
export function kalenderTrainingGefragtMerken(store, schluessel, jetzt = new Date()) {
  const s = store.getSettings();
  store.setSettings({ ...s, kalenderTrainingGefragt: { ...(s.kalenderTrainingGefragt || {}), [schluessel]: jetzt.toISOString().slice(0, 10) } });
}

/** Wörter, die eine Art sagen, ohne eine Sportart zu nennen. */
const ART_WORTE = [
  [/\b(kraft|krafttraining|gewichte|hanteln|muskel\w*|gym|fitnessstudio)\b/, "strength"],
  [/\b(ausdauer|cardio|laufen|lauf|joggen|rad|radfahren|schwimmen|hiit)\b/, "cardio"],
  [/\b(mannschaft\w*|team\w*|ballsport|training mit dem team)\b/, "team_sport"],
  [/\b(yoga|mobilit\w*|dehnen|beweglichkeit|pilates|stretching)\b/, "mobility"],
];

/**
 * Die Art zu einer Antwort: ein Sportname aus der Liste ("Volleyball"), ein
 * Wort für die Art ("Kraft", "Ausdauer") oder null. Gerätenamen wie "Fußball"
 * und "Handball" kennt die Liste. Was nicht dasteht, wird nicht geraten.
 */
export function artAusAntwort(antwort) {
  const t = falte(antwort).replace(/[.!]+$/, "").trim();
  if (!t || t.length > 60) return null;
  const nachName = artZuName(t);
  if (nachName) return nachName;
  for (const [re, art] of ART_WORTE) if (re.test(t)) return art;
  return null;
}

/**
 * Speichert die Antwort zu einem Titel. Gibt `{ settings, art, name, titel }`
 * oder `{ fehler }`. Der Name ist die Antwort in ihrer Schreibweise, damit im
 * Check-in "Volleyball" steht und nicht "Mannschaftssport".
 */
export function kalenderTrainingMerken(settings, titel, antwort) {
  const k = titelSchluessel(titel);
  if (!k) return { fehler: "Welcher Termin im Kalender?" };
  const art = artAusAntwort(antwort);
  if (!art) return { fehler: "Das kenne ich nicht als Art von Training. Sag Krafttraining, Ausdauer, Mobilität oder einen Sport wie Volleyball." };
  const roh = String(antwort).trim().replace(/[.!]+$/, "").slice(0, 40);
  const name = roh ? roh[0].toUpperCase() + roh.slice(1) : ART_NAME[art];
  const eintrag = { titel: String(titel).trim(), art, name, am: new Date().toISOString().slice(0, 10) };
  return {
    settings: { ...settings, kalenderTraining: { ...(settings.kalenderTraining || {}), [k]: eintrag } },
    art, name, titel: eintrag.titel,
  };
}
