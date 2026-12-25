/**
 * Feierabend: ab wann daevo nichts mehr aufträgt.
 *
 * Das Ziel der App ist Entlastung. Im Betrieb stand im Briefing trotzdem ein
 * Termin um 23 Uhr, und um 22 Uhr hatte die Abendroutine schon gesagt: Handy
 * weg. Zwei Aussagen derselben App, die sich widersprechen, und die zweite
 * macht aus einem Coach einen Antreiber.
 *
 * Feierabend ist 13,5 Stunden nach dem Aufstehen, also 20 Uhr bei 6:30. Wer
 * später aufsteht, hat später Feierabend. Nie vor 19 Uhr, und nie weniger als
 * zwei Stunden vor der Schlafenszeit: wer um 21:30 schläft, hat um 19:30
 * Feierabend und nicht um 20 Uhr. Die 13,5 Stunden sind eine Regel der App und
 * keine Studie.
 *
 * Danach kommt keine Aufgabe mehr auf den Plan, ausser sie ist so wichtig,
 * dass sie nicht warten darf: höchste Wichtigkeit oder echtes Geld.
 */

const STUNDE = 3600_000;
export const FEIERABEND_NACH_AUFSTEHEN_H = 13.5;
export const FEIERABEND_FRUEHESTENS_H = 19;
export const FEIERABEND_VOR_SCHLAF_H = 2;
/** Die Abendroutine beginnt so lange vor der Schlafenszeit, siehe `schlafplan.ts`. */
export const ABENDROUTINE_VOR_SCHLAF_MIN = 90;

/** Feierabend als Zeitpunkt. `wachVon` und `wachBis` kommen aus dem Tagesablauf. */
export function feierabendZeitpunkt(wachVon: number, wachBis: number): number {
  const tagBeginn = new Date(wachVon);
  tagBeginn.setHours(0, 0, 0, 0);
  const frueh = tagBeginn.getTime() + FEIERABEND_FRUEHESTENS_H * STUNDE;
  const wunsch = wachVon + FEIERABEND_NACH_AUFSTEHEN_H * STUNDE;
  const spaetestens = wachBis - FEIERABEND_VOR_SCHLAF_H * STUNDE;
  // Wer sehr früh oder sehr spät schläft: die Grenze zur Schlafenszeit gewinnt.
  return Math.min(Math.max(wunsch, frueh), Math.max(spaetestens, wachVon));
}

/**
 * Feierabend für einen bestimmten Tag. Unter der Woche um 21 Uhr, eine Regel
 * des Nutzers, am Wochenende nach `feierabendZeitpunkt`. Nie nach dem Beginn
 * der Abendroutine. Eine Quelle für Briefing, Zeitplan und Abendkarte: vorher
 * stand im Morgenbriefing 20:30 und abends 21:00.
 */
export function feierabendFuerTag(wachVon: number, wachBis: number): number {
  const tag = new Date(wachVon);
  const wochentag = tag.getDay();
  if (wochentag === 0 || wochentag === 6) return Math.min(feierabendZeitpunkt(wachVon, wachBis), abendroutineBeginn(wachBis));
  const einundzwanzig = new Date(wachVon);
  einundzwanzig.setHours(21, 0, 0, 0);
  return Math.max(wachVon, Math.min(einundzwanzig.getTime(), abendroutineBeginn(wachBis)));
}

/** Ein Termin am Abend, so weit er für den Feierabend zählt. */
export interface AbendTermin { von: number; bis: number; titel: string; ganztags?: boolean; frei?: boolean }

// Was daevo selbst für Essen und Schlaf in den Kalender legt, ist kein Termin,
// der einen Abend verlängert.
const KEIN_ABENDTERMIN = /^(fruehstueck|mittag\w*|abendessen|snack|mahlzeit|sleep|schlaf\w*|bett\w*|abendroutine)\b/;

/**
 * Der Termin, der den Abend beendet: der letzte, der vor der Schlafenszeit
 * beginnt. Der Nutzer trainiert dienstags und freitags von 20 bis 22 Uhr, und
 * im Briefing stand "Feierabend ab 21:00". Ein fester Satz gegen den eigenen
 * Kalender macht jeden anderen Satz daneben unglaubwürdig.
 */
export function letzterAbendtermin(termine: AbendTermin[], ab: number, wachBis: number): AbendTermin | null {
  const zaehlt = termine.filter((t) => !t.ganztags && !t.frei && t.bis > ab && t.von < wachBis
    && t.bis - t.von < 12 * STUNDE && !KEIN_ABENDTERMIN.test(falte(t.titel).trim()));
  return zaehlt.reduce<AbendTermin | null>((x, y) => (!x || y.bis > x.bis ? y : x), null);
}

/** Feierabend, wie er dem Nutzer gesagt wird: nie vor dem Ende des letzten Termins. */
export function feierabendMitKalender(wachVon: number, wachBis: number, termine: AbendTermin[]): { um: number; nach?: string } {
  const regel = feierabendFuerTag(wachVon, wachBis);
  const letzter = letzterAbendtermin(termine, regel, wachBis);
  return letzter ? { um: letzter.bis, nach: letzter.titel.trim() } : { um: regel };
}

/** Ab hier gilt die Abendroutine, nichts Neues beginnt mehr. */
export function abendroutineBeginn(wachBis: number): number {
  return wachBis - ABENDROUTINE_VOR_SCHLAF_MIN * 60000;
}

// Zusammengesetzte Wörter zählen ("Stromrechnung", "Steuererklärung"), darum
// stehen die eindeutigen Stämme ohne Wortgrenze davor. Bewusst nicht drin:
// "Zahlen" (Zahlen lernen), "Bank" (Bank streichen), "Konto" (Konto Yoga) und
// "Frist" allein. Eine falsche Stufe 1 verdrängt eine echte.
const GELD = /(?<!be)(?<!hoch)rechnung|steuer(?!ung|n\b)|versicherung|erstattung|nachzahlung|\bmahnung|finanzamt|ueberweis|bezahl|\bzahlung|\b(geld|euro|miete|kredit|gehalt|lohn|abschlag)\b|(miet|gehalt|kredit|lohn)s?(vertrag|abrechnung|zahlung|erhoehung)|€|\d\s?(eur|euro)\b|\d{3,}\s?(k\b|tsd)/;

function falte(s: string): string {
  return s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
}

/**
 * Darf eine Aufgabe nach Feierabend noch auf den Plan? Nur die höchste
 * Wichtigkeit, oder wenn es um Geld geht. Alles andere hat bis morgen Zeit.
 */
export function darfNachFeierabend(a: { text: string; wichtigkeit?: number }): boolean {
  return (a.wichtigkeit ?? 0) >= 3 || GELD.test(falte(a.text));
}
