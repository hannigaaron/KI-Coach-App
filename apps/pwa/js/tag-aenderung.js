/**
 * Was jemand an einem einzelnen Tag geändert hat, ohne den Plan zu ändern:
 * eine Mahlzeit weggelassen oder verschoben, das Training verschoben oder für
 * diesen Tag gestrichen. Kommt aus dem Wischen in der Zeitleiste.
 *
 * Eigener Platz in `settings.tagAenderung`, je Tag ein Eintrag. In
 * `essenWahl` passte es nicht: dort steht, was gegessen wird, und eine Wahl
 * ohne Posten gibt es nicht. Der Wochenplan im Profil bleibt unberührt, denn
 * "heute nicht" heisst nicht "dienstags nie wieder".
 *
 * Kein `document`, kein `window`: läuft auch in den Tests.
 */
import { store } from "./storage.js";

const LEER = Object.freeze({ essenWeg: [], essenUm: {}, trainingWeg: false, trainingUm: null });
const HHMM = /^\d{1,2}:\d{2}$/;

export function tagAenderung(tag) {
  return { ...LEER, ...(store.getSettings().tagAenderung?.[tag] ?? {}) };
}

/** Setzt den Eintrag eines Tages. Tage, die länger als zwei Wochen her sind, fallen dabei heraus. */
export function tagAenderungSetzen(tag, wert) {
  const st = store.getSettings();
  const d = new Date(`${tag}T12:00:00`);
  d.setDate(d.getDate() - 28);
  const grenze = d.toISOString().slice(0, 10);
  const alle = Object.fromEntries(Object.entries(st.tagAenderung ?? {}).filter(([t]) => t >= grenze && t !== tag));
  const w = { ...LEER, ...wert };
  if (w.essenWeg.length || Object.keys(w.essenUm).length || w.trainingWeg || w.trainingUm) alle[tag] = w;
  store.setSettings({ ...st, tagAenderung: alle });
}

/** Ändert einen Tag und gibt eine Funktion zurück, die genau das zurücknimmt. */
function aendern(tag, neu) {
  const vorher = tagAenderung(tag);
  tagAenderungSetzen(tag, { ...vorher, ...neu(vorher) });
  return () => tagAenderungSetzen(tag, vorher);
}

export const essenWeglassen = (tag, art) => aendern(tag, (v) => ({ essenWeg: [...new Set([...v.essenWeg, art])] }));
export const essenVerschieben = (tag, art, um) => (HHMM.test(um) ? aendern(tag, (v) => ({ essenUm: { ...v.essenUm, [art]: um } })) : null);
export const trainingWeglassen = (tag) => aendern(tag, () => ({ trainingWeg: true }));
export const trainingVerschieben = (tag, um) => (HHMM.test(um) ? aendern(tag, () => ({ trainingUm: um })) : null);
export const wegZurueckholen = (tag) => aendern(tag, () => ({ essenWeg: [], trainingWeg: false }));

/** Die Einheit, die das Briefing an einem Tag zeigt: Kraft vor allem anderen, sonst die erste. */
export function haupteinheit(sessions) {
  const liste = [...(sessions ?? [])].sort((a, b) => String(a.startsAt).localeCompare(String(b.startsAt)));
  return liste.find((s) => s.type === "strength") ?? liste[0] ?? null;
}

/** Die Einheiten aus dem Profil mit der Änderung dieses Tages. Andere Wochentage bleiben, wie sie sind. */
export function sessionsMitAenderung(sessions, tag) {
  const ae = tagAenderung(tag);
  if (!ae.trainingWeg && !ae.trainingUm) return sessions;
  const wochentag = new Date(`${tag}T12:00:00`).getDay();
  const s = haupteinheit((sessions ?? []).filter((x) => x.weekday === wochentag));
  return (sessions ?? []).flatMap((x) => (x !== s ? [x] : ae.trainingWeg ? [] : [{ ...x, startsAt: ae.trainingUm }]));
}
