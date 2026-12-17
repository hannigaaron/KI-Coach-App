/**
 * Der eigene Schnitt als Maßstab. "Normal für junge Erwachsene" sagt wenig,
 * wenn jemand seit Monaten 6:40 Stunden schläft: ein Wert gehört gegen das,
 * was bei ihm üblich ist. Gerechnet wird über die Tage VOR dem Zeitraum, nie
 * mit ihm, sonst vergliche sich eine Woche mit sich selbst.
 *
 * Ab sieben Tagen mit Wert, darunter beschreibt der Schnitt keinen Alltag.
 */
export const BASIS_TAGE = 30;
export const BASIS_MIN = 7;

export interface Basislinie {
  schnitt: number;
  /** Wie viele Tage oder Nächte in den Schnitt eingehen. */
  tage: number;
}

export function basislinie(werte: Array<number | null | undefined>, min = BASIS_MIN): Basislinie | null {
  const gueltig = werte.filter((w): w is number => typeof w === "number" && Number.isFinite(w) && w > 0);
  if (gueltig.length < min) return null;
  return { schnitt: gueltig.reduce((s, w) => s + w, 0) / gueltig.length, tage: gueltig.length };
}

export type Richtung = "mehr" | "weniger" | "gleich";

/**
 * Wie ein Wert zum eigenen Schnitt steht. Innerhalb von drei Prozent ist es
 * gleich: ein Unterschied von zwei Minuten Schlaf ist keine Aussage.
 */
export function gegenBasis(wert: number, basis: Basislinie, schwelle = 0.03): { diff: number; richtung: Richtung } {
  const diff = wert - basis.schnitt;
  if (Math.abs(diff) <= basis.schnitt * schwelle) return { diff, richtung: "gleich" };
  return { diff, richtung: diff > 0 ? "mehr" : "weniger" };
}
