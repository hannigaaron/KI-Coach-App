/**
 * Die Einheit, die der Coach für einen bestimmten Tag gerechnet hat.
 *
 * Für heute steht sie in `settings.heuteTraining`. Sagt jemand am Abend
 * "morgen um 14 Uhr Pull", gehört die Einheit dem nächsten Tag und darf
 * die von heute nicht überschreiben. Sie liegt dann nur im Verlauf, mit
 * `geplant` und der Uhrzeit, und wird an ihrem Tag hier gefunden.
 *
 * Kein `document`, kein `window`: läuft auch in den Tests.
 */
export function bestellteEinheit(settings, tag) {
  const s = settings || {};
  if (s.heuteTraining?.tag === tag && s.heuteTraining.einheit) return s.heuteTraining;
  const verlauf = Array.isArray(s.heuteVerlauf) ? s.heuteVerlauf : [];
  return [...verlauf].reverse().find((v) => v.tag === tag && v.geplant && v.einheit) ?? null;
}

/**
 * Ob diese Woche der Kurzplan gilt. Gesetzt unter Trainingsplan mit "Diese
 * Woche nutzen", gilt bis Sonntag und fällt danach von selbst weg: wer es
 * vergisst zurückzustellen, soll nicht wochenlang kurz trainieren.
 */
export function kurzwocheAktiv(settings, heute) {
  const w = settings?.planWoche;
  return Boolean(w?.art === "kurz" && w.bis && String(heute) <= String(w.bis) && settings?.planKurz?.einheiten?.length);
}

/** Der Plan, der diese Woche gilt: der Kurzplan in einer stressigen Woche, sonst der normale. */
export function aktiverPlan(settings, heute) {
  return kurzwocheAktiv(settings, heute) ? settings.planKurz : settings?.plan ?? null;
}

/**
 * Welche Einheit als Nächstes dran ist: die nach der zuletzt trainierten
 * Einheit dieses Plans, über den Titel im Protokoll. Der Wochentag sagt bei
 * wechselnden Arbeitszeiten nichts. Ohne Training aus dem Plan die erste.
 */
export function naechsteEinheit(plan, log) {
  const titel = (plan?.einheiten || []).map((e) => e.titel);
  if (!titel.length) return 0;
  const letzte = [...(Array.isArray(log) ? log : [])]
    .filter((e) => titel.includes(e.einheit))
    .sort((a, b) => String(a.datum).localeCompare(String(b.datum)))
    .pop();
  return letzte ? (titel.indexOf(letzte.einheit) + 1) % titel.length : 0;
}

const tagPlus = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const wochentagVon = (iso) => new Date(`${iso}T12:00:00Z`).getUTCDay();

/**
 * Was unter Mein Plan an einem einzelnen Tag verlegt wurde, `tagAenderung` in
 * den Einstellungen, geschrieben von `tag-aenderung.js`: `planEinheit` liegt
 * auf diesem Tag, `planWeg` heisst, seine eigene Einheit ist woanders.
 */
const verlegtAm = (settings, tag) => settings?.tagAenderung?.[tag] ?? {};
/** Erst im gültigen Plan, dann in beiden: eine kurze Einheit darf auch in der Woche nach der stressigen liegen. */
const festeEinheit = (settings, plan, tag) => {
  const titel = verlegtAm(settings, tag).planEinheit;
  if (!titel) return null;
  return [plan, settings?.plan, settings?.planKurz].flatMap((p) => p?.einheiten ?? []).find((e) => e.titel === titel) ?? null;
};

/** Ist das Krafttraining dieses Tages verschoben, entfernt oder gestrichen? */
function planLeerAm(settings, profile, tag) {
  const ae = verlegtAm(settings, tag);
  if (ae.trainingWeg) {
    // Gestrichen wird die Haupteinheit. Steht dort nur Volleyball, war das gemeint.
    const amTag = (profile?.sessions || []).filter((s) => s.weekday === wochentagVon(tag));
    if (ae.planEinheit || !amTag.length || amTag.some((s) => s.type === "strength")) return true;
  }
  return Boolean(ae.planWeg) && !ae.planEinheit;
}

/**
 * Die Einheit des gültigen Plans für einen Tag, für Morgen Check-in,
 * Briefing und Coach. Dieselbe Reihenfolge wie "Als Nächstes" unter Mein
 * Plan: vorher zählten diese Stellen die Krafttage der Woche ab Montag,
 * und nach einer verschobenen Einheit nannte das Briefing eine andere als
 * der Plan. Heute ist die Einheit nach dem letzten Training vor heute. Für
 * spätere Tage rückt sie je Krafttag dazwischen eins weiter. Wer heute schon
 * trainiert hat, dessen Training steht bereits im Protokoll.
 *
 * Eine verschobene Einheit liegt fest auf ihrem neuen Tag, und die Reihe
 * überspringt sie einmal. Sonst stünde Ganzkörper A am Freitag und am
 * Samstag, wenn jemand sie von Mittwoch auf Samstag legt.
 */
export function planEinheitFuer(settings, profile, tag, heute) {
  const plan = aktiverPlan(settings, tag);
  if (!plan?.einheiten?.length) return null;
  if (planLeerAm(settings, profile, tag)) return null;
  const fest = festeEinheit(settings, plan, tag);
  if (fest) return fest;
  // Hat der Nutzer Wochentage für die Einheiten gewählt, gilt genau das.
  if (hatWochentage(plan)) return einheitAmTag(plan, tag);
  const log = Array.isArray(settings?.trainingslog) ? settings.trainingslog : [];
  const n = plan.einheiten.length;
  if (tag < heute) return plan.einheiten[naechsteEinheit(plan, log.filter((e) => e.datum < tag))] ?? null;
  const titel = plan.einheiten.map((e) => e.titel);
  const heuteGemacht = tag > heute && log.some((e) => e.datum === heute && titel.includes(e.einheit));
  const start = heuteGemacht ? tagPlus(heute, 1) : heute;
  const verschoben = new Set(Object.entries(settings?.tagAenderung ?? {})
    .filter(([t, ae]) => t >= start && ae.planEinheit && ae.planVon && !planLeerAm(settings, profile, t)).map(([, ae]) => ae.planEinheit));
  let pos = naechsteEinheit(plan, log.filter((e) => (tag > heute ? e.datum <= heute : e.datum < tag)));
  const naechsteFreie = () => {
    for (let i = 0; i < n && verschoben.delete(titel[pos]); i++) pos = (pos + 1) % n;
    return pos;
  };
  for (let d = start; d < tag; d = tagPlus(d, 1)) {
    if (!kraftAmPlantag(settings, profile, plan, d) || festeEinheit(settings, plan, d)) continue;
    pos = (naechsteFreie() + 1) % n;
  }
  return plan.einheiten[naechsteFreie()] ?? null;
}

function kraftAmPlantag(settings, profile, plan, tag) {
  if (planLeerAm(settings, profile, tag)) return false;
  return Boolean(festeEinheit(settings, plan, tag))
    || (profile?.sessions || []).some((s) => s.type === "strength" && s.weekday === wochentagVon(tag));
}

/**
 * Was unter Mein Plan an einem Tag als geplant steht, sonst null. Anders als
 * `planEinheitFuer` nur an Tagen, die wirklich Trainingstage sind: über die
 * Wochentage der Einheiten, über eine Verschiebung oder einen Krafttag im Profil.
 */
export function geplantAm(settings, profile, tag, heute) {
  const plan = aktiverPlan(settings, tag);
  if (!plan?.einheiten?.length) return null;
  return hatWochentage(plan) || kraftAmPlantag(settings, profile, plan, tag) ? planEinheitFuer(settings, profile, tag, heute) : null;
}

/** Wochentag eines ISO Datums, 0 = Sonntag wie im Profil. */
export const wochentagIso = (iso) => new Date(`${iso}T12:00:00Z`).getUTCDay();

/** Hat mindestens eine Einheit des Plans feste Wochentage (`tage`)? */
export function hatWochentage(plan) {
  return Boolean(plan?.einheiten?.some((e) => Array.isArray(e.tage) && e.tage.length));
}

/** Die Einheit, die der Nutzer auf den Wochentag dieses Tages gelegt hat, sonst null. */
export function einheitAmTag(plan, tag) {
  const wt = wochentagIso(tag);
  return plan?.einheiten?.find((e) => Array.isArray(e.tage) && e.tage.includes(wt)) ?? null;
}
