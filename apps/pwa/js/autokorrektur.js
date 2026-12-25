/**
 * Autokorrektur für gesprochenes Essen.
 *
 * Die Spracherkennung schreibt, was sie hört, auch wenn es das Wort nicht
 * gibt: "Bisopf Lotuscreme", "zwei Riffchen", "Schokolade von Lind". Einzelne
 * Zeilen in `diktat.js` fangen nur, was schon einmal falsch kam. Hier wird
 * verglichen: Ein Wort, das keiner kennt, bekommt das Wort aus der
 * Lebensmitteltabelle, das fast gleich klingt.
 *
 * Drei Riegel, damit kein richtiger Satz verdorben wird:
 *   1. Nur in Sätzen über Essen, siehe `redetVomEssen`.
 *   2. Nur Wörter, die daevo nicht kennt und die kein übliches deutsches Wort
 *      sind (`NACHBARN`, erzeugt von `scripts/autokorrektur-nachbarn.mjs`).
 *   3. Nur wenn genau ein Wort klar am nächsten liegt.
 * Der Text steht danach im Feld, bevor etwas eingetragen wird.
 */
import { FOODS } from "@daevo/coach";
import { NACHBARN } from "./autokorrektur-nachbarn.js";

/** Marken und Sorten, die in keiner Zeile der Tabelle stehen. Schreibweise wie auf der Packung. */
const MARKEN = ("Lindt Lotus Biscoff Milka Nutella Haribo Barebells Oatly Alpro Ehrmann Danone Actimel Corny Snickers Bounty Twix Balisto "
  + "Hanuta Duplo Ferrero Rocher Raffaello Toblerone Merci Lorenz Pringles Chio Doritos Leibniz Oreo Bahlsen Prinzenrolle Manner Knoppers "
  + "Müller Landliebe Weihenstephan Zott Bauer Exquisa Philadelphia Bresso Leerdammer Babybel Rügenwalder Gustavo Wagner Ristorante Iglo Knorr Maggi Barilla "
  + "Kölln Seitenbacher Kellogg’s Nesquik Foodspring Myprotein Bodylab Weider Rossmann Nespresso Starbucks Monster Fanta Sprite Pepsi Mezzo Spezi "
  + "Gerolsteiner Volvic Erdinger Paulaner Krombacher Kikkoman Heinz Hellmann’s Thomy Nestlé Ovomaltine Schwartau Zentis Rama Kerrygold").split(" ");

/** Einheiten, Zubereitung und Beiwerk, das beim Aufzählen fällt. */
const BEIWERK = ("Rippchen Riegel Esslöffel Teelöffel Scheibe Scheiben Portion Portionen Handvoll Becher Packung Tafel Kugel Kugeln Gramm Milliliter "
  + "gefroren gefrorene gefrorenen gebraten gebratene gekocht gekochte gegrillt gegrillte geräuchert geräucherte getrocknet getrocknete überbacken "
  + "dunkle dunkler Vollmilch Zartbitter Kakao Creme Aufstrich Topping Streusel Proteinpulver Protein Whey Casein Kreatin Dressing Marinade "
  + "vegan vegane vegetarisch laktosefrei zuckerfrei fettarm fettarme gegessen getrunken Frühstück Mittagessen Abendessen").split(" ");

/**
 * Zu kurz für den Vergleich, oder die Tabelle kennt die falsche Schreibweise
 * als Synonym und findet das Essen auch so. Im Text soll es trotzdem stimmen.
 */
const FEST = new Map([["lind", "Lindt"], ["linnt", "Lindt"], ["lint", "Lindt"], ["mozarella", "Mozzarella"], ["motzarella", "Mozzarella"], ["zukini", "Zucchini"], ["zuchini", "Zucchini"],
  ["kinoa", "Quinoa"], ["kuskus", "Couscous"], ["jogurt", "Joghurt"], ["skür", "Skyr"], ["skir", "Skyr"]]);

const klein = (w) => w.toLowerCase();
const VOKAL = "aeiouäöüy";

/** Was gleich klingt, kostet wenig. Alles andere kostet eins. */
const NAH = [["p", "f", "b", "v", "w"], ["d", "t"], ["g", "k", "c", "q", "x"], ["s", "z", "c", "ß"], ["m", "n"], ["i", "e", "y", "ü", "ä", "j"], ["o", "u", "ö", "ü"], ["a", "e", "ä", "o"]];
const nah = (a, b) => NAH.some((g) => g.includes(a) && g.includes(b));
const tausch = (a, b) => (a === b ? 0 : nah(a, b) ? 0.5 : 1);
/** Ein Buchstabe zu viel oder zu wenig: Doppelte, ein stummes h, "dt", "ck" und das c nach s hört man kaum. */
const einzeln = (wort, i) => {
  const c = wort[i], davor = wort[i - 1] ?? "";
  if (c === davor) return 0.25;
  if (c === "h") return 0.4;
  if ("dt".includes(c) && "dt".includes(davor || "-")) return 0.3;
  if ((c === "c" && davor === "s") || (c === "k" && davor === "c")) return 0.4;
  return 1;
};

/** Abstand zweier Wörter nach Klang. Bricht ab, sobald `grenze` überschritten ist. */
export function klangAbstand(a, b, grenze = Infinity) {
  let vorher = [0];
  for (let j = 1; j <= b.length; j++) vorher[j] = vorher[j - 1] + einzeln(b, j - 1);
  for (let i = 1; i <= a.length; i++) {
    const jetzt = [vorher[0] + einzeln(a, i - 1)];
    let kleinste = jetzt[0];
    for (let j = 1; j <= b.length; j++) {
      jetzt[j] = Math.min(vorher[j - 1] + tausch(a[i - 1], b[j - 1]), vorher[j] + einzeln(a, i - 1), jetzt[j - 1] + einzeln(b, j - 1));
      if (jetzt[j] < kleinste) kleinste = jetzt[j];
    }
    if (kleinste > grenze) return Infinity;
    vorher = jetzt;
  }
  return vorher[b.length] <= grenze ? vorher[b.length] : Infinity;
}

let woerter = null;
function wortschatz() {
  if (woerter) return woerter;
  woerter = new Map();
  const dazu = (w, zeigen = w) => { if (w.length >= 4 && !woerter.has(klein(w))) woerter.set(klein(w), zeigen); };
  for (const w of [...BEIWERK, ...MARKEN]) dazu(w);
  for (const f of FOODS) for (const t of [f.label, ...f.aliases]) for (const w of String(t).match(/[\p{L}’]+/gu) ?? []) dazu(w);
  return woerter;
}
let eigene = new Map();
/** Namen aus dem, was der Nutzer schon gegessen oder angelegt hat. Sie gelten wie die Tabelle. */
export function eigeneWoerter(namen) {
  eigene = new Map();
  gemerkt.clear();
  for (const n of namen) for (const w of String(n ?? "").match(/\p{L}{4,}/gu) ?? []) eigene.set(klein(w), w);
}

const gemerkt = new Map();
const nachbarn = new Set(NACHBARN.split(" "));
const ENDUNG = /(?:en|er|es|em|e|n|s)$/;
/** Steht das Wort da, auch gebeugt oder als Teil eines längeren? */
function kennt(w) {
  const s = wortschatz();
  if (s.has(w) || eigene.has(w) || nachbarn.has(w)) return true;
  const stamm = w.replace(ENDUNG, "");
  return stamm.length >= 4 && (s.has(stamm) || s.has(`${stamm}e`) || nachbarn.has(stamm));
}

const grenzeFuer = (n) => (n <= 4 ? 0.3 : n === 5 ? 0.75 : n === 6 ? 1.1 : Math.min(2.2, n * 0.215));

/** Dasselbe Wort in anderer Beugung: Himbeere und Himbeeren sind kein Zweifel. */
const stammVon = (w) => w.replace(ENDUNG, "");
const verwandt = (a, b) => stammVon(a) === stammVon(b);

/** Das eine Wort, das gemeint sein muss, sonst null. */
export function naechstesWort(wort, liste = null) {
  const w = klein(wort);
  const grenze = grenzeFuer(w.length);
  let bestes = null, wert = Infinity, zweiter = Infinity;
  const pruefen = (ziel, zeigen) => {
    if (Math.abs(ziel.length - w.length) > 3) return;
    // Der Anfang wird am sichersten gehört. Stimmt er nicht einmal ungefähr, ist es ein anderes Wort.
    if (ziel[0] !== w[0] && !(nah(ziel[0], w[0]) && !VOKAL.includes(w[0]))) return;
    const d = klangAbstand(w, ziel, grenze);
    const gleich = bestes && verwandt(ziel, klein(bestes));
    if (d < wert) { if (!gleich) zweiter = wert; wert = d; bestes = zeigen; } else if (!gleich && d < zweiter) zweiter = d;
  };
  if (liste) for (const z of liste) pruefen(klein(z), z);
  else { for (const [z, zeigen] of wortschatz()) pruefen(z, zeigen); for (const [z, zeigen] of eigene) pruefen(z, zeigen); }
  if (!bestes || zweiter - wert < 0.2) return null;
  // Nur die Endung ist anders: das Wort war richtig gebeugt.
  return verwandt(w, klein(bestes)) ? null : bestes;
}

const ADJEKTIVE = ["dunkle", "dunkler", "helle", "weiße", "gefrorene", "gebratene", "gekochte"];
const VORDERTEILE = ["kakao", "schoko", "vollkorn", "hafer", "protein"];
/** "Kakaounkle": zwei Wörter, die zusammengerutscht sind und dabei einen Buchstaben verloren haben. */
function getrennt(wort) {
  const w = klein(wort);
  for (const v of VORDERTEILE) {
    const rest = w.slice(v.length);
    if (!w.startsWith(v) || rest.length < 4 || rest.length > 9 || kennt(rest)) continue;
    const a = ADJEKTIVE.find((x) => x === rest || x.slice(1) === rest);
    if (a) return `${wort.slice(0, v.length)} ${a}`;
  }
  return null;
}

const MENGE = /\d\s*(?:g|gramm|kg|ml|l|liter|%)(?!\p{L})|(?<!\p{L})(?:esslöffel|teelöffel|el|tl|scheiben?|stücke?|portion(?:en)?|becher|handvoll|riegel|rippchen|tasse|glas|dose|packung)(?!\p{L})/iu;
const ESSEN = /(?<!\p{L})(?:gegessen|getrunken|gefrühstückt|genascht|frühstück|mittagessen|abendessen|snack)(?!\p{L})/iu;
/** Nur dann darf korrigiert werden. "Ich treffe Lind um 8" ist kein Essen. */
export function redetVomEssen(text) { return MENGE.test(text) || ESSEN.test(text); }

export function essenKorrigieren(text, { immer = false } = {}) {
  const t = String(text ?? "");
  if (!immer && !redetVomEssen(t)) return t;
  return t.replace(/\p{L}{4,}/gu, (wort) => {
    const w = klein(wort);
    if (FEST.has(w)) return FEST.get(w);
    if (kennt(w)) return wort;
    const zwei = getrennt(wort);
    if (zwei) return zwei;
    // Beim Diktieren kommt derselbe Satz alle 200 Millisekunden noch einmal.
    if (!gemerkt.has(w)) { if (gemerkt.size > 400) gemerkt.clear(); gemerkt.set(w, naechstesWort(wort)); }
    const ziel = gemerkt.get(w);
    if (!ziel) return wort;
    const gross = /^\p{Lu}/u.test(ziel) || /^\p{Lu}/u.test(wort);
    return gross ? ziel[0].toUpperCase() + ziel.slice(1) : ziel;
  });
}
