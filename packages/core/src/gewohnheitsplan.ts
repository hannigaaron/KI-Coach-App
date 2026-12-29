/**
 * Der eigene Wochenplan aus dem, was jemand sowieso isst.
 *
 * Der Nutzer erzählt je Mahlzeit, was normalerweise auf dem Teller liegt:
 * "meistens Haferflocken mit Banane, manchmal zwei Brötchen mit Käse, am
 * Wochenende Rührei". Daraus werden sieben Tage. Danach sucht `planVorschlaege`
 * die Stellen, an denen kleine Änderungen am meisten bringen. Der Plan bleibt
 * seiner: getauscht wird wenig, ergänzt und verschoben werden Mengen. Ein Plan
 * aus fremden Gerichten ist nach einer Woche vergessen.
 *
 * Kalorien und Makros kommen aus den gelesenen Posten und der Zutatentabelle,
 * nie aus einem Modell.
 *
 * Wie verbessert wird, steht in den Unterlagen von Personal Coach Aaron, und
 * so ist es hier gebaut: "80/20 Ernährungssystem", "Ernährungsroutine
 * entwickeln" und "Lebensmittelübersicht". Eine Routine statt eines Plans, bis
 * zu drei Optionen je Mahlzeit, und immer dieselbe Reihenfolge:
 *   1. Protein zuerst, rund 30 g in jede der drei Mahlzeiten, gleichmässig verteilt.
 *   2. Eine Handvoll Gemüse oder Obst dazu.
 *   3. Langkettige Kohlenhydrate. Morgens und mittags wenig, abends erwünscht.
 *      Nudeln höchstens zweimal die Woche.
 *   4. Gute Fette in kleinen Mengen, morgens gehören sie dazu. Milchprodukte light.
 *   5. 20 Prozent sind frei. Pizza am Freitag bleibt Pizza am Freitag.
 */
import { foldUmlauts } from "./memory.js";
import { artAusSatz, mahlzeitenTeilen } from "./mahlzeitart.js";
import { EIWEISS_MIN_G, postenAus, zutatPasst, type Ernaehrung } from "./rezepte.js";
import type { ZutatKey } from "./rezepte-daten.js";
import type { MahlzeitArt } from "./verteilung.js";
import type { GewaehltPosten } from "./tagesessen.js";

export interface EssplanMahlzeit { id: string; art: MahlzeitArt; name: string; posten: GewaehltPosten[]; /** Wochentage wie `Date.getDay()`. */ tage: number[] }
export interface PlanSumme { kcal: number; proteinG: number; fatG: number; carbsG: number }

const ALLE_TAGE = [1, 2, 3, 4, 5, 6, 0];
const falten = (t: unknown) => foldUmlauts(String(t ?? "").toLowerCase());

/* ---------- Was gesagt wurde ---------- */

export interface Variante { /** Leer heisst: an diesen Tagen fällt die Mahlzeit aus. */ text: string; /** Feste Tage, sonst frei. */ tage: number[] | null; gewicht: number }

const TAGWORT: Array<[RegExp, number[]]> = [
  [/\b(?:am |an den |jedes )?wochenende[ns]?\b/, [6, 0]],
  [/\b(?:unter der woche|werktags|wochentags|an arbeitstagen|in der woche)\b/, [1, 2, 3, 4, 5]],
  [/\b(?:am )?montag(?:s|en)?\b/, [1]], [/\b(?:am )?dienstag(?:s|en)?\b/, [2]], [/\b(?:am )?mittwoch(?:s|en)?\b/, [3]],
  [/\b(?:am )?donnerstag(?:s|en)?\b/, [4]], [/\b(?:am )?freitag(?:s|en)?\b/, [5]], [/\b(?:am )?samstag(?:s|en)?\b/, [6]], [/\b(?:am )?sonntag(?:s|en)?\b/, [0]],
];
const NEIN_WORT = /^(nichts|nix|nicht|kein|keine|keinen|keins|nie|nein|ne|ueberspring\w*|faellt)$/;
const NEIN_FUELL = new Set("da dann das ich esse gar fruehstuecke snacke es gibt normalerweise eigentlich meistens meist immer lasse lass davon dafuer erst morgens mittags abends zum fruehstueck mittagessen abendessen mittag abend snack snacks zwischendurch weg aus so auch habe hab brauche hunger sonst anders was groessere groesseres und oder am wochenende".split(" "));

/** Heisst die Antwort, dass es diese Mahlzeit nicht gibt? "Morgens esse ich eigentlich nichts" schon, "keinen Kaffee, nur Tee" nicht. */
export const isstNichts = (text: string): boolean => {
  const w = falten(text).replace(/[^a-z0-9 ]+/g, " ").split(" ").filter(Boolean);
  return !w.length || (w.some((x) => NEIN_WORT.test(x)) && w.every((x) => NEIN_WORT.test(x) || NEIN_FUELL.has(x)));
};
/** Am Wochenende ist alles wie sonst. */
const wieSonst = (text: string) => isstNichts(text) || /^(?:\W|nichts|nix|anders|ist|alles|das|es|genau|genauso|gleich|gleiche|selbe|dasselbe|wie|immer|sonst|unter|der|woche|eigentlich)+$/.test(falten(text));

/** Alle Tage, die ein Stück nennt, oder null. */
export function wochentageAus(text: string): number[] | null {
  const t = falten(text);
  const tage = new Set<number>();
  for (const [re, liste] of TAGWORT) if (re.test(t)) for (const x of liste) tage.add(x);
  return tage.size ? ALLE_TAGE.filter((x) => tage.has(x)) : null;
}

/** Nimmt Wörter heraus, gesucht in der gefalteten Fassung, damit Umlaute im Rest stehen bleiben. */
function ohne(roh: string, re: RegExp): string {
  const karte: number[] = [];
  let t = "";
  for (let i = 0; i < roh.length; i++) { const g = falten(roh[i]!); for (let k = 0; k < g.length; k++) karte.push(i); t += g; }
  karte.push(roh.length);
  let aus = "";
  let von = 0;
  for (const m of t.matchAll(new RegExp(re.source, "g"))) { aus += `${roh.slice(von, karte[m.index!]!)} `; von = karte[m.index! + m[0].length]!; }
  return (aus + roh.slice(von)).replace(/\s+/g, " ").trim();
}

const SELTEN = /\b(manchmal|ab und zu|ab und an|hin und wieder|gelegentlich|selten|auch mal|zwischendurch mal)\b/;
const OFT = /\b(meistens|meist|normalerweise|in der regel|immer|fast immer|jeden tag|taeglich|oft|haeufig|eigentlich|tendenziell|ueblicherweise|standardmaessig)\b/;
const RAND = /\b(und )?(da |dann )?(esse|trinke|nehme|mache|hole|gibt es|gibts|habe|hab) (ich |mir |es |bei mir )*(dann |da |auch |mal |so )*|\b(ich|mir) (esse|trinke|nehme|mache|hole) (mir )?|\b(zum|zu|als) (fruehstueck|mittagessen|mittag|abendessen|abendbrot|abend|snack)\b|\b(mittags|abends|morgens)\b|\b(so was wie|sowas wie|irgendwas mit|sowas|halt|einfach|entweder)\b/;

const TAGNAMEN = ["montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag", "sonntag"];
/** "Montags bis donnerstags" als Aufzählung, damit alles dahinter nur einzelne Tage kennen muss. */
const spannenAufloesen = (t: string) => t.replace(/\b(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)(morgen|mittag|abend)s?\b/gi, "$1s $2s").replace(/\b(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)s?\s+bis\s+(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)s?\b/gi, (_, a: string, b: string) => {
  const von = TAGNAMEN.indexOf(a.toLowerCase());
  const bis = TAGNAMEN.indexOf(b.toLowerCase());
  return (von <= bis ? TAGNAMEN.slice(von, bis + 1) : [...TAGNAMEN.slice(von), ...TAGNAMEN.slice(0, bis + 1)]).map((x) => `${x}s`).join(" und ");
});
/** Vor jedem Wochentag, der ein neues Stück beginnt. Ein Tag vor "und" gehört zur Aufzählung. */
const VOR_TAG = /,?\s+(?:und\s+|aber\s+)?(?=(?:am wochenende|unter der woche|werktags|wochentags|(?:am\s+)?(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)s?\b(?!\s+und\s))\s)/gi;

/** Zerlegt eine Antwort in ihre Varianten: "oder", "manchmal", neue Sätze und Wochentage trennen. */
export function antwortVarianten(antwort: string): Variante[] {
  const roh = spannenAufloesen(String(antwort ?? "").replace(/\s+/g, " ").trim());
  if (isstNichts(roh)) return [];
  const t = roh
    .replace(/[.;!?]\s+(?=\S)/g, " \u0001 ")
    .replace(/,?\s+(?:oder auch|oder aber|oder)\s+(?!(?:so|ähnlich\w*|sowas)\b)/gi, " \u0001\u0002 ")
    .replace(/,?\s+(?:und\s+)?(?=(?:manchmal|ab und zu|ab und an|hin und wieder|gelegentlich)\s)/gi, " \u0001 ")
    .replace(/,?\s+(?:und\s+)?(?:sonst|ansonsten)\s+/gi, " \u0001 meistens ")
    .replace(VOR_TAG, " \u0001 ");
  const aus: Variante[] = [];
  let offen: string | null = null;
  let davor = null as Variante | null;
  for (const teil of t.split("\u0001").map((x) => x.trim()).filter(Boolean)) {
    // "Am Wochenende Rührei oder Pfannkuchen": nach dem Oder gelten dieselben Tage.
    const oder = teil.startsWith("\u0002");
    const stueck = teil.replace("\u0002", "").trim();
    // "Samstags und sonntags Rührei": der Tag allein gehört zum nächsten Stück.
    const ganz: string = offen ? `${offen} ${stueck}` : stueck;
    offen = null;
    let tage = wochentageAus(ganz);
    const g = falten(ganz);
    const gewicht: number = SELTEN.test(g) || (oder && (davor?.gewicht === 1 || /^mal\b/.test(g))) ? 1 : OFT.test(g) ? 4 : 2;
    if (oder && !tage) tage = davor?.tage ?? null;
    let text = ganz;
    for (const re of [...TAGWORT.map(([r]) => r), SELTEN, OFT, RAND]) text = ohne(text, re);
    text = text.replace(/^(?:[,.;:\s]|(?:und|aber|dann|auch|mal|mit|dafür|eher)\s)+/i, "").replace(/(?:[,.;:\s]|\s(?:und|oder so|oder ähnliches|dann|aber))+$/i, "").trim();
    if (!/[a-zäöü]{3}/i.test(text.replace(/\bund\b/gi, ""))) { if (tage) offen = ganz; continue; }
    if (isstNichts(text)) text = "";
    if (tage && tage.length === 7) tage = null;
    davor = { text, tage, gewicht };
    aus.push(davor);
  }
  return aus.some((v) => v.text) ? aus : [];
}

/**
 * Verteilt die Varianten auf die Woche. Feste Tage zuerst, der Rest nach
 * Häufigkeit und so, dass dasselbe nicht unnötig zweimal hintereinander kommt.
 */
export function aufTageVerteilen<T extends { tage: number[] | null; gewicht: number }>(varianten: T[]): Array<T & { tage: number[] }> {
  const aus = varianten.map((v) => ({ ...v, tage: [] as number[] }));
  const frei = new Set(ALLE_TAGE);
  // Bei festen Tagen gewinnt die engere Angabe: "unter der Woche Müsli, freitags
  // Croissant". Mehrere für dieselben Tage wechseln sich ab.
  for (const d of ALLE_TAGE) {
    const da = varianten.map((v, i) => ({ v, i })).filter((x) => x.v.tage?.includes(d));
    if (!da.length) continue;
    const eng = Math.min(...da.map((x) => x.v.tage!.length));
    const w = da.filter((x) => x.v.tage!.length === eng).sort((a, b) => aus[a.i]!.tage.length / a.v.gewicht - aus[b.i]!.tage.length / b.v.gewicht)[0]!;
    aus[w.i]!.tage.push(d);
    frei.delete(d);
  }
  const offen = varianten.map((v, i) => ({ i, g: v.gewicht, n: 0 })).filter((x) => varianten[x.i]!.tage === null);
  if (!offen.length) return aus.filter((v) => v.tage.length);
  const summe = offen.reduce((s, x) => s + x.g, 0);
  let k = 0;
  let letzte = -1;
  for (const d of ALLE_TAGE.filter((x) => frei.has(x))) {
    k++;
    const rang = (x: (typeof offen)[number]) => (x.g / summe) * k - x.n - (x.i === letzte ? 0.25 : 0);
    const w = [...offen].sort((a, b) => rang(b) - rang(a) || a.i - b.i)[0]!;
    w.n++; letzte = w.i;
    aus[w.i]!.tage.push(d);
  }
  return aus.filter((v) => v.tage.length);
}

/** "Samstags Brunch mit Rührei, abends Pizza": welche Mahlzeit in einem Stück gemeint ist. Die Tage gelten bis zum Satzende. */
export function antwortNachMahlzeit(antwort: string): Array<{ art: MahlzeitArt | null; text: string; tage: number[] | null }> {
  const roh = spannenAufloesen(String(antwort ?? "").replace(/\s+/g, " ").trim()).replace(/\b(?:zum\s+)?(?:brunch|brunche|spätstück)\b/gi, "zum Frühstück");
  const aus: Array<{ art: MahlzeitArt | null; text: string; tage: number[] | null }> = [];
  for (const satz of roh.split(/[.;!]\s+(?=\S)/)) {
    let tageVorher: number[] | null = null;
    for (const stueck of satz.replace(/,?\s+(?:und\s+)?(?:sonst|ansonsten)\s+/gi, " \u0001 meistens ").replace(VOR_TAG, " \u0001 ").split("\u0001").map((x) => x.trim()).filter(Boolean)) {
      const tage: number[] | null = /^meistens\b/.test(stueck) ? null : wochentageAus(stueck) ?? tageVorher;
      tageVorher = tage;
      // Ohne die Tage liest `mahlzeitenTeilen` die Reihenfolge richtig: "Samstags" davor sah aus wie Essen.
      let text = stueck;
      for (const [re] of TAGWORT) text = ohne(text, re);
      text = text.replace(/^(?:[,\s]|(?:und|dann|gibt es|esse ich)\s)+/i, "");
      for (const t of mahlzeitenTeilen(text)) if (/[a-zäöü]{3}/i.test(t)) aus.push({ art: artAusSatz(t), text: t, tage });
    }
  }
  return aus;
}

/* ---------- Das Interview ---------- */

export type FrageId = MahlzeitArt | "wochenende";
/** Eine Frage auf einmal. Die Beispiele zeigen, dass Häufigkeit und Tage mitgesagt werden dürfen. */
export const PLAN_FRAGEN: Array<{ id: FrageId; frage: string; beispiel: string; nein: string }> = [
  { id: "fruehstueck", frage: "Was frühstückst du normalerweise?", beispiel: "Meistens Haferflocken mit Banane, manchmal zwei Brötchen mit Käse", nein: "Ich frühstücke nicht" },
  { id: "mittagessen", frage: "Was isst du mittags?", beispiel: "Reis mit Hähnchen oder Nudeln mit Hackfleischsoße, freitags Döner", nein: "Mittags esse ich nichts" },
  { id: "abendessen", frage: "Und was gibt es abends?", beispiel: "Zwei Scheiben Brot mit Käse und Gurke, manchmal Pizza", nein: "Abends esse ich nichts" },
  { id: "snack", frage: "Was isst und trinkst du zwischendurch?", beispiel: "Ein Apfel, Kaffee mit Milch und abends eine Handvoll Chips", nein: "Nichts zwischendurch" },
  { id: "wochenende", frage: "Was ist am Wochenende anders?", beispiel: "Samstags Brunch mit Rührei und Brötchen, abends Pizza", nein: "Nichts, alles gleich" },
];

/** Die Stücke einer Antwort, jedes mit seiner Mahlzeit. */
function stueckeAus(id: FrageId, antwort: string): Array<{ art: MahlzeitArt; text: string; tage: number[] | null }> {
  // "Abends Chips" auf die Frage nach Snacks ist ein Snack und kein Abendessen.
  if (id === "snack") return [{ art: "snack", text: antwort, tage: null }];
  const teile = antwortNachMahlzeit(antwort);
  if (id !== "wochenende" && new Set(teile.map((t) => t.art).filter(Boolean)).size < 2) return [{ art: id, text: antwort, tage: null }];
  let art: MahlzeitArt = id === "wochenende" ? "abendessen" : id;
  return teile.map((t) => {
    if (t.art) art = t.art;
    const klein = id === "wochenende" && art !== "fruehstueck" && NASCHEN.test(wort(t.text)) && t.text.split(" ").length <= 4;
    return { art: klein ? "snack" : art, text: t.text, tage: t.tage };
  });
}

/** Welche anderen Mahlzeiten eine Antwort schon mitbeantwortet, damit niemand zweimal gefragt wird. */
export function schonBeantwortet(id: FrageId, antwort: string): MahlzeitArt[] {
  return id === "wochenende" || id === "snack" ? [] : [...new Set(stueckeAus(id, antwort).map((s) => s.art))].filter((a) => a !== id);
}

/** Aus allen Antworten die Woche: je Mahlzeit die Varianten mit ihren Tagen. Das Wochenende geht vor. */
export function antwortenZuTagen(antworten: Partial<Record<FrageId, string>>): Array<{ art: MahlzeitArt; text: string; tage: number[] }> {
  const nach = new Map<MahlzeitArt, Variante[]>([["fruehstueck", []], ["mittagessen", []], ["abendessen", []], ["snack", []]]);
  for (const id of ["wochenende", "fruehstueck", "mittagessen", "abendessen", "snack"] as FrageId[]) {
    const antwort = String(antworten[id] ?? "").trim();
    if (!antwort || (id === "wochenende" ? wieSonst(antwort) : isstNichts(antwort))) continue;
    for (const s of stueckeAus(id, antwort)) {
      const vs = antwortVarianten(s.text);
      const standard = s.tage ?? (id === "wochenende" ? [6, 0] : null);
      if (!vs.length && isstNichts(s.text) && standard) vs.push({ text: "", tage: standard, gewicht: 2 });
      for (const v of vs) nach.get(s.art)!.push({ ...v, tage: v.tage ?? standard });
    }
  }
  const aus = [...nach].flatMap(([art, vs]) => aufTageVerteilen(vs).filter((v) => v.text).map((v) => ({ art, text: v.text, tage: v.tage })));
  // Pizza freitags und Pizza am Wochenende ist eine Variante. Die häufigste steht oben.
  const eins = new Map<string, { art: MahlzeitArt; text: string; tage: number[] }>();
  for (const x of aus) {
    const k = `${x.art}|${falten(x.text)}`;
    const da = eins.get(k);
    if (da) da.tage = ALLE_TAGE.filter((d) => da.tage.includes(d) || x.tage.includes(d)); else eins.set(k, { ...x });
  }
  const reihe = [...nach.keys()];
  return [...eins.values()].sort((a, b) => reihe.indexOf(a.art) - reihe.indexOf(b.art) || b.tage.length - a.tage.length);
}

const TAG_KURZ = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
/** "Mo bis Fr", "Sa und So", "Jeden Tag". */
export function plantageText(tage: number[]): string {
  const t = ALLE_TAGE.filter((d) => tage.includes(d));
  if (t.length === 7) return "Jeden Tag";
  const pos = t.map((d) => ALLE_TAGE.indexOf(d));
  if (t.length > 2 && pos[pos.length - 1]! - pos[0]! === t.length - 1) return `${TAG_KURZ[t[0]!]} bis ${TAG_KURZ[t[t.length - 1]!]}`;
  const n = t.map((d) => TAG_KURZ[d]!);
  return n.length < 2 ? n.join("") : `${n.slice(0, -1).join(", ")} und ${n[n.length - 1]}`;
}

/* ---------- Rechnen ---------- */

const summe = (posten: GewaehltPosten[]): PlanSumme => posten.reduce((s, p) => ({
  kcal: s.kcal + p.kcal, proteinG: s.proteinG + p.proteinG, fatG: s.fatG + p.fatG, carbsG: s.carbsG + p.carbsG,
}), { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0 });
export const mahlzeitSumme = (m: Pick<EssplanMahlzeit, "posten">): PlanSumme => {
  const s = summe(m.posten);
  return { kcal: Math.round(s.kcal), proteinG: Math.round(s.proteinG), fatG: Math.round(s.fatG), carbsG: Math.round(s.carbsG) };
};

export function tagSumme(plan: EssplanMahlzeit[], wochentag: number): PlanSumme {
  return mahlzeitSumme({ posten: plan.filter((m) => m.tage.includes(wochentag)).flatMap((m) => m.posten) });
}
/** Der Schnitt über die sieben Tage. */
export function planSchnitt(plan: EssplanMahlzeit[]): PlanSumme {
  const s = ALLE_TAGE.map((d) => tagSumme(plan, d)).reduce((a, x) => ({ kcal: a.kcal + x.kcal, proteinG: a.proteinG + x.proteinG, fatG: a.fatG + x.fatG, carbsG: a.carbsG + x.carbsG }));
  return { kcal: Math.round(s.kcal / 7), proteinG: Math.round(s.proteinG / 7), fatG: Math.round(s.fatG / 7), carbsG: Math.round(s.carbsG / 7) };
}

/** Eine Menge neu, mit passenden Werten. Null, wenn die Menge keine Zahl hat oder sich nicht sinnvoll teilen lässt. */
export function mengeAendern(p: GewaehltPosten, faktor: number): GewaehltPosten | null {
  const m = /^(\d+(?:[.,]\d+)?)\s*(.*)$/.exec(p.quantity.trim());
  if (!m) return null;
  const alt = Number(m[1]!.replace(",", "."));
  if (!(alt > 0)) return null;
  const einheit = m[2]!;
  const gewicht = /^(g|gramm|ml)\b/i.test(einheit);
  // Stücke bleiben ganz: 1,4 Brötchen kauft niemand. Auch wenn sie in Gramm
  // dastehen, `STUECK_G` sind die Gewichte der Tabelle.
  const stueck = gewicht ? STUECK_G.find(([re]) => re.test(wort(p.name)))?.[1] : undefined;
  const schritt = stueck && alt % stueck === 0 ? stueck : gewicht ? 10 : 1;
  const neu = Math.max(schritt, Math.round((alt * faktor) / schritt) * schritt);
  if (neu === alt) return null;
  const f = neu / alt;
  return { ...p, quantity: `${String(neu).replace(".", ",")} ${einheit}`.trim(), kcal: p.kcal * f, proteinG: p.proteinG * f, fatG: p.fatG * f, carbsG: p.carbsG * f };
}

/* ---------- Was besser geht ---------- */

export type PlanSchritt =
  | { typ: "dazu"; posten: GewaehltPosten }
  | { typ: "menge"; name: string; posten: GewaehltPosten }
  | { typ: "weg"; name: string };
/** `tage`: gilt nur an diesen Tagen, etwa Reis statt Nudeln ab dem dritten Mal in der Woche. */
export interface PlanVorschlag { id: string; mahlzeitId: string; titel: string; grund: string; schritte: PlanSchritt[]; delta: { kcal: number; proteinG: number }; tage?: number[] }

const SOFTDRINK = /\b(coca|cola|fanta|sprite|limo\w*|eistee|energy\w*|red bull|spezi|mezzo mix|ice tea)\b/;
const OHNE_ZUCKER = /\b(zero|light|zuckerfrei|ohne zucker|sugarfree)\b/;
const NASCHEN = /\b(chips|schoko\w*|snickers|mars|twix|bounty|kitkat|milka|lindt|gummi\w*|haribo|keks\w*|kuchen|\w+kuchen|donut\w*|eis|eiscreme|waffel\w*|praline\w*|bonbon\w*|flips|popcorn|croissant\w*|berliner|muffin\w*|toffifee|ferrero|nutella|nuss nougat creme)\b/;
/** Mahlzeiten für die 20 Prozent: "Pizza mit Freunden, ein Stück Kuchen". */
const GENUSS = /\b(\w*pizza\w*|\w*burger|doener\w*|duerum|yufka|lahmacun|currywurst|pommes|bratwurst|croissant\w*|pfannkuchen|waffel\w*|nutella|nuss nougat creme|\w*kuchen|eis|eiscreme|donut\w*|nuggets|chips)\b/;
const GEMUESE = /\b(\w*gemuese\w*|brokkoli|blumenkohl|\w*salat|rucola|tomate\w*|paprika|gurke\w*|zucchini|spinat|karotte\w*|moehre\w*|champignon\w*|pilze|aubergine|bohnen|erbsen|kohlrabi|rosenkohl|spargel|passierte|tomatensosse|bolognese\w*|lauch|radieschen|kuerbis|sauerkraut|rotkohl|edamame)\b/;
const OBST = /\b(\w*beere\w*|banane\w*|apfel|aepfel|kiwi\w*|orange\w*|birne\w*|mango|trauben|melone|ananas|obst\w*|pfirsich\w*|kirsche\w*|mandarine\w*|clementine\w*)\b/;
const KOHLENHYDRATE = /\b(reis|\w*nudeln|spaghetti|pasta|penne|kartoffel\w*|suesskartoffel\w*|\w*brot|broetchen|toast\w*|haferflocken|\w*muesli|cornflakes|couscous|quinoa|wrap\w*|gnocchi|knoedel|bulgur|baguette|spaetzle)\b/;
const NUDELN = /\b(\w*nudeln|spaghetti|pasta|penne|spaetzle)\b/;
/** Kurzkettig oder aus Weissmehl. Dafür kommt das Langkettige aus derselben Ecke. */
const WEISSMEHL = /\b(toast|toastbrot|weissbrot|broetchen|baguette|ciabatta)\b/;
const HERZHAFT = /\b(\w*brot|broetchen|toast\w*|\w*kaese|gouda|wurst|salami|schinken|ei|eier|ruehrei|spiegelei\w*|omelett\w*|speck|lachs|laugen\w*|baguette)\b/;
const GUTE_FETTE = /\b(avocado|\w*nuss|\w*nuesse|\w*kerne|mandel\w*|chiasamen|leinsamen|\w*oel|lachs|ei|eier|ruehrei|spiegelei\w*|hirtenkaese|feta|mozzarella\w*|erdnussbutter|\w*mus)\b/;
const VOLLFETT = /\b(gouda|kaese|emmentaler|edamer|butterkaese|bergkaese|mozzarella)\b/;
const SUESS = /\b(nutella|nuss nougat creme|honig|marmelade|konfituere|\w*sirup)\b/;
const BROT = /\b(\w*brot|broetchen|toast\w*|baguette|laugen\w*)\b/;
const HACK = /\b(bolognese\w*|hack\w*|\w*hackfleisch\w*)\b/;
const STUECK_G: Array<[RegExp, number]> = [[/\bbroetchen\b/, 55], [/\btoast\w*\b/, 25], [/\b\w*brot\b/, 45], [/\b(ei|eier)\b/, 58], [/\bwrap\w*\b/, 65]];
const wort = (t: string) => falten(t).replace(/[^a-z0-9 ]+/g, " ");
const kurz = (n: string) => n.replace(/, .*$/, "");

/** Ein Posten, der überwiegend Eiweiss liefert, etwa Hähnchen, Skyr oder Quark. */
const istEiweiss = (p: GewaehltPosten) => p.kcal > 0 && p.proteinG * 4 >= p.kcal * 0.35 && p.proteinG >= 5;
const zuPosten = (k: ZutatKey, g: number): GewaehltPosten => {
  const p = postenAus(k, g);
  return { name: p.name, quantity: p.menge, kcal: p.kcal, proteinG: p.proteinG, fatG: p.fatG, carbsG: p.carbsG };
};
const gramm = (p: GewaehltPosten): number | null => { const m = /^(\d+(?:[.,]\d+)?)\s*(?:g|gramm)\b/i.exec(p.quantity); return m ? Number(m[1]!.replace(",", ".")) : null; };

/** "Ziel rund 30 g pro Mahlzeit", 80/20 Ernährungssystem, Seite 5. */
export const PROTEIN_JE_MAHLZEIT_G = 30;
/** "Verteile es gleichmäßig über den Tag", Seite 3. Der Snack ergänzt nur. */
const ANTEIL: Record<MahlzeitArt, number> = { fruehstueck: 0.29, mittagessen: 0.29, abendessen: 0.29, snack: 0.13 };
/**
 * Proteinquellen nach Tageszeit aus der Lebensmittelübersicht, mit üblicher und
 * grösster Menge in g. Beim Snack gilt die Reihenfolge von Coach Aaron: Shake,
 * Riegel, Skyr, Grießpudding, Pudding.
 */
const QUELLEN: Record<"suess" | "herzhaft" | "brotzeit" | "haupt" | "hack" | "snack", Array<[ZutatKey, number, number]>> = {
  suess: [["skyr", 200, 300], ["magerquark", 200, 300], ["magerquarkLf", 200, 300], ["whey", 30, 30], ["griesspudding_hp", 200, 200], ["sojajoghurt", 250, 400]],
  herzhaft: [["ei", 116, 174], ["raeucherlachs", 75, 100], ["mozzarella", 125, 125], ["magerquark", 150, 250], ["magerquarkLf", 150, 250], ["tofu", 150, 200]],
  brotzeit: [["thunfisch", 100, 150], ["ei", 116, 174], ["mozzarella", 125, 125], ["magerquark", 150, 250], ["magerquarkLf", 150, 250], ["tofu", 150, 200]],
  hack: [["rinderhack", 80, 150]],
  haupt: [["haehnchen", 120, 200], ["lachs", 125, 150], ["thunfisch", 100, 150], ["ei", 116, 174], ["tofu", 200, 300], ["kidneybohnen", 200, 250]],
  snack: [["whey", 30, 30], ["proteinriegel", 45, 45], ["skyr", 200, 300], ["griesspudding_hp", 200, 200], ["proteinpudding", 200, 200], ["magerquarkLf", 200, 300], ["sojajoghurt", 250, 400]],
};

const wendeAn = (posten: GewaehltPosten[], schritte: PlanSchritt[]): GewaehltPosten[] => schritte.reduce<GewaehltPosten[]>((liste, s) => {
  if (s.typ === "dazu") return [...liste, s.posten];
  if (s.typ === "weg") return liste.filter((p) => p.name !== s.name);
  return liste.map((p) => (p.name === s.name ? s.posten : p));
}, posten);

/**
 * Der Plan mit den gewählten Vorschlägen. Eine Beilage wird immer von der Menge
 * im Plan aus gesetzt, deshalb darf jeder Vorschlag einzeln weggelassen werden.
 * Ein Vorschlag für einzelne Tage macht daraus eine zweite Fassung der Mahlzeit.
 */
export function vorschlaegeAnwenden(plan: EssplanMahlzeit[], vorschlaege: PlanVorschlag[]): EssplanMahlzeit[] {
  const mit = (m: EssplanMahlzeit, liste: PlanVorschlag[]) => {
    if (!liste.length) return m;
    const posten = wendeAn(m.posten, liste.flatMap((v) => v.schritte));
    return { ...m, posten, name: planName(posten) || m.name };
  };
  return plan.flatMap((m) => {
    const meine = vorschlaege.filter((v) => v.mahlzeitId === m.id);
    const einzeln = m.tage.filter((d) => meine.some((v) => v.tage?.includes(d)));
    const alle = { ...mit(m, meine.filter((v) => !v.tage)), tage: m.tage.filter((d) => !einzeln.includes(d)) };
    return [alle, { ...mit(m, meine), id: `${m.id}-t`, tage: einzeln }].filter((x) => x.tage.length);
  });
}

/** Ein kurzer Name aus den grössten Posten: "Reis, Hähnchenbrust, Brokkoli". */
export function planName(posten: GewaehltPosten[]): string {
  const sauber = (n: string) => kurz(n).replace(/\s*\(.*?\)/g, "").trim();
  return [...new Set(posten.map((p) => sauber(p.name)))].slice(0, 4).join(", ");
}

export interface EssplanZiel { kcal: number; proteinG: number }

/** Die Mahlzeiten, die in die freien 20 Prozent passen, die seltensten zuerst. Und wie viele es insgesamt sind. */
export function freieMahlzeiten(plan: EssplanMahlzeit[]): { frei: Set<string>; genuss: number; passt: number; alle: number } {
  const haupt = plan.filter((m) => m.art !== "snack");
  const alle = haupt.reduce((s, m) => s + m.tage.length, 0);
  const passt = Math.floor(alle * 0.2);
  const gen = haupt.filter((m) => m.posten.some((p) => GENUSS.test(wort(p.name)))).sort((a, b) => a.tage.length - b.tage.length);
  const frei = new Set<string>();
  let rest = passt;
  for (const m of gen) if (m.tage.length <= rest) { frei.add(m.id); rest -= m.tage.length; }
  return { frei, genuss: gen.reduce((s, m) => s + m.tage.length, 0), passt, alle };
}

/** Was zum ganzen Plan zu sagen ist und sich nicht mit einem Häkchen erledigt. Höchstens zwei Sätze. */
export function planHinweise(plan: EssplanMahlzeit[]): string[] {
  const aus: string[] = [];
  const { genuss, passt, alle } = freieMahlzeiten(plan);
  if (genuss > passt) aus.push(`${genuss} von ${alle} Mahlzeiten sind Fast Food oder Süßes. In deine freien 20 % ${passt === 1 ? "passt eine" : `passen ${passt}`}.`);
  else if (genuss) aus.push(`${genuss === 1 ? "Eine Mahlzeit" : `${genuss} Mahlzeiten`} für den Genuss. Passt in deine freien 20 %.`);
  const fehlt = (["fruehstueck", "mittagessen", "abendessen"] as MahlzeitArt[]).filter((a) => !plan.some((m) => m.art === a));
  if (fehlt.length === 1) aus.push(`Drei Mahlzeiten am Tag sind das Ziel. Dir fehlt ${ARTIKEL[fehlt[0]!]}.`);
  return aus.slice(0, 2);
}

/**
 * Die Vorschläge zu einem Plan in der Reihenfolge von Coach Aaron: erst Protein,
 * dann Gemüse oder Obst, dann die Kohlenhydrate, dann die Fette, zuletzt die
 * Mengen für das Kalorienziel. Die freien 20 Prozent bleiben unberührt.
 */
export function planVorschlaege(plan: EssplanMahlzeit[], ziel: EssplanZiel, ernaehrung: Ernaehrung = {}): PlanVorschlag[] {
  const aus: PlanVorschlag[] = [];
  const stand = new Map(plan.map((m) => [m.id, m.posten]));
  const jetzt = (): EssplanMahlzeit[] => plan.map((m) => ({ ...m, posten: stand.get(m.id)! }));
  const kcal = () => planSchnitt(jetzt()).kcal;
  const nimm = (m: EssplanMahlzeit, kennung: string, titel: string, grund: string, schritte: PlanSchritt[], tage?: number[]) => {
    const vorher = summe(stand.get(m.id)!);
    const neu = wendeAn(stand.get(m.id)!, schritte);
    const nachher = summe(neu);
    // Was nur an einzelnen Tagen gilt, verändert den Stand für die übrigen nicht.
    if (!tage) stand.set(m.id, neu);
    aus.push({ id: `${m.id}-${kennung}`, mahlzeitId: m.id, titel, grund, schritte, delta: { kcal: Math.round(nachher.kcal - vorher.kcal), proteinG: Math.round(nachher.proteinG - vorher.proteinG) }, ...(tage ? { tage } : {}) });
  };
  const darf = (k: ZutatKey) => zutatPasst(k, ernaehrung);
  const hat = (m: EssplanMahlzeit, re: RegExp) => stand.get(m.id)!.some((p) => re.test(wort(p.name)));
  const kennung = (p: GewaehltPosten) => wort(p.name).trim().replace(/\s+/g, "-");
  const { frei } = freieMahlzeiten(plan);
  const dran = plan.filter((m) => !frei.has(m.id));
  const suess = (m: EssplanMahlzeit) => hat(m, SUESS) || (m.art === "fruehstueck" && !hat(m, HERZHAFT));

  // 1. Protein ist Priorität Nummer 1. Die drei Mahlzeiten zuerst, der Snack nur, wenn danach noch etwas fehlt.
  const arten = [...new Set(plan.map((m) => m.art))];
  const teiler = arten.reduce((s, a) => s + ANTEIL[a], 0) || 1;
  const benutzt = new Set<ZutatKey>();
  for (const m of [...dran].sort((a, b) => Number(a.art === "snack") - Number(b.art === "snack"))) {
    const posten = stand.get(m.id)!;
    const snack = m.art === "snack";
    if (snack && planSchnitt(jetzt()).proteinG >= ziel.proteinG * 0.95) continue;
    const da = summe(posten).proteinG;
    const soll = Math.min(55, Math.max(snack ? EIWEISS_MIN_G.snack : PROTEIN_JE_MAHLZEIT_G, (ziel.proteinG * ANTEIL[m.art]) / teiler));
    // Ein gutes Mittagessen mit 40 statt 48 g braucht keinen Rat.
    if (da >= soll * 0.85 || (!snack && da >= PROTEIN_JE_MAHLZEIT_G && da >= soll * 0.75)) continue;
    // Der Snack füllt, was dem Tag noch fehlt, die Mahlzeiten füllen ihren Anteil.
    const fehlt = snack ? Math.max(soll - da, ziel.proteinG - planSchnitt(jetzt()).proteinG) : soll - da;
    const grund = (plus: number) => `Protein von ${Math.round(da)} auf ${Math.round(da) + plus} g`;
    const quelle = [...posten].filter(istEiweiss).sort((a, b) => b.proteinG - a.proteinG)[0];
    // Reicht eine grössere Portion von dem, was schon da ist? Bis zur Hälfte mehr.
    if (quelle && quelle.proteinG * 0.5 >= fehlt * 0.8) {
      const neu = mengeAendern(quelle, Math.min(1.5, 1 + fehlt / quelle.proteinG));
      if (neu && neu.proteinG > quelle.proteinG) {
        nimm(m, "eiweiss", statt(quelle, neu), grund(Math.round(neu.proteinG - quelle.proteinG)), [{ typ: "menge", name: quelle.name, posten: neu }]);
        continue;
      }
    }
    const lagen: Array<keyof typeof QUELLEN> = snack ? ["snack"]
      : suess(m) ? ["suess"]
      : m.art === "fruehstueck" ? ["herzhaft"]
      : hat(m, GENUSS) ? ["snack"]
      : hat(m, BROT) ? ["brotzeit"]
      : hat(m, HACK) ? ["hack", "haupt"] : ["haupt"];
    // Was schon auf dem Teller liegt, steht nicht zweimal da, und nicht überall dieselbe Quelle.
    const moeglich = lagen.flatMap((l) => QUELLEN[l]).filter(([k]) => darf(k) && !posten.some((p) => wort(p.name).includes(wort(postenAus(k, 100).name).split(" ")[0]!)));
    const wahl = moeglich.find(([k]) => !benutzt.has(k) || snack || k === "skyr") ?? moeglich[0];
    if (!wahl) continue;
    const [k, ueblich, hoechstens] = wahl;
    benutzt.add(k);
    const je = zuPosten(k, 100).proteinG / 100;
    const neu = zuPosten(k, Math.min(hoechstens, Math.max(ueblich === hoechstens ? ueblich : ueblich * 0.75, Math.round(fehlt / je / 25) * 25)));
    nimm(m, "eiweiss", `${mitMenge(neu)} dazu`, grund(Math.round(neu.proteinG)), [{ typ: "dazu", posten: neu }]);
  }

  // 2. "Dazu immer eine Handvoll Vitamine aus Gemüse oder Obst", in jede Mahlzeit.
  for (const m of dran) {
    if (m.art === "snack" || hat(m, GEMUESE) || hat(m, OBST)) continue;
    const k = ((suess(m) ? ["beeren", "apfel", "banane"] : m.art === "fruehstueck" || hat(m, BROT) ? ["paprika", "gurke", "tomate"] : ["gemuese", "brokkoli", "paprika"]) as ZutatKey[]).find(darf);
    if (!k) continue;
    const neu = zuPosten(k, suess(m) ? 100 : 150);
    nimm(m, "gemuese", `${mitMenge(neu)} dazu`, "Gemüse oder Obst in jede Mahlzeit", [{ typ: "dazu", posten: neu }]);
  }

  // 3. Zucker aus Getränken und grosse Portionen zum Naschen. Verbieten hält zwei Wochen, kleiner hält länger.
  for (const m of dran) {
    for (const p of stand.get(m.id)!) {
      const n = wort(p.name);
      if (SOFTDRINK.test(n) && !OHNE_ZUCKER.test(n) && p.kcal >= 40 && kcal() >= ziel.kcal * 0.95) {
        nimm(m, `weg-${kennung(p)}`, `${p.name} gegen Zero oder Wasser tauschen`, `Spart ${Math.round(p.kcal)} kcal, die nicht satt machen`, [{ typ: "weg", name: p.name }]);
      } else if (NASCHEN.test(n) && p.kcal >= 250 && kcal() >= ziel.kcal * 0.95) {
        const neu = mengeAendern(p, 200 / p.kcal);
        if (neu && neu.kcal < p.kcal * 0.85) nimm(m, `klein-${kennung(p)}`, `${neu.quantity} ${kurz(p.name)} statt ${p.quantity}`, `Du behältst es und sparst ${Math.round(p.kcal - neu.kcal)} kcal`, [{ typ: "menge", name: p.name, posten: neu }]);
      }
    }
  }

  // 4. Langkettig statt Weissmehl, und Vollfett gegen Light.
  for (const m of dran) {
    if (m.art === "snack") continue;
    for (const p of stand.get(m.id)!) {
      const n = wort(p.name);
      const g = gramm(p);
      if (WEISSMEHL.test(n) && !/vollkorn|eiweiss|dinkel|roggen/.test(n) && g && darf("vollkornbrot")) {
        const neu = zuPosten("vollkornbrot", g);
        nimm(m, `vollkorn-${kennung(p)}`, `${neu.quantity} statt ${kurz(p.name)}`, "Langkettig hält deine Energie gleichmäßig", [{ typ: "menge", name: p.name, posten: neu }]);
      } else if (VOLLFETT.test(n) && !/light|\bhuetten|frisch|hirten/.test(n) && g && p.fatG / g > 0.2 && kcal() >= ziel.kcal * 0.95) {
        const k: ZutatKey = /mozzarella/.test(n) ? "mozzarella" : "gouda";
        if (!darf(k)) continue;
        const voll = zuPosten(k, g);
        const neu = { ...voll, name: k === "gouda" ? `${kurz(p.name)} light` : voll.name };
        if (neu.kcal > p.kcal - 40) continue;
        nimm(m, `light-${kennung(p)}`, `${kurz(p.name)} als Light Variante`, `Spart ${Math.round(p.kcal - neu.kcal)} kcal`, [{ typ: "menge", name: p.name, posten: neu }]);
      }
    }
  }

  // Nudeln höchstens zweimal die Woche. Ab dem dritten Tag gibt es Reis, gleich viele Kalorien.
  let nudeltage = 0;
  for (const m of dran) {
    const p = stand.get(m.id)!.find((x) => NUDELN.test(wort(x.name)) && !/konjak/.test(wort(x.name)));
    if (!p || m.art === "snack") continue;
    const zuviel = m.tage.slice(Math.max(0, 2 - nudeltage));
    nudeltage += m.tage.length;
    if (!zuviel.length || !darf("reis")) continue;
    // Gegarter Reis, 130 kcal, 2,7 g Protein und 28 g Kohlenhydrate je 100 g, USDA FoodData Central.
    const g = Math.max(100, Math.round(p.kcal / 1.3 / 10) * 10);
    const reis: GewaehltPosten = { name: "Reis, gekocht", quantity: `${g} g`, kcal: g * 1.3, proteinG: g * 0.027, fatG: g * 0.003, carbsG: g * 0.28 };
    nimm(m, "nudeln", `${plantageText(zuviel)}: ${g} g Reis statt ${kurz(p.name)}`, "Nudeln höchstens zweimal die Woche", [{ typ: "menge", name: p.name, posten: reis }], zuviel.length === m.tage.length ? undefined : zuviel);
  }

  // 5. Mittags weniger Kohlenhydrate, gegen das Mittagstief. Abends kommen sie wieder dazu.
  const beilagenVon = (m: EssplanMahlzeit) => stand.get(m.id)!.filter((p) => KOHLENHYDRATE.test(wort(p.name)) && p.kcal >= 80);
  const mengen = (m: EssplanMahlzeit, f: number, id: string, grund: string): boolean => {
    const teile = beilagenVon(m).map((alt) => ({ alt, neu: mengeAendern(alt, f) })).filter((x): x is { alt: GewaehltPosten; neu: GewaehltPosten } => x.neu !== null);
    if (!teile.length || aus.some((v) => v.id === `${m.id}-${id}`)) return false;
    nimm(m, id, teile.map((x) => statt(x.alt, x.neu)).join(", "), grund, teile.map((x) => ({ typ: "menge" as const, name: x.alt.name, posten: x.neu })));
    return true;
  };
  for (const m of dran) {
    if (m.art === "mittagessen" && beilagenVon(m).reduce((s, p) => s + p.carbsG, 0) >= 65) mengen(m, 0.7, "menge", "Weniger Kohlenhydrate gegen das Mittagstief");
  }

  // 6. Die Kalorien. Zu viel: erst morgens und mittags kürzen, abends zuletzt. Zu wenig: abends zuerst mehr.
  const zuViel = () => kcal() > ziel.kcal * 1.05;
  const zuWenig = () => kcal() < ziel.kcal * 0.95;
  const faktor = (liste: EssplanMahlzeit[]) => {
    const da = liste.reduce((s, m) => s + (beilagenVon(m).reduce((x, p) => x + p.kcal, 0) * m.tage.length) / 7, 0);
    return da > 0 ? 1 + (ziel.kcal - kcal()) / da : 1;
  };
  for (const art of ["mittagessen", "fruehstueck", "abendessen"] as MahlzeitArt[]) {
    const liste = dran.filter((m) => m.art === art);
    if (!zuViel()) break;
    const f = Math.max(0.6, faktor(liste));
    if (f < 1) for (const m of liste) mengen(m, f, "menge", art === "abendessen" ? "Bringt dich an dein Kalorienziel" : `${art === "fruehstueck" ? "Morgens" : "Mittags"} reichen weniger Kohlenhydrate`);
  }
  if (zuWenig()) {
    const abends = dran.filter((m) => m.art === "abendessen");
    const f = Math.min(1.6, faktor(abends));
    if (f > 1) for (const m of abends) mengen(m, f, "menge", "Abends sind Kohlenhydrate erwünscht");
    for (const m of abends) {
      if (!zuWenig() || beilagenVon(m).length || hat(m, BROT) || !darf("kartoffeln")) continue;
      const neu = zuPosten("kartoffeln", 300);
      nimm(m, "beilage", `${mitMenge(neu)} dazu`, "Abends sind Kohlenhydrate erwünscht", [{ typ: "dazu", posten: neu }]);
    }
  }
  // Gute Fette zum Frühstück, für Fokus am Morgen. Nur wenn die Kalorien es hergeben, sie sind sehr dicht.
  for (const m of dran) {
    if (m.art !== "fruehstueck" || hat(m, GUTE_FETTE) || summe(stand.get(m.id)!).fatG >= 15 || kcal() > ziel.kcal) continue;
    const k = ((suess(m) ? ["mandeln", "chiasamen"] : ["avocado"]) as ZutatKey[]).find(darf);
    if (!k) continue;
    const neu = zuPosten(k, k === "avocado" ? 50 : k === "chiasamen" ? 15 : 20);
    nimm(m, "fett", `${mitMenge(neu)} dazu`, "Gute Fette am Morgen, für mehr Fokus", [{ typ: "dazu", posten: neu }]);
  }
  if (zuWenig()) {
    for (const art of ["fruehstueck", "mittagessen"] as MahlzeitArt[]) {
      const liste = dran.filter((m) => m.art === art);
      if (!zuWenig()) break;
      const f = Math.min(1.4, faktor(liste));
      if (f > 1) for (const m of liste) mengen(m, f, "menge", "Sonst liegst du unter deinem Kalorienziel");
    }
  }
  return aus;
}

const ARTIKEL: Record<MahlzeitArt, string> = { fruehstueck: "das Frühstück", mittagessen: "das Mittagessen", abendessen: "das Abendessen", snack: "der Snack" };
/** "110 g Brötchen" liest niemand als zwei Brötchen. Nur, wenn es glatt aufgeht. */
const STUECK_NAME: Array<[RegExp, number, string, string]> = [
  [/^broetchen$/, 55, "Brötchen", "Brötchen"], [/^(ei|eier)$/, 58, "Ei", "Eier"], [/^vollkornbrot$/, 45, "Scheibe Vollkornbrot", "Scheiben Vollkornbrot"], [/^(toast|toastbrot)$/, 25, "Scheibe Toast", "Scheiben Toast"],
];
function alsStueck(p: GewaehltPosten): { n: number; text: string } | null {
  const g = gramm(p);
  const r = g ? STUECK_NAME.find(([re, st]) => re.test(wort(p.name).trim()) && g % st === 0) : undefined;
  if (!r) return null;
  const n = g! / r[1];
  return { n, text: `${n} ${n === 1 ? r[2] : r[3]}` };
}
/** Der Titel einer geänderten Menge: "3 Scheiben Vollkornbrot statt 2", "210 g Reis statt 300 g". */
const statt = (alt: GewaehltPosten, neu: GewaehltPosten) => {
  const a = alsStueck(alt);
  const b = alsStueck(neu);
  return a && b ? `${b.text} statt ${a.n}` : `${neu.quantity} ${kurz(alt.name)} statt ${alt.quantity}`;
};
/** "200 g Skyr" oder "2 Eier": bei Stückzutaten steckt der Name schon in der Menge. */
const mitMenge = (p: GewaehltPosten) => alsStueck(p)?.text ?? (/^[\d.,]+\s*(g|ml|kg|l)$/.test(p.quantity) || !wort(p.quantity).includes(wort(p.name).trim().split(" ")[0]!.slice(0, 5)) ? `${p.quantity} ${p.name.replace(/, (?:tiefgekühlt|roh|gegart)$/, "")}` : p.quantity);
export const planPostenText = mitMenge;

/* ---------- Aufheben ---------- */

const ARTEN = new Set<string>(["fruehstueck", "mittagessen", "abendessen", "snack"]);
/** Der Plan, wie er gespeichert werden darf: je Mahlzeit und Tag höchstens eine. */
export function essplanBereinigen(roh: unknown): EssplanMahlzeit[] {
  const belegt = new Set<string>();
  const ids = new Set<string>();
  return (Array.isArray(roh) ? roh : []).slice(0, 40).flatMap((x, i): EssplanMahlzeit[] => {
    if (!x || typeof x !== "object") return [];
    const r = x as Record<string, unknown>;
    if (!ARTEN.has(String(r.art))) return [];
    const posten = (Array.isArray(r.posten) ? r.posten : []).slice(0, 25).map((p) => {
      const q = (p ?? {}) as Record<string, unknown>;
      const z = (v: unknown) => Math.max(0, Number(v) || 0);
      return { name: String(q.name ?? "").trim().slice(0, 80), quantity: String(q.quantity ?? "").trim().slice(0, 40), kcal: z(q.kcal), proteinG: z(q.proteinG), fatG: z(q.fatG), carbsG: z(q.carbsG) };
    }).filter((p) => p.name).reduce<GewaehltPosten[]>((liste, p) => {
      // Zweimal Milch in einer Mahlzeit ist eine Milch. Vorschläge greifen über den Namen.
      const da = liste.find((q) => q.name === p.name);
      const a = da && /^(\d+) (g|ml)$/.exec(da.quantity);
      const b = /^(\d+) (g|ml)$/.exec(p.quantity);
      if (!da) return [...liste, p];
      if (!a || !b || a[2] !== b[2]) return [...liste, { ...p, name: `${p.name} (${liste.filter((q) => q.name.startsWith(p.name)).length + 1})` }];
      return liste.map((q) => (q === da ? { ...q, quantity: `${Number(a[1]) + Number(b[1])} ${a[2]}`, kcal: q.kcal + p.kcal, proteinG: q.proteinG + p.proteinG, fatG: q.fatG + p.fatG, carbsG: q.carbsG + p.carbsG } : q));
    }, []);
    const tage = [...new Set((Array.isArray(r.tage) ? r.tage : []).map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6 && !belegt.has(`${r.art}|${d}`));
    if (!posten.length || !tage.length) return [];
    for (const d of tage) belegt.add(`${r.art}|${d}`);
    let id = String(r.id ?? "") || `m${i + 1}`;
    while (ids.has(id)) id += "x";
    ids.add(id);
    return [{ id, art: r.art as MahlzeitArt, name: String(r.name ?? "").trim().slice(0, 80) || planName(posten), posten, tage: ALLE_TAGE.filter((d) => tage.includes(d)) }];
  });
}

/** Setzt eine Mahlzeit an bestimmten Tagen neu oder nimmt sie dort heraus. Andere Tage bleiben. */
export function planMahlzeitSetzen(plan: EssplanMahlzeit[], art: MahlzeitArt, tage: number[], neu: { id: string; name?: string; posten: GewaehltPosten[] } | null): EssplanMahlzeit[] {
  const rest = plan.map((m) => (m.art === art ? { ...m, tage: m.tage.filter((d) => !tage.includes(d)) } : m)).filter((m) => m.tage.length);
  return essplanBereinigen(neu ? [...rest, { ...neu, art, tage }] : rest);
}

/** Der Einkauf für sieben Tage: gleiche Posten in Gramm oder Milliliter zusammengezählt. */
export function planEinkauf(plan: EssplanMahlzeit[]): Array<{ name: string; menge: string }> {
  const m = new Map<string, { name: string; zahl: number; einheit: string }>();
  for (const x of plan) for (const p of x.posten) {
    const r = /^(\d+(?:[.,]\d+)?)\s*(.*)$/.exec(p.quantity);
    const einheit = r ? r[2]!.replace(/^gramm$/i, "g").trim() : p.quantity;
    const k = `${falten(p.name)}|${falten(einheit)}`;
    const da = m.get(k) ?? { name: p.name, zahl: 0, einheit };
    da.zahl += (r ? Number(r[1]!.replace(",", ".")) : 1) * x.tage.length;
    m.set(k, da);
  }
  return [...m.values()].map((x) => {
    const gross = (x.einheit === "g" || x.einheit === "ml") && x.zahl >= 1000;
    const zahl = gross ? Math.round(x.zahl / 100) / 10 : Math.round(x.zahl);
    return { name: x.name, menge: `${String(zahl).replace(".", ",")} ${gross ? (x.einheit === "g" ? "kg" : "l") : x.einheit}`.trim() };
  }).sort((a, b) => a.name.localeCompare(b.name, "de"));
}

/* ---------- Ein Satz an den Plan ---------- */

const PLANWORT = /\b(wochenplan|essensplan|ernaehrungsplan|mahlzeitenplan)\b/;
/** Will der Nutzer seinen eigenen Plan aus dem bauen, was er isst? Ein Trainingsplan ist nicht gemeint. */
export function willEigenenPlan(satz: string): boolean {
  const t = falten(satz);
  if (/\b(training\w*|uebung\w*|workout|kuehlschrank|vorrat)\b/.test(t) || !/\bplan\b|plan\w*\b/.test(t)) return false;
  const essen = PLANWORT.test(t) && (/\b(essensplan|ernaehrungsplan|mahlzeitenplan)\b/.test(t) || /\b(ess\w*|iss\w*|ernaehrung|mahlzeit\w*|koche)\b/.test(t) || /\beigene\w*\b/.test(t));
  return essen && /\b(eigene\w*|selbst|selber|interview\w*|was ich (normalerweise|sonst|eh|sowieso|tendenziell|immer|so|schon)|gewohnheit\w*|aus dem was ich)\b/.test(t)
    && /\b(erstell\w*|mach\w*|bau\w*|zusammenstell\w*|stell\w*|leg\w*|will|moechte|interview\w*|start\w*|kann ich|plan\w*)\b/.test(t);
}

/** "Im Wochenplan freitags abends Pizza" oder "Ändere in meinem Essensplan das Frühstück auf Skyr mit Beeren". */
export function essplanAenderungAus(satz: string): { art: MahlzeitArt; tage: number[] | null; text: string; weg: boolean } | null {
  const t = falten(satz);
  if (!PLANWORT.test(t) || /\btraining\w*\b/.test(t) || /\?\s*$/.test(t) || /^(was|wie|welche\w*|zeig\w*|wann)\b/.test(t)) return null;
  const art = artAusSatz(satz) ?? (/\bmittag\b/.test(t) ? "mittagessen" : /\babend\b/.test(t) ? "abendessen" : null);
  if (!art) return null;
  if (!/\b(aender\w*|setz\w*|nimm|tausch\w*|ersetz\w*|soll|sollen|will|moechte|mach\w*|trag\w*|statt|gibt es|esse|kein\w*|streich\w*|loesch\w*|weg)\b/.test(t) && !wochentageAus(satz)) return null;
  const weg = /\b(kein\w*|streich\w*|loesch\w*|raus|weg)\b/.test(t);
  let text = String(satz);
  for (const [re] of TAGWORT) text = ohne(text, re);
  text = ohne(text, /\b(bitte|kannst du|aender\w*|setz\w*|nimm|tausch\w*|ersetz\w*|mach\w*|trag\w*|stell\w*|soll\w*|will|moechte|ich|esse|gibt es|es|mir|mal|immer|jeden tag)\b/);
  text = ohne(text, /\b(in|im|an|am|fuer)?\s*(meinem|meinen|den|dem|mein)?\s*(wochenplan|essensplan|ernaehrungsplan|mahlzeitenplan)\b/);
  text = ohne(text, /\b(zum|zu|als|das|mein|den|der|die)?\s*(fruehstueck|mittagessen|mittags?|abendessen|abendbrot|abends?|snacks?|zwischendurch)\b/);
  text = text.replace(/^(?:[,.;:\s]|(?:auf|durch|gegen|mit|zu|in|und|ein|zum|am|das|den|die|der)\s)+/i, "").replace(/(?:[,.;:!\s]|\s(?:ein|auf|um|haben|geben|essen|sein))+$/i, "").replace(/\sstatt\s.*$/i, "").trim();
  if (!weg && !/[a-zäöü]{3}/i.test(text)) return null;
  return { art, tage: wochentageAus(satz), text: weg ? "" : text, weg };
}
