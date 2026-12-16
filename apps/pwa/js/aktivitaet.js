/**
 * Eine Aktivität von Hand eintragen: Art oder Name, Dauer, dazu freiwillig
 * verbrannte Kalorien, Schritte, Distanz und eine Notiz.
 *
 * Kein `document`, kein `window`: das Modul läuft auch in den Tests.
 *
 * Kalorien trägt nur der Nutzer ein. Aus Name und Dauer ließe sich ein Wert
 * schätzen, aber eine geschätzte Zahl stünde danach wie eine gemessene im
 * Tag, und die App rechnet mit gemessener Bewegung.
 */

export const ARTEN = [
  { id: "strength", label: "Kraft" },
  { id: "cardio", label: "Ausdauer" },
  { id: "team_sport", label: "Mannschaftssport" },
  { id: "mobility", label: "Mobilität" },
];

/** Namen, die man tippt, und die Art, zu der sie gehören. Nur Zuordnung, keine Werte. */
export const AKTIVITAETEN = {
  volleyball: "team_sport", fussball: "team_sport", basketball: "team_sport", handball: "team_sport",
  tennis: "team_sport", badminton: "team_sport", tischtennis: "team_sport",
  laufen: "cardio", joggen: "cardio", radfahren: "cardio", schwimmen: "cardio", wandern: "cardio",
  spazieren: "cardio", rudern: "cardio", crosstrainer: "cardio", seilspringen: "cardio", tanzen: "cardio",
  krafttraining: "strength", klettern: "strength", calisthenics: "strength", zirkeltraining: "strength",
  yoga: "mobility", pilates: "mobility", dehnen: "mobility", mobility: "mobility", stretching: "mobility",
};

const norm = (t) => String(t ?? "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/\s+/g, " ").trim();

/** Die Art zu einem getippten Namen, oder null, wenn der Name nicht bekannt ist. */
export function artZuName(name) {
  const k = norm(name);
  if (!k) return null;
  if (Object.hasOwn(AKTIVITAETEN, k)) return AKTIVITAETEN[k];
  const treffer = Object.keys(AKTIVITAETEN).find((n) => k.startsWith(n));
  return treffer ? AKTIVITAETEN[treffer] : null;
}

/** Namen für die Auswahl, nach Anfang des Getippten. */
export function aktivitaetVorschlaege(begriff, anzahl = 6) {
  const k = norm(begriff);
  const namen = Object.keys(AKTIVITAETEN).map((n) => (n === "fussball" ? "fußball" : n)[0].toUpperCase() + (n === "fussball" ? "fußball" : n).slice(1));
  const liste = namen.map((n) => ({ n, k: norm(n) }));
  const sicher = (k ? liste.filter((x) => x.k.startsWith(k)) : liste);
  return sicher.slice(0, anzahl).map((x) => x.n);
}

const zahl = (v) => {
  const t = String(v ?? "").trim().replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
};

/**
 * Prüft die Eingabe und baut den Eintrag. Gibt `{ fehler }` oder `{ training }`.
 * Grenzen verhindern Tippfehler, nicht Leistung: 24 Stunden, 5000 kcal,
 * 100000 Schritte, 500 km.
 */
export function aktivitaetBauen(eingabe, { id, jetzt = "12:00" } = {}) {
  const name = String(eingabe?.name ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
  const art = ARTEN.some((a) => a.id === eingabe?.art) ? eingabe.art : (artZuName(name) ?? null);
  if (!art) return { fehler: "Wähle eine Art oder tipp einen Namen wie Volleyball oder Laufen." };
  const minuten = zahl(eingabe?.minuten);
  if (minuten === null || Number.isNaN(minuten) || minuten <= 0) return { fehler: "Die Dauer in Minuten fehlt." };
  if (minuten > 1440) return { fehler: "Mehr als 24 Stunden geht nicht an einem Tag." };
  const grenzen = [
    ["kcal", "Die verbrannten Kalorien", 5000],
    ["schritte", "Die Schritte", 100000],
    ["km", "Die Distanz", 500],
  ];
  const werte = {};
  for (const [feld, wort, max] of grenzen) {
    const w = zahl(eingabe?.[feld]);
    if (w === null) continue;
    if (Number.isNaN(w) || w < 0) return { fehler: `${wort} sind keine gültige Zahl.` };
    if (w > max) return { fehler: `${wort} liegen über ${max.toLocaleString("de-DE")}. Prüf die Zahl.` };
    werte[feld] = w;
  }
  const at = /^\d{2}:\d{2}$/.test(eingabe?.at ?? "") ? eingabe.at : jetzt;
  const notiz = String(eingabe?.notiz ?? "").trim().slice(0, 300);
  return {
    training: {
      id,
      type: art,
      minutes: Math.round(minuten),
      at,
      ...(name ? { name } : {}),
      ...(notiz ? { note: notiz } : {}),
      ...(werte.kcal ? { kcal: Math.round(werte.kcal) } : {}),
      ...(werte.schritte ? { steps: Math.round(werte.schritte) } : {}),
      ...(werte.km ? { distanceKm: Math.round(werte.km * 100) / 100 } : {}),
      source: "hand",
    },
  };
}
