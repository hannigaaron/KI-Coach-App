/**
 * Essen, das sich jeden Tag wiederholt: einmal hinterlegt, trägt daevo es
 * selbst ein.
 *
 * Der Anlass: wer jeden Abend 10 ml Omega-3-Öl nimmt, musste es jeden Abend
 * sagen. Der Coach bot nur eine Erinnerung an, und das ist wieder eine
 * Aufgabe mehr.
 *
 * Hier steht nur, was wann fällig ist. Gespeichert wird die Liste in
 * `settings.taeglich`, und je Tag, welche Kennungen erledigt sind. Ohne diesen
 * Merker käme ein Eintrag zurück, den der Nutzer für heute gelöscht hat.
 */
import type { FoodEntry } from "./types.js";
import type { MahlzeitArt } from "./verteilung.js";
import { istMahlzeitArt } from "./mahlzeitart.js";
import { foldUmlauts } from "./memory.js";
import { schluessel } from "./doppelt.js";
import { zeitNormal } from "./supplements.js";

export interface TaeglichEintrag {
  id: string;
  entries: FoodEntry[];
  /** HH:MM. Ab dann steht es im Tag. */
  uhrzeit: string;
  art?: MahlzeitArt;
  /** 1 Montag bis 7 Sonntag. Leer heisst jeden Tag. */
  wochentage: number[];
  aktiv: boolean;
  /** Erster Tag, ab dem eingetragen wird. Davor nie. */
  seit: string;
}

export const TAEGLICH_MAX = 20;
/** So weit zurück wird ein verpasster Tag nachgeholt. Eine Regel der App. */
export const TAEGLICH_NACHHOLEN_TAGE = 7;
/** Ab dieser Summe zählt ein Tag auch dann als erfasst, wenn alles automatisch kam. Annahme der App. */
export const TAEGLICH_ALLEIN_KCAL = 1000;

const TAG = /^\d{4}-\d{2}-\d{2}$/;
const zahl = (x: unknown) => (Number.isFinite(Number(x)) ? Math.max(0, Number(x)) : 0);

export function taeglichBereinigen(roh: unknown): TaeglichEintrag[] {
  if (!Array.isArray(roh)) return [];
  const aus: TaeglichEintrag[] = [];
  for (const x of roh) {
    if (!x || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    const uhrzeit = zeitNormal(o.uhrzeit);
    const entries = (Array.isArray(o.entries) ? o.entries : [])
      .filter((e) => e && typeof e === "object" && String((e as FoodEntry).name ?? "").trim())
      .map((e) => ({ ...(e as FoodEntry), kcal: zahl(e.kcal), proteinG: zahl(e.proteinG), fatG: zahl(e.fatG), carbsG: zahl(e.carbsG) }));
    if (!o.id || !uhrzeit || !entries.length || !TAG.test(String(o.seit ?? ""))) continue;
    const tage = [...new Set((Array.isArray(o.wochentage) ? o.wochentage : []).map(Number).filter((n) => n >= 1 && n <= 7))].sort();
    aus.push({
      id: String(o.id),
      entries,
      uhrzeit,
      ...(istMahlzeitArt(o.art) ? { art: o.art } : {}),
      wochentage: tage.length === 7 ? [] : tage,
      aktiv: o.aktiv !== false,
      seit: String(o.seit),
    });
    if (aus.length >= TAEGLICH_MAX) break;
  }
  return aus.sort((a, b) => a.uhrzeit.localeCompare(b.uhrzeit));
}

/** Wochentag eines Tages, 1 Montag bis 7 Sonntag. */
function wochentag(tag: string): number {
  return new Date(`${tag}T12:00:00Z`).getUTCDay() || 7;
}

/**
 * Was an diesem Tag jetzt einzutragen ist. `jetzt` ist die Uhrzeit für den
 * laufenden Tag und null für einen vergangenen: der ist ganz vorbei.
 */
export function taeglichFaellig(liste: TaeglichEintrag[], lage: { tag: string; jetzt: string | null; erledigt: string[] }): TaeglichEintrag[] {
  const w = wochentag(lage.tag);
  return liste.filter((e) => e.aktiv && e.seit <= lage.tag && !lage.erledigt.includes(e.id)
    && (!e.wochentage.length || e.wochentage.includes(w))
    && (lage.jetzt === null || e.uhrzeit <= lage.jetzt));
}

interface Gegessen { entries?: FoodEntry[]; taeglich?: string }

/**
 * Hat der Nutzer an diesem Tag wirklich etwas erfasst?
 *
 * Ein Tag, an dem nur das Omega-3-Öl steht, ist nicht erfasst. Zählte er mit,
 * stünde er mit 90 kcal im Wochenschnitt und in der Messung des Verbrauchs,
 * und die Serie liefe weiter, ohne dass jemand etwas getan hat.
 */
export function tagErfasst(meals: Gegessen[] | undefined): boolean {
  const liste = meals ?? [];
  if (liste.some((m) => !m.taeglich)) return true;
  return liste.reduce((s, m) => s + (m.entries ?? []).reduce((a, e) => a + zahl(e.kcal), 0), 0) >= TAEGLICH_ALLEIN_KCAL;
}

/**
 * Die Mahlzeiten, die als Essen zählen. Ein Löffel Öl um 21:30 ist weder das
 * späte Essen vor einer schlechten Nacht noch die dritte Mahlzeit des Tages.
 * Die Grenze ist eine Annahme der App.
 */
export function ohneKleineZusaetze<T extends Gegessen>(meals: T[] | undefined): T[] {
  return (meals ?? []).filter((m) => !m.taeglich || (m.entries ?? []).reduce((a, e) => a + zahl(e.kcal), 0) >= 150);
}

/** Welche Posten noch fehlen. Was der Nutzer an dem Tag schon selbst eingetragen hat, kommt nicht noch einmal. */
export function taeglichOffen(e: TaeglichEintrag, meals: Gegessen[]): FoodEntry[] {
  const da = new Set(meals.flatMap((m) => m.entries ?? []).map(schluessel));
  return e.entries.filter((p) => !da.has(schluessel(p)));
}

const KURZ = ["", "Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

export function taeglichWann(e: { wochentage: number[]; uhrzeit: string }): string {
  const t = e.wochentage.join("");
  const tage = !t ? "Jeden Tag" : t === "12345" ? "Mo bis Fr" : t === "67" ? "Am Wochenende" : e.wochentage.map((n) => KURZ[n]).join(", ");
  return `${tage} um ${e.uhrzeit}`;
}

export function taeglichName(e: { entries: FoodEntry[] }): string {
  return e.entries.map((p) => `${p.quantity ?? ""} ${p.name}`.trim()).join(", ");
}

/** Sucht einen Eintrag nach Namen. Der längste gemeinsame Wortanfang gewinnt nicht: ein Treffer oder keiner. */
export function taeglichFinden(liste: TaeglichEintrag[], suche: string): TaeglichEintrag[] {
  const norm = (s: string) => foldUmlauts(s.toLowerCase()).replace(/[^a-z0-9]+/g, " ").trim();
  const worte = norm(suche).split(" ").filter((w) => w.length > 1 && !/^\d+$/.test(w));
  if (!worte.length) return [];
  return liste.filter((e) => { const n = norm(taeglichName(e)).replace(/ /g, ""); return worte.every((w) => n.includes(w)); });
}

export interface TaeglichAuftrag {
  aktion: "anlegen" | "anzeigen" | "pausieren" | "fortsetzen" | "loeschen";
  /** Das Essen ohne die Worte drumherum. Leer heisst: das zuletzt Genannte. */
  beschreibung: string;
  wochentage: number[];
}

const WOCHENTAG = ["montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag", "sonntag"];
const IMMER = "jeden tag|jeden einzelnen tag|taeglich\\w{0,2}|tagtaeglich|automatisch\\w{0,2}|von selbst|von alleine?|dauerhaft|jeden (?:morgen|mittag|abend|nachmittag|vormittag)|werktags|unter der woche|am wochenende|(?:jeden |immer |und )(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)s?|(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)s";
// "Am Dienstag" ist einmal, "dienstags" und "jeden Dienstag" sind immer.
const REGELMAESSIG = new RegExp(`\\b(?:${IMMER.replace("|und )", ")")})\\b`);
const TRAGEN = "trag|trage|traeg|traegst|traegt|eintrag|eintrage|eintragen|eintraegst|einzutragen|eingetragen|hinterleg|hinterlege|hinterlegen|track|tracke|tracken|trackst|getrackt|log|logge|loggen|erfass|erfasse|erfassen|buch|buche|verbuch|verbuche";

/** Liest den Auftrag aus einem Satz, ohne KI. Null, wenn keiner drinsteht. */
export function taeglichAus(satz: string): TaeglichAuftrag | null {
  // Die 3 in Omega-3 ist keine Menge.
  const t = foldUmlauts(satz.toLowerCase()).replace(/\bomega[- ]?3\b/g, "omega drei").replace(/[!?.]+(?=\s|$)/g, " ").replace(/\s+/g, " ").trim();
  if (!new RegExp(`\\b(?:${TRAGEN})\\b`).test(t) || !REGELMAESSIG.test(t)) return null;
  // Anderes, das sich auch jeden Tag eintragen lässt.
  if (/\b(erinner\w*|termin\w*|kalender|training\w*|workout|aufgabe\w*|to ?dos?|schritte|gewicht|wieg\w*|schlaf\w*|stimmung|check ?ins?|wasser|muss ich|soll ich|warum|wieso|vergess\w*)\b/.test(t)) return null;
  if (/\b(gestern|vorgestern|heute|gegessen|getrunken|hatte)\b/.test(t)) return null;

  const wochentage = /\b(werktags|unter der woche)\b/.test(t) ? [1, 2, 3, 4, 5]
    : /\bam wochenende\b/.test(t) ? [6, 7]
    : /\bjeden tag|taeglich/.test(t) ? []
    : WOCHENTAG.flatMap((w, i) => (new RegExp(`\\b${w}s?\\b`).test(t) ? [i + 1] : []));

  const weg = new RegExp(`\\b(?:${TRAGEN}|${IMMER})\\b`, "g");
  // Gelöscht wird auf der gefalteten Fassung: ä wird zu ae, also stimmen die
  // Stellen nicht mit dem Original überein. Die Tabelle faltet ohnehin selbst.
  const essen = t.replace(weg, " ")
    .replace(/\b(?:um|gegen) \d{1,2}(?:[:.]\d{2})?(?: ?uhr)?\b|\b\d{1,2}(?:[:.]\d{2})? ?uhr\b|\bum halb \d{1,2}\b/g, " ")
    .replace(/\b(?:zum|beim|nach dem|vor dem) (?:fruehstueck|mittagessen|mittag|abendessen|abendbrot|snack)\b/g, " ")
    .replace(/\b(?:kannst|koenntest|kann|wuerdest|willst|moechte|will|wuerde|du|daevo|soll|sollst|als|vom|von|mahlzeit|eintrag|mir|fuer mich|bitte|mal|einfach|doch|gerne?|dass|ab jetzt|ab sofort|von nun an|ab morgen|immer|ein|jeweils|auch|morgens|mittags|abends|nachmittags|nehme?|nehm|trinke?|trink|esse?|ess|ich|und|dann|lieber|wieder|weiter|nicht mehr|mehr|nicht|hoer auf|auf|zu|pausier\w*|stopp\w*|loesch\w*|entfern\w*|es|das|die|den|der|was|welche\w*|wird|alles|meine?n?|eintraege|hallo|hey|im tag|tag|mit|in|ins|tagebuch|liste|selbst|heisst)\b/g, (w) => (w === "mit" ? " mit " : w === "und" ? " und " : " "))
    .replace(/[,;]+/g, ", ").replace(/\s+/g, " ").replace(/^(?:[, ]|und |mit )+|(?:[, ]| und| mit)+$/g, "").trim();
  // "Omega-3-Öl ..., ich nehme immer 10 ml": die Menge steht allein am Ende.
  const beschreibung = essen.replace(/^([^,\d]+?) ?, ?(\d+(?:[.,]\d+)? ?(?:g|gramm|ml|l|kg|el|tl|kapseln?|stueck))$/, "$2 $1")
    .replace(/\bomega drei\b/g, "omega 3");

  const aktion = /\b(was|welche|zeig\w*|liste)\b/.test(t) && !/\d/.test(t) ? "anzeigen" as const
    : /\bpausier\w*\b/.test(t) ? "pausieren" as const
    : /\b(nicht mehr|hoer\w* auf|loesch\w*|entfern\w*|stopp\w*)\b/.test(t) ? "loeschen" as const
    : /\bwieder\b/.test(t) && !/\d/.test(t) ? "fortsetzen" as const
    : /\b(nicht|kein\w*)\b/.test(t) ? null : "anlegen" as const;
  return aktion ? { aktion, beschreibung, wochentage } : null;
}
