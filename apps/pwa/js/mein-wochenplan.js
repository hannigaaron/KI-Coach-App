/**
 * Der eigene Wochenplan: was der Nutzer sowieso isst, nach dem Interview in
 * `wochenplan-interview.js` und mit den Vorschlägen aus dem Kern,
 * `gewohnheitsplan.ts`. Er liegt in `settings.meinWochenplan` und damit in der
 * Sicherung. `an` heisst: er bestimmt den Tag, statt des Vorschlags von daevo.
 *
 * Gelesen wird er für Briefing, Kalender, Chat und Rezepte nur über
 * `tagesessenFuer` in assistant.js. Zwei Quellen für denselben Tag hatten im
 * Betrieb zwei verschiedene Mittagessen gezeigt.
 */
import { MAHLZEIT_ARTEN, essplanBereinigen } from "@daevo/core";

export function meinPlanLesen(store) {
  const m = store.getSettings().meinWochenplan;
  if (!m) return null;
  const mahlzeiten = essplanBereinigen(m.mahlzeiten);
  return mahlzeiten.length ? { an: m.an !== false, mahlzeiten, antworten: m.antworten || {} } : null;
}

/** Speichert den Plan. Ohne Mahlzeiten ist er weg. */
export function meinPlanSetzen(store, mahlzeiten, { an = true, antworten } = {}) {
  const alt = store.getSettings().meinWochenplan;
  const sauber = essplanBereinigen(mahlzeiten);
  store.setSettings({ ...store.getSettings(), meinWochenplan: sauber.length ? { an, mahlzeiten: sauber, antworten: antworten ?? alt?.antworten ?? {} } : null });
  return meinPlanLesen(store);
}

/** Zwischen dem eigenen Plan und dem Vorschlag von daevo wechseln, ohne etwas zu löschen. */
export function meinPlanAn(store, an) {
  const m = store.getSettings().meinWochenplan;
  if (m) store.setSettings({ ...store.getSettings(), meinWochenplan: { ...m, an: Boolean(an) } });
}

/** Was der eigene Plan für einen Tag vorsieht, und welche Mahlzeiten er auslässt. Null, wenn er nicht gilt. */
export function meinPlanFuerTag(store, tagIso) {
  const plan = meinPlanLesen(store);
  if (!plan?.an) return null;
  const wochentag = new Date(`${tagIso}T12:00:00`).getDay();
  const heute = plan.mahlzeiten.filter((m) => m.tage.includes(wochentag));
  return {
    gewaehlt: heute.map((m) => ({ tag: tagIso, art: m.art, name: m.name, posten: m.posten, ausPlan: true })),
    ohne: MAHLZEIT_ARTEN.filter((a) => !heute.some((m) => m.art === a)),
  };
}
