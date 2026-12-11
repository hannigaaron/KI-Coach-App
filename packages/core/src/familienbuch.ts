/**
 * Das Familienbuch: Rezepte für alle am Tisch, ein Wochenplan, eine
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
import { einkaufsMenge } from "./essensplan.js";
import { AIRFRYER, type AirfryerAnleitung } from "./airfryer.js";

/** Anteil einer Erwachsenenportion, den ein Kind isst. Eine Regel der App. */
export const KIND_FAKTOR = 0.6;
export const PERSONEN_MAX = 12;

export type FamilienTag = "kinder" | "schnell" | "ofen" | "nudeln" | "pizza" | "klassiker" | "welt" | "suess" | "airfryer";

export interface FilterEintrag { id: "alle" | FamilienTag; name: string }

/** Reihenfolge der Chips. Die erste Zeile sind die, die man am häufigsten braucht. */
export const FAMILIEN_FILTER: FilterEintrag[] = [
  { id: "alle", name: "Alle" },
  { id: "kinder", name: "Kinder-Hits" },
  { id: "schnell", name: "Bis 20 Min" },
  { id: "pizza", name: "Pizza & Wraps" },
  { id: "ofen", name: "Aus dem Ofen" },
  { id: "nudeln", name: "Nudeln" },
  { id: "klassiker", name: "Klassiker" },
  { id: "welt", name: "Mexiko & Asien" },
  { id: "suess", name: "Süß" },
];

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
/** Frühstücke, die ins Buch gehören. Alle anderen Frühstücke und Snacks bleiben in der Ernährung. */
const FRUEHSTUECK_IM_BUCH = new Set([...SUESS, "ruehrei-brot", "wrap-ruehrei-schinken"]);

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
  if (r.id in AIRFRYER) t.push("airfryer");
  return t;
}

/** Alle Rezepte im Buch: jedes Hauptgericht, dazu ein paar Frühstücke. Snacks nicht. */
export const BUCH: BuchRezept[] = REZEPTE
  .filter((r) => r.art === "hauptmahlzeit" || FRUEHSTUECK_IM_BUCH.has(r.id))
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

export interface Tisch { erwachsene: number; kinder: number }

export function tischBereinigen(t: unknown): Tisch {
  const o = (t && typeof t === "object" ? t : {}) as Record<string, unknown>;
  const zahl = (v: unknown, std: number, min: number) => {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) ? Math.min(PERSONEN_MAX, Math.max(min, n)) : std;
  };
  let erwachsene = zahl(o.erwachsene, 2, 1);
  let kinder = zahl(o.kinder, 2, 0);
  if (erwachsene + kinder > PERSONEN_MAX) kinder = Math.max(0, PERSONEN_MAX - erwachsene);
  return { erwachsene, kinder };
}

/** Wie viele Erwachsenenportionen am Tisch essen. */
export function portionenFaktor(t: Tisch): number {
  return Math.round((t.erwachsene + t.kinder * KIND_FAKTOR) * 100) / 100;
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

/** Wochenplan: sieben Plätze, ein Gericht je Abend, `null` heisst frei. */
export type Woche = Array<string | null>;
export const WOCHE_TAGE = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];

export function wocheBereinigen(w: unknown): Woche {
  const a = Array.isArray(w) ? w : [];
  return Array.from({ length: 7 }, (_, i) => (typeof a[i] === "string" && buchRezept(a[i]) ? (a[i] as string) : null));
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
export function wocheFuellen(woche: Woche, filter: "alle" | FamilienTag = "alle", seed = 1): Woche {
  const aus = wocheBereinigen(woche);
  const rnd = zufall(seed);
  let pool = buchFiltern(filter).filter((r) => r.art === "hauptmahlzeit");
  if (pool.length < 7) pool = BUCH.filter((r) => r.art === "hauptmahlzeit");
  const benutzt = new Set(aus.filter((x): x is string => !!x));
  const frei = pool.filter((r) => !benutzt.has(r.id));
  // Mischen nach Fisher-Yates mit dem Startwert.
  for (let i = frei.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [frei[i], frei[j]] = [frei[j]!, frei[i]!];
  }
  const art = (r?: BuchRezept) => r?.tags.find((t) => t === "nudeln" || t === "pizza" || t === "welt");
  for (let i = 0; i < 7; i++) {
    if (aus[i]) continue;
    const davor = buchRezept(aus[i - 1] ?? "");
    const danach = buchRezept(aus[i + 1] ?? "");
    let k = frei.findIndex((r) => !art(r) || (art(r) !== art(davor) && art(r) !== art(danach)));
    if (k < 0) k = 0;
    const wahl = frei.splice(k, 1)[0];
    if (wahl) aus[i] = wahl.id;
  }
  return aus;
}

export interface EinkaufsZeile { key: ZutatKey; name: string; gramm: number; menge: string }

/** Einkaufsliste für die Woche, gleiche Zutaten zusammengezählt, nach Name sortiert. */
export function buchEinkauf(woche: Woche, t: Tisch): EinkaufsZeile[] {
  const f = portionenFaktor(t);
  const summe = new Map<ZutatKey, number>();
  for (const id of wocheBereinigen(woche)) {
    const r = id ? buchRezept(id) : undefined;
    if (!r) continue;
    for (const { z, g } of r.zutaten) summe.set(z, (summe.get(z) ?? 0) + g * f);
  }
  return [...summe.entries()]
    .map(([key, gramm]) => ({ key, name: ZUTATEN[key].name, gramm: Math.round(gramm), menge: einkaufsMenge(key, gramm) }))
    .sort((a, b) => a.name.localeCompare(b.name, "de"));
}

/** Der Zustand, den beide Fassungen speichern. */
export interface BuchStand {
  tisch: Tisch;
  woche: Woche;
  favoriten: string[];
  /** Abgehakte Zutaten der Einkaufsliste, nach `ZutatKey`. */
  gekauft: string[];
}

export function standBereinigen(s: unknown): BuchStand {
  const o = (s && typeof s === "object" ? s : {}) as Record<string, unknown>;
  const liste = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  return {
    tisch: tischBereinigen(o.tisch),
    woche: wocheBereinigen(o.woche),
    favoriten: liste(o.favoriten).filter((id) => !!buchRezept(id)).slice(0, 100),
    gekauft: liste(o.gekauft).filter((k) => k in ZUTATEN).slice(0, 200),
  };
}
