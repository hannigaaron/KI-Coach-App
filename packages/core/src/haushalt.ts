/**
 * Wer mitisst, und wie viel.
 *
 * Der Essensplan ist auf die Ziele des Nutzers gerechnet. Kocht er für andere,
 * muss die Menge im Topf und in der Einkaufsliste größer sein, aber nicht
 * einfach mal Personenzahl: ein Kind von sechs Jahren isst keine volle
 * Portion. Jede Person trägt deshalb einen Faktor gegen die Portion des
 * Nutzers, gerechnet aus ihrem Kalorienbedarf gegen sein Tagesziel.
 *
 * Die Richtwerte je PortionStufe sind gerundete Mittelwerte der Referenzwerte für
 * die Energiezufuhr der DGE (D-A-CH, 2015), Bereich je Alter und Geschlecht
 * zusammengezogen. Sie sind eine Regel der App und keine Verordnung: wer es
 * genauer weiß, setzt den Faktor selbst. Die Nährwerte des Plans für den
 * Nutzer ändern sich dadurch nie, nur die Mengen zum Kochen und Einkaufen.
 */
import type { MahlzeitArt } from "./verteilung.js";

export interface PortionStufe {
  id: string;
  name: string;
  /** Richtwert Energiebedarf pro Tag in kcal. */
  kcal: number;
}

export const STUFEN: PortionStufe[] = [
  { id: "kleinkind", name: "Kleinkind (1 bis 3 Jahre)", kcal: 1100 },
  { id: "kind-klein", name: "Kind (4 bis 6 Jahre)", kcal: 1450 },
  { id: "kind", name: "Kind (7 bis 9 Jahre)", kcal: 1800 },
  { id: "kind-gross", name: "Kind (10 bis 12 Jahre)", kcal: 2100 },
  { id: "teen", name: "Jugendliche (13 bis 17 Jahre)", kcal: 2500 },
  { id: "erw-klein", name: "Erwachsene, kleinere Portion", kcal: 1900 },
  { id: "erw", name: "Erwachsene, normale Portion", kcal: 2300 },
  { id: "erw-gross", name: "Erwachsene, große Portion", kcal: 2800 },
];

export interface Person {
  /** Name oder Rolle, nur zur Anzeige. */
  name: string;
  stufe: string;
  /** Eigener Faktor gegen deine Portion, schlägt die PortionStufe. */
  faktor?: number;
  /** Bei welchen Mahlzeiten die Person mitisst. Fehlt es: bei allen. */
  arten?: MahlzeitArt[];
}

export const MAX_PERSONEN = 8;
const FAKTOR_MIN = 0.2;
const FAKTOR_MAX = 2;

const ARTEN: MahlzeitArt[] = ["fruehstueck", "mittagessen", "snack", "abendessen"];

/** Faktor einer Person gegen die Portion des Nutzers, auf 0,05 gerundet. */
export function personFaktor(p: Person, eigeneKcal: number): number {
  const eigen = Number(p.faktor);
  const roh = Number.isFinite(eigen) && eigen > 0
    ? eigen
    : (STUFEN.find((s) => s.id === p.stufe)?.kcal ?? 2300) / Math.max(1200, eigeneKcal);
  return Math.round(Math.min(FAKTOR_MAX, Math.max(FAKTOR_MIN, roh)) * 20) / 20;
}

/**
 * Wie oft die Portion des Nutzers für diese Mahlzeit gekocht wird: er selbst
 * (1) plus jede Person, die zu dieser Mahlzeit mitisst.
 */
export function mahlzeitFaktor(personen: Person[], art: MahlzeitArt, eigeneKcal: number): number {
  let f = 1;
  for (const p of personen) {
    if (p.arten && !p.arten.includes(art)) continue;
    f += personFaktor(p, eigeneKcal);
  }
  return Math.round(f * 100) / 100;
}

/** Nur gültige Personen, höchstens acht, Namen gekürzt. Alles andere wird verworfen. */
export function personenBereinigen(roh: unknown): Person[] {
  if (!Array.isArray(roh)) return [];
  const aus: Person[] = [];
  for (const x of roh) {
    if (!x || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    const stufe = typeof o.stufe === "string" && STUFEN.some((s) => s.id === o.stufe) ? o.stufe : "erw";
    const p: Person = { name: String(o.name ?? "").trim().slice(0, 30) || (STUFEN.find((s) => s.id === stufe)?.name ?? "Person"), stufe };
    const f = Number(o.faktor);
    if (Number.isFinite(f) && f > 0) p.faktor = Math.round(Math.min(FAKTOR_MAX, Math.max(FAKTOR_MIN, f)) * 20) / 20;
    if (Array.isArray(o.arten)) {
      // Keine Mahlzeit angehakt heisst: isst nirgends mit, nicht überall.
      const a = ARTEN.filter((m) => (o.arten as unknown[]).includes(m));
      if (a.length < ARTEN.length) p.arten = a;
    }
    aus.push(p);
    if (aus.length >= MAX_PERSONEN) break;
  }
  return aus;
}

/** "Für 4: dich und 3 weitere" in einem Satz, für die Anzeige. */
export function haushaltText(personen: Person[]): string {
  if (!personen.length) return "Nur für dich.";
  return `Für ${personen.length + 1} Personen: dich und ${personen.map((p) => p.name).join(", ")}.`;
}
