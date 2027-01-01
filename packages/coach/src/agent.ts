import { alltagAusSatz, type AlltagSatz, essplanAenderungAus, istMahlzeitArt, willEigenenPlan, essenszeitAus, taeglichAus, tagVerschieben, tagZurueckAus } from "@daevo/core";
import { eintragArtAus, glaetten, grundAus, letztesPaar, satzteile, tatsachen, zahlAusWort, type Grund } from "./verstehen.js";
import { erinnerungAus, planAenderungAus, kalenderAuftragAus, tagesfrageAus, tagAusText, tagLang, istNacht, ARTEN } from "@daevo/core";
import { hatWissen, wissenAntwort, wissenQuelle, type WissenKontext } from "./wissen.js";
import { aufgabeAusSatz, terminAusSatz, zeitAusSatz, terminTag, nachtragAusSatz, planUebungAusSatz, protokollAusSatz, type AufgabenSatz, type TrainingsAuftrag } from "@daevo/core";
import type { KalenderAuftrag, TerminSatz } from "@daevo/core";
import type { MahlzeitArt, PlanAenderung, TrainingType } from "@daevo/core";
import { fehlerErklaerung } from "./fehler.js";
import { linkHinweis, linksAus } from "./links.js";
import { AGENT_TOOLS } from "./tools.js";
import { modellFuer, SONNET } from "./modelle.js";
import { parseMealOffline } from "./parse-offline.js";
import { vorratAntwort, vorratsplanAuftrag } from "./vorratsplan.js";
import { findFood } from "./foods.js";
import { systemBloecke, type Modus } from "./persona.js";
import { anhangBlock, ohneKaputteDenkbloecke, type Anhang, type ChatMessage, type CoachProvider, type ContentBlock } from "./provider.js";

/**
 * Der Assistent.
 *
 * Er führt das Gespräch und darf dabei Werkzeuge benutzen, also wirklich
 * etwas in der App verändern. Ohne Modellzugriff übernimmt ein regelbasierter
 * Pfad. Der versteht weniger, tut aber dasselbe: Mahlzeit erfassen, Wasser
 * eintragen, Stand nennen, sich etwas merken. Damit ist die App auch ohne
 * Schlüssel benutzbar und nicht nur eine leere Hülle.
 */

/** Eine Übung, wie der Nutzer sie diktiert hat. Abgeglichen wird in der App. */
export interface DiktatUebung { name: string; saetze?: number; wdh?: string; reserve?: number; pauseSek?: number; masse?: { last?: string; menge?: string }; superset?: string }

/** Liest die diktierten Übungen aus der Eingabe eines Werkzeugs. Höchstens zwanzig. */
export function diktatListe(v: unknown): DiktatUebung[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === "object" && String((x as Record<string, unknown>).name ?? "").trim() !== "")
    .slice(0, 20)
    .map((x) => ({
      name: String(x.name).trim().slice(0, 80),
      ...(Number(x.saetze) > 0 ? { saetze: Number(x.saetze) } : {}),
      ...(x.wdh != null && String(x.wdh).trim() ? { wdh: String(x.wdh).trim().slice(0, 10) } : {}),
      ...(x.reserve != null && Number.isFinite(Number(x.reserve)) ? { reserve: Number(x.reserve) } : {}),
      ...((x.pause ?? x.pauseSek) != null && Number.isFinite(Number(x.pause ?? x.pauseSek)) ? { pauseSek: Number(x.pause ?? x.pauseSek) } : {}),
      ...(x.masse && typeof x.masse === "object" ? { masse: { last: String((x.masse as Record<string, unknown>).last ?? ""), menge: String((x.masse as Record<string, unknown>).menge ?? "") } } : {}),
      ...(x.superset ? { superset: String(x.superset).slice(0, 60) } : {}),
    }));
}

/**
 * Der Tag, nach dem eine Nachricht fragt, wenn es nicht heute ist. Der Agent
 * schreibt ihn in den Prompt, damit Zeilen von heute nicht in der Antwort über
 * morgen landen. "Guten Morgen" und "heute Morgen" sind kein Tag.
 */
export function fragetagAus(nachricht: string, jetzt: Date = new Date()): { tag: string; wort: string; lang: string } | undefined {
  const heute = `${jetzt.getFullYear()}-${String(jetzt.getMonth() + 1).padStart(2, "0")}-${String(jetzt.getDate()).padStart(2, "0")}`;
  const g = tagAusText(nachricht, heute, istNacht(jetzt));
  if (!g || g.tag === heute) return undefined;
  return { tag: g.tag, wort: g.wort, lang: tagLang(g.tag) };
}

export interface AgentContext {
  /** Wer der Nutzer ist, in zwei bis vier Zeilen. */
  profil: string;
  /** Zahlen von heute, bereits gerechnet. */
  tag: string;
  /** Verdichtete Erinnerungen. */
  gedächtnis: string;
  /** Wochentag und Uhrzeit. */
  zeit: string;
  /**
   * Was der Nutzer selbst als Anweisung hinterlegt hat. Steht im Prompt ganz
   * unten und wiegt am schwersten, ausser bei den Grenzen.
   */
  eigeneAnweisungen?: string;
}

/** Was der Assistent in der App auslösen kann. Die App liefert die Umsetzung. */
export interface TaeglichEingabe {
  aktion: "anlegen" | "anzeigen" | "aendern" | "pausieren" | "fortsetzen" | "loeschen";
  beschreibung?: string;
  neu?: string;
  uhrzeit?: string;
  /** 1 Montag bis 7 Sonntag, leer heisst jeden Tag. */
  wochentage?: number[];
}

export interface AgentActions {
  mahlzeitErfassen(beschreibung: string, wann?: { tag?: string; uhrzeit?: string }): Promise<string>;
  /** Ob in dieser Nachricht schon Essen als Karte vorliegt. Fehlt, wo ohne Rückfrage eingetragen wird. */
  mahlzeitVorgelegt?(): boolean;
  produktNachschlagen(input: { suche: string; gramm?: number; erfassen?: boolean }): Promise<string>;
  tageszeitenSetzen(input: { tag?: string; aufstehen?: string; schlafen?: string }): Promise<string>;
  gespraecheDurchsuchen(input: { suche: string }): Promise<string>;
  tagZuEndePlanen(input: { mahlzeiten?: string[]; genau?: boolean }): Promise<string>;
  gespraechEinordnenAktiv(input: { ordner: string; titel?: string }): Promise<string>;
  mahlzeitKorrigieren(input: { posten?: string; neueMenge: number; mengeText?: string; tag?: string }): Promise<string>;
  /** `letzter` nimmt genau das zurück, was zuletzt eingetragen wurde, `ml` nur diese Menge Wasser. */
  eintragZuruecknehmen(input: { art?: string; suche?: string; tag?: string; letzter?: boolean; ml?: number }): Promise<string>;
  /** Ändert am zuletzt Eingetragenen den Tag, die Uhrzeit, die Dauer, die Menge Wasser oder das Lebensmittel. */
  /** Trägt eine frühere Mahlzeit noch einmal ein. */
  mahlzeitWiederholen?(input: { art?: string; tag?: string }): Promise<string>;
  letztenEintragAendern?(input: { art: string; tag?: string; uhrzeit?: string; minuten?: number; ml?: number; altMl?: number; menge?: number; mengeText?: string; statt?: string; durch?: string }): Promise<string>;
  /** Legt eine offene Aufgabe auf einen anderen Tag. */
  aufgabeVerschieben?(input: { text: string; tag: string }): Promise<string>;
  wasserEintragen(ml: number, wann?: { tag?: string }): Promise<string>;
  tagesstandAbrufen(): Promise<string>;
  /** `genau` nennt die Zutaten, für das Modell. Ohne steht nur Name, kcal, Protein und Zeit da. */
  mahlzeitVorschlagen(wunsch?: string, wie?: { genau?: boolean }): Promise<string>;
  checkinSpeichern(input: {
    energie?: number; schlaf?: number; stimmung?: number; notiz: string; herausforderung?: string;
  }): Promise<string>;
  merken(input: { text: string; art: string; wichtigkeit: number; schlagworte?: string[] }): Promise<string>;
  gedaechtnisDurchsuchen(frage: string): Promise<string>;
  einkaufslisteErstellen(input: { tage?: number; meiden?: string[] }): Promise<string>;
  einkaufslisteAbrufen(): Promise<string>;
  einkaufslisteAbhaken(input: { posten: string; stand: "gekauft" | "zuhause" | "offen" }): Promise<string>;
  einkaufslisteErgaenzen(input: { posten: string[] }): Promise<string>;
  trainingsplanAbrufen(input: { inTagen?: number }): Promise<string>;
  /** Essen, das daevo jeden Tag selbst einträgt: einmal hinterlegen, danach nie wieder erfassen. */
  taeglichVerwalten?(input: TaeglichEingabe): Promise<string>;
  anderesGym?(input: { an: boolean; tag?: string }): Promise<string>;
  /** Zeigt oder ändert die Supplements: anzeigen, hinzufuegen, aendern, entfernen. */
  supplementsVerwalten?(input: { aktion: "anzeigen" | "hinzufuegen" | "aendern" | "entfernen"; name?: string; dosis?: string; uhrzeit?: string; erinnern?: boolean }): Promise<string>;
  /** Sucht Ursachen schlechter Nächte und liefert Änderungen und Vorschläge. */
  schlafAnalysieren?(): Promise<string>;
  /** Ändert Pause, Sätze, Wiederholungen oder Reserve einer Übung im gespeicherten Trainingsplan. */
  planUebungAendern?(input: { uebung: string; einheit?: string; pauseSek?: number; saetze?: number; wdh?: string; reserve?: number; masse?: { last?: string; menge?: string } }): Promise<string>;
  /**
   * Rechnet eine Einheit für heute aus Partien und Minuten, speichert sie und
   * macht sie im Chat startbar. Die Übungen kommen aus dem Rechenkern, nie aus
   * dem Modell.
   */
  trainingHeute?(input: {
    gruppen: string[]; minuten?: number; neu?: boolean; tag?: string; uhrzeit?: string; weglassen?: string[]; tauschen?: string[];
    uebungen?: DiktatUebung[]; hinzufuegen?: DiktatUebung[]; cardio?: Array<{ art: string; minuten?: number; km?: number }>;
  }): Promise<string>;
  essensplanAbrufen?(input: { inTagen?: number }): Promise<string>;
  /** Der eigene Wochenplan fürs Essen: Interview anbieten, lesen, eine Mahlzeit ändern. */
  meinEssensplan?(input: { aktion: "interview" | "lesen" | "aendern"; art?: MahlzeitArt; tage?: number[] | null; text?: string; weg?: boolean }): Promise<string>;
  /** Merkt, was ein Termin wie "Training" im Kalender wirklich ist, etwa Volleyball. */
  kalenderTrainingMerken?(input: { titel: string; antwort: string }): Promise<string>;
  /** Ein Plan nur aus dem Vorrat, nach festen Regeln. */
  vorratsplanErstellen?(input: { tage?: number; arten?: MahlzeitArt[]; heute?: boolean; zutaten?: string[]; dazu?: string[] }): Promise<string>;
  /** Prüft eine Modellantwort gegen den zuletzt gebauten Vorratsplan. Der richtige Text, oder null, wenn alles stimmt. */
  vorratsplanPruefen?(antwort: string): string | null;
  wochenrueckblick?(): Promise<string>;
  trainingsverlaufAbrufen?(input: { tage?: number }): Promise<string>;
  /** Was an einem früheren Tag gegessen wurde, oder der Schnitt einer Woche. */
  essensverlaufAbrufen?(input: { tag?: string; tageZurueck?: number; woche?: boolean; wochenZurueck?: number }): Promise<string>;
  /** Ob ein Name eine Übung ist. Sofort, ohne Promise: der Leser fragt je Wortgruppe. */
  uebungKennen?(name: string): string | null;
  /** Sätze ins Protokoll und Übungen im Plan ändern. Null, wenn das Training damit nichts anfangen kann. */
  trainingSprache?(auftrag: TrainingsAuftrag): Promise<string | null>;
  uebungenSuchen?(input: { suche?: string; ersatzFuer?: string }): Promise<string>;
  planUebernehmen?(input: { einheiten: Array<{ titel: string; uebungen: Array<Record<string, unknown>> }> }): Promise<string>;
  ernaehrungsplanUebernehmen?(input: { mahlzeiten: Array<{ art: string; name: string; zutaten: string }> }): Promise<string>;
  zyklus?(input: { aktion: string; tag?: string; symptome?: string[] }): Promise<string>;
  lebensmittelAnlegen?(input: { name: string; kcal: number; proteinG?: number; fatG?: number; carbsG?: number; portionG?: number }): Promise<string>;
  standardsAbrufen(): Promise<string>;
  standardSetzen(input: {
    text: string; kadenz: string; art: string; ziel: number; id?: string; uhrzeit?: string; entfernen?: boolean;
  }): Promise<string>;
  trainingsplanAendern(input: PlanAenderung): Promise<string>;
  /** Liest eine Änderung eines Standards aus dem Satz und speichert sie. Null, wenn keine erkannt wurde. */
  standardAusSatz(satz: string): Promise<string | null>;
  standardBestaetigen(input: { id: string; gehalten: boolean }): Promise<string>;
  verlaufAbrufen(input: { tage?: number }): Promise<string>;
  /**
   * `stand` beantwortet die Frage nach der Verbindung statt die Woche
   * auszugeben. Beides über eine Aktion, weil beides aus demselben Bestand
   * kommt.
   */
  kalenderAbrufen(input: { tage?: number; stand?: boolean; tag?: string }): Promise<string>;
  /** Wann an einem Tag trainiert wird, mit freiem Platz. Optional, ältere Fassungen kennen es nicht. */
  trainingZeit?(input: { tag?: string }): Promise<string>;
  aufgabeAnlegen(input: { text: string; minuten?: number; faellig?: string; wichtigkeit?: number }): Promise<string>;
  aufgabeAbhaken(input: { text: string }): Promise<string>;
  aufgabenPriorisieren(): Promise<string>;
  /** Der Tag mit Uhrzeiten, eigene Aufgaben und die aus Todoist. */
  tagesplanErstellen(): Promise<string>;
  /** Die offenen Aufgaben auf die nächsten sieben Tage verteilt. */
  wochenplanErstellen(): Promise<string>;
  /** Das heutige Training an Schlaf, Stress und Kalender angepasst. */
  trainingAnpassen(input: { schlechtGeschlafen?: boolean; gestresst?: boolean }): Promise<string>;
  kopfLeeren(input: { text: string }): Promise<string>;
  musterErkennen(input: { tage?: number }): Promise<string>;
  belastungAbrufen(): Promise<string>;
  berichtErstellen(input: { tage?: number }): Promise<string>;
  bereitschaftAbrufen(input?: { fokus?: "schlaf" | "koerper" | "regeneration" }): Promise<string>;
  balanceAbrufen(input: { tage?: number }): Promise<string>;
  zeitEintragen(input: { bereich: string; minuten: number; was: string; tag?: string }): Promise<string>;
  /**
   * Eine eigene Erinnerung, wiederkehrend etwa für Medikamente, oder mit
   * `datum` einmalig an genau einem Tag.
   */
  erinnerungAnlegen(input: {
    text: string; uhrzeit?: string; bezug?: "schlafen" | "aufstehen"; versatz?: number; tage: number[]; datum?: string;
  }): Promise<string>;
  /**
   * Trägt ein Training in den echten Kalender ein oder verschiebt eines. Den
   * freien Platz rechnet die App, nicht das Modell. Fremde Termine nur mit
   * `bestaetigt`, also nach einem Ja des Nutzers.
   */
  kalenderTermin(input: KalenderAuftrag & { bestaetigt?: boolean }): Promise<string>;
  /** Ein Termin aus einem Satz: eintragen, verschieben, absagen, nachsehen. Null, wenn es ihn nicht gibt. */
  terminSprache?(auftrag: TerminSatz | { aktion: "rueckgaengig" }): Promise<string | null>;
  /** Eine bestehende Aufgabe abhaken, streichen oder einstufen. Null, wenn es sie nicht gibt. */
  aufgabeSprache?(auftrag: Exclude<AufgabenSatz, { aktion: "anlegen" | "liste" }>): Promise<string | null>;
  /** Die Zahlen des Nutzers und sein Abend laut Kalender, für die Wissensantworten ohne KI. */
  wissenKontext?(): WissenKontext;
  widerspruechePruefen(): Promise<string>;
  mittagscheckSpeichern(input: {
    energie: number; konzentration: number; saettigung: number; notiz?: string;
  }): Promise<string>;
  briefingErstellen(input: { art?: "morgen" | "abend"; tag?: string }): Promise<string>;
  tagesablaufPlanen(input: { tag?: string }): Promise<string>;
  gewichtEintragen(kg: number, wann?: { tag?: string }): Promise<string>;
  trainingEintragen(input: { art: string; minuten: number; notiz?: string; tag?: string; nochmal?: boolean }): Promise<string>;
  profilAendern(input: {
    ziel?: string; gewichtKg?: number; schritte?: number;
    aufstehen?: string; schlafen?: string; verbrauch?: number; alter?: number; groesseCm?: number; kcalZiel?: number;
  }): Promise<string>;
  fotoAlsMahlzeit(input: { hinweis?: string }): Promise<string>;
  fotoAlsVorrat(input: { hinweis?: string }): Promise<string>;
}

/**
 * Nimmt die Antwort entgegen, während sie geschrieben wird.
 *
 * `neu` verwirft, was bisher angezeigt wurde. Das passiert vor jeder Runde,
 * denn zwischen zwei Runden kann ein Werkzeug laufen, und was davor stand,
 * war nur ein Zwischenschritt.
 */
export interface Strom {
  neu(): void;
  text(stueck: string): void;
}

export interface AgentReply {
  text: string;
  /** Was tatsächlich passiert ist, für die Anzeige unter der Antwort. */
  ausgeführt: string[];
  source: "model" | "offline";
  /**
   * Warum der Modellaufruf scheiterte, falls er scheiterte. Die App braucht
   * das, um bei einem leeren Kontingent das Abo anzubieten statt nur einen
   * Satz zu zeigen.
   */
  fehlerArt?: string;
  /**
   * Der Regelweg hat den Satz nicht verstanden und nur seine Hilfe gezeigt.
   * Alles andere ist eine echte Antwort, auch wenn nichts eingetragen wurde:
   * die Einkaufsliste vorlesen ist eine Antwort.
   */
  unverstanden?: boolean;
  /**
   * Die Antwort des Regelwegs ohne die Fehlermeldung. Die App zeigt die
   * Meldung zum leeren Kontingent nicht unter jeder Nachricht, sonst steht
   * nach der Testphase derselbe Absatz unter jeder Antwort.
   */
  nurRegel?: string;
}

/**
 * Die Persona steht in persona.js. Hier bleibt nur der Verweis, damit alter
 * Code und Tests weiter etwas zum Anfassen haben.
 */
export { systemPrompt, systemBloecke, PERSONA_TEILE, type Modus } from "./persona.js";
export { modellFuer, modellFuerBilder, MODELLE, MODELL_JE_MODUS, MODELL_OPTIONEN } from "./modelle.js";

/**
 * Wie viele Runden Werkzeug und Antwort erlaubt sind.
 *
 * Sechs waren zu wenig: eine ernsthafte Frage kostet leicht drei bis vier
 * Aufrufe, bevor überhaupt geantwortet wird. Zwölf reichen auch für eine
 * Kette aus Verlauf, Gedächtnis, Standards und einer Aenderung am Profil.
 */
const MAX_STEPS = 12;

/** Womit eine Aktion beginnt, die nichts geschrieben hat, weil etwas fehlt. */
export const NICHT_GESPEICHERT = "Noch nicht gespeichert.";

/** Die Frage, die der Einkauf Befund stellt, und die, die nach der Antwort darauf kommt. */
export const ZUHAUSE_FRAGE = "Was davon hast du noch zu Hause?";
export const IDEEN_FRAGE = "Soll ich dir Ideen geben, wie du aus dem, was du zu Hause hast, Mahlzeiten zusammenstellst?";

function letzteAssistentenAntwort(verlauf: ChatMessage[]): string {
  const m = [...verlauf].reverse().find((x) => x.role === "assistant");
  if (!m) return "";
  return typeof m.content === "string" ? m.content : m.content.map((b) => ("text" in b && typeof b.text === "string" ? b.text : "")).join(" ");
}

/**
 * Die Antwort auf "Was davon hast du noch zu Hause?": eine bloße Aufzählung
 * wie "Eier, Reis, Tofu", ohne Verb. Sie gehört der Einkaufsliste und dem
 * Vorrat, und das Modell hat dabei einen Posten übersehen. Gilt nur, wenn die
 * letzte Antwort diese Frage war und die Nachricht kurz ist, ohne Fragezeichen.
 * `"nichts"` heisst: nichts davon.
 */
export function zuhauseListeAus(nachricht: string, verlauf: ChatMessage[]): string[] | "nichts" | null {
  if (!letzteAssistentenAntwort(verlauf).includes(ZUHAUSE_FRAGE)) return null;
  const t = nachricht.trim().replace(/[.!]+$/, "");
  if (!t || t.length > 300 || /\?/.test(t)) return null;
  if (/^(nichts|nix|nichts davon|gar nichts|nein)$/i.test(foldUmlauts(t))) return "nichts";
  const teile = t.split(/\s*,\s*|\s+und\s+|\s+sowie\s+|\n/i).map((p) => p.replace(/^(?:noch|auch|die|den|das|der|ich hab(?:e)?|hab(?:e)? ich)\s+/i, "").trim()).filter(Boolean);
  if (!teile.length || teile.length > 25) return null;
  // Eine Aufzählung hat kurze Teile. Ein Satz mit Verb ist keine.
  if (teile.some((p) => p.split(/\s+/).length > 4 || p.length > 40)) return null;
  return teile;
}

/** Die Antwort auf die Frage nach Ideen: ja, nein oder keins von beiden. */
export function ideenAntwortAus(nachricht: string, verlauf: ChatMessage[]): "ja" | "nein" | null {
  if (!letzteAssistentenAntwort(verlauf).includes(IDEEN_FRAGE)) return null;
  const t = foldUmlauts(nachricht.toLowerCase()).trim().replace(/[.!]+$/, "");
  if (/^(ja|jap|jo|gerne|gern|klar|bitte|ja bitte|ja gerne|ja klar|mach das|los|okay|ok|sehr gerne|unbedingt|auf jeden fall)$/.test(t)) return "ja";
  if (/^(nein|nee|nope|nicht jetzt|jetzt nicht|spaeter|heute nicht|nein danke|lieber nicht)$/.test(t)) return "nein";
  return null;
}

/**
 * Die Antwort auf "Im Kalender steht „Training“. Was für ein Training ist das?".
 * Der Titel steht in den Anführungszeichen der Frage. Eine kurze Antwort
 * ("Volleyball", "Krafttraining") geht ohne Modell an die Aktion, die sie
 * speichert. Ein längerer Satz bleibt beim Modell, das nach dem Werkzeug
 * `kalender_training_merken` greifen kann.
 */
export function kalenderTrainingAntwortAus(nachricht: string, verlauf: ChatMessage[]): { titel: string; antwort: string } | null {
  const m = /Im Kalender steht „([^“]{1,80})“\. Was für ein Training ist das\?/.exec(letzteAssistentenAntwort(verlauf));
  if (!m) return null;
  const t = nachricht.trim().replace(/[.!]+$/, "");
  if (!t || /\?/.test(t) || t.split(/\s+/).length > 4 || t.length > 40) return null;
  return { titel: m[1]!, antwort: t };
}

export class Agent {
  constructor(private readonly provider: CoachProvider) {}

  async respond(params: {
    nachricht: string;
    verlauf: ChatMessage[];
    kontext: AgentContext;
    aktionen: AgentActions;
    /** Bilder oder PDFs, die der Nutzer zu dieser Nachricht mitschickt. */
    anhaenge?: Anhang[];
    /** "auto" folgt der Zuordnung je Modus, ein Modellname gewinnt. */
    modellWahl?: string;
    /** "schnell", "normal" oder "gruendlich". Ein Wahrheitswert gilt weiter. */
    tempo?: Tempo | boolean;
    /** Nimmt die Antwort entgegen, während sie entsteht. */
    strom?: Strom;
    /** Ob Links gelesen werden dürfen (Pro). Ohne Angabe ja. */
    linkLesen?: boolean;
  }): Promise<AgentReply> {
    // Die Antwort auf die Einkaufsfrage ("Eier, Reis, Tofu") und auf die Frage
    // nach Ideen danach laufen ohne Modell: ein Aufruf für alle Posten, kein
    // Posten wird übersehen, und es kostet keine Anfrage.
    const zuhause = zuhauseListeAus(params.nachricht, params.verlauf);
    if (zuhause === "nichts") return { text: "Dann bleibt die Liste, wie sie ist.", ausgeführt: [], source: "offline" };
    if (zuhause) {
      const text = await params.aktionen.einkaufslisteAbhaken({ posten: zuhause.join(", "), stand: "zuhause" });
      return { text, ausgeführt: ["Einkaufsliste aktualisiert"], source: "offline" };
    }
    const ideen = ideenAntwortAus(params.nachricht, params.verlauf);
    if (ideen === "nein") return { text: "Alles klar. Sag Bescheid, wenn du Ideen willst.", ausgeführt: [], source: "offline" };
    if (ideen === "ja") return { text: await params.aktionen.mahlzeitVorschlagen(undefined), ausgeführt: [], source: "offline" };
    // Ein Plan aus dem Kühlschrank läuft ohne Modell, nur das Foto liest eines.
    // Im Betrieb standen Vollkornbrot und Nudeln im Plan, die niemand hatte.
    // Was hier gebaut wird, kann nichts enthalten, das nicht genannt ist.
    if (params.aktionen.vorratsplanErstellen) {
      const antwort = vorratAntwort(params.nachricht, letzteAssistentenAntwort(params.verlauf));
      if (antwort === "lassen") return { text: "Alles klar, der Plan bleibt so.", ausgeführt: [], source: "offline" };
      if (antwort) return { text: await params.aktionen.vorratsplanErstellen({ dazu: antwort.dazu }), ausgeführt: [], source: "offline" };
      const auftrag = vorratsplanAuftrag(params.nachricht, Boolean(params.anhaenge?.length));
      if (auftrag) return { text: await params.aktionen.vorratsplanErstellen(auftrag), ausgeführt: [], source: "offline" };
    }
    // Eindeutige Kurzbefehle gehen gar nicht erst ans Modell. Für "500 ml
    // Wasser" rechnet die App ohnehin selbst, das Modell würde nur den Satz
    // drumherum schreiben, für zwei bis vier Sekunden und eine Anfrage aus
    // dem Kontingent. Greift der Regelweg doch nicht, läuft alles wie immer.
    if (this.provider.available && !params.anhaenge?.length && schnellweg(params.nachricht)) {
      const sofort = await runOffline(params.nachricht, params.aktionen);
      if (sofort.ausgeführt.length) return sofort;
    }
    // Die Antwort auf die Frage nach dem Training im Kalender geht ohne Modell
    // an die Aktion, die sie speichert.
    const kalTraining = params.aktionen.kalenderTrainingMerken ? kalenderTrainingAntwortAus(params.nachricht, params.verlauf) : null;
    if (kalTraining) {
      return { text: await params.aktionen.kalenderTrainingMerken!(kalTraining), ausgeführt: ["Trainingsart gemerkt"], source: "offline" };
    }
    if (this.provider.available) {
      // Ein abgerissenes Netz oder eine überlastete Schnittstelle ist oft nach
      // einer Sekunde vorbei. Ein zweiter Versuch läuft aber nur, solange noch
      // nichts passiert ist: kein Werkzeug gerufen, kein Wort in der Blase.
      // Sonst stünde eine Mahlzeit zweimal im Tag oder die Antwort doppelt da.
      let gerufen = 0;
      let geschrieben = 0;
      const aktionen = new Proxy(params.aktionen, {
        get(ziel, name, empfaenger) {
          const wert = Reflect.get(ziel, name, empfaenger);
          return typeof wert === "function" ? (...args: unknown[]) => { gerufen++; return wert.apply(ziel, args); } : wert;
        },
      });
      const strom = params.strom ? { neu: () => params.strom!.neu(), text: (t: string) => { geschrieben++; params.strom!.text(t); } } : undefined;
      // Sagt er "trag ein", steht es danach im Tag, auch wenn das Modell das
      // Werkzeug nicht gerufen hat. Im Betrieb kam "trag ein, dass ich zum
      // Mittag ... esse" als Plan an, die Antwort klang nach erledigt, und in
      // Ernährung stand fünf Stunden später nichts.
      const sicherEingetragen = async (roh: AgentReply): Promise<AgentReply> => {
        // Hat das Modell einen Vorratsplan umformuliert und dabei etwas
        // dazuerfunden, steht der gerechnete Plan da.
        const richtig = params.aktionen.vorratsplanPruefen?.(roh.text) ?? null;
        const r = richtig === null ? roh : { ...roh, text: richtig };
        if (!mahlzeitAuftrag(params.nachricht)) return r;
        // Auch "Clear Whey erfasst" aus der Produktsuche ist eingetragen. Vorher
        // lief derselbe Satz hier ein zweites Mal, und das Whey stand doppelt da.
        if (params.aktionen.mahlzeitVorgelegt?.() === true || r.ausgeführt.some((n) => /Mahlzeit|Eintrag|Foto|erfasst$/.test(n))) return r;
        const text = await params.aktionen.mahlzeitErfassen(params.nachricht);
        if (!/kcal/.test(text)) return r;
        return { ...r, text: [r.text, text].filter(Boolean).join("\n\n"), ausgeführt: [...r.ausgeführt, "Mahlzeit eingetragen"] };
      };
      try {
        try {
          return await sicherEingetragen(await this.runModel({ ...params, aktionen, strom }));
        } catch (erster) {
          const art = fehlerErklaerung(erster).art;
          if ((art !== "netz" && art !== "ueberlastet") || gerufen || geschrieben) throw erster;
          await new Promise((fertig) => setTimeout(fertig, 1500));
          return await sicherEingetragen(await this.runModel({ ...params, aktionen, strom }));
        }
      } catch (error) {
        if (isDebug()) console.error("Agent Modellfehler", error);
        // Eine Nachricht, die etwas Neues sagen will, verlangt das Modell. Der
        // Regelweg darf daraus nichts anlegen: im Betrieb wurde aus einer
        // langen Beschwerde über ein falsches Training eine Aufgabe "dass ich
        // das machen muss", samt einer Liste aller Aufgaben des Tages.
        const offline = gerufen
          ? { text: "", ausgeführt: [], source: "offline" as const, unverstanden: true }
          : await runOffline(params.nachricht, params.aktionen, Boolean(params.anhaenge?.length), { nachModellfehler: true, verlauf: params.verlauf });
        // Die Meldung von Anthropic trägt den Grund. Sie wegzuwerfen und durch
        // "nicht erreichbar" zu ersetzen, kostet den Nutzer jede Chance, den
        // Fehler selbst zu beheben.
        const deutung = fehlerErklaerung(error);
        const nachsatz = deutung.nochmal ? " Versuch es gleich nochmal." : "";
        const hinweis = `${deutung.text}${nachsatz}`;

        // Der Regelweg kommt mit, sobald er den Satz verstanden hat, auch
        // wenn er nur etwas vorliest. Nach dem Ende der Testphase ist er die
        // ganze App: wer dann nach seiner Einkaufsliste fragt und nur "dafür
        // brauchst du Plus" liest, hat eine App, die nicht hält, was sie
        // verspricht. Nur die allgemeine Hilfe bleibt weg, die wirkt neben
        // der Meldung, als hätte die App nicht zugehört.
        const schonGetan = gerufen ? " Was ich vor dem Abbruch schon erledigt habe, ist gespeichert." : "";
        if (offline.unverstanden) return { ...offline, fehlerArt: deutung.art, text: `${hinweis}${schonGetan}` };
        // Steht die Meldung schon im Text, etwa weil das Auslesen der
        // Mahlzeit am selben Kontingent scheiterte, kommt sie nicht zweimal.
        const text = offline.text.includes(deutung.text) ? offline.text : `${offline.text}\n\n${hinweis}`;
        return { ...offline, fehlerArt: deutung.art, text, nurRegel: offline.text };
      }
    }
    return runOffline(params.nachricht, params.aktionen, Boolean(params.anhaenge?.length), { verlauf: params.verlauf });
  }

  private async runModel(params: {
    nachricht: string;
    verlauf: ChatMessage[];
    kontext: AgentContext;
    aktionen: AgentActions;
    anhaenge?: Anhang[];
    modellWahl?: string;
    tempo?: Tempo | boolean;
    strom?: Strom;
    linkLesen?: boolean;
  }): Promise<AgentReply> {
    const tempo = params.tempo ?? "normal";
    const tiefe = tiefeAnheben(denktiefe(params.nachricht, Boolean(params.anhaenge?.length)), tempo);
    // Eine ausdrückliche Modellwahl des Nutzers gewinnt über das Tempo. Wer
    // Opus fest einstellt, will Opus, auch wenn es länger dauert.
    const wahl = params.modellWahl ?? "auto";
    const schnellerWeg = wahl === "auto" ? modellFuerTempo(tiefe.modus, tempo) : null;
    const modell = modellFuer(tiefe.modus, schnellerWeg ?? wahl);
    // Das Werkzeug zum Öffnen einer Seite gibt es nur, wenn die Nachricht selbst
    // einen Link trägt. Ohne Pro bekommt das Modell keinen Zugriff, aber den
    // Hinweis, das ehrlich zu sagen.
    const links = linksAus(params.nachricht);
    const linkOffen = params.linkLesen !== false;
    const system = systemBloecke({
      linkHinweis: links.length ? linkHinweis(links, linkOffen) : undefined,
      modus: tiefe.modus,
      zeit: params.kontext.zeit,
      profil: params.kontext.profil,
      tag: params.kontext.tag,
      gedächtnis: params.kontext.gedächtnis,
      eigeneAnweisungen: params.kontext.eigeneAnweisungen,
      fragetag: fragetagAus(params.nachricht),
    });

    // Anhänge stehen vor dem Text. Sonst liest das Modell die Frage, bevor es
    // das Bild kennt, und fängt an zu raten.
    const anhaenge = params.anhaenge ?? [];
    const inhalt: string | ContentBlock[] = anhaenge.length
      ? [...anhaenge.map(anhangBlock), { type: "text" as const, text: params.nachricht || "Schau dir das an." }]
      : params.nachricht;
    // Ein Verlauf aus einer älteren Fassung kann leere Denkblöcke tragen. Die
    // lehnt die API ab, und zwar bei jeder weiteren Nachricht in diesem
    // Gespräch, nicht nur bei der einen. Deshalb wird hier gefiltert und nicht
    // nur beim Empfangen.
    const verlauf: ChatMessage[] = params.verlauf.map((m) =>
      Array.isArray(m.content) ? { ...m, content: ohneKaputteDenkbloecke(m.content) } : m,
    );
    const messages: ChatMessage[] = [...verlauf, { role: "user", content: inhalt }];
    const ausgeführt: string[] = [];

    for (let step = 0; step < MAX_STEPS; step++) {
      // Jede Runde beginnt einen neuen Abschnitt. Schreibt das Modell etwas,
      // ruft dann ein Werkzeug und schreibt danach die eigentliche Antwort,
      // soll der erste Teil nicht stehen bleiben. Er steht auch nicht in der
      // gespeicherten Antwort.
      params.strom?.neu();
      const response = await this.provider.converse({
        system,
        messages,
        tools: AGENT_TOOLS,
        effort: tiefe.effort,
        maxTokens: tiefe.maxTokens,
        modell: modell.id,
        ohneEffort: !modell.kannEffort,
        ...(links.length && linkOffen ? { linkLesen: links.length } : {}),
        ...(params.strom ? { onText: (stueck: string) => params.strom?.text(stueck) } : {}),
      });
      const toolUses = response.content.filter(
        (block): block is Extract<ContentBlock, { type: "tool_use" }> => block.type === "tool_use",
      );

      // Die aktuellen Modelle können eine Anfrage ablehnen. Dann kommt
      // Status 200 mit stop_reason refusal und oft ohne Text. Eine leere
      // Blase sähe aus wie eine hängende App.
      if (response.stopReason === "refusal") {
        const text = textOf(response.content);
        return {
          text: text || "Darauf kann ich so nicht antworten. Formulier es bitte anders, dann versuche ich es nochmal.",
          ausgeführt,
          source: "model",
        };
      }
      // Das Öffnen einer Seite läuft auf dem Server der API. Erreicht es sein
      // Zeitfenster, kommt pause_turn, und dieselbe Antwort setzt fort. Ohne
      // diesen Zweig bliebe der Nutzer mit dem halben Satz stehen.
      if (response.stopReason === "pause_turn") {
        messages.push({ role: "assistant", content: response.content });
        continue;
      }
      if (toolUses.length === 0 || response.stopReason !== "tool_use") {
        return { text: textOf(response.content), ausgeführt, source: "model" };
      }

      messages.push({ role: "assistant", content: response.content });
      // Werkzeuge, die nur lesen, laufen gleichzeitig. Fragt das Modell nach
      // Tagesstand, Kalender und Belastung in einer Runde, wartete der Nutzer
      // sonst auf drei Abrufe hintereinander, Produktsuche und Todoist gehen
      // dabei übers Netz. Sobald ein Aufruf schreibt, bleibt die Reihenfolge:
      // zwei Einträge in denselben Tag dürfen sich nicht überholen.
      const nurLesen = toolUses.every((c) => NUR_LESEN.has(c.name));
      const outcomes = nurLesen
        ? await Promise.all(toolUses.map((c) => execute(c.name, c.input, params.aktionen)))
        : [];
      if (!nurLesen) {
        for (const call of toolUses) outcomes.push(await execute(call.name, call.input, params.aktionen));
      }
      const results: ContentBlock[] = toolUses.map((call, i) => {
        const outcome = outcomes[i]!;
        if (outcome.notiz) ausgeführt.push(outcome.notiz);
        return {
          type: "tool_result",
          tool_use_id: call.id,
          content: outcome.text,
          ...(outcome.fehler ? { is_error: true } : {}),
        };
      });
      messages.push({ role: "user", content: results });
    }

    return {
      text: "Da habe ich mich verrannt. Sag es mir nochmal in einem Satz.",
      ausgeführt,
      source: "model",
    };
  }
}

/**
 * Entscheidet, wie gründlich das Modell für diese Nachricht nachdenken soll.
 *
 * Der Grund ist nicht Geiz, sondern Passung. "Zwei Eier gegessen" braucht ein
 * Werkzeug und einen Satz, da ist Nachdenken verschwendete Zeit. "Warum bin
 * ich seit Wochen müde" braucht Zusammenhänge über Schlaf, Kalorien, Training
 * und Stress. Wer beides gleich behandelt, macht entweder das eine langsam
 * oder das andere dumm.
 */
export function denktiefe(nachricht: string, mitAnhang = false): {
  effort: "low" | "medium" | "high";
  maxTokens: number;
  modus: Modus;
} {
  const text = foldUmlauts(nachricht.toLowerCase());
  const woerter = text.split(/\s+/).filter(Boolean).length;

  // Alles, was wehtut. Das hat Vorrang vor jeder anderen Erkennung: wer von
  // Schuld oder Trauer schreibt und dabei nebenbei Kalorien erwähnt, will
  // nicht über Kalorien reden.
  const psyche = pattern(
    "schuld", "scham", "schäme", "schame", "traurig", "trauer", "einsam", "verletzt mich",
    "angst", "panik", "druck", "überfordert", "uberfordert", "ausgebrannt", "burnout",
    "hasse mich", "mag mich nicht", "selbstwert", "wertlos", "versagt", "versager",
    "depress", "antrieb", "sinnlos", "kraftlos", "innerlich leer",
    "beziehung", "trennung", "herz gebrochen", "verliebt", "ex freundin", "exfreundin",
    "familie", "schwester", "bruder", "mutter", "vater", "eltern",
    "therapie", "therapeut", "psycholog",
    "aufschieben", "prokrastin", "impulskontrolle", "handysucht", "social media",
    "porno", "rückfall", "ruckfall", "diszipliniert", "keine motivation", "keine lust mehr",
    "libido", "erektion", "einsamkeit", "grübel", "grubel", "gedankenkarussell",
    "schlechtes gewissen", "mach\\w* mich( \\w+){0,3} fertig", "mit den nerven",
    "schaffe nichts", "schaffe es nicht", "nichts geschafft", "krieg nichts",
    // Gefunden im Live-Test: "ich fühl mich leer und weiß nicht, ob das
    // alles Sinn hat" lief auf dem Modell fürs Eintragen.
    "fuehl\\w* mich (\\w+ ){0,3}(leer|mies|schlecht|kaputt|allein|wertlos|traurig)",
    "keinen sinn", "sinn hat", "sinn macht", "nicht mehr kann",
  ).test(text);

  // Arbeit, Geld, Zeit, Aufbau.
  const planung = pattern(
    "geld", "einkommen", "umsatz", "gewinn", "verdien", "gehalt", "preis", "preise",
    "euro", "netto", "brutto", "monatlich", "honorar", "stundensatz", "einnahmen",
    "kunden", "kundin", "angebot", "business", "selbstständig", "selbststandig", "firma",
    "steuer", "rechnung", "vertrag", "gründ", "grund ung", "franchise", "investier",
    "etf", "aktien", "vermögen", "vermogen", "sparen", "rente",
    "zeitmanagement", "kalender", "woche planen", "tagesplan", "prioritäten", "prioritaten",
    "content", "reichweite", "instagram", "tiktok", "marketing", "funnel",
  ).test(text);

  // Echte Fachfragen zu Training, Ernährung, Regeneration.
  const fachlich = pattern(
    "protein", "kalorien", "makro", "defizit", "überschuss", "uberschuss", "kohlenhydrat",
    "kreatin", "supplement", "eiweiss", "eiweiß",
    "training", "trainingsplan", "satz", "sätze", "satze", "wiederholung", "progression",
    "periodisierung", "regeneration", "übertraining", "ubertraining", "muskelaufbau",
    "abnehmen", "zunehmen", "diät", "diat", "refeed", "cheat",
    "schlaf", "müde", "mude", "energielos", "erschöpft", "erschopft", "testosteron", "hormon",
    "verletz", "schmerz", "plateau", "stagnation", "tut sich nichts",
    "nehme nicht ab", "nehme nicht zu", "puls", "herzfrequenz",
  ).test(text);

  // Fragt er überhaupt etwas, oder erzählt er nur.
  const fragt = pattern(
    // Am Wortanfang: "erklär" steckt in "Steuererklärung", und der Satz
    // "ich muss die Steuererklärung machen" galt als Frage und lief auf Opus.
    "warum", "wieso", "weshalb", "\\berklär", "\\berklar", "wie kommt", "wie funktioniert",
    "was denkst", "was meinst", "was hältst", "was halt", "soll ich", "sollte ich",
    "lohnt sich", "besser", "vergleich", "unterschied", "sinnvoll", "wirklich",
    "wie schaffe", "wie kriege", "was kann ich tun", "hilf mir", "was mache ich",
    "ich verstehe nicht", "stimmt das", "richtig so", "wie gehe ich",
  ).test(text) || text.includes("?");

  // Die Stufen im Einzelnen:
  //
  // psyche und planung bleiben auf hoch. Dort entscheidet sich, ob die App
  // etwas wert ist, und dort wird nicht gespart.
  //
  // Fachfragen laufen auf mittel. Anthropic gibt für Wissensarbeit an, dass
  // mittlere Denktiefe die Genauigkeit der Voreinstellung bei 70 bis 85
  // Prozent der Kosten erreicht. Das ist eine veröffentlichte Angabe, keine
  // Messung an den Daten dieses Nutzers. Mittel antwortet zusätzlich
  // schneller. Wer das anders will, stellt im Profil "immer gründlich" ein.
  //
  // maxTokens ist kein Sparhebel, sondern eine Notbremse. Bezahlt wird, was
  // wirklich geschrieben wird. Ein zu niedriger Wert schneidet nur mitten im
  // Satz ab. Deshalb stehen die Werte hoch genug, dass keine Antwort abbricht.
  if (psyche) return { effort: "high", maxTokens: 8192, modus: "psyche" };

  // Eine Aufgabe eintragen oder abhaken ist kein Planungsgespräch, auch wenn
  // das Wort Steuer darin steht. "Ich muss bis Freitag die Steuer machen" lief
  // im Live-Test auf Opus mit höchster Denktiefe, für 15 Cent.
  if (!fragt && woerter <= 25 && /\b(ich muss|muss ich noch|erledigt|abgehakt|hab ich gemacht)\b/.test(text)) {
    return { effort: "low", maxTokens: 4096, modus: "standard" };
  }

  // Der Schwall. Wer in einem Stück mehr als sechzig Wörter schreibt oder
  // spricht, erzählt selten nur eine Sache. Das ist Ordnungsarbeit über
  // mehrere Themen und gehört auf die höchste Stufe, nicht auf Smalltalk.
  const schwall = pattern(
    "kopf schwirrt", "geht mir durch den kopf", "alles zu viel", "chaos im kopf",
    "weiss nicht wo ich anfangen", "weiß nicht wo ich anfangen", "so viel gleichzeitig",
    "kopf leeren", "gedanken sortieren", "alles raus",
  ).test(text) || woerter > 60;
  if (schwall && !mitAnhang) return { effort: "high", maxTokens: 8192, modus: "planung" };

  // Ein Bild auszuwerten heisst Mengen schätzen. Das passiert aber nicht hier,
  // sondern im eigenen Aufruf der Bildauswertung. Im Gespräch entscheidet das
  // Modell nur, welches Werkzeug es ruft, und fasst danach zusammen.
  if (mitAnhang && !planung) return { effort: "medium", maxTokens: 4096, modus: "coaching" };
  if (planung && (fragt || woerter > 8)) return { effort: "high", maxTokens: 8192, modus: "planung" };
  if (fachlich && (fragt || woerter > 8)) return { effort: "medium", maxTokens: 4096, modus: "coaching" };

  // Reines Erfassen: kurz, und es geht um Essen, Trinken oder Gewicht.
  // Bis vierzig Wörter: ein diktierter Teller mit fünf Posten hat schnell
  // zwanzig, und mit der alten Grenze von vierzehn lief genau der auf Sonnet
  // mit vollem Kontext, für das Zwanzigfache. Haiku 5.5 trägt solche Sätze
  // vollständig ein, gemessen an echten Sätzen.
  const erfassen = /\b(gegessen|getrunken|hatte|wiege|gewogen|ml|gramm|minuten trainiert|trainiert|eingetragen|trag\w*|korrigier\w*|raus\w*|war nur|war doch)\b/.test(text);
  if (erfassen && woerter <= 40 && !fragt) return { effort: "low", maxTokens: 2048, modus: "erfassen" };

  if (fragt) return { effort: "medium", maxTokens: 4096, modus: "coaching" };
  return { effort: "low", maxTokens: 4096, modus: "standard" };
}

/**
 * Hebt die Denktiefe an, wenn der Nutzer das so eingestellt hat.
 *
 * Der Schalter im Profil heisst "immer gründlich". Er setzt jede Nachricht auf
 * die höchste Stufe. Das kostet mehr und antwortet langsamer, und genau das
 * steht auch daneben.
 */
export type Tempo = "schnell" | "normal" | "gruendlich";

export interface Tiefe {
  effort: "low" | "medium" | "high";
  maxTokens: number;
  modus: Modus;
}

/**
 * Wie gründlich, und damit wie schnell.
 *
 * Drei Stufen statt eines Schalters. Der Grund kam aus dem Betrieb: eine
 * diktierte Frage nach der Tagesstruktur landete auf Opus mit höchster
 * Denktiefe und brauchte über eine Minute. Die Antwort war gut, aber der
 * Nutzer wollte in dem Moment keine Abhandlung, sondern eine Reihenfolge.
 *
 * Gesprochene Nachrichten sind von Natur aus lang. Länge ist deshalb ein
 * schlechtes Mass für die nötige Tiefe, und wer viel diktiert, landet dauernd
 * auf der teuersten und langsamsten Stufe, ohne es gewollt zu haben.
 *
 * `schnell` deckelt auf mittlere Denktiefe. Was dabei wegfällt, ist echte
 * Qualität, keine eingebildete: die Antwort wird kürzer gedacht. Deshalb ist
 * es nicht die Voreinstellung, sondern eine Wahl, die der Nutzer trifft.
 *
 * Psyche bleibt von `schnell` unberührt. Wer über Scham redet, bekommt keine
 * schnelle Antwort, auch wenn er eingestellt hat, dass es schnell gehen soll.
 * Das ist der eine Ort, an dem die App die Einstellung überstimmt, und der
 * Grund steht hier: eine hingeworfene Antwort auf so etwas ist schlimmer als
 * eine langsame.
 */
export function tiefeAnheben(tiefe: Tiefe, tempo: Tempo | boolean): Tiefe {
  // Der alte Schalter war ein Wahrheitswert. Eine gespeicherte Einstellung aus
  // einer älteren Fassung darf nicht dazu führen, dass plötzlich alles auf
  // Sparflamme läuft.
  const stufe: Tempo = typeof tempo === "boolean" ? (tempo ? "gruendlich" : "normal") : tempo;

  if (stufe === "gruendlich") {
    return { ...tiefe, effort: "high", maxTokens: Math.max(tiefe.maxTokens, 4096) };
  }
  if (stufe === "schnell" && tiefe.modus !== "psyche") {
    return {
      ...tiefe,
      effort: tiefe.effort === "high" ? "medium" : tiefe.effort,
      maxTokens: Math.min(tiefe.maxTokens, 4096),
    };
  }
  // Die Voreinstellung denkt höchstens mittel. Hohe Denktiefe auf Opus
  // dauerte im Betrieb 45 Sekunden bis zum ersten Wort: das Denken kommt
  // vor der Antwort, und jede Runde mit einem Werkzeug denkt neu. Eine
  // Antwort, auf die man so lange wartet, wird nicht gelesen, sondern die
  // App wird geschlossen. Hoch bleibt eine Wahl im Profil, "immer
  // gründlich". Psyche bleibt auf Opus und behält die volle Länge.
  if (tiefe.effort === "high") return { ...tiefe, effort: "medium" };
  // Fachfragen laufen in der Voreinstellung auf niedrig. Mittlere Denktiefe
  // brauchte auf Sonnet vor dem ersten Wort mehrere Sekunden, und im Betrieb
  // war genau das die Klage: der Coach antwortet zu langsam. Wer mehr
  // Nachdenken will, stellt "immer gründlich" ein.
  if (tiefe.modus === "coaching" && tiefe.effort === "medium") return { ...tiefe, effort: "low" };
  return tiefe;
}

/**
 * Das Modell, wenn es schnell gehen soll.
 *
 * Planung rutscht von Opus auf Sonnet. Eine Reihenfolge für fünf Vorhaben
 * braucht kein Modell, das über Zielkonflikte nachdenkt, sondern eines, das
 * schnell sortiert. Psyche bleibt auf Opus, aus demselben Grund wie oben.
 */
export function modellFuerTempo(modus: Modus, tempo: Tempo | boolean): string | null {
  const stufe: Tempo = typeof tempo === "boolean" ? (tempo ? "gruendlich" : "normal") : tempo;
  if (stufe === "gruendlich") return null;
  // Planung auf Opus war der zweite Teil der 45 Sekunden. Eine Reihenfolge
  // für den Tag braucht kein Modell, das über Zielkonflikte nachdenkt.
  if (modus === "planung") return SONNET;
  return null;
}

function textOf(content: ContentBlock[]): string {
  return content
    .filter((b): b is Extract<ContentBlock, { type: "text" }> => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
}

interface ToolOutcome {
  text: string;
  notiz?: string;
  fehler?: boolean;
}

/** Vermerk, unter dem die App den Knopf zum Interview für den eigenen Essensplan zeigt. */
export const INTERVIEW_BEREIT = "Interview bereit";

/** Werkzeuge ohne Schreibzugriff, die gleichzeitig laufen dürfen. */
export const NUR_LESEN = new Set([
  "tagesstand_abrufen", "verlauf_abrufen", "kalender_abrufen", "gespraeche_durchsuchen",
  "produkt_nachschlagen", "balance_abrufen", "muster_erkennen", "bericht_erstellen",
  "belastung_abrufen", "bereitschaft_abrufen", "widersprueche_pruefen",
  "trainingsplan_abrufen", "essensplan_abrufen", "vorratsplan_erstellen", "wochenrueckblick", "essensverlauf_abrufen", "standards_abrufen", "gedaechtnis_durchsuchen", "uebungen_suchen",
]);

/**
 * Der Vermerk unter der Antwort nur, wenn wirklich etwas passiert ist. Vorher
 * stand "Mahlzeit korrigiert" auch da, wenn die App keinen Eintrag fand, und
 * dem Modell fehlte jedes Zeichen, dass es noch nicht fertig ist.
 */
function mitVermerk(text: string, notiz: string, gelungen?: RegExp): ToolOutcome {
  if (text.startsWith(NICHT_GESPEICHERT) || (gelungen && !gelungen.test(text))) return { text };
  return { text, notiz };
}

/** Für das Modell: das Essen liegt als Karte vor, die Frage stellt die App. */
const VORGELEGT = " (Es steht NICHT im Tag. Die App zeigt es als Karte und fragt selbst, ob es so stimmt und welche Mahlzeit es war. "
  + "Behaupte nicht, es sei eingetragen, zähle nichts auf und rufe kein weiteres Werkzeug für dasselbe Essen auf.)";

async function execute(
  name: string,
  input: Record<string, unknown>,
  actions: AgentActions,
): Promise<ToolOutcome> {
  try {
    switch (name) {
      case "mahlzeit_erfassen": {
        const text = await actions.mahlzeitErfassen(String(input.beschreibung ?? ""), {
          tag: typeof input.tag === "string" ? input.tag : undefined,
          uhrzeit: typeof input.uhrzeit === "string" ? input.uhrzeit : undefined,
        });
        // Die App zeigt den Eintrag als Karte. Ohne den Hinweis stand dieselbe
        // Liste zweimal untereinander. Die Summe bleibt, für Uhr und Vorlesen.
        if (/^Vorschlag/.test(text)) return { text: text + VORGELEGT, notiz: "Mahlzeit eingetragen" };
        const karte = /Diese Mahlzeit zusammen/.test(text) ? " (Die App zeigt die Posten als Karte. Zähle sie nicht noch einmal auf, nenne höchstens die Summe.)" : "";
        return mitVermerk(text + karte, "Mahlzeit eingetragen", /^(?!.*Stand unverändert).*kcal/s);
      }
      case "mahlzeit_korrigieren": {
        const mengeText = typeof input.mengeText === "string" && input.mengeText.trim() ? input.mengeText.trim() : undefined;
        const menge = Number(input.neueMenge ?? String(mengeText ?? "").replace(",", ".").match(/\d+(?:\.\d+)?/)?.[0]);
        if (!Number.isFinite(menge) || menge <= 0) {
          return { text: "Für die Korrektur brauche ich die richtige Menge als Zahl.", fehler: true };
        }
        const text = await actions.mahlzeitKorrigieren({
          posten: typeof input.posten === "string" ? input.posten : undefined,
          neueMenge: menge,
          ...(mengeText ? { mengeText } : {}),
          ...(typeof input.tag === "string" && input.tag ? { tag: input.tag } : {}),
        });
        return mitVermerk(text, "Mahlzeit korrigiert", /^Korrigiert/);
      }
      case "eintrag_zuruecknehmen": {
        const text = await actions.eintragZuruecknehmen({
          art: typeof input.art === "string" ? input.art : undefined,
          suche: typeof input.suche === "string" ? input.suche : undefined,
          tag: typeof input.tag === "string" ? input.tag : undefined,
        });
        return mitVermerk(text, "Eintrag zurückgenommen", /^(Raus|Zurückgenommen|Gelöscht|Wasser)/);
      }
      case "wasser_eintragen": {
        const ml = clamp(Number(input.ml), 1, 5000);
        const tag = typeof input.tag === "string" && input.tag ? input.tag : undefined;
        const text = await actions.wasserEintragen(ml, tag ? { tag } : undefined);
        return mitVermerk(text, `${ml} ml Wasser eingetragen`);
      }
      case "tagesstand_abrufen":
        return { text: await actions.tagesstandAbrufen() };
      case "mahlzeit_vorschlagen": {
        const wunsch = typeof input.wunsch === "string" ? input.wunsch : undefined;
        return { text: await actions.mahlzeitVorschlagen(wunsch, { genau: true }) };
      }
      case "checkin_speichern": {
        const text = await actions.checkinSpeichern({
          energie: optionalScore(input.energie),
          schlaf: optionalScore(input.schlaf),
          stimmung: optionalScore(input.stimmung),
          notiz: String(input.notiz ?? ""),
          herausforderung: typeof input.herausforderung === "string" ? input.herausforderung : undefined,
        });
        return { text, notiz: "Check-in gespeichert" };
      }
      case "merken": {
        const text = await actions.merken({
          text: String(input.text ?? ""),
          art: String(input.art ?? "fakt"),
          wichtigkeit: clamp(Number(input.wichtigkeit) || 3, 1, 5),
          schlagworte: Array.isArray(input.schlagworte) ? input.schlagworte.map(String) : [],
        });
        return { text, notiz: "Gemerkt" };
      }
      case "gedaechtnis_durchsuchen":
        return { text: await actions.gedaechtnisDurchsuchen(String(input.frage ?? "")) };
      case "verlauf_abrufen": {
        const tage = Number.isFinite(Number(input.tage)) ? clamp(Number(input.tage), 7, 120) : undefined;
        return { text: await actions.verlaufAbrufen({ tage }) };
      }
      case "kalender_abrufen": {
        if (input.stand === true) return { text: await actions.kalenderAbrufen({ stand: true }) };
        const tage = Number.isFinite(Number(input.tage)) ? clamp(Number(input.tage), 1, 14) : undefined;
        const tag = typeof input.tag === "string" && input.tag.trim() ? input.tag.trim() : undefined;
        return { text: await actions.kalenderAbrufen({ tage, tag }) };
      }
      case "tagesablauf_planen": {
        // Auch "morgen" oder "freitag": die Auflösung macht die App, nicht das Modell.
        const tag = typeof input.tag === "string" && input.tag.trim() ? input.tag.trim() : undefined;
        return { text: await actions.tagesablaufPlanen({ tag }) };
      }
      case "aufgabe_anlegen": {
        const text = String(input.text ?? "").trim();
        if (!text) return { text: "Ohne Text keine Aufgabe.", fehler: true };
        const antwort = await actions.aufgabeAnlegen({
          text,
          minuten: Number.isFinite(Number(input.minuten)) ? clamp(Number(input.minuten), 5, 480) : undefined,
          faellig: typeof input.faellig === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.faellig) ? input.faellig : undefined,
          wichtigkeit: Number.isFinite(Number(input.wichtigkeit)) ? clamp(Number(input.wichtigkeit), 1, 3) : undefined,
        });
        return { text: antwort, notiz: "Aufgabe angelegt" };
      }
      case "aufgabe_abhaken": {
        const text = String(input.text ?? "").trim();
        if (!text) return { text: "Welche Aufgabe?", fehler: true };
        return { text: await actions.aufgabeAbhaken({ text }), notiz: "Aufgabe abgehakt" };
      }
      case "aufgaben_priorisieren":
        return { text: await actions.aufgabenPriorisieren(), notiz: "Tag sortiert" };
      case "tagesplan_erstellen":
        return { text: await actions.tagesplanErstellen(), notiz: "Tag sortiert" };
      case "wochenplan_erstellen":
        return { text: await actions.wochenplanErstellen() };
      case "training_anpassen":
        return {
          text: await actions.trainingAnpassen({
            schlechtGeschlafen: input.schlecht_geschlafen === true,
            gestresst: input.gestresst === true,
          }),
        };
      case "kopf_leeren": {
        const text = String(input.text ?? "").trim();
        if (text.length < 20) {
          return { text: "Dafür ist zu wenig da. Erzähl einfach alles, was dir durch den Kopf geht.", fehler: true };
        }
        return { text: await actions.kopfLeeren({ text }), notiz: "Kopf geleert und Aufgaben angelegt" };
      }
      case "zeit_eintragen": {
        const bereich = String(input.bereich ?? "");
        const erlaubt = ["karriere", "fitness", "wellbeing", "me_time", "beziehung"];
        if (!erlaubt.includes(bereich)) {
          return { text: `Bereich muss einer von ${erlaubt.join(", ")} sein.`, fehler: true };
        }
        const minuten = clamp(Number(input.minuten), 5, 720);
        if (!Number.isFinite(minuten)) return { text: "Wie lange denn?", fehler: true };
        const text = await actions.zeitEintragen({
          bereich,
          minuten,
          was: String(input.was ?? "").slice(0, 80),
          tag: typeof input.tag === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.tag) ? input.tag : undefined,
        });
        return { text, notiz: `${minuten} Minuten auf ${bereich} gebucht` };
      }
      case "erinnerung_anlegen": {
        const tage = Array.isArray(input.tage) ? input.tage.map(Number).filter((n) => n >= 1 && n <= 7) : [];
        const bezug = input.bezug === "schlafen" || input.bezug === "aufstehen" ? input.bezug : undefined;
        const uhrzeit = typeof input.uhrzeit === "string" ? input.uhrzeit : undefined;
        const datum = typeof input.datum === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.datum) ? input.datum : undefined;
        if (!bezug && !uhrzeit) return { text: "Um wie viel Uhr, oder wann im Tag?", fehler: true };
        const text = await actions.erinnerungAnlegen({
          text: String(input.text ?? "").trim().slice(0, 120),
          uhrzeit: bezug ? undefined : uhrzeit,
          bezug,
          versatz: bezug ? Math.round(Number(input.versatz) || 0) : undefined,
          tage: datum ? [] : tage,
          ...(datum ? { datum } : {}),
        });
        // Nur ein angelegter Eintrag trägt den Vermerk. Vorher stand er auch
        // unter "Um wie viel Uhr?", und der Coach sagte "angelegt".
        const ok = text.startsWith("Erinnerung angelegt");
        return ok ? { text, notiz: "Erinnerung angelegt" } : { text, fehler: true };
      }
      case "kalender_termin": {
        const aktion = ["eintragen", "verschieben", "vorschlagen", "rueckgaengig", "loeschen"].includes(String(input.aktion))
          ? input.aktion as KalenderAuftrag["aktion"] : "vorschlagen";
        const tag = typeof input.tag === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.tag) ? input.tag : undefined;
        const uhrzeit = typeof input.uhrzeit === "string" && /^\d{1,2}:\d{2}$/.test(input.uhrzeit) ? input.uhrzeit : undefined;
        const minuten = Number(input.minuten);
        if (aktion === "eintragen" && input.ganztaegig === true && actions.terminSprache) {
          const titel = String(input.titel ?? "").trim().slice(0, 60);
          if (!titel || !tag) return { text: "Für einen ganzen Tag brauche ich Titel und Tag.", fehler: true };
          const bisTag = typeof input.bisTag === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.bisTag) ? input.bisTag : undefined;
          const text = await actions.terminSprache({ aktion: "ganztags", titel, tag, ...(bisTag ? { bisTag } : {}) }) ?? "";
          return text.startsWith(NICHT_GESPEICHERT) ? { text, fehler: true } : { text, notiz: "Kalender geändert" };
        }
        const text = await actions.kalenderTermin({
          aktion,
          ...(typeof input.suche === "string" && input.suche.trim() ? { suche: input.suche.trim().slice(0, 60) } : {}),
          ...(typeof input.titel === "string" && input.titel.trim() ? { titel: input.titel.trim().slice(0, 60) } : {}),
          ...(tag ? { tag } : {}),
          ...(uhrzeit ? { uhrzeit } : {}),
          ...(Number.isFinite(minuten) && minuten >= 10 && minuten <= 300 ? { minuten: Math.round(minuten) } : {}),
          ...(typeof input.zielTag === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.zielTag) ? { zielTag: input.zielTag } : {}),
          ...(typeof input.zielUhrzeit === "string" && /^\d{1,2}:\d{2}$/.test(input.zielUhrzeit) ? { zielUhrzeit: input.zielUhrzeit.padStart(5, "0") } : {}),
          bestaetigt: input.bestaetigt === true,
          ...(input.erbeten === true ? { erbeten: true } : {}),
          ...(typeof input.aufgabeId === "string" && input.aufgabeId.trim() ? { aufgabeId: input.aufgabeId.trim().slice(0, 80) } : {}),
        });
        if (text.startsWith(NICHT_GESPEICHERT)) return { text, fehler: true };
        return { text, notiz: aktion === "vorschlagen" ? "Freien Platz gesucht" : "Kalender geändert" };
      }
      case "tag_zu_ende_planen": {
        const erlaubt = ["fruehstueck", "mittagessen", "abendessen", "snack"];
        const roh = Array.isArray(input.mahlzeiten) ? input.mahlzeiten : [];
        const mahlzeiten = roh.map(String).filter((m) => erlaubt.includes(m));
        return { text: await actions.tagZuEndePlanen({ mahlzeiten: mahlzeiten.length ? mahlzeiten : undefined, genau: true }) };
      }
      case "gespraeche_durchsuchen": {
        const suche = String(input.suche ?? "").trim();
        if (suche.length < 2) return { text: "Wonach soll ich suchen?", fehler: true };
        return { text: await actions.gespraecheDurchsuchen({ suche }) };
      }
      case "gespraech_einordnen": {
        const erlaubt = ["ernaehrung", "training", "regeneration", "planung", "aengste", "sonstiges"];
        const ordner = String(input.ordner ?? "");
        if (!erlaubt.includes(ordner)) {
          return { text: `Ordner muss einer von ${erlaubt.join(", ")} sein.`, fehler: true };
        }
        const titel = typeof input.titel === "string" ? input.titel.slice(0, 60) : undefined;
        return { text: await actions.gespraechEinordnenAktiv({ ordner, titel }), notiz: `Einsortiert unter ${ordner}` };
      }
      case "tageszeiten_setzen": {
        const zeit = (v: unknown) => (typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : undefined);
        const aufstehen = zeit(input.aufstehen);
        const schlafen = zeit(input.schlafen);
        if (!aufstehen && !schlafen) {
          return { text: "Um wie viel Uhr denn?", fehler: true };
        }
        const tag = typeof input.tag === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.tag) ? input.tag : undefined;
        const text = await actions.tageszeitenSetzen({ tag, aufstehen, schlafen });
        return { text, notiz: "Tageszeiten eingetragen" };
      }
      case "produkt_nachschlagen": {
        const suche = String(input.suche ?? "").trim();
        if (suche.length < 3) return { text: "Wonach soll ich suchen?", fehler: true };
        const gramm = Number.isFinite(Number(input.gramm)) ? clamp(Number(input.gramm), 1, 3000) : undefined;
        const erfassen = input.erfassen === true;
        const text = await actions.produktNachschlagen({ suche, gramm, erfassen });
        // Der Vermerk "erfasst" stand im Betrieb unter einem Produkt, das gar
        // nicht gefunden war.
        if (text.startsWith(NICHT_GESPEICHERT)) return { text, fehler: true };
        if (/^Vorschlag/m.test(text)) return { text: text + VORGELEGT, notiz: "Mahlzeit eingetragen" };
        return { text, notiz: erfassen && text.includes("Eingetragen.") ? `${suche} erfasst` : undefined };
      }
      case "balance_abrufen": {
        const tage = Number.isFinite(Number(input.tage)) ? clamp(Number(input.tage), 1, 90) : undefined;
        return { text: await actions.balanceAbrufen({ tage }) };
      }
      case "muster_erkennen": {
        const tage = Number.isFinite(Number(input.tage)) ? clamp(Number(input.tage), 14, 180) : undefined;
        return { text: await actions.musterErkennen({ tage }) };
      }
      case "bericht_erstellen": {
        const tage = Number.isFinite(Number(input.tage)) ? clamp(Number(input.tage), 7, 28) : undefined;
        return { text: await actions.berichtErstellen({ tage }) };
      }
      case "belastung_abrufen":
        return { text: await actions.belastungAbrufen() };
      case "bereitschaft_abrufen":
        return { text: await actions.bereitschaftAbrufen({ fokus: input.fokus as "schlaf" | "koerper" | "regeneration" | undefined }) };
      case "widersprueche_pruefen":
        return { text: await actions.widerspruechePruefen() };
      case "mittagscheck_speichern": {
        const wert = (roh: unknown) => clamp(Number(roh), 1, 10);
        if (![input.energie, input.konzentration, input.saettigung].every((x) => Number.isFinite(Number(x)))) {
          return { text: "Energie, Konzentration und Sättigung brauche ich als Zahl von 1 bis 10.", fehler: true };
        }
        const antwort = await actions.mittagscheckSpeichern({
          energie: wert(input.energie),
          konzentration: wert(input.konzentration),
          saettigung: wert(input.saettigung),
          notiz: typeof input.notiz === "string" ? input.notiz : undefined,
        });
        return { text: antwort, notiz: "Mittags Check-in gespeichert" };
      }
      case "briefing_erstellen": {
        const art = input.art === "abend" ? "abend" : "morgen";
        const tag = typeof input.tag === "string" && input.tag.trim() ? input.tag.trim() : undefined;
        // Der Vermerk holt unter der Antwort den Knopf zur Präsentation.
        return { text: await actions.briefingErstellen({ art, tag }), notiz: "Briefing erstellt" };
      }
      case "gewicht_eintragen": {
        const kg = Number(input.kg);
        if (!Number.isFinite(kg) || kg < 30 || kg > 300) {
          return { text: "Das Gewicht muss zwischen 30 und 300 kg liegen.", fehler: true };
        }
        const tag = typeof input.tag === "string" && input.tag ? input.tag : undefined;
        const text = await actions.gewichtEintragen(Math.round(kg * 10) / 10, tag ? { tag } : undefined);
        return mitVermerk(text, `${Math.round(kg * 10) / 10} kg eingetragen`);
      }
      case "training_eintragen": {
        const erlaubt = ["strength", "team_sport", "cardio", "mobility"];
        const art = erlaubt.includes(String(input.art)) ? String(input.art) : "strength";
        // Eine erfundene Stunde verschiebt Balance Board und Wasserziel. Der Regelweg fragt hier auch.
        if (!(Number(input.minuten) > 0)) return { text: "Ohne Dauer trage ich kein Training ein. Frag ihn, wie lange es war.", fehler: true };
        const text = await actions.trainingEintragen({
          art,
          minuten: clamp(Number(input.minuten), 5, 480),
          notiz: typeof input.notiz === "string" ? input.notiz : undefined,
          ...(typeof input.tag === "string" && input.tag ? { tag: input.tag } : {}),
        });
        return mitVermerk(text, "Training eingetragen");
      }
      case "saetze_eintragen": {
        if (!actions.trainingSprache) return { text: "Das gibt es in dieser Fassung nicht.", fehler: true };
        const zahl = (x: unknown): number | undefined => (x === undefined || x === null || x === "" || !Number.isFinite(Number(x)) ? undefined : Number(x));
        const uebungen = (Array.isArray(input.uebungen) ? input.uebungen : []).filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === "object" && Boolean((x as Record<string, unknown>).name))
          .slice(0, 20).map((x) => {
            const je = (Array.isArray(x.saetze) ? x.saetze : []).filter((y): y is Record<string, unknown> => Boolean(y) && typeof y === "object").slice(0, 12)
              .map((y) => ({ ...(zahl(y.kg) !== undefined ? { kg: zahl(y.kg)! } : {}), ...(zahl(y.wdh) ? { wdh: zahl(y.wdh)! } : {}), ...(zahl(y.sekunden) ? { menge: zahl(y.sekunden)! } : {}) }));
            const n = zahl(x.anzahl);
            return { name: String(x.name).slice(0, 80), saetze: je, ...(n ? { anzahl: Math.min(12, Math.round(n)) } : {}), ...(je.some((y) => "menge" in y) ? { einheit: "sek" as const } : {}), ...(zahl(x.reserve) !== undefined ? { rir: zahl(x.reserve)! } : {}) };
          });
        const text = await actions.trainingSprache({
          art: "protokoll", uebungen, weggelassen: (Array.isArray(input.weggelassen) ? input.weggelassen : []).map(String).slice(0, 20), rest: [],
          ...(input.plan === "nur" || input.plan === "ganz" ? { plan: input.plan } : {}), ...(input.wieLetztesMal === true ? { letztesMal: true } : {}),
          ...(zahl(input.minuten) ? { minuten: clamp(zahl(input.minuten)!, 5, 300) } : {}),
          ...(typeof input.tag === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.tag) ? { tag: input.tag } : {}),
        }) ?? `${NICHT_GESPEICHERT} Keine dieser Übungen kenne ich.`;
        return text.startsWith(NICHT_GESPEICHERT) ? { text, fehler: true } : { text, notiz: "Sätze eingetragen" };
      }
      case "profil_aendern": {
        const text = await actions.profilAendern({
          ziel: typeof input.ziel === "string" ? input.ziel : undefined,
          gewichtKg: Number.isFinite(Number(input.gewichtKg)) ? Number(input.gewichtKg) : undefined,
          schritte: Number.isFinite(Number(input.schritte)) ? Number(input.schritte) : undefined,
          aufstehen: typeof input.aufstehen === "string" ? input.aufstehen : undefined,
          schlafen: typeof input.schlafen === "string" ? input.schlafen : undefined,
          verbrauch: Number.isFinite(Number(input.verbrauch)) ? Number(input.verbrauch) : undefined,
        });
        return { text, notiz: "Profil geändert" };
      }
      case "foto_als_mahlzeit_erfassen": {
        const text = await actions.fotoAlsMahlzeit({
          hinweis: typeof input.hinweis === "string" ? input.hinweis : undefined,
        });
        if (/^Vorschlag/.test(text)) return { text: text + VORGELEGT, notiz: "Mahlzeit eingetragen" };
        return { text, notiz: "Foto ausgewertet und eingetragen" };
      }
      case "foto_als_vorrat_lesen": {
        const text = await actions.fotoAlsVorrat({
          hinweis: typeof input.hinweis === "string" ? input.hinweis : undefined,
        });
        return { text, notiz: "Vorrat aus dem Foto übernommen" };
      }
      case "einkaufsliste_erstellen": {
        const text = await actions.einkaufslisteErstellen({
          tage: Number.isFinite(Number(input.tage)) ? clamp(Number(input.tage), 1, 14) : undefined,
          meiden: Array.isArray(input.meiden) ? input.meiden.map(String) : [],
        });
        return { text, notiz: "Einkaufsliste erstellt" };
      }
      case "einkaufsliste_abrufen":
        return { text: await actions.einkaufslisteAbrufen() };
      case "einkaufsliste_abhaken": {
        const stand = String(input.stand ?? "gekauft");
        const erlaubt = stand === "zuhause" || stand === "offen" ? stand : "gekauft";
        const text = await actions.einkaufslisteAbhaken({
          posten: String(input.posten ?? ""),
          stand: erlaubt as "gekauft" | "zuhause" | "offen",
        });
        return { text, notiz: "Einkaufsliste aktualisiert" };
      }
      case "training_heute": {
        const gruppen = Array.isArray(input.gruppen) ? input.gruppen.map(String) : [];
        const minuten = input.minuten != null && Number.isFinite(Number(input.minuten)) ? clamp(Number(input.minuten), 20, 120) : undefined;
        if (!actions.trainingHeute) return { text: "Das gibt es in dieser Fassung nicht.", fehler: true };
        const tag = typeof input.tag === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.tag) ? input.tag : undefined;
        const uhrzeit = typeof input.uhrzeit === "string" && /^\d{1,2}:\d{2}$/.test(input.uhrzeit) ? input.uhrzeit : undefined;
        const namen = (v: unknown) => (Array.isArray(v) ? v.map(String).filter(Boolean).slice(0, 8) : []);
        const weglassen = namen(input.weglassen);
        const tauschen = namen(input.tauschen);
        const uebungen = diktatListe(input.uebungen);
        const hinzufuegen = diktatListe(input.hinzufuegen);
        const cardio = Array.isArray(input.cardio)
          ? input.cardio.filter((c): c is Record<string, unknown> => Boolean(c) && typeof c === "object").slice(0, 4)
            .map((c) => ({ art: String(c.art ?? ""), minuten: Number(c.minuten) || undefined, km: Number(c.km) || undefined }))
          : [];
        const text = await actions.trainingHeute({ gruppen, minuten, neu: input.neu === true, tag, uhrzeit, weglassen, tauschen, uebungen, hinzufuegen, cardio });
        if (weglassen.length || tauschen.length) {
          const geaendert = !text.startsWith(NICHT_GESPEICHERT);
          return geaendert ? { text, notiz: "Training angepasst" } : { text, fehler: true };
        }
        const ok = !text.startsWith(NICHT_GESPEICHERT);
        return ok ? { text, notiz: "Training für heute bereit" } : { text, fehler: true };
      }
      case "anderes_gym": {
        if (!actions.anderesGym) return { text: "Das gibt es in dieser Fassung nicht.", fehler: true };
        const text = await actions.anderesGym({ an: input.an !== false, ...(typeof input.tag === "string" && input.tag ? { tag: input.tag } : {}) });
        return text.startsWith(NICHT_GESPEICHERT) ? { text, fehler: true } : { text, notiz: "Gym gemerkt" };
      }
      case "taeglich_eintragen": {
        if (!actions.taeglichVerwalten) return { text: "Das gibt es in dieser Fassung nicht.", fehler: true };
        const erlaubt = ["anlegen", "anzeigen", "aendern", "pausieren", "fortsetzen", "loeschen"] as const;
        const aktion = erlaubt.find((a) => a === input.aktion) ?? "anzeigen";
        const text = await actions.taeglichVerwalten({
          aktion,
          beschreibung: typeof input.beschreibung === "string" ? input.beschreibung.trim() : undefined,
          neu: typeof input.neu === "string" && input.neu.trim() ? input.neu.trim() : undefined,
          uhrzeit: typeof input.uhrzeit === "string" && input.uhrzeit.trim() ? input.uhrzeit.trim() : undefined,
          wochentage: Array.isArray(input.wochentage) ? input.wochentage.map(Number).filter((n) => n >= 1 && n <= 7) : undefined,
        });
        if (text.startsWith(NICHT_GESPEICHERT)) return { text, fehler: true };
        return aktion === "anzeigen" ? { text } : { text, notiz: "Tägliches Essen angepasst" };
      }
      case "supplements_verwalten": {
        if (!actions.supplementsVerwalten) return { text: "Das gibt es in dieser Fassung nicht.", fehler: true };
        const erlaubt = ["anzeigen", "hinzufuegen", "aendern", "entfernen"] as const;
        const aktion = erlaubt.find((a) => a === input.aktion) ?? "anzeigen";
        const text = await actions.supplementsVerwalten({
          aktion,
          name: typeof input.name === "string" && input.name.trim() ? input.name.trim() : undefined,
          dosis: typeof input.dosis === "string" && input.dosis.trim() ? input.dosis.trim() : undefined,
          uhrzeit: typeof input.uhrzeit === "string" && input.uhrzeit.trim() ? input.uhrzeit.trim() : undefined,
          erinnern: typeof input.erinnern === "boolean" ? input.erinnern : undefined,
        });
        if (text.startsWith(NICHT_GESPEICHERT)) return { text, fehler: true };
        return aktion === "anzeigen" ? { text } : { text, notiz: "Supplements angepasst" };
      }
      case "schlaf_analysieren": {
        if (!actions.schlafAnalysieren) return { text: "Das gibt es in dieser Fassung nicht.", fehler: true };
        return { text: await actions.schlafAnalysieren() };
      }
      case "trainingsplan_uebung_aendern": {
        if (!actions.planUebungAendern) return { text: "Das gibt es in dieser Fassung nicht.", fehler: true };
        const was = String(input.aktion ?? "werte");
        if (["tauschen", "entfernen", "hinzufuegen"].includes(was) && actions.trainingSprache) {
          const n = Number(input.saetze);
          const text = await actions.trainingSprache({
            art: "plan", aktion: was as "tauschen" | "entfernen" | "hinzufuegen", uebung: String(input.uebung ?? ""), nurHeute: input.nurHeute === true,
            ...(input.neu ? { neu: String(input.neu) } : {}), ...(n > 0 ? { saetze: Math.min(10, Math.round(n)) } : {}),
            ...(input.wdh ? { wdh: String(input.wdh).replace(/\s/g, "") } : {}), ...(input.einheit ? { satz: String(input.einheit) } : {}),
          }) ?? `${NICHT_GESPEICHERT} Diese Übung finde ich nicht.`;
          return text.startsWith(NICHT_GESPEICHERT) ? { text, fehler: true } : { text, notiz: input.nurHeute === true ? "Training für heute geändert" : "Trainingsplan angepasst" };
        }
        const zahl = (x: unknown) => (x === undefined || x === null || x === "" || !Number.isFinite(Number(x)) ? undefined : Number(x));
        const text = await actions.planUebungAendern({
          uebung: String(input.uebung ?? ""),
          einheit: typeof input.einheit === "string" && input.einheit.trim() ? input.einheit.trim() : undefined,
          pauseSek: zahl(input.pause),
          saetze: zahl(input.saetze),
          wdh: input.wdh != null && String(input.wdh).trim() ? String(input.wdh).trim() : undefined,
          reserve: zahl(input.reserve),
          masse: input.masse && typeof input.masse === "object" ? { last: String((input.masse as Record<string, unknown>).last ?? ""), menge: String((input.masse as Record<string, unknown>).menge ?? "") } : undefined,
        });
        return text.startsWith(NICHT_GESPEICHERT) ? { text, fehler: true } : { text, notiz: "Trainingsplan angepasst" };
      }
      case "trainingsplan_abrufen": {
        const inTagen = Number.isFinite(Number(input.inTagen)) ? clamp(Number(input.inTagen), 0, 6) : 0;
        return { text: await actions.trainingsplanAbrufen({ inTagen }) };
      }
      case "wochenrueckblick": {
        if (!actions.wochenrueckblick) return { text: "Den Wochenrückblick gibt es in dieser Fassung nicht.", fehler: true };
        return { text: await actions.wochenrueckblick() };
      }
      case "essensverlauf_abrufen": {
        if (!actions.essensverlaufAbrufen) return { text: "Den Verlauf gibt es in dieser Fassung nicht.", fehler: true };
        const zahl = (x: unknown) => (x === undefined || x === null || !Number.isFinite(Number(x)) ? undefined : Number(x));
        return {
          text: await actions.essensverlaufAbrufen({
            tag: typeof input.tag === "string" ? input.tag : undefined,
            tageZurueck: zahl(input.tageZurueck),
            woche: input.woche === true,
            wochenZurueck: zahl(input.wochenZurueck),
          }),
        };
      }
      case "essensplan_abrufen": {
        const inTagen = Number.isFinite(Number(input.inTagen)) ? clamp(Number(input.inTagen), 0, 6) : 0;
        if (!actions.essensplanAbrufen) return { text: "Den Essensplan gibt es in dieser Fassung nicht.", fehler: true };
        return { text: await actions.essensplanAbrufen({ inTagen }) };
      }
      case "mein_essensplan": {
        if (!actions.meinEssensplan) return { text: "Den eigenen Essensplan gibt es in dieser Fassung nicht.", fehler: true };
        const aktion = input.aktion === "lesen" || input.aktion === "aendern" ? input.aktion : "interview";
        if (aktion !== "aendern") return { text: await actions.meinEssensplan({ aktion }), ...(aktion === "interview" ? { notiz: INTERVIEW_BEREIT } : {}) };
        const art = istMahlzeitArt(input.mahlzeit) ? input.mahlzeit : undefined;
        const essen = String(input.essen ?? "").trim();
        if (!art || (!essen && input.streichen !== true)) return { text: "Es fehlt, welche Mahlzeit und was es stattdessen gibt.", fehler: true };
        const tage = (Array.isArray(input.tage) ? input.tage : []).map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
        return { text: await actions.meinEssensplan({ aktion, art, tage: tage.length ? tage : null, text: essen, weg: input.streichen === true }) };
      }
      case "kalender_training_merken": {
        if (!actions.kalenderTrainingMerken) return { text: "Das gibt es in dieser Fassung nicht.", fehler: true };
        const titel = String(input.titel ?? "").trim();
        const antwort = String(input.antwort ?? "").trim();
        if (!titel || !antwort) return { text: "Ich brauche den Titel im Kalender und was für ein Training das ist.", fehler: true };
        return { text: await actions.kalenderTrainingMerken({ titel, antwort }), notiz: "Trainingsart gemerkt" };
      }
      case "vorratsplan_erstellen": {
        if (!actions.vorratsplanErstellen) return { text: "Einen Plan aus dem Vorrat gibt es in dieser Fassung nicht.", fehler: true };
        const tage = Number.isFinite(Number(input.tage)) && Number(input.tage) > 0 ? clamp(Number(input.tage), 1, 7) : undefined;
        const arten = (Array.isArray(input.arten) ? input.arten : []).filter(istMahlzeitArt);
        const liste = (x: unknown) => (Array.isArray(x) ? x.map(String).slice(0, 40) : []);
        return { text: await actions.vorratsplanErstellen({ tage, ...(arten.length ? { arten } : {}), heute: input.heute === true, zutaten: liste(input.zutaten), dazu: liste(input.dazu) }) };
      }
      case "zyklus": {
        if (!actions.zyklus) return { text: "Die Zyklus Funktion gibt es in dieser Fassung nicht.", fehler: true };
        const aktion = String(input.aktion ?? "abrufen");
        const text = await actions.zyklus({
          aktion,
          tag: typeof input.tag === "string" ? input.tag : undefined,
          symptome: Array.isArray(input.symptome) ? input.symptome.map(String) : [],
        });
        if (text.startsWith(NICHT_GESPEICHERT)) return { text, fehler: true };
        return { text, notiz: aktion === "abrufen" ? undefined : "Zyklus eingetragen" };
      }
      case "lebensmittel_anlegen": {
        if (!actions.lebensmittelAnlegen) return { text: "Eigene Lebensmittel gibt es in dieser Fassung nicht.", fehler: true };
        const z = (v: unknown) => (v === undefined || v === null || v === "" ? undefined : Number(v));
        const text = await actions.lebensmittelAnlegen({
          name: String(input.name ?? ""), kcal: Number(input.kcal),
          proteinG: z(input.proteinG), fatG: z(input.fatG), carbsG: z(input.carbsG), portionG: z(input.portionG),
        });
        if (text.startsWith(NICHT_GESPEICHERT)) return { text, fehler: true };
        return { text, notiz: "Lebensmittel angelegt" };
      }
      case "plan_uebernehmen": {
        if (!actions.planUebernehmen) return { text: "Pläne übernehmen geht in dieser Fassung nicht.", fehler: true };
        const einheiten = (Array.isArray(input.einheiten) ? input.einheiten : [])
          .map((e) => e as { titel?: unknown; uebungen?: unknown })
          .map((e) => ({ titel: String(e.titel ?? "").trim() || "Einheit", uebungen: (Array.isArray(e.uebungen) ? e.uebungen : []) as Array<Record<string, unknown>> }))
          .filter((e) => e.uebungen.length);
        if (!einheiten.length) return { text: `${NICHT_GESPEICHERT} Im Plan stand keine Übung, die ich lesen konnte.`, fehler: true };
        const text = await actions.planUebernehmen({ einheiten });
        if (text.startsWith(NICHT_GESPEICHERT)) return { text, fehler: true };
        return { text, notiz: "Plan übernommen" };
      }
      case "ernaehrungsplan_uebernehmen": {
        if (!actions.ernaehrungsplanUebernehmen) return { text: "Ernährungspläne übernehmen geht in dieser Fassung nicht.", fehler: true };
        const mahlzeiten = (Array.isArray(input.mahlzeiten) ? input.mahlzeiten : [])
          .map((m) => m as Record<string, unknown>)
          .map((m) => ({ art: String(m.art ?? "mittagessen"), name: String(m.name ?? "").trim(), zutaten: String(m.zutaten ?? "").trim() }))
          .filter((m) => m.name && m.zutaten);
        if (!mahlzeiten.length) return { text: `${NICHT_GESPEICHERT} Im Plan stand keine Mahlzeit mit Zutaten, die ich lesen konnte.`, fehler: true };
        const text = await actions.ernaehrungsplanUebernehmen({ mahlzeiten });
        if (text.startsWith(NICHT_GESPEICHERT)) return { text, fehler: true };
        return { text, notiz: "Ernährungsplan übernommen" };
      }
      case "uebungen_suchen": {
        if (!actions.uebungenSuchen) return { text: "Die Übungsdatenbank gibt es in dieser Fassung nicht.", fehler: true };
        return { text: await actions.uebungenSuchen({ suche: input.suche ? String(input.suche) : undefined, ersatzFuer: input.ersatzFuer ? String(input.ersatzFuer) : undefined }) };
      }
      case "einkaufsliste_ergaenzen": {
        const posten = Array.isArray(input.posten) ? input.posten.map(String).filter((p) => p.trim()) : [];
        if (posten.length === 0) return { text: "Es fehlt, was auf die Liste soll.", fehler: true };
        return { text: await actions.einkaufslisteErgaenzen({ posten }), notiz: "Einkaufsliste ergänzt" };
      }
      case "standards_abrufen":
        return { text: await actions.standardsAbrufen() };
      case "standard_setzen": {
        const text = await actions.standardSetzen({
          text: String(input.text ?? ""),
          kadenz: String(input.kadenz ?? "taeglich"),
          art: String(input.art ?? "frei"),
          ziel: Number(input.ziel) || 1,
          id: typeof input.id === "string" ? input.id : undefined,
          uhrzeit: typeof input.uhrzeit === "string" ? input.uhrzeit : undefined,
          entfernen: input.entfernen === true,
        });
        return { text, notiz: input.entfernen === true ? "Mindeststandard entfernt" : "Mindeststandard gesetzt" };
      }
      case "trainingsplan_aendern": {
        const modus = ["ersetzen", "hinzufuegen", "entfernen"].includes(String(input.modus))
          ? input.modus as PlanAenderung["modus"] : "ersetzen";
        const nurArt = ARTEN.includes(input.nurArt as TrainingType) ? input.nurArt as TrainingType : undefined;
        const einheiten = (Array.isArray(input.einheiten) ? input.einheiten : []).map((e: Record<string, unknown>) => ({
          wochentag: Number(e?.wochentag),
          uhrzeit: typeof e?.uhrzeit === "string" ? e.uhrzeit : undefined,
          minuten: Number.isFinite(Number(e?.minuten)) && e?.minuten !== undefined && e?.minuten !== null ? Number(e.minuten) : undefined,
          art: ARTEN.includes(e?.art as TrainingType) ? e.art as TrainingType : undefined,
        }));
        const text = await actions.trainingsplanAendern({ modus, einheiten, ...(nurArt ? { nurArt } : {}) });
        // Fehlt eine Angabe, speichert die App nicht und fragt nach. Mit dem
        // Vermerk "geändert" schrieb der Coach im Live-Test "gespeichert" und
        // fragte im selben Satz nach der Uhrzeit.
        if (text.startsWith(NICHT_GESPEICHERT)) return { text, fehler: true };
        return { text, notiz: "Trainingsplan geändert" };
      }
      case "standard_bestaetigen": {
        const text = await actions.standardBestaetigen({
          id: String(input.id ?? ""),
          gehalten: input.gehalten !== false,
        });
        return { text, notiz: "Standard eingetragen" };
      }
      default:
        return { text: `Unbekanntes Werkzeug: ${name}`, fehler: true };
    }
  } catch (error) {
    return { text: `Das hat nicht geklappt: ${(error as Error).message}`, fehler: true };
  }
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function optionalScore(value: unknown): number | undefined {
  const n = Number(value);
  return Number.isFinite(n) && n >= 1 && n <= 10 ? Math.round(n) : undefined;
}

function isDebug(): boolean {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  return Boolean(env?.COACH_DEBUG);
}

/* ---------- Offline Pfad ---------- */

const ML_PER_UNIT: Array<[RegExp, number]> = [
  [pattern("glas", "gläser"), 250],
  [pattern("flasche"), 500],
  [pattern("liter"), 1000],
];

/**
 * Zahlwörter. Wer spricht, sagt "zwei Gläser", nicht "2 Gläser".
 * Ohne diese Liste verliert der Regelpfad die häufigste Formulierung.
 */
const NUMBER_WORDS: Record<string, number> = Object.fromEntries(
  Object.entries({
    ne: 1, nen: 1, ner: 1, ein: 1, eine: 1, einen: 1, eins: 1,
    zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7,
    acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12,
    halben: 0.5, halbe: 0.5, halber: 0.5,
  }).map(([wort, zahl]) => [foldUmlauts(wort), zahl]),
);

/**
 * Marken, bei denen die Naehrwerte auf der Packung stehen und nicht in einer
 * Naehrwerttabelle. Kurz gehalten und nur eindeutige Namen: eine falsche
 * Erkennung schickt eine Datenbankabfrage los, wo eine Tabelle gereicht haette,
 * und liefert am Ende ein fremdes Produkt.
 *
 * Diese Liste ist nur der Regelpfad ohne Schluessel. Mit Schluessel entscheidet
 * das Modell ueber das Werkzeug produkt_nachschlagen und kennt weit mehr Marken.
 */
const MARKEN = [
  "more nutrition", "esn", "myprotein", "foodspring", "bodylab", "weider",
  "alpro", "oatly", "landliebe", "mueller", "danone", "actimel",
  "corny", "kinder", "milka", "haribo", "barebells", "grenade", "quest",
  "dr oetker", "iglo", "knorr", "maggi", "barilla", "nestle", "kellogs",
  "koelln", "seitenbacher", "veganz", "rittersport", "lindt",
];

/**
 * Haendler sind keine Marken.
 *
 * "Hackfleisch von Lidl" nennt den Laden, nicht das Produkt. Standen die
 * Supermaerkte in der Liste oben, ging jeder Satz mit ihrem Namen als
 * Produktsuche raus, und aus "400 g Puten Hackfleisch von Lidl mit
 * Suesskartoffel" wurde eine Abfrage, die nichts findet. Eine Mahlzeit, die
 * die App nicht erfasst, ist schlimmer als eine ohne Markenangabe: die
 * Naehrwerte fehlen dann komplett.
 *
 * Sie stehen hier, damit sie aus dem Suchbegriff fallen, wenn doch eine echte
 * Marke im Satz steht.
 */
const HAENDLER = ["rewe", "edeka", "lidl", "aldi", "kaufland", "dm", "rossmann", "penny", "netto", "norma"];

/**
 * Zaehlt der Satz mehrere Lebensmittel auf, ist es eine Mahlzeit.
 *
 * "More Nutrition Griesspudding" ist ein Produkt. "Griesspudding mit Banane
 * und Haferflocken" ist eine Mahlzeit, auch wenn eine Marke darin vorkommt.
 * Eine Produktsuche ueber den ganzen Satz findet dafuer nichts, und die
 * Naehrwerte der beiden anderen Zutaten fielen unter den Tisch.
 *
 * Erkannt an Verbindungswoertern zwischen Bestandteilen. "und" allein reicht
 * nicht: "Milch und Honig" waere sonst dasselbe wie "Skyr von Lidl und dazu".
 * Deshalb zusaetzlich mindestens zwei Mengen oder Lebensmittelwoerter.
 */
function istAufzaehlung(text: string): boolean {
  const verbindung = /\b(mit|dazu|und dazu|sowie|plus)\b/.test(text);
  if (!verbindung) return false;
  const teile = text.split(/\b(?:mit|dazu|sowie|plus|und)\b/).filter((t) => t.trim().length > 2);
  return teile.length >= 3;
}

/** Marken auf Wortgrenzen suchen. "dm" darf nicht in "Kardamom" treffen. */
function enthaeltMarke(text: string, marke: string): boolean {
  const m = foldUmlauts(marke).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${m}([^a-z0-9]|$)`).test(text);
}

/**
 * Eine Mengenkorrektur aus dem Satz lesen.
 *
 * Der Anlass ist ein echter Abend: statt eines Rippchens stand eine ganze
 * Tafel Milka im Tag. Loeschen allein loest das nicht, denn wer ein Rippchen
 * gegessen hat, hat nicht nichts gegessen.
 *
 * Verlangt werden drei Dinge zusammen: ein Wort der Richtigstellung, eine
 * Menge mit Einheit und ein Bezug auf etwas Eingetragenes. Alle drei, weil
 * jedes einzeln zu breit ist. "Das waren 30 Gramm" allein koennte auch eine
 * neue Mahlzeit sein, und eine falsch erkannte Korrektur aendert eine Zahl,
 * die vorher stimmte.
 *
 * Der Posten wird hier nicht geraten. Weitergegeben wird der ganze Satz, und
 * die App gleicht ihn gegen die Namen ab, die wirklich im Tag stehen. Ein
 * erster Entwurf nahm das erste grossgeschriebene Wort als Substantiv, und in
 * "das war nur ein Rippchen Milka" ist das Rippchen, nicht Milka. Ein
 * Wortmuster kann nicht wissen, was eingetragen ist, die App schon.
 */
function korrekturAus(text: string, nachricht: string): { posten?: string; neueMenge: number; mengeText?: string } | null {
  const richtigstellung = pattern("waren nur", "war nur", "waren blos", "nicht die ganze",
    "nicht die komplette", "nur ein", "nur eine", "nur zwei", "korrigier", "richtig waren",
    "eigentlich nur", "stattdessen", "war falsch", "und nicht", "nicht so viel",
    "eigentlich", "waren es", "war es", "stimmt nicht", "sondern", "es waren", "es war", "setz", "mach aus", "(der|die|das) \\w+ (war|waren) (nur )?\\d").test(text)
    || /\bstatt \d/.test(text) || /\bnicht \d/.test(text) || /\b\d+ \w+,? nicht \d/.test(text);
  if (!richtigstellung) return null;

  // Löffel und Zahlwörter zählen mit. "Es war nur ein Teelöffel" ist im
  // Live-Test im Regelweg durchgefallen, weil nur Gramm und Stück galten.
  const mengenRe = /(\d+(?:[.,]\d+)?|ein|eine|einen|zwei|drei|vier|fuenf)\s*(g|gramm|ml|stueck|st|teeloeffel|tl|essloeffel|el|scheiben?|portionen?|eier|ei)\b/g;
  const alle = [...text.matchAll(mengenRe)];
  // "Statt 200 g waren es 300 g" und "nicht 200 sondern 300": die zweite Menge gilt.
  // "200 g statt 100 g" dagegen meint die erste: es kommt darauf an, was hinter dem Wort steht.
  const wort = text.search(/\bstatt\b/);
  const menge = /\bsondern\b/.test(text) || (wort >= 0 && !(alle[0] && alle[0].index! < wort)) ? alle[alle.length - 1] : alle[0];
  if (!menge) return null;
  const zahl = parseAmount(menge[1]);
  if (zahl === null || !(zahl > 0)) return null;

  // Ein Bezug auf etwas, das schon dasteht. Ohne den ist es eine neue Mahlzeit.
  const bezug = pattern("eingetragen", "steht", "drin", "das war", "das waren", "davon", "eintrag", "das mit", "war falsch",
    "eigentlich", "statt", "waren es", "war es", "stimmt nicht", "sondern", "es waren", "es war", "korrigier", "setz", "mach aus", "nein", "(der|die|das) \\w+ (war|waren) (nur )?\\d").test(text)
    || /\bnicht \d/.test(text);
  if (!bezug) return null;

  const einheit = menge[2]!;
  const umrechnen = !/^(g|gramm|ml)$/.test(einheit);
  const schoen: Record<string, string> = {
    teeloeffel: "Teelöffel", tl: "Teelöffel", essloeffel: "Esslöffel", el: "Esslöffel",
    ei: "Ei", eier: "Eier", stueck: "Stück", st: "Stück", scheibe: "Scheibe", scheiben: "Scheiben", portion: "Portion", portionen: "Portionen",
  };
  return { posten: nachricht, neueMenge: zahl, ...(umrechnen ? { mengeText: `${zahl} ${schoen[einheit] ?? einheit}` } : {}) };
}

/** Welche Partien ein Wort meint. Push und Pull wie im Studio gemeint. */
/**
 * "Ich trainiere heute in einem anderen Gym", "das Training gestern war in
 * einem anderen Studio", "bin wieder im normalen Gym". Wer sein Studio
 * wechselt, eines sucht oder fragt, meint etwas anderes.
 */
export function anderesGymAus(text: string): { an: boolean; vergangen: boolean } | null {
  if (/\?|\b(such\w*|wechs\w*|kuendig\w*|anmeld\w*|empfiehl\w*|empfehl\w*|kostet|soll|sollte|waere|wenn|falls)\b/.test(text)) return null;
  const ort = "(?:gym|studio|fitnessstudio|fitness studio)";
  const vergangen = /\b(war|gestern|vorgestern|letzte\w*)\b/.test(text);
  if (new RegExp(`\\b(?:wieder|doch)\\b.{0,20}\\b(?:normal\\w*|eigen\\w*|gewohnt\\w*|alt\\w*|mein\\w*)\\s+${ort}\\b`).test(text)) return { an: false, vergangen };
  if (new RegExp(`\\b(?:ander\\w*|fremd\\w*)\\s+${ort}\\b`).test(text) && /\b(bin|trainier\w*|training|heute|war|gerade|gestern|gehe?|mach\w*)\b/.test(text)) return { an: true, vergangen };
  return null;
}

const PARTIE_WOERTER: Array<[RegExp, string[]]> = [
  [/\bpush\b/, ["brust", "schultern", "trizeps"]],
  [/\bpull\b/, ["ruecken", "bizeps"]],
  [/\b(oberkoerper|upper|torso)\b/, ["brust", "ruecken", "schultern"]],
  [/\b(unterkoerper|lower)\b/, ["beine", "po"]],
  [/\b(ganzkoerper|full ?body)\b/, ["beine", "brust", "ruecken"]],
  [/\b(beine?|bein\w*|legs?|leg day|beintag)\b/, ["beine", "po"]],
  [/\b(po|glutes?|gesaess)\b/, ["po"]],
  [/\bbrust\w*\b/, ["brust"]],
  [/\b(ruecken\w*|lat)\b/, ["ruecken"]],
  [/\b(schulter\w*|delts?)\b/, ["schultern"]],
  [/\barme?\b/, ["bizeps", "trizeps"]],
  [/\b(bizeps|biceps)\b/, ["bizeps"]],
  [/\b(trizeps|triceps)\b/, ["trizeps"]],
  [/\b(core|bauch|rumpf)\b/, ["rumpf"]],
];

/**
 * Eine diktierte Einheit ohne Modell: "3 Sätze Bankdrücken, 2 Sätze
 * Seitheben am Kabel, Pushdowns 3x12 im Supersatz mit Cable Crunches, danach
 * 30 Minuten Fahrrad". Erkannt wird nur, was eine Satzzahl trägt, und erst ab
 * zwei solchen Übungen: ein einzelnes "3 Sätze" ist eher eine Frage als eine
 * Einheit. Was in der Vergangenheit steht, ist ein Eintrag und keine Einheit.
 * Den Namen gleicht die App ab, hier wird nur geschnitten.
 */
export function eigeneEinheitAus(nachricht: string): { gruppen: string[]; uebungen: DiktatUebung[]; cardio: Array<{ art: string; minuten?: number; km?: number }> } | null {
  const roh = nachricht.replace(/\s+/g, " ").trim();
  const gefaltet = roh.toLowerCase().replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss");
  if (/\b(hab|habe|hatte|war|gemacht|trainiert)\b/.test(gefaltet) && !/\b(will|mochte|mach|mache|plan|stell|bau|trag|heute|morgen)\b/.test(gefaltet)) return null;
  const ZAHL: Record<string, number> = { ein: 1, eine: 1, einen: 1, zwei: 2, drei: 3, vier: 4, funf: 5, fuenf: 5, fünf: 5, sechs: 6 };
  const zahl = (t: string | undefined) => (t === undefined ? undefined : /^\d+$/.test(t) ? Number(t) : ZAHL[t.toLowerCase()]);
  const Z = "(\\d{1,2}|ein|eine|einen|zwei|drei|vier|fünf|funf|sechs)";
  const W = "(\\d{1,2}(?:\\s*(?:-|bis)\\s*\\d{1,2})?)";
  const SATZ = "(?:sätze|saetze|satze|satz|sets?)";
  const vorne = new RegExp(`^${Z}\\s*(?:x\\s*${W}\\s+|${SATZ}\\s+(?:(?:à|a|je|mit|zu)\\s+${W}\\s*(?:wdh\\.?|wiederholungen)?\\s+)?)(.+)$`, "i");
  const hinten = new RegExp(`^(.+?)\\s*:?\\s+${Z}\\s*(?:x\\s*${W}|${SATZ}(?:\\s+(?:à|a|je|mit|zu)\\s+${W}\\s*(?:wdh\\.?|wiederholungen)?)?)\\s*$`, "i");
  const CARDIO = /\b(fahrrad\w*|rad ?fahren|radfahren|ergometer|laufband|crosstrainer|rudergerat|stepper|joggen|laufen|treppensteiger)\b/;
  const uebungen: DiktatUebung[] = [];
  const cardio: Array<{ art: string; minuten?: number; km?: number }> = [];
  const stuecke = roh.split(/[,;\n]|\.\s|\b(?:dann|danach|anschließend|anschliessend|zum schluss|am ende)\b|\bund\b/i)
    .map((t) => t.trim()).filter(Boolean);
  for (const stueck of stuecke) {
    const f = stueck.toLowerCase().replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss");
    const c = CARDIO.exec(f);
    if (c) {
      const min = /(\d{1,3})\s*(?:min|minuten)\b/.exec(f);
      const std = /\b(halbe|eine|1)\s+stunde\b/.exec(f);
      const km = /(\d{1,3}(?:[.,]\d)?)\s*(?:km|kilometer)\b/.exec(f);
      const art = /fahrrad|rad ?fahren|radfahren|ergometer/.test(c[1]!) ? "Fahrrad" : c[1]!.charAt(0).toUpperCase() + c[1]!.slice(1);
      cardio.push({ art, ...(min ? { minuten: Number(min[1]) } : std ? { minuten: std[1] === "halbe" ? 30 : 60 } : {}), ...(km ? { km: Number(km[1]!.replace(",", ".")) } : {}) });
      continue;
    }
    // "Stell mir folgendes zusammen: 3 Sätze Bankdrücken" und "Heute:
    // Bankdrücken 3x8". Was vor dem Doppelpunkt steht, ist der Auftrag.
    let text = stueck.replace(/^[^:]*:\s*/, "").replace(/^(?:und|noch|ich (?:mache|mach|will|möchte)|heute|machen wir|mach(?:e)?)\s+/i, "").trim();
    // Ein Gewicht hinter den Sätzen ("Bankdrücken 3x8 80 kg") liess die Übung durchfallen und die Einheit ohne sie anlegen.
    // Das Gewicht kennt die Einheit nicht, der Trainingsmodus füllt es vom letzten Mal.
    text = text.replace(/\s+(?:mit\s+|bei\s+|@\s*)?\d+(?:[.,]\d+)?\s*(?:kg|kilo)\b/gi, "").trim();
    let superset: string | undefined;
    const ss = /\s*(?:,\s*)?(?:im\s+|als\s+)?super\s?(?:set|satz)\s+mit\s+(.+)$/i.exec(text);
    if (ss) { superset = ss[1]!.replace(/\s+(?:die|in der)\s+letzte.*$/i, "").trim(); text = text.slice(0, ss.index).trim(); }
    const a = vorne.exec(text);
    const b = a ? null : hinten.exec(text);
    const saetze = zahl(a ? a[1] : b?.[2]);
    if (!saetze) continue;
    const wdh = (a ? (a[2] ?? a[3]) : (b?.[3] ?? b?.[4]))?.replace(/\s*bis\s*/, "-").replace(/\s+/g, "");
    let name = (a ? a[4] : b?.[1])!.replace(/^(?:(?:à|a|je|mit)\s+)?(?:den|die|das|der|dem)\s+/i, "").replace(/[.!?]+$/, "").trim();
    name = name.replace(/\s+(?:im|am)\s+(?:supersatz|superset)$/i, "").trim();
    if (name.length < 3) continue;
    uebungen.push({ name, saetze, ...(wdh ? { wdh } : {}), ...(superset ? { superset } : {}) });
  }
  if (uebungen.length < 2) return null;
  return { gruppen: [], uebungen, cardio };
}

/**
 * Ob jemand eine Einheit bestellt, für welchen Tag und welche. Nur mit einem
 * Wort der Absicht und einer Partie, nie in der Vergangenheit: "war eben 60
 * min Oberkörper" ist ein Eintrag und keine Bestellung.
 *
 * Gelesen wird je Satzteil. "Gestern Push, morgen um 14 Uhr Pull" ergab
 * vorher eine Einheit aus Push und Pull für heute: was er gestern gemacht
 * hat, gehört nicht in die Bestellung, und der Tag steht im selben Satz.
 */
export function trainingHeuteAus(text: string, jetzt: Date = new Date()): { gruppen: string[]; minuten?: number; tag?: string; uhrzeit?: string } | null {
  if (/\b(gegessen|getrunken|esse|essen|isst)\b/.test(text)) return null;
  const vergangen = /\b(war|warst|hab|habe|hatte|gewesen|trainiert|gemacht|gestern|vorgestern)\b/;
  const teile = text.replace(/\bguten morgen\b/g, " ").split(/[.,;!?]|\b(?:aber|sondern|danach)\b/).map((t) => t.trim()).filter(Boolean);
  const kern = teile.filter((t) => !vergangen.test(t)).join(", ");
  if (!kern) return null;
  const tagWort = "(heute|morgen|uebermorgen|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)";
  const absicht = /\b(trainiere|trainier|trainieren|stell mir|erstell|bau mir|plan mir|plane mir|mach mir|zusammenstellen|gleich ins|geh gleich|gehe gleich)\b/.test(kern)
    || new RegExp(`\\b(will|moechte|werde|mache|mach)\\b.{0,30}\\b${tagWort}\\b|\\b${tagWort}\\b.{0,30}\\b(will|moechte|werde)\\b`).test(kern)
    // "Heute Pull, 45 min" und "ich mach heute Beine" sind dieselbe Absicht,
    // nur kürzer gesagt. Ohne das kam darauf der Satz, der Regelweg verstehe
    // nur einfache Sätze.
    || (new RegExp(`\\b${tagWort}\\b`).test(kern) && (/\b(mach|mache|machen|steht|ist|gibt'?s|gibt es)\b|\d{2,3}\s*(min|minuten)\b/.test(kern) || /\bum\s+\d{1,2}\b|\b\d{1,2}(?:[:.]\d{2})?\s*uhr\b/.test(kern)));
  const bezug = new RegExp(`\\b(${tagWort.slice(1, -1)}|gleich|jetzt|nachher|training|einheit|workout|gym|studio)\\b`).test(kern);
  if (!absicht || !bezug) return null;
  const gruppen: string[] = [];
  for (const [muster, g] of PARTIE_WOERTER) if (muster.test(kern)) for (const x of g) if (!gruppen.includes(x)) gruppen.push(x);
  if (!gruppen.length) return null;
  const min = /(\d{2,3})\s*(min|minuten)\b/.exec(kern);
  const std = /(\d(?:[.,]5)?)\s*(h|std|stunden?)\b/.exec(kern);
  const minuten = min ? Number(min[1]) : std ? Math.round(Number((std[1] ?? "1").replace(",", ".")) * 60) : undefined;

  // Der Tag: übermorgen, morgen oder ein Wochentag, sonst heute.
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const WOCHE = ["sonntag", "montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag"];
  let plus = 0;
  if (/\buebermorgen\b/.test(kern)) plus = 2;
  else if (/\bmorgen\b/.test(kern)) plus = 1;
  else {
    const wt = new RegExp(`\\b(${WOCHE.join("|")})\\b`).exec(kern);
    if (wt) plus = (WOCHE.indexOf(wt[1]!) - jetzt.getDay() + 7) % 7;
  }
  const d = new Date(jetzt); d.setDate(d.getDate() + plus);
  // Die Uhrzeit nur, wenn sie eindeutig ist: "um 14", "um 14 Uhr", "14:30".
  const u = /\bum\s+(\d{1,2})(?:[:.](\d{2}))?\b/.exec(kern) ?? /\b(\d{1,2})[:.](\d{2})\b/.exec(kern) ?? /\b(\d{1,2})\s*uhr\b/.exec(kern);
  const stunde = u ? Number(u[1]) : NaN;
  const uhrzeit = stunde >= 5 && stunde <= 23 ? `${String(stunde).padStart(2, "0")}:${u?.[2] ?? "00"}` : undefined;
  return {
    gruppen,
    minuten: minuten === undefined ? undefined : Math.max(20, Math.min(120, minuten)),
    ...(plus > 0 ? { tag: iso(d) } : {}),
    ...(uhrzeit ? { uhrzeit } : {}),
  };
}

/**
 * Die Ruecknahme eines Eintrags aus dem Satz lesen.
 *
 * Der Grund fuer diesen Pfad ist der Tag mit den 5172 Kalorien. Der Riegel
 * gegen doppelte Posten verhindert die Wiederholung, aber wenn doch einmal
 * etwas Falsches drinsteht, musste der Nutzer bisher ins Menue, in die
 * Ernaehrungsansicht und den Eintrag dort suchen. Wer den Fehler im Gespraech
 * bemerkt, will ihn im Gespraech loswerden.
 *
 * Erkannt wird nur, was eindeutig ist: ein Verb der Ruecknahme zusammen mit
 * einem Wort fuer den Gegenstand. "Loeschen" allein koennte auch das
 * Gedaechtnis meinen, und ein geloeschter Eintrag ist nicht rueckholbar.
 */
function ruecknahmeAus(text: string): { art?: string; suche?: string; tag?: string } | null {
  const ruecknahme = pattern("loesch", "loeschen", "vergiss", "entferne", "entfernen",
    "raus damit", "rueckgaengig", "war falsch", "stimmt nicht", "doch nicht gegessen",
    "falsch eingetragen", "doppelt drin", "steht doppelt").test(text)
    // "Das hab ich nicht gegessen" meint einen Eintrag, "ich habe nicht gegessen" nicht.
    || /\b(das|den|die|dies\w*|der) (\w+ )?(hab|habe) ich (doch )?nicht (gegessen|getrunken)\b/.test(text)
    // "Nimm den Eintrag raus": zwischen Verb und Partikel steht das Objekt,
    // deshalb reicht eine feste Wortfolge nicht.
    || (pattern("nimm", "nehme", "mach", "mache").test(text) && /\b(raus|heraus|weg)\b/.test(text))
    || /\bstreich\w*\b/.test(text);
  if (!ruecknahme) return null;
  // "Neue Aufgabe: Wohnung streichen": das Verb gehört zum Namen der Aufgabe.
  if (/^\s*(eine? )?(neue )?aufgabe\s*[:,-]|^\s*(neue aufgabe|leg( mir)? (eine? )?(neue )?aufgabe|to ?do|todo)\b/.test(text)) return null;
  // Ein Termin im Kalender ist kein Eintrag im Tag, dafür gibt es
  // kalender_termin mit aktion loeschen.
  if (pattern("kalender", "termin").test(text)) return null;

  // Ohne Gegenstand nichts tun. "Das stimmt nicht" ueber eine Aussage des
  // Coaches darf keinen Eintrag entfernen.
  const gegenstand = pattern("eintrag", "eintraege", "mahlzeit", "essen", "gegessen",
    "letzte", "letzten", "wasser", "getrunken", "training", "einheit", "aufgabe",
    "fruehstueck", "mittagessen", "abendessen", "snack").test(text)
    || /\b(den|die|das) \w+ (hab|habe) ich (doch )?nicht\b/.test(text)
    // "Mach den Quark weg", "Streich den Reis": das Lebensmittel ist der Gegenstand.
    || parseMealOffline(text).entries.length > 0;
  if (!gegenstand) return null;

  // Wasser nur, wenn Wasser gemeint ist. "Den Kaffee hab ich doch nicht
  // getrunken" setzte im Live-Test das Wasser des Tages auf null, denn die
  // Rücknahme beim Wasser kennt nur die Summe.
  // "Lösch das Training von gestern" meint gestern. Vorher suchte die App nur
  // heute und meldete, für heute stehe kein Training drin.
  const tag = /\bvorgestern\b/.test(text) ? "vorgestern" : /\bgestern\b/.test(text) ? "gestern" : undefined;
  const getraenk = /\b(kaffee|cappuccino|latte|tee|cola|limo|saft|bier|wein|milch|shake|smoothie|schorle)\b/.exec(text);
  const art = pattern("wasser").test(text) || (pattern("getrunken").test(text) && !getraenk) ? "wasser"
    : pattern("training", "einheit").test(text) ? "training"
      : pattern("aufgabe").test(text) ? "aufgabe"
        : "mahlzeit";
  if (art === "mahlzeit") {
    // "Lösch das Frühstück" meint die Mahlzeit dieser Tageszeit und nicht die
    // letzte. Die App sucht dann über die Uhrzeit des Eintrags.
    const tageszeit = /\b(fruehstueck|mittagessen|abendessen|snack)\b/.exec(text)?.[1];
    const suche = getraenk?.[1] ?? parseMealOffline(text).entries[0]?.name ?? tageszeit;
    return { art, ...(suche ? { suche } : {}), ...(tag ? { tag } : {}) };
  }
  if (art === "aufgabe") {
    // Der Name der Aufgabe, nicht die letzte. "Lösch die Aufgabe Angebot
    // schreiben" löschte vorher die zuletzt angelegte, und "lösch alle
    // Aufgaben" genau eine. Ohne erkannten Namen fragt die App nach.
    if (/\balle\b/.test(text)) return { art, suche: "*alle" };
    const suche = text
      .replace(/\b(loesch\w*|entfern\w*|streich\w*|nimm|nehme|raus|weg|bitte|mal|die|den|das|der|aufgaben?|von der liste|aus der liste|von heute|von morgen|noch|doch|nicht)\b/g, " ")
      .replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
    return { art, ...(suche ? { suche } : {}), ...(tag ? { tag } : {}) };
  }
  return { art, ...(tag ? { tag } : {}) };
}

/**
 * Aufsteh und Schlafenszeit fuer einen einzelnen Tag aus dem Satz lesen.
 *
 * Nur eindeutige Faelle. "Ich stehe morgen um 5 auf" ist eindeutig, "morgen
 * frueh" ist es nicht. Eine geratene Uhrzeit verschiebt den ganzen Tagesplan,
 * deshalb wird im Zweifel nichts erkannt und das Modell uebernimmt.
 */
function schichtAus(text: string): { tag?: string; aufstehen?: string; schlafen?: string } | null {
  const wann = /\bmorgen\b/.test(text) ? 1 : /\bgestern\b/.test(text) ? -1 : /\bheute\b/.test(text) ? 0 : null;
  if (wann === null) return null;

  // Ein Termin oder Training ist keine Tageszeit. Im Test wurde aus "trag
  // morgen um 17 Uhr Training in meinen Kalender ein" ein Tag, der um 17 Uhr
  // endet: "ende" steckt in "Kalender". Deshalb Wortgrenzen.
  if (/\b(kalender|termin\w*|training|trainieren|meeting|call)\b/.test(text)) return null;
  const aufstehen = uhrzeitNach(text, /(\baufstehen?\b|\bsteh\w*\b.{0,25}\bauf\b|\braus\b|\bwecker\b|\bfrueh(dienst|schicht)\b|\bstart\b)/);
  const schlafen = uhrzeitNach(text, /(\bschlafen\b|\bins bett\b|\bbett\b|\bfeierabend\b|\bspaet(dienst|schicht)\b|\bende\b|\bfertig\b)/);
  if (!aufstehen && !schlafen) return null;

  const d = new Date();
  d.setDate(d.getDate() + wann);
  return { tag: d.toISOString().slice(0, 10), aufstehen, schlafen };
}

/** Die erste Uhrzeit im Umfeld eines Stichworts. */
function uhrzeitNach(text: string, stichwort: RegExp): string | undefined {
  if (!stichwort.test(text)) return undefined;
  // "um 5", "um 05:30", "um 5 uhr", "ab 6.15"
  const t = /\b(?:um|ab|bis|gegen)\s+(\d{1,2})(?:[:.](\d{2}))?\s*(?:uhr)?/.exec(text);
  if (!t) return undefined;
  const stunde = Number(t[1]);
  const minute = t[2] ? Number(t[2]) : 0;
  if (!Number.isFinite(stunde) || stunde > 23 || minute > 59) return undefined;
  return `${String(stunde).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/** Eine Grammangabe aus dem Text, etwa "60g" oder "250 ml". */
function extractGramm(text: string): number | null {
  const t = text.match(/(\d+(?:[.,]\d+)?)\s*(g|gramm|ml)\b/);
  if (!t) return null;
  const n = Number((t[1] ?? "").replace(",", "."));
  return Number.isFinite(n) && n > 0 && n <= 3000 ? n : null;
}

function foldUmlauts(text: string): string {
  return text.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
}

/**
 * Baut einen Ausdruck aus deutschen Woertern. Die Woerter duerfen Umlaute
 * tragen, sie werden gefaltet wie der zu pruefende Text. Sonst braecht jede
 * spaetere Textkorrektur die Erkennung.
 */
/**
 * Ein Vorhaben ist kein Eintrag.
 *
 * "Ich möchte heute zwei gute Mahlzeiten essen" hat den Regelpfad dazu
 * gebracht, den ganzen Tagesplan als Mahlzeit zu erfassen. Das Wort "esse"
 * steckt in "essen", und damit greift die Erfassung auf einem Satz, in dem
 * niemand etwas gegessen hat.
 *
 * Geprüft wird auf Absichtswörter und gleichzeitig auf das Fehlen einer
 * Vergangenheitsform. Wer schreibt "ich möchte wissen, was ich gegessen habe",
 * meint die Vergangenheit, obwohl "möchte" darin steht. Deshalb reicht ein
 * Absichtswort allein nicht.
 */
/**
 * Ein ausdrücklicher Auftrag, Essen einzutragen: "trag ein, dass ich zum
 * Mittag Reis mit Hähnchen esse". Ein Wort fürs Eintragen und eines fürs
 * Essen müssen beide dastehen. Nicht für Kalender, Aufgaben, Korrekturen,
 * Pläne und nicht für morgen: "trag morgen Pizza ein" ist kein Eintrag für
 * heute.
 */
export function mahlzeitAuftrag(roh: string): boolean {
  const t = foldUmlauts(String(roh ?? "").toLowerCase());
  const eintragen = /\b(trag\w*|eintrag\w*|einzutragen|track\w*|logg\w*|notier\w*|erfass\w*)\b/.test(t);
  if (!eintragen) return false;
  const essen = /\b(gegessen|esse|isst|essen|fruehstueck\w*|mittag\w*|abendessen|abendbrot|snack|getrunken|trinke|mahlzeit)\b/.test(t);
  if (!essen) return false;
  const anderes = /\b(kalender|termin\w*|aufgaben?|to ?dos?|todoist|einkauf\w*|statt|korrigier\w*|aender\w*|loesch\w*|zurueck\w*|austrag\w*|gewicht|wiege|training|vorschlag\w*)\b|plan|\btrag\w* (\w+ )?aus\b/.test(t);
  if (anderes) return false;
  return !/(?<!heute )\b(morgen|uebermorgen)\b/.test(t);
}

/**
 * Eine Frage oder ein Vorhaben ist kein Eintrag. Beim Diktat gibt es kein
 * Fragezeichen: "Kann ich Pizza essen" trug vorher 952 kcal ein, "Ich muss noch
 * Milch kaufen" 50 ml Milch, "Eier habe ich noch" ein Ei. Fragewörter vorn
 * sperren immer, Vorhaben und Vorrat nur ohne Wort für gegessen oder getrunken.
 */
export function istFrageOderVorhaben(roh: string): boolean {
  const t = foldUmlauts(String(roh ?? "").toLowerCase()).trim();
  if (/^(kann|darf|soll|sollte|ist|sind|hat|haben|wie|wieviel\w*|was|welche\w*|wann|wo|warum|wieso|wer|gibt es|gib|zeig|nenn|sag mir|hab ich|habe ich)\b/.test(t)) return true;
  if (/\berinner\w*\b/.test(t)) return true;
  // Fragen nach Nährwerten und Rezepten ohne Fragezeichen: "Kalorien von 200 g Reis", "Kcal Pizza", "Rezept mit Hähnchen".
  if (/^(kalorien|kcal|protein|eiweiss)\b/.test(t) || /\b(kalorien|kcal) (von|in|bei|hat|haben)\b/.test(t) || /\brezept\w*\b/.test(t)) return true;
  // "Kaffee ist lecker" ist eine Meinung. "Lecker, 200 g Reis gegessen" und "Pizza, war lecker" bleiben Einträge.
  if (/\b(ist|sind|schmeckt|schmecken)\b.*\b(lecker|geil|super|toll|gut|eklig|widerlich|teuer|ungesund|gesund|liebling\w*)\W*$/.test(t) && !/\d/.test(t)
    && !/\b(gegessen|getrunken|hatte|hab|habe|gab)\b/.test(t)) return true;
  // Eine Verneinung ist kein Eintrag: "keine Pizza gegessen", "Kaffee nicht getrunken", "esse keine Pizza mehr", "mag keinen Frischkaese".
  // Ausnahmen: eine Korrektur ("nicht 200 sondern 300", "und nicht") und "nichts ausser einem Apfel".
  if (/\b(kein|keine|keinen|keinem|keiner|nicht|nichts|nie|kaum)\b/.test(t)
    && /\b(gegessen|getrunken|esse|essen|trinke|mag|moechte|verputzt|gefruehstueckt)\b/.test(t)
    && !/\b(sondern|statt|und nicht|ausser)\b/.test(t) && !/\bnicht \d/.test(t)) return true;
  if (/\b(gegessen|getrunken|gefruehstueckt|verputzt|hatte|hab ich|habe ich)\b/.test(t) && !/\b\w+ (habe|hab) ich noch\b/.test(t)) return false;
  return /\b(lust auf|hunger auf|appetit auf|heisshunger|ich brauche|ich braeuchte|ich muss|ich sollte|sollte mehr|kaufen|einkaufen|trinke gleich|trinke nachher|trinke spaeter|esse morgen|trinke morgen)\b/.test(t)
    // Wünsche, Pläne, Überlegungen: "würde gern", "hätte gern", "ich überlege", "ich könnte", "hoffentlich", "plan fürs Abendessen".
    || /\b(wuerde|haette|koennte|ueberlege|ueberlegt|hoffentlich|vielleicht|eventuell)\b/.test(t)
    || /^plan\b|\bplan fuer\w*|\bplan fuers\w*/.test(t)
    // "Heute Abend esse ich", "heute Abend gibt es", "um 19 Uhr gibt es": ein Vorhaben, kein Eintrag.
    || /\b(heute|morgen) (abend|mittag|nachmittag|frueh)\b.*\b(esse|trinke|gibt es|koche|mache)\b/.test(t)
    || /\bgibt es\b/.test(t)
    || /(?<!heute )\bmorgen (esse|trinke|gibt|gehe|mache|koche)\b/.test(t)
    || /\b\w+ (habe|hab) ich noch\b/.test(t)
    // "Ich hab noch Eier da": Vorrat, nicht gegessen.
    || /\b(hab|habe)\b.*\bnoch\b.*\b(da|zuhause|daheim)\b/.test(t);
}

export function istAbsicht(roh: string): boolean {
  // Gefaltet, wie überall sonst im Regelpfad. `pattern` faltet seine Wörter,
  // also muss auch die andere Seite gefaltet sein, sonst trifft "möchte" nie.
  const text = foldUmlauts(String(roh ?? "").toLowerCase());
  const absicht = pattern(
    "moechte", "will ich", "ich will", "wollte", "werde", "vorhaben",
    "plane", "geplant", "soll ich", "sollte ich", "was mache ich", "muss ich noch",
    "esse gleich", "gleich esse", "esse nachher", "esse spaeter", "esse heute abend", "gleich gibt es", "nachher gibt es",
  ).test(text);
  if (!absicht) return false;
  const vergangenheit = pattern(
    "gegessen", "getrunken", "gefruehstueckt", "war essen", "hatte ich", "hab ich", "trainiert (hab|habe|obwohl)", "(hab|habe) .*trainiert",
  ).test(text);
  return !vergangenheit;
}

const WOCHENTAGE_WORT = ["sonntag", "montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag"];

/**
 * Liest eine Frage nach dem Essensverlauf: ein früherer Tag oder der
 * Schnitt einer Woche. Nur Fragen, nie ein Eintrag: "gestern hab ich Pizza
 * gegessen" ist ein Nachtrag und geht an die Erfassung.
 */
export function essensverlaufAus(satz: string, jetzt = new Date()): { tageZurueck?: number; woche?: boolean; wochenZurueck?: number } | null {
  const text = foldUmlauts(satz.toLowerCase());
  const frage = /\?\s*$/.test(text) || /^(was|wie ?viel\w*|welche\w*|zeig|wo|hab ich|habe ich|bin ich)\b/.test(text);
  const essen = /\b(gegessen|getrunken|kalorien|kcal|makros?|protein|eiweiss|fett|kohlenhydrate|essen|ernaehrung)\b/.test(text);
  if (/\b(wochenschnitt|wochendurchschnitt|kaloriendefizit|kalorienschnitt|kalorienbilanz)\b/.test(text)
    || ((/\b(defizit|ueberschuss)\b/.test(text) || (/\b(schnitt|durchschnitt|durchschnittlich)\b/.test(text) && essen))
      && (frage || /\b(woche|wochen)\b/.test(text)))) {
    return { woche: true, wochenZurueck: /\b(letzte|vorige|vergangene)n? woche\b/.test(text) ? 1 : 0 };
  }
  if (!frage || !/\b(gegessen|getrunken)\b/.test(text)) return null;
  if (/\bvorgestern\b/.test(text)) return { tageZurueck: 2 };
  if (/\bgestern\b/.test(text)) return { tageZurueck: 1 };
  const vor = text.match(/\bvor (\d{1,3}|zwei|drei|vier|fuenf|sechs|sieben) tagen\b/);
  if (vor) {
    const n = Number(vor[1]) || ["", "", "zwei", "drei", "vier", "fuenf", "sechs", "sieben"].indexOf(vor[1]!);
    if (n > 0) return { tageZurueck: n };
  }
  const wt = WOCHENTAGE_WORT.findIndex((w) => new RegExp(`\\b(am |letzten )?${w}\\b`).test(text));
  if (wt >= 0) {
    const zurueck = (jetzt.getDay() - wt + 7) % 7 || 7;
    return { tageZurueck: zurueck };
  }
  return null;
}

function pattern(...woerter: string[]): RegExp {
  return new RegExp(woerter.map(foldUmlauts).join("|"));
}

/** Liest eine Zahl als Ziffer oder als Wort. */
function parseAmount(raw: string | undefined): number | null {
  if (!raw) return null;
  const numeric = Number(raw.replace(",", "."));
  if (Number.isFinite(numeric)) return numeric;
  const word = NUMBER_WORDS[foldUmlauts(raw.toLowerCase())];
  return word ?? null;
}

/**
 * Regelbasierter Assistent ohne Modell.
 *
 * Er erkennt Absichten an Schlüsselwörtern. Das ist grob, aber es deckt die
 * Fälle ab, die im Alltag zählen, und es sagt ehrlich, wenn es nicht reicht.
 */
/**
 * Erkennt Sätze zum Zyklus. Nur mit einem Wort für Periode oder Zyklus,
 * damit "Krämpfe in der Wade" keine Zyklusbeschwerde wird.
 */
export function zyklusAus(text: string): { aktion: string; tag?: string; symptome?: string[] } | null {
  const periode = /\b(periode|meine tage|menstruation|regel(blutung)?|zyklus)\b/.test(text);
  if (!periode) return null;
  const gestern = /\bgestern\b/.test(text);
  const tag = gestern ? new Date(Date.now() - 864e5).toISOString().slice(0, 10) : undefined;
  if (/\b(vorbei|aufgehoert|zu ende|vorueber|beendet)\b/.test(text)) return { aktion: "periode_ende", tag };
  if (/\b(angefangen|begonnen|bekommen|eingesetzt|gekriegt|ist da|sind da|habe meine|hab meine|hab die|habe die)\b/.test(text)
    && !/\b(wann|wie lange|wieviel|wie viel)\b/.test(text)) return { aktion: "periode_beginn", tag };
  const symptome: string[] = [];
  if (/kraempf|unterleib/.test(text)) symptome.push("kraempfe");
  if (/\b(muede|erschoepft|platt|schlapp)\b/.test(text)) symptome.push("muede");
  if (/kopfschmerz|migraene/.test(text)) symptome.push("kopfschmerz");
  if (/\b(blaeh\w*|aufgebläht|aufgeblaeht)\b/.test(text)) symptome.push("blaehbauch");
  if (symptome.length) return { aktion: "symptome", tag, symptome };
  if (/\b(phase|zyklustag|welcher tag|wann kommt|naechste|zyklus)\b/.test(text)) return { aktion: "abrufen" };
  return null;
}

/**
 * Liest ein eigenes Lebensmittel aus einem Satz. Nur mit dem Wort
 * Lebensmittel und einem Verb fürs Anlegen, und nur mit Kalorien: ohne die
 * gibt es nichts zu speichern, und Makros ohne Kalorien rät die App nicht.
 * Die Werte gelten je 100 g, so stehen sie auf jeder Packung.
 */
export function lebensmittelAus(text: string, roh: string): { name: string; kcal: number; proteinG?: number; fatG?: number; carbsG?: number; portionG?: number } | null {
  if (!/\blebensmittel\b/.test(text) || !/\b(anlegen|leg\w*|speicher\w*|merk\w*|hinzufueg\w*|fueg\w*|erstell\w*|neu\w*)\b/.test(text)) return null;
  const zahl = (re: RegExp) => { const m = re.exec(text); return m?.[1] ? Number(m[1].replace(",", ".")) : undefined; };
  const kcal = zahl(/(\d+(?:[.,]\d+)?)\s*(?:kcal|kalorien)/);
  if (kcal === undefined) return null;
  const g = "(\\d+(?:[.,]\\d+)?)\\s*(?:g|gramm)?\\s*";
  const proteinG = zahl(new RegExp(g + "(?:eiweiss|protein)"));
  const fatG = zahl(new RegExp(g + "fett"));
  const carbsG = zahl(new RegExp(g + "(?:kohlenhydrate|kh|carbs)"));
  const portionG = zahl(/portion\w*\s*(?:von|sind|ist|=)?\s*(\d+)\s*(?:g|gramm)/);
  // Der Name steht nach dem Doppelpunkt oder nach "an", bis zur ersten Zahl.
  const nach = /(?::|\banlegen\b|\ban\b|\bals\b|\bspeicher\w*)\s*([^\d:,]+?)\s*(?:,|\bmit\b|\d)/i.exec(roh.replace(/(?:ein |als )?(?:eigenes |neues )?lebensmittel/i, " "));
  const name = (nach?.[1] ?? "").replace(/^(ein|eine|das|den|die|neues?)\s+/i, "").replace(/\s+(mit|hat|je)$/i, "").trim();
  if (name.length < 2) return null;
  return { name, kcal, proteinG, fatG, carbsG, portionG };
}

/**
 * Ob ein Satz sich an daevo richtet statt etwas einzutragen. Zwei Anreden
 * wie du, dir oder dich, oder eine Wendung, die nur an die App geht. Der
 * Text ist schon gefaltet und klein.
 */
export function anDaevo(text: string): boolean {
  const anreden = (text.match(/\b(du|dir|dich|dein\w*)\b/g) ?? []).length;
  const woerter = text.split(/\s+/).filter(Boolean).length;
  if (pattern("dafur bist du da", "dafuer bist du da", "du sollst", "du musst", "verstehst du nicht",
    "kannst du nicht", "das nervt").test(text) || /\bbro\b/.test(text)) return true;
  // Kurze Bitten wie "kannst du dir merken, dass ..." gehen weiter an die
  // Zweige darunter. Erst ein längerer Satz mit mehreren Anreden ist ein
  // Gespräch über daevo.
  return woerter >= 12 && anreden >= 2;
}

/**
 * "Was soll ich heute Abend essen" fragt nach einer Mahlzeit und nicht nach dem
 * ganzen Tag. Dann bleibt die Kopfzeile des Plans und genau diese Zeile.
 */
function mahlzeitAusPlan(plan: string, nachricht: string): string {
  const klein = nachricht.toLowerCase();
  const mahlzeit = /abend/.test(klein) ? "Abendessen" : /mittag/.test(klein) ? "Mittagessen"
    : /(frühstück|fruehstueck)/.test(klein) ? "Frühstück" : /snack/.test(klein) ? "Snack" : null;
  const zeilen = plan.split("\n");
  const treffer = mahlzeit ? zeilen.filter((z) => z.startsWith(`${mahlzeit}:`)) : [];
  // Eine gefragte Mahlzeit mit Zutaten, der ganze Tag nur als Liste: sonst steht eine Textwand im Chat.
  return treffer.length ? treffer.join("\n") : planKurz(plan);
}

/** "Frühstück: Overnight Oats, 743 kcal, 30 g Protein. 90 g Haferflocken, …" ohne die Zutaten. */
function planKurz(plan: string): string {
  const zeilen = plan.split("\n").map((z) => /^(Frühstück|Mittagessen|Snack|Abendessen): (.+? g Protein)\b/.exec(z)).filter((m) => m !== null);
  return zeilen.length ? [...zeilen.map((m) => `- ${m[1]}: ${m[2]}`), "Zutaten stehen im Kalender bei den Mahlzeiten."].join("\n") : plan;
}

/** Heute als JJJJ-MM-TT in Ortszeit, wie die App es zählt. */
function heuteIsoLokal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Alles, was in den Tag schreibt. Nur diese Aktionen fragen, ob es passiert ist. */
const EINTRAGEND = new Set(["mahlzeitErfassen", "wasserEintragen", "trainingEintragen", "gewichtEintragen", "zeitEintragen"]);

/** Was neben einem Eintrag im selben Satz stehen darf und einzeln beantwortet wird. */
const NEBEN = new Set([...EINTRAGEND, "erinnerungAnlegen", "aufgabeAnlegen", "aufgabeAbhaken", "tagesstandAbrufen", "checkinSpeichern", "mahlzeitVorschlagen", "tagZuEndePlanen", "essensplanAbrufen", "tagesablaufPlanen", "trainingsplanAbrufen", "briefingErstellen", "kalenderTermin", "terminSprache", "trainingHeute", "trainingSprache"]);

/** Was nur vorliest. */
const VORLESEN = new Set(["tagesstandAbrufen", "mahlzeitVorschlagen", "tagZuEndePlanen", "essensplanAbrufen", "tagesablaufPlanen", "trainingsplanAbrufen", "briefingErstellen"]);

/** Bricht den Regelweg ab, bevor etwas eingetragen wird, das nicht passiert ist. */
class NichtEintragen extends Error {
  constructor(readonly grund: Grund | "wann" | "zu_alt") { super(grund); }
}

const isoTag = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/**
 * Die Aktionen mit einem Wächter vor allem, was einträgt.
 *
 * Er sitzt an der Aktion und nicht in den Zweigen darüber: es gibt fünf Wege
 * in den Tag, und jeder hatte eigene Lücken. Hier kommt keiner vorbei. Der
 * Wächter gibt auch den Tag mit. "Gestern 90 Minuten Volleyball" stand sonst
 * als Training von heute da.
 */
function bewacht(actions: AgentActions, satz: string, grund: Grund | null): AgentActions {
  const jetzt = new Date();
  const zurueck = tagZurueckAus(satz, jetzt);
  // Um halb eins nachts meint "heute" noch den Tag, der gerade zu Ende geht.
  const nachts = zurueck === 0 && jetzt.getHours() < 3;
  const tage = nachts ? 1 : zurueck;
  const tag = typeof tage === "number" && tage > 0 ? tagVerschieben(isoTag(jetzt), -tage) : undefined;
  const wann = tag ? { tag } : undefined;
  return new Proxy(actions, {
    get(ziel, name, empfaenger) {
      const wert = Reflect.get(ziel, name, empfaenger);
      if (typeof wert !== "function" || typeof name !== "string") return wert;
      if (name === "produktNachschlagen") {
        // Nachschlagen darf er immer, eintragen nur, was passiert ist.
        return (i: { erfassen?: boolean }) => {
          if (grund && i.erfassen) throw new NichtEintragen(grund);
          return (wert as (x: unknown) => Promise<string>).call(ziel, grund || tag || tage === "unklar" ? { ...i, erfassen: false } : i);
        };
      }
      if (!EINTRAGEND.has(name)) return (wert as (...a: unknown[]) => unknown).bind(ziel);
      return async (erstes: unknown, ...mehr: unknown[]) => {
        if (grund) throw new NichtEintragen(grund);
        if (tage === "unklar") throw new NichtEintragen("wann");
        const rufen = (...a: unknown[]) => (wert as (...a: unknown[]) => Promise<string>).apply(ziel, a);
        if (name === "mahlzeitErfassen") {
          // Gestern und vorgestern liest die App selbst aus dem Satz, einen Wochentag nicht.
          if (typeof tage === "number" && tage > 2) throw new NichtEintragen("zu_alt");
          return tag && !nachts && !/gestern/i.test(satz) ? rufen(erstes, { tag }) : rufen(erstes, ...mehr);
        }
        if (name === "wasserEintragen" || name === "gewichtEintragen") return wann ? rufen(erstes, wann) : rufen(erstes, ...mehr);
        return rufen(wann ? { ...(erstes as object), ...wann } : erstes);
      };
    },
  });
}

/** Welche Aktion ein Satz auslösen würde, ohne sie auszuführen. */
async function probe(satz: string, actions: AgentActions): Promise<string | null> {
  const namen: string[] = [];
  const stumm = new Proxy({}, {
    get: (_z, n) => {
      if (typeof n !== "string" || typeof (actions as unknown as Record<string, unknown>)[n] !== "function") return undefined;
      // Der Leser für Sätze fragt sofort nach dem Namen. Eine Antwort "ok" machte jedes Wort zur Übung.
      if (n === "uebungKennen") return (name: string) => actions.uebungKennen!(name);
      return async () => { if (n === "standardAusSatz") return null; namen.push(n); return "ok"; };
    },
  }) as AgentActions;
  await regelweg(satz, stumm, false, { nachModellfehler: true });
  return namen[0] ?? null;
}

const AUFGABE_VERB = "anrufen|zurueckrufen|schreiben|kaufen|einkaufen|besorgen|abholen|bezahlen|putzen|buchen|schicken|abschicken|wegbringen|holen|waschen|aufraeumen|erledigen|abgeben|ueberweisen|kuendigen|reparieren|vorbereiten|machen|planen|schneiden|bestellen|ausfuellen|beantworten|absagen|giessen|tanken|saugen|packen";

/**
 * Eine Aufgabe neben einem Eintrag: "Skyr gegessen und muss noch die Steuer
 * machen". Allein stünde "muss noch die Steuer machen" nirgends, und im
 * ganzen Satz gewann das Essen: die Aufgabe verschwand ohne ein Wort. Nur
 * Teile, die sicher eine Aufgabe sind, alles andere bleibt, wie es war.
 */
function aufgabeNebenbei(teil: string): string | null {
  const roh = teil.trim().replace(/[.!]+$/, "");
  const satz = roh.replace(/^(?:(?:danach|dann|außerdem|noch|und)\s+)+/i, "");
  const text = foldUmlauts(satz.toLowerCase());
  if (/^(neue )?(aufgabe|to ?do)\b/.test(text)) return null;
  if (/\?/.test(teil) || /^muss ich\b/.test(text) || /\d\s*(g|ml|kcal|kg)\b/.test(text)) return null;
  if (/\b(essen|trinken|trainieren|schlafen|abnehmen|laufen|joggen|sport|training|gym|nicht|kein\w*|haette|wuerde|gestern|wenn|er|sie|wir)\b/.test(text)) return null;
  const an = /^(?:ach und |und )?erinner\w*\s+mich\s+(?:bitte\s+)?(?:(heute|morgen|übermorgen)\s+)?an\s+(?:den |die |das |meinen? |mein )?(.+)$/i.exec(satz);
  // Mit Uhrzeit ist es eine Erinnerung, die legt der Regelweg selbst an.
  if (an && !/\d/.test(an[2]!)) return `Aufgabe: ${an[2]!}${an[1] ? ` bis ${an[1]}` : ""}`;
  const muss = /^(?:(?:danach|dann|außerdem|nachher|später|gleich|heute|jetzt)\s+)?(?:ich\s+)?(?:muss|will|möchte|sollte)\s+(?:ich\s+)?(?:(?:danach|dann|nachher|später|heute|auch|unbedingt|noch)\s+)*(.+)$/i.exec(satz);
  const inhalt = muss ? muss[1]! : satz;
  if (!new RegExp(`\\b(${AUFGABE_VERB})$`).test(foldUmlauts(inhalt.toLowerCase()))) return null;
  // Ohne "muss" nur die knappe Form "Zahnarzt anrufen", kein ganzer Satz.
  if (!muss && (satz.split(/\s+/).length > 4 || /\bmachen$/.test(text) || /^(ich|du|soll|kann|lass|bitte|zum|zu|was|wie|wo|wann|wer|pause|musik)\b/.test(text)
    || (satz === roh && inhalt.split(/\s+/).length < 2))) return null;
  return `Aufgabe: ${inhalt}`;
}

/**
 * Mehrere Anliegen in einem Satz: "3 Eier gegessen, 60 Minuten trainiert und
 * 500 ml Wasser". Vorher kam nur das erste an, und die Antwort klang nach
 * allem. Geteilt wird nur, wenn wirklich Verschiedenes drinsteht: "Reis und
 * Hähnchen gegessen" bleibt eine Mahlzeit.
 */
async function anliegen(satz: string, actions: AgentActions): Promise<string[] | null> {
  if (satz.split(/\s+/).length > 60) return null;
  const teile = satzteile(satz);
  if (teile.length < 2) return null;
  const { urteile } = tatsachen(satz);
  type Stueck = { art: string; zeit: string | null; text: string };
  const stuecke: Stueck[] = [];
  let vorweg = "";
  // Die Frage hinter dem Eintrag: "200 g Reis gegessen, soll ich noch was
  // essen?" Als Ganzes gewann die Frage, und der Reis stand nirgends.
  const letzter = teile[teile.length - 1]!.text.trim();
  const frage = /\?\s*$/.test(letzter) && letzter.split(/\s+/).length >= 3 && /^(soll|sollte|kann|darf|muss|reicht|passt|was|wie|wann|welche\w*)\b/i.test(letzter) ? letzter : null;
  for (let i = 0; i < teile.length; i++) {
    const nebenbei = aufgabeNebenbei(teile[i]!.text);
    let text = nebenbei ?? teile[i]!.text.trim();
    // "Morgen 14 Uhr Push und um 18 Uhr Essen mit Max": der Tag steht nur vorn.
    const vorher = stuecke[stuecke.length - 1];
    if (!nebenbei && vorher && (vorher.art === "terminSprache" || vorher.art === "trainingHeute") && !terminTag(text, heuteIsoLokal()) && /^(?:dann |danach )?(?:um|ab|von|gegen) \d/i.test(text)) {
      const w = /(?<![\wäöüß])(übermorgen|morgen|heute|(?:am\s+)?(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag))(?![\wäöüß])/i.exec(vorher.text)?.[1];
      if (w) text = `${w} ${text}`;
    }
    let art = nebenbei ? "aufgabeAnlegen" : await probe(text, actions);
    if (!nebenbei && urteile[i] && (art === null || EINTRAGEND.has(art) || (art === "tagesstandAbrufen" && urteile[i] === "verneint"))) continue;
    if (art && !NEBEN.has(art)) return null;
    const zeit = art === "mahlzeitErfassen" ? essenszeitAus(text)?.uhrzeit ?? null : null;
    // Vorlesen nur auf eine Frage: "bald Feierabend" löste das Briefing für morgen aus.
    if (art && VORLESEN.has(art) && !/\?|\b(was|wie|wann|welche\w*|wieviel|soll|kann|zeig\w*)\b/i.test(text)) art = null;
    const bindung = /[,;.!]/.test(teile[i]!.trenner) ? ", " : " und ";
    const letztes = stuecke[stuecke.length - 1];
    if (!art) {
      if (letztes) letztes.text += bindung + text; else vorweg += (vorweg ? bindung : "") + text;
      continue;
    }
    const ziel = art === "mahlzeitErfassen" && zeit ? (letztes?.art === art && (letztes.zeit === zeit || !letztes.zeit) ? letztes : undefined)
      : art === "mahlzeitErfassen" ? [...stuecke].reverse().find((s) => s.art === art) : letztes?.art === art && art !== "aufgabeAnlegen" && art !== "terminSprache"
        // "45 Minuten laufen und danach 20 Minuten dehnen": zwei Dauern sind zwei Einheiten.
        && !(art === "trainingEintragen" && dauerAus(foldUmlauts(text.toLowerCase())) !== null && dauerAus(foldUmlauts(letztes.text.toLowerCase())) !== null) ? letztes : undefined;
    if (ziel) { ziel.text += bindung + text; ziel.zeit ??= zeit; } else {
      stuecke.push({ art, zeit, text: vorweg ? `${vorweg} und ${text}` : text });
      vorweg = "";
    }
  }
  if (vorweg && stuecke.length) stuecke[stuecke.length - 1]!.text += ` und ${vorweg}`;
  if (frage && stuecke.length === 1 && EINTRAGEND.has(stuecke[0]!.art) && !stuecke[0]!.text.includes("?")) return [stuecke[0]!.text, frage];
  if (stuecke.length < 2 || !stuecke.some((s) => EINTRAGEND.has(s.art) || s.art === "aufgabeAnlegen" || s.art === "terminSprache" || s.art === "trainingHeute" || s.art === "trainingSprache")) return null;
  // "Gestern 3 Eier gegessen und 60 Minuten trainiert": der Tag gilt für beides.
  const tagWort = /\b(gestern|vorgestern|heute)\b/i.exec(stuecke[0]!.text)?.[1];
  // "Morgen um 10 Kunde Müller und um 14 Uhr Meeting": der Tag gilt für beide Termine.
  let terminWort = "";
  for (const s of stuecke) {
    if (s.art !== "terminSprache") continue;
    const w = /(?<![\wäöüß])(übermorgen|morgen|(?:am\s+)?(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)|\d{1,2}\.\s?\d{1,2}\.)(?![\wäöüß])/i.exec(s.text)?.[1];
    if (w) terminWort = w; else if (terminWort && !terminTag(s.text, heuteIsoLokal())) s.text = `${terminWort} ${s.text}`;
  }
  return stuecke.map((s, i) => (i > 0 && tagWort && EINTRAGEND.has(s.art) && tagZurueckAus(s.text) === null ? `${tagWort} ${s.text}` : s.text));
}

/** Was eine Menge heute noch bedeuten würde, für "wenn ich eine Pizza esse". */
async function waereDrin(satz: string, actions: AgentActions): Promise<string | null> {
  const posten = parseMealOffline(satz).entries.filter((e) => e.kcal > 0);
  if (!posten.length) return null;
  const summe = (f: "kcal" | "proteinG") => Math.round(posten.reduce((s, e) => s + e[f], 0));
  const stand = await actions.tagesstandAbrufen();
  const offen = /Kalorien \d+ von \d+, (?:offen (\d+)|(\d+) drüber)/.exec(stand);
  const rest = offen ? (offen[2] ? -Number(offen[2]) : Number(offen[1])) - summe("kcal") : null;
  const danach = rest === null ? "" : rest >= 0 ? ` Danach wären heute noch ${rest} kcal offen.` : ` Damit lägst du heute ${-rest} kcal über deinem Ziel.`;
  return `${posten.map((e) => `${e.quantity} ${e.name}`).join(", ")}: ${summe("kcal")} kcal und ${summe("proteinG")} g Protein.${danach} Eingetragen habe ich nichts.`;
}

const SPORT = /\b(trainier\w*|training\w*|gym|studio|workout|sport|laufen|lauf|joggen|yoga|schwimmen|radfahren|fussball|volleyball|tennis|\w*spielen|dehnen|spiele|kniebeugen)\b/;

/** Die Antwort, wenn nichts eingetragen wird. Sie sagt, dass nichts eingetragen ist, und bleibt beim Thema. */
async function antwortOhneEintrag(grund: NichtEintragen["grund"], satz: string, actions: AgentActions): Promise<string | null> {
  const text = foldUmlauts(satz.toLowerCase());
  const sport = SPORT.test(text);
  const essen = parseMealOffline(satz).entries.some((e) => e.kcal > 0) || /\b(esse|essen|gegessen|fruehstueck\w*|gefruehstueckt|mittagessen|abendessen|snack|mahlzeit)\b/.test(text);
  const wasser = /\b(wasser|trink\w*|getrunken)\b/.test(text);
  if (grund === "gewohnheit") return "Das trage ich nicht für heute ein. Schreib „merk dir“ davor, dann behalte ich es.";
  if (grund === "zu_alt") return "Essen trage ich höchstens bis vorgestern nach. Eingetragen habe ich nichts.";
  if (grund === "wann") return "An welchem Tag war das? Ohne Tag trage ich es nicht ein.";
  if (!sport && !essen && !wasser && !/\b(wieg\w*|kg|kilo)\b/.test(text)) return null;
  if (grund === "andere") return "Das warst nicht du, also trage ich nichts ein.";
  if (grund === "verneint") {
    if (sport) return "Alles klar, kein Training. Ich trage nichts ein.";
    return "Alles klar, ich trage nichts ein.";
  }
  if (grund === "hypothetisch") return await waereDrin(satz, actions) ?? "Eingetragen habe ich nichts. Sag Bescheid, wenn es so weit ist.";
  if (grund === "offen") return "Hast du es schon gegessen? Dann sag mir, was und wie viel, und ich trage es ein.";
  // "Eigentlich wollte ich trainieren, bin aber geblieben" ist vorbei und kein Plan.
  if (sport && /\bwollten?\b/.test(text) && /\b(aber|doch|sofa|couch|geblieben|stattdessen|geschafft|lust|zeit)\b/.test(text)) return "Kommt vor. Ein ausgelassener Tag ändert nichts, such dir gleich den nächsten festen Termin. Eingetragen habe ich nichts.";
  if (sport) return "Guter Plan. Sag mir danach, wie lange es war, dann trage ich es ein.";
  if (wasser && !parseMealOffline(satz).entries.some((e) => e.kcal > 0)) return "Gut. Sag mir, wenn du getrunken hast, dann trage ich es ein.";
  return "Guten Appetit. Sag mir danach, was und wie viel es war, dann trage ich es ein.";
}

/** Ein Regelweg ohne KI: verstehen, worum es geht, teilen, prüfen, eintragen. */
export async function runOffline(
  nachricht: string,
  actions: AgentActions,
  mitAnhang = false,
  { nachModellfehler = false, verlauf, einzeln = false }: { nachModellfehler?: boolean; verlauf?: ChatMessage[]; einzeln?: boolean } = {},
): Promise<AgentReply> {
  if (mitAnhang || linksAus(nachricht).length) return regelweg(nachricht, actions, mitAnhang, { nachModellfehler });
  let satz = einzeln ? nachricht : glaetten(nachricht);
  // Der eigene Wochenplan: bauen aus dem, was er sowieso isst, oder eine
  // Mahlzeit darin ändern. Ganz vorn, denn "streich im Essensplan das
  // Mittagessen" löschte sonst einen Eintrag von heute.
  if (actions.meinEssensplan && !einzeln) {
    if (willEigenenPlan(satz)) return { text: await actions.meinEssensplan({ aktion: "interview" }), ausgeführt: [INTERVIEW_BEREIT], source: "offline" };
    const neu = essplanAenderungAus(satz);
    if (neu) return { text: await actions.meinEssensplan({ aktion: "aendern", ...neu }), ausgeführt: [], source: "offline" };
  }
  // "Das Mittagessen von gestern nochmal": vor der Folge geprüft, sonst rückte
  // das Essen von heute auf gestern.
  const wdh = foldUmlauts(satz.toLowerCase());
  const wieder = /\b(fruehstueck|mittagessen|mittag|abendessen|snack|essen)\b.*\bvon (gestern|vorgestern)\b|\bvon (gestern|vorgestern)\b.*\b(fruehstueck|mittagessen|abendessen|snack|essen)\b/.exec(wdh);
  if (wieder && actions.mahlzeitWiederholen && /\b(nochmal|noch mal|noch einmal|wieder|das gleiche|dasselbe)\b/.test(wdh) && !/\?|\b(loesch\w*|nicht|kein\w*|was|kopier\w* nicht)\b/.test(wdh)) {
    const w = wieder[1] ?? wieder[4];
    const text = await actions.mahlzeitWiederholen({ ...(w && w !== "essen" ? { art: w === "mittag" ? "mittagessen" : w } : {}), tag: tagVerschieben(isoTag(new Date()), /vorgestern/.test(wdh) ? -2 : -1) });
    return { text, ausgeführt: text.startsWith(NICHT_GESPEICHERT) ? [] : ["Mahlzeit vorgeschlagen"], source: "offline" };
  }
  if (verlauf?.length) {
    const folge = await folgeAus(satz, verlauf, actions);
    if (folge && typeof folge !== "string") return folge;
    if (folge) satz = folge;
  }
  const saetze = einzeln ? null : await trainingAusSatz(satz, actions, true);
  if (saetze) return saetze;
  if (anDaevo(foldUmlauts(satz.toLowerCase()))) return regelweg(satz, actions, false, { nachModellfehler });

  // "Trag morgen 15 Uhr Zahnarzt ein und erinner mich um 14 Uhr daran", auch
  // als eigener Satz nach dem Termin. Das "daran" ist der Termin.
  const daran = einzeln ? null : /^(.*?)(?:\s*,\s*|\s+und\s+|^)(?:bitte\s+)?erinner\w*\s+mich\s+(.*?)\s*(?:daran|vorher|davor)(?:\s+(?:daran|vorher|davor))*[.!]*$/i.exec(satz);
  if (daran && actions.terminSprache) {
    const vorn = daran[1]!.trim();
    const letzteFrage = verlauf?.length ? letztesPaar(verlauf).frage : "";
    const t = terminAusSatz(vorn || letzteFrage, heuteIsoLokal(), { nacht: istNacht() });
    if (t?.aktion === "eintragen" && t.uhrzeit && t.tag) {
      const w = foldUmlauts(satz.slice(vorn.length).toLowerCase());
      const um = zeitAusSatz(daran[2]!);
      const vor = dauerAus(w) ?? 60;
      const start = Number(t.uhrzeit.slice(0, 2)) * 60 + Number(t.uhrzeit.slice(3));
      const min = um && dauerAus(w) === null ? um.von : start - vor;
      const erst = vorn ? await runOffline(vorn, actions, false, { nachModellfehler, einzeln: true }) : null;
      if (min < 0) return { text: [erst?.text, "Wann soll ich dich erinnern? Nenn eine Uhrzeit."].filter(Boolean).join("\n"), ausgeführt: erst?.ausgeführt ?? [], source: "offline" };
      const tag = um ? terminTag(daran[2]!, heuteIsoLokal()) ?? t.tag : t.tag;
      const r = await actions.erinnerungAnlegen({ text: t.titel!, uhrzeit: `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`, tage: [], datum: tag });
      return { text: [erst?.text, r].filter(Boolean).join("\n"), ausgeführt: [...(erst?.ausgeführt ?? []), ...(r.startsWith("Erinnerung angelegt") ? ["Erinnerung angelegt"] : [])], source: "offline" };
    }
  }

  // Termine und Aufgaben durcheinander: jedes Stück an seinen Platz.
  const alltag = einzeln || !actions.terminSprache ? null : alltagAusSatz(satz, heuteIsoLokal(), { nacht: istNacht() });
  if (alltag) return alltagEintragen(alltag, actions);

  // "Gestern und heute je eine Stunde trainiert": zwei Tage, zwei Einheiten.
  const beideTage = einzeln ? null : /^(.*?)\b(?:gestern und heute|heute und gestern)\b(.*)$/i.exec(satz);
  if (beideTage && trainingAus(foldUmlauts(satz.toLowerCase()))) {
    const rest = `${beideTage[1]} ${beideTage[2]!.replace(/\b(?:je|jeweils)\b/i, "")}`.replace(/\s+/g, " ").trim();
    const zwei = [await runOffline(`gestern ${rest}`, actions, false, { nachModellfehler, einzeln: true }), await runOffline(`heute ${rest}`, actions, false, { nachModellfehler, einzeln: true })];
    return { text: zwei.map((r) => r.text).join("\n"), ausgeführt: [...new Set(zwei.flatMap((r) => r.ausgeführt))], source: "offline" };
  }

  if (!einzeln) {
    // "Einkaufen, die Wäsche machen und Mama anrufen": drei Aufgaben aus einem
    // Satz. Einzeln geteilt fiel die Wäsche weg, ihr fehlte das "ich muss".
    const liste = aufgabeAusSatz(satz, heuteIsoLokal());
    if (liste?.aktion === "anlegen" && liste.punkte.length > 1) return aufgabenAnlegen(liste.punkte, actions);
    const teile = await anliegen(satz, actions);
    if (teile) {
      const antworten: string[] = [];
      const ausgeführt: string[] = [];
      for (const t of teile) {
        const r = await runOffline(t, actions, false, { nachModellfehler, einzeln: true });
        antworten.push(r.text);
        ausgeführt.push(...r.ausgeführt);
      }
      return { text: antworten.join("\n"), ausgeführt: [...new Set(ausgeführt)], source: "offline" };
    }
  }

  // "Trag jeden Tag 10 ml Omega-3-Öl ein": einmal hinterlegt, danach trägt
  // daevo es selbst ein. Vor dem Erfassen, sonst stünde es nur heute da.
  const taeglich = actions.taeglichVerwalten ? taeglichAus(satz) : null;
  // "Trag jeden Montag um 19 Uhr Volleyball ein" ist ein Termin: ohne ein
  // Lebensmittel im Satz geht er weiter.
  const istEssen = taeglich && (taeglich.aktion !== "anlegen" || !taeglich.beschreibung || parseMealOffline(taeglich.beschreibung).entries.length > 0);
  if (taeglich && istEssen && actions.taeglichVerwalten) {
    const antwort = await actions.taeglichVerwalten({
      aktion: taeglich.aktion, beschreibung: taeglich.beschreibung, uhrzeit: essenszeitAus(satz)?.uhrzeit ?? undefined,
      wochentage: taeglich.wochentage,
    });
    const ok = taeglich.aktion !== "anzeigen" && !antwort.startsWith(NICHT_GESPEICHERT);
    return { text: antwort, ausgeführt: ok ? ["Tägliches Essen angepasst"] : [], source: "offline" };
  }

  // "Um 1 ins Bett und um 7 aufgestanden" ist eine Schlafdauer.
  const bett = /\bum (\d{1,2})(?::(\d{2}))?(?: uhr)?\s+(?:ins bett|eingeschlafen|schlafen gegangen|schlafen)\b.*?\bum (\d{1,2})(?::(\d{2}))?(?: uhr)?\s+(?:aufgestanden|aufgewacht|wach|raus|hoch)\b/.exec(foldUmlauts(satz.toLowerCase()));
  if (bett) {
    const ab = Number(bett[1]) * 60 + Number(bett[2] ?? 0);
    const lang = ((Number(bett[3]) * 60 + Number(bett[4] ?? 0) - ab) + 1440) % 1440;
    // "Um 11 ins Bett" ist 23 Uhr.
    const min = lang > 720 && ab >= 8 * 60 && ab <= 12 * 60 ? lang - 720 : lang;
    if (min >= 60 && min <= 840) satz = `Ich hab ${Math.round(min / 6) / 10} Stunden geschlafen`.replace(".", ",");
  }

  const genommen = foldUmlauts(satz.toLowerCase());
  if (/\b(genommen|eingenommen|geschluckt)\b/.test(genommen) && /\b(supplement\w*|vitamin\w*|magnesium|zink|omega ?3|kreatin|ashwagandha|eisen|tablette\w*|melatonin)\b/.test(genommen) && !/\?|\b(nicht|kein\w*|vergessen|shake|gegessen|getrunken|zugenommen|abgenommen|\d+ ?ml)\b/.test(genommen)) {
    return { text: "Gut. Kalorien haben sie keine, deshalb steht nichts im Tag. Eine Erinnerung bekommst du mit: erinner mich jeden Tag um 8 an Magnesium.", ausgeführt: [], source: "offline" };
  }

  const { rest, gruende } = tatsachen(satz);
  // "Trag ein, dass ich zum Mittag Reis esse" ist ein Auftrag und gilt sofort.
  const grund = gruende.length && !mahlzeitAuftrag(satz) ? gruende[0]! : null;
  let sperre: NichtEintragen["grund"] | null = grund;
  // Ein Teil ist passiert, ein anderer nicht: "keine Pizza, sondern einen Salat
  // gegessen". Der passierte wird eingetragen. Löst der ganze Satz etwas anderes
  // aus, eine Korrektur, die Einkaufsliste, eine Frage, geht das vor.
  if (grund && rest && rest !== satz && EINTRAGEND.has(await probe(rest, actions) ?? "")
    && (grund === "verneint" ? new Set([...EINTRAGEND, "tagesstandAbrufen"]) : EINTRAGEND).has(await probe(satz, actions) ?? "mahlzeitErfassen")) {
    return runOffline(rest, actions, false, { nachModellfehler, einzeln: true });
  }
  try {
    const r = await regelweg(satz, bewacht(actions, satz, grund), false, { nachModellfehler });
    // "Zahnarzt anrufen" allein, knapp hingeschrieben: eine Aufgabe, kein Rätsel.
    const aufgabe = r.unverstanden && !einzeln && !/erinner/i.test(satz) ? aufgabeNebenbei(satz) : null;
    if (aufgabe) return regelweg(aufgabe, actions, false, { nachModellfehler });
    if (!grund || !r.unverstanden) return r;
  } catch (fehler) {
    if (!(fehler instanceof NichtEintragen)) throw fehler;
    sperre = fehler.grund;
  }
  // "Warum soll ich so viel Protein essen" ist eine Frage und kein Vorhaben.
  const frage = /\?\s*$|^(warum|wieso|weshalb|wie|was|welche\w*|wann|wo|wer|soll|ist|sind|kann|darf|hat)\b/i.test(satz);
  const antwort = sperre && !(frage && sperre !== "hypothetisch") ? await antwortOhneEintrag(sperre, satz, actions) : null;
  if (antwort) return { text: antwort, ausgeführt: [], source: "offline" };
  return regelweg(satz, bewacht(actions, satz, null), false, { nachModellfehler });
}

/**
 * Kurze Sätze, die sich auf die letzte Antwort beziehen: "lösch das wieder",
 * "das war gestern", "es waren 3", "und morgen?". Ohne den Bezug fiel jeder
 * davon auf die allgemeine Hilfe, und der falsche Eintrag blieb stehen.
 *
 * Gibt eine fertige Antwort zurück, einen vollständigen Satz an seiner Stelle,
 * oder null, wenn der Satz für sich steht. Bezogen wird nur auf die Antwort
 * direkt davor: ein "lösch das" soll nie etwas Älteres treffen.
 */
async function folgeAus(satz: string, verlauf: ChatMessage[], actions: AgentActions): Promise<AgentReply | string | null> {
  const { frage, antwort } = letztesPaar(verlauf);
  if (!antwort) return null;
  const t = foldUmlauts(satz.toLowerCase()).replace(/[.!?,]+/g, " ").replace(/\s+/g, " ").trim();
  const woerter = t.split(" ").length;
  if (woerter > 10) return null;
  const art = eintragArtAus(antwort);
  const fertig = (text: string, getan?: string): AgentReply => ({ text, ausgeführt: getan && !text.startsWith(NICHT_GESPEICHERT) ? [getan] : [], source: "offline" });
  const VORNWEG = /^(?:(?:nein|nee|ne|noe|ups|oh|oops|sorry|quatsch|moment|bitte|ach|achso|stop|stopp|halt|doch|aber|eigentlich|kannst du|ja|und) )+/;
  const kern = t.replace(VORNWEG, "").trim() || t;

  // "Woher weisst du das" nach einer Wissensantwort.
  if (frage && /\b(woher|quelle\w*|studie\w*|beleg\w*|wer sagt das)\b/.test(t)) {
    const quelle = wissenQuelle(frage);
    if (quelle) return fertig(`Das stammt aus: ${quelle}.`);
  }

  // Antworten auf eine Rückfrage. Sie tragen allein keinen Sinn.
  if (/wirklich (zweimal|nochmal) gegessen/.test(antwort)) {
    if (/^(ja|jap|jo|genau|doch|wirklich|zweimal|stimmt)\b/.test(t)) return `nochmal ${frage}`;
    if (/^(nein|nee|ne|noe)\b/.test(t)) return fertig("Alles klar, dann bleibt es bei einmal.");
  }
  if (/^Stark\. Wie lange/.test(antwort) && dauerAus(t) !== null && !trainingAus(t)) return `${frage.replace(/[.!]+$/, "")} ${satz}`;
  if (/^Wann soll ich dich erinnern/.test(antwort) && /\d/.test(satz) && woerter <= 6 && !/erinner|\b(trag|hab|habe|war|muss|termin|gegessen|getrunken|trainiert|setz|schreib)\b/.test(t)) return `${frage.replace(/[.!]+$/, "")} ${/\b(um|in)\b/.test(t) ? satz : `um ${satz}`}`;
  if (/^Welche Aufgabe soll weg|^Alle Aufgaben lösche/.test(antwort) && woerter <= 6 && !/^(keine|egal|doch|nein)\b/.test(t)) return `lösch die Aufgabe ${satz}`;
  // Die Sätze oder die Planänderung von eben.
  if (actions.trainingSprache) {
    const zahlen = nachtragAusSatz(satz);
    const vonSaetzen = /^(Im Protokoll|Im Plan geändert|Nur für heute geändert)/m.test(antwort);
    const saetzeFehlen = /Wie viele Sätze ([^?,]+?)(?:, und mit welchem Gewicht)?\?/.exec(antwort)?.[1];
    if (saetzeFehlen && !/^(Wie viele Wiederholungen|Mit wie viel Gewicht|Zahlen fehlen)/m.test(antwort) && !/ und /.test(saetzeFehlen) && zahlen?.angabe.saetze.length) return `${saetzeFehlen} ${/\d\s*(x|s[aä]tze?|satz)/i.test(satz) ? satz : `1 Satz ${satz}`} gemacht`;
    if (vonSaetzen) {
      if (/^(rueckgaengig|mach das (wieder )?rueckgaengig|nimm das (wieder )?zurueck|loesch(e)? (das|es)( wieder)?|(doch|lieber) nicht|(das|es) war falsch|weg damit|das (wieder )?(loeschen|raus))( bitte)?$/.test(kern)) {
        const text = await actions.trainingSprache({ art: "rueckgaengig" });
        if (text) return fertig(text, "Änderung zurückgenommen");
      }
      const richtig = /^\s*(?:(?:nein|nee|ne|sorry|ups)[, ]+)?(?:(?:das|es) war(?:en)? (?:aber |doch )?|ich meinte?\s+|sondern\s+|nicht .+? sondern )?(.+?)[.!]*$/i.exec(satz)?.[1];
      if (richtig && /^\s*(nein|nee|ne|sorry|ups|das|es|ich mein|sondern|nicht)/i.test(satz) && !/\d/.test(richtig) && actions.uebungKennen?.(richtig)) {
        const text = await actions.trainingSprache({ art: "umbenennen", neu: richtig });
        if (text) return fertig(text, "Sätze korrigiert");
      }
      const namen = [...antwort.matchAll(/^- ([^:]+): \d/gm)].map((m) => m[1]!);
      // "Lösch das Bankdrücken" direkt nach dem Eintrag meint das Protokoll und nicht den Plan.
      const wegName = /^(?:loesch\w*|streich\w*|entfern\w*|nimm) (?:das |die |den |mal )*(.+?)(?: (?:wieder|raus|weg|bitte))*$/.exec(kern)?.[1];
      if (wegName && namen.length === 1 && !/\bplan\b/.test(t) && foldUmlauts(namen[0]!.toLowerCase()).split(" ").some((w) => w.length > 3 && (wegName.includes(w) || w.includes(wegName)))) {
        const text = await actions.trainingSprache({ art: "rueckgaengig" });
        if (text) return fertig(text, "Änderung zurückgenommen");
      }
      if (zahlen && /\bnoch\b/.test(t) && namen.length === 1) return `${/^Im Protokoll[^:\n]*, (gestern|vorgestern):/m.exec(antwort)?.[1] ?? ""} noch ${namen[0]} ${satz.replace(/^\s*(?:und\s+)?noch\s+/i, "")} gemacht`;
      if (zahlen && /\?|^Zahlen fehlen/m.test(antwort)) {
        const text = await actions.trainingSprache(zahlen);
        if (text) return fertig(text, "Sätze eingetragen");
      }
    }
  }
  // Der Termin von eben: Uhrzeit nachgereicht, geändert oder zurückgenommen.
  if (actions.terminSprache) {
    const zeitFehlt = /^Um wie viel Uhr(?: ist „(.+)“)?\?/.exec(antwort);
    const zeit = zeitAusSatz(satz) ?? (/^\D{0,8}\d{1,2}(?:[:.]\d{2})?\D{0,6}$/.test(satz) ? zeitAusSatz(`um ${satz.replace(/[^\d:.]/g, "")} Uhr`) : null);
    if (zeitFehlt && zeit && woerter <= 6) return `${frage.replace(/[.!?]+$/, "")} ${/\d/.test(satz) && !/\b(um|von|uhr)\b/i.test(satz) ? `um ${satz} Uhr` : satz}`;
    if (/^Termin (steht|verschoben)/m.test(antwort)) {
      if (/^(rueckgaengig|mach das rueckgaengig|nimm das zurueck|loesch(e)? (das|ihn|den)( wieder)?|(doch|lieber) nicht|das war falsch|weg damit|nein loeschen)/.test(kern)) {
        const text = await actions.terminSprache({ aktion: "rueckgaengig" }) ?? await actions.terminSprache({ aktion: "loeschen", suche: "letzter" });
        if (text) return fertig(text, "Kalender geändert");
      }
      const hh = zeit ? `${String(Math.floor(zeit.von / 60)).padStart(2, "0")}:${String(zeit.von % 60).padStart(2, "0")}` : undefined;
      const neuerTag = terminTag(satz, heuteIsoLokal(), istNacht());
      const lang = /^(?:das |er |es )?(?:dauert|geht|sind|fuer)\b/.test(kern) ? dauerAus(t) : null;
      if ((hh || neuerTag || lang) && woerter <= 7 && !terminAusSatz(satz, heuteIsoLokal())?.titel && !/\b(erinner\w*|was|wann|trainier\w*|aufgabe|frei|zeit|passt)\b/.test(t) && !/\?|^(bin|hab|habe|ist|wie|gibt|geht)\b/.test(satz.toLowerCase())) {
        const text = await actions.terminSprache({ aktion: "verschieben", suche: "letzter", ...(neuerTag ? { zielTag: neuerTag } : {}), ...(hh ? { zielUhrzeit: hh } : {}), ...(lang ? { minuten: lang } : {}) });
        if (text) return fertig(text, "Kalender geändert");
      }
    }
    if (/^Termin gelöscht/m.test(antwort) && /^(rueckgaengig|mach das rueckgaengig|nimm das zurueck|doch nicht|stell\w* .*wieder)/.test(kern)) {
      const text = await actions.terminSprache({ aktion: "rueckgaengig" });
      if (text) return fertig(text, "Kalender geändert");
    }
  }
  const mengeFehlt = /Bei ([^,.]+) fehlt mir die Menge\./.exec(antwort)?.[1];
  if (mengeFehlt && /\d|\b(ein|eine|einen|zwei|drei)\b/.test(t) && !parseMealOffline(satz).entries.length) {
    const text = await actions.mahlzeitErfassen(`${satz.replace(/[.!]+$/, "")} ${mengeFehlt}`);
    return fertig(text, /^Eingetragen:/.test(text) ? "Mahlzeit eingetragen" : undefined);
  }

  // Zurücknehmen.
  const FUELLUNG = "(?: (?:das|den|die|es|ihn|meinen|bitte|wieder|doch|mal|letzten|letzte|eintrag|gleich))*";
  const loeschen = new RegExp(`^(?:(?:loesch|loesche|loeschen|entferne?|streich|streiche|vergiss|storniere?)${FUELLUNG}|(?:mach|mache|nimm|nehme)${FUELLUNG} (?:weg|raus|rueckgaengig)(?: bitte| wieder)*|das (?:bitte )?(?:wieder )?(?:loeschen|weg|raus|rueckgaengig)(?: machen| bitte)*|rueckgaengig(?: machen)?|nicht eintragen|(?:das )?war (?:nur )?(?:ein )?(?:spass|test|witz|scherz)|das (?:hab|habe) ich (?:doch )?(?:gar )?nicht (?:gegessen|getrunken|gemacht|trainiert))$`);
  if (loeschen.test(kern) || /^(nein |nee |ups |ach )?(doch|lieber) nicht$/.test(t)) {
    if (art === "wasser") {
      const ml = Number(/(\d+) ml eingetragen/.exec(antwort)?.[1]);
      return fertig(await actions.eintragZuruecknehmen({ art, ...(ml ? { ml } : {}) }), "Eintrag zurückgenommen");
    }
    if (art === "mahlzeit" || art === "training") return fertig(await actions.eintragZuruecknehmen({ art, letzter: true }), "Eintrag zurückgenommen");
    if (art === "aufgabe") {
      const name = /^Steht auf der Liste: (.+?)(?:, \d+ Minuten.*)?$/m.exec(antwort)?.[1];
      if (name) return fertig(await actions.eintragZuruecknehmen({ art, suche: name }), "Eintrag zurückgenommen");
    }
    if (art === "erinnerung") return fertig("Erinnerungen löschst du im Profil unter Eigene Erinnerungen. Hier habe ich nichts geändert.");
    if (art === "gewicht") return fertig("Sag mir dein richtiges Gewicht, dann ersetze ich die Zahl.");
    if (ruecknahmeAus(foldUmlauts(satz.toLowerCase()))) return null;
    return /^(doch|lieber)|nicht eintragen/.test(kern) ? fertig("Alles klar.") : fertig("Was soll weg? Nenn mir den Eintrag, zum Beispiel: lösch den Magerquark. Geändert habe ich noch nichts.");
  }
  if (art && /^(das |es )?(ist |war |stimmt )?(falsch|verkehrt|nicht|nicht richtig|so nicht|falsch eingetragen)$/.test(kern)) {
    return fertig("Was ist richtig? Sag mir die Menge oder den Tag. Soll es ganz weg, sag: lösch das.");
  }

  if (art === "aufgabe" && /^(erledigt|fertig|hab ich gemacht|schon erledigt|schon gemacht|ist erledigt|abhaken)$/.test(kern)) {
    const name = /^Steht auf der Liste: (.+?)(?:, \d+ Minuten.*)?$/m.exec(antwort)?.[1];
    if (name) return fertig(await actions.aufgabeAbhaken({ text: name }), "Aufgabe abgehakt");
  }

  const essen = parseMealOffline(satz).entries;
  const inAntwort = [...antwort.matchAll(/\d+ (?:g|ml) ([^,(]+?) \(\d+ kcal\)/g)].map((m) => m[1]!);
  // "Das war aber Nudeln": ein anderes Lebensmittel statt eines zweiten Eintrags.
  const anders = /^(?:nein|nee|ne|ups|sorry)?[, ]*(?:das|es)\s+(?:war|waren)\s+(?:aber\s+|doch\s+|eigentlich\s+)?(.+?)[.!]*$/i.exec(satz)?.[1]
    // "Nee, zwei Bananen" und "mach mal 4 Eier draus" stellen richtig und tragen nicht dazu ein.
    ?? /^(?:nein|nee|ne|nö|ups|sorry|quatsch|doch)[, ]+(?:doch\s+|nur\s+|waren\s+)?((?:\d|ein|zwei|drei|vier|fünf|sechs).+?)[.!]*$/i.exec(satz)?.[1]
    ?? /^mach\w*\s+(?:mal\s+|bitte\s+|da\s+|lieber\s+)*(.+?)\s+(?:draus|daraus)[.!]*$/i.exec(satz)?.[1];
  if (art === "mahlzeit" && actions.letztenEintragAendern && anders && essen.length === 1 && inAntwort.length === 1 && essen[0]!.name !== inAntwort[0] && !/\b(kein\w*|nicht|und|noch)\b/i.test(anders)) {
    return fertig(await actions.letztenEintragAendern({ art, statt: inAntwort[0]!, durch: anders }), "Mahlzeit korrigiert");
  }
  // "Ohne Käse": der eine Posten fällt weg, der Rest bleibt.
  const ohne = /^(?:aber |doch |und )?ohne (?:den |die |das )?([a-zäöüß]+)[.!]*$/i.exec(satz)?.[1];
  if (art === "mahlzeit" && actions.letztenEintragAendern && ohne) return fertig(await actions.letztenEintragAendern({ art, statt: ohne, durch: "" }), "Mahlzeit korrigiert");
  // "Das waren 200 g Reis" nach 100 g Reis stellt richtig. Als neue Mahlzeit gelesen stünde beides da.
  if (art === "mahlzeit" && anders && /\d|\b(ein\w*|zwei|drei|vier)\b/i.test(anders) && essen.length === 1 && inAntwort.includes(essen[0]!.name) && !/\b(noch|und)\b/i.test(anders)) {
    const menge = Number(/^\d+/.exec(essen[0]!.quantity)?.[0]);
    if (menge) return fertig(await actions.mahlzeitKorrigieren({ posten: essen[0]!.name, neueMenge: menge, mengeText: essen[0]!.quantity }), "Mahlzeit korrigiert");
  }
  // Anderes Lebensmittel: "das war kein Reis sondern Nudeln".
  const tausch = /\b(?:kein(?:e|en)?|nicht) (.+?),? sondern (?:ein(?:e|en)? )?(.+?)[.!]*$/i.exec(satz);
  if (art === "mahlzeit" && actions.letztenEintragAendern && tausch && !/\d/.test(tausch[1]!) && parseMealOffline(`100 g ${tausch[1]!.replace(/,$/, "")}`).entries.length) {
    return fertig(await actions.letztenEintragAendern({ art, statt: tausch[1]!.replace(/,$/, ""), durch: tausch[2]! }), "Mahlzeit korrigiert");
  }
  if (!essen.length && art && art !== "aufgabe" && art !== "erinnerung" && actions.letztenEintragAendern) {
    // Der Tag oder die Uhrzeit: "das war gestern", "das war zum Frühstück".
    const zurueck = tagZurueckAus(satz);
    const zeit = art === "mahlzeit" ? essenszeitAus(satz)?.uhrzeit ?? undefined : undefined;
    if (!/\b(nochmal|noch mal|wieder|das gleiche|dasselbe)\b/.test(t) && /^(das |es )?(war|waren|gilt|gehoert)\b|^(gestern|vorgestern)$|^das\b.*\bgestern\b/.test(kern) && dauerAus(t) === null && (zurueck !== null || zeit) && !/\?/.test(satz)) {
      if (zurueck === "unklar") return fertig("An welchem Tag war das? Geändert habe ich noch nichts.");
      return fertig(await actions.letztenEintragAendern({ art, ...(zurueck !== null ? { tag: tagVerschieben(isoTag(new Date()), -zurueck) } : {}), ...(zeit ? { uhrzeit: zeit } : {}), ...(art === "wasser" ? { altMl: Number(/(\d+) ml/.exec(antwort)?.[1]) || undefined } : {}) }), "Eintrag geändert");
    }
    // Die Menge: "nee, 200 g statt 100", "es waren 3", "das waren nur 45 Minuten".
    const richtig = /\b(statt|sondern|waren|war|warens|meinte|meine|nur|nicht|richtig|falsch)\b/.test(t) || /^(nein|nee|ne|noe|sorry|ups|quatsch)\b|^doch (ein|zwei|drei|vier|\d)/.test(t);
    const zahlen = [...foldUmlauts(satz.toLowerCase()).matchAll(/(?<![\w,.])(\d+(?:[.,]\d+)?|(?:ein\w* )?halbe?[rsnm]?|eine|einen|eins|ein|zwei|drei|vier|fuenf|sechs|sieben|acht|neun|zehn)(?:\s*(gramm|g|kg|kilo|ml|milliliter|liter|l|minuten|min|stunden|stunde|h|stueck|scheiben?|portionen?|essloeffel|el|teeloeffel|tl|glas|glaeser|handvoll|haende voll|hand voll|tassen?|becher|teller|schuesseln?|schalen?|dosen?|riegel|flaschen?|packungen?|kugeln?)\b)?/g)];
    // Nach einem Training mit anderer Sportart oder anderem Tag: "War vorgestern
    // 30 min schwimmen" ist ein zweites Training und keine Korrektur.
    const anderesTraining = art === "training" ? trainingAus(t) : null;
    if (anderesTraining && (tagZurueckAus(satz) !== null || !/^(das|es|nein|nee|ne|sorry|ups)\b/.test(t))) return null;
    if (richtig && zahlen.length && !/\?/.test(satz)) {
      const stelle = foldUmlauts(satz.toLowerCase()).search(/\b(statt|nicht)\b/);
      const nach = /\bsondern\b/.test(t) || (stelle >= 0 && zahlen[0]!.index! > stelle);
      const m = stelle >= 0 ? (nach ? zahlen[zahlen.length - 1]! : zahlen[0]!) : zahlen[zahlen.length - 1]!;
      const zahl = /^\d/.test(m[1]!) ? Number(m[1]!.replace(",", ".")) : /halb/.test(m[1]!) ? 0.5 : zahlAusWort(m[1]!) ?? 0;
      const einheit = m[2] ?? zahlen.find((z) => z[2])?.[2] ?? "";
      if (zahl > 0) {
        if (art === "training" && (!einheit || /^(min|stund|h)/.test(einheit))) {
          return fertig(await actions.letztenEintragAendern({ art, minuten: Math.round(/^(stund|h)/.test(einheit) ? zahl * 60 : zahl) }), "Training korrigiert");
        }
        if (art === "wasser" && (!einheit || /^(ml|milli|l|glas|glaeser)/.test(einheit))) {
          const ml = Math.round(/^(l|liter)$/.test(einheit) ? zahl * 1000 : /^gl/.test(einheit) ? zahl * 250 : zahl);
          return fertig(await actions.letztenEintragAendern({ art, ml, altMl: Number(/(\d+) ml eingetragen/.exec(antwort)?.[1]) || undefined }), "Wasser korrigiert");
        }
        if (art === "gewicht" && zahl >= 30) return fertig(await actions.gewichtEintragen(zahl), `${String(zahl).replace(".", ",")} kg eingetragen`);
        if (art === "mahlzeit" && !/^(min|stund|h$)/.test(einheit)) {
          return fertig(await actions.letztenEintragAendern({ art, menge: zahl, ...(einheit ? { mengeText: `${String(zahl).replace(".", ",")} ${einheit}` } : {}) }), "Mahlzeit korrigiert");
        }
      }
    }
  }

  // Nochmal dasselbe.
  if (art === "mahlzeit" || art === "wasser") {
    const posten = [...antwort.matchAll(/(\d+ (?:g|ml)) ([^,(]+?) \(\d+ kcal\)/g)].map((m) => ({ menge: m[1]!, name: m[2]! }));
    const ml = /(\d+) ml eingetragen/.exec(antwort)?.[1];
    const ganz = /^(und )?(nochmal|noch mal|nochmals|noch einmal|(nochmal |noch mal )?(das gleiche|das selbe|dasselbe|das nochmal)( nochmal| noch mal| nochmals| noch einmal)?)$/.test(t);
    if (ganz || /^(und |ja )?noch (ein|eine|einen|eins|einer)( davon| dazu)?$/.test(t)) {
      if (art === "wasser" && ml) return `${ml} ml Wasser`;
      if (posten.length === 1 && !ganz && parseMealOffline(`1 ${posten[0]!.name}`).entries.length) return `nochmal 1 ${posten[0]!.name}`;
      if (posten.length) return `nochmal ${posten.map((p) => `${p.menge} ${p.name}`).join(" und ")}`;
    }
  }

  // "Und morgen?": dieselbe Frage für einen anderen Tag.
  const TAG = "(?:heute|morgen|uebermorgen|gestern|vorgestern|(?:am )?(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag))";
  const neuerTag = new RegExp(`^(?:und |was ist mit |wie (?:ist|sieht) es (?:mit )?)*(${TAG})(?: aus)?$`).exec(t)?.[1];
  if (neuerTag) {
    const wort = /(über)?morgen|(vor)?gestern|heute|(am\s+)?\S+tag\b/i.exec(satz)?.[0] ?? neuerTag;
    const alt = /(?<![\wäöüß])(übermorgen|uebermorgen|morgen|vorgestern|gestern|heute|(?:am\s+)?(?:Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag))(?![\wäöüß])/i;
    if (frage && alt.test(frage) && !eintragArtAus(antwort)) return frage.replace(alt, wort);
  }

  // Zweimal dieselbe Einheit: erst nach einem Ja.
  const zweites = /^Noch nicht gespeichert\. (\w+), (\d+) Minuten steht schon drin/.exec(antwort);
  if (zweites) {
    if (/^(ja|jap|jo|genau|doch|nochmal|zweimal|zweites)\b/.test(t)) {
      const neu = trainingAus(foldUmlauts(frage.toLowerCase()));
      if (neu) return fertig(await actions.trainingEintragen({ ...neu, nochmal: true }), "Training eingetragen");
    }
    if (/^(nein|nee|ne|noe)\b/.test(t)) return fertig("Alles klar, dann bleibt es bei einem.");
  }

  if (/^(ok|okay|okey|oki|alles klar|klar|gut|cool|nice|jo|jap|ja|nein|nee|ne|verstanden|achso|aha|lol|haha\w*|hihi|echt|echt jetzt|krass|passt|perfekt|stimmt|genau|egal|schon gut)( ok| gut| danke)?$/.test(t)) {
    return fertig("Alles klar.");
  }
  return null;
}

/** Eine oder mehrere Aufgaben, eine Zeile je Aufgabe. */
async function aufgabenAnlegen(punkte: { text: string; faellig?: string; minuten?: number; wichtigkeit?: number }[], actions: AgentActions): Promise<AgentReply> {
  const zeilen: string[] = [];
  for (const p of punkte) zeilen.push(await actions.aufgabeAnlegen(p));
  if (zeilen.length === 1) return { text: zeilen[0]!, ausgeführt: ["Aufgabe angelegt"], source: "offline" };
  // Mehrere kurz untereinander: dreimal "Steht auf der Liste" liest niemand.
  return { text: ["Auf deiner Liste:", ...zeilen.map(aufgabeKurz)].join("\n"), ausgeführt: [`${zeilen.length} Aufgaben notiert`], source: "offline" };
}

const aufgabeKurz = (z: string): string => `- ${z.replace(/^Steht (?:auf der Liste|in Todoist): /, "").replace(/ Minuten\b/, " Min.").replace(/, normal\b/, "").replace(/(?<!\b(?:Jan|Feb|Apr|Aug|Sep|Okt|Nov|Dez))\.$/, "").replace(/ Min$/, " Min.")}`;

/** Trägt ein, was `alltagAusSatz` gelesen hat, und zeigt es sortiert: erst der Kalender nach Uhrzeit, dann die Liste. */
async function alltagEintragen(a: AlltagSatz, actions: AgentActions): Promise<AgentReply> {
  const steht: string[] = [];
  const dazu = new Set<string>();
  for (const t of [...a.termine].sort((x, y) => `${x.tag}${x.uhrzeit}`.localeCompare(`${y.tag}${y.uhrzeit}`))) {
    const text = (await actions.terminSprache!(t)) ?? "";
    const m = /^Termin steht: (.+?)\.(?:\s+(.*))?$/s.exec(text);
    if (m) { steht.push(`- ${m[1]}`); if (m[2]) dazu.add(m[2].trim()); } else if (text) dazu.add(text);
  }
  const liste = a.aufgaben.length ? await aufgabenAnlegen(a.aufgaben, actions) : null;
  const aufgaben = liste && a.aufgaben.length === 1 ? `Auf deiner Liste:\n${aufgabeKurz(liste.text)}` : liste?.text;
  return {
    text: [steht.length ? `In deinem Kalender:\n${steht.join("\n")}` : "", aufgaben, (steht.length > 1 ? [...dazu].join(" ").replace(/\bEr steht nur in daevo/, "Sie stehen nur in daevo") : [...dazu].join(" "))].filter(Boolean).join("\n\n"),
    ausgeführt: [...(steht.length ? [steht.length === 1 ? "1 Termin eingetragen" : `${steht.length} Termine eingetragen`] : []), ...(a.aufgaben.length ? [a.aufgaben.length === 1 ? "1 Aufgabe notiert" : `${a.aufgaben.length} Aufgaben notiert`] : [])],
    source: "offline",
  };
}

/**
 * Sätze und Übungen: "Bankdrücken 3x8 80 kg", "nur Bankdrücken und Rudern aus
 * dem Plan gemacht", "tausch Kniebeuge gegen Beinpresse". `nurGanz` heisst:
 * bleibt ein Teil des Satzes übrig, etwa Essen, teilt ihn erst `anliegen`.
 */
async function trainingAusSatz(satz: string, actions: AgentActions, nurGanz: boolean): Promise<AgentReply | null> {
  if (!actions.trainingSprache || !actions.uebungKennen) return null;
  // Ein Lebensmittel geht immer vor. "2 Bananen" traf den Beinamen einer Halteübung.
  const kennt = (n: string): boolean => Boolean(actions.uebungKennen!(n)) && !(parseMealOffline(`100 g ${n}`).entries.some((e) => e.kcal > 0) && !/\b(dips?|squats?)\b/i.test(n));
  const fertig = (text: string, getan: string): AgentReply => ({ text, ausgeführt: text.startsWith(NICHT_GESPEICHERT) ? [] : [getan], source: "offline" });
  const plan = planUebungAusSatz(satz, kennt);
  if (plan) {
    const text = await actions.trainingSprache({ ...plan, satz });
    return text ? fertig(text, plan.nurHeute ? "Training für heute geändert" : "Trainingsplan geändert") : null;
  }
  const p = protokollAusSatz(satz, kennt);
  if (!p || (nurGanz && p.rest.length)) return null;
  // Das Training eines anderen und ein Wunsch stehen nicht im eigenen Protokoll.
  if (tatsachen(satz).gruende.some((g) => g === "andere" || g === "hypothetisch" || g === "gewohnheit" || g === "vorhaben")) return null;
  const jetzt = new Date();
  const zurueck = tagZurueckAus(satz, jetzt);
  if (zurueck === "unklar") return fertig(`${NICHT_GESPEICHERT} An welchem Tag war das?`, "");
  const tage = (zurueck ?? 0) === 0 && jetzt.getHours() < 3 ? 1 : zurueck ?? 0;
  const text = await actions.trainingSprache({ ...p, satz, ...(tage > 0 ? { tag: tagVerschieben(isoTag(jetzt), -tage) } : {}) });
  return text ? fertig(text, "Sätze eingetragen") : null;
}

async function regelweg(
  nachricht: string,
  actions: AgentActions,
  mitAnhang = false,
  { nachModellfehler = false }: { nachModellfehler?: boolean } = {},
): Promise<AgentReply> {
  const text = foldUmlauts(nachricht.toLowerCase());

  const ausgeführt: string[] = [];
  // "Bin heute in einem anderen Gym": die Gewichte zählen dann nicht. Will er
  // im selben Satz ein Training, geht es danach mit der Einheit weiter.
  const gym = actions.anderesGym ? anderesGymAus(text) : null;
  if (gym && actions.anderesGym) {
    const tag = gym.vergangen ? tagAusText(nachricht, heuteIsoLokal(), istNacht())?.tag : undefined;
    const antwort = await actions.anderesGym({ an: gym.an, ...(tag ? { tag } : {}) });
    if (antwort.startsWith(NICHT_GESPEICHERT)) return { text: antwort, ausgeführt, source: "offline" };
    ausgeführt.push("Gym gemerkt");
    if (!trainingHeuteAus(text)) return { text: antwort, ausgeführt, source: "offline" };
  }


  // Ein Bild ohne Modell auszuwerten geht nicht. Das ehrlich sagen, statt so
  // zu tun, als hätte man es gesehen.
  if (mitAnhang) {
    return {
      text:
        "Das Bild kann ich ohne KI nicht ansehen, Bilder auswerten geht nur mit ihr. " +
        "Schreib mir, was drauf ist, dann rechne ich es aus.",
      ausgeführt,
      source: "offline",
    };
  }

  // Aufträge, die der Regelweg nicht selbst ausführt, aber deren Ort er kennt.
  if (/\b(mach|erstell|schreib|bau|gib|brauch|will|moechte|haette)\w*\b.*\btrainingsplan\b/.test(text) && !/\b(aend|tausch|statt|pause)\w*/.test(text)
    // "Trainingsplan für heute, Brust und Bizeps" ist eine Einheit und kein Wochenplan.
    && !(/\b(heute|morgen|gleich|jetzt)\b/.test(text) && trainingHeuteAus(text))) {
    return { text: "Deinen Plan stellst du im Menü unter Trainingsplan zusammen: wie oft, wie lange, wo und was dir wichtig ist. Daraus rechnet daevo zwölf Wochen.", ausgeführt, source: "offline" };
  }
  if (/\bwecker\b/.test(text) && !/\b(erinner|schlaf|nach dem wecker)\w*/.test(text)) {
    return { text: "Einen Wecker stellen kann nur die Uhr App. Ich kann dich erinnern, sag zum Beispiel: erinner mich morgen um 6 ans Aufstehen.", ausgeführt, source: "offline" };
  }
  if (/\b(kein\w* (bock|lust|motivation)|null bock)\b/.test(text) && /\b(training|trainieren|sport|gym|studio)\b/.test(text)) {
    return { text: "Dann mach es klein: zehn Minuten, danach darfst du aufhören. Fühlt es sich seit Tagen so an, plan eine leichte Woche.", ausgeführt, source: "offline" };
  }
  if (/\b(das gleiche|dasselbe|genau das|das selbe) wie (gestern|vorgestern|letztes mal)\b/.test(text)) {
    return { text: "Welche Mahlzeit meinst du? Unter Essen erfassen steht oben, was du zuletzt gegessen hast. Ein Tipp trägt es ein.", ausgeführt, source: "offline" };
  }
  const leer = /\b(?:hab|habe|haben|ist|sind) (?:ich |wir )?kein\w* (.+?) mehr\b/.exec(text);
  if (leer && !/\?/.test(text) && !/\b(bock|lust|zeit|kraft|energie|hunger|schmerz\w*|motivation|nerven|geduld|geld|sinn)\b/.test(text)) {
    const was = parseMealOffline(`100 g ${leer[1]}`).entries[0]?.name;
    if (was) return { text: `Soll ${was} auf die Einkaufsliste? Dann sag: setz ${was} auf die Einkaufsliste.`, ausgeführt, source: "offline" };
  }

  // Eine Seite zu lesen braucht das Modell. Ehrlich sagen, statt aus der
  // Adresse zu raten, worum es geht.
  if (linksAus(nachricht).length) {
    return {
      text:
        "Eine Seite öffnen und lesen kann ich nur mit KI. Kopier den Text hier herein, " +
        "dann sage ich dir, was davon für dich gilt.",
      ausgeführt,
      source: "offline",
    };
  }

  // "Leg ein Lebensmittel an: Omas Kuchen, 350 kcal, 5 g Eiweiß ..." steht vor
  // dem Erfassen: der Satz trägt kcal und Gramm, und als Mahlzeit gelesen
  // stünden 350 kcal Kuchen im Tag, die niemand gegessen hat.
  const neuesLm = actions.lebensmittelAnlegen ? lebensmittelAus(text, nachricht) : null;
  if (neuesLm && actions.lebensmittelAnlegen) {
    const antwort = await actions.lebensmittelAnlegen(neuesLm);
    const ok = !antwort.startsWith(NICHT_GESPEICHERT);
    return { text: antwort, ausgeführt: ok ? ["Lebensmittel angelegt"] : [], source: "offline" };
  }

  // Supplements zeigen und Schlaf analysieren, ohne Schlüssel. Hinzufügen und
  // Ändern geht im Regelweg über die Seite Supplements: ein Satz wie "nimm
  // Magnesium auf meine Liste" ist nicht eindeutig genug für eine Dosis.
  if (actions.supplementsVerwalten && /\bsupplement\w*|\bnahrungsergaenzung\w*/.test(text) && /\b(zeig\w*|liste|anzeigen|was nehme|nehm ich|nehme ich|uebersicht)\b/.test(text)) {
    return { text: await actions.supplementsVerwalten({ aktion: "anzeigen" }), ausgeführt: [], source: "offline" };
  }
  if (actions.schlafAnalysieren && /\bschlaf\w*/.test(text) && /\b(analys\w*|ursache\w*|woran liegt|warum schlaf\w*|wieso schlaf\w*|besser schlafen)\b/.test(text)) {
    const analyse = await actions.schlafAnalysieren();
    // Ohne Nächte aus der Uhr gibt es nichts zu analysieren, einen guten Rat aber schon.
    const rat = /^Dafür brauche ich/.test(analyse) ? wissenAntwort(nachricht, actions.wissenKontext?.() ?? {}) : null;
    return { text: rat ?? analyse, ausgeführt: [], source: "offline" };
  }

  // "Meine Periode hat heute angefangen", "meine Tage sind vorbei", "hab
  // Krämpfe". Steht vor dem Erfassen und der Beschwerde: "Krämpfe" ist hier
  // kein Fall für den Physiotherapeuten.
  if (actions.zyklus) {
    const z = zyklusAus(text);
    if (z) {
      const antwort = await actions.zyklus(z);
      const ok = !antwort.startsWith(NICHT_GESPEICHERT);
      return { text: antwort, ausgeführt: ok && z.aktion !== "abrufen" ? ["Zyklus eingetragen"] : [], source: "offline" };
    }
  }

  const saetze = await trainingAusSatz(nachricht, actions, false);
  if (saetze) return saetze;

  // Zurücknehmen steht vor allem, was einträgt. "Das hab ich nicht gegessen"
  // enthält "gegessen" und landete sonst auf dem Erfassen, also genau auf dem
  // Gegenteil dessen, was gemeint war.
  // Korrigieren steht vor Zuruecknehmen. "Das waren nur 25 Gramm" traegt beide
  // Signale, und wer eine Menge nennt, will nicht loeschen, sondern richtig
  // stellen. Loeschen und neu eintragen sind zwei Schritte fuer eine Absicht.
  const korrektur = korrekturAus(text, nachricht);
  if (korrektur) {
    const antwort = await actions.mahlzeitKorrigieren(korrektur);
    return { text: antwort, ausgeführt: antwort.startsWith("Korrigiert") ? ["Mahlzeit korrigiert"] : [], source: "offline" };
  }

  const ruecknahme = hatWissen(nachricht) ? null : ruecknahmeAus(text);
  if (ruecknahme) {
    const antwort = await actions.eintragZuruecknehmen(ruecknahme);
    const erledigt = !/^(Dazu finde ich|Für heute steht|Für gestern steht|Für vorgestern steht|Am .* steht|Es gibt|Die Aufgabe finde ich nicht|Welche Aufgabe|Alle Aufgaben)/.test(antwort);
    return { text: antwort, ausgeführt: erledigt ? ["Eintrag zurückgenommen"] : [], source: "offline" };
  }

  // Ein Satz an daevo selbst, Kritik, eine Bitte, eine Rückfrage zu einer
  // Antwort, ist kein Eintrag. Ohne Modell versteht ihn niemand, und aus
  // seinen Wörtern eine Aufgabe oder Mahlzeit zu bauen ist schlimmer als zu
  // sagen, dass es gerade nicht geht. Im Betrieb wurde aus "wenn dir die
  // Abweichungen auffallen, korrigier sie selbst" eine Aufgabe.
  if (anDaevo(text)) {
    return {
      text: nachModellfehler
        ? "Das muss ich verstehen, und dafür brauche ich die KI. Ich habe nichts eingetragen."
        : "Das kann ich ohne KI nicht verstehen, und ich trage deshalb nichts ein.",
      ausgeführt,
      source: "offline",
      unverstanden: true,
    };
  }

  // Die einfachen Fragen nach einem Tag: "Briefing für morgen", "was steht am
  // Freitag an", "was soll ich morgen essen", "wann trainiere ich morgen".
  // Der Tag kommt aus dem Satz und von keiner anderen Stelle. Vorher kam auf
  // "Kurzes Briefing für morgen" der heutige Tag zurück. Steht vor allen
  // Zweigen, die ohne Tag antworten.
  // Termine vor allem, was einträgt: "Trag morgen um 15 Uhr Zahnarzt ein" wurde
  // als Mahlzeit gelesen, mit der Frage nach den Nährwerten von "Zahnarzt".
  // "Wir brauchen noch Haferflocken und Milch" wurde als gegessen eingetragen.
  const fehlt = /^(wir|ich) (brauch\w*|muessen|muss) (noch|wieder|neue?n?)\b/.test(text) ? postenFuerListe(nachricht) : [];
  if (fehlt.length) return { text: await actions.einkaufslisteErgaenzen({ posten: fehlt }), ausgeführt: ["Einkaufsliste ergänzt"], source: "offline" };
  if (/^was kannst du\b|^(wie|wobei) kannst du mir helfen\b/.test(text)) {
    return { text: "Sag mir einfach, was ist:\n- Essen: 200 g Reis und 150 g Hähnchen\n- Training: 60 Minuten Gym\n- Termine: morgen 15 Uhr Zahnarzt\n- Aufgaben: ich muss bis Freitag die Rechnung schicken\n- Fragen: wie viel Schlaf brauche ich?", ausgeführt, source: "offline" };
  }
  if (/\b(am wichtigsten|das wichtigste|top ?prioritaet)\b/.test(text) && /\b(heute|jetzt|was)\b/.test(text) && !/\b(ernaehrung|training|muskel\w*|abnehmen)\b/.test(text)) return { text: await actions.aufgabenPriorisieren(), ausgeführt, source: "offline" };
  if (/\b(langweilig|langeweile)\b/.test(text) && !/\?/.test(text)) return { text: "Nutz die Luft: zehn Minuten raus, oder die kleinste Aufgabe von deiner Liste. Sag „welche Aufgaben sind offen“, dann such ich sie dir raus.", ausgeführt, source: "offline" };

  const terminsatz = actions.terminSprache
    ? terminAusSatz(nachricht, heuteIsoLokal(), { nacht: istNacht(), essen: parseMealOffline(nachricht).entries.length > 0 }) : null;
  // Die Frage nach einem ganzen Tag bekommt das Briefing: Termine und Aufgaben, nicht nur die Termine.
  // Überlegen und vielleicht ist noch kein Termin. Ein Eintrag, den niemand zugesagt hat, blockiert den Abend.
  if (terminsatz?.aktion === "eintragen" && /\b(ueberlege|ueberlegen|vielleicht|eventuell|evtl)\b/.test(text) && !/\b(trag|eintragen|plan|leg)\b/.test(text)) {
    return { text: "Noch nicht eingetragen, das klingt offen. Steht es fest, schreib mir nur Tag, Uhrzeit und was, dann kommt es in den Kalender.", ausgeführt, source: "offline" };
  }
  if (terminsatz && actions.terminSprache && !(terminsatz.aktion === "tag" && tagesfrageAus(nachricht, heuteIsoLokal(), istNacht()))) {
    const antwort = await actions.terminSprache(terminsatz);
    // Null: diesen Termin gibt es nicht. "Verschieb die Steuer" meint dann die Aufgabe.
    if (antwort) {
      const schreibt = ["eintragen", "ganztags", "verschieben", "loeschen"].includes(terminsatz.aktion) && terminsatz.suche !== "alle" && !antwort.startsWith(NICHT_GESPEICHERT);
      return { text: antwort, ausgeführt: schreibt ? ["Kalender geändert"] : [], source: "offline" };
    }
  }

  // Fachfragen mit fester, belegter Antwort. Vor den Zweigen für den eigenen
  // Tag: "Wie viele Eier darf ich am Tag essen" trug sonst die Kalorien eines Eis vor.
  const wissen = hatWissen(nachricht) ? wissenAntwort(nachricht, actions.wissenKontext?.() ?? {}) : null;
  if (wissen) return { text: wissen, ausgeführt, source: "offline" };

  const aufgabe = aufgabeAusSatz(nachricht, heuteIsoLokal(), { essen: parseMealOffline(nachricht).entries.some((e) => /\d/.test(e.quantity)) && !/\bmuss\b/.test(text) });
  if (aufgabe?.aktion === "liste") return { text: await actions.aufgabenPriorisieren(), ausgeführt, source: "offline" };
  if (aufgabe?.aktion === "anlegen") return aufgabenAnlegen(aufgabe.punkte, actions);
  if (aufgabe && actions.aufgabeSprache) {
    const antwort = await actions.aufgabeSprache(aufgabe);
    if (antwort) return { text: antwort, ausgeführt: [aufgabe.aktion === "abhaken" ? "Aufgabe abgehakt" : aufgabe.aktion === "loeschen" ? "Aufgabe gelöscht" : /verschieben$/.test(aufgabe.aktion) ? "Aufgaben verschoben" : "Aufgabe eingestuft"], source: "offline" };
  }

  const tagesfrage = tagesfrageAus(nachricht, heuteIsoLokal(), istNacht());
  if (tagesfrage) {
    const diff = Math.round((Date.parse(`${tagesfrage.tag}T00:00:00Z`) - Date.parse(`${heuteIsoLokal()}T00:00:00Z`)) / 86_400_000);
    if (tagesfrage.art === "essen") {
      // Mit Essensplan wie überall sonst daraus, ohne ihn die Mahlzeiten nach dem Kalender.
      if (actions.essensplanAbrufen && diff >= 0 && diff <= 6) {
        const plan = await actions.essensplanAbrufen({ inTagen: diff });
        // Der Plan gehört zu Pro. Ohne ihn bekommt die Frage nach dem Essen die Mahlzeiten nach dem Kalender, nicht die Sperre.
        if (!plan.startsWith(NICHT_GESPEICHERT)) return { text: mahlzeitAusPlan(plan, nachricht), ausgeführt, source: "offline" };
      }
      return { text: await actions.tagesablaufPlanen({ tag: tagesfrage.tag }), ausgeführt, source: "offline" };
    }
    if (tagesfrage.art === "training") {
      const zeit = actions.trainingZeit ? await actions.trainingZeit({ tag: tagesfrage.tag }) : "";
      // Steht schon da, dass an dem Tag nichts im Plan ist, wiederholt der Plan es nur.
      let plan = diff >= 0 && diff <= 6 && !/kein Training/.test(zeit) ? await actions.trainingsplanAbrufen({ inTagen: diff }) : "";
      // Die Zeile mit Tag und Uhrzeit steht oben schon, der Plan trägt nur noch die Übungen nach.
      if (zeit && plan) plan = plan.split("\n").slice(1).join("\n");
      return { text: [zeit, plan].filter(Boolean).join("\n\n"), ausgeführt, source: "offline" };
    }
    return { text: await actions.briefingErstellen({ tag: tagesfrage.tag }), ausgeführt, source: "offline" };
  }

  // Ein Briefing ohne Tag: bis zum späten Nachmittag das von heute, danach der Blick auf morgen.
  // "Das aus dem Briefing gegessen" ist ein Eintrag und keine Frage danach.
  if (/\b(briefing|uebersicht)\b/.test(text) && !/\b(gegessen|gefruehstueckt)\b/.test(text) && !tagAusText(nachricht, heuteIsoLokal())) {
    const spaet = new Date().getHours() >= 17;
    const d = new Date();
    if (spaet) d.setDate(d.getDate() + 1);
    const tag = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return { text: await actions.briefingErstellen({ tag }), ausgeführt, source: "offline" };
  }

  if (pattern("merk dir", "merke dir", "denk dran", "nicht vergessen", "behalte").test(text) || /^(notier\w*|schreib(e)? (dir )?auf)( dir)?( bitte)?,? dass\b/.test(text)) {
    const inhalt = nachricht.replace(/^.*?(merk dir|merke dir|denk dran|nicht vergessen|behalte|notiere?(?: dir)?|schreibe? (?:dir )?auf)\s*,?\s*(?:bitte\s*,?\s*)?/i, "");
    const antwort = await actions.merken({ text: inhalt || nachricht, art: "fakt", wichtigkeit: 4, schlagworte: [] });
    return { text: `Notiert. ${antwort}`, ausgeführt: ["Gemerkt"], source: "offline" };
  }

  // Getränke mit Kalorien gehören in die Mahlzeit, nicht in die Trinkmenge.
  const kalorienGetränk = pattern("cola", "limo", "saft", "bier", "wein", "milch", "shake", "smoothie", "kaffee mit", "latte", "apfelschorle").test(text);
  const trinkAbsicht = pattern("getrunken", "trinken", "durst", "wasser", "gläser", "glas", "flasche").test(text);
  // "Whey mit 300 ml Wasser" ist ein Shake. Als Wasser gelesen fehlte das Pulver im Tag.
  const mitEssen = parseMealOffline(nachricht).entries.some((e) => e.kcal > 0);
  if (trinkAbsicht && !kalorienGetränk && !mitEssen && !istFrageOderVorhaben(text)
    && !/\bnicht\b.*\b(sondern|statt)\b|\bstatt\b/.test(text)) {
    const ml = extractMl(text);
    if (ml) {
      const antwort = await actions.wasserEintragen(ml);
      return { text: antwort, ausgeführt: [`${ml} ml Wasser eingetragen`], source: "offline" };
    }
  }

  // Wechselnde Arbeitszeiten. Ohne diesen Pfad braucht es fuer "morgen um 5
  // raus" ein Modell, und genau diese Info entscheidet, ob der Erinnerungsplan
  // des naechsten Tages passt oder nicht.
  const schicht = schichtAus(text);
  if (schicht) {
    const antwort = await actions.tageszeitenSetzen(schicht);
    return { text: antwort, ausgeführt: ["Tageszeiten eingetragen"], source: "offline" };
  }

  // Dauerhafte Änderungen am Profil nach dem einzelnen Tag: "ab jetzt um 6
  // aufstehen" ist das Profil, "morgen um 6 aufstehen" der eine Tag.
  const profil = profilAus(text);
  if (profil) {
    const antwort = await actions.profilAendern(profil);
    const geaendert = !antwort.startsWith("Da war nichts");
    return { text: antwort, ausgeführt: geaendert ? ["Profil geändert"] : [], source: "offline" };
  }

  // Markenprodukte vor der allgemeinen Mahlzeit pruefen. Ohne Schluessel raet
  // sonst die Wortliste in foods.ts, und die kennt nur Grundnahrungsmittel.
  // Ein Barcode trifft genau, eine Marke im Text ist ein starkes Indiz.
  const barcode = text.match(/(?:^|\D)(\d{13}|\d{8})(?:\D|$)/);
  if (barcode) {
    const gramm = extractGramm(text);
    const antwort = await actions.produktNachschlagen({
      suche: barcode[1] ?? "",
      gramm: gramm ?? undefined,
      erfassen: pattern("gegessen", "esse", "hatte", "getrunken", "eintragen").test(text),
    });
    return { text: antwort, ausgeführt, source: "offline" };
  }
  // Nur echte Produktmarken loesen eine Suche aus, und nur wenn der Satz ein
  // einzelnes Produkt nennt. Eine Aufzaehlung ist eine Mahlzeit.
  // Ein Termin mit "Müller" ist kein Produkt von Müller: mit Terminwörtern im
  // Satz kommt der Kalenderzweig weiter unten zum Zug.
  // "Die Kinder hatten Nudeln" meint keine Schokolade.
  if (MARKEN.some((m) => enthaeltMarke(text, m)
    // Müller ist auch ein Nachname. "Rechnung an Müller geschickt" suchte ein Joghurt.
    && !(m === "mueller" && !/\b(gegessen|getrunken|esse|trinke|hatte|\w*(joghurt|milch|reis|pudding|froop)|kcal|kalorien|protein|naehrwerte)\b/.test(text))
    && !(m === "kinder" && /\b(die|meine|unsere|den|meinen|unseren|der) kinder\b/.test(text))) && !istAufzaehlung(text)
    && !/\b(termin\w*|kunde|kundin|verschieb\w*|verleg\w*|absag\w*|kalender|meeting|call|schreib\w*|geschrieben|anruf\w*|anrufen|telefon\w*|mail\w*|angebot\w*|gesprochen|besprech\w*|treffen|getroffen)\b/.test(text)) {
    const gramm = extractGramm(text);
    // Der Haendlername gehoert nicht in den Suchbegriff: "Skyr von Lidl"
    // findet weniger als "Skyr".
    let suche = nachricht.replace(/\b\d+\s*(g|gramm|ml)\b/gi, "");
    for (const h of HAENDLER) suche = suche.replace(new RegExp(`\\bvon\\s+${h}\\b|\\b${h}\\b`, "gi"), "");
    const antwort = await actions.produktNachschlagen({
      suche: suche.replace(/\s+/g, " ").trim(),
      gramm: gramm ?? undefined,
      erfassen: pattern("gegessen", "esse", "hatte", "getrunken", "eintragen").test(text),
    });
    return { text: antwort, ausgeführt, source: "offline" };
  }

  // "Was hab ich diese Woche trainiert": die eingetragenen Trainings und nicht
  // der Kalender, der bei diesem Nutzer fast nur Kundentermine trägt.
  // "Erstell mir ein Training für heute, guck, was ich zuletzt gemacht habe"
  // bestellt eine Einheit und fragt nicht nach dem Verlauf.
  const bestellt = /\b(erstell|bau|stell|mach|plan)\w*\b/.test(text) && Boolean(trainingHeuteAus(text));
  if (!bestellt && actions.trainingsverlaufAbrufen && /\b(was|welche\w*|wie oft|wie viel\w*|wann)\b.{0,30}\b(trainiert|trainings?|einheiten|sport gemacht)\b/.test(text)
    && /\b(woche|letzten|letzte|tagen|monat)\b/.test(text) && !/\b(morgen|naechste\w*|plan)\b/.test(text)) {
    const tage = /\bmonat\b/.test(text) ? 30 : Number(/\b(\d{1,2}) tage/.exec(text)?.[1]) || 7;
    return { text: await actions.trainingsverlaufAbrufen({ tage }), ausgeführt: [], source: "offline" };
  }

  if (actions.trainingZeit && /^wann (ist|habe? ich|trainiere ich)\b.*\btrain\w*/.test(text) && !/\b(zuletzt|letzte\w*)\b/.test(text)) {
    return { text: await actions.trainingZeit({ tag: tagAusText(nachricht, heuteIsoLokal(), istNacht())?.tag }), ausgeführt: [], source: "offline" };
  }
  if (!bestellt && actions.trainingsverlaufAbrufen && (/\b(wann|was|wie lange)\b.*\b(zuletzt|letzte\w*)\b.*\btrain\w*/.test(text) || /^(hab|habe) ich\b.*\btrainiert\b/.test(text))) {
    return { text: await actions.trainingsverlaufAbrufen({ tage: /\bheute\b/.test(text) ? 1 : 14 }), ausgeführt: [], source: "offline" };
  }

  // "Wie lief meine Woche", "Wochenrückblick", "Zwischenstand". Vor dem
  // Bericht, denn der kennt nur Zahlen und keine Tipps.
  if (actions.wochenrueckblick && (/\b(wochenrueckblick|wochenbilanz|zwischenstand|wochenabschluss)\b/.test(text)
    || /\bwie\b.{0,20}\b(lief|war|laeuft)\b.{0,20}\b(meine|die|diese)\s+woche\b/.test(text))) {
    return { text: await actions.wochenrueckblick(), ausgeführt: [], source: "offline" };
  }

  // Frühere Tage und der Wochenschnitt. "Was hab ich gestern gegessen" traf
  // vorher die Frage nach dem eigenen Tag und bekam die Zahlen von heute.
  if (actions.essensverlaufAbrufen) {
    const verlauf = essensverlaufAus(text);
    if (verlauf) return { text: await actions.essensverlaufAbrufen(verlauf), ausgeführt: [], source: "offline" };
  }

  // "Mach mir einen Plan aus meinem Kühlschrank": der Vorrat entscheidet, nicht
  // der Rezeptplan. Gebaut von `vorratsplanBauen`, nach festen Regeln.
  const vorratAuftrag = actions.vorratsplanErstellen ? vorratsplanAuftrag(nachricht) : null;
  if (vorratAuftrag) return { text: await actions.vorratsplanErstellen!(vorratAuftrag), ausgeführt: [], source: "offline" };

  // "Was esse ich morgen laut Plan" und "was soll ich heute essen" lesen den
  // Essensplan. "Was hab ich heute gegessen" ist eine Frage nach dem Tag und
  // landet hier nicht: verlangt wird "soll", "laut Plan" oder das Wort selbst.
  const essenTag = (/\bessensplan\b/.test(text) || /\blaut plan\b/.test(text) && /\b(esse|essen|koche|kochen)\b/.test(text)
    || /\b(was|welches)\b.*\b(soll|sollte)\b.*\b(essen|kochen)\b/.test(text)
    || /^was (steht|gibt es|ist)\b.*\b(essen|mittag\w*|abend\w*|fruehstueck|snack)\b.*\b(im|auf dem|laut) plan\b/.test(text))
    ? (/\buebermorgen\b/.test(text) ? 2 : /\bmorgen\b/.test(text) ? 1 : 0)
    : null;
  if (essenTag !== null && actions.essensplanAbrufen) {
    const plan = await actions.essensplanAbrufen({ inTagen: essenTag });
    // "Was soll ich heute Abend essen" fragt nach einer Mahlzeit und nicht
    // nach dem ganzen Tag. Dann bleibt die Kopfzeile und genau diese Zeile.
    return { text: mahlzeitAusPlan(plan, nachricht), ausgeführt, source: "offline" };
  }

  // Eine Einheit für heute bestellen: "heute trainiere ich Push, 60 Minuten",
  // "stell mir ein Beintraining zusammen". Vor der Frage nach dem Plan und vor
  // dem Eintragen, denn "Training" steht in allen dreien.
  // "Neue Übungen" nach einer Einheit für heute, auch als Knopf unter der
  // Antwort. Kurz oder mit heute, sonst ist es eine Frage zum Wochenplan.
  const neuWunsch = /\b(neue|andere)\s+uebungen\b/.test(text) && (text.split(/\s+/).length <= 6 || /\bheute\b/.test(text));
  // Eine diktierte Einheit geht vor den Partien: wer seine Übungen nennt,
  // will diese und keine gerechnete.
  const diktat = eigeneEinheitAus(nachricht);
  if (diktat && actions.trainingHeute) {
    const antwort = await actions.trainingHeute(diktat);
    const ok = !antwort.startsWith(NICHT_GESPEICHERT);
    return { text: antwort, ausgeführt: ok ? [...ausgeführt, "Training für heute bereit"] : ausgeführt, source: "offline" };
  }
  const heute = neuWunsch ? { ...(trainingHeuteAus(text) ?? { gruppen: [] }), neu: true } : trainingHeuteAus(text);
  if (heute && actions.trainingHeute) {
    const antwort = await actions.trainingHeute(heute);
    const ok = !antwort.startsWith(NICHT_GESPEICHERT);
    return { text: antwort, ausgeführt: ok ? [...ausgeführt, "Training für heute bereit"] : ausgeführt, source: "offline" };
  }

  // "Zeig mir Übungen an der Multipresse", "welche Übung ersetzt Bankdrücken".
  // Die Datenbank kennt Gerät, Muskel und Bewegung, dafür braucht es kein Modell.
  if (actions.uebungenSuchen) {
    const ersatz = /\b(ersetz\w*|alternative\w*|statt|anstatt|anstelle)\b/.test(text) && /\buebung\w*\b|\bbesetzt\b/.test(text);
    const liste = /\buebungen\b/.test(text) && /\b(zeig\w*|welche|liste|gibt es|gibts|gibt's|alle)\b/.test(text);
    if (ersatz || liste) {
      const roh = nachricht.replace(/[?!.]/g, " ");
      const ersatzName = ersatz
        ? (/(?:ersetzt|ersetze|ersetzen|alternative zu|statt|anstatt|anstelle von)\s+(?:die\s+|den\s+|das\s+)?([A-Za-zÄÖÜäöüß -]+?)(?:\s+wenn|\s+weil|,|$)/i.exec(roh)?.[1] ?? "")
        : "";
      const suche = liste
        ? text.replace(/[?!.,']/g, " ").replace(/\b(zeig|zeige|mir|welche|liste|gibt|gibts|es|alle|uebungen|an|am|der|die|das|den|dem|mit|fuer|ich|kann|machen|eine|einer|bitte|von|im|in|fuer den)\b/g, " ").replace(/\s+/g, " ").trim()
        : "";
      const antwort = await actions.uebungenSuchen({ suche: suche || undefined, ersatzFuer: ersatzName.trim() || undefined });
      return { text: antwort, ausgeführt, source: "offline" };
    }
  }

  // "Was soll ich morgen trainieren" ist eine Frage nach dem Plan, nicht nach
  // der Tagesform. Für heute nur, wenn weder Schlaf noch Stress im Satz steht,
  // sonst gehört sie zur Anpassung darunter.
  const stelle = /\b(trainier\w*|training|gym|workout|(beine|push|pull|oberkoerper|kniebeuge\w*) machen)\b/.test(text) && /\?|\b(was|kann|soll|darf|wie|welche\w*)\b/.test(text) ? beschwerdeAus(text) : null;
  if (stelle) {
    await actions.merken({ text: `Beschwerden: ${nachricht.trim()}`, art: "fakt", wichtigkeit: 5 });
    const oben = /^(schulter|nacken|ellbogen|ellenbogen|handgelenk|brust)/i.test(stelle);
    const ruecken = /^(rücken|leiste)/i.test(stelle);
    return {
      text: ruecken ? `Heute ohne schwere Last auf dem Rücken. Gut gehen Brustpresse, Beinstrecker, Beinbeuger und Spazieren, Kreuzheben und Kniebeugen lässt du weg. Hör auf, wenn es weh tut. Wird es in ein paar Tagen nicht besser, geh zum Arzt.`
        : `Heute ohne ${stelle}. Nimm ${oben ? "Beine und Bauch" : "Rücken, Brust und Arme"}, sag dazu: ich trainiere heute ${oben ? "Beine" : "Oberkörper"}. Hör auf, wenn es weh tut. Wird es in ein paar Tagen nicht besser, geh zum Arzt.`,
      ausgeführt: ["Beschwerde gemerkt"], source: "offline",
    };
  }

  const tagesform = pattern("geschlafen", "nacht", "stress", "gestresst", "platt", "kaputt", "muede", "erschoepft", "voller tag").test(text);
  const trainingTag = /\bnur\b.*\d ?(min|minuten)\b/.test(text) ? null : /\b(was|welches|welche)\b.*\b(trainier\w*|training|einheit|uebungen)\b/.test(text)
    ? (/\bmorgen\b/.test(text) ? 1 : /\buebermorgen\b/.test(text) ? 2 : (/\bheute\b/.test(text) && !tagesform) ? 0 : null)
    : null;
  if (trainingTag !== null) {
    return { text: await actions.trainingsplanAbrufen({ inTagen: trainingTag }), ausgeführt, source: "offline" };
  }

  const knapp = /\bnur\b.*?\b(\d{2})\s*(?:min|minuten)\b/.exec(text);
  if (knapp && actions.trainingHeute && /\b(training|trainieren|gym|workout)\b/.test(text) && !/\b(trainiert|gemacht|geschafft|war)\b/.test(text)) {
    const antwort = await actions.trainingHeute({ gruppen: ["beine", "brust", "ruecken"], minuten: Math.max(20, Number(knapp[1])) });
    return { text: antwort, ausgeführt: antwort.startsWith(NICHT_GESPEICHERT) ? ausgeführt : ["Training für heute bereit"], source: "offline" };
  }

  // Die Frage, wie trainiert werden soll, vor allem, was ein Training
  // einträgt. "Ich hatte eine kurze Nacht, soll ich heute trainieren" enthält
  // "hatte" und landete sonst beim Erfassen einer Mahlzeit. Aussagen über
  // Schlaf und Stress werden als Ja oder Nein weitergegeben, nicht als Zahl:
  // "schlecht geschlafen" ist keine 3 von 10.
  if (/\b(fieber|krank|erkaeltet|erkaeltung|grippe|infekt|durchfall|erbrochen|uebel|halsschmerzen)\b/.test(text)
    && /\b(trainier\w*|training|gym|workout|sport|laufen|joggen)\b/.test(text)) {
    return {
      text: "Nein. Mit Fieber, Infekt oder akutem Unwohlsein trainierst du nicht. Pause, bis du fieberfrei und mindestens einen Tag beschwerdefrei bist, viel trinken und schlafen. " +
        "Bei hohem Fieber, Atemnot, Brustschmerz oder wenn es nicht besser wird, geh zum Arzt. Ich habe nichts eingetragen.",
      ausgeführt,
      source: "offline",
    };
  }
  if (pattern("soll ich (heute |trotzdem |noch )*(\\w+ )?(trainieren|ins gym|zum training|training machen)", "training anpassen",
    "trainingsplan anpassen", "leichter trainieren", "angepasstes training", "alternativ\\w* training",
    "wie (soll|sollte) ich heute trainieren", "kann ich heute trainieren").test(text)
    || (pattern("geschlafen", "gestresst", "stress", "voller tag", "vollen tag", "kaum zeit").test(text)
      && pattern("training", "trainieren", "gym", "workout", "einheit", "krafttraining").test(text))) {
    // "nur 5 Stunden geschlafen" ist eine Zahl und gilt unter sechs als
    // schlechter Schlaf, wie in `trainingsanpassung.ts`. Im Live-Test kam
    // darauf "weder Schlaf noch Stress sprechen dagegen".
    const stunden = /(\d+(?:[.,]\d)?)\s*(?:stunden|std|h)\s*(?:\w+\s+){0,2}geschlafen/.exec(text);
    const kurz = stunden ? Number(stunden[1]!.replace(",", ".")) < 6 : false;
    const antwort = await actions.trainingAnpassen({
      schlechtGeschlafen: kurz || pattern("(schlecht|kaum|wenig|mies|nicht gut|kurz) geschlafen", "kurze nacht", "schlechte nacht").test(text),
      gestresst: pattern("gestresst", "viel stress", "stressig", "unter druck", "platt", "kaputt", "erschoepft", "ausgelaugt").test(text),
    });
    return { text: antwort, ausgeführt, source: "offline" };
  }

  // Woche vor Tag, weil "plan meine Woche" sonst am Wort "plan" hängen bleibt.
  if (pattern("wochenplan", "woche planen", "plan(e)? (mir )?(meine|die) woche", "was muss ich diese woche",
    "aufgaben (fur|fuer) (die|diese) woche").test(text)) {
    return { text: await actions.wochenplanErstellen(), ausgeführt, source: "offline" };
  }

  // Die Frage nach dem Tag mit Aufgaben. Vor dem Kalender Zweig, denn dort
  // steht "tagesplan" auch, und die Antwort dort kennt nur Termine, keine
  // Aufgaben. Wer fragt, was er heute machen muss, meint seine Liste.
  if (pattern("was muss ich heute", "was habe? ich heute zu (tun|erledigen)", "tagesplan",
    "plan(e)? (mir )?(meinen|den) tag", "sinnvolle reihenfolge", "to ?dos? (fur|fuer) heute",
    "was soll ich (wann|heute|jetzt) (alles )?(machen|tun|erledigen)", "so viel vor (mir|heute)").test(text)) {
    return { text: await actions.tagesplanErstellen(), ausgeführt: [...ausgeführt, "Tag sortiert"], source: "offline" };
  }

  // "Verschieb die Steuer auf morgen": eine Aufgabe, wenn eine so heißt. Sonst
  // geht der Satz weiter an den Kalender.
  const schieben = /\b(?:verschieb|schieb|verleg)\w*\s+(?:bitte\s+|mal\s+)?(?:(?:die|meine)\s+aufgabe\s+)?(?:(?:die|den|das|meine[n]?)\s+)?(.+?)\s+auf\s+(.+?)[.!]*$/i.exec(nachricht);
  if (schieben && actions.aufgabeVerschieben && !/\b(termin\w*|training\w*|gym|einheit|kalender|gespraech|chat|uhr)\b/.test(text)) {
    const ziel = tagAusText(schieben[2]!, heuteIsoLokal(), istNacht())?.tag;
    if (ziel) {
      const antwort = await actions.aufgabeVerschieben({ text: schieben[1]!, tag: ziel });
      if (!antwort.startsWith("Die Aufgabe finde ich nicht")) return { text: antwort, ausgeführt: antwort.startsWith(NICHT_GESPEICHERT) ? [] : ["Aufgabe verschoben"], source: "offline" };
    }
  }

  // Erinnerungen vor allem, was einträgt. "Erinnere mich um 8 an das
  // Training" ist kein Training, und "an meine Tabletten" keine Aufgabe.
  const erinnerung = erinnerungAus(nachricht);
  // "Erinnere mich später an die Tablette": ohne Uhrzeit wird nichts geraten, sondern gefragt.
  if (!erinnerung && /\berinner\w* mich\b/.test(text) && !/\b(was|wie|wann|warum|woran)\b.*\?/.test(text)) {
    return { text: "Wann soll ich dich erinnern? Nenn eine Uhrzeit, zum Beispiel 'heute um 20 Uhr' oder 'jeden Tag um 8'. Angelegt habe ich noch nichts.", ausgeführt, source: "offline", unverstanden: true };
  }
  if (erinnerung) {
    const antwort = await actions.erinnerungAnlegen(erinnerung);
    const ok = antwort.startsWith("Erinnerung angelegt");
    return { text: antwort, ausgeführt: ok ? ["Erinnerung angelegt"] : [], source: "offline" };
  }

  // Ein geänderter Mindeststandard. Braucht das Wort Standard, damit "dreimal
  // die Woche Volleyball" keinen Standard umschreibt.
  const standardAntwort = await actions.standardAusSatz(nachricht);
  if (standardAntwort) {
    return { text: standardAntwort, ausgeführt: ["Mindeststandard geändert"], source: "offline" };
  }

  // Ein Termin im echten Kalender, vor der dauerhaften Planänderung und vor
  // dem Eintragen. "Ich schaff's morgen nicht ins Training" ist weder ein
  // neuer Wochenplan noch ein Training von heute.
  // "Training fällt heute aus, dafür morgen um 17 Uhr" ist ein Verschieben.
  const ersatzTermin = /\btraining\b.*\b(?:faellt|fällt)\b.*?\b(?:dafuer|dafür|stattdessen|lieber)\s+(.+)$/i.exec(nachricht)?.[1];
  const auftrag = kalenderAuftragAus(ersatzTermin ? `Verschieb das Training auf ${ersatzTermin}` : nachricht);
  if (auftrag) {
    // Der Satz kommt vom Nutzer selbst: ein Eintrag daraus ist erbeten.
    const antwort = await actions.kalenderTermin(auftrag.aktion === "eintragen" ? { ...auftrag, erbeten: true } : auftrag);
    const nichts = antwort.startsWith(NICHT_GESPEICHERT) || auftrag.aktion === "vorschlagen";
    return { text: antwort, ausgeführt: nichts ? [] : ["Kalender geändert"], source: "offline" };
  }

  if (/\b(trag\w*|leg\w*|notier\w*)\b.*termin\b/.test(text) && !/\?/.test(text)) {
    return { text: "Um wie viel Uhr? Sag es mir in einem Satz, zum Beispiel: trag morgen um 15 Uhr einen Termin mit Lisa ein. Eingetragen habe ich noch nichts.", ausgeführt, source: "offline" };
  }

  // Eine dauerhafte Änderung der Trainingstage vor dem Eintragen eines
  // Trainings. "Volleyball ist jetzt donnerstags statt dienstags" ist kein
  // Training von heute, und ohne diesen Zweig blieb der alte Plan stehen.
  const planAenderung = planAenderungAus(nachricht);
  if (planAenderung) {
    const antwort = await actions.trainingsplanAendern(planAenderung);
    return { text: antwort, ausgeführt: antwort.startsWith(NICHT_GESPEICHERT) ? [] : ["Trainingsplan geändert"], source: "offline" };
  }

  // Training vor der Mahlzeit. "Nach dem Training hatte ich einen Shake"
  // enthaelt "hatte" und landete sonst nur auf dem Erfassen, das Training fiel
  // weg. Ohne erkannte Dauer greift der Zweig nicht und der Satz laeuft
  // weiter, statt eine geratene Stunde einzutragen.
  if (/^(bin |ich bin )?(jetzt )?fertig mit (dem |meinem )?(training|workout|gym|sport)\b|^(training|workout|gym|sport) (ist |jetzt )?(fertig|vorbei|beendet|geschafft|durch)\b|^(bin )?mit (dem |meinem )?(training|workout) (fertig|durch)\b/.test(text) && dauerAus(text) === null) {
    return { text: "Stark. Wie lange hat es gedauert? Dann trage ich es ein.", ausgeführt, source: "offline" };
  }
  if (/^(heute |ich mach(e)? heute |heute mach(e)? ich )(ist |mal |einen |eine |lieber |einfach )*(pause|ruhetag|rest ?day|trainingsfrei|kein training)( heute)?[.! ]*$/.test(text)) {
    return { text: "Gut. Ein Ruhetag gehört zum Plan. Protein und Schlaf wie immer, dazu ein Spaziergang.", ausgeführt, source: "offline" };
  }
  const training = trainingAus(text);
  if (training) {
    const antwort = await actions.trainingEintragen(training);
    return { text: antwort, ausgeführt: antwort.startsWith(NICHT_GESPEICHERT) ? [] : ["Training eingetragen"], source: "offline" };
  }

  const mittag = mittagscheckAus(text);
  if (mittag) {
    const antwort = await actions.mittagscheckSpeichern(mittag);
    return { text: antwort, ausgeführt: ["Mittags Check-in gespeichert"], source: "offline" };
  }

  const zeit = zeitAus(text);
  if (zeit) {
    const antwort = await actions.zeitEintragen(zeit);
    return { text: antwort, ausgeführt: ["Zeit gebucht"], source: "offline" };
  }

  // Gekauftes vor den Aufgaben. "Milch gekauft, erledigt" meint die
  // Einkaufsliste und nicht eine Aufgabe namens Milch.
  const abhaken = listeAbhakenAus(nachricht);
  // "Ich hab mir einen Döner gekauft" erzählt vom Essen und nicht von der Einkaufsliste.
  if (abhaken?.stand === "gekauft" && /\b(mir|einen|eine|ein|nen|ne)\b/.test(text) && parseMealOffline(nachricht).entries.length > 0) {
    return { text: "Hast du es schon gegessen? Dann sag mir, was und wie viel, und ich trage es ein.", ausgeführt, source: "offline" };
  }
  if (abhaken) {
    const antworten: string[] = [];
    let gefunden = 0;
    for (const posten of abhaken.posten) {
      const a = await actions.einkaufslisteAbhaken({ posten, stand: abhaken.stand });
      if (!/steht nicht auf der Liste|keine Einkaufsliste/.test(a)) gefunden++;
      antworten.push(a);
    }
    return { text: antworten.join("\n"), ausgeführt: gefunden ? ["Einkaufsliste aktualisiert"] : [], source: "offline" };
  }

  // Abhaken vor dem Anlegen. "Angebot geschrieben, erledigt" enthaelt beides,
  // und wer abhaken will, bekam sonst dieselbe Aufgabe ein zweites Mal.
  // "Hab die Steuer gemacht", "Rechnung bezahlt": ein Haken, wenn kein Essen und kein Training gemeint ist.
  if (/\b\d[\d.]*\s*schritte\b/.test(text) && /\b(hab|habe|heute|gemacht|gelaufen|gegangen)\b/.test(text) && !/\?/.test(text)) {
    return { text: "Stark. Schritte kommen aus Apple Health, von Hand trage ich sie nicht ein.", ausgeführt, source: "offline" };
  }
  const getanSatz = (/\b(hab|habe)\b.*\b(gemacht|bezahlt|geschrieben|geschickt|abgeschickt|gebucht|angerufen|abgeholt|abgegeben|geputzt|aufgeraeumt|ueberwiesen|gekuendigt|weggebracht)\b/.test(text) || /\bbin ich fertig\b/.test(text))
    && !/\b(\w*training|push|pull|oberkoerper|unterkoerper|ganzkoerper|einheit|sport|gym|hiit|cardio|kniebeug\w*|bankdr\w*|klimmz\w*|saetze|sitze|\d+ ?x ?\d+|hausaufgabe\w*)\b/.test(text) && parseMealOffline(text).entries.length === 0;
  if (getanSatz || pattern("erledigt", "abhaken", "hake ab", "fertig mit", "hab ich gemacht", "ist durch").test(text)) {
    // Eine Verneinung hakt nichts ab: "Die Steuer ist noch nicht erledigt"
    // schloss vorher die Steuer, bei Todoist gleich dort. Gelesen wird je
    // Satzteil, und nur ein Teil ohne Verneinung zählt.
    const teile = nachricht.split(/,|;|\baber\b|\bund\b/i).map((t) => t.trim()).filter(Boolean);
    const verneint = (t: string) => /\b(nicht|kein|keine|keinen|nie|noch offen|noch nix|nichts)\b/.test(foldUmlauts(t.toLowerCase()));
    const gesagt = (t: string) => pattern("erledigt", "abhaken", "hake ab", "fertig mit", "hab ich gemacht", "ist durch").test(foldUmlauts(t.toLowerCase()));
    const positiv = teile.filter((t) => gesagt(t) && !verneint(t));
    if (positiv.length === 0 && verneint(nachricht)) {
      return { text: "Alles klar, die Aufgabe bleibt offen. Ich habe nichts abgehakt.", ausgeführt, source: "offline" };
    }
    // Der Name steht oft neben dem Wort: "Hab die Rechnung bezahlt, erledigt"
    // und "Steuer und Zahnarzt sind erledigt". Je Namen wird einzeln abgehakt,
    // verneinte Teile bleiben offen.
    const marker = /\b(erledigt|abhaken|hake ab|fertig mit|hab ich gemacht|ist durch|sind|ist)\b/gi;
    const namen = teile.filter((t) => !verneint(t))
      .map((t) => t.replace(marker, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
    const antworten: string[] = [];
    let gefundenAlle = false;
    // Ein einzelner Name bleibt, wie gesagt ("Rechnung ist erledigt"), erst mehrere werden einzeln abgehakt.
    const einzeln = teile.filter((t) => !verneint(t)).join(" ");
    for (const name of namen.length > 1 ? namen : [einzeln || (positiv.length ? positiv.join(" ") : nachricht)]) {
      const a = await actions.aufgabeAbhaken({ text: name });
      // Wer nur erzählt, dass er Oma angerufen hat, will nicht nach dem Wortlaut gefragt werden.
      const erzaehlt = a.startsWith("Die Aufgabe finde ich nicht") && !gesagt(name) && !pattern("erledigt", "abhaken", "hake ab").test(text);
      antworten.push(erzaehlt ? "Gut. Eine Aufgabe dazu steht nicht auf deiner Liste." : a);
      if (!a.startsWith("Die Aufgabe finde ich nicht")) gefundenAlle = true;
    }
    return { text: antworten.join("\n"), ausgeführt: gefundenAlle ? ["Aufgabe abgehakt"] : [], source: "offline" };
  }

  const dazu = postenFuerListe(nachricht);
  if (dazu.length > 0) {
    const antwort = await actions.einkaufslisteErgaenzen({ posten: dazu });
    return { text: antwort, ausgeführt: ["Einkaufsliste ergänzt"], source: "offline" };
  }

  if (pattern("einkaufsliste", "einkaufszettel", "was muss ich kaufen", "steht auf der liste").test(text)
    && !pattern("erstell", "mach mir", "brauche eine", "plane").test(text)) {
    return { text: await actions.einkaufslisteAbrufen(), ausgeführt, source: "offline" };
  }

  if (pattern("was weisst du", "was weiss du", "was hast du dir gemerkt", "erinnerst du dich",
    "was kennst du", "was steht in deinem gedaechtnis").test(text)) {
    return { text: await actions.gedaechtnisDurchsuchen(nachricht), ausgeführt, source: "offline" };
  }

  // Die Suche in frueheren Gespraechen braucht einen Suchbegriff. Ohne
  // Gegenstand waere jede Frage nach der Vergangenheit eine Volltextsuche
  // ueber alles, und die liefert alles und damit nichts.
  const frueher = /\b(worueber|ueber was|was haben wir)\b.*\b(gesprochen|geredet|besprochen)\b/.exec(text)
    ?? /\b(gesprochen|geredet|besprochen)\b/.exec(pattern("letztes mal", "damals", "neulich", "letzte woche").test(text) ? text : "");
  if (frueher) {
    return { text: await actions.gespraecheDurchsuchen({ suche: nachricht }), ausgeführt, source: "offline" };
  }

  // Ein Satz über Scham, Kontrollverlust oder Schuld ist kein Eintrag, auch
  // wenn das Wort Essen darin steht. "Ich habe beim Essen die Kontrolle
  // verloren" hat im Betrieb eine Mahlzeit angelegt. Ohne KI gibt es darauf
  // keine gute Antwort, also eine ehrliche, und es wird nichts geschrieben.
  if (belastet(text)) {
    return {
      text:
        "Danke, dass du mir das sagst. Darauf will ich richtig eingehen, und das geht nur mit der KI, " +
        "die gerade nicht antwortet. Eingetragen habe ich nichts. " +
        "Wenn es dir gerade sehr schlecht geht, ruf die Telefonseelsorge an: 0800 111 0 111, kostenlos und rund um die Uhr.",
      ausgeführt,
      source: "offline",
    };
  }

  // Schmerzen beim Training. Ohne Modell lässt sich nicht beurteilen, was
  // los ist, aber merken lässt es sich, und der Plan kann die Stelle schonen.
  if (/\bbrustschmerz\w*|\bschmerz\w* (in|an) der brust\b|\bbrust tut (\w+ )?weh\b|\batemnot\b/.test(text) && !/\b(kein\w*|nicht)\b/.test(text) || /\b(krieg|bekomm)\w* (kaum|keine|schlecht) luft\b/.test(text)) {
    return { text: "Damit gehst du bitte zum Arzt, heute noch. Kommt Atemnot, Druck oder Schwindel dazu, ruf die 112. Trainiert wird bis dahin nicht.", ausgeführt, source: "offline" };
  }
  if (/\btut (\w+ )?nicht mehr weh\b|\bkeine \w*schmerzen mehr\b/.test(text)) {
    await actions.merken({ text: `Beschwerde vorbei: ${nachricht.trim()}`, art: "fakt", wichtigkeit: 4 });
    return { text: "Schön, dass es weg ist. Steig langsam wieder ein und hör auf, wenn es zurückkommt.", ausgeführt: ["Gemerkt"], source: "offline" };
  }
  const beschwerde = beschwerdeAus(text);
  if (beschwerde) {
    await actions.merken({ text: `Beschwerden: ${nachricht.trim()}`, art: "fakt", wichtigkeit: 5 });
    return {
      text: `Notiert, mit höchster Wichtigkeit: ${beschwerde}. Unter Training, Anpassen kannst du die Stelle als Beschwerde angeben, ` +
        "dann fallen Übungen weg, die sie stark belasten. Lass weg, was weh tut. Bleibt der Schmerz, gehört er zu Arzt oder Physiotherapie.",
      ausgeführt: ["Beschwerde gemerkt"],
      source: "offline",
    };
  }

  // "Hätte ich mal keine Pizza gegessen": Reue, kein Vorhaben. "Guten Appetit" war hier die falsche Antwort.
  if (/^(ach |boah |mist |oh )?haett\w* ich\b.*\b(kein\w*|nicht|weniger)\b/.test(text)) {
    return { text: "Eine Mahlzeit entscheidet nichts, die Woche zählt. Nimm die nächste wieder normal, ohne etwas auszugleichen. Hast du sie noch nicht eingetragen, sag mir, was es war.", ausgeführt, source: "offline" };
  }
  // "Ich sollte weniger Zucker essen": ein Vorsatz, bei dem es nichts zu essen gibt.
  if (/\b(sollte|muss|will|moechte)\b.*\b(weniger|gesuender|besser)\b.*\bessen\b/.test(text) && !/\?/.test(text) && !/\d/.test(text)) {
    return { text: "Guter Vorsatz. Fang mit einer einzigen Sache an, die du täglich machst, und trag heute alles ein. Dann siehst du, wo es herkommt.", ausgeführt, source: "offline" };
  }

  // "Ich esse gleich Lachs" ist noch kein Eintrag. Eine Antwort, die das
  // sagt, ist besser als die allgemeine Hilfe.
  if ((istAbsicht(text) || (istFrageOderVorhaben(text) && !/\?\s*$/.test(text) && !/^(kann|darf|soll|sollte|ist|sind|wie|was|welche|wann|wo|warum|wieso|wer|gib|zeig|nenn|sag)\b/.test(text) && /\b(esse|essen|gibt es|wuerde|haette|ueberlege|plan\w*|heisshunger|lust auf)\b/.test(text) && parseMealOffline(text).entries.length > 0))
    && /\b(gleich|nachher|spaeter|heute abend|gibt es|wuerde|haette|ueberlege|plan\w*|heisshunger|lust auf|esse)\b/.test(text) && /\b(esse|essen|gibt es|wuerde|haette|ueberlege|plan\w*|heisshunger|lust auf)\b/.test(text)) {
    return { text: "Guten Appetit. Sag mir danach, was und wie viel es war, dann trage ich es ein.", ausgeführt, source: "offline" };
  }

  // Eine Frage nach dem eigenen Tag und ein "nichts gegessen" enthalten das
  // Wort gegessen und trugen deshalb eine leere Mahlzeit ein.
  if (/\b(mein\w*) (kalorien|protein|eiweiss|tages)-?ziel\b/.test(text) && /^(was|wie|wo|welche\w*|zeig|sag)\b/.test(text) && !/\b(aender|stell|setz)\w*/.test(text)) {
    return { text: nurGefragt(await actions.tagesstandAbrufen(), text), ausgeführt, source: "offline" };
  }
  if (/\b(zu wenig|genug|nicht genug) gegessen\b/.test(text) && !/\d/.test(text)) {
    return { text: `Das zeigt dein Stand. ${nurGefragt(await actions.tagesstandAbrufen(), text)}`, ausgeführt, source: "offline" };
  }
  if ((/\?\s*$/.test(text) || /^(was|wie ?viel\w*|welche\w*|hab ich|habe ich)\b/.test(text)) && /\b(gegessen|getrunken)\b/.test(text)) {
    return { text: nurGefragt(await actions.tagesstandAbrufen(), text), ausgeführt, source: "offline" };
  }
  if (/\b(nichts|nix|noch nichts|gar nichts|noch nicht|nicht)\b(\s+\w+){0,2}\s+(gegessen|getrunken)\b/.test(text) && !/\b(ausser|sondern|statt)\b/.test(text) && !/\b(das|den|die|der) (\w+ )?(hab|habe) ich\b/.test(text)) {
    return { text: `Dann ist heute noch alles offen. ${await actions.tagesstandAbrufen()}`, ausgeführt, source: "offline" };
  }
  // "Ich esse kein Fleisch" gilt dauerhaft und gehört ins Gedächtnis, von dort liest es der Essensplan.
  // "Eier sind alle" trug ein Ei ein. Gemeint ist die Einkaufsliste.
  const alle = /^(?:die |der |das |unser\w* |mein\w* )?([a-zäöüß][a-zäöüß ,-]{1,60}?) (?:ist|sind) (?:jetzt |schon |fast )?(?:alle|leer|aufgebraucht|ausgegangen)[.! ]*$/i.exec(nachricht.trim());
  if (alle) {
    const posten = alle[1]!.split(/,| und /).map((w) => w.trim().replace(/^(die|der|das) /i, "")).filter(Boolean);
    if (posten.every((w) => findFood(w))) return { text: await actions.einkaufslisteErgaenzen({ posten }), ausgeführt: ["Einkaufsliste ergänzt"], source: "offline" };
  }
  if (/\b(brauche?|mach\w*|goenn\w*)\b.*\b(pause|auszeit|ruhetag)\b/.test(text) && !/\?|\b(minuten|satzpause)\b/.test(text)) {
    return { text: "Dann nimm sie dir. Ein Ruhetag kostet dich nichts. Eine Sache für heute: zehn Minuten raus an die Luft, ohne Handy.", ausgeführt, source: "offline" };
  }
  if (/\b(trainingsplan|plan)\b.*\b(machen|erstellen|bauen|schreiben)\b|\b(mach|erstell|bau|schreib)\w* (mir )?(\w+ )?trainingsplan\b/.test(text) && !/\b(ess\w*|ernaehrung\w*|tag|woche|einkauf\w*|morgen|heute)\b/.test(text)) {
    return { text: "Ja. Tipp im Menü auf Training und dann auf Plan erstellen. Ein paar Angaben zu Tagen, Geräten und Ziel, danach steht dein Plan für zwölf Wochen.", ausgeführt, source: "offline" };
  }
  // Eine Unverträglichkeit ist die wichtigste Angabe überhaupt, ohne KI blieb sie unverstanden.
  if (/^(ich )?(bin|hab|habe) .*\b(\w*intoleran\w*|\w*unvertraeglich\w*|\w*allergi\w*|zoeliakie|vegetarier\w*|vegetarisch|vegan\w*)\b|^(ich )?(lebe|ernaehre mich|esse) (\w+ )?(vegan|vegetarisch)\b/.test(text) && !/\?|\b(nicht|kein\w*|schwester|bruder|frau|mann|freund\w*|kind\w*)\b/.test(text)) {
    const antwort = await actions.merken({ text: nachricht.trim(), art: "fakt", wichtigkeit: 5, schlagworte: ["ernährung", "unverträglichkeit"] });
    return { text: `Notiert, mit höchster Wichtigkeit. Rezepte und Essensplan achten darauf. ${antwort}`, ausgeführt: ["Gemerkt"], source: "offline" };
  }
  if (/^(?:ich )?(esse|mag|trinke|vertrag\w*) (\w+ )?(kein\w*|nicht)\b|\bvertrag\w* ich nicht\b/.test(text) && !/\b(heute|gerade|jetzt|gleich|morgen|mehr|so viel)\b|\?/.test(text)) {
    const antwort = await actions.merken({ text: nachricht.trim(), art: "praeferenz", wichtigkeit: 4, schlagworte: [] });
    return { text: `Notiert. ${antwort}`, ausgeführt: ["Gemerkt"], source: "offline" };
  }
  // "Keine Pizza gegessen", "Kaffee nicht getrunken": nichts eintragen, aber sagen, dass es verstanden ist.
  if (/\b(kein|keine|keinen|keinem|keiner)\b/.test(text) && /\b(gegessen|getrunken|esse|trinke)\b/.test(text) && !/\bausser\b/.test(text)) {
    return { text: "Alles klar, das trage ich nicht ein.", ausgeführt, source: "offline" };
  }

  // Vor dem Erfassen: "ich hatte einen schlechten Tag" suchte sonst nach dem
  // Produkt "einen schlechten Tag".
  const befinden = parseMealOffline(nachricht).entries.length && /\b(gegessen|getrunken|hatte|esse|trinke|gehabt)\b/.test(text) ? null : befindenAntwort(text);
  if (befinden) {
    if (befinden.merken) await actions.checkinSpeichern({ notiz: nachricht });
    if (befinden.hunger) return { text: await actions.mahlzeitVorschlagen(), ausgeführt, source: "offline" };
    return { text: befinden.text, ausgeführt: befinden.merken ? ["Check-in gespeichert"] : ausgeführt, source: "offline" };
  }

  if (/\b(\d+|zwei|drei|vier) ?(mal|mahlzeiten)\b/.test(text) && /\bgegessen\b/.test(text) && parseMealOffline(nachricht).entries.length === 0) {
    return { text: "Was war es? Sag mir, was und wie viel, dann trage ich es ein.", ausgeführt, source: "offline" };
  }

  // Eindeutige Wörter reichen für den Versuch. "hatte" allein nicht, es steht
  // in jedem zweiten Satz, "ich hatte Stress" ist keine Mahlzeit. Mit einer
  // Menge davor ist es eine: "ich hatte ein Glas Cola". "esse" steckte
  // früher als Teilwort in "Essen" und "Interesse", jetzt zählt nur das Wort.
  const eindeutig = /\b(gegessen|esse|isst|gefruehstueckt|fruehstueck|mittag|mittagessen|abendessen|snack)\b/.test(text)
    || /\btrag\w*\b.*\bein\b/.test(text)
    // "Und dazu einen Kaffee mit 100 ml Hafermilch": kein Verb, aber eine
    // Menge mit Einheit an einem Lebensmittel aus der Tabelle, und keine Frage.
    || (!text.trim().endsWith("?") && parseMealOffline(nachricht).entries.some((e) => /\d/.test(e.quantity)));
  // Eine Dauer ohne Lebensmittel ist keine Mahlzeit. "Ich hatte heute ein
  // Coaching, 2 Stunden" stand sonst als Essen im Tag.
  const nurDauer = dauerAus(text) !== null && parseMealOffline(nachricht).entries.length === 0;
  const mitMenge = /\bhatte\b/.test(text) && !nurDauer
    && /\b(\d+|ein|eine|einen|zwei|drei|glas|tasse|becher|flasche|portion|stueck|scheibe|schuessel|teller|riegel|dose)\b/.test(text);
  // "Trag mein Gewicht ein: 84,2" ist keine Mahlzeit, auch wenn "trag ... ein" dasteht.
  const trageAnderes = /\btrag\w*\b/.test(text) && /\b(gewicht|kg|wiege|training|minuten|aufgabe|to ?do|todo|erinnerung|schlaf)\b/.test(text);
  const terminSatz = /\b(termin\w*|bescheid|treffe\w*|treffen|meeting\w*|besprechung|call|anruf\w*)\b/.test(text);
  if (!istAbsicht(text) && !istFrageOderVorhaben(text) && !trageAnderes && !terminSatz && (eindeutig || mitMenge)) {
    const antwort = await actions.mahlzeitErfassen(nachricht);
    // "Eingetragen" steht nur dabei, wenn die Tabelle etwas erkannt hat.
    // Sonst stand unter "daraus konnte ich keine Mahlzeit lesen" der Vermerk
    // "Mahlzeit eingetragen", und beides zusammen ist ein Widerspruch.
    if ((parseMealOffline(nachricht).entries.length > 0 || /^(Vorschlag|Eingetragen)/.test(antwort)) && !/Stand unverändert/.test(antwort) && !antwort.startsWith(NICHT_GESPEICHERT)) ausgeführt.push("Mahlzeit eingetragen");
    return { text: antwort, ausgeführt, source: "offline" };
  }

  // "Ich hab Krafttraining gemacht": eingetragen wird nur mit Dauer, aber nachfragen statt zu schweigen.
  if (/\b(hab|habe|war|bin)\b/.test(text) && !/\b(nicht|kein\w*)\b/.test(text) && !/\?/.test(text) && (/\b(\w*training|gym|hiit|cardio|krafttraining)\b/.test(text) && /\b(gemacht|trainiert|hinter mir)\b/.test(text) || /\b(trainiert|gelaufen|gejoggt|geschwommen|geradelt)\b/.test(text) && !/\bschritte\b/.test(text)) && dauerAus(text) === null) {
    return { text: "Stark. Wie lange hat es gedauert? Dann trage ich es ein.", ausgeführt, source: "offline" };
  }

  const gewicht = extractGewicht(text);
  if (gewicht !== null) {
    const antwort = await actions.gewichtEintragen(gewicht);
    return { text: antwort, ausgeführt: [`${String(gewicht).replace(".", ",")} kg eingetragen`], source: "offline" };
  }

  if (/\b(wie ?viel|was) (wieg|wog)\w* ich\b|\bmein (aktuelles )?gewicht\b.*\?|\bwie schwer bin ich\b/.test(text)) {
    return { text: await actions.verlaufAbrufen({}), ausgeführt, source: "offline" };
  }

  if (pattern("verlauf", "fortschritt", "abgenommen", "zugenommen", "tut sich nichts", "stagniere", "letzte wochen").test(text)) {
    return { text: await actions.verlaufAbrufen({}), ausgeführt, source: "offline" };
  }

  // Der Kalender liegt im Gerät. Dafür braucht es kein Modell, nur die Frage
  // nach der Zeit zu erkennen.
  if (pattern("was steht an", "was steht (heute|morgen)?( )?(noch|so|alles)( so| alles)? an", "was steht heute noch", "mein tag", "heute noch vor", "wie sieht (mein|der) tag").test(text)) {
    // Der Tag als Ganzes ist das Briefing: Termine, Aufgaben, Training, Essen.
    const gemeint = tagAusText(nachricht, heuteIsoLokal(), istNacht());
    return { text: await actions.briefingErstellen(gemeint ? { tag: gemeint.tag } : { tag: heuteIsoLokal() }), ausgeführt, source: "offline" };
  }
  if (pattern("wann habe ich", "wann muss ich", "zeit habe ich", "freie zeit", "wann trainiere",
    "wann soll ich essen", "tagesablauf").test(text)) {
    // Der Tag aus dem Satz, auch ein vergangener. Ohne ihn kam auf "was hatte
    // ich gestern" der heutige Tag zurück.
    const gemeint = tagAusText(nachricht, heuteIsoLokal(), istNacht());
    return { text: await actions.tagesablaufPlanen(gemeint ? { tag: gemeint.tag } : {}), ausgeführt, source: "offline" };
  }

  // Die Frage nach der Verbindung steht vor der Frage nach den Terminen.
  // "Wieso ist mein Kalender nicht mit dir verbunden" landete sonst auf der
  // Wochenübersicht, und der Nutzer bekam sieben Zeilen Termine auf eine
  // Ja-Nein-Frage. Eine Antwort, die an der Frage vorbeigeht, ist schlimmer
  // als keine: sie sieht aus wie eine.
  // Zwei Listen, beide müssen treffen. Das Wort "aktuell" allein wäre zu
  // breit, zusammen mit "Kalender" ist es eindeutig.
  if (pattern("verbunden", "verknüpft", "verknupft", "verbinden", "synchron", "sync", "zugriff",
    "aktualisiert", "aktuell", "veraltet", "falsch", "fehlen",
    "fehlt", "richtig drin", "eingelesen", "stimmt").test(text)
    && pattern("kalender", "termine", "google", "apple", "ical").test(text)) {
    return { text: await actions.kalenderAbrufen({ stand: true }), ausgeführt, source: "offline" };
  }

  if (pattern("kalender", "termine", "diese woche", "nächste woche", "naechste woche",
    "wie sieht (meine|die|diese|naechste) woche", "meine woche aus").test(text)) {
    const gemeint = /\bwoche\b/.test(text) ? null : tagAusText(nachricht, heuteIsoLokal());
    return { text: await actions.kalenderAbrufen(gemeint ? { tag: gemeint.tag } : {}), ausgeführt, source: "offline" };
  }

  // Aufgaben und Prioritäten. Auch das läuft ohne Modell, weil die
  // Reihenfolge aus Fristen und Zahlen kommt, nicht aus Sprachverständnis.
  // Der Schwall. Erkannt an den Worten und an der Länge: wer in einem Stück
  // mehr als sechzig Wörter schreibt, erzählt selten nur eine Sache.
  if (pattern("kopf schwirrt", "geht mir durch den kopf", "alles zu viel", "weiss nicht wo ich anfangen",
    "weiß nicht wo ich anfangen", "kopf frei", "chaos im kopf", "so viel gleichzeitig",
    "muss mal alles raus", "kopf leeren", "gedanken sortieren").test(text)
    || (!nachModellfehler && nachricht.split(/\s+/).filter(Boolean).length > 60)
    || (!nachModellfehler && nachricht.split(/\s+/).filter(Boolean).length > 30 && (nachricht.match(/,/g) ?? []).length >= 4)) {
    return { text: await actions.kopfLeeren({ text: nachricht }), ausgeführt: ["Kopf geleert"], source: "offline" };
  }

  // Fragen nach Schlaf, Stress, Körpersignalen und Regeneration lesen, was
  // gemessen ist. Im Betrieb legte "wie hab ich geschlafen" einen Check-in mit
  // der Frage als Notiz an, und "wie ist meine Erholung" landete beim Balance
  // Board unter Me Time. Nur als Frage: "hab schlecht geschlafen" bleibt ein
  // Check-in.
  const frageForm = /\?|^(wie|was|welche\w*|zeig\w*|sag mir|bin ich|hab ich|habe ich|ist mein\w*)\b/.test(text.trim());
  if (frageForm) {
    // Eng gefasst: "was hilft gegen Stress" ist eine Fachfrage und "was esse
    // ich heute Nacht" keine nach dem Schlaf.
    const fokus = /\b(regeneration|regeneriert|muskelkater|welche muskeln|muskel\w* (frisch|erholt|bereit))/.test(text) ? "regeneration"
      : /\b(geschlafen|mein schlaf|schlafwert|schlafphasen|tiefschlaf|rem ?schlaf|letzte nacht)\b/.test(text) ? "schlaf"
      : /\b(mein\w* stress|stress ?(level|wert)|stress laut|hrv|herzfrequenz\w*|ruhepuls|mein puls|sauerstoff|meine erholung|erholt|apple watch|laut (meiner )?uhr|whoop|oura|garmin)\b/.test(text) ? "koerper"
      : null;
    if (fokus) return { text: await actions.bereitschaftAbrufen({ fokus }), ausgeführt, source: "offline" };
  }

  if (pattern("balance", "ausgleich", "zu wenig zeit", "keine zeit für", "keine zeit fuer",
    "wie war meine woche", "wochenübersicht", "wochenubersicht", "me time", "\\berholung").test(text)) {
    return { text: await actions.balanceAbrufen({}), ausgeführt, source: "offline" };
  }

  // Vor dem Muster Zweig. "Kann ich heute hart trainieren" ist eine Frage nach
  // dem heutigen Zustand, "warum bin ich ständig müde" eine nach Wochen.
  if (pattern("tagesform", "bereitschaft", "wie belastbar", "kann ich heute (hart|schwer)",
    "bin ich heute (fit|bereit)", "soll ich heute (lieber |besser |mal )?(eine |einen )?(pause|ruhetag)", "wie fit bin ich", "schaffe ich heute ein training").test(text)) {
    return { text: await actions.bereitschaftAbrufen(), ausgeführt, source: "offline" };
  }

  if (pattern("wochenbericht", "monatsbericht", "wie lief (meine|der) (letzte )?(woche|monat)",
    "wie war (meine|die) letzte woche", "wie war (mein|der) letzte\\w* monat",
    "rückblick auf (die|den)", "ruckblick auf (die|den)", "bericht", "zusammenfassung der woche",
    "wie war mein monat").test(text)) {
    const monat = /monat/.test(text);
    return { text: await actions.berichtErstellen({ tage: monat ? 28 : 7 }), ausgeführt, source: "offline" };
  }

  if (pattern("belastung", "trainingslast", "zu viel trainiert", "übertreibe ich", "ubertreibe ich",
    "brauche ich eine pause", "trainiere ich genug", "zu wenig trainiert").test(text)) {
    return { text: await actions.belastungAbrufen(), ausgeführt, source: "offline" };
  }

  if (pattern("woran liegt", "warum bin ich (immer|ständig|staendig)", "muster", "zusammenhang",
    "hängt (das )?zusammen", "haengt (das )?zusammen", "seit wochen müde", "seit wochen mude").test(text)) {
    return { text: await actions.musterErkennen({}), ausgeführt, source: "offline" };
  }

  if (pattern("widerspruch", "halte ich mich", "diszipliniert genug", "passt das zusammen",
    "ehrlich gesagt", "sag mir die wahrheit", "was läuft schief", "was lauft schief").test(text)) {
    return { text: await actions.widerspruechePruefen(), ausgeführt, source: "offline" };
  }

  // "Setz Angebot schreiben auf Priorität 1" ändert nichts, wenn nur sortiert
  // wird, und "Tag sortiert" darunter wäre ein Scheinerfolg.
  if (/\b(setz\w*|mach\w*|stuf\w*|aender\w*)\b.*\b(priorit\w*|wichtiger|unwichtiger|dringend\w*)\b|\bpriorit\w*\s+(runter|hoch)\b/.test(text)
    && !/\b(was|welche\w*)\b/.test(text)) {
    return {
      text: "Die Priorität einer Aufgabe ändere ich ohne KI nicht. Ich habe nichts geändert. Die Einstufung steht an jeder Aufgabe unter Dein Tag, ein Tipp darauf schaltet sie weiter.",
      ausgeführt,
      source: "offline",
      unverstanden: true,
    };
  }

  if (pattern("was zuerst", "womit anfangen", "als naechstes", "als nächstes", "was jetzt", "priorit", "reihenfolge", "was mache ich (jetzt|zuerst)",
    "rest des tages", "schaffe ich heute", "was kann warten", "to do", "todo", "aufgabenliste").test(text)) {
    return { text: await actions.aufgabenPriorisieren(), ausgeführt: [...ausgeführt, "Tag sortiert"], source: "offline" };
  }

  // "Ich muss bis Freitag die Steuer machen" ist eine Aufgabe mit Frist. Die
  // Einstufung liest Frist und Dauer selbst aus dem Satz.
  if (/\bich muss\b.*\b(bis|am|morgen|uebermorgen|naechste woche|diese woche)\b/.test(text) && !/\?$/.test(text.trim())) {
    const auftrag = aufgabeMitFrist(nachricht);
    if (auftrag) {
      const antwort = await actions.aufgabeAnlegen(auftrag);
      return { text: antwort, ausgeführt: ["Aufgabe angelegt"], source: "offline" };
    }
  }

  // Das Wort "Aufgabe" allein legt nichts an: "Zu viele Aufgaben heute" und
  // "Verschieb die Aufgabe Steuer auf morgen" erzeugten vorher neue Einträge.
  // Eine Aufgabe ändern oder verschieben kann der Regelweg nicht, und das sagt
  // er, statt ein Duplikat anzulegen.
  const anlegenPraefix = /^\s*(eine? )?(neue )?aufgabe\s*[:,-]/.test(text) || /^\s*(neue aufgabe|leg( mir)? (eine? )?(neue )?aufgabe)\b/.test(text)
    || /^\s*(to ?do|todo)\s*[:,-]/.test(text) || /^\s*aufgabe (hinzufuegen|erstellen|anlegen)\b/.test(text);
  const aufgabeAendern = !anlegenPraefix && /\b(verschieb\w*|verleg\w*|schieb\w*|aender\w*|setz\w*|mach\w*|stuf\w*|streich\w*|umbenenn\w*|hoch|runter|wichtiger|unwichtiger|dringend\w*)\b/.test(text)
    && /\b(aufgabe\w*|priorit\w*)\b/.test(text);
  if (aufgabeAendern || /\b(zu viele?|wie viele?|welche|wie lang\w*)\b.*\baufgabe/.test(text)) {
    return {
      text: aufgabeAendern
        ? "Eine bestehende Aufgabe ändern oder verschieben kann ich ohne KI nicht. Ich habe nichts geändert. Verschieben geht auf Dein Tag über das Kalender-Zeichen an der Aufgabe."
        : "Dazu brauche ich die KI. Ich habe nichts eingetragen. Welche Aufgaben heute dran sind, siehst du unter Dein Tag.",
      ausgeführt,
      source: "offline",
      unverstanden: true,
    };
  }

  // "Ich muss Oma anrufen" braucht kein "noch", um eine Aufgabe zu sein.
  const mussTun = /^(?:ich muss (?!noch\b).*|(?!wann|was|wie|kann|soll).+ bis (?:heute|morgen|uebermorgen|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)\b.*)\b(anrufen|schreiben|kaufen|besorgen|abholen|bezahlen|putzen|buchen|schicken|abschicken|wegbringen|holen|waschen|aufraeumen|erledigen|abgeben|ueberweisen|kuendigen|reparieren|vorbereiten)[.!]*$/.test(text);
  const anlegen = mussTun || anlegenPraefix || /^\s*(eine? )?(neue )?aufgabe\s*[:,-]/.test(text) || /^\s*(neue aufgabe|leg( mir)? (eine? )?(neue )?aufgabe)\b/.test(text)
    || pattern("ich muss noch", "nicht vergessen zu", "steht noch an", "auf die liste", "erinnere mich daran").test(text)
    || /\bals aufgabe\b/.test(text);
  // "Ich muss noch 500 ml Wasser trinken" ist ein Vorsatz und kein Punkt auf der Liste.
  const vorsatz = /\bich muss\b.*\b(trinken|essen|trainieren|schlafen|abnehmen)\b/.test(text);
  if (vorsatz && !/\?/.test(text)) {
    return { text: /trinken/.test(text) ? "Gut. Sag mir, wenn du getrunken hast, dann trage ich es ein." : /essen/.test(text) ? "Mach das. Sag mir danach, was es war, dann trage ich es ein." : "Guter Vorsatz. Sag mir danach Bescheid.", ausgeführt, source: "offline" };
  }
  if (anlegen && !/\?\s*$/.test(text.trim())) {
    const inhalt = nachricht
      .replace(/^ich muss (?!noch\b)/i, "")
      .replace(/^.*?(ich muss noch|nicht vergessen zu|steht noch an|auf die liste|erinnere mich daran)\s*,?\s*/i, "")
      .replace(/^\s*(?:leg(?: mir)?\s+)?(?:eine?\s+)?(?:neue\s+)?aufgabe\s*(?:an|hinzufügen|hinzufuegen|erstellen|anlegen)?\s*[:,-]?\s*/i, "")
      .replace(/^\s*(?:to ?do|todo)\s*[:,-]\s*/i, "")
      .replace(/\s+als aufgabe\s*(an)?\s*$/i, "")
      .replace(/^[\s:,-]+/, "")
      .trim();
    if (inhalt.length >= 3) {
      // Frist und Dauer liest dieselbe Funktion wie bei "ich muss".
      const auftrag = aufgabeMitFrist(`ich muss ${inhalt}`) ?? { text: inhalt };
      const antwort = await actions.aufgabeAnlegen(auftrag);
      return { text: antwort, ausgeführt: ["Aufgabe angelegt"], source: "offline" };
    }
  }

  if (pattern("morgenbriefing", "wie sieht mein tag", "was steht heute an", "guten morgen").test(text)) {
    return { text: await actions.briefingErstellen({ art: "morgen" }), ausgeführt, source: "offline" };
  }

  if (pattern("tagesabschluss", "tag abschliessen", "tag abschließen", "gute nacht", "feierabend",
    "was steht morgen an", "wie sieht morgen aus", "wie sieht mein morgen aus", "wie sieht der morgige tag aus",
    "was hab ich morgen", "was habe ich morgen", "was ist morgen los").test(text)) {
    return { text: await actions.briefingErstellen({ art: "abend" }), ausgeführt, source: "offline" };
  }

  if (pattern("einkaufsliste", "einkaufen", "einkauf", "supermarkt", "was muss ich kaufen", "besorgen").test(text)) {
    const tage = extractTage(text);
    const antwort = await actions.einkaufslisteErstellen({ tage });
    return { text: antwort, ausgeführt: ["Einkaufsliste erstellt"], source: "offline" };
  }

  if (pattern("mindeststandard", "standard", "untergrenze", "dranbleiben", "durchgezogen", "vorgenommen").test(text)) {
    // Die Kennungen sind für das Modell, nicht zum Lesen.
    return { text: (await actions.standardsAbrufen()).replace(/^(\s*-\s*)\[[^\]]+\]\s*/gm, "$1"), ausgeführt, source: "offline" };
  }

  // Die Frage nach dem Rest des Tages ist eine andere als die nach einer
  // Mahlzeit. Ein Vorschlag ueber das gesamte Restbudget ist unbrauchbar, wenn
  // danach noch zweimal gegessen wird.
  if (/\breicht (mein|das|mir|heute)\b.*\b(protein|eiweiss|kalorien)\b|\bhab ich genug (protein|eiweiss)\b/.test(text)) {
    return { text: nurGefragt(await actions.tagesstandAbrufen(), text), ausgeführt, source: "offline" };
  }
  if (pattern("heute noch essen", "rest des tages", "restlichen tag", "was passt noch",
    "protein noch voll", "noch voll krieg", "tag zu ende").test(text)) {
    return { text: await actions.tagZuEndePlanen({}), ausgeführt, source: "offline" };
  }

  if (pattern("was soll ich essen", "was (soll|kann) ich (\\w+ ){0,3}essen", "vorschlag", "kühlschrank", "kochen", "rezept").test(text)) {
    // Um 14 Uhr nach heute Abend gefragt, kam das Mittagessen.
    const wann = /\babend\w*\b/.test(text) ? "abendessen" : /\bfruehstueck\w*\b/.test(text) ? "fruehstueck" : /\b(snack\w*|zwischendurch)\b/.test(text) ? "snack" : /\bmittag\w*\b/.test(text) ? "mittagessen" : undefined;
    return { text: await actions.mahlzeitVorschlagen(wann), ausgeführt, source: "offline" };
  }

  // Nur Fragen nach dem eigenen Tag. "wie viel" und "stand" allein trafen im
  // Live-Test "wie viel Kreatin sollte ich nehmen" und "Zustand", und die
  // Antwort war der Tagesstand auf eine Fachfrage.
  if (/\b(wie ?viel\w*|was)\b.{0,40}\b(fehlt|fehlen|offen|uebrig|noch rein|noch drin)\b/.test(text)
    || /\bwie ?viel\w*\b.{0,30}\bnoch\b/.test(text)
    || /\b(mein stand|tagesstand|bilanz|wie stehe ich|wie weit bin ich|noch offen|was (habe|hab) ich heute (schon )?gegessen)\b/.test(text)) {
    const stand = await actions.tagesstandAbrufen();
    return { text: nurGefragt(stand, text), ausgeführt, source: "offline" };
  }

  // "fühl mich" ohne e ist die häufigere Form im Gesprochenen.
  // Nie bei einer Frage: "was hilft gegen Stress" ist eine Fachfrage und kein
  // Check-in mit der Frage als Notiz.
  if (!frageForm && pattern("geschlafen", "energie", "fühl", "müde", "stress", "erschöpft", "kaputt", "ausgebrannt", "kraftlos",
    "überfordert", "total leer", "so leer", "innerlich leer").test(text)) {
    const antwort = await actions.checkinSpeichern({
      notiz: nachricht,
      energie: extractScore(text, /energie\D{0,10}(\d{1,2})/),
      schlaf: extractScore(text, /schlaf\D{0,10}(\d{1,2})(?!\d|[.,:]\d|\s*(?:-|bis)?\s*\d*\s*(?:h\b|std|stunden?|min|uhr))/),
    });
    // Wer sagt, dass er leer oder überfordert ist, braucht keine Frage nach
    // seinen Vorhaben. Die klingt wie die nächste Aufgabe.
    const schwer = pattern("leer", "ausgebrannt", "ueberfordert", "kraftlos", "stress", "schlecht drauf").test(text);
    const stunden = /geschlafen/.test(text) ? (dauerAus(text) ?? NaN) / 60 : NaN;
    const wenig = stunden < 6 || /\b(schlecht|kaum|wenig|mies|nicht gut|kurz|beschissen) geschlafen\b/.test(text);
    // Die Antwort gehört zu dem, was er sagt. "Was nimmst du dir vor" nach vier
    // Stunden Schlaf klang, als hätte niemand zugehört.
    const frage = schwer ? "Was würde dir heute ein Stück Druck nehmen?"
      : wenig ? "Das ist wenig. Mach heute langsamer und geh heute Abend früher ins Bett."
      : stunden >= 7 || /\b(gut|super|top|bestens) geschlafen\b/.test(text) ? "Gute Grundlage für heute."
      : !/\bnicht mehr\b/.test(text) && /\b(muede|kaputt|erschoepft|platt)\b/.test(text) ? "Mach eine kurze Pause, trink ein Glas Wasser und geh ein paar Minuten raus. Wie hast du geschlafen?"
      : "Was nimmst du dir für den Rest des Tages vor?";
    return { text: `${antwort} ${frage}`, ausgeführt: ["Check-in gespeichert"], source: "offline" };
  }

  if (/\b\d+(?:[.,]\d+)?\s*(kg|kilo)\b/.test(text) && /\b(\d+\s*(x|mal|wdh|wiederholung\w*)|gehoben|gedrueckt|gezogen|bankdruecken|kniebeuge\w*|kreuzheben)\b/.test(text) && !/\?/.test(text)) {
    if (grundAus(nachricht) === "andere") return { text: "Stark, das darfst du gern weitergeben. Für dich trage ich nichts ein.", ausgeführt, source: "offline" };
    return { text: "Eingetragen habe ich nichts, ich erkenne die Übung nicht. Nimm den Namen, der unter Training, Übungen steht, zum Beispiel: Bankdrücken 3x8 mit 80 kg.", ausgeführt, source: "offline" };
  }

  // "Passt noch ein Eis rein", "kann ich 200 g Skyr essen": die Zahlen dazu, ohne Eintrag.
  if (/\b(passt|passen)\b.*\b(rein|noch|drin)\b|\b(kann|koennte|darf|sollte|soll) ich\b.*\b(essen|trinken)\b|\bwas waere\b|\bwenn ich\b/.test(text)) {
    const drin = await waereDrin(nachricht, actions);
    if (drin) return { text: drin, ausgeführt, source: "offline" };
  }

  const naehrwert = naehrwertFrage(nachricht) ?? naehrwertNebenbei(nachricht, text);
  if (naehrwert) return { text: naehrwert, ausgeführt, source: "offline" };

  if (/^ich (will|moechte|wuerde gern\w*) (\w+ ){0,2}(abnehmen|zunehmen|muskel\w* aufbauen|aufbauen)[.! ]*$/.test(text)) {
    const ziel = /abnehmen/.test(text) ? "abnehmen" : "Muskelaufbau";
    return { text: `Soll ich dein Ziel umstellen? Dann sag: mein Ziel ist jetzt ${ziel}.`, ausgeführt, source: "offline" };
  }
  if (pattern("zielgewicht", "wunschgewicht").test(text) || /\b(will|moechte|wuerde)\b.*\b\d{2,3}([.,]\d)?\s*(kg|kilo)\b.*\b(wiegen|runter|hoch|kommen|schaffen)\b/.test(text)) {
    return {
      text: "Ein Zielgewicht als Zahl führt daevo nicht. Gerechnet wird mit deinem Ziel, also abnehmen, halten oder aufbauen, " +
        "und mit deinem aktuellen Gewicht. Das Ziel stellst du im Profil um, dann passen sich Kalorien und Makros an.",
      ausgeführt,
      source: "offline",
    };
  }

  const woerter = text.split(/\s+/).filter(Boolean).length;
  if (woerter <= 4 && /^(hi|hallo|hey|moin|servus|na|huhu|guten (morgen|tag|abend))\b/.test(text)) {
    return {
      text: "Hallo! Sag mir, was du gegessen oder trainiert hast, oder frag nach deinem Tag. Ich bin da.",
      ausgeführt,
      source: "offline",
    };
  }
  if (/\b(geh|gehe|ab) (\w+ )?(schlafen|ins bett)\b/.test(text) && !/\?|\buhr\b/.test(text)) return { text: "Schlaf gut.", ausgeführt, source: "offline" };
  if (/^(wer|was) bist du\b/.test(text)) {
    return { text: "Ich bin daevo, dein Coach für Essen, Training und Alltag. Sag mir, was du gegessen oder trainiert hast, oder frag nach deinem Tag.", ausgeführt, source: "offline" };
  }
  if (/\bwie gehts? (es )?dir\b/.test(text.replace(/'/g, ""))) return { text: "Gut, danke. Und dir?", ausgeführt, source: "offline" };
  if (/\bkannst du mir (kurz |mal )?helfen\b/.test(text)) return { text: "Klar. Worum geht es?", ausgeführt, source: "offline" };
  if (/\bfaste\w*\b/.test(text) && !/\?/.test(text)) return { text: "Alles klar. Ich trage nichts ein. Trink genug, und brich ab, wenn dir schwindlig wird.", ausgeführt, source: "offline" };
  if (/\b(lief|laeuft|war|ist)\b.*\b(super|top|gut|klasse|perfekt|mega)\b/.test(text) && !/\b(nicht|kein\w*)\b/.test(text) && !/\?/.test(text) && woerter <= 8) {
    return { text: "Das freut mich. Weiter so.", ausgeführt, source: "offline" };
  }
  if (woerter <= 6 && !/\?/.test(text) && /\b(danke|dankeschoen|merci|thx|top|super|passt)\b/.test(text)) {
    return { text: "Gern. Sag Bescheid, wenn du noch etwas brauchst.", ausgeführt, source: "offline" };
  }

  if (/^(ok|okay|okey|oki|alles klar|klar|cool|nice|jo|jap|ja|nein|nee|verstanden|achso|aha|lol|haha\w*|echt|echt jetzt|krass|perfekt|genau|egal|schon gut|gut)[.! ]*$/.test(text)) {
    return { text: "Alles klar.", ausgeführt, source: "offline" };
  }
  if (/^(vergiss|loesch\w*|entfern\w*)( (das|es))?( wieder| bitte)?[.! ]*$/.test(text)) {
    return { text: "Was soll weg? Nenn mir den Eintrag, zum Beispiel: lösch den Magerquark. Geändert habe ich noch nichts.", ausgeführt, source: "offline" };
  }
  if (/\b(war|waren|gehen|geh|gehe) \w*\s?(beim|im|in|bei|zum) (\w+ )?(italiener|griechen|chinesen|tuerken|inder|asiaten|restaurant|mcdonalds|imbiss|mensa|kantine|lokal)\b/.test(text) && !/\?/.test(text)) {
    return { text: "Was hast du dort gegessen? Sag mir, was und wie viel, dann trage ich es ein.", ausgeführt, source: "offline" };
  }
  if (/\b(hab|habe)\b.*\bnoch\b.*\b(da|zuhause|zu hause|daheim|im kuehlschrank)\b/.test(text) && !/\?/.test(text)) {
    return { text: "Gut. Frag mich: was kann ich kochen? Dann schlage ich dir etwas vor.", ausgeführt, source: "offline" };
  }
  if (/\bcheat ?(day|tag|meal)\b/.test(text) && !/\?/.test(text)) return { text: "Genieß es. Sag mir trotzdem, was du isst, dann stimmen deine Zahlen.", ausgeführt, source: "offline" };

  if (/^(war|bin|gehe?|ich war|ich bin) (\w+ ){0,3}(spazieren|draussen|an der frischen luft)\b/.test(text) && !/\?|\d/.test(text)) {
    return { text: "Gut, das zählt. Soll es als Bewegung drinstehen, sag die Dauer dazu, zum Beispiel: 40 Minuten spazieren gewesen.", ausgeführt, source: "offline" };
  }
  const termin = /\b(?:mein|das) (training|\w*training|volleyball|fussball|termin|spiel)\b.* (?:ist|faengt|beginnt|startet)\b.*?\bum (\d{1,2}(?::\d{2})?)(?: uhr)?\b/.exec(text);
  if (termin && !/\?/.test(text)) {
    return { text: `Alles klar, ${termin[2]} Uhr. Soll es im Kalender stehen, sag: trag heute um ${termin[2]} Uhr ${termin[1]!.replace(/^./, (c) => c.toUpperCase())} ein.`, ausgeführt, source: "offline" };
  }
  if (/\b(im|in den|in) urlaub\b/.test(text) && !/\?/.test(text)) {
    return { text: "Schönen Urlaub. Drei Dinge reichen dort: genug trinken, zu jeder Mahlzeit Protein, viel zu Fuß gehen. Alles andere kann warten.", ausgeführt, source: "offline" };
  }
  if (/^(und )?(warum|wieso|weshalb|wie|was|haeh?|hae|echt|wirklich)( das| denn| so| jetzt| meinst du)*[?! ]*$/.test(text)) {
    return { text: "Was genau meinst du? Schreib es mir in einem ganzen Satz.", ausgeführt, source: "offline" };
  }

  // Der Termin war klar benannt, es gibt ihn nur nicht. Das ist etwas anderes als nicht verstanden.
  if (terminsatz && (terminsatz.aktion === "loeschen" || terminsatz.aktion === "verschieben")) {
    const name = terminsatz.suche && terminsatz.suche !== "letzter" ? `Einen Termin „${terminsatz.suche}“` : "Den Termin";
    if (terminsatz.aktion === "loeschen" && LOESCH_SPORT.test(text) && !/\b(termin|kalender)\b/.test(text)) {
      const weg = await actions.eintragZuruecknehmen({ art: "training", suche: text });
      if (!/steht kein Training/.test(weg)) return { text: weg, ausgeführt: ["Eintrag zurückgenommen"], source: "offline" };
    }
    return { text: `${name} finde ich nicht im Kalender. Geändert habe ich nichts.`, ausgeführt, source: "offline" };
  }

  const frage = text.trim().endsWith("?") || /^(warum|wieso|weshalb|wie|was|welche\w*|soll|ist|sind|kann|darf)\b/.test(text);
  if (frage) {
    return {
      text:
        "Dafür brauche ich die KI. Eintragen und planen geht auch ohne.",
      ausgeführt,
      source: "offline",
      unverstanden: true,
    };
  }

  return {
    text:
      "Das habe ich nicht verstanden. Sag es einfach, zum Beispiel:\n" +
      "- 200 g Reis und 150 g Hähnchen gegessen\n- 60 Minuten trainiert\n- Was steht heute an?",
    ausgeführt,
    source: "offline",
    unverstanden: true,
  };
}

/**
 * "Ich muss bis Freitag die Steuer machen, das dauert zwei Stunden" als
 * Aufgabe: Titel ohne Frist und Dauer, die Frist als Datum, die Dauer in
 * Minuten. Im Live-Test stand der ganze Satz als Titel da, mit 30 Minuten
 * statt zwei Stunden.
 */
export function aufgabeMitFrist(satz: string, heute = new Date()): { text: string; minuten?: number; faellig?: string; wichtigkeit?: number } | null {
  let rest = satz.replace(/^.*?\bich muss\s+/i, "");
  const text = foldUmlauts(rest.toLowerCase());
  let faellig: string | undefined;
  const tage = ["sonntag", "montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag"];
  const tag = /\b(?:bis|am)\s+(sonntag|montag|dienstag|mittwoch|donnerstag|freitag|samstag)\b/.exec(text);
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  if (tag) {
    const d = new Date(heute);
    const ziel = tage.indexOf(tag[1]!);
    d.setDate(d.getDate() + ((ziel - d.getDay() + 7) % 7 || 7));
    faellig = iso(d);
  } else if (/\bbis (?:heute|ende des tages)\b/.test(text)) {
    faellig = iso(heute);
  } else if (/\bin (\d{1,2}|einem|zwei|drei|vier|fuenf|einer) (tag(?:en)?|woche|wochen)\b/.test(text)) {
    const m = /\bin (\d{1,2}|einem|zwei|drei|vier|fuenf|einer) (tag(?:en)?|woche|wochen)\b/.exec(text)!;
    const z = ({ einem: 1, einer: 1, zwei: 2, drei: 3, vier: 4, fuenf: 5 } as Record<string, number>)[m[1]!] ?? Number(m[1]);
    const d = new Date(heute); d.setDate(d.getDate() + z * (m[2]!.startsWith("woche") ? 7 : 1)); faellig = iso(d);
  } else if (/\b(?:bis|am|zum)\s+(\d{1,2})\.\s?(\d{1,2})\.?(?:\s?(\d{2,4}))?/.test(text)) {
    const m = /\b(?:bis|am|zum)\s+(\d{1,2})\.\s?(\d{1,2})\.?(?:\s?(\d{2,4}))?/.exec(text)!;
    let j = m[3] ? Number(m[3]) : heute.getFullYear();
    if (j < 100) j += 2000;
    const d = new Date(j, Number(m[2]) - 1, Number(m[1]));
    if (!m[3] && d.getTime() < new Date(heute.getFullYear(), heute.getMonth(), heute.getDate()).getTime()) d.setFullYear(j + 1);
    if (!Number.isNaN(d.getTime()) && d.getMonth() === Number(m[2]) - 1) faellig = iso(d);
  } else if (/\b(bis )?uebermorgen\b/.test(text)) {
    const d = new Date(heute); d.setDate(d.getDate() + 2); faellig = iso(d);
  } else if (/\b(bis )?morgen\b/.test(text)) {
    const d = new Date(heute); d.setDate(d.getDate() + 1); faellig = iso(d);
  }
  const dauer = /(\d+(?:[.,]\d+)?|eine|einen|eineinhalb|anderthalb|zwei|drei|vier|halbe)\s*(stunden?|std|h|minuten|min)\b/.exec(text);
  let minuten: number | undefined;
  if (dauer) {
    const wort: Record<string, number> = { eine: 1, einen: 1, eineinhalb: 1.5, anderthalb: 1.5, zwei: 2, drei: 3, vier: 4, halbe: 0.5 };
    const zahl = wort[dauer[1]!] ?? Number(dauer[1]!.replace(",", "."));
    minuten = Math.round(/^(stunde|stunden|std|h)$/.test(dauer[2]!) ? zahl * 60 : zahl);
  }
  rest = rest
    .replace(/(?<=\S)\s*,?\s*(das|es|dauert|braucht|so|etwa|ungefähr|ca\.?)\b.*$/i, "")
    .replace(/\b(bis|am)\s+(sonntag|montag|dienstag|mittwoch|donnerstag|freitag|samstag|morgen|übermorgen)\b\s*/i, "")
    .replace(/\b(bis\s+)?(morgen|übermorgen)\b\s*/i, "")
    .replace(/\bbis (?:heute|ende des tages)\b\s*/i, "")
    .replace(/\bin (?:\d{1,2}|einem|einer|zwei|drei|vier|fünf) (?:tagen?|wochen?)\b\s*/i, "")
    .replace(/\b(?:bis|am|zum)\s+\d{1,2}\.\s?\d{1,2}\.?(?:\s?\d{2,4})?\s*/i, "")
    .trim();
  if (rest.length < 3) return null;
  const titel = rest.charAt(0).toUpperCase() + rest.slice(1);
  return minuten
    ? { text: titel, minuten, wichtigkeit: 2, ...(faellig ? { faellig } : {}) }
    : { text: titel, ...(faellig ? { faellig } : {}) };
}

/**
 * "Wie viele Kalorien hat ein Apfel" aus der eingebauten Tabelle.
 *
 * Steht das Lebensmittel nicht drin, sagt die Antwort das und nennt den Weg
 * über Barcode oder Etikett. Eine geratene Zahl wäre hier die schlechteste
 * Antwort, denn sie sieht aus wie eine Angabe.
 */
export function naehrwertFrage(satz: string): string | null {
  const text = foldUmlauts(satz.toLowerCase()).replace(/\?+\s*$/, "").trim();
  // Auch ohne "wie viel": "Kalorien von 200 g Reis", "Kcal Pizza", "Kalorien in einem Apfel".
  const kurz = /^(kalorien|kcal|protein|eiweiss|fett|kohlenhydrate)\s+(?:von|in|bei|im|vom)?\s*(.+)$/.exec(text);
  const m = /\bwie ?viel\w*\s+(kalorien|kcal|protein|eiweiss|fett|kohlenhydrate|kh)\s+(?:hat|haben|hat ein\w*|stecken in|sind in|steckt in)\s+(.+)$/.exec(text)
    ?? (kurz ? ([kurz[0], kurz[1], kurz[2]] as unknown as RegExpExecArray) : null);
  if (!m) return null;
  if (kurz && !/\bwie ?viel\w*/.test(text)) {
    const was0 = satz.replace(/\?+\s*$/, "").replace(/^\s*(kalorien|kcal|protein|eiwei(?:ß|ss)|fett|kohlenhydrate)\s+(?:von|in|bei|im|vom)?\s*/i, "").replace(/^(ein|eine|einen|einem|der|die|das|den)\s+/i, "").trim();
    const roh0 = /^\d/.test(was0) ? was0 : `1 ${was0}`;
    const t0 = parseMealOffline(roh0).entries;
    if (t0.length === 0) return `${was0} kenne ich noch nicht. Scann den Barcode oder fotografier das Etikett, dann habe ich die echten Werte.`;
    const e0 = t0[0]!;
    return `${e0.quantity} ${e0.name}: ${Math.round(e0.kcal)} kcal, ${Math.round(e0.proteinG)} g Protein, ${Math.round(e0.fatG)} g Fett und ${Math.round(e0.carbsG)} g Kohlenhydrate.`;
  }
  // Der Name kommt aus dem Original, sonst stand "Big mac" da.
  const o = /\bwie ?viel\w*\s+(?:kalorien|kcal|protein|eiwei(?:ß|ss)|fett|kohlenhydrate|kh)\s+(?:hat|haben|hat ein\w*|stecken in|sind in|steckt in)\s+(.+?)\??\s*$/i.exec(satz);
  const was = (o?.[1] ?? m[2]!).replace(/^(ein|eine|einen|einem|der|die|das|den)\s+/i, "").trim();
  const roh = /^\d/.test(was) ? was : `1 ${was}`;
  const treffer = parseMealOffline(roh).entries;
  if (treffer.length === 0) {
    return `${was} kenne ich noch nicht. ` +
      "Scann den Barcode oder fotografier das Etikett, dann habe ich die echten Werte.";
  }
  const e = treffer[0]!;
  return `${e.quantity} ${e.name}: ${Math.round(e.kcal)} kcal, ` +
    `${Math.round(e.proteinG)} g Protein, ${Math.round(e.fatG)} g Fett und ${Math.round(e.carbsG)} g Kohlenhydrate.`;
}

/** Wer nach einem Wert fragt, bekommt diesen Wert und nicht den ganzen Tag. */
function nurGefragt(stand: string, text: string): string {
  const eins = ([
    [/\b(protein|eiweiss)/, /Protein \d+ von \d+ g, (?:offen \d+ g|Ziel erreicht)\./],
    [/\b(kalorien|kcal)/, /Kalorien \d+ von \d+, (?:offen \d+|\d+ drüber)\./],
    [/\b(wasser|trinken|getrunken)/, /Wasser \d+ von \d+ ml\./],
  ] as Array<[RegExp, RegExp]>).filter(([frage]) => frage.test(text));
  return (eins.length === 1 ? stand.match(eins[0]![1])?.[0] : undefined) ?? stand;
}

/** "Hat Skyr viel Protein": ein Nährstoff und genau ein Lebensmittel, als Frage. */
function naehrwertNebenbei(satz: string, text: string): string | null {
  if (!/\?|^(hat|haben|ist|sind|wie|was)\b/.test(text) || !/\b(protein\w*|eiweiss\w*|kalorien\w*|kcal|fett|zucker|kohlenhydrate|naehrwerte|makros)\b/.test(text)) return null;
  if (/\b(ich|mein\w*|mir)\b/.test(text)) return null;
  const treffer = parseMealOffline(satz.replace(/\b(viel|viele|wenig|gesund)\b/gi, " ")).entries;
  const e = treffer.length === 1 ? treffer[0]! : null;
  return e ? `${e.quantity} ${e.name}: ${Math.round(e.kcal)} kcal, ${Math.round(e.proteinG)} g Protein, ${Math.round(e.fatG)} g Fett und ${Math.round(e.carbsG)} g Kohlenhydrate.` : null;
}

/**
 * Wie es ihm geht, in einem kurzen Satz. "Mir geht's nicht gut" bekam die
 * Aufzählung, was die App ohne KI kann. Das ist die schlechteste Antwort auf
 * diesen Satz. Keine Diagnose: ein Handgriff und wann es zum Arzt gehört.
 */
function befindenAntwort(roh: string): { text: string; merken?: boolean; hunger?: boolean } | null {
  const text = roh.replace(/[’']/g, "");
  if (/\b(kann|soll|darf) ich\b.*\bmuskelkater\b/.test(text)) return { text: "Ja. Nimm heute andere Muskeln und lass die mit Muskelkater aus." };
  if (/^(kann|soll|darf|was|wie|warum|wieso|hilft|ist|wann)\b/.test(text)) return null;
  if (/\?/.test(text) || text.split(/\s+/).length > 16) return null;
  const nein = /\b(kein\w*|nicht mehr|weg|vorbei)\b/.test(text);
  if (/\bmir (gehts|geht es)\b.*\b(nicht|schlecht|mies|beschissen|dreckig)\b|\b(bin|fuehl\w* mich) (\w+ )?(schlecht drauf|unwohl|elend)\b/.test(text)) {
    return { text: "Das tut mir leid. Was ist los, eher der Körper oder eher der Kopf?", merken: true };
  }
  if (/\b(ich )?(bin|fuehl\w* mich) ((heute|total|so|echt|voll|richtig|einfach|grad|gerade|mega|ziemlich|komplett|nur) )*(platt|muede|kaputt|erschoepft|fertig|schlapp|kraftlos|ausgelaugt)\b/.test(text) && !nein && !/\bfertig mit\b/.test(text)) {
    return { text: "Dann mach heute langsamer. Trink ein Glas Wasser, geh zehn Minuten raus und leg dich heute früher hin. Hast du schlecht geschlafen oder war der Tag zu voll?", merken: true };
  }
  if (/\bschlaf\w* (\w+ ){0,5}(schlecht|kaum|mies|unruhig)\b|\bkann (\w+ ){0,3}nicht (ein|durch)?schlafen\b/.test(text) && !nein) {
    return { text: "Das zehrt. Fang mit einer Sache an: jeden Tag zur gleichen Zeit aufstehen, auch am Wochenende. Hält es länger als vier Wochen an oder belastet dich tagsüber, sprich mit deiner Ärztin oder deinem Arzt.", merken: true };
  }
  if (/\bich vermiss\w* (sie|ihn|dich|euch|(mein|unser)\w* \w+|jemanden)\b|\b(du fehlst|sie fehlt|er fehlt|fehlt) mir\b|\bliebeskummer\b/.test(text) && !/\b(wie ?viel\w*|protein|eiweiss|kcal|kalorien|kohlenhydrate|fett|wasser)\b/.test(text)) {
    return { text: "Das tut weh, und dass du dabei schlecht denken kannst, ist normal. Nimm dir jetzt nur eine kleine Sache vor. Was fehlt dir gerade am meisten?", merken: true };
  }
  if (/\bkann mich (\w+ ){0,3}nicht konzentrieren\b/.test(text)) return { text: "Leg das Handy in einen anderen Raum und mach 20 Minuten nur eine Sache. Danach fünf Minuten Pause.", merken: true };
  if (/\bmir (gehts|geht es)\b.*\b(gut|super|top|besser|prima)\b/.test(text)) return { text: "Das freut mich.", merken: true };
  if (/\b(bin|werde|fuehl\w* mich) (\w+ )?(krank|erkaeltet)\b|\b(fieber|grippe|erkaeltung)\b/.test(text) && !nein) {
    return { text: "Gute Besserung. Heute kein Training, viel trinken und schlafen. Bei hohem Fieber, Atemnot oder wenn es nicht besser wird, geh zum Arzt.", merken: true };
  }
  if (/\b(kopfschmerz\w*|kopfweh|migraene)\b|\bkopf tut (\w+ )?weh\b/.test(text) && !nein) return { text: "Trink ein großes Glas Wasser und mach eine Pause. Wird es stark oder bleibt es, geh zum Arzt.", merken: true };
  if (/\b(bauchweh|bauchschmerz\w*|magenschmerz\w*|uebel|durchfall|blaehungen)\b/.test(text) && !nein) return { text: "Gönn dem Magen Ruhe und trink Wasser oder Tee. Wird es stark oder bleibt es, geh zum Arzt.", merken: true };
  if (/\bmuskelkater\b/.test(text) && !nein) return { text: "Schone den Muskel heute. Leichte Bewegung hilft, nach zwei bis drei Tagen ist es meist vorbei.", merken: true };
  if (/\b(keinen hunger|kein hunger|bin (schon |voll |echt |total )?satt|keinen appetit)\b/.test(text)) return { text: "Alles klar. Iss, wenn du wieder Hunger hast." };
  if (/\b(hab|habe) (\w+ )?hunger\b|\bbin (\w+ )?hungrig\b/.test(text)) return { text: "", hunger: true };
  if (/\b(hab|habe) (\w+ )?durst\b|\bbin durstig\b/.test(text)) return { text: "Dann trink jetzt ein Glas Wasser. Sag mir danach Bescheid, ich trage es ein." };
  if (/\bmir tut nichts weh\b/.test(text)) return { text: "Gut so." };
  if (/\b(schlechte[nr]?|miese[nr]?|beschissene[nr]?|harte[nr]?|stressige[nr]?|scheiss) (tag|woche|nacht)\b/.test(text)) return { text: "Das klingt anstrengend. Was war das Schwerste daran?", merken: true };
  if (/\bzu viel gegessen\b/.test(text)) return { text: "Ein Tag macht nichts kaputt. Was war es? Sag mir, was und wie viel, dann trage ich es ein." };
  return null;
}

/**
 * Ob ein Satz von Belastung spricht. Enger als die Liste in `denktiefe`:
 * dort reicht "Eltern" für das gründlichere Modell, hier entscheidet die
 * Liste, ob etwas eingetragen wird. "Bei meinen Eltern Kuchen gegessen"
 * ist ein Eintrag, "ich schäme mich fürs Essen" nicht.
 */
/** Eine Körperstelle mit Schmerz, etwa "mir tut das Knie weh". Nur beides zusammen. */
function beschwerdeAus(text: string): string | null {
  if (/\b(nicht mehr|kein\w*|nichts|nicht)\b.{0,20}\b(weh|schmerz\w*)\b/.test(text)) return null;
  const wort = /\b(knie|ruecken|nacken|schulter|ellenbogen|hueft|waden|fuss|handgelenk)schmerz\w*/.exec(text);
  if (wort) return wort[1]!.replace(/ue/g, "ü").replace(/hüft/, "hüfte").replace(/^./, (c) => c.toUpperCase());
  if (!/\b(tu[tn]\w* (\w+ ){0,4}weh|schmerz\w*|zwickt|zieht (\w+ ){0,3}(im|in der)|verletzt|verzerrt|gezerrt)\b/.test(text)) return null;
  // Auf Wortgrenzen, sonst wird aus "beim Kniebeugen" die Stelle Kniebeugen.
  const stelle = /\b(knie|schultern?|ruecken|nacken|ellbogen|ellenbogen|handgelenk|huefte|leiste|knoechel|sprunggelenk|achillessehne|waden?|oberschenkel|brust)\b/.exec(text);
  return stelle ? stelle[0].replace(/ue/g, "ü").replace(/oe/g, "ö").replace(/^./, (c) => c.toUpperCase()) : null;
}

function belastet(text: string): boolean {
  if (/\b(kann|will) (einfach |echt |wirklich |grad |gerade )?nicht mehr(?! (laufen|trainieren|gehen|essen|heben|stehen|sitzen|rennen|fahren|schlafen|tragen|spielen|atmen|sehen|hoeren|lesen))( weiter| leben)?|\bbin (total |echt |so |komplett )?am ende\b|\bkeinen sinn mehr\b|\bausgebrannt\b|\bburn ?out\b|\bhasse (meinen|mein) \w+|\balles (ist )?(mir )?zu viel\b|\bkeine kraft mehr\b|\bhoffnungslos\b|\bueberfordert\b|\bangst vor (morgen|allem|dem leben)\b/.test(text)) return true;
  return /\b(scham|schaem\w*|schuld\w*|kontrolle\w*( \w+){0,3} verloren|fressattacke\w*|essattacke\w*|heisshunger\w*attacke|hasse mich|wertlos|versag\w*|depress\w*|panik\w*|traurig|einsam\w*|sinnlos|essstoerung\w*|bulimie|magersucht|anorexie|erbrech\w*|uebergebe mich|finger in den hals|fressanfall\w*|hungere\w*|angst (davor )?zuzunehmen|ueberfress\w*|fuehle mich (zu |so )?(fett|dick)|nicht mehr leben|suizid\w*|umbringen|selbst verletz\w*|mag mich nicht|ekel\w* mich)\b/.test(text);
}

/**
 * Ob ein Satz so eindeutig ist, dass der Regelweg ihn ohne Modell erledigt.
 *
 * Nur Sätze, die fast nur aus der Angabe bestehen: eine Wassermenge, eine
 * Wiegung, die drei Zahlen des Mittags Check-ins, Gekauftes. Sobald mehr
 * dasteht, kann mehr gemeint sein, und dann antwortet das Modell. Eine
 * Mahlzeit gehört nie hierher: dort schätzt das Modell Mengen und Posten,
 * die keine Tabelle kennt.
 */
export function schnellweg(nachricht: string): boolean {
  const t = foldUmlauts(nachricht.toLowerCase()).trim().replace(/[.!]+$/, "");
  if (t.split(/\s+/).length > 8 || /\?/.test(t)) return false;
  const zahl = "\\d+(?:[.,]\\d+)?";
  if (new RegExp(`^(?:noch\\s+)?${zahl}\\s*(?:ml|l|liter)\\s*(?:wasser)?(?:\\s+getrunken)?$`).test(t)) return true;
  if (new RegExp(`^(?:noch\\s+)?(?:ein|eine|zwei|drei|vier|\\d)\\s+(?:glas|glaeser|flasche|flaschen)\\s+wasser(?:\\s+getrunken)?$`).test(t)) return true;
  if (new RegExp(`^(?:gewicht|gewogen|waage|heute)?\\s*:?\\s*${zahl}\\s*(?:kg|kilo)(?:\\s+gewogen)?$`).test(t)) return true;
  if (/^\d{1,2}\s*[,/ ]\s*\d{1,2}\s*[,/ ]\s*\d{1,2}$/.test(t)) return true;
  if (/^energie\D{0,4}\d{1,2}\W+konzentration\D{0,4}\d{1,2}\W+saettigung\D{0,4}\d{1,2}$/.test(t)) return true;
  return listeAbhakenAus(nachricht) !== null;
}

/**
 * Posten, die gekauft oder noch zu Hause sind: "Reis und Eier gekauft",
 * "Milch hab ich noch zuhause". Nur mit einem eindeutigen Verb am Satzende
 * oder direkt hinter den Posten. "Ich hab gestern Schuhe gekauft" landet
 * zwar hier, findet aber nichts auf der Liste und trägt nichts ein.
 */
export function listeAbhakenAus(satz: string): { posten: string[]; stand: "gekauft" | "zuhause" } | null {
  const t = satz.trim().replace(/[.!]+$/, "");
  if (/\?$/.test(t)) return null;
  const gekauft = /^(?:ich\s+)?(?:hab(?:e)?\s+)?(?:ich\s+)?(?:schon\s+|jetzt\s+|grad(?:e)?\s+)?(.+?)\s+(?:schon\s+)?(?:gekauft|eingekauft|besorgt|im wagen|in den wagen gelegt)(?:\s*,?\s*erledigt)?$/i.exec(t);
  const zuhause = /^(?:ich\s+)?(.+?)\s+(?:hab(?:e)?\s+ich|habe?)\s+(?:noch\s+)?(?:zu\s*hause|daheim|da|im kühlschrank)$/i.exec(t);
  const m = gekauft ?? zuhause;
  if (!m) return null;
  const posten = m[1]!
    .replace(/^(?:die|den|das|der|noch|auch|bitte)\s+/i, "")
    .split(/\s*,\s*|\s+und\s+|\s+sowie\s+/i)
    .map((p) => p.replace(/^(?:die|den|das|der|noch|auch)\s+/i, "").trim())
    .filter((p) => p.length >= 2 && p.length <= 40 && !/^(ich|was|alles|nichts|etwas)$/i.test(p));
  if (!posten.length || posten.length > 15) return null;
  return { posten, stand: gekauft ? "gekauft" : "zuhause" };
}

/**
 * Dauerhafte Angaben fürs Profil aus einem Satz, ohne Modell.
 *
 * Jede Angabe braucht ein Zeichen, dass sich etwas dauerhaft ändert: "ab
 * jetzt", "neuerdings", "mein Ziel ist". "Heute bin ich 15000 Schritte
 * gelaufen" ist ein Tag und kein Durchschnitt, und eine falsch übernommene
 * Schrittzahl verschiebt das Kalorienziel jeden Tag.
 */
interface ProfilWunsch { ziel?: string; schritte?: number; aufstehen?: string; schlafen?: string; alter?: number; groesseCm?: number; kcalZiel?: number }

export function profilAus(text: string): ProfilWunsch | null {
  if (/\?\s*$/.test(text) || /\b(morgen|gestern|heute)\b/.test(text)) return null;
  const aus: ProfilWunsch = {};
  const dauerhaft = /\b(ab jetzt|ab sofort|neuerdings|in zukunft|kuenftig|jeden tag|immer|normalerweise|im schnitt|durchschnittlich)\b/.test(text);

  // Alter, Grösse und eigenes Kalorienziel. Der Fragebogen verspricht, dass sich
  // alles ändern lässt, und ohne KI verstand das niemand.
  const alter = /\b(?:mein alter|alter auf)\D{0,14}(\d{2})\b|\bich (?:bin|werde) (?:jetzt |gerade |schon )?(\d{2}) (?:jahre alt|jahre|geworden)\b/.exec(text);
  if (alter) { const n = Number(alter[1] ?? alter[2]); if (n >= 14 && n <= 100) aus.alter = n; }
  const groesse = /\b(?:meine groesse|groesse auf|koerpergroesse|ich bin)\D{0,14}(?:(\d{3})\s*cm|([12])[,.](\d{2})\s*(?:m\b|meter|gross))/.exec(text) ?? /\b(?:meine groesse|groesse auf|koerpergroesse)\D{0,14}(\d{3})\b/.exec(text);
  if (groesse) { const n = groesse[1] ? Number(groesse[1]) : Number(groesse[2]) * 100 + Number(groesse[3]); if (n >= 120 && n <= 230) aus.groesseCm = n; }
  const kcalZiel = /\b(?:kalorienziel|tagesziel|kalorien)\b.*?\bauf (\d{4}|\d[.]\d{3})\b/.exec(text);
  if (kcalZiel && /\b(setz|stell|aender|mach|leg)\w*\b/.test(text)) { const n = Number(kcalZiel[1]!.replace(".", "")); if (n >= 1200 && n <= 6000) aus.kcalZiel = n; }

  const zielWechsel = /\b(mein ziel ist|ziel ist jetzt|neues ziel|ziel auf|ziel aendern|ich will (jetzt|ab jetzt|ab sofort|lieber)|ab (jetzt|sofort) (will|moechte) ich)\b/.test(text);
  if (zielWechsel) {
    if (/\b(abnehm\w*|fett (verlieren|abbauen|reduzieren)|fettabbau|definier\w*|diaet)\b/.test(text)) aus.ziel = "fat_loss";
    else if (/\b(muskel\w* aufbauen|muskelaufbau|aufbau(en)?|zunehmen|masse|bulk\w*)\b/.test(text)) aus.ziel = "lean_bulk";
    else if (/\b(halten|gewicht halten|erhalten)\b/.test(text)) aus.ziel = "maintain";
  }

  const schritte = /\b(\d{1,2}[.]\d{3}|\d{4,5})\s*schritte\b/.exec(text);
  if (schritte && (dauerhaft || /\b(am tag|pro tag|taeglich)\b/.test(text))) {
    const n = Number(schritte[1]!.replace(".", ""));
    if (n >= 1000 && n <= 40000) aus.schritte = n;
  }

  if (dauerhaft) {
    const aufstehen = uhrzeitNach(text, /(aufstehen|aufstehe|\bsteh\w*\b.{0,25}\bauf\b|wecker)/);
    const schlafen = uhrzeitNach(text, /(schlafen|ins bett)/);
    // Eine Uhrzeit, zwei Stichworte: dann ist unklar, welche gemeint ist.
    if (aufstehen && !schlafen) aus.aufstehen = aufstehen;
    if (schlafen && !aufstehen) aus.schlafen = schlafen;
  }
  return Object.keys(aus).length ? aus : null;
}

/**
 * Was auf die Einkaufsliste soll, aus "Setz Reis und Brokkoli auf die Liste".
 *
 * Gelesen wird der Satz im Original, damit die Namen ihre Umlaute behalten.
 * Ohne Verb des Hinzufügens greift nichts: "steht Reis auf der Liste" ist
 * eine Frage und kein Auftrag.
 */
export function postenFuerListe(satz: string): string[] {
  const m = /\b(?:setz|schreib|pack|tu|füg|fueg|nimm|kommt|kommen)\w*\s+(?:mir\s+|bitte\s+|noch\s+)*(.+?)\s+(?:mit\s+)?(?:auf|in|zu)\s+(?:die|den|meine|meinen|der)?\s*(?:einkaufsliste|einkaufszettel|liste)\b/i.exec(satz);
  // "Milch und Eier auf die Einkaufsliste": ohne Verb, wenn der Satz damit endet.
  const brauch = m ? null : /^(?:wir|ich)\s+(?:brauch(?:en|e)?|müssen|muss)\s+(?:noch|wieder|neue?n?)\s+(.+?)(?:\s+(?:kaufen|holen|besorgen))?[.!]*$/i.exec(satz);
  // "Ich muss noch 3 Eier essen" ist ein Vorsatz und kein Einkauf.
  if (brauch && !/\b(essen|trinken|kochen|machen|schaffen)\b/i.test(satz) && (/^\S+\s+brauch/i.test(satz) || /\b(kaufen|holen|besorgen)\b/i.test(satz))) {
    const teile = brauch[1]!.split(/\s*,\s*|\s+und\s+/i).map((p) => p.trim()).filter(Boolean);
    if (teile.length && teile.every((p) => findFood(p.replace(/^\d+\s*\S*\s+/, "")) || findFood(p))) return teile;
  }
  const kurz = m ? null : /^(.+?)\s+(?:kaufen|holen|besorgen)\s+auf\s+(?:die|den|meine|meinen)\s+(?:einkaufs)?(?:liste|zettel)[.!]*$/i.exec(satz) ?? /^(?!.*\?)(?!.*\b(?:steht|stehen|ist|sind|was|gib|zeig\w*|lösch\w*|nimm|streich\w*)\b)(.+?)\s+(?:mit\s+)?auf\s+(?:die|den|meine|meinen)\s+(?:einkaufsliste|einkaufszettel)(?:\s+bitte)?[.!]*$/i.exec(satz);
  if (!m && !kurz) return [];
  return (m ?? kurz!)[1]!
    .split(/\s*,\s*|\s+und\s+|\s+sowie\s+/i)
    .map((p) => p.replace(/^(?:noch|bitte|mir|auch)\s+/i, "").replace(/\s+(?:kaufen|holen|besorgen|einkaufen)$/i, "").trim())
    .filter((p) => p.length >= 2 && p.length <= 60)
    .slice(0, 20);
}

function extractMl(input: string): number | null {
  const text = foldUmlauts(input.toLowerCase());
  const zahl = "(\\d+(?:[.,]\\d+)?|" + Object.keys(NUMBER_WORDS).join("|") + ")";

  const direct = new RegExp(`${zahl}\\s*(ml|milliliter|liter|l)\\b`).exec(text);
  if (direct) {
    const amount = parseAmount(direct[1]);
    const unit = direct[2] ?? "ml";
    if (amount !== null) return Math.round(amount * (unit === "ml" || unit === "milliliter" ? 1 : 1000));
  }

  const count = new RegExp(`${zahl}\\s*(${foldUmlauts("gläser|glas|flaschen|flasche|liter")})`).exec(text);
  if (count) {
    const amount = parseAmount(count[1]);
    const unit = count[2] ?? "glas";
    const perUnit = unit.startsWith("flasche") ? 500 : unit === "liter" ? 1000 : 250;
    if (amount !== null) return Math.round(amount * perUnit);
  }

  // "Ein Wasser getrunken" ist ein Glas.
  const wasser = new RegExp(`\\b${zahl} (?:stilles )?wasser\\b`).exec(text);
  if (wasser) {
    const anzahl = parseAmount(wasser[1]);
    if (anzahl !== null && anzahl <= 6) return Math.round(anzahl * 250);
  }

  for (const [pattern, ml] of ML_PER_UNIT) {
    if (pattern.test(text)) return ml;
  }
  return null;
}

/**
 * Liest eine Wiegung aus dem Satz.
 *
 * Nur wenn wirklich von Wiegen oder Gewicht die Rede ist. Sonst würde
 * "ich hatte 80 g Reis" als Wiegung durchgehen.
 */
function extractGewicht(text: string): number | null {
  // "86,2 kg" allein ist eine Wiegung. Der Schnellweg schickt genau diese Sätze hierher.
  const nackt = /^(?:heute|jetzt|gerade|morgens)?\s*\d{2,3}(?:[.,]\d)?\s*(?:kg|kilo)[.! ]*$/.test(text);
  const hab = /^(?:ich )?(?:hab|habe|bin bei|bin auf) (?:heute |jetzt |gerade )?\d{2,3}(?:[.,]\d)?\s*(?:kg|kilo)(?: heute| morgens?| morgen| frueh| gerade| jetzt)*[.! ]*$/.test(text);
  if (!nackt && !hab && !pattern("wiege", "gewogen", "gewicht", "waage").test(text)) return null;
  // "Mein Zielgewicht ist 84 kg" oder "ich will 80 kilo wiegen" ist keine
  // Wiegung. Beides ging im Betrieb als Messwert in den Tag und damit in
  // Grundumsatz, Protein und Trend.
  if (pattern("ziel", "wunsch", "geschafft", "bankdr", "gehoben", "runter auf", "kommen auf", "abnehmen auf", "zunehmen auf").test(text) || istAbsicht(text)) return null;
  const match = /(\d{2,3}(?:[.,]\d)?)\s*(kg|kilo)/.exec(text) ?? /(\d{2,3}(?:[.,]\d)?)/.exec(text);
  if (!match) return null;
  const wert = Number(match[1]!.replace(",", "."));
  return Number.isFinite(wert) && wert >= 30 && wert <= 300 ? Math.round(wert * 10) / 10 : null;
}

/**
 * Liest eine absolvierte Trainingseinheit aus dem Satz.
 *
 * Die Art entscheidet die Wortliste, nicht das Modell. Dieser Nutzer spielt
 * Volleyball und macht Krafttraining, beides steht damit im Regelweg. Ohne
 * erkannte Dauer wird nichts geraten: die Dauer geht in das Balance Board und
 * in den Wasserbedarf, und eine erfundene Stunde verschiebt beides.
 *
 * "Athletiktraining" ist bei diesem Nutzer Arbeit und kein eigenes Training,
 * dieselbe Trennung wie in `packages/core/src/balance.ts`. Wer seine
 * Kundenstunden als eigene Einheiten gezaehlt bekommt, hat eine Statistik, die
 * ihn anluegt.
 */
/** Sportarten und Wörter für eine Einheit, die mit einer Dauer daneben für sich stehen. */
/** "Lösch das Schwimmen": ohne so einen Termin ist das Training von heute gemeint. */
const LOESCH_SPORT = /\b(schwimmen|lauf|laufen|joggen|wandern|wanderung|rad|radfahren|radtour|yoga|volleyball|fussball|basketball|handball|tennis|boxen|klettern|bouldern|rudern|spinning)\b/;
const SPORT_NOMEN = /\b(volleyball|fussball|basketball|handball|tennis|badminton|yoga|pilates|spinning|radfahren|fahrrad|laufen|joggen|schwimmen|wandern|boxen|klettern|bouldern|rudern|gym|training|krafttraining|workout|crosstrainer|cardio|hiit|dehnen|mobility|stretching|push|pull|beine|oberkoerper|unterkoerper|ganzkoerper)\b/;

function trainingAus(text: string): { art: string; minuten: number } | null {
  if (istAbsicht(text)) return null;
  if (pattern("athletiktraining", "kunde", "kundin", "klient", "coaching gegeben").test(text)) return null;

  // "Ich war 2 Stunden Volleyball spielen" steht im Infinitiv, nicht im
  // Partizip. Beide Formen kommen vor, und ein Vorhaben faengt istAbsicht
  // oben schon ab, deshalb ist der Infinitiv hier ungefaehrlich.
  const gemacht = pattern("trainiert", "training gemacht", "im gym", "im studio", "fitnessstudio", "war trainieren",
    "krafttraining", "beintag", "(bein|ruecken|brust|arm|schulter|po|beine|bauch|push|pull)[ -]?training", "oberkoerper", "unterkoerper", "ganzkoerper",
    "gespielt", "spielen", "workout", "einheit gemacht", "gedehnt",
    "dehnen", "joggen", "gejoggt", "gewandert", "wandern", "gerudert", "gebouldert", "geklettert", "geboxt", "laufen", "gelaufen", "schwimmen", "geschwommen", "geradelt", "(rad|fahrrad) gefahren", "war .{0,30}(rad|fahrrad) ?fahren").test(text)
    // "War heute 90 Minuten Volleyball" hat kein Verb der Tätigkeit. Eine
    // Sportart mit war, hatte oder hab ist trotzdem vorbei.
    || (pattern("volleyball", "fussball", "basketball", "handball", "tennis", "yoga", "spinning", "radfahren").test(text)
      && /\b(war|waren|hatte|hab|habe|bin|gemacht)\b/.test(text))
    // "2 Stunden Volleyball", "Training beendet nach 75 Minuten": knapp gesagt, trotzdem vorbei.
    || (SPORT_NOMEN.test(text) && !/\?/.test(text) && !/\b(morgen|uebermorgen|nachher|gleich|spaeter|heute abend|naechste\w*|jede\w*|immer|will|moechte|muss|soll\w*|nur|zeit|ab|um \d|\d ?uhr|plan\w*|dauert)\b/.test(text)
      && (/\b(fertig|beendet|vorbei|geschafft|durch)\b/.test(text) || text.split(/\s+/).length <= 6));
  if (!gemacht && !/\b(trag|notier|track|logg|schreib)\w*\b.*\btraining\b/.test(text)) return null;

  const art = pattern("volleyball", "fussball", "basketball", "handball", "tennis", "mannschaft").test(text) ? "team_sport"
    // "rad" als Wort: in "gerade" steckt es auch, und Beine im Gym galten als Ausdauer.
    : /laufen|joggen|gejoggt|cardio|hiit|wandern|gewandert|\brudern|gerudert|\brad\b|radfahren|fahrrad|geradelt|spinning|schwimmen|geschwommen|crosstrainer|ergometer/.test(text) ? "cardio"
      : pattern("mobility", "gedehnt", "dehnen", "stretching", "pilates", "beweglichkeit", "yoga").test(text) ? "mobility"
        : "strength";

  // "War beim Volleyball von 20 bis 22 Uhr": die Dauer steht in den Uhrzeiten.
  const z = zeitAusSatz(text);
  const minuten = dauerAus(text) ?? (z?.bis ? z.bis - z.von : null);
  return minuten === null ? null : { art, minuten: Math.min(480, minuten) };
}

/**
 * Liest die drei Zahlen des Mittags Check-ins aus dem Satz.
 *
 * Die Erinnerung um 14:00 fragt nach Energie, Konzentration und Saettigung,
 * je 1 bis 10. Wer darauf "7 6 8" antwortet, hat den Bogen beantwortet, und
 * ohne diesen Pfad braucht genau diese taegliche Antwort ein Modell.
 *
 * Genau drei Zahlen. Bei zwei oder vier ist die Zuordnung geraten, und ein
 * geratener Wert steht spaeter im Verlauf wie eine echte Antwort. Beschriftete
 * Zahlen schlagen die Reihenfolge: wer "Energie 7, Saettigung 4" schreibt,
 * meint nicht Konzentration 4.
 */
function mittagscheckAus(text: string): { energie: number; konzentration: number; saettigung: number } | null {
  const feld = (...woerter: string[]): number | null => {
    const m = new RegExp(`(?:${woerter.map(foldUmlauts).join("|")})\\D{0,4}(\\d{1,2})`).exec(text);
    const wert = m ? Number(m[1]) : NaN;
    return Number.isFinite(wert) && wert >= 1 && wert <= 10 ? wert : null;
  };
  const energie = feld("energie", "kraft");
  const konzentration = feld("konzentration", "fokus");
  const saettigung = feld("saettigung", "satt", "hunger");
  if (energie !== null && konzentration !== null && saettigung !== null) {
    return { energie, konzentration, saettigung };
  }

  // Ohne Beschriftung gilt die Reihenfolge der Frage. Nur wenn wirklich drei
  // Zahlen dastehen und sonst kaum Text: "ich hab 7 von 10 Stunden geschlafen"
  // ist keine Antwort auf den Bogen.
  if (!pattern("check", "energie", "konzentration", "saettigung", "fokus").test(text)
    && text.replace(/[^a-z]/g, "").length > 12) return null;
  const zahlen = (text.match(/\b(10|[1-9])\b/g) ?? []).map(Number);
  if (zahlen.length !== 3) return null;
  return { energie: zahlen[0]!, konzentration: zahlen[1]!, saettigung: zahlen[2]! };
}

/**
 * Liest gebuchte Zeit fuer das Balance Board aus dem Satz.
 *
 * Das Board misst aus drei Quellen, und dieser Weg ist die dritte: erzaehlte
 * Zeit. Der Kalender dieses Nutzers enthaelt fast nur Kundentermine, ohne
 * diese Quelle behauptet das Board, er haette ausser arbeiten nichts getan.
 *
 * Die Wortlisten sind kurz und eindeutig, dieselbe Regel wie in
 * `packages/core/src/balance.ts`: ein Wort, das in zwei Bereiche passen
 * koennte, gehoert in keinen. Eine falsche Zuordnung erzeugt eine Zahl, der
 * man glaubt.
 */
function zeitAus(text: string): { bereich: string; minuten: number; was: string } | null {
  if (istAbsicht(text)) return null;
  const gebucht = pattern("verbracht", "gearbeitet", "zeit mit", "war mit", "gebraucht fuer",
    "coaching", "kundentermin", "meeting", "besprechung",
    "beschaeftigt", "gelernt", "telefoniert", "entspannt", "spazieren", "meditiert",
    "gelesen", "gezockt").test(text);
  if (!gebucht) return null;

  const bereich = pattern("familie", "schwester", "eltern", "mutter", "vater", "freundin", "partnerin", "date").test(text) ? "beziehung"
    : pattern("gelernt", "kunde", "kundin", "gearbeitet", "buero", "angebot", "content", "akquise", "coaching", "meeting", "besprechung").test(text) ? "karriere"
      : pattern("meditiert", "therapie", "spaziergang", "spazieren", "entspannt", "geschlafen").test(text) ? "wellbeing"
        : pattern("gelesen", "gezockt", "serie", "film", "hobby", "fuer mich").test(text) ? "me_time"
          : null;
  if (!bereich) return null;

  const dauer = dauerAus(text);
  if (dauer === null) return null;
  return { bereich, minuten: dauer, was: "" };
}

/**
 * Eine Dauer aus dem Satz, in Minuten.
 *
 * Erst Stunden, dann Minuten. "2 Stunden Volleyball" ist die haeufigste Form
 * bei diesem Nutzer, und eine reine Minutensuche liest daraus die 2.
 * Ohne erkannte Dauer kommt null zurueck und nicht ein Standardwert: eine
 * geratene Stunde verschiebt das Balance Board und den Wasserbedarf.
 */
function dauerAus(roh: string): number | null {
  // "Vor 60 Minuten trainiert" sagt, wann es war, und nicht, wie lange.
  const text = roh.replace(/\bvor (?:etwa |ca |rund |gut |knapp )?[\w,.]+ (?:stunden?|std|h|minuten?|min)\b/g, " ");
  const zahl = "(\\d+(?:[.,]\\d+)?|" + Object.keys(NUMBER_WORDS).join("|") + ")";
  const stunden = new RegExp(`${zahl}\\s*(?:gute|knappe|ganze|volle|gut|knapp)?\\s*(stunden|stunde|std|h)\\b`).exec(text);
  if (stunden) {
    const wert = parseAmount(stunden[1]);
    if (wert !== null && wert > 0 && wert <= 12) return Math.round(wert * 60);
  }
  const minuten = new RegExp(`${zahl}\\s*(minuten|minute|min)\\b`).exec(text);
  if (minuten) {
    const wert = parseAmount(minuten[1]);
    if (wert !== null && wert >= 5 && wert <= 720) return Math.round(wert);
  }
  return null;
}

/** Liest "für fünf Tage" oder "für eine Woche" aus dem Satz. */
function extractTage(text: string): number | undefined {
  if (pattern("woche").test(text)) return 7;
  const zahl = "(\\d{1,2}|" + Object.keys(NUMBER_WORDS).join("|") + ")";
  const match = new RegExp(`${zahl}\\s*tage`).exec(text);
  if (!match) return undefined;
  const amount = parseAmount(match[1]);
  return amount !== null && amount >= 1 && amount <= 14 ? Math.round(amount) : undefined;
}

function extractScore(text: string, pattern: RegExp): number | undefined {
  const match = pattern.exec(text);
  if (!match) return undefined;
  const value = Number(match[1]);
  return Number.isFinite(value) && value >= 1 && value <= 10 ? value : undefined;
}
