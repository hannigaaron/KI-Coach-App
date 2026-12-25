/**
 * Die Abendroutine und der Blick auf die letzten Nächte.
 *
 * Abends, 90 Minuten vor der Schlafenszeit des Tages, kommt die Mitteilung.
 * Ein Tipp darauf öffnet den Ablauf bis zum Schlafen mit Uhrzeiten und die
 * Stunden bis zum Wecker. Morgens stehen geplanter und tatsächlicher Schlaf
 * der letzten sieben Nächte nebeneinander, mit einem Tipp für heute Abend.
 *
 * Der Ablauf ist eine Regel von Coach Aaron, keine Studie. Gestützt ist nur
 * die Untergrenze: mindestens sieben Stunden Schlaf für Erwachsene, Watson
 * und andere, Konsens von AASM und SRS, Sleep 2015. Die übrigen Zeiten sind
 * Abstände, damit die Schritte nicht übereinanderliegen.
 */

/** Wie viele Minuten vor der Schlafenszeit die Mitteilung kommt. */
export const ABEND_VORLAUF_MIN = 90;

/** Untergrenze nach Watson und andere 2015, in Minuten. */
export const SCHLAF_MINDESTENS_MIN = 7 * 60;

export interface AbendSchritt {
  id: string;
  uhrzeit: string;
  titel: string;
  /** Zwei Wörter für die Karte im Abendbriefing, wo kein ganzer Satz hingehört. */
  kurz: string;
  text: string;
}

export interface Abendplan {
  /** Uhrzeit der Mitteilung. */
  start: string;
  schlafenszeit: string;
  wecker: string;
  /** Minuten von der Schlafenszeit bis zum Wecker am Morgen danach. */
  schlafMinuten: number;
  schritte: AbendSchritt[];
  /** Nur gesetzt, wenn ein später Termin den Ablauf verschiebt. */
  nachTermin?: { titel: string; ende: string; schlafSpaeter: boolean };
}

/** Der letzte Termin des Abends. `ende` in Minuten ab Mitternacht des Tages, auch über 1440. */
export interface SpaeterTermin { titel: string; ende: number; training: boolean }

/** Bis hierhin nach dem Training runterkommen: Stutz und andere, Sports Medicine 2019. */
const NACH_TRAINING_MIN = 60;
/** Nach jedem anderen Termin, für Heimweg und Umziehen. Regel der App. */
const NACH_TERMIN_MIN = 45;
/** So lange nach dem Ende beginnt der erste Schritt. */
const ANKOMMEN_MIN = 15;

const minuten = (u: string): number => {
  const [h = 0, m = 0] = u.split(":").map(Number);
  return h * 60 + m;
};

const uhrzeit = (m: number): string => {
  const t = ((m % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

/** Minuten von der Schlafenszeit bis zum Wecker, über Mitternacht gerechnet. */
export function schlafDauer(schlafenszeit: string, wecker: string): number {
  const d = minuten(wecker) - minuten(schlafenszeit);
  return d <= 0 ? d + 1440 : d;
}

/** "7 h 45", "8 h", "31 min". */
export function stundenText(min: number): string {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (!h) return `${m} min`;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
}

/**
 * Der Ablauf für einen Abend. `schlafenszeit` ist die dieses Tages, `wecker`
 * die Aufstehzeit des nächsten Tages: wer freitags spät ins Bett geht,
 * steht samstags anders auf als donnerstags.
 */
export function abendplan(schlafenszeitSoll: string, wecker: string, spaet?: SpaeterTermin | null): Abendplan {
  // Schlafen nach Mitternacht gehört noch zu diesem Abend.
  const soll = minuten(schlafenszeitSoll) + (minuten(schlafenszeitSoll) < 12 * 60 ? 1440 : 0);
  // Um 22 Uhr vom Training und um 22 Uhr "Handy weg": der Ablauf rückt hinter
  // den Termin und wird kürzer. Reicht die Zeit nicht, wird es später, und das
  // steht dann auch so da, statt eine Zeit zu versprechen, die niemand hält.
  const s = spaet ? Math.max(soll, spaet.ende + (spaet.training ? NACH_TRAINING_MIN : NACH_TERMIN_MIN)) : soll;
  const erster = spaet ? Math.max(s - 75, spaet.ende + ANKOMMEN_MIN) : s - 75;
  const enger = (s - erster) / 75;
  const vor = (min: number): string => uhrzeit(enger < 1 ? Math.round((s - min * enger) / 5) * 5 : s - min);
  const schlafenszeit = uhrzeit(s);
  const start = spaet ? Math.max(s - ABEND_VORLAUF_MIN, spaet.ende + 5) : s - ABEND_VORLAUF_MIN;
  const verschoben = Boolean(spaet) && (s > soll || enger < 1);
  return {
    ...(spaet && verschoben ? { nachTermin: { titel: spaet.titel, ende: uhrzeit(spaet.ende), schlafSpaeter: s > soll } } : {}),
    start: uhrzeit(start),
    schlafenszeit,
    wecker,
    schlafMinuten: schlafDauer(schlafenszeit, wecker),
    schritte: [
      { id: "fruehstueck", kurz: "Frühstück hinrichten", uhrzeit: vor(75), titel: "Frühstück für morgen hinrichten", text: "Was morgens schon dasteht, wird gegessen, statt übersprungen." },
      { id: "handy", kurz: "Handy weg", uhrzeit: vor(60), titel: "Handy weg, Blaulicht runter", text: "Das Handy lädt außerhalb vom Bett." },
      { id: "supplements", kurz: "Supplements", uhrzeit: vor(55), titel: "Supplements nehmen", text: "Deine abendlichen Supplements." },
      { id: "lueften", kurz: "Lüften", uhrzeit: vor(50), titel: "Zimmer lüften", text: "Fenster auf, kühl schläft es sich leichter ein." },
      { id: "licht", kurz: "Licht dimmen", uhrzeit: vor(45), titel: "Licht dimmen", text: "Nur noch warmes, gedimmtes Licht." },
      { id: "ruhe", kurz: "Lesen oder Journal", uhrzeit: vor(40), titel: "Lesen, Journal oder Meditation", text: "Was dich runterbringt, ohne Bildschirm." },
      { id: "schlafen", kurz: "Schlafen", uhrzeit: schlafenszeit, titel: "Schlafen", text: `Wecker auf ${wecker}.` },
    ],
  };
}

/** Warum der Abend anders läuft, ein Satz mit dem Termin aus dem Kalender. Leer an normalen Abenden. */
export function nachTerminText(plan: Pick<Abendplan, "nachTermin" | "schlafenszeit">): string {
  const n = plan.nachTermin;
  if (!n) return "";
  return n.schlafSpaeter
    ? `„${n.titel}“ geht bis ${n.ende}, deshalb heute erst um ${plan.schlafenszeit} ins Bett.`
    : `„${n.titel}“ geht bis ${n.ende}, danach die kurze Routine.`;
}

/** Eine Nacht: geplant aus dem Profil, tatsächlich aus Apple Health oder dem Zubettgehen in der App. */
export interface Nacht {
  /** Der Abend, an dem die Nacht beginnt. */
  tag: string;
  geplantMin: number;
  /** null, wenn für diese Nacht nichts gemessen ist. */
  tatsaechlichMin: number | null;
  quelle: "health" | "app" | null;
  /** Minuten, die das Zubettgehen nach der geplanten Zeit lag, wenn bekannt. */
  spaeterMin: number | null;
}

export interface SchlafWoche {
  naechte: Nacht[];
  geplantSchnitt: number;
  tatsaechlichSchnitt: number | null;
  gemessen: number;
  /** Tatsächlich minus geplant, im Schnitt der gemessenen Nächte. */
  abweichung: number | null;
  tipp: string;
}

const schnitt = (z: number[]): number => Math.round(z.reduce((a, b) => a + b, 0) / z.length);

/**
 * Fasst die Nächte zusammen und wählt einen Tipp. Genannt wird nur, was
 * gemessen ist: ohne gemessene Nacht gibt es keinen Vergleich, nur den Plan.
 */
export function schlafWoche(naechte: Nacht[]): SchlafWoche {
  const geplantSchnitt = naechte.length ? schnitt(naechte.map((n) => n.geplantMin)) : 0;
  const gemessene = naechte.filter((n) => n.tatsaechlichMin !== null);
  const tatsaechlichSchnitt = gemessene.length ? schnitt(gemessene.map((n) => n.tatsaechlichMin as number)) : null;
  const abweichung = gemessene.length
    ? schnitt(gemessene.map((n) => (n.tatsaechlichMin as number) - n.geplantMin))
    : null;
  const spaet = naechte.filter((n) => n.spaeterMin !== null).map((n) => n.spaeterMin as number);
  const spaetSchnitt = spaet.length >= 2 ? schnitt(spaet) : null;

  let tipp: string;
  if (geplantSchnitt && geplantSchnitt < SCHLAF_MINDESTENS_MIN) {
    tipp = `Dein Plan selbst gibt dir nur ${stundenText(geplantSchnitt)}. Empfohlen sind mindestens 7 Stunden. Leg deine Schlafenszeit 30 Minuten früher.`;
  } else if (spaetSchnitt !== null && spaetSchnitt >= 20) {
    tipp = `Du gehst im Schnitt ${spaetSchnitt} Minuten später ins Bett als geplant. Leg heute das Handy schon bei der Mitteilung weg, nicht erst eine halbe Stunde später.`;
  } else if (abweichung !== null && abweichung <= -45) {
    tipp = `Dir fehlen im Schnitt ${stundenText(-abweichung)} je Nacht. Heute Abend zählt ein Schritt: um die geplante Zeit im Bett, das Handy nicht im Schlafzimmer.`;
  } else if (abweichung !== null) {
    tipp = "Du schläfst ungefähr so, wie du es dir vorgenommen hast. Bleib heute Abend bei deinem Ablauf.";
  } else {
    tipp = "Für die letzten Nächte ist kein Schlaf gemessen. Mit Apple Health oder dem Knopf \"Ich geh jetzt schlafen\" am Abend siehst du hier, wie es wirklich war.";
  }
  return { naechte, geplantSchnitt, tatsaechlichSchnitt, gemessen: gemessene.length, abweichung, tipp };
}

/** Wie viele Minuten `ist` nach `soll` liegt, um Mitternacht herum gerechnet, zwischen -12 und +12 Stunden. */
export function spaeterAls(soll: string, ist: string): number {
  let d = minuten(ist) - minuten(soll);
  if (d > 720) d -= 1440;
  if (d < -720) d += 1440;
  return d;
}

export interface Schlafbedarf {
  /** Das Ziel aus dem eigenen Plan, nie unter sieben Stunden. */
  basisMin: number;
  /** Zuschlag aus dem Defizit der letzten Nächte. */
  schuldMin: number;
  /** Zuschlag aus der Trainingsbelastung der Woche. */
  belastungMin: number;
  bedarfMin: number;
  /** Wann du ins Bett gehst, damit der Bedarf bis zum Wecker reicht, mit Zeit zum Einschlafen. */
  schlafenszeit: string;
  wecker: string;
  /** Wie viele gemessene Nächte in die Schuld eingingen. */
  naechte: number;
  satz: string;
}

/** Zeit bis zum Einschlafen, die in der empfohlenen Schlafenszeit steckt. */
export const EINSCHLAF_MIN = 15;

/**
 * Wie viel Schlaf heute Nacht gebraucht wird und wann du dafür ins Bett gehst.
 *
 * Ein Schlafbedarf aus drei Teilen: dein Ziel, ein Viertel des Defizits der
 * letzten gemessenen Nächte (höchstens 60 Minuten) und 15 oder 30 Minuten
 * mehr nach einer Woche, die über deinem Schnitt lag. Die Teile sind Regeln
 * der App, keine Studie. Gestützt ist nur die Richtung: Schlafschuld lässt
 * sich über mehrere Nächte teilweise abbauen, und nach hoher Belastung
 * braucht der Körper eher mehr Schlaf (Watson und andere 2015, Consensus
 * Statement von AASM und SRS). Ohne drei gemessene Nächte gibt es keine
 * Schuld, nur das Ziel. Gezählt wird nur Schlaf aus Apple Health: Zeit im Bett
 * wäre mehr als geschlafen und ergäbe weniger Schuld, als es gibt.
 */
export function schlafbedarf(
  naechte: Nacht[],
  zielMin: number,
  wecker: string,
  belastungVerhaeltnis: number | null = null,
): Schlafbedarf {
  const basisMin = Math.max(SCHLAF_MINDESTENS_MIN, Math.min(600, Math.round(zielMin)));
  const gemessen = naechte.filter((n) => n.quelle === "health" && n.tatsaechlichMin !== null);
  const defizit = gemessen.reduce((s, n) => s + Math.max(0, basisMin - (n.tatsaechlichMin as number)), 0);
  const schuldMin = gemessen.length >= 3 ? Math.min(60, Math.round(defizit / 4 / 5) * 5) : 0;
  const belastungMin = belastungVerhaeltnis === null ? 0 : belastungVerhaeltnis >= 1.3 ? 30 : belastungVerhaeltnis >= 1.1 ? 15 : 0;
  const bedarfMin = Math.min(600, basisMin + schuldMin + belastungMin);
  const rund5 = Math.round((minuten(wecker) - bedarfMin - EINSCHLAF_MIN) / 5) * 5;
  const schlafenszeit = uhrzeit(rund5);
  const teile: string[] = [];
  if (schuldMin) teile.push(`${schuldMin} min für das Defizit der letzten Nächte`);
  if (belastungMin) teile.push(`${belastungMin} min wegen einer Woche über deinem Trainingsschnitt`);
  const satz = teile.length
    ? `Heute Nacht brauchst du ${stundenText(bedarfMin)}: dein Ziel ${stundenText(basisMin)} plus ${teile.join(" und ")}. Geh um ${schlafenszeit} ins Bett.`
    : `Heute Nacht reichen ${stundenText(bedarfMin)}, dein Ziel. Geh um ${schlafenszeit} ins Bett.`;
  return { basisMin, schuldMin, belastungMin, bedarfMin, schlafenszeit, wecker, naechte: gemessen.length, satz };
}
