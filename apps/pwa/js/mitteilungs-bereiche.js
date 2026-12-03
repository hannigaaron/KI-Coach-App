/**
 * Welche Mitteilungen zu welchem Bereich aus dem Fragebogen gehören.
 *
 * Wer im Bogen bis zu fünf Bereiche wählt, will nur dazu Erinnerungen.
 * Alles andere bleibt still, bis er es selbst im Profil einschaltet oder
 * "Alle Erinnerungen" wählt. Gespeichert unter `settings.mitteilungsBereiche`,
 * `settings.mitteilungenAlle` hebt die Auswahl auf. Ohne gespeicherte Wahl
 * (ältere Installationen) kommt alles wie bisher.
 *
 * Die Zuordnung ist eine Regel der App. Arten, die hier fehlen, sind nie
 * Teil der Auswahl: eigene Erinnerungen, die Nachfrage nach einem
 * schwachen Morgen und Meldungen zu Kalender und Antworten. Sie hat der
 * Nutzer selbst angelegt oder sie sind eine Folge dessen, was er gesagt hat.
 */
export const MAX_BEREICHE = 5;

export const BEREICH_ARTEN = {
  ernaehrung: ["protein", "shake", "vorausblick"],
  kraft: ["luecke", "training"],
  ausdauer: ["luecke", "training"],
  schlaf: ["runterfahren", "morgen", "schlaf"],
  stress: ["stress", "pause", "energie"],
  trinken: ["trinken"],
  routine: ["morgen", "runterfahren", "wochencheck", "rueckblick", "vorausblick"],
  gewicht: ["rueckblick", "protein"],
};

/** Arten, die nie von der Auswahl abhängen. */
export const IMMER = new Set(["eigene", "nachfrage", "kalender", "antwort"]);

export function mitteilungErlaubt(settings, art) {
  if (IMMER.has(art)) return true;
  const wahl = settings.mitteilungsBereiche;
  if (settings.mitteilungenAlle || !Array.isArray(wahl) || !wahl.length) return true;
  return wahl.some((id) => (BEREICH_ARTEN[id] || []).includes(art));
}

/** Gewählte Bereiche speichern, höchstens fünf, nur bekannte. */
export function bereicheWaehlen(settings, ids) {
  const sauber = [...new Set(ids)].filter((id) => Object.hasOwn(BEREICH_ARTEN, id)).slice(0, MAX_BEREICHE);
  return { ...settings, mitteilungsBereiche: sauber };
}
