/**
 * Normbereiche für Werte aus Apple Health.
 *
 * Eine Zahl ohne Bezug sagt wenig: 47 ml/kg/min VO2max ist für einen
 * 25-Jährigen gut und für einen 55-Jährigen sehr gut. Die Einordnung steht
 * deshalb neben dem Wert. Alles sind Richtwerte aus Veröffentlichungen, keine
 * Diagnose, und die Ausgabe sagt das. Apple schätzt die VO2max aus Gehen und
 * Laufen im Freien und liegt dabei meist einige Punkte neben einer
 * Messung im Labor.
 *
 * Quellen: VO2max nach den Tabellen des Cooper Institute (Heyward, Advanced
 * Fitness Assessment, 6. Auflage), Körperfett nach den Kategorien des
 * American Council on Exercise, Ruhepuls nach der American Heart Association
 * (60 bis 100 Schläge, bei Ausdauertraining darunter üblich).
 */

export type Urteil = "niedrig" | "unterdurchschnittlich" | "durchschnittlich" | "gut" | "sehr gut" | "hervorragend";

export interface Einordnung {
  urteil: string;
  /** Von 0 bis 1, wo der Wert im Bereich liegt, für einen Balken. */
  anteil: number;
  /** Der Normbereich als Text, damit man sieht, wogegen gemessen ist. */
  bereich: string;
  quelle: string;
}

type Geschlecht = "male" | "female" | string | undefined;

// Obere Grenzen je Stufe: sehr niedrig, niedrig, mittel, gut, sehr gut, darüber hervorragend.
const VO2: Record<"male" | "female", Array<[number, number[]]>> = {
  male: [[29, [25, 33, 42, 52, 60]], [39, [23, 30, 38, 48, 57]], [49, [20, 26, 35, 44, 52]], [59, [18, 24, 33, 42, 49]], [200, [16, 22, 30, 38, 45]]],
  female: [[29, [24, 30, 37, 48, 56]], [39, [20, 27, 33, 44, 52]], [49, [17, 23, 30, 41, 49]], [59, [15, 20, 27, 37, 45]], [200, [13, 18, 24, 33, 40]]],
};
const VO2_STUFEN = ["sehr niedrig", "niedrig", "durchschnittlich", "gut", "sehr gut", "hervorragend"];

export function vo2maxEinordnung(wert: number, alter: number, geschlecht: Geschlecht): Einordnung | null {
  if (!Number.isFinite(wert) || wert < 10 || wert > 90 || !Number.isFinite(alter) || alter < 18) return null;
  const tabelle = VO2[geschlecht === "female" ? "female" : "male"];
  const zeile = tabelle.find(([bis]) => alter <= bis) ?? tabelle[tabelle.length - 1]!;
  const grenzen = zeile[1];
  let stufe = grenzen.findIndex((g) => wert < g);
  if (stufe < 0) stufe = grenzen.length;
  const gutAb = grenzen[2]!;
  return {
    urteil: VO2_STUFEN[stufe]!,
    anteil: Math.min(1, Math.max(0, (wert - grenzen[0]!) / (grenzen[4]! - grenzen[0]!))),
    bereich: `durchschnittlich bis ${gutAb} ml/kg/min, gut ab ${gutAb + 1} in deiner Altersgruppe`,
    quelle: "Cooper Institute",
  };
}

// Untergrenzen je Kategorie: essenziell, Sportler, fit, durchschnittlich, hoch.
const KFA: Record<"male" | "female", number[]> = { male: [2, 6, 14, 18, 25], female: [10, 14, 21, 25, 32] };
const KFA_NAMEN = ["sehr niedrig", "sportlich", "fit", "durchschnittlich", "erhöht"];

export function koerperfettEinordnung(prozent: number, geschlecht: Geschlecht): Einordnung | null {
  if (!Number.isFinite(prozent) || prozent < 2 || prozent > 70) return null;
  const g = KFA[geschlecht === "female" ? "female" : "male"];
  let stufe = 0;
  g.forEach((u, i) => { if (prozent >= u) stufe = i; });
  const bis = (i: number) => (g[i + 1] ?? 60) - 0.1;
  return {
    urteil: KFA_NAMEN[stufe]!,
    anteil: Math.min(1, Math.max(0, (prozent - g[0]!) / (g[4]! + 10 - g[0]!))),
    bereich: `fit ${g[2]} bis ${bis(2).toFixed(1).replace(".", ",")} Prozent, durchschnittlich ${g[3]} bis ${bis(3).toFixed(1).replace(".", ",")}`,
    quelle: "American Council on Exercise",
  };
}

export function ruhepulsEinordnung(bpm: number): Einordnung | null {
  if (!Number.isFinite(bpm) || bpm < 30 || bpm > 160) return null;
  const urteil = bpm < 50 ? "sehr niedrig, bei viel Ausdauertraining normal" : bpm < 60 ? "niedrig, typisch für Trainierte" : bpm <= 80 ? "normal" : bpm <= 100 ? "oben im Normbereich" : "erhöht";
  return {
    urteil,
    anteil: Math.min(1, Math.max(0, (bpm - 40) / 60)),
    bereich: "60 bis 100 Schläge, Trainierte oft darunter",
    quelle: "American Heart Association",
  };
}

export function einordnungText(name: string, e: Einordnung | null): string {
  return e ? `${name}: ${e.urteil}. Richtwert: ${e.bereich}, keine Diagnose. Quelle: ${e.quelle}.` : "";
}
