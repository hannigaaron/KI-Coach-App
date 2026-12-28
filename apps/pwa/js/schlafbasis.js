/**
 * Der eigene Schnitt der letzten 30 Nächte für die Schlafansicht, die Kachel
 * am Morgen und den Wochenrückblick. Kein `document`, kein `window`.
 *
 * `werteFuer(tag)` liefert je Tag `{ min, tief, rem, kern, index }` oder null,
 * damit dieses Modul den Speicher nicht kennen muss.
 */
import { BASIS_TAGE, RHYTHMUS_NAECHTE, basislinie, gegenBasis, schlafwert, schlafZiel, tagesrandFuer, ueblicheZeit } from "@daevo/core";

const tagMinus = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);

/**
 * Der Schlafwert einer Nacht, überall derselbe: Ziel aus dem Tagesrand, die
 * übliche Einschlafzeit aus den Nächten davor. `merk` spart das Lesen, wenn
 * viele Nächte hintereinander gefragt werden.
 */
export function nachtWert(store, tag, profil, merk = new Map()) {
  const nacht = (t) => {
    if (!merk.has(t)) merk.set(t, store.getDay(t).gesundheit?.nacht ?? null);
    return merk.get(t);
  };
  const n = nacht(tag);
  if (!n) return null;
  const abends = tagesrandFuer(profil ?? {}, tagMinus(tag, 1)).sleepTime;
  const davor = Array.from({ length: RHYTHMUS_NAECHTE }, (_, i) => nacht(tagMinus(tag, i + 1))?.beginn).filter(Number.isFinite);
  return schlafwert({ tag, ...n }, schlafZiel(abends, tagesrandFuer(profil ?? {}, tag).wakeTime), ueblicheZeit(davor, abends));
}

/** Der Schnitt der `tage` Tage VOR `bis` (ohne `bis`). Je Feld eine Basislinie oder null. */
export function schlafBasis(bis, werteFuer, { tage = BASIS_TAGE } = {}) {
  const reihe = [];
  for (let i = 1; i <= tage; i++) reihe.push(werteFuer(tagMinus(bis, i)));
  const feld = (name) => basislinie(reihe.map((w) => (w ? w[name] : null)));
  return { min: feld("min"), tief: feld("tief"), rem: feld("rem"), kern: feld("kern"), index: feld("index") };
}

const zahlDe = (x) => String(Math.round(x * 10) / 10).replace(".", ",");

/** Die Dauer gegen den eigenen Schnitt aus 30 Tagen, in einer kurzen Zeile. */
export function dauerVergleich(minuten, basis, kurzDauer) {
  if (!basis) return null;
  const g = gegenBasis(minuten, basis);
  if (g.richtung === "gleich") return "So lang wie dein Schnitt";
  return `${kurzDauer(Math.abs(g.diff))} ${g.richtung === "mehr" ? "länger" : "kürzer"} als dein Schnitt`;
}

/** Der Schlafindex gegen den eigenen Schnitt, ebenso kurz. */
export function indexVergleich(index, basis) {
  if (!basis) return null;
  const g = gegenBasis(index, basis);
  if (g.richtung === "gleich") return "Schlafindex wie dein Schnitt";
  return `Schlafindex ${Math.abs(Math.round(g.diff))} Punkte ${g.richtung === "mehr" ? "über" : "unter"} deinem Schnitt`;
}

export { zahlDe };
