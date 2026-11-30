/**
 * Wörter, die die Spracherkennung kennen soll, und Korrekturen für das, was
 * sie trotzdem falsch schreibt.
 *
 * Die Wortliste geht in der iPhone App an `DiktatPlugin.swift`, dort als
 * `contextualStrings` an die Erkennung von Apple. Sie macht seltene Wörter
 * wahrscheinlicher, sie erzwingt keines. Apple nimmt höchstens 100 Einträge,
 * deshalb stehen die Wörter vorn, die im Betrieb falsch kamen.
 *
 * Die Korrekturen laufen auf jedem Weg, auch im Browser. Jede Zeile stammt
 * aus einer echten Ausgabe des Geräts, nicht aus einer Vermutung: "zwei
 * Sitze breite Umzüge" für "zwei Sätze breite Klimmzüge". Jede greift nur im
 * Zusammenhang, denn "Sitze" allein kann ein Sitz sein, und eine Korrektur,
 * die einen richtigen Satz verdirbt, ist schlimmer als keine.
 */
import { UEBUNGEN } from "./uebungen-daten.js";

const FEST = [
  "Sätze", "Satz", "Wiederholungen", "RIR", "Reps in Reserve", "Klimmzüge", "enge Klimmzüge", "breite Klimmzüge",
  "Seal Row", "Kabelrudern", "Seitheben", "Latzug", "Bankdrücken", "Kreuzheben", "Rumänisches Kreuzheben",
  "Hip Thrust", "Beinpresse", "Face Pull", "Magerquark", "Skyr", "Whey", "Proteinpulver", "Haferflocken",
  "Erdnussbutter", "Hafermilch", "Flexpresso", "daevo",
];

const MAX_WOERTER = 100;

/** Die Wortliste für die Erkennung, feste Wörter zuerst, dann die Übungen ohne Klammerzusatz. */
export function diktatWoerter(uebungen = UEBUNGEN) {
  const namen = uebungen.map((u) => String(u.name ?? "").replace(/\s*\(.*?\)\s*/g, " ").trim()).filter(Boolean);
  const gesehen = new Set();
  const aus = [];
  for (const w of [...FEST, ...namen]) {
    const k = w.toLowerCase();
    if (gesehen.has(k)) continue;
    gesehen.add(k);
    aus.push(w);
  }
  return aus.slice(0, MAX_WOERTER);
}

const ZAHL = "(?:\\d+|ein|einen|eine|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn)";

/** [Muster, Ersatz]. Gross und klein egal, Wortgrenzen über Leerzeichen und Satzzeichen. */
const KORREKTUREN = [
  // "zwei Sitze", "3 Sitze": nach einer Zahl ist es ein Satz im Training.
  [new RegExp(`\\b(${ZAHL})\\s+(?:sitze|sätzen?|setze|sitzer)\\b`, "gi"), "$1 Sätze"],
  // "Engel Klimmzüge", "engen Umzüge".
  [/\bengel?\s+(?:klimmzüge|umzüge|klimm züge)\b/gi, "enge Klimmzüge"],
  [/\b(breite|breiten|enge|engen)\s+(?:umzüge|klimm züge|kimmzüge)\b/gi, "$1 Klimmzüge"],
  [/\b(?:sigal|siegel|sigel|seel|seal|sil)\s+(?:ro|row|roh|rau|rov)\b/gi, "Seal Row"],
  // "und seit eben": Seitheben zerfällt in zwei Wörter.
  [/\b(?:seit|seid)\s+(?:eben|heben)\b/gi, "Seitheben"],
  [/\bkabel\s+rudern\b/gi, "Kabelrudern"],
  [/\b(?:r\s?i\s?r|er\s+ihr\s+er)\b/gi, "RIR"],
  // "Lufka" für Yufka, im Betrieb beim Diktat eines Dürüm. Die Suche fand
  // damit nichts. "Jufka" ist die Schreibweise nach dem Klang.
  [/\b(?:lufka|jufka|yufca|jufca)\b/gi, "Yufka"],
  [/\b(?:dürüm|duerum|durum|dürum)\b/gi, "Dürüm"],
];

// Aus echten Diktaten: "Skyr" wird "Skier", "Whey" wird "Wei".
KORREKTUREN.push(
  [/(\d\s*(?:g|gramm|ml)?\s*)(?:skier|skyer|skür|skir)\b/gi, "$1Skyr"],
  [/\b(?:wei|wey|weih|way)\s+(?=protein)/gi, "Whey "],
);

const ZAHLWORT = "ein|eine|einen|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn";
const EINHEIT = "g|gramm|kg|kilo|kilogramm|ml|l|liter|stück|stücke|scheibe|scheiben|el|tl|esslöffel|teelöffel|portion|portionen";
const MENGE = `(?:\\d+(?:[.,]\\d+)?|${ZAHLWORT})(?:\\s*(?:${EINHEIT})\\b)?`;
const ZAHL_NEU = "(?:\\d+|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|eine|einen)";
// "ah nee", "nein", "ich meine", "warte", "doch": nur mit einer Zahl dahinter,
// sonst wäre "ich habe doch Eier gegessen" eine Korrektur.
const KORREKTUR_MARKE = "(?:(?:ah|äh|ähm|ach|oh|hm|ups|oops)[,.]?\\s+)*(?:nee|ne|nein|quatsch|stopp|moment|warte|sorry|korrektur|ich meine|ich mein|besser gesagt|oder doch|doch)\\b[,.]?(?:\\s+(?:ich meine|ich mein|also|doch|nur))?";
const MARKE_RE = new RegExp(`[,.]?\\s*\\b${KORREKTUR_MARKE}\\s*(?=${ZAHL_NEU}\\b)`, "i");
const MENGE_RE = new RegExp(MENGE, "gi");
const MENGE_ANFANG = new RegExp(`^\\s*${MENGE}`, "i");
const NEUER_POSTEN_NICHT = /^\s*(?:gegessen|getrunken|und|sowie|plus|dazu|statt|[,.]|$)/i;

/**
 * Wer sich beim Diktieren verbessert, meint nur die letzte Fassung: "30 Gramm,
 * ah nee, 40 Gramm Skyr" ist 40 Gramm Skyr. Ersetzt wird die letzte Menge vor
 * der Marke. Nennt die Verbesserung nur eine Menge, bleibt das Lebensmittel
 * dahinter, nennt sie ein eigenes, gilt das neue. Ohne Menge vor der Marke
 * passiert nichts: eine falsche Korrektur löscht Essen aus dem Satz.
 */
export function selbstkorrektur(text) {
  let t = String(text ?? "");
  for (let i = 0; i < 6; i++) {
    const m = t.match(MARKE_RE);
    if (!m) break;
    const davor = t.slice(0, m.index);
    const danach = t.slice(m.index + m[0].length);
    const alt = [...davor.matchAll(MENGE_RE)].pop();
    const neu = danach.match(MENGE_ANFANG);
    if (!alt || !neu) break;
    const restNeu = danach.slice(neu[0].length);
    const nachAlt = davor.slice(alt.index + alt[0].length);
    const eigenerPosten = !NEUER_POSTEN_NICHT.test(restNeu);
    t = davor.slice(0, alt.index) + neu[0].trim() + (eigenerPosten ? "" : nachAlt) + restNeu;
  }
  return t.replace(/\s{2,}/g, " ").trim();
}

const KUERZEL = new Set(["ca", "z", "b", "bzw", "ggf", "etc", "usw", "d", "h", "u", "a", "min", "max", "mind", "evtl", "inkl", "ml", "g", "kg", "tl", "el", "nr", "vs"]);
const KLEIN_DANACH = new Set(["und", "oder", "sowie", "dann", "mit", "noch", "auch", "plus", "dazu", "ausserdem", "außerdem", "also", "ich", "dazwischen", "danach", "davor"]);

/**
 * Die Erkennung setzt bei jeder Denkpause einen Punkt und schreibt das nächste
 * Wort gross: "Skyr mit Whey. Sowie. 50 g Dinkelmehl." Das ist keine
 * Satzgrenze, und für die Erfassung ist ein Punkt mitten in der Aufzählung ein
 * Fehler. Punkte vor einem Wort werden Kommas, der am Ende fällt weg.
 * Fragezeichen und Ausrufezeichen bleiben.
 */
export function satzzeichenGlaetten(text) {
  let t = String(text ?? "");
  t = t.replace(/([\p{L}\p{N}]+)\.\s+(?=[\p{L}\p{N}])/gu, (ganz, wort) => (KUERZEL.has(wort.toLowerCase()) ? ganz : `${wort}, `));
  // Nach dem neuen Komma schreibt die Erkennung noch gross: "sowie", "und".
  t = t.replace(/,\s+([\p{L}]+)/gu, (ganz, w) => (KLEIN_DANACH.has(w.toLowerCase()) ? `, ${w.toLowerCase()}` : ganz));
  return t.replace(/([\p{L}\p{N}])\.\s*$/u, "$1").replace(/,\s*,/g, ",");
}

/** Korrigiert, was die Erkennung regelmässig falsch schreibt, nimmt Selbstkorrekturen und glättet Punkte. */
export function diktatKorrektur(text) {
  let t = selbstkorrektur(satzzeichenGlaetten(String(text ?? "")));
  for (const [muster, ersatz] of KORREKTUREN) t = t.replace(muster, ersatz);
  return t;
}
