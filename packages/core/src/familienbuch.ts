/**
 * Das Familienbuch: Rezepte für alle am Tisch, ein Mahlzeitenplan, eine
 * Einkaufsliste, die auf die Personen rechnet, und Favoriten.
 *
 * Keine eigene Rezeptdatenbank. Das Buch liest dieselben `REZEPTE` wie die
 * Ernährung, damit eine Zutat in beiden Wegen dieselbe Zahl trägt und ein
 * Rezept nur an einer Stelle gepflegt wird. Dieses Modul legt nur fest, welche
 * Rezepte ins Buch gehören, wie sie heissen und was daraus für vier Personen
 * wird.
 *
 * Gerechnet wird nach Regeln der App, nicht nach einer Studie:
 * - Ein Kind isst 0,6 Portionen eines Erwachsenen. Das ist ein grober Richtwert
 *   zwischen den Stufen für Kleinkind und Schulkind in `haushalt.ts`.
 * - Eine Portion im Rezept ist eine Erwachsenenportion.
 */
import { REZEPTE, ZUTATEN, type Rezept, type ZutatKey } from "./rezepte-daten.js";
import { rezeptGesperrt, type Ernaehrung } from "./rezepte.js";
import { einkaufsMenge } from "./essensplan.js";
import { AIRFRYER, type AirfryerAnleitung } from "./airfryer.js";

/** Anteil einer Erwachsenenportion, den ein Kind isst. Eine Regel der App. */
export const KIND_FAKTOR = 0.6;
export const PERSONEN_MAX = 12;

export type FamilienTag = "kinder" | "schnell" | "ofen" | "nudeln" | "pizza" | "klassiker" | "welt" | "suess" | "airfryer" | "protein" | "fruehstueck" | "snack";

export interface FilterEintrag { id: "alle" | FamilienTag; name: string }

/** Reihenfolge der Chips. Die erste Zeile sind die, die man am häufigsten braucht. */
export const FAMILIEN_FILTER: FilterEintrag[] = [
  { id: "alle", name: "Alle" },
  { id: "kinder", name: "Kinder-Hits" },
  { id: "schnell", name: "Bis 20 Min" },
  { id: "protein", name: "Viel Protein" },
  { id: "fruehstueck", name: "Frühstück" },
  { id: "snack", name: "Snacks" },
  { id: "pizza", name: "Pizza & Wraps" },
  { id: "ofen", name: "Aus dem Ofen" },
  { id: "nudeln", name: "Nudeln" },
  { id: "klassiker", name: "Klassiker" },
  { id: "welt", name: "Mexiko & Asien" },
  { id: "suess", name: "Süß" },
];

/** Ab so viel Protein je Erwachsenenportion gilt ein Gericht als proteinreich. Eine Regel der App, 23 von 51 Gerichten liegen darüber. */
export const PROTEIN_VIEL_G = 45;

/** Kalorien und Protein einer Erwachsenenportion, aus den Zutaten gerechnet. */
export function buchWerte(r: Rezept): { kcal: number; proteinG: number } {
  let kcal = 0, p = 0;
  for (const { z, g } of r.zutaten) { kcal += (ZUTATEN[z].per100.kcal * g) / 100; p += (ZUTATEN[z].per100.proteinG * g) / 100; }
  return { kcal: Math.round(kcal), proteinG: Math.round(p) };
}

/** Welche Rezepte Kinder erfahrungsgemäß essen. Von Hand gesetzt, eine Einschätzung. */
const KINDER = new Set([
  "spaghetti-bolognese", "puten-wrap", "tomaten-pasta-haehnchen", "ofen-feta-pasta", "high-protein-pizza",
  "suesskartoffel-pommes-dip", "hack-kartoffel-pfanne", "haehnchen-reis-brokkoli", "airfryer-haehnchen",
  "protein-pancakes", "nudeln-thunfisch-tomate", "hack-zucchini-auflauf", "haehnchen-mozzarella-airfryer",
  "haehnchen-curry-reis", "kartoffeln-quark-lachs", "thunfisch-wrap", "rinderhack-paprika",
]);
const NUDELN = new Set([
  "spaghetti-bolognese", "tomaten-pasta-haehnchen", "ofen-feta-pasta", "nudeln-thunfisch-tomate",
  "garnelen-nudeln", "lachs-zitronen-pasta", "linsen-bolognese", "thunfisch-nudelsalat",
]);
const PIZZA = new Set(["high-protein-pizza", "auberginen-pizza", "puten-wrap", "thunfisch-wrap", "wrap-ruehrei-schinken"]);
const KLASSIKER = new Set([
  "spaghetti-bolognese", "chili", "hack-kartoffel-pfanne", "rote-linsen-suppe", "kartoffeln-quark-lachs",
  "bauernfruehstueck", "haehnchen-reis-brokkoli", "putengeschnetzeltes-suesskartoffel", "hack-zucchini-auflauf",
  "rinderhack-paprika", "ruehrei-brot",
]);
const WELT = new Set([
  "chili", "mexican-beef-bowl", "mexikanische-haehnchen-bowl", "linsen-curry", "haehnchen-curry-reis",
  "tofu-pfanne", "shakshuka", "garnelen-reispfanne", "bohnen-reis-bowl", "lachs-reis-bowl",
]);
const SUESS = new Set(["protein-pancakes", "porridge-apfel-zimt", "skyr-overnight-oats", "aarons-overnight-oats"]);

export interface BuchRezept extends Rezept {
  tags: FamilienTag[];
}

function tagsFuer(r: Rezept): FamilienTag[] {
  const t: FamilienTag[] = [];
  if (KINDER.has(r.id)) t.push("kinder");
  if (r.minuten <= 20) t.push("schnell");
  if (r.geraete.includes("Backofen") || r.geraete.includes("Airfryer")) t.push("ofen");
  if (NUDELN.has(r.id)) t.push("nudeln");
  if (PIZZA.has(r.id)) t.push("pizza");
  if (KLASSIKER.has(r.id)) t.push("klassiker");
  if (WELT.has(r.id)) t.push("welt");
  if (SUESS.has(r.id)) t.push("suess");
  if (r.art === "fruehstueck") t.push("fruehstueck");
  if (r.art === "snack") t.push("snack");
  if (r.id in AIRFRYER) t.push("airfryer");
  if (buchWerte(r).proteinG >= PROTEIN_VIEL_G) t.push("protein");
  return t;
}

/** Alle Rezepte im Buch: Hauptgerichte, Frühstücke und Snacks, damit eine Woche über den ganzen Tag reicht. */
export const BUCH: BuchRezept[] = REZEPTE
  .filter((r) => r.art === "hauptmahlzeit" || r.art === "fruehstueck" || r.art === "snack")
  .map((r) => ({ ...r, tags: tagsFuer(r) }));

export function buchRezept(id: string): BuchRezept | undefined {
  return BUCH.find((r) => r.id === id);
}

/** Die Airfryer Fassung eines Rezepts, oder nichts, wenn es dafür nicht taugt. */
export function airfryerFuer(id: string): AirfryerAnleitung | undefined {
  return AIRFRYER[id];
}

export function buchFiltern(filter: "alle" | FamilienTag = "alle", suche = ""): BuchRezept[] {
  const s = suche.trim().toLowerCase();
  return BUCH.filter((r) => (filter === "alle" || r.tags.includes(filter)) && (!s || r.name.toLowerCase().includes(s)));
}

/**
 * Wünsche für die Woche: was nicht auf den Tisch soll und wie lange gekocht
 * werden darf. Die Prüfung läuft über dieselben Zutateneigenschaften wie die
 * Ernährung. Sie ist eine Hilfe beim Aussuchen und kein Ersatz dafür, bei einer
 * Allergie die Zutaten selbst zu lesen, und die App sagt das auch.
 */
export const AUSSCHLUESSE: Array<{ id: string; name: string; e: Ernaehrung }> = [
  { id: "vegetarisch", name: "Vegetarisch", e: { form: "vegetarisch" } },
  { id: "vegan", name: "Vegan", e: { form: "vegan" } },
  { id: "laktosefrei", name: "Laktosefrei", e: { unvertraeglichkeiten: ["Laktose"] } },
  { id: "glutenfrei", name: "Ohne Gluten", e: { allergien: ["Gluten"] } },
  { id: "sojafrei", name: "Ohne Soja", e: { allergien: ["Soja"] } },
  { id: "nussfrei", name: "Ohne Nüsse", e: { allergien: ["Erdnüsse", "Schalenfrüchte"] } },
  { id: "fischfrei", name: "Ohne Fisch", e: { allergien: ["Fisch", "Krebstiere"] } },
];
export const ZEIT_WAHL = [20, 30] as const;

export interface BuchWahl { ausschluss: string[]; maxMinuten: number | null }

/** Ob ein Gericht zu den Wünschen passt. Ohne Wünsche passt jedes. */
export function wahlPasst(r: Rezept, w: BuchWahl): boolean {
  if (w.maxMinuten != null && r.minuten > w.maxMinuten) return false;
  const e: Ernaehrung = { allergien: [], unvertraeglichkeiten: [] };
  for (const id of w.ausschluss) {
    const a = AUSSCHLUESSE.find((x) => x.id === id);
    if (!a) continue;
    // Vegan schlägt vegetarisch.
    if (a.e.form && !(e.form === "vegan")) e.form = a.e.form;
    e.allergien!.push(...(a.e.allergien ?? []));
    e.unvertraeglichkeiten!.push(...(a.e.unvertraeglichkeiten ?? []));
  }
  return rezeptGesperrt(r, e) == null;
}

export interface Tisch {
  erwachsene: number;
  kinder: number;
  /** Größe einer Erwachsenenportion, 1 ist die im Rezept. Wer 3000 kcal am Tag braucht, isst keine 1600er Portion. */
  portion?: number;
}

export const PORTION_MIN = 0.5;
export const PORTION_MAX = 3;

/**
 * Wie groß die Portion sein muss, damit der Tag des Plans auf das Tagesziel
 * kommt. Auf fünf Hundertstel gerundet und begrenzt: unter der Hälfte oder
 * über dem Dreifachen ist es kein Rezept mehr, sondern ein anderes Essen.
 */
export function portionFuerZiel(schnittKcal: number, zielKcal: number): number | null {
  if (!(schnittKcal > 0) || !(zielKcal > 0)) return null;
  const roh = Math.round((zielKcal / schnittKcal) * 20) / 20;
  return Math.min(PORTION_MAX, Math.max(PORTION_MIN, roh));
}

export function tischBereinigen(t: unknown): Tisch {
  const o = (t && typeof t === "object" ? t : {}) as Record<string, unknown>;
  const zahl = (v: unknown, std: number, min: number) => {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) ? Math.min(PERSONEN_MAX, Math.max(min, n)) : std;
  };
  let erwachsene = zahl(o.erwachsene, 2, 1);
  let kinder = zahl(o.kinder, 2, 0);
  if (erwachsene + kinder > PERSONEN_MAX) kinder = Math.max(0, PERSONEN_MAX - erwachsene);
  const p = Number(o.portion);
  const portion = Number.isFinite(p) && p > 0 ? Math.min(PORTION_MAX, Math.max(PORTION_MIN, Math.round(p * 20) / 20)) : undefined;
  return { erwachsene, kinder, ...(portion !== undefined ? { portion } : {}) };
}

/** Wie viele Erwachsenenportionen am Tisch essen. */
export function portionenFaktor(t: Tisch): number {
  return Math.round((t.erwachsene * (t.portion ?? 1) + t.kinder * KIND_FAKTOR) * 100) / 100;
}

export interface BuchPosten { key: ZutatKey; name: string; gramm: number; menge: string }

/** Zutaten eines Rezepts für den ganzen Tisch, Menge als Stück oder Gramm. */
export function buchZutaten(r: Rezept, t: Tisch): BuchPosten[] {
  const f = portionenFaktor(t);
  return r.zutaten.map(({ z, g }) => ({
    key: z,
    name: ZUTATEN[z].name,
    gramm: Math.round(g * f),
    menge: einkaufsMenge(z, g * f),
  }));
}

/** Mahlzeitenplan: sieben Plätze, ein Gericht je Abend, `null` heisst frei. */
export type Woche = Array<string | null>;
export const WOCHE_TAGE = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];

export function wocheBereinigen(w: unknown): Woche {
  const a = Array.isArray(w) ? w : [];
  return Array.from({ length: 7 }, (_, i) => (typeof a[i] === "string" && buchRezept(a[i]) ? (a[i] as string) : null));
}

/** Die Mahlzeiten eines Tages in der Reihenfolge des Tages. Der Snack liegt dazwischen. */
export type Slot = "fruehstueck" | "mittag" | "snack" | "abend";
export const SLOTS: Slot[] = ["fruehstueck", "mittag", "snack", "abend"];
export const SLOT_NAMEN: Record<Slot, string> = { fruehstueck: "Frühstück", mittag: "Mittagessen", snack: "Snack", abend: "Abendessen" };
export type Mahlzeitenplan = Record<Slot, Woche>;

export const planLeer = (): Mahlzeitenplan => ({ fruehstueck: Array(7).fill(null), mittag: Array(7).fill(null), snack: Array(7).fill(null), abend: Array(7).fill(null) });

export function planBereinigen(p: unknown): Mahlzeitenplan {
  const o = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
  return { fruehstueck: wocheBereinigen(o.fruehstueck), mittag: wocheBereinigen(o.mittag), snack: wocheBereinigen(o.snack), abend: wocheBereinigen(o.abend) };
}

/** Ein Frühstück gehört an den Morgen, ein Snack dazwischen, ein Hauptgericht an Mittag oder Abend. */
export const slotPasst = (r: Rezept, slot: Slot): boolean =>
  slot === "fruehstueck" ? r.art === "fruehstueck" : slot === "snack" ? r.art === "snack" : r.art === "hauptmahlzeit";

/** Welche Mahlzeiten aktiv sind, in fester Reihenfolge. Leer oder unlesbar heisst alle drei. */
export function slotsBereinigen(v: unknown): Slot[] {
  const a = Array.isArray(v) ? v : [];
  const gewaehlt = SLOTS.filter((s) => a.includes(s));
  return gewaehlt.length ? gewaehlt : [...SLOTS];
}

/** Gleiche Eingabe, gleiches Ergebnis: ein kleiner Zufall mit Startwert. */
function zufall(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Füllt freie Plätze. Gesetzte Tage bleiben, kein Gericht kommt zweimal vor,
 * solange die Auswahl reicht. Zwei Gerichte mit demselben Haupttag
 * (zum Beispiel zweimal Nudeln) stehen nicht hintereinander, wenn es anders geht.
 */
export function wocheFuellen(woche: Woche, filter: "alle" | FamilienTag = "alle", seed = 1, wahl?: BuchWahl, slot: Slot = "abend", vermeiden: Woche[] = []): Woche {
  const aus = wocheBereinigen(woche);
  const rnd = zufall(seed);
  const passt = (r: BuchRezept) => slotPasst(r, slot) && (!wahl || wahlPasst(r, wahl));
  let pool = buchFiltern(filter).filter(passt);
  // Wünsche gelten immer. Ein Filter allein darf auf alle Gerichte ausweichen, ein Ausschluss nie.
  if (pool.length < 7) pool = BUCH.filter(passt);
  if (!pool.length) return aus;
  // Was irgendwo in der Woche schon steht, kommt zuerst nicht nochmal. Reicht die Auswahl nicht, wiederholt sich etwas, nie am selben Tag.
  const benutzt = new Set([...aus, ...vermeiden.flat()].filter((x): x is string => !!x));
  const amTag = (i: number) => new Set(vermeiden.map((w) => w[i]).filter((x): x is string => !!x));
  const frei = pool.filter((r) => !benutzt.has(r.id));
  // Mischen nach Fisher-Yates mit dem Startwert.
  for (let i = frei.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [frei[i], frei[j]] = [frei[j]!, frei[i]!];
  }
  const art = (r?: BuchRezept) => r?.tags.find((t) => t === "nudeln" || t === "pizza" || t === "welt");
  for (let i = 0; i < 7; i++) {
    if (aus[i]) continue;
    // Reicht die Auswahl nicht für sieben verschiedene Tage, kommen Gerichte wieder, aber nie zwei gleiche nebeneinander.
    if (!frei.length) frei.push(...pool.filter((r) => r.id !== aus[i - 1] && r.id !== aus[i + 1] && !amTag(i).has(r.id)));
    if (!frei.length) frei.push(...pool);
    const davor = buchRezept(aus[i - 1] ?? "");
    const danach = buchRezept(aus[i + 1] ?? "");
    let k = frei.findIndex((r) => !amTag(i).has(r.id) && (!art(r) || (art(r) !== art(davor) && art(r) !== art(danach))));
    if (k < 0) k = frei.findIndex((r) => !amTag(i).has(r.id));
    if (k < 0) k = 0;
    const gewaehlt = frei.splice(k, 1)[0];
    if (gewaehlt) aus[i] = gewaehlt.id;
  }
  return aus;
}

/** Füllt die leeren Plätze aller gewählten Mahlzeiten. Abendessen zuerst, damit sich die Hauptgerichte über die Woche verteilen. */
export function planFuellen(plan: Mahlzeitenplan, slots: Slot[], filter: "alle" | FamilienTag = "alle", seed = 1, wahl?: BuchWahl): Mahlzeitenplan {
  const aus = planBereinigen(plan);
  let n = 0;
  for (const slot of (["abend", "mittag", "fruehstueck", "snack"] as Slot[]).filter((x) => slots.includes(x))) {
    n++;
    aus[slot] = wocheFuellen(aus[slot], filter, seed + 17 * n, wahl, slot, SLOTS.filter((x) => x !== slot).map((x) => aus[x]));
  }
  return aus;
}

/**
 * Ein anderes Gericht für einen Platz im Plan. Bevorzugt eines, das in dieser
 * Mahlzeit in der Woche noch nicht steht und am selben Tag nicht schon in einer
 * anderen Mahlzeit. Reicht die Auswahl dafür nicht, darf es sich in der Woche
 * wiederholen, am selben Tag nie. Das aktuelle Gericht kommt nie zurück. Die
 * Wünsche gelten immer. `null`, wenn nichts passt.
 */
export function ersatzVorschlag(plan: Mahlzeitenplan, slot: Slot, tag: number, wahl?: BuchWahl, seed = 1): string | null {
  const p = planBereinigen(plan);
  const aktuell = p[slot][tag] ?? null;
  const amTag = new Set(SLOTS.filter((x) => x !== slot).map((x) => p[x][tag]).filter((x): x is string => !!x));
  const inWoche = new Set(p[slot].filter((x): x is string => !!x));
  const pool = BUCH.filter((r) => slotPasst(r, slot) && (!wahl || wahlPasst(r, wahl)) && r.id !== aktuell && !amTag.has(r.id));
  const neu = pool.filter((r) => !inWoche.has(r.id));
  const aus = neu.length ? neu : pool;
  if (!aus.length) return null;
  return aus[Math.floor(zufall(seed)() * aus.length) % aus.length]!.id;
}

/** Wo im Supermarkt eine Zutat liegt. Die Reihenfolge ist die des Wegs durch den Laden: erst Frisches, zuletzt Öl und Gewürze. */
export type Gang = "obst" | "fleisch" | "kuehl" | "tiefkuehl" | "trocken" | "konserven" | "sonstiges";
export const GANG_FOLGE: Gang[] = ["obst", "fleisch", "kuehl", "tiefkuehl", "trocken", "konserven", "sonstiges"];
export const GANG_NAMEN: Record<Gang, string> = {
  obst: "Obst und Gemüse", fleisch: "Fleisch und Fisch", kuehl: "Milch, Käse und Eier", tiefkuehl: "Tiefkühl",
  trocken: "Nudeln, Reis und Brot", konserven: "Konserven und Saucen", sonstiges: "Öl, Gewürze und mehr",
};
/** Vollständig typisiert: kommt eine Zutat dazu, bricht der Bau, bis sie einen Gang hat. Eine Annahme der App, Märkte ordnen unterschiedlich. */
export const GANG: Record<ZutatKey, Gang> = {
  banane: "obst", beeren: "obst", apfel: "obst", kiwi: "obst", avocado: "obst", brokkoli: "obst", paprika: "obst",
  zucchini: "obst", tomate: "obst", zwiebel: "obst", spinat: "obst", gurke: "obst", salat: "obst", aubergine: "obst",
  radieschen: "obst", karotte: "obst", champignons: "obst", kartoffeln: "obst", suesskartoffel: "obst",
  haehnchen: "fleisch", pute: "fleisch", rinderhack: "fleisch", lachs: "fleisch", garnelen: "fleisch",
  kabeljau: "fleisch", raeucherlachs: "fleisch", kochschinken: "fleisch",
  milch: "kuehl", haferdrink: "kuehl", magerquark: "kuehl", magerquarkLf: "kuehl", skyr: "kuehl", joghurt: "kuehl",
  sojajoghurt: "kuehl", huettenkaese: "kuehl", feta: "kuehl", parmesan: "kuehl", ei: "kuehl", mozzarella: "kuehl",
  gouda: "kuehl", kochsahne: "kuehl", tofu: "kuehl", griesspudding_hp: "kuehl", proteinpudding: "kuehl", hummus: "kuehl",
  gemuese: "tiefkuehl",
  haferflocken: "trocken", nudeln: "trocken", dinkelnudeln: "trocken", couscous: "trocken", reis: "trocken",
  quinoa: "trocken", dinkelmehl: "trocken", vollkornbrot: "trocken", wrap: "trocken", reiswaffeln: "trocken",
  roteLinsen: "trocken", datteln: "trocken", chiasamen: "trocken", mandeln: "trocken",
  passata: "konserven", kichererbsen: "konserven", kidneybohnen: "konserven", linsen: "konserven", mais: "konserven",
  thunfisch: "konserven", sojasauce: "konserven",
  olivenoel: "sonstiges", zimt: "sonstiges", honig: "sonstiges", erdnussbutter: "sonstiges", whey: "sonstiges",
  proteinriegel: "sonstiges",
};

export interface EinkaufsZeile { key: ZutatKey; name: string; gramm: number; menge: string; gang: Gang }

/** Einkaufsliste für die Woche, gleiche Zutaten zusammengezählt, nach Gang im Supermarkt, darin nach Name. */
export function buchEinkauf(plan: Mahlzeitenplan | Woche, t: Tisch): EinkaufsZeile[] {
  const f = portionenFaktor(t);
  const summe = new Map<ZutatKey, number>();
  const ids = Array.isArray(plan) ? wocheBereinigen(plan) : SLOTS.flatMap((s) => wocheBereinigen(plan[s]));
  for (const id of ids) {
    const r = id ? buchRezept(id) : undefined;
    if (!r) continue;
    for (const { z, g } of r.zutaten) summe.set(z, (summe.get(z) ?? 0) + g * f);
  }
  return [...summe.entries()]
    .map(([key, gramm]) => ({ key, name: ZUTATEN[key].name, gramm: Math.round(gramm), menge: einkaufsMenge(key, gramm), gang: GANG[key] }))
    .sort((a, b) => GANG_FOLGE.indexOf(a.gang) - GANG_FOLGE.indexOf(b.gang) || a.name.localeCompare(b.name, "de"));
}

/** Der Zustand, den beide Fassungen speichern. */
export interface BuchStand {
  tisch: Tisch;
  /** Je Mahlzeit ein Gericht pro Tag. Ältere Stände trugen nur das Abendessen als `woche`. */
  plan: Mahlzeitenplan;
  /** Welche Mahlzeiten das Buch plant. */
  slots: Slot[];
  favoriten: string[];
  /** Abgehakte Zutaten der Einkaufsliste, nach `ZutatKey`. */
  gekauft: string[];
  /** Wünsche für die Woche, siehe `AUSSCHLUESSE`. */
  ausschluss: string[];
  /** Längste Kochzeit in Minuten, oder keine Grenze. */
  maxMinuten: number | null;
  /** Ob der Kurzstart durchlaufen ist. */
  gestartet: boolean;
}

export function standBereinigen(s: unknown): BuchStand {
  const o = (s && typeof s === "object" ? s : {}) as Record<string, unknown>;
  const liste = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  return {
    tisch: tischBereinigen(o.tisch),
    plan: o.plan ? planBereinigen(o.plan) : { ...planLeer(), abend: wocheBereinigen(o.woche) },
    slots: slotsBereinigen(o.slots),
    favoriten: liste(o.favoriten).filter((id) => !!buchRezept(id)).slice(0, 100),
    gekauft: liste(o.gekauft).filter((k) => k in ZUTATEN).slice(0, 200),
    ausschluss: liste(o.ausschluss).filter((id) => AUSSCHLUESSE.some((a) => a.id === id)).slice(0, 10),
    maxMinuten: (ZEIT_WAHL as readonly number[]).includes(o.maxMinuten as number) ? (o.maxMinuten as number) : null,
    gestartet: o.gestartet === true,
  };
}
