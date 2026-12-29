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
import { autokorrektur, klangAbstand, unbekannteWoerter } from "./autokorrektur.js";
import { MUSKELN } from "./autokorrektur-woerter.js";

const FEST = [
  "Sätze", "Satz", "Wiederholungen", "RIR", "Reps in Reserve", "Klimmzüge", "enge Klimmzüge", "breite Klimmzüge",
  "Seal Row", "Kabelrudern", "Seitheben", "Latzug", "Bankdrücken", "Kreuzheben", "Rumänisches Kreuzheben",
  "Hip Thrust", "Beinpresse", "Face Pull", "Magerquark", "Skyr", "Whey", "Proteinpulver", "Haferflocken",
  "Fokus Brust", "Fokus Rücken", "Trainingsplan", ...MUSKELN,
  "Erdnussbutter", "Hafermilch", "Flexpresso", "daevo", "Lindt", "Lotus Biscoff", "Rippchen", "Barebells",
];

const MAX_WOERTER = 100;

let eigeneFuerErkennung = [];
/** Was dieser Nutzer sagt: gelernte Wörter, eigene Lebensmittel, seine Übungen. Höchstens 30, kurz, sonst hört iOS sie nicht. */
export function erkennungWoerter(liste) {
  eigeneFuerErkennung = [...new Set(liste.map((w) => String(w ?? "").replace(/\s*\(.*?\)\s*/g, " ").trim()))]
    .filter((w) => w.length >= 3 && w.split(/\s+/).length <= 3).slice(0, 30);
}

/** Die Wortliste für die Erkennung, feste Wörter zuerst, dann die Übungen ohne Klammerzusatz. */
export function diktatWoerter(uebungen = UEBUNGEN, eigene = eigeneFuerErkennung) {
  const namen = uebungen.map((u) => String(u.name ?? "").replace(/\s*\(.*?\)\s*/g, " ").trim()).filter(Boolean);
  const gesehen = new Set();
  const aus = [];
  for (const w of [...FEST, ...eigene, ...namen]) {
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
  // Aber "sind fünf Sitze" und "zwei Sitze im Kino" bleiben Sitze: es muss
  // etwas folgen, und kein Ort.
  [new RegExp(`\\b(${ZAHL})\\s+(?:sätzen?|setze|sitzer)\\b`, "gi"), "$1 Sätze"],
  [new RegExp(`\\b(${ZAHL})\\s+sitze(?=\\s+(?!(?:im|in|am|an|auf|hinten|vorne|frei|sind|waren|reserviert|gebucht)\\b)\\p{L})`, "giu"), "$1 Sätze"],
  // "Engel Klimmzüge", "engen Umzüge".
  [/\bengel?\s+(?:klimmzüge|umzüge|klimm züge)\b/gi, "enge Klimmzüge"],
  [/\b(breite|breiten|enge|engen)\s+(?:umzüge|klimm züge|kimmzüge)\b/gi, "$1 Klimmzüge"],
  [/\b(?:sigal|siegel|sigel|seel|seal|sil)\s+(?:ro|row|roh|rau|rov)\b/gi, "Seal Row"],
  // "und seit eben": Seitheben zerfällt in zwei Wörter.
  // "Seit eben habe ich Schmerzen" ist keine Übung: vorn muss ein Satz, eine
  // Zahl oder "und" stehen, und danach darf der Satz nicht weitergehen.
  [/\b(?:seit|seid)\s+heben\b/gi, "Seitheben"],
  [/((?:sätze|satz|\d|mal|und|dann|,)\s+)(?:seit|seid)\s+eben(?=\s*(?:$|[,.]|\d|mit\s+\d|und\b))/gi, "$1Seitheben"],
  [/((?:sätze|satz)\s+)(?:seit|seid)\s+eben\b/gi, "$1Seitheben"],
  [/\bkabel\s+rudern\b/gi, "Kabelrudern"],
  [/\b(?:r\s?i\s?r|er\s+ihr\s+er)\b/gi, "RIR"],
  // "Lufka" für Yufka, im Betrieb beim Diktat eines Dürüm. Die Suche fand
  // damit nichts. "Jufka" ist die Schreibweise nach dem Klang.
  [/\b(?:lufka|jufka|yufca|jufca)\b/gi, "Yufka"],
  [/\b(?:dürüm|duerum|durum|dürum)\b/gi, "Dürüm"],
];

// Vom 28. Dezember 2026: "Fokus Brust, Schulter, Bizeps" kam so an.
KORREKTUREN.push([/(?<!\p{L})beat ?arch(?!\p{L})/giu, "Bizeps"]);
// Aus echten Diktaten: "Skyr" wird "Skier", "Whey" wird "Wei".
KORREKTUREN.push(
  [/(\d\s*(?:g|gramm|ml|becher)\s*)(?:skier|skyer|skür|skir)\b/gi, "$1Skyr"],
  [/\b(?:wei|wey|weih|way)\s+(?=protein)/gi, "Whey "],
);

const ZAHLWORT = "ein|eine|einen|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn";
const EINHEIT = "g|gramm|kg|kilo|kilogramm|ml|l|liter|stück|stücke|scheibe|scheiben|el|tl|esslöffel|teelöffel|portion|portionen";
// Mit Wortgrenzen aus Unicode. Ohne sie traf "ein" mitten in Schwein, Wein und
// kein: aus "200 Gramm Schweinefilet, nein 250 Gramm" wurde "Schw250 Grammefilet".
const MENGE = `(?<![\\p{L}\\p{N}])(?:\\d+(?:[.,]\\d+)?|(?:${ZAHLWORT})(?![\\p{L}]))(?:\\s*(?:${EINHEIT})(?![\\p{L}]))?`;
const ZAHL_NEU = "(?:\\d+|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|eine|einen)";
// "ah nee", "nein", "ich meine", "warte", "oder doch": nur mit einer Zahl
// dahinter. "doch" allein ist keine Marke: "200 g Reis und dann doch 2 Kugeln
// Eis" sind zwei Posten, und das Reis fiel weg.
const KORREKTUR_MARKE = "(?:(?:ah|äh|ähm|ach|oh|hm|ups|oops)[,.]?\\s+)*(?:nee|ne|nein|quatsch|stopp|moment|warte|sorry|korrektur|ich meine|ich mein|besser gesagt|oder doch)\\b[,.]?(?:\\s+(?:ich meine|ich mein|also|doch|nur))?";
const MARKE_RE = new RegExp(`[,.]?\\s*\\b${KORREKTUR_MARKE}\\s*(?=${ZAHL_NEU}\\b)`, "i");
const MENGE_RE = new RegExp(MENGE, "giu");
const MENGE_ANFANG = new RegExp(`^\\s*${MENGE}`, "iu");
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
    // "ein Brot und nein 2 Eier": nach "und" kommt etwas Neues, keine Korrektur.
    if (/(?:^|[^\p{L}])(?:und|dann|plus|dazu)\s*$/iu.test(davor)) break;
    const mengen = [...davor.matchAll(MENGE_RE)];
    const alt = mengen.at(-1);
    const neu = danach.match(MENGE_ANFANG);
    if (!alt || !neu) break;
    const restNeu = danach.slice(neu[0].length);
    // Nennt die Verbesserung ein Lebensmittel, das weiter vorn schon steht,
    // gilt sie dort: "100 g Reis, 200 g Hähnchen, ah nee, 150 g Reis" ändert
    // den Reis und lässt das Hähnchen stehen.
    const wort = restNeu.match(/^\s*([\p{L}-]{3,})/u);
    const gleich = wort && mengen.slice(0, -1).reverse().find((x) =>
      davor.slice(x.index + x[0].length).trimStart().toLowerCase().startsWith(wort[1].toLowerCase()));
    if (gleich) {
      t = davor.slice(0, gleich.index) + neu[0].trim() + davor.slice(gleich.index + gleich[0].length) + restNeu.slice(wort[0].length);
      continue;
    }
    const nachAlt = davor.slice(alt.index + alt[0].length);
    const eigenerPosten = !NEUER_POSTEN_NICHT.test(restNeu);
    t = davor.slice(0, alt.index) + neu[0].trim() + (eigenerPosten ? "" : nachAlt) + restNeu;
  }
  return t.replace(/\s{2,}/g, " ").trim();
}

const KUERZEL = new Set(["ca", "z", "b", "bzw", "ggf", "etc", "usw", "d", "h", "u", "a", "min", "max", "mind", "evtl", "inkl", "dr", "prof", "st", "str", "bspw", "ml", "g", "kg", "tl", "el", "nr", "vs"]);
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
  if (!istAufzaehlung(t)) return t;
  // "am 3. Januar", "der 2. Satz": der Punkt gehört zur Zahl.
  t = t.replace(/(\b(?:am|der|die|das|den|dem|zum|vom|beim|im)\s+\d{1,2})\.(?=\s)/gi, "$1\u0001")
    .replace(/(\d{1,2})\.(?=\s+(?:januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember)\b)/gi, "$1\u0001");
  t = t.replace(/([\p{L}\p{N}]+)\.\s+(?=[\p{L}\p{N}])/gu, (ganz, wort) => (KUERZEL.has(wort.toLowerCase()) ? ganz : `${wort}, `));
  // Nach dem neuen Komma schreibt die Erkennung noch gross: "sowie", "und".
  t = t.replace(/,\s+([\p{L}]+)/gu, (ganz, w) => (KLEIN_DANACH.has(w.toLowerCase()) ? `, ${w.toLowerCase()}` : ganz));
  return t.replace(/([\p{L}\p{N}])\.\s*$/u, "$1").replace(/,\s*,/g, ",").replace(/\u0001/g, ".");
}

/**
 * Zählt hier jemand auf, was er gegessen oder trainiert hat? Nur dann sind die
 * Punkte Denkpausen. Wer erzählt, etwa von einem Streit, bekam sonst eine
 * einzige Kommakette ohne Satzende.
 */
function istAufzaehlung(text) {
  if (/\d|(?<!\p{L})(?:zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|halbe[rs]?)(?!\p{L})/iu.test(text)) return true;
  return text.split(/[.!?]\s+/).filter(Boolean).every((x) => x.trim().split(/\s+/).length <= 5);
}

/** Korrigiert, was die Erkennung regelmässig falsch schreibt, nimmt Selbstkorrekturen und glättet Punkte. Unbekannte Wörter beim Essen: autokorrektur.js. */
export function diktatKorrektur(text) {
  let t = selbstkorrektur(satzzeichenGlaetten(String(text ?? "")));
  for (const [muster, ersatz] of gelernt) t = t.replace(muster, () => ersatz);
  for (const [muster, ersatz] of KORREKTUREN) t = t.replace(muster, ersatz);
  return autokorrektur(t);
}

/**
 * Von mehreren Fassungen derselben Aufnahme die mit den wenigsten Wörtern,
 * die es nicht gibt. Bei Gleichstand die erste, das ist die wahrscheinlichste.
 */
export function besteFassung(fassungen) {
  const da = fassungen.filter(Boolean);
  if (da.length < 2) return da[0] ?? "";
  let beste = da[0], wert = unbekannteWoerter(da[0]).length;
  for (const f of da.slice(1)) { const n = unbekannteWoerter(f).length; if (n < wert) { beste = f; wert = n; } }
  return beste;
}

/* ---------- Was der Nutzer verbessert, wird gelernt ---------- */

let gelernt = [];
/** Gelernte Paare setzen, `{ "beatarch": "Bizeps" }`, aus `settings.hoerfehler`. */
export function gelerntSetzen(paare) {
  gelernt = Object.entries(paare ?? {}).map(([falsch, richtig]) =>
    [new RegExp(`(?<![\\p{L}\\p{N}])${falsch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "giu"), String(richtig)]);
}

const nurWort = (w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

/**
 * Vergleicht, was die Erkennung geschrieben hat, mit dem, was der Nutzer
 * daraus gemacht hat. Gelernt wird nur ein Wort, das es nicht gibt, sonst
 * würde aus einer umformulierten Bitte eine Regel, die jeden Satz verdirbt.
 */
export function hoerfehlerLernen(gehoert, geschrieben) {
  const a = String(gehoert ?? "").split(/\s+/).map(nurWort).filter(Boolean), b = String(geschrieben ?? "").split(/\s+/).map(nurWort).filter(Boolean);
  if (!a.length || !b.length || a.length > 400 || b.length > 400) return {};
  const eins = (x, y) => x.toLowerCase() === y.toLowerCase();
  const l = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) l[i][j] = eins(a[i], b[j]) ? l[i + 1][j + 1] + 1 : Math.max(l[i + 1][j], l[i][j + 1]);
  const paare = {};
  const pruefen = (alt, neu) => {
    if (alt.length !== 1 || !neu.length || neu.length > 2 || /\d/.test(alt[0] + neu.join(""))) return;
    const x = alt[0].toLowerCase(), y = neu.join(" ").toLowerCase();
    if (x.length < 4 || y.length < 3 || !unbekannteWoerter(alt[0]).length) return;
    // Ein bisschen muss es klingen wie das Verbesserte, "Banane" zu "Reis" ist eine Änderung.
    if (klangAbstand(x[0], y[0]) > 0.5 || klangAbstand(x, y.replace(/ /g, "")) > Math.max(x.length, y.length) * 0.8) return;
    paare[x] = neu.join(" ");
  };
  let i = 0, j = 0, alt = [], neu = [];
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && eins(a[i], b[j])) { pruefen(alt, neu); alt = []; neu = []; i++; j++; }
    else if (j >= b.length || (i < a.length && l[i + 1][j] >= l[i][j + 1])) alt.push(a[i++]);
    else neu.push(b[j++]);
  }
  pruefen(alt, neu);
  return paare;
}
