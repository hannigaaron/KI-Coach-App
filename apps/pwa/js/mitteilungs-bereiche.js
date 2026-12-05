/**
 * Die Wahl der Bereiche im Profil, `settings.mitteilungsBereiche`.
 * `settings.mitteilungenAlle` hebt sie auf. Die Zuordnung von Bereich zu
 * Mitteilung steht im Kern, `mitteilungsbereiche.ts`, weil auch der Worker
 * danach filtert. Ohne gespeicherte Wahl kommt alles wie bisher.
 */
import { BEREICH_ARTEN, MAX_BEREICHE, artErlaubt, bereicheBereinigen } from "@daevo/core";

export { BEREICH_ARTEN, MAX_BEREICHE };

/** Die Wahl, die gilt: leer heisst alles. */
export function wirksameBereiche(settings) {
  return settings.mitteilungenAlle ? [] : bereicheBereinigen(settings.mitteilungsBereiche);
}

export function mitteilungErlaubt(settings, art) {
  return artErlaubt(wirksameBereiche(settings), art);
}

/** Gewählte Bereiche speichern, höchstens fünf, nur bekannte. */
export function bereicheWaehlen(settings, ids) {
  return { ...settings, mitteilungsBereiche: bereicheBereinigen(ids) };
}
