import type { CoachProvider } from "./provider.js";
import { HAIKU } from "./modelle.js";

/**
 * Die Antwort auf einen Check-in als Karte statt als Text.
 *
 * Vorher lief jede Antwort über den ganzen Agenten: Persona, alle
 * Werkzeuge, voller Kontext, und ein Wochenbogen mit seinen vielen Wörtern
 * landete über die Länge auf Opus mit hoher Denktiefe. Das dauerte Minuten
 * und kam als Absatz zurück, den niemand liest. Hier ist es ein einziger
 * kleiner Aufruf auf Haiku mit festem Aufbau: ein Satz, höchstens drei
 * Punkte, ein Schritt. Das Modell schreibt nur Wörter in diese Felder, die
 * Zahlen stehen in der Eingabe und kommen von dort.
 */

export interface KartePunkt {
  titel: string;
  wert: string;
  urteil: "gut" | "mittel" | "schwach";
  satz: string;
}

export interface CheckinKarte {
  kern: string;
  punkte: KartePunkt[];
  schritt: string;
}

export type CheckinAnlass = "tag" | "mitte" | "woche" | "eigen";

export const KARTE_SCHEMA = {
  type: "object",
  properties: {
    kern: { type: "string", description: "Das Wichtigste in einem Satz, höchstens 16 Wörter." },
    punkte: {
      type: "array",
      maxItems: 3,
      description: "Höchstens drei Punkte, nur was auffällt.",
      items: {
        type: "object",
        properties: {
          titel: { type: "string", description: "Ein Wort, etwa Schlaf, Energie, Training." },
          wert: { type: "string", description: "Kurz, etwa '6 von 10' oder '+2'. Nur Zahlen aus den Angaben." },
          urteil: { type: "string", enum: ["gut", "mittel", "schwach"] },
          satz: { type: "string", description: "Höchstens 12 Wörter." },
        },
        required: ["titel", "wert", "urteil", "satz"],
      },
    },
    schritt: { type: "string", description: "Genau eine konkrete Sache, höchstens 16 Wörter." },
  },
  required: ["kern", "punkte", "schritt"],
};

const SYSTEM = `Du bist daevo, Coach für Ernährung, Training und Alltag. Der Nutzer hat gerade einen Check-in ausgefüllt. Antworte ausschließlich über das Werkzeug.

Haltung: ehrlich, ohne Schmeicheln und ohne Vorwurf. Kurze Sätze, Du-Form, einfache Wörter. Keine Gedankenstriche, kein Markdown, keine Emojis. Nenne nur Zahlen, die in den Angaben stehen. Was nicht eingetragen ist, ist vergessen und kein Befund. Rate keine Ursachen: du siehst Zusammenhänge, keine Gründe.

Aufbau: kern ist das Wichtigste in einem Satz. punkte sind höchstens drei Dinge, die auffallen, jedes mit Titel, kurzem Wert, Urteil und einem kurzen Satz. schritt ist genau eine konkrete Sache für die Zeit danach.`;

const ZEIT: Record<CheckinAnlass, string> = {
  tag: "Es ist sein Check-in von heute. Der Schritt gilt für den Rest des Tages.",
  mitte: "Es ist sein Check-in aus der Wochenmitte. Der Schritt gilt für den Rest der Woche.",
  woche: "Es ist sein Wochenrückblick. Der Schritt gilt für die nächste Woche.",
  eigen: "Es ist sein eigener wöchentlicher Check-in, mit eigenen Fragen. Der Schritt gilt bis zum nächsten.",
};

function kuerzen(text: unknown, grenze: number): string {
  const t = String(text ?? "").replace(/\s+/g, " ").replace(/[–—]/g, ",").replace(/\*+/g, "").trim();
  if (t.length <= grenze) return t;
  const bis = t.slice(0, grenze);
  const stelle = bis.lastIndexOf(" ");
  return `${(stelle > grenze * 0.6 ? bis.slice(0, stelle) : bis).replace(/[,;:]$/, "")}…`;
}

/** Macht aus der Antwort des Modells eine Karte, oder null, wenn nichts Brauchbares drinsteht. */
export function karteSauber(roh: unknown): CheckinKarte | null {
  if (!roh || typeof roh !== "object") return null;
  const r = roh as Record<string, unknown>;
  const kern = kuerzen(r.kern, 140);
  if (kern.length < 3) return null;
  const punkte: KartePunkt[] = (Array.isArray(r.punkte) ? r.punkte : [])
    .map((p): KartePunkt | null => {
      if (!p || typeof p !== "object") return null;
      const q = p as Record<string, unknown>;
      const titel = kuerzen(q.titel, 24);
      const satz = kuerzen(q.satz, 110);
      if (!titel || !satz) return null;
      const urteil = q.urteil === "gut" || q.urteil === "schwach" ? q.urteil : "mittel";
      return { titel, wert: kuerzen(q.wert, 18), urteil, satz };
    })
    .filter((p): p is KartePunkt => p !== null)
    .slice(0, 3);
  return { kern, punkte, schritt: kuerzen(r.schritt, 140) };
}

/** Dieselbe Karte als Text, für das Tagebuch und die Sprachausgabe. */
export function karteText(k: CheckinKarte): string {
  return [
    k.kern,
    ...k.punkte.map((p) => `${p.titel}${p.wert ? ` ${p.wert}` : ""}: ${p.satz}`),
    k.schritt ? `Dein Schritt: ${k.schritt}` : "",
  ].filter(Boolean).join("\n");
}

export interface CheckinEingabe {
  anlass: CheckinAnlass;
  /** Die Antworten des Nutzers, eine Zeile je Wert. */
  werte: string[];
  notiz?: string;
  /** Was sich gegen das letzte Mal geändert hat. */
  vergleich?: string[];
  /** Der Stand des Tages, wenn es einen gibt. */
  lage?: string;
}

/**
 * Die Karte zu einem Check-in. Ohne Modell oder bei einem Fehler null: dann
 * steht der Eintrag gespeichert da und die Antwort fehlt, ohne dass etwas
 * Geratenes an ihre Stelle tritt.
 */
export async function checkinKarte(provider: CoachProvider, eingabe: CheckinEingabe): Promise<CheckinKarte | null> {
  if (!provider.available) return null;
  const teile = [
    ZEIT[eingabe.anlass],
    `Seine Angaben:\n${eingabe.werte.map((w) => `- ${w}`).join("\n")}`,
    eingabe.notiz ? `Seine Notiz: "${eingabe.notiz}"` : "Er hat keine Notiz geschrieben.",
    eingabe.vergleich?.length ? `Gegen das letzte Mal:\n${eingabe.vergleich.map((v) => `- ${v}`).join("\n")}` : "",
    eingabe.lage ? `Sein Stand heute:\n${eingabe.lage}` : "",
  ].filter(Boolean).join("\n\n");
  try {
    const roh = await provider.generateJson<unknown>({
      system: SYSTEM,
      user: teile,
      schema: KARTE_SCHEMA as unknown as Record<string, unknown>,
      schemaName: "checkin_karte",
      // Das Denken zählt gegen die Grenze und lässt sich nicht abschalten.
      maxTokens: 1500,
      effort: "low",
      modell: HAIKU,
    });
    return karteSauber(roh);
  } catch {
    return null;
  }
}
