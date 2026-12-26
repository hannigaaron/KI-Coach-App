/**
 * Ein Training, das erst hinterher eingetragen wird.
 *
 * Im Betrieb stand nach 76 Minuten Krafttraining "7 Minuten, 22 Sätze" da: so
 * lange hatte das Eintippen gedauert. Dazu lag das Training von der Uhr schon
 * im Tag, das kurze kam als zweites daneben und ging auch noch in Kalender und
 * Apple Health. Jetzt gilt bei einem Nachtrag die Dauer aus Health, und wo
 * keine ist, fragt daevo.
 *
 * Ohne `document` und `window`, damit es ohne Browser testbar ist.
 */

/** Schneller als ein Satz je Minute trainiert niemand, mit Pausen schon gar nicht. Eine Regel der App. */
const MIN_JE_SATZ = 1;

const minutenVon = (t) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(t || ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/** Ob die gestoppte Zeit nur das Eintippen war. */
export function istNachtrag({ entwurf, minuten, saetze }) {
  return Boolean(entwurf?.nachtrag) || (saetze >= 3 && minuten < saetze * MIN_JE_SATZ);
}

/**
 * Das Krafttraining aus Health, zu dem die Sätze gehören: das letzte des
 * Tages, das vor dem Eintippen begann und noch keine Sätze hat.
 */
export function healthTraining(trainings, startIso = null) {
  const s = Date.parse(startIso) ? new Date(startIso) : null;
  const ab = s ? s.getHours() * 60 + s.getMinutes() : Infinity;
  return (trainings || [])
    .filter((t) => t.quelle === "health" && t.type === "strength" && !t.protokoll && Number(t.minutes) > 0)
    .filter((t) => (minutenVon(t.at) ?? 0) <= ab)
    .sort((a, b) => (minutenVon(a.at) ?? 0) - (minutenVon(b.at) ?? 0))
    .at(-1) ?? null;
}

/**
 * Wie lange die abgehakten Sätze ungefähr gedauert haben, als Vorschlag: 45
 * Sekunden je Satz und die Pause der Übung, im Supersatz eine Pause für beide.
 * Auf fünf Minuten gerundet, denn genauer weiß es niemand.
 */
export function dauerSchaetzen(uebungen) {
  let sek = 0;
  const gesehen = new Set();
  for (const u of uebungen || []) {
    const n = (u.saetze || []).filter((s) => s.fertig).length;
    const pause = u.superset && gesehen.has(u.superset) ? 0 : Number(u.ziel?.pauseSek) || 90;
    if (n && u.superset) gesehen.add(u.superset);
    sek += n * (45 + pause);
  }
  return Math.max(10, Math.min(240, Math.round(sek / 300) * 5));
}

/** Hängt die Sätze an das Training aus Health. Seine Dauer, Uhrzeit, Kalorien und Puls bleiben. */
export function anHealthHaengen(store, tag, id, titel) {
  const d = store.getDay(tag);
  const t = (d.trainings || []).find((x) => x.id === id);
  if (!t) return null;
  const neu = { ...t, note: titel, protokoll: true };
  d.trainings = d.trainings.map((x) => (x === t ? neu : x));
  store.setDay(tag, d);
  return neu;
}

/** Die Dauer eines früheren Trainings: was gemerkt ist, sonst was im Tag steht. */
export function dauerLesen(store, tag, titel) {
  const s = store.getSettings().trainingDauer?.[`${tag}|${titel}`];
  if (s) return s;
  const t = (store.getDay(tag).trainings || []).find((x) => x.type === "strength" && x.note === titel);
  return t ? Number(t.minutes) || null : null;
}

/**
 * Setzt die Dauer eines früheren Trainings von Hand. Liegt daneben eines aus
 * Health mit fast derselben Dauer, ist es dasselbe: dann bleibt nur das aus
 * Health, sonst zählte die Einheit doppelt.
 */
export function dauerSetzen(store, tag, titel, minuten) {
  const min = Math.max(1, Math.min(300, Math.round(minuten)));
  const d = store.getDay(tag);
  const eigen = (d.trainings || []).find((x) => x.type === "strength" && x.quelle !== "health" && x.note === titel);
  const health = healthTraining(d.trainings);
  if (health && Math.abs(Number(health.minutes) - min) <= 10) {
    if (eigen) { d.trainings = d.trainings.filter((x) => x !== eigen); store.setDay(tag, d); }
    anHealthHaengen(store, tag, health.id, titel);
  } else {
    d.trainings = (d.trainings || []).map((x) => (x === eigen || (!eigen && x.type === "strength" && x.note === titel) ? { ...x, minutes: min } : x));
    store.setDay(tag, d);
  }
  dauerMerken(store, tag, titel, min);
  return min;
}

/** Die Dauer steht im Protokoll nicht. Gemerkt je Tag und Einheit, damit der Abschluss im Verlauf sie später noch nennt. */
export function dauerMerken(store, tag, titel, minuten) {
  const dauer = { ...(store.getSettings().trainingDauer ?? {}), [`${tag}|${titel}`]: minuten };
  const schluessel = Object.keys(dauer).sort().slice(-60);
  store.setSettings({ ...store.getSettings(), trainingDauer: Object.fromEntries(schluessel.map((k) => [k, dauer[k]])) });
}
