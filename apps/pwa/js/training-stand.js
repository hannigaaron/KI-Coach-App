/**
 * Was daevo über das Training und die Nacht schon weiss, für den nativen Teil.
 *
 * Weckt iOS die App wegen eines Trainings der Apple Watch, läuft nur Swift und
 * nicht diese Seite, siehe `TrainingWache.swift`. Der Nutzer hatte sein
 * Krafttraining in daevo geführt und auf der Uhr mitlaufen lassen, beides
 * gespeichert, und bekam danach "Willst du deine Übungen und Gewichte
 * eintragen?". Swift kannte nur Apple Health. Jetzt liegt dieser kleine Stand
 * in den UserDefaults, und Swift vergleicht nur Zeiten.
 *
 * Ohne `document` und `window`, damit es ohne Browser testbar ist.
 */

const beginnMs = (tag, at) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(at || ""));
  return m ? new Date(`${tag}T${m[1].padStart(2, "0")}:${m[2]}:00`).getTime() : null;
};

/** Beginn des laufenden Trainings in Millisekunden, oder 0. Ein Rückblick läuft nicht. */
export function laeuftSeit(store, tag) {
  const e = store.getSettings().trainingEntwurf;
  if (!e || e.rueckblick || e.datum !== tag) return 0;
  return Date.parse(e.start) || 0;
}

/** Steht heute schon ein Satz im Protokoll, oder tippt der Nutzer gerade welche ein? */
export function uebungenSchonDa(store, tag) {
  const s = store.getSettings();
  return (Array.isArray(s.trainingslog) && s.trainingslog.some((e) => e.datum === tag))
    || Boolean(s.trainingEntwurf && !s.trainingEntwurf.rueckblick && s.trainingEntwurf.datum === tag);
}

/** Heute schon trainiert, aus dem Tag oder dem Protokoll. */
export function heuteTrainiert(store, tag) {
  return (store.getDay(tag).trainings || []).length > 0
    || (store.getSettings().trainingslog || []).some((e) => e.datum === tag);
}

export function trainingStand(store, tag) {
  const d = store.getDay(tag);
  const g = d.gesundheit;
  return {
    tag,
    laeuftSeit: laeuftSeit(store, tag),
    fenster: (d.trainings || []).map((t) => {
      const von = beginnMs(tag, t.at);
      return von && Number(t.minutes) > 0 ? { von, bis: von + Number(t.minutes) * 60000 } : null;
    }).filter(Boolean),
    saetze: uebungenSchonDa(store, tag),
    // Die Nacht steht schon in der App: "Deine Nacht ist da" wäre keine Nachricht.
    nacht: Boolean(g?.nacht || Number(g?.schlafMinuten) > 0),
  };
}
