import type { FoodEntry, MacroTargets } from "@daevo/core";
import { mikroFuer, remainingBudget, sumEntries, type RemainingBudget } from "@daevo/core";
import { extractGrams, parseMealOffline } from "./parse-offline.js";
import { tabellenTreffer } from "./foods.js";
import { CHECKIN_SYSTEM, MEAL_PARSE_SYSTEM, MEAL_SUGGEST_SYSTEM } from "./prompts.js";
import { MEAL_SCHEMA, MESSAGE_SCHEMA, SUGGESTION_SCHEMA } from "./schemas.js";
import { HAIKU } from "./modelle.js";
import type { CoachProvider } from "./provider.js";
import { validateEntries } from "./validate.js";

/**
 * Debugausgabe. Der Zugriff auf process wird abgesichert, weil dieses Modul
 * auch im Browser läuft, wo es kein process Objekt gibt.
 */
function debugLog(message: string, error: unknown): void {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  if (env?.COACH_DEBUG) console.error(message, error);
}

/**
 * Was der Coach zurückfragt, wenn nicht alles aufging.
 *
 * Zwei verschiedene Lagen, und sie brauchen verschiedene Sätze.
 *
 * Teilweise erkannt: nach den fehlenden Mengen fragen ist richtig, der Nutzer
 * wollte etwas eintragen und es fehlt nur eine Zahl.
 *
 * Gar nichts erkannt: dann war der Satz fast immer keine Mahlzeit. Im Betrieb
 * ist ein ganzer Tagesplan als Mahlzeit gelesen worden, weil "esse" in
 * "essen" steckt, und die Rückfrage "Wie viel war das ungefähr" auf einen
 * Tagesplan sieht aus, als hätte die App nicht zugehört.
 */
export function naechsteFrage(erkannt: number, offen: string[]): string {
  if (erkannt > 0 && offen.length) {
    // Steht eine Menge dabei, fehlt nicht die Menge, sondern das Lebensmittel
    // in der Tabelle. "Wie viel war das" auf "80 Gramm Rice Pudding" zu fragen
    // sieht aus, als hätte die App nicht zugehört.
    const mitMenge = offen.filter((o) => /\d|\b(ein|eine|einen|zwei|drei)\b/i.test(o));
    const ohneMenge = offen.filter((o) => !mitMenge.includes(o));
    const saetze: string[] = [];
    if (mitMenge.length) {
      saetze.push(`Nicht eingetragen, weil ich die Nährwerte nicht kenne: ${mitMenge.join(", ")}. `
        + "Scann den Barcode oder nenn mir Kalorien und Protein je 100 Gramm, dann trage ich es nach.");
    }
    if (ohneMenge.length) saetze.push(`Bei ${ohneMenge.join(", ")} fehlt mir die Menge. Wie viel war das ungefähr?`);
    return saetze.join(" ");
  }
  // Nichts erkannt, aber ein kurzer Posten mit Zahl: das war eine Mahlzeit,
  // nur nicht aus der Tabelle. "Trag mir 1 Big Mac ein" bekam sonst die
  // Bitte, es mit Menge zu sagen, obwohl die Menge dastand.
  if (erkannt === 0 && offen.length > 0 && offen.length <= 3
    // "Einen Proteinriegel" trägt die Menge als Wort.
    && offen.every((o) => /\d|\b(ein|eine|einen|zwei|drei|vier)\b/i.test(o) && o.trim().split(/\s+/).length <= 5)) {
    return `Nicht eingetragen, weil ich die Nährwerte nicht kenne: ${offen.join(", ")}. `
      + "Scann den Barcode oder nenn mir Kalorien und Protein je 100 Gramm, dann trage ich es nach.";
  }
  if (erkannt === 0) {
    return "Daraus konnte ich keine Mahlzeit lesen. Wenn du etwas eintragen willst, "
      + "sag es mir mit Menge, etwa 200 Gramm Magerquark.";
  }
  return "";
}

/**
 * Ersetzt die Schätzung des Modells durch die Tabelle, wenn die Tabelle das
 * Lebensmittel genau kennt und die Menge in Gramm, Millilitern oder Stück
 * lesbar ist. Siehe tabellenTreffer.
 */
export function mitTabellenwert(eintrag: FoodEntry): FoodEntry {
  const food = tabellenTreffer(eintrag.name);
  if (!food) return eintrag;
  const menge = extractGrams(eintrag.quantity, food.pieceG, food.handvollG);
  if (!menge || menge.grams <= 0) return eintrag;
  const f = menge.grams / 100;
  const r1 = (x: number) => Math.round(x * 10) / 10;
  return {
    ...eintrag,
    kcal: Math.round(food.per100.kcal * f),
    proteinG: r1(food.per100.proteinG * f),
    fatG: r1(food.per100.fatG * f),
    carbsG: r1(food.per100.carbsG * f),
    // Die Tabelle schlägt die Schätzung auch bei Ballaststoffen, Zucker und
    // Salz. Kennt sie das Lebensmittel dort nicht, bleibt die Schätzung.
    ...(mikroFuer(food.key, menge.grams) ?? {}),
  };
}

export interface MealParseResult {
  entries: FoodEntry[];
  assumption: string;
  followUpQuestion: string;
  warnings: string[];
  source: "model" | "offline";
  /** Warum das Modell nicht geantwortet hat. Ohne das fiel die App still auf die Tabelle. */
  modellFehler?: unknown;
  /** Textstücke, die der Regelweg keinem Lebensmittel zuordnen konnte. */
  unresolved?: string[];
}

export interface MealSuggestion {
  title: string;
  feasible: boolean;
  reason: string;
  ingredients: FoodEntry[];
  steps: string[];
  prepMinutes: number;
  source: "model" | "offline";
}

/**
 * Ein zweiter, kleiner Aufruf nur für die Posten, für die das Modell im
 * ersten Durchgang nichts geliefert hat. Ein Posten mit 0 kcal im Tag ist der
 * teuerste Fehler beim Tracken: die Zahlen sehen richtig aus und sind es
 * nicht. Scheitert der Aufruf, bleiben die Namen offen und werden gefragt.
 */
export async function nachschaetzen(
  provider: CoachProvider,
  namen: string[],
  satz: string,
): Promise<{ entries: FoodEntry[]; offen: string[] }> {
  if (!provider.available || namen.length === 0) return { entries: [], offen: namen };
  try {
    const raw = await provider.generateJson<{ entries: unknown }>({
      system: MEAL_PARSE_SYSTEM,
      user: `Der Nutzer hat gesagt: ${satz}\n\nFür diese Posten fehlen Menge und Nährwerte: ${namen.join(", ")}. `
        + "Schätze für jeden eine übliche Portion, so wie sie in diesem Gericht vorkommt, und die Werte dazu. "
        + "Nie 0 kcal, nie ein Platzhalter als Menge.",
      schema: MEAL_SCHEMA as unknown as Record<string, unknown>,
      schemaName: "mahlzeit_erfassen",
      modell: HAIKU,
    });
    const v = validateEntries(raw.entries);
    return { entries: v.entries.map(mitTabellenwert), offen: v.offen.filter((n) => !v.entries.some((e) => e.name === n)) };
  } catch (error) {
    debugLog("nachschaetzen Modellfehler", error);
    return { entries: [], offen: namen };
  }
}

export class Coach {
  constructor(private readonly provider: CoachProvider) {}

  /** Wandelt freien Text in Nährwerte um. Fällt ohne Modell auf die Tabelle zurück. */
  async parseMeal(text: string): Promise<MealParseResult> {
    let modellFehler: unknown;
    if (this.provider.available) {
      try {
        const raw = await this.provider.generateJson<{
          entries: unknown;
          assumption?: string;
          followUpQuestion?: string;
        }>({
          system: MEAL_PARSE_SYSTEM,
          user: `Mahlzeit des Nutzers:\n${text}`,
          schema: MEAL_SCHEMA as unknown as Record<string, unknown>,
          schemaName: "mahlzeit_erfassen",
          // Haiku 5.5 und nicht das Rückfallmodell. Gemessen am 21. Oktober
          // 2026 mit sechs echten Sätzen: Haiku fand jeden Posten in 2 bis 5
          // Sekunden für zusammen 0,2 Cent, Opus 5.5 brauchte 7 bis 14
          // Sekunden für 12 Cent und fand nicht mehr.
          modell: HAIKU,
        });
        const validated = validateEntries(raw.entries);
        // Posten mit null in allem gehen einmal zurück ans Modell, nur mit
        // ihrem Namen und dem Satz. Was danach noch leer ist, wird gefragt
        // und nicht eingetragen.
        const nach = validated.offen.length ? await nachschaetzen(this.provider, validated.offen, text) : { entries: [], offen: [] };
        const alle = [...validated.entries, ...nach.entries];
        if (alle.length > 0) {
          const frage = nach.offen.length
            ? `Für ${nach.offen.join(", ")} kenne ich die Werte nicht. Sag mir Menge oder Kalorien, dann trage ich es nach.`
            : "";
          return {
            entries: alle.map(mitTabellenwert),
            assumption: raw.assumption ?? "",
            followUpQuestion: [raw.followUpQuestion ?? "", frage].filter(Boolean).join(" "),
            warnings: validated.warnings,
            source: "model",
            ...(nach.offen.length ? { unresolved: nach.offen } : {}),
          };
        }
      } catch (error) {
        // Fallback unten. Der Fehler wird vom Aufrufer geloggt.
        debugLog("parseMeal Modellfehler", error);
        modellFehler = error;
      }
    }

    const offline = parseMealOffline(text);
    return {
      entries: offline.entries,
      assumption: "Werte stammen aus der internen Referenztabelle, nicht aus einer Nährwertdatenbank.",
      // Die Rückfrage lohnt nur, wenn überhaupt etwas erkannt wurde. Kam nichts
      // durch, ist der Satz keine Mahlzeit gewesen, und "Wie viel war das
      // ungefähr" auf einen Tagesplan zurückzuwerfen sieht aus, als hätte die
      // App nicht zugehört. Diesen Fall beantwortet der Aufrufer.
      followUpQuestion: naechsteFrage(offline.entries.length, offline.unresolved),
      warnings: [],
      source: "offline",
      unresolved: offline.unresolved,
      ...(modellFehler !== undefined ? { modellFehler } : {}),
    };
  }

  /** Baut aus Kühlschrankinhalt und Restbudget eine Mahlzeit. */
  async suggestMeal(params: {
    fridge: string[];
    targets: MacroTargets;
    consumed: FoodEntry[];
    waterMl?: number;
  }): Promise<MealSuggestion> {
    const totals = sumEntries(params.consumed, params.waterMl ?? 0);
    const remaining = remainingBudget(totals, params.targets);

    if (this.provider.available) {
      try {
        const raw = await this.provider.generateJson<{
          title: string;
          feasible: boolean;
          reason: string;
          ingredients: unknown;
          steps: string[];
          prepMinutes: number;
        }>({
          system: MEAL_SUGGEST_SYSTEM,
          user: buildSuggestionPrompt(params.fridge, remaining),
          schema: SUGGESTION_SCHEMA as unknown as Record<string, unknown>,
          schemaName: "mahlzeit_vorschlagen",
        });
        const validated = validateEntries(raw.ingredients);
        return {
          title: raw.title,
          feasible: Boolean(raw.feasible),
          reason: raw.reason ?? "",
          ingredients: validated.entries,
          steps: Array.isArray(raw.steps) ? raw.steps : [],
          prepMinutes: Number.isFinite(raw.prepMinutes) ? raw.prepMinutes : 0,
          source: "model",
        };
      } catch (error) {
        debugLog("suggestMeal Modellfehler", error);
      }
    }

    return offlineSuggestion(params.fridge, remaining);
  }

  /** Erzeugt die Check-in Nachricht für eine Erinnerung. */
  async checkInMessage(params: {
    reminderKind: string;
    fallback: string;
    context: string;
  }): Promise<string> {
    if (!this.provider.available) return params.fallback;
    try {
      const raw = await this.provider.generateJson<{ message: string }>({
        system: CHECKIN_SYSTEM,
        user: `Art der Erinnerung: ${params.reminderKind}\nStand des Tages:\n${params.context}`,
        schema: MESSAGE_SCHEMA as unknown as Record<string, unknown>,
        schemaName: "checkin_nachricht",
        // Das Denken zählt gegen die Grenze und lässt sich nicht abschalten.
        // Mit 300 Token blieb für die Nachricht selbst zu wenig übrig.
        maxTokens: 1024,
        effort: "low",
      });
      return raw.message?.trim() || params.fallback;
    } catch (error) {
      debugLog("checkInMessage Modellfehler", error);
      return params.fallback;
    }
  }
}

function buildSuggestionPrompt(fridge: string[], remaining: RemainingBudget): string {
  return [
    `Vorhandene Zutaten: ${fridge.join(", ") || "keine genannt"}`,
    "Restbudget für heute:",
    `- Kalorien: ${remaining.kcal} kcal`,
    `- Protein: ${remaining.proteinG} g`,
    `- Fett: ${remaining.fatG} g`,
    `- Kohlenhydrate: ${remaining.carbsG} g`,
    "Baue daraus eine Mahlzeit. Halte das Restbudget ein, Abweichung höchstens zehn Prozent.",
  ].join("\n");
}

/**
 * Offline Vorschlag ohne Modell. Bewusst simpel: er kombiniert keine Rezepte,
 * sondern nennt die vorhandenen Zutaten und das Restbudget, damit der Nutzer
 * selbst entscheiden kann. Alles andere wäre geraten.
 */
function offlineSuggestion(fridge: string[], remaining: RemainingBudget): MealSuggestion {
  const feasible = remaining.kcal >= 250 && fridge.length > 0;
  return {
    title: feasible ? "Vorschlag aus deinen Zutaten" : "Kein Vorschlag möglich",
    feasible,
    reason: feasible
      ? "Ohne Modellzugriff nenne ich dir nur den Rahmen. Die Kombination wäre sonst geraten."
      : remaining.kcal < 250
        ? `Dein Restbudget liegt bei ${remaining.kcal} kcal. Das reicht für keine volle Mahlzeit.`
        : "Du hast keine Zutaten genannt.",
    ingredients: [],
    steps: feasible
      ? [
          `Du hast noch ${remaining.kcal} kcal und ${remaining.proteinG} g Protein offen.`,
          `Nimm eine Proteinquelle aus deinem Vorrat: ${fridge.join(", ")}.`,
          "Ergänze eine Kohlenhydratquelle und Gemüse.",
        ]
      : [],
    prepMinutes: 0,
    source: "offline",
  };
}
