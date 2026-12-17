/**
 * Der eigene Schnitt der letzten 30 Nächte für die Schlafansicht, die Kachel
 * am Morgen und den Wochenrückblick. Kein `document`, kein `window`.
 *
 * `werteFuer(tag)` liefert je Tag `{ min, tief, rem, kern, index }` oder null,
 * damit dieses Modul den Speicher nicht kennen muss.
 */
import { BASIS_TAGE, basislinie, gegenBasis } from "@daevo/core";

const tagMinus = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);

/** Der Schnitt der `tage` Tage VOR `bis` (ohne `bis`). Je Feld eine Basislinie oder null. */
export function schlafBasis(bis, werteFuer, { tage = BASIS_TAGE } = {}) {
  const reihe = [];
  for (let i = 1; i <= tage; i++) reihe.push(werteFuer(tagMinus(bis, i)));
  const feld = (name) => basislinie(reihe.map((w) => (w ? w[name] : null)));
  return { min: feld("min"), tief: feld("tief"), rem: feld("rem"), kern: feld("kern"), index: feld("index") };
}

const zahlDe = (x) => String(Math.round(x * 10) / 10).replace(".", ",");

/** Ein Satz: wie die Nacht zum Schnitt steht, in Minuten als Stunden und Minuten. */
export function dauerVergleich(minuten, basis, kurzDauer) {
  if (!basis) return null;
  const g = gegenBasis(minuten, basis);
  const schnitt = kurzDauer(basis.schnitt);
  if (g.richtung === "gleich") return `Dein Schnitt der letzten 30 Tage: ${schnitt}. Diese Nacht liegt genau dort.`;
  return `Dein Schnitt der letzten 30 Tage: ${schnitt}. Diese Nacht ${kurzDauer(Math.abs(g.diff))} ${g.richtung === "mehr" ? "darüber" : "darunter"}.`;
}

/** Ein Satz für den Index, 0 bis 100. */
export function indexVergleich(index, basis) {
  if (!basis) return null;
  const g = gegenBasis(index, basis);
  const schnitt = Math.round(basis.schnitt);
  if (g.richtung === "gleich") return `Schlafindex, dein Schnitt der letzten 30 Tage: ${schnitt}. Diese Nacht gleich.`;
  return `Schlafindex, dein Schnitt der letzten 30 Tage: ${schnitt}. Diese Nacht ${Math.abs(Math.round(g.diff))} Punkte ${g.richtung === "mehr" ? "darüber" : "darunter"}.`;
}

export { zahlDe };
