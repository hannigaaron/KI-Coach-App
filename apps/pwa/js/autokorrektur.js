/**
 * Autokorrektur für alles, was gesprochen wird.
 *
 * Die Spracherkennung schreibt, was sie hört, auch wenn es das Wort nicht
 * gibt: "Bisopf Lotuscreme", "Banktrücken", "Zahnarzd". Einzelne Zeilen in
 * `diktat.js` fangen nur, was schon einmal falsch kam. Hier wird verglichen:
 * Ein Wort, das keiner kennt, bekommt das bekannte Wort, das fast gleich
 * klingt. Es gibt drei Bereiche: Essen, Training und Alltag.
 *
 * Vier Riegel, damit kein richtiger Satz verdorben wird:
 *   1. Essen nur in Sätzen über Essen, Training nur in Sätzen über Training.
 *      Alltag gilt immer, dafür mit engerer Grenze.
 *   2. Nur Wörter, die daevo nicht kennt und die kein übliches deutsches Wort
 *      und kein üblicher Name sind (`NACHBARN`, erzeugt von
 *      `scripts/autokorrektur-nachbarn.mjs`).
 *   3. Nur wenn genau ein Wort klar am nächsten liegt.
 *   4. Nie nach Frau, Herr, Doktor oder Familie: dort steht ein Name.
 * Der Text steht danach im Feld, bevor etwas eingetragen wird.
 */
import { FOODS } from "@daevo/coach";
import { UEBUNGEN } from "./uebungen-daten.js";
import { ALLTAG, BEIWERK, MARKEN, MUSKELN, TRAINING } from "./autokorrektur-woerter.js";
import { NACHBARN } from "./autokorrektur-nachbarn.js";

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

let schatz = null;
/** Je Bereich: Wort klein geschrieben zu Schreibweise im Text. */
function wortschatz() {
  if (schatz) return schatz;
  schatz = { essen: new Map(), training: new Map(), alltag: new Map() };
  const dazu = (m, w) => { if (w.length >= 4 && !m.has(klein(w))) m.set(klein(w), w); };
  const ausText = (m, t) => { for (const w of String(t).match(/[\p{L}’]+/gu) ?? []) dazu(m, w); };
  for (const w of [...BEIWERK, ...MARKEN]) dazu(schatz.essen, w);
  for (const f of FOODS) for (const t of [f.label, ...f.aliases]) ausText(schatz.essen, t);
  for (const w of [...TRAINING, ...MUSKELN]) dazu(schatz.training, w);
  for (const u of UEBUNGEN) for (const t of [u.name, ...(u.alias ?? [])]) ausText(schatz.training, t);
  for (const w of ALLTAG) dazu(schatz.alltag, w);
  return schatz;
}
const gemerkt = new Map();
let eigene = new Map();
let gesehen = new Set();
/**
 * Wörter dieses Nutzers. `ziele` sind Namen, die er selbst festgelegt hat,
 * eigene Lebensmittel und Kalendertitel: auf sie wird auch korrigiert.
 * `bekannt` wird nur in Ruhe gelassen, etwa alte Aufgaben, denn dort kann ein
 * früherer Hörfehler stehen.
 */
export function eigeneWoerter(ziele, bekannt = []) {
  const teile = (l) => l.flatMap((n) => String(n ?? "").match(/\p{L}{4,}/gu) ?? []);
  eigene = new Map();
  // Auch ein Termin kann einmal falsch diktiert worden sein. Was selbst
  // korrigiert würde, taugt nicht als Vorbild.
  const auf = [...new Map(teile(ziele).map((w) => [klein(w), w]))].filter(([k, w]) => kennt(k) || !naechstesWort(w, ["alltag"]));
  eigene = new Map(auf);
  gesehen = new Set(teile(bekannt).map(klein).filter((w) => !naechstesWort(w, ["alltag"])));
  gemerkt.clear();
}

const nachbarn = new Set(NACHBARN.split(" "));
const ENDUNG = /(?:en|er|es|em|e|n|s)$/;
/** Steht das Wort da, auch gebeugt oder als Teil eines längeren? */
function kennt(w) {
  const s = wortschatz();
  const da = (x) => s.essen.has(x) || s.training.has(x) || s.alltag.has(x) || eigene.has(x) || gesehen.has(x) || nachbarn.has(x);
  if (da(w)) return true;
  const stamm = stammVon(w);
  return stamm.length >= 4 && (da(stamm) || da(`${stamm}e`));
}

const grenzeFuer = (n) => (n <= 4 ? 0.3 : n === 5 ? 0.75 : n === 6 ? 1.1 : Math.min(2.2, n * 0.215));

/** Dasselbe Wort in anderer Beugung: Himbeere und Himbeeren sind kein Zweifel. */
/** "Kreuzhebn" ist keine Beugung, da fehlt ein Laut. */
const stammVon = (w) => (/[^aeiouäöürln]n$/.test(w) ? w : w.replace(ENDUNG, ""));
const verwandt = (a, b) => stammVon(a) === stammVon(b);

/** Im Alltag ist die Grenze enger: dort stehen Namen und Orte, die keine Liste kennt. */
const STRENGE = { essen: 1, training: 1, alltag: 0.72 };

/** Das eine Wort, das gemeint sein muss, sonst null. */
export function naechstesWort(wort, bereiche) {
  const w = klein(wort);
  let bestes = null, wert = Infinity, zweiter = Infinity;
  const pruefen = (ziel, zeigen, grenze) => {
    if (Math.abs(ziel.length - w.length) > 3) return;
    // Der Anfang wird am sichersten gehört. Stimmt er nicht einmal ungefähr, ist es ein anderes Wort.
    if (ziel[0] !== w[0] && !(nah(ziel[0], w[0]) && !VOKAL.includes(w[0]))) return;
    const d = klangAbstand(w, ziel, grenze);
    const gleich = bestes && verwandt(ziel, klein(bestes));
    if (d < wert) { if (!gleich) zweiter = wert; wert = d; bestes = zeigen; } else if (!gleich && d < zweiter) zweiter = d;
  };
  for (const b of bereiche) for (const [z, zeigen] of wortschatz()[b]) pruefen(z, zeigen, grenzeFuer(w.length) * STRENGE[b]);
  for (const [z, zeigen] of eigene) pruefen(z, zeigen, grenzeFuer(w.length) * STRENGE.alltag);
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

/** "Fokusrust": Fokus und ein Muskel, zusammengerutscht. Der Anfang des Muskels fehlt dabei oft. */
function fokusGetrennt(wort) {
  const rest = /^fokus(?:auf)?(\p{L}{3,})$/iu.exec(wort)?.[1]?.toLowerCase();
  if (!rest || kennt(klein(wort))) return null;
  const nahe = MUSKELN.map((m) => [m, Math.min(klangAbstand(rest, klein(m)), klein(m).slice(1) === rest ? 0.1 : Infinity)]).sort((a, b) => a[1] - b[1]);
  return nahe[0][1] <= 1 ? `Fokus ${nahe[0][0]}` : null;
}

/** Wie viele Wörter daevo nicht kennt. Zum Vergleich zweier Fassungen derselben Aufnahme. */
export function unbekannteWoerter(text) {
  return (String(text).match(/\p{L}{4,}/gu) ?? []).filter((w) => !kennt(klein(w)));
}

const MENGE = /\d\s*(?:g|gramm|kg|ml|l|liter|%)(?!\p{L})|(?<!\p{L})(?:esslöffel|teelöffel|el|tl|scheiben?|stücke?|portion(?:en)?|becher|handvoll|riegel|rippchen|tasse|glas|dose|packung)(?!\p{L})/iu;
const ESSEN = /(?<!\p{L})(?:gegessen|getrunken|gefrühstückt|genascht|frühstück|mittagessen|abendessen|snack)(?!\p{L})/iu;
const UEBEN = /\d\s*(?:x|mal|×)\s*\d|(?<!\p{L})(?:\d+|zwei|drei|vier|fünf)\s+(?:sätze|satz|sets?|wdh|wiederholungen|reps?|runden)(?!\p{L})|(?<!\p{L})(?:trainings?\p{L}*|trainiert|trainieren|workout|übung(?:en)?|krafttraining|gym|rir|hanteln?|wiederholungen|muskelkater|aufwärmen)(?!\p{L})/iu;
/** "Ich treffe Lind um 8" ist weder Essen noch Training. */
export function redetVomEssen(text) { return MENGE.test(text) || ESSEN.test(text); }
export function redetVomTraining(text) { return UEBEN.test(text); }

/** "Steuer Erklärung", "Bank drücken": zwei Teile, die zusammen ein bekanntes Wort sind. */
function zusammensetzen(text, bereiche) {
  return text.replace(/(\p{L}{3,})\s+(?=(\p{L}{3,}))/gu, (ganz, a, b) => {
    const w = klein(a + b);
    if (w.length < 8) return ganz;
    const ziel = bereiche.map((x) => wortschatz()[x].get(w)).find((x) => x && /^\p{Lu}/u.test(x));
    return ziel ? `${a}\u0002` : ganz;
  }).replace(/(\p{L}+)\u0002(\p{L}+)/gu, (ganz, a, b) => a[0].toUpperCase() + a.slice(1) + klein(b));
}

const NAME_DAVOR = /(?:^|[^\p{L}])(?:frau|herrn?|dr|doktor|prof|professor|familie|tante|onkel)\.?\s+$/iu;

/** `alle` prüft gegen jeden Bereich, ohne auf den Satz zu schauen. Nur für das Skript. */
export function autokorrektur(text, { alle = false } = {}) {
  let t = String(text ?? "");
  const essen = alle || redetVomEssen(t), training = alle || redetVomTraining(t);
  const bereiche = [...(essen ? ["essen"] : []), ...(training ? ["training"] : []), "alltag"];
  t = zusammensetzen(t, bereiche);
  return t.replace(/\p{L}{4,}/gu, (wort, stelle) => {
    const w = klein(wort);
    if (NAME_DAVOR.test(t.slice(Math.max(0, stelle - 14), stelle))) return wort;
    if (essen && FEST.has(w)) return FEST.get(w);
    if (kennt(w)) return wort;
    const zwei = (essen ? getrennt(wort) : null) ?? (training ? fokusGetrennt(wort) : null);
    if (zwei) return zwei;
    // Beim Diktieren kommt derselbe Satz alle 200 Millisekunden noch einmal.
    const merk = `${bereiche.join()}|${w}`;
    if (!gemerkt.has(merk)) { if (gemerkt.size > 400) gemerkt.clear(); gemerkt.set(merk, naechstesWort(wort, bereiche)); }
    const ziel = gemerkt.get(merk);
    if (!ziel) return wort;
    const gross = /^\p{Lu}/u.test(ziel) || /^\p{Lu}/u.test(wort);
    return gross ? ziel[0].toUpperCase() + ziel.slice(1) : ziel;
  });
}
