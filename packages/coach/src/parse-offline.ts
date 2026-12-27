import { mikroFuer, type FoodEntry } from "@daevo/core";
import { findFood, findFoodVertippt, normalize, PACKUNG_G } from "./foods.js";
import { KONTEXT_PORTION, STUECK_G } from "./foods-mehr.js";
import { zahlenGlaetten } from "./verstehen.js";

// Zahl, dann optional ein Beiwort wie "gehäuft", dann die Einheit. Das
// Beiwort steht beim Löffel fast immer dazwischen: "1 gehäufter Teelöffel".
const QUANTITY = /(\d+(?:[.,]\d+)?)\s*(gehaeuft\w*|gestrichen\w*)?\s*(g|gr|gramm|kg|kilo|ml|milliliter|l|liter|stk|stuecke?|tafeln?|scheiben?|el|essloeffeln?|tl|teeloeffeln?|messloeffeln?|scoops?|portionen?|glas|glaeser|tassen?|teller|kleinen? schuesseln?|schuesseln?|handvoll|haende)?\b/;

// Haushaltsmasse sind Faustwerte und keine Messung. Ein Teelöffel fasst
// rund 5 Gramm, ein Esslöffel rund 15, gehäuft etwa das Doppelte. Bei
// Erdnussbutter ist ein gehäufter Teelöffel damit eher 10 als 5 Gramm.
const UNIT_TO_GRAM: Record<string, number> = {
  g: 1,
  gr: 1,
  gramm: 1,
  kg: 1000,
  kilo: 1000,
  ml: 1,
  milliliter: 1,
  l: 1000,
  liter: 1000,
  el: 15,
  essloeffel: 15,
  tl: 5,
  teeloeffel: 5,
  // Ein Messlöffel Proteinpulver liegt bei den gängigen Dosen bei 30 Gramm.
  messloeffel: 30,
  scoop: 30,
  // Dieselben Annahmen wie die Einheiten im Editor, `EINHEITEN` im Kern.
  glas: 250,
  glaeser: 250,
  tasse: 150,
  teller: 350,
  schuessel: 400,
  "kleine schuessel": 250,
  "kleinen schuessel": 250,
  // Die Handvoll hängt am Lebensmittel und wird in extractGrams gerechnet,
  // 80 g Obst und Gemüse, 30 g Nüsse. Der Wert hier gilt nur als Rückfall.
  handvoll: 30,
  // Eine Tafel Schokolade hat im Handel meist 100 Gramm.
  tafel: 100,
};

// Flocken und Müsli wiegen trocken wenig. Annahme der App: 60 g je Schüssel.
const TROCKEN = new Set(["muesli", "granola", "cornflakes", "haferflocken"]);
const TROCKEN_G: Record<string, number> = { schuessel: 60, "kleine schuessel": 40, "kleinen schuessel": 40, teller: 60, tasse: 60, glas: 60, glaeser: 60 };

const LOEFFEL = new Set(["el", "essloeffel", "tl", "teeloeffel"]);

// "einen Teelöffel" ist dieselbe Angabe wie "1 Teelöffel". Spracherkennung
// schreibt kleine Zahlen meist als Wort.
const ZAHLWORT: Record<string, string> = {
  ne: "1", nen: "1", ner: "1", ein: "1", eine: "1", einen: "1", einem: "1", einer: "1",
  zwei: "2", drei: "3", vier: "4", fuenf: "5", sechs: "6", sieben: "7", acht: "8", neun: "9", zehn: "10", elf: "11", zwoelf: "12", halben: "0.5", halbe: "0.5", halber: "0.5", halbes: "0.5", halbem: "0.5",
};

/**
 * Regelbasierter Parser für Mahlzeitentexte.
 *
 * Er ersetzt kein Sprachmodell. Er dient zwei Zwecken:
 * 1. Die App bleibt ohne API Key nutzbar und testbar.
 * 2. Er liefert eine unabhängige Zweitmeinung, gegen die Modellantworten
 *    auf grobe Ausreisser geprueft werden können.
 */
export function parseMealOffline(roh: string): { entries: FoodEntry[]; unresolved: string[] } {
  // Eine Uhrzeit ist keine Menge: "um 18 Uhr einen Shake" trug 18 Stück Pulver ein, 2052 kcal.
  const text = haelfte(zahlenGlaetten(roh))
    // "Pizza ohne Käse" und "statt Pizza hab ich Salat gegessen": was nicht dabei war, ist kein Posten.
    .replace(/(?<![\wäöüß])(?:ohne|(?:an)?statt)\s+(?:de[rmns]\s+|einen?[rm]?\s+|die\s+|das\s+)?(?!\d)[a-zäöüß]+(?=[\s,.!]|$)/gi, " ")
    .replace(/\b(um|gegen|ab|bis|von|nach)\s+\d{1,2}(?:[:.]\d{2})?\s*uhr\b/gi, " ")
    .replace(/\b\d{1,2}[:.]\d{2}\s*uhr\b/gi, " ")
    .replace(/\b\d{1,2}\s*uhr\b/gi, " ")
    .replace(/\bum \d{1,2}[:.]\d{2}\b/gi, " ")
    // "Vor zwei Stunden 3 Eier" trug zwei Eier ein, "vor 60 Minuten Reis" 60 g.
    .replace(/\bvor\s+(?:etwa\s+|ca\.?\s+|rund\s+|gut\s+|knapp\s+)?(?:einer\s+halben|[\wäöüß,.]+)\s+(?:stunden?|std|h|minuten?|min|tag(?:en)?|wochen?)(?![\wäöüß])/gi, " ")
    // "Nach 60 Minuten Training ein Shake" trug 60 Shakes ein, 6840 kcal. Eine Dauer ist nie eine Menge.
    .replace(/(?<![\wäöüß])\d+(?:[.,]\d+)?\s*(?:stunden?|std|minuten?|min)(?![\wäöüß])/gi, " ")
    .replace(/\b(?:die\s+)?Hälfte\s+(?:der|des|vom|von(?:\s+(?:der|dem|einer|einem))?)\s+/gi, "halbe ")
    .replace(/\b(\d+|eins?|zwei|drei|vier)\s+(?:von\s+(?:den|meinen)|der)\s+Eiern?\b/gi, "$1 Eier")
    // Wer dabei war, ist kein Posten: "mit meiner Schwester Pizza gegessen".
    .replace(/\bmit\s+(?:mein|dein|sein|ihr|unser)\w*\s+[a-zäöüß]+/gi, " ")
    .replace(/^\s*(?:bitte\s+)?trag\w*\s+(?:bitte\s+|mal\s+)?ein\s*,\s*(?:dass\s+)?/i, "");
  const entries: FoodEntry[] = [];
  const unresolved: string[] = [];
  // Komma trennt nur, wenn es nicht zwischen zwei Ziffern steht. Sonst
  // würde "1,5 EL" in zwei Teile zerfallen.
  // "Döner mit Hähnchen" ist ein Gericht und nicht Döner plus Hähnchen. Ohne
  // das trennt das "mit" unten den Satz, und Hähnchen fällt als offener
  // Posten ohne Menge heraus.
  const chunks = text
    // "Subway Sandwich 30 cm" trug dreißig Sandwiches ein, 15180 kcal.
    .replace(/\b(?:30\s*cm)\s+(sub|sandwich|subway)/gi, "2 $1").replace(/((?:subway\s+)?(?:sandwich|sub)|subway)[a-zäöüß\s]*?\b30\s*cm\b/gi, "2 $1")
    .replace(/\b\d+\s*cm\b/gi, " ")
    // "Ein paar Nüsse" war eine einzige Mandel.
    .replace(/(?<![\wäöüß])(?:ein\s+)?paar\s+(?=(?:nüsse|mandeln|cashews|walnüsse|erdnüsse|haselnüsse|beeren|himbeeren|erdbeeren|heidelbeeren|blaubeeren|trauben|weintrauben|chips|gummibärchen|kirschen)\b)/gi, "eine Handvoll ")
    .replace(/(?<![\wäöüß])ein\s+paar\s+(?=[a-zäöüß]{4,})/gi, "3 ")
    // Der Belag ist ein eigener Posten: "Avocado auf zwei Scheiben Brot".
    .replace(/\s+auf\s+(?=(?:\d+|einer?|einem|zwei|drei|vier)\s+(?:scheiben?\s+)?[a-zäöüß]*(?:brot|toast|brötchen|knäcke|reiswaffel))/gi, ", ")
    .replace(/\b(currywurst|schnitzel|burger|nuggets|döner|bratwurst|cheeseburger)\s+(pommes|kartoffelsalat|reis)\b/gi, "$1, $2")
    .replace(/d(ö|oe)ner mit (hähnchen|haehnchen|hühnchen|huehnchen|huhn|chicken|geflügel|gefluegel|pute)/gi, "Hähnchendöner")
    // "Sushi, so 12 Stück": die Zahl gehört zu dem, was davor steht.
    .replace(/([a-zäöüß]{3,})\s*,\s*(?:so |etwa |ca\.? |circa |ungefähr |vielleicht )*(\d+|zwei|drei|vier|fünf|sechs|acht|zehn|zwölf)\s*(stück|stücke|scheiben)(?=\s*(?:[,.!]|$))/gi, "$2 $3 $1")
    // "250 g Nudeln mit Bolognese": die Soße, nicht noch ein ganzer Teller Spaghetti Bolognese.
    .replace(/(\d+\s*(?:g|gramm)\s+(?:nudeln|spaghetti|pasta|penne)) mit bolognese\b/gi, "$1 mit Bolognesesoße")
    .replace(/\b(?:(einen?|ein|ne|nen|zwei|\d+)\s+)?(?:(teller|portion(?:en)?|schüssel)\s+)?(?:nudeln|spaghetti|pasta|penne)\s+(?:mit\s+)?bolognese(?!\w|ß)/gi, (_m, n: string | undefined, e: string | undefined) => `${n ?? ""} ${e ?? ""} Spaghetti Bolognese`)
    .replace(/\braclette\b(?=.*\bkäse\b)/gi, " ")
    // Der Belag steckt schon in den Werten des belegten Brötchens.
    .replace(/\bbelegte[sn]? (brötchen|semmeln?) mit [a-zäöüß]+/gi, "belegtes $1")
    // "Eine Pizza Salami halb": das halb steht hinten und gilt trotzdem.
    .replace(/(?<![\wäöüß])(?:einen?|ne|nen|1)\s+([a-zäöüß]+(?:\s+[a-zäöüß]+)?)\s+halb(?=\s*(?:[,.!]|$|gegessen))/gi, "halbe $1")
    // "Drei Rühreier" sind drei Eier und nicht drei Portionen.
    .replace(/\b(\d+|zwei|drei|vier|fünf|sechs) (?:Rühreier|Spiegeleier)\b/gi, "$1 Eier")
    // Die Bowl ist die Schüssel, gezählt wird, was drin ist.
    .replace(/(?:\bmir\s+)?(?<![\wäöüß])(?:einen?|ne|nen)\s+(?:\w+\s+)?bowl\s+(?:mit|aus)\s+/gi, " ")
    // "Rührei aus 3 Eiern" waren vier Eier, "Wrap mit Hähnchen" zählte das Fleisch doppelt.
    .replace(/(?:\beine?n?\s+)?\b(?:Rührei(?:er)?|Spiegeleier?|Omelette?)\s+(?:aus|mit|von)\s+(\d+|zwei|drei|vier|fünf|sechs)\s+Eiern?\b/gi, "$1 Eier")
    .replace(/\bwraps? mit (?:hähnchen|haehnchen|hühnchen|huehnchen|huhn|chicken|pute)\b/gi, "Hähnchen Wrap")
    .replace(/(veggie|vegetarischer|vegetarisch) d(ö|oe)ner|d(ö|oe)ner (vegetarisch|ohne fleisch)/gi, "vegetarischer Döner")
    .split(/(?<!\d),(?!\d)| und | mit |\+|\n|\.\s+/i)
    .map((c) => postenText(c))
    .flatMap(ohneKommas)
    .filter((c) => c && !istBitte(c));

  const treffer: { key: string; explizit: boolean; entry: FoodEntry }[] = [];
  for (const chunk of chunks) {
    // Ein Tippfehler zählt nur mit Menge. "Reise gebucht" soll kein Reis werden.
    const food = findFood(chunk) ?? (/\d/.test(mengenText(chunk)) ? findFoodVertippt(chunk) : null);
    if (!food) {
      if (normalize(chunk).length > 2) unresolved.push(chunk);
      continue;
    }
    // "Zwei Stücke Pizza" waren zwei ganze Pizzen, 1904 kcal. Ein Stück ist ein Achtel.
    const stueckG = food.pieceG && food.key.startsWith("pizza") && /\b(st(ü|ue)cke?|ecken?|slices?)\b/i.test(chunk) ? food.pieceG / 8 : food.pieceG;
    // "10 Mandeln" waren zehn Portionen, 300 g. Gezählt wird das Stück, die Portion gilt nur ohne Zahl.
    const einzeln = /\d/.test(mengenText(chunk)) ? STUECK_G[food.key] : undefined;
    const menge = extractGrams(chunk, einzeln ?? stueckG, food.handvollG, food.glasG, PACKUNG_G[food.key], TROCKEN.has(food.key));
    if (menge === null) {
      unresolved.push(chunk);
      continue;
    }
    // Milch ohne Menge: auf Müsli rund 200 ml, sonst ein Schuss.
    const kontext = !menge.explizit && !/\d/.test(mengenText(chunk)) ? KONTEXT_PORTION[food.key] : undefined;
    const vorher = treffer[treffer.length - 1]?.key;
    const grams = kontext && vorher && kontext.nach.includes(vorher) ? kontext.g : menge.grams;
    const factor = grams / 100;
    treffer.push({ key: food.key, explizit: menge.explizit, entry: {
      name: food.label,
      // Flüssiges bleibt in Milliliter, so wie es gesagt wurde. Gerechnet wird
      // mit 1 ml gleich 1 g, für Milch und Haferdrink weicht das um wenige
      // Prozent ab.
      quantity: `${Math.round(grams)} ${menge.ml || food.fluessig ? "ml" : "g"}`,
      kcal: Math.round(food.per100.kcal * factor),
      proteinG: round1(food.per100.proteinG * factor),
      fatG: round1(food.per100.fatG * factor),
      carbsG: round1(food.per100.carbsG * factor),
      ...(mikroFuer(food.key, grams) ?? {}),
    } });
  }
  // "Einen Shake mit 30 Gramm Proteinpulver" nennt dasselbe Pulver zweimal:
  // einmal als Behälter ohne Menge, einmal mit Menge. Ohne diese Regel
  // standen 60 Gramm Pulver im Tag. Wo dasselbe Lebensmittel mit einer
  // ausdrücklichen Menge vorkommt, fällt der Treffer ohne Menge weg.
  const mitMenge = new Set(treffer.filter((t) => t.explizit).map((t) => t.key));
  for (const t of treffer) {
    if (!t.explizit && mitMenge.has(t.key)) continue;
    entries.push(t.entry);
  }
  return { entries, unresolved };
}

/**
 * "200 g Reis 150 g Hähnchen 100 g Brokkoli" ohne ein Komma, so schreibt es die
 * Spracherkennung. Als ein Posten gelesen blieb nur das längste Wort übrig, mit
 * der ersten Menge. Getrennt wird vor jeder Menge, und nur, wenn danach jeder
 * Teil für sich ein Lebensmittel ist.
 */
function ohneKommas(chunk: string): string[] {
  const zahl = "(?:\\d+(?:[.,]\\d+)?|eine[nr]?|ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn)";
  const vorn = new RegExp(`\\s+(?=${zahl}\\s)|\\s+(?=\\d+(?:[.,]\\d+)?(?:g|ml|kg|l)\\b)`, "i");
  const beginnt = new RegExp(`^${zahl}(?:\\s|g\\b|ml\\b|kg\\b|l\\b)`, "i");
  // "Zum Frühstück drei Eier zwei Scheiben Brot" und "Mittag 250 g Hähnchen
  // 200 g Reis": was vor der ersten Menge steht und kein Lebensmittel ist,
  // verhinderte die Trennung, und Eier oder Reis fielen ohne ein Wort weg.
  const erste = chunk.search(new RegExp(`(?:^|\\s)${zahl}(?:\\s|g\\b|ml\\b|kg\\b|l\\b)`, "i"));
  if (erste > 0) {
    const davor = chunk.slice(0, erste).trim();
    const rest = chunk.slice(erste).trim();
    const geteilt = ohneKommas(rest);
    if (!findFood(davor)) { if (geteilt.length > 1) return geteilt; }
    // "Käse ein Joghurt eine Banane": der erste Posten steht ohne Menge da.
    else if (!/\d/.test(davor) && geteilt.every((t) => /\p{L}{3,}/u.test(t.replace(new RegExp(`^${zahl}\\s`, "i"), "")) && findFood(t) && findFood(t)!.key !== findFood(davor)!.key)
      && !/^\S+\s*(?:g|gramm|ml|kg|l|stück|stücke|scheiben?)\b/i.test(rest)) return [davor, ...geteilt];
  }
  const teile = beginnt.test(chunk)
    ? chunk.split(vorn)
    // "Haferflocken 80 g Milch 250 ml": die Menge steht hinten.
    : chunk.split(/(?<=\d\s?(?:g|gramm|ml|kg|l))\s+/i);
  if (teile.length < 2) return [chunk];
  const essbar = (t: string) => /\d|\p{L}+\s/u.test(t) && Boolean(findFood(t));
  if (teile.every(essbar)) return teile.map((t) => t.trim());
  // Ein unbekannter Posten zwischen bekannten: "200 g Reis 50 g Xylit 100 g
  // Skyr". Die bekannten zählen, der unbekannte wird gefragt. Vorher blieb
  // vom ganzen Stück ein einziger übrig.
  const eigen = (t: string) => /\d\s*(?:g|gramm|ml|milliliter|kg|kilo|l|liter)\s+\p{L}{3,}/iu.test(t);
  return teile.filter(essbar).length >= 2 && teile.every((t) => essbar(t) || eigen(t)) ? teile.map((t) => t.trim()) : [chunk];
}

// Wörter, die eine Bitte tragen und kein Lebensmittel. "Makros und
// Nährwerte bitte" am Ende eines diktierten Satzes stand sonst als offener
// Posten da, und die Antwort fragte nach der Menge von "Nährwerte bitte".
const BITTE = new Set(["vergessen", "einzutragen", "eintragen", "nachtragen", "zum", "mir", "beim", "makros", "makro", "naehrwerte", "naehrwert", "kalorien", "kcal", "bitte", "danke", "und", "die", "mir", "gib", "sag", "zeig", "alle", "auch", "ich", "hab", "habe", "hatte", "wir", "haben", "gegessen", "getrunken", "heute", "also", "am", "essen", "gerade", "gefruehstueckt", "fruehstueck", "mittag", "mittagessen", "abendessen", "dass", "das", "war", "waren"]);

/** Ein Teil ohne Zahl, der nur aus Wörtern einer Bitte besteht. */
function istBitte(chunk: string): boolean {
  const woerter = normalize(chunk).split(" ").filter(Boolean);
  // Wo und mit wem ist kein Posten: "zum Mittag war ich", "Kollegen beim Italiener".
  if (!/\d/.test(chunk) && !findFood(chunk) && /\b(italiener|chinese|grieche|bäcker|restaurant|kantine|mensa|büro|kolleg\w*|freunde?n?|kunden?|familie|eltern)\b/i.test(chunk)) return true;
  if (/^(mein|dein|unser)\w*\s+[a-zäöüß]+$/i.test(chunk.trim()) && !findFood(chunk)) return true;
  return woerter.length > 0 && !/\d/.test(chunk) && woerter.every((w) => BITTE.has(w));
}

/**
 * Nimmt Satzanfang und Satzende weg, die zu keinem Posten gehören. Ohne das
 * stand in der Antwort "Hab grad 400g Putengeschnetzeltes" als Name eines
 * Postens, den die App nicht kennt.
 */
function postenText(chunk: string): string {
  return chunk
    .trim()
    .replace(/^(ich\s+)?(hab|habe|hatte)\s+/i, "")
    .replace(/^(grad|gerade|eben|heute|vorhin|gestern)\s+/i, "")
    .replace(/\s+(gegessen|getrunken|gefuttert)\s*[.!]?$/i, "")
    .replace(/[.!]+$/, "")
    .trim();
}

/**
 * "Eine Pizza gegessen, war aber nur die Hälfte": der Nachsatz halbiert den
 * einen genannten Posten. Stehen mehrere da, bleibt offen, welcher gemeint ist.
 */
function haelfte(satz: string): string {
  const m = /^(.*?)(?:\s*[,;.]\s*|\s+)(?:(?:aber|war|waren|hab|habe|davon|allerdings|jedoch|ich)\s+)*(?:nur|bloß|bloss|lediglich)?\s*die\s+Hälfte(?:\s+(?:davon|gegessen|geschafft))*[.!]*$/i.exec(satz);
  if (!m) return satz;
  const artikel = /(?<![\wäöüß])(?:eine[nmr]?|ein|ne|nen|1)\s+(?=[a-zäöüß]{3,})/gi;
  return (m[1]!.match(artikel) ?? []).length === 1 ? m[1]!.replace(artikel, "halbe ") : satz;
}

/** Text, auf dem die Mengensuche läuft: gefaltet, Zahlwörter als Ziffern, Kommazahlen erhalten. */
function mengenText(chunk: string): string {
  const gefaltet = chunk
    .toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    // Die 3 in Omega-3 gehört zum Namen. Ohne Menge wurden daraus drei Portionen Öl.
    .replace(/\bomega[- ]?3\b/g, "omega");
  return gefaltet.replace(/\b[a-z]+\b/g, (w) => ZAHLWORT[w] ?? w);
}

const FLUESSIG = new Set(["ml", "milliliter", "l", "liter", "glas", "glaeser", "tasse"]);

/**
 * "eine Packung Skyr", "halbe Packung", "Viertel Packung", "3 Viertel Packung".
 * Nur mit bekannter Packungsgröße: ohne sie wäre jede Zahl geraten.
 */
function packungsMenge(text: string, packungG?: number): number | null {
  if (!packungG) return null;
  const m = text.match(/(?:(\d+(?:[.,]\d+)?)\s*)?(halbe[rsn]?|drittel|viertel)?\s*(?:packung(?:en)?|pckg|packerl|tueten?|beutel)\b/);
  if (!m) return null;
  const teil = m[2] ? (m[2].startsWith("halb") ? 0.5 : m[2] === "drittel" ? 1 / 3 : 0.25) : null;
  const zahl = m[1] ? Number(m[1].replace(",", ".")) : null;
  if (zahl !== null && !(zahl > 0)) return null;
  // "1 halbe Packung" kommt aus "eine halbe Packung": die 1 ist nur das Zahlwort.
  const faktor = teil === null ? (zahl ?? 1) : teil * (zahl && zahl !== 1 ? zahl : 1);
  return Math.round(packungG * faktor * 10) / 10;
}

export function extractGrams(chunk: string, pieceG?: number, handvollG?: number, glasG?: number, packungG?: number, trocken = false): { grams: number; explizit: boolean; ml?: boolean } | null {
  // Mehrere Zahlen im Posten: die mit Einheit gilt ("ein Joghurt 200 g",
  // "ein Bier 0,5 l"), sonst nähme die Suche das "ein" als Menge.
  let text = mengenText(chunk);
  const packung = packungsMenge(text, packungG);
  if (packung !== null) return { grams: packung, explizit: true };
  // "Ein Drittel Pizza" war eine ganze.
  text = text.replace(/(?:\b(\d+)\s*)?\b(drittel|viertel)\b/, (_, n: string | undefined, teil: string) =>
    String(Math.round(((Number(n) || 1) / (teil === "drittel" ? 3 : 4)) * 1000) / 1000));
  // "Eine halbe Pizza" ist 1 mal 0,5. Vorher galt die erste Zahl, also eine ganze.
  text = text.replace(/\b(\d+)\s+0\.5\b(?!\s*(?:kg|kilo|l|liter)\b)/g, (_, n: string) => String(Number(n) * 0.5));
  let match: RegExpExecArray | null = null;
  for (const m of text.matchAll(new RegExp(QUANTITY.source, "g"))) {
    if (!match) match = m as RegExpExecArray;
    if (m[3]) { match = m as RegExpExecArray; break; }
  }
  // Eine Handvoll hängt am Lebensmittel: Obst, Gemüse und Beeren rund 80 g,
  // Nüsse und Trockenobst rund 30 g. Beides die Portionsangaben des NHS
  // (5 A Day: eine Portion sind 80 g, "a handful"; eine Handvoll Nüsse 30 g).
  if (match && /^(handvoll|haende)$/.test(match[3] ?? "")) {
    const anzahl = Number((match[1] ?? "").replace(",", "."));
    if (Number.isFinite(anzahl) && anzahl > 0) return { grams: anzahl * (handvollG ?? (trocken ? 30 : 80)), explizit: true };
  }
  if (!match) return pieceG ? { grams: pieceG, explizit: false } : null;
  const amount = Number((match[1] ?? "").replace(",", "."));
  if (!Number.isFinite(amount) || amount <= 0) return pieceG ? { grams: pieceG, explizit: false } : null;
  const unit = (match[3] ?? "").replace(/n$/, "").replace(/s$/, "").replace(/(schuessel)e$/, "$1");
  const einheit = unit in UNIT_TO_GRAM ? unit : (match[3] ?? "");
  if (einheit && einheit in UNIT_TO_GRAM) {
    const gehaeuft = Boolean(match[2]?.startsWith("gehaeuft")) && LOEFFEL.has(einheit);
    // Eine Schüssel Müsli war 400 g trocken, 1380 kcal. Die 400 g gelten für Suppe und Salat.
    const proEinheit = trocken && einheit in TROCKEN_G ? TROCKEN_G[einheit]! : glasG && (einheit === "glas" || einheit === "glaeser") ? glasG : (UNIT_TO_GRAM[einheit] as number);
    return {
      grams: amount * proEinheit * (gehaeuft ? 2 : 1),
      explizit: true,
      ml: FLUESSIG.has(einheit),
    };
  }
  if (!pieceG) return null;
  // Klein und groß verschieben ein Stück um ein Fünftel. Annahme der App.
  const groesse = /\b(gross|riesig)(?:e[rsnm]?)?\b/.test(text) ? 1.2 : /\bklein(?:e[rsnm]?)?\b/.test(text) ? 0.8 : 1;
  // Eine Stückzahl ohne Einheit gilt nicht als ausdrückliche Menge. "Einen
  // Shake" ist der Becher, das Pulver darin steht mit Gramm daneben.
  // "200 Reis", "250 Hähnchen": niemand isst 250 Stück, gemeint sind Gramm.
  if (amount >= 30 && amount * pieceG > 3000) return { grams: Math.min(amount, 3000), explizit: true };
  return { grams: amount * pieceG * groesse, explizit: false };
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
