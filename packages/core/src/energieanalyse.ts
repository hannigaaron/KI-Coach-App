/**
 * Warum die Energie niedrig ist, und was sich daran ändern lässt.
 *
 * Die Antwort auf die Frage um 14 Uhr war bisher ein Satz zur letzten
 * Mahlzeit. Ein Einbruch hat meist mehrere Gründe, und erst der Vergleich
 * über Tage zeigt, welcher bei dieser Person wiederkehrt. Deshalb zwei
 * Teile: `ursachenFinden` prüft einen Tag gegen feste Regeln, `energieMuster`
 * zählt über die Tage, welche Ursache an den schwachen Tagen öfter dastand
 * als an den guten.
 *
 * Jede Ursache hängt an einer Zahl aus der App. Fehlt die Zahl, etwa der
 * Schlaf ohne Uhr, wird die Ursache nicht geraten, sie fällt weg. Die
 * Schwellen sind Regeln der App und keine Studie, und das steht in der
 * Oberfläche. Ein Zusammenhang über Tage ist keine Ursache.
 */

export type UrsacheId =
  | "schlafdauer" | "tiefschlaf" | "schlafqualitaet" | "abstand"
  | "menge" | "kohlenhydrate" | "spaetEssen" | "wasser";

export interface EnergieMahlzeit {
  /** Uhrzeit HH:MM. */
  uhr: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
}

export interface EnergieLage {
  /** Minuten seit Mitternacht, zu dem die Energie angegeben wurde. */
  jetztMin: number;
  /** Mahlzeiten des Tages bis dahin. */
  mahlzeiten: EnergieMahlzeit[];
  /** Uhrzeit der letzten Mahlzeit von gestern in Minuten, null ohne Eintrag. */
  gesternLetzteMin: number | null;
  zielKcal: number;
  zielWasserMl: number;
  wasserMl: number;
  schlaf: {
    /** Schlafdauer der letzten Nacht, null ohne Uhr. */
    min: number | null;
    zielMin: number;
    /** Tiefschlaf in Prozent des Schlafs, null ohne Phasen. */
    tiefProzent: number | null;
    /** Qualität aus dem Morgen Check-in, 1 bis 10. */
    qualitaet: number | null;
  };
}

export interface Ursache {
  id: UrsacheId;
  titel: string;
  /** Die Zahl dahinter, ein Satz. */
  zahl: string;
  /** Was sich ändern lässt, ein Satz. */
  tipp: string;
}

/** Ab dieser Uhrzeit gilt die letzte Mahlzeit von gestern als spät. */
export const SPAET_ESSEN_AB_MIN = 21 * 60 + 30;
/** Tiefschlaf unter diesem Anteil liegt unter der üblichen Spanne (Ohayon 2004). */
export const TIEF_MIN_PROZENT = 13;

const minuten = (uhr: string): number | null => {
  const t = /^(\d{1,2}):(\d{2})$/.exec(uhr || "");
  return t ? Number(t[1]) * 60 + Number(t[2]) : null;
};

const dauer = (min: number) => `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, "0")} min`;

/** Reihenfolge, in der Ursachen genannt werden: Schlaf trägt den ganzen Tag. */
const RANG: UrsacheId[] = [
  "schlafdauer", "tiefschlaf", "abstand", "menge", "kohlenhydrate", "spaetEssen", "wasser", "schlafqualitaet",
];

export function ursachenFinden(l: EnergieLage): Ursache[] {
  const funde: Ursache[] = [];
  const s = l.schlaf;

  if (s.min !== null && s.min > 0 && (s.min < 360 || s.zielMin - s.min >= 60)) {
    funde.push({
      id: "schlafdauer",
      titel: "Zu wenig Schlaf",
      zahl: `Letzte Nacht ${dauer(s.min)}, dein Ziel ist ${dauer(s.zielMin)}.`,
      tipp: "Geh heute 45 Minuten früher ins Bett. Trink den letzten Kaffee neun Stunden vor der Schlafenszeit.",
    });
  }

  if (s.tiefProzent !== null && s.tiefProzent < TIEF_MIN_PROZENT) {
    funde.push({
      id: "tiefschlaf",
      titel: "Wenig Tiefschlaf",
      zahl: `${s.tiefProzent} Prozent Tiefschlaf, üblich sind ab ${TIEF_MIN_PROZENT}. Uhren messen Phasen nur ungefähr.`,
      tipp: "Kein Alkohol und kein spätes schweres Essen. Zimmer kühl und dunkel, feste Schlafenszeit.",
    });
  }

  // Letzte Mahlzeit vor der Angabe und ihr Abstand.
  const bis = l.mahlzeiten.filter((m) => (minuten(m.uhr) ?? 0) <= l.jetztMin);
  const letzte = bis[bis.length - 1];
  const letzteMin = letzte ? minuten(letzte.uhr) : null;
  if (letzte && letzteMin !== null) {
    const stunden = (l.jetztMin - letzteMin) / 60;
    if (stunden >= 5) {
      funde.push({
        id: "abstand",
        titel: "Zu lange nichts gegessen",
        zahl: `Die letzte Mahlzeit war vor etwa ${Math.round(stunden)} Stunden.`,
        tipp: "Iss alle vier bis fünf Stunden etwas mit 25 bis 30 g Protein.",
      });
    }
  }

  // Die grösste Mahlzeit des Tages bis dahin.
  const gross = [...bis].sort((a, b) => b.kcal - a.kcal)[0];
  if (gross && l.zielKcal > 0 && gross.kcal / l.zielKcal >= 0.4) {
    const anteil = Math.round((gross.kcal / l.zielKcal) * 100);
    funde.push({
      id: "menge",
      titel: "Zu viel auf einmal",
      zahl: `${Math.round(gross.kcal)} kcal um ${gross.uhr}, das sind ${anteil} Prozent deines Tagesziels.`,
      tipp: `Teil so eine Mahlzeit: etwa ${Math.round(l.zielKcal * 0.3)} kcal sofort, den Rest zwei Stunden später.`,
    });
  }

  // Mittags zählt für die Kohlenhydrate: 11 bis 15 Uhr.
  const mittag = bis.filter((m) => {
    const t = minuten(m.uhr);
    return t !== null && t >= 11 * 60 && t <= 15 * 60;
  }).sort((a, b) => b.kcal - a.kcal)[0];
  if (mittag && mittag.kcal > 0) {
    const anteil = (mittag.carbsG * 4) / mittag.kcal;
    if (anteil >= 0.55 && mittag.proteinG < 30) {
      funde.push({
        id: "kohlenhydrate",
        titel: "Mittags viele Kohlenhydrate",
        zahl: `${Math.round(anteil * 100)} Prozent der Kalorien aus Kohlenhydraten, nur ${Math.round(mittag.proteinG)} g Protein.`,
        tipp: `Nimm mittags ${Math.max(15, Math.round(35 - mittag.proteinG))} g Protein mehr und etwas weniger Reis, Nudeln oder Brot.`,
      });
    }
  }

  if (l.gesternLetzteMin !== null && l.gesternLetzteMin >= SPAET_ESSEN_AB_MIN) {
    const h = Math.floor(l.gesternLetzteMin / 60) % 24;
    const m = l.gesternLetzteMin % 60;
    funde.push({
      id: "spaetEssen",
      titel: "Gestern spät gegessen",
      zahl: `Die letzte Mahlzeit gestern war um ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}.`,
      tipp: "Iss die letzte grosse Mahlzeit mindestens drei Stunden vor dem Schlafen.",
    });
  }

  const wasserSoll = Math.round(l.zielWasserMl * 0.5);
  if (wasserSoll > 0 && l.wasserMl < wasserSoll * 0.6) {
    funde.push({
      id: "wasser",
      titel: "Zu wenig getrunken",
      zahl: `${l.wasserMl} ml von ${l.zielWasserMl} ml.`,
      tipp: `Trink jetzt ${Math.min(750, wasserSoll - l.wasserMl)} ml und stell dir eine Flasche sichtbar hin.`,
    });
  }

  // Die Schlafqualität nur, wenn die Uhr nichts Besseres hat.
  if (
    s.qualitaet !== null && s.qualitaet < 5 &&
    !funde.some((f) => f.id === "schlafdauer" || f.id === "tiefschlaf")
  ) {
    funde.push({
      id: "schlafqualitaet",
      titel: "Schlecht geschlafen",
      zahl: `Deine Schlafqualität heute früh: ${s.qualitaet} von 10.`,
      tipp: "Geh heute früher ins Bett und lass das Handy 60 Minuten vorher weg.",
    });
  }

  return funde.sort((a, b) => RANG.indexOf(a.id) - RANG.indexOf(b.id));
}

export interface EnergieTag {
  energie: number;
  ursachen: UrsacheId[];
}

export interface EnergieMuster {
  id: UrsacheId;
  titel: string;
  /** An so vielen schwachen Tagen stand die Ursache da. */
  schwach: number;
  schwacheTage: number;
  /** An so vielen guten Tagen. */
  gut: number;
  guteTage: number;
  satz: string;
}

const TITEL: Record<UrsacheId, string> = {
  schlafdauer: "zu wenig Schlaf",
  tiefschlaf: "wenig Tiefschlaf",
  schlafqualitaet: "schlechter Schlaf",
  abstand: "lange ohne Essen",
  menge: "eine sehr grosse Mahlzeit",
  kohlenhydrate: "viele Kohlenhydrate mittags",
  spaetEssen: "spätes Essen am Vorabend",
  wasser: "zu wenig Wasser",
};

/**
 * Welche Ursache an schwachen Tagen auffällig oft dastand.
 *
 * Schwach heisst unter 5 von 10. Gerechnet wird erst ab drei schwachen und
 * drei guten Tagen: darunter ist es Zufall. Eine Ursache zählt, wenn sie an
 * mindestens zwei Dritteln der schwachen Tage dastand und an höchstens einem
 * Drittel der guten. Genannt wird nur die mit dem grössten Abstand.
 */
export function energieMuster(tage: EnergieTag[]): EnergieMuster | null {
  const schwach = tage.filter((t) => t.energie < 5);
  const gut = tage.filter((t) => t.energie >= 5);
  if (schwach.length < 3 || gut.length < 3) return null;

  let beste: EnergieMuster | null = null;
  let abstand = 0;
  for (const id of Object.keys(TITEL) as UrsacheId[]) {
    const s = schwach.filter((t) => t.ursachen.includes(id)).length;
    const g = gut.filter((t) => t.ursachen.includes(id)).length;
    const a = s / schwach.length - g / gut.length;
    if (s / schwach.length >= 2 / 3 && g / gut.length <= 1 / 3 && a > abstand) {
      abstand = a;
      beste = {
        id, titel: TITEL[id], schwach: s, schwacheTage: schwach.length, gut: g, guteTage: gut.length,
        satz: `An ${s} von ${schwach.length} Tagen mit niedriger Energie stand ${TITEL[id]} da, an guten Tagen an ${g} von ${gut.length}. Das ist ein Zusammenhang und keine Ursache.`,
      };
    }
  }
  return beste;
}

export interface EnergieAnalyse {
  energie: number;
  niedrig: boolean;
  /** Höchstens drei, die wichtigste zuerst. */
  ursachen: Ursache[];
  /** Wie viele Ursachen es insgesamt waren. */
  weitere: number;
  muster: EnergieMuster | null;
}

export function energieAnalyse(energie: number, lage: EnergieLage, verlauf: EnergieTag[] = []): EnergieAnalyse {
  const niedrig = energie < 5;
  const alle = niedrig ? ursachenFinden(lage) : [];
  // Der heutige Tag zählt im Muster mit, auch wenn er noch nicht im Verlauf steht.
  const tage = [...verlauf, { energie, ursachen: ursachenFinden(lage).map((u) => u.id) }];
  return {
    energie,
    niedrig,
    ursachen: alle.slice(0, 3),
    weitere: Math.max(0, alle.length - 3),
    muster: energieMuster(tage),
  };
}
