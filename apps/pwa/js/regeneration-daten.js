/**
 * Aus dem Trainingsprotokoll die Trainings für die Regeneration im Kern:
 * je Tag und Einheit ein Zeitpunkt und die Sätze je Partie.
 *
 * Das Protokoll trägt nur den Tag. Die Uhrzeit kommt aus dem Training im
 * Tag, das beim Beenden mit Beginn und Dauer angelegt wird. Fehlt es, gilt
 * 18 Uhr: ein Training von gestern Abend ist heute früh nicht 36 Stunden her.
 *
 * Kein `document` und kein `window`, damit der Test ohne Browser läuft.
 */
import { saetzeJePartie } from "./muskelkarte.js";

export function regenTrainings(store) {
  const log = Array.isArray(store.getSettings().trainingslog) ? store.getSettings().trainingslog : [];
  const gruppen = new Map();
  for (const e of log) {
    const schluessel = `${e.datum}|${e.einheit ?? ""}`;
    if (!gruppen.has(schluessel)) gruppen.set(schluessel, []);
    gruppen.get(schluessel).push(e);
  }
  const ergebnis = [];
  for (const [schluessel, eintraege] of gruppen) {
    const [datum, einheit] = schluessel.split("|");
    const tag = store.getDay(datum);
    const t = (tag.trainings || []).find((x) => x.type === "strength" && x.note === einheit && x.at)
      ?? (tag.trainings || []).find((x) => x.type === "strength" && x.at);
    let zeit;
    if (t) {
      const [h, m] = t.at.split(":").map(Number);
      zeit = new Date(`${datum}T00:00:00`).getTime() + ((h * 60 + m) + (Number(t.minutes) || 60)) * 60000;
    } else {
      zeit = new Date(`${datum}T18:00:00`).getTime();
    }
    ergebnis.push({ zeit, saetze: saetzeJePartie(eintraege) });
  }
  return ergebnis;
}

/** "Frisch" je Partie gilt nur am Tag, an dem es gesetzt wurde. */
export function regenGefuehlHeute(settings, heute) {
  const g = settings.regenGefuehl;
  return g && g.datum === heute ? { ...g.werte } : {};
}

/* ---------- Muskelkater ---------- */

const tageZwischen = (von, bis) => Math.round((new Date(`${bis}T12:00:00`) - new Date(`${von}T12:00:00`)) / 86400000);
const tagPlus = (tag, n) => {
  const d = new Date(`${tag}T12:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Je angetippter Partie die Tage seit dem Tipp. Nach vier Wochen vergessen. */
export function katerTage(settings, heute) {
  const aus = {};
  for (const [id, tag] of Object.entries(settings.muskelkater || {})) {
    const n = tageZwischen(tag, heute);
    if (n >= 0 && n < 28) aus[id] = n;
  }
  return aus;
}

/** Alles, was `regeneration` im Kern ausser den Trainings braucht. */
export function regenAngaben(settings, heute) {
  return { tempo: settings.regenTempo || "normal", gefuehl: regenGefuehlHeute(settings, heute), kater: katerTage(settings, heute) };
}

/**
 * Ein Tipp auf der Karte: Muskelkater an oder wieder weg. Eine Fläche kann
 * mehrere Partien tragen, sie gehen dann zusammen. Neue Einstellungen zurück.
 */
export function katerUmschalten(settings, partien, heute) {
  const stand = katerTage(settings, heute);
  const an = !partien.some((id) => stand[id] !== undefined && stand[id] < 3);
  const muskelkater = { ...(settings.muskelkater || {}) };
  const werte = regenGefuehlHeute(settings, heute);
  for (const id of partien) {
    if (an) muskelkater[id] = heute; else delete muskelkater[id];
    delete werte[id];
  }
  return { ...settings, muskelkater, regenGefuehl: { datum: heute, werte }, katerGefragt: heute };
}

/** Partien aus "Muskelkater in den Beinen". Leer, wenn keine genannt ist oder er vorbei ist. */
export function katerAusSatz(satz) {
  const t = String(satz || "").toLowerCase();
  if (!/muskelkater/.test(t) || /\b(kein\w*|nicht mehr|weg|vorbei)\b/.test(t)) return [];
  const WORTE = [[/\bbein|oberschenkel/, ["quadrizeps", "beinbeuger"]], [/\bpo\b|gesäß|hintern/, ["gesaess"]], [/wade/, ["waden"]], [/brust/, ["brust"]], [/schulter/, ["schulter_vorn", "schulter_seite", "schulter_hinten"]],
    [/unter\w* rücken/, ["unterer_ruecken"]], [/(?<!unter\w* )rücken|\blat\b/, ["oberer_ruecken", "lat"]], [/bizeps|\barme?n?\b/, ["bizeps"]], [/trizeps|\barme?n?\b/, ["trizeps"]], [/bauch|core/, ["bauch"]], [/nacken|trapez/, ["trapez"]]];
  return [...new Set(WORTE.filter(([re]) => re.test(t)).flatMap(([, ids]) => ids))];
}

/** Gab es an diesem Tag Krafttraining, aus dem Protokoll oder dem Tag? */
export function kraftAmTag(store, tag) {
  const log = store.getSettings().trainingslog;
  return (Array.isArray(log) && log.some((e) => e.datum === tag))
    || (store.getDay(tag).trainings || []).some((t) => t.type === "strength");
}

/** Fragt daevo an diesem Tag nach Muskelkater: gestern Krafttraining, heute noch nicht beantwortet. */
export function katerFrageDran(store, tag) {
  return store.getSettings().katerGefragt !== tag && kraftAmTag(store, tagPlus(tag, -1));
}
