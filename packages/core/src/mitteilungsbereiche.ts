/**
 * Welche Mitteilungen zu welchem Bereich aus dem Fragebogen gehören.
 *
 * Wer im Bogen bis zu fünf Bereiche wählt, will nur dazu Erinnerungen. Das
 * gilt für die geplanten Mitteilungen in der iPhone App und für den Versand
 * der Impulse über den Worker, deshalb steht die Zuordnung im Kern und nicht
 * in der Web App. Eine zweite Fassung liefe nach drei Monaten anders.
 *
 * Die Zuordnung ist eine Regel der App. Arten, die hier fehlen, hängen nie an
 * der Auswahl: eigene Erinnerungen, die Nachfrage nach einem schwachen Morgen,
 * Kalender und Antworten hat der Nutzer selbst angestossen.
 */
export const MAX_BEREICHE = 5;

export const BEREICH_ARTEN: Record<string, string[]> = {
  ernaehrung: ["protein", "shake", "vorausblick"],
  kraft: ["luecke", "training"],
  ausdauer: ["luecke", "training"],
  schlaf: ["runterfahren", "morgen", "schlaf"],
  stress: ["stress", "pause", "energie"],
  trinken: ["trinken"],
  routine: ["morgen", "runterfahren", "wochencheck", "rueckblick", "vorausblick"],
  gewicht: ["rueckblick", "protein"],
};

/**
 * Arten, die nie von der Auswahl abhängen. `muskelkater` folgt nur auf ein
 * eingetragenes Krafttraining und hat einen eigenen Schalter. `erfassen` und `ziel` sind der Grund,
 * warum daevo sich überhaupt von selbst meldet: drei Abende und ein Anstoß je
 * Woche höchstens, und mit "Impulse aus" kommen sie nicht.
 */
export const IMMER_ERLAUBT = new Set(["eigene", "eigencheck", "nachfrage", "kalender", "antwort", "ueberschneidung", "supplements", "erfassen", "ziel", "muskelkater"]);

/** Nur bekannte Bereiche, ohne Doppelte, höchstens fünf. */
export function bereicheBereinigen(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  const sauber = [...new Set(ids.filter((x): x is string => typeof x === "string"))];
  return sauber.filter((id) => Object.hasOwn(BEREICH_ARTEN, id)).slice(0, MAX_BEREICHE);
}

/**
 * Darf eine Mitteilung dieser Art kommen? Ohne Auswahl ja, wie bei allen, die
 * vor dieser Funktion angefangen haben.
 */
export function artErlaubt(bereiche: unknown, art: string): boolean {
  if (IMMER_ERLAUBT.has(art)) return true;
  const wahl = bereicheBereinigen(bereiche);
  if (!wahl.length) return true;
  return wahl.some((id) => BEREICH_ARTEN[id]?.includes(art));
}
