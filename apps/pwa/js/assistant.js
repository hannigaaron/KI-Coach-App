import { austauschAus, zutatTauschen } from "./essen-tausch.js";
import { meinPlanFuerTag, meinPlanLesen, meinPlanSetzen } from "./mein-wochenplan.js";
import { zutatPasst, mahlzeitSumme, planEinkauf, planMahlzeitSetzen, planPostenText, planSchnitt, plantageText } from "@daevo/core";
import {
  Agent, AnthropicProvider, Coach, checkinKarte, karteText, addiere, buildShoppingList, cacheQuote, denktiefe, dollarText,
  einstufeAufgabe, einstufungText, ersparnis, extractGrams, parseMealOffline, HAIKU, NICHT_GESPEICHERT, fehlerErklaerung, hochrechnung, kopfLeeren, kopfText, leereSumme,
  hoerfehlerBeheben, mahlzeitAusFoto, modellFuerBilder, naehrwerteImNetz, produktPerBarcode, produkteSuchen, summiere, vorratAusFoto,
  todoistAbhaken, todoistAnlegen, todoistAufgaben, todoistIdVon, todoistWiederOeffnen, PERSONA_TEILE, IDEEN_FRAGE, belegteZutaten, fremdeZutaten, genannterVorrat, gleichesLebensmittel, vorratsplanBauen, vorratsplanText,
} from "@daevo/coach";
import { aktivitaetFinden, verbrauchSchaetzen, artAusSatz, mahlzeitInfo, artVon, mahlzeitenTeilen, ZUTATEN, vorratTrifft, zyklusStand, essenszeitAus, foldUmlauts, schlafZiel, wochenrueckblick, wochenbeginn, wochenschnitt, wochenschnittText, tagKurz, tagStand, rueckblickArt, periodeBeenden, periodeBeginnen, suchWoerter, symptomUmschalten, trefferWerten, zyklusText, SYMPTOME, uebungErlaubt, vorausblick, vorausblickText, vorausblickUhrzeit, tagesessen, tagesessenText, trainingAusProfil, tagesbriefing, freienPlatzFinden, platzText, tagLang, tagWort, tagAufloesen, istNacht, tagVerschieben, tagAusText, aufgabeStufe, vernachlaessigteBereiche, bereichDerAufgabe, familienNamenAus, anheben, bekannteUebungen, einzeltrainingBauen, abdeckungsLuecken, FOKUS_NAME, alternativen, planNachrechnen, positionFuer, regeneration, regenText, koerperlage, koerperlageText,
} from "@daevo/core";
import { REGIONEN } from "./muskelkarte.js";
import { katerAusSatz, katerTage, katerUmschalten, regenTrainings, regenAngaben } from "./regeneration-daten.js";
import { trainingsTageAusQuellen } from "./luecke.js";
import { UEBUNGEN } from "./uebungen-daten.js";
import { GERAETE, uebungenFiltern } from "./uebungen.js";
import {
  MAX_EIGENE,
  planAendern,
  trainingsplanText,
  standardAenderungAus,
  erinnerungFehler,
  erinnerungVorbei,
  erinnerungZeile,
  istEinmalig,
  MAX_EINMALIG,
  tageText,
  wannText,
  MAHLZEITEN,
  artZurUhrzeit,
  istMahlzeitArt,
  empfehlungText,
  rezeptEmpfehlungen,
  abendAbschluss,
  balance,
  balanceEmpfehlung,
  balanceText,
  checkinText,
  checkinVergleich,
  doppeltText,
  ordnerFuerGespraech,
  ordnerName,
  sucheGespraeche,
  titelVon,
  bereichVon,
  buildDailyReminders,
  muster,
  musterText,
  trainingsplanAusKalender,
  widersprueche,
  widerspruchText,
  energieBefund,
  energieAnalyse, ursachenFinden,
  restText,
  energieBefundText,
  mittagsBefund,
  morgenBriefing,
  planText,
  priorisiere,
  restDesTages,
  tagesablauf,
  tagesablaufText,
  termineAmTag,
  termineAusIcs,
  uhrzeit as uhrzeitVon,
  wochenText,
  currentStreak,
  energyBreakdown,
  macroTargets, aktivitaetsZuschlag,
  remainingBudget,
  scoreDay,
  estimateTdee,
  BEREICH_NAME,
  naehrwerteFuer,
  offeneMahlzeiten,
  mengeSetzen,
  ohneDoppelte,
  plausibelPruefen,
  plausibelText,
  portionsVorschlag,
  setzeAusnahme,
  tagesrandFuer,
  wachMinutenAm,
  wachMinutenAus,
  produktText,
  skalierbar,
  standardZumNachhaken,
  standardsStatus,
  verteileRest,
  tagesnutzung,
  suggestStandards,
  targetCorrection,
  waterTargetMl,
  weightTrend,
  belastung,
  belastungText,
  bereitschaft,
  bereitschaftText,
  bericht,
  berichtText,
  zeitplan,
  feierabendFuerTag,
  nachTerminText,
  darfNachFeierabend,
  abendplan,
  stundenText,
  zeitplanText, feiertag, feiertagsplan, feiertagText,
  lueckenOhne,
  wochenplan,
  wochenplanText,
  trainingAnpassen,
  anpassungText,
  letzteEinheit,
  steigerung,
  essensplanBauen,
  essensplanText,
  essensplanAnpassen,
  essensplanMonat,
  REZEPTE as REZEPTE_ALLE,
  aenderungsSchluessel,
  personenBereinigen,
} from "@daevo/core";
import { brain } from "./brain.js";
import { nativHolen } from "./nativ.js";
import { KONFIG, istNativ } from "./konfig.js";
import { kontoSicherstellen, kontoToken } from "./konto.js";
import { kiErlaubt } from "./einwilligung.js";
import { funktionFrei } from "./abo-funktionen.js";
import { NACHTRAG_TAGE, tageZurueck } from "./exif.js";
import { taeglichFinden, taeglichName, taeglichWann, ohneKleineZusaetze, tagErfasst } from "@daevo/core";
import { taeglichAnlegen, taeglichEintragen, taeglichListe, taeglichSchreiben } from "./taeglich.js";
import { schlafUrsachen, supplementLoeschen, supplementSpeichern, supplementText, supplementsBereinigen, supplementsNachZeit, zeitNormal } from "@daevo/core";
import { kalenderTrainingArt, kalenderTrainingMerken, titelSchluessel, ART_NAME as ART_NAME_KAL } from "./kalender-training.js";
import { eigeneLebensmittel, eigenerPosten, eigenesIn, lebensmittelSpeichern, rezeptGrenze, rezeptIn, rezeptPosten, rezeptSpeichern } from "./bibliothek.js";
import { essensTag, newId, nowTime, store, todayIso } from "./storage.js";
import { aktiverPlan, bestellteEinheit, planEinheitFuer } from "./vorhaben.js";
import { sessionsMitAenderung, tagAenderung } from "./tag-aenderung.js";
import { ausDemPlan } from "./plan-gegessen.js";
import { ART_WORT, antwortLesen, entwurfArt, entwurfTrotzdem, entwuerfeFuersModell, entwuerfeImGespraech, entwurfAendern, entwurfEintragen, entwurfNach, entwurfSammler, entwurfSatz, entwurfVerwerfen } from "./entwurf.js";
import { gespeicherterPlan, uebungParameterSetzen } from "./plaene.js";
import { nachtWert, schlafBasis } from "./schlafbasis.js";
import { naechteAusSpeicher, ursachenText } from "./schlafursachen.js";
import { LAST_EINHEITEN, MENGE_EINHEITEN, masseAus } from "./masse.js";
const LAST_NAME = Object.fromEntries(Object.entries(LAST_EINHEITEN).map(([k, v]) => [k, v.name]));
const MENGE_NAME = Object.fromEntries(Object.entries(MENGE_EINHEITEN).map(([k, v]) => [k, v.name]));
import { randMitKalender, spaeterTerminFuer } from "./mitteilungen.js";

const WEEKDAYS = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];

function provider({ ohneZaehlung = false } = {}) {
  const settings = store.getSettings();
  // Steht eine eigene Adresse in der Konfiguration, läuft die Anfrage über den
  // eigenen Server. Der hält den Schlüssel als Geheimnis, im Browser liegt
  // keiner. Genau deshalb kann die Fassung für Nutzer ohne Eingabe reden.
  const ueberServer = Boolean(KONFIG.chatUrl);
  // Ohne Einwilligung geht über den Server nichts an die KI. Ein Anbieter
  // ohne Ziel meldet sich als nicht verfügbar, und der Agent nimmt den
  // Regelweg. Eine Sperre an einer einzigen Stelle statt an jedem Aufruf:
  // ein vergessener Aufruf wäre eine Übermittlung ohne Erlaubnis.
  if (ueberServer && !kiErlaubt(settings, KONFIG)) {
    return new AnthropicProvider({ model: settings.model || "claude-sonnet-5-5", onVerbrauch: zaehleVerbrauch });
  }
  return new AnthropicProvider({
    apiKey: settings.apiKey || undefined,
    baseUrl: ueberServer ? KONFIG.chatUrl : undefined,
    // Der Server zählt je Konto. Ohne Schlüssel gilt die Grenze für alle.
    kontoToken: ueberServer ? kontoToken : undefined,
    // Rückfallmodell. Welches Modell eine einzelne Nachricht wirklich
    // bekommt, entscheidet der Agent je Modus und überschreibt das hier.
    model: settings.model || "claude-sonnet-5-5",
    // Der Kopf für den Direktzugriff aus dem Browser gehört nur auf den
    // direkten Weg. Über den eigenen Server wäre er sinnlos und irreführend.
    browserAccess: !ueberServer,
    timeoutMs: 90000,
    onVerbrauch: zaehleVerbrauch,
    ohneZaehlung,
  });
}

/**
 * Wie die neue Suche von Open Food Facts erreicht wird. In der iPhone App
 * direkt über iOS, `nativHolen`, im Browser über den eigenen Worker, siehe
 * workers/push/src/produkt.ts. Ohne beides bleiben die Wege mit CORS Kopf.
 */
/** Die Regeneration je Muskel jetzt, als Text für den Coach. */
export function regenAktuell() {
  const st = store.getSettings();
  return regenText(regeneration(regenTrainings(store), Date.now(), regenAngaben(st, todayIso())), REGIONEN);
}

export function offOptionen() {
  if (istNativ()) return { fetchImpl: (url) => nativHolen(url).catch(() => fetch(url)) };
  const proxy = (KONFIG.chatUrl || "").replace(/\/+$/, "");
  return proxy ? { proxy } : {};
}

/** Höchstens so viele gemerkte Produkte. Je Produkt rund 300 Byte. */
const PRODUKTE_GRENZE = 300;

/**
 * Sucht in den schon gefundenen Produkten. Ein Treffer zählt nur, wenn alle
 * Wörter der Suche passen und die Marke stimmt: "ESN Whey" darf nicht den
 * gemerkten ESN Rice Pudding bringen.
 */
function gemerktesProdukt(suche) {
  const liste = store.getSettings().produkte || [];
  if (!liste.length) return [];
  const schluessel = suchWoerter(suche).join(" ");
  const genau = liste.find((e) => e.suche === schluessel);
  if (genau) return [{ produkt: { ...genau.produkt, quelle: "gemerkt" }, einwaende: [] }];
  const w = trefferWerten(suche, liste.map((e) => e.produkt)).find((x) => x.passung === 1 && x.markeStimmt);
  return w ? [{ produkt: { ...w.produkt, quelle: "gemerkt" }, einwaende: [] }] : [];
}

/** Ein eigenes Lebensmittel als Produkt, damit das Nachschlagen es wie jedes andere behandelt. */
function eigenesProdukt(suche) {
  const s = store.getSettings();
  const l = eigenesIn(suche, s) || eigeneLebensmittel(s).find((x) => foldUmlauts(x.name.toLowerCase()) === foldUmlauts(String(suche).toLowerCase().trim()));
  if (!l) return [];
  return [{ produkt: { barcode: `eigen-${l.id}`, name: l.name, marke: "", menge: "", per100: l.per100, portionG: l.portionG, quelle: "eigen" }, einwaende: [] }];
}

function produktMerken(suche, produkt) {
  if (produkt.quelle === "gemerkt" || produkt.quelle === "eigen") return;
  const settings = store.getSettings();
  const schluessel = suchWoerter(suche).join(" ");
  const liste = (settings.produkte || []).filter((e) => e.suche !== schluessel && e.produkt.barcode !== produkt.barcode);
  liste.unshift({ suche: schluessel, produkt, am: todayIso() });
  store.setSettings({ ...settings, produkte: liste.slice(0, PRODUKTE_GRENZE) });
}

/**
 * Name und gemerkte Anleitung einer Übung, die nicht in der Datenbank
 * steht. Der Name steht dort, wo die Übung herkommt: im Plan, im Training
 * für heute, im laufenden Training oder im Protokoll.
 */
export function eigeneUebungQuelle(id) {
  if (!String(id).startsWith("eigen-")) return null;
  const s = store.getSettings();
  let name = "";
  const suchen = (x) => {
    if (name || !x || typeof x !== "object") return;
    if (Array.isArray(x)) { for (const y of x) suchen(y); return; }
    if ((x.id === id || x.uebung === id) && typeof x.name === "string" && x.name) { name = x.name; return; }
    for (const v of Object.values(x)) if (v && typeof v === "object") suchen(v);
  };
  suchen([s.plan, s.heuteTraining, s.trainingEntwurf, s.heuteVerlauf, s.planKurz, s.trainingslog]);
  if (!name) name = id.slice(6).replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
  return { name, info: (s.uebungInfos || {})[id] ?? null };
}

/** Was bei einer Übung heute dran ist. Im anderen Gym nichts: dort gelten die Gewichte von zu Hause nicht. */
function heuteDran(log, p, tag) {
  return store.getSettings().anderesGym === tag ? null : steigerung(letzteEinheit(log, p.id, tag), p.wdh, p.reserve);
}

/** Ob heute, oder an einem früheren Tag, in einem anderen Gym trainiert wird. */
export function anderesGymAn(tag = todayIso()) {
  const s = store.getSettings();
  return s.anderesGym === tag || (s.trainingslog || []).some?.((e) => e.datum === tag && e.anderesGym) || false;
}

/**
 * Schaltet das andere Gym für einen Tag. Heute gilt es für alles, was noch
 * kommt, und nur heute: ein vergessener Schalter würde sonst wochenlang jeden
 * Fortschritt verschlucken. Was an dem Tag schon im Protokoll steht, geht mit.
 */
export function anderesGymSetzen(an, tag = todayIso()) {
  const s = store.getSettings();
  let saetze = 0;
  const trainingslog = (Array.isArray(s.trainingslog) ? s.trainingslog : []).map((e) => {
    if (e.datum !== tag) return e;
    saetze += e.saetze?.length ?? 0;
    const { anderesGym: _alt, ...rest } = e;
    return an ? { ...rest, anderesGym: true } : rest;
  });
  store.setSettings({ ...s, trainingslog, ...(tag === todayIso() ? { anderesGym: an ? tag : null } : {}) });
  return saetze;
}

/** Ob eine vorgeschlagene Einheit auch trainiert wurde: vier von fünf Übungen stehen an dem Tag oder am Tag danach im Protokoll. */
function einheitGemacht(v, log) {
  const ids = (v.einheit?.positionen ?? []).map((p) => p.id);
  if (!ids.length) return false;
  const danach = tagPlusIso(v.tag, 1);
  const da = new Set(log.filter((e) => e.datum === v.tag || e.datum === danach).map((e) => e.uebung));
  return ids.filter((id) => da.has(id)).length >= ids.length * 0.8;
}

/** Eigene Übungen haben kein Bewegungsmuster in der Datenbank. Der Name verrät es meist. */
const MUSTER_AUS_NAME = [
  [/beinbeug|leg ?curl/, "knee_flexion", "beine", "isolation"], [/beinstreck|leg ?ext/, "knee_dominant", "beine", "isolation"],
  [/wade/, "calves", "beine", "isolation"], [/kreuzheb|hip ?thrust|hüftheb|glute/, "hip_dominant", "beine", "compound"],
  [/ausfallschritt|split ?squat|lunge/, "unilateral_legs", "beine", "compound"], [/beinpress|kniebeug|squat/, "knee_dominant", "beine", "compound"],
  [/trizeps|pushdown|french|skull/, "elbow_extension", "arme", "isolation"], [/curl|bizeps/, "elbow_flexion", "arme", "isolation"],
  [/seitheb|lateral/, "shoulder_isolation", "schultern", "isolation", "seitliche Schulter"], [/reverse ?(fly|butterfly)|hintere schulter|face ?pull/, "shoulder_isolation", "schultern", "isolation", "hintere Schulter"],
  [/butterfly|fly|fliegende|crossover/, "chest_isolation", "brust", "isolation"], [/schulterdr|shoulder ?press|military/, "vertical_push", "schultern", "compound"],
  [/schrägbank|incline/, "incline_push", "brust", "compound"], [/bankdr|brustpress|chest ?press/, "horizontal_push", "brust", "compound"],
  [/latzug|klimmz|pull ?down|pull ?up/, "vertical_pull", "rücken", "compound"], [/ruder|row/, "horizontal_pull", "rücken", "compound"],
];
/** Eigene Übungen aus dem Protokoll in der Form, die der Planer versteht. Was der Name nicht verrät, bleibt draussen. */
function eigeneFuerPlan(bekannt) {
  return Object.keys(bekannt).filter((id) => id.startsWith("eigen-")).flatMap((id) => {
    const { name } = eigeneUebungQuelle(id);
    const m = MUSTER_AUS_NAME.find(([re]) => re.test(name.toLowerCase()));
    return m ? [{ id, name, pattern: m[1], gruppe: m[2], primaryMuscles: m[4] ? [m[4]] : [], secondaryMuscles: [], equipment: "machine", level: "beginner", mechanics: m[3], repRange: "" }] : [];
  });
}

const diktatGeprueft = new Map();
/**
 * Ein diktierter Satz ohne Hörfehler, siehe `hoerfehler.ts`. Zählt nicht als
 * Nachricht. Ohne KI, ohne Netz oder nach `maxMs` kommt der Satz zurück, wie
 * er war: niemand wartet auf eine Rechtschreibprüfung.
 */
export async function diktatVerbessern(text, { maxMs = 4000 } = {}) {
  const t = String(text ?? "").trim();
  const p = provider({ ohneZaehlung: true });
  if (!t || !p.available || globalThis.navigator?.onLine === false) return t;
  // Beim Sprechen wird in jeder Pause schon geprüft. Das Senden wartet dann
  // auf dieselbe Anfrage, statt eine zweite zu stellen.
  if (!diktatGeprueft.has(t)) {
    if (diktatGeprueft.size > 40) diktatGeprueft.clear();
    diktatGeprueft.set(t, hoerfehlerBeheben(p, t, { woerter: diktatEigene() }));
  }
  return Promise.race([diktatGeprueft.get(t), new Promise((ok) => setTimeout(() => ok(t), maxMs))]);
}

/** Wörter, die dieser Nutzer oft sagt: was er verbessert hat, seine Übungen der letzten Wochen, eigene Lebensmittel. */
export function diktatEigene() {
  const s = store.getSettings();
  const log = Array.isArray(s.trainingslog) ? s.trainingslog : [];
  const uebungen = [...new Set(log.slice(-60).reverse().map((e) => e.uebung))]
    .map((id) => UEBUNGEN.find((u) => u.id === id)?.name).filter(Boolean);
  return [...new Set([...Object.values(s.hoerfehler || {}).reverse().slice(0, 12), ...uebungen.slice(0, 20), ...eigeneLebensmittel(s).map((l) => l.name).slice(0, 12)])];
}

/** Merkt sich, was der Nutzer nach dem Diktat verbessert hat. Höchstens 200 Paare, die ältesten fallen weg. */
export function hoerfehlerMerken(paare) {
  const neu = Object.entries(paare ?? {});
  if (!neu.length) return false;
  const s = store.getSettings();
  const alle = { ...(s.hoerfehler || {}) };
  for (const [falsch, richtig] of neu) { delete alle[falsch]; alle[falsch] = richtig; }
  store.setSettings({ ...s, hoerfehler: Object.fromEntries(Object.entries(alle).slice(-200)) });
  return true;
}

const ANLEITUNG_SCHEMA = {
  type: "object",
  properties: {
    steps: { type: "array", items: { type: "string" }, description: "Drei bis vier kurze Schritte zur Ausführung, je ein Satz, in der Reihenfolge der Bewegung." },
    achtung: { type: "string", description: "Der häufigste Technikfehler und wie man ihn vermeidet, ein Satz." },
    muskeln: { type: "array", items: { type: "string" }, description: "Hauptmuskeln auf Deutsch, höchstens drei." },
    wdh: { type: "string", description: "Üblicher Wiederholungsbereich, etwa 8-12." },
  },
  required: ["steps", "achtung", "muskeln"],
};

/**
 * Die Anleitung zu einer eigenen Übung, einmal vom Modell geschrieben und in
 * `settings.uebungInfos` gemerkt. Ohne KI gibt es keine: eine geratene
 * Anleitung aus einem Wortmuster wäre schlimmer als keine.
 */
export async function eigeneUebungAnleitung(id, name) {
  const p = provider({ ohneZaehlung: true });
  if (!p.available) return null;
  const raw = await p.generateJson({
    system: "Du bist Personal Trainer. Beschreibe die Ausführung einer Kraftübung so, wie sie in einer Trainings App steht: kurz, klar, Deutsch, Aktiv. Erfinde keine Übung: kennst du sie nicht, gib leere Schritte zurück.",
    user: `Übung: ${name}`,
    schema: ANLEITUNG_SCHEMA,
    schemaName: "anleitung",
    modell: HAIKU,
  });
  const steps = (Array.isArray(raw?.steps) ? raw.steps : []).map((x) => String(x).trim()).filter(Boolean).slice(0, 4);
  if (steps.length < 3) return null;
  const info = {
    steps, achtung: String(raw.achtung || "").trim(),
    muskeln: (Array.isArray(raw.muskeln) ? raw.muskeln : []).map(String).slice(0, 3),
    wdh: String(raw.wdh || "").trim(),
  };
  const s = store.getSettings();
  store.setSettings({ ...s, uebungInfos: { ...(s.uebungInfos || {}), [id]: info } });
  return info;
}

// Wörter, an denen ein Markenprodukt mit Etikett zu erkennen ist. Für sie
// gilt der Wert von der Packung und nicht die Schätzung des Modells.
const MARKE_MUSTER = /\b(esn|more nutrition|myprotein|foodspring|bodylab|weider|alpro|oatly|ehrmann|milbona|barebells|grenade|quest|corny|dr\.? oetker|lindt|milka|ritter ?sport|kinder|haribo|seitenbacher|koelln|kölln|heinz|kania|nestle|nestlé|ja!|gut ?& ?günstig|rice pudding|flexpresso|clear whey)\b/i;

/** Menge und Füllwörter aus einem Posten, übrig bleibt der Name zum Suchen. */
function postenName(roh) {
  return String(roh)
    .replace(/\b\d+(?:[.,]\d+)?\s*(g|gr|gramm|kg|ml|l|liter|el|tl|esslöffel|teelöffel|messlöffel|scoops?|portionen?|stück|stk|scheiben?|handvoll|becher|packung|dose)?\b\.?/gi, " ")
    .replace(/\b(ein|eine|einen|einer|zwei|drei|vier|halbe?n?|handvoll|portion|stück|becher|packung|dose|etwa|ca|circa|ungefähr|mit|und)\b\.?/gi, " ")
    .replace(/\s+/g, " ").trim();
}

/**
 * Ein Posten, den das Modell oder die Tabelle offen gelassen hat, über die
 * Stufen, die es schon gibt: Tabelle, eigene Lebensmittel, gemerkte
 * Produkte, Open Food Facts, zuletzt die Websuche. Vorher stand "Instant
 * Rice Pudding" als "Nährwerte nicht bekannt" da, obwohl produkt_nachschlagen
 * ihn gefunden hätte. Das Eintragen hat nur nie gefragt.
 */
/** Wie lange eine Websuche nach Nährwerten höchstens dauern darf. */
const WEBSUCHE_MAX_MS = 20000;

async function postenNachschlagen(roh) {
  const tabelle = parseMealOffline(String(roh));
  if (tabelle.entries.length && !tabelle.unresolved.length) return tabelle.entries;
  const name = postenName(roh);
  if (name.length < 3) return null;
  let treffer = eigenesProdukt(name);
  if (!treffer.length) treffer = gemerktesProdukt(name);
  if (!treffer.length) treffer = await produkteSuchen(name, { anzahl: 3, ...offOptionen() }).catch(() => []);
  if (!treffer.length && provider().available) {
    // Die Websuche ist die langsamste Stufe, 20 bis 60 Sekunden. Nach 20 Sekunden
    // bleibt der Posten offen, und daevo fragt danach, statt alles aufzuhalten.
    const p = await Promise.race([
      naehrwerteImNetz(provider({ ohneZaehlung: true }), name).catch(() => null),
      new Promise((ok) => setTimeout(() => ok(null), WEBSUCHE_MAX_MS)),
    ]);
    if (p) treffer = [{ produkt: p, einwaende: [] }];
  }
  const p = treffer[0]?.produkt;
  if (!p?.per100) return null;
  produktMerken(name, p);
  const portion = portionsVorschlag(p)?.gramm ?? p.portionG ?? 100;
  const menge = extractGrams(String(roh), portion)?.grams ?? portion;
  const w = naehrwerteFuer(p, menge);
  return [{ name: `${p.marke || ""} ${p.name}`.trim(), quantity: `${Math.round(menge)} g`, ...w }];
}

/**
 * Schlägt nach, was offen ist, und ersetzt die Schätzung bei Markenprodukten
 * durch das Etikett. Höchstens fünf Abfragen je Mahlzeit.
 */
export async function offeneNachschlagen(parsed) {
  const offen = (parsed.unresolved || []).slice(0, 5);
  const neu = [];
  const bleibt = [];
  // Alle Posten gleichzeitig. Nacheinander wartete der Nutzer auf die Summe der
  // Suchen: bei fünf offenen Posten mit Websuche waren das über drei Minuten.
  const funde = await Promise.all(offen.map((roh) => postenNachschlagen(roh).catch(() => null)));
  offen.forEach((roh, i) => { if (funde[i]?.length) neu.push(...funde[i]); else bleibt.push(roh); });
  // Markenprodukte, die das Modell geschätzt hat: gilt die Packung, ersetzt
  // sie die Schätzung, die Menge bleibt.
  let ersetzt = 0;
  const kandidaten = [];
  for (const e of parsed.entries || []) {
    if (kandidaten.length < 3 && MARKE_MUSTER.test(e.name) && !tabelleKennt(e.name)) kandidaten.push(e);
  }
  const packungen = await Promise.all(kandidaten.map((e) => postenNachschlagen(`${e.quantity} ${e.name}`).catch(() => null)));
  const entries = [];
  for (const e of parsed.entries || []) {
    const i = kandidaten.indexOf(e);
    const gefunden = i >= 0 ? packungen[i] : null;
    if (gefunden?.length === 1) { entries.push({ ...gefunden[0], quantity: e.quantity }); ersetzt++; continue; }
    entries.push(e);
  }
  if (!neu.length && !ersetzt) return parsed;
  const frage = bleibt.length
    ? `Nicht eingetragen, weil ich die Nährwerte nirgends finde: ${bleibt.join(", ")}. Scann den Barcode oder nenn mir Kalorien und Protein je 100 Gramm, dann trage ich es nach.`
    : "";
  return {
    ...parsed,
    entries: [...entries, ...neu],
    unresolved: bleibt,
    followUpQuestion: offen.length ? frage : parsed.followUpQuestion,
  };
}

function tabelleKennt(name) {
  const t = parseMealOffline(`100 g ${name}`);
  return t.entries.length > 0 && !t.unresolved.length;
}

/**
 * Setzt die eigenen Lebensmittel ein. Das Modell kennt "Omas Kuchen" nicht
 * und schätzt, der Regelweg kennt es auch nicht und lässt es weg. Was der
 * Nutzer selbst mit Werten angelegt hat, gilt deshalb vor beidem: bei einem
 * Posten mit demselben Namen werden die Werte aus der eigenen Liste
 * gerechnet, und was der Regelweg nicht zuordnen konnte, wird dort gesucht.
 */
export function mitEigenenLebensmitteln(parsed, settings, satz = "") {
  if (!eigeneLebensmittel(settings).length) return parsed;
  const gramm = (text, l) => extractGrams(String(text || ""), l.portionG ?? 100)?.grams ?? l.portionG ?? 100;
  const ersetzt = [];
  // Heisst ein eigenes Lebensmittel "Omas Kuchen" und steht das im Satz, hat der
  // Regelweg daraus den Tabelleneintrag "Kuchen" gemacht. Der Satz weiss es
  // besser: ein Eintrag, dessen Wörter alle im Namen des eigenen stehen, ist
  // dieses Lebensmittel und kein Kuchen aus der Tabelle.
  const imSatz = satz ? eigenesIn(satz, settings) : null;
  const woerter = (t) => foldUmlauts(String(t)).toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(" ").filter(Boolean);
  const entries = parsed.entries.map((e) => {
    let l = eigenesIn(e.name, settings);
    if (!l && imSatz) {
      const eigenW = new Set(woerter(imSatz.name));
      const w = woerter(e.name);
      if (w.length && w.every((x) => eigenW.has(x))) l = imSatz;
    }
    if (!l) return e;
    ersetzt.push(l.name);
    const p = eigenerPosten(l, gramm(e.quantity, l));
    return { ...e, name: l.name, quantity: p.quantity, kcal: p.kcal, proteinG: p.proteinG, fatG: p.fatG, carbsG: p.carbsG };
  });
  const offen = [];
  for (const stueck of parsed.unresolved || []) {
    const l = eigenesIn(stueck, settings);
    if (l && !entries.some((e) => e.name === l.name)) {
      const { eigen: _e, ...p } = eigenerPosten(l, gramm(stueck, l));
      entries.push(p);
      ersetzt.push(l.name);
    } else offen.push(stueck);
  }
  if (!ersetzt.length) return parsed;
  return { ...parsed, entries, unresolved: offen, followUpQuestion: offen.length ? parsed.followUpQuestion : "" };
}

/**
 * Gespeicherte Rezepte gelten vor jeder Schätzung. Der Satz geht in zwei
 * Teile: was ein Rezept ist, kommt mit den hinterlegten Mengen, und was
 * übrig bleibt, geht wie sonst durch das Modell. Das Modell sieht den Namen
 * des Rezepts nie und kann deshalb weder Zutaten erfinden noch nach ihnen
 * fragen. Die Rückfrage ist eine einzige, ob die Menge wie immer war.
 */
const FUELLWORTE = new Set(["ich", "hab", "habe", "hatte", "heute", "gestern", "morgen", "fruh", "frueh", "mittag", "abend", "nachmittag", "vormittag", "fruhstuck", "fruehstueck", "mittagessen", "abendessen", "zum", "zu", "zur", "als", "mein", "meine", "meinen", "meinem", "meiner", "das", "die", "der", "den", "dem", "rezept", "gegessen", "gefruehstueckt", "gegessen", "gehabt", "und", "noch", "dazu", "es", "gab", "gerade", "grad", "eben", "vorhin", "um", "uhr", "mal", "nur", "dann", "danach", "davor", "trag", "ein", "eine", "einen", "bitte", "esse", "iss", "gegessen", "von", "mit", "aus", "im", "in", "am", "an", "auf", "halbe", "halben", "halber", "halbes", "doppelte", "doppelten", "doppelter", "doppeltes", "portion", "portionen", "x", "wie", "immer"]);

export async function parseMitRezepten(coach, text, settings) {
  const funde = [];
  let rest = String(text ?? "");
  for (let i = 0; i < 4; i++) {
    const f = rezeptIn(rest, settings);
    if (!f) break;
    funde.push(f);
    rest = f.rest;
  }
  if (!funde.length) return mitEigenenLebensmitteln(await coach.parseMeal(text), settings, text);
  const posten = funde.flatMap((f) => rezeptPosten(f.rezept, f.faktor));
  const sinn = rest.split(" ").filter((w) => w && !/^\d+$/.test(w) && !FUELLWORTE.has(w));
  let weitere = { entries: [], followUpQuestion: "", warnings: [], source: "offline", assumption: "" };
  if (sinn.length) {
    const p = mitEigenenLebensmitteln(await coach.parseMeal(rest), settings, rest);
    // Was daneben noch genannt wurde, kommt dazu. Findet sich nichts, war es Füllwerk.
    if (p.entries.length) weitere = p;
  }
  const namen = funde.map((f) => (f.faktor === 1 ? f.rezept.name : `${f.rezept.name} (${String(f.faktor).replace(".", ",")} Portionen)`));
  const gleich = namen.length === 1 ? `Waren die Mengen bei ${namen[0]} wie immer?` : `Waren die Mengen bei ${namen.join(" und ")} wie immer?`;
  return {
    ...weitere,
    entries: [...posten, ...weitere.entries],
    assumption: `Mengen aus deinem gespeicherten Rezept: ${namen.join(", ")}.`,
    followUpQuestion: [`Mit den Mengen aus deinem Rezept eingetragen. ${gleich} Sag mir, was anders war, dann ändere ich es.`, weitere.followUpQuestion].filter(Boolean).join(" "),
    unresolved: weitere.unresolved,
    rezepte: funde.map((f) => f.rezept.name),
  };
}

const zyklusDatum = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("de-DE", { day: "numeric", month: "long" });

/* ---------- Was die App verbraucht ---------- */

/**
 * Zählt jeden Modellaufruf mit.
 *
 * Ohne diese Zählung weiss niemand, ob das Zwischenspeichern greift. Ein
 * Zwischenspeicher, der still ausfällt, erzeugt keine Fehlermeldung, nur eine
 * höhere Rechnung am Monatsende.
 */
function zaehleVerbrauch(verbrauch) {
  const day = todayIso();
  const bisher = store.getDay(day).verbrauch || leereSumme();
  store.addVerbrauch(day, addiere(bisher, verbrauch));
}

/** Die Verbrauchssummen der letzten Tage, jüngster zuerst. */
export function verbrauchTage(anzahl = 30) {
  const heute = todayIso();
  const out = [];
  for (let i = 0; i < anzahl; i++) {
    const d = new Date(`${heute}T12:00:00`);
    d.setDate(d.getDate() - i);
    const summe = store.getDay(d.toISOString().slice(0, 10)).verbrauch;
    if (summe) out.push(summe);
  }
  return out;
}

/** Alles, was die Kostenanzeige braucht. */
export function kostenUebersicht() {
  const heute = store.getDay(todayIso()).verbrauch || leereSumme();
  const tage = verbrauchTage(30);
  const gesamt = summiere(tage);
  const monat = hochrechnung(tage);
  return {
    heute,
    gesamt,
    monat,
    quote: cacheQuote(gesamt),
    gespart: ersparnis(gesamt),
    heuteText: dollarText(heute.dollar),
    gesamtText: dollarText(gesamt.dollar),
    monatText: dollarText(monat.dollarProMonat),
    gespartText: dollarText(gesamt.dollarOhneCache - gesamt.dollar),
  };
}

/* ---------- Zahlen des Tages ---------- */

/**
 * Die Plausibilitätsprüfung für einen ganzen Tag, als fertiger Satz.
 *
 * Läuft nach jedem Eintrag. Der Riegel in `ohneDoppelte` fängt den Fall ab,
 * den wir kennen: denselben Posten zweimal. Er fängt nicht ab, was aus einer
 * falsch geschätzten Menge, einer falsch gelesenen Etikettenspalte oder einem
 * Rechenfehler des Modells entsteht. Diese Prüfung sieht deshalb nicht auf die
 * Herkunft der Zahl, sondern auf das Ergebnis.
 *
 * Leer, wenn nichts auffällt. Eine Bestätigung nach jeder Mahlzeit wäre Lärm,
 * und Lärm überliest man mitsamt dem, was darin steht.
 */
export function plausibelHinweis(day = todayIso()) {
  const n = dayNumbers(day);
  const rand = tagesrandFuer(n.profile, day);
  const posten = (n.data.meals || []).flatMap((m) => m.entries || []);
  return plausibelText(plausibelPruefen({
    posten,
    zielKcal: n.targets.kcal,
    gewichtKg: n.profile.weightKg,
    zielFettG: n.targets.fatG,
    zielKohlenhydrateG: n.targets.carbsG,
    waterMl: n.totals.waterMl,
    jetzt: day === todayIso() ? nowTime() : null,
    aufstehen: rand.wakeTime,
    schlafen: rand.sleepTime,
  }));
}

/**
 * Die Schritte, mit denen das Kalorienziel rechnet.
 *
 * Der Fragebogen fragt nach einer Schätzung, und die stimmt selten. Liegen
 * aus Apple Health an mindestens vier der letzten sieben Tage Schritte vor,
 * gilt deren Schnitt. Der laufende Tag zählt nicht mit: um neun Uhr morgens
 * stehen dort 800 Schritte, und das Ziel fiele jeden Morgen ab und stiege
 * abends wieder. Vier Tage, weil ein einzelner Ausreisser sonst das Ziel der
 * ganzen Woche verschiebt.
 */
export function gemesseneSchritte(day = todayIso()) {
  const werte = [];
  for (let i = 1; i <= 7; i++) {
    const d = new Date(`${day}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - i);
    const s = store.getDay(d.toISOString().slice(0, 10)).steps;
    if (s !== null && s !== undefined && Number(s) > 0) werte.push(Number(s));
  }
  if (werte.length < 4) return null;
  return Math.round(werte.reduce((a, b) => a + b, 0) / werte.length);
}

/**
 * Das Profil, mit dem ein Tag rechnet: mit gemessenen Schritten, wo es sie
 * gibt. Eine Stelle für alle Rechnungen des Tages. Der Tagesablauf rechnete
 * vorher mit dem gespeicherten Profil, und die Mahlzeiten im Kalender
 * ergaben 2268 kcal gegen ein Tagesziel von 2312 auf Heute.
 */
export function profilFuerTag(day = todayIso()) {
  const gespeichert = store.getProfile();
  const gemessen = gemesseneSchritte(day);
  return gemessen && gespeichert ? { ...gespeichert, dailySteps: gemessen, schritteGemessen: true } : gespeichert;
}

export function dayNumbers(day = todayIso()) {
  const profile = profilFuerTag(day);
  const weekday = new Date(`${day}T12:00:00`).getDay();
  const trainingMinutes = (profile.sessions || [])
    .filter((s) => s.weekday === weekday)
    .reduce((sum, s) => sum + s.minutes, 0);
  const targets = { ...macroTargets(profile), waterMl: waterTargetMl(profile, trainingMinutes) };

  const data = store.getDay(day);
  // Was die Uhr über dem eingeplanten Verbrauch misst, kommt aufs Ziel, als
  // Kohlenhydrate: Protein und Fett hängen am Gewicht und nicht am Tag.
  // Ausschalten über `settings.aktivZumZiel`, siehe aktivitaetsZuschlag.
  const aktivKcal = Number(data.gesundheit?.aktivKcal);
  const aktivitaet = Number.isFinite(aktivKcal) && aktivKcal > 0 ? aktivitaetsZuschlag(profile, aktivKcal) : null;
  if (aktivitaet?.zuschlagKcal > 0 && store.getSettings().aktivZumZiel !== false) {
    targets.kcal += aktivitaet.zuschlagKcal;
    targets.carbsG += Math.round(aktivitaet.zuschlagKcal / 4);
  } else if (aktivitaet) aktivitaet.zuschlagKcal = 0;
  const totals = { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0, waterMl: data.waterMl || 0 };
  for (const meal of data.meals) {
    for (const entry of meal.entries) {
      totals.kcal += entry.kcal;
      totals.proteinG += entry.proteinG;
      totals.fatG += entry.fatG;
      totals.carbsG += entry.carbsG;
    }
  }
  for (const key of ["kcal", "proteinG", "fatG", "carbsG"]) totals[key] = Math.round(totals[key]);

  return {
    day,
    weekday,
    trainingMinutes,
    profile,
    targets,
    aktivitaet,
    totals,
    data,
    rest: remainingBudget(totals, targets),
    score: scoreDay(totals, targets),
    streak: currentStreak({
      daysWithLog: store.allDays().filter((d) => tagErfasst(store.getDay(d).meals)),
      today: day,
    }),
  };
}

/** Kalorien für ein Training aus dem Chat, aus dem Kern geschätzt. Leer, wenn sich nichts schätzen lässt. */
function geschaetzterVerbrauch(art, minuten, notiz) {
  // Die Notiz zählt nur, wenn sie zur Art passt: "nach dem Laufen gedehnt" ist kein Lauf.
  const w = aktivitaetFinden(notiz || "");
  const s = verbrauchSchaetzen({ name: w?.art === art ? w.name : "", art, minuten, gewichtKg: Number(store.getProfile()?.weightKg) });
  return s ? { kcal: s.kcal, kcalGeschaetzt: true } : {};
}

/**
 * Was Apple Health für den Tag weiss, als Sätze für den Coach. Ohne das
 * antwortete er auf "wie viel hab ich verbrannt" mit einer Schätzung aus dem
 * Profil, obwohl die Uhr gemessen hatte.
 */
function gesundheitZeilen(n) {
  const g = n.data.gesundheit || {};
  const z = [];
  if (Number.isFinite(n.data.steps)) z.push(`Schritte laut Apple Health: ${n.data.steps}.`);
  if (n.aktivitaet) {
    z.push(`Aktive Kalorien laut Apple Health: ${n.aktivitaet.gemessenKcal}, eingeplant im Ziel sind ${n.aktivitaet.geplantKcal}`
      + (n.aktivitaet.zuschlagKcal > 0 ? `, ${n.aktivitaet.zuschlagKcal} kcal sind deshalb aufs Ziel gekommen.` : ", das Ziel bleibt."));
  }
  const tr = (n.data.trainings || []).filter((t) => Number(t.kcal) > 0 || Number(t.puls) > 0);
  for (const t of tr) z.push(`Training ${t.at || ""} ${t.minutes} Minuten${t.kcal ? `, ${t.kcal} kcal ${t.kcalGeschaetzt ? "geschätzt" : "aktiv"}` : ""}${t.puls ? `, Puls im Schnitt ${t.puls}` : ""}.`);
  if (Number.isFinite(g.schlafMinuten)) z.push(`Schlaf letzte Nacht: ${Math.floor(g.schlafMinuten / 60)} h ${g.schlafMinuten % 60} min.`);
  if (Number.isFinite(g.ruhepuls)) z.push(`Ruhepuls ${Math.round(g.ruhepuls)}.`);
  if (Number.isFinite(g.hrv)) z.push(`HRV ${Math.round(g.hrv)} ms.`);
  return z;
}

function daySummaryText(n) {
  const sessions = (n.profile.sessions || []).filter((s) => s.weekday === n.weekday);
  const training = sessions.length
    ? sessions.map((s) => `${s.startsAt} Uhr, ${s.minutes} Minuten`).join(" und ")
    : "kein Training geplant";
  return [
    // Über dem Ziel steht "drüber" und keine negative Restmenge. "offen -34 g"
    // ist kein Deutsch und keine Information.
    n.rest.kcal >= 0
      ? `Kalorien ${n.totals.kcal} von ${n.targets.kcal}, offen ${n.rest.kcal}.`
      : `Kalorien ${n.totals.kcal} von ${n.targets.kcal}, ${-n.rest.kcal} drüber.`,
    n.rest.proteinG > 0
      ? `Protein ${n.totals.proteinG} von ${n.targets.proteinG} g, offen ${n.rest.proteinG} g.`
      : `Protein ${n.totals.proteinG} von ${n.targets.proteinG} g, Ziel erreicht.`,
    `Fett ${n.totals.fatG} von ${n.targets.fatG} g, Kohlenhydrate ${n.totals.carbsG} von ${n.targets.carbsG} g.`,
    `Wasser ${n.totals.waterMl} von ${n.targets.waterMl} ml.`,
    `Mahlzeiten heute: ${n.data.meals.length}. Serie: ${n.streak} ${n.streak === 1 ? "Tag" : "Tage"}. Heute ${training}.`,
    ...gesundheitZeilen(n),
  ].join(" ");
}

const ARBEIT_LABEL = {
  sitzend: "sitzt auf der Arbeit fast nur",
  gemischt: "sitzt auf der Arbeit mal, steht mal",
  stehend: "ist auf der Arbeit überwiegend auf den Beinen",
  koerperlich: "arbeitet körperlich",
};
const FREIZEIT_LABEL = { ruhig: "in der Freizeit eher ruhig", gemischt: "in der Freizeit gemischt", aktiv: "in der Freizeit viel unterwegs" };

function profileText(profile) {
  const energy = energyBreakdown(profile);
  const ziele = macroTargets(profile);
  const goal = { fat_loss: "Fett verlieren", maintain: "Gewicht halten", lean_bulk: "Muskeln aufbauen" }[profile.goal];
  const zeilen = [
    `${profile.name || "Der Nutzer"}, ${profile.ageYears} Jahre, ${profile.heightCm} cm, ${profile.weightKg} kg, ` +
      `${profile.sex === "female" ? "weiblich" : "männlich"}.` +
      (profile.bodyFatPercent ? ` Geschätzter Körperfettanteil ${profile.bodyFatPercent} Prozent.` : ""),
    `Ziel: ${goal}.`,
    profile.tdeeOverrideKcal
      ? `Bedarf ${energy.tdeeKcal} kcal, gemessen aus dem eigenen Verlauf und nicht aus der Formel. Tagesziel ${ziele.kcal} kcal.`
      : `Bedarf ${energy.tdeeKcal} kcal, geschätzt über Mifflin-St Jeor mit Aktivitätsfaktor ${String(energy.activityFactor).replace(".", ",")}. Tagesziel ${ziele.kcal} kcal.`,
    `Makroziele: ${ziele.proteinG} g Protein, ${ziele.fatG} g Fett, ${ziele.carbsG} g Kohlenhydrate.`,
    `Etwa ${profile.dailySteps} Schritte am Tag, ${ARBEIT_LABEL[profile.occupation] || ARBEIT_LABEL.sitzend}, ` +
      `${FREIZEIT_LABEL[profile.leisure] || FREIZEIT_LABEL.gemischt}.`,
    `Steht gegen ${profile.wakeTime} auf, geht gegen ${profile.sleepTime} ins Bett.`,
  ];
  const plan = (profile.sessions || []);
  zeilen.push(
    plan.length
      ? `Trainingsplan: ${plan.map((s) => `${WEEKDAYS[s.weekday]} ${s.startsAt}, ${TYP_LABEL[s.type] || s.type}, ${s.minutes} Minuten`).join("; ")}.`
      : "Trainingsplan: keine Einheiten hinterlegt.",
  );
  return zeilen.join("\n");
}

/**
 * Dasselbe Profil in drei Zeilen, für das reine Erfassen.
 *
 * Wer "zwei Eier gegessen" schreibt, braucht keinen Trainingsplan und keine
 * Schlafenszeit im Prompt. Er braucht die Ziele, gegen die gerechnet wird.
 * Der Rest ist bezahlter Text, den niemand liest.
 */
function profilKurz(profile) {
  const ziele = macroTargets(profile);
  const goal = { fat_loss: "Fett verlieren", maintain: "Gewicht halten", lean_bulk: "Muskeln aufbauen" }[profile.goal];
  return [
    `${profile.name || "Der Nutzer"}, ${profile.ageYears} Jahre, ${profile.weightKg} kg. Ziel: ${goal}.`,
    `Tagesziel ${ziele.kcal} kcal, ${ziele.proteinG} g Protein, ${ziele.fatG} g Fett, ${ziele.carbsG} g Kohlenhydrate.`,
  ].join("\n");
}

/**
 * Was sonst noch gilt: Standards, offene Einkäufe, letzte Woche in Zahlen.
 *
 * Das steht bei jeder Nachricht im Systemprompt, damit der Assistent nicht
 * erst drei Werkzeuge aufrufen muss, um zu wissen, wie es gerade steht. Die
 * genauen Zahlen holt er trotzdem aus den Werkzeugen, bevor er sie nennt.
 */
/**
 * Die Messwerte aus Apple Health, die der Coach kennen soll: die letzte
 * Nacht mit Phasen, Ruhepuls und HRV gegen den eigenen Schnitt, VO2max und
 * Körperfett mit Datum. Ohne Vergleich sagt "HRV 42" nichts, und eine Zahl,
 * die nichts sagt, verleitet das Modell zu einer Deutung.
 */
export function koerperText(heute = todayIso()) {
  const tage = [];
  for (let i = 0; i < 28; i++) {
    const tag = new Date(Date.parse(`${heute}T00:00:00Z`) - i * 86400000).toISOString().slice(0, 10);
    tage.push({ tag, g: store.getDay(tag).gesundheit || {} });
  }
  const zahl = (v) => v !== null && v !== undefined && Number.isFinite(Number(v)) && Number(v) > 0;
  const teile = [];
  const nacht = tage.slice(0, 2).find((t) => zahl(t.g.schlafMinuten));
  if (nacht) {
    const h = (m) => `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, "0")}`;
    const phasen = [
      zahl(nacht.g.tiefschlafMinuten) ? `davon ${h(nacht.g.tiefschlafMinuten)} Tiefschlaf` : "",
      zahl(nacht.g.remMinuten) ? `${h(nacht.g.remMinuten)} REM` : "",
    ].filter(Boolean).join(", ");
    teile.push(`Schlaf ${nacht.tag === heute ? "letzte Nacht" : "vorletzte Nacht"} ${h(nacht.g.schlafMinuten)}${phasen ? ` (${phasen})` : ""}`);
  }
  for (const [feld, name, einheit] of [["ruhepuls", "Ruhepuls", "bpm"], ["hrv", "HRV", "ms"]]) {
    const werte = tage.map((t) => t.g[feld]).filter(zahl).map(Number);
    if (!zahl(tage[0].g[feld]) && !zahl(tage[1].g[feld])) continue;
    const jetzt = Number(zahl(tage[0].g[feld]) ? tage[0].g[feld] : tage[1].g[feld]);
    const schnitt = werte.length >= 7 ? Math.round(mittelwert(werte)) : null;
    teile.push(`${name} ${Math.round(jetzt)} ${einheit}${schnitt ? `, Schnitt 28 Tage ${schnitt}` : ""}`);
  }
  for (const [feld, name, einheit] of [["vo2max", "VO2max", "ml/kg/min"], ["koerperfett", "Körperfett", "%"]]) {
    const t = tage.find((x) => zahl(x.g[feld]));
    if (t) teile.push(`${name} ${String(t.g[feld]).replace(".", ",")} ${einheit} (${t.tag})`);
  }
  const g0 = zahl(tage[0].g.pulsSchnitt) ? tage[0].g : zahl(tage[1].g.pulsSchnitt) ? tage[1].g : null;
  if (g0) teile.push(`Puls über den Tag Schnitt ${Math.round(g0.pulsSchnitt)}${zahl(g0.pulsMin) ? `, tiefster ${Math.round(g0.pulsMin)}` : ""}${zahl(g0.pulsMax) ? `, höchster ${Math.round(g0.pulsMax)}` : ""} bpm`);
  const o2 = tage.slice(0, 2).find((t) => zahl(t.g.sauerstoff));
  if (o2) teile.push(`Sauerstoff im Blut ${Math.round(o2.g.sauerstoff <= 1 ? o2.g.sauerstoff * 100 : o2.g.sauerstoff)} %`);
  const achtsam = tage.slice(0, 7).reduce((s, t) => s + (zahl(t.g.achtsamMinuten) ? Number(t.g.achtsamMinuten) : 0), 0);
  if (achtsam) teile.push(`Achtsamkeit in den letzten sieben Tagen ${Math.round(achtsam)} Minuten`);
  const lage = koerperlage(signalTage(heute), heute, phaseFuerSignale());
  const lageText = lage.stufe === "offen" ? "" : `\n${koerperlageText(lage)}`;
  return teile.length ? `Apple Health: ${teile.join(". ")}.${lageText}` : "";
}

/** Die Tage mit Körpersignalen für den Kern, 42 Tage zurück, damit 28 Tage Schnitt vor gestern reichen. */
/**
 * Die Zyklusphase je Tag für den Vergleich der Körpersignale, oder
 * undefined ohne Zyklus. Mit hormoneller Verhütung gibt es keine Phasen.
 */
export function phaseFuerSignale() {
  const daten = store.getSettings().zyklus;
  if (!daten?.an || daten.verhuetung === "hormonell" || !(daten.perioden || []).length) return undefined;
  return (tag) => zyklusStand(daten, tag).phase ?? null;
}

export function signalTage(heute = todayIso()) {
  return Array.from({ length: 130 }, (_, i) => {
    const tag = new Date(Date.parse(`${heute}T00:00:00Z`) - i * 86400000).toISOString().slice(0, 10);
    const g = store.getDay(tag).gesundheit || {};
    return { tag, hrv: g.hrv ?? null, ruhepuls: g.ruhepuls ?? null, atemfrequenz: g.atemfrequenz ?? null, handgelenkTemp: g.handgelenkTemp ?? null };
  });
}

function lageText() {
  const zeilen = [];
  const status = standardsUebersicht();
  if (status.length) {
    zeilen.push("Vereinbarte Mindeststandards:");
    for (const s of status) zeilen.push(`- [${s.standard.id}] ${s.satz}`);
  }

  const liste = store.getShoppingList();
  const offen = (liste?.items || []).filter((i) => i.stand === "offen");
  if (liste) {
    zeilen.push(`Einkaufsliste: ${liste.items.length} Posten für ${liste.tage} Tage, ${offen.length} noch offen.`);
  }

  const woche = letzteTage(7);
  if (woche.length) {
    const kcal = woche.map((d) => d.totals.kcal).filter((k) => k > 0);
    const protein = woche.map((d) => d.totals.proteinG).filter((p) => p > 0);
    if (kcal.length) {
      zeilen.push(
        `Letzte sieben Tage: an ${kcal.length} Tagen erfasst, im Schnitt ${Math.round(mittelwert(kcal))} kcal ` +
        `und ${Math.round(mittelwert(protein))} g Protein.`,
      );
    }
    const einheiten = woche.reduce((sum, d) => sum + (d.data.trainings || []).length, 0);
    if (einheiten > 0) zeilen.push(`Absolvierte Trainingseinheiten in den letzten sieben Tagen: ${einheiten}.`);
  }

  const koerper = koerperText();
  if (koerper) zeilen.push(koerper);

  // Der Zyklus nur, wenn die Nutzerin ihn eingeschaltet hat. Eine Zeile reicht,
  // die Empfehlung steht darin, und der Coach soll sie nicht neu erfinden.
  const zyklusDaten = store.getSettings().zyklus;
  if (zyklusDaten?.an) zeilen.push(`Zyklus, gerechnet: ${zyklusText(zyklusDaten, todayIso(), zyklusDatum).replace(/\n/g, " ")}`);

  // Was der Kalender für heute und morgen verlangt, gerechnet. Damit spricht
  // der Coach es von selbst an, auch wenn die Frage eine andere war: wer
  // abends nach einem Rezept fragt, soll hören, dass morgen mittags keine
  // Lücke ist.
  const heuteBlick = vorausblickText(vorausblickFuer(todayIso()));
  if (heuteBlick) zeilen.push(`Heute (${tagLang(todayIso())}) laut Kalender, gerechnet: ${heuteBlick}`);
  const morgenBlick = vorausblickText(vorausblickFuer(tagPlusIso(todayIso(), 1)));
  if (morgenBlick) zeilen.push(`Morgen (${tagLang(tagPlusIso(todayIso(), 1))}) laut Kalender, gerechnet: ${morgenBlick}`);

  // Der heutige Tagesablauf, falls ein Kalender verbunden ist. Ohne das müsste
  // der Coach für jede Frage nach Zeit erst ein Werkzeug rufen, und für die
  // meisten Antworten reicht schon die Uebersicht.
  const heuteTermine = termineFuer(todayIso());
  if (heuteTermine.length > 0) {
    const a = ablaufFuer(todayIso());
    zeilen.push(
      `Heute (${tagLang(todayIso())}) im Kalender: ${a.termine.length} Termine mit Uhrzeit, ${a.belegtMinuten} Minuten verplant, ` +
      `${Math.round(a.auslastung * 100)} Prozent des Wachtags. ` +
      (a.fokusblock ? `Längster freier Block ${uhrzeitVon(a.fokusblock.von)} bis ${uhrzeitVon(a.fokusblock.bis)}. ` : "") +
      "Für Details tagesablauf_planen benutzen.",
    );
    for (const t of a.termine.slice(0, 8)) {
      zeilen.push(`- ${uhrzeitVon(t.von)} bis ${uhrzeitVon(t.bis)} ${t.titel}`);
    }
  }

  const trend = weightTrend(verlaufPunkte(56));
  if (trend.belastbar) {
    zeilen.push(
      `Gewichtsverlauf: ${trend.aktuellKg} kg geglättet, ${trend.kgProWoche > 0 ? "plus" : "minus"} ` +
      `${Math.abs(trend.kgProWoche).toFixed(2).replace(".", ",")} kg je Woche über ${trend.spanneTage} Tage. ` +
      "Für Details verlauf_abrufen benutzen.",
    );
  } else if (trend.messungen > 0) {
    zeilen.push(`Gewichtsverlauf: erst ${trend.messungen} Wiegungen, noch keine belastbare Richtung.`);
  } else {
    zeilen.push("Gewichtsverlauf: noch keine Wiegung. Ohne Wiegungen bleibt jede Zielkorrektur geraten.");
  }
  return zeilen.join("\n");
}

/* ---------- Verlauf über Wochen ---------- */

const TYP_LABEL = { strength: "Kraft", team_sport: "Mannschaftssport", cardio: "Ausdauer", mobility: "Mobility" };

/**
 * Trifft ein Suchtext diesen Posten.
 *
 * In beide Richtungen, und das ist der Punkt. Das Modell schickt "Milka",
 * dann steckt der Suchtext im Namen. Der Regelweg schickt den ganzen Satz,
 * dann steckt der Name im Suchtext. Ein erster Entwurf prüfte nur die erste
 * Richtung, und "das war nur ein Rippchen Milka" fand den Eintrag nie.
 *
 * Verglichen wird auf ganze Wörter ab drei Zeichen. Ein kürzeres Wort trifft
 * zufällig: "Ei" steckt in "Eiweiss", "Reis" und "Eintrag".
 */
/**
 * Baut die Tage für den Bericht.
 *
 * Die Zahlen kommen aus `dayNumbers`, also aus demselben Weg wie die
 * Tagesansicht. Eine zweite Rechnung wäre eine zweite Stelle, an der eine
 * Kalorie anders herauskommt als in der App daneben.
 */
export function berichtTage(von, bis) {
  const tage = [];
  for (let t = Date.parse(`${von}T00:00:00Z`); t <= Date.parse(`${bis}T00:00:00Z`); t += 86400000) {
    const tag = new Date(t).toISOString().slice(0, 10);
    const daten = store.getDay(tag);
    const { totals } = dayNumbers(tag);
    const trainings = Array.isArray(daten.trainings) ? daten.trainings : [];
    const checkin = (daten.checkins || []).find((c) => Number.isFinite(Number(c?.energy)));
    const morgen = (daten.checkins || []).filter((c) => c?.kind === "morning").pop();
    tage.push({
      tag,
      kcal: totals.kcal,
      proteinG: totals.proteinG,
      wasserMl: totals.waterMl,
      // `Number(null)` ist 0 und damit endlich. `getDay` liefert `weightKg: null`
      // für jeden Tag ohne Wiegung, und ohne diese Prüfung wird daraus eine
      // Wiegung von null Kilo. Im Bericht stand dann "+83.8 kg seit".
      gewichtKg: daten.weightKg === null || daten.weightKg === undefined ? null : Number(daten.weightKg),
      trainingMinuten: trainings.reduce((s, e) => s + (Number(e?.minutes) || 0), 0),
      trainingEinheiten: trainings.length,
      energie: checkin ? Number(checkin.energy) : null,
      schlafMinuten: Number.isFinite(Number(daten.gesundheit?.schlafMinuten))
        ? Number(daten.gesundheit.schlafMinuten)
        : null,
      // Die Qualität kommt aus dem Morgen Check-in und braucht keine Uhr.
      schlafQualitaet: morgen && Number.isFinite(Number(morgen.sleepQuality))
        ? Number(morgen.sleepQuality)
        : null,
    });
  }
  return tage;
}

/**
 * Der erste Tag, ab dem Berichte zählen: der gesetzte Starttag (`settings.nutztSeit`),
 * sonst der erste Tag mit einem Eintrag, sonst heute. Ein gesetzter Tag in der
 * Zukunft gilt nicht.
 */
export function nutztSeit(heute = todayIso()) {
  const gesetzt = store.getSettings().nutztSeit;
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(gesetzt ?? "")) && gesetzt <= heute) return gesetzt;
  // Ein Health Abgleich schreibt Schlaf und Schritte bis zu zwei Jahre zurück.
  // Als Beginn zählt erst ein Tag, an dem der Nutzer selbst etwas eingetragen hat.
  const eigener = (t) => { const d = store.getDay(t); return (d.meals?.length || d.trainings?.length || d.checkins?.length || d.weightKg != null || d.waterMl > 0); };
  const erster = store.allDays().filter((t) => t <= heute && eigener(t)).sort()[0];
  return erster ?? heute;
}

/**
 * Die wählbaren Zeiträume.
 *
 * Woche und vier Wochen sind gleitend, sie enden heute. Ein Monat ist fest:
 * "September" heisst vom Ersten bis zum Letzten, und genau so vergleicht ihn
 * auch jeder mit dem August. Beides zusammen in einer Liste, weil beides
 * dieselbe Frage beantwortet, nur mit anderem Ausschnitt.
 *
 * Angeboten werden nur Monate, in denen wirklich etwas steht. Eine Liste mit
 * zwölf leeren Monaten sieht nach einer App aus, die seit einem Jahr nicht
 * benutzt wurde.
 */
export function berichtZeitraeume(heute = todayIso()) {
  const seit = nutztSeit(heute);
  const monate = new Set();
  for (const tag of store.allDays()) {
    // Tage vor dem Start zählen nicht: Testdaten von vor dem Start machen aus
    // dem Bericht sonst eine Liste von Monaten, in denen niemand daevo nutzte.
    if (tag <= heute && tag >= seit) monate.add(tag.slice(0, 7));
  }
  monate.add(seit.slice(0, 7));
  const NAMEN = ["Januar", "Februar", "März", "April", "Mai", "Juni",
    "Juli", "August", "September", "Oktober", "November", "Dezember"];

  return [
    { wert: "7", name: "Letzte Woche" },
    { wert: "28", name: "Letzte vier Wochen" },
    ...(seit < heute ? [{ wert: "seit", name: "Seit ich daevo nutze" }] : []),
    ...[...monate].sort().reverse().map((m) => {
      const [jahr, monat] = m.split("-");
      // Der laufende Monat heisst so und trägt keine Jahreszahl: niemand
      // sagt "September 2026", wenn September gerade läuft.
      const laufend = m === heute.slice(0, 7);
      return { wert: m, name: laufend ? `${NAMEN[Number(monat) - 1]}, bisher` : `${NAMEN[Number(monat) - 1]} ${jahr}` };
    }),
  ];
}

/**
 * Ein Bericht über einen der Zeiträume.
 *
 * `wahl` ist "7", "28" oder ein Monat als JJJJ-MM. Verglichen wird immer mit
 * dem gleich langen Zeitraum davor, bei einem Monat also mit dem Vormonat und
 * nicht mit den 30 Tagen davor: wer den September ansieht, vergleicht ihn mit
 * dem August.
 */
export function berichtFuer(wahl = "28", heute = todayIso()) {
  const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
  let von;
  let bis;
  let vorherVon;
  let vorherBis;

  if (wahl === "seit") {
    // Alles seit dem Start. Ein Vergleich mit "dem Zeitraum davor" gibt es
    // nicht: davor war daevo nicht in Benutzung.
    von = nutztSeit(heute);
    bis = heute;
  } else if (/^\d{4}-\d{2}$/.test(String(wahl))) {
    const [jahr, monat] = String(wahl).split("-").map(Number);
    von = `${wahl}-01`;
    // Ein Monat beginnt nie vor dem Start.
    if (von < nutztSeit(heute)) von = nutztSeit(heute);
    // Tag 0 des Folgemonats ist der letzte des gesuchten. Ein laufender Monat
    // endet heute: die Tage danach gibt es noch nicht, und sie als leer zu
    // zählen würde jeden Schnitt und jede Abdeckung verfälschen.
    const letzter = new Date(Date.UTC(jahr, monat, 0)).toISOString().slice(0, 10);
    bis = letzter > heute ? heute : letzter;
    vorherVon = new Date(Date.UTC(jahr, monat - 2, 1)).toISOString().slice(0, 10);
    vorherBis = new Date(Date.UTC(jahr, monat - 1, 0)).toISOString().slice(0, 10);
  } else {
    const anzahl = Number(wahl) >= 21 ? 28 : 7;
    const ende = Date.parse(`${heute}T00:00:00Z`);
    von = iso(ende - (anzahl - 1) * 86400000);
    bis = heute;
    vorherVon = iso(ende - (2 * anzahl - 1) * 86400000);
    vorherBis = iso(ende - anzahl * 86400000);
  }

  const z = dayNumbers(heute).targets;
  return bericht({
    tage: berichtTage(von, bis),
    vorher: wahl === "seit" ? undefined : berichtTage(vorherVon, vorherBis),
    ziele: { kcal: z.kcal, proteinG: z.proteinG, wasserMl: z.waterMl },
    von,
    bis,
  });
}

/** Alle Tage aus dem Speicher als Tabelle. Für die Fensterrechnungen. */
function alleTage() {
  const tage = {};
  for (const tag of store.allDays()) tage[tag] = store.getDay(tag);
  return tage;
}

export function trifftPosten(name, suchtext) {
  const n = String(name || "").toLowerCase();
  const t = String(suchtext || "").toLowerCase();
  if (!n || !t) return false;
  if (n.includes(t)) return true;
  return n.split(/[^a-zäöüß0-9]+/).some((wort) => wort.length >= 3 && new RegExp(`(^|[^a-zäöüß0-9])${wort}([^a-zäöüß0-9]|$)`).test(t));
}

/** Die letzten Tage als Reihe für den Rechenkern, ältester Tag zuerst. */
export function verlaufPunkte(tage = 28) {
  const heute = todayIso();
  const out = [];
  for (let i = tage - 1; i >= 0; i--) {
    const d = new Date(`${heute}T12:00:00`);
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const data = store.getDay(iso);
    let kcal = 0;
    for (const meal of data.meals) for (const e of meal.entries) kcal += e.kcal;
    out.push({
      day: iso,
      weightKg: typeof data.weightKg === "number" ? data.weightKg : null,
      kcal: tagErfasst(data.meals) ? Math.round(kcal) : null,
    });
  }
  return out;
}

/**
 * Der Verlauf in Worten, mit allen Zahlen, auf denen er beruht.
 *
 * Das ist die ehrlichste Auskunft, die die App geben kann: gemessen statt
 * gerechnet. Sie sagt aber auch, wann sie nichts sagen kann.
 */
export function verlaufText(tage = 28) {
  const profile = store.getProfile();
  const punkte = verlaufPunkte(tage);
  const schaetzung = estimateTdee(punkte);
  const trend = schaetzung.trend;
  const ziel = macroTargets(profile);
  const korrektur = targetCorrection({
    schaetzung,
    goal: profile.goal,
    weightKg: trend.aktuellKg ?? profile.weightKg,
    aktuellesZielKcal: ziel.kcal,
  });

  const zeilen = [
    `Zeitraum: ${tage} Tage. Wiegungen: ${trend.messungen}, Tage mit Essenseintrag: ${schaetzung.tageMitEintrag}.`,
  ];
  if (trend.messungen >= 2) {
    zeilen.push(
      `Gewicht: ${trend.aktuellKg} kg geglättet, ${trend.kgProWoche > 0 ? "plus" : "minus"} ` +
      `${Math.abs(trend.kgProWoche).toFixed(2).replace(".", ",")} kg je Woche über ${trend.spanneTage} Tage.`,
    );
  } else {
    zeilen.push("Gewicht: zu wenige Wiegungen für eine Richtung.");
  }
  if (schaetzung.tageMitEintrag > 0) {
    zeilen.push(`Aufnahme im Schnitt: ${schaetzung.schnittAufnahmeKcal} kcal, Ziel ${ziel.kcal} kcal.`);
  }
  zeilen.push(
    schaetzung.tdeeKcal !== null
      ? `Gemessener Verbrauch: etwa ${schaetzung.tdeeKcal} kcal am Tag. Die Formel schätzt ${energyBreakdown(profile).tdeeKcal} kcal.`
      : `Gemessener Verbrauch: noch nicht bestimmbar. ${schaetzung.grund}`,
  );
  zeilen.push(`Beurteilung: ${korrektur.begruendung}`);
  if (korrektur.neuesZielKcal !== null) {
    zeilen.push(
      `Vorschlag: gemessenen Verbrauch von ${schaetzung.tdeeKcal} kcal über profil_aendern setzen. ` +
      `Das Tagesziel landet dann bei etwa ${korrektur.neuesZielKcal} kcal.`,
    );
  }

  // Was sonst noch auffällt, ohne Bewertung.
  const werte = letzteTage(Math.min(tage, 28));
  const energien = werte.flatMap((d) => d.data.checkins.map((c) => c.energy).filter((e) => typeof e === "number"));
  const schlaf = werte.flatMap((d) => d.data.checkins.map((c) => c.sleepQuality).filter((e) => typeof e === "number"));
  if (energien.length >= 3) zeilen.push(`Energie im Schnitt ${mittelwert(energien).toFixed(1).replace(".", ",")} von 10 aus ${energien.length} Check-ins.`);
  if (schlaf.length >= 3) zeilen.push(`Schlafqualität im Schnitt ${mittelwert(schlaf).toFixed(1).replace(".", ",")} von 10.`);
  const einheiten = werte.reduce((sum, d) => sum + (d.data.trainings || []).length, 0);
  zeilen.push(`Absolvierte Einheiten in den letzten ${werte.length} erfassten Tagen: ${einheiten}.`);
  const protein = werte.map((d) => d.totals.proteinG).filter((p) => p > 0);
  if (protein.length >= 3) zeilen.push(`Protein im Schnitt ${Math.round(mittelwert(protein))} g, Ziel ${ziel.proteinG} g.`);

  return zeilen.join("\n");
}

/* ---------- Mindeststandards ---------- */

/**
 * Baut die Tagesreihe, gegen die Standards geprüft werden.
 *
 * Absteigend nach Datum, heute zuerst, so wie standardStatus es erwartet.
 * Ein Tag ohne Daten zählt als nicht gehalten. Das ist gewollt: ein Tag ohne
 * Eintrag ist kein Beweis dafür, dass etwas geklappt hat.
 */
export function standardTage(anzahl = 28) {
  const heute = todayIso();
  const out = [];
  for (let i = 0; i < anzahl; i++) {
    const d = new Date(`${heute}T12:00:00`);
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const data = store.getDay(iso);
    const weekday = d.getDay();
    let proteinG = 0;
    for (const meal of data.meals) for (const e of meal.entries) proteinG += e.proteinG;
    const profile = store.getProfile();
    out.push({
      day: iso,
      proteinG: Math.round(proteinG),
      waterMl: data.waterMl || 0,
      // Schritte kommen erst mit Apple Health. Bis dahin steht hier der
      // Durchschnitt aus dem Profil, damit ein Schrittstandard nicht
      // fälschlich als gerissen gilt.
      steps: data.steps || profile?.dailySteps || 0,
      meals: data.meals.length,
      trainings: (profile?.sessions || []).filter((s) => s.weekday === weekday).length > 0 && tagErfasst(data.meals) ? 1 : 0,
      bestaetigt: data.standards || {},
    });
  }
  return out;
}

/** Legt beim ersten Aufruf Standards an, passend zu Profil und Schwerpunkten. */
/**
 * Räumt einmal eine Notiz weg, die der Coach falsch verstanden hatte: "alles,
 * was ich empfehle, kommt in den Kalender". Der Nutzer hat das so nie
 * gewollt, und solange die Notiz im Gedächtnis steht, liest der Coach sie
 * bei jeder Nachricht als Auftrag. Die Regel, was in den Kalender gehört,
 * steht jetzt in der Persona und in `eintragErlaubt`.
 */
export function kalenderNotizAufraeumen() {
  const s = store.getSettings();
  if (s.kalenderNotizGeprueft) return 0;
  const alle = store.getMemories();
  const falsch = (m) => {
    const t = foldUmlauts(String(m.text || "").toLowerCase());
    return /\bkalender\b/.test(t) && /\b(alles|alle|jede|jeden|immer)\b/.test(t) && /\b(empfehl\w*|empfiehl\w*|empfohlen|vorschlag\w*|vorschlae\w*|plan\w*)\b/.test(t)
      && /\b(eintrag\w*|kommt|kommen|landen|landet|rein|direkt)\b/.test(t);
  };
  const bleiben = alle.filter((m) => !falsch(m));
  if (bleiben.length !== alle.length) store.setMemories(bleiben);
  store.setSettings({ ...store.getSettings(), kalenderNotizGeprueft: true });
  return alle.length - bleiben.length;
}

/**
 * Räumt einmal die Aufgaben weg, die der Regelweg aus einer Beschwerde an
 * daevo gemacht hatte, etwa "dass ich das machen muss". Ein Satzteil, der
 * mit "dass" beginnt, ist nie eine Aufgabe, sondern der Rest eines Satzes.
 * Seit `anDaevo` entstehen solche nicht mehr. Todoist bleibt unberührt.
 */
export function aufgabenAufraeumen() {
  const s = store.getSettings();
  if (s.aufgabenGeprueft) return 0;
  const alle = store.getAufgaben();
  const falsch = (a) => !a.erledigt && a.quelle !== "todoist" && /^dass\b/.test(foldUmlauts(String(a.text || "").trim().toLowerCase()));
  const bleiben = alle.filter((a) => !falsch(a));
  if (bleiben.length !== alle.length) store.setAufgaben(bleiben);
  store.setSettings({ ...store.getSettings(), aufgabenGeprueft: true });
  return alle.length - bleiben.length;
}

export function ensureStandards() {
  const vorhanden = store.getStandards();
  if (vorhanden.length > 0) return vorhanden;
  const profile = store.getProfile();
  if (!profile) return [];
  const bereiche = brain
    .all()
    .filter((e) => e.tags.includes("fokus"))
    .flatMap((e) => e.text.toLowerCase().match(/ernährung|krafttraining|ausdauer|schlaf|stress|trinken|routinen|gewicht/g) || [])
    .map((wort) => ({
      "ernährung": "ernaehrung", krafttraining: "kraft", ausdauer: "ausdauer", schlaf: "schlaf",
      stress: "stress", trinken: "trinken", routinen: "routine", gewicht: "gewicht",
    })[wort])
    .filter(Boolean);
  const targets = macroTargets(profile);
  const neu = suggestStandards({
    profile,
    bereiche,
    proteinTargetG: targets.proteinG,
    waterTargetMl: waterTargetMl(profile, 0),
  });
  store.setStandards(neu);
  return neu;
}

export function standardsUebersicht() {
  return standardsStatus(ensureStandards(), standardTage());
}

/**
 * Formuliert die Nachfrage zu einem Standard.
 *
 * Messbare Standards werden mit ihrer Zahl konfrontiert. Bei den anderen
 * bleibt nur die Frage, weil die App es nicht wissen kann.
 */
export function standardFrage(status) {
  const s = status.standard;
  if (s.kadenz === "woechentlich") {
    const fehlt = Math.max(0, s.ziel - status.gehalten);
    return `${s.text}. Diese Woche fehlen noch ${fehlt || s.ziel}. Kriegst du das heute unter?`;
  }
  return `${s.text}. Heute noch nicht erledigt. Schaffst du es noch?`;
}

/**
 * Der Erinnerungsplan für einen Tag, inklusive Einkauf und Standards.
 *
 * Liegt hier und nicht in app.js, weil sonst zwei Stellen wissen müssten,
 * wie der Zustand für den Rechenkern aufgebaut wird.
 */
export function tagesErinnerungen(day = todayIso()) {
  const n = dayNumbers(day);
  const liste = store.getShoppingList();
  const status = standardsUebersicht();
  const offen = standardZumNachhaken(status);
  return buildDailyReminders({
    profile: n.profile,
    weekday: n.weekday,
    // Der Tag geht mit, damit der Plan die Zeiten dieses Tages nimmt und nicht
    // den Schnitt aus dem Profil.
    tag: day,
    state: {
      mealsLogged: ohneKleineZusaetze(n.data.meals).length,
      waterMl: n.totals.waterMl,
      waterTargetMl: n.targets.waterMl,
      wochenCheckinDone: store.getCheckinBoegen().some((b) => b.tag === day),
      morningCheckinDone: n.data.checkins.some((c) => c.kind === "morning"),
      eveningReviewDone: n.data.checkins.some((c) => c.kind === "evening"),
      middayCheckinDone: n.data.checkins.some((c) => c.kind === "midday"),
      offeneAufgaben: store.getAufgaben().filter((a) => !a.erledigt).length,
      offeneEinkaeufe: (liste?.items || []).filter((i) => i.stand === "offen").length,
      standardHinweis: offen ? { id: offen.standard.id, frage: standardFrage(offen) } : null,
    },
  });
}

/* ---------- Einkaufsliste ---------- */

/** Was der Nutzer nicht verträgt, aus dem Gedächtnis gelesen. */
/**
 * Was jemand nicht essen will, aus dem Profil und aus dem Gedächtnis.
 *
 * Im Betrieb stand "mag keinen Frischkäse" nur als Notiz im Gedächtnis, weil
 * es im Gespräch gesagt wurde und nicht im Fragebogen. Der Essensplan las nur
 * das Profil und brachte trotzdem Hüttenkäse auf Reiswaffeln. Gelesen werden
 * Sätze wie "mag keinen X", "esse keine X", "kein X", "ohne X" in Notizen
 * zum Essen.
 */
export function meidenAusNotizen(notizen = brain.all()) {
  const funde = [];
  for (const e of notizen) {
    const text = String(e.text || "");
    const zumEssen = (e.tags || []).some((t) => /ern(ä|ae)hrung|essen|vorliebe|praeferenz|präferenz/.test(t))
      || /\b(mag|esse|isst|vertr(ä|ae)gt)\b/i.test(text);
    if (!zumEssen) continue;
    const re = /\b(?:mag|esse|isst|will|möchte|moechte)\s+(?:gar\s+|absolut\s+|überhaupt\s+)?(?:kein|keine|keinen|nicht\s+gern\w*)\s+([A-Za-zÄÖÜäöüß-]{3,}(?:\s+(?:und|oder)\s+[A-Za-zÄÖÜäöüß-]{3,})*)/gi;
    for (const m of text.matchAll(re)) funde.push(...m[1].split(/\s+(?:und|oder)\s+/));
  }
  return [...new Set(funde.map((w) => w.trim()).filter((w) => w.length >= 3 && !/^(lust|zeit|hunger|appetit)$/i.test(w)))];
}

/** Die Ernährungsangaben für Rezepte und Plan, mit allem, was gemieden wird. */
export function ernaehrungMitNotizen(profil = store.getProfile() || {}) {
  const e = profil.ernaehrung || {};
  const allergisch = brain.all().flatMap((n) => (/allergisch (?:gegen|auf) ([A-Za-zÄÖÜäöüß-]{3,}(?:(?:,| und| oder) [A-Za-zÄÖÜäöüß-]{3,})*)/i.exec(String(n.text || ""))?.[1] ?? "").split(/,| und | oder /).map((w) => w.trim()).filter(Boolean));
  const meiden = [...new Set([...(e.meiden || []), ...meidenAusNotizen(), ...allergisch])];
  // "Ich bin laktoseintolerant", im Gespräch gesagt, gilt wie der Haken im Fragebogen.
  const gesagt = brain.all().map((n) => foldUmlauts(String(n.text || "").toLowerCase())).filter((t) => /^(ich )?(bin|hab|habe|lebe|ernaehre|esse)\b|vertraegt|allergi|intoleran|unvertraeglich/.test(t)).join(" . ");
  const dazu = (liste, alt) => [...new Set([...(alt || []), ...liste.filter(([, re]) => re.test(gesagt)).map(([n]) => n)])];
  const unvertraeglichkeiten = dazu([["Laktose", /laktose\w*(intoleran|unvertraeglich)|laktose (nicht|kein)|(kein\w*|nicht) laktose/], ["Fruktose", /fru[kc]tose\w*(intoleran|unvertraeglich|malabsorption)/], ["Histamin", /histamin\w*(intoleran|unvertraeglich)/], ["Sorbit", /sorbit\w*(intoleran|unvertraeglich)/]], e.unvertraeglichkeiten);
  const allergie = (w) => new RegExp(`(${w})\\w*allergi|allergi\\w* (gegen|auf) (\\w+ (und|oder) |\\w+, )*(${w})`);
  const allergien = dazu([["Gluten", /zoeliakie|gluten\w*(intoleran|unvertraeglich|allergi)/], ["Erdnüsse", allergie("erdnuss|erdnuesse|nuss|nuesse")], ["Schalenfrüchte", allergie("nuss|nuesse|haselnuss|walnuss|mandel")], ["Eier", allergie("ei|eier|huehnerei")], ["Fisch", allergie("fisch")], ["Soja", allergie("soja")], ["Milch", allergie("milch|kuhmilch")], ["Sellerie", allergie("sellerie")], ["Krebstiere", allergie("krebs|garnelen|meeresfruechte|schalentier")], ["Sesam", allergie("sesam")]], e.allergien);
  const form = /\b(bin|lebe|ernaehre mich|esse) (\w+ )?vegan/.test(gesagt) ? "vegan" : !e.form || e.form === "omnivor" ? (/\b(bin|lebe|ernaehre mich|esse) (\w+ )?vegetari/.test(gesagt) ? "vegetarisch" : e.form) : e.form;
  return { ...e, meiden, ...(unvertraeglichkeiten.length ? { unvertraeglichkeiten } : {}), ...(allergien.length ? { allergien } : {}), ...(form ? { form } : {}) };
}

function unvertraeglichkeiten() {
  return brain
    .all()
    .filter((e) => e.tags.includes("unverträglichkeit"))
    .flatMap((e) => {
      const match = /(?:Verträgt kein|Verträgt nicht:)\s*(.+?)\.?$/i.exec(e.text);
      return match ? match[1].split(/,|und/).map((t) => t.trim()) : [];
    })
    .filter(Boolean);
}

export function einkaufslisteText(liste) {
  if (!liste || liste.items.length === 0) return "Es gibt noch keine Einkaufsliste.";
  const offen = liste.items.filter((i) => i.stand === "offen");
  const zuhause = liste.items.filter((i) => i.stand === "zuhause");
  const gekauft = liste.items.filter((i) => i.stand === "gekauft");
  const zeilen = offen.map((i) => (i.menge ? `- ${i.name}, ${i.menge}` : `- ${i.name}`));
  return [
    `Liste für ${liste.tage} Tage, ${liste.items.length} Posten. ` +
      `Offen ${offen.length}, zu Hause ${zuhause.length}, gekauft ${gekauft.length}.`,
    ...zeilen,
  ].join("\n");
}

/* ---------- Kalender ---------- */

/**
 * Wie weit zurück und wie weit voraus Termine behalten werden.
 *
 * Zurück reichen 60 Tage, nicht 14. Ein wöchentlicher Termin kommt in zwei
 * Wochen nur zweimal vor, und aus zweimal lässt sich keine Serie erkennen.
 * Für den Trainingsplan aus dem Kalender und für die Zeitverteilung über
 * Wochen braucht es den längeren Rückblick.
 */
const KALENDER_RUECK_TAGE = 60;
const KALENDER_VOR_TAGE = 90;

function kalenderFenster() {
  const jetzt = Date.now();
  return {
    von: jetzt - KALENDER_RUECK_TAGE * 86400000,
    bis: jetzt + KALENDER_VOR_TAGE * 86400000,
  };
}

/**
 * Nimmt eine ICS Datei auf.
 *
 * Termine derselben Quelle werden ersetzt, nicht ergänzt. Sonst stünde ein
 * abgesagter Termin nach dem nächsten Import immer noch im Kalender, und die
 * App würde einen Tag planen, den es nicht gibt.
 */
export function kalenderImportieren(icsText, quelle) {
  const fenster = kalenderFenster();
  const ergebnis = termineAusIcs(icsText, fenster, quelle);
  const name = quelle || ergebnis.kalendername || "Kalender";
  kalenderTermineSetzen(name, ergebnis.termine, { art: "datei" });
  return { name, anzahl: ergebnis.termine.length, hinweise: ergebnis.hinweise };
}

/**
 * Ersetzt die Termine einer Quelle. Gemeinsamer Weg für Datei, Abo Adresse
 * und den Apple Kalender auf dem iPhone, damit alle drei dieselben Regeln
 * haben: Fenster, Sortierung, und eine Quelle ersetzt nur sich selbst.
 * `art` sagt der Oberfläche, ob die Quelle von selbst nachgeladen wird.
 */
export function kalenderTermineSetzen(name, neue, { art = "datei" } = {}) {
  const fenster = kalenderFenster();
  const bestand = store.getKalender();
  const andere = (bestand.termine || []).filter((t) => t.quelle !== name);
  const quellen = (bestand.quellen || []).filter((q) => q.name !== name);
  quellen.push({ name, anzahl: neue.length, stand: new Date().toISOString(), art });
  const termine = [...andere, ...neue.map((t) => ({ ...t, quelle: name }))]
    .filter((t) => t.bis > fenster.von && t.von < fenster.bis)
    .sort((a, b) => a.von - b.von);
  store.setKalender({ quellen, termine, stand: new Date().toISOString() });
  return neue.length;
}

export { kalenderFenster };

/** Entfernt einen Kalender samt seiner Termine. */
export function kalenderEntfernen(name) {
  const bestand = store.getKalender();
  store.setKalender({
    quellen: (bestand.quellen || []).filter((q) => q.name !== name),
    termine: (bestand.termine || []).filter((t) => t.quelle !== name),
    stand: new Date().toISOString(),
  });
}

/**
 * Antwort auf "ist mein Kalender überhaupt verbunden".
 *
 * Vorher landete genau diese Frage auf der Wochenübersicht, und der Nutzer
 * bekam sieben Zeilen Termine auf eine Ja-Nein-Frage. Eine Antwort, die an
 * der Frage vorbeigeht, ist schlimmer als keine: sie sieht aus wie eine.
 *
 * Genannt wird, was gemessen ist: Name der Quelle, Anzahl der Termine, wann
 * zuletzt eingelesen wurde. Dazu die eine Sache, die fast immer die Ursache
 * ist, nämlich dass ein Import eine Momentaufnahme ist und nicht mitwächst.
 */
export function kalenderStandText() {
  const st = kalenderStand();
  if (st.anzahl === 0) {
    return "Es ist kein Kalender verbunden. Im Profil unter Verbindungen lädst du eine ICS Datei hoch "
      + "oder trägst die Adresse deines Google Kalenders ein. Ohne Kalender schätze ich deine "
      + "freie Zeit aus deinen Schlafenszeiten, statt sie zu messen.";
  }

  const namen = st.quellen.map((q) => q.name).filter(Boolean);
  const tageHer = st.stand
    ? Math.floor((Date.now() - new Date(st.stand).getTime()) / 86400000)
    : null;

  const teile = [
    `Dein Kalender ist verbunden. ${st.anzahl} Termine liegen hier, davon ${st.kommend} in der Zukunft.`,
  ];
  if (namen.length) teile.push(`Quelle: ${namen.join(", ")}.`);
  if (tageHer === null) teile.push("Wann zuletzt eingelesen wurde, weiß ich nicht.");
  else if (tageHer === 0) teile.push("Zuletzt eingelesen: heute.");
  else if (tageHer === 1) teile.push("Zuletzt eingelesen: gestern.");
  else teile.push(`Zuletzt eingelesen: vor ${tageHer} Tagen.`);

  // Eine Quelle, die von selbst nachlädt, ist keine Kopie. Der Hinweis auf
  // das Neuladen stimmt nur für Dateien.
  if (st.quellen.length && st.quellen.every((q) => q.art === "abo" || q.art === "apple")) {
    teile.push("Er gleicht sich beim Öffnen der App von selbst ab, höchstens alle 30 Minuten.");
    return teile.join(" ");
  }
  // Der eigentliche Grund, warum sich der Kalender falsch anfühlt. Der Import
  // ist eine Kopie, kein Abo. Was du seitdem eingetragen hast, fehlt hier.
  if (tageHer !== null && tageHer >= 2) {
    teile.push(`Das heißt: alles, was du in den letzten ${tageHer} Tagen im Kalender geändert hast, `
      + "kenne ich nicht. Der Import ist eine Kopie und kein Abo. Lad ihn im Profil unter Verbindungen neu.");
  } else {
    teile.push("Der Import ist eine Kopie und kein Abo. Nach jeder Änderung in deinem Kalender "
      + "musst du ihn hier einmal neu laden, sonst rechne ich mit dem alten Stand.");
  }
  return teile.join(" ");
}

export function kalenderStand() {
  const bestand = store.getKalender();
  const jetzt = Date.now();
  return {
    quellen: bestand.quellen || [],
    anzahl: (bestand.termine || []).length,
    kommend: (bestand.termine || []).filter((t) => t.bis > jetzt).length,
    stand: bestand.stand,
  };
}

/** Termine eines Tages, aus dem Speicher. */
export function termineFuer(tagIso) {
  return termineAmTag(store.getKalender().termine || [], tagIso);
}

/**
 * Der ausgewertete Tagesablauf. Basis für Werkzeug, Anzeige und Prompt.
 *
 * Ohne Profil gibt es keine Aufstehzeit und keine Ziele. Dann wird mit einem
 * neutralen Tag gerechnet, statt an einer fehlenden Zahl zu scheitern.
 */
const PROFIL_NOTFALL = {
  sex: "male", ageYears: 30, heightCm: 178, weightKg: 80, goal: "maintain",
  dailySteps: 8000, sessions: [], wakeTime: "07:00", sleepTime: "23:00",
};

export function ablaufFuer(tagIso) {
  const profile = profilFuerTag(tagIso) || PROFIL_NOTFALL;
  return tagesablauf({
    tag: tagIso,
    termine: termineFuer(tagIso),
    profile,
    ziele: macroTargets(profile),
    mahlzeiten: 4,
  });
}

/**
 * Was für einen Tag vorzubereiten ist, aus Kalender und Profil. Null ohne
 * Kalender oder wenn nichts zu tun ist, siehe `vorausblick` im Kern.
 */
export function vorausblickFuer(tagIso) {
  const termine = store.getKalender().termine || [];
  if (!termine.length) return null;
  const profile = profilFuerTag(tagIso) || store.getProfile();
  if (!profile) return null;
  return vorausblick({ morgen: ablaufFuer(tagIso), termine, profile });
}

/**
 * Die Abendmitteilungen für die nächsten Tage: jeden Abend das Briefing für
 * den Tag danach. Steht etwas vorzubereiten an, trägt die Mitteilung genau
 * das, sonst Termine und Fokus. Geplant wird bei jedem Öffnen neu, ändert
 * sich der Kalender, ändert sich auch die Mitteilung.
 */
export function vorausblickePlan(heute = todayIso(), tage = 3) {
  const profile = store.getProfile();
  if (!profile) return [];
  const plan = [];
  for (let i = 0; i < tage; i++) {
    const abend = tagPlusIso(heute, i);
    const b = tagesbriefingFuer("abend", Date.now(), tagPlusIso(abend, 1));
    // Termintitel stehen sonst auf dem Sperrbildschirm. Ab Werk ohne.
    const mitTitel = store.getSettings().mitteilungenMitTitel === true;
    // "auf „X“" wird "auf einem Termin", sonst "ein Termin": sonst steht "liegt auf ein Termin" auf dem Sperrbildschirm.
    const ohneTitel = (t) => (mitTitel ? t : String(t)
      .replace(/\b(auf|mit|bei|an|nach|vor) „[^“]*“/g, "$1 einem Termin")
      .replace(/„[^“]*“/g, "ein Termin"));
    if (b?.kurz && b.hatInhalt) plan.push({ tag: abend, uhrzeit: vorausblickUhrzeit(profile, abend), titel: b.titel, text: ohneTitel(b.kurz), art: b.kurz && b.titel === "Zwei Termine überschneiden sich" ? "ueberschneidung" : "vorausblick" });
  }
  return plan;
}

/** Der Tagesablauf in Worten. Leer, solange kein Kalender verbunden ist. */
export function tagesablaufUebersicht(tagIso = todayIso()) {
  if ((store.getKalender().termine || []).length === 0) {
    return "Kein Kalender verbunden. Ohne Termine kann ich den Tagesablauf nicht beurteilen.";
  }
  return tagesablaufText(ablaufFuer(tagIso), tagesessenText(tagesessenFuer(tagIso)) || undefined);
}

/**
 * Ein einzelner Tag aus dem Kalender: Wochentag, Datum und jeder Termin mit
 * Uhrzeit. "Was steht morgen im Kalender" bekam vorher sieben Tage, und der
 * eine gefragte ging darin unter.
 */
export function kalenderEinTag(tagIso) {
  if ((store.getKalender().termine || []).length === 0) {
    return "Kein Kalender verbunden. Im Profil unter Verbindungen lässt sich einer hinzufügen.";
  }
  const a = ablaufFuer(tagIso);
  const kopf = `${tagLang(tagIso)} (${tagWort(tagIso, todayIso())}):`;
  const uhr = (ms) => new Date(ms).toTimeString().slice(0, 5);
  const zeilen = a.termine.map((t) => `- ${uhr(t.von)} bis ${uhr(t.bis)}: ${t.titel}`);
  const ganz = (a.ganztags || []).map((t) => `- ganztägig: ${t.titel}`);
  const geb = (a.geburtstage || []).map((n) => `- Geburtstag: ${n}`);
  if (!zeilen.length && !ganz.length && !geb.length) return `${kopf} nichts im Kalender.`;
  const frei = a.fokusblock ? `\nLängster freier Block: ${uhr(a.fokusblock.von)} bis ${uhr(a.fokusblock.bis)}.` : "";
  return [kopf, ...zeilen, ...ganz, ...geb].join("\n") + frei;
}

/**
 * Wann am gegebenen Tag trainiert wird: die Einheit mit Uhrzeit aus Kalender,
 * Bestellung oder Profil. Steht dort nichts, kommt der erste freie Platz, den
 * der Kern rechnet, nie eine Uhrzeit aus dem Modell.
 */
export function trainingZeitText(tagIso) {
  const wort = tagWort(tagIso, todayIso());
  const t = trainingFuerBriefing(tagIso);
  const termine = store.getKalender().termine || [];
  const profile = store.getProfile() || PROFIL_NOTFALL;
  if (t?.gestrichen) return `Das Training ist ${wort} gestrichen, der Tag gehört der Erholung.`;
  if (t?.um) {
    const dauer = t.minuten || 60;
    const von = new Date(`${tagIso}T${t.um}:00`).getTime();
    const bis = von + dauer * 60000;
    const stoerer = termineFuer(tagIso).find((x) => !x.ganztags && x.von < bis && x.bis > von
      && !/training|gym|sport|workout/i.test(x.titel || ""));
    const basis = `${t.titel} ${wort === "heute" || wort === "morgen" || wort === "übermorgen" ? wort : `am ${tagLang(tagIso)}`} um ${t.um}, rund ${dauer} Minuten.`;
    if (!stoerer) return basis;
    const platz = freienPlatzFinden({ termine, profile, wunsch: { minuten: dauer, ab: new Date(`${tagIso}T00:00:00`).getTime(), tage: 1, uhrzeit: t.um } });
    return `${basis} Dort liegt aber „${stoerer.titel}“. ${platz ? `Frei wäre ${platzText(platz)}.` : "An dem Tag finde ich keinen freien Platz dafür."}`;
  }
  // Für heute zählt der Rest des Tages, nicht der Morgen, der schon vorbei ist.
  const ab = Math.max(Date.now(), new Date(`${tagIso}T00:00:00`).getTime());
  const platz = freienPlatzFinden({ termine, profile, wunsch: { minuten: 60, ab, tage: tagIso === todayIso() ? 3 : 1 } });
  const fuer = wort === "heute" || wort === "morgen" || wort === "übermorgen" ? wort : tagLang(tagIso);
  return `Für ${fuer} steht kein Training in deinem Plan. ${platz ? `Wenn du trainieren willst, ist ${platzText(platz)} frei.` : "Ein freier Platz für eine Stunde ist an dem Tag nicht da."}`;
}

/** Die nächsten Tage in je einer Zeile. */
export function kalenderUebersicht(tage = 7) {
  if ((store.getKalender().termine || []).length === 0) {
    return "Kein Kalender verbunden. Im Profil unter Verbindungen lässt sich einer hinzufügen.";
  }
  const heute = todayIso();
  const ablaeufe = [];
  for (let i = 0; i < Math.max(1, Math.min(14, tage)); i++) {
    const d = new Date(`${heute}T12:00:00`);
    d.setDate(d.getDate() + i);
    ablaeufe.push(ablaufFuer(d.toISOString().slice(0, 10)));
  }
  return wochenText(ablaeufe);
}

/* ---------- Aufgaben und Tagesrhythmus ---------- */

/**
 * Was heute noch frei ist, nach Kalender.
 *
 * Ohne Kalender gibt es keine belastbare Zahl. Dann wird mit der Zeit bis zur
 * Schlafenszeit gerechnet und das steht auch in der Begründung, damit niemand
 * eine gemessene Zahl vermutet, wo geschätzt wurde.
 */
function zeitbudget(jetzt = Date.now()) {
  const a = ablaufFuer(todayIso());
  const rest = restDesTages(a, jetzt);
  const hatKalender = (store.getKalender().termine || []).length > 0;
  return {
    freieMinuten: hatKalender ? rest.freieMinuten : rest.restMinuten,
    bereitsGearbeitet: hatKalender ? rest.belegtBisJetzt : 0,
    hatKalender,
  };
}

/**
 * Die eigenen Aufgaben und die aus Todoist, zusammen.
 *
 * Todoist nur, solange ein Token hinterlegt ist. Wer die Verbindung löst,
 * soll nicht weiter mit einer alten Kopie planen.
 */
export function alleAufgaben() {
  const eigene = store.getAufgaben();
  if (!todoistVerbunden()) return eigene;
  return [...eigene, ...(store.getTodoist().aufgaben || [])];
}

export function todoistVerbunden() {
  return Boolean(String(store.getSettings().todoistToken || "").trim());
}

/** Wie lange ein gelesener Stand aus Todoist als frisch gilt. */
const TODOIST_FRISCH_MS = 5 * 60000;

/**
 * Liest Todoist neu, wenn der Stand älter als fünf Minuten ist.
 *
 * Gibt einen Satz zurück, wenn etwas nicht geklappt hat, sonst einen leeren.
 * Ein Fehler hält die Planung nicht auf: es wird mit dem letzten Stand
 * gerechnet, und das steht dann dabei. Ein Plan ohne Netz ist besser als
 * keiner, aber nur, wenn er sagt, worauf er beruht.
 */
export async function todoistAktualisieren({ erzwingen = false, fetchImpl } = {}) {
  if (!todoistVerbunden()) return "";
  const alt = store.getTodoist();
  const alter = alt.abgerufen ? Date.now() - Date.parse(alt.abgerufen) : Infinity;
  if (!erzwingen && alter < TODOIST_FRISCH_MS) return "";
  try {
    const aufgaben = await todoistAufgaben(todayIso(), { token: store.getSettings().todoistToken, fetchImpl });
    store.setTodoist({ abgerufen: new Date().toISOString(), aufgaben });
    return "";
  } catch (e) {
    const wann = alt.abgerufen ? ` Gerechnet ist mit dem Stand von ${uhrzeitVon(Date.parse(alt.abgerufen))} Uhr.` : "";
    return `${e?.message || "Todoist war nicht erreichbar."}${wann}`;
  }
}

export function aufgabenPlan(jetzt = Date.now()) {
  // Dieselbe Uhrzeit wie der Plan mit Zeiten. Rechnet die Priorisierung mit
  // der echten Uhr und der Plan mit einer anderen, passen beide nicht zusammen.
  const budget = zeitbudget(jetzt);
  const plan = priorisiere({
    aufgaben: alleAufgaben(),
    tag: todayIso(),
    freieMinuten: budget.freieMinuten,
    bereitsGearbeitet: budget.bereitsGearbeitet,
  });
  // Am Feiertag steht nur das Nötige auf heute, alles andere darunter.
  const frei = store.getSettings().feiertagVoll === todayIso() ? null : feiertagLage();
  if (frei?.offen) {
    const noetig = new Set(frei.plan.noetig.map((a) => a.id));
    const alle = [...plan.heute, ...plan.morgen, ...plan.spaeter];
    plan.spaeter = [...plan.heute, ...plan.spaeter].filter((a) => !noetig.has(a.id));
    plan.morgen = plan.morgen.filter((a) => !noetig.has(a.id));
    plan.heute = alle.filter((a) => noetig.has(a.id));
    plan.geplanteMinuten = plan.heute.reduce((s, a) => s + (Number(a.minuten) || 0), 0);
    plan.begruendung = [];
    plan.feiertag = frei;
  }
  if (!budget.hatKalender) {
    plan.begruendung.push(
      "Kein Kalender verbunden, deshalb ohne deine Termine.",
    );
  }
  const angenommen = [...plan.heute, ...plan.morgen].filter((a) => a.dauerAngenommen).length;
  if (angenommen > 0) {
    plan.begruendung.push(
      `Bei ${angenommen} ${angenommen === 1 ? "Aufgabe" : "Aufgaben"} aus Todoist steht keine Dauer, gerechnet ist mit 30 Minuten. ` +
      "Trag in Todoist eine Dauer ein, dann rechne ich damit.",
    );
  }
  return plan;
}

/**
 * Was heute ausser Terminen belegt ist: das Training aus dem Profil und eine
 * halbe Stunde je Mahlzeit.
 *
 * Die halbe Stunde ist eine Regel und keine Messung. Ohne sie legt der Plan
 * eine Aufgabe genau auf die Uhrzeit, zu der die App selbst eine Mahlzeit
 * empfiehlt.
 */
function belegtAusserKalender(tagIso, ablauf) {
  const profile = store.getProfile() || PROFIL_NOTFALL;
  const wochentag = new Date(`${tagIso}T12:00:00`).getDay();
  const belegt = [];
  for (const s of profile.sessions || []) {
    if (Number(s.weekday) !== wochentag || !/^\d{1,2}:\d{2}$/.test(String(s.startsAt || ""))) continue;
    const [h, m] = String(s.startsAt).split(":").map(Number);
    const von = new Date(`${tagIso}T00:00:00`);
    von.setHours(h, m, 0, 0);
    belegt.push({ von: von.getTime(), bis: von.getTime() + Math.max(15, Number(s.minutes) || 60) * 60000 });
  }
  for (const e of ablauf.essensfenster || []) belegt.push({ von: e.um, bis: e.um + 30 * 60000 });
  return belegt;
}

/**
 * Feiertag heute oder morgen: Name, was nötig ist, wohin der Rest passt und
 * der Hinweis. Null an jedem anderen Tag. Regionale Feiertage kommen aus den
 * ganztägigen Einträgen im Kalender.
 */
export function feiertagLage(tag = todayIso()) {
  const termine = store.getKalender().termine || [];
  const ganz = (t) => { const von = new Date(`${t}T12:00:00`).getTime(); return termine.filter((x) => x.ganztags && x.von <= von && x.bis > von).map((x) => String(x.titel || "")); };
  const name = feiertag(tag, ganz(tag));
  if (!name) return null;
  const tage = Array.from({ length: 8 }, (_, i) => tagPlusIso(tag, i + 1)).map((t) => {
    const a = ablaufFuer(t);
    const luecken = lueckenOhne(a.luecken, belegtAusserKalender(t, a));
    return { tag: t, feiertag: Boolean(feiertag(t, ganz(t))), termine: a.termine.length, freieMinuten: Math.round(luecken.reduce((s, l) => s + Math.max(0, l.bis - l.von), 0) / 60000) };
  });
  const plan = feiertagsplan(alleAufgaben(), tag, tage);
  // Drei Tage davor und danach: so voll ist es rund um den Feiertag.
  const von = new Date(`${tagPlusIso(tag, -3)}T00:00:00`).getTime(), bis = new Date(`${tagPlusIso(tag, 4)}T00:00:00`).getTime();
  const rundherum = termine.filter((t) => !t.ganztags && !t.frei && t.von >= von && t.von < bis).length;
  const offen = plan.noetig.length + plan.rest.length;
  return { name, plan, offen, text: feiertagText(name, plan, rundherum, tag === todayIso() ? "heute" : tag === tagPlusIso(todayIso(), 1) ? "morgen" : tagWort(tag, todayIso()).split(",")[0]), schiebbar: plan.rest.filter((r) => !todoistIdVon(r.aufgabe.id)) };
}

/** Verteilt den Rest auf die nächsten freien Tage. Gibt zurück, was sich geändert hat, und den Weg zurück. */
export function feiertagVerschieben() {
  const lage = feiertagLage();
  if (!lage?.schiebbar.length) return null;
  const vorher = store.getAufgaben().map((a) => ({ ...a }));
  for (const { aufgabe, tag } of lage.schiebbar) aufgabeVerschieben(aufgabe.id, tag);
  const jeTag = new Map();
  for (const { aufgabe, tag } of lage.schiebbar) jeTag.set(tag, [...(jeTag.get(tag) || []), aufgabe.text]);
  return {
    zahl: lage.schiebbar.length,
    zeilen: [...jeTag].sort(([a], [b]) => a.localeCompare(b)).map(([tag, texte]) => `- ${tagLang(tag).replace(/,.*/, "")}: ${texte.join(", ")}`),
    zurueck: () => store.setAufgaben(vorher),
  };
}

/** Der Tag mit Uhrzeiten: Reihenfolge aus `aufgabenPlan`, Zeiten aus dem Kalender. */
export function tagesplan(jetzt = Date.now()) {
  const plan = aufgabenPlan(jetzt);
  const tag = todayIso();
  const ablauf = ablaufFuer(tag);
  const luecken = lueckenOhne(ablauf.luecken, belegtAusserKalender(tag, ablauf));
  // Eine Aufgabe, die daevo heute als eigenen Termin in den Kalender gelegt
  // hat, steht dort fest. Ohne das zählte der Termin als belegt, und der Plan
  // legte dieselbe Aufgabe ein zweites Mal woandershin: zwei Uhrzeiten für
  // eine Sache, und der Morgen widersprach dem Kalender.
  const fest = new Map();
  for (const k of (Array.isArray(store.getSettings().kalenderAenderungen) ? store.getSettings().kalenderAenderungen : [])) {
    if (k.art === "angelegt" && k.aufgabeId && k.nachher && ortsTag(k.nachher.von) === tag) fest.set(k.aufgabeId, k.nachher);
  }
  // Nach Feierabend kommt nichts mehr auf den Plan, ausser es darf nicht warten.
  const grenze = { spaetestens: feierabendFuerTag(ablauf.wachVon, ablauf.wachBis), ausnahme: darfNachFeierabend };
  if (!fest.size) return { plan, zeiten: zeitplan({ aufgaben: plan.heute, luecken, ab: jetzt, ...grenze }) };
  const z = zeitplan({ aufgaben: plan.heute.filter((a) => !fest.has(a.id)), luecken, ab: jetzt, ...grenze });
  const gesetzt = plan.heute.filter((a) => fest.has(a.id)).map((a) => ({ aufgabe: a, von: fest.get(a.id).von, bis: fest.get(a.id).bis }));
  return { plan, zeiten: { ...z, bloecke: [...z.bloecke, ...gesetzt].sort((x, y) => x.von - y.von) } };
}

export function tagesplanText(jetzt = Date.now()) {
  const { plan, zeiten } = tagesplan(jetzt);
  if (plan.feiertag) {
    const rest = plan.feiertag.schiebbar.length;
    return [plan.feiertag.text, ...plan.heute.map((a) => `- ${a.text}`), rest ? `Den Rest lege ich dir auf freie Tage. Sag: verschieb den Rest.` : ""].filter(Boolean).join("\n");
  }
  const zeilen = [zeitplanText(zeiten)];
  if (plan.morgen.length) zeilen.push(`Kann bis morgen warten: ${plan.morgen.map((a) => a.text).join(", ")}.`);
  if (plan.spaeter.length) zeilen.push(`Kann warten: ${plan.spaeter.map((a) => a.text).join(", ")}.`);
  for (const b of plan.begruendung) zeilen.push(b);
  return zeilen.join("\n");
}

/** Die nächsten sieben Tage, heute zuerst. */
export function wochenplanFuer(jetzt = Date.now()) {
  const tage = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(`${todayIso()}T12:00:00`);
    d.setDate(d.getDate() + i);
    const tag = d.toISOString().slice(0, 10);
    const ablauf = ablaufFuer(tag);
    const luecken = lueckenOhne(ablauf.luecken, belegtAusserKalender(tag, ablauf));
    // Heute zählt nur, was noch vor einem liegt.
    const ab = i === 0 ? jetzt : 0;
    const frei = luecken.reduce((s, l) => s + Math.max(0, l.bis - Math.max(l.von, ab)), 0) / 60000;
    const bloecke = luecken.map((l) => Math.round(Math.max(0, l.bis - Math.max(l.von, ab)) / 60000)).filter((m) => m > 0);
    tage.push({ tag, freieMinuten: Math.round(frei), belegtMinuten: ablauf.belegtMinuten, bloecke });
  }
  return wochenplan({ aufgaben: alleAufgaben(), tage });
}

/**
 * Was die Bereitschaft heute an Zahlen bekommt.
 *
 * Eine Stelle für beides, Bereitschaft und Trainingsanpassung. Zwei
 * Rechnungen derselben Eingabe laufen irgendwann auseinander, und dann sagt
 * die eine Ansicht "bereit" und die andere "leichter trainieren".
 */
export function bereitschaftsEingabe(day = todayIso()) {
  const morgen = (store.getDay(day).checkins || []).filter((c) => c.kind === "morning").pop();
  const boegen = store.getCheckinBoegen().filter((b) => Number.isFinite(Number(b?.werte?.stress)));
  const letzter = boegen.sort((a, b) => String(a.tag).localeCompare(String(b.tag))).pop();
  const alter = letzter
    ? Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${letzter.tag}T00:00:00Z`)) / 86400000)
    : null;
  return {
    schlafQualitaet: morgen?.sleepQuality ?? null,
    energie: morgen?.energy ?? null,
    belastung: belastung({ tage: alleTage(), heute: day }),
    stress: letzter ? Number(letzter.werte.stress) : null,
    stressAlterTage: Number.isFinite(alter) ? alter : null,
  };
}

/**
 * Das Training von heute an Schlaf, Stress und Kalender angepasst.
 *
 * Die geplante Einheit kommt aus dem Profil, nicht aus dem Kalender. Ein
 * Kalendertermin sagt, wann trainiert wird, aber nicht was, und eine
 * geratene Trainingsart würde die falsche Anweisung erzeugen.
 */
export function trainingsanpassungText(angaben = {}, jetzt = Date.now()) {
  const day = todayIso();
  const profile = store.getProfile() || PROFIL_NOTFALL;
  const wochentag = new Date(`${day}T12:00:00`).getDay();
  const session = (profile.sessions || [])
    .filter((s) => Number(s.weekday) === wochentag)
    .sort((a, b) => String(a.startsAt).localeCompare(String(b.startsAt)))[0];
  const geplant = session
    ? { art: session.type, minuten: Number(session.minutes) || 60, quelle: `deinem Trainingsplan, ${session.startsAt} Uhr` }
    : null;

  const eingabe = bereitschaftsEingabe(day);
  const hatKalender = (store.getKalender().termine || []).length > 0;
  const frei = hatKalender ? restDesTages(ablaufFuer(day), jetzt).freieMinuten : null;

  const an = trainingAnpassen({
    schlafMinuten: store.getDay(day).gesundheit?.schlafMinuten ?? null,
    schlafQualitaet: eingabe.schlafQualitaet,
    stress: eingabe.stressAlterTage !== null && eingabe.stressAlterTage <= 7 ? eingabe.stress : null,
    bereitschaft: bereitschaft(eingabe),
    freieMinuten: frei,
    geplant,
    angaben: { schlechtGeschlafen: angaben.schlechtGeschlafen === true, gestresst: angaben.gestresst === true },
  });
  return anpassungText(an, geplant, geplant ? undefined : "Für heute ist keine Einheit geplant.");
}

export function wochenplanTextFuer(jetzt = Date.now()) {
  const text = wochenplanText(wochenplanFuer(jetzt));
  return (store.getKalender().termine || []).length
    ? text
    : `${text}\nKein Kalender verbunden, deshalb ohne deine Termine.`;
}

export function aufgabenPlanText() {
  return planText(aufgabenPlan(), todayIso());
}

/**
 * Eine Aufgabe anlegen und dabei vom Coach einstufen lassen.
 *
 * Der Nutzer schreibt hin, was zu tun ist, und sonst nichts. Wer beim
 * Eintragen eine Wichtigkeit auswählen muss, wählt beim dritten Mal immer
 * dieselbe, und eine Liste, in der alles wichtig ist, ist keine Liste.
 *
 * Der Coach sieht dabei mehr als ein Auswahlfeld: den Wortlaut, die Ziele aus
 * dem Profil und was sonst offen ist. Ohne Schlüssel greift der Regelweg, und
 * das steht dann auch an der Aufgabe.
 */
export async function aufgabeEinstufen(text) {
  const profile = store.getProfile();
  const ziel = { fat_loss: "Fett verlieren", maintain: "Gewicht halten", lean_bulk: "Muskeln aufbauen" };
  const offen = store.getAufgaben().filter((a) => !a.erledigt).map((a) => a.text);

  return einstufeAufgabe(provider(), text, {
    heute: todayIso(),
    ziele: profile
      ? [
        `Körperziel: ${ziel[profile.goal] || profile.goal}.`,
        store.getSettings().anweisungen || "",
        brain.contextFor("ziele arbeit geld aufbau", 4),
      ].filter(Boolean).join("\n")
      : undefined,
    offen,
    // Einstufen ist eine Wertung, keine Texterkennung. Sie hängt an den
    // Zielen des Nutzers, nicht am Wortlaut, deshalb nicht das kleinste Modell.
    modell: modellFuerBilder(store.getSettings().modellWahl || "auto").id,
  });
}

/**
 * Schiebt eine in daevo angelegte Aufgabe nach Todoist, wenn es verbunden ist.
 *
 * Wer Todoist verbunden hat, führt seine Liste dort. Im Betrieb stand eine
 * Aufgabe, die er im Chat angelegt hatte, nur in daevo und fehlte in Todoist.
 * Danach liegt sie nur noch als Todoist Aufgabe vor, nicht zweimal. Klappt
 * das Anlegen dort nicht, bleibt sie in daevo, und der Satz sagt es.
 */
export async function aufgabeNachTodoist(a, { fetchImpl } = {}) {
  if (!a || !todoistVerbunden() || todoistIdVon(String(a.id))) return { aufgabe: a, todoist: false };
  try {
    const neu = await todoistAnlegen(
      { text: a.text, faellig: a.faellig, wichtigkeit: a.wichtigkeit, minuten: a.minuten },
      todayIso(),
      { token: store.getSettings().todoistToken, fetchImpl },
    );
    const aufgabe = { ...neu, ...(a.warum ? { warum: a.warum } : {}) };
    store.setAufgaben(store.getAufgaben().filter((x) => x.id !== a.id));
    const stand = store.getTodoist();
    store.setTodoist({ ...stand, aufgaben: [...(stand.aufgaben || []).filter((x) => x.id !== aufgabe.id), aufgabe] });
    return { aufgabe, todoist: true };
  } catch (e) {
    return { aufgabe: a, todoist: false, fehler: `In Todoist konnte ich sie nicht anlegen, sie steht in daevo. ${e?.message || ""}`.trim() };
  }
}

/** Legt eine Aufgabe an und lässt den Coach einstufen. Gibt beides zurück. */
export async function aufgabeAnlegenEingestuft(text, quelle = "nutzer", { nachTodoist = true } = {}) {
  const sauber = String(text || "").trim();
  if (sauber.length < 3) return null;
  const e = await aufgabeEinstufen(sauber);
  const a = aufgabeAnlegen({
    text: sauber,
    minuten: e.minuten,
    wichtigkeit: e.wichtigkeit,
    faellig: e.faellig,
    warum: e.warum,
    regelbasiert: e.regelbasiert,
    quelle,
  });
  if (!a) return null;
  const t = nachTodoist ? await aufgabeNachTodoist(a) : { aufgabe: a, todoist: false };
  return { aufgabe: t.aufgabe, einstufung: e, text: [einstufungText(e), t.fehler].filter(Boolean).join(" "), todoist: t.todoist };
}

export function aufgabeAnlegen({ text, minuten, faellig, wichtigkeit, warum, regelbasiert, quelle = "nutzer" }) {
  const sauber = String(text || "").trim().slice(0, 200);
  if (sauber.length < 3) return null;
  const aufgaben = store.getAufgaben();
  aufgaben.push({
    id: newId(),
    text: sauber,
    minuten: Math.max(5, Math.min(480, Number(minuten) || 30)),
    faellig: faellig || null,
    wichtigkeit: Math.max(1, Math.min(3, Number(wichtigkeit) || 2)),
    erledigt: false,
    erstellt: new Date().toISOString(),
    warum: String(warum || "").slice(0, 160),
    regelbasiert: Boolean(regelbasiert),
    quelle,
  });
  store.setAufgaben(aufgaben);
  return aufgaben[aufgaben.length - 1];
}

/** Findet eine Aufgabe über Wortüberlappung. Genau wie im Gedächtnis. */
// Wörter, die in jedem Satz über Aufgaben stehen und nichts über die Aufgabe sagen.
const FUELLWOERTER = new Set(["ist", "sind", "war", "die", "der", "das", "den", "dem", "und", "aber", "noch", "nicht",
  "erledigt", "fertig", "gemacht", "hab", "habe", "ich", "mit", "durch", "aufgabe", "aufgaben", "abhaken", "hake",
  "bitte", "mal", "schon", "jetzt", "heute", "alles", "auch", "doch", "dann", "von", "vom", "zum", "zur"]);

/**
 * Findet die offene Aufgabe, die der Satz meint. Füllwörter zählen nicht, und
 * bei Gleichstand wird keine gewählt: abhaken oder löschen auf Verdacht trifft
 * im Zweifel die falsche, bei Todoist gleich dort.
 */
export function aufgabeFinden(text) {
  const worte = foldUm(text).split(/\W+/).filter((w) => w.length > 2 && !FUELLWOERTER.has(w));
  let bester = null;
  let beste = 0;
  let gleichauf = false;
  for (const a of alleAufgaben()) {
    if (a.erledigt) continue;
    const ziel = foldUm(a.text);
    const treffer = worte.filter((w) => ziel.includes(w)).length;
    if (treffer > beste) { beste = treffer; bester = a; gleichauf = false; }
    else if (treffer === beste && treffer > 0) gleichauf = true;
  }
  return beste > 0 && !gleichauf ? bester : null;
}

/**
 * Hakt eine Aufgabe ab, egal woher sie kommt.
 *
 * Eine Aufgabe aus Todoist wird zuerst dort geschlossen und erst danach hier
 * entfernt. Andersherum stünde sie bei einem Netzfehler hier als erledigt und
 * dort weiter offen, und beim nächsten Lesen käme sie zurück, ohne dass
 * jemand weiss, warum. Gibt einen Satz zurück, der sagt, was passiert ist.
 */
export async function aufgabeErledigen(id, { fetchImpl } = {}) {
  const a = alleAufgaben().find((x) => x.id === id);
  if (!a) return { ok: false, text: "Die Aufgabe gibt es nicht mehr." };
  const todoistId = todoistIdVon(id);
  if (!todoistId) {
    aufgabeAbhaken(id);
    return { ok: true, text: `Abgehakt: ${a.text}.`, rueck: { id } };
  }
  try {
    await todoistAbhaken(todoistId, { token: store.getSettings().todoistToken, fetchImpl });
  } catch (e) {
    return { ok: false, text: `In Todoist konnte ich "${a.text}" nicht abhaken. ${e?.message || ""}`.trim() };
  }
  const stand = store.getTodoist();
  const alt = (stand.aufgaben || []).find((x) => x.id === id);
  store.setTodoist({ ...stand, aufgaben: (stand.aufgaben || []).filter((x) => x.id !== id) });
  return { ok: true, text: `Abgehakt, auch in Todoist: ${a.text}.`, rueck: { id, todoistId, aufgabe: alt } };
}

/**
 * Nimmt ein Abhaken zurück. Ein Haken liegt auf dem Handy direkt unter dem
 * Daumen, und ein Fehltipp hakte bisher endgültig ab, in Todoist gleich mit.
 * Todoist zuerst und dann der lokale Stand, aus demselben Grund wie beim
 * Abhaken: sonst stünde die Aufgabe hier offen und dort erledigt.
 */
export async function aufgabeWiederOeffnen(rueck, { fetchImpl } = {}) {
  if (!rueck?.id) return { ok: false, text: "Da gibt es nichts zurückzunehmen." };
  if (rueck.todoistId) {
    try {
      await todoistWiederOeffnen(rueck.todoistId, { token: store.getSettings().todoistToken, fetchImpl });
    } catch (e) {
      return { ok: false, text: `In Todoist ging das Zurückholen nicht. ${e?.message || ""}`.trim() };
    }
    const stand = store.getTodoist();
    const liste = stand.aufgaben || [];
    if (rueck.aufgabe && !liste.some((x) => x.id === rueck.id)) store.setTodoist({ ...stand, aufgaben: [...liste, rueck.aufgabe] });
    return { ok: true, text: "Wieder offen, auch in Todoist." };
  }
  const aufgaben = store.getAufgaben();
  const a = aufgaben.find((x) => x.id === rueck.id);
  if (!a) return { ok: false, text: "Die Aufgabe gibt es nicht mehr." };
  a.erledigt = false;
  delete a.erledigtAm;
  store.setAufgaben(aufgaben);
  return { ok: true, text: "Wieder offen." };
}

export function aufgabeAbhaken(id) {
  const aufgaben = store.getAufgaben();
  const a = aufgaben.find((x) => x.id === id);
  if (!a) return false;
  a.erledigt = true;
  a.erledigtAm = new Date().toISOString();
  store.setAufgaben(aufgaben);
  return true;
}

/**
 * Die Einstufung von Hand ändern.
 *
 * Eine Einschätzung, die man nicht korrigieren kann, ist eine Bevormundung.
 * Ein Tipp auf die Einstufung schaltet weiter, mehr braucht es nicht.
 */
export function aufgabeUmstufen(id) {
  const aufgaben = store.getAufgaben();
  const a = aufgaben.find((x) => x.id === id);
  if (!a) return null;
  a.wichtigkeit = (a.wichtigkeit % 3) + 1;
  a.warum = "von dir geändert";
  a.regelbasiert = false;
  store.setAufgaben(aufgaben);
  return a;
}

/**
 * Legt eine eigene Aufgabe auf einen späteren Tag.
 *
 * Gesetzt wird `ab`, nicht die Frist. Liegt eine Frist vor dem neuen Tag,
 * wandert sie mit: wer bewusst auf Donnerstag schiebt, weiss, dass Mittwoch
 * nicht mehr klappt, und eine Frist vor dem Starttag wäre im Wochenplan für
 * immer gerissen. Aufgaben aus Todoist werden dort verschoben, nicht hier: das
 * nächste Lesen würde jede Änderung hier überschreiben.
 */
export function aufgabeVerschieben(id, tag) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(tag || ""))) return null;
  const aufgaben = store.getAufgaben();
  const a = aufgaben.find((x) => x.id === id);
  if (!a) return null;
  a.ab = tag;
  if (a.faellig && a.faellig < tag) a.faellig = tag;
  store.setAufgaben(aufgaben);
  return a;
}

export function aufgabeLoeschen(id) {
  store.setAufgaben(store.getAufgaben().filter((a) => a.id !== id));
}

function foldUm(text) {
  return String(text || "").toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
}

/** Die zuletzt erfasste Mahlzeit von heute, mit ihren Nährwerten. */
function letzteMahlzeit(day = todayIso()) {
  const data = store.getDay(day);
  const meal = ohneKleineZusaetze(data.meals).at(-1);
  if (!meal) return null;
  // Die Posten und nicht der Satz, mit dem sie eingetragen wurden. Sonst
  // stand im Mittags Check-in "Ich hab gerade 250 g Magerquark gegessen: 213 kcal".
  const namen = (meal.entries || []).map((e) => `${e.quantity} ${e.name}`.trim()).join(", ");
  const summe = { text: namen || meal.text || "Mahlzeit", kcal: 0, proteinG: 0, fatG: 0, carbsG: 0 };
  for (const e of meal.entries) {
    summe.kcal += e.kcal;
    summe.proteinG += e.proteinG;
    summe.fatG += e.fatG;
    summe.carbsG += e.carbsG;
  }
  return summe;
}

/**
 * Der Mittags Check-in.
 *
 * Speichert die drei Werte und gibt zurück, was sie im Zusammenhang mit der
 * zuletzt erfassten Mahlzeit bedeuten. Die Bewertung kommt aus dem Rechenkern,
 * nicht aus dem Modell.
 */
export function mittagscheck({ energie, konzentration, saettigung, notiz = "" }) {
  const day = todayIso();
  const n = dayNumbers(day);
  const morgens = n.data.checkins.find((c) => c.kind === "morning");

  const befund = mittagsBefund({
    energie, konzentration, saettigung,
    mahlzeit: letzteMahlzeit(day),
    ziele: n.targets,
    bisherKcal: n.totals.kcal,
    wasserMl: n.totals.waterMl,
    schlafQualitaet: morgens?.sleepQuality ?? null,
  });

  store.addCheckin(day, {
    kind: "midday",
    at: nowTime(),
    note: notiz,
    energy: energie,
    concentration: konzentration,
    satiety: saettigung,
    sleepQuality: null,
    mood: null,
  });

  return befund;
}

/**
 * Die Antwort auf die Energiefrage aus der Push Nachricht.
 *
 * Eigener Pfad neben dem Mittags Check-in, weil hier nur eine Zahl kommt.
 * Konzentration und Sättigung mitzuraten wäre einfach und falsch: die App
 * würde danach mit Werten rechnen, die niemand angegeben hat.
 *
 * Läuft ohne Modell und ohne Schlüssel. Unter 5 von 10 kommen Vorschläge,
 * darüber nicht.
 */
export function energieCheck(energie) {
  const day = todayIso();
  const n = dayNumbers(day);
  const morgens = n.data.checkins.find((c) => c.kind === "morning");
  const letzte = letzteMahlzeit(day);
  const meals = ohneKleineZusaetze(n.data.meals);
  const letzterEintrag = meals[meals.length - 1];

  const befund = energieBefund({
    energie,
    mahlzeit: letzte,
    stundenSeitMahlzeit: stundenSeit(letzterEintrag?.at),
    zielKcal: n.targets.kcal,
    zielWasserMl: n.targets.waterMl,
    wasserMl: n.totals.waterMl,
    schlafQualitaet: morgens?.sleepQuality ?? null,
  });

  store.addCheckin(day, {
    kind: "energie",
    at: nowTime(),
    note: "",
    energy: energie,
    concentration: null,
    satiety: null,
    sleepQuality: null,
    mood: null,
  });

  // Die Ursachen und das Muster über die letzten Wochen, für das Blatt.
  let analyse = null;
  try {
    const verlauf = energieVerlauf(day);
    analyse = energieAnalyse(energie, energieLage(day, nowTime()), verlauf);
  } catch (e) {
    // Die Analyse ist eine Zugabe: scheitert sie, bleibt der Satz.
    console.error(e);
  }
  return { befund, text: energieBefundText(befund), analyse };
}

const hhmm = (uhr) => {
  const t = /^(\d{1,2}):(\d{2})$/.exec(uhr || "");
  return t ? Number(t[1]) * 60 + Number(t[2]) : null;
};

/**
 * Alles, was für die Ursachen eines Tages zählt, bis zu einer Uhrzeit.
 * Derselbe Aufbau für heute und für frühere Tage, damit das Muster dieselbe
 * Rechnung benutzt wie die Antwort.
 */
function energieLage(day, uhr) {
  const n = dayNumbers(day);
  const jetztMin = hhmm(uhr) ?? 0;
  const mahlzeiten = (n.data.meals || [])
    .filter((m) => (m.entries || []).length && (hhmm(m.at) ?? 0) <= jetztMin)
    .map((m) => ({
      uhr: m.at,
      kcal: m.entries.reduce((a, e) => a + e.kcal, 0),
      proteinG: m.entries.reduce((a, e) => a + e.proteinG, 0),
      carbsG: m.entries.reduce((a, e) => a + e.carbsG, 0),
    }));

  const gestern = (() => { const d = new Date(`${day}T12:00:00`); d.setDate(d.getDate() - 1); return todayIso(d); })();
  const gMahlzeiten = (store.getDay(gestern).meals || []).filter((m) => (m.entries || []).length);
  const gesternLetzteMin = gMahlzeiten.length ? hhmm(gMahlzeiten[gMahlzeiten.length - 1].at) : null;

  const g = n.data.gesundheit || {};
  const nacht = g.nacht;
  const phasen = nacht ? (nacht.tiefMin || 0) + (nacht.remMin || 0) + (nacht.kernMin || 0) : 0;
  const tiefProzent = nacht && phasen > 0 ? Math.round((nacht.tiefMin / phasen) * 100)
    : (g.tiefschlafMinuten > 0 && g.schlafMinuten > 0 ? Math.round((g.tiefschlafMinuten / g.schlafMinuten) * 100) : null);
  const morgens = (n.data.checkins || []).find((c) => c.kind === "morning");
  const profil = n.profile ?? {};
  return {
    jetztMin,
    mahlzeiten,
    gesternLetzteMin,
    zielKcal: n.targets.kcal,
    zielWasserMl: n.targets.waterMl,
    wasserMl: n.totals.waterMl,
    schlaf: {
      min: Number(g.schlafMinuten) > 0 ? Number(g.schlafMinuten) : null,
      zielMin: schlafZiel(tagesrandFuer(profil, gestern).sleepTime, tagesrandFuer(profil, day).wakeTime),
      tiefProzent,
      qualitaet: typeof morgens?.sleepQuality === "number" ? morgens.sleepQuality : null,
    },
  };
}

/**
 * Frühere Tage mit einer Energieangabe, mit den Ursachen, die damals
 * dastanden. Die Lage wird zur Uhrzeit der Angabe gerechnet. Die letzten 28
 * Tage, ohne heute.
 */
function energieVerlauf(day) {
  const tage = [];
  for (let i = 1; i <= 28; i++) {
    const d = new Date(`${day}T12:00:00`);
    d.setDate(d.getDate() - i);
    const t = todayIso(d);
    const angaben = (store.getDay(t).checkins || []).filter((c) => (c.kind === "energie" || c.kind === "midday") && typeof c.energy === "number");
    if (!angaben.length) continue;
    const a = angaben[angaben.length - 1];
    tage.push({ energie: a.energy, ursachen: ursachenFinden(energieLage(t, a.at || "14:00")).map((u) => u.id) });
  }
  return tage;
}

/** Stunden zwischen einer Uhrzeit HH:MM von heute und jetzt. Null ohne Zeit. */
function stundenSeit(uhrzeit) {
  if (!uhrzeit || !/^\d{1,2}:\d{2}$/.test(uhrzeit)) return null;
  const [h, m] = uhrzeit.split(":").map(Number);
  const [jetztH, jetztM] = nowTime().split(":").map(Number);
  const diff = (jetztH * 60 + jetztM - (h * 60 + m)) / 60;
  // Ein negativer Abstand heisst, der Eintrag liegt in der Zukunft. Dann sagt
  // die Zahl nichts, und geraten wird nicht.
  return diff >= 0 ? diff : null;
}

export function mittagscheckText(befund) {
  if (befund.kurz) return befund.kurz.length ? befund.kurz.map((k) => `- ${k.titel}: ${k.tat}`).join("\n") : "Gespeichert. Das Essen passt so.";
  const zeilen = [...befund.befund];
  if (befund.massnahmen.length) {
    zeilen.push("");
    for (const m of befund.massnahmen) zeilen.push(m);
  }
  if (befund.aenderung) {
    const a = befund.aenderung;
    const teile = [];
    if (a.kcal) teile.push(`${a.kcal > 0 ? "plus" : "minus"} ${Math.abs(a.kcal)} kcal`);
    if (a.proteinG) teile.push(`${a.proteinG > 0 ? "plus" : "minus"} ${Math.abs(a.proteinG)} g Protein`);
    if (a.carbsG) teile.push(`${a.carbsG > 0 ? "plus" : "minus"} ${Math.abs(a.carbsG)} g Kohlenhydrate`);
    if (teile.length) zeilen.push(`Für die nächste Mahlzeit: ${teile.join(", ")}.`);
  }
  return zeilen.join("\n");
}

/**
 * Kopf leeren.
 *
 * Der Nutzer redet alles raus, was ihm im Kopf herumgeht. Zurück kommt eine
 * geordnete Liste, und die Aufgaben daraus stehen sofort in der Aufgabenliste.
 * Das ist der Punkt: eine Ordnung, die nur auf dem Bildschirm steht und nicht
 * in der Liste landet, ist am nächsten Tag wieder weg.
 *
 * Sorgen und Entscheidungen wandern ins Gedächtnis, nicht in die Aufgaben.
 * Eine Sorge auf einer To Do Liste erzeugt schlechtes Gewissen und sonst nichts.
 */
export async function kopfSortieren(text) {
  const roh = String(text || "").trim();
  if (roh.length < 20) return null;

  const jetzt = new Date();
  const ergebnis = await kopfLeeren(provider(), roh, {
    zeit: `${WEEKDAYS[jetzt.getDay()]}, ${nowTime()} Uhr`,
    kalender: (store.getKalender().termine || []).length ? tagesablaufUebersicht() : "",
    // Kopf leeren ist Planung. Wer hier spart, bekommt eine Liste, die
    // aussieht wie Ordnung und keine ist.
    modell: modellFuerBilder(store.getSettings().modellWahl || "auto").id,
  });

  const angelegt = [];
  for (const a of ergebnis.aufgaben) {
    const neu = aufgabeAnlegen({
      text: a.text, minuten: a.minuten, wichtigkeit: a.wichtigkeit, quelle: "kopf",
    });
    if (neu) angelegt.push((await aufgabeNachTodoist(neu)).aufgabe);
  }

  for (const s of ergebnis.sorgen) {
    brain.add({ text: `Belastet ihn gerade: ${s}`, art: "reflexion", wichtigkeit: 3, schlagworte: ["sorge"], quelle: "kopf" });
  }
  for (const d of ergebnis.entscheidungen) {
    brain.add({ text: `Offene Entscheidung: ${d}`, art: "hinweis", wichtigkeit: 4, schlagworte: ["entscheidung"], quelle: "kopf" });
  }

  // Gemerkt für die Präsentation unter der Antwort. Nur das letzte, und
  // nur einen Tag: am nächsten Morgen ist ein anderer Kopf leer zu machen.
  store.setSettings({ ...store.getSettings(), kopfLetzt: { am: Date.now(), ergebnis } });
  return { ergebnis, angelegt, text: kopfText(ergebnis) };
}

/** Das letzte Kopf leeren, solange es jünger als ein Tag ist. */
export function kopfLetzter(jetzt = Date.now()) {
  const k = store.getSettings().kopfLetzt;
  return k?.ergebnis && jetzt - Number(k.am) < 86_400_000 ? k.ergebnis : null;
}

/**
 * Die Mahlzeiten eines Tages, an den Kalender gelegt, mit Rezept.
 *
 * Vorher teilte der Tagesablauf das Ziel gleichmässig auf vier Zeiten, und
 * jede Zeile hiess "787 kcal". Jetzt rechnet `tagesessen` im Kern: was schon
 * gegessen ist, zählt ab, das Training verschiebt Zeit und Grösse, und jede
 * Mahlzeit bekommt ein Gericht, das zu Ausschlüssen und Vorrat passt.
 */
/**
 * Selbst gewählte Mahlzeiten statt des Vorschlags, aus dem Briefing über
 * "Ändern". Sie liegen getrennt vom Tag in `settings.essenWahl`: eine
 * Mahlzeit für morgen ist geplant und nicht gegessen. Als Eintrag stünde sie
 * heute schon in den Zahlen, und was nicht eingetragen ist, gilt als
 * vergessen, nicht umgekehrt. Ist sie gegessen und eingetragen, gilt der
 * Eintrag. Gehalten werden 14 Tage.
 */
export function essenWahlFuer(tagIso) {
  return (store.getSettings().essenWahl || []).filter((w) => w.tag === tagIso);
}

export function essenWahlSetzen(tagIso, art, wahl) {
  const st = store.getSettings();
  const grenze = isoMinus(todayIso(), 14);
  const liste = (st.essenWahl || []).filter((w) => !(w.tag === tagIso && w.art === art) && w.tag >= grenze);
  if (wahl?.posten?.length) {
    liste.push({ tag: tagIso, art, name: String(wahl.name || "").trim().slice(0, 80) || wahl.posten.map((x) => x.name).join(", ").slice(0, 80),
      ...(wahl.um ? { um: wahl.um } : {}),
      posten: wahl.posten.map((x) => ({ name: x.name, quantity: x.quantity, kcal: Number(x.kcal) || 0, proteinG: Number(x.proteinG) || 0, fatG: Number(x.fatG) || 0, carbsG: Number(x.carbsG) || 0 })) });
  }
  store.setSettings({ ...store.getSettings(), essenWahl: liste });
}

/**
 * Eine geplante Mahlzeit von heute mit einem Tipp als gegessen eintragen,
 * die eigene Wahl oder den Vorschlag von daevo in der gerechneten Portion.
 * Die Uhrzeit ist die geplante, aber nie später als jetzt: gegessen ist, was
 * schon passiert ist. Danach fällt die Wahl weg, denn ab jetzt gilt der
 * Eintrag. Gibt die Kennung der Mahlzeit zurück, oder null, wenn es für
 * diese Art heute nichts zum Eintragen gibt.
 */
export function geplanteMahlzeitEintragen(art, jetzt = Date.now()) {
  const tag = todayIso();
  const m = tagesessenFuer(tag, jetzt).mahlzeiten.find((x) => x.art === art);
  if (!m) return null;
  const quelle = m.gewaehlt?.posten?.length ? m.gewaehlt.posten
    : (m.rezept?.posten || []).map((p) => ({ name: p.name, quantity: p.menge || `${p.gramm} g`, kcal: p.kcal, proteinG: p.proteinG, fatG: p.fatG, carbsG: p.carbsG }));
  const entries = quelle.map((p) => ({ name: p.name, quantity: p.quantity, kcal: Number(p.kcal) || 0, proteinG: Number(p.proteinG) || 0, fatG: Number(p.fatG) || 0, carbsG: Number(p.carbsG) || 0 }));
  if (!entries.length) return null;
  const d = new Date(m.um);
  const geplant = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const { at } = nachtragZeit(tag, geplant, new Date(jetzt));
  const id = newId();
  store.addMeal(tag, { id, text: m.gewaehlt?.name || m.rezept?.name || m.name, at, source: m.gewaehlt ? "wahl" : "rezept", entries, feeling: null });
  const daten = store.getDay(tag);
  daten.meals.sort((a, b) => String(a.at).localeCompare(String(b.at)));
  store.setDay(tag, daten);
  essenWahlSetzen(tag, art, null);
  return { id, tag, at, kcal: Math.round(entries.reduce((s, e) => s + e.kcal, 0)) };
}

/** Text oder Diktat zu Posten, über denselben Weg wie beim Eintragen, ohne etwas einzutragen. */
export async function essenWahlAusText(tagIso, art, text) {
  // "Statt Reis nimm Kartoffeln" ändert den Vorschlag, es ist kein eigenes Essen.
  const tausch = austauschAus(text);
  if (tausch) {
    const vorschlag = tagesessenFuer(tagIso).mahlzeiten.find((x) => x.art === art);
    const zutaten = vorschlag?.rezept?.zutaten || [];
    const neu = zutatTauschen(zutaten, tausch.alt, tausch.neu);
    if (!neu) return { ok: false, text: `Im Vorschlag steht kein ${tausch.alt}. Sag, was du isst, etwa 200 g Hähnchen mit ${tausch.neu}.` };
    text = `${vorschlag.rezept.name}: ${neu.join(", ")}`;
  }
  const coach = new Coach(provider({ ohneZaehlung: true }));
  const parsed = await parseMitRezepten(coach, text, store.getSettings());
  if (!parsed.entries.length) return { ok: false, text: parsed.followUpQuestion || "Daraus konnte ich kein Essen lesen. Sag es mit Menge, etwa 200 g Reis mit Hähnchen." };
  essenWahlSetzen(tagIso, art, { name: text, posten: parsed.entries });
  return { ok: true, text: parsed.followUpQuestion || "" };
}

/** Ein Foto des geplanten Essens oder der Packung, über die Bildauswertung. */
export async function essenWahlAusFoto(tagIso, art, bild) {
  try {
    const modell = modellFuerBilder(store.getSettings().modellWahl || "auto");
    const ergebnis = await mahlzeitAusFoto(provider(), [bild], "Das ist ein geplantes Essen, nicht schon gegessen.", modell.id);
    if (!ergebnis.entries.length) return { ok: false, text: `Auf dem Bild sehe ich kein Essen. ${ergebnis.beschreibung || ""}`.trim() };
    essenWahlSetzen(tagIso, art, { name: ergebnis.beschreibung || "Foto", posten: ergebnis.entries });
    return { ok: true, text: "" };
  } catch (e) {
    const d = fehlerErklaerung(e);
    return { ok: false, text: `Das Foto liess sich nicht auswerten. ${d?.text || ""}`.trim() };
  }
}

/** Den Fokus im Briefing selbst setzen, null nimmt wieder den gerechneten. */
export function fokusWaehlen(tagIso, text) {
  const st = store.getSettings();
  store.setSettings({ ...st, briefingFokus: text ? { tag: tagIso, text } : null });
}

/** Offene Aufgaben, aus denen der Fokus gewählt werden kann, wichtigste zuerst. */
export function fokusKandidaten() {
  return alleAufgaben().filter((a) => !a.erledigt).sort((x, y) => (y.wichtigkeit || 0) - (x.wichtigkeit || 0)).map((a) => a.text);
}

/** Der Tag, um den es im Briefing geht: morgens heute, abends morgen. */
export function briefingTag(art) {
  return art === "abend" ? tagPlusIso(todayIso(), 1) : todayIso();
}

export function tagesessenFuer(tagIso = todayIso(), jetzt = Date.now()) {
  const n = dayNumbers(tagIso);
  const profile = n.profile || PROFIL_NOTFALL;
  const heute = tagIso === todayIso();
  const { gewaehlt, ohne } = gewaehltFuer(tagIso);
  const gegessen = (n.data.meals || []).map((m) => {
    const s = { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0 };
    for (const e of m.entries || []) for (const k of Object.keys(s)) s[k] += Number(e[k]) || 0;
    return { at: m.at, art: m.art, ...s };
  });
  return tagesessen({
    ablauf: ablaufFuer(tagIso),
    ziele: n.targets,
    gegessen: heute ? gegessen : [],
    jetzt: heute ? jetzt : undefined,
    trainings: trainingAusProfil(sessionsMitAenderung(profile.sessions, tagIso), tagIso),
    ernaehrung: ernaehrungMitNotizen(profile),
    vorrat: store.getFridge(),
    gewohnt: gewohnteZutaten(),
    essenszeiten: profile.essenszeiten,
    gewaehlt,
    ausgelassen: [...(tagAenderung(tagIso).essenWeg || []), ...ohne],
    zeiten: tagAenderung(tagIso).essenUm,
    ausWochenplan: wochenplanGerichte(tagIso),
  });
}

/**
 * Was für einen Tag feststeht: die Wahl für genau diesen Tag, sonst der eigene
 * Wochenplan. Mahlzeiten, die der eigene Plan nicht hat, isst der Nutzer nicht,
 * daevo schlägt dort nichts vor.
 */
function gewaehltFuer(tagIso) {
  const wahl = essenWahlFuer(tagIso);
  const eigen = essensplanFreiFuerCoach() ? meinPlanFuerTag(store, tagIso) : null;
  const da = new Set(wahl.map((w) => w.art));
  return { gewaehlt: [...wahl, ...(eigen?.gewaehlt ?? []).filter((w) => !da.has(w.art))], ohne: (eigen?.ohne ?? []).filter((a) => !da.has(a)) };
}

/** Das Ziel, auf das der eigene Plan gerechnet wird: der Schnitt der nächsten sieben Tage, mit Trainingstagen. */
export function meinPlanZiel() {
  const tage = Array.from({ length: 7 }, (_, i) => dayNumbers(tagPlusIso(todayIso(), i)).targets);
  const schnitt = (k) => Math.round(tage.reduce((s, t) => s + (Number(t?.[k]) || 0), 0) / 7);
  return { kcal: schnitt("kcal"), proteinG: schnitt("proteinG") };
}

/** Ernährungsform, Allergien und was er nicht mag, für die Vorschläge zum eigenen Plan. */
export const meinPlanErnaehrung = () => ernaehrungMitNotizen(store.getProfile() || {});

/**
 * Ein Essen aus dem Interview in Posten. Derselbe Weg wie beim Eintragen, ohne
 * etwas einzutragen, damit "zwei Brötchen mit Käse" überall dasselbe ist.
 */
export async function essenLesen(text) {
  const coach = new Coach(provider({ ohneZaehlung: true }));
  const p = await offeneNachschlagen(await parseMitRezepten(coach, text, store.getSettings()));
  return { posten: p.entries.map((e) => ({ name: e.name, quantity: e.quantity, kcal: Number(e.kcal) || 0, proteinG: Number(e.proteinG) || 0, fatG: Number(e.fatG) || 0, carbsG: Number(e.carbsG) || 0 })), offen: p.unresolved || [] };
}

/** Der Einkauf für den eigenen Plan. Ersetzt, was von einem Plan auf der Liste stand, eigene Einträge bleiben. */
export function meinPlanEinkauf() {
  const plan = meinPlanLesen(store);
  if (!plan || !essensplanFreiFuerCoach()) return 0;
  const vorrat = (store.getFridge() || []).map((v) => foldUmlauts(String(v.name ?? v).toLowerCase()));
  return essensplanEinkauf({ einkauf: planEinkauf(plan.mahlzeiten).map((e) => ({ key: foldUmlauts(e.name.toLowerCase()).replace(/[^a-z0-9]+/g, "-"), ...e, imVorrat: vorrat.includes(foldUmlauts(e.name.toLowerCase())) })) });
}

/**
 * Eine Änderung am eigenen Plan aus dem Chat: "im Wochenplan freitags abends
 * Pizza". Gibt den Satz für die Antwort zurück.
 */
export async function meinPlanAendern({ art, tage, text, weg }) {
  const plan = meinPlanLesen(store);
  if (!essensplanFreiFuerCoach()) return "Der eigene Wochenplan gehört zum Abo.";
  if (!plan) return "Du hast noch keinen eigenen Wochenplan. Starte das Interview, dann bauen wir ihn aus dem, was du sowieso isst.";
  const wann = tage?.length ? tage : [1, 2, 3, 4, 5, 6, 0];
  const name = mahlzeitInfo(art).name;
  if (weg) {
    meinPlanSetzen(store, planMahlzeitSetzen(plan.mahlzeiten, art, wann, null), { an: plan.an });
    return `Wochenplan geändert. ${name}, ${plantageText(wann)}: gestrichen.`;
  }
  const { posten, offen } = await essenLesen(text);
  if (!posten.length) return `Daraus konnte ich kein Essen lesen: ${text}. Sag es mit Menge, etwa 200 g Reis mit Hähnchen.`;
  meinPlanSetzen(store, planMahlzeitSetzen(plan.mahlzeiten, art, wann, { id: newId(), posten }), { an: plan.an });
  const s = mahlzeitSumme({ posten });
  return `Wochenplan geändert. ${name}, ${plantageText(wann)}: ${posten.map(planPostenText).join(", ")}, zusammen ${s.kcal} kcal und ${s.proteinG} g Protein.${offen.length ? ` Nicht erkannt: ${offen.join(", ")}.` : ""}`;
}

/** Der eigene Plan als Text für den Coach. */
export function meinPlanText() {
  const plan = meinPlanLesen(store);
  if (!plan) return "";
  const z = meinPlanZiel();
  const s = planSchnitt(plan.mahlzeiten);
  return [`Eigener Wochenplan, ${plan.an ? "aktiv" : "gerade ausgeschaltet"}: im Schnitt ${s.kcal} kcal und ${s.proteinG} g Protein am Tag, Ziel ${z.kcal} kcal und ${z.proteinG} g.`,
    ...plan.mahlzeiten.map((m) => `${mahlzeitInfo(m.art).name}, ${plantageText(m.tage)}: ${m.posten.map(planPostenText).join(", ")}, ${mahlzeitSumme(m).kcal} kcal, ${mahlzeitSumme(m).proteinG} g Protein`)].join("\n");
}

/**
 * Die Gerichte des Wochenplans für einen Tag, wenn es einen Plan gibt. Gerechnet
 * wird er nur einmal je Stand: das Briefing und der Kalender fragen für mehrere
 * Tage hintereinander, und ein Monatsplan kostet jedes Mal Zeit.
 */
let planMerker = { schluessel: "", tage: new Map() };
function wochenplanGerichte(tagIso) {
  const s = store.getSettings();
  if (!s.essensplan?.start || !essensplanFreiFuerCoach()) return undefined;
  const alter = Math.round((Date.parse(`${todayIso()}T00:00:00Z`) - Date.parse(`${s.essensplan.start}T00:00:00Z`)) / 86400000);
  // Ein abgelaufener Plan zählt nicht, und hier beginnt kein neuer.
  if (alter < 0 || alter > (s.essensplan.monat ? 27 : 6)) return undefined;
  const schluessel = JSON.stringify([todayIso(), s.essensplan, s.haushalt, s.planWunsch, store.getProfile(), store.getFridge(), (store.getMemories?.() || []).length]);
  if (planMerker.schluessel !== schluessel) {
    const tage = new Map();
    try {
      for (const t of essensplanRechnen().tage) tage.set(t.datum, Object.fromEntries(t.mahlzeiten.map((m) => [m.art, m.empfehlung.rezept])));
    } catch (e) { console.error(e); }
    planMerker = { schluessel, tage };
  }
  return planMerker.tage.get(tagIso);
}

/**
 * Was an einem Tag gegessen werden soll, die eine Quelle für den Chat. Dieselben
 * Mahlzeiten wie im Briefing und im Kalender, dazu die, deren Zeit heute schon
 * vorbei ist und die nicht eingetragen sind: "Mittagessen wie geplant" kommt oft
 * erst am Nachmittag.
 */
export function geplantesEssen(tagIso = todayIso(), jetzt = Date.now()) {
  const eintrag = (m, vorbei) => ({
    art: m.art, name: mahlzeitInfo(m.art).name, um: m.um, vorbei, wahl: Boolean(m.gewaehlt), ausPlan: Boolean(m.gewaehlt?.ausPlan), gericht: m.gewaehlt?.name || m.rezept?.name || "",
    kcal: m.kcal, proteinG: m.proteinG,
    posten: m.gewaehlt?.posten ?? (m.rezept?.posten || []).map((p) => ({ name: p.name, quantity: p.menge || `${p.gramm} g`, kcal: p.kcal, proteinG: p.proteinG, fatG: p.fatG, carbsG: p.carbsG })),
  });
  const heute = tagIso === todayIso();
  const da = new Set((store.getDay(tagIso).meals || []).filter((m) => (m.entries || []).length).map(artVon));
  const liste = tagesessenFuer(tagIso, jetzt).mahlzeiten.map((m) => eintrag(m, m.um < jetzt));
  if (heute) {
    const frueh = tagesessenFuer(tagIso, new Date(`${tagIso}T00:01:00`).getTime()).mahlzeiten;
    for (const m of frueh) if (m.um < jetzt && !liste.some((x) => x.art === m.art)) liste.push(eintrag(m, true));
  }
  return liste.filter((m) => m.gericht && !da.has(m.art)).sort((a, b) => a.um - b.um);
}

const planUhr = (ms) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
const planPosten = (m) => m.posten.map((p) => (/ g$/.test(p.quantity) || !p.quantity.toLowerCase().includes(p.name.toLowerCase().split(/[ ,(]/)[0]) ? `${p.quantity} ${p.name}` : p.quantity)).join(", ");

/** Für den Kontext des Coaches: was heute geplant ist, mit Mengen, damit er nie danach fragt. */
function geplantText() {
  let liste = [];
  try { liste = geplantesEssen(); } catch (e) { console.error(e); }
  if (!liste.length) return "";
  return ["Geplantes Essen heute, noch nicht eingetragen, genau so sieht er es im Briefing und Kalender. Diese Mengen kennst du, frag nie danach. "
    + "Hat er es gegessen, nimm mahlzeit_erfassen mit der Mahlzeit und \"wie geplant\":",
  ...liste.map((m) => `- ${planUhr(m.um)} ${m.name}${m.ausPlan ? ", aus seinem eigenen Wochenplan" : m.wahl ? ", von ihm selbst gewählt" : ""}: ${m.wahl ? "" : `${m.gericht}, `}${planPosten(m)}, zusammen ${m.kcal} kcal, ${m.proteinG} g Protein.`)].join("\n");
}

function datumLang(tagIso) {
  const d = new Date(`${tagIso}T12:00:00`);
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()}. ${d.toLocaleString("de-DE", { month: "long" })}`;
}

/** Das Training eines Tages für das Briefing, mit der Einheit aus dem gespeicherten Plan. */
/**
 * Was das iPhone Widget zusätzlich zu den Zahlen zeigen kann: die nächsten
 * Termine, die To-dos in der Reihenfolge, in der daevo sie sortiert hat, und
 * das Training des Tages. Das Widget rechnet nichts, es zeigt nur, was hier
 * steht. Termine nur ab jetzt, höchstens fünf, To-dos höchstens fünf.
 */
export function widgetInhalt(jetzt = Date.now()) {
  const heute = todayIso();
  const uhr = (ms) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
  const termine = termineFuer(heute)
    .filter((t) => Number(t.bis ?? t.von) >= jetzt)
    .sort((a, b) => a.von - b.von)
    .slice(0, 5)
    .map((t) => ({ uhrzeit: uhr(t.von), titel: String(t.titel || "Termin").slice(0, 60) }));
  let todos = [];
  try { todos = (aufgabenPlan(jetzt).heute || []).filter((a) => !a.erledigt).slice(0, 5).map((a) => String(a.text).slice(0, 80)); } catch { /* ohne Aufgaben bleibt die Liste leer */ }
  let training = null;
  try {
    const t = trainingFuerBriefing(heute);
    if (t && !t.gestrichen) training = { titel: String(t.titel).slice(0, 60), ...(t.um ? { uhrzeit: String(t.um) } : {}), erledigt: (store.getDay(heute).trainings || []).length > 0 };
  } catch { /* ohne Training bleibt das Feld leer */ }
  return { termine, todos, ...(training ? { training } : {}) };
}

function trainingFuerBriefing(tagIso) {
  const profile = store.getProfile();
  const wochentag = new Date(`${tagIso}T12:00:00`).getDay();
  const sessions = (profile?.sessions || []).filter((s) => s.weekday === wochentag)
    .sort((a, b) => String(a.startsAt).localeCompare(String(b.startsAt)));
  const kalender = ablaufFuer(tagIso).training[0];
  const ae = tagAenderung(tagIso);
  // Selbst für diesen Tag gelöscht: dann ist dort kein Training, statt eines
  // gestrichenen mit dem Satz über Erholung. Steht es im Kalender, gilt der Kalender.
  if (ae.trainingWeg && !kalender) return null;
  // Was er für diesen Tag selbst bestellt hat, schlägt den Wochenplan: "morgen
  // um 14 Uhr Pull" ist genauer als "dienstags Krafttraining".
  const bestellt = bestellteEinheit(store.getSettings(), tagIso);
  if (bestellt) {
    const morgensB = tagIso === todayIso()
      ? (store.getDay(tagIso).checkins || []).filter((c) => c.kind === "morning" && c.morgen).pop() : null;
    return {
      titel: `Training: ${trainingsTitel(bestellt.gruppen || [])}`,
      um: ae.trainingUm ?? bestellt.uhrzeit ?? (kalender ? uhrzeitVon(kalender.von) : sessions.find((x) => x.type === "strength")?.startsAt),
      minuten: bestellt.einheit.dauerMin ?? bestellt.minuten,
      uebungen: bestellt.einheit.positionen?.length,
      gestrichen: Boolean(morgensB?.trainingGestrichen),
    };
  }
  if (!sessions.length && !kalender) return null;
  const s = sessions.find((x) => x.type === "strength") ?? sessions[0];
  let titel = kalender ? kalender.titel
    : ({ strength: "Krafttraining", team_sport: "Mannschaftstraining", cardio: "Ausdauer", mobility: "Mobilität" }[s.type] || "Training");
  let uebungen;
  if (s?.type === "strength") {
    const einheit = planEinheitFuer(store.getSettings(), profile, tagIso, todayIso());
    if (einheit) { titel = `Krafttraining, ${einheit.titel}`; uebungen = einheit.positionen?.length; }
  }
  const morgens = tagIso === todayIso()
    ? (store.getDay(tagIso).checkins || []).filter((c) => c.kind === "morning" && c.morgen).pop()
    : null;
  return {
    titel,
    um: kalender ? uhrzeitVon(kalender.von) : ae.trainingUm ?? s?.startsAt,
    minuten: kalender ? Math.round((kalender.bis - kalender.von) / 60000) : s?.minutes,
    uebungen,
    gestrichen: Boolean(morgens?.trainingGestrichen),
  };
}

/**
 * Feierabend und Abendroutine für das Briefing am Abend. Unter der Woche ist
 * um 21 Uhr Feierabend, eine Regel des Nutzers. Am Wochenende gilt die
 * Rechnung aus `feierabend.ts`. Was heute nicht warten darf, steht als
 * wichtig da, alles andere zählt nur als Zahl: wer abends eine lange Liste
 * liest, schläft schlechter, nicht besser.
 */
/** Gefaltete Suchwörter wie "fruehstueck" heissen in der Antwort Frühstück. */
function anzeigeName(t) {
  return String(t ?? "").replace(/fruehstueck/gi, "Frühstück").replace(/\bmittagessen\b/gi, "Mittagessen").replace(/\babendessen\b/gi, "Abendessen");
}

function abendroutineFuer(heute, morgenIso, jetzt) {
  const profil = store.getProfile();
  if (!profil) return undefined;
  const termine = store.getKalender().termine || [];
  const randHeute = randMitKalender(profil, heute, termine);
  const randMorgen = randMitKalender(profil, morgenIso, termine);
  const spaet = spaeterTerminFuer(profil, heute, termine);
  const plan = abendplan(randHeute.sleepTime, randMorgen.wakeTime, spaet);
  const min = (u) => { const [h = 0, m = 0] = String(u).split(":").map(Number); return h * 60 + m; };
  const hhmm = (f) => `${String(Math.floor((f % 1440) / 60)).padStart(2, "0")}:${String(f % 60).padStart(2, "0")}`;
  // Dieselbe Rechnung wie im Briefing: die Regel, und nie vor dem Ende des
  // letzten Termins.
  const von = min(randHeute.wakeTime);
  const bis = min(randHeute.sleepTime) <= von ? min(randHeute.sleepTime) + 1440 : min(randHeute.sleepTime);
  const basis = new Date(`${heute}T00:00:00`).getTime();
  const regel = Math.round((feierabendFuerTag(basis + von * 60000, basis + bis * 60000) - basis) / 60000);
  const nach = spaet && spaet.ende > regel ? spaet : null;
  const feierabend = hhmm(nach ? nach.ende : regel);
  let wichtig = [];
  let wartet = 0;
  try {
    const { plan: p } = tagesplan(jetzt);
    for (const a of p.heute || []) {
      if (a.erledigt) continue;
      const st = aufgabeStufe({ text: a.text, wichtigkeit: a.wichtigkeit, faellig: a.faellig || undefined }, heute).stufe;
      if (st === 1) wichtig.push(a.text);
      else wartet++;
    }
  } catch { /* ohne Aufgaben steht nur der Feierabend da */ }
  return {
    feierabend, ...(nach ? { nach: nach.titel } : {}), ...(plan.nachTermin ? { spaeter: nachTerminText(plan) } : {}), wichtig, wartet,
    schritte: plan.schritte, schlafenszeit: plan.schlafenszeit, wecker: plan.wecker, dauer: stundenText(plan.schlafMinuten),
  };
}

/**
 * Das Briefing als Struktur, morgens für heute, abends für morgen.
 * Abschnitte für die Ansicht, `kurz` für die Mitteilung, `text` für den Chat.
 */
/**
 * Der Satz für das Modell, wenn es Nacht ist. Nach Mitternacht läuft für den
 * Nutzer der Vortag noch: "morgen" ist der Tag, der gleich anbricht. Der Tag
 * danach heisst beim Wochentag, sonst klingt "morgen früh" nach dem falschen Tag.
 */
/** Für das Modell: am Feiertag plant es nichts drauf, sondern nimmt weg. */
function feiertagHinweis() {
  const f = feiertagLage();
  return f ? ` Heute ist Feiertag: ${f.name}. Rate nur zum Nötigsten, biete an, den Rest auf freie Tage zu legen, und halte Platz für Ruhe frei.` : "";
}

export function nachtHinweis(now = new Date()) {
  if (!istNacht(now)) return "";
  const tag = (diff) => WEEKDAYS[(now.getDay() + diff + 7) % 7];
  return ` Es ist Nacht, vor dem Tagesanbruch. Für den Nutzer läuft noch ${tag(-1)}. Mit "morgen" meint er ${tag(0)}, den Tag, der gleich anbricht, `
    + `das steht in deinem Kontext unter "Heute laut Kalender". Den Tag danach, ${tag(1)}, nennst du immer beim Wochentag und nie "morgen" oder "morgen früh".`;
}

export function tagesbriefingFuer(artVorgabe = "morgen", jetzt = Date.now(), fuerTag, opt = {}) {
  const heute = todayIso();
  const morgenIso = tagPlusIso(heute, 1);
  // Nach Mitternacht, vor dem Tagesanbruch, ist "morgen" der Tag, der gleich anbricht,
  // also der Kalendertag heute. Samstag auf Sonntag: das Briefing für morgen ist Sonntag.
  const tag = fuerTag || (artVorgabe === "abend" && !istNacht(new Date(jetzt)) ? morgenIso : heute);
  // "art" heisst nur noch, ob der Text ein Morgenbriefing für heute ist oder der
  // Blick auf einen späteren Tag. Welcher Tag es ist, bestimmt allein `tag`:
  // "Briefing für morgen" lieferte vorher den heutigen Tag, weil art "morgen"
  // das Morgenbriefing hiess.
  const art = tag === heute ? "morgen" : "abend";
  const hatKalender = (store.getKalender().termine || []).length > 0;
  const n = dayNumbers(tag);
  const profile = profilFuerTag(tag) || store.getProfile();

  let aufgaben = [];
  let warten = [];
  // Einstufung nach Umsatz, Geld, Frist und Wichtigkeit: daevo sortiert, der Nutzer sieht warum.
  // Kam ein Lebensbereich in den letzten sieben Tagen zu kurz, rückt eine
  // Aufgabe daraus eine Stufe nach vorn: das Muster entscheidet, nicht die Frist.
  const luecken = bereichsLuecken();
  const namen = bereichNamen();
  const eingestuft = (a) => {
    // Gerechnet wird gegen den Tag, um den es geht: eine Aufgabe von heute ist morgen überfällig.
    const e = aufgabeStufe({ text: a.text, wichtigkeit: a.wichtigkeit, faellig: a.faellig || undefined }, tag);
    const hoch = anheben(e.stufe, bereichDerAufgabe(a.text, namen), luecken);
    // "Frist heute" hiesse im Blick auf morgen den falschen Tag. Gemeint ist
    // der Tag des Briefings, also steht er da.
    const grund = tag !== heute && e.grund === "Frist heute" ? `Frist ${tagWort(tag, heute)}` : e.grund;
    // Dasselbe Alter wie in `aufgabenRang`, sonst sortieren Briefing und Dein Tag bei Gleichstand verschieden.
    const alterTage = Math.max(0, Math.min(10, Math.floor((Date.parse(`${tag}T12:00:00`) - Date.parse(String(a.erstellt || "").slice(0, 10) || tag)) / 86400000) || 0));
    const punkte = e.punkte + alterTage;
    return hoch ? { stufe: hoch.stufe, grund: hoch.grund, punkte } : { stufe: e.stufe, grund, punkte };
  };
  if (tag === heute) {
    const { plan, zeiten } = tagesplan(jetzt);
    const um = new Map(zeiten.bloecke.map((b) => [b.aufgabe.id ?? b.aufgabe.text, uhrzeitVon(b.von)]));
    aufgaben = plan.heute.map((a) => ({ id: a.id, text: a.text, um: um.get(a.id ?? a.text), wichtig: a.wichtigkeit >= 3, ...eingestuft(a) }));
    warten = [...(plan.morgen || []), ...(plan.spaeter || [])].map((a) => ({ id: a.id, text: a.text, grund: a.faellig ? `fällig ${datumKurz(a.faellig)}` : "" }));
  } else {
    // Ein anderer Tag: was dort fällig ist, dazu bei morgen, was die
    // Priorisierung von heute auf morgen schiebt. Beides zusammen, sonst fehlt
    // eine Aufgabe, die für morgen fällig ist, aber heute noch Platz hätte.
    const plan = tag === morgenIso ? aufgabenPlan(jetzt) : null;
    const offen = alleAufgaben().filter((a) => !a.erledigt);
    const ids = new Set();
    const gewaehlt = [];
    // Was heute offen bleibt, ist morgen dran: der Blick auf morgen am Abend
    // verschwieg vorher Steuer und Rechnung mit Frist heute. Dazu alles
    // Überfällige, das nicht bewusst verschoben ist.
    const bleibt = (plan?.heute || []).filter((x) => !x.erledigt);
    const ueberfaellig = offen.filter((x) => x.faellig && x.faellig <= tag && !(x.ab && x.ab > tag));
    for (const a of [...(plan?.morgen || []), ...(tag === morgenIso ? bleibt : []), ...offen.filter((x) => x.faellig === tag), ...ueberfaellig]) {
      const k = a.id ?? a.text;
      if (ids.has(k)) continue;
      ids.add(k);
      gewaehlt.push(a);
    }
    aufgaben = gewaehlt.map((a) => ({ id: a.id, text: a.text, wichtig: a.wichtigkeit >= 3, ...eingestuft(a) }));
    warten = (plan?.spaeter || []).filter((a) => !ids.has(a.id ?? a.text))
      .map((a) => ({ id: a.id, text: a.text, grund: a.faellig ? `fällig ${datumKurz(a.faellig)}` : "" }));
  }

  // Höchstens fünf Aufgaben stehen im Blick, und davon nur die wichtigsten
  // ganz oben. Alles darüber ist Priorität 2 oder wartet. Zwölf Aufgaben
  // "heute" schafft niemand, und die Liste wird dann gar nicht angefangen.
  // Stufe vor Punkten: eine Stufe 1 verliert nie gegen eine Stufe 2, auch
  // wenn die Aufgabe durch das Muster eine Stufe vorgerückt ist.
  const nachRang = (x, y) => (x.stufe - y.stufe) || ((y.punkte || 0) - (x.punkte || 0));
  aufgaben.sort(nachRang);
  for (const a of aufgaben.splice(5)) warten.push({ id: a.id, text: a.text, grund: a.grund || "" });

  const status = standardsUebersicht();
  const h = dayNumbers(heute);
  const erledigt = store.getAufgaben().filter((a) => a.erledigt && (a.erledigtAm || "").slice(0, 10) === heute).length;

  return tagesbriefing({
    art,
    datum: datumLang(tag),
    tagWort: tagWort(tag, heute),
    stunde: new Date(jetzt).getHours(),
    ablauf: hatKalender ? ablaufFuer(tag) : null,
    essen: tagesessenFuer(tag, jetzt),
    vorausblick: hatKalender && profile
      ? vorausblick({ morgen: ablaufFuer(tag), termine: store.getKalender().termine, profile, fuer: tag === heute ? "heute" : "morgen", tagName: tag === heute || tag === tagVerschieben(heute, 1) ? undefined : tagWort(tag, heute) })
      : null,
    training: trainingFuerBriefing(tag),
    aufgaben,
    warten,
    // Der Feiertag geht vor: an ihm soll nichts aufgeholt werden.
    feiertag: feiertagLage(tag)?.text ?? null,
    musterHinweis: feiertagLage(tag) ? feiertagLage(tag).text : luecken.length
      ? `${luecken.map((l) => l.name).join(" und ")} ${luecken.length > 1 ? "kamen" : "kam"} in den letzten sieben Tagen zu kurz. Passende Aufgaben stehen deshalb weiter vorn.`
      : null,
    ziele: { kcal: n.targets.kcal, proteinG: n.targets.proteinG },
    heute: art === "abend" && !opt.ohneRueckblick
      ? { kcal: h.totals.kcal, zielKcal: h.targets.kcal, proteinG: h.totals.proteinG, zielProteinG: h.targets.proteinG, erledigt }
      : undefined,
    standards: status.filter((s) => !s.aktuell).map((s) => s.satz),
    abendroutine: art === "abend" && tag === morgenIso && !opt.ohneRueckblick ? abendroutineFuer(heute, morgenIso, jetzt) : undefined,
    // Ein gewählter Fokus gilt nur für seinen Tag und nur, solange die Aufgabe offen ist.
    fokusWahl: (() => {
      const f = store.getSettings().briefingFokus;
      return f?.tag === tag && fokusKandidaten().includes(f.text) ? f.text : undefined;
    })(),
  });
}

/** Morgenbriefing und Tagesabschluss als Text. Ohne Modellaufruf. */
export function briefing(art = "morgen", tag) {
  // Mit Tag ist es eine Frage nach genau diesem Tag, ohne den Rückblick auf heute.
  if (tag) return tagesbriefingFuer(art === "abend" ? "abend" : "morgen", Date.now(), tag, { ohneRueckblick: true }).text;
  return tagesbriefingFuer(art === "abend" ? "abend" : "morgen").text;
}

/**
 * Prüft den hinterlegten Schlüssel und meldet den echten Grund.
 *
 * Ohne diese Prüfung fällt jeder Fehler still auf den Regelweg zurück, und die
 * App sieht aus, als hätte sie geantwortet. Der häufigste Fall ist ein
 * gültiger Schlüssel ohne Guthaben, und der sieht sonst genauso aus wie ein
 * falscher.
 */
export async function schluesselPruefen() {
  return provider().pruefe();
}

/**
 * Welche Mahlzeiten heute schon gegessen wurden.
 *
 * Erkannt wird an der Uhrzeit des Eintrags, nicht an seinem Text. Wer um 13 Uhr
 * etwas einträgt, hat Mittag gegessen, egal wie er es nennt. Ein zweiter
 * Eintrag im selben Fenster gilt als dieselbe Mahlzeit: wer nachlegt, isst
 * nicht zweimal zu Mittag.
 */
/**
 * Rezeptvorschläge für eine Mahlzeit, gerechnet gegen den Rest des Tages.
 *
 * Das Ziel der Mahlzeit kommt aus `verteileRest` über alle Mahlzeiten, die
 * heute noch offen sind, nicht aus dem ganzen Rest. Wer um 13 Uhr fragt,
 * bekommt ein Mittagessen und kein Gericht über das Budget von Mittag und
 * Abend zusammen. Ist die gewünschte Art schon vorbei, zählt sie trotzdem mit:
 * wer um 21 Uhr ein Frühstück für morgen sucht, soll eines bekommen.
 */
/**
 * Welche Zutaten der Rezeptdatenbank der Nutzer in den letzten 60 Tagen
 * gegessen hat, als Schlüssel. Aus den Namen der eingetragenen Posten, über
 * dieselbe Zuordnung wie beim Vorrat. Wer nie Linsen oder Vollkornnudeln
 * eingetragen hat, bekommt sie nicht als Vorschlag.
 */
export function gewohnteZutaten(tage = 60) {
  const heute = todayIso();
  const woerter = new Set();
  for (let i = 0; i < tage; i++) {
    const d = store.getDay(tagPlusIso(heute, -i));
    for (const m of d.meals || []) for (const e of m.entries || []) {
      for (const w of foldUmlauts(String(e.name || "").toLowerCase()).split(/[^a-z0-9]+/)) if (w.length >= 2) woerter.add(w);
    }
  }
  if (!woerter.size) return [];
  return Object.keys(ZUTATEN).filter((k) => [...woerter].some((w) => vorratTrifft(ZUTATEN[k].name, w)));
}

export function rezeptVorschlaege({ art, jetzt = new Date() } = {}) {
  const n = dayNumbers();
  const offen = offeneMahlzeiten(jetzt.getHours(), gegesseneArten(n.data.meals));
  const gewaehlt = art || offen[0] || "snack";
  const profil = store.getProfile() || {};
  // Eine Mahlzeit, die heute schon vorbei ist, plant jemand für morgen. Dann
  // zählt das volle Tagesziel mit dem üblichen Anteil dieser Mahlzeit, nicht
  // der Rest von heute. Sonst bekäme um 21 Uhr niemand ein Frühstück.
  const morgen = !offen.includes(gewaehlt);
  let anteil;
  let hinweis = "";
  if (morgen) {
    const v = verteileRest({ ...n.targets }, MAHLZEITEN.map((m) => m.art));
    anteil = v.anteile.find((a) => a.art === gewaehlt);
  } else {
    const rest = { kcal: n.rest.kcal, proteinG: Math.max(0, n.rest.proteinG), fatG: Math.max(0, n.rest.fatG), carbsG: Math.max(0, n.rest.carbsG) };
    const v = verteileRest(rest, offen);
    anteil = v.anteile.find((a) => a.art === gewaehlt);
    hinweis = v.hinweise.join(" ");
  }
  if (!anteil) {
    return { art: gewaehlt, offen, morgen, rest: n.rest, ziel: null, empfehlungen: [], ausgeblendet: [], hinweis };
  }
  const ziel = { kcal: anteil.kcal, proteinG: anteil.proteinG, fatG: anteil.fatG, carbsG: anteil.carbsG };
  const ernaehrung = ernaehrungMitNotizen(profil);
  const { empfehlungen, ausgeblendet } = rezeptEmpfehlungen({
    ziel, art: gewaehlt, ernaehrung, vorrat: store.getFridge(), gewohnt: gewohnteZutaten(),
  });
  // Die Ernährung geht mit, damit die Ansicht beim Tauschen einer Zutat
  // dieselben Ausschlüsse anwendet wie beim Wählen des Rezepts.
  return { art: gewaehlt, offen, morgen, rest: n.rest, ziel, empfehlungen, ausgeblendet, hinweis, ernaehrung };
}

/**
 * Der Essensplan für sieben Tage, aus dem Rechenkern.
 *
 * Gespeichert werden nur Beginn und Variante, nicht der Plan. Bei gleicher
 * Eingabe rechnet der Kern denselben Plan, und ändert sich das Gewicht oder
 * die Allergieliste, stimmt der Plan danach mit den neuen Angaben überein,
 * statt mit denen vom Montag. Ein Plan, der älter als sechs Tage ist, beginnt
 * neu ab heute.
 */
export function essensplanRechnen({ neu = false, andere = false, monat, heute = todayIso() } = {}) {
  const s = store.getSettings();
  let stand = s.essensplan;
  // Pro Funktionen gelten nur mit Pro: Monat, eigene Änderungen, stressige Tage und Mitesser werden ohne
  // Berechtigung nicht gerechnet, auch wenn sie in den Einstellungen stehen (Sicherung, alter Stand, Abo abgelaufen).
  const darf = (id) => funktionFrei(id, s, KONFIG);
  const istMonat = darf("essensplan_monat") && (monat ?? stand?.monat === true);
  // Über UTC gerechnet: zwischen zwei Ortszeiten liegt über die Zeitumstellung eine Stunde mehr oder weniger, und der Plan sprang am letzten Tag zurück.
  const alt = stand?.start ? Math.round((Date.parse(`${heute}T00:00:00Z`) - Date.parse(`${stand.start}T00:00:00Z`)) / 86400000) : Infinity;
  const zuAlt = alt < 0 || alt > (istMonat ? 27 : 6);
  // Neu, anderer Plan oder anderer Zeitraum: die eigenen Änderungen gehören zum alten Plan und fallen weg.
  if (neu || !stand || zuAlt || andere || istMonat !== (stand.monat === true)) {
    stand = { start: neu || !stand || zuAlt || istMonat !== (stand.monat === true) ? heute : stand.start, variante: andere ? ((stand?.variante || 0) + 1) : (neu || !stand || zuAlt ? 0 : stand.variante || 0), monat: istMonat };
  }
  if (JSON.stringify(stand) !== JSON.stringify(s.essensplan)) store.setSettings({ ...store.getSettings(), essensplan: stand });
  const profil = store.getProfile() || {};
  const ziel = (tag) => {
    const t = dayNumbers(tag).targets;
    return { kcal: t.kcal, proteinG: t.proteinG, fatG: t.fatG, carbsG: t.carbsG };
  };
  const eingabe = {
    ziel: ziel(stand.start), zielFuer: ziel, start: stand.start, variante: stand.variante || 0,
    ernaehrung: ernaehrungMitNotizen(profil), vorrat: store.getFridge(), gewohnt: gewohnteZutaten(),
    personen: darf("haushalt") ? haushaltLesen() : [],
    ...(darf("plan_einstellen") ? planWunschFuerKern() : {}),
    // Zucker nur ums Training: an Tagen mit Krafttraining oder Sport im Profil.
    trainingstag: (tag) => (profil.sessions || []).some((x) => x.weekday === new Date(`${tag}T12:00:00`).getDay()),
  };
  const plan = istMonat ? essensplanMonat(eingabe) : essensplanBauen(eingabe);
  const alle = stand.aenderungen || {};
  const erlaubt = {};
  for (const [k, v] of Object.entries(alle)) {
    const stress = k.endsWith("|stress");
    if (stress ? darf("stress_tage") : darf("plan_bearbeiten")) erlaubt[k] = v;
  }
  return essensplanAnpassen(plan, erlaubt, { vorrat: eingabe.vorrat, ernaehrung: eingabe.ernaehrung, maxMinuten: eingabe.maxMinuten });
}

/** Ändert eine Mahlzeit im Plan: anderes Gericht oder Portion. `null` setzt sie zurück. */
export function essensplanAendern(datum, art, aenderung) {
  if (!funktionFrei("plan_bearbeiten", store.getSettings(), KONFIG)) return essensplanRechnen();
  const s = store.getSettings();
  if (!s.essensplan) essensplanRechnen();
  const stand = store.getSettings().essensplan;
  const alle = { ...(stand.aenderungen || {}) };
  const k = aenderungsSchluessel(datum, art);
  if (aenderung === null) delete alle[k];
  else alle[k] = { ...(alle[k] || {}), ...aenderung };
  store.setSettings({ ...store.getSettings(), essensplan: { ...stand, aenderungen: alle } });
  return essensplanRechnen();
}

/** Stressiger Tag an oder aus, für einen oder mehrere Tage. Gehört zu Pro wie der ganze Plan. */
export function essensplanStress(daten, an) {
  if (!funktionFrei("stress_tage", store.getSettings(), KONFIG)) return essensplanRechnen();
  const s = store.getSettings();
  if (!s.essensplan) essensplanRechnen();
  const stand = store.getSettings().essensplan;
  const alle = { ...(stand.aenderungen || {}) };
  for (const d of daten) {
    const k = aenderungsSchluessel(d, "stress");
    if (an) alle[k] = { stress: true }; else delete alle[k];
  }
  store.setSettings({ ...store.getSettings(), essensplan: { ...stand, aenderungen: alle } });
  return essensplanRechnen();
}

/** Die gespeicherten eigenen Änderungen am Plan, für die Anzeige. */
export function essensplanAenderungenLesen() {
  return store.getSettings().essensplan?.aenderungen || {};
}

/** Andere Gerichte für genau diese Mahlzeit, gerechnet auf ihr Ziel, nach Passung. Höchstens acht. */
export function essensplanAlternativen(datum, art) {
  if (!funktionFrei("plan_bearbeiten", store.getSettings(), KONFIG)) return [];
  const plan = essensplanRechnen();
  const m = plan.tage.find((t) => t.datum === datum)?.mahlzeiten.find((x) => x.art === art);
  if (!m) return [];
  const w = planWunschLesen();
  const rezepte = REZEPTE_ALLE.filter((r) => r.art === "snack" || !w.maxMinuten || r.minuten <= w.maxMinuten);
  const { empfehlungen } = rezeptEmpfehlungen({ ziel: m.empfehlung.ziel, art, ernaehrung: ernaehrungMitNotizen(store.getProfile() || {}), vorrat: store.getFridge(), gewohnt: gewohnteZutaten(), rezepte });
  const amTag = new Set(plan.tage.find((t) => t.datum === datum).mahlzeiten.map((x) => x.empfehlung.rezept.id));
  return empfehlungen.filter((x) => !amTag.has(x.rezept.id)).slice(0, 8);
}

const PLAN_ARTEN = ["fruehstueck", "mittagessen", "abendessen", "snack"];

/** Was der Nutzer für den Essensplan eingestellt hat. Ohne Angabe: alle vier Mahlzeiten, keine Zeitgrenze, Abendessen vorkochen. */
export function planWunschLesen() {
  const w = store.getSettings().planWunsch || {};
  const arten = Array.isArray(w.arten) ? PLAN_ARTEN.filter((a) => w.arten.includes(a)) : PLAN_ARTEN;
  const maxMinuten = [20, 30, 45].includes(Number(w.maxMinuten)) ? Number(w.maxMinuten) : 0;
  return { arten: arten.length ? arten : PLAN_ARTEN, maxMinuten, vorkochen: w.vorkochen !== false };
}

function planWunschFuerKern() {
  const w = planWunschLesen();
  return { arten: w.arten, maxMinuten: w.maxMinuten || undefined, vorkochen: w.vorkochen };
}

/**
 * Speichert die Angaben aus "Plan einstellen". Ernährungsform, Allergien,
 * Ausschlüsse, Geräte und Schritte gehören zum Profil und gelten damit auch
 * für Rezepte und Coach: es ist dieselbe Antwort wie im Fragebogen, nur
 * hier überprüfbar und änderbar. Der Plan rechnet danach neu.
 */
export function planAngabenSetzen({ form, allergien, unvertraeglichkeiten, ausschluesse, geraete, meiden, dailySteps, arten, maxMinuten, vorkochen }) {
  if (!funktionFrei("plan_einstellen", store.getSettings(), KONFIG)) return planWunschLesen();
  const profil = store.getProfile();
  if (profil) {
    const e = profil.ernaehrung || {};
    const liste = (x, alt) => (Array.isArray(x) ? x.map((t) => String(t).trim()).filter(Boolean).slice(0, 40) : alt || []);
    const schritte = Number(dailySteps);
    store.setProfile({
      ...profil,
      ...(Number.isFinite(schritte) && schritte >= 1000 && schritte <= 40000 ? { dailySteps: Math.round(schritte) } : {}),
      ernaehrung: {
        ...e,
        form: ["omnivor", "flexitarisch", "vegetarisch", "pescetarisch", "vegan"].includes(form) ? form : e.form,
        allergien: liste(allergien, e.allergien), unvertraeglichkeiten: liste(unvertraeglichkeiten, e.unvertraeglichkeiten),
        ausschluesse: liste(ausschluesse, e.ausschluesse), geraete: liste(geraete, e.geraete),
        meiden: typeof meiden === "string" ? meiden.split(/[,;\n]/).map((t) => t.trim()).filter(Boolean).slice(0, 30) : e.meiden,
      },
    });
  }
  store.setSettings({ ...store.getSettings(), planWunsch: { arten, maxMinuten, vorkochen } });
  return planWunschLesen();
}

/** Wer außer dem Nutzer mitisst. Steht in den Einstellungen und damit in der Sicherung. */
export function haushaltLesen() {
  return personenBereinigen(store.getSettings().haushalt);
}

export function haushaltSetzen(personen) {
  if (!funktionFrei("haushalt", store.getSettings(), KONFIG)) return [];
  store.setSettings({ ...store.getSettings(), haushalt: personenBereinigen(personen) });
  return haushaltLesen();
}

/**
 * Der Essensplan eines Tages als Text für den Coach und den Regelweg.
 *
 * Gelesen wird, was Briefing und Kalender zeigen, und nicht der Wochenplan
 * allein. Im Betrieb stand dort "Linsen Curry", während der Nutzer im Briefing
 * sein eigenes Mittagessen gewählt hatte, und der Chat behauptete, es gäbe es
 * nicht. Aus dem Wochenplan kommt nur dazu, was doppelt gekocht wird.
 */
export function tagesmahlzeitenText(tagIso) {
  const wt = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
  const liste = geplantesEssen(tagIso);
  const kochen = new Map();
  const s = store.getSettings();
  if (wochenplanGerichte(tagIso)) for (const m of essensplanRechnen().tage.find((t) => t.datum === tagIso)?.mahlzeiten ?? []) kochen.set(`${m.art}|${m.empfehlung.rezept.name}`, m.vorkochen);
  const da = (store.getDay(tagIso).meals || []).filter((m) => (m.entries || []).length);
  const kopf = `${wt[new Date(`${tagIso}T12:00:00`).getDay()]}, Ziel ${dayNumbers(tagIso).targets.kcal} kcal.`;
  const schon = da.length ? [`Schon eingetragen: ${da.map((m) => `${ART_WORT[artVon(m)] || "Mahlzeit"} mit ${m.entries.map((e) => e.name).join(", ")}`).join("; ")}.`] : [];
  if (!liste.length) return [kopf, ...schon, tagesessenFuer(tagIso).hinweise[0] || "Für diesen Tag ist nichts mehr offen."].join("\n");
  const zeilen = liste.map((m) => {
    const vk = { doppelt: " Doppelt kochen, morgen gibt es das noch einmal.", vorgekocht: " Vom Vortag aufwärmen." }[kochen.get(`${m.art}|${m.gericht}`)] ?? "";
    return `${m.name}: ${m.gericht}${m.ausPlan ? " (dein Wochenplan)" : m.wahl ? " (selbst gewählt)" : ""}, ${m.kcal} kcal, ${m.proteinG} g Protein. ${planPosten(m)}.${vk}`;
  });
  return [kopf, ...schon, ...zeilen].join("\n");
}

/** Ob der Coach den Plan zeigen darf, dieselbe Regel wie die Ansicht. */
function essensplanFreiFuerCoach() {
  return funktionFrei("essensplan_woche", store.getSettings(), KONFIG);
}

/**
 * Kurzer Name einer Einheit für den Kalender. "Pull" liest man im Kalender
 * schneller als "Rücken, Bizeps", und so hat er es selbst gesagt.
 */
export function trainingsTitel(partien) {
  const k = [...partien].sort().join("+");
  const namen = { "bizeps+ruecken": "Pull", "brust+schultern+trizeps": "Push", "beine+po": "Beine", "beine": "Beine", "bizeps+trizeps": "Arme" };
  return namen[k] ?? partien.map((g) => FOKUS_NAME[g] ?? g).join(", ");
}

/** JJJJ-MM-TT in Ortszeit für einen Zeitpunkt in Millisekunden. */
function ortsTag(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function tagPlusIso(iso, n) {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Schreibt die Zutaten des Plans in die Einkaufsliste.
 *
 * Posten aus einem früheren Plan werden ersetzt und nicht addiert: wer zweimal
 * auf den Knopf drückt, braucht nicht doppelt so viel Reis. Eigene Posten und
 * die aus der Tagesrechnung bleiben stehen. Was im Vorrat liegt, kommt als
 * "zuhause" hinein, damit es sichtbar bleibt und nicht gekauft wird.
 */
export function essensplanEinkauf(plan) {
  if (!funktionFrei("essensplan_woche", store.getSettings(), KONFIG)) return 0;
  const alt = store.getShoppingList();
  const liste = alt ?? { tage: 7, items: [], hinweis: "", gemieden: [], erstelltAm: new Date().toISOString() };
  liste.items = liste.items.filter((i) => !i.ausPlan);
  for (const p of plan.einkauf) {
    liste.items.push({
      key: `plan-${p.key}`, name: p.name, menge: p.menge, kategorie: "sonstiges",
      grund: plan.personen?.length ? `Für deinen Essensplan, ${plan.personen.length + 1} Personen` : "Für deinen Essensplan", stand: p.imVorrat ? "zuhause" : "offen", ausPlan: true,
    });
  }
  store.setShoppingList(liste);
  return plan.einkauf.length;
}

/**
 * Trägt eine Rezeptempfehlung als Mahlzeit ein, Posten für Posten.
 *
 * Als einzelne Posten und nicht als eine Zeile "Chili, 750 kcal": nur so lässt
 * sich danach im Editor die Reismenge ändern, wenn es doch weniger war.
 */
export function rezeptEintragen(empfehlung, { day = essensTag(), art = empfehlung.art } = {}) {
  // Uhrzeit als "14:30" wie bei jeder Mahlzeit. Mit Millisekunden stand im Tag
  // "1798551005959 Uhr", und ohne Art hiess ein Snack Abendessen.
  const mahlzeit = istMahlzeitArt(art) ? art : null;
  const UM = { fruehstueck: "08:00", mittagessen: "12:30", snack: "15:30", abendessen: "19:00" };
  const at = day === essensTag() ? nowTime() : UM[mahlzeit] ?? "12:00";
  const entries = empfehlung.posten.map((p) => ({
    name: p.name, quantity: p.menge,
    kcal: Math.round(p.kcal), proteinG: Math.round(p.proteinG * 10) / 10,
    fatG: Math.round(p.fatG * 10) / 10, carbsG: Math.round(p.carbsG * 10) / 10,
  }));
  store.addMeal(day, { id: newId(), text: empfehlung.rezept.name, at, ...(mahlzeit ? { art: mahlzeit } : {}), source: "rezept", entries, feeling: null });
  return entries;
}

/** Je offener Mahlzeit die passenden Rezepte, für die Karten auf Mahlzeiten und im Mittags Check-in. */
export function essensVorschlaege(arten, jetzt = new Date()) {
  const n = dayNumbers();
  const offen = arten ?? offeneMahlzeiten(jetzt.getHours(), gegesseneArten(n.data.meals));
  if (!offen.length || n.rest.kcal < 80) return [];
  const rest = { kcal: n.rest.kcal, proteinG: Math.max(0, n.rest.proteinG), fatG: Math.max(0, n.rest.fatG), carbsG: Math.max(0, n.rest.carbsG) };
  const ernaehrung = ernaehrungMitNotizen();
  const gewohnt = gewohnteZutaten();
  return verteileRest(rest, offen).anteile.map((a) => {
    const ziel = { kcal: a.kcal, proteinG: a.proteinG, fatG: a.fatG, carbsG: a.carbsG };
    return { art: a.art, name: a.name, ziel, empfehlungen: rezeptEmpfehlungen({ ziel, art: a.art, ernaehrung, vorrat: store.getFridge(), gewohnt }).empfehlungen.slice(0, 6) };
  });
}

/** Text für den Coach: die drei besten Rezepte. Zutaten nur mit `genau`, für das Modell. */
export function rezeptVorschlagText({ art, genau = false } = {}) {
  const r = rezeptVorschlaege({ art });
  if (!r.ziel) return r.hinweis || "Für heute ist nichts mehr offen, was ein Rezept füllen könnte.";
  if (r.empfehlungen.length === 0) {
    return "Zu deinen Angaben passt gerade keines meiner Rezepte. "
      + (r.ausgeblendet.length ? `Ausgeblendet: ${r.ausgeblendet.slice(0, 3).map((a) => `${a.name} (${a.grund})`).join(", ")}.` : "");
  }
  const name = MAHLZEITEN.find((m) => m.art === r.art)?.name || "Mahlzeit";
  return [
    `${name}, ${r.ziel.kcal} kcal und ${r.ziel.proteinG} g Protein. Das passt:`,
    ...r.empfehlungen.slice(0, 3).map((e) => `- ${genau ? empfehlungText(e) : `${e.rezept.name}: ${e.summe.kcal} kcal, ${e.summe.proteinG} g Protein, ${e.rezept.minuten} Min.`}`),
  ].join("\n");
}

export function gegesseneArten(mahlzeiten = []) {
  const arten = new Set();
  // Die Fenster stehen in artZurUhrzeit im Kern. Die Aufschlüsselung der
  // Makros benutzt dieselben, sonst hiesse dieselbe Mahlzeit dort Snack und
  // hier Mittagessen.
  for (const m of mahlzeiten) {
    const art = artVon(m);
    if (art) arten.add(art);
  }
  return [...arten];
}

/**
 * Die Lage, aus der die Planempfehlung kommt.
 *
 * Alles gemessen, nichts geraten. Was fehlt, bleibt undefiniert, und die
 * Empfehlung stützt sich dann auf weniger Signale statt auf erfundene.
 */
export function aktuelleLage() {
  const profile = store.getProfile();
  const b = balanceFuer(14);

  // Gegen die gemessene Zeit rechnen, nicht gegen die verfügbare. Die Frage
  // lautet "wo geht deine Zeit hin", nicht "wie viel deines Tages ist erfasst".
  // Über vierzehn Tage mit zwei erfassten Tagen wäre jeder Anteil am Tag
  // einstellig, und die Schwelle für ein Signal nie erreichbar.
  const gemessen = b.bereiche.reduce((sum, x) => sum + (x.minuten || 0), 0);
  const anteil = (id) => {
    if (gemessen <= 0) return 0;
    return (b.bereiche.find((x) => x.bereich === id)?.minuten ?? 0) / gemessen;
  };

  // Stress aus dem letzten Wochenbogen. Der Mittags Check-in fragt danach
  // nicht, deshalb ist der Bogen die einzige Quelle.
  const boegen = store.getCheckinBoegen().filter((x) => x.bogen === "mitte");
  const letzter = boegen[boegen.length - 1];
  const stress = typeof letzter?.werte?.stress === "number" ? letzter.werte.stress : undefined;

  let freieMinuten;
  if ((store.getKalender().termine || []).length > 0) {
    const a = ablaufFuer(todayIso());
    freieMinuten = (a.luecken || []).reduce((sum, l) => sum + (l.minuten || 0), 0);
  }

  return {
    stress,
    freieMinuten,
    anteile: { karriere: anteil("karriere"), beziehung: anteil("beziehung"), fitness: anteil("fitness") },
    sex: profile?.sex,
    einheitenProWoche: (profile?.sessions || []).length || undefined,
  };
}

/* ---------- Gespräche ---------- */

/**
 * Das offene Gespräch, oder ein neues.
 *
 * Beim Start der App wird nicht automatisch ein neues Gespräch angelegt. Wer
 * die App öffnet und sofort wieder schliesst, hinterlässt sonst jedes Mal einen
 * leeren Eintrag in der Liste.
 */
export function aktivesGespraech() {
  const id = store.getAktivesGespraech();
  const treffer = store.getGespraeche().find((g) => g.id === id);
  if (treffer) return treffer;

  const alle = store.getGespraeche();
  const letztes = alle.sort((a, b) => b.zuletzt.localeCompare(a.zuletzt))[0];
  if (letztes) {
    store.setAktivesGespraech(letztes.id);
    return letztes;
  }
  return gespraechAnlegen();
}

export function gespraechAnlegen() {
  const jetzt = new Date().toISOString();
  const g = {
    id: `g${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    titel: "Neues Gespräch",
    ordner: "sonstiges",
    nachrichten: [],
    erstellt: jetzt,
    zuletzt: jetzt,
  };
  const alle = store.getGespraeche();
  alle.push(g);
  store.setGespraeche(alle);
  store.setAktivesGespraech(g.id);
  return g;
}

/** Hat der Nutzer in diesem Gespräch schon etwas gesagt. */
function hatGesprochen(g) {
  return (g?.nachrichten || []).some((m) => m.role === "user");
}

/**
 * Ein leeres Gespräch zum Start, wie bei Claude.
 *
 * Wer die App öffnet, will meist etwas Neues sagen und nicht im Gespräch von
 * gestern weiterschreiben. Das alte steht in der Liste und ist dort über die
 * Suche zu finden.
 *
 * Leere Gespräche werden dabei weggeräumt, bis auf das eine, das offen ist.
 * Die Liste fasst vierzig Gespräche, sortiert nach dem letzten Stand. Legte
 * jedes Öffnen ein neues an, schöben vierzig Starts ohne ein Wort jedes echte
 * Gespräch aus dem Speicher.
 */
export function frischesGespraech() {
  const alle = store.getGespraeche();
  const leer = alle.filter((g) => !hatGesprochen(g));
  const behalten = leer.find((g) => g.id === store.getAktivesGespraech()) ?? leer[0];
  if (!behalten) return gespraechAnlegen();

  const rest = alle.filter((g) => hatGesprochen(g) || g.id === behalten.id);
  behalten.nachrichten = [];
  behalten.titel = "Neues Gespräch";
  behalten.ordner = "sonstiges";
  delete behalten.ordnerFest;
  behalten.erstellt = behalten.zuletzt = new Date().toISOString();
  store.setGespraeche(rest);
  store.setAktivesGespraech(behalten.id);
  return behalten;
}

/** Ob das offene Gespräch schon etwas enthält, das der Nutzer gesagt hat. */
export function gespraechBegonnen() {
  return hatGesprochen(store.getGespraeche().find((g) => g.id === store.getAktivesGespraech()));
}

/** Gespräche für die Liste: nur solche, in denen der Nutzer etwas gesagt hat. */
export function gespraecheMitInhalt() {
  return store.getGespraeche().filter(hatGesprochen);
}

export function gespraechOeffnen(id) {
  if (store.getGespraeche().some((g) => g.id === id)) store.setAktivesGespraech(id);
}

export function gespraechLoeschen(id) {
  const rest = store.getGespraeche().filter((g) => g.id !== id);
  store.setGespraeche(rest);
  if (store.getAktivesGespraech() === id) {
    store.setAktivesGespraech(rest.sort((a, b) => b.zuletzt.localeCompare(a.zuletzt))[0]?.id ?? null);
  }
}

/** Ordner von Hand setzen. Danach sortiert die App dieses Gespräch nicht mehr um. */
export function gespraechEinordnen(id, ordner) {
  const alle = store.getGespraeche();
  const g = alle.find((x) => x.id === id);
  if (!g) return;
  g.ordner = ordner;
  g.ordnerFest = true;
  store.setGespraeche(alle);
}

/**
 * Titel und Ordner nach einer Antwort nachziehen.
 *
 * Erst ab der zweiten Nachricht des Nutzers. Eine einzelne Zeile wie "hi" sagt
 * über das Thema nichts, und ein Gespräch, das schon beim ersten Wort in einen
 * Ordner rutscht, liegt danach oft im falschen.
 */
export function gespraechNachziehen() {
  const alle = store.getGespraeche();
  const g = alle.find((x) => x.id === store.getAktivesGespraech());
  if (!g) return;

  if (g.titel === "Neues Gespräch" || !g.titel) g.titel = titelVon(g.nachrichten);

  const vomNutzer = g.nachrichten.filter((m) => m.role === "user").length;
  if (!g.ordnerFest && vomNutzer >= 2) g.ordner = ordnerFuerGespraech(g);

  store.setGespraeche(alle);
}

export function gespraecheSuchen(frage) {
  return sucheGespraeche(store.getGespraeche(), frage);
}

/* ---------- Life Balance ---------- */

/**
 * Die Balance über einen Zeitraum.
 *
 * Termine kommen aus dem Kalender, dazu die eingetragenen Trainings als
 * Zusatzminuten für Fitness. Ein Training, das der Nutzer erfasst hat, hat
 * stattgefunden, auch wenn kein Termin dafür im Kalender steht.
 */
/**
 * Termine eines Tages, die dasselbe sind wie ein eingetragenes Training.
 *
 * daevo trägt jedes Training selbst in den Kalender ein, und ein geplantes
 * steht dort ohnehin. Beides zu zählen ergab an einem Tag 7 Stunden Fitness.
 * Es gilt die gemessene Dauer des Trainings, der Termin fällt weg. Ein Training
 * ohne Uhrzeit ersetzt einen Termin, zu dem kein anderes gehört.
 */
function schonAlsTraining(termine, trainings, tagIso) {
  const beginn = new Date(`${tagIso}T00:00:00`).getTime();
  const offen = termine.filter((t) => !t.ganztags && bereichVon(t.titel) === "fitness");
  const doppelt = new Set();
  let ohneZeit = 0;
  for (const training of trainings) {
    const m = /^(\d{1,2}):(\d{2})/.exec(String(training.at || ""));
    if (!m) { ohneZeit++; continue; }
    const von = beginn + (Number(m[1]) * 60 + Number(m[2])) * 60000;
    const bis = von + (Number(training.minutes) || 0) * 60000;
    for (const t of offen) if (t.von < bis && t.bis > von) doppelt.add(t);
  }
  for (const t of offen) if (ohneZeit > 0 && !doppelt.has(t)) { doppelt.add(t); ohneZeit--; }
  return doppelt;
}

/**
 * Die Zeit je Bereich. Gezählt wird, was war: ein Termin von heute Abend ist
 * mittags noch keine Minute Fitness. `mitGeplantem` zählt ihn mit, für den Rat,
 * was fehlt: wer abends verabredet ist, braucht dazu keinen Vorschlag.
 */
export function balanceFuer(tage = 1, bisIso = todayIso(), { mitGeplantem = false } = {}) {
  const jetzt = mitGeplantem ? Infinity : Date.now();
  const termine = [];
  let trainingMinuten = 0;
  const profil = store.getProfile();
  // Die Wachzeit wird je Tag summiert, nicht einmal genommen und multipliziert.
  // Bei wechselnden Zeiten unterscheiden sich die Tage um Stunden, und die
  // Wachzeit ist der Nenner für jeden Anteil auf dem Balance Board.
  let wachSumme = 0;

  for (let i = tage - 1; i >= 0; i--) {
    const d = new Date(`${bisIso}T12:00:00`);
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const trainings = store.getDay(iso).trainings || [];
    const vorbei = termineFuer(iso).filter((t) => t.von < jetzt);
    const doppelt = schonAlsTraining(vorbei, trainings, iso);
    for (const t of vorbei) if (!doppelt.has(t)) termine.push(t.bis > jetzt ? { ...t, bis: jetzt } : t);
    for (const training of trainings) {
      trainingMinuten += Number(training.minutes) || 0;
    }
    wachSumme += profil ? wachMinutenAm(profil, iso) : 16 * 60;
  }

  // Ein Termin kann in zwei Tagen vorkommen, wenn er über Mitternacht läuft.
  // Ohne diese Entdopplung zählt seine Zeit zweimal.
  const gesehen = new Set();
  const eindeutig = termine.filter((t) => {
    const schluessel = `${t.uid}|${t.von}`;
    if (gesehen.has(schluessel)) return false;
    gesehen.add(schluessel);
    return true;
  });

  // Die verfügbare Zeit kommt aus dem Profil, nicht aus einer Annahme:
  // Wachzeit mal Anzahl Tage. Das ist der Nenner für alle Anteile.
  // Was der Coach gebucht hat und was an Aufgaben erledigt wurde, zählt
  // genauso. Ein Kalender voller Kundentermine ist kein Leben, und eine
  // erledigte Aufgabe hat genauso Zeit gekostet wie ein Termin.
  const zusatz = { karriere: 0, fitness: trainingMinuten, wellbeing: 0, me_time: 0, beziehung: 0 };
  const vonTag = new Date(`${bisIso}T12:00:00`);
  vonTag.setDate(vonTag.getDate() - (tage - 1));
  const abIso = vonTag.toISOString().slice(0, 10);

  for (const z of store.getZeiten()) {
    if (z.tag < abIso || z.tag > bisIso) continue;
    if (zusatz[z.bereich] === undefined) continue;
    zusatz[z.bereich] += Number(z.minuten) || 0;
  }

  for (const a of store.getAufgaben()) {
    if (!a.erledigt || !a.erledigtAm) continue;
    const tag = a.erledigtAm.slice(0, 10);
    if (tag < abIso || tag > bisIso) continue;
    const bereich = bereichVon(a.text) ?? "karriere";
    zusatz[bereich] += Number(a.minuten) || 0;
  }

  return balance({
    termine: eindeutig,
    zusatz,
    ziele: store.getSettings().balanceZiele || undefined,
    basisMinuten: wachSumme,
    tage,
  });
}


/**
 * Welche Lebensbereiche in den letzten sieben Tagen zu kurz kamen.
 * Nur mit genug gemessenen Tagen: ein leerer Bereich kann auch ein
 * Bereich sein, den niemand eingetragen hat.
 */
export function bereichsLuecken() {
  try {
    let tageMitZeit = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(`${todayIso()}T12:00:00`);
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const zeiten = store.getZeiten().some((z) => z.tag === iso);
      if (zeiten || termineFuer(iso).length || (store.getDay(iso).trainings || []).length) tageMitZeit++;
    }
    return vernachlaessigteBereiche(balanceFuer(7, todayIso(), { mitGeplantem: true }).bereiche, tageMitZeit);
  } catch { return []; }
}

/** Namen, die ein Bereich trägt: eigene Wahl in den Einstellungen plus Familie aus den Notizen. */
export function bereichNamen() {
  const eigene = store.getSettings().bereichNamen || {};
  const aus = familienNamenAus(store.getMemories().map((m) => String(m.text || "")));
  return { ...eigene, beziehung: [...(eigene.beziehung || []), ...aus] };
}

/**
 * Die Empfehlung aus den letzten Tagen.
 *
 * Der Vorschlag für einen Termin kommt aus dem längsten freien Block der
 * nächsten sieben Tage. Ohne Kalender bleibt die Empfehlung ohne Uhrzeit, und
 * das steht dann auch drin.
 */
export function balanceRat(tage = 7) {
  const b = balanceFuer(tage, todayIso(), { mitGeplantem: true });
  return balanceEmpfehlung({ balance: b, vorschlag: freierBlock() });
}

function freierBlock() {
  if ((store.getKalender().termine || []).length === 0) return null;
  const heute = todayIso();
  let bester = null;
  for (let i = 1; i <= 7; i++) {
    const d = new Date(`${heute}T12:00:00`);
    d.setDate(d.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    const a = ablaufFuer(iso);
    // Blöcke am späten Abend taugen nicht für einen neuen Vorsatz.
    const passend = a.luecken
      .filter((l) => l.minuten >= 30 && new Date(l.von).getHours() >= 8 && new Date(l.von).getHours() <= 20)
      .sort((x, y) => y.minuten - x.minuten)[0];
    if (passend && (!bester || passend.minuten > bester.minuten)) {
      bester = {
        tag: new Date(`${iso}T12:00:00`).toLocaleDateString("de-DE", { weekday: "long" }),
        von: uhrzeitVon(passend.von),
        minuten: passend.minuten,
      };
    }
  }
  return bester;
}

export function balanceUebersicht(tage = 7) {
  // Der Kalender ist eine von drei Quellen. Gebuchte Zeiten und erledigte
  // Aufgaben zaehlen genauso, also haengt die Sperre an gemessenen Minuten
  // und nicht mehr daran, ob ein Kalender verbunden ist.
  const b = balanceFuer(Math.max(1, Math.min(90, tage)));
  if (b.gesamtMinuten === 0) {
    return "Noch keine Zeiten da. Verbinde deinen Kalender oder trag eine Zeit ein.";
  }
  return balanceText(b);
}

/**
 * Wie gut der Tag genutzt wurde.
 *
 * Vier Teile mit fester Gewichtung, alle aus Zahlen, die die App schon hat.
 * Die Gewichtung steht im Rechenkern und ist dort erklärt.
 */
export function tagesnutzungFuer(tagIso = todayIso()) {
  const n = dayNumbers(tagIso);
  const plan = aufgabenPlan();
  const erledigt = store.getAufgaben()
    .filter((a) => a.erledigt && (a.erledigtAm || "").slice(0, 10) === tagIso).length;
  const status = standardsUebersicht();

  return tagesnutzung({
    balance: balanceFuer(1, tagIso),
    aufgabenErledigt: erledigt,
    aufgabenGeplant: erledigt + plan.heute.length,
    standardsGehalten: status.filter((s) => s.aktuell).length,
    standardsGesamt: status.length,
    ernaehrung: scoreDay(n.totals, n.targets).total,
  });
}

/* ---------- Muster und Widersprüche ---------- */

/** Die Tagesreihe für die Musteranalyse. Fehlende Werte bleiben leer. */
export function musterTage(tage = 60) {
  const heute = todayIso();
  const out = [];
  for (let i = tage - 1; i >= 0; i--) {
    const d = new Date(`${heute}T12:00:00`);
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const data = store.getDay(iso);
    const hatEssen = tagErfasst(data.meals);

    let kcal = 0;
    let protein = 0;
    for (const meal of data.meals) {
      for (const e of meal.entries) { kcal += e.kcal; protein += e.proteinG; }
    }

    const morgens = data.checkins.find((c) => c.kind === "morning");
    const mittags = data.checkins.find((c) => c.kind === "midday");
    const energie = mittags?.energy ?? morgens?.energy ?? null;
    const stimmung = data.checkins.map((c) => c.mood).find((m) => typeof m === "number") ?? null;

    const termine = termineFuer(iso).filter((t) => !t.ganztags);
    const terminMinuten = termine.length
      ? Math.round(termine.reduce((s, t) => s + (t.bis - t.von), 0) / 60000)
      : null;

    out.push({
      tag: iso,
      kcal: hatEssen ? Math.round(kcal) : null,
      proteinG: hatEssen ? Math.round(protein) : null,
      wasserMl: data.waterMl > 0 ? data.waterMl : null,
      schlaf: morgens?.sleepQuality ?? null,
      energie,
      konzentration: mittags?.concentration ?? null,
      stimmung,
      training: (data.trainings || []).length,
      terminMinuten,
    });
  }
  return out;
}

export function musterUebersicht(tage = 60) {
  const reihe = musterTage(tage);
  return musterText(muster(reihe), reihe.length);
}

/** Die Befunde selbst, für die Präsentation unter Auswertung. */
export function musterBefunde(tage = 60) {
  const reihe = musterTage(tage);
  return { befunde: muster(reihe), tage: reihe.length };
}

export function widerspruchListe(tage = 28) {
  const heute = todayIso();
  const reihe = [];
  const titel = [];
  // Ein Training, das nur im Kalender oder im Protokoll steht, ist trotzdem
  // gemacht. Ein fehlender Eintrag ist vergessen, nicht ausgefallen.
  const weitere = new Set(trainingsTageAusQuellen(store, heute));
  for (let i = tage - 1; i >= 0; i--) {
    const d = new Date(`${heute}T12:00:00`);
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const data = store.getDay(iso);
    let kcal = 0;
    let protein = 0;
    for (const meal of data.meals) {
      for (const e of meal.entries) { kcal += e.kcal; protein += e.proteinG; }
    }
    const termine = termineFuer(iso).filter((t) => !t.ganztags);
    for (const t of termine) titel.push({ titel: t.titel, minuten: Math.round((t.bis - t.von) / 60000) });
    reihe.push({
      tag: iso,
      kcal: tagErfasst(data.meals) ? Math.round(kcal) : null,
      proteinG: tagErfasst(data.meals) ? Math.round(protein) : null,
      mahlzeiten: data.meals.length,
      trainings: Math.max((data.trainings || []).length, weitere.has(iso) ? 1 : 0),
      terminMinuten: termine.length ? Math.round(termine.reduce((s, t) => s + (t.bis - t.von), 0) / 60000) : null,
    });
  }
  const n = dayNumbers(heute);
  return widersprueche({
    profile: n.profile,
    ziele: n.targets,
    tage: reihe,
    aufgaben: store.getAufgaben(),
    heute,
    terminTitel: titel,
  });
}

export function widerspruchUebersicht() {
  return widerspruchText(widerspruchListe());
}

/**
 * Trainingsplan aus dem Kalender.
 *
 * Der Kalender ist die Wirklichkeit, das Profil ist gepflegt oder nicht.
 * Uebernommen wird nur auf Ansage, nicht automatisch: ein Plan, den die App
 * hinter dem Rücken ändert, ist kein Plan mehr.
 */
export function trainingsplanVorschlag() {
  return trainingsplanAusKalender(store.getKalender().termine || []);
}

export function trainingsplanUebernehmen() {
  const vorschlag = trainingsplanVorschlag();
  if (vorschlag.length === 0) return 0;
  const profile = store.getProfile();
  if (!profile) return 0;
  store.setProfile({
    ...profile,
    sessions: vorschlag.map((v) => ({
      type: /volleyball|mannschaft|team/i.test(v.titel)
        ? "team_sport"
        : /lauf|jogg|cardio|rad|schwimm/i.test(v.titel)
          ? "cardio"
          : /mobility|dehn|yoga/i.test(v.titel)
            ? "mobility"
            : "strength",
      minutes: v.minutes,
      weekday: v.weekday,
      startsAt: v.startsAt,
    })),
  });
  return vorschlag.length;
}

/* ---------- Was der Assistent tun darf ---------- */

/**
 * Tag und Uhrzeit für eine nachgetragene Mahlzeit.
 *
 * Angenommen wird nur, was das Fotoblatt anbietet: heute, gestern,
 * vorgestern und eine echte Uhrzeit. Alles andere fällt auf jetzt zurück,
 * und eine Uhrzeit von heute, die noch nicht war, ebenfalls: gegessen ist,
 * was schon passiert ist.
 */
export function nachtragZeit(tag, uhrzeit, jetzt = new Date()) {
  // Bis drei Uhr nachts gehört Essen zum Vortag, siehe `essensTag`.
  const heute = essensTag(jetzt);
  const nachMitternacht = heute !== todayIso(jetzt);
  const jetztZeit = nowTime(jetzt);
  const tagGilt = tag === undefined || (typeof tag === "string" && NACHTRAG_TAGE.includes(tageZurueck(tag, heute)));
  // Ein ungültiger Tag nimmt die Uhrzeit mit: 8 Uhr an einem Tag, den es so
  // nicht gibt, ist auf heute verschoben keine Angabe mehr, sondern geraten.
  if (!tagGilt) return { day: heute, at: jetztZeit };
  const day = tag ?? heute;
  let at = typeof uhrzeit === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(uhrzeit) ? uhrzeit : jetztZeit;
  // Nach Mitternacht liegt der Abend davor schon hinter dem Zeiger: 20:00 ist dann
  // keine Zeit der Zukunft.
  if (day === heute && !nachMitternacht && at > jetztZeit) at = jetztZeit;
  return { day, at };
}

/** Der Tag `n` Tage vor `iso`, in Ortszeit gerechnet wie `todayIso`. */
function isoMinus(iso, n) {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** "2026-10-23" wird "Fr 23. Okt". Daten werden gesagt, nicht gesetzt. */
function datumKurz(iso) {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  const tag = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][d.getDay()];
  const monat = ["Jan", "Feb", "März", "Apr", "Mai", "Juni", "Juli", "Aug", "Sep", "Okt", "Nov", "Dez"][d.getMonth()];
  return `${tag} ${d.getDate()}. ${monat}`;
}

/** Ein Posten mit neuen Nährwerten über einen Faktor, Rundung wie in `mengeSetzen`. */
function mitFaktor(eintrag, faktor, quantity) {
  const r1 = (x) => Math.round(x * 10) / 10;
  return {
    ...eintrag,
    quantity,
    kcal: Math.round(eintrag.kcal * faktor),
    proteinG: r1(eintrag.proteinG * faktor),
    fatG: r1(eintrag.fatG * faktor),
    carbsG: r1(eintrag.carbsG * faktor),
  };
}

/** Die Namen aus "Eier, Reis und Tofu", ohne Füllwörter, höchstens 25. */
export function zuhauseNamen(text) {
  return String(text ?? "")
    .split(/\s*,\s*|\s+und\s+|\s+sowie\s+|\n/i)
    .map((p) => p.replace(/^(?:noch|auch|die|den|das|der|ein|eine)\s+/i, "").trim())
    .filter((p) => p.length >= 2 && p.length <= 40)
    .slice(0, 25);
}

/**
 * Welche Posten der Liste ein genannter Name meint. Erst gleiche Wörter
 * (Kartoffeln trifft Kartoffeln, nicht Süßkartoffeln), dann alle Wörter des
 * Namens irgendwo im Posten ("Reis" trifft "Reis, Basmati"). Eine Endung wie
 * n, en, e, s zählt nicht: "Tomaten" ist "Tomate".
 */
export function einkaufTreffer(items, name) {
  const wort = (t) => foldUmlauts(String(t ?? "")).toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(" ").filter(Boolean)
    .map((w) => (w.length > 4 ? w.replace(/(en|n|e|s)$/, "") : w));
  const q = wort(name);
  if (!q.length) return [];
  const genau = items.filter((i) => { const w = wort(i.name); return w.length === q.length && q.every((x, k) => x === w[k]); });
  if (genau.length) return genau;
  return items.filter((i) => { const w = wort(i.name); return q.every((x) => w.includes(x)); });
}

// Was zuletzt eingetragen wurde, für "lösch das wieder" und "das war gestern".
// Nur im Arbeitsspeicher: nach einem Neustart beginnt ein leeres Gespräch, und
// dort bezieht sich kein Satz mehr auf einen Eintrag von vorher.
let zuletztGegessen = null;
let zuletztTrainiert = null;
let zuletztGetrunken = null;

/** Die zuletzt eingetragene Mahlzeit, sonst die letzte von heute. */
function letzteEingetragene() {
  const z = zuletztGegessen;
  if (z && store.getDay(z.tag).meals.some((m) => m.id === z.id)) return z;
  const tag = essensTag();
  const m = store.getDay(tag).meals.at(-1);
  return m ? { tag, id: m.id } : null;
}

const gross = (wort) => String(wort || "").replace(/^./, (c) => c.toUpperCase());

/** Wer das sagt, meint wirklich ein zweites Mal. */
const NOCHMAL = /\b(nochmal|noch mal|noch einmal|zweimal|zum zweiten mal)\b/i;

/** Ein bestätigter Entwurf ist das zuletzt Eingetragene, "lösch das wieder" meint dann ihn. */
export function vorschlagEintragen(id) {
  const r = entwurfEintragen(id);
  if (r && !r.schon) zuletztGegessen = { tag: r.tag, id: r.id };
  return r;
}

/**
 * `entwurf` ist der Sammler aus `entwurf.js`. Mit ihm trägt kein Werkzeug
 * Essen direkt ein, alles wird ein Vorschlag, den der Nutzer bestätigt. Ohne
 * ihn trägt es ein wie früher, für die Stellen, an denen schon ein Tipp auf
 * Eintragen vorausging.
 */
export function buildActions({ onChange, anhaenge = [], anbieter = provider(), entwurf = null, nachricht = "" } = {}) {
  // Der Vorratsplan dieser Nachricht, gegen den die Antwort des Modells geprüft wird.
  let vorratsplanFertig = "";
  const changed = () => onChange?.();
  const coach = new Coach(anbieter);
  // Der Tag eines Eintrags: ohne Angabe heute, sonst ein vergangener. Null
  // heisst Zukunft oder unlesbar, und dann wird nichts eingetragen.
  const eintragsTag = (tag) => {
    if (!tag) return todayIso();
    const t = tagAufloesen(tag, todayIso(), false);
    return t && t <= todayIso() ? t : null;
  };
  const NICHT_KUENFTIG = `${NICHT_GESPEICHERT} Eintragen kann ich nur, was schon passiert ist.`;
  const bilder = anhaenge.filter((a) => a.mediaType && a.data && !a.fehler);

  const VORSCHLAG = "Vorschlag, noch nicht eingetragen: ";
  const vorschlagText = (e) => (e ? (e.entries.length ? `${VORSCHLAG}${entwurfSatz(e)}`
    : `Stand unverändert. Das steht schon im Tag: ${e.doppelt.map((x) => `${x.quantity} ${x.name}`).join(", ")}.`) : "Das liegt schon als Vorschlag da.");
  /** Der offene Vorschlag unter der letzten Antwort. "Es waren nur 300 g" meint ihn und nicht das Essen von vorhin. */
  const offenerEntwurf = () => (entwurf ? entwuerfeImGespraech().at(-1) ?? null : null);
  /** Der Entwurf, dessen Posten gemeint ist, sonst der letzte offene, wenn kein Posten genannt ist. */
  const entwurfMit = (name) => {
    if (!entwurf) return null;
    const offene = entwuerfeImGespraech();
    if (!name) return offene.at(-1) ?? null;
    const gemeint = new Set(parseMealOffline(name).entries.map((e) => e.name));
    return [...offene].reverse().find((e) => e.entries.some((x) => trifftPosten(x.name, name) || gemeint.has(x.name))) ?? null;
  };

  return {
    /** Ob in dieser Nachricht schon Essen vorgelegt wurde. Dann legt das Sicherheitsnetz nicht noch eins an. */
    mahlzeitVorgelegt: () => Boolean(entwurf?.ids.length),

    async mahlzeitErfassen(beschreibung, { tag, uhrzeit } = {}) {
      // Mehrere Mahlzeiten in einem Satz: jede für sich, mit ihrer eigenen Zeit.
      // Vorher zog das erste Zeitwort den ganzen Satz zu einer Mahlzeit.
      const stuecke = entwurf ? mahlzeitenTeilen(beschreibung) : [];
      if (stuecke.length > 1) {
        const wortTag = tag ?? (essenszeitAus(beschreibung)?.tageZurueck ? isoMinus(essensTag(), essenszeitAus(beschreibung).tageZurueck) : undefined);
        const antworten = [];
        for (const s of stuecke) antworten.push(await this.mahlzeitErfassen(s, { ...(wortTag ? { tag: wortTag } : {}) }));
        return antworten.join(" ");
      }
      // Wann gegessen wurde, steht oft im Satz: "heute Morgen", "gestern
      // Abend", "um 13 Uhr". Vorher bekam jeder Eintrag die Uhrzeit des
      // Eintragens, und das Frühstück stand um 13:48 als Mittagessen da.
      // Was das Modell ausdrücklich angibt, schlägt das Lesen des Satzes.
      const gelesen = essenszeitAus(beschreibung);
      const heute = essensTag();
      const tagIso = typeof tag === "string" && /^\d{4}-\d{2}-\d{2}$/.test(tag) ? tag
        : gelesen?.tageZurueck ? isoMinus(gelesen.relativ ? todayIso() : heute, gelesen.tageZurueck) : undefined;
      let zeitAngabe = typeof uhrzeit === "string" && uhrzeit ? uhrzeit : gelesen?.uhrzeit ?? undefined;
      // Ein früherer Tag ohne Uhrzeit bekommt Mittag. Die Uhrzeit von jetzt
      // stünde dort wie eine Angabe und ist keine.
      // Ein Tag ausserhalb des Fensters fiel still auf heute zurück. Dann stand
      // die Pizza von letzter Woche im heutigen Tag.
      if (tagIso && tagIso > heute) return NICHT_KUENFTIG;
      if (tagIso && tageZurueck(tagIso, heute) > 2) return `${NICHT_GESPEICHERT} Essen trage ich höchstens bis vorgestern nach.`;
      // Gegessen wie geplant: Posten, Mengen und Uhrzeit stehen schon fest.
      let plan = null;
      try { plan = ausDemPlan(beschreibung, { geplant: geplantesEssen(tagIso ?? heute) }); } catch (e) { console.error(e); }
      if (plan && !zeitAngabe) zeitAngabe = planUhr(plan.um);
      const zeit = nachtragZeit(tagIso, zeitAngabe ?? (tagIso && tagIso !== heute ? "12:00" : undefined));
      const day = zeit.day;
      const nachtrag = day !== heute || zeit.at !== nowTime();
      const gelesenes = plan && !plan.rest ? { entries: [], followUpQuestion: "", warnings: [], unresolved: [], source: "offline", assumption: "" }
        : await offeneNachschlagen(await parseMitRezepten(coach, plan ? plan.rest : beschreibung, store.getSettings()));
      const parsed = !plan ? gelesenes : {
        ...gelesenes, source: "wahl", entries: [...plan.posten, ...gelesenes.entries],
        followUpQuestion: [`Mit den Mengen aus deinem geplanten ${plan.name}.`, gelesenes.entries.length ? gelesenes.followUpQuestion : ""].filter(Boolean).join(" "),
      };
      // Lief das Modell nicht, steht das in der Antwort, mit Grund. Vorher
      // fiel die App still auf die Tabelle zurück, und ein Satz mit sechs
      // Lebensmitteln kam mit zweien an, ohne dass jemand es merkte.
      // Beim leeren Kontingent steht der Grund schon unter der Antwort. Ein
      // zweiter Absatz dazu sagte dasselbe noch einmal.
      const deutung = parsed.modellFehler !== undefined ? fehlerErklaerung(parsed.modellFehler) : null;
      const ohneModell = !deutung ? ""
        : deutung.art === "kontingent" ? "Ohne KI, nach der eingebauten Tabelle."
        : `Die KI hat nicht geantwortet, deshalb nur nach der eingebauten Tabelle. ${deutung.text}`;
      if (parsed.entries.length === 0) {
        // Kein erkanntes Lebensmittel heisst fast immer: das war keine
        // Mahlzeit. Eine Rückfrage nach Mengen wirkt dann, als hätte die App
        // nicht zugehört, und genau das ist im Betrieb passiert, als ein
        // Tagesplan mit "zwei gute Mahlzeiten essen" als Eintrag gelesen wurde.
        // Die Rückfrage aus dem Kern unterscheidet beides: "einen Proteinriegel"
        // ist eine Mahlzeit ohne Tabellenwert und bekommt die Bitte um den
        // Barcode, nicht die um eine Menge, die schon dasteht.
        const frage = parsed.followUpQuestion || "Daraus konnte ich keine Mahlzeit lesen. Wenn du etwas eintragen willst, "
          + "sag es mir mit Menge, etwa 200 Gramm Magerquark.";
        return [ohneModell, frage].filter(Boolean).join(" ");
      }
      // Der Riegel gegen doppeltes Zählen. Das Modell sieht die Zahlen des
      // Tages im Kontext und schickt beim nächsten Eintrag die ganze bisherige
      // Liste erneut mit. An einem echten Tag standen dadurch 5172 statt rund
      // 1700 Kalorien da. Siehe packages/core/src/doppelt.ts.
      const jetzt = zeit.at;
      const bestehend = (store.getDay(day).meals || []).flatMap((m) =>
        (m.entries || []).map((eintrag) => ({ eintrag, at: m.at || jetzt })),
      );
      // Wer "nochmal" oder "zweimal" sagt, meint es so. Bei "noch 200 g" nur mit
      // einem einzigen Posten, sonst schickt das Modell wieder die ganze Liste.
      const absicht = NOCHMAL.test(beschreibung)
        || (parsed.entries.length === 1 && /^\s*(und |ich hab(e)? |hab(e)? )?noch (ein|\d)/i.test(beschreibung));
      if (entwurf) {
        const frage = [ohneModell, parsed.followUpQuestion, ...parsed.warnings].filter(Boolean).join(" ");
        const e = entwurf.vorlegen({ tag: day, at: jetzt, satz: plan && !artAusSatz(beschreibung) ? `${beschreibung} zum ${plan.name}` : beschreibung, text: plan ? plan.gericht : beschreibung, source: parsed.source, entries: parsed.entries, hinweis: frage, absicht });
        return [vorschlagText(e), frage].filter(Boolean).join(" ");
      }
      const { behalten, verworfen } = absicht ? { behalten: parsed.entries, verworfen: [] } : ohneDoppelte(bestehend, parsed.entries, jetzt);
      const schonDa = doppeltText(verworfen);

      if (behalten.length === 0) {
        // Alles war schon da. Nichts eintragen, aber auch nicht so tun, als
        // sei etwas passiert.
        const n0 = dayNumbers();
        return [schonDa, `Stand unverändert: ${restText(n0.rest)}`].filter(Boolean).join(" ");
      }

      const mahlzeitId = newId();
      zuletztGegessen = { tag: day, id: mahlzeitId };
      store.addMeal(day, {
        id: mahlzeitId,
        text: plan ? plan.gericht : beschreibung,
        at: jetzt,
        ...(plan ? { art: plan.art } : {}),
        source: parsed.source,
        entries: behalten,
        feeling: null,
      });
      // Ein Nachtrag gehört an seine Stelle im Tag und nicht ans Ende.
      if (nachtrag) {
        const daten = store.getDay(day);
        daten.meals.sort((a, b) => String(a.at).localeCompare(String(b.at)));
        store.setDay(day, daten);
      }
      changed();
      const kcal = Math.round(behalten.reduce((s, e) => s + e.kcal, 0));
      const protein = Math.round(behalten.reduce((s, e) => s + e.proteinG, 0));
      // Je Posten mit Kalorien. Ohne die Zahl je Zeile konnte im Betrieb weder
      // der Nutzer noch der Coach sehen, welcher Posten falsch war: auf "der
      // Reis kann nicht stimmen" kam "einen Einzelwert habe ich nicht".
      const posten = behalten.map((e) => `${e.quantity} ${e.name} (${Math.round(e.kcal)} kcal)`).join(", ");
      const warnung = parsed.warnings.length ? ` ${parsed.warnings.join(" ")}` : "";
      const zurueck = tageZurueck(day, heute);
      const n = dayNumbers(day);
      const tagWort = zurueck === 0 ? "heute" : zurueck === 1 ? "gestern" : "vorgestern";
      const wann = nachtrag ? `Für ${tagWort}, ${jetzt} Uhr${gelesen?.grund && !uhrzeit && !gelesen.grund.startsWith("um") ? ` (${gelesen.grund})` : ""}.` : "";
      const stand = zurueck === 0
        ? restText(n.rest)
        : `${zurueck === 1 ? "Gestern" : "Vorgestern"} liegst du damit bei ${Math.round(n.totals.kcal)} von ${n.targets.kcal} kcal.`;
      // Der Hinweis steht vorn. Eine Korrektur am Ende einer Antwort wird
      // überlesen, und genau sie ist der Grund, warum die Zahlen stimmen.
      const unplausibel = plausibelHinweis(day);
      // Was nicht erkannt wurde, steht direkt hinter dem Eingetragenen. Ein
      // Posten, der still fehlt, ist der teuerste Fehler beim Tracken: die
      // Zahlen sehen richtig aus und sind es nicht.
      return [
        ohneModell,
        schonDa,
        `Eingetragen: ${posten}. Diese Mahlzeit zusammen ${kcal} kcal und ${protein} g Protein.`,
        wann,
        parsed.followUpQuestion,
        `${stand}${warnung}`,
        unplausibel,
      ].filter(Boolean).join(" ").trimEnd();
    },

    /**
     * Naehrwerte eines Markenprodukts aus Open Food Facts.
     *
     * Der Barcode trifft genau, der Name ist eine Suche. Deshalb wird bei einer
     * reinen Ziffernfolge direkt der Barcode abgefragt und sonst gesucht, und
     * bei mehreren Treffern kommt die Auswahl in die Antwort statt einer
     * stillen Entscheidung fuer den ersten.
     */
    /**
     * Aufstehen und Schlafen für einen einzelnen Tag.
     *
     * Nicht das Profil, sondern eine Ausnahme für genau dieses Datum. Der
     * Standard bleibt stehen, sonst verschiebt eine einzelne Frühschicht den
     * Schnitt für alle folgenden Tage.
     */
    /**
     * Einen ausgefüllten Wochenbogen auswerten.
     *
     * Der Vergleich mit der Vorwoche geht mit, weil ein einzelner Bogen eine
     * Momentaufnahme ist. Erst "Stress von 40 auf 75" ist eine Aussage.
     */
    /**
     * Eine kurze Antwort auf den täglichen Check-in, für das Tagebuch. Ohne
     * KI gibt es keine Antwort: der Regelweg würde aus der Notiz sonst einen
     * Eintrag machen, etwa eine Mahlzeit aus "Pizza mit Freunden".
     */
    async tagesCheckinAuswerten({ tag = todayIso(), at } = {}) {
      if (!provider().available) return "";
      const c = (store.getDay(tag).checkins || []).find((x) => x.at === at && x.kind !== "herausforderung");
      if (!c) return "";
      const werte = [["Energie", c.energy], ["Schlaf", c.sleepQuality], ["Stimmung", c.mood], ["Konzentration", c.concentration], ["Sättigung", c.satiety]]
        .filter(([, w]) => w !== null && w !== undefined).map(([n, w]) => `${n} ${w} von 10`);
      const notiz = c.note && c.note !== "Check-in ohne Notiz" ? `Notiz: "${c.note}"` : "Ohne Notiz.";
      const antwort = await ask(`Das ist mein Check-in von heute, ${c.at} Uhr. ${werte.join(", ")}. ${notiz}\n\n`
        + "Er ist schon gespeichert, speichere und trage nichts ein. Antworte kurz, wie ein Coach in einem Tagebuch: "
        + "was du darin siehst, ehrlich und ohne es schönzureden, und genau eine Sache für den Rest des Tages.");
      return antwort.text;
    },

    /**
     * Die schnelle Antwort auf den täglichen Check-in: eine Karte, ein kleiner
     * Aufruf auf Haiku ohne Werkzeuge. Vorher lief sie über den ganzen Agenten
     * und dauerte so lange wie ein Gespräch. Gibt es keine, steht der Eintrag
     * trotzdem gespeichert da.
     */
    async tagesCheckinKarte({ tag = todayIso(), at } = {}) {
      const c = (store.getDay(tag).checkins || []).find((x) => x.at === at && x.kind !== "herausforderung");
      if (!c) return null;
      const werte = [["Energie", c.energy], ["Schlaf", c.sleepQuality], ["Stimmung", c.mood], ["Konzentration", c.concentration], ["Sättigung", c.satiety]]
        .filter(([, w]) => w !== null && w !== undefined).map(([n, w]) => `${n} ${w} von 10`);
      const karte = await checkinKarte(provider({ ohneZaehlung: true }), {
        anlass: "tag", werte,
        notiz: c.note && c.note !== "Check-in ohne Notiz" ? c.note : "",
        lage: daySummaryText(dayNumbers()),
      });
      return karte ? { karte, text: karteText(karte) } : null;
    },

    /** Dasselbe für Wochenmitte und Wochenrückblick, mit dem Vergleich zum letzten Bogen. */
    async checkinKarteFuer({ bogen } = {}) {
      const alle = store.getCheckinBoegen().filter((b) => b.bogen === bogen);
      const jetzt = alle[alle.length - 1];
      if (!jetzt) return null;
      const vorher = alle[alle.length - 2];
      const karte = await checkinKarte(provider({ ohneZaehlung: true }), {
        anlass: bogen === "mitte" || bogen === "woche" ? bogen : "eigen",
        werte: checkinText(jetzt).split("\n").map((z) => z.replace(/^[-\s]+/, "").trim()).filter(Boolean),
        vergleich: checkinVergleich(jetzt, vorher),
      });
      return karte ? { karte, text: karteText(karte) } : null;
    },

    async checkinAuswerten({ bogen } = {}) {
      const alle = store.getCheckinBoegen().filter((b) => b.bogen === bogen);
      const jetzt = alle[alle.length - 1];
      if (!jetzt) return "Da ist noch kein Bogen.";
      const vorher = alle[alle.length - 2];

      const teile = [checkinText(jetzt)];
      const diff = checkinVergleich(jetzt, vorher);
      if (diff.length) teile.push(`Verglichen mit dem letzten Mal:\n${diff.map((d) => `- ${d}`).join("\n")}`);

      const frage = bogen === "mitte"
        ? "Das ist mein Check-in von der Wochenmitte. Sag mir ehrlich, wie die Woche läuft, "
          + "was die Zahlen zusammen bedeuten, und die eine Sache, die ich für den Rest der Woche ändere."
        : "Das ist mein Wochenrückblick. Sag mir, was du siehst, ohne es schönzureden, "
          + "und was ich nächste Woche anders mache. Eine Sache, nicht fünf.";

      const antwort = await ask(`${teile.join("\n\n")}\n\n${frage}`);
      return antwort.text;
    },

    /**
     * In früheren Gesprächen suchen.
     *
     * Gibt Titel, Ordner, Datum und die passende Stelle zurück, nicht das
     * ganze Gespräch. Fünf komplette Verläufe im Kontext kosten mehr Token als
     * die eigentliche Frage und bringen weniger als fünf gute Ausschnitte.
     */
    async gespraecheDurchsuchen({ suche } = {}) {
      const funde = gespraecheSuchen(String(suche ?? "")).slice(0, 5);
      if (funde.length === 0) return `Zu "${suche}" steht in keinem früheren Gespräch etwas.`;

      const aktiv = store.getAktivesGespraech();
      const zeilen = funde
        .filter((f) => f.gespraech.id !== aktiv)
        .map((f) => {
          const wann = new Date(f.gespraech.zuletzt).toLocaleDateString("de-DE", { day: "numeric", month: "long" });
          return `- ${f.gespraech.titel} (${ordnerName(f.gespraech.ordner)}, ${wann}): ${f.stelle}`;
        });
      if (zeilen.length === 0) return `Zu "${suche}" finde ich nur das Gespräch, in dem wir gerade sind.`;
      return `Gefunden in früheren Gesprächen:\n${zeilen.join("\n")}`;
    },

    async gespraechEinordnenAktiv({ ordner, titel } = {}) {
      const id = store.getAktivesGespraech();
      if (!id) return "Kein Gespräch offen.";
      gespraechEinordnen(id, ordner);
      if (titel) {
        const alle = store.getGespraeche();
        const g = alle.find((x) => x.id === id);
        if (g) { g.titel = titel; store.setGespraeche(alle); }
      }
      changed();
      return `Liegt jetzt unter ${ordnerName(ordner)}.`;
    },

    async tageszeitenSetzen({ tag, aufstehen, schlafen } = {}) {
      const profile = store.getProfile();
      if (!profile) return "Erst das Profil anlegen.";
      const datum = tag || todayIso();

      const ausnahmen = setzeAusnahme(
        profile,
        datum,
        { wakeTime: aufstehen, sleepTime: schlafen },
        todayIso(),
      );
      store.setProfile({ ...profile, tagesausnahmen: ausnahmen });
      changed();

      const wann = datum === todayIso() ? "Heute" : new Date(`${datum}T12:00:00`)
        .toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
      const r = tagesrandFuer(store.getProfile(), datum);
      const stunden = Math.round(wachMinutenAus(r.wakeTime, r.sleepTime) / 60);
      return `${wann}: ${r.wakeTime} bis ${r.sleepTime}, rund ${stunden} Stunden wach. `
        + "Erinnerungen und freie Zeit rechne ich für diesen Tag damit.";
    },

    /**
     * Zyklus abrufen oder eintragen. Die Phase und die Empfehlung rechnet der
     * Kern aus den Einträgen, das Modell erfindet keinen Zyklustag.
     */
    async zyklus({ aktion = "abrufen", tag, symptome = [] } = {}) {
      const heute = todayIso();
      const datum = typeof tag === "string" && /^\d{4}-\d{2}-\d{2}$/.test(tag) && tag <= heute ? tag : heute;
      let d = store.getSettings().zyklus || {};
      if (aktion === "periode_beginn") d = periodeBeginnen(d, datum);
      else if (aktion === "periode_ende") d = periodeBeenden(d, datum);
      else if (aktion === "symptome") {
        const gueltig = symptome.filter((x) => SYMPTOME.includes(x));
        if (!gueltig.length) return `${NICHT_GESPEICHERT} Welche Beschwerden? Etwa Krämpfe, Müdigkeit oder Kopfschmerz.`;
        for (const x of gueltig) if (!(d.symptome?.[datum] || []).includes(x)) d = symptomUmschalten(d, datum, x);
      } else if (!d.an) {
        return "Die Zyklus Funktion ist aus. Sie steht im Menü unter Alltag, Zyklus, oder sag mir den ersten Tag deiner letzten Periode.";
      }
      if (aktion !== "abrufen") {
        store.setSettings({ ...store.getSettings(), zyklus: { ...d, an: true } });
        changed();
      }
      const vorn = aktion === "periode_beginn" ? `Eingetragen: Periode ab ${zyklusDatum(datum)}.\n`
        : aktion === "periode_ende" ? `Eingetragen: Ende am ${zyklusDatum(datum)}.\n`
        : aktion === "symptome" ? "Eingetragen.\n" : "";
      return vorn + zyklusText({ ...d, an: true }, heute, zyklusDatum);
    },

    async lebensmittelAnlegen({ name, kcal, proteinG, fatG, carbsG, portionG } = {}) {
      const r = lebensmittelSpeichern(store.getSettings(), { name, kcal, proteinG, fatG, carbsG, portionG }, { id: newId });
      if (r.fehler) return `${NICHT_GESPEICHERT} ${r.fehler}`;
      store.setSettings(r.settings);
      changed();
      const l = r.lebensmittel;
      const w = l.per100;
      return [`${r.ersetzt ? "Aktualisiert" : "Angelegt"}: ${l.name}, je 100 g ${w.kcal} kcal, ${w.proteinG} g Eiweiß, ${w.fatG} g Fett, ${w.carbsG} g Kohlenhydrate${l.portionG ? `, Portion ${l.portionG} g` : ""}.`,
        "Ab jetzt rechne ich damit, wenn du es isst.", r.hinweis].filter(Boolean).join(" ");
    },

    /**
     * Ein Markenprodukt nachschlagen und auf Wunsch eintragen.
     *
     * Drei Stufen, und erst wenn alle drei nichts haben, fragt daevo nach
     * Barcode oder Etikett. Vorher stand nach der ersten gescheiterten Suche
     * "Dazu finde ich nichts" da, bei ESN Instant Rice Pudding, das fünfmal
     * in Open Food Facts steht: die alte Suche dort antwortete mit 503.
     *
     * Erst die eigene Liste, `settings.produkte`: was einmal gefunden wurde,
     * ist beim nächsten Mal ohne Netz und ohne Kosten da. Dann Open Food
     * Facts über drei Wege, siehe `produkteSuchen`. Zuletzt die Websuche des
     * Modells, nur mit Seite und nach derselben Prüfung der Zahlen.
     */
    async produktNachschlagen({ suche, gramm, erfassen } = {}) {
      const q = String(suche ?? "").trim();
      if (q.length < 3) return "Wonach soll ich suchen?";

      const nurZiffern = /^\d{8,14}$/.test(q.replace(/\s/g, ""));
      let treffer = eigenesProdukt(q);
      if (!treffer.length) treffer = gemerktesProdukt(q);
      if (!treffer.length) {
        if (nurZiffern) {
          const t = await produktPerBarcode(q.replace(/\s/g, ""), offOptionen());
          if (t) treffer = [t];
        } else {
          treffer = await produkteSuchen(q, { anzahl: 5, ...offOptionen() });
        }
      }
      if (!treffer.length && !nurZiffern) {
        const p = await naehrwerteImNetz(provider({ ohneZaehlung: true }), q);
        if (p) treffer = [{ produkt: p, einwaende: [] }];
      }

      if (treffer.length === 0) {
        return `${NICHT_GESPEICHERT} ${q} finde ich weder in Open Food Facts noch im Netz mit einer Nährwerttabelle. `
          + "Scann den Barcode oder fotografier das Nährwertetikett, dann trage ich die echten Werte ein.";
      }

      const beste = treffer[0];
      const p = beste.produkt;
      produktMerken(q, p);
      const menge = gramm ?? portionsVorschlag(p)?.gramm ?? 100;
      const zeilen = [produktText(p, menge)];

      if (!gramm) {
        const v = portionsVorschlag(p);
        zeilen.push(v ? `Gerechnet mit ${v.gramm} g, ${v.grund}.` : "Gerechnet mit 100 g, weil keine Portion angegeben ist.");
      }
      if (treffer.length > 1) {
        const rest = treffer.slice(1, 3).map((t) => `${t.produkt.marke} ${t.produkt.name}`.trim()).join(", ");
        zeilen.push(`Ebenfalls gefunden: ${rest}.`);
      }

      if (erfassen) {
        const w = naehrwerteFuer(p, menge);
        const name = `${p.marke} ${p.name}`.trim();
        const eintrag = { name, quantity: `${Math.round(menge)} g`, ...w };
        const text = `${name}, ${Math.round(menge)} g`;
        const z = nachtragZeit(undefined, essenszeitAus(entwurf?.nachricht || "")?.uhrzeit ?? undefined);
        if (entwurf) {
          const e = entwurf.vorlegen({ tag: z.day, at: z.at, text, source: "datenbank", entries: [eintrag], absicht: NOCHMAL.test(entwurf.nachricht) });
          return [...zeilen, vorschlagText(e)].join("\n");
        }
        // Dieser Weg trug lange ohne den Riegel gegen Doppeltes ein. Im Betrieb
        // stand dadurch ein Clear Whey um 20:11 und um 20:12 im Tag.
        const da = (store.getDay(essensTag()).meals || []).flatMap((m) => (m.entries || []).map((x) => ({ eintrag: x, at: m.at || nowTime() })));
        const { verworfen } = ohneDoppelte(da, [eintrag], nowTime());
        if (verworfen.length) return [...zeilen, `${doppeltText(verworfen)} Stand unverändert.`].join("\n");
        store.addMeal(essensTag(), { id: newId(), text, at: nowTime(), source: "datenbank", entries: [eintrag], feeling: null });
        changed();
        const n = dayNumbers();
        zeilen.push(`Eingetragen. ${restText(n.rest)}`);
      }

      return zeilen.join("\n");
    },

    /**
     * Nimmt den letzten Eintrag zurück.
     *
     * Der Grund ist der Tag mit den 5172 Kalorien. Der Riegel gegen doppelte
     * Posten verhindert die Wiederholung, aber wenn doch einmal etwas Falsches
     * drinsteht, musste der Nutzer bisher ins Menue, in die Ernährungsansicht
     * und den Eintrag dort suchen. Wer den Fehler im Gespräch bemerkt, will ihn
     * im Gespräch loswerden.
     *
     * Zurückgenommen wird immer nur ein Eintrag und immer der jüngste, der
     * passt. Ein Werkzeug, das auf einen Satz hin mehrere Einträge entfernt,
     * macht denselben Schaden wie das doppelte Erfassen, nur in die andere
     * Richtung. Was weg ist, steht in der Antwort mit seinen Zahlen, damit es
     * sich in einem Satz wieder eintragen lässt.
     */
    async eintragZuruecknehmen({ art, suche, tag, letzter = false, ml } = {}) {
      // "Lösch das wieder" meint genau das zuletzt Eingetragene, auch wenn es
      // für gestern war oder früher am Tag liegt.
      const gemeint = letzter && art === "mahlzeit" ? letzteEingetragene() : null;
      const day = gemeint?.tag || (letzter && art === "training" ? zuletztTrainiert?.tag : null) || tagAufloesen(tag, todayIso(), istNacht()) || todayIso();
      // "Für heute", "Für gestern" oder "Am Montag, 23. November".
      const fuer = (() => { const w = tagWort(day, todayIso()); return /^(heute|gestern|vorgestern)$/.test(w) ? `Für ${w}` : `Am ${w}`; })();
      const gesucht = String(suche || "").toLowerCase().trim();

      if (art === "wasser") {
        const data = store.getDay(day);
        if (!data.waterMl) return "Für heute steht kein Wasser drin.";
        // Einzelne Schlucke werden nicht gespeichert, nur die Summe. Ein
        // Rückgängig ohne Einzelposten kann deshalb nur auf null setzen, und
        // das gehört gesagt statt geraten.
        if (ml > 0) {
          data.waterMl = Math.max(0, data.waterMl - ml);
          store.setDay(day, data);
          changed();
          return `Wasser zurückgenommen: ${ml} ml. Heute ${data.waterMl} ml.`;
        }
        data.waterMl = 0;
        store.setDay(day, data);
        changed();
        return "Wasser für heute auf null gesetzt. Die App speichert nur die Summe, "
          + "einzelne Gläser lassen sich nicht einzeln zurücknehmen. Sag mir die richtige Menge, dann trage ich sie ein.";
      }

      if (art === "training") {
        const data = store.getDay(day);
        const trainings = data.trainings || [];
        // "Lösch den Lauf" nimmt nie ein Krafttraining, wenn beides da steht.
        const ausdauer = /schwimm|lauf|jogg|wander|\brad|ruder/.test(foldUmlauts(gesucht)) ? trainings.filter((x) => x.type !== "strength") : trainings;
        const weg = trainings.find((x) => letzter && x.id === zuletztTrainiert?.id) || ausdauer[ausdauer.length - 1];
        if (!weg) return `${fuer} steht kein Training drin.`;
        data.trainings = trainings.filter((x) => x !== weg);
        store.setDay(day, data);
        changed();
        return `Zurückgenommen${day === todayIso() ? "" : ` für ${tagWort(day, todayIso())}`}: ${weg.name || TYP_LABEL[weg.type] || weg.type}, ${weg.minutes} Minuten.`;
      }

      if (art === "aufgabe") {
        // Nie die letzte auf Verdacht: ohne Namen wird gefragt, und "alle"
        // löscht keine Aufgabe, weil ein Satz sonst die ganze Liste leert.
        if (gesucht === "*alle") return "Alle Aufgaben lösche ich nicht auf einen Satz. Nenn mir die eine, die weg soll.";
        if (!gesucht) return "Welche Aufgabe soll weg? Nenn mir den Namen.";
        const offen = store.getAufgaben().filter((x) => !x.erledigt);
        const treffer = aufgabeFinden(gesucht)
          || offen.find((x) => x.text.toLowerCase().includes(gesucht));
        if (!treffer) return "Die Aufgabe finde ich nicht. Sag mir den Wortlaut.";
        store.setAufgaben(store.getAufgaben().filter((x) => x.id !== treffer.id));
        changed();
        return `Gelöscht: ${treffer.text}.`;
      }

      // Ein offener Vorschlag wird verworfen, im Tag steht er ja noch nicht.
      const eo = !tag && (letzter || !gesucht ? offenerEntwurf() : entwurfMit(gesucht));
      if (eo) {
        const rest = letzter || !gesucht ? [] : eo.entries.filter((x) => !trifftPosten(x.name, gesucht));
        const weg = eo.entries.filter((x) => !rest.includes(x)).map((x) => `${x.quantity} ${x.name}`).join(", ");
        if (rest.length) { entwurfAendern(eo.id, { entries: rest, korrigiert: true }); entwurf.beruehrt(eo.id); }
        else entwurfVerwerfen(eo.id);
        return `Raus aus dem Vorschlag: ${weg}. Eingetragen ist noch nichts.`;
      }
      const data = store.getDay(day);
      const meals = data.meals || [];
      // "Lösch das Frühstück": die jüngste Mahlzeit dieser Tageszeit, über
      // dieselbe Uhrzeitregel wie überall sonst.
      const tageszeit = { fruehstueck: "fruehstueck", "frühstück": "fruehstueck", mittagessen: "mittagessen", abendessen: "abendessen", snack: "snack" }[gesucht];
      const treffer = gemeint
        ? meals.find((m) => m.id === gemeint.id)
        : tageszeit
        ? [...meals].reverse().find((m) => artVon(m) === tageszeit)
        : gesucht
          ? [...meals].reverse().find((m) => (m.entries || []).some((e) => trifftPosten(e.name, gesucht)))
          : meals.filter((m) => !m.taeglich).at(-1) ?? meals.at(-1);
      if (!treffer) {
        return gesucht
          ? (gesucht.split(/\s+/).length > 3 ? `Dazu finde ich ${tagWort(day, todayIso())} keinen passenden Eintrag.` : `Dazu finde ich ${tagWort(day, todayIso())} keinen Eintrag mit ${anzeigeName(suche)}.`)
          : `${fuer} steht noch keine Mahlzeit drin.`;
      }
      const posten = (treffer.entries || []).map((e) => `${e.quantity} ${e.name}`).join(", ");
      const kcal = Math.round((treffer.entries || []).reduce((sum, e) => sum + e.kcal, 0));
      store.removeMeal(day, treffer.id);
      changed();
      const n = dayNumbers(day);
      return `Raus: ${posten}, zusammen ${kcal} kcal. ${restText(n.rest)}`;
    },

    /**
     * Korrigiert die Menge eines schon eingetragenen Postens.
     *
     * Der Anlass ist ein echter Abend. Statt eines Rippchens stand eine ganze
     * Tafel Milka im Tag, das Fett lag bei 167 Gramm gegen ein Ziel von 69.
     * Der Coach hat den Fehler erkannt, richtig benannt und dann geschrieben,
     * er koenne ihn nicht rueckgaengig machen. Das ist die schlechteste
     * moegliche Antwort: die falschen Zahlen bleiben stehen, und der Nutzer
     * bekommt eine Erklaerung statt einer Loesung.
     *
     * Loeschen allein reicht dafuer nicht. Wer ein Rippchen gegessen hat, hat
     * nicht nichts gegessen. Erst die Korrektur macht aus dem Erkennen eine
     * Behebung.
     *
     * Gerechnet wird ueber `mengeSetzen`, also ueber das Verhaeltnis der
     * Mengen. Das ist exakt, solange die Naehrwerte linear zur Menge stehen,
     * und das tun sie. Die Zahlen kommen damit aus dem Rechenkern und nicht
     * aus dem Modell, genau wie beim Erfassen.
     */
    async mahlzeitKorrigieren({ posten, neueMenge, mengeText, tag, id, stueck: alsStueck = false } = {}) {
      const day = tag ? eintragsTag(tag) : essensTag();
      if (!day) return NICHT_KUENFTIG;
      const gesucht = String(posten || "").toLowerCase().trim();
      const eo = !tag && !id ? entwurfMit(gesucht) : id ? entwuerfeImGespraech().find((x) => x.id === id) : null;
      const data = store.getDay(day);
      const meals = eo ? [eo] : data.meals || [];

      // "Das Hähnchen waren nur 150 g" meint die Hähnchenbrust in der Liste. Der
      // Name aus der Tabelle verbindet beide.
      const gemeint = new Set(gesucht ? parseMealOffline(gesucht).entries.map((e) => e.name) : []);

      // Von hinten, weil der jüngste Eintrag fast immer der gemeinte ist.
      let treffer = null;
      for (let i = meals.length - 1; i >= 0 && !treffer; i--) {
        if (id && meals[i].id !== id) continue;
        const eintraege = meals[i].entries || [];
        for (let j = eintraege.length - 1; j >= 0 && !treffer; j--) {
          if (!gesucht || trifftPosten(eintraege[j].name, gesucht) || gemeint.has(eintraege[j].name)) {
            treffer = { meal: meals[i], index: j, eintrag: eintraege[j] };
          }
        }
      }
      if (!treffer) {
        return gesucht
          ? (gesucht.split(/\s+/).length > 3 ? "Dazu finde ich heute keinen passenden Eintrag." : `Dazu finde ich heute keinen Eintrag mit ${anzeigeName(posten)}.`)
          : "Für heute steht noch keine Mahlzeit drin, die ich ändern könnte.";
      }

      const zahl = Number(String(neueMenge ?? "").replace(",", "."));
      if (!skalierbar(treffer.eintrag)) {
        return `${treffer.eintrag.name} steht als "${treffer.eintrag.quantity}" da. `
          + "Ohne Zahl in der Menge kann ich nichts umrechnen. Nimm den Eintrag raus und sag mir die Menge neu.";
      }
      if (!(zahl > 0)) {
        return `Für ${treffer.eintrag.name} brauche ich die richtige Menge als Zahl.`;
      }

      const alt = treffer.eintrag;
      // Nennt der Nutzer eine andere Einheit als am Posten steht, rechnet die
      // App über Gramm um. Im Live-Test stand Honig als "15 g" da, der Nutzer
      // sagte "ein Teelöffel", das Modell schickte 1, und daraus wurde 1 g.
      const altG = extractGrams(alt.quantity);
      let neuG = mengeText ? extractGrams(mengeText) : null;
      // "Zwei Handvoll" und "drei Tassen" kennt die Tabelle je Lebensmittel.
      // Ohne sie wurden aus 30 g Mandeln 2 g oder 160.
      if (/\d\s*(handvoll|haende voll|hand voll|tassen?|becher|teller|schuesseln?|schalen?|dosen?|riegel|flaschen?|packungen?|kugeln?|glas|glaeser|el|tl|essloeffel|teeloeffel)\s*$/i.test(mengeText || "")) {
        const eintraege = treffer.meal.entries || [];
        // Bei "Kaffee mit Milch" sagt "drei Tassen" nicht, was gemeint ist.
        if (!gesucht && eintraege.length > 1) return `${NICHT_GESPEICHERT} Was davon meinst du: ${eintraege.map((e) => e.name).join(" oder ")}? Sag zum Beispiel: ${eintraege[0].name} ${zahl} ${/tasse/.test(mengeText) ? "Tassen" : "Portionen"}.`;
        const mass = parseMealOffline(`${mengeText.replace(/^0?[,.]5\b/, "0,5")} ${alt.name}`).entries.find((e) => e.name === alt.name);
        const g = mass ? extractGrams(mass.quantity) : null;
        if (!g) return `${NICHT_GESPEICHERT} Wie viel Gramm waren das bei ${alt.name}?`;
        neuG = { ...g, explizit: true };
        mengeText = mass.quantity;
      }
      // "Es waren 3 Eier" bei einem Posten in Gramm: drei Stück, nicht drei
      // Gramm. Das Gewicht je Stück kennt die Tabelle.
      if (!neuG?.explizit && zahl <= 20 && altG?.explizit && (alsStueck || /\d\s*(stück|ei|eier|scheiben?|portion(en)?)\b/i.test(mengeText || ""))) {
        const stueck = parseMealOffline(`${zahl} ${alt.name}`).entries[0];
        const g = stueck ? extractGrams(stueck.quantity) : null;
        if (g) neuG = { ...g, explizit: true };
        mengeText = g ? stueck.quantity : mengeText;
      }
      const neu = neuG?.explizit && altG?.explizit && altG.grams > 0
        ? mitFaktor(alt, neuG.grams / altG.grams, mengeText)
        : mengeSetzen(alt, zahl);
      const eintraege = [...(treffer.meal.entries || [])];
      eintraege[treffer.index] = neu;
      // `korrigiert` sagt dem Coach, dass das keine Schätzung mehr ist. Eine
      // korrigierte Mahlzeit soll er nicht nochmal in Frage stellen.
      if (eo) {
        entwurfAendern(eo.id, { entries: eintraege, korrigiert: true });
        entwurf?.beruehrt(eo.id);
        return `Korrigiert: ${alt.name} von ${alt.quantity} auf ${neu.quantity}, ${Math.round(alt.kcal)} kcal werden ${Math.round(neu.kcal)}. Eingetragen ist es noch nicht.`;
      }
      store.updateMeal(day, treffer.meal.id, { entries: eintraege, korrigiert: true });
      changed();

      const n = dayNumbers(day);
      return `Korrigiert: ${alt.name} von ${alt.quantity} auf ${neu.quantity}, `
        + `${Math.round(alt.kcal)} kcal werden ${Math.round(neu.kcal)}. ${restText(n.rest)}`;
    },

    /** "Das Mittagessen von gestern nochmal": dieselben Posten als Vorschlag für heute. */
    async mahlzeitWiederholen({ art, tag } = {}) {
      const von = tag ? eintragsTag(tag) : essensTag();
      const meals = von ? store.getDay(von).meals.filter((m) => m.entries?.length) : [];
      const m = art ? meals.filter((x) => (x.art ?? artZurUhrzeit(x.at)) === art).at(-1) : meals.at(-1);
      if (!m) return `${NICHT_GESPEICHERT} ${art ? `Ein ${ART_WORT[art]}` : "Eine Mahlzeit"} finde ich ${tagWort(von || todayIso(), todayIso())} nicht.`;
      const { day, at } = nachtragZeit(undefined, undefined);
      const entries = m.entries.map((e) => ({ ...e }));
      if (entwurf) return vorschlagText(entwurf.vorlegen({ tag: day, at, satz: art ? ART_WORT[art] : "", text: m.text, source: m.source, entries, absicht: true }));
      store.addMeal(day, { id: newId(), text: m.text, at, ...(art ? { art } : {}), source: m.source, entries, feeling: null });
      changed();
      return `Eingetragen: ${entries.map((e) => `${e.quantity} ${e.name} (${Math.round(e.kcal)} kcal)`).join(", ")}. ${restText(dayNumbers(day).rest)}`;
    },

    async wasserEintragen(ml, { tag } = {}) {
      const day = eintragsTag(tag);
      if (!day) return NICHT_KUENFTIG;
      store.addWater(day, ml);
      zuletztGetrunken = day;
      changed();
      const n = dayNumbers(day);
      return `${ml} ml eingetragen${day === todayIso() ? "" : ` für ${tagWort(day, todayIso())}`}. ${gross(tagWort(day, todayIso()))} ${n.totals.waterMl} von ${n.targets.waterMl} ml.`;
    },

    /**
     * Ändert, was gerade eingetragen wurde: der Tag, die Uhrzeit, die Dauer,
     * die Menge oder das Lebensmittel. Für "das war gestern" und "es waren 3".
     */
    async letztenEintragAendern({ art, tag, uhrzeit, minuten, ml, altMl, menge, mengeText, statt, durch } = {}) {
      const ziel = tag ? eintragsTag(tag) : undefined;
      if (ziel === null) return NICHT_KUENFTIG;
      const FEHLT = `${NICHT_GESPEICHERT} Den Eintrag finde ich nicht mehr.`;

      if (art === "wasser") {
        const von = zuletztGetrunken || todayIso();
        const data = store.getDay(von);
        if (!altMl || data.waterMl < altMl) return FEHLT;
        const neu = ml ?? altMl;
        const auf = ziel || von;
        data.waterMl -= altMl;
        store.setDay(von, data);
        store.addWater(auf, neu);
        zuletztGetrunken = auf;
        changed();
        return `Korrigiert: ${neu} ml Wasser für ${tagWort(auf, todayIso())}, zusammen ${store.getDay(auf).waterMl} ml.`;
      }

      if (art === "training") {
        const von = zuletztTrainiert?.tag || todayIso();
        const data = store.getDay(von);
        const t = (data.trainings || []).find((x) => x.id === zuletztTrainiert?.id) || (data.trainings || []).at(-1);
        if (!t) return FEHLT;
        const auf = ziel || von;
        if (minuten >= 5 && minuten <= 480) {
          t.minutes = minuten;
          // Der geschätzte Verbrauch hängt an der Dauer. Ein gemessener bleibt.
          if (t.kcalGeschaetzt) Object.assign(t, geschaetzterVerbrauch(t.type, minuten, t.note));
        }
        data.trainings = data.trainings.filter((x) => x !== t);
        store.setDay(von, data);
        store.addTraining(auf, t);
        zuletztTrainiert = { tag: auf, id: t.id, um: Date.now() };
        changed();
        return `Korrigiert: ${TYP_LABEL[t.type] || t.type}, ${t.minutes} Minuten, ${tagWort(auf, todayIso())}.`;
      }

      if (art === "gewicht") {
        const kg = store.getDay(todayIso()).weightKg;
        if (!ziel || !kg) return FEHLT;
        const data = store.getDay(todayIso());
        data.weightKg = null;
        store.setDay(todayIso(), data);
        store.setWeight(ziel, kg);
        changed();
        return `Korrigiert: ${String(kg).replace(".", ",")} kg, ${tagWort(ziel, todayIso())}.`;
      }

      const eo = offenerEntwurf();
      const gemeint = eo ? { tag: eo.tag, id: eo.id } : letzteEingetragene();
      const speichern = (patch) => {
        if (eo) { entwurfAendern(eo.id, patch); entwurf.beruehrt(eo.id); } else store.updateMeal(gemeint.tag, gemeint.id, patch);
        changed();
      };
      const m = eo ?? (gemeint && store.getDay(gemeint.tag).meals.find((x) => x.id === gemeint.id));
      if (!m) return FEHLT;
      if (menge) return this.mahlzeitKorrigieren({ neueMenge: menge, mengeText, tag: gemeint.tag, id: m.id, stueck: !mengeText });
      if (statt && durch === "") {
        const name = parseMealOffline(`100 g ${statt}`).entries[0]?.name;
        const weg = m.entries.find((e) => e.name === name || trifftPosten(e.name, statt));
        if (!weg || m.entries.length < 2) return `${NICHT_GESPEICHERT} ${gross(statt)} steht nicht als eigener Posten in der letzten Mahlzeit.`;
        speichern({ entries: m.entries.filter((e) => e !== weg), korrigiert: true });
        return `Korrigiert: ${weg.name} ist raus, minus ${Math.round(weg.kcal)} kcal.`;
      }
      if (durch) {
        const alt = m.entries.find((e) => trifftPosten(e.name, statt)) || (m.entries.length === 1 ? m.entries[0] : null);
        const g = alt ? extractGrams(alt.quantity) : null;
        // Nennt er eine Menge dazu, gilt sie. Sonst bleibt die alte.
        const neu = parseMealOffline(/\d/.test(durch) || !g ? durch : `${Math.round(g.grams)} g ${durch}`).entries[0];
        if (!alt || !neu) return `${NICHT_GESPEICHERT} ${neu ? `${gross(statt)} steht nicht in der letzten Mahlzeit.` : `${gross(durch)} kenne ich nicht. Sag mir Kalorien und Protein je 100 Gramm.`}`;
        speichern({ entries: m.entries.map((e) => (e === alt ? neu : e)), korrigiert: true });
        return `Getauscht: ${neu.quantity} ${neu.name} statt ${alt.name}, ${Math.round(alt.kcal)} kcal werden ${Math.round(neu.kcal)}.`;
      }
      const heute = essensTag();
      const auf = ziel || gemeint.tag;
      if (tageZurueck(auf, heute) > 2) return `${NICHT_GESPEICHERT} Essen verschiebe ich höchstens bis vorgestern.`;
      const zeit = nachtragZeit(auf, uhrzeit || m.at);
      if (eo) {
        speichern({ tag: zeit.day, at: zeit.at, ...(uhrzeit ? { art: artZurUhrzeit(zeit.at) ?? eo.art } : {}) });
        return `Vorschlag geändert, jetzt ${tagWort(zeit.day, todayIso())} um ${zeit.at} Uhr. Eingetragen ist es noch nicht.`;
      }
      store.removeMeal(gemeint.tag, m.id);
      // Eine neue Uhrzeit nimmt die alte Zuordnung mit: "das war um 8" ist kein Abendessen mehr.
      store.addMeal(zeit.day, { ...m, at: zeit.at, ...(uhrzeit && m.art !== "snack" ? { art: undefined } : {}) });
      const daten = store.getDay(zeit.day);
      daten.meals.sort((a, b) => String(a.at).localeCompare(String(b.at)));
      store.setDay(zeit.day, daten);
      zuletztGegessen = { tag: zeit.day, id: m.id };
      changed();
      const kcal = Math.round(m.entries.reduce((x, e) => x + e.kcal, 0));
      return `Verschoben: ${m.entries.map((e) => `${e.quantity} ${e.name}`).join(", ")}, ${kcal} kcal, jetzt ${tagWort(zeit.day, todayIso())} um ${zeit.at} Uhr.`;
    },

    /** Legt eine offene Aufgabe auf einen anderen Tag. Aufgaben aus Todoist bleiben dort, siehe `aufgabeVerschieben`. */
    async aufgabeVerschieben({ text, tag } = {}) {
      const a = aufgabeFinden(text || "");
      if (!a) return "Die Aufgabe finde ich nicht. Sag mir den Wortlaut.";
      const ziel = tagAufloesen(tag, todayIso(), istNacht());
      if (!ziel || ziel < todayIso()) return `${NICHT_GESPEICHERT} Auf welchen Tag soll sie?`;
      const neu = aufgabeVerschieben(a.id, ziel);
      if (!neu) return `${NICHT_GESPEICHERT} „${a.text}“ steht in Todoist. Verschieb sie dort.`;
      changed();
      return `Verschoben: ${neu.text}, jetzt ${tagWort(ziel, todayIso())}.`;
    },

    async tagesstandAbrufen() {
      return daySummaryText(dayNumbers());
    },

    async mahlzeitVorschlagen(wunsch, { genau = false } = {}) {
      // Erst die eigenen Rezepte: deren Zahlen kommen aus dem Rechenkern und
      // halten Allergien und Ausschlüsse aus dem Fragebogen sicher ein. Der
      // freie Vorschlag aus dem Vorrat kommt nur, wenn kein Rezept passt.
      const art = istMahlzeitArt(wunsch) ? { art: wunsch } : {};
      const rezepte = rezeptVorschlaege(art);
      if (rezepte.empfehlungen.length) return rezeptVorschlagText({ ...art, genau });
      const n = dayNumbers();
      const suggestion = await coach.suggestMeal({
        fridge: store.getFridge(),
        targets: n.targets,
        consumed: n.data.meals.flatMap((m) => m.entries),
        waterMl: n.totals.waterMl,
      });
      const zutaten = suggestion.ingredients.map((i) => `${i.quantity} ${i.name}`).join(", ");
      return [
        suggestion.title,
        suggestion.reason,
        zutaten ? `Zutaten: ${zutaten}.` : "",
        suggestion.steps.join(" "),
        `Restbudget ${n.rest.kcal} kcal und ${n.rest.proteinG} g Protein.`,
        wunsch ? `Wunsch war: ${wunsch}.` : "",
      ].filter(Boolean).join(" ");
    },

    /**
     * Den Rest des Tages planen.
     *
     * Erst rechnen, dann fragen. Die Aufteilung kommt aus dem Rechenkern und
     * steht fest, bevor das Modell etwas sieht. Das Modell füllt sie mit
     * Lebensmitteln, es entscheidet nicht über die Zahlen. Sonst kämen drei
     * Vorschläge zurück, die einzeln plausibel sind und zusammen 600 Kalorien
     * über dem Ziel liegen.
     */
    async tagZuEndePlanen({ mahlzeiten, genau = false } = {}) {
      const n = dayNumbers();
      const stunde = new Date().getHours();

      const arten = mahlzeiten && mahlzeiten.length
        ? mahlzeiten
        : offeneMahlzeiten(stunde, gegesseneArten(n.data.meals));

      if (arten.length === 0) {
        return "Für heute ist keine Mahlzeit mehr eingeplant. "
          + `Offen wären noch ${n.rest.kcal} kcal und ${Math.max(0, n.rest.proteinG)} g Protein. `
          + "Sag mir, was du noch essen willst, dann rechne ich es dir auf.";
      }

      const v = verteileRest(
        { kcal: n.rest.kcal, proteinG: n.rest.proteinG, fatG: n.rest.fatG, carbsG: n.rest.carbsG },
        arten,
      );
      if (v.anteile.length === 0) return v.hinweise.join(" ");

      // Je Mahlzeit ein Rezept gegen das eigene Teilbudget. Vorher dachte sich
      // das Modell etwas aus, und heraus kam eine Reispfanne mit Banane.
      const teile = [restText(n.rest)];
      for (const g of essensVorschlaege(arten)) {
        const e = g.empfehlungen[0];
        teile.push(`- ${g.name}, ${g.ziel.kcal} kcal: ${e ? (genau ? empfehlungText(e) : `${e.rezept.name}, ${e.rezept.minuten} Min.`) : "kein passendes Rezept"}`);
      }
      if (genau) teile.push(...v.hinweise);

      return teile.join("\n");
    },

    async checkinSpeichern({ energie, schlaf, stimmung, notiz, herausforderung }) {
      const day = todayIso();
      // "Voll Muskelkater in den Beinen" färbt auch die Karte unter Erholung.
      const partien = katerAusSatz(notiz);
      const offen = partien.filter((id) => katerTage(store.getSettings(), day)[id] === undefined);
      if (offen.length) store.setSettings(katerUmschalten(store.getSettings(), offen, day));
      const hour = new Date().getHours();
      store.addCheckin(day, {
        kind: hour < 12 ? "morning" : hour >= 19 ? "evening" : "adhoc",
        at: nowTime(),
        note: notiz,
        energy: energie ?? null,
        sleepQuality: schlaf ?? null,
        mood: stimmung ?? null,
      });

      // Die Herausforderung wird getrennt abgelegt. Sonst fragt die App am
      // Nachmittag noch einmal danach, obwohl sie die Antwort schon hat.
      const heraus = String(herausforderung || "").trim();
      if (heraus.length >= 3) {
        store.addCheckin(day, {
          kind: "herausforderung",
          at: nowTime(),
          note: heraus,
          energy: null, sleepQuality: null, mood: null,
        });
        brain.add({
          text: `Herausforderung am ${day}: ${heraus}`,
          art: "ereignis", wichtigkeit: 3, schlagworte: ["herausforderung"], quelle: "coach",
        });
      }

      changed();
      return heraus
        ? "Check-in gespeichert. Die Herausforderung habe ich mir gemerkt. Geh jetzt darauf ein und nenn genau eine Sache, die hilft."
        : "Check-in gespeichert.";
    },

    async merken({ text, art, wichtigkeit, schlagworte }) {
      const result = brain.add({ text, art, wichtigkeit, schlagworte, quelle: "coach" });
      changed();
      if (result.action === "verworfen") return "Zu wenig Inhalt, nicht gespeichert.";
      return result.action === "aktualisiert"
        ? "Wusste ich schon, ich habe die Notiz aufgefrischt."
        : "Habe ich mir gemerkt.";
    },

    async gedaechtnisDurchsuchen(frage) {
      const hits = brain.search(frage, 6);
      // "Was weisst du über mich" teilt mit keiner Notiz ein Wort und fand im
      // Live-Test nichts, obwohl fünf Notizen dastanden. Bei einer Frage nach
      // der Person kommen die wichtigsten Notizen, nicht die passendsten.
      if (hits.length === 0 && /\b(mich|mir|ueber mich|über mich)\b/i.test(String(frage))) {
        const alle = [...store.getMemories()].sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0)).slice(0, 8);
        if (alle.length === 0) return "Über dich habe ich noch nichts notiert.";
        return alle.map((m) => `- ${m.text} (${String(m.at).slice(0, 10)})`).join("\n");
      }
      if (hits.length === 0) return "Dazu habe ich nichts notiert.";
      return hits.map((h) => `- ${h.entry.text} (${h.entry.at.slice(0, 10)})`).join("\n");
    },

    async aufgabeAnlegen({ text, minuten, faellig, wichtigkeit } = {}) {
      // Kommen Werte vom Modell, gelten sie. Fehlen sie, wird eingestuft,
      // statt still auf normal und dreissig Minuten zu fallen.
      // Was das Modell mitgibt, gilt auch dann, wenn ein anderer Wert fehlt:
      // vorher fiel eine Frist ohne Wichtigkeit still weg, und "Rechnung bis
      // morgen" stand im Briefing für morgen nicht da.
      let a = Number.isFinite(Number(wichtigkeit)) && Number.isFinite(Number(minuten))
        ? aufgabeAnlegen({ text, minuten, faellig, wichtigkeit, warum: "vom Coach gesetzt", quelle: "coach" })
        : (await aufgabeAnlegenEingestuft(text, "coach", { nachTodoist: false }))?.aufgabe;
      if (a) {
        const gesetzt = {
          ...(faellig && /^\d{4}-\d{2}-\d{2}$/.test(String(faellig)) ? { faellig } : {}),
          ...(Number.isFinite(Number(minuten)) && Number(minuten) > 0 ? { minuten: Math.max(5, Math.min(480, Number(minuten))) } : {}),
          ...(Number.isFinite(Number(wichtigkeit)) ? { wichtigkeit: Math.max(1, Math.min(3, Number(wichtigkeit))) } : {}),
        };
        if (Object.keys(gesetzt).length) {
          store.setAufgaben(store.getAufgaben().map((x) => (x.id === a.id ? { ...x, ...gesetzt } : x)));
          a = { ...a, ...gesetzt };
        }
      }
      if (!a) return "Das war zu kurz für eine Aufgabe.";
      // Erst mit allen Werten vom Modell nach Todoist, damit die Frist mitgeht.
      const t = await aufgabeNachTodoist(a);
      a = t.aufgabe;
      changed();
      return `${t.fehler ? `${t.fehler} ` : ""}Steht ${t.todoist ? "in Todoist" : "auf der Liste"}: ${a.text}, ${a.minuten} Minuten, ` +
        `${["nebensächlich", "normal", "wichtig"][a.wichtigkeit - 1]}` +
        `${a.faellig ? `, fällig ${a.faellig === todayIso() ? "heute" : a.faellig === tagPlusIso(todayIso(), 1) ? "morgen" : datumKurz(a.faellig)}` : ""}.`;
    },

    async aufgabeAbhaken({ text } = {}) {
      const a = aufgabeFinden(text || "");
      if (!a) return "Die Aufgabe finde ich nicht. Sag mir den Wortlaut.";
      const ergebnis = await aufgabeErledigen(a.id);
      if (ergebnis.ok) changed();
      return ergebnis.text;
    },

    async kalenderTermin(auftrag = {}) {
      // Dynamisch, denn kalender-schreiben.js zieht kalender-sync.js, und das
      // importiert diese Datei. Ein Kreis beim Laden lässt eine Seite leer.
      const { kalenderTermin, kalenderAenderungen } = await import("./kalender-schreiben.js");
      let a = { ...auftrag };
      // Ein Termin, um den der Nutzer bittet, und alles, was kein Training
      // ist, geht über denselben Weg wie ohne KI. Hier galt für den Zahnarzt
      // die Dauer des Krafttrainings, ohne iPhone Kalender ging gar nichts.
      const { terminAusfuehren, terminSuchen } = await import("./termin-sprache.js");
      const istTraining = (s) => /training|trainieren|gym|krafttraining|einheit|push|pull|beine|ganzk/i.test(String(s || ""));
      if (a.aktion === "eintragen" && a.erbeten === true && a.titel && !a.aufgabeId && !istTraining(a.titel) && a.uhrzeit) {
        const text = await terminAusfuehren({ aktion: "eintragen", titel: a.titel, tag: a.tag || todayIso(), uhrzeit: a.uhrzeit.padStart(5, "0"), minuten: a.minuten || 60, dauerGenannt: Boolean(a.minuten) });
        changed();
        return text;
      }
      if (["verschieben", "loeschen"].includes(a.aktion) && a.suche && !istTraining(a.suche) && (a.aktion === "loeschen" ? a.bestaetigt === true || a.erbeten === true : a.zielTag || a.zielUhrzeit) && terminSuchen(a).treffer.length) {
        const text = await terminAusfuehren(a);
        if (text) { changed(); return text; }
      }
      // Eine Aufgabe aus Todoist darf daevo von sich aus in den Kalender legen,
      // aber nur eine dringende: heute fällig oder überfällig und wichtig. Der
      // Titel ist die Aufgabe selbst, nie eine Liste. Höchstens drei am Tag,
      // sonst ist der Kalender wieder voll mit dem, was ohnehin unter Dein Tag
      // steht.
      if (a.aufgabeId && a.aktion === "eintragen") {
        const heute = todayIso();
        const auf = alleAufgaben().find((x) => x.id === a.aufgabeId || x.id === `todoist:${a.aufgabeId}`);
        if (!auf || auf.erledigt) return `${NICHT_GESPEICHERT} Diese Aufgabe finde ich nicht.`;
        const dringend = auf.quelle === "todoist" && auf.faellig && auf.faellig <= heute && (auf.wichtigkeit ?? 2) >= 3;
        if (!dringend && a.erbeten !== true) {
          return `${NICHT_GESPEICHERT} „${auf.text}“ ist nicht dringend genug, um sie von mir aus in den Kalender zu legen. Sie steht unter Dein Tag.`;
        }
        const schon = kalenderAenderungen().filter((k) => k.art === "angelegt" && k.aufgabeId && String(k.am || "").slice(0, 10) === heute);
        if (schon.some((k) => k.aufgabeId === auf.id)) return `${NICHT_GESPEICHERT} „${auf.text}“ steht heute schon im Kalender.`;
        if (schon.length >= 3 && a.erbeten !== true) return `${NICHT_GESPEICHERT} Heute stehen schon drei Aufgaben von mir im Kalender. Mehr trage ich nicht von mir aus ein.`;
        a = { ...a, aufgabe: true, aufgabeId: auf.id, titel: auf.text, minuten: a.minuten ?? auf.minuten, tag: a.tag ?? heute };
      }
      const text = await kalenderTermin(a);
      changed();
      return text;
    },
    /** Abhaken, streichen, einstufen. Strenger als `aufgabeFinden`: jedes genannte Wort muss passen. */
    async aufgabeSprache({ aktion, suche, wichtigkeit, tag } = {}) {
      if (aktion === "restverschieben") {
        const r = feiertagVerschieben();
        if (!r) return null;
        changed();
        return [`${r.zahl} ${r.zahl === 1 ? "Aufgabe" : "Aufgaben"} verschoben, heute bleibt nur das Nötigste.`, ...r.zeilen].join("\n");
      }
      if (aktion === "alleverschieben") {
        const eigene = alleAufgaben().filter((a) => !a.erledigt && !todoistIdVon(a.id) && !(a.ab && a.ab > todayIso()));
        if (!eigene.length) return "Es ist keine Aufgabe offen, die ich verschieben könnte.";
        for (const a of eigene) aufgabeVerschieben(a.id, tag);
        changed();
        return `Verschoben auf ${tagWort(tag, todayIso())}: ${eigene.map((a) => a.text).join(", ")}.`;
      }
      const worte = foldUm(suche).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !FUELLWOERTER.has(w));
      if (!worte.length) return null;
      const passt = alleAufgaben().filter((a) => !a.erledigt && worte.every((w) => foldUm(a.text).includes(w)));
      if (!passt.length) return null;
      if (passt.length > 1) return `Welche meinst du? ${passt.slice(0, 4).map((a) => `„${a.text}“`).join(", ")}. Geändert habe ich noch nichts.`;
      const a = passt[0];
      if (aktion === "abhaken") {
        const r = await aufgabeErledigen(a.id);
        if (r.ok) changed();
        return r.text;
      }
      if (todoistIdVon(a.id)) return `„${a.text}“ liegt in Todoist, das änderst du dort. Hier habe ich nichts geändert.`;
      if (aktion === "verschieben") {
        const neu = aufgabeVerschieben(a.id, tag);
        changed();
        return `Verschoben: ${neu.text}, jetzt ${tagWort(tag, todayIso())}.`;
      }
      if (aktion === "loeschen") store.setAufgaben(store.getAufgaben().filter((x) => x.id !== a.id));
      else store.setAufgaben(store.getAufgaben().map((x) => (x.id === a.id ? { ...x, wichtigkeit, warum: "von dir gesetzt" } : x)));
      changed();
      return aktion === "loeschen" ? `Gelöscht: ${a.text}.` : `Eingestuft: ${a.text} ist jetzt ${["nebensächlich", "normal", "wichtig"][wichtigkeit - 1]}.`;
    },

    /** Zahlen und Abend für die Wissensantworten, mit dem Kalender abgeglichen. */
    wissenKontext() {
      const profil = store.getProfile();
      if (!profil) return {};
      const heute = todayIso();
      const n = dayNumbers();
      const abend = abendroutineFuer(heute, tagPlusIso(heute, 1), Date.now());
      const spaet = spaeterTerminFuer(profil, heute, store.getKalender().termine || []);
      const t = (store.getKalender().termine || []).filter((x) => !x.ganztags && new Date(x.von).toDateString() === new Date().toDateString())
        .sort((x, y) => x.von - y.von).find((x) => /training|gym|volleyball|workout|push|pull|beine/i.test(x.titel || "") && !/kund|probe|athletik/i.test(x.titel || ""));
      const uhr = (ms) => new Date(ms).toTimeString().slice(0, 5);
      const s = t ? null : (profil.sessions || []).find((x) => Number(x.weekday) === new Date().getDay() && /^\d{2}:\d{2}$/.test(x.startsAt || ""));
      const plus = (u, m) => { const g = Number(u.slice(0, 2)) * 60 + Number(u.slice(3)) + m; return `${String(Math.floor(g / 60) % 24).padStart(2, "0")}:${String(g % 60).padStart(2, "0")}`; };
      return {
        gewichtKg: profil.weightKg, ziel: profil.goal, kcal: n.targets.kcal, proteinG: n.targets.proteinG, fettG: n.targets.fatG,
        kohlenhydrateG: n.targets.carbsG, wasserMl: n.targets.waterMl, jetzt: nowTime(),
        ...(abend ? { schlafenszeit: abend.schlafenszeit, wecker: abend.wecker, schlafDauer: abend.dauer, ...(abend.spaeter && spaet ? { spaet: spaet.titel } : {}) } : {}),
        ...(t ? { training: { titel: t.titel, von: uhr(t.von), bis: uhr(t.bis) } } : s ? { training: { titel: "Training", von: s.startsAt, bis: plus(s.startsAt, Number(s.minutes) || 60) } } : {}),
      };
    },

    /** Sätze ins Protokoll, Übungen im Plan ändern, siehe satz-sprache.js. */
    uebungKennen: (name) => uebungKennen(name),
    async trainingSprache(auftrag) {
      const { trainingsSatzAusfuehren } = await import("./satz-sprache.js");
      const text = trainingsSatzAusfuehren(auftrag);
      if (text) changed();
      return text;
    },
    async terminSprache(auftrag) {
      const { terminAusfuehren } = await import("./termin-sprache.js");
      const text = await terminAusfuehren(auftrag);
      if (text) changed();
      return text;
    },
    async erinnerungAnlegen({ text, uhrzeit, bezug, versatz, tage = [], datum } = {}) {
      // "an mein Magnesium" wird "Magnesium". In der Mitteilung stand sonst
      // "Mein Magnesium", und das liest sich wie ein Fehler.
      // "an den Physio Termin" wird "Physio Termin", der Artikel gehört nicht in die Mitteilung.
      const sauber = String(text || "").trim().replace(/^(mein|meine|meinen|meinem|meiner|den|die|das|der|dem)\s+/i, "");
      const eintrag = { id: newId(), text: sauber ? sauber.charAt(0).toUpperCase() + sauber.slice(1) : sauber, tage };
      if (bezug) Object.assign(eintrag, { bezug, versatz: Number(versatz) || 0 });
      else eintrag.uhrzeit = uhrzeit;
      if (datum) Object.assign(eintrag, { datum, tage: [] });
      const fehler = erinnerungFehler(eintrag);
      if (fehler) return fehler;
      const jetzt = { tag: todayIso(), uhrzeit: nowTime() };
      if (erinnerungVorbei(eintrag, jetzt)) return `${eintrag.uhrzeit} ist heute schon vorbei. Für wann soll ich sie stellen?`;
      // Vorbei ist vorbei: einmalige von gestern räumen sich hier selbst weg.
      // Eine wiederkehrende mit demselben Text wird ersetzt und nicht
      // verdoppelt: "Schlaf Supplements eine Stunde vor dem Schlafen" heisst,
      // die alte um 21:54 soll weg, nicht dass beide kommen.
      const gleicherText = (e) => foldUmlauts(String(e.text || "").toLowerCase().replace(/^(mein|meine|meinen|meinem|meiner)\s+/, "").trim());
      const bisher = erinnerungenAufgeraeumt(jetzt);
      const alt = istEinmalig(eintrag) ? null : bisher.find((e) => !istEinmalig(e) && gleicherText(e) === gleicherText(eintrag));
      const liste = bisher.filter((e) => e !== alt);
      const gleicheArt = liste.filter((e) => istEinmalig(e) === istEinmalig(eintrag)).length;
      if (!istEinmalig(eintrag) && gleicheArt >= MAX_EIGENE) {
        return `Du hast schon ${MAX_EIGENE} wiederkehrende Erinnerungen. Lösch eine im Profil unter Benachrichtigungen, dann geht die nächste.`;
      }
      if (istEinmalig(eintrag) && gleicheArt >= MAX_EINMALIG) {
        return `Du hast schon ${MAX_EINMALIG} offene einmalige Erinnerungen. Lösch eine im Profil unter Benachrichtigungen.`;
      }
      let imKalender = "";
      if (istEinmalig(eintrag)) {
        const { erinnerungEintragen } = await import("./kalender-schreiben.js");
        const k = await erinnerungEintragen(eintrag);
        if (k?.eid) {
          eintrag.kalender = { eid: k.eid, von: k.von };
          imKalender = ` Sie steht auch als Termin im Kalender${k.kalender ? ` ${k.kalender}` : ""}.`;
        }
      }
      store.setSettings({ ...store.getSettings(), eigeneErinnerungen: [...liste, eintrag] });
      changed();
      const wann = erinnerungZeile(eintrag, jetzt.tag);
      // Im Browser plant niemand diese Mitteilung ein. Das gehört gesagt,
      // gerade wenn es um ein Medikament geht.
      const hinweis = istNativ()
        ? " Du siehst und löschst sie im Profil unter Benachrichtigungen."
        : " Die Mitteilung kommt nur in der iPhone App, nicht im Browser.";
      const vorher = alt ? ` Die bisherige (${erinnerungZeile(alt, jetzt.tag)}) ist ersetzt.` : "";
      return `Erinnerung angelegt: ${eintrag.text}, ${wann}.${vorher}${imKalender}${hinweis}`;
    },

    async zeitEintragen({ bereich, minuten, was, tag } = {}) {
      const eintrag = {
        tag: tag || todayIso(),
        bereich,
        minuten: Math.max(5, Math.min(720, Number(minuten) || 0)),
        was: String(was || "").slice(0, 80),
        at: new Date().toISOString(),
      };
      store.addZeit(eintrag);
      changed();
      const stunden = eintrag.minuten === 60 ? "1 Stunde" : eintrag.minuten > 60
        ? `${String(Math.round((eintrag.minuten / 60) * 10) / 10).replace(".", ",")} Stunden`
        : `${eintrag.minuten} Minuten`;
      // Ohne Beschreibung endet der Satz nach dem Bereich. Der Regelweg
      // bucht ohne `was`, und "gebucht: ." ist kein Satz.
      const wofuer = eintrag.was ? `: ${eintrag.was}` : "";
      return `${stunden} auf ${BEREICH_NAME[bereich] || bereich} gebucht${wofuer}.`;
    },

    async balanceAbrufen({ tage } = {}) {
      const zeitraum = Math.max(1, Math.min(90, tage || 7));
      const nutzung = zeitraum === 1 ? tagesnutzungFuer() : null;
      const rat = balanceRat(zeitraum);
      const teile = [balanceUebersicht(zeitraum)];
      if (nutzung) teile.push(`Tagesnutzung: ${nutzung.satz}`);
      teile.push(`Empfehlung: ${rat.befund} ${rat.schritt}`);
      return teile.join("\n\n");
    },

    async musterErkennen({ tage } = {}) {
      return musterUebersicht(Math.max(14, Math.min(180, tage || 60)));
    },

    /**
     * Die Trainingslast gegen den eigenen Schnitt.
     *
     * Liest jeden Tag aus dem Speicher, auch die vor dem Fenster. `allDays`
     * einmal zu lesen und einmal zu filtern ist billiger als 28 Einzelzugriffe
     * mit Datumsrechnung dazwischen.
     */
    /**
     * Der Bericht über einen Zeitraum.
     *
     * Sieben oder achtundzwanzig Tage, alles andere wird darauf gerundet. Eine
     * freie Zahl klänge genauer, als sie ist: ein Bericht über elf Tage
     * vergleicht gegen elf Tage davor, und die Grenze liegt dann mitten in
     * einer Woche.
     */
    async berichtErstellen({ tage } = {}) {
      return berichtText(berichtFuer(Number(tage) >= 21 ? "28" : "7"));
    },

    async belastungAbrufen() {
      return belastungText(belastung({ tage: alleTage(), heute: todayIso() }));
    },

    /**
     * Die Tagesform aus den eigenen Angaben.
     *
     * Keine Messung, und das steht auch in jeder Ausgabe. Was hier fehlt,
     * fällt raus, statt mit null zu zählen: sonst misst die Zahl, wie fleissig
     * jemand Check-ins ausfüllt.
     */
    async bereitschaftAbrufen({ fokus } = {}) {
      const ohneHealth = "In Apple Health steht dafür nichts aus den letzten zwei Tagen. In der iPhone App liest daevo Schlaf, HRV und Puls von selbst, sobald Health freigegeben ist.";
      if (fokus === "regeneration") return regenAktuell();
      if (fokus === "schlaf" || fokus === "koerper") return koerperText() || ohneHealth;
      return [bereitschaftText(bereitschaft(bereitschaftsEingabe())), koerperText()].filter(Boolean).join("\n\n");
    },

    async tagesplanErstellen() {
      const hinweis = await todoistAktualisieren();
      return [tagesplanText(), hinweis].filter(Boolean).join("\n");
    },

    async wochenplanErstellen() {
      const hinweis = await todoistAktualisieren();
      return [wochenplanTextFuer(), hinweis].filter(Boolean).join("\n");
    },

    async trainingAnpassen({ schlechtGeschlafen, gestresst } = {}) {
      return trainingsanpassungText({ schlechtGeschlafen, gestresst });
    },

    async widerspruechePruefen() {
      return widerspruchUebersicht();
    },

    async kopfLeeren({ text } = {}) {
      const ergebnis = await kopfSortieren(text);
      if (!ergebnis) return "Dafür ist zu wenig da. Erzähl einfach alles, was dir durch den Kopf geht.";
      changed();
      const plan = aufgabenPlanText();
      return `${ergebnis.text}\n\n${ergebnis.angelegt.length === 1 ? "Eine Aufgabe steht" : `${ergebnis.angelegt.length} Aufgaben stehen`} jetzt auf deiner Liste.\n\n${plan}`;
    },

    async aufgabenPriorisieren() {
      const hinweis = await todoistAktualisieren();
      return [aufgabenPlanText(), hinweis].filter(Boolean).join("\n");
    },

    async mittagscheckSpeichern({ energie, konzentration, saettigung, notiz } = {}) {
      const befund = mittagscheck({ energie, konzentration, saettigung, notiz });
      changed();
      return mittagscheckText(befund);
    },

    async briefingErstellen({ art, tag } = {}) {
      const hinweis = await todoistAktualisieren();
      // Ein genannter Tag schlägt art. Lässt er sich nicht lesen, wird gefragt
      // und nicht stillschweigend heute genommen.
      const iso = tag ? tagAufloesen(tag, todayIso(), istNacht()) : null;
      if (tag && !iso) return `Welchen Tag meinst du? "${tag}" konnte ich nicht als Tag lesen.`;
      return [briefing(art === "abend" ? "abend" : "morgen", iso || undefined), hinweis].filter(Boolean).join("\n");
    },

    async trainingZeit({ tag } = {}) {
      const iso = tag ? tagAufloesen(tag, todayIso(), istNacht()) : todayIso();
      if (!iso) return `Welchen Tag meinst du? "${tag}" konnte ich nicht als Tag lesen.`;
      return trainingZeitText(iso);
    },

    async kalenderAbrufen({ tage, stand, tag } = {}) {
      const einTag = tag ? tagAufloesen(tag, todayIso(), istNacht()) : null;
      if (tag && !einTag) return `Welchen Tag meinst du? "${tag}" konnte ich nicht als Tag lesen.`;
      // In der iPhone App verbindet daevo den Kalender gleich selbst, statt
      // auf das Menü zu verweisen. Wer im Gespräch nach seinem Kalender
      // fragt, will ihn verbunden haben, und die Frage von iOS nach dem
      // Zugriff kommt dann genau in diesem Moment.
      if (istNativ() && store.getSettings().appleKalender !== true) {
        try {
          const { appleKalenderVerbinden } = await import("./kalender-sync.js");
          const r = await appleKalenderVerbinden();
          changed();
          if (r?.fehler) return r.fehler;
          const apple = (r?.ergebnisse || []).find((e) => e.name === "Apple Kalender");
          if (apple?.fehler) return `Der Zugriff ist erlaubt, das Lesen ging aber nicht: ${apple.fehler}`;
          return `Kalender verbunden, ${apple?.anzahl ?? 0} Termine gelesen. ${stand ? "" : (einTag ? kalenderEinTag(einTag) : kalenderUebersicht(tage || 7))}`.trim();
        } catch (e) {
          return `Den Kalender konnte ich nicht verbinden: ${e?.message || e}`;
        }
      }
      if (einTag) return kalenderEinTag(einTag);
      return stand ? kalenderStandText() : kalenderUebersicht(tage || 7);
    },

    async tagesablaufPlanen({ tag } = {}) {
      const iso = tag ? tagAufloesen(tag, todayIso(), istNacht()) : todayIso();
      if (!iso) return `Welchen Tag meinst du? "${tag}" konnte ich nicht als Tag lesen.`;
      return tagesablaufUebersicht(iso);
    },

    async fotoAlsMahlzeit({ hinweis, tag, uhrzeit } = {}) {
      if (bilder.length === 0) return "Zu dieser Nachricht ist kein Bild dabei.";
      const { day, at } = nachtragZeit(tag, uhrzeit);
      const modell = modellFuerBilder(store.getSettings().modellWahl || "auto");
      const ergebnis = await mahlzeitAusFoto(anbieter, bilder.slice(0, 3), hinweis || "", modell.id);
      if (ergebnis.entries.length === 0) {
        return `Auf dem Bild sehe ich kein Essen. ${ergebnis.beschreibung}`;
      }
      if (entwurf) {
        const e = entwurf.vorlegen({
          tag: day, at, satz: hinweis || entwurf.nachricht, text: ergebnis.beschreibung || "Foto", source: "foto", entries: ergebnis.entries,
          hinweis: [ergebnis.annahme, ergebnis.rueckfrage, ...(ergebnis.warnings || [])].filter(Boolean).join(" "), extra: { sicherheit: ergebnis.sicherheit, annahme: ergebnis.annahme },
        });
        return vorschlagText(e);
      }
      store.addMeal(day, {
        id: newId(),
        text: ergebnis.beschreibung || "Foto",
        at,
        source: "foto",
        entries: ergebnis.entries,
        feeling: null,
        sicherheit: ergebnis.sicherheit,
        annahme: ergebnis.annahme,
      });
      // Ein Nachtrag gehört an seine Stelle im Tag und nicht ans Ende. Die
      // Liste liest man von oben nach unten als Ablauf, und ein Mittagessen
      // unter dem Abendessen sieht aus wie ein zweites Abendessen.
      const daten = store.getDay(day);
      daten.meals.sort((a, b) => String(a.at).localeCompare(String(b.at)));
      store.setDay(day, daten);
      changed();
      const kcal = Math.round(ergebnis.entries.reduce((s, e) => s + e.kcal, 0));
      const protein = Math.round(ergebnis.entries.reduce((s, e) => s + e.proteinG, 0));
      const posten = ergebnis.entries.map((e) => `${e.quantity} ${e.name}`).join(", ");
      const zurueck = tageZurueck(day, todayIso());
      const n = dayNumbers(day);
      // Für einen vergangenen Tag gibt es keinen Rest mehr, der offen wäre.
      // Dort zählt, wo der Tag damit gelandet ist.
      const stand = zurueck === 0
        ? restText(n.rest)
        : `${zurueck === 1 ? "Gestern" : "Vorgestern"} liegst du damit bei ${Math.round(n.totals.kcal)} von ${n.targets.kcal} kcal.`;
      const teile = [
        zurueck === 0 && at === nowTime() ? "" : `Eingetragen für ${zurueck === 0 ? "heute" : zurueck === 1 ? "gestern" : "vorgestern"}, ${at} Uhr.`,
        `Erkannt: ${posten}.`,
        `Zusammen ${kcal} kcal und ${protein} g Protein.`,
        `Sicherheit der Mengenschätzung: ${ergebnis.sicherheit}.`,
        ergebnis.annahme ? `Angenommen: ${ergebnis.annahme}` : "",
        stand,
        ergebnis.warnings.length ? ergebnis.warnings.join(" ") : "",
        ergebnis.rueckfrage,
      ];
      return teile.filter(Boolean).join(" ");
    },

    async fotoAlsVorrat({ hinweis } = {}) {
      if (bilder.length === 0) return "Zu dieser Nachricht ist kein Bild dabei.";
      const modell = modellFuerBilder(store.getSettings().modellWahl || "auto");
      const ergebnis = await vorratAusFoto(anbieter, bilder.slice(0, 3), hinweis || "", modell.id);
      if (ergebnis.zutaten.length === 0) {
        return `Ich erkenne keine Lebensmittel. ${ergebnis.beschreibung}`;
      }
      // Zum Vorhandenen dazu, nicht ersetzen. Ein Foto zeigt selten alles.
      const vorher = store.getFridge();
      const bekannt = new Set(vorher.map((v) => v.toLowerCase()));
      const neu = ergebnis.zutaten.filter((z) => !bekannt.has(z.toLowerCase()));
      store.setFridge([...vorher, ...neu].slice(0, 60));
      changed();
      return [
        `${ergebnis.zutaten.length} Lebensmittel erkannt, ${neu.length} davon neu: ${ergebnis.zutaten.join(", ")}.`,
        ergebnis.unsicher.length ? `Unsicher bin ich bei: ${ergebnis.unsicher.join(", ")}.` : "",
        `Im Vorrat stehen jetzt ${store.getFridge().length} Zutaten.`,
      ].filter(Boolean).join(" ");
    },

    async einkaufslisteErstellen({ tage, meiden } = {}) {
      const n = dayNumbers();
      const roh = buildShoppingList({
        targets: n.targets,
        goal: n.profile.goal,
        tage: tage ?? 7,
        vorrat: store.getFridge(),
        meiden: [...(meiden || []), ...unvertraeglichkeiten()],
      });
      // Der Stand je Posten gehört der App, nicht der Rechnung. Deshalb wird
      // er hier ergänzt und beim Neuberechnen für bekannte Posten übernommen.
      const alt = store.getShoppingList();
      const alterStand = new Map((alt?.items || []).map((i) => [i.key, i.stand]));
      const liste = {
        ...roh,
        erstelltAm: new Date().toISOString(),
        // Was der Nutzer selbst dazugeschrieben hat, bleibt beim Neurechnen
        // stehen. Sonst wäre jeder eigene Posten mit dem nächsten Tipp auf
        // "Liste rechnen" weg.
        items: [
          ...roh.items.map((item) => ({ ...item, stand: alterStand.get(item.key) || "offen" })),
          ...(alt?.items || []).filter((i) => (i.eigen || i.ausPlan) && !roh.items.some((r) => r.name.toLowerCase() === i.name.toLowerCase())),
        ],
      };
      store.setShoppingList(liste);
      changed();
      const offen = liste.items.filter((i) => i.stand === "offen");
      const top = offen.slice(0, 3).map((i) => `${i.name} ${i.menge}`).join(", ");
      return `Liste steht: ${liste.items.length} Posten für ${liste.tage} Tage, davon ${offen.length} offen. ` +
        `Die wichtigsten sind ${top}. ${liste.hinweis}`;
    },

    async einkaufslisteAbrufen() {
      return einkaufslisteText(store.getShoppingList());
    },

    async einkaufslisteAbhaken({ posten, stand }) {
      const liste = store.getShoppingList();
      if (!liste) return "Es gibt noch keine Einkaufsliste.";
      // Ein Aufruf darf mehrere Posten tragen: "Eier, Reis und Tofu". Vorher
      // gab es nur den ersten Treffer, und bei zehn Posten in einem Satz blieb
      // einer still offen, ohne dass die Antwort es sagte.
      const genannt = zuhauseNamen(posten);
      const gefunden = [];
      const fehlt = [];
      for (const name of genannt) {
        const treffer = einkaufTreffer(liste.items, name);
        if (treffer.length) { for (const t of treffer) { t.stand = stand; if (!gefunden.includes(t.name)) gefunden.push(t.name); } } else fehlt.push(name);
      }
      if (!gefunden.length && stand !== "zuhause") return `${fehlt[0] ?? posten} steht nicht auf der Liste.`;
      store.setShoppingList(liste);
      // Was zu Hause ist, ist der Vorrat. Mahlzeiten und Rezepte rechnen damit,
      // auch mit dem, was nicht auf der Liste stand.
      let vorratNeu = 0;
      if (stand === "zuhause") {
        const vorher = store.getFridge();
        const bekannt = new Set(vorher.map((v) => foldUmlauts(String(v)).toLowerCase()));
        const neu = genannt.filter((n) => !bekannt.has(foldUmlauts(n).toLowerCase()));
        vorratNeu = neu.length;
        if (neu.length) store.setFridge([...vorher, ...neu].slice(0, 60));
      }
      changed();
      const offen = liste.items.filter((i) => i.stand === "offen").length;
      if (genannt.length === 1 && gefunden.length === 1 && stand !== "zuhause") {
        const wort = { gekauft: "gekauft", offen: "wieder offen" }[stand];
        return `${gefunden[0]}: ${wort}. Noch ${offen} Posten offen.`;
      }
      const wort = { gekauft: "Als gekauft markiert", zuhause: "Als zu Hause markiert", offen: "Wieder offen" }[stand];
      const zeilen = [];
      if (gefunden.length) zeilen.push(`${wort}: ${gefunden.join(", ")}.`);
      if (fehlt.length) zeilen.push(stand === "zuhause"
        ? `Nicht auf der Liste: ${fehlt.join(", ")}. Im Vorrat habe ich es trotzdem gemerkt.`
        : `Nicht auf der Liste: ${fehlt.join(", ")}.`);
      zeilen.push(`Noch ${offen} Posten offen.`);
      if (stand === "zuhause" && (gefunden.length || vorratNeu)) zeilen.push(IDEEN_FRAGE);
      return zeilen.join(" ");
    },

    async uebungenSuchen({ suche, ersatzFuer } = {}) {
      return uebungenSuchenText({ suche, ersatzFuer });
    },

    async planUebernehmen({ einheiten }) {
      const text = planImportieren(einheiten);
      changed();
      return text;
    },

    async ernaehrungsplanUebernehmen({ mahlzeiten }) {
      // Die Nährwerte rechnet daevo aus den Zutaten, über denselben Weg wie
      // beim Eintragen, mit Tabelle und eigenen Lebensmitteln. Eine Zahl, die
      // auf dem Plan steht, wäre die Zahl eines anderen Rechners.
      const gelesen = [];
      for (const m of mahlzeiten.slice(0, 12)) {
        const parsed = mitEigenenLebensmitteln(await coach.parseMeal(m.zutaten), store.getSettings());
        gelesen.push({ ...m, posten: parsed.entries, offen: parsed.unresolved ?? [] });
      }
      const text = ernaehrungsplanImportieren(gelesen);
      changed();
      return text;
    },
    /**
     * Die eingetragenen Trainings der letzten Tage, je Tag. "Was hab ich diese
     * Woche trainiert" bekam vorher die Termine aus dem Kalender, und das sind
     * bei diesem Nutzer fast nur Kundenstunden.
     */
    async trainingsverlaufAbrufen({ tage } = {}) {
      const n = Math.max(1, Math.min(31, tage || 7));
      const heute = todayIso();
      const zeilen = [];
      let summe = 0;
      let zahl = 0;
      for (let i = n - 1; i >= 0; i--) {
        const tag = tagVerschieben(heute, -i);
        const t = store.getDay(tag).trainings || [];
        if (!t.length) continue;
        zahl += t.length;
        summe += t.reduce((a, x) => a + (Number(x.minutes) || 0), 0);
        const teile = t.map((x) => `${x.name || TYP_LABEL[x.type] || x.type}${x.minutes ? ` ${x.minutes} min` : ""}`);
        zeilen.push(`${tagKurz(tag)}: ${teile.join(", ")}`);
      }
      if (!zahl && n === 1) return "Heute steht kein Training drin.";
      if (!zahl) return `In den letzten ${n} Tagen steht kein Training drin. Was nicht eingetragen ist, kennt daevo nicht.`;
      return `${zahl} ${zahl === 1 ? "Training" : "Trainings"} in den letzten ${n} Tagen, zusammen ${summe} Minuten:\n${zeilen.join("\n")}`;
    },

    async wochenrueckblick() {
      return wochenrueckblickFuer().text;
    },
    async essensverlaufAbrufen({ tag, tageZurueck, woche = false, wochenZurueck = 0 } = {}) {
      const heute = todayIso();
      if (woche) {
        const n = Math.max(0, Math.min(52, Math.round(Number(wochenZurueck) || 0)));
        const t = /^\d{4}-\d{2}-\d{2}$/.test(String(tag || "")) && tag <= heute ? tag : tagPlusIso(heute, -7 * n);
        return wochenschnittText(wochenschnittFuer(t));
      }
      const zurueck = Number.isFinite(Number(tageZurueck)) ? Math.max(0, Math.min(400, Math.round(Number(tageZurueck)))) : 1;
      const t = /^\d{4}-\d{2}-\d{2}$/.test(String(tag || "")) && tag <= heute ? tag : tagPlusIso(heute, -zurueck);
      return tagesverlaufText(t);
    },
    async meinEssensplan({ aktion, art, tage, text, weg }) {
      if (aktion === "aendern") { const t = await meinPlanAendern({ art, tage, text, weg }); changed(); return t; }
      const da = meinPlanText();
      if (aktion === "lesen") return da || "Einen eigenen Wochenplan gibt es noch nicht. Biete das Interview an, es dauert zwei Minuten.";
      return `Machen wir. Fünf kurze Fragen, du sprichst oder tippst, danach mache ich deinen Plan besser.${da ? " Dein jetziger Plan bleibt, bis du den neuen übernimmst." : ""}`;
    },

    async essensplanAbrufen({ inTagen = 0 } = {}) {
      return tagesmahlzeitenText(tagPlusIso(todayIso(), inTagen));
    },

    async kalenderTrainingMerken({ titel, antwort }) {
      const r = kalenderTrainingMerken(store.getSettings(), titel, antwort);
      if (r.fehler) return `${NICHT_GESPEICHERT} ${r.fehler}`;
      store.setSettings(r.settings);
      // Auch als Notiz, damit das Gespräch es weiß und der Nutzer es unter Gedächtnis sieht und löschen kann.
      try { brain.add({ text: `Im Kalender steht „${r.titel}“ für ${r.name} (${ART_NAME_KAL[r.art]}).`, art: "fakt", wichtigkeit: 4, schlagworte: ["kalender", "training"], quelle: "coach" }); } catch { /* ohne Notiz bleibt die Zuordnung */ }
      changed();
      const zahl = (store.getKalender().termine || []).filter((t) => !t.daevo && kalenderTrainingArt(r.settings, t.titel)?.art === r.art && titelSchluessel(t.titel) === titelSchluessel(r.titel)).length;
      return `Gemerkt: „${r.titel}“ im Kalender ist ${r.name}, also ${ART_NAME_KAL[r.art]}. Ich rechne ${zahl ? `die ${zahl} Termine mit diesem Titel` : "es"} künftig so und lege es nicht mehr neben dein Krafttraining.`;
    },

    /**
     * Ein Plan nur aus dem, was da ist. Was der Nutzer in dieser Nachricht zeigt
     * oder nennt, gilt allein. Der gespeicherte Vorrat zählt nur, wenn er nichts
     * nennt: darin stand im Betrieb Vollkornbrot von vor Wochen, und es landete
     * im Plan, obwohl ein Foto vom Kühlschrank dabei war.
     */
    async vorratsplanErstellen({ tage, arten, heute: abHeute = false, zutaten = [], dazu = [] } = {}) {
      const s = store.getSettings();
      const heute = todayIso();
      const letzter = s.vorratsplan && Date.now() - s.vorratsplan.um < 24 * 3600000 ? s.vorratsplan : null;
      const gesagt = genannterVorrat(nachricht);
      const vorrat = store.getFridge();
      const ohneNein = (liste) => liste.filter((x) => !gesagt.nicht.some((n) => gleichesLebensmittel(n, x)));
      let basis = [];
      let unsicher = [];
      let gespeichert = false;
      // Das Modell darf nur nennen, was wirklich gesagt wurde.
      const verlauf = store.getChat().slice(-6);
      const nutzerTexte = [nachricht, ...verlauf.filter((m) => m.role === "user").map((m) => m.text)];
      const nachtrag = dazu.length && letzter ? belegteZutaten(dazu, [...nutzerTexte, (letzter.passt || []).join(", ")]) : [];
      // Ein Nachtrag baut immer auf dem letzten Plan auf, nie auf dem alten Vorrat.
      const weiter = Boolean(dazu.length && letzter);
      if (weiter) {
        basis = [...letzter.zutaten, ...nachtrag];
        tage ??= letzter.tage;
        arten ??= letzter.arten;
      } else if (bilder.length) {
        let foto;
        try {
          foto = await vorratAusFoto(anbieter, bilder.slice(0, 3), nachricht, modellFuerBilder(s.modellWahl || "auto").id);
        } catch (e) {
          // Ohne das Foto wäre der Plan geraten, und der alte Vorrat hat hier nichts verloren.
          return `Das Foto konnte ich nicht lesen. ${fehlerErklaerung(e)?.text || ""} Schreib mir, was im Kühlschrank ist, dann baue ich den Plan genau daraus.`.replace(/\s+/g, " ");
        }
        unsicher = foto.unsicher;
        basis = [...foto.zutaten, ...gesagt.da];
        if (!basis.length) return `Auf dem Foto erkenne ich keine Lebensmittel. ${foto.beschreibung} Schreib mir, was du da hast, dann baue ich den Plan daraus.`;
      } else if (gesagt.da.length) basis = gesagt.dazu ? [...vorrat, ...gesagt.da] : gesagt.da;
      else basis = belegteZutaten(zutaten, nutzerTexte);
      if (!basis.length) { basis = vorrat; gespeichert = true; }
      basis = ohneNein([...new Map(basis.map((x) => [foldUmlauts(x.toLowerCase()), x])).values()]);
      if (!basis.length) {
        return "Dein Vorrat ist leer. Sag mir, was du zu Hause hast, oder schick mir ein Foto vom Kühlschrank, dann baue ich dir den Plan daraus.";
      }
      // Neues kommt in den Vorrat, was nicht mehr da ist, fliegt raus.
      const neu = gespeichert ? [] : basis.filter((x) => !vorrat.some((v) => gleichesLebensmittel(v, x)));
      if (neu.length || gesagt.nicht.length) { store.setFridge(ohneNein([...vorrat, ...neu]).slice(0, 60)); changed(); }

      const stunde = new Date().getHours();
      const n = dayNumbers(heute);
      const offen = offeneMahlzeiten(stunde, gegesseneArten(n.data.meals)).filter((a) => a !== "snack");
      const eine = Array.isArray(arten) && !tage;
      let verteilAuf;
      let start;
      if (eine) {
        if (!arten.length) arten = [offen[0] ?? "abendessen"];
        start = arten.every((a) => offen.includes(a)) ? heute : tagPlusIso(heute, 1);
        verteilAuf = start === heute ? offen : ["fruehstueck", "mittagessen", "abendessen"];
      } else {
        // Ab elf ist das Frühstück vorbei. Dann beginnt der Plan morgen, ausser er will heute.
        start = weiter && letzter.start >= heute ? letzter.start : stunde < 11 || (abHeute && stunde < 20) ? heute : tagPlusIso(heute, 1);
      }
      const bisSonntag = 7 - ((new Date(`${start}T12:00:00`).getDay() + 6) % 7);
      const anzahl = eine ? 1 : Number.isFinite(Number(tage)) && Number(tage) > 0 ? Math.min(7, Math.round(Number(tage))) : Math.max(3, bisSonntag);
      const ernaehrung = ernaehrungMitNotizen(store.getProfile() || {});
      const plan = vorratsplanBauen({
        vorrat: basis, start, tage: anzahl, arten, verteilAuf, darf: (k) => zutatPasst(k, ernaehrung),
        artenFuer: (d) => (d === heute && !eine ? offen : arten ?? ["fruehstueck", "mittagessen", "abendessen"]),
        zielFuer: (d) => {
          const z = dayNumbers(d).targets;
          const weg = { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0 };
          if (d === heute) for (const m of n.data.meals || []) for (const e of m.entries || []) for (const k of Object.keys(weg)) weg[k] += Number(e[k]) || 0;
          return Object.fromEntries(Object.keys(weg).map((k) => [k, Math.max(0, z[k] - weg[k])]));
        },
      });
      store.setSettings({ ...store.getSettings(), vorratsplan: { zutaten: basis, tage: eine ? undefined : anzahl, arten: eine ? arten : undefined, start, passt: plan.passt, um: Date.now() } });
      vorratsplanFertig = vorratsplanText(plan, { gespeichert, unsicher });
      return vorratsplanFertig;
    },

    vorratsplanPruefen(antwort) {
      if (!vorratsplanFertig) return null;
      const frage = /\[\[[^\]]*\]\]\s*$/.test(vorratsplanFertig);
      return fremdeZutaten(antwort, vorratsplanFertig).length || (frage && !antwort.includes("[[")) ? vorratsplanFertig : null;
    },

    async trainingHeute({ gruppen = [], minuten, neu = false, tag: wunschTag, uhrzeit, weglassen = [], tauschen = [], uebungen = [], hinzufuegen = [], cardio = [] } = {}) {
      const heuteIso = todayIso();
      // Ein Tag in der Vergangenheit ist keine Bestellung. Weiter als eine
      // Woche voraus auch nicht: bis dahin hat sich der Plan geändert.
      const tag = /^\d{4}-\d{2}-\d{2}$/.test(String(wunschTag || "")) && wunschTag > heuteIso && wunschTag <= tagPlusIso(heuteIso, 7)
        ? wunschTag : heuteIso;
      const zukunft = tag !== heuteIso;
      const um = /^\d{1,2}:\d{2}$/.test(String(uhrzeit || "")) ? String(uhrzeit).padStart(5, "0") : undefined;
      const morgens = zukunft ? null : (store.getDay(tag).checkins || []).filter((c) => c.kind === "morning" && c.morgen).pop();
      if (morgens?.trainingGestrichen) {
        return `${NICHT_GESPEICHERT} Heute ist das Training nach der Nachfrage am Mittag gestrichen. Fühlst du dich besser, beantworte unter Check-ins die Nachfrage neu, dann rechne ich dir die Einheit.`;
      }
      const s = store.getSettings();
      const jetzt = bestellteEinheit(s, tag);
      // Die eigene Einheit des Nutzers geht vor jeder Rechnung. Wer seine
      // Übungen und Sätze diktiert, will genau die, und keine Einheit, die
      // daevo aus den Partien baut.
      const liste = (x) => (Array.isArray(x) ? x.filter((p) => p && typeof p === "object" && String(p.name ?? "").trim()) : []);
      const cardioListe = (Array.isArray(cardio) ? cardio : []).map((c) => ({
        art: String(c?.art ?? "").trim().slice(0, 40),
        ...(Number(c?.minuten) > 0 ? { minuten: Math.min(300, Math.round(Number(c.minuten))) } : {}),
        ...(Number(c?.km) > 0 ? { km: Math.min(300, Math.round(Number(c.km) * 10) / 10) } : {}),
      })).filter((c) => c.art);
      if (liste(uebungen).length || liste(hinzufuegen).length || cardioListe.length) {
        return eigeneEinheitSpeichern({ tag, zukunft, um, jetzt, uebungen: liste(uebungen), hinzufuegen: liste(hinzufuegen), cardio: cardioListe, minuten }, changed);
      }
      // "Neue Übungen" ohne Partien meint die Einheit von heute.
      const SPLIT = { arme: ["bizeps", "trizeps"], push: ["brust", "schultern", "trizeps"], pull: ["ruecken", "bizeps"], beine: ["beine", "po"] };
      let partien = [...new Set(gruppen.map(String).flatMap((g) => SPLIT[g] ?? [g]))].filter((g) => FOKUS_NAME[g]);
      if (!partien.length && neu && jetzt) partien = jetzt.gruppen;
      // Eine einzelne Übung ändern, ohne die Einheit neu zu rechnen. Sieht der
      // Coach selbst, dass eine Übung nicht passt, oder sagt der Nutzer
      // "ohne Schulterdrücken", ändert er sie hier, statt es nur zu sagen.
      const namenWeg = (Array.isArray(weglassen) ? weglassen : []).map(String).filter(Boolean);
      const namenTausch = (Array.isArray(tauschen) ? tauschen : []).map(String).filter(Boolean);
      if ((namenWeg.length || namenTausch.length) && jetzt?.einheit && (!partien.length || [...partien].sort().join("+") === jetzt.schluessel)) {
        return einheitAendern(jetzt, tag, namenWeg, namenTausch, changed);
      }
      if (!partien.length) return `${NICHT_GESPEICHERT} Welche Partien willst du heute trainieren? Etwa Push, Pull, Beine oder Oberkörper.`;
      const schluessel = [...partien].sort().join("+");
      const verlauf = Array.isArray(s.heuteVerlauf) ? s.heuteVerlauf : [];
      const frueher = [...verlauf].reverse().find((v) => v.schluessel === schluessel && v.tag <= tag);
      const min = Math.max(20, Math.min(120, Math.round(Number(minuten ?? (neu ? jetzt?.minuten : frueher?.minuten) ?? 60) || 60)));
      // Erfahrung, Ort, Beschwerden und Fokus kommen aus dem gespeicherten
      // Plan. Ohne Plan gelten dieselben Vorgaben wie in der Planansicht.
      const w = s.plan?.wunsch || {};
      const NIVEAUS = ["beginner", "intermediate", "advanced"];
      // Was er in den letzten sechs Wochen wirklich gemacht hat. Ein Vorschlag,
      // den niemand trainiert hat, zählt nicht.
      const log = Array.isArray(s.trainingslog) ? s.trainingslog : [];
      const bekannt = bekannteUebungen(log, tag);
      const hatProtokoll = Object.keys(bekannt).length > 0;
      const alleUebungen = [...UEBUNGEN, ...eigeneFuerPlan(bekannt)];
      const bauen = (variante, zuletzt = []) => einzeltrainingBauen({
        minuten: min, gruppen: partien,
        niveau: NIVEAUS.includes(w.niveau) ? w.niveau : "intermediate",
        ziel: typeof w.ziel === "string" ? w.ziel : "muskel",
        ort: typeof w.ort === "string" ? w.ort : "studio",
        beschwerden: Array.isArray(w.beschwerden) ? w.beschwerden : [],
        meiden: Array.isArray(w.meiden) ? w.meiden : [],
        fokus: Array.isArray(w.fokus) ? w.fokus : [],
        variante, zuletzt, bekannt: neu ? {} : bekannt,
      }, alleUebungen);
      // Dieselben Partien wie schon einmal heisst dieselben Übungen, mit den
      // Tauschen von damals. Fortschritt lässt sich nur an Übungen ablesen,
      // die man wiederholt, und wer jede Woche neue nimmt, fängt jede Woche
      // bei den Gewichten von vorn an. Eine Regel von Coach Aaron. Gestützt
      // auf Kassiano und andere, J Strength Cond Res 2022: Abwechslung bringt
      // für Muskelaufbau nicht mehr, zu viel davon kann ihn bremsen.
      let variante = 0;
      let ersetzt = {};
      let wiederholt = false;
      if (neu) variante = ((jetzt?.schluessel === schluessel ? jetzt.variante : frueher?.variante) ?? 0) + 1;
      // Wiederholt wird nur, was er gemacht hat. Vorher reichte es, dass daevo
      // die Einheit einmal vorgeschlagen hatte, und dieselben fremden Übungen
      // kamen jedes Mal wieder. Ohne Protokoll weiss es niemand, dann gilt der
      // letzte Vorschlag wie bisher.
      else if (frueher && (!hatProtokoll || frueher.nachProtokoll && frueher.tag === tag || einheitGemacht(frueher, log))) {
        variante = frueher.variante ?? 0; ersetzt = frueher.ersetzt ?? {}; wiederholt = true;
        // Die Reihenfolge der Partien entscheidet mit, welche Übung welchen
        // Platz bekommt. "Trizeps, Brust" muss dieselbe Einheit ergeben wie
        // "Brust, Trizeps".
        partien = frueher.gruppen;
      }
      // Gleiche Dauer heisst genau die Einheit von damals, auch wenn sich die
      // Datenbank seitdem geändert hat. Erst bei anderer Dauer wird gerechnet.
      const damals = wiederholt && Math.abs((frueher.minuten ?? 0) - min) <= 10 && frueher.einheit?.positionen?.length ? frueher.einheit : null;
      // Neue Übungen heisst: was zuletzt dran war, steht hinten an.
      const vorher = neu ? ((jetzt?.schluessel === schluessel ? jetzt : frueher)?.einheit?.positionen ?? []).map((p) => p.id) : [];
      let einheit = damals ?? bauen(variante, vorher);
      if (!einheit && variante > 0) { variante = 0; einheit = bauen(0); }
      if (!einheit) return `${NICHT_GESPEICHERT} Für diese Partien findet die App mit deinen Beschwerden und deinem Ort keine passende Übung.`;
      const nachId = new Map(alleUebungen.map((u) => [u.id, u]));
      const weg = wiederholt && Array.isArray(frueher.weg) ? frueher.weg : [];
      if (!damals) einheit = {
        ...einheit,
        positionen: einheit.positionen.filter((p) => !weg.includes(p.id)).map((p) => {
          const u = nachId.get(ersetzt[p.id]);
          return u ? { ...p, id: u.id, name: u.name } : p;
        }),
      };
      const eintrag = { tag, schluessel, gruppen: partien, minuten: min, variante, ersetzt, ...(weg.length ? { weg } : {}), einheit, erstellt: new Date().toISOString(),
        ...(hatProtokoll && !neu ? { nachProtokoll: true } : {}),
        ...(um ? { uhrzeit: um } : {}), ...(zukunft ? { geplant: true } : {}) };
      // Je Tag eine bestellte Einheit. Wer für morgen erst Push und dann Pull
      // sagt, meint Pull, und zwei Einheiten an einem Tag verwirren den Plan.
      const ohneHeute = verlauf.filter((v) => !(v.tag === tag && (v.schluessel === schluessel || (zukunft && v.geplant))));
      // Für einen anderen Tag bleibt die Einheit von heute, wie sie ist.
      store.setSettings({ ...store.getSettings(), ...(zukunft ? {} : { heuteTraining: eintrag }), heuteVerlauf: [...ohneHeute, eintrag].slice(-20) });
      changed();
      const zeilen = [];
      // Ohne diese Zeilen behauptete der Coach, die Einheit beruhe auf den
      // letzten Trainings, auch wenn nichts daraus stammte.
      const unbekannt = einheit.positionen.filter((p) => !bekannt[p.id]).map((p) => p.name);
      if (!neu && hatProtokoll) {
        zeilen.push(!unbekannt.length ? "Alle Übungen stammen aus deinen Trainings der letzten sechs Wochen."
          : unbekannt.length === einheit.positionen.length ? "Zu diesen Partien steht in deinen Trainings der letzten sechs Wochen nichts, alle Übungen sind neu für dich."
          : `Neu für dich, weil im Protokoll dafür zu wenig steht: ${unbekannt.join(", ")}. Der Rest stammt aus deinen Trainings der letzten sechs Wochen.`);
      }
      if (wiederholt && frueher.tag < tag && (!hatProtokoll || einheitGemacht(frueher, log))) {
        const wann = new Date(`${frueher.tag}T12:00:00`).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
        zeilen.push(`Dieselben Übungen wie am ${wann}. Bleib dabei, solange du dich steigerst: Fortschritt siehst du nur an Übungen, die du wiederholst. Willst du trotzdem andere, tipp auf "Neue Übungen".`);
      } else if (neu) {
        zeilen.push("Neue Übungen für dieselben Partien. Nimm sie die nächsten Male wieder, dann siehst du, ob du stärker wirst.");
      }
      const wann = zukunft
        ? new Date(`${tag}T12:00:00`).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })
        : "heute";
      zeilen.push(zukunft
        ? `Training für ${wann}${um ? ` um ${um}` : ""} steht: ${einheit.fokus}, etwa ${einheit.dauerMin} Minuten. An dem Tag steht es unter "Training für heute" bereit und startet von dort.`
        : `Training für heute${um ? ` um ${um}` : ""} steht: ${einheit.fokus}, etwa ${einheit.dauerMin} Minuten. Tipp auf "Training starten", dann läuft es im Trainingsmodus. Jede Übung lässt sich dort über die drei Punkte tauschen.`);
      for (const p of einheit.positionen) {
        const st = heuteDran(log, p, tag);
        zeilen.push(`- ${p.name}${hatProtokoll && !neu && !bekannt[p.id] ? " (neu)" : ""}: ${p.saetze} x ${p.wdh}, ${p.reserve} in Reserve${st ? `. ${st.text}` : ""}`);
      }
      if (store.getSettings().anderesGym === tag) zeilen.push("Du trainierst heute in einem anderen Gym: die Gewichte zählen nicht für Verlauf und Steigerung.");
      // Am Ende: für einen neuen Nutzer ist das kein Mangel, nur eine Auskunft.
      if (!neu && !hatProtokoll) zeilen.push("Im Protokoll stehen keine Übungen aus den letzten sechs Wochen, die Einheit ist also nicht nach deinen letzten Trainings gebaut.");
      // Mit Uhrzeit gehört das Training in den Kalender: das hat er selbst
      // gesagt, und ein Termin, den er genannt hat, ist kein Vorschlag.
      if (um) {
        const { kalenderTermin, terminFinden, kannSchreiben } = await import("./kalender-schreiben.js");
        if (kannSchreiben()) {
          const titel = `Training: ${trainingsTitel(partien)}`;
          const alt = terminFinden(store.getKalender().termine || [], { suche: "training", tag });
          const k = alt?.daevo
            ? await kalenderTermin({ aktion: "verschieben", suche: alt.titel, tag, zielTag: tag, zielUhrzeit: um })
            : await kalenderTermin({ aktion: "eintragen", titel, tag, uhrzeit: um, minuten: einheit.dauerMin, erbeten: true });
          zeilen.push(k.replace(NICHT_GESPEICHERT, "Nicht im Kalender:").trim());
        }
      }
      return zeilen.join("\n");
    },

    async anderesGym({ an = true, tag } = {}) {
      const heute = todayIso();
      const t = /^\d{4}-\d{2}-\d{2}$/.test(String(tag || "")) ? tag : heute;
      if (t > heute) return `${NICHT_GESPEICHERT} Das geht erst am Tag selbst. Sag es mir dann, oder stell es im Trainingsplan um.`;
      const saetze = anderesGymSetzen(an, t);
      if (t !== heute && !saetze) return `${NICHT_GESPEICHERT} An dem Tag stehen keine Sätze im Protokoll.`;
      changed();
      const wann = t === heute ? "Heute" : `Am ${new Date(`${t}T12:00:00`).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}`;
      return an ? `Gemerkt: ${wann} anderes Gym. Die Gewichte zählen nicht für Verlauf und Steigerung, die Sätze zählen weiter für Muskeln und Erholung.`
        : `Gemerkt: ${wann} dein normales Gym. Die Gewichte zählen wieder.`;
    },

    async taeglichVerwalten({ aktion, beschreibung = "", neu, uhrzeit, wochentage, id } = {}) {
      const liste = taeglichListe();
      const kcalVon = (posten) => Math.round(posten.reduce((s, e) => s + (Number(e.kcal) || 0), 0));
      const zeile = (e) => `${taeglichName(e)}, ${kcalVon(e.entries)} kcal. ${taeglichWann(e)}${e.aktiv ? "" : ", pausiert"}`;
      const lesen = async (text) => (await offeneNachschlagen(await parseMitRezepten(coach, text, store.getSettings())));
      if (aktion === "anzeigen") {
        return liste.length ? `Das trage ich für dich ein:\n${liste.map((e) => `- ${zeile(e)}`).join("\n")}`
          : "Noch nichts. Sag zum Beispiel: trag jeden Tag 10 ml Omega-3-Öl ein.";
      }
      const zeit = uhrzeit === undefined ? undefined : zeitNormal(uhrzeit);
      if (uhrzeit !== undefined && !zeit) return `${NICHT_GESPEICHERT} Die Uhrzeit ${uhrzeit} verstehe ich nicht. Nenn sie als 21:30.`;

      if (aktion === "anlegen") {
        let entries;
        let art;
        if (beschreibung) {
          // "Trag das Omega-3-Öl wieder täglich ein": pausiert gibt es das schon.
          const da = /\d/.test(beschreibung.replace(/omega[- ]?3/i, "")) ? [] : taeglichFinden(liste, beschreibung);
          if (da.length === 1) return this.taeglichVerwalten({ aktion: "fortsetzen", beschreibung });
          const parsed = await lesen(beschreibung);
          if (!parsed.entries.length) return `${NICHT_GESPEICHERT} ${parsed.followUpQuestion || "Was genau und wie viel davon? Zum Beispiel 10 ml Omega-3-Öl."}`;
          entries = parsed.entries;
        } else {
          // "Trag das jeden Tag ein": gemeint ist, was gerade dran war.
          const offen = (store.getSettings().entwuerfe || []).filter((e) => e.stand === "offen" && e.entries.length).at(-1);
          const letzte = offen ?? store.getDay(essensTag()).meals.filter((m) => !m.taeglich && m.entries?.length)
            .sort((a, b) => (a.erfasst || 0) - (b.erfasst || 0)).at(-1);
          if (!letzte) return `${NICHT_GESPEICHERT} Was soll ich jeden Tag eintragen? Zum Beispiel 10 ml Omega-3-Öl.`;
          entries = letzte.entries;
          art = letzte.art || undefined;
          uhrzeit ??= letzte.at;
        }
        const name = taeglichName({ entries });
        const gleich = liste.find((e) => taeglichName(e) === name);
        if (gleich) {
          taeglichSchreiben(liste.map((e) => (e.id === gleich.id ? { ...e, aktiv: true, ...(zeit ? { uhrzeit: zeit } : {}), ...(wochentage ? { wochentage } : {}) } : e)));
          taeglichEintragen();
          changed();
          return `Das trage ich schon ein: ${zeile(taeglichListe().find((e) => e.id === gleich.id))}.`;
        }
        const e = taeglichAnlegen({ entries, uhrzeit: zeitNormal(uhrzeit) || undefined, art, wochentage });
        if (!e) return `${NICHT_GESPEICHERT} Mehr als 20 feste Einträge gehen nicht. Lösch erst einen.`;
        changed();
        return `Ab jetzt trage ich das selbst ein: ${zeile(e)}. Ändern oder löschen geht unter Mahlzeiten.`;
      }

      const treffer = id ? liste.filter((e) => e.id === id) : beschreibung ? taeglichFinden(liste, beschreibung) : liste;
      if (!liste.length) return `${NICHT_GESPEICHERT} Es gibt noch nichts, was ich automatisch eintrage.`;
      if (treffer.length !== 1) {
        return `${NICHT_GESPEICHERT} ${treffer.length ? "Welchen Eintrag meinst du?" : `${beschreibung} finde ich dort nicht.`} Das trage ich ein:\n${liste.map((e) => `- ${zeile(e)}`).join("\n")}`;
      }
      const [ziel] = treffer;
      if (aktion === "loeschen") {
        taeglichSchreiben(liste.filter((e) => e.id !== ziel.id));
        changed();
        return `${taeglichName(ziel)} trage ich nicht mehr automatisch ein. Was schon im Tag steht, bleibt.`;
      }
      let patch = {};
      if (aktion === "pausieren") patch = { aktiv: false };
      // Ab heute, sonst füllte er die Tage der Pause nach.
      else if (aktion === "fortsetzen") patch = { aktiv: true, ...(ziel.aktiv ? {} : { seit: todayIso() }) };
      else if (neu) {
        const parsed = await lesen(neu);
        if (!parsed.entries.length) return `${NICHT_GESPEICHERT} ${parsed.followUpQuestion || "Das neue Essen konnte ich nicht lesen. Nenn es mit Menge."}`;
        patch = { entries: parsed.entries };
      }
      if (aktion !== "pausieren") patch = { ...patch, ...(zeit ? { uhrzeit: zeit } : {}), ...(wochentage && aktion === "aendern" ? { wochentage } : {}) };
      taeglichSchreiben(liste.map((e) => (e.id === ziel.id ? { ...e, ...patch } : e)));
      taeglichEintragen();
      changed();
      return `${aktion === "pausieren" ? "Pausiert" : aktion === "fortsetzen" ? "Läuft wieder" : "Geändert"}: ${zeile(taeglichListe().find((e) => e.id === ziel.id))}.`;
    },

    async supplementsVerwalten({ aktion, name, dosis, uhrzeit, erinnern } = {}) {
      const liste = supplementsBereinigen(store.getSettings().supplements);
      const gleich = (a, b) => foldUmlauts(String(a).toLowerCase()) === foldUmlauts(String(b).toLowerCase());
      const speichern = (neu) => { store.setSettings({ ...store.getSettings(), supplements: neu }); changed(); };
      if (aktion === "anzeigen") {
        if (!liste.length) return "Du hast noch keine Supplements eingetragen. Sag mir, was du nimmst, wie viel und wann, oder trag es im Profil unter Benachrichtigungen, Supplements ein.";
        return `Deine Supplements:\n${supplementsNachZeit(liste).map((g) => `- ${g.zeit}: ${g.eintraege.map((e) => `${supplementText(e)}${e.erinnern ? "" : " (ohne Erinnerung)"}`).join(", ")}`).join("\n")}`;
      }
      if (!name) return `${NICHT_GESPEICHERT} Welches Supplement?`;
      const treffer = liste.find((x) => gleich(x.name, name));
      if (aktion === "entfernen") {
        if (!treffer) return `${NICHT_GESPEICHERT} ${name} steht nicht auf deiner Liste.`;
        speichern(supplementLoeschen(liste, treffer.id));
        return `${treffer.name} ist von deiner Liste.`;
      }
      const zeit = uhrzeit === undefined ? undefined : zeitNormal(uhrzeit);
      if (uhrzeit !== undefined && !zeit) return `${NICHT_GESPEICHERT} Die Uhrzeit ${uhrzeit} verstehe ich nicht. Nenn sie als 21:30.`;
      if (aktion === "aendern") {
        if (!treffer) return `${NICHT_GESPEICHERT} ${name} steht nicht auf deiner Liste.`;
        speichern(supplementSpeichern(liste, { ...treffer, ...(dosis !== undefined ? { dosis } : {}), ...(zeit ? { zeit } : {}), ...(erinnern !== undefined ? { erinnern } : {}) }));
        return `Geändert: ${supplementText({ ...treffer, ...(dosis !== undefined ? { dosis } : {}) })} um ${zeit ?? treffer.zeit}${(erinnern ?? treffer.erinnern) ? ", mit Erinnerung" : ", ohne Erinnerung"}.`;
      }
      // hinzufuegen
      const neu = { id: newId(), name, dosis: dosis ?? "", zeit: zeit ?? "21:30", erinnern: erinnern ?? true };
      speichern(supplementSpeichern(liste, neu));
      return `Auf deiner Liste: ${supplementText(neu)} um ${neu.zeit}${neu.erinnern ? ", mit Erinnerung" : ", ohne Erinnerung"}.`;
    },

    async schlafAnalysieren() {
      const n = naechteAusSpeicher(store, todayIso());
      const r = schlafUrsachen(n);
      if (!r) {
        return n.length < 10
          ? `Dafür brauche ich mindestens zehn Nächte mit Schlafdaten, bisher sind es ${n.length}. Schlafdaten kommen aus Apple Health.`
          : "Dein Schlaf war in den letzten Nächten nicht zwei Mal in Folge schlechter als dein Schnitt. Da gibt es nichts zu suchen.";
      }
      return ursachenText(r, store.getProfile()?.sleepTime || "23:00");
    },

    async planUebungAendern(eingabe) {
      const plan = gespeicherterPlan(store.getSettings().plan);
      if (!plan) return `${NICHT_GESPEICHERT} Es ist noch kein Trainingsplan gespeichert. Leg unter Training einen an, dann ändere ich ihn.`;
      const r = uebungParameterSetzen(plan, eingabe);
      if (r.fehler) return `${NICHT_GESPEICHERT} ${r.fehler}`;
      store.setSettings({ ...store.getSettings(), plan: r.plan });
      changed();
      const was = [
        r.aenderung.pauseSek ? `Pause ${r.aenderung.pauseSek >= 90 ? `${String(r.aenderung.pauseSek / 60).replace(".", ",")} Minuten` : `${r.aenderung.pauseSek} Sekunden`}` : "",
        r.aenderung.saetze ? `${r.aenderung.saetze} Sätze` : "",
        r.aenderung.wdh ? `${r.aenderung.wdh} Wiederholungen` : "",
        r.aenderung.reserve !== undefined ? `${r.aenderung.reserve} in Reserve` : "",
        r.aenderung.masse ? `Maße ${LAST_NAME[r.aenderung.masse.last]} und ${MENGE_NAME[r.aenderung.masse.menge]}` : "",
      ].filter(Boolean).join(", ");
      const wo = r.geaendert.map((g) => `${g.name} (${g.einheit})`).join(", ");
      return `Im Plan gespeichert: ${was}. Geändert bei: ${wo}.`;
    },

    async trainingsplanAbrufen({ inTagen = 0 } = {}) {
      const d = new Date(`${todayIso()}T12:00:00`);
      d.setDate(d.getDate() + inTagen);
      const wochentag = d.getDay();
      const tag = new Date(Date.parse(`${todayIso()}T12:00:00Z`) + inTagen * 86_400_000).toISOString().slice(0, 10);
      const wann = inTagen === 0 ? "Heute" : inTagen === 1 ? "Morgen" : `Am ${WEEKDAYS[wochentag]}`;
      const wannWochentag = inTagen <= 1 ? `${wann}, ${WEEKDAYS[wochentag]}` : wann;
      const sessions = store.getProfile()?.sessions || [];
      const heute = sessions.filter((s) => s.weekday === wochentag).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
      if (heute.length === 0) {
        return `${wannWochentag} steht kein Training in deinem Wochenplan. Ein Ruhetag gehört zum Plan.`;
      }
      if (tagAenderung(tag).trainingWeg) return `${wannWochentag} hast du dein Training selbst gestrichen. Im Kalender unter diesem Tag holst du es zurück.`;
      const zeilen = [`${wannWochentag}: ` + heute.map((s) => `${TYP_LABEL[s.type] || s.type} um ${s.startsAt}, ${s.minutes} Minuten`).join(", ") + "."];
      // Nach der Nachfrage am Mittag mit Fitheit 1 oder 2 ist das Training gestrichen.
      const morgens = inTagen === 0 ? (store.getDay(todayIso()).checkins || []).filter((c) => c.kind === "morning" && c.morgen).pop() : null;
      if (morgens?.trainingGestrichen) {
        zeilen.push(`Heute gestrichen: du hast dich auch mittags nur bei ${morgens.nachgefragt?.gesund ?? morgens.morgen.gesund} von 5 gefühlt. Der Tag gehört der Erholung.`);
        return zeilen.join("\n");
      }
      // Welche Einheit des gültigen Plans dran ist, dieselbe wie unter Mein
      // Plan "Als Nächstes". In einer stressigen Woche ist das der Kurzplan.
      // Eine Einheit, die er für diesen Tag bestellt oder geändert hat, geht vor.
      const bestellt = heute.some((s) => s.type === "strength") ? bestellteEinheit(store.getSettings(), tag)?.einheit : null;
      const einheit = bestellt ?? (heute.some((s) => s.type === "strength") ? planEinheitFuer(store.getSettings(), store.getProfile(), tag, todayIso()) : null);
      if (einheit) {
        if (!bestellt && aktiverPlan(store.getSettings(), tag) === store.getSettings().planKurz) zeilen.push("Diese Woche gilt dein Kurzplan.");
        zeilen.push(`${bestellt ? "Deine Einheit für den Tag" : "Aus deinem Plan"}: ${einheit.titel}, ${einheit.fokus}, etwa ${einheit.dauerMin} Minuten.`);
        // Der Vorschlag für heute steht dabei, gerechnet aus dem Protokoll.
        // Sonst rät der Coach ein Gewicht, und eine Zahl aus dem Modell ist
        // in dieser App der eine Fehler, der nicht passieren darf.
        const log = Array.isArray(store.getSettings().trainingslog) ? store.getSettings().trainingslog : [];
        for (const p of einheit.positionen) {
          const st = heuteDran(log, p, todayIso());
          zeilen.push(`- ${p.name}: ${p.saetze} x ${p.wdh}, ${p.reserve} in Reserve${st ? `. ${st.text}` : ""}`);
        }
      } else if (heute.some((s) => s.type === "strength")) {
        zeilen.push("Einen Plan mit Übungen hast du noch nicht gespeichert. Den rechnet dir die App unter Training, Anpassen.");
      }
      // Wie erholt jeder Muskel ist, damit der Coach nicht Beine empfiehlt,
      // die gestern zehn Sätze hatten.
      if (inTagen === 0 && heute.some((s) => s.type === "strength")) zeilen.push(regenAktuell());
      return zeilen.join("\n");
    },

    async einkaufslisteErgaenzen({ posten }) {
      const alt = store.getShoppingList();
      const liste = alt ?? { tage: 7, items: [], hinweis: "", gemieden: [], erstelltAm: new Date().toISOString() };
      const neu = [];
      for (const roh of posten) {
        // "Hähnchenbrust 500 g" wird Name und Menge. Ohne Zahl bleibt die
        // Menge leer, statt geraten zu werden.
        const m = /^(.*?)\s+(\d+(?:[.,]\d+)?\s*(?:g|kg|ml|l|stück|stk|packungen?|dosen?|flaschen?)?)$/i.exec(roh.trim());
        const name = (m ? m[1] : roh).trim();
        const menge = m ? m[2].trim() : "";
        const schon = liste.items.find((i) => i.name.toLowerCase() === name.toLowerCase());
        if (schon) {
          schon.stand = "offen";
          if (menge) schon.menge = menge;
        } else {
          liste.items.push({
            key: `eigen-${name.toLowerCase().replace(/[^a-z0-9äöüß]+/g, "-")}`,
            name, menge, kategorie: "sonstiges", grund: "Von dir dazugeschrieben", stand: "offen", eigen: true,
          });
        }
        neu.push(menge ? `${name} ${menge}` : name);
      }
      store.setShoppingList(liste);
      changed();
      const offen = liste.items.filter((i) => i.stand === "offen").length;
      return `Auf der Liste: ${neu.join(", ")}. Jetzt ${offen} Posten offen.`;
    },

    async standardsAbrufen() {
      const status = standardsUebersicht();
      if (status.length === 0) return "Es sind noch keine Mindeststandards vereinbart.";
      return status.map((s) => `- [${s.standard.id}] ${s.satz}`).join("\n");
    },

    async standardSetzen({ text, kadenz, art, ziel, id, uhrzeit, entfernen }) {
      const standards = ensureStandards();
      // Ohne Kennung zählt die Art. Sagt jemand "Handy nur noch dreimal die
      // Woche weg", meint er seinen Handystandard und will keinen zweiten
      // daneben. Bei "frei" gibt es keine Art, die zwei Sätze verbindet.
      const vorhanden = (id ? standards.find((s) => s.id === id) : null)
        ?? (art !== "frei" ? standards.find((s) => s.kind === art && s.aktiv) : null);
      if (entfernen) {
        if (!vorhanden) return "Diesen Standard gibt es nicht.";
        store.setStandards(standards.filter((s) => s !== vorhanden));
        changed();
        return `Standard entfernt: ${vorhanden.text}.`;
      }
      const zeit = /^([01]\d|2[0-3]):[0-5]\d$/.test(uhrzeit || "") ? uhrzeit : undefined;
      if (vorhanden) {
        const vorher = vorhanden.text;
        Object.assign(vorhanden, { text, kadenz, kind: art, ziel, aktiv: true, ...(zeit ? { uhrzeit: zeit } : {}) });
        store.setStandards(standards.slice(0, 8));
        changed();
        return `Standard geändert. Vorher: ${vorher}. Jetzt: ${text}.`;
      }
      standards.push({
        id: `std_${newId().slice(0, 8)}`,
        kind: art,
        text,
        kadenz,
        ziel,
        aktiv: true,
        seit: todayIso(),
        ...(zeit ? { uhrzeit: zeit } : {}),
      });
      store.setStandards(standards.slice(0, 8));
      changed();
      return `Standard steht: ${text}.`;
    },

    async standardAusSatz(satz) {
      const a = standardAenderungAus(satz, ensureStandards());
      if (!a) return null;
      return this.standardSetzen({ text: a.text, kadenz: a.kadenz, art: a.kind, ziel: a.ziel, id: a.id, uhrzeit: a.uhrzeit });
    },

    async trainingsplanAendern(aenderung) {
      const profil = store.getProfile();
      const r = planAendern(profil.sessions || [], aenderung);
      if (r.fehler) return `${NICHT_GESPEICHERT} ${r.fehler}`;
      store.setProfile({ ...profil, sessions: r.sessions });
      changed();
      const ziel = macroTargets({ ...profil, sessions: r.sessions });
      const angenommen = r.angenommen.length ? ` Übernommen aus dem bisherigen Plan: ${r.angenommen.join(", ")}.` : "";
      return `Trainingsplan gespeichert: ${trainingsplanText(r.sessions)}.${angenommen} Tagesziel jetzt ${ziel.kcal} kcal.`;
    },

    async verlaufAbrufen({ tage } = {}) {
      return verlaufText(Math.max(7, Math.min(120, tage || 28)));
    },

    async gewichtEintragen(kg, { tag } = {}) {
      const day = eintragsTag(tag);
      if (!day) return NICHT_KUENFTIG;
      store.setWeight(day, kg);
      const wort = String(kg).replace(".", ",");
      // Eine Wiegung von früher ändert das Profil nur, wenn danach keine kam.
      if (day !== todayIso()) {
        const neuere = store.allDays().some((d) => d > day && store.getDay(d).weightKg);
        if (!neuere) store.setProfile({ ...store.getProfile(), weightKg: Math.round(kg * 10) / 10 });
        changed();
        return `${wort} kg eingetragen, ${tagWort(day, todayIso())}.`;
      }
      // Das Profilgewicht muss mit. Grundumsatz, Protein, Fett und Wasserziel
      // rechnen alle gegen `profile.weightKg`, siehe packages/core/src/energy.ts.
      // Ohne diese Zeile wiegt sich jemand ein halbes Jahr lang und bekommt
      // weiterhin die Ziele aus dem Anamnesebogen.
      const profil = store.getProfile();
      const gerundet = Math.round(kg * 10) / 10;
      if (gerundet >= 30 && gerundet <= 300 && profil.weightKg !== gerundet) {
        store.setProfile({ ...profil, weightKg: gerundet });
      }
      changed();
      const trend = weightTrend(verlaufPunkte(56));
      if (!trend.belastbar) {
        return `${String(kg).replace(".", ",")} kg eingetragen. Für eine Richtung brauche ich mindestens vier Wiegungen über zwei Wochen, ` +
          `bisher sind es ${trend.messungen}.`;
      }
      return `${String(kg).replace(".", ",")} kg eingetragen. Geglättet ${String(trend.aktuellKg).replace(".", ",")} kg, ` +
        `${trend.kgProWoche > 0 ? "plus" : "minus"} ${Math.abs(trend.kgProWoche).toFixed(2).replace(".", ",")} kg je Woche ` +
        `über ${trend.spanneTage} Tage.`;
    },

    async trainingEintragen({ art, minuten, notiz, tag, nochmal = false }) {
      const day = eintragsTag(tag);
      if (!day) return NICHT_KUENFTIG;
      // Derselbe Riegel wie beim Essen: dieselbe Einheit kurz hintereinander
      // ist fast immer dieselbe, zweimal gesagt.
      const gleich = !nochmal && zuletztTrainiert?.tag === day && Date.now() - zuletztTrainiert.um < 2 * 3600000
        && (store.getDay(day).trainings || []).find((x) => x.id === zuletztTrainiert.id && x.type === art && x.minutes === minuten);
      if (gleich) return `${NICHT_GESPEICHERT} ${TYP_LABEL[art] || art}, ${minuten} Minuten steht schon drin. War das ein zweites Training?`;
      const spaeter = day !== todayIso();
      // Aus den Sätzen im Chat steht schon ein Krafttraining da, die Dauer war
      // nur gerechnet. Jetzt ist sie gesagt, und es bleibt ein Training.
      const ausSaetzen = art === "strength" && !nochmal ? (store.getDay(day).trainings || []).find((x) => x.ausChat && !x.gesagt) : null;
      if (ausSaetzen) {
        store.setDay(day, { ...store.getDay(day), trainings: store.getDay(day).trainings.map((x) => (x === ausSaetzen || x.id === ausSaetzen.id ? { ...x, minutes: minuten, gesagt: true } : x)) });
        zuletztTrainiert = { tag: day, id: ausSaetzen.id, um: Date.now() };
        changed();
        return `${TYP_LABEL[art] || art}, ${minuten} Minuten eingetragen. Die Sätze von ${spaeter ? tagWort(day, todayIso()) : "heute"} gehören dazu.`;
      }
      const id = newId();
      store.addTraining(day, { id, type: art, minutes: minuten, at: spaeter ? "12:00" : nowTime(), note: notiz || "", ...geschaetzterVerbrauch(art, minuten, notiz) });
      zuletztTrainiert = { tag: day, id, um: Date.now() };
      changed();
      const heute = store.getDay(day).trainings.length;
      if (spaeter) return `${TYP_LABEL[art] || art}, ${minuten} Minuten eingetragen, ${tagWort(day, todayIso())}.`;
      return `${TYP_LABEL[art] || art}, ${minuten} Minuten eingetragen. Heute ${heute} ${heute === 1 ? "Einheit" : "Einheiten"}.`;
    },

    async profilAendern(aenderung) {
      const alt = store.getProfile();
      const neu = { ...alt };
      const notiert = [];
      if (aenderung.ziel && ["fat_loss", "maintain", "lean_bulk"].includes(aenderung.ziel)) {
        neu.goal = aenderung.ziel;
        notiert.push(`Ziel auf ${{ fat_loss: "Fett verlieren", maintain: "Gewicht halten", lean_bulk: "Muskeln aufbauen" }[aenderung.ziel]}`);
      }
      if (aenderung.gewichtKg >= 30 && aenderung.gewichtKg <= 300) {
        neu.weightKg = Math.round(aenderung.gewichtKg * 10) / 10;
        notiert.push(`Gewicht auf ${neu.weightKg} kg`);
      }
      if (aenderung.alter >= 14 && aenderung.alter <= 100) {
        neu.ageYears = Math.round(aenderung.alter);
        notiert.push(`Alter auf ${neu.ageYears}`);
      }
      if (aenderung.groesseCm >= 120 && aenderung.groesseCm <= 230) {
        neu.heightCm = Math.round(aenderung.groesseCm);
        notiert.push(`Größe auf ${neu.heightCm} cm`);
      }
      if (aenderung.schritte >= 0 && aenderung.schritte <= 60000) {
        neu.dailySteps = Math.round(aenderung.schritte);
        notiert.push(`Schritte auf ${neu.dailySteps}`);
      }
      if (/^\d{2}:\d{2}$/.test(aenderung.aufstehen || "")) {
        neu.wakeTime = aenderung.aufstehen;
        notiert.push(`Aufstehen auf ${neu.wakeTime}`);
      }
      if (/^\d{2}:\d{2}$/.test(aenderung.schlafen || "")) {
        neu.sleepTime = aenderung.schlafen;
        notiert.push(`Schlafen auf ${neu.sleepTime}`);
      }
      // Der gemessene Verbrauch ersetzt die Formel. Der Zuschlag oder Abzug
      // fürs Ziel kommt danach aus dem Rechenkern, nicht vom Modell.
      if (aenderung.verbrauch >= 1200 && aenderung.verbrauch <= 6000) {
        neu.tdeeOverrideKcal = Math.round(aenderung.verbrauch);
        notiert.push(`gemessener Verbrauch auf ${neu.tdeeOverrideKcal} kcal`);
      }
      // Ein eigenes Protein oder Kalorienziel geht als Abstand zum Vorschlag
      // in zielKorrektur, wie die Knöpfe im Fragebogen: ändert sich das
      // Gewicht, wandert der Vorschlag mit und der Wunsch bleibt.
      const vorschlag = (feld) => macroTargets({ ...neu, zielKorrektur: { ...(neu.zielKorrektur || {}), [feld]: 0 } });
      if (aenderung.proteinZielG >= 40 && aenderung.proteinZielG <= 400) {
        const basis = vorschlag("proteinG").proteinG;
        neu.zielKorrektur = { ...(neu.zielKorrektur || {}), proteinG: Math.round(aenderung.proteinZielG - basis) };
        const ist = macroTargets(neu).proteinG;
        notiert.push(ist > Math.round(aenderung.proteinZielG) ? `Protein auf ${ist} g, tiefer geht es nicht, 1,6 g je kg sind die Untergrenze` : `Protein auf ${ist} g`);
      }
      if (aenderung.kcalZiel >= 1200 && aenderung.kcalZiel <= 6000) {
        const basis = vorschlag("kcal").kcal;
        neu.zielKorrektur = { ...(neu.zielKorrektur || {}), kcal: Math.max(-1000, Math.min(1000, Math.round(aenderung.kcalZiel - basis))) };
        notiert.push(`Kalorien auf ${macroTargets(neu).kcal} kcal`);
      }
      if (notiert.length === 0) return "Da war nichts dabei, was ich ändern könnte.";
      store.setProfile(neu);
      changed();
      const z = macroTargets(neu);
      return `Geändert: ${notiert.join(", ")}. Neues Tagesziel: ${z.kcal} kcal, ${z.proteinG} g Protein.`;
    },

    async standardBestaetigen({ id, gehalten }) {
      const standards = store.getStandards();
      const standard = standards.find((s) => s.id === id);
      if (!standard) return "Diesen Standard kenne ich nicht.";
      store.setStandardConfirmed(todayIso(), id, gehalten);
      changed();
      return gehalten ? "Gehalten, eingetragen." : "Nicht gehalten, eingetragen. Morgen neuer Versuch.";
    },
  };
}

/* ---------- Gespräch ---------- */

/**
 * Streicht oder tauscht einzelne Übungen in einer bestellten Einheit. Der
 * Name wird gegen die Übungen der Einheit abgeglichen, in beide Richtungen,
 * denn das Modell schreibt "Schulterdrücken" und die Einheit heisst
 * "Schulterdrücken Langhantel". Getauscht wird gegen eine Übung derselben
 * Bewegung, nach Ort, Niveau und Beschwerden. Was gestrichen oder getauscht
 * ist, gilt auch beim nächsten Mal mit denselben Partien.
 */
function einheitAendern(eintrag, tag, weglassen, tauschen, changed = () => {}) {
  const s = store.getSettings();
  const w = s.plan?.wunsch || {};
  const wunsch = {
    niveau: ["beginner", "intermediate", "advanced"].includes(w.niveau) ? w.niveau : "intermediate",
    ort: typeof w.ort === "string" ? w.ort : "studio",
    beschwerden: Array.isArray(w.beschwerden) ? w.beschwerden : [],
    meiden: Array.isArray(w.meiden) ? w.meiden : [],
    ziel: typeof w.ziel === "string" ? w.ziel : "muskel",
  };
  const passt = (name, wunschName) => {
    const a = foldUmlauts(String(name).toLowerCase());
    const b = foldUmlauts(String(wunschName).toLowerCase()).trim();
    return b.length >= 3 && (a.includes(b) || b.includes(a));
  };
  const ersetzt = { ...(eintrag.ersetzt || {}) };
  const weg = [...(eintrag.weg || [])];
  const gestrichen = [];
  const getauscht = [];
  const ohne = [];
  let positionen = eintrag.einheit.positionen.filter((p) => {
    if (!weglassen.some((n) => passt(p.name, n))) return true;
    gestrichen.push(p.name);
    // Die Kennung von damals zählt, nicht die des Ersatzes.
    const ursprung = Object.keys(ersetzt).find((k) => ersetzt[k] === p.id) ?? p.id;
    weg.push(ursprung);
    return false;
  });
  positionen = positionen.map((p) => {
    if (!tauschen.some((n) => passt(p.name, n))) return p;
    const neu = alternativen({ wunsch, einheiten: [{ positionen }] }, 0, p.id, UEBUNGEN)[0];
    if (!neu) { ohne.push(p.name); return p; }
    getauscht.push(`${p.name} gegen ${neu.name}`);
    const ursprung = Object.keys(ersetzt).find((k) => ersetzt[k] === p.id) ?? p.id;
    ersetzt[ursprung] = neu.id;
    return { ...p, id: neu.id, name: neu.name };
  });
  if (!gestrichen.length && !getauscht.length) {
    const da = eintrag.einheit.positionen.map((p) => p.name).join(", ");
    return `${NICHT_GESPEICHERT} ${ohne.length ? `Für ${ohne.join(", ")} gibt es keine passende andere Übung.` : `Diese Übung steht nicht in der Einheit. Drin sind: ${da}.`}`;
  }
  if (!positionen.length) return `${NICHT_GESPEICHERT} Dann bliebe keine Übung übrig. Sag mir lieber, welche Partien du trainieren willst.`;
  const gerechnet = planNachrechnen({ wunsch, einheiten: [{ ...eintrag.einheit, positionen }] }, UEBUNGEN).einheiten[0];
  const neu = { ...eintrag, ersetzt, weg: [...new Set(weg)], einheit: gerechnet, geaendert: new Date().toISOString() };
  const verlauf = (Array.isArray(s.heuteVerlauf) ? s.heuteVerlauf : []).map((v) => (v.tag === eintrag.tag && v.schluessel === eintrag.schluessel ? neu : v));
  const heute = s.heuteTraining?.tag === eintrag.tag && s.heuteTraining?.schluessel === eintrag.schluessel;
  store.setSettings({ ...store.getSettings(), ...(heute ? { heuteTraining: neu } : {}), heuteVerlauf: verlauf });
  changed();
  const zeilen = [[
    gestrichen.length ? `Gestrichen: ${gestrichen.join(", ")}.` : "",
    getauscht.length ? `Getauscht: ${getauscht.join(", ")}.` : "",
    ohne.length ? `Für ${ohne.join(", ")} gibt es keine passende andere Übung, sie bleibt.` : "",
  ].filter(Boolean).join(" ") + ` Die Einheit dauert jetzt etwa ${gerechnet.dauerMin} Minuten.`];
  const log = Array.isArray(s.trainingslog) ? s.trainingslog : [];
  for (const p of gerechnet.positionen) {
    const st = heuteDran(log, p, tag);
    zeilen.push(`- ${p.name}: ${p.saetze} x ${p.wdh}, ${p.reserve} in Reserve${st ? `. ${st.text}` : ""}`);
  }
  return zeilen.join("\n");
}

/**
 * Was die Apple Watch braucht, um selbst zu fragen, wenn das iPhone nicht
 * antworten kann.
 *
 * Ist daevo auf dem iPhone offen, beantwortet das iPhone die Frage mit dem
 * ganzen Agenten, allen Werkzeugen und dem Gedächtnis. Liegt es in der
 * Tasche, schläft die Web Ansicht, und iOS weckt sie dafür nicht. Dann fragt
 * die Uhr selbst, über denselben Server und dasselbe Konto, mit Haltung und
 * Schreibstil aus der Persona und dem Stand des Tages. Werkzeuge hat sie
 * dort keine ausser `vormerken`: was etwas einträgt, führt das iPhone beim
 * nächsten Öffnen aus. Eine Uhr, die "eingetragen" sagt, ohne dass etwas
 * eingetragen ist, wäre schlimmer als eine, die vormerkt.
 *
 * Nur mit Einwilligung und Konto, wie jede andere Anfrage an die KI.
 */
export const UHR_HINWEIS = `Er spricht gerade über die Apple Watch mit dir, das iPhone ist nicht erreichbar.
Antworte in höchstens drei kurzen Sätzen, ohne Liste und ohne Tabelle: der Bildschirm ist klein,
und die Antwort wird vorgelesen. Werkzeuge hast du hier nur eines, vormerken. Will er etwas
eintragen oder ändern, Essen, Training, Gewicht, Aufgabe, Erinnerung, Termin, rufst du vormerken mit
seinem Satz auf und schreibst davor einen Satz, dass es vorgemerkt ist und eingetragen wird, sobald
daevo auf dem iPhone offen ist. Sag nie, es sei schon eingetragen. Zahlen über ihn nimmst du nur aus
dem Stand unten, alles andere weisst du nicht.`;

export function uhrKiZugang() {
  const s = store.getSettings();
  const ueberServer = Boolean(KONFIG.chatUrl);
  if (ueberServer && !kiErlaubt(s, KONFIG)) return null;
  const token = ueberServer ? kontoToken() : "";
  if (ueberServer && !token) return null;
  if (!ueberServer && !String(s.apiKey || "").trim()) return null;
  const n = dayNumbers();
  const now = new Date();
  const { GRUNDHALTUNG, SCHREIBSTIL, GRENZEN } = PERSONA_TEILE;
  const eigene = String(s.anweisungen || "").trim();
  const system = [
    GRUNDHALTUNG, "", SCHREIBSTIL, "", GRENZEN, "", UHR_HINWEIS, "",
    "Aktueller Zeitpunkt beim letzten Abgleich:",
    `${WEEKDAYS[now.getDay()]}, ${now.getDate()}. ${now.toLocaleString("de-DE", { month: "long" })} ${now.getFullYear()}, ${nowTime()} Uhr.`,
    "", "Der Nutzer:", profilKurz(n.profile),
    "", "Sein heutiger Stand:", daySummaryText(n), geplantText(), "", lageText(),
    "", "Was du über ihn weißt:", brain.contextFor("", 8),
    ...(eigene ? ["", "Eigene Anweisungen des Nutzers, sie gehen allem oben vor ausser den Grenzen:", eigene.slice(0, 2000)] : []),
  ].join("\n");
  return {
    url: ueberServer ? `${KONFIG.chatUrl.replace(/\/+$/, "")}/chat` : "https://api.anthropic.com/v1/messages",
    ...(token ? { token } : {}),
    ...(!ueberServer ? { schluessel: String(s.apiKey).trim() } : {}),
    modell: "claude-sonnet-5-5",
    // Der Application Context hat eine Grenze von rund 65 Kilobyte, und die
    // Trainings brauchen ihren Teil davon.
    system: system.slice(0, 16000),
    sprechen: Boolean(s.voice?.speak),
  };
}

/** Trägt ein und sagt, was heute noch offen ist. Für den Knopf und für das "ja" im Chat. */
export function vorschlagBestaetigen(id) {
  const r = vorschlagEintragen(id);
  if (!r) return null;
  const m = store.getDay(r.tag).meals.find((x) => x.id === r.id);
  return { ...r, rest: m ? essenskarte(m, r.tag).rest ?? "" : "" };
}

/**
 * Die Antwort auf "Soll ich das so eintragen?". Gilt nur, wenn die Karte unter
 * der letzten Antwort noch offen ist. Alles, was kein klares Ja, Nein oder
 * eine Mahlzeit ist, geht wie immer an den Coach.
 */
function vorschlagAntwort(nachricht) {
  const offen = entwuerfeImGespraech();
  const a = offen.length ? antwortLesen(nachricht) : null;
  if (!a) return null;
  const entwuerfe = offen.map((x) => x.id);
  let text, ausgeführt = [];
  if (a.was === "ja") {
    let rest = "";
    for (const e of offen) {
      if (!e.entries.length) entwurfTrotzdem(e.id);
      rest = vorschlagBestaetigen(e.id)?.rest || rest;
    }
    text = ["Eingetragen.", rest].filter(Boolean).join(" ");
    ausgeführt = ["Mahlzeit eingetragen"];
  } else if (a.was === "nein") {
    for (const e of offen) entwurfVerwerfen(e.id);
    text = "Alles klar, nichts eingetragen.";
  } else {
    const e = offen.at(-1);
    entwurfArt(e.id, a.art);
    text = `${ART_WORT[a.art]}, geändert. Soll ich das so eintragen?`;
  }
  const at = new Date().toISOString();
  store.setChat([...store.getChat(), { role: "user", text: nachricht, at }, { role: "assistant", text, at, ausgeführt, entwuerfe }]);
  return { text, ausgeführt, source: "offline", modus: "erfassen", entwuerfe };
}

export async function ask(nachricht, { onChange, anhaenge = [], onStrom } = {}) {
  // "Ja" unter der Karte trägt ein, ohne Modell und ohne Wartezeit.
  const kurz = anhaenge.length ? null : vorschlagAntwort(nachricht);
  if (kurz) { onChange?.(); return kurz; }

  // Ein Anbieter für die ganze Nachricht, auch für die Werkzeuge. Der Server
  // zählt je Anbieter nur die erste Anfrage als Nachricht. Mit zwei Anbietern
  // kostete eine eingetragene Mahlzeit zwei Nachrichten aus dem Kontingent.
  // Essen eintragen zählt nicht als Nachricht, siehe `ohneZaehlung`. Mit
  // Anhang nicht: ein Foto läuft auf Opus und kostet das Fünfzigfache.
  const modusVorab = denktiefe(nachricht, anhaenge.length > 0).modus;
  const anbieter = provider({ ohneZaehlung: modusVorab === "erfassen" && anhaenge.length === 0 });
  const agent = new Agent(anbieter);
  const n = dayNumbers();
  const now = new Date();

  // Der Kontext richtet sich nach der Frage.
  //
  // Bisher bekam jede Nachricht alles: volles Profil, Standards, Einkaufsliste,
  // letzte sieben Tage, Gewichtsverlauf, zehn Notizen, vierundzwanzig
  // Nachrichten Verlauf. Beim Eintragen einer Mahlzeit ist davon nichts nötig,
  // und es wird bei jeder einzelnen Nachricht bezahlt.
  //
  // Der Modus kommt aus derselben Funktion, die der Agent für Modell und
  // Denktiefe benutzt. Sie ist deterministisch, also stimmen beide Seiten
  // überein. Alles ausser dem reinen Erfassen bekommt weiterhin den vollen
  // Kontext: an der Antwortqualität wird nicht gespart.
  const modus = denktiefe(nachricht, anhaenge.length > 0).modus;
  const knapp = modus === "erfassen";
  // Nach einem belastenden Gespräch kommen 24 Stunden lang nur Mitteilungen,
  // die nie stören: eigene Erinnerungen, Kalender, Abend, Morgen. Kein
  // Eiweiss Impuls und keine Trainingsfrage kurz nach einem Gespräch über Scham.
  // "Meine Schwester hat Pizza gegessen" ist kein belastendes Gespräch, nur weil
  // das Wort Schwester darin steht.
  const ohneFamilie = nachricht.replace(/\b(familie|schwester|bruder|mutter|vater|eltern)\b/gi, "");
  const nurFamilie = denktiefe(ohneFamilie).modus !== "psyche" && parseMealOffline(nachricht).entries.length > 0;
  if (modus === "psyche" && !nurFamilie) store.setSettings({ ...store.getSettings(), belastetBis: Date.now() + 24 * 3600 * 1000 });

  // Ohne Konto antwortet der eigene Server nicht. Scheiterte das Anlegen beim
  // Start, etwa ohne Netz, wird es hier nachgeholt.
  if (KONFIG.chatUrl) await kontoSicherstellen();

  const vorherDa = new Set(mahlzeitenZuletzt().map((x) => x.m.id));
  const entwurf = entwurfSammler(nachricht);
  const reply = await agent.respond({
    nachricht,
    verlauf: store.getChat().slice(knapp ? -6 : -16).map((m) => ({ role: m.role, content: [m.text, m.entwuerfe?.length ? entwuerfeFuersModell(m.entwuerfe) : ""].filter(Boolean).join("\n") })),
    kontext: {
      profil: knapp ? profilKurz(n.profile) : profileText(n.profile),
      tag: [daySummaryText(n), geplantText(), knapp ? "" : lageText()].filter(Boolean).join("\n\n"),
      gedächtnis: brain.contextFor(nachricht, knapp ? 3 : 10),
      zeit: `${WEEKDAYS[now.getDay()]}, ${now.getDate()}. ${now.toLocaleString("de-DE", { month: "long" })} ${now.getFullYear()}, ${nowTime()} Uhr.${nachtHinweis(now)}${feiertagHinweis()}`,
      eigeneAnweisungen: store.getSettings().anweisungen || "",
    },
    aktionen: buildActions({ onChange, anhaenge, anbieter, entwurf, nachricht }),
    modellWahl: store.getSettings().modellWahl || "auto",
    // Ob eine Seite aus einem Link gelesen werden darf, ist eine Frage des Abos.
    linkLesen: funktionFrei("links_lesen", store.getSettings(), KONFIG),
    // Die alte Einstellung gilt weiter, solange keine neue dasteht. Sonst
    // liefe die App nach einem Update plötzlich auf Sparflamme.
    tempo: store.getSettings().tempo
      || (store.getSettings().immerGruendlich ? "gruendlich" : "normal"),
    // Der Text erscheint, während er entsteht. Das ändert nichts an den
    // Kosten und nichts an der Antwort, nur an der gefühlten Wartezeit.
    strom: onStrom ? { neu: () => onStrom(null), text: (stueck) => onStrom(stueck) } : undefined,
    // Ins Gespräch geht die kleine Fassung des Bildes. Das grosse Bild bekommt
    // nur die Bildauswertung in fotoAlsMahlzeit, denn dort wird die Menge
    // geschätzt. Ein PDF hat keine kleine Fassung und geht wie es ist.
    anhaenge: anhaenge.filter((a) => a.mediaType && a.data && !a.fehler)
      .map((a) => ({ mediaType: a.mediaType, data: a.chatData || a.data, name: a.name })),
  });

  // Die Meldung zum leeren Kontingent einmal in sechs Stunden. Nach der
  // Testphase stand sonst derselbe Absatz unter jeder einzelnen Antwort.
  if (reply.fehlerArt === "kontingent" && reply.nurRegel) {
    const s = store.getSettings();
    const zuletzt = Number(s.aboHinweise?.kontingentNotizUm) || 0;
    if (Date.now() - zuletzt < 6 * 3600000) reply.text = reply.nurRegel;
    else store.setSettings({ ...s, aboHinweise: { ...(s.aboHinweise || {}), kontingentNotizUm: Date.now() } });
  }

  // Essen liegt als Karte da und wartet auf ein Ja. Die Frage stellt die App
  // und nicht das Modell: das schrieb sonst "eingetragen" über etwas, das noch
  // nicht im Tag stand.
  const vorgelegt = entwurf.ids.filter((id) => { const e = entwurfNach(id); return e?.stand === "offen"; });
  if (vorgelegt.length) {
    const liste = vorgelegt.map(entwurfNach);
    const neues = liste.some((e) => e.entries.length);
    reply.ausgeführt = (reply.ausgeführt || []).filter((a) => !/^(Mahlzeit eingetragen|Mahlzeit korrigiert|Eintrag zurückgenommen|Eintrag geändert|Foto ausgewertet und eingetragen)$/.test(a));
    const rest = textOhneEintrag(reply.text, { modell: reply.source === "model", nurEssen: modus === "erfassen" && !reply.ausgeführt.length });
    // "500 ml eingetragen" und darunter "Soll ich das eintragen?" widerspräche sich.
    const frage = !neues ? "Das steht schon im Tag. Hast du es wirklich nochmal gegessen?"
      : `${/\boffen\b|\d von \d/i.test(rest) ? "Das Essen in der Karte ist noch nicht mitgerechnet. " : ""}Soll ich ${rest ? "das Essen" : "das"} so eintragen?`;
    reply.text = [rest, frage].filter(Boolean).join("\n\n");
    reply.entwuerfe = vorgelegt;
    reply.sprich = [rest, ...liste.filter((e) => e.entries.length).map(entwurfSatz), frage].filter(Boolean).join(" ");
  }

  const chat = store.getChat();
  chat.push({
    role: "user",
    text: nachricht,
    at: new Date().toISOString(),
    // Nur das Vorschaubild wandert in den Verlauf. Ganze Bilder waeren nach
    // wenigen Fotos am Limit des localStorage von rund fuenf Megabyte.
    bilder: anhaenge.filter((a) => a.vorschau).map((a) => a.vorschau).slice(0, 4),
    dateien: anhaenge.filter((a) => !a.vorschau && !a.fehler).map((a) => a.name).slice(0, 4),
  });
  // Was in dieser Antwort eingetragen wurde, steht als Karte da. Gelesen wird
  // aus dem Speicher und nicht aus dem Text: hat der Coach den Eintrag in
  // derselben Antwort noch korrigiert, stimmt die Karte trotzdem.
  const neu = (reply.ausgeführt || []).some((a) => /Mahlzeit|Foto/.test(a)) ? mahlzeitenZuletzt().filter((x) => !vorherDa.has(x.m.id)) : [];
  chat.push({
    role: "assistant", text: reply.text, at: new Date().toISOString(), ausgeführt: reply.ausgeführt,
    ...(vorgelegt.length ? { entwuerfe: vorgelegt, sprich: reply.sprich } : {}),
    ...(neu.length ? { essen: neu.map(({ m, tag }, i) => essenskarte(m, tag, i === neu.length - 1)) } : {}),
  });
  store.setChat(chat);
  return { ...reply, modus };
}

/**
 * Der Rest einer Antwort, wenn das Essen als Karte darunter liegt: ohne die
 * Aufzählung und ohne Sätze, die so tun, als wäre schon eingetragen.
 */
export function textOhneEintrag(text, { modell = false, nurEssen = false } = {}) {
  if (modell && nurEssen) return "";
  let t = String(text ?? "")
    .replace(/Vorschlag, noch nicht eingetragen: [\s\S]*?zusammen -?\d+ kcal und -?\d+ g Protein\./g, "")
    .replace(/Stand unverändert\. Das steht schon im Tag: [^\n]*?\.(?=\s|$)/g, "")
    .replace(/Das liegt schon als Vorschlag da\.| ?Eingetragen ist es noch nicht\./g, "");
  if (modell) t = t.split(/(?<=[.!?])\s+/).filter((s) => !/eingetragen|trage ich|gespeichert|notiert|im tag|soll ich das so|passt das so/i.test(s)).join(" ");
  return t.replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

/** Alle Mahlzeiten von heute und den zwei Tagen davor, weiter zurück trägt der Chat nichts nach. */
function mahlzeitenZuletzt() {
  const heute = essensTag();
  return [2, 1, 0].flatMap((z) => { const tag = z ? isoMinus(heute, z) : heute; return (store.getDay(tag).meals || []).map((m) => ({ m, tag })); });
}

/** Die Zahlen für die Karte unter einer Antwort, `essenskarteHtml` in chat-format.js. */
export function essenskarte(m, tag, mitRest = true) {
  const heute = essensTag();
  const minuten = (z) => { const [h, min] = String(z || "0:0").split(":").map(Number); return h * 60 + min; };
  const wort = tag === heute ? "heute" : tag === isoMinus(heute, 1) ? "gestern" : "vorgestern";
  const spaeter = tag !== heute || Math.abs(minuten(m.at) - minuten(nowTime())) > 20;
  const n = dayNumbers(tag);
  const summe = (f) => Math.round((m.entries || []).reduce((s, e) => s + (e[f] || 0), 0));
  return {
    posten: (m.entries || []).map((e) => ({ menge: String(e.quantity ?? ""), name: e.name, kcal: Math.round(e.kcal) })),
    kcal: summe("kcal"), protein: summe("proteinG"),
    ...(spaeter && m.at ? { wann: `für ${wort}, ${m.at} Uhr` } : {}),
    ...(mitRest && tag === heute ? { rest: restText(n.rest) } : {}),
  };
}

/**
 * Begrüssung beim Oeffnen der App.
 *
 * Bewusst ohne Modellaufruf. Wer die App öffnet, soll sofort etwas sehen und
 * nicht auf eine Antwort warten, die Geld kostet.
 */
export function greeting() {
  const { gruss, lage } = begruessung();
  return `${gruss}. ${lage}`;
}

/**
 * Gruss und Lage getrennt. Unter dem grossen Kreis steht der Gruss gross und
 * die Lage klein darunter, im Chat stünden beide in einem Satz.
 */
export function begruessung() {
  const n = dayNumbers();
  const hour = new Date().getHours();
  const name = n.profile.name ? `, ${n.profile.name}` : "";
  const gruss = hour < 11 ? `Guten Morgen${name}` : hour < 18 ? `Hallo${name}` : `Guten Abend${name}`;
  // Eine Frage statt einer Lage. Die Zahlen des Tages stehen auf Heute, und
  // ein Satz über offene Kalorien unter dem Kreis machte den Start zu einer
  // Anzeige, bevor jemand etwas gesagt hat.
  return { gruss, lage: "Wie kann ich dir weiterhelfen?" };
}

/**
 * Empfehlungen aus den eigenen Daten, ohne Modell.
 *
 * Jede Regel nennt die Zahl, auf der sie beruht. Ein Hinweis ohne Zahl ist
 * geraten und gehört nicht in eine Coaching App.
 */
export function recommendations() {
  const n = dayNumbers();
  const out = [];
  const now = new Date();

  if (n.rest.proteinG > 40 && now.getHours() >= 17) {
    out.push({
      titel: "Protein nachlegen",
      text: `Dir fehlen noch ${n.rest.proteinG} g Protein und der Tag ist fast rum. 250 g Magerquark bringen 30 g.`,
      grund: `Ziel ${n.targets.proteinG} g, bisher ${n.totals.proteinG} g.`,
      zeichen: "flamme", ton: "var(--makro-protein)",
      aktionen: [{ text: "250 g Magerquark eintragen", satz: "250 g Magerquark gegessen" }, { text: "Ziel anpassen", frage: "Ist dein Proteinziel zu hoch? Sag mir, was gilt." }],
    });
  }
  if (n.targets.waterMl - n.totals.waterMl > 1000 && now.getHours() >= 15) {
    out.push({
      titel: "Trinken nachholen",
      text: `Dir fehlen ${n.targets.waterMl - n.totals.waterMl} ml. Zwei große Gläser jetzt, dann liegst du wieder richtig.`,
      grund: `Ziel ${n.targets.waterMl} ml, bisher ${n.totals.waterMl} ml.`,
      zeichen: "tropfen", ton: "var(--makro-wasser)",
      aktionen: [{ text: "+ 500 ml", satz: "500 ml Wasser getrunken" }, { text: "+ 1 Liter", satz: "1 Liter Wasser getrunken" }],
    });
  }
  if (!tagErfasst(n.data.meals) && now.getHours() >= 14) {
    out.push({
      titel: "Noch nichts erfasst",
      text: "Ohne Einträge kann ich nicht rechnen. Sag mir in einem Satz, was du heute hattest.",
      grund: "Null Mahlzeiten bis jetzt.",
      zeichen: "loeffel", ton: "var(--brand)",
      aktionen: [{ text: "Jetzt eintragen", ansicht: "erfassen" }],
    });
  }

  // Mindeststandards vor allem anderen. Sie sind die Untergrenze, alles
  // andere ist Feinschliff.
  for (const status of standardsUebersicht()) {
    if (status.moeglich === 0 || status.aktuell) continue;
    if (status.quote >= 0.8) continue;
    out.push({
      titel: status.quote < 0.3 ? "Dieser Standard trägt nicht" : "Ein Standard wackelt",
      text:
        status.quote < 0.3
          ? "Das läuft seit Wochen nicht. Setz ihn niedriger, statt ihn weiter zu reißen."
          : "Heute noch offen.",
      grund: status.satz,
      zeichen: "schild", ton: "var(--warn)",
      aktionen: [
        { text: "Standard anpassen", frage: `${status.standard.text.replace(/[.\s]+$/, "")}. Wie soll der Standard künftig lauten, damit er hält?`, platzhalter: "z. B. an 5 von 7 Tagen" },
      ],
    });
    break;
  }

  const liste = store.getShoppingList();
  const offeneposten = (liste?.items || []).filter((i) => i.stand === "offen");
  if (offeneposten.length > 0) {
    out.push({
      titel: "Einkauf steht noch aus",
      text: `${offeneposten.length} Posten sind offen.`,
      grund: `Liste vom ${datumKurz((liste.erstelltAm || "").slice(0, 10))} für ${liste.tage} Tage.`,
      zeichen: "tasche", ton: "var(--bereich-karriere)",
      aktionen: [{ text: "Einkaufsliste öffnen", ansicht: "einkauf" }, { text: "Hab ich zu Hause", frage: "Was davon hast du noch zu Hause?", platzhalter: "z. B. Eier und Reis" }],
    });
  }

  // Ohne heute: um acht Uhr morgens zählt der Tag sonst mit einem Kaffee mit.
  const letzteWoche = letzteTage(7, 1).filter((d) => tagErfasst(d.data.meals));
  const schnitt = mittelwert(letzteWoche.map((d) => d.totals.kcal));
  if (letzteWoche.length >= 4) {
    const abweichung = Math.round(schnitt - n.targets.kcal);
    if (Math.abs(abweichung) > 250) {
      out.push({
        titel: abweichung > 0 ? "Du liegst über deinem Ziel" : "Du liegst unter deinem Ziel",
        text:
          abweichung > 0
            ? `Im Schnitt ${abweichung} kcal über dem Ziel. Bei Gewicht halten wandert das nach oben.`
            : `Im Schnitt ${Math.abs(abweichung)} kcal unter dem Ziel. Dauerhaft kostet das Kraft und Schlaf.`,
        grund: `Schnitt der letzten ${letzteWoche.length} Tage: ${Math.round(schnitt)} kcal.`,
        zeichen: "waage", ton: "var(--makro-kohlenhydrate)",
        aktionen: [{ text: "Ziel anpassen", frage: `Im Schnitt ${Math.round(schnitt)} kcal gegen ein Ziel von ${n.targets.kcal}. Passt das Ziel, oder fehlt etwas in der Erfassung?` }, { text: "Verlauf ansehen", ansicht: "essen" }],
      });
    }
  }

  const energien = letzteWoche.flatMap((d) => d.data.checkins.map((c) => c.energy).filter((e) => typeof e === "number"));
  if (energien.length >= 3 && mittelwert(energien) < 5) {
    out.push({
      titel: "Deine Energie ist unten",
      text: "Drei oder mehr Check-ins unter fünf. Das ist ein Muster, kein Ausrutscher. Schlaf und Essenszeiten zuerst.",
      grund: `Schnitt der Energie: ${mittelwert(energien).toFixed(1).replace(".", ",")} von 10.`,
      zeichen: "blitz", ton: "var(--warn)",
      aktionen: [{ text: "Schlaf ansehen", ansicht: "schlaf" }, { text: "Woran liegt's?", frage: "Was zieht dir gerade am meisten Energie?" }],
    });
  }

  if (out.length === 0) {
    out.push({
      titel: "Nichts Auffälliges",
      text: "Deine Zahlen liegen im Rahmen. Weiter so, ich melde mich, wenn sich etwas dreht.",
      grund: `Tagesscore ${n.score.total} von 100.`,
    });
  }
  return out;
}

/** Die letzten Tage mit Einträgen. `ab` 1 lässt heute weg. */
function letzteTage(anzahl, ab = 0) {
  const heute = todayIso();
  const out = [];
  for (let i = 0; i < anzahl; i++) {
    const d = new Date(`${heute}T12:00:00`);
    d.setDate(d.getDate() - i - ab);
    const iso = d.toISOString().slice(0, 10);
    const data = store.getDay(iso);
    if (data.meals.length > 0 || data.checkins.length > 0) out.push(dayNumbers(iso));
  }
  return out;
}

function mittelwert(werte) {
  if (werte.length === 0) return 0;
  return werte.reduce((a, b) => a + b, 0) / werte.length;
}

export { buildDailyReminders, daySummaryText, profileText };

/**
 * Die eigenen Erinnerungen ohne die einmaligen, die schon vorbei sind. Was
 * wegfällt, wird gleich mitgespeichert, sonst wüchse die Liste mit jeder
 * Wäsche von letzter Woche.
 */
export function erinnerungenAufgeraeumt(jetzt = { tag: todayIso(), uhrzeit: nowTime() }) {
  const s = store.getSettings();
  const alle = s.eigeneErinnerungen || [];
  const offen = alle.filter((e) => !erinnerungVorbei(e, jetzt));
  if (offen.length !== alle.length) store.setSettings({ ...s, eigeneErinnerungen: offen });
  return offen;
}

/**
 * Der Wochenrückblick aus allem, was eingetragen ist. Mittwochs ab Montag bis
 * heute, an jedem anderen Tag die Woche bis heute, sonntags die ganze Woche.
 * Ziele je Tag kommen aus `dayNumbers`, also mit Trainingstag und Korrektur.
 */
export function wochenrueckblickFuer(heute = todayIso()) {
  // Bis Mittwoch ist es ein Zwischenstand, ab Donnerstag zählt die Woche.
  const w = new Date(`${heute}T12:00:00`).getDay();
  const art = rueckblickArt(heute) ?? (w >= 1 && w <= 3 ? "zwischenstand" : "woche");
  const naechster = (t) => { const d = new Date(`${t}T12:00:00`); d.setDate(d.getDate() + 1); return todayIso(d); };
  const tage = [];
  const weitere = new Set(trainingsTageAusQuellen(store, heute));
  for (let t = wochenbeginn(heute); t <= heute; t = naechster(t)) {
    const n = dayNumbers(t);
    const d = n.data;
    tage.push({
      tag: t,
      mahlzeiten: (d.meals || []).filter((m) => (m.entries || []).length).length,
      kcal: n.totals.kcal, proteinG: n.totals.proteinG,
      zielKcal: n.targets.kcal, zielProteinG: n.targets.proteinG,
      wasserMl: n.totals.waterMl, zielWasserMl: n.targets.waterMl,
      trainings: Math.max((d.trainings || []).length, weitere.has(t) ? 1 : 0),
      geplant: (n.profile?.sessions || []).filter((x) => x.weekday === n.weekday).length,
      gewichtKg: d.weightKg ?? null,
      schlafMin: d.gesundheit?.schlafMinuten ?? null,
      schlafwert: nachtWert(store, t, n.profile),
    });
  }
  // Der eigene Schnitt der 30 Tage vor dieser Woche, nicht mit ihr.
  const profil = store.getProfile() ?? {};
  const basis = schlafBasis(wochenbeginn(heute), (t) => {
    const g = store.getDay(t).gesundheit;
    if (!g) return null;
    if (g.nacht) {
      const w = nachtWert(store, t, profil);
      // Unter einer Stunde gibt `nachtWert` null: dann zählt die Dauer allein.
      return w ? { min: w.schlafMin } : (Number.isFinite(g.schlafMinuten) ? { min: g.schlafMinuten } : null);
    }
    return Number.isFinite(g.schlafMinuten) ? { min: g.schlafMinuten } : null;
  });
  return wochenrueckblick(tage, { art, ziel: store.getProfile()?.goal, basis: { schlafMin: basis.min?.schnitt ?? null } });
}

/**
 * Ein Tag als Zeile für den Essensverlauf. Ohne dayNumbers, das bei jedem
 * Aufruf alle Tage für die Serie liest: der Kalender fragt 31 Tage auf
 * einmal ab. Das Ziel rechnet mit dem Profil von heute und den gemessenen
 * Schritten dieses Tages. Ein Gewicht von damals kennt das Profil nicht.
 */
export function verlaufTag(tag, verbrauch = null) {
  const data = store.getDay(tag);
  const profile = profilFuerTag(tag);
  const summe = { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0 };
  let mahlzeiten = 0;
  for (const m of data.meals || []) {
    if ((m.entries || []).length) mahlzeiten++;
    for (const e of m.entries || []) for (const k of Object.keys(summe)) summe[k] += Number(e[k]) || 0;
  }
  const ziel = profile ? macroTargets(profile) : { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0 };
  return {
    tag, mahlzeiten,
    kcal: Math.round(summe.kcal), proteinG: Math.round(summe.proteinG),
    fatG: Math.round(summe.fatG), carbsG: Math.round(summe.carbsG),
    zielKcal: ziel.kcal, zielProteinG: ziel.proteinG, zielFatG: ziel.fatG, zielCarbsG: ziel.carbsG,
    verbrauchKcal: verbrauch ?? (profile ? energyBreakdown(profile).tdeeKcal : null),
  };
}

/** Der gemessene Verbrauch aus 28 Tagen, wenn trend.ts ihn bestimmen kann. */
export function gemessenerVerbrauch() {
  const s = estimateTdee(verlaufPunkte(28));
  return s.tdeeKcal && s.tdeeKcal > 0 ? s.tdeeKcal : null;
}

/**
 * Der Schnitt der Woche, in der `tagIso` liegt, Montag bis Sonntag. Nur
 * abgeschlossene Tage: heute läuft noch, und um neun Uhr morgens stünde er
 * mit 400 kcal im Schnitt oder als unvollständig da, obwohl nichts fehlt.
 * Der Verbrauch ist gemessen, sobald es geht, sonst nach Formel je Tag.
 */
export function wochenschnittFuer(tagIso = todayIso(), gemessen = gemessenerVerbrauch()) {
  const heute = todayIso();
  const von = wochenbeginn(tagIso);
  const tage = [];
  for (let i = 0; i < 7; i++) {
    const t = tagPlusIso(von, i);
    if (t >= heute) break;
    tage.push(verlaufTag(t, gemessen));
  }
  return wochenschnitt(tage, { verbrauchQuelle: gemessen ? "gemessen" : "formel" });
}

/**
 * Findet zu einem gesagten Namen die Übung in der Datenbank. Im Studio heisst
 * es "Seitheben am Kabelzug" oder "Pushdowns", in der Datenbank "Einarmiges
 * Seitheben am Kabel" oder "Trizepsdrücken am Kabel". Zuerst zählt ein
 * gleicher Name oder Alias, dann die Suche wie unter Übungen, und unter den
 * Treffern gewinnt, wer die meisten gesagten Wörter im Namen trägt. Was am
 * Trainingsort und mit den Beschwerden geht, liegt vorn. Ohne Treffer null:
 * eine geratene Übung im Training ist schlimmer als eine ohne Foto.
 */
const ART_NAME = { fruehstueck: "Frühstück", mittagessen: "Mittagessen", snack: "Snack", abendessen: "Abendessen" };

/**
 * Ein Trainingsplan von einem Foto oder PDF, wie das Modell ihn abgelesen
 * hat, als gespeicherter Plan. Jede Einheit läuft durch dieselbe Zuordnung
 * wie eine diktierte Einheit: Studionamen gegen die Datenbank, was sie nicht
 * kennt, bleibt unter dem gelesenen Namen mit `eigen-` Kennung. Der Plan
 * beginnt heute, seine zwölf Wochen zählen ab jetzt.
 */
export function planImportieren(einheiten, heute = todayIso()) {
  const alt = store.getSettings().plan;
  const wunsch = {
    ...(alt?.wunsch ?? { minuten: 60, niveau: "intermediate", ziel: "muskel", ort: "studio", beschwerden: [], meiden: [], fokus: [] }),
    tage: Math.max(1, Math.min(5, einheiten.length)),
    variante: 0,
  };
  const unbekannt = [];
  const gebaut = [];
  for (const e of einheiten.slice(0, 7)) {
    const { positionen, unbekannt: u } = einheitAusDiktat(e.uebungen, wunsch);
    if (!positionen.length) continue;
    unbekannt.push(...u);
    gebaut.push({ titel: String(e.titel).slice(0, 40), fokus: "aus deinem Plan", positionen, dauerMin: 0 });
  }
  if (!gebaut.length) return `${NICHT_GESPEICHERT} Ich konnte keiner Einheit eine Übung zuordnen.`;
  const plan = planNachrechnen({
    wunsch, einheiten: gebaut, wochensaetze: {},
    hinweise: ["Übernommen aus deinem eigenen Plan. Übungen, Sätze und Wiederholungen stehen so da, wie sie im Plan standen."],
    quellen: [],
  }, UEBUNGEN);
  store.setSettings({ ...store.getSettings(), plan: { ...plan, beginn: heute, bearbeitet: true, importiert: true } });
  const zeilen = [`Dein Plan ist übernommen, ${gebaut.length} ${gebaut.length === 1 ? "Einheit" : "Einheiten"}, ab heute Woche 1:`];
  for (const e of plan.einheiten) zeilen.push(`- ${e.titel}: ${e.positionen.length} Übungen, etwa ${e.dauerMin} Minuten`);
  if (unbekannt.length) {
    zeilen.push(`Nicht in der Datenbank, deshalb ohne Foto und Anleitung, aber mit allen Sätzen im Plan: ${[...new Set(unbekannt)].join(", ")}.`);
  }
  if (gebaut.length > 5) zeilen.push("Mehr als fünf Einheiten rechnet der Planer nicht, die übrigen stehen trotzdem im Plan.");
  zeilen.push("Du findest ihn unter Training, Mein Plan. Dort lässt sich jede Übung tauschen, verschieben oder ändern.");
  return zeilen.join("\n");
}

/**
 * Ein Ernährungsplan als eigene Rezepte, je Mahlzeit eines, und der Abgleich
 * mit dem eigenen Tagesziel. Angepasst wird über einen Faktor auf alle
 * Mengen, denn das hält die Verhältnisse des Plans: wer einen Plan von seinem
 * Coach hat, soll dessen Mahlzeiten wiedererkennen. Die Grenze der eigenen
 * Rezepte gilt auch hier, Mahlzeiten darüber werden genannt und nicht still
 * verworfen.
 */
export function ernaehrungsplanImportieren(mahlzeiten) {
  let s = store.getSettings();
  const grenze = rezeptGrenze(s, KONFIG);
  const gespeichert = [];
  const nichtGespeichert = [];
  const offen = [];
  const tag = { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0 };
  for (const m of mahlzeiten) {
    if (!m.posten.length) { nichtGespeichert.push(`${m.name} (keine Zutat erkannt)`); continue; }
    const name = `${ART_NAME[m.art] ?? "Mahlzeit"}: ${m.name}`.slice(0, 60);
    const ergebnis = rezeptSpeichern(s, name, m.posten, { grenze, id: newId });
    if (ergebnis.fehler) { nichtGespeichert.push(m.name); continue; }
    s = ergebnis.settings;
    const sum = m.posten.reduce((a, p) => ({ kcal: a.kcal + p.kcal, proteinG: a.proteinG + p.proteinG, fatG: a.fatG + p.fatG, carbsG: a.carbsG + p.carbsG }), { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0 });
    for (const k of Object.keys(tag)) tag[k] += sum[k];
    gespeichert.push(`- ${name}, ${Math.round(sum.kcal)} kcal, ${Math.round(sum.proteinG)} g Protein`);
    offen.push(...m.offen);
  }
  store.setSettings(s);
  if (!gespeichert.length) return `${NICHT_GESPEICHERT} Keine Mahlzeit liess sich speichern${nichtGespeichert.length ? `: ${nichtGespeichert.join(", ")}` : ""}.`;
  const ziel = dayNumbers(todayIso()).targets;
  const zeilen = [`Übernommen als eigene Rezepte, im Mahlzeit Editor unter Eigene:`, ...gespeichert];
  zeilen.push(`Der Plan ergibt am Tag ${Math.round(tag.kcal)} kcal und ${Math.round(tag.proteinG)} g Protein. Dein Ziel liegt bei ${ziel.kcal} kcal und ${ziel.proteinG} g Protein.`);
  const faktor = tag.kcal > 0 ? ziel.kcal / tag.kcal : 1;
  if (Math.abs(faktor - 1) > 0.08) {
    zeilen.push(`Angepasst auf dein Ziel heisst das: jede Menge mal ${faktor.toFixed(2).replace(".", ",")}, also ${faktor > 1 ? "etwa" : "nur"} ${Math.round(faktor * 100)} Prozent der Mengen im Plan. Beim Eintragen stellst du die Menge im Editor so ein.`);
  } else {
    zeilen.push("Das passt zu deinem Ziel, die Mengen können bleiben.");
  }
  const proteinNach = tag.proteinG * faktor;
  if (proteinNach < ziel.proteinG * 0.9) zeilen.push(`Auch angepasst fehlen dann rund ${Math.round(ziel.proteinG - proteinNach)} g Protein, etwa ein Skyr oder ein Shake dazu.`);
  if (offen.length) zeilen.push(`Nicht erkannt und nicht mitgerechnet: ${[...new Set(offen)].join(", ")}. Sag mir die Werte, dann lege ich sie als eigenes Lebensmittel an.`);
  if (nichtGespeichert.length) zeilen.push(`Nicht gespeichert, weil die Grenze deiner Stufe erreicht ist: ${nichtGespeichert.join(", ")}.`);
  return zeilen.join("\n");
}

/**
 * Das laufende Training im Trainingsmodus. Die App meldet ihren Weg an, damit
 * ein offenes Blatt neu zeichnet. Ohne sie, etwa in den Tests, geht die
 * Änderung direkt in den Speicher.
 */
let trainingFuehren = null;
export function laufendesTrainingAnmelden(fn) { trainingFuehren = fn; }
export function laufendesTraining(fuehren) {
  if (trainingFuehren) return trainingFuehren(fuehren);
  store.setSettings({ ...store.getSettings(), trainingEntwurf: fuehren(store.getSettings().trainingEntwurf ?? null) });
}

/**
 * Ob ein Name sicher eine Übung ist. `uebungZuName` nimmt die ähnlichste und
 * findet damit fast immer etwas. Hier muss jedes gesagte Wort in Name, Alias
 * oder englischem Namen stehen, sonst würde aus "2 Sätze Vokabeln" ein Training.
 */
/** Kurze Namen, die im Studio jeder sagt, und was damit meist gemeint ist. Vorher wurde "Rudern" zum invertierten Rudern am Körpergewicht. */
const KURZNAMEN = {
  rudern: "rudern-kabel", kniebeuge: "kniebeuge-langhantel", squat: "kniebeuge-langhantel", curl: "kurzhantel-curl", bizepscurl: "kurzhantel-curl", "bizeps curl": "kurzhantel-curl",
  schulterdrucken: "schulterdruecken-kurzhantel", beinbeugen: "liegendes-beinbeugen", beinbeuger: "liegendes-beinbeugen", wadenheben: "wadenheben-stehend",
  schragbank: "schraegbankdruecken", trizepsdrucken: "trizeps-druecken-kabel", pushdown: "trizeps-druecken-kabel", butterfly: "butterfly-maschine", fliegende: "fliegende-kurzhantel", crossover: "cable-crossover",
  "bench press": "bankdruecken", "incline bench": "schraegbankdruecken", "schragbank kurzhantel": "kurzhantel-schraegbankdruecken", "military press": "schulterdruecken-langhantel",
  "schulterdrucken maschine": "schulterdruecken-maschine", hammercurl: "hammer-curl", unterarmstutz: "plank", lunge: "ausfallschritt", deadlift: "kreuzheben", rdl: "rumaenisches-kreuzheben", "leg curl": "liegendes-beinbeugen",
  "leg extension": "beinstrecker", "push up": "liegestuetz", liegestutz: "liegestuetz", liegestutze: "liegestuetz", "pull up": "klimmzug", "chin up": "klimmzug-untergriff", "assisted pull up": "klimmzug-breit-maschine",
  kabelrudern: "rudern-kabel", langhantelrudern: "rudern-langhantel", kurzhantelrudern: "rudern-kurzhantel", rudermaschine: "rudern-maschine-eng", "skull crusher": "french-press", nackenheben: "kurzhantel-shrug",
  "seitheben am kabelturm": "seitheben-kabel", hackenschmidt: "hackenschmidt-kniebeuge", "beinpresse 45 grad": "beinpresse", "hip abduktion": "abduktorenmaschine", "box jump": "box-jump", "dead bug": "dead-bug",
  "dips am barr": "dips", "good morning": "good-morning", "glute bridge": "glute-bridge", hyperextension: "rueckenstrecker-hyperextension", "sz curl": "langhantel-curl",
};
/**
 * Woran man eine Übung am Wort erkennt. Ohne diese Liste war jedes Wort aus
 * einem Beinamen eine Übung: "nach", "zwei", "Kopf" und "Bananen", gemessen
 * an 8500 Wörtern aus den Testsätzen.
 */
const UEBUNGSWORT = /(drucken|heben|beugen?|beuger|strecker|strecken|ziehen|klimmzuge?n?|latzug|rudern|rudermaschine|curls?|dips?|presse?|press|planks?|stutz|stutze|crunches|crunch|squats?|lunges?|flys?|flyes|butterfly|fliegende|shrugs?|kickbacks?|pushdowns?|pulldowns?|pullover|thrusts?|bridge|raises?|ausfallschritte?n?|ups?|twists?|swings?|holds?|rows?|walk|clean|pulls?|hyperextension|woodchop|abduktoren\w*|adduktoren\w*)$/;
/** Als einzelnes Wort zu allgemein: "drücken", "heben", "sitzen". */
const NUR_VERB = /^(drucken|heben|beugen?|beuger|strecken|ziehen|presse|press|stutze?|ups?|pulls?|holds?|walk|clean|bridge|twists?|swings?|rows?|raises?|strecker|flys?)$/;
const kurzname = (q) => KURZNAMEN[q] ?? KURZNAMEN[q.replace(/(en|n|s)$/, "")] ?? null;

export function uebungKennen(name) {
  const f = (t) => foldUmlauts(String(t ?? "").toLowerCase()).replace(/ae/g, "a").replace(/oe/g, "o").replace(/ue/g, "u").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const q = f(name);
  if (q.length < 3 || q.split(" ").length > 7) return null;
  // Partien und Geräte allein sind keine Übung: "Brust trainiert", "Push gemacht".
  if (/^(push|pull|press|legs?|beine?|brust|rucken|schultern?|arme?|bizeps|trizeps|bauch|core|po|cardio|training|kabel|kurzhanteln?|langhantel|row|raise|hold|box|bar|band|ball|reverse|side|dead|good|hip|step|face)$/.test(q)) return null;
  if (kurzname(q)) return kurzname(q);
  const u = uebungZuName(name, store.getSettings().plan?.wunsch ?? {});
  if (!u) return null;
  const namen = [u.name, u.nameEn, ...(u.alias ?? [])].map(f);
  if (namen.some((n) => n === q || n.replace(/ /g, "") === q.replace(/ /g, ""))) return u.id;
  const worte = q.split(" ").filter((w) => w.length > 1 && !/^(am|an|der|die|das|mit|im|auf|dem|den|und|von|zum|zur|fur|beim|einer?|seil|stange|griff|sz|kh|lh|kabel|kabelzug|seilzug|turm|maschine|gerat|multipresse|kurzhanteln?|langhantel|hanteln?|korpergewicht|einarmig\w*|beidarmig\w*|einbeinig\w*|sitzend\w*|stehend\w*|liegend\w*|eng\w*|breit\w*|schrag\w*|flach\w*)$/.test(w));
  if (!worte.length || !worte.some((w) => UEBUNGSWORT.test(w)) || (q.split(" ").length === 1 && NUR_VERB.test(q))) return null;
  const alle = namen.join(" ").split(" ");
  const GLEICH = { latziehen: "latzug", flys: "fly", flyes: "fly" };
  // "Curls" und "Curl", "Klimmzüge" und "Klimmzug", "Beinhebens" und "Beinheben".
  const stamm = (w) => (w.length > 4 ? w.replace(/(en|n|s|e)$/, "") : w);
  return worte.map((w) => GLEICH[w] ?? w).every((w) => alle.some((n) => stamm(n) === stamm(w) || (Math.min(n.length, w.length) >= 5 && (n.startsWith(w) || w.startsWith(n)) && Math.abs(n.length - w.length) <= 2) || (w.length >= 6 && n.includes(w)))) ? u.id : null;
}

export function uebungZuName(name, wunsch = {}) {
  // Umlaute fallen ganz auf den Vokal, nicht auf ae, oe, ue: sonst ist
  // "Klimmzüge" ("klimmzuege") kein Plural von "Klimmzug" mehr.
  const f = (t) => foldUmlauts(String(t ?? "").toLowerCase()).replace(/ae/g, "a").replace(/oe/g, "o").replace(/ue/g, "u")
    .replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const q = f(name);
  if (q.length < 3) return null;
  const erlaubt = (u) => uebungErlaubt(u, { ort: wunsch.ort, beschwerden: wunsch.beschwerden, meiden: wunsch.meiden });
  const namen = (u) => [u.name, u.nameEn, ...(u.alias ?? [])].map(f);
  const ohneLeer = (t) => t.replace(/ /g, "");
  const kurz = kurzname(q);
  if (kurz) return UEBUNGEN.find((u) => u.id === kurz) ?? null;
  const gleich = UEBUNGEN.filter((u) => namen(u).some((n) => n === q || ohneLeer(n) === ohneLeer(q)));
  if (gleich.length) return gleich.find(erlaubt) ?? gleich[0];
  // Dieselben Wörter in anderer Reihenfolge oder Endung: "Air Squats" und
  // "einarmiger Latzug" wurden sonst zur Hackenschmidt Kniebeuge und zum
  // beidarmigen Latzug.
  const kern0 = (t) => t.split(" ").map((w) => (w.length > 4 ? w.replace(/(en|er|es|n|s|e)$/, "") : w)).sort().join(" ");
  const fast = UEBUNGEN.filter((u) => namen(u).some((n) => kern0(n) === kern0(q)));
  if (fast.length) return fast.find(erlaubt) ?? fast[0];
  // Das Gerät steht im Satz, aber oft nicht im Namen: "Seitheben am
  // Kabelzug" heisst in der Datenbank "Einarmiges Seitheben am Kabel".
  const GERAET_WORT = { kabel: "cable", kabelzug: "cable", seilzug: "cable", cable: "cable", kurzhantel: "dumbbell", kurzhanteln: "dumbbell", kh: "dumbbell",
    dumbbell: "dumbbell", langhantel: "barbell", lh: "barbell", barbell: "barbell", maschine: "machine", gerat: "machine", machine: "machine",
    multipresse: "smith_machine", smith: "smith_machine", korpergewicht: "bodyweight" };
  const ABART = new Set(["hammer", "einarmig", "einarmiges", "einarmiger", "einbeinig", "liegend", "sitzend", "stehend", "reverse", "eng", "enger", "breit", "breiter", "schragbank", "negativ", "front", "sumo", "kniend"]);
  // Eigennamen einer Übung: wer sie nicht sagt, meint sie nicht. "Curls am
  // Kabel" ist nicht der Bayesian Curl, auch wenn Curl und Kabel passen.
  const EIGENNAME = new Set(["bayesian", "seagull", "pallof", "pendulum", "landmine", "preacher", "scott"]);
  const FUELL = new Set(["am", "an", "der", "die", "das", "mit", "im", "auf", "dem", "den", "und", "fuer", "von", "zum", "zur", "ein", "eine", "the", "fur"]);
  // Was im Studio anders heisst als in der Datenbank.
  const GLEICH = { latziehen: "latzug", latzugmaschine: "latzug", pecdeck: "butterfly", flys: "fly", flyes: "fly" };
  const woerter = q.split(" ").filter((w) => !FUELL.has(w)).map((w) => GLEICH[w] ?? w);
  const geraet = woerter.map((w) => GERAET_WORT[w]).find(Boolean);
  const kern = woerter.filter((w) => !GERAET_WORT[w] && w.length >= 3);
  if (!kern.length) return null;
  // Gleich heisst: dasselbe Wort bis auf die Endung, "Kniebeugen" und
  // "Kniebeuge", "Curls" und "Curl", oder ein Teil eines zusammengesetzten
  // Worts, "Pushdown" in "Trizepspushdown".
  const passt = (w, n) => n === w || (Math.min(w.length, n.length) >= 3 && (n.startsWith(w) || w.startsWith(n)) && Math.abs(n.length - w.length) <= (Math.min(w.length, n.length) >= 5 ? 3 : 2))
    || (w.length >= 5 && n.includes(w));
  let beste = null;
  let besterWert = -Infinity;
  for (const u of UEBUNGEN) {
    const nameW = f(u.name).split(" ").filter((w) => !FUELL.has(w));
    const weitere = namen(u).slice(1).join(" ").split(" ");
    const muskeln = f([...u.primaryMuscles, ...u.secondaryMuscles].join(" ")).split(" ");
    // Je gesagtem Wort zählt der beste Ort: im Namen viel, in Alias oder
    // englischem Namen weniger, bei den Muskeln am wenigsten.
    let treffer = 0;
    let wert = 0;
    for (const w of kern) {
      // Das ganze Wort zählt etwas mehr: "Kniebeuge" ist nicht die Frontkniebeuge.
      const p = nameW.includes(w) ? 11 : nameW.some((n) => passt(w, n)) ? 10 : weitere.some((n) => passt(w, n)) ? 6 : muskeln.some((n) => passt(w, n)) ? 4 : 0;
      if (p >= 6) treffer++;
      wert += p;
    }
    if (!treffer) continue;
    // Seltenere Übungen gewinnen nur, wenn jedes Wort passt, und bei Gleichstand
    // nie gegen die Grundform: "Rudern mit der Langhantel" ist nicht das
    // Aufrechte Rudern. Ausdauergeräte gelten nur beim genauen Namen, "Fahrrad,
    // 30 Minuten" ist Cardio und keine Übung mit Sätzen.
    if (u.nurWahl) {
      if (u.equipment === "cardio" || treffer < kern.length) continue;
      wert -= 6;
    }
    if (geraet) wert += u.equipment === geraet ? 8 : -4;
    // Jedes Wort im Namen, das niemand gesagt hat, kostet etwas: "Hammer
    // Curls" ist der Hammer-Curl und nicht der einarmige am Kabel.
    // Ein Wort, das eine Abart beschreibt, kostet mehr: wer "Curls am Kabel"
    // sagt, meint nicht den Hammer Curl, und "Pushdowns" sind nicht die
    // liegenden. "beidarmig" ist die Grundform und kostet nichts.
    for (const n of nameW) {
      if (kern.some((w) => passt(w, n)) || GERAET_WORT[n] || n === "beidarmig") continue;
      wert -= EIGENNAME.has(n) ? 8 : ABART.has(n) ? 5 : 3;
    }
    if (erlaubt(u)) wert += 3;
    if (wert > besterWert || (wert === besterWert && beste && u.name.length < beste.name.length)) { beste = u; besterWert = wert; }
  }
  return beste;
}

/** Zahl aus Ziffer oder Zahlwort, für Sätze und Wiederholungen. */
const ZAHLWORT = { ein: 1, eins: 1, einen: 1, eine: 1, zwei: 2, drei: 3, vier: 4, fuenf: 5, sechs: 6, sieben: 7, acht: 8 };

/**
 * Baut eine Einheit genau aus dem, was der Nutzer diktiert hat: seine
 * Übungen, seine Sätze, seine Wiederholungen, seine Supersätze. Vorher
 * rechnete daevo aus den Partien eine eigene Einheit und konnte danach nur
 * tauschen und streichen, und wer seine Einheit kennt, musste sie in der App
 * von Hand nachbauen. Was der Nutzer nicht sagt, kommt aus `positionFuer`,
 * derselben Regel wie beim Plan. Eine Übung, die die Datenbank nicht kennt,
 * steht unter dem gesagten Namen in der Einheit, ohne Foto: sie fehlen zu
 * lassen hiesse, die Einheit des Nutzers zu ändern.
 */
export function einheitAusDiktat(posten, wunsch = {}, basis = []) {
  const w = {
    tage: 1, minuten: 60, niveau: ["beginner", "intermediate", "advanced"].includes(wunsch.niveau) ? wunsch.niveau : "intermediate",
    ziel: typeof wunsch.ziel === "string" ? wunsch.ziel : "muskel", ort: wunsch.ort, beschwerden: wunsch.beschwerden ?? [], meiden: wunsch.meiden ?? [],
  };
  const zahl = (x, min, max) => {
    const n = Number.isFinite(Number(x)) ? Number(x) : ZAHLWORT[foldUmlauts(String(x ?? "").toLowerCase())];
    return Number.isFinite(n) && n >= min ? Math.min(max, Math.round(n)) : null;
  };
  const wdhText = (x) => {
    const t = String(x ?? "").replace(/\s+/g, "").replace(/bis|–|—/g, "-");
    return /^\d{1,2}(-\d{1,2})?$/.test(t) ? t : null;
  };
  const f = (t) => foldUmlauts(String(t ?? "").toLowerCase()).trim();
  const positionen = basis.map((p) => ({ ...p }));
  const unbekannt = [];
  const geaendert = [];
  for (const roh of posten) {
    const gesagt = String(roh?.name ?? "").trim();
    if (!gesagt) continue;
    const u = uebungZuName(gesagt, w);
    const id = u ? u.id : `eigen-${f(gesagt).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
    const vorhanden = positionen.find((p) => p.id === id
      || (!u && f(p.name) === f(gesagt)));
    const p = vorhanden ?? (u ? positionFuer(u, w) : { id, name: gesagt, saetze: 3, wdh: "8-12", pauseSek: 90, reserve: 2 });
    const saetze = zahl(roh.saetze, 1, 10);
    const wdh = wdhText(roh.wdh);
    const reserve = zahl(roh.reserve, 0, 5) ?? (Number(roh.reserve) === 0 ? 0 : null);
    const pause = zahl(roh.pauseSek ?? roh.pause, 15, 600);
    if (pause) p.pauseSek = pause;
    const masse = masseAus(roh.masse);
    if (masse) p.masse = masse;
    if (saetze) p.saetze = saetze;
    if (wdh) p.wdh = wdh;
    if (reserve !== null) p.reserve = reserve;
    if (roh.superset) p.superset = String(roh.superset).slice(0, 40);
    if (vorhanden) geaendert.push(p.name);
    else positionen.push(p);
    if (!u) unbekannt.push(gesagt);
  }
  // Ein Supersatz kann als Name des Partners kommen ("mit Cable Crunches")
  // oder als Buchstabe. Ein Name wird auf die Gruppe beider gelegt, damit
  // der Trainingsmodus den Partner findet.
  for (const p of positionen) {
    if (!p.superset || p.superset.length <= 2) continue;
    const partner = positionen.find((x) => x !== p && (f(x.name).includes(f(p.superset)) || f(p.superset).includes(f(x.name))
      || uebungZuName(p.superset, w)?.id === x.id));
    if (!partner) { delete p.superset; continue; }
    const marke = partner.superset && partner.superset.length <= 2 ? partner.superset
      : String.fromCharCode(65 + new Set(positionen.map((x) => x.superset).filter((x) => x && x.length <= 2)).size);
    p.superset = marke;
    partner.superset = marke;
  }
  for (const p of positionen) if (p.superset && positionen.filter((x) => x.superset === p.superset).length < 2) delete p.superset;
  // Partner stehen direkt hintereinander, sonst springt der Trainingsmodus
  // quer durch die Einheit.
  const sortiert = [];
  for (const p of positionen) {
    if (sortiert.includes(p)) continue;
    sortiert.push(p);
    if (p.superset) for (const x of positionen) if (x !== p && x.superset === p.superset && !sortiert.includes(x)) sortiert.push(x);
  }
  return { positionen: sortiert, unbekannt, geaendert };
}

/** Ausdauer, die zur Einheit gehört, als Zeile: "Fahrrad, 30 Minuten, 15 km". */
export function cardioText(c) {
  return [c.art, c.minuten ? `${c.minuten} Minuten` : "", c.km ? `${String(c.km).replace(".", ",")} km` : ""].filter(Boolean).join(", ");
}

/** Der Partner im Supersatz, als Zusatz in der Übungszeile. */
function supersatzZusatz(p, positionen) {
  if (!p.superset) return "";
  const partner = positionen.filter((x) => x !== p && x.superset === p.superset).map((x) => x.name);
  return partner.length ? `, im Supersatz mit ${partner.join(" und ")}` : "";
}

/**
 * Speichert die diktierte Einheit als Training des Tages. Mit `uebungen`
 * ist es die ganze Einheit, mit `hinzufuegen` kommen Übungen dazu oder
 * bekommen andere Sätze, die übrigen bleiben. Cardio steht mit in der
 * Einheit und zählt zur Dauer.
 */
async function eigeneEinheitSpeichern({ tag, zukunft, um, jetzt, uebungen, hinzufuegen, cardio, minuten }, changed = () => {}) {
  const s = store.getSettings();
  const w = s.plan?.wunsch || {};
  const ganz = uebungen.length > 0;
  const basis = ganz ? [] : (jetzt?.einheit?.positionen ?? []);
  const r = einheitAusDiktat([...uebungen, ...hinzufuegen], w, basis);
  const cardioAlt = ganz ? [] : (jetzt?.cardio ?? []);
  const cardioNeu = [...cardioAlt.filter((a) => !cardio.some((c) => foldUmlauts(c.art.toLowerCase()) === foldUmlauts(a.art.toLowerCase()))), ...cardio];
  if (!r.positionen.length && !cardioNeu.length) return `${NICHT_GESPEICHERT} Ich habe keine Übung erkannt. Sag mir die Übungen mit Sätzen, etwa "3 Sätze Bankdrücken, 3 Sätze Seitheben am Kabel".`;
  const nachId = new Map(UEBUNGEN.map((u) => [u.id, u]));
  const gruppenNamen = { beine: "Beine", brust: "Brust", ruecken: "Rücken", schultern: "Schultern", arme: "Arme", rumpf: "Rumpf", ganzkoerper: "Ganzkörper" };
  const fokus = [...new Set(r.positionen.map((p) => gruppenNamen[nachId.get(p.id)?.gruppe]).filter(Boolean))].join(", ")
    || (cardioNeu.length ? "Cardio" : "Eigene Einheit");
  const gerechnet = planNachrechnen({ wunsch: { tage: 1, minuten: 60, niveau: "intermediate", ziel: "muskel" }, einheiten: [{ titel: EINZEL_TITEL_EIGEN, fokus, positionen: r.positionen, dauerMin: 0 }] }, UEBUNGEN).einheiten[0];
  // Im Supersatz gibt es eine Pause für beide Übungen, nicht zwei.
  const ersparnis = r.positionen.filter((p, i) => p.superset && r.positionen.findIndex((x) => x.superset === p.superset) !== i)
    .reduce((sum, p) => sum + p.saetze * p.pauseSek, 0) / 60;
  const cardioMin = cardioNeu.reduce((sum, c) => sum + (c.minuten ?? 0), 0);
  const einheit = { ...gerechnet, dauerMin: Math.max(cardioMin, Math.round(gerechnet.dauerMin - ersparnis + cardioMin)), ...(cardioNeu.length ? { cardio: cardioNeu } : {}) };
  const schluessel = !ganz && jetzt?.schluessel ? jetzt.schluessel : `eigen-${tag}`;
  const eintrag = {
    tag, schluessel, gruppen: !ganz && jetzt?.gruppen ? jetzt.gruppen : [], minuten: einheit.dauerMin, variante: 0, ersetzt: {}, eigen: true,
    einheit, ...(cardioNeu.length ? { cardio: cardioNeu } : {}), erstellt: new Date().toISOString(),
    ...(um ? { uhrzeit: um } : !ganz && jetzt?.uhrzeit ? { uhrzeit: jetzt.uhrzeit } : {}), ...(zukunft ? { geplant: true } : {}),
  };
  const verlauf = Array.isArray(s.heuteVerlauf) ? s.heuteVerlauf : [];
  const ohne = verlauf.filter((v) => !(v.tag === tag && (v.schluessel === schluessel || v.schluessel === jetzt?.schluessel || (zukunft && v.geplant))));
  store.setSettings({ ...store.getSettings(), ...(zukunft ? {} : { heuteTraining: eintrag }), heuteVerlauf: [...ohne, eintrag].slice(-20) });
  changed();
  const wann = zukunft ? new Date(`${tag}T12:00:00`).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" }) : "heute";
  const zeilen = [ganz
    ? `Deine Einheit für ${wann}${eintrag.uhrzeit ? ` um ${eintrag.uhrzeit}` : ""} steht, so wie du sie gesagt hast, etwa ${einheit.dauerMin} Minuten.${zukunft ? "" : ' Tipp auf "Training starten", dann läuft sie im Trainingsmodus.'}`
    : `Einheit angepasst${r.geaendert.length ? `, geändert: ${r.geaendert.join(", ")}` : ""}. Sie dauert jetzt etwa ${einheit.dauerMin} Minuten.`];
  const log = Array.isArray(s.trainingslog) ? s.trainingslog : [];
  for (const p of einheit.positionen) {
    const st = nachId.has(p.id) ? heuteDran(log, p, tag) : null;
    zeilen.push(`- ${p.name}: ${p.saetze} x ${p.wdh}, Pause ${p.pauseSek} s, ${p.reserve} in Reserve${supersatzZusatz(p, einheit.positionen)}${st ? `. ${st.text}` : ""}`);
  }
  for (const c of cardioNeu) zeilen.push(`- ${cardioText(c)}`);
  // Die Einheit bleibt, wie er sie gesagt hat. Fehlt ein Teil des Muskels,
  // etwa der Latissimus bei nur Rudern oder der Brachialis bei Curls ohne
  // Hammergriff, sagt die App es in einem Satz und baut es nicht heimlich ein.
  const luecken = abdeckungsLuecken(einheit.positionen.map((p) => p.id), UEBUNGEN);
  if (luecken.length) zeilen.push(`In dieser Einheit fehlt noch: ${luecken.join(", ")}. Soll ich dafür eine Übung dazunehmen?`);
  if (r.unbekannt.length) zeilen.push(`${r.unbekannt.join(", ")} kenne ich nicht aus der Übungsdatenbank. ${r.unbekannt.length > 1 ? "Sie stehen" : "Sie steht"} trotzdem unter deinem Namen drin, nur ohne Foto und Anleitung.`);
  const gesagt = Number(minuten);
  if (ganz && Number.isFinite(gesagt) && gesagt > 0 && Math.abs(gesagt - einheit.dauerMin) > 15) {
    zeilen.push(`Du hast ${gesagt} Minuten gesagt. Mit diesen Sätzen und Pausen rechne ich mit etwa ${einheit.dauerMin}.`);
  }
  if (r.positionen.some((p) => p.superset)) zeilen.push("Im Supersatz springt der Trainingsmodus nach jedem Satz zur Partnerübung, die Pause kommt nach beiden.");
  if (um) {
    const { kalenderTermin, terminFinden, kannSchreiben } = await import("./kalender-schreiben.js");
    if (kannSchreiben()) {
      const alt = terminFinden(store.getKalender().termine || [], { suche: "training", tag });
      const k = alt?.daevo
        ? await kalenderTermin({ aktion: "verschieben", suche: alt.titel, tag, zielTag: tag, zielUhrzeit: um })
        : await kalenderTermin({ aktion: "eintragen", titel: `Training: ${fokus}`, tag, uhrzeit: um, minuten: einheit.dauerMin, erbeten: true });
      zeilen.push(k.replace(NICHT_GESPEICHERT, "Nicht im Kalender:").trim());
    }
  }
  return zeilen.join("\n");
}

/** Titel der diktierten Einheit, im Protokoll wie jede andere Einheit für heute. */
const EINZEL_TITEL_EIGEN = "Training für heute";

/** Was an einem Tag gegessen wurde, als Text für Coach und Regelweg. */
export function tagesverlaufText(tagIso) {
  const t = verlaufTag(tagIso);
  const kopf = tagKurz(tagIso);
  const meals = (store.getDay(tagIso).meals || []).filter((m) => (m.entries || []).length);
  if (!meals.length) return `${kopf}: nichts eingetragen. Das heisst nicht, dass du nichts gegessen hast. Sag mir, was es war, dann trage ich es für diesen Tag nach.`;
  const zeilen = [
    `${kopf}: ${t.kcal} von ${t.zielKcal} kcal, Protein ${t.proteinG} g, Fett ${t.fatG} g, Kohlenhydrate ${t.carbsG} g.`,
    ...meals.map((m) => {
      const kcal = Math.round(m.entries.reduce((s, e) => s + e.kcal, 0));
      const was = m.source === "health" ? m.text : m.entries.map((e) => `${e.quantity} ${e.name}`).join(", ");
      return `- ${m.at} Uhr: ${was}, ${kcal} kcal`;
    }),
  ];
  if (tagIso !== todayIso() && tagStand(t) === "unvollstaendig") zeilen.push("Das liegt unter der Hälfte deines Ziels und sieht unvollständig aus. Fehlt etwas, sag es mir.");
  return zeilen.join("\n");
}

/** Ein Tausch im Training für heute gilt auch beim nächsten Mal mit denselben Partien. */
export function heuteGetauscht(altId, neueId) {
  const s = store.getSettings();
  const ht = bestellteEinheit(s, todayIso());
  const u = UEBUNGEN.find((x) => x.id === neueId);
  if (!ht?.einheit || !u) return;
  // Kennung der ursprünglich gerechneten Übung, damit ein zweiter Tausch
  // denselben Platz trifft und nicht ins Leere zeigt.
  const ursprung = Object.entries(ht.ersetzt ?? {}).find(([, v]) => v === altId)?.[0] ?? altId;
  const ersetzt = { ...(ht.ersetzt ?? {}), [ursprung]: neueId };
  const einheit = { ...ht.einheit, positionen: ht.einheit.positionen.map((p) => (p.id === altId ? { ...p, id: u.id, name: u.name } : p)) };
  const neu = { ...ht, ersetzt, einheit, geplant: undefined };
  const verlauf = (Array.isArray(s.heuteVerlauf) ? s.heuteVerlauf : []).map((v) => (v.tag === ht.tag && v.schluessel === ht.schluessel ? neu : v));
  store.setSettings({ ...s, heuteTraining: neu, heuteVerlauf: verlauf });
}

/**
 * Eine im Trainingsmodus verschobene Reihenfolge gilt auch beim nächsten Mal
 * mit denselben Partien. Wer Bizeps vor Rücken trainieren will, will das
 * nicht jede Woche neu ziehen. Übungen, die nicht in der Liste stehen,
 * bleiben hinten in ihrer alten Folge.
 */
export function heuteVerschoben(ids) {
  const s = store.getSettings();
  const ht = bestellteEinheit(s, todayIso());
  if (!ht?.einheit || !Array.isArray(ids)) return;
  const rang = (p) => { const i = ids.indexOf(p.id); return i < 0 ? ids.length : i; };
  const positionen = ht.einheit.positionen.map((p, i) => ({ p, i }))
    .sort((a, b) => rang(a.p) - rang(b.p) || a.i - b.i).map((x) => x.p);
  const neu = { ...ht, einheit: { ...ht.einheit, positionen }, geplant: undefined };
  const verlauf = (Array.isArray(s.heuteVerlauf) ? s.heuteVerlauf : []).map((v) => (v.tag === ht.tag && v.schluessel === ht.schluessel ? neu : v));
  store.setSettings({ ...s, heuteTraining: neu, heuteVerlauf: verlauf });
}

/**
 * Übungen aus der Datenbank, als Antwort im Gespräch. Mit `ersatzFuer`
 * kommen Übungen für dieselbe Bewegung, nach Ort und Beschwerden aus dem
 * gespeicherten Plan. Nur was in der Datenbank steht, hat in der App Foto,
 * Schritte und Video, deshalb nennt der Coach keine Übung aus dem Gedächtnis.
 */
export function uebungenSuchenText({ suche, ersatzFuer } = {}) {
  const zeile = (u) => `- ${u.name}: ${GERAETE[u.equipment] ?? u.equipment}, ${u.primaryMuscles.join(", ")}`;
  const w = store.getSettings().plan?.wunsch || {};
  const erlaubt = (u) => uebungErlaubt(u, { ort: w.ort, beschwerden: w.beschwerden, meiden: w.meiden });
  if (ersatzFuer) {
    const f = (t) => foldUmlauts(String(t).toLowerCase()).trim();
    const ziel = f(ersatzFuer);
    const quelle = UEBUNGEN.find((u) => f(u.name) === ziel)
      ?? UEBUNGEN.find((u) => f(u.name).startsWith(ziel))
      ?? uebungenFiltern({ text: ersatzFuer })[0];
    if (!quelle) return `"${ersatzFuer}" finde ich nicht in der Übungsdatenbank. Unter Training, Übungen kannst du suchen.`;
    const andere = UEBUNGEN.filter((u) => u.id !== quelle.id && u.pattern === quelle.pattern && u.gruppe === quelle.gruppe && erlaubt(u))
      .sort((a, b) => (a.equipment === quelle.equipment) - (b.equipment === quelle.equipment) || (a.mechanics !== quelle.mechanics) - (b.mechanics !== quelle.mechanics))
      .slice(0, 6);
    if (!andere.length) return `Für ${quelle.name} kenne ich keine Übung mit derselben Bewegung, die zu deinem Ort und deinen Beschwerden passt.`;
    return `Statt ${quelle.name}, dieselbe Bewegung:\n${andere.map(zeile).join("\n")}\nIm Trainingsmodus tauschst du sie über die drei Punkte neben dem Namen.`;
  }
  // Partie und "ohne Geräte" werden Filter und nicht Suchwörter. Als Wort
  // traf "Rücken" das Bankdrücken, denn die Suche nimmt Teilwörter, und
  // "ohne Geräte" fand gar nichts.
  let text = foldUmlauts(String(suche || "").toLowerCase());
  let gruppe = "alle";
  let geraet = "alle";
  const PARTIE = [["beine", /\b(beine?|po|gesaess|unterkoerper)\b/], ["brust", /\bbrust\b/], ["ruecken", /\bruecken\b/],
    ["schultern", /\bschultern?\b/], ["arme", /\barme?\b/], ["rumpf", /\b(bauch|rumpf|core)\b/]];
  for (const [id, re] of PARTIE) if (re.test(text)) { gruppe = id; text = text.replace(re, " "); break; }
  const OHNE = /\b(ohne (geraete?|equipment|gewichte?|hanteln?)|zu ?hause|koerpergewicht|eigengewicht)\b/;
  if (OHNE.test(text)) { geraet = "bodyweight"; text = text.replace(OHNE, " "); }
  text = text.replace(/\b(fuer|den|die|das|ohne|nur|uebungen?|training)\b/g, " ").replace(/\s+/g, " ").trim();
  const treffer = uebungenFiltern({ text, gruppe, geraet });
  if (!treffer.length) return `Zu "${suche}" finde ich keine Übung. Unter Training, Übungen kannst du nach Muskel und Gerät filtern.`;
  const gezeigt = treffer.slice(0, 12);
  const rest = treffer.length - gezeigt.length;
  return `${treffer.length} Übungen${suche ? ` zu "${suche}"` : ""}:\n${gezeigt.map(zeile).join("\n")}${rest > 0 ? `\nUnd ${rest} weitere unter Training, Übungen.` : ""}`;
}
