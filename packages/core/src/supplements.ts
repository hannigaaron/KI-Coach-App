/**
 * Supplements: was jemand nimmt, wie viel und wann, und was daevo vorschlägt,
 * wenn der Schlaf über Tage schlechter war als sonst.
 *
 * Gerechnet wird hier, nichts wird gespeichert. Die Vorschläge sind eine feste
 * Tabelle mit Quelle und Grenze, nie Text des Sprachmodells: eine Dosierung
 * aus dem Modell wäre eine Zahl über den Nutzer, die niemand geprüft hat.
 */

export interface Supplement {
  id: string;
  name: string;
  /** Wie viel, als Text: "200 mg", "3 g", "2 Kapseln". */
  dosis: string;
  /** Uhrzeit der Einnahme, HH:MM. */
  zeit: string;
  /** Soll daevo daran erinnern? */
  erinnern: boolean;
  notiz?: string;
}

export const SUPPLEMENT_MAX = 20;

const ZEIT = /^([01]?\d|2[0-3]):([0-5]\d)$/;

export function zeitNormal(t: unknown): string | null {
  const m = ZEIT.exec(String(t ?? "").trim());
  return m ? `${m[1]!.padStart(2, "0")}:${m[2]}` : null;
}

export function supplementsBereinigen(roh: unknown): Supplement[] {
  if (!Array.isArray(roh)) return [];
  const aus: Supplement[] = [];
  for (const x of roh) {
    if (!x || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    const name = String(o.name ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
    if (!name) continue;
    const zeit = zeitNormal(o.zeit);
    if (!zeit) continue;
    const notiz = String(o.notiz ?? "").trim().slice(0, 120);
    aus.push({
      id: String(o.id ?? `${name}-${zeit}`).slice(0, 40),
      name,
      dosis: String(o.dosis ?? "").replace(/\s+/g, " ").trim().slice(0, 30),
      zeit,
      erinnern: o.erinnern !== false,
      ...(notiz ? { notiz } : {}),
    });
    if (aus.length >= SUPPLEMENT_MAX) break;
  }
  return aus;
}

/** Gleicher Name und gleiche Uhrzeit ersetzt, sonst kommt es dazu. */
export function supplementSpeichern(liste: Supplement[], neu: Supplement): Supplement[] {
  const [s] = supplementsBereinigen([neu]);
  if (!s) return liste;
  const k = (x: Supplement) => `${x.name.toLowerCase()}|${x.zeit}`;
  const ohne = liste.filter((x) => x.id !== s.id && k(x) !== k(s));
  return [...ohne, s].slice(0, SUPPLEMENT_MAX);
}

export function supplementLoeschen(liste: Supplement[], id: string): Supplement[] {
  return liste.filter((x) => x.id !== id);
}

export interface SupplementGruppe { zeit: string; eintraege: Supplement[] }

/** Nach Uhrzeit gruppiert und sortiert: eine Mitteilung je Zeit, nicht je Kapsel. */
export function supplementsNachZeit(liste: Supplement[]): SupplementGruppe[] {
  const m = new Map<string, Supplement[]>();
  for (const s of liste) m.set(s.zeit, [...(m.get(s.zeit) ?? []), s]);
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([zeit, eintraege]) => ({ zeit, eintraege }));
}

export function supplementText(s: Supplement): string {
  return s.dosis ? `${s.name} ${s.dosis}` : s.name;
}

export function gruppeText(g: SupplementGruppe): string {
  return g.eintraege.map(supplementText).join(", ");
}

/**
 * Liest Supplements aus einem Text, wie man sie tippt: "Magnesium 200 mg um
 * 21:30, Kreatin 5 g um 8 Uhr". Ohne Uhrzeit gilt `standardZeit`. Was nicht
 * zu lesen ist, fällt weg, statt geraten zu werden: eine Zeile ohne Namen ist
 * keine Zeile.
 */
export function supplementsAusText(text: unknown, { erinnern = true, standardZeit = "21:30", id = (i: number) => `s${Date.now().toString(36)}${i}` } = {}): Supplement[] {
  const stuecke = String(text ?? "").split(/\n|;|,\s*(?=[A-Za-zÄÖÜäöü])/).map((t) => t.trim()).filter(Boolean);
  const aus: Supplement[] = [];
  stuecke.forEach((roh, i) => {
    let rest = roh;
    let zeit: string | null = null;
    const hhmm = /\b(?:(\d{1,2}):(\d{2})|um\s+(\d{1,2})\.(\d{2}))\s*(?:uhr)?\b/i.exec(rest);
    const voll = /\bum\s+(\d{1,2})\s*uhr\b/i.exec(rest) ?? /\b(\d{1,2})\s*uhr\b/i.exec(rest);
    // Ein Punkt allein ist ein Dezimalpunkt ("0.25 g"), eine Uhrzeit nur nach "um".
    const hhmmZeit = hhmm ? zeitNormal(`${hhmm[1] ?? hhmm[3]}:${hhmm[2] ?? hhmm[4]}`) : null;
    if (hhmm && hhmmZeit) { zeit = hhmmZeit; rest = rest.replace(hhmm[0], " "); }
    else if (voll && Number(voll[1]) <= 23) { zeit = zeitNormal(`${voll[1]}:00`); rest = rest.replace(voll[0], " "); }
    let dosis = "";
    const d = /(\d+(?:[.,]\d+)?)\s*(mg|g|µg|mcg|ie|i\.e\.|ml|tropfen|kapseln?|tabletten?|tabs?|stück|x)\b/i.exec(rest);
    if (d) { const zahlText = /^\d{1,3}\.\d{3}$/.test(d[1]!) ? d[1]!.replace(".", "") : d[1]!; dosis = `${zahlText} ${/^i\.?e\.?$/i.test(d[2]!) ? "IE" : d[2]!.toLowerCase() === "mcg" ? "µg" : d[2]!.toLowerCase().replace(/^tabs?$/, "Tabletten")}`.replace(/(\d)\.(\d)/, "$1,$2"); rest = rest.replace(d[0], " "); }
    const name = rest.replace(/\b(um|uhr|je|pro|täglich|taeglich)\b/gi, " ").replace(/[()]/g, " ").replace(/\s+/g, " ").trim();
    if (!name || /^\d/.test(name)) return;
    aus.push({ id: id(i), name: name.slice(0, 40), dosis, zeit: zeit ?? standardZeit, erinnern });
  });
  return supplementsBereinigen(aus);
}

/* ---------- Vorschläge ---------- */

export interface SupplementVorschlag {
  id: string;
  name: string;
  /** Die Dosis als Text. */
  dosis: string;
  /** Wann, als Satz. */
  wann: string;
  /** Vorgeschlagene Uhrzeit relativ zur Schlafenszeit, in Minuten davor. */
  minutenVorSchlaf: number;
  warum: string;
  /** Wie belastbar das ist. Ehrlich, auch wenn es schwach ist. */
  belege: string;
  grenze: string;
  quelle: string;
}

/**
 * Eine kleine, bewusst enge Tabelle. Aufgenommen ist nur, was eine
 * Dosis mit Quelle hat und keine Verschreibungspflicht berührt. Melatonin und
 * pflanzliche Extrakte fehlen mit Absicht: die rechtliche Lage und die
 * Sicherheit hängen an Produkt und Dosis, und das kann die App nicht prüfen.
 */
export const SCHLAF_SUPPLEMENTS: SupplementVorschlag[] = [
  {
    id: "magnesium", name: "Magnesium", dosis: "200 mg elementares Magnesium", wann: "abends, ein bis zwei Stunden vor dem Schlafen", minutenVorSchlaf: 90,
    warum: "Kann den Schlaf etwas verbessern, vor allem bei niedriger Zufuhr über das Essen.",
    belege: "Schwach: kleine Studien, in einer Übersicht von Mah und Pitre 2021 mit niedriger Qualität der Belege.",
    grenze: "Aus Nahrungsergänzung gelten höchstens 250 mg am Tag als vertretbar (EFSA 2006). Mehr kann Durchfall machen. Bei Nierenerkrankung vorher fragen.",
    quelle: "EFSA 2006, Mah und Pitre 2021 (BMC Complement Med Ther)",
  },
  {
    id: "glycin", name: "Glycin", dosis: "3 g", wann: "etwa eine Stunde vor dem Schlafen", minutenVorSchlaf: 60,
    warum: "In kleinen Studien schliefen Menschen damit subjektiv besser und fühlten sich am Tag wacher.",
    belege: "Schwach bis mäßig: wenige kleine Studien, zum Beispiel Bannai und andere 2012.",
    grenze: "Als Aminosäure gut verträglich. Bei Einnahme von Medikamenten, die auf das Zentralnervensystem wirken, vorher fragen.",
    quelle: "Bannai und andere 2012 (Sleep and Biological Rhythms)",
  },
  {
    id: "theanin", name: "L-Theanin", dosis: "200 mg", wann: "ein bis zwei Stunden vor dem Schlafen", minutenVorSchlaf: 90,
    warum: "Kann die Ruhe am Abend erhöhen. In einer Studie mit gesunden Erwachsenen verbesserte es nach vier Wochen den Schlaf leicht.",
    belege: "Schwach bis mäßig: eine Studie mit 200 mg über vier Wochen (Hidese und andere 2019).",
    grenze: "Bei Blutdruckmitteln und Beruhigungsmitteln vorher fragen.",
    quelle: "Hidese und andere 2019 (Nutrients)",
  },
];

/* ---------- Schlaf: Ursachen suchen ---------- */

export interface UrsachenNacht {
  tag: string;
  /** Schlechter als der eigene Schnitt, siehe `schlechteNacht`. */
  schlecht: boolean;
  /** Einschlafzeit in Minuten nach 18 Uhr (damit 00:30 größer ist als 23:30). Null, wenn unbekannt. */
  einschlafMin: number | null;
  /** Letzte Mahlzeit am Abend vorher, Minuten nach 18 Uhr. */
  letztesEssenMin: number | null;
  /** Ende eines Trainings am Abend, Minuten nach 18 Uhr. */
  trainingEndeMin: number | null;
  /** Stress des Tages, 1 bis 10. */
  stress: number | null;
}

/** Eine Nacht gilt als schlecht, wenn sie 45 Minuten oder 10 Prozent unter dem eigenen Schnitt der Nächte davor liegt. */
export function schlechteNacht(schlafMin: number | null | undefined, schnittMin: number | null | undefined): boolean {
  if (!(schlafMin! > 0) || !(schnittMin! > 0)) return false;
  return schnittMin! - schlafMin! >= Math.max(45, schnittMin! * 0.1);
}

export interface SchlafUrsache {
  id: "spaetEinschlafen" | "spaetEssen" | "spaetTraining" | "stress";
  /** Anteil der schlechten Nächte mit diesem Befund. */
  schlecht: { n: number; von: number };
  /** Anteil der übrigen Nächte mit diesem Befund. */
  sonst: { n: number; von: number };
  text: string;
}

export interface SchlafUrsachen {
  /** Wie viele schlechte Nächte hintereinander bis zur letzten Nacht. */
  folge: number;
  nachts: number;
  ursachen: SchlafUrsache[];
  /** Was daevo nicht sehen kann und deshalb fragt. */
  fragen: string[];
  vorschlaege: SupplementVorschlag[];
  routine: string[];
}

const MIN_FOLGE = 2;
const MIN_NAECHTE = 9;

const mittel = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/**
 * Sucht, was an schlechten Nächten anders war als an den übrigen, aus
 * Daten, die daevo hat: wann eingeschlafen wurde, wann zuletzt gegessen, ob
 * abends trainiert wurde, wie der Stress war. Es braucht mindestens zwei
 * schlechte Nächte in Folge und neun Nächte insgesamt (sieben davor als Maßstab). Ein Befund zählt nur,
 * wenn er an mindestens zwei schlechten Nächten steht und mehr als doppelt
 * so oft wie an den übrigen: sonst wäre es Zufall mit einer Erklärung.
 * Koffein und Alkohol kennt daevo nicht, sie stehen als Fragen da.
 */
export function schlafUrsachen(naechte: UrsachenNacht[], _opt: Record<string, unknown> = {}): SchlafUrsachen | null {
  const n = [...naechte].sort((a, b) => a.tag.localeCompare(b.tag));
  if (n.length < MIN_NAECHTE) return null;
  let folge = 0;
  // Nächte ohne Daten liegen dazwischen: zwei schlechte Zeilen mit einer Lücke
  // dazwischen sind keine zwei Nächte in Folge.
  const tageZwischen = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);
  for (let i = n.length - 1; i >= 0 && n[i]!.schlecht; i--) {
    if (i < n.length - 1 && tageZwischen(n[i]!.tag, n[i + 1]!.tag) !== 1) break;
    folge++;
  }
  if (folge < MIN_FOLGE) return null;

  const schlecht = n.filter((x) => x.schlecht);
  const gut = n.filter((x) => !x.schlecht);
  const gutZeiten = gut.map((x) => x.einschlafMin).filter((x): x is number => x !== null);
  const einschlafSchnitt = gutZeiten.length ? mittel(gutZeiten) : null;
  const befunde: Array<[SchlafUrsache["id"], (x: UrsachenNacht) => boolean | null, string]> = [
    ["spaetEinschlafen", (x) => (x.einschlafMin === null || einschlafSchnitt === null ? null : x.einschlafMin >= einschlafSchnitt + 45), "Du bist später eingeschlafen als sonst, mindestens 45 Minuten."],
    ["spaetEssen", (x) => (x.letztesEssenMin === null ? null : x.letztesEssenMin >= 3 * 60 + 30), "Die letzte Mahlzeit lag nach 21:30."],
    ["spaetTraining", (x) => (x.trainingEndeMin === null ? null : x.trainingEndeMin >= 3 * 60), "Das Training endete nach 21:00."],
    ["stress", (x) => (x.stress === null ? null : x.stress >= 7), "Der Stress am Tag lag bei 7 oder höher."],
  ];
  const ursachen: SchlafUrsache[] = [];
  for (const [id, test, text] of befunde) {
    const s = schlecht.map(test).filter((v): v is boolean => v !== null);
    const g = gut.map(test).filter((v): v is boolean => v !== null);
    if (s.length < 2 || g.length < 3) continue;
    const sN = s.filter(Boolean).length, gN = g.filter(Boolean).length;
    if (sN < 2) continue;
    const rateS = sN / s.length, rateG = gN / g.length;
    if (rateS > 2 * Math.max(rateG, 0.05)) {
      ursachen.push({ id, schlecht: { n: sN, von: s.length }, sonst: { n: gN, von: g.length }, text });
    }
  }
  ursachen.sort((a, b) => b.schlecht.n / b.schlecht.von - a.schlecht.n / a.schlecht.von);

  const routine: string[] = [];
  const hat = (id: SchlafUrsache["id"]) => ursachen.some((u) => u.id === id);
  if (hat("spaetEssen")) routine.push("Zieh das Abendessen vor, auf spätestens zwei bis drei Stunden vor dem Schlafen, und halte den Snack danach klein.");
  if (hat("spaetTraining")) routine.push("Leg das Training früher oder mach abends nur eine leichte Einheit und dehne danach zehn Minuten.");
  if (hat("spaetEinschlafen")) routine.push("Setz eine feste Zeit, ab der das Handy weg ist, und halte sie an fünf Abenden.");
  if (hat("stress")) routine.push("Schreib abends zehn Minuten auf, was offen ist, damit es nicht im Kopf weiterläuft.");

  const fragen = [
    "Wie spät hast du zuletzt Kaffee, Cola oder Energy getrunken?",
    "Hast du an diesen Abenden Alkohol getrunken?",
    "Gab es Lärm, Wärme im Zimmer oder Licht, das neu ist?",
  ];
  return { folge, nachts: n.length, ursachen, fragen, vorschlaege: SCHLAF_SUPPLEMENTS, routine };
}

/** Die Uhrzeit eines Vorschlags: Minuten vor der Schlafenszeit, auf fünf Minuten gerundet. */
export function vorschlagZeit(v: SupplementVorschlag, schlafenszeit: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(schlafenszeit);
  if (!m) return "21:30";
  const gesamt = (Number(m[1]) * 60 + Number(m[2]) - v.minutenVorSchlaf + 1440) % 1440;
  const r = Math.round(gesamt / 5) * 5 % 1440;
  return `${String(Math.floor(r / 60)).padStart(2, "0")}:${String(r % 60).padStart(2, "0")}`;
}
