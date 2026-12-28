/**
 * Eine Nacht aus Apple Health: Phasen, Effizienz und ein Schlafwert.
 *
 * Die Phasen kommen von der Uhr oder dem Ring, nicht aus einem Schlaflabor.
 * Wearables erkennen Schlaf und Wachsein recht gut, die einzelnen Phasen
 * deutlich schlechter (de Zambotti und andere, Med Sci Sports Exerc 2019,
 * Chinoy und andere, Sleep 2021). Der Wert ist deshalb eine Zusammenfassung
 * und keine Diagnose, und das steht in jeder Ausgabe.
 *
 * Was die fünf Teile messen und woher die Grenzen kommen:
 *
 * Dauer 45. Voll ab dem Ziel, nie unter sieben Stunden (Watson und andere,
 * Konsens von AASM und SRS, Sleep 2015). Sechs Stunden geben die halben
 * Punkte: unter sechs rät die National Sleep Foundation ab (Hirshkowitz und
 * andere, Sleep Health 2015), und zwei Wochen mit sechs Stunden im Bett
 * kosteten so viel Leistung wie bis zu zwei durchwachte Nächte (Van Dongen
 * und andere, Sleep 2003). Vier Stunden, die kürzeste Gruppe dort, geben null.
 *
 * Rhythmus 20. Die Einschlafzeit gegen die eigene übliche. Regelmässigkeit
 * sagt die Sterblichkeit besser voraus als die Dauer (Windred und andere,
 * Sleep 2024). Bis 30 Minuten Streuung ist die Vergleichsgruppe, über 90
 * die mit dem höchsten Risiko (Huang und andere, JACC 2020).
 *
 * Ruhe 15. Wach nach dem Einschlafen: bis 20 Minuten gilt als gut, ab 41
 * nicht mehr (Ohayon und andere, Sleep Health 2017). Null bei 60.
 *
 * Tiefschlaf 10 und REM 10. Gut sind ab 16 und ab 21 Prozent (Ohayon 2017),
 * hier als MINUTEN einer Nacht von sieben Stunden: ein guter Anteil an einer
 * zu kurzen Nacht ist trotzdem zu wenig. Vorher zählte der Anteil, und sechs
 * Stunden mit 45 Minuten Tiefschlaf bekamen 13 von 15 Punkten und Index 92.
 * Sie wiegen wenig, weil die Uhr sie schlecht misst: die Apple Watch
 * unterschätzt Tiefschlaf im Schnitt um 43 Minuten (Robbins und andere,
 * Sensors 2024), und für die Phasen war sich auch das Gremium kaum einig.
 *
 * Die Grenzen sind belegt, die Gewichtung ist eine Regel der App. Die
 * Spannen im hellen Band sind Richtwerte nach Ohayon und andere, Sleep 2004.
 */

export type Phase = "d" | "r" | "c" | "w";

export interface SchlafNacht {
  tag: string;
  /** Beginn und Ende in Millisekunden. */
  beginn: number;
  ende: number;
  tiefMin: number;
  remMin: number;
  kernMin: number;
  wachMin: number;
  wachPhasen: number;
  /** Name der App, aus der die Phasen stammen. */
  quelle?: string;
  /** [Minuten seit Beginn, Dauer in Minuten, Phase] */
  phasen?: Array<[number, number, Phase]>;
}

export interface Schlafwert {
  wert: number;
  schlafMin: number;
  imBettMin: number;
  /** 0 bis 100. */
  effizienz: number;
  anteil: { tief: number; rem: number; kern: number };
  zielMin: number;
  /** Minuten für das Urteil: gemessen, nicht als Anteil. */
  tiefMin: number;
  remMin: number;
  /** Abstand der Einschlafzeit zur üblichen in Minuten, positiv ist später. */
  abweichungMin: number;
  /** Wogegen die Einschlafzeit steht: die eigenen Nächte oder der Plan. */
  gegen: UeblicheZeit["quelle"];
  /** Die Punkte je Teil, gerundet. Zusammen ergeben sie `wert`. */
  teile: SchlafTeile;
}

/** Punkte je Teil. Die Höchstwerte stehen in `SCHLAF_TEILE`. */
export interface SchlafTeile { dauer: number; rhythmus: number; ruhe: number; tief: number; rem: number }

/** Reihenfolge, Name und Höchstwert je Teil, für Ring und Legende. */
export const SCHLAF_TEILE = [
  { id: "dauer", name: "Dauer", max: 45 },
  { id: "rhythmus", name: "Rhythmus", max: 20 },
  { id: "ruhe", name: "Ruhe", max: 15 },
  { id: "tief", name: "Tiefschlaf", max: 10 },
  { id: "rem", name: "REM", max: 10 },
] as const;

/** Richtwerte je Phase in Prozent der Schlafzeit, siehe oben. */
export const PHASEN_SPANNE = { kern: [50, 60], tief: [13, 23], rem: [20, 25] } as const;

/** Das Schlafziel: der eigene Plan aus Schlafens und Aufstehzeit, nie unter sieben Stunden. */
export function schlafZiel(sleepTime?: string, wakeTime?: string): number {
  const min = (x?: string) => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(x ?? ""));
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  };
  const s = min(sleepTime);
  const w = min(wakeTime);
  if (s === null || w === null) return 480;
  const plan = (w - s + 1440) % 1440;
  return Math.max(420, Math.min(600, plan || 480));
}

/** Ab so vielen Minuten volle Punkte: 16 und 21 Prozent von sieben Stunden. */
export const PHASEN_MINUTEN = { tief: { null0: 21, voll: 67 }, rem: { null0: 44, voll: 88 } } as const;

export interface UeblicheZeit {
  /** Minuten seit Mittag, damit 23:30 und 00:30 eine Stunde auseinander liegen. */
  minute: number;
  quelle: "naechte" | "plan";
}

const seitMittag = (minuteAmTag: number) => (((minuteAmTag - 720) % 1440) + 1440) % 1440;
const einschlafMinute = (ms: number) => { const d = new Date(ms); return seitMittag(d.getHours() * 60 + d.getMinutes()); };

/** So viele Nächte zurück, wie beim Schlafwert von Apple. */
export const RHYTHMUS_NAECHTE = 13;

/**
 * Die übliche Einschlafzeit: der Median der letzten Nächte, denn eine Feier
 * soll ihn nicht verschieben. Unter fünf Nächten zählt die geplante Zeit.
 */
export function ueblicheZeit(beginne: number[], plan = "23:00"): UeblicheZeit {
  const da = beginne.filter((x) => Number.isFinite(x)).slice(0, RHYTHMUS_NAECHTE).map(einschlafMinute).sort((a, b) => a - b);
  if (da.length >= 5) {
    const m = da.length >> 1;
    return { minute: da.length % 2 ? da[m]! : (da[m - 1]! + da[m]!) / 2, quelle: "naechte" };
  }
  const t = /^(\d{1,2}):(\d{2})$/.exec(plan);
  return { minute: seitMittag(t ? Number(t[1]) * 60 + Number(t[2]) : 1380), quelle: "plan" };
}

function linear(x: number, null0: number, voll: number): number {
  if (voll === null0) return x >= voll ? 1 : 0;
  return Math.max(0, Math.min(1, (x - null0) / (voll - null0)));
}

export function schlafwert(n: SchlafNacht, zielMin: number, ueblich: UeblicheZeit): Schlafwert | null {
  const schlafMin = Math.round((n.tiefMin || 0) + (n.remMin || 0) + (n.kernMin || 0));
  const imBettMin = Math.round((n.ende - n.beginn) / 60000);
  if (!(schlafMin > 60) || !(imBettMin > 0)) return null;
  const effizienz = Math.min(100, Math.round((schlafMin / imBettMin) * 100));
  const anteil = {
    tief: Math.round((n.tiefMin / schlafMin) * 100),
    rem: Math.round((n.remMin / schlafMin) * 100),
    kern: Math.round((n.kernMin / schlafMin) * 100),
  };
  // Der kürzere Weg um die Uhr: wer um 13 Uhr einschläft, liegt nicht 22 Stunden daneben.
  const weg = einschlafMinute(n.beginn) - ueblich.minute;
  const abweichungMin = Math.round(weg > 720 ? weg - 1440 : weg < -720 ? weg + 1440 : weg);
  const roh = {
    dauer: 45 * (0.5 * linear(schlafMin, 240, 360) + 0.5 * linear(schlafMin, 360, Math.max(420, zielMin))),
    rhythmus: 20 * (1 - linear(Math.abs(abweichungMin), 30, 90)),
    ruhe: 15 * (1 - linear(imBettMin - schlafMin, 20, 60)),
    tief: 10 * linear(n.tiefMin, PHASEN_MINUTEN.tief.null0, PHASEN_MINUTEN.tief.voll),
    rem: 10 * linear(n.remMin, PHASEN_MINUTEN.rem.null0, PHASEN_MINUTEN.rem.voll),
  };
  const wert = Math.round(roh.dauer + roh.rhythmus + roh.ruhe + roh.tief + roh.rem);
  return {
    wert, schlafMin, imBettMin, effizienz, anteil, zielMin,
    tiefMin: Math.round(n.tiefMin), remMin: Math.round(n.remMin), abweichungMin, gegen: ueblich.quelle,
    teile: teileRunden(roh, wert),
  };
}

/**
 * Rundet die Teile so, dass ihre Summe genau den Wert trifft. Einzeln
 * gerundet ergeben 49,6 und 19,6 und 14,6 und 14,6 zusammen 100 statt 99,
 * und eine Legende, deren Zeilen nicht die Zahl im Ring ergeben, glaubt
 * niemand. Der Rest geht an die Teile mit dem grössten Nachkommaanteil.
 */
function teileRunden(roh: SchlafTeile, wert: number): SchlafTeile {
  const ids = SCHLAF_TEILE.map((t) => t.id);
  const unten = Object.fromEntries(ids.map((k) => [k, Math.floor(roh[k])])) as unknown as SchlafTeile;
  let rest = wert - ids.reduce((s, k) => s + unten[k], 0);
  for (const k of [...ids].sort((a, b) => (roh[b] - Math.floor(roh[b])) - (roh[a] - Math.floor(roh[a])))) {
    if (rest <= 0) break;
    unten[k]++;
    rest--;
  }
  return unten;
}

/**
 * Ein Wort für den Wert, wie auf dem Ring. Die Stufen sind eine Regel der App.
 * "Hoch" beginnt bei 80: unter sechs Stunden sind höchstens 78 Punkte drin,
 * und so kann eine zu kurze Nacht nie Hoch heissen.
 */
export function schlafUrteil(wert: number): string {
  return wert >= 90 ? "Sehr hoch" : wert >= 80 ? "Hoch" : wert >= 60 ? "Mittel" : wert >= 40 ? "Niedrig" : "Sehr niedrig";
}

/**
 * Ein Satz unter dem Ring. Er nennt den Teil, der am meisten Punkte
 * gekostet hat, mit der Zahl dahinter. "Schlechter Schlaf" ohne Grund hilft
 * niemandem, "48 Minuten unter deinem Ziel" schon.
 */
export function schlafSatz(w: Schlafwert, { woche = false }: { woche?: boolean } = {}): string {
  const fehlt = SCHLAF_TEILE.map((t) => ({ id: t.id, fehlt: t.max - w.teile[t.id] }))
    .sort((a, b) => b.fehlt - a.fehlt)[0];
  const nacht = woche ? "im Schnitt" : "diese Nacht";
  if (!fehlt || fehlt.fehlt <= 2) return woche ? "Du hast diese Woche sehr gut geschlafen." : "Du hast diese Nacht sehr gut geschlafen.";
  // Geschützte Leerzeichen: "1 h 35 min" brach auf schmalen Geräten in der Zahl um.
  const dauer = (min: number) => {
    const h = Math.floor(min / 60), m = Math.round(min % 60);
    return h ? `${h}\u00a0h${m ? `\u00a0${m}\u00a0min` : ""}` : `${m}\u00a0min`;
  };
  switch (fehlt.id) {
    case "dauer": return `Am meisten kostet die Dauer: ${nacht} ${dauer(w.zielMin - w.schlafMin)} unter deinem Ziel.`;
    case "ruhe": return `Am meisten kostet die Ruhe: ${nacht} ${dauer(w.imBettMin - w.schlafMin)} wach im Bett.`;
    case "rhythmus": {
      const als = w.gegen === "plan" ? "geplant" : "üblich";
      if (woche) return `Am meisten kostet der Rhythmus: im Schnitt ${dauer(Math.abs(w.abweichungMin))} neben deiner üblichen Einschlafzeit.`;
      return `Am meisten kostet der Rhythmus: ${dauer(Math.abs(w.abweichungMin))} ${w.abweichungMin > 0 ? "später" : "früher"} eingeschlafen als ${als}.`;
    }
    case "tief": return `Am meisten kostet der Tiefschlaf: ${nacht} ${dauer(w.tiefMin)}, voll zählt er ab ${dauer(PHASEN_MINUTEN.tief.voll)}.`;
    default: return `Am meisten kostet der REM Schlaf: ${nacht} ${dauer(w.remMin)}, voll zählt er ab ${dauer(PHASEN_MINUTEN.rem.voll)}.`;
  }
}

/**
 * Der Schnitt über mehrere Nächte, für den Rückblick der Woche. Erst ab drei
 * Nächten: zwei Nächte beschreiben die zwei Nächte und nicht die Woche.
 * Gemittelt werden Wert, Teile und die Minuten, damit `schlafSatz` mit
 * denselben Zahlen arbeitet wie für eine Nacht.
 */
export function schlafwertSchnitt(werte: Array<Schlafwert | null | undefined>): (Schlafwert & { naechte: number }) | null {
  const da = werte.filter((w): w is Schlafwert => !!w);
  if (da.length < 3) return null;
  const mittel = (f: (w: Schlafwert) => number) => da.reduce((s, w) => s + f(w), 0) / da.length;
  const roh = {
    dauer: mittel((w) => w.teile.dauer), rhythmus: mittel((w) => w.teile.rhythmus), ruhe: mittel((w) => w.teile.ruhe),
    tief: mittel((w) => w.teile.tief), rem: mittel((w) => w.teile.rem),
  };
  const wert = Math.round(mittel((w) => w.wert));
  return {
    wert, naechte: da.length,
    schlafMin: Math.round(mittel((w) => w.schlafMin)),
    imBettMin: Math.round(mittel((w) => w.imBettMin)),
    effizienz: Math.round(mittel((w) => w.effizienz)),
    zielMin: Math.round(mittel((w) => w.zielMin)),
    tiefMin: Math.round(mittel((w) => w.tiefMin)), remMin: Math.round(mittel((w) => w.remMin)),
    // Ohne Vorzeichen: eine Stunde früher und eine später wären sonst null.
    abweichungMin: Math.round(mittel((w) => Math.abs(w.abweichungMin))),
    gegen: da.some((w) => w.gegen === "plan") ? "plan" : "naechte",
    anteil: { tief: Math.round(mittel((w) => w.anteil.tief)), rem: Math.round(mittel((w) => w.anteil.rem)), kern: Math.round(mittel((w) => w.anteil.kern)) },
    teile: teileRunden(roh, wert),
  };
}

/** Ein Satz zur Phase gegen ihre Spanne. */
export function phasenUrteil(anteil: number, [von, bis]: readonly [number, number]): string {
  if (anteil < von) return "unter der üblichen Spanne";
  if (anteil > bis) return "über der üblichen Spanne";
  return "in der üblichen Spanne";
}

export interface SchlafIndex {
  wert: number;
  urteil: string;
  satz: string;
  teile: Array<{ id: keyof SchlafTeile; name: string; max: number; wert: number }>;
  naechte?: number;
}

/** Alles, was Ring und Legende zeigen, in einer Form für Nacht und Woche. */
export function schlafIndex(w: Schlafwert & { naechte?: number }, { woche = false }: { woche?: boolean } = {}): SchlafIndex {
  return {
    wert: w.wert, urteil: schlafUrteil(w.wert), satz: schlafSatz(w, { woche }),
    teile: SCHLAF_TEILE.map((t) => ({ id: t.id, name: t.name, max: t.max, wert: w.teile[t.id] })),
    ...(w.naechte ? { naechte: w.naechte } : {}),
  };
}
