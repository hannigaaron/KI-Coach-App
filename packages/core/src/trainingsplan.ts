/**
 * Ein Übungsplan aus der Übungsdatenbank.
 *
 * Der Plan wird gerechnet und nicht von einem Modell geschrieben. Das hat zwei
 * Gründe. Er muss ohne Schlüssel funktionieren, und er muss nachprüfbar sein:
 * jede Zahl darin hängt an einer Regel, die hier steht und die jemand
 * widerlegen kann. Ein Plan aus einem Modell klingt überzeugend und ist bei
 * jeder Anfrage ein anderer.
 *
 * Was die Regeln tragen, und was nicht:
 *
 * - Jede Muskelgruppe wird mindestens zweimal pro Woche trainiert, sobald die
 *   Tage es zulassen. Quelle: Schoenfeld, Ogborn und Krieger, Sports Medicine
 *   2016, Meta-Analyse zur Trainingshäufigkeit. Bei Gleichstand der
 *   Wochensätze war zwei Mal pro Woche besser als ein Mal.
 * - Die Zahl der harten Sätze pro Muskelgruppe und Woche wird ausgewiesen, nicht
 *   erzwungen. Quelle: Schoenfeld, Ogborn und Krieger, Journal of Sports
 *   Sciences 2017, Meta-Analyse zum Volumen: im Mittel mehr Zuwachs ab etwa
 *   zehn Sätzen pro Woche. Einsteiger kommen mit weniger aus, und mit zwei
 *   kurzen Einheiten pro Woche liegt jeder Plan darunter. Das steht dann auch
 *   so im Ergebnis.
 * - Die Anstrengung wird über Wiederholungen in Reserve gesteuert, weil die App
 *   kein Gewicht vorschreiben kann, das sie nicht kennt. Quellen: Zourdos und
 *   andere 2016, Helms und andere 2016.
 * - Die Dauer ist eine Schätzung aus Sätzen, Pausen und Aufbau, keine Messung.
 *
 * Regeln der App, keine Studienergebnisse, und als solche benannt:
 *
 * - Bis 45 Minuten gibt es keine Isolation. Jede Einheit bewegt Knie, Hüfte,
 *   drückt, zieht und hat eine Rumpfübung. Seitheben in einer halben Stunde
 *   Ganzkörper heisst, dass dafür eine Grundbewegung fehlt. Passt die Zeit
 *   nicht, werden Sätze und Pausen gekürzt, nie eine Bewegung.
 * - Einsteiger bekommen für die Grundübungen geführte Geräte, wo es welche
 *   gibt. Die Bahn ist vorgegeben, und an der Brustpresse kann niemand die
 *   Kurzhanteln über dem Gesicht verlieren.
 * - Die schwerste Übung kommt zuerst. Wer müde in die Beinpresse geht, macht
 *   dort die Fehler.
 *
 * Beschwerden und Trainingsort filtern die Datenbank, bevor gewählt wird. Wer
 * Knieschmerzen angibt, bekommt keine Kniebeugen und Ausfallschritte, wer zu
 * Hause ohne Geräte trainiert, keine Maschinen. Welche Übung welches Gelenk
 * stark belastet, ist eine Regel dieser App aus der Trainingspraxis und keine
 * Diagnose, und der Plan sagt das. Eine echte Abklärung ersetzt er nicht.
 */

export type PlanNiveau = "beginner" | "intermediate" | "advanced";
export type PlanZiel = "muskel" | "kraft" | "fitness";
export type PlanTage = 1 | 2 | 3 | 4 | 5;

/** Die Felder der Übungsdatenbank, die der Plan braucht. */
export interface PlanUebung {
  id: string;
  name: string;
  pattern: string;
  gruppe: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment: string;
  level: PlanNiveau;
  mechanics: "compound" | "isolation" | "isometric";
  repRange: string;
  /** Der Plan setzt sie nie von selbst ein, wählen und tauschen lässt sie sich. */
  nurWahl?: boolean;
}

export interface PlanWunsch {
  tage: PlanTage;
  /** Länge einer Einheit in Minuten, inklusive fünf Minuten Aufwärmen. */
  minuten: number;
  niveau: PlanNiveau;
  ziel: PlanZiel;
  /** Halbes Volumen, mehr Reserve. Für die Entlastungswoche. */
  deload?: boolean;
  /** Höher zählen heißt andere Übungen bei gleichem Aufbau. */
  variante?: number;
  /** Wo trainiert wird. Ohne Angabe gilt das Studio. */
  ort?: PlanOrt;
  /** Stellen, an denen es wehtut. Übungen, die sie stark belasten, fallen weg. */
  beschwerden?: Beschwerde[];
  /** Übungen, die der Nutzer selbst nicht will oder bei denen es wehtut. */
  meiden?: string[];
  /** Muskelpartien, die zuerst kommen. Siehe `FOKUS_PLAETZE`. */
  fokus?: FokusGruppe[];
}

/**
 * Die Muskelpartien, nach denen jemand fragt. Po ist eine eigene Partie,
 * obwohl die Datenbank sie unter Beine führt: wer Po sagt, meint Hüftstrecken
 * und nicht Beinstrecker.
 */
export type FokusGruppe = "beine" | "po" | "brust" | "ruecken" | "schultern" | "arme" | "bizeps" | "trizeps" | "rumpf";

export const FOKUS_NAME: Record<FokusGruppe, string> = {
  beine: "Beine", po: "Po", brust: "Brust", ruecken: "Rücken", schultern: "Schultern", arme: "Arme",
  bizeps: "Bizeps", trizeps: "Trizeps", rumpf: "Core",
};

/**
 * Die Partien für ein einzelnes Training. Bizeps und Trizeps getrennt: Push
 * trifft den Trizeps, Pull den Bizeps, und "Arme" an einem Push Tag brachte
 * einen Curl zwischen die Drückübungen.
 */
export const PARTIEN: FokusGruppe[] = ["beine", "po", "brust", "ruecken", "schultern", "bizeps", "trizeps", "rumpf"];

/** Die Partien für den Fokus im Wochenplan. Dort bleibt Arme eine Wahl, wer Arme aufbauen will, meint beide. */
export const FOKUS_PARTIEN: FokusGruppe[] = ["beine", "po", "brust", "ruecken", "schultern", "arme", "rumpf"];

export type PlanOrt = "studio" | "zuhause" | "ohne";
export type Beschwerde =
  | "schulter" | "ellbogen" | "handgelenk" | "nacken" | "unterer_ruecken" | "huefte" | "knie" | "sprunggelenk";

export const BESCHWERDE_NAME: Record<Beschwerde, string> = {
  schulter: "Schulter", ellbogen: "Ellbogen", handgelenk: "Handgelenk", nacken: "Nacken",
  unterer_ruecken: "unterer Rücken", huefte: "Hüfte", knie: "Knie", sprunggelenk: "Sprunggelenk",
};

/**
 * Welche Übungen eine Stelle stark belasten. Eine Regel aus der Praxis und
 * keine medizinische Aussage: im Zweifel fällt eine Übung eher weg, als dass
 * sie bleibt. Geführte Varianten bleiben, wo sie das Gelenk entlasten, etwa
 * das Rudern mit Brustauflage bei Beschwerden im unteren Rücken.
 */
const BELASTET: Record<Beschwerde, (e: PlanUebung) => boolean> = {
  knie: (e) => e.pattern === "knee_dominant" || e.pattern === "unilateral_legs" || e.pattern === "plyometric"
    || ["thruster", "seilspringen", "hampelmann", "laufband", "stairmaster"].includes(e.id),
  unterer_ruecken: (e) =>
    (e.pattern === "hip_dominant" && ["barbell", "trap_bar", "kettlebell"].includes(e.equipment))
    || ["kniebeuge-langhantel", "frontkniebeuge", "kniebeuge-multipresse", "rudern-langhantel", "t-bar-rudern", "good-morning",
      "thruster", "hang-clean", "kettlebell-snatch", "kettlebell-clean-press", "schlitten-ziehen", "sandsack-ausfallschritt", "battle-rope-slams"].includes(e.id),
  schulter: (e) =>
    e.pattern === "vertical_push"
    || ["dips", "dip-maschine", "bankdruecken", "schraegbankdruecken", "bankdruecken-multipresse", "schraegbankdruecken-multipresse",
      "fliegende-kurzhantel", "butterfly-schraegbank-kurzhantel", "klimmzug-breit", "seitheben",
      "seitheben-maschine", "aufrechtes-rudern", "negativ-bankdruecken", "muscle-up", "turkish-get-up", "kettlebell-snatch", "ski-ergometer", "battle-rope", "battle-rope-slams"].includes(e.id),
  ellbogen: (e) =>
    e.pattern === "elbow_flexion" || e.pattern === "elbow_extension" || ["dips", "dip-maschine", "enges-bankdruecken"].includes(e.id),
  handgelenk: (e) =>
    ["liegestuetz", "liegestuetz-eng", "pike-liegestuetz", "bear-crawl", "mountain-climbers", "dips", "bankdruecken", "schraegbankdruecken", "enges-bankdruecken", "schulterdruecken-langhantel",
      "frontkniebeuge", "langhantel-curl", "french-press", "bankdruecken-multipresse", "schraegbankdruecken-multipresse",
      "schulterdruecken-multipresse", "curl-kabel-stange"].includes(e.id),
  nacken: (e) => ["kurzhantel-shrug", "kniebeuge-langhantel", "kniebeuge-multipresse", "schulterdruecken-langhantel", "good-morning"].includes(e.id),
  huefte: (e) =>
    e.pattern === "unilateral_legs" || e.pattern === "plyometric" || e.pattern === "hip_abd_add"
    || (e.pattern === "hip_dominant" && (e.equipment === "barbell" || e.equipment === "smith_machine")),
  sprunggelenk: (e) => e.pattern === "unilateral_legs" || e.pattern === "plyometric" || e.id === "wadenheben-stehend" || e.id === "farmers-walk",
};

/** Was zu Hause ohne Studio fehlt: eine Stange, eine Bank zum Einhängen, Maschinen. */
const BRAUCHT_STANGE = new Set([
  "klimmzug", "klimmzug-untergriff", "klimmzug-breit", "klimmzug-eng", "dips", "haengendes-beinheben", "hanging-hold", "muscle-up",
  "klimmzug-breit-band", "klimmzug-eng-band", "toes-to-bar",
]);

/** Braucht eine Bank. Wer "Ohne Geräte" wählt, hat keine. */
const BRAUCHT_BANK = new Set(["reverse-crunch-schraegbank", "negativ-sit-up", "copenhagen-plank"]);

/** Ob eine Übung am Trainingsort geht. */
export function amOrt(e: PlanUebung, ort: PlanOrt = "studio"): boolean {
  if (ort === "studio") return true;
  if (BRAUCHT_STANGE.has(e.id)) return false;
  if (ort === "ohne") return e.equipment === "bodyweight" && !BRAUCHT_BANK.has(e.id);
  return ["bodyweight", "dumbbell", "resistance_band", "kettlebell"].includes(e.equipment);
}

/**
 * Übungen mit `nurWahl`, die ausserhalb des Studios doch in den Plan dürfen.
 * Im Studio gibt es dafür bessere mit Last. Ohne Geräte sind sie die
 * Grundübungen: ohne sie hatte ein solcher Plan keine Kniebeuge, kein Drücken
 * über Kopf und an manchen Tagen nur zwei Übungen.
 */
const HEIM_ERLAUBT: Record<Exclude<PlanOrt, "studio">, ReadonlySet<string>> = {
  ohne: new Set([
    "kniebeuge-ohne-gewicht", "ausfallschritt-ohne-gewicht", "step-up-seitlich", "step-up-knieheben",
    "liegestuetz-eng", "pike-liegestuetz", "klappmesser", "mountain-climbers", "bear-crawl",
  ]),
  zuhause: new Set(["liegestuetz-eng", "klappmesser", "mountain-climbers", "bear-crawl"]),
};

/**
 * Was der Plan von selbst einsetzen darf. Enger als `uebungErlaubt`, das auch
 * fürs Tauschen gilt: wer zu Hause eine Schrägbank oder ein Rack hat, soll
 * die Übung wählen können, vorausgesetzt wird beides bei "Zuhause,
 * Kurzhanteln" nicht.
 */
function vonSelbst(e: PlanUebung, ort: PlanOrt = "studio"): boolean {
  if (ort === "studio") return !e.nurWahl;
  if (e.nurWahl && !HEIM_ERLAUBT[ort].has(e.id)) return false;
  return ort === "ohne" || !(/schraegbank|preacher|incline-curl/.test(e.id) || BRAUCHT_BANK.has(e.id) || e.id === "invertiertes-rudern");
}

/** Ob eine Übung für diesen Wunsch in Frage kommt, nach Ort, Beschwerden und eigener Auswahl. */
export function uebungErlaubt(e: PlanUebung, w: Pick<PlanWunsch, "ort" | "beschwerden" | "meiden">): boolean {
  if (!amOrt(e, w.ort)) return false;
  if ((w.meiden ?? []).includes(e.id)) return false;
  return !(w.beschwerden ?? []).some((b) => BELASTET[b]?.(e));
}

export interface PlanPosition {
  id: string;
  name: string;
  saetze: number;
  wdh: string;
  pauseSek: number;
  /** Wiederholungen, die am Ende des Satzes noch gegangen wären. */
  reserve: number;
  /** Seit wann diese Übung an diesem Platz steht, JJJJ-MM-TT. Setzt der Tausch nach Stillstand. */
  seit?: string;
  /** Was die Spalten bedeuten, wenn nicht Kilo und Wiederholungen: Stufe, km/h, Watt, Sekunden, Minuten. Siehe `apps/pwa/js/masse.js`. */
  masse?: { last: string; menge: string };
}

export interface PlanEinheit {
  titel: string;
  fokus: string;
  positionen: PlanPosition[];
  dauerMin: number;
}

export interface Uebungsplan {
  wunsch: PlanWunsch;
  einheiten: PlanEinheit[];
  /** Direkte Sätze je Muskelgruppe und Woche, über das Feld `gruppe`. */
  wochensaetze: Record<string, number>;
  hinweise: string[];
  quellen: string[];
}

const RANG: Record<PlanNiveau, number> = { beginner: 0, intermediate: 1, advanced: 2 };
const AUFWAERMEN_MIN = 5;
/** Sekunden unter Spannung je Satz und Zeit zum Einrichten je Übung. Regeln, keine Messung. */
const SATZ_SEK = 45;
const AUFBAU_SEK = 60;

export type Platz =
  | "kniebeuge" | "einbein" | "huefte" | "beinbeuger" | "beinstrecker" | "adduktoren" | "waden"
  | "druecken_h" | "druecken_v" | "ziehen_h" | "ziehen_v"
  | "seitlich" | "hintere" | "brust_iso" | "bizeps" | "trizeps" | "rumpf";

const PASST: Record<Platz, (e: PlanUebung) => boolean> = {
  kniebeuge: (e) => e.pattern === "knee_dominant" && e.mechanics === "compound",
  einbein: (e) => e.pattern === "unilateral_legs",
  // Die Hyperextension ist in der Datenbank Isolation, als Bewegung aber eine
  // Hüftstreckung auf einem Gerät. Für Einsteiger ist sie die geführte Hüftübung.
  huefte: (e) => e.pattern === "hip_dominant" && (e.mechanics === "compound" || e.id === "rueckenstrecker-hyperextension") && e.id !== "kettlebell-swing",
  beinbeuger: (e) => e.pattern === "knee_flexion",
  beinstrecker: (e) => e.pattern === "knee_dominant" && e.mechanics === "isolation",
  adduktoren: (e) => e.pattern === "hip_abd_add",
  waden: (e) => e.pattern === "calves",
  druecken_h: (e) => (e.pattern === "horizontal_push" || e.pattern === "incline_push") && e.mechanics === "compound" && e.gruppe === "brust",
  druecken_v: (e) => e.pattern === "vertical_push" && e.mechanics === "compound",
  ziehen_h: (e) => e.pattern === "horizontal_pull" && e.mechanics === "compound" && e.id !== "face-pull",
  ziehen_v: (e) => e.pattern === "vertical_pull" && e.mechanics === "compound",
  // Seitliche und hintere Schulter getrennt. Vorher war beides ein Platz, und
  // am Push Tag stand Reverse Fly, eine Zugübung, am Pull Tag Seitheben.
  seitlich: (e) => e.pattern === "shoulder_isolation" && e.primaryMuscles.some((m) => /seitliche Schulter/.test(m)),
  hintere: (e) => (e.pattern === "shoulder_isolation" && e.primaryMuscles.some((m) => /hintere Schulter/.test(m))) || e.id === "face-pull",
  brust_iso: (e) => e.pattern === "chest_isolation",
  bizeps: (e) => e.pattern === "elbow_flexion",
  // Enge Liegestütze führt die Datenbank als Drücken. Ohne Geräte sind sie die Trizepsübung.
  trizeps: (e) => e.pattern === "elbow_extension" || e.id === "liegestuetz-eng",
  // Hüftbeugen am Kabel führt die Datenbank unter Beine, es trifft den Hüftbeuger und nicht den Bauch.
  rumpf: (e) => e.pattern.startsWith("core_") && e.gruppe === "rumpf",
};

/** Welche Plätze zu einer Partie gehören, die schwerste zuerst. */
export const FOKUS_PLAETZE: Record<FokusGruppe, Platz[]> = {
  beine: ["kniebeuge", "huefte", "einbein", "beinbeuger", "beinstrecker", "waden"],
  po: ["huefte", "einbein", "adduktoren"],
  brust: ["druecken_h", "brust_iso"],
  ruecken: ["ziehen_v", "ziehen_h"],
  schultern: ["druecken_v", "seitlich", "hintere"],
  arme: ["bizeps", "trizeps"],
  bizeps: ["bizeps"],
  trizeps: ["trizeps"],
  rumpf: ["rumpf"],
};

const OBEN: ReadonlySet<Platz> = new Set<Platz>(["druecken_h", "druecken_v", "ziehen_h", "ziehen_v", "seitlich", "hintere", "brust_iso", "bizeps", "trizeps"]);
const UNTEN: ReadonlySet<Platz> = new Set<Platz>(["kniebeuge", "huefte", "einbein", "beinbeuger", "beinstrecker", "adduktoren", "waden"]);

/** Ob eine kurze Einheit eigene Armübungen bekommt: Fokus Arme und ein Oberkörperplatz in der Vorlage. */
function armFokus(vorlage: Tagesvorlage, wunsch: PlanWunsch): boolean {
  return (wunsch.fokus ?? []).includes("arme") && vorlage.plaetze.some((p) => OBEN.has(p));
}

/** Ob ein Platz zu einer der Fokuspartien gehört. Der Rumpf nie, siehe `einheitBauen`. */
function imFokus(platz: Platz, fokus: FokusGruppe[] | undefined): boolean {
  if (platz === "rumpf") return false;
  return (fokus ?? []).some((f) => FOKUS_PLAETZE[f]?.includes(platz));
}

/** Mehrgelenkige Plätze zuerst, Isolation hinten. */
const ISOLATION: ReadonlySet<Platz> = new Set<Platz>([
  "beinbeuger", "beinstrecker", "adduktoren", "waden", "seitlich", "hintere", "brust_iso", "bizeps", "trizeps", "rumpf",
]);

/**
 * Wie viel eine Übung auf diesem Platz dem Körper abverlangt, kleiner heisst
 * schwerer. Beine und Hüfte bewegen die meiste Masse, danach Drücken und
 * Ziehen über den Oberkörper. In der Isolation kommen grosse Muskeln vor
 * kleinen: Beinbeuger und Brust vor Schulter, Schulter vor Armen, Waden zum
 * Schluss. Die Rumpfübung steht ganz hinten, weil ein müder Rumpf jede
 * Grundübung danach unsicherer macht. So sind auch die Pläne von Coach Aaron
 * aufgebaut, nach denen sich diese Regel richtet.
 */
const SCHWERE: Record<Platz, number> = {
  kniebeuge: 0, huefte: 0, einbein: 1, druecken_h: 2, ziehen_h: 2, ziehen_v: 2, druecken_v: 3,
  beinbeuger: 4, beinstrecker: 4.1, adduktoren: 4.4, brust_iso: 4.2, hintere: 4.3, seitlich: 4.3,
  trizeps: 4.6, bizeps: 4.6, waden: 4.8, rumpf: 5,
};

/**
 * Was beim Kürzen zuerst wegfällt, höher heisst eher. Waden und Arme vor
 * Schulter und Brust, die Rumpfübung zuletzt: sie ist kurz und schützt.
 */
const VERZICHT: Record<Platz, number> = {
  waden: 9, bizeps: 8, trizeps: 8, adduktoren: 7, hintere: 6, seitlich: 6, beinstrecker: 5, brust_iso: 5,
  beinbeuger: 4, rumpf: 1, kniebeuge: 0, huefte: 0, einbein: 0, druecken_h: 0, druecken_v: 0, ziehen_h: 0, ziehen_v: 0,
};

/**
 * Schweres Kreuzheben und schwere Kniebeugen stehen nie in derselben Einheit.
 * Beide fordern Rücken und Nervensystem am stärksten, und die zweite Übung
 * wird dann müde und unsauber gemacht. Eine Regel aus der Praxis von Coach
 * Aaron, keine Studie. Rumänisches Kreuzheben, Hip Thrust oder Beinpresse
 * bleiben mit der Kniebeuge kombinierbar, sie gehen mit weniger Last.
 */
export const SCHWER_HEBEN: ReadonlySet<string> = new Set(["kreuzheben", "sumo-kreuzheben", "trap-bar-kreuzheben"]);
export const SCHWER_BEUGEN: ReadonlySet<string> = new Set(["kniebeuge-langhantel", "frontkniebeuge"]);

/** Ob eine Übung neben den schon gewählten gegen die Regel oben verstösst. */
export function zuSchwerZusammen(id: string, andere: Iterable<string>): boolean {
  const liste = [...andere];
  if (SCHWER_HEBEN.has(id)) return liste.some((x) => SCHWER_BEUGEN.has(x));
  if (SCHWER_BEUGEN.has(id)) return liste.some((x) => SCHWER_HEBEN.has(x));
  return false;
}

/** Bis zu dieser Länge enthält ein Plan nur Grundübungen und eine Rumpfübung. */
export const KURZ_BIS_MIN = 45;

/** Die Grundübungen, bei denen ein Einsteiger an ein geführtes Gerät gehört. */
const GRUNDPLATZ: ReadonlySet<Platz> = new Set<Platz>(["kniebeuge", "einbein", "huefte", "druecken_h", "druecken_v", "ziehen_h", "ziehen_v"]);

/**
 * Was ein Einsteiger statt eines Platzes bekommt, der nur freie Gewichte kennt.
 * Für Schulterdrücken gibt es in der Datenbank keine Maschine, Ausfallschritte
 * gehen nur mit Kurzhanteln.
 */
const EINSTEIGER_ERSATZ: Partial<Record<Platz, Platz>> = { druecken_v: "druecken_h", einbein: "kniebeuge" };

/** 0 geführt, 1 eigenes Körpergewicht, 2 freie Gewichte. */
function fuehrung(e: PlanUebung): number {
  // Die Multipresse führt die Stange auf einer Schiene, gilt also als geführt.
  if (e.equipment === "machine" || e.equipment === "cable" || e.equipment === "smith_machine") return 0;
  if (e.equipment === "bodyweight") return 1;
  return 2;
}

/**
 * Womit eine zu dünne Einheit aufgefüllt wird, wenn die
 * Übungsauswahl für einen Platz der Vorlage nichts hergibt. Immer dieselbe
 * Körperpartie, zuletzt der Rumpf: ein Push Tag bekommt keine Rückenübung.
 */
const HEIM_PARTNER: Partial<Record<Platz, Platz[]>> = {
  kniebeuge: ["einbein", "waden"], einbein: ["kniebeuge", "huefte"], huefte: ["beinbeuger", "huefte"],
  druecken_h: ["druecken_h", "trizeps", "seitlich"], druecken_v: ["druecken_h", "seitlich", "trizeps"],
  ziehen_h: ["ziehen_h", "hintere", "bizeps"], ziehen_v: ["ziehen_h", "bizeps", "hintere"],
};
/** Mehr als drei Rumpfübungen in einer Einheit wären ein Rumpftraining. */
const HEIM_RUMPF_MAX = 3;

interface Tagesvorlage {
  titel: string;
  fokus: string;
  plaetze: Platz[];
  /**
   * Was dazukommt, wenn die Zeit reicht, in dieser Reihenfolge. Ohne diese
   * Liste waren 90 Minuten derselbe Plan wie 60, rund 55 Minuten lang.
   */
  extra?: Platz[];
  /**
   * Plätze, die beim Kürzen nie wegfallen. Für das Training für heute: wer
   * Rücken und Bizeps nennt, bekommt die ganze Partie oder gar keine Einheit
   * mit dem Namen. Gekürzt werden dann die Sätze, bis zwei je Übung.
   */
  geschuetzt?: Platz[];
}

// Kurze Einheiten: fünf Bewegungen, keine Isolation. Die Varianten wechseln
// zwischen Kniebeuge und Einbein, waagerecht und senkrecht, damit über die Woche
// alles vorkommt, ohne dass eine Einheit länger wird.
const KURZ_FOKUS = "Knie, Hüfte, Drücken, Ziehen, Rumpf";
const K_A: Tagesvorlage = { titel: "Ganzkörper A", fokus: KURZ_FOKUS, plaetze: ["kniebeuge", "huefte", "druecken_h", "ziehen_h", "rumpf"] };
const K_B: Tagesvorlage = { titel: "Ganzkörper B", fokus: KURZ_FOKUS, plaetze: ["huefte", "einbein", "druecken_v", "ziehen_v", "rumpf"] };
const K_C: Tagesvorlage = { titel: "Ganzkörper C", fokus: KURZ_FOKUS, plaetze: ["kniebeuge", "huefte", "druecken_h", "ziehen_v", "rumpf"] };
const K_D: Tagesvorlage = { titel: "Ganzkörper D", fokus: KURZ_FOKUS, plaetze: ["huefte", "einbein", "druecken_v", "ziehen_h", "rumpf"] };
const K_E: Tagesvorlage = { ...K_A, titel: "Ganzkörper E" };

// Ab vier Tagen gibt es keinen Ganzkörperplan mehr, auch nicht in kurzen
// Einheiten. Viermal die Woche jede Partie heisst viermal Beine und Rücken,
// und die zweite Hälfte der Woche trainiert auf müden Muskeln. Eine Regel von
// Coach Aaron. Kurz bleibt dabei kurz: nur Grundübungen und Rumpf.
const K_OBER_A: Tagesvorlage = { titel: "Oberkörper A", fokus: "Brust und Rücken", plaetze: ["druecken_h", "ziehen_h", "druecken_v", "ziehen_v", "rumpf"] };
const K_OBER_B: Tagesvorlage = { titel: "Oberkörper B", fokus: "Rücken und Schulter", plaetze: ["ziehen_v", "druecken_h", "ziehen_h", "druecken_v", "rumpf"] };
const K_UNTER_A: Tagesvorlage = { titel: "Unterkörper A", fokus: "Kniebeuge und Hüfte", plaetze: ["kniebeuge", "huefte", "einbein", "rumpf"] };
const K_UNTER_B: Tagesvorlage = { titel: "Unterkörper B", fokus: "Hüfte und Einbein", plaetze: ["huefte", "kniebeuge", "einbein", "rumpf"] };
const K_PUSH: Tagesvorlage = { titel: "Push", fokus: "Brust und Schulter", plaetze: ["druecken_h", "druecken_v", "druecken_h", "rumpf"] };
const K_PULL: Tagesvorlage = { titel: "Pull", fokus: "Rücken", plaetze: ["ziehen_v", "ziehen_h", "ziehen_h", "rumpf"] };
const K_BEINE: Tagesvorlage = { titel: "Beine", fokus: "Beine und Hüfte", plaetze: ["kniebeuge", "huefte", "einbein", "rumpf"] };
const K_OBER: Tagesvorlage = { ...K_OBER_B, titel: "Oberkörper" };
const K_UNTER: Tagesvorlage = { ...K_UNTER_B, titel: "Unterkörper" };

const KURZ_VORLAGEN: Record<PlanTage, Tagesvorlage[]> = {
  1: [K_A],
  2: [K_A, K_B],
  3: [K_A, K_B, K_C],
  4: [K_OBER_A, K_UNTER_A, K_OBER_B, K_UNTER_B],
  5: [K_PUSH, K_PULL, K_BEINE, K_OBER, K_UNTER],
};

// Vier Tage mit angegebenen Schwachstellen: Torso, Beine und Arme, Torso,
// und der vierte Tag gehört nur den Schwachstellen. Torso heisst Brust,
// Rücken und Schulter ohne Arme, die Arme laufen mit den Beinen. So hat es
// Coach Aaron festgelegt.
const TORSO_A: Tagesvorlage = {
  titel: "Torso A", fokus: "Brust, Rücken, Schulter",
  plaetze: ["druecken_h", "ziehen_h", "druecken_v", "ziehen_v", "seitlich", "hintere"],
  extra: ["brust_iso", "rumpf"],
};
const TORSO_B: Tagesvorlage = {
  titel: "Torso B", fokus: "Rücken, Brust, Schulter",
  plaetze: ["ziehen_v", "druecken_h", "ziehen_h", "druecken_v", "brust_iso", "hintere"],
  extra: ["seitlich", "rumpf"],
};
const LIMBS: Tagesvorlage = {
  titel: "Beine und Arme", fokus: "Beine, Bizeps, Trizeps",
  plaetze: ["kniebeuge", "huefte", "einbein", "beinbeuger", "bizeps", "trizeps"],
  extra: ["waden", "beinstrecker", "rumpf"],
};
const K_TORSO_A: Tagesvorlage = { titel: "Torso A", fokus: "Brust, Rücken, Schulter", plaetze: ["druecken_h", "ziehen_h", "druecken_v", "ziehen_v", "rumpf"] };
const K_TORSO_B: Tagesvorlage = { titel: "Torso B", fokus: "Rücken, Brust, Schulter", plaetze: ["ziehen_v", "druecken_h", "ziehen_h", "druecken_v", "rumpf"] };
// Arme sind Isolation, auch in kurzen Einheiten. Ohne sie wäre der Tag nur
// Beine, und der Name stimmte nicht.
const K_LIMBS: Tagesvorlage = { titel: "Beine und Arme", fokus: "Beine, Bizeps, Trizeps", plaetze: ["kniebeuge", "huefte", "einbein", "bizeps", "trizeps"] };

export const SCHWACHSTELLEN_TITEL = "Schwachstellen";

/**
 * Der Tag nur für die Schwachstellen. Je Partie zuerst ihr schwerster Platz,
 * dann reihum die nächsten, wie im Training für heute. Der Rumpf am Ende,
 * wenn er dazugehört.
 */
function schwachstellenVorlage(fokus: FokusGruppe[]): Tagesvorlage {
  const gruppen = [...new Set(fokus)].filter((g) => FOKUS_PLAETZE[g]);
  const listen = gruppen.filter((g) => g !== "rumpf").map((g) => FOKUS_PLAETZE[g]);
  const plaetze: Platz[] = [];
  const extra: Platz[] = [];
  for (const l of listen) if (l[0] && !plaetze.includes(l[0])) plaetze.push(l[0]);
  const tiefe = Math.max(0, ...listen.map((l) => l.length));
  for (let i = 1; i < tiefe; i++) for (const l of listen) { const p = l[i]; if (p && !plaetze.includes(p) && !extra.includes(p)) extra.push(p); }
  for (const l of listen) for (const p of l) extra.push(p);
  if (gruppen.includes("rumpf")) plaetze.push("rumpf");
  return { titel: SCHWACHSTELLEN_TITEL, fokus: gruppen.map((g) => FOKUS_NAME[g]).join(", "), plaetze, extra };
}

// Pro Tag ein Hauptplatz für die Beine, ein Drücken, ein Ziehen, danach Zubehör. Mehr
// Beinplätze ließen die Beine auf das Doppelte der Brust kommen, und der Plan wäre
// beim Zählen der Sätze schief, obwohl jeder einzelne Tag vernünftig aussah.
const GK_A: Tagesvorlage = {
  titel: "Ganzkörper A", fokus: "Kniebeuge, Brust, Rücken",
  plaetze: ["kniebeuge", "druecken_h", "ziehen_h", "seitlich", "trizeps", "waden", "rumpf"],
  extra: ["druecken_v", "beinbeuger", "bizeps", "hintere"],
};
const GK_B: Tagesvorlage = {
  titel: "Ganzkörper B", fokus: "Hüfte, Schulter, Rücken",
  plaetze: ["huefte", "druecken_v", "ziehen_v", "brust_iso", "bizeps", "beinbeuger", "rumpf"],
  extra: ["druecken_h", "ziehen_h", "trizeps", "hintere"],
};
const GK_C: Tagesvorlage = {
  titel: "Ganzkörper C", fokus: "Einbein, Brust, Rücken",
  plaetze: ["einbein", "druecken_h", "ziehen_v", "seitlich", "beinbeuger", "bizeps", "rumpf"],
  extra: ["ziehen_h", "trizeps", "brust_iso", "waden"],
};
const OBER_A: Tagesvorlage = {
  titel: "Oberkörper A", fokus: "Brust und Rücken",
  plaetze: ["druecken_h", "ziehen_h", "druecken_v", "ziehen_v", "seitlich", "trizeps", "bizeps"],
  extra: ["brust_iso", "hintere", "rumpf"],
};
const OBER_B: Tagesvorlage = {
  titel: "Oberkörper B", fokus: "Rücken und Schulter",
  plaetze: ["ziehen_v", "druecken_h", "ziehen_h", "druecken_v", "brust_iso", "bizeps", "trizeps"],
  extra: ["seitlich", "hintere", "rumpf"],
};
const UNTER_A: Tagesvorlage = {
  titel: "Unterkörper A", fokus: "Kniebeuge und Hüfte",
  plaetze: ["kniebeuge", "huefte", "einbein", "beinbeuger", "waden", "rumpf"],
  extra: ["beinstrecker", "huefte", "adduktoren", "beinbeuger", "rumpf"],
};
const UNTER_B: Tagesvorlage = {
  titel: "Unterkörper B", fokus: "Hüfte und Einbein",
  plaetze: ["huefte", "kniebeuge", "einbein", "beinbeuger", "waden", "rumpf"],
  extra: ["beinstrecker", "huefte", "adduktoren", "beinbeuger", "rumpf"],
};
const PUSH: Tagesvorlage = {
  titel: "Push", fokus: "Brust, Schulter, Trizeps",
  plaetze: ["druecken_h", "druecken_v", "druecken_h", "brust_iso", "seitlich", "trizeps"],
  extra: ["trizeps", "brust_iso", "seitlich", "rumpf"],
};
const PULL: Tagesvorlage = {
  titel: "Pull", fokus: "Rücken, hintere Schulter, Bizeps",
  plaetze: ["ziehen_v", "ziehen_h", "ziehen_h", "hintere", "bizeps", "rumpf"],
  extra: ["ziehen_v", "bizeps", "hintere"],
};
const BEINE: Tagesvorlage = {
  titel: "Beine", fokus: "Beine und Hüfte",
  plaetze: ["kniebeuge", "huefte", "einbein", "beinbeuger", "waden", "rumpf"],
  extra: ["beinstrecker", "huefte", "adduktoren", "beinbeuger", "rumpf"],
};
// Bei fünf Tagen gibt es Oberkörper und Unterkörper nur einmal. "Oberkörper
// B" ohne ein A daneben las sich wie ein Fehler.
const OBER_5: Tagesvorlage = { ...OBER_B, titel: "Oberkörper" };
const UNTER_5: Tagesvorlage = { ...UNTER_B, titel: "Unterkörper" };

// Einmal die Woche: ein einfacher Ganzkörperplan aus Grundübungen, je
// Bewegung eine. Wer nur einmal kommt, braucht keine Isolation, sondern jede
// große Bewegung einmal. Die Übungen bleiben über die Monate gleich, siehe
// `planAktualisieren`.
const GK_1: Tagesvorlage = {
  titel: "Ganzkörper", fokus: "Beine, Hüfte, Drücken, Ziehen",
  plaetze: ["kniebeuge", "huefte", "druecken_h", "ziehen_v", "rumpf"],
  extra: ["ziehen_h", "druecken_v", "einbein"],
};

const VORLAGEN: Record<PlanTage, Tagesvorlage[]> = {
  1: [GK_1],
  2: [GK_A, GK_B],
  3: [GK_A, GK_B, GK_C],
  4: [OBER_A, UNTER_A, OBER_B, UNTER_B],
  5: [PUSH, PULL, BEINE, OBER_5, UNTER_5],
};

const FOKUS_WORT: Record<Platz, string> = {
  kniebeuge: "Knie", einbein: "Knie", huefte: "Hüfte", beinbeuger: "Beinbeuger", beinstrecker: "Knie",
  adduktoren: "Hüfte", waden: "Waden",
  druecken_h: "Drücken", druecken_v: "Drücken", ziehen_h: "Ziehen", ziehen_v: "Ziehen",
  seitlich: "Schulter", hintere: "Schulter", brust_iso: "Brust", bizeps: "Arme", trizeps: "Arme", rumpf: "Rumpf",
};

function fokusAus(plaetze: Platz[]): string {
  const worte = new Set(plaetze.map((p) => FOKUS_WORT[p]));
  // "Knie, Hüfte, Drücken, Ziehen" sagt dem Trainierenden nichts, "Ganzkörper" schon.
  if ((worte.has("Knie") || worte.has("Hüfte")) && worte.has("Drücken") && worte.has("Ziehen")) return "Ganzkörper";
  return [...new Set([...worte].map((w) => (w === "Knie" ? "Beine" : w === "Hüfte" ? "Po" : w)))].join(", ");
}

/** Stabiler Streuwert aus Text, damit dieselbe Eingabe denselben Plan ergibt. */
function streu(text: string, variante: number): number {
  let h = 2166136261 ^ (variante * 16777619);
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 997;
}

interface Dosis { saetze: number; wdh: string; pauseSek: number; reserve: number }

function dosis(e: PlanUebung, platz: Platz, w: PlanWunsch): Dosis {
  const iso = ISOLATION.has(platz);
  const einsteiger = w.niveau === "beginner";
  let d: Dosis;
  if (e.mechanics === "isometric") {
    d = { saetze: 2, wdh: e.repRange, pauseSek: 45, reserve: 2 };
  } else if (/\d\s*min$/i.test(e.repRange)) {
    // Ausdauer am Stück. Strecken und Sekunden darunter sind Intervalle: für
    // beides gibt es keine 6 bis 10 Wiederholungen.
    d = { saetze: 1, wdh: e.repRange, pauseSek: 60, reserve: 3 };
  } else if (/\d\s*(m|s)$/.test(e.repRange)) {
    d = { saetze: 3, wdh: e.repRange, pauseSek: 90, reserve: 2 };
  } else if (w.ziel === "kraft") {
    d = iso
      ? { saetze: 2, wdh: "8-12", pauseSek: 90, reserve: 1 }
      : { saetze: einsteiger ? 3 : 4, wdh: einsteiger ? "5-8" : "3-6", pauseSek: 180, reserve: 2 };
  } else if (w.ziel === "fitness") {
    d = iso
      ? { saetze: 2, wdh: "12-15", pauseSek: 45, reserve: 3 }
      : { saetze: einsteiger ? 2 : 3, wdh: "10-15", pauseSek: 60, reserve: 3 };
  } else {
    d = iso
      ? { saetze: 2, wdh: "10-15", pauseSek: 75, reserve: 1 }
      : { saetze: 3, wdh: einsteiger ? "8-12" : "6-10", pauseSek: 120, reserve: einsteiger ? 3 : 2 };
  }
  if (w.deload) {
    d = { ...d, saetze: Math.max(1, Math.ceil(d.saetze / 2)), reserve: d.reserve + 2 };
  }
  return d;
}

function dauerMin(positionen: PlanPosition[]): number {
  const sek = positionen.reduce((s, p) => s + p.saetze * (SATZ_SEK + p.pauseSek) + AUFBAU_SEK, 0);
  return AUFWAERMEN_MIN + Math.round(sek / 60);
}

/**
 * Welchen Teil eines Muskels eine Übung vor allem trifft. Wer Rücken sagt,
 * meint den Latissimus und den oberen Rücken, wer Bizeps sagt, alle Köpfe und
 * den Brachialis, und ein Training, das nur einen Teil trifft, hat die Partie
 * nicht trainiert. Eine Regel der App aus der Praxis, keine Studie: der lange
 * Kopf des Bizeps arbeitet am stärksten, wenn der Arm hinter dem Körper
 * liegt, der Brachialis beim Hammergriff, und der Trizeps lange Kopf beim
 * Strecken über Kopf.
 */
const BIZEPS_LANG: ReadonlySet<string> = new Set(["incline-curl", "bayesian-curl-kabel"]);

export function reizVon(e: PlanUebung): { familie: string; reiz: string } | null {
  switch (e.pattern) {
    case "elbow_flexion":
      if (e.primaryMuscles.some((m) => /Brachialis/.test(m))) return { familie: "bizeps", reiz: "brachialis" };
      return { familie: "bizeps", reiz: BIZEPS_LANG.has(e.id) ? "lang" : "kurz" };
    case "elbow_extension":
      return { familie: "trizeps", reiz: e.primaryMuscles.some((m) => /langer Kopf/.test(m)) || e.id === "french-press" ? "lang" : "kurz" };
    case "horizontal_push": return e.gruppe === "brust" ? { familie: "brust", reiz: "mitte" } : null;
    case "incline_push": return { familie: "brust", reiz: "oben" };
    case "vertical_pull": return { familie: "ruecken", reiz: "lat" };
    case "horizontal_pull":
      if (e.id === "face-pull") return null;
      // Rudern trifft den Rücken in der Dicke, auch wenn der Latissimus mitarbeitet.
      // Der Latissimus steht für den Zug von oben: wer Klimmzug und Latzug
      // weglässt, hat ihn nicht trainiert, egal wie viel er rudert.
      return { familie: "ruecken", reiz: "oben" };
    default: return null;
  }
}

/** Welche Teile jeder Muskelfamilie ein Training treffen muss, damit die Partie als trainiert gilt. */
export const REIZE: Record<string, string[]> = {
  bizeps: ["kurz", "lang", "brachialis"], trizeps: ["kurz", "lang"], brust: ["mitte", "oben"], ruecken: ["lat", "oben"],
};
const REIZ_NAME: Record<string, string> = {
  "bizeps:kurz": "kurzer Kopf des Bizeps", "bizeps:lang": "langer Kopf des Bizeps", "bizeps:brachialis": "Brachialis",
  "trizeps:kurz": "seitlicher und medialer Trizeps", "trizeps:lang": "langer Kopf des Trizeps",
  "brust:mitte": "mittlere und untere Brust", "brust:oben": "obere Brust",
  "ruecken:lat": "Latissimus", "ruecken:oben": "oberer Rücken",
};

/**
 * Welche Teile einer Muskelfamilie in dieser Einheit fehlen, obwohl die
 * Familie vorkommt. Eine Einheit ganz ohne Bizeps hat keine Lücke im Bizeps,
 * sie trainiert ihn nicht. Für Einheiten, die jemand selbst diktiert hat: die
 * App ändert sie nie, sie sagt nur, was fehlt.
 */
export function abdeckungsLuecken(ids: string[], uebungen: PlanUebung[]): string[] {
  const nachId = new Map(uebungen.map((e) => [e.id, e]));
  const da = new Map<string, Set<string>>();
  for (const id of ids) {
    const r = nachId.get(id) ? reizVon(nachId.get(id)!) : null;
    if (!r) continue;
    if (!da.has(r.familie)) da.set(r.familie, new Set());
    da.get(r.familie)!.add(r.reiz);
  }
  const luecken: string[] = [];
  for (const [familie, reize] of da) {
    for (const r of REIZE[familie] ?? []) if (!reize.has(r)) luecken.push(REIZ_NAME[`${familie}:${r}`] ?? r);
  }
  return luecken;
}

interface BauKontext {
  wunsch: PlanWunsch;
  erlaubt: PlanUebung[];
  /** Gewicht je Übung aus dem Protokoll. Bekanntes geht vor Neuem. */
  bekannt?: Record<string, number>;
  /** Wie oft eine Übung in dieser Woche schon vorkam. Wird fortgeschrieben. */
  imPlan: Map<string, number>;
  kurz: boolean;
  einsteiger: boolean;
  variante: number;
}

/**
 * Eine Einheit aus einer Vorlage. Dieselbe Rechnung für jeden Tag des
 * Wochenplans und für das Einzeltraining, damit beide denselben Regeln
 * folgen: Fokus zuerst, dann schwer vor leicht, Zeit füllen oder kürzen.
 */
function einheitBauen(vorlage: Tagesvorlage, { wunsch, erlaubt, bekannt = {}, imPlan, kurz, einsteiger, variante }: BauKontext): PlanEinheit {
  const gewaehlt: Array<{ e: PlanUebung; platz: Platz }> = [];
  const benutzt = new Set<string>();
  const nachIdErlaubt = new Map(erlaubt.map((e) => [e.id, e]));

  const kandidatenFuer = (platz: Platz): PlanUebung[] => {
    const alle = erlaubt.filter((e) => PASST[platz](e) && !benutzt.has(e.id) && !zuSchwerZusammen(e.id, benutzt));
    if (!einsteiger || !GRUNDPLATZ.has(platz) || !alle.length || alle.some((e) => bekannt[e.id])) return alle;
    // Einsteiger: nur die am stärksten geführte Stufe, die es für diesen Platz gibt.
    const beste = Math.min(...alle.map(fuehrung));
    return alle.filter((e) => fuehrung(e) === beste);
  };

  const waehle = (vorlagePlatz: Platz): { e: PlanUebung; platz: Platz } | null => {
    let platz = vorlagePlatz;
    let kandidaten = kandidatenFuer(platz);
    const ersatz = EINSTEIGER_ERSATZ[platz];
    if (einsteiger && ersatz && (!kandidaten.length || kandidaten.every((e) => fuehrung(e) === 2 && !bekannt[e.id]))) {
      platz = ersatz;
      kandidaten = kandidatenFuer(platz);
    }
    if (einsteiger && GRUNDPLATZ.has(platz) && kandidaten.every((e) => fuehrung(e) === 2 && !bekannt[e.id])) {
      // Eher eine Übung weniger als Kurzhanteln über dem Gesicht eines Einsteigers.
      // Gilt nur, wenn die Datenbank für diesen Platz überhaupt Geführtes kennt.
      const gefuehrtBekannt = erlaubt.some((e) => PASST[platz](e) && fuehrung(e) < 2);
      if (gefuehrtBekannt) return null;
    }
    if (!kandidaten.length) return null;
    // Wer schon in dieser Woche dran war, kommt später. Danach zählt der Abstand
    // zum eigenen Niveau, dann ein stabiler Streuwert für Abwechslung.
    // Dazu der Teil des Muskels: was in dieser Einheit schon einen Kopf des
    // Bizeps oder den Latissimus trifft, tritt hinter eine Übung zurück, die
    // einen anderen trifft. So deckt eine Einheit die ganze Partie ab, und ein
    // Plan über die Woche ebenfalls, nur schwächer gewichtet.
    const teilZahl = (e: PlanUebung): number => {
      const r = reizVon(e);
      if (!r) return 0;
      const hier = [...benutzt].filter((id) => {
        const x = nachIdErlaubt.get(id) ? reizVon(nachIdErlaubt.get(id)!) : null;
        return x?.familie === r.familie && x.reiz === r.reiz;
      }).length;
      const woche = [...imPlan.keys()].filter((id) => {
        const x = nachIdErlaubt.get(id) ? reizVon(nachIdErlaubt.get(id)!) : null;
        return x?.familie === r.familie && x.reiz === r.reiz;
      }).length;
      return hier * 1000 + woche * 150;
    };
    const wertung = (e: PlanUebung) =>
      (bekannt[e.id] ? -10_000 - (bekannt[e.id] ?? 0) * 100 : 0) + (imPlan.get(e.id) ?? 0) * 100 + teilZahl(e) + Math.abs(RANG[e.level] - RANG[wunsch.niveau]) * 20 + streu(`${e.id}|${vorlage.titel}`, variante) / 100;
    kandidaten.sort((a, b) => wertung(a) - wertung(b));
    const treffer = kandidaten[0];
    if (!treffer) return null;
    benutzt.add(treffer.id);
    return { e: treffer, platz };
  };

  for (const vorlagePlatz of vorlage.plaetze) {
    const w = waehle(vorlagePlatz);
    if (w) gewaehlt.push(w);
  }
  // Auch im Studio, wenn Beschwerden fast alles streichen: ein Beintag mit
  // Knieschmerzen bestand für Einsteiger aus zwei Übungen.
  if (((wunsch.ort ?? "studio") !== "studio" || gewaehlt.length < 3) && !vorlage.geschuetzt && vorlage.titel !== SCHWACHSTELLEN_TITEL) {
    const ziel = wunsch.minuten <= 30 ? 4 : 5;
    const runden = [0, 1, 2].flatMap((i) => vorlage.plaetze.map((p) => HEIM_PARTNER[p]?.[i]).filter((p): p is Platz => Boolean(p)));
    for (const platz of runden) {
      if (gewaehlt.length >= ziel) break;
      const w = waehle(platz);
      if (w) gewaehlt.push(w);
    }
    while (gewaehlt.length < ziel && gewaehlt.filter((g) => g.platz === "rumpf").length < HEIM_RUMPF_MAX) {
      const w = waehle("rumpf");
      if (!w) break;
      gewaehlt.push(w);
    }
  }
  const zusatz: Array<{ e: PlanUebung; platz: Platz }> = [];
  if (!kurz) {
    // Fokuspartien kommen als erste Zusatzplätze, aber nur in Einheiten, die
    // diese Körperhälfte ohnehin trainieren. Bizeps am Beintag hiesse, dass
    // der Plan den Aufbau der Woche vergisst, um eine Vorliebe zu bedienen.
    const haelfte = (p: Platz) => (OBEN.has(p) ? OBEN : UNTEN.has(p) ? UNTEN : null);
    const fokusExtra = (wunsch.fokus ?? []).flatMap((f) => FOKUS_PLAETZE[f] ?? [])
      // Steht der Platz schon in den Zusatzplätzen, käme er sonst doppelt:
      // zwei Flys oder zweimal Seitheben in einer Einheit.
      .filter((p) => p !== "rumpf" && !vorlage.plaetze.includes(p) && !(vorlage.extra ?? []).includes(p) && vorlage.plaetze.some((v) => haelfte(p)?.has(v)))
      .filter((p, i, a) => a.indexOf(p) === i)
      .slice(0, 2);
    for (const vorlagePlatz of [...fokusExtra, ...(vorlage.extra ?? [])]) {
      const w = waehle(vorlagePlatz);
      if (w) zusatz.push(w);
    }
  }
  // Stabil sortiert: bei gleicher Schwere bleibt die Reihenfolge der Vorlage.
  // Eine Hüftübung ohne Last von aussen, Hyperextension oder Glute Bridge,
  // ist leichter als die Beinpresse und rückt hinter sie.
  // Fokus zuerst: wer Arme aufbauen will, trainiert sie frisch, vor allem
  // anderen. Unter den Fokusübungen und unter dem Rest gilt weiter schwer vor
  // leicht. Der Rumpf bleibt auch als Fokus am Ende: ein müder Rumpf macht
  // jede schwere Übung danach unsicherer.
  const schwere = ({ e, platz }: { e: PlanUebung; platz: Platz }) =>
    (imFokus(platz, wunsch.fokus) ? -100 : 0)
    + SCHWERE[platz] + (platz === "huefte" && (e.mechanics !== "compound" || e.equipment === "bodyweight") ? 1.5 : 0);
  const ordnen = <T extends { e: PlanUebung; platz: Platz }>(liste: T[]): T[] => [...liste].sort((a, b) => schwere(a) - schwere(b));

  const baue = (
    liste: Array<{ e: PlanUebung; platz: Platz }>, saetzeMinus: number, pauseMax = Infinity, grundPlus = 0, isoPlus = 0,
    platzMinus: (platz: Platz) => number = () => 0,
  ): PlanPosition[] =>
    ordnen(liste).map(({ e, platz }) => {
      const d = dosis(e, platz, wunsch);
      const grund = !ISOLATION.has(platz) && e.mechanics !== "isometric";
      return {
        // Gekürzt wird nicht unter zwei Sätze, ausser die Übung hatte nie mehr.
        id: e.id, name: e.name,
        saetze: Math.max(Math.min(2, d.saetze), d.saetze - saetzeMinus - platzMinus(platz)) + (grund ? grundPlus : ISOLATION.has(platz) ? isoPlus : 0),
        wdh: d.wdh,
        pauseSek: Math.min(d.pauseSek, pauseMax), reserve: d.reserve,
      };
    });
  let positionen: PlanPosition[] = [];
  let drin = [...gewaehlt];
  if (kurz && armFokus(vorlage, wunsch)) {
    // Wer Arme als Fokus wählt, bekommt sie auch in einer kurzen Einheit:
    // Bizeps und Trizeps mit zwei bis drei Sätzen, ganz vorn. Die Zeit dafür
    // kommt von den Beinen, die nicht im Fokus stehen: erst ein Satz weniger
    // dort, dann fällt die zweite Beinübung weg. Eine Beinübung bleibt immer.
    // So hat es Coach Aaron festgelegt, eine Regel der App und keine Studie.
    for (const p of ["bizeps", "trizeps"] as Platz[]) {
      const w = waehle(p);
      if (w) drin.push(w);
    }
    const beinFrei = (p: Platz) => UNTEN.has(p) && !imFokus(p, wunsch.fokus);
    const beine = drin.filter((g) => beinFrei(g.platz));
    const ohneZweites = beine.length > 1 ? drin.filter((g) => g !== beine[beine.length - 1]) : drin;
    const weniger = (p: Platz) => (beinFrei(p) ? 1 : 0);
    const stufen: Array<[typeof drin, number, number, (p: Platz) => number]> = [
      [drin, 0, Infinity, () => 0], [drin, 0, 120, () => 0], [drin, 0, 90, () => 0], [drin, 0, 90, weniger],
      [ohneZweites, 0, 120, () => 0], [ohneZweites, 0, 90, () => 0], [ohneZweites, 0, 90, weniger],
      [ohneZweites, 1, 90, () => 0], [ohneZweites, 1, 75, () => 0], [ohneZweites, 1, 60, () => 0], [ohneZweites, 2, 60, () => 0],
    ];
    for (const [liste, minus, pause, platzMinus] of stufen) {
      drin = liste;
      positionen = baue(liste, minus, pause, 0, 0, platzMinus);
      if (dauerMin(positionen) <= wunsch.minuten) {
        // Bleibt Zeit, bekommen die Arme ihren dritten Satz.
        const armPlus = (p: Platz) => (p === "bizeps" || p === "trizeps" ? -1 : platzMinus(p));
        const mehr = baue(liste, minus, pause, 0, 0, armPlus);
        if (dauerMin(mehr) <= wunsch.minuten) positionen = mehr;
        break;
      }
    }
  } else if (kurz) {
    // Kurz heisst: alle fünf Bewegungen bleiben. Gekürzt werden erst die
    // Pausen, dann die Sätze, bis die Einheit passt. Unter zwei Sätze geht es
    // nur, wenn sonst gar nichts mehr passt.
    const stufen: Array<[number, number]> = [[0, Infinity], [0, 120], [0, 90], [1, 120], [1, 90], [1, 75], [1, 60], [2, 60]];
    for (const [minus, pause] of stufen) {
      positionen = baue(drin, minus, pause);
      if (dauerMin(positionen) <= wunsch.minuten) break;
    }
  } else {
    // Zu lang: erst die verzichtbarste Isolation raus, Waden und Arme vor
    // Schulter und Brust, die Rumpfübung zuletzt. Grundübungen bleiben.
    const passt = (liste: typeof drin, minus = 0, plus = 0, iso = 0) => dauerMin(baue(liste, minus, Infinity, plus, iso)) <= wunsch.minuten;
    // Eine Fokusübung fällt als letzte Isolation weg, nach dem Rumpf.
    const verzicht = (g: { platz: Platz }) =>
      (vorlage.geschuetzt?.includes(g.platz) ? 0 : imFokus(g.platz, wunsch.fokus) && VERZICHT[g.platz] > 0 ? 0.5 : VERZICHT[g.platz]);
    while (!passt(drin) && drin.some((g) => verzicht(g) > 0) && drin.length > 3) {
      const raus = drin.reduce((a, b) => (verzicht(b) >= verzicht(a) ? b : a));
      drin = drin.filter((g) => g !== raus);
    }
    let minus = passt(drin) ? 0 : 1;
    let pauseMax = Infinity;
    // Geschützte Plätze bleiben, auch wenn die Zeit knapp ist: erst kürzere
    // Pausen, dann zwei Sätze je Übung. Passt es auch dann nicht, fällt die
    // verzichtbarste Übung weg, denn eine Einheit, die nicht in die Zeit
    // passt, wird nicht gemacht.
    if (vorlage.geschuetzt && !passt(drin, minus)) {
      const stufen: Array<[number, number]> = [[0, 120], [0, 90], [1, 90], [1, 75], [1, 60]];
      const stufe = stufen.find(([m, pause]) => dauerMin(baue(drin, m, pause)) <= wunsch.minuten);
      if (stufe) { minus = stufe[0]; pauseMax = stufe[1]; }
      else {
        minus = 1; pauseMax = 60;
        while (dauerMin(baue(drin, minus, pauseMax)) > wunsch.minuten && drin.length > 3) {
          const raus = drin.reduce((a, b) => (VERZICHT[b.platz] >= VERZICHT[a.platz] ? b : a));
          drin = drin.filter((g) => g !== raus);
        }
      }
    }
    // Zu kurz: Zusatzübungen in der Reihenfolge der Vorlage, solange sie
    // in die Zeit passen. Danach ein vierter Satz auf den Grundübungen,
    // wenn auch der noch passt, zuletzt ein dritter Satz auf der Isolation.
    // So wird eine Einheit von 90 Minuten auch 90 Minuten lang, und die
    // Reihenfolge bleibt: schwer zuerst, Isolation danach, Rumpf am Ende.
    // In der Entlastungswoche wird nicht aufgefüllt: sie soll kürzer sein.
    const fuellen = minus === 0 && pauseMax === Infinity && !wunsch.deload;
    if (fuellen) for (const z of zusatz) if (passt([...drin, z], minus)) drin.push(z);
    const plus = fuellen && passt(drin, 0, 1) ? 1 : 0;
    const iso = fuellen && passt(drin, 0, plus, 1) ? 1 : 0;
    positionen = baue(drin, minus, pauseMax, plus, iso);
  }
  for (const p of positionen) imPlan.set(p.id, (imPlan.get(p.id) ?? 0) + 1);
  // Fällt ein Platz weg, etwa die Kniebeuge bei Knieschmerzen, darf der
  // Fokus ihn nicht mehr nennen. Sonst steht "Knie" über einer Einheit ohne
  // eine einzige Knieübung.
  const genommen = ordnen(drin).map((g) => g.platz);
  const fehlt = vorlage.plaetze.some((p) => !genommen.includes(p) && !genommen.includes(EINSTEIGER_ERSATZ[p] as Platz));
  const fokus = fehlt || (kurz && armFokus(vorlage, wunsch)) ? fokusAus(genommen) : vorlage.fokus;
  return { titel: vorlage.titel, fokus, positionen, dauerMin: dauerMin(positionen) };
}

/**
 * Baut den Plan. `uebungen` ist die Datenbank, damit dieses Paket keine
 * Übungsdaten kennen muss und die Regeln ohne Browser testbar bleiben.
 */
export function uebungsplanBauen(wunsch: PlanWunsch, uebungen: PlanUebung[]): Uebungsplan {
  const variante = wunsch.variante ?? 0;
  const erlaubt = uebungen.filter((e) => vonSelbst(e, wunsch.ort) && RANG[e.level] <= RANG[wunsch.niveau] && uebungErlaubt(e, wunsch));
  const imPlan = new Map<string, number>();
  const einheiten: PlanEinheit[] = [];

  const kurz = wunsch.minuten <= KURZ_BIS_MIN;
  const einsteiger = wunsch.niveau === "beginner";

  const fokus = (wunsch.fokus ?? []).filter((g) => FOKUS_PLAETZE[g]);
  if (wunsch.tage === 4 && fokus.length) {
    // Die drei Tage davor bleiben ohne Fokus. Die Schwachstellen haben ihren
    // eigenen Tag, und Schulterdrücken am Beintag wäre die Folge, sie
    // zusätzlich überall voranzustellen.
    const ohneFokus = { ...wunsch, fokus: [] };
    for (const vorlage of kurz ? [K_TORSO_A, K_LIMBS, K_TORSO_B] : [TORSO_A, LIMBS, TORSO_B]) {
      einheiten.push(einheitBauen(vorlage, { wunsch: ohneFokus, erlaubt, imPlan, kurz, einsteiger, variante }));
    }
    // Der Schwachstellentag füllt seine Zeit wie ein langer Tag, auch bei 45
    // Minuten: er besteht oft nur aus Isolation, und zwei Übungen Bizeps in
    // einer Dreiviertelstunde wären zu wenig.
    const schwach = einheitBauen(schwachstellenVorlage(fokus), { wunsch, erlaubt, imPlan, kurz: false, einsteiger, variante });
    if (schwach.positionen.length) einheiten.push(schwach);
  } else {
    for (const vorlage of (kurz ? KURZ_VORLAGEN : VORLAGEN)[wunsch.tage]) {
      einheiten.push(einheitBauen(vorlage, { wunsch, erlaubt, imPlan, kurz, einsteiger, variante }));
    }
  }

  const nachId = new Map(uebungen.map((e) => [e.id, e]));
  const wochensaetze: Record<string, number> = {};
  for (const einheit of einheiten) {
    for (const p of einheit.positionen) {
      const gruppe = nachId.get(p.id)?.gruppe;
      if (gruppe) wochensaetze[gruppe] = (wochensaetze[gruppe] ?? 0) + p.saetze;
    }
  }

  return { wunsch, einheiten, wochensaetze, hinweise: hinweise(wunsch, einheiten, wochensaetze), quellen: QUELLEN };
}

const GRUPPEN_NAME: Record<string, string> = {
  beine: "Beine und Gesäß", brust: "Brust", ruecken: "Rücken", schultern: "Schultern", arme: "Arme", rumpf: "Rumpf", ganzkoerper: "Ganzkörper",
};

export const QUELLEN = [
  "Schoenfeld, Ogborn, Krieger: Effects of resistance training frequency on measures of muscle hypertrophy. Sports Medicine 2016.",
  "Schoenfeld, Ogborn, Krieger: Dose-response relationship between weekly resistance training volume and increases in muscle mass. Journal of Sports Sciences 2017.",
  "Zourdos und andere: Novel resistance training-specific rating of perceived exertion scale measuring repetitions in reserve. Journal of Strength and Conditioning Research 2016.",
  "Helms und andere: Application of the repetitions in reserve-based rating of perceived exertion scale for resistance training. Strength and Conditioning Journal 2016.",
];

function hinweise(w: PlanWunsch, einheiten: PlanEinheit[], saetze: Record<string, number>): string[] {
  const aus: string[] = [];
  const reserve = w.niveau === "beginner" ? "drei" : "ein bis drei";
  aus.push(`Wähle das Gewicht so, dass am Ende jedes Satzes noch ${reserve} Wiederholungen gegangen wären.`);
  aus.push("Steigere erst die Wiederholungen, dann das Gewicht.");
  if (w.deload) aus.push("Entlastung: halbe Satzzahl und mehr Reserve. Das Ziel ist Erholung, nicht ein neuer Bestwert.");

  // Nur Gruppen nennen, die der Plan wirklich direkt trainiert und die groß genug sind, um zu zählen.
  const haupt = ["brust", "ruecken", "beine", "schultern"];
  const knapp = haupt.filter((g) => (saetze[g] ?? 0) > 0 && (saetze[g] ?? 0) < 10).map((g) => `${GRUPPEN_NAME[g]} ${saetze[g]}`);
  if (knapp.length) {
    aus.push(
      `Direkte Sätze pro Woche: ${knapp.join(", ")}. Für mehr Aufbau peile rund zehn an, als Einsteiger reichen weniger.`,
    );
  }
  const zuLang = einheiten.filter((e) => e.dauerMin > w.minuten);
  if (zuLang.length) aus.push(`${zuLang.map((e) => e.titel).join(", ")} dauert geschätzt etwas länger als ${w.minuten} Minuten.`);
  // Kürzer als gewählt sagen statt mit Sätzen auffüllen, die nichts bringen.
  // Bei Einsteigern fehlen für manche Tage genug geführte Übungen.
  const zuKurz = w.minuten > KURZ_BIS_MIN && !w.deload ? einheiten.filter((e) => e.dauerMin < w.minuten - 15) : [];
  if (zuKurz.length) {
    aus.push(`${zuKurz.map((e) => `${e.titel} dauert rund ${e.dauerMin} Minuten`).join(", ")}. Die übrige Zeit passt für Mobilität oder lockere Ausdauer.`);
  }
  if (w.minuten <= KURZ_BIS_MIN && !w.fokus?.includes("arme")) {
    aus.push(`Bis ${KURZ_BIS_MIN} Minuten gibt es nur Grundübungen, die schwerste zuerst.`);
  }
  if (w.niveau === "beginner") {
    aus.push("Für Beine, Drücken und Ziehen nimmst du als Einsteiger Geräte, wo es welche gibt.");
  }
  if (w.beschwerden?.length) {
    aus.push(
      `Wegen Beschwerden an ${w.beschwerden.map((b) => BESCHWERDE_NAME[b]).join(", ")} sind Übungen raus, die diese Stelle stark belasten. `
      + "Das ist keine Diagnose. Tut etwas trotzdem weh, lass es weg. Bleibt der Schmerz, geh zu Arzt oder Physiotherapie.",
    );
  }
  if (w.ort === "zuhause") aus.push("Für zu Hause stehen nur Übungen mit Kurzhanteln, Band und Körpergewicht im Plan.");
  if (w.ort === "ohne") aus.push("Ohne Geräte gibt es nur Übungen mit dem Körpergewicht. Ein Band für den Rücken hilft viel.");
  if (w.fokus?.length) {
    const namen = w.fokus.map((f) => FOKUS_NAME[f]).join(", ");
    aus.push(`Dein Fokus: ${namen}. Diese Übungen kommen in jeder passenden Einheit zuerst, solange du frisch bist. Danach geht es wie immer von schwer nach leicht.`);
    if (w.minuten <= KURZ_BIS_MIN && w.fokus.includes("arme")) aus.push("Weil Arme dein Fokus sind, stehen auch in kurzen Einheiten Bizeps und Trizeps mit zwei bis drei Sätzen ganz vorn. Die Zeit dafür kommt von den Beinen: dort gibt es weniger Sätze oder eine Beinübung weniger.");
    if (w.fokus.includes("rumpf")) aus.push("Core bleibt auch als Fokus am Ende der Einheit. Ein müder Rumpf macht jede schwere Übung danach unsicherer.");
  }
  if (w.tage === 1) aus.push("Einmal die Woche: jede große Bewegung einmal, ohne Isolation. Die Übungen bleiben über die Monate gleich, damit du an genau diesen stärker wirst.");
  if (w.tage === 2 && w.minuten > KURZ_BIS_MIN) aus.push("Bei zwei Tagen trainierst du jede Muskelgruppe einmal pro Woche mit Schwerpunkt. Ab drei Tagen wird jede Gruppe zweimal getroffen.");
  return aus;
}

export function pauseText(sek: number): string {
  if (sek < 90) return `${sek} s`;
  const min = sek / 60;
  return Number.isInteger(min) ? `${min} min` : `${String(min.toFixed(1)).replace(".", ",")} min`;
}

/** Eine Zeile je Übung, zum Weitergeben. */
export function uebungsplanText(plan: Uebungsplan): string {
  const zeilen: string[] = [];
  const w = plan.wunsch;
  const zielName = { muskel: "Muskelaufbau", kraft: "Kraft", fitness: "Fitness" }[w.ziel];
  zeilen.push(`Trainingsplan: ${w.tage} Tage, ${zielName}${w.deload ? ", Entlastung" : ""}`);
  for (const e of plan.einheiten) {
    zeilen.push("", `${e.titel} (${e.fokus}, etwa ${e.dauerMin} Min.)`);
    for (const p of e.positionen) {
      zeilen.push(`${p.name}: ${p.saetze} x ${p.wdh}, Pause ${pauseText(p.pauseSek)}, ${p.reserve} in Reserve`);
    }
  }
  return zeilen.join("\n");
}

/**
 * Rechnet Dauer und Wochensätze neu, nachdem jemand den Plan von Hand
 * geändert hat. Die Positionen bleiben, wie sie sind: eine Übung, die der
 * Nutzer selbst gewählt hat, wird nicht wieder herausgerechnet.
 */
export function planNachrechnen(plan: Uebungsplan, uebungen: PlanUebung[]): Uebungsplan {
  const nachId = new Map(uebungen.map((e) => [e.id, e]));
  const einheiten = plan.einheiten.map((e) => ({ ...e, dauerMin: dauerMin(e.positionen) }));
  const wochensaetze: Record<string, number> = {};
  for (const einheit of einheiten) {
    for (const p of einheit.positionen) {
      const gruppe = nachId.get(p.id)?.gruppe;
      if (gruppe) wochensaetze[gruppe] = (wochensaetze[gruppe] ?? 0) + p.saetze;
    }
  }
  return { ...plan, einheiten, wochensaetze, hinweise: hinweise(plan.wunsch, einheiten, wochensaetze) };
}

/**
 * Übungen, die eine Position ersetzen können: dasselbe Bewegungsmuster, am
 * Trainingsort machbar und ohne die angegebenen Beschwerden. Die eigene Stufe
 * zuerst, dann die nächste. Eine Übung, die schon in derselben Einheit steht,
 * fehlt, sonst stünde sie dort zweimal.
 */
export function alternativen(plan: Uebungsplan, einheit: number, id: string, uebungen: PlanUebung[]): PlanUebung[] {
  const alt = uebungen.find((e) => e.id === id);
  if (!alt) return [];
  const schon = new Set((plan.einheiten[einheit]?.positionen ?? []).map((p) => p.id));
  return uebungen
    .filter((e) => e.pattern === alt.pattern && !schon.has(e.id) && uebungErlaubt(e, plan.wunsch)
      && RANG[e.level] <= RANG[plan.wunsch.niveau] + 1
      && !zuSchwerZusammen(e.id, [...schon].filter((x) => x !== id)))
    .sort((a, b) => Math.abs(RANG[a.level] - RANG[plan.wunsch.niveau]) - Math.abs(RANG[b.level] - RANG[plan.wunsch.niveau]));
}

/** Die Dosis für eine Übung, die von Hand dazukommt. Dieselbe Regel wie beim Bauen. */
export function positionFuer(e: PlanUebung, w: PlanWunsch): PlanPosition {
  const platz: Platz = e.mechanics === "compound" ? "kniebeuge" : "bizeps";
  const d = dosis(e, platz, w);
  return { id: e.id, name: e.name, saetze: d.saetze, wdh: d.wdh, pauseSek: d.pauseSek, reserve: d.reserve };
}

/* ---------- Ein Training für heute ---------- */

export interface EinzelWunsch {
  minuten: number;
  /** Was heute drankommen soll. */
  gruppen: FokusGruppe[];
  niveau: PlanNiveau;
  ziel: PlanZiel;
  ort?: PlanOrt;
  beschwerden?: Beschwerde[];
  meiden?: string[];
  fokus?: FokusGruppe[];
  variante?: number;
  /**
   * Übungen vom letzten Mal, die bei "Neue Übungen" hinten anstehen. Nur
   * die Variante zu ändern tauschte zwei von sieben, weil der Abstand zum
   * eigenen Niveau schwerer wiegt als der Streuwert.
   */
  zuletzt?: string[];
  /**
   * Was der Nutzer in letzter Zeit wirklich gemacht hat, Kennung zu Gewicht,
   * siehe `bekannteUebungen`. Hat eine Partie bekannte Übungen, kommt für sie
   * nichts Neues in die Einheit.
   */
  bekannt?: Record<string, number>;
}

/** So weit zurück gilt eine Übung als eine, die jemand gerade macht. */
export const BEKANNT_TAGE = 42;

/**
 * Die Übungen aus dem Protokoll mit Gewicht: jedes Mal zählt, und was zwei
 * Wochen her ist, zählt halb. So steht vorn, was jemand oft und zuletzt
 * gemacht hat. Eine Regel der App.
 */
export function bekannteUebungen(log: Array<{ datum: string; uebung: string; saetze: unknown[] }>, heute: string): Record<string, number> {
  const aus: Record<string, number> = {};
  const gesehen = new Set<string>();
  for (const e of log) {
    const her = Math.round((Date.parse(`${heute}T12:00:00Z`) - Date.parse(`${e.datum}T12:00:00Z`)) / 86_400_000);
    if (!(her >= 0 && her <= BEKANNT_TAGE) || !e.saetze?.length || gesehen.has(`${e.datum}|${e.uebung}`)) continue;
    gesehen.add(`${e.datum}|${e.uebung}`);
    aus[e.uebung] = (aus[e.uebung] ?? 0) + 0.5 ** (her / 14);
  }
  return aus;
}

export const EINZEL_TITEL = "Training für heute";

/**
 * Was zu einer Partie gehört, damit sie ganz getroffen ist, in der Reihenfolge
 * der Schwere. Ein Platz mehrfach heisst: mehrere Übungen mit verschiedenem
 * Reiz, gewählt über `reizVon`. Beine und Po bleiben bei ihren zwei
 * Grundbewegungen, sonst wären 30 Minuten Beine keine Einheit mehr.
 */
const PFLICHT: Partial<Record<FokusGruppe, Platz[]>> = {
  ruecken: ["ziehen_v", "ziehen_h"],
  brust: ["druecken_h", "druecken_h"],
  schultern: ["druecken_v", "seitlich", "hintere"],
  bizeps: ["bizeps", "bizeps", "bizeps"],
  trizeps: ["trizeps", "trizeps"],
  arme: ["bizeps", "bizeps", "bizeps", "trizeps", "trizeps"],
  beine: ["kniebeuge", "huefte"],
  po: ["huefte"],
};

/**
 * Eine einzelne Einheit für heute, aus Zeit und den Partien, die diese Woche
 * noch fehlen. Für den Tag, an dem der Plan nicht passt: nur eine halbe
 * Stunde, und Push und Pull waren schon dran.
 *
 * Je Partie kommt zuerst ihr schwerster Platz, dann reihum die nächsten,
 * solange die Zeit reicht. Der Rumpf steht als Grundplatz da, wenn er
 * gewählt ist, und immer am Ende. Gerechnet wird mit `einheitBauen`, also
 * mit denselben Regeln wie im Wochenplan: Fokus zuerst, schwer vor leicht,
 * schweres Heben und Beugen nie zusammen, Einsteiger an geführte Geräte.
 *
 * Anders als im Wochenplan gibt es auch unter 45 Minuten Isolation, wenn
 * jemand nur Arme gewählt hat. Wer Arme sagt, will Arme, und für sie gibt es
 * keine Grundübung. Ob eine Isolation in die Zeit passt, entscheidet wie
 * sonst die Rechnung.
 */
export function einzeltrainingBauen(w: EinzelWunsch, uebungen: PlanUebung[]): PlanEinheit | null {
  const gruppen = [...new Set(w.gruppen)].filter((g) => FOKUS_PLAETZE[g]);
  if (!gruppen.length) return null;
  const ohneRumpf = gruppen.filter((g) => g !== "rumpf");
  // Die hintere Schulter ist eine Zugbewegung. Mit Brust und ohne Rücken ist
  // es ein Drücktag, dort fällt sie weg. Mit Rücken und ohne Schultern ist es
  // ein Zugtag, dort kommt sie dazu. Eine Regel von Coach Aaron.
  const drueckTag = gruppen.includes("brust") && !gruppen.includes("ruecken");
  // Umgekehrt ist es ein Zugtag, wenn Rücken dabei ist und weder Brust noch
  // Trizeps. Dann heisst Schultern nur die hintere Schulter: im Betrieb kam
  // "Pull mit Schultern" mit Schulterdrücken zurück, und ein Drücken hat an
  // einem Zugtag nichts verloren.
  const zugTag = gruppen.includes("ruecken") && !gruppen.includes("brust") && !gruppen.includes("trizeps");
  const erlaubtPlatz = (g: FokusGruppe, p: Platz) => !(drueckTag && p === "hintere") && !(zugTag && g === "schultern" && p !== "hintere");
  const listen = ohneRumpf.map((g) => FOKUS_PLAETZE[g].filter((p) => erlaubtPlatz(g, p)));
  if (gruppen.includes("ruecken") && !gruppen.includes("schultern") && !drueckTag) listen.push(["hintere"]);
  // Was zur ganzen Partie gehört, steht fest und fällt beim Kürzen nicht weg:
  // Rücken ist Latissimus und oberer Rücken, Bizeps drei Reize, Brust Mitte
  // und obere Brust. Welche Übung welchen Teil trifft, wählt `einheitBauen`
  // über `reizVon`, die Plätze wiederholen sich dafür.
  const plaetze: Platz[] = [];
  const geschuetzt: Platz[] = [];
  // Je Platz die grösste Zahl, die eine Partie verlangt: Beine und Po teilen
  // sich die Hüftübung und bekommen nicht zwei.
  const noetig = new Map<Platz, number>();
  for (const g of ohneRumpf) {
    const pflicht = (PFLICHT[g] ?? [FOKUS_PLAETZE[g][0] as Platz]).filter((p) => erlaubtPlatz(g, p));
    const zahl = new Map<Platz, number>();
    for (const p of pflicht) zahl.set(p, (zahl.get(p) ?? 0) + 1);
    for (const [p, n] of zahl) noetig.set(p, Math.max(noetig.get(p) ?? 0, n));
  }
  for (const [p, n] of noetig) { for (let i = 0; i < n; i++) plaetze.push(p); geschuetzt.push(p); }
  if (gruppen.includes("ruecken") && !gruppen.includes("schultern") && !drueckTag) plaetze.push("hintere");
  const extra: Platz[] = [];
  const nehmen = (ziel: Platz[], p: Platz | undefined) => { if (p && !plaetze.includes(p) && !extra.includes(p)) ziel.push(p); };
  const tiefe = Math.max(0, ...listen.map((l) => l.length));
  for (let i = 1; i < tiefe; i++) for (const l of listen) nehmen(extra, l[i]);
  // Ein zweiter Durchgang mit denselben Plätzen und anderen Übungen, falls
  // noch Zeit ist. Sonst wären 30 Minuten Arme nach zwei Übungen zu Ende.
  // Im zweiten Durchgang nur der Hauptplatz je Partie. Zweimal Seitheben
  // oder zwei Flys in einer Einheit sind derselbe Reiz zweimal, eine zweite
  // Drückübung oder ein zweiter Trizeps nicht. Kleine Partien zuerst: nach
  // zwei Drückübungen bringt ein zweiter Trizeps mehr als ein zweites
  // Schulterdrücken. Eine Regel von Coach Aaron.
  const einmal: ReadonlySet<Platz> = new Set<Platz>(["seitlich", "hintere", "brust_iso"]);
  // Beim Rücken kommt im zweiten Durchgang ein Rudern und kein zweiter
  // Klimmzug: nach Klimmzug und Rudern stand sonst ein Klimmzug eng neben
  // dem Klimmzug im Untergriff, fast derselbe Reiz, und der Rücken bekam
  // zwei Züge von oben und nur einen waagerecht. Eine Regel der App.
  const zweiter = (l: Platz[]) => (l[0] === "ziehen_v" && l.includes("ziehen_h") ? "ziehen_h" : l[0]);
  for (const l of [...listen].sort((a, b) => a.length - b.length)) if (l[0] && !einmal.has(l[0])) extra.push(zweiter(l) as Platz);
  // Ein Armtag hat dank der festen Plätze drei Bizeps und zwei Trizepsübungen,
  // der zweite Durchgang füllt die Zeit. Ein dritter war nur nötig, als jede
  // Partie einen Platz kannte.
  if (gruppen.includes("rumpf")) plaetze.push("rumpf");
  // Der Fokus aus dem Wochenplan ordnet hier nur, was gewählt ist. Im Betrieb
  // stand bei Brust, Schultern und Trizeps ein Klimmzug ganz oben, weil Rücken
  // der Fokus des Plans war. Wer Partien antippt, bekommt genau diese.
  const fokus = (w.fokus ?? []).flatMap((f) => (f === "arme" ? (["arme", "bizeps", "trizeps"] as FokusGruppe[]) : [f])).filter((f) => gruppen.includes(f));
  const wunsch: PlanWunsch = {
    tage: 1, minuten: w.minuten, niveau: w.niveau, ziel: w.ziel, ort: w.ort, beschwerden: w.beschwerden,
    meiden: w.meiden, fokus, variante: w.variante ?? 0,
  };
  const bekannt = w.bekannt ?? {};
  // Was er schon macht, darf er auch, egal welche Stufe in der Datenbank steht.
  const erlaubt = uebungen.filter((e) => (bekannt[e.id] || (vonSelbst(e, wunsch.ort) && RANG[e.level] <= RANG[w.niveau])) && uebungErlaubt(e, wunsch));
  // Neues nur für Partien, zu denen im Protokoll nichts steht. Im Betrieb kam
  // auf "orientier dich an den letzten Trainings" ein Push Press und ein Curl,
  // die er nie gemacht hatte, weil hier niemand ins Protokoll sah.
  const trifft = (e: PlanUebung, g: FokusGruppe) => FOKUS_PLAETZE[g].some((p) => erlaubtPlatz(g, p) && PASST[p](e));
  const offen = gruppen.filter((g) => !erlaubt.some((e) => bekannt[e.id] && trifft(e, g)));
  const nurBekannt = !Object.keys(bekannt).length ? erlaubt : erlaubt.filter((e) => bekannt[e.id] || offen.some((g) => trifft(e, g)));
  const vorlage: Tagesvorlage = { titel: EINZEL_TITEL, fokus: gruppen.map((g) => FOKUS_NAME[g]).join(", "), plaetze, extra, geschuetzt };
  const bauen = (liste: PlanUebung[]) => einheitBauen(vorlage, {
    wunsch, erlaubt: liste, bekannt, imPlan: new Map((w.zuletzt ?? []).map((id) => [id, 1])), kurz: false, einsteiger: w.niveau === "beginner", variante: w.variante ?? 0,
  });
  let einheit = bauen(nurBekannt);
  // Steht im Protokoll so wenig, dass keine halbe Einheit herauskommt, füllt
  // Neues auf, hinter allem Bekannten. Der Aufrufer sagt dazu, was neu ist.
  if (nurBekannt.length < erlaubt.length && einheit.dauerMin < w.minuten * 0.6) einheit = bauen(erlaubt);
  // Ein fehlender Platz heisst hier nicht, dass die Partie fehlt: wer nur
  // Klimmzüge macht, hat Rücken trainiert.
  if (Object.keys(bekannt).length) {
    const drin = einheit.positionen.map((p) => uebungen.find((e) => e.id === p.id)).filter((e): e is PlanUebung => Boolean(e));
    einheit.fokus = gruppen.filter((g) => drin.some((e) => trifft(e, g))).map((g) => FOKUS_NAME[g]).join(", ");
  }
  return einheit.positionen.length ? einheit : null;
}

/** Welche Partie ein Bewegungsmuster vor allem trifft. Für den Blick auf die Woche. */
const MUSTER_PARTIE: Record<string, FokusGruppe> = {
  knee_dominant: "beine", unilateral_legs: "beine", knee_flexion: "beine", calves: "beine", plyometric: "beine",
  hip_dominant: "po", hip_abd_add: "po",
  horizontal_push: "brust", incline_push: "brust", chest_isolation: "brust",
  vertical_push: "schultern", shoulder_isolation: "schultern",
  horizontal_pull: "ruecken", vertical_pull: "ruecken",
  elbow_flexion: "bizeps", elbow_extension: "trizeps",
};

/**
 * Sätze je Partie in der laufenden Woche, ab Montag, aus dem Protokoll. Was
 * die Uhr als Training meldet, trägt keine Übungen und zählt hier nicht: aus
 * "60 Minuten Krafttraining" lässt sich nicht ablesen, ob es Beine waren.
 */
export function wocheTrainiert(
  log: Array<{ datum: string; uebung: string; saetze: unknown[] }>,
  uebungen: PlanUebung[],
  heute: string,
): Partial<Record<FokusGruppe, number>> {
  const d = new Date(`${heute}T12:00:00Z`);
  const montag = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 86_400_000).toISOString().slice(0, 10);
  const nachId = new Map(uebungen.map((e) => [e.id, e]));
  const aus: Partial<Record<FokusGruppe, number>> = {};
  for (const e of log) {
    if (e.datum < montag || e.datum > heute) continue;
    const u = nachId.get(e.uebung);
    if (!u) continue;
    const partie = u.pattern.startsWith("core_") ? "rumpf" : MUSTER_PARTIE[u.pattern];
    if (partie) aus[partie] = (aus[partie] ?? 0) + e.saetze.length;
  }
  return aus;
}

/** Was diese Woche noch fehlt, in der festen Reihenfolge der Partien. */
export function fehlendePartien(trainiert: Partial<Record<FokusGruppe, number>>): FokusGruppe[] {
  return PARTIEN.filter((g) => !trainiert[g]);
}
