/**
 * Die Wahl der Bereiche im Profil, `settings.mitteilungsBereiche`.
 * `settings.mitteilungenAlle` hebt sie auf. Die Zuordnung von Bereich zu
 * Mitteilung steht im Kern, `mitteilungsbereiche.ts`, weil auch der Worker
 * danach filtert. Ohne Wahl kommen nur die Mitteilungen, die der Nutzer
 * selbst angestossen hat.
 */
import { BEREICH_ARTEN, IMMER_ERLAUBT, MAX_BEREICHE, artErlaubt, bereicheBereinigen } from "@daevo/core";

export { BEREICH_ARTEN, MAX_BEREICHE };

/** Die Wahl, die gilt: leer heisst alles. */
export function wirksameBereiche(settings) {
  return settings.mitteilungenAlle ? [] : bereicheBereinigen(settings.mitteilungsBereiche);
}

/**
 * Darf eine Mitteilung dieser Art kommen? Mit Wahl nur das Gewählte. Ohne Wahl
 * und ohne "Alle Erinnerungen" nur, was der Nutzer selbst angestossen hat:
 * eigene Erinnerungen, die Nachfrage, Kalender und Antworten. Vorher kam ohne
 * Wahl alles, und wer den Bogen vor dieser Auswahl ausgefüllt hatte, bekam
 * neun Mitteilungen am Tag zu Themen, die er nie gewählt hat.
 */
export function mitteilungErlaubt(settings, art) {
  if (!settings.mitteilungenAlle && wirksameBereiche(settings).length === 0) return IMMER_ERLAUBT.has(art);
  return artErlaubt(wirksameBereiche(settings), art);
}

/** Gewählte Bereiche speichern, höchstens fünf, nur bekannte. */
export function bereicheWaehlen(settings, ids) {
  return { ...settings, mitteilungsBereiche: bereicheBereinigen(ids) };
}
