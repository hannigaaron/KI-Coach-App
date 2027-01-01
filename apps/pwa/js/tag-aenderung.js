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

const LEER = Object.freeze({
  essenWeg: [], essenUm: {}, trainingWeg: false, trainingUm: null,
  // Unter Mein Plan verlegt: welche Einheit hier liegt, woher sie kommt (null
  // bei einer Kopie), Uhrzeit und Dauer, und ob die eigene Einheit weg ist.
  planEinheit: null, planVon: null, planUm: null, planMin: null, planWeg: false,
});
const OHNE_PLAN = { planEinheit: null, planVon: null, planUm: null, planMin: null };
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
  if (w.essenWeg.length || Object.keys(w.essenUm).length || w.trainingWeg || w.trainingUm || w.planEinheit || w.planWeg) alle[tag] = w;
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

const wochentagVon = (tag) => new Date(`${tag}T12:00:00`).getDay();
const istKraft = (s) => s.type === "strength";

/** Die Einheiten aus dem Profil mit der Änderung dieses Tages. Andere Wochentage bleiben, wie sie sind. */
export function sessionsMitAenderung(sessions, tag) {
  const ae = tagAenderung(tag);
  if (!ae.trainingWeg && !ae.trainingUm && !ae.planEinheit && !ae.planWeg) return sessions;
  const weekday = wochentagVon(tag);
  let liste = sessions ?? [];
  // Ohne bekannte Uhrzeit kommt keine Einheit dazu, sie wäre geraten.
  if (ae.planEinheit ? ae.planUm : ae.planWeg) liste = liste.filter((x) => !(x.weekday === weekday && istKraft(x)));
  if (ae.planEinheit && ae.planUm) liste = [...liste, { type: "strength", minutes: ae.planMin || 60, weekday, startsAt: ae.planUm }];
  if (!ae.trainingWeg && !ae.trainingUm) return liste;
  const s = haupteinheit(liste.filter((x) => x.weekday === weekday));
  return liste.flatMap((x) => (x !== s ? [x] : ae.trainingWeg ? [] : [{ ...x, startsAt: ae.trainingUm }]));
}

/** Was an genau diesem Tag an festem Training ansteht, mit allem, was verschoben wurde. */
export const sessionsAm = (sessions, tag) => (sessionsMitAenderung(sessions, tag) ?? []).filter((x) => Number(x.weekday) === wochentagVon(tag));

/* ---------- Eine Einheit des Plans auf einen anderen Tag legen ---------- */

/** Setzt mehrere Tage auf einmal und gibt den Weg zurück. */
function tageSchreiben(neu) {
  const vorher = Object.keys(neu).map((t) => [t, tagAenderung(t)]);
  for (const [t, w] of Object.entries(neu)) {
    // Wieder auf dem eigenen Tag: dann ist nichts mehr verlegt.
    tagAenderungSetzen(t, w.planVon === t ? { ...w, ...OHNE_PLAN, planWeg: false } : w);
  }
  return () => vorher.forEach(([t, w]) => tagAenderungSetzen(t, w));
}

/**
 * Verschiebt oder kopiert eine Einheit des Plans von einem Tag auf einen
 * anderen. Der Plan und seine Wochentage bleiben, es gilt nur für diese Tage.
 *
 * `dort` ist die Einheit, die am Zieltag schon steht. Beim Verschieben
 * tauschen die zwei die Tage, solange der alte Tag nicht vorbei ist. Sonst
 * tritt die neue an ihre Stelle, und sie kommt wieder, wenn die neue geht.
 * Ein Tag trägt höchstens eine Einheit des Plans.
 */
export function planEinheitLegen({ titel, von, nach, kopie = false, dort = null, heute = "", minuten = null, dortMinuten = null }) {
  if (!titel || !von || !nach || von === nach) return null;
  const a = tagAenderung(von);
  const b = tagAenderung(nach);
  const sessions = store.getProfile()?.sessions ?? [];
  const kraft = (tag) => sessionsAm(sessions, tag).find(istKraft) ?? sessions.find((s) => s.weekday === wochentagVon(tag) && istKraft(s));
  const vorbild = kraft(von) ?? sessions.find(istKraft);
  const zeit = (tag, dauer) => {
    const s = kraft(tag);
    return { planUm: s?.startsAt ?? vorbild?.startsAt ?? null, planMin: dauer ?? vorbild?.minutes ?? null };
  };
  const tausch = Boolean(dort) && !kopie && von >= heute;
  // Wer auf einen Tag etwas legt, hat ihn nicht gestrichen.
  const frei = (tag, ae) => {
    const amTag = sessions.filter((s) => s.weekday === wochentagVon(tag));
    return !amTag.length || amTag.some(istKraft) ? { ...ae, trainingWeg: false } : ae;
  };
  const neu = {
    [nach]: {
      ...frei(nach, b), planEinheit: titel, planVon: kopie ? null : a.planEinheit ? a.planVon : von, ...zeit(nach, minuten),
      planWeg: tausch && !b.planEinheit ? true : b.planWeg,
    },
  };
  if (!kopie) {
    const weg = a.planEinheit ? a.planWeg : true;
    neu[von] = tausch
      ? { ...a, planEinheit: dort, planVon: b.planEinheit ? b.planVon : nach, ...zeit(von, dortMinuten), planWeg: weg }
      : { ...a, ...OHNE_PLAN, planWeg: weg };
  }
  return tageSchreiben(neu);
}

/** Nimmt die Einheit von diesem einen Tag. Der Plan bleibt. */
export function planEinheitWeg(tag) {
  const a = tagAenderung(tag);
  return tageSchreiben({ [tag]: a.planEinheit ? { ...a, ...OHNE_PLAN, planWeg: a.planWeg } : { ...a, planWeg: true } });
}

/** Holt die Einheit eines Tages zurück, auch wenn sie inzwischen auf einem anderen Tag liegt. */
export function planEinheitZurueck(tag) {
  const neu = { [tag]: { ...tagAenderung(tag), planWeg: false, trainingWeg: false } };
  for (const [t, ae] of Object.entries(store.getSettings().tagAenderung ?? {})) {
    if (t !== tag && ae.planVon === tag) neu[t] = { ...tagAenderung(t), ...OHNE_PLAN };
  }
  return tageSchreiben(neu);
}

/** Auf welchem Tag die Einheit liegt, die von hier verschoben wurde, sonst null. */
export function planEinheitHin(tag) {
  return Object.entries(store.getSettings().tagAenderung ?? {}).find(([t, ae]) => t !== tag && ae.planVon === tag && ae.planEinheit)?.[0] ?? null;
}
