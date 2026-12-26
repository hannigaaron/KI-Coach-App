/**
 * Was eine Aktivität ungefähr verbrennt, aus Name, Dauer, Gewicht und Intensität.
 *
 * Quelle der MET Werte: 2024 Adult Compendium of Physical Activities,
 * Herrmann SD et al., J Sport Health Sci 2024;13(1):6-12, Tabellen auf
 * pacompendium.com, abgerufen im Dezember 2026. Die Codes stehen je Eintrag
 * dabei, damit sich jede Zahl nachschlagen lässt. Welche drei Codes zu Locker,
 * Normal und Intensiv gehören, ist eine Zuordnung von daevo.
 *
 * Ein MET sind rund 1 kcal je kg Körpergewicht und Stunde, der Verbrauch in
 * Ruhe. Gerechnet wird (MET - 1): das sind die aktiven Kalorien, dieselbe
 * Grösse, die Apple Health und die Uhr zeigen. Der Ruheanteil steckt schon im
 * Grundumsatz und stünde sonst doppelt da.
 *
 * Es bleibt eine Schätzung. Alter, Trainingsstand und Pausen kennt sie nicht.
 */
export type AktivitaetsArt = "strength" | "cardio" | "team_sport" | "mobility";
export type Intensitaet = "locker" | "normal" | "intensiv";
export const INTENSITAETEN: Array<{ id: Intensitaet; label: string }> = [
  { id: "locker", label: "Locker" }, { id: "normal", label: "Normal" }, { id: "intensiv", label: "Intensiv" },
];

export interface AktivitaetsWert {
  name: string;
  art: AktivitaetsArt;
  /** MET für locker, normal, intensiv. */
  met: [number, number, number];
  /** Codes im Compendium, in derselben Reihenfolge. */
  codes: [string, string, string];
  alias?: string[];
  /** Mit Distanz zählt das Tempo statt der Intensität. */
  tempo?: "laufen" | "gehen" | "rad";
}

export const AKTIVITAETSWERTE: AktivitaetsWert[] = [
  { name: "Volleyball", art: "team_sport", met: [3, 4, 6], codes: ["15720", "15710", "15711"] },
  { name: "Beachvolleyball", art: "team_sport", met: [4, 8, 8], codes: ["15710", "15725", "15725"], alias: ["beach volleyball"] },
  { name: "Fußball", art: "team_sport", met: [3.5, 7, 9.5], codes: ["15615", "15610", "15605"], alias: ["kicken"] },
  { name: "Basketball", art: "team_sport", met: [5, 7.5, 8], codes: ["15070", "15055", "15040"] },
  { name: "Handball", art: "team_sport", met: [8, 8, 12], codes: ["15330", "15330", "15320"] },
  { name: "Hockey", art: "team_sport", met: [7.8, 7.8, 10], codes: ["15350", "15350", "15362"] },
  { name: "Tennis", art: "team_sport", met: [5, 6.8, 8], codes: ["15695", "15675", "15676"], alias: ["padel"] },
  { name: "Tischtennis", art: "team_sport", met: [4, 4, 4], codes: ["15660", "15660", "15660"] },
  { name: "Badminton", art: "team_sport", met: [5.5, 7, 9], codes: ["15030", "15020", "15025"], alias: ["federball"] },
  { name: "Squash", art: "team_sport", met: [7.3, 7.3, 12], codes: ["15652", "15652", "15650"] },
  { name: "Laufen", art: "cardio", met: [6, 7.5, 9.3], codes: ["12010", "12020", "12050"], alias: ["joggen", "jogging", "laufband"], tempo: "laufen" },
  { name: "Spazieren", art: "cardio", met: [2.8, 3.5, 4.8], codes: ["17152", "17160", "17200"], alias: ["spaziergang", "gehen", "walken"], tempo: "gehen" },
  { name: "Wandern", art: "cardio", met: [3.8, 5.3, 7.8], codes: ["17081", "17082", "17012"], alias: ["wanderung"] },
  { name: "Radfahren", art: "cardio", met: [4, 7, 10], codes: ["01010", "01014", "01040"], alias: ["fahrrad", "rennrad", "mountainbike"], tempo: "rad" },
  { name: "Ergometer", art: "cardio", met: [4, 6.8, 9], codes: ["01214", "01200", "01270"], alias: ["spinning", "heimtrainer"] },
  { name: "Schwimmen", art: "cardio", met: [5.8, 6, 9.8], codes: ["18240", "18310", "18230"] },
  { name: "Rudern", art: "cardio", met: [5, 7.3, 11], codes: ["02071", "02070", "02073"], alias: ["rudergeraet"] },
  { name: "Crosstrainer", art: "cardio", met: [5, 5, 9], codes: ["02048", "02048", "02049"], alias: ["ellipsentrainer"] },
  { name: "Stairmaster", art: "cardio", met: [4.5, 6.8, 9.3], codes: ["17133", "17131", "02065"], alias: ["treppensteigen", "treppen"] },
  { name: "Seilspringen", art: "cardio", met: [8.3, 11.8, 12.3], codes: ["15552", "15551", "15550"] },
  { name: "HIIT", art: "cardio", met: [7, 7, 11], codes: ["02210", "02210", "02214"], alias: ["tabata", "intervalltraining"] },
  { name: "Tanzen", art: "cardio", met: [3, 5.5, 9.8], codes: ["03040", "03030", "03031"], alias: ["zumba"] },
  { name: "Boxen", art: "cardio", met: [5.8, 7.8, 12.3], codes: ["15110", "15120", "15100"], alias: ["kickboxen"] },
  { name: "Kampfsport", art: "cardio", met: [5.3, 10.3, 11.3], codes: ["15425", "15430", "15433"], alias: ["judo", "karate", "taekwondo", "jiu jitsu", "bjj"] },
  { name: "Inlineskaten", art: "cardio", met: [7, 7.5, 9.8], codes: ["15590", "15591", "15592"], alias: ["inliner", "rollschuh"] },
  { name: "Eislaufen", art: "cardio", met: [5.5, 7, 9], codes: ["19020", "19030", "19040"], alias: ["schlittschuh"] },
  { name: "Skifahren", art: "cardio", met: [4.3, 6.3, 8], codes: ["19150", "19160", "19170"], alias: ["snowboard"] },
  { name: "Langlauf", art: "cardio", met: [6.8, 8.5, 11.3], codes: ["19080", "19090", "19100"] },
  { name: "Reiten", art: "cardio", met: [3.8, 5.5, 7.3], codes: ["15400", "15370", "15395"] },
  { name: "Golf", art: "cardio", met: [3.5, 4.5, 4.5], codes: ["15290", "15255", "15255"] },
  { name: "Krafttraining", art: "strength", met: [3, 3.5, 6], codes: ["02056", "02054", "02050"], alias: ["gym", "fitnessstudio", "gewichte"] },
  { name: "Calisthenics", art: "strength", met: [2.8, 3.8, 7.5], codes: ["02024", "02022", "02020"] },
  { name: "Zirkeltraining", art: "strength", met: [3.5, 5, 7.5], codes: ["02034", "02035", "02040"], alias: ["circuit"] },
  { name: "Klettern", art: "strength", met: [5.8, 7.3, 8.8], codes: ["15537", "15535", "15534"], alias: ["bouldern"] },
  { name: "Yoga", art: "mobility", met: [2, 2.3, 4], codes: ["02170", "02175", "02160"] },
  { name: "Pilates", art: "mobility", met: [1.8, 2.8, 2.8], codes: ["02103", "02105", "02105"] },
  { name: "Dehnen", art: "mobility", met: [2.3, 2.3, 2.3], codes: ["02101", "02101", "02101"], alias: ["stretching", "mobility", "stretchen"] },
];

/** Ohne bekannten Namen: ein mittlerer Wert je Art, grob, und so wird er auch benannt. */
const JE_ART: Record<AktivitaetsArt, [number, number, number]> = {
  strength: [3, 3.5, 6], cardio: [5, 7, 9], team_sport: [4, 7, 8], mobility: [1.8, 2.3, 4],
};

/** Tempo in km/h ab dem Wert und MET dazu, Compendium in mph, umgerechnet. */
const TEMPO: Record<"laufen" | "gehen" | "rad", Array<[number, number]>> = {
  laufen: [[6.4, 6.5], [6.9, 7.8], [8, 8.5], [8.8, 9], [9.6, 9.3], [10.7, 10.5], [11.2, 11], [12, 11.8], [12.8, 12], [13.8, 12.5], [14.4, 13], [14.9, 14.8], [17.7, 16.8]],
  gehen: [[1.6, 2.3], [3.2, 2.8], [4, 3], [4.5, 3.8], [5.6, 4.8], [6.4, 5.5], [7.2, 7], [8, 8.5]],
  rad: [[7, 3.5], [14, 5.8], [16, 6.8], [19.3, 8], [22.5, 10], [25.7, 12], [32, 16.8]],
};

const norm = (t: string) => t.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/\s+/g, " ").trim();
const SCHLUESSEL = AKTIVITAETSWERTE.flatMap((w) => [w.name, ...(w.alias ?? [])].map((k) => ({ k: norm(k), w })))
  // Der längste Name zuerst, sonst wäre Beachvolleyball Volleyball und Tischtennis Tennis.
  .sort((a, b) => b.k.length - a.k.length);

/** Der Eintrag zu einem getippten Namen. "Volleyball Training" und "Hallenvolleyball" sind Volleyball. */
export function aktivitaetFinden(name: string): AktivitaetsWert | null {
  const n = norm(String(name ?? ""));
  if (!n) return null;
  return (SCHLUESSEL.find((s) => s.k === n)
    ?? SCHLUESSEL.find((s) => n.split(/[\s,.-]+/).some((wort) => wort === s.k) || n.startsWith(`${s.k} `))
    ?? SCHLUESSEL.find((s) => s.k.length >= 6 && n.includes(s.k)))?.w ?? null;
}

export interface VerbrauchSchaetzung {
  kcal: number;
  met: number;
  /** Der erkannte Name, null bei einer Schätzung nur nach der Art. */
  name: string | null;
  /** Das Tempo aus Distanz und Dauer hat entschieden, nicht die Intensität. */
  ausTempo: boolean;
}

/** Null, wenn Dauer, Gewicht oder Name und Art fehlen. */
export function verbrauchSchaetzen(p: {
  name?: string; art?: AktivitaetsArt | null; minuten: number; gewichtKg: number; intensitaet?: Intensitaet; km?: number | null;
}): VerbrauchSchaetzung | null {
  if (!(p.minuten > 0) || p.minuten > 1440 || !(p.gewichtKg >= 30 && p.gewichtKg <= 300)) return null;
  const w = aktivitaetFinden(p.name ?? "");
  const werte = w?.met ?? (p.art ? JE_ART[p.art] : null);
  if (!werte) return null;
  let met = werte[Math.max(0, INTENSITAETEN.findIndex((i) => i.id === (p.intensitaet ?? "normal")))]!;
  let ausTempo = false;
  if (w?.tempo && p.km && p.km > 0) {
    const kmh = p.km / (p.minuten / 60);
    const stufe = TEMPO[w.tempo].filter(([ab]) => kmh >= ab).pop();
    if (stufe) { met = stufe[1]; ausTempo = true; }
  }
  return { kcal: Math.round((met - 1) * p.gewichtKg * (p.minuten / 60)), met, name: w?.name ?? null, ausTempo };
}
