/**
 * Aufgaben und was davon heute noch drankommt.
 *
 * Der Sinn ist nicht eine weitere Liste. Der Sinn ist die Entscheidung: was
 * machst du heute noch, und was schiebst du auf morgen, ohne dich dafür
 * fertigzumachen. Diese Entscheidung fällt hier nach Zahlen, nicht nach
 * Gefühl, und sie sagt jedes Mal dazu, worauf sie beruht.
 *
 * Die Zeit, die noch übrig ist, kommt aus dem Kalender. Ohne Kalender wird mit
 * dem Rest des Wachtags gerechnet, und das steht dann auch in der Begründung.
 *
 * Zur Ueberlastgrenze: die App misst kein Cortisol und behauptet auch nicht,
 * eine Grenze würde es senken. Die Grenze ist eine Regel, die der Nutzer sich
 * selbst setzt, damit ein Tag ein Ende hat. Mehr wird hier nicht versprochen.
 */

import { aufgabeStufe } from "./sortierung.js";

export interface Aufgabe {
  id: string;
  text: string;
  /** Geschätzter Aufwand in Minuten. */
  minuten: number;
  /** Fällig bis, JJJJ-MM-TT. Ohne Datum gibt es keine Frist. */
  faellig?: string | null;
  /** 1 nebensächlich, 2 normal, 3 wichtig. */
  wichtigkeit: number;
  erledigt: boolean;
  /** Wann angelegt, ISO. */
  erstellt: string;
  /** Woher sie kommt: vom Nutzer, aus dem Gespräch, aus einem Abschluss, aus Todoist. */
  quelle?: string;
  /**
   * Die Dauer stand nirgends und ist angenommen. Bei Aufgaben aus Todoist der
   * Normalfall, denn dort trägt kaum jemand eine Dauer ein. Der Plan sagt dann
   * dazu, mit welcher Zahl er rechnet.
   */
  dauerAngenommen?: boolean;
  /**
   * Nicht vor diesem Tag, JJJJ-MM-TT. Gesetzt, wenn der Nutzer eine Aufgabe
   * verschiebt. Das ist keine Frist: eine Frist sagt, bis wann etwas fertig
   * sein muss, dieses Feld sagt, ab wann es wieder auftaucht.
   */
  ab?: string | null;
}

export interface Plan {
  /** Was heute noch drankommt, in dieser Reihenfolge. */
  heute: Aufgabe[];
  /** Was auf morgen wandert. */
  morgen: Aufgabe[];
  /** Was ohne Frist liegen bleibt, weil es heute nichts bringt. */
  spaeter: Aufgabe[];
  /** Minuten, die nach dem Kalender heute noch frei sind. */
  freieMinuten: number;
  /** Minuten, die der Plan für heute belegt. */
  geplanteMinuten: number;
  /** Jede Zeile nennt die Zahl, auf der sie beruht. */
  begruendung: string[];
}

/** Ab hier gilt der Tag als voll. Als Regel gesetzt, nicht gemessen. */
export const ARBEITSGRENZE_MINUTEN = 600;

/**
 * Mehr Aufgaben schafft ein Tag nicht. Im Betrieb standen zwölf auf heute,
 * und eine Liste, die niemand abarbeiten kann, wird nicht angefangen. Der Rest
 * wartet sichtbar auf morgen oder später. Eine Regel der App.
 */
export const MAX_HEUTE = 5;

export interface PlanEingabe {
  aufgaben: Aufgabe[];
  /** Heute, JJJJ-MM-TT. */
  tag: string;
  /** Minuten, die heute noch frei sind. Aus dem Kalender. */
  freieMinuten: number;
  /** Minuten, die heute schon gearbeitet wurden. Aus dem Kalender. */
  bereitsGearbeitet: number;
  /** Eigene Obergrenze in Minuten. Ohne Angabe die Regel oben. */
  grenzeMinuten?: number;
}

/**
 * Sortiert die offenen Aufgaben und teilt sie auf heute und morgen.
 *
 * Die Rangfolge steht auf zwei Beinen. Wichtigkeit sagt, was zählt. Frist
 * sagt, was nicht mehr warten kann. Eine wichtige Aufgabe ohne Frist verliert
 * gegen eine mittlere, die heute fällig ist, denn die zweite ist morgen
 * verloren und die erste nicht.
 */
export function priorisiere(eingabe: PlanEingabe): Plan {
  const offen = eingabe.aufgaben.filter((a) => !a.erledigt);
  const grenze = eingabe.grenzeMinuten ?? ARBEITSGRENZE_MINUTEN;
  const begruendung: string[] = [];

  const rest = Math.max(0, eingabe.freieMinuten);
  const ueber = eingabe.bereitsGearbeitet - grenze;

  // Die Obergrenze schlägt den Kalender. Wer zwölf Stunden verplant hat, hat
  // rechnerisch noch Zeit und trotzdem nichts mehr zu geben.
  const budget = ueber >= 0 ? 0 : Math.min(rest, grenze - eingabe.bereitsGearbeitet);

  if (ueber >= 0) {
    begruendung.push(
      `Du bist heute bei ${stunden(eingabe.bereitsGearbeitet)} verplanter Zeit und damit über deiner Grenze ` +
      `von ${stunden(grenze)}. Alles Weitere steht morgen im Plan.`,
    );
  } else {
    begruendung.push(
      `Nach deinem Kalender bleiben heute ${stunden(rest)} frei. Bis zu deiner Grenze von ${stunden(grenze)} ` +
      `sind es ${stunden(grenze - eingabe.bereitsGearbeitet)}. Gerechnet wird mit dem kleineren Wert, ${stunden(budget)}.`,
    );
  }

  const bewertet = offen
    .map((a) => ({ a, rang: aufgabenRang(a, eingabe.tag), stufe: stufeVon(a, eingabe.tag) }))
    .sort((x, y) =>
      y.rang - x.rang ||
      x.a.minuten - y.a.minuten ||
      x.a.erstellt.localeCompare(y.a.erstellt) ||
      x.a.text.localeCompare(y.a.text));

  const heute: Aufgabe[] = [];
  const morgen: Aufgabe[] = [];
  const spaeter: Aufgabe[] = [];
  let belegt = 0;
  // Passt eine Aufgabe nicht mehr in die Zeit, darf keine unwichtigere ihren
  // Platz einnehmen. Sonst verdrängten drei kleine Aufgaben ohne Frist die
  // grosse, die seit Tagen überfällig ist.
  let schlechtesteErlaubte = 3;
  let zuGross: Aufgabe | null = null;

  for (const { a, stufe } of bewertet) {
    // Verschoben heisst verschoben. Eine Aufgabe, die heute wieder oben steht,
    // obwohl man sie bewusst auf morgen gelegt hat, macht den Knopf zur Lüge.
    if (a.ab && a.ab > eingabe.tag) {
      (a.ab <= naechsterTag(eingabe.tag) ? morgen : spaeter).push(a);
      continue;
    }
    const ueberfaellig = a.faellig ? a.faellig <= eingabe.tag : false;
    if (heute.length < MAX_HEUTE && belegt + a.minuten <= budget && stufe <= schlechtesteErlaubte) {
      heute.push(a);
      belegt += a.minuten;
      continue;
    }
    // Eine Aufgabe, die allein grösser ist als der ganze Tag, sperrt keine
    // kleinere: sonst bleibt der Tag leer, weil eine 300 Minuten Aufgabe nie passt.
    if (a.minuten > budget && !zuGross) zuGross = a;
    else if (heute.length < MAX_HEUTE && belegt + a.minuten > budget) schlechtesteErlaubte = Math.min(schlechtesteErlaubte, stufe);
    // Passt nicht mehr. Eine Aufgabe mit Frist heute wandert trotzdem nicht
    // ins Nirgendwo, sondern sichtbar auf morgen, mit Grund.
    if (ueberfaellig || (a.faellig && a.faellig <= naechsterTag(eingabe.tag))) morgen.push(a);
    else if (a.wichtigkeit >= 3 || stufe === 1) morgen.push(a);
    else spaeter.push(a);
  }

  if (heute.length === 0 && offen.length > 0) {
    begruendung.push("Heute passt keine Aufgabe mehr rein. Das ist kein Versagen, das ist der Kalender.");
  } else if (heute.length > 0) {
    begruendung.push(`${heute.length} ${heute.length === 1 ? "Aufgabe" : "Aufgaben"} für heute, zusammen ${belegt} Minuten.`);
  }

  if (zuGross) {
    begruendung.push(
      `„${(zuGross as Aufgabe).text}“ braucht ${(zuGross as Aufgabe).minuten} Minuten und ist damit grösser als heute frei ist. ` +
      "Teil sie in Schritte, dann passt der erste heute hinein.",
    );
  }

  const heuteFaellig = morgen.filter((a) => a.faellig && a.faellig <= eingabe.tag);
  if (heuteFaellig.length > 0) {
    begruendung.push(
      `${heuteFaellig.length} davon war für heute gesetzt. Wenn das wirklich heute sein muss, ` +
      "streich dafür etwas anderes, statt den Tag zu verlängern.",
    );
  }

  return { heute, morgen, spaeter, freieMinuten: rest, geplanteMinuten: belegt, begruendung };
}

function stufeVon(a: Aufgabe, tag: string): 1 | 2 | 3 {
  return aufgabeStufe({ text: a.text, wichtigkeit: a.wichtigkeit, faellig: a.faellig || undefined }, tag).stufe;
}

/**
 * Rangzahl einer Aufgabe.
 *
 * Es gibt genau eine Rangfolge, und sie ist die der Stufen aus
 * `sortierung.ts`: Stufe 1 (überfällig, Frist heute, Umsatz, Geld, höchste
 * Wichtigkeit) kommt vor Stufe 2 und die vor Stufe 3, innerhalb einer Stufe
 * entscheiden die Punkte. Vorher rechnete diese Funktion nur mit Wichtigkeit
 * und Frist, und die Stufen wurden erst danach vergeben: eine Rechnung mit
 * Wichtigkeit 1 verlor so gegen fünf mittlere Aufgaben und stand unter "kann
 * warten", obwohl dort steht, dass Geld zuerst kommt.
 *
 * Alte Aufgaben bekommen einen kleinen Zuschlag, damit nichts ewig unten
 * liegen bleibt. Exportiert, weil der Wochenplan dieselbe Rangfolge braucht.
 * Eine zweite Rechnung dort würde irgendwann anders sortieren als der Tag.
 */
export function aufgabenRang(a: Aufgabe, tag: string): number {
  const e = aufgabeStufe({ text: a.text, wichtigkeit: a.wichtigkeit, faellig: a.faellig || undefined }, tag);
  const alter = tageZwischen(a.erstellt.slice(0, 10), tag);
  return (4 - e.stufe) * 1000 + e.punkte + Math.min(10, Math.max(0, alter));
}

function tageZwischen(vonIso: string, bisIso: string): number {
  const von = new Date(`${vonIso}T12:00:00`).getTime();
  const bis = new Date(`${bisIso}T12:00:00`).getTime();
  if (!Number.isFinite(von) || !Number.isFinite(bis)) return 0;
  return Math.round((bis - von) / 86400000);
}

function naechsterTag(tagIso: string): string {
  const d = new Date(`${tagIso}T12:00:00`);
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function stunden(minuten: number): string {
  const h = Math.floor(minuten / 60);
  const m = minuten % 60;
  const st = h === 1 ? "1 Stunde" : `${h} Stunden`;
  if (h === 0) return m === 1 ? "1 Minute" : `${m} Minuten`;
  return m === 0 ? st : `${st} ${m} Minuten`;
}

/** Der Plan in Worten. Für den Prompt, die Erinnerung und die Anzeige. */
export function planText(plan: Plan, heute?: string): string {
  const zeilen: string[] = [];
  if (plan.heute.length === 0 && plan.morgen.length === 0 && plan.spaeter.length === 0) {
    return "Keine offenen Aufgaben.";
  }

  if (plan.heute.length) {
    zeilen.push("Heute noch, in dieser Reihenfolge:");
    for (const a of plan.heute) zeilen.push(`- ${a.text} (${a.minuten} Minuten${frist(a, heute)})`);
  } else {
    zeilen.push("Heute nichts mehr.");
  }

  if (plan.morgen.length) {
    zeilen.push("Das kann bis morgen warten:");
    for (const a of plan.morgen) zeilen.push(`- ${a.text} (${a.minuten} Minuten${frist(a, heute)})`);
  }

  if (plan.spaeter.length) {
    zeilen.push(`Kann warten: ${plan.spaeter.map((a) => a.text).join(", ")}.`);
  }

  for (const b of plan.begruendung) zeilen.push(b);
  return zeilen.join("\n");
}

const MONATE = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sep.", "Okt.", "Nov.", "Dez."];

/**
 * Die Frist als Wort. "fällig 2026-11-03" ist eine Datenbankzeile, und am
 * Tag selbst heisst es heute. Was davor lag, ist überfällig und sagt das.
 */
export function fristWort(faellig: string, heute?: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(faellig);
  if (!m) return `fällig ${faellig}`;
  const datum = `${Number(m[3])}. ${MONATE[Number(m[2]) - 1]}`;
  if (!heute) return `fällig ${datum}`;
  const tage = Math.round((Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) - Date.parse(`${heute}T00:00:00Z`)) / 86_400_000);
  if (tage === 0) return "fällig heute";
  if (tage === 1) return "fällig morgen";
  if (tage === -1) return "seit gestern überfällig";
  if (tage < 0) return `überfällig seit ${datum}`;
  return `fällig ${datum}`;
}

function frist(a: Aufgabe, heute?: string): string {
  return a.faellig ? `, ${fristWort(a.faellig, heute)}` : "";
}
