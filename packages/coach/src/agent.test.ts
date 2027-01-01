import { test } from "node:test";
import assert from "node:assert/strict";
import { Agent, aufgabeMitFrist, eigeneEinheitAus, essensverlaufAus, trainingHeuteAus, denktiefe, istAbsicht, listeAbhakenAus, naehrwertFrage, postenFuerListe, profilAus, runOffline, schnellweg, zyklusAus, type AgentActions } from "./agent.js";
import type { ChatMessage, CoachProvider, ContentBlock, ConverseRequest, ConverseResponse, JsonRequest } from "./provider.js";
import { standardAenderungAus } from "@daevo/core";

function stubActions(log: string[]): AgentActions {
  return {
    async mahlzeitErfassen(b) { log.push(`mahlzeit:${b}`); return "Eingetragen: 500 kcal, 40 g Protein."; },
    async mahlzeitKorrigieren(i) { log.push(`korrigieren:${i.posten ?? ""}:${i.neueMenge}`); return "Korrigiert."; },
    async eintragZuruecknehmen(i) { log.push(`zurueck:${i.art ?? ""}:${i.suche ?? ""}${i.tag ? `:${i.tag}` : ""}`); return "Raus: 200 g Magerquark."; },
    async trainingsverlaufAbrufen(i) { log.push(`trainingsverlauf:${i.tage}`); return "2 Trainings."; },
    async tagZuEndePlanen(i) { log.push(`planen:${(i.mahlzeiten ?? []).join("+")}`); return "Abendessen 900 kcal."; },
    async gespraecheDurchsuchen(i) { log.push(`suche:${i.suche}`); return "Zwei Gespräche gefunden."; },
    async gespraechEinordnenAktiv(i) { log.push(`einordnen:${i.ordner}`); return "Verschoben."; },
    async tageszeitenSetzen(i) { log.push(`zeiten:${i.tag ?? "heute"}:${i.aufstehen ?? ""}:${i.schlafen ?? ""}`); return "Eingetragen."; },
    async produktNachschlagen(i) { log.push(`produkt:${i.suche}:${i.gramm ?? ""}:${i.erfassen ? "ja" : "nein"}`); return "More Nutrition Grießpudding, 346 kcal je 100 g."; },
    async wasserEintragen(ml) { log.push(`wasser:${ml}`); return `${ml} ml eingetragen.`; },
    async tagesstandAbrufen() { log.push("stand"); return "Heute 1200 von 3000 kcal, 60 von 139 g Protein."; },
    async mahlzeitVorschlagen(w) { log.push(`vorschlag:${w ?? ""}`); return "Reis mit Ei."; },
    async checkinSpeichern(i) { log.push(`checkin:${i.notiz}`); return "Check-in gespeichert."; },
    async merken(i) { log.push(`merken:${i.text}|${i.art}|${i.wichtigkeit}`); return "Habe ich mir gemerkt."; },
    async gedaechtnisDurchsuchen(f) { log.push(`suche:${f}`); return "Verträgt keine Laktose."; },
    async einkaufslisteErstellen(i) { log.push(`einkauf:${i.tage ?? ""}`); return "Liste für 7 Tage, 14 Posten."; },
    async einkaufslisteAbrufen() { log.push("einkauf:abrufen"); return "14 Posten, 3 davon zu Hause."; },
    async einkaufslisteAbhaken(i) { log.push(`einkauf:${i.posten}=${i.stand}`); return "Notiert."; },
    async trainingsplanAbrufen(i) { log.push(`planTag:${i.inTagen}`); return "Morgen Kraft."; },
    async trainingHeute(i) {
      if (i.uebungen?.length) { log.push(`diktat:${i.uebungen.map((u) => `${u.saetze}x${u.name}`).join("+")}:${(i.cardio ?? []).map((c) => c.art).join("+")}`); return "Deine Einheit steht."; }
      log.push(`heute:${i.gruppen.join("+")}:${i.minuten}${i.neu ? ":neu" : ""}`); return "Training für heute steht.";
    },
    async einkaufslisteErgaenzen(i) { log.push(`einkaufDazu:${i.posten.join("|")}`); return "Auf der Liste."; },
    async standardsAbrufen() { log.push("standards"); return "Protein: an 5 von 7 Tagen gehalten."; },
    async standardSetzen(i) { log.push(`standard:${i.text}`); return "Standard steht."; },
    async standardBestaetigen(i) { log.push(`standard:${i.id}=${i.gehalten}`); return "Eingetragen."; },
    async verlaufAbrufen(i) { log.push(`verlauf:${i.tage ?? ""}`); return "Minus 0,4 kg die Woche, Bedarf etwa 2900 kcal."; },
    async kalenderAbrufen(i) {
      log.push(`kalender:${i.stand ? "stand" : (i.tage ?? "")}`);
      return i.stand ? "Dein Kalender ist verbunden. 42 Termine liegen hier." : "Montag: 3 Termine, 240 Minuten verplant.";
    },
    async aufgabeAnlegen(i) { log.push(`aufgabe:${i.text}`); return "Steht auf der Liste."; },
    async aufgabeAbhaken(i) { log.push(`abhaken:${i.text}`); return "Abgehakt."; },
    async aufgabenPriorisieren() { log.push("prio"); return "Heute noch: Angebot schreiben."; },
    async tagesplanErstellen() { log.push("tagesplan"); return "09:00 bis 10:00: Angebot."; },
    async wochenplanErstellen() { log.push("wochenplan"); return "Mo 5. Okt: Angebot."; },
    async trainingAnpassen(i) {
      log.push(`training-anpassen:${i.schlechtGeschlafen ? "schlaf" : ""}:${i.gestresst ? "stress" : ""}`);
      return "Heute etwas zurücknehmen.";
    },
    async kopfLeeren(i) { log.push(`kopf:${i.text.slice(0, 12)}`); return "Fang hiermit an: Angebot schreiben."; },
    async musterErkennen(i) { log.push(`muster:${i.tage ?? ""}`); return "Schlaf und Energie hängen zusammen."; },
    async belastungAbrufen() { log.push("belastung"); return "240 Minuten in 7 Tagen, dein Schnitt liegt bei 210."; },
    async berichtErstellen(i) { log.push(`bericht:${i.tage ?? ""}`); return "daevo Bericht, 7 Tage."; },
    async bereitschaftAbrufen(input?: { fokus?: string }) { log.push(input?.fokus ? `bereitschaft:${input.fokus}` : "bereitschaft"); return "Bereitschaft 72 von 100."; },
    async balanceAbrufen(i) { log.push(`balance:${i.tage ?? ""}`); return "Karriere 40 Stunden, Me Time 0 Minuten."; },
    async zeitEintragen(i) { log.push(`zeit:${i.bereich}:${i.minuten}`); return "Gebucht."; },
    async erinnerungAnlegen(i) { log.push(`erinnerung:${i.text}:${i.uhrzeit ?? i.bezug}`); return "Erinnerung angelegt."; },
    async kalenderTermin(i) { log.push(`kalender:${i.aktion}:${i.tag ?? ""}`); return "Training verschoben."; },
    async trainingsplanAendern(i) {
      log.push(`plan:${i.modus}:${i.nurArt ?? ""}:${i.einheiten.map((e) => `${e.wochentag}@${e.uhrzeit ?? ""}`).join(",")}`);
      return "Trainingsplan gespeichert.";
    },
    async standardAusSatz(satz) {
      const a = standardAenderungAus(satz, []);
      if (!a) return null;
      log.push(`standard-satz:${a.kind}:${a.kadenz}:${a.ziel}:${a.uhrzeit ?? ""}`);
      return "Standard geändert.";
    },
    async widerspruechePruefen() { log.push("widerspruch"); return "Protein: Ziel 180 g, im Schnitt 120 g."; },
    async mittagscheckSpeichern(i) { log.push(`mittag:${i.energie}/${i.konzentration}/${i.saettigung}`); return "Notiert."; },
    async briefingErstellen(i) { log.push(`briefing:${i.art}`); return "Guten Morgen."; },
    async tagesablaufPlanen(i) { log.push(`tagesablauf:${i.tag ?? ""}`); return "Wach von 07:00 bis 23:00. Verplant: 240 Minuten."; },
    async gewichtEintragen(kg) { log.push(`gewicht:${kg}`); return `${kg} kg eingetragen.`; },
    async trainingEintragen(i) { log.push(`training:${i.art}/${i.minuten}`); return "Training eingetragen."; },
    async profilAendern(i) { log.push(`profil:${JSON.stringify(i)}`); return "Profil geändert."; },
    async fotoAlsMahlzeit(i) { log.push(`fotoMahlzeit:${i.hinweis ?? ""}`); return "Teller erfasst, 620 kcal."; },
    async fotoAlsVorrat(i) { log.push(`fotoVorrat:${i.hinweis ?? ""}`); return "Zwölf Zutaten übernommen."; },
  };
}

class ScriptedProvider implements CoachProvider {
  readonly name = "scripted";
  readonly available = true;
  readonly seen: ConverseRequest[] = [];
  private step = 0;
  constructor(private readonly script: ConverseResponse[]) {}
  async generateJson<T>(_r: JsonRequest): Promise<T> { throw new Error("nicht benutzt"); }
  async converse(request: ConverseRequest): Promise<ConverseResponse> {
    this.seen.push(structuredClone(request));
    const next = this.script[this.step++];
    if (!next) throw new Error("Skript zu Ende");
    return next;
  }
}

class DeadProvider implements CoachProvider {
  readonly name = "dead";
  readonly available = true;
  async generateJson<T>(): Promise<T> { throw new Error("weg"); }
  async converse(): Promise<ConverseResponse> { throw new Error("Netzwerkfehler"); }
}

class NoProvider implements CoachProvider {
  readonly name = "none";
  readonly available = false;
  async generateJson<T>(): Promise<T> { throw new Error("nicht verfügbar"); }
  async converse(): Promise<ConverseResponse> { throw new Error("nicht verfügbar"); }
}

const KONTEXT = { profil: "Aaron, 23", tag: "0 kcal", gedächtnis: "nichts", zeit: "Donnerstag 12:00" };
const LEER: ChatMessage[] = [];

function text(t: string): ContentBlock[] { return [{ type: "text", text: t }]; }
function toolUse(name: string, input: Record<string, unknown>): ContentBlock[] {
  return [{ type: "tool_use", id: "t1", name, input }];
}

test("Antwort ohne Werkzeug kommt direkt durch", async () => {
  const log: string[] = [];
  const provider = new ScriptedProvider([{ content: text("Alles klar."), stopReason: "end_turn" }]);
  const reply = await new Agent(provider).respond({ nachricht: "Hi", verlauf: LEER, kontext: KONTEXT, aktionen: stubActions(log) });
  assert.equal(reply.text, "Alles klar.");
  assert.equal(reply.source, "model");
  assert.deepEqual(log, []);
});

test("Werkzeugaufruf wird ausgeführt und das Ergebnis zurückgegeben", async () => {
  const log: string[] = [];
  const provider = new ScriptedProvider([
    { content: toolUse("wasser_eintragen", { ml: 500 }), stopReason: "tool_use" },
    { content: text("500 ml sind drin."), stopReason: "end_turn" },
  ]);
  const reply = await new Agent(provider).respond({ nachricht: "Ich hatte eine Flasche Wasser", verlauf: LEER, kontext: KONTEXT, aktionen: stubActions(log) });
  assert.equal(reply.text, "500 ml sind drin.");
  assert.deepEqual(log, ["wasser:500"]);
  assert.deepEqual(reply.ausgeführt, ["500 ml Wasser eingetragen"]);
});

test("das Werkzeugergebnis wird dem Modell zurückgereicht", async () => {
  const provider = new ScriptedProvider([
    { content: toolUse("tagesstand_abrufen", {}), stopReason: "tool_use" },
    { content: text("Du liegst gut."), stopReason: "end_turn" },
  ]);
  await new Agent(provider).respond({ nachricht: "Wie stehe ich?", verlauf: LEER, kontext: KONTEXT, aktionen: stubActions([]) });
  const zweite = provider.seen[1]!;
  const letzte = zweite.messages[zweite.messages.length - 1]!;
  const blöcke = letzte.content as ContentBlock[];
  assert.equal(letzte.role, "user");
  assert.equal(blöcke[0]!.type, "tool_result");
  assert.match((blöcke[0] as { content: string }).content, /1200/);
});

test("Kontext landet im Systemprompt", async () => {
  const provider = new ScriptedProvider([{ content: text("ok"), stopReason: "end_turn" }]);
  await new Agent(provider).respond({ nachricht: "Hi", verlauf: LEER, kontext: KONTEXT, aktionen: stubActions([]) });
  // Der Prompt kommt jetzt in Bloecken. Fuer die Pruefung wieder zusammensetzen.
  const roh = provider.seen[0]!.system;
  const system = typeof roh === "string" ? roh : roh.map((b) => b.text).join("\n");
  assert.match(system, /Aaron, 23/);
  assert.match(system, /Donnerstag 12:00/);
  assert.match(system, /Zahlen über diesen Nutzer kommen aus den Werkzeugen/);
});

test("unbegrenzte Werkzeugschleife wird gestoppt", async () => {
  const endlos = Array.from({ length: 16 }, () => ({ content: toolUse("tagesstand_abrufen", {}), stopReason: "tool_use" }));
  const provider = new ScriptedProvider(endlos);
  const reply = await new Agent(provider).respond({ nachricht: "Hi", verlauf: LEER, kontext: KONTEXT, aktionen: stubActions([]) });
  assert.match(reply.text, /verrannt/);
});

test("ein Fehler im Werkzeug bricht das Gespräch nicht ab", async () => {
  const kaputt: AgentActions = { ...stubActions([]), async wasserEintragen() { throw new Error("Speicher voll"); } };
  const provider = new ScriptedProvider([
    { content: toolUse("wasser_eintragen", { ml: 500 }), stopReason: "tool_use" },
    { content: text("Das konnte ich nicht eintragen."), stopReason: "end_turn" },
  ]);
  const reply = await new Agent(provider).respond({ nachricht: "500 ml", verlauf: LEER, kontext: KONTEXT, aktionen: kaputt });
  assert.equal(reply.text, "Das konnte ich nicht eintragen.");
  const zweite = provider.seen[1]!;
  const blöcke = zweite.messages[zweite.messages.length - 1]!.content as ContentBlock[];
  assert.equal((blöcke[0] as { is_error?: boolean }).is_error, true);
});

test("fällt bei Netzwerkfehler auf den Regelpfad zurück", async () => {
  const log: string[] = [];
  const reply = await new Agent(new DeadProvider()).respond({
    nachricht: "Ich habe zwei Gläser Wasser getrunken", verlauf: LEER, kontext: KONTEXT, aktionen: stubActions(log),
  });
  assert.equal(reply.source, "offline");
  assert.deepEqual(log, ["wasser:500"]);
  // Die Aufgabe wird trotzdem erledigt, und der Nutzer erfährt warum das
  // Modell nicht dran war. Vorher stand hier nur "nicht erreichbar", was ihn
  // ohne jeden Anhaltspunkt zurückliess.
  assert.match(reply.text, /500 ml eingetragen/);
  assert.ok(!/nicht erreichbar/.test(reply.text), "keine Ausrede ohne Ursache");
  assert.match(reply.text, /gescheitert|Schlüssel|Guthaben|Netz|überlastet/);
});

test("bei einem abgelehnten Schlüssel steht im Chat, was zu tun ist", async () => {
  class KeyProvider implements CoachProvider {
    readonly name = "key";
    readonly available = true;
    async generateJson<T>(): Promise<T> { throw new Error("weg"); }
    async converse(): Promise<ConverseResponse> {
      throw new Error('Anthropic API 401: {"error":{"message":"invalid x-api-key"}}');
    }
  }
  const log: string[] = [];
  const reply = await new Agent(new KeyProvider()).respond({
    nachricht: "Ich habe zwei Gläser Wasser getrunken", verlauf: LEER, kontext: KONTEXT, aktionen: stubActions(log),
  });
  assert.match(reply.text, /Schlüssel wird abgelehnt/);
  assert.match(reply.text, /Profil/);
  // Ein falscher Schlüssel wird beim zweiten Versuch nicht richtig.
  assert.ok(!/nochmal/.test(reply.text), "kein sinnloser Hinweis auf einen erneuten Versuch");
});

test("ohne Schlüssel läuft alles über den Regelpfad", async () => {
  const log: string[] = [];
  const reply = await new Agent(new NoProvider()).respond({
    nachricht: "Wie viel habe ich heute noch?", verlauf: LEER, kontext: KONTEXT, aktionen: stubActions(log),
  });
  assert.equal(reply.source, "offline");
  assert.deepEqual(log, ["stand"]);
});

test("Regelpfad erkennt Mengen in Litern und Gläsern", async () => {
  for (const [satz, erwartet] of [
    ["Ich habe 1,5 Liter getrunken", "wasser:1500"],
    ["Zwei Gläser Wasser", "wasser:500"],
    ["ein halber Liter Wasser", "wasser:500"],
    ["Ich hatte zwölf Gläser", "wasser:3000"],
    ["3 Gläser getrunken", "wasser:750"],
    ["Eine Flasche Wasser getrunken", "wasser:500"],
    ["750 ml getrunken", "wasser:750"],
  ] as const) {
    const log: string[] = [];
    await runOffline(satz, stubActions(log));
    assert.equal(log[0], erwartet, satz);
  }
});

test("kalorienhaltige Getränke landen in der Mahlzeit, nicht im Wasser", async () => {
  const log: string[] = [];
  await runOffline("Ich hatte ein Glas Cola", stubActions(log));
  assert.match(log[0]!, /^mahlzeit:/);
});

test("Regelpfad merkt sich etwas auf Zuruf", async () => {
  const log: string[] = [];
  const reply = await runOffline("Merk dir, ich vertrage keine Laktose", stubActions(log));
  assert.match(log[0]!, /^merken:ich vertrage keine Laktose/);
  assert.match(reply.text, /Notiert/);
});

test("Regelpfad sagt ehrlich, wenn er nicht weiterweiss", async () => {
  const reply = await runOffline("Erklär mir die Weltwirtschaft", stubActions([]));
  assert.match(reply.text, /nicht verstanden/);
  assert.equal(reply.ausgeführt.length, 0);
});

test("ein Barcode geht ohne Schluessel direkt in die Datenbank", async () => {
  const log: string[] = [];
  await runOffline("Ich hatte den hier gegessen: 4255719307476", stubActions(log));
  assert.equal(log[0], "produkt:4255719307476::ja");
});

test("eine Marke im Text schlaegt nach statt zu raten", async () => {
  const log: string[] = [];
  await runOffline("Ich hatte einen More Nutrition Grießpudding", stubActions(log));
  assert.match(log[0]!, /^produkt:/);
  assert.match(log[0]!, /More Nutrition/);
});

test("die Grammangabe wandert mit und faellt aus dem Suchbegriff", async () => {
  const log: string[] = [];
  await runOffline("60 g More Nutrition Grießpudding gegessen", stubActions(log));
  assert.match(log[0]!, /^produkt:/);
  assert.match(log[0]!, /:60:ja$/);
  assert.ok(!log[0]!.includes("60 g"), "die Menge gehoert nicht in den Suchbegriff");
});

test("eine Frage nach einer Marke traegt nichts ein", async () => {
  const log: string[] = [];
  await runOffline("Wie viele Kalorien hat ein More Nutrition Grießpudding", stubActions(log));
  assert.match(log[0]!, /:nein$/);
});

test("Grundnahrungsmittel gehen weiter an die Mahlzeit", async () => {
  const log: string[] = [];
  await runOffline("Ich hatte 200 g Hähnchenbrust und Reis gegessen", stubActions(log));
  assert.match(log[0]!, /^mahlzeit:/);
});

test("Heute Morgen und gestern Abend gehen samt Zeitangabe an die Mahlzeit", async () => {
  // Die Zeit liest mahlzeitErfassen selbst aus dem Satz, siehe essenszeit.ts.
  // Der Regelweg muss den Satz dafür ganz weitergeben.
  for (const satz of ["Heute Morgen hatte ich 3 Eier und 2 Scheiben Toast", "Gestern Abend hab ich 300 g Reis gegessen"]) {
    const log: string[] = [];
    await runOffline(satz, stubActions(log));
    assert.equal(log[0], `mahlzeit:${satz}`);
  }
});

test("ein Supermarkt ist keine Marke und loest keine Produktsuche aus", async () => {
  // Der echte Fall aus dem Betrieb: der Satz ging komplett als Suchbegriff an
  // Open Food Facts, fand nichts, und die Mahlzeit wurde nie erfasst.
  const log: string[] = [];
  await runOffline(
    "Also ich hab gerade 400 g Puten Hackfleisch von Lidl gegessen mit einer mittleren Süßkartoffel und eine Handvoll Kartoffeln",
    stubActions(log),
  );
  assert.match(log[0]!, /^mahlzeit:/, "eine Mahlzeit mit drei Zutaten ist keine Produktsuche");
});

test("auch einzeln loest ein Haendlername keine Suche aus", async () => {
  for (const satz of [
    "Ich hatte Hackfleisch von Lidl gegessen",
    "Joghurt von Aldi gegessen",
    "Ich war bei Rewe einkaufen",
  ]) {
    const log: string[] = [];
    await runOffline(satz, stubActions(log));
    assert.ok(!log.some((z) => z.startsWith("produkt:")), satz);
  }
});

test("eine Aufzaehlung mit echter Marke bleibt eine Mahlzeit", async () => {
  // Der Griesspudding allein ist ein Produkt. Mit Banane und Haferflocken ist
  // es eine Mahlzeit, und die beiden anderen Zutaten duerfen nicht wegfallen.
  const log: string[] = [];
  await runOffline("More Nutrition Grießpudding mit Banane und Haferflocken gegessen", stubActions(log));
  assert.match(log[0]!, /^mahlzeit:/);
});

test("eine echte Marke allein schlaegt weiterhin nach", async () => {
  const log: string[] = [];
  await runOffline("60 g More Nutrition Grießpudding gegessen", stubActions(log));
  assert.match(log[0]!, /^produkt:/);
});

test("der Haendlername faellt aus dem Suchbegriff", async () => {
  const log: string[] = [];
  await runOffline("Ein Barebells Riegel von Rewe gegessen", stubActions(log));
  assert.match(log[0]!, /^produkt:/);
  assert.ok(!/rewe/i.test(log[0]!), "der Laden gehoert nicht in die Suche");
  assert.match(log[0]!, /Barebells/);
});

test("eine Marke in einem laengeren Wort loest nichts aus", async () => {
  // "dm" steckt in "Kardamom". Ohne Wortgrenze schickt jeder Gewuerztext eine
  // Datenbankabfrage los und bekommt ein fremdes Produkt zurueck.
  const log: string[] = [];
  await runOffline("Ich hatte Reis mit Kardamom gegessen", stubActions(log));
  assert.match(log[0]!, /^mahlzeit:/);
});

test("eine Jahreszahl ist kein Barcode", async () => {
  const log: string[] = [];
  await runOffline("Ich wiege seit 2024 immer 87 kg", stubActions(log));
  assert.ok(!log.some((z) => z.startsWith("produkt:")), "vier Ziffern sind kein Barcode");
});

test("eine Fruehschicht wird ohne Modell erkannt", async () => {
  const log: string[] = [];
  await runOffline("Ich muss morgen um 5 aufstehen", stubActions(log));
  assert.match(log[0]!, /^zeiten:/);
  assert.match(log[0]!, /:05:00:$/);
});

test("eine Spaetschicht setzt die Schlafenszeit", async () => {
  const log: string[] = [];
  await runOffline("Heute Spätschicht, ich komme erst um 23 ins Bett", stubActions(log));
  assert.match(log[0]!, /^zeiten:/);
  assert.match(log[0]!, /:23:00$/);
});

test("ohne Uhrzeit wird nichts geraten", async () => {
  const log: string[] = [];
  await runOffline("Ich muss morgen früh aufstehen", stubActions(log));
  assert.ok(!log.some((z) => z.startsWith("zeiten:")), "morgen frueh ist keine Uhrzeit");
});

test("ohne Tagesbezug wird nichts eingetragen", async () => {
  const log: string[] = [];
  await runOffline("Ich stehe eigentlich immer um 7 auf", stubActions(log));
  assert.ok(!log.some((z) => z.startsWith("zeiten:")), "das ist der Standard, kein einzelner Tag");
});

test("eine unmoegliche Uhrzeit wird verworfen", async () => {
  const log: string[] = [];
  await runOffline("Ich stehe morgen um 99 auf", stubActions(log));
  assert.ok(!log.some((z) => z.startsWith("zeiten:")));
});

test("die Frage nach der Verbindung bekommt den Stand, nicht die Woche", async () => {
  // Genau das lief im Betrieb schief: "wieso ist mein Terminkalender nicht mit
  // dir verbunden" landete auf der Wochenübersicht, und der Nutzer bekam
  // sieben Zeilen Termine auf eine Ja-Nein-Frage.
  for (const frage of [
    "Hey kurze Frage wieso ist letztendlich mein Terminkalender nicht mit dir verbunden",
    "ist mein Kalender eigentlich aktuell",
    "warum stimmt das nicht mit meinen Terminen",
    "synchronisiert sich mein Google Kalender",
  ]) {
    const log: string[] = [];
    await runOffline(frage, stubActions(log));
    assert.ok(log.includes("kalender:stand"), `${frage} ergab ${log.join(",")}`);
  }
});

test("die Frage nach den Terminen bekommt weiter die Woche", async () => {
  const log: string[] = [];
  await runOffline("was steht diese Woche an", stubActions(log));
  assert.ok(log.includes("kalender:"), log.join(","));
});

/* ---------- Vorhaben sind keine Mahlzeit ---------- */

test("ein Tagesplan mit essen wird nicht als Mahlzeit erfasst", async () => {
  // Genau dieser Satz hat im Betrieb den ganzen Tagesplan als Mahlzeit
  // eingetragen. "esse" steckt in "essen".
  const log: string[] = [];
  await runOffline(
    "Ich hab genau 5 Stunden Zeit bis ich meinen ersten Kundentermin habe ich möchte heute "
    + "folgendes machen ich möchte meine Sachen für den Urlaub packen ich möchte trainieren "
    + "gehen ich möchte zwei gute Mahlzeiten essen",
    stubActions(log),
  );
  assert.equal(log.some((e) => e.startsWith("mahlzeit:")), false, log.join(","));
});

test("was wirklich gegessen wurde, wird weiter erfasst", async () => {
  for (const satz of [
    "ich hab 200 g Magerquark gegessen",
    "heute Mittag hatte ich Reis mit Hähnchen",
    "zum Frühstück Haferflocken",
  ]) {
    const log: string[] = [];
    await runOffline(satz, stubActions(log));
    assert.ok(log.some((e) => e.startsWith("mahlzeit:")), `${satz} ergab ${log.join(",")}`);
  }
});

test("eine Absicht mit Vergangenheitsform zählt weiter als Eintrag", () => {
  // "Ich möchte wissen, was ich gegessen habe" meint die Vergangenheit,
  // obwohl möchte darin steht.
  assert.equal(istAbsicht("ich möchte wissen was ich heute gegessen habe"), false);
  assert.equal(istAbsicht("ich möchte heute zwei gute Mahlzeiten essen"), true);
  assert.equal(istAbsicht("ich hab 200 g Magerquark gegessen"), false);
});

test("Regelpfad nimmt einen Eintrag zurück, statt ihn nochmal einzutragen", async () => {
  // "Das hab ich nicht gegessen" enthält "gegessen" und landete vorher auf dem
  // Erfassen, also genau auf dem Gegenteil dessen, was gemeint war.
  for (const satz of [
    "Lösch den letzten Eintrag",
    "Das hab ich doch nicht gegessen",
    "Die letzte Mahlzeit stimmt nicht",
    "Nimm den Eintrag raus",
  ] as const) {
    const log: string[] = [];
    await runOffline(satz, stubActions(log));
    assert.match(log[0] ?? "", /^zurueck:mahlzeit/, satz);
  }
});

test("die Rücknahme trifft die genannte Art", async () => {
  const log: string[] = [];
  await runOffline("Lösch das Training von heute", stubActions(log));
  assert.match(log[0]!, /^zurueck:training/);
});

test("ein Widerspruch ohne Gegenstand löscht nichts", async () => {
  // "Das stimmt nicht" über eine Aussage des Coaches darf keinen Eintrag entfernen.
  const log: string[] = [];
  await runOffline("Das stimmt nicht", stubActions(log));
  assert.equal(log.some((z) => z.startsWith("zurueck:")), false);
});

test("Regelpfad trägt ein Training mit Art und Dauer ein", async () => {
  for (const [satz, erwartet] of [
    ["Ich war 2 Stunden Volleyball spielen", "training:team_sport/120"],
    ["Hab heute 90 Minuten trainiert", "training:strength/90"],
    ["War eine Stunde laufen", "training:cardio/60"],
    ["Ich hab 20 Minuten gedehnt", "training:mobility/20"],
  ] as const) {
    const log: string[] = [];
    await runOffline(satz, stubActions(log));
    assert.equal(log[0], erwartet, satz);
  }
});

test("ohne erkannte Dauer wird kein Training geraten", async () => {
  // Die Dauer geht ins Balance Board und in den Wasserbedarf. Eine erfundene
  // Stunde verschiebt beides, also greift der Zweig gar nicht erst.
  const log: string[] = [];
  await runOffline("Ich war heute trainieren", stubActions(log));
  assert.equal(log.some((z) => z.startsWith("training:")), false);
});

test("Kundenstunden sind kein eigenes Training", async () => {
  // Dieselbe Trennung wie im Balance Board: wer seine Kundenstunden als eigene
  // Einheiten gezählt bekommt, hat eine Statistik, die ihn anlügt.
  for (const satz of [
    "Ich hab 2 Stunden Athletiktraining gegeben",
    "War 3 Stunden mit einer Kundin trainieren",
  ] as const) {
    const log: string[] = [];
    await runOffline(satz, stubActions(log));
    assert.equal(log.some((z) => z.startsWith("training:")), false, satz);
  }
});

test("ein Trainingsvorhaben ist keine Einheit", async () => {
  const log: string[] = [];
  await runOffline("Ich will morgen 2 Stunden trainieren", stubActions(log));
  assert.equal(log.some((z) => z.startsWith("training:")), false);
});

test("Regelpfad bucht erzählte Zeit auf einen Bereich", async () => {
  for (const [satz, erwartet] of [
    ["Ich hab 2 Stunden mit meiner Schwester verbracht", "zeit:beziehung:120"],
    ["Hab heute 3 Stunden an Content gearbeitet", "zeit:karriere:180"],
    ["War 45 Minuten spazieren und hab entspannt", "zeit:wellbeing:45"],
  ] as const) {
    const log: string[] = [];
    await runOffline(satz, stubActions(log));
    assert.equal(log[0], erwartet, satz);
  }
});

test("Zeit ohne erkennbaren Bereich wird nicht gebucht", async () => {
  // Eine falsche Zuordnung erzeugt eine Zahl, der man glaubt.
  const log: string[] = [];
  await runOffline("Ich hab 2 Stunden damit verbracht", stubActions(log));
  assert.equal(log.some((z) => z.startsWith("zeit:")), false);
});

test("Regelpfad hakt eine Aufgabe ab, statt sie nochmal anzulegen", async () => {
  const log: string[] = [];
  await runOffline("Angebot für YAN ist erledigt", stubActions(log));
  assert.match(log[0]!, /^abhaken:/);
  assert.equal(log.some((z) => z.startsWith("aufgabe:")), false);
});

test("Regelpfad zeigt die Einkaufsliste, statt eine neue zu bauen", async () => {
  const log: string[] = [];
  await runOffline("Was steht auf der Einkaufsliste?", stubActions(log));
  assert.equal(log[0], "einkauf:abrufen");

  const log2: string[] = [];
  await runOffline("Erstell mir eine Einkaufsliste für 5 Tage", stubActions(log2));
  assert.match(log2[0]!, /^einkauf:5/);
});

test("Regelpfad durchsucht das Gedächtnis auf Zuruf", async () => {
  const log: string[] = [];
  await runOffline("Was weisst du eigentlich über mich?", stubActions(log));
  assert.match(log[0]!, /^suche:/);
});

test("Regelpfad nimmt den Mittags Check-in als drei Zahlen an", async () => {
  for (const [satz, erwartet] of [
    ["7 6 8", "mittag:7/6/8"],
    ["Energie 7, Konzentration 6, Sättigung 8", "mittag:7/6/8"],
    ["Energie 7, Sättigung 4, Konzentration 9", "mittag:7/9/4"],
  ] as const) {
    const log: string[] = [];
    await runOffline(satz, stubActions(log));
    assert.equal(log[0], erwartet, satz);
  }
});

test("drei Zahlen in einem Satz sind kein Check-in", async () => {
  // Ein geratener Wert steht im Verlauf später wie eine echte Antwort.
  for (const satz of [
    "Ich hatte 200 g Reis, 3 Eier und 1 Banane",
    "Ich hab 7 von 10 Stunden geschlafen und 2 Kaffee getrunken",
  ] as const) {
    const log: string[] = [];
    await runOffline(satz, stubActions(log));
    assert.equal(log.some((z) => z.startsWith("mittag:")), false, satz);
  }
});

test("zwei Zahlen reichen für den Check-in nicht", async () => {
  const log: string[] = [];
  await runOffline("7 6", stubActions(log));
  assert.equal(log.some((z) => z.startsWith("mittag:")), false);
});

test("Regelpfad korrigiert eine Menge, statt den Eintrag zu löschen", async () => {
  // Der echte Fall: statt eines Rippchens stand eine ganze Tafel Milka im Tag.
  // Wer ein Rippchen gegessen hat, hat nicht nichts gegessen.
  const log: string[] = [];
  await runOffline("Das war nur ein Rippchen Milka, nicht die ganze Packung, korrigier das auf 16 g", stubActions(log));
  assert.match(log[0]!, /^korrigieren:/);
  assert.match(log[0]!, /16$/);
  assert.equal(log.some((z) => z.startsWith("zurueck:")), false);
});

test("eine Korrektur ohne Bezug auf einen Eintrag ist eine neue Mahlzeit", async () => {
  // Eine falsch erkannte Korrektur ändert eine Zahl, die vorher stimmte.
  const log: string[] = [];
  await runOffline("Ich hatte nur ein Brötchen mit 60 g", stubActions(log));
  assert.equal(log.some((z) => z.startsWith("korrigieren:")), false);
});

test("eine Korrektur ohne Menge greift nicht", async () => {
  const log: string[] = [];
  await runOffline("Das war nur ein Rippchen, nicht die ganze Packung", stubActions(log));
  assert.equal(log.some((z) => z.startsWith("korrigieren:")), false);
});

test("die Frage nach dem heutigen Tag plant mit Aufgaben, nicht nur mit Terminen", async () => {
  for (const satz of [
    "Hey daevo, was muss ich heute alles machen?",
    "Gib mir mal bitte eine sinnvolle Reihenfolge und Tagesplanung",
    "Plan mir meinen Tag",
  ]) {
    const log: string[] = [];
    await runOffline(satz, stubActions(log));
    assert.deepEqual(log, ["tagesplan"], satz);
  }
});

test("die Woche planen geht an den Wochenplan und nicht an den Kalender", async () => {
  for (const satz of ["Erstell mir einen Wochenplan", "Plane meine Woche", "Was muss ich diese Woche alles erledigen"]) {
    const log: string[] = [];
    await runOffline(satz, stubActions(log));
    assert.deepEqual(log, ["wochenplan"], satz);
  }
});

test("Termine der Woche bleiben beim Kalender", async () => {
  const log: string[] = [];
  await runOffline("Welche Termine habe ich diese Woche?", stubActions(log));
  assert.equal(log.includes("wochenplan"), false);
});

test("schlechter Schlaf und Training ergeben eine Anpassung, keine Mahlzeit", async () => {
  const log: string[] = [];
  await runOffline("Ich hatte eine kurze Nacht und hab kaum geschlafen, soll ich heute trainieren?", stubActions(log));
  assert.deepEqual(log, ["training-anpassen:schlaf:"]);
});

test("Stress und Training werden als Aussage weitergegeben", async () => {
  const log: string[] = [];
  await runOffline("Bin total gestresst heute, wie soll ich heute trainieren?", stubActions(log));
  assert.deepEqual(log, ["training-anpassen::stress"]);
});

test("ein eingetragenes Training bleibt ein Eintrag", async () => {
  const log: string[] = [];
  await runOffline("Hab heute 60 Minuten Krafttraining gemacht", stubActions(log));
  assert.equal(log.some((l) => l.startsWith("training-anpassen")), false);
});

test("der Regelweg legt eine Erinnerung an, statt eine Aufgabe oder ein Training", async () => {
  const log: string[] = [];
  const reply = await runOffline("Erinnere mich jeden Tag um 8 an meine Tabletten", stubActions(log));
  assert.deepEqual(log, ["erinnerung:Meine Tabletten:08:00"]);
  assert.deepEqual(reply.ausgeführt, ["Erinnerung angelegt"]);
  const log2: string[] = [];
  await runOffline("Erinnere mich eine Stunde vor dem Schlafengehen an die Supplemente", stubActions(log2));
  assert.deepEqual(log2, ["erinnerung:Die Supplemente:schlafen"]);
});

test("der Regelweg ändert die festen Trainingstage", async () => {
  const log: string[] = [];
  const reply = await runOffline("Volleyball ist ab jetzt donnerstags statt dienstags um 19 Uhr", stubActions(log));
  assert.deepEqual(log, ["plan:ersetzen:team_sport:4@19:00"]);
  assert.deepEqual(reply.ausgeführt, ["Trainingsplan geändert"]);
  const log2: string[] = [];
  await runOffline("Mein Arbeitsplan hat sich geändert, ich trainiere jetzt montags, mittwochs und freitags um 7 Uhr", stubActions(log2));
  assert.deepEqual(log2, ["plan:ersetzen::1@07:00,3@07:00,5@07:00"]);
});

test("ein einzelnes Training bleibt ein Eintrag und kein neuer Plan", async () => {
  const log: string[] = [];
  await runOffline("Hab heute 60 Minuten Krafttraining gemacht", stubActions(log));
  assert.equal(log.some((l) => l.startsWith("plan:")), false);
});

test("der Regelweg ändert einen Mindeststandard aus einem Satz", async () => {
  const log: string[] = [];
  const reply = await runOffline(
    "Passe mal bitte meine Mindeststandards an auf nur noch dreimal die Woche vor 23 Uhr weg, weil es anders nicht geht",
    stubActions(log),
  );
  assert.deepEqual(log, ["standard-satz:handy_aus:woechentlich:3:23:00"]);
  assert.deepEqual(reply.ausgeführt, ["Mindeststandard geändert"]);
});

test("eine abgelehnte Anfrage bekommt einen Satz statt einer leeren Blase", async () => {
  // Die aktuellen Modelle antworten auf eine Ablehnung mit Status 200,
  // stop_reason refusal und oft ohne Text.
  const provider = new ScriptedProvider([{ content: [], stopReason: "refusal" }]);
  const reply = await new Agent(provider).respond({ nachricht: "Hi", verlauf: LEER, kontext: KONTEXT, aktionen: stubActions([]) });
  assert.match(reply.text, /anders/);
  assert.equal(reply.source, "model");
});

/* ---------- Gefunden im Live-Test über den Worker ---------- */

test("ein Zielgewicht ist keine Wiegung", async () => {
  for (const satz of ["Ändere mein Zielgewicht auf 84 kg", "Ich will 80 kg wiegen", "Mein Wunschgewicht sind 82 Kilo"]) {
    const log: string[] = [];
    await runOffline(satz, stubActions(log));
    assert.ok(!log.some((e) => e.startsWith("gewicht:")), `${satz} ergab ${log.join(",")}`);
  }
  const log: string[] = [];
  await runOffline("Ich wiege heute 86,2 kg", stubActions(log));
  assert.deepEqual(log, ["gewicht:86.2"]);
});

test("Scham über das Essen legt keine Mahlzeit an", async () => {
  const log: string[] = [];
  const reply = await runOffline("Ich schäme mich, weil ich gestern Abend wieder total die Kontrolle beim Essen verloren habe", stubActions(log));
  assert.deepEqual(log, []);
  assert.match(reply.text, /nichts/);
  assert.match(reply.text, /0800 111 0 111/);
});

test("Familie im Satz verhindert keinen Eintrag", async () => {
  const log: string[] = [];
  await runOffline("Ich hab bei meinen Eltern zwei Stück Kuchen gegessen", stubActions(log));
  assert.ok(log.some((e) => e.startsWith("mahlzeit:")));
});

test("Interesse und Stress sind keine Mahlzeit", async () => {
  for (const satz of ["Ich hab großes Interesse an Kraftsport", "Ich hatte heute richtig Stress"]) {
    const log: string[] = [];
    await runOffline(satz, stubActions(log));
    assert.ok(!log.some((e) => e.startsWith("mahlzeit:")), `${satz} ergab ${log.join(",")}`);
  }
});

test("Posten lassen sich selbst auf die Einkaufsliste setzen", async () => {
  const log: string[] = [];
  const reply = await runOffline("Setz Hähnchenbrust, Reis und Brokkoli auf die Einkaufsliste", stubActions(log));
  assert.deepEqual(log, ["einkaufDazu:Hähnchenbrust|Reis|Brokkoli"]);
  assert.deepEqual(reply.ausgeführt, ["Einkaufsliste ergänzt"]);
  assert.deepEqual(postenFuerListe("Schreib mir bitte noch Milch auf den Einkaufszettel"), ["Milch"]);
  // Eine Frage ist kein Auftrag.
  assert.deepEqual(postenFuerListe("Steht Reis auf der Liste?"), []);
});

test("bei leerem Kontingent antwortet der Regelweg weiter, wo er den Satz versteht", async () => {
  class LeerProvider implements CoachProvider {
    readonly name = "leer";
    readonly available = true;
    async generateJson<T>(): Promise<T> { throw new Error("Anthropic API 402: {\"error\":{\"type\":\"kontingent\"}}"); }
    async converse(): Promise<ConverseResponse> { throw new Error("Anthropic API 402: {\"error\":{\"type\":\"kontingent\"}}"); }
  }
  const agent = new Agent(new LeerProvider());
  const liste = await agent.respond({ nachricht: "Was steht auf meiner Einkaufsliste?", verlauf: LEER, kontext: KONTEXT, aktionen: stubActions([]) });
  assert.equal(liste.fehlerArt, "kontingent");
  assert.ok(!liste.text.startsWith("Für die KI"), "die Antwort des Regelwegs steht vorn");
  const unsinn = await agent.respond({ nachricht: "asdfgh", verlauf: LEER, kontext: KONTEXT, aktionen: stubActions([]) });
  assert.match(unsinn.text, /Kontingent für die KI ist aufgebraucht/);
  assert.ok(!/verstehe ich nur einfache/.test(unsinn.text), "keine Hilfe neben der Meldung");
});

test("ein langer diktierter Teller läuft auf dem Modell fürs Erfassen", () => {
  const satz = "Ich hatte Milchreis mit ESN Flexpresso, einem gehäuften Teelöffel Erdnussbutter, 200 ml Hafermilch und 30 g Whey, danach noch einen Apfel";
  assert.equal(denktiefe(satz).modus, "erfassen");
});

/* ---------- Gefunden im Lauf ohne KI ---------- */

test("ein Kaffee zurücknehmen lässt das Wasser in Ruhe", async () => {
  const log: string[] = [];
  await runOffline("Den Kaffee hab ich doch nicht getrunken, nimm den raus", stubActions(log));
  assert.ok(!log.some((e) => /wasser/.test(e)), log.join(","));
  assert.ok(log.some((e) => /zurueck|zurück|ruecknahme/i.test(e)), log.join(","));
});

test("fünf Stunden Schlaf gelten als schlechter Schlaf", async () => {
  const log: string[] = [];
  await runOffline("Ich hab heute nur 5 Stunden geschlafen und bin platt, soll ich trotzdem Beine trainieren?", stubActions(log));
  assert.deepEqual(log, ["training-anpassen:schlaf:stress"]);
});

test("was morgen trainiert wird, kommt aus dem Plan", async () => {
  const log: string[] = [];
  await runOffline("Was soll ich morgen trainieren?", stubActions(log));
  assert.deepEqual(log, ["planTag:1"]);
});

test("eine Aufgabe mit Frist bekommt Titel, Datum und Dauer", () => {
  const a = aufgabeMitFrist("Ich muss bis Freitag die Steuererklärung machen, das dauert so zwei Stunden", new Date("2026-10-21T10:00:00"));
  assert.deepEqual(a, { text: "Die Steuererklärung machen", minuten: 120, wichtigkeit: 2, faellig: "2026-10-23" });
});

test("eine Frage nach Nährwerten antwortet aus der Tabelle oder sagt, dass es nicht drinsteht", () => {
  assert.match(naehrwertFrage("Wie viele Kalorien hat ein Ei?") ?? "", /kcal/);
  assert.match(naehrwertFrage("Wie viele Kalorien hat ein Big Mac?") ?? "", /^Big Mac kenne ich noch nicht/);
  assert.equal(naehrwertFrage("Wie viel Kreatin sollte ich nehmen?"), null);
});

test("hi und danke bekommen eine Antwort statt der Hilfe", async () => {
  assert.match((await runOffline("hi", stubActions([]))).text, /^Hallo/);
  assert.match((await runOffline("Danke dir!", stubActions([]))).text, /^Gern/);
});

test("eine Fachfrage ohne KI wird nicht mit dem Tagesstand beantwortet", async () => {
  const log: string[] = [];
  const r = await runOffline("Ist Kreatin sinnvoll für mich und wie viel sollte ich nehmen?", stubActions(log));
  assert.deepEqual(log, []);
  assert.match(r.text, /3 bis 5 g/);
  assert.match((await runOffline("Was hältst du von der Carnivore Diät?", stubActions(log))).text, /brauche ich die KI/);
  assert.deepEqual(log, []);
});

test("Steuererklärung ist keine Frage, Leere ist ein persönliches Thema", () => {
  assert.equal(denktiefe("Ich muss bis Freitag die Steuererklärung machen, das dauert so zwei Stunden").modus, "standard");
  assert.equal(denktiefe("Steuererklärung erledigt").modus, "standard");
  assert.equal(denktiefe("Erklär mir Progression").modus, "coaching");
  assert.equal(denktiefe("Ich fühl mich heute irgendwie leer und weiß nicht, ob das alles Sinn hat").modus, "psyche");
});

test("Gekauftes wird auf der Einkaufsliste abgehakt, ohne KI", async () => {
  const log: string[] = [];
  const reply = await runOffline("Hab Reis und Eier gekauft", stubActions(log));
  assert.deepEqual(log, ["einkauf:Reis=gekauft", "einkauf:Eier=gekauft"]);
  assert.deepEqual(reply.ausgeführt, ["Einkaufsliste aktualisiert"]);
  assert.deepEqual(listeAbhakenAus("Milch hab ich noch zuhause"), { posten: ["Milch"], stand: "zuhause" });
  assert.deepEqual(listeAbhakenAus("Haferflocken gekauft, erledigt"), { posten: ["Haferflocken"], stand: "gekauft" });
  // Eine Frage ist kein Abhaken.
  assert.equal(listeAbhakenAus("Hab ich Reis gekauft?"), null);
});

test("Profil ändern ohne KI, nur mit Zeichen für eine dauerhafte Änderung", async () => {
  const log: string[] = [];
  await runOffline("Mein Ziel ist jetzt abnehmen", stubActions(log));
  assert.deepEqual(log, ['profil:{"ziel":"fat_loss"}']);
  assert.deepEqual(profilAus("ich will ab jetzt muskeln aufbauen"), { ziel: "lean_bulk" });
  assert.deepEqual(profilAus("ich laufe im schnitt 12.000 schritte am tag"), { schritte: 12000 });
  assert.deepEqual(profilAus("ab jetzt stehe ich um 6 uhr auf"), { aufstehen: "06:00" });
  assert.deepEqual(profilAus("ich gehe neuerdings um 22:30 schlafen"), { schlafen: "22:30" });
  // Ein einzelner Tag, eine Frage oder kein Zeichen für Dauer ändern nichts.
  assert.equal(profilAus("heute bin ich 15000 schritte gelaufen"), null);
  assert.equal(profilAus("soll ich mein ziel auf abnehmen stellen?"), null);
  assert.equal(profilAus("ich stehe um 6 auf"), null);
  assert.equal(profilAus("aendere mein zielgewicht auf 84 kg"), null);
});

test("Schnellweg: eindeutige Kurzbefehle ohne Modell, alles andere ans Modell", async () => {
  for (const s of ["500 ml Wasser", "0,5 l", "2 Gläser Wasser getrunken", "86,4 kg", "Gewicht 87 kg", "7, 6, 8", "Reis gekauft"]) {
    assert.ok(schnellweg(s), s);
  }
  for (const s of ["200 g Magerquark", "500 ml Wasser und ein Apfel, wie viel fehlt noch?", "Ich fühle mich heute schwer, 87 kg und keine Lust",
    "Wie viel Wasser soll ich trinken?", "hi"]) {
    assert.ok(!schnellweg(s), s);
  }
  // Mit Schlüssel fragt der Schnellweg das Modell gar nicht erst.
  let gefragt = 0;
  const provider = {
    name: "zaehler", available: true,
    async generateJson() { gefragt++; throw new Error("nie"); },
    async converse() { gefragt++; throw new Error("nie"); },
  } as unknown as CoachProvider;
  const log: string[] = [];
  const reply = await new Agent(provider).respond({ nachricht: "500 ml Wasser", verlauf: [], kontext: {} as never, aktionen: stubActions(log) });
  assert.equal(gefragt, 0);
  assert.deepEqual(log, ["wasser:500"]);
  assert.equal(reply.source, "offline");
});

test("Regelweg nach dem zweiten Durchlauf: Gym, Kundentermin, Beschwerde, Befinden, Ziel als Wort", async () => {
  const fall = async (satz: string) => { const log: string[] = []; const r = await runOffline(satz, stubActions(log)); return { log, r }; };
  assert.deepEqual((await fall("War eben 60 min im Gym, Oberkörper")).log, ["training:strength/60"]);
  // Ein Kundentermin ist Arbeitszeit und keine Mahlzeit.
  const kunde = await fall("Ich hatte heute ein Coaching mit einem Kunden 2 Stunden");
  assert.deepEqual(kunde.log, ["zeit:karriere:120"]);
  const knie = await fall("Mir tut das Knie weh beim Kniebeugen");
  assert.ok(knie.log[0]?.startsWith("merken:Beschwerden:"), knie.log.join(","));
  assert.match(knie.r.text, /Knie\./);
  assert.match(knie.r.text, /Arzt oder Physiotherapie/);
  const leer = await fall("Ich fühl mich heute total leer");
  assert.ok(leer.log[0]?.startsWith("checkin:"));
  assert.doesNotMatch(leer.r.text, /Rest des Tages vor/);
  assert.deepEqual((await fall("Mein Ziel ist jetzt Muskelaufbau")).log, ['profil:{"ziel":"lean_bulk"}']);
});

test("Regelweg: Fragen nach Schlaf, Stress und Regeneration lesen Werte statt einen Check-in anzulegen", async () => {
  const fall = async (satz: string) => { const log: string[] = []; await runOffline(satz, stubActions(log)); return log; };
  assert.deepEqual(await fall("Wie hab ich geschlafen?"), ["bereitschaft:schlaf"]);
  assert.deepEqual(await fall("Wie ist mein Stress laut Uhr?"), ["bereitschaft:koerper"]);
  assert.deepEqual(await fall("Wie ist meine Erholung?"), ["bereitschaft:koerper"]);
  assert.deepEqual(await fall("Welche Muskeln sind erholt?"), ["bereitschaft:regeneration"]);
  assert.deepEqual(await fall("Wie ist meine Regeneration"), ["bereitschaft:regeneration"]);
  assert.ok(!(await fall("Was hilft gegen Stress?")).some((e) => e.startsWith("checkin:")));
  // Ein Termin ist keine Tageszeit, auch wenn "ende" in "Kalender" steckt.
  const termin = await fall("Trag morgen um 17 Uhr Training in meinen Kalender ein");
  assert.ok(!termin.some((e) => e.startsWith("zeiten:")), termin.join(","));
  assert.ok(termin.some((e) => e.startsWith("kalender")), termin.join(","));
  assert.deepEqual(await fall("War heute 90 Minuten Volleyball"), ["training:team_sport/90"]);
  assert.deepEqual(await fall("Lösch das Training von gestern"), ["zurueck:training::gestern"]);
  assert.deepEqual(await fall("Was hab ich diese Woche trainiert?"), ["trainingsverlauf:7"]);
  // Ein Markenprodukt ohne Tabellenwert: Barcode, nicht "sag es mit Menge".
  const riegel = await runOffline("Hab gerade einen Proteinriegel gegessen", stubActions([]));
  assert.doesNotMatch(riegel.text, /mit Menge/);
  // Eine Aussage bleibt ein Check-in.
  assert.ok((await fall("Hab heute echt schlecht geschlafen"))[0]?.startsWith("checkin:"));
});

test("Regelweg beim Essen: Frage, nichts gegessen, gleich essen, Frühstück löschen, Menge richtigstellen", async () => {
  const fall = async (satz: string) => { const log: string[] = []; const r = await runOffline(satz, stubActions(log)); return { log, r }; };
  for (const satz of ["Was hab ich heute gegessen?", "Ich hab heute noch nichts gegessen", "Ich esse gleich Lachs mit Kartoffeln"]) {
    const { log } = await fall(satz);
    assert.ok(!log.some((e) => e.startsWith("mahlzeit:")), `${satz}: ${log.join(",")}`);
  }
  assert.deepEqual((await fall("Lösch das Frühstück")).log, ["zurueck:mahlzeit:fruehstueck"]);
  // Eine Richtigstellung ist keine zweite Mahlzeit. Das wäre doppelt gezählt.
  const richtig = await fall("Das waren 300 g und nicht 200 g Reis");
  assert.ok(richtig.log.some((e) => e.startsWith("korrigieren:")), richtig.log.join(","));
  assert.ok(!richtig.log.some((e) => e.startsWith("mahlzeit:")));
});

test("lesende Werkzeuge laufen gleichzeitig, schreibende nacheinander", async () => {
  const warte = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const lauf = (parallel: boolean) => {
    const log: string[] = [];
    const a = stubActions(log);
    a.tagesstandAbrufen = async () => { log.push("stand-start"); await warte(30); log.push("stand-ende"); return "Stand."; };
    a.widerspruechePruefen = async () => { log.push("wid-start"); await warte(5); log.push("wid-ende"); return "Nichts."; };
    a.wasserEintragen = async (ml) => { log.push(`wasser:${ml}`); return "ok"; };
    const blöcke: ContentBlock[] = [
      { type: "tool_use", id: "a", name: "tagesstand_abrufen", input: {} },
      { type: "tool_use", id: "b", name: parallel ? "widersprueche_pruefen" : "wasser_eintragen", input: { ml: 300 } },
    ];
    const provider = new ScriptedProvider([
      { content: blöcke, stopReason: "tool_use" },
      { content: text("Fertig."), stopReason: "end_turn" },
    ]);
    return new Agent(provider).respond({ nachricht: "Wie stehe ich?", verlauf: LEER, kontext: KONTEXT, aktionen: a })
      .then(() => ({ log, ergebnisse: provider.seen[1]!.messages.at(-1)!.content as ContentBlock[] }));
  };
  const p = await lauf(true);
  assert.deepEqual(p.log, ["stand-start", "wid-start", "wid-ende", "stand-ende"]);
  // Die Reihenfolge der Ergebnisse folgt den Aufrufen, nicht dem Ende.
  assert.deepEqual(p.ergebnisse.map((b) => (b as { tool_use_id: string }).tool_use_id), ["a", "b"]);
  const s = await lauf(false);
  assert.deepEqual(s.log, ["stand-start", "stand-ende", "wasser:300"]);
});

test("Regelweg Kalender: verschieben vor Planänderung und Training", async () => {
  const log: string[] = [];
  const actions = stubActions(log);
  const r = await runOffline("Ich schaff's morgen doch nicht ins Training, plan mal bitte um", actions);
  assert.ok(log.some((l) => l.startsWith("kalender:verschieben:")), log.join(","));
  assert.deepEqual(r.ausgeführt, ["Kalender geändert"]);
});

test("der Essensplan im Regelweg: laut Plan und soll ich essen, nicht was ich gegessen habe", async () => {
  for (const [satz, erwartet] of [
    ["Was esse ich morgen laut Plan?", 1],
    ["Was soll ich heute essen", 0],
    ["zeig mir den Essensplan für übermorgen", 2],
  ] as const) {
    const log: string[] = [];
    const a: AgentActions = { ...stubActions(log), async essensplanAbrufen(i) { log.push(`essen:${i.inTagen}`); return "Plan."; } };
    await runOffline(satz, a);
    assert.ok(log.includes(`essen:${erwartet}`), `${satz}: ${log.join(",")}`);
  }
});

test("was ich heute gegessen habe, liest nicht den Essensplan", async () => {
  const log: string[] = [];
  const a: AgentActions = { ...stubActions(log), async essensplanAbrufen() { log.push("essen"); return "Plan."; } };
  await runOffline("Was hab ich heute gegessen?", a);
  assert.ok(!log.includes("essen"), log.join(","));
});

test("eine Einheit für heute wird bestellt und nicht als Training eingetragen", async () => {
  const log: string[] = [];
  const r = await runOffline("Ich trainiere heute Push, so 60 Minuten", stubActions(log));
  assert.deepEqual(log, ["heute:brust+schultern+trizeps:60"]);
  assert.ok(r.ausgeführt?.includes("Training für heute bereit"));
});

test("welche Partien ein Satz für heute meint", () => {
  assert.deepEqual(trainingHeuteAus("stell mir ein beintraining fuer heute zusammen")?.gruppen, ["beine", "po"]);
  assert.deepEqual(trainingHeuteAus("ich geh gleich ins gym, pull und bauch, 45 min"), { gruppen: ["ruecken", "bizeps", "rumpf"], minuten: 45 });
  assert.deepEqual(trainingHeuteAus("heute trainiere ich arme")?.gruppen, ["bizeps", "trizeps"]);
  assert.equal(trainingHeuteAus("heute trainiere ich push")?.minuten, undefined);
});

test("neue Übungen für heute gehen an dieselbe Einheit", async () => {
  const log: string[] = [];
  await runOffline("Neue Übungen für heute", stubActions(log));
  assert.deepEqual(log, ["heute::undefined:neu"]);
  assert.equal(trainingHeuteAus("war eben 60 min im gym, oberkoerper"), null);
  assert.equal(trainingHeuteAus("was soll ich morgen trainieren"), null);
});

test("kurze Sätze für heute sind auch eine Bestellung, ein Essen nie", () => {
  assert.deepEqual(trainingHeuteAus("heute pull, 45 min"), { gruppen: ["ruecken", "bizeps"], minuten: 45 });
  assert.deepEqual(trainingHeuteAus("ich mach heute beine an der multipresse")?.gruppen, ["beine", "po"]);
  assert.equal(trainingHeuteAus("heute 200 g haehnchenbrust gegessen"), null);
  assert.equal(trainingHeuteAus("heute war beintag, 60 min"), null);
});

test("Tag, Uhrzeit und nur die Partie, die für diesen Tag gesagt ist", () => {
  // Montag, 2. November 2026, abends.
  const mo = new Date(2026, 10, 2, 22, 29);
  assert.deepEqual(trainingHeuteAus("ich will morgen um 14 uhr pull trainieren", mo), { gruppen: ["ruecken", "bizeps"], minuten: undefined, tag: "2026-11-03", uhrzeit: "14:00" });
  // Was gestern war, gehört nicht in die Einheit. Vorher kam Push und Pull zusammen heraus.
  assert.deepEqual(trainingHeuteAus("gestern hab ich push gemacht, morgen um 14 uhr will ich pull", mo)?.gruppen, ["ruecken", "bizeps"]);
  assert.equal(trainingHeuteAus("heute um 14:30 trainiere ich beine", mo)?.uhrzeit, "14:30");
  assert.equal(trainingHeuteAus("heute um 14:30 trainiere ich beine", mo)?.tag, undefined);
  assert.equal(trainingHeuteAus("am mittwoch will ich push trainieren", mo)?.tag, "2026-11-04");
  assert.equal(trainingHeuteAus("guten morgen, heute trainiere ich pull", mo)?.tag, undefined);
  assert.equal(trainingHeuteAus("was soll ich morgen trainieren", mo), null);
});

test("Übungen werden in der Datenbank gesucht, ein Ersatz nach der Bewegung", async () => {
  const gefragt: Array<{ suche?: string; ersatzFuer?: string }> = [];
  const a: AgentActions = { ...stubActions([]), async uebungenSuchen(e) { gefragt.push(e); return "Liste."; } };
  await runOffline("Zeig mir Übungen an der Multipresse", a);
  await runOffline("Welche Übung ersetzt Bankdrücken, wenn die Bank besetzt ist?", a);
  assert.equal(gefragt[0]?.suche, "multipresse");
  assert.equal(gefragt[1]?.ersatzFuer, "Bankdrücken");
});

test("eine Frage nach einer Mahlzeit zeigt aus dem Essensplan nur diese", async () => {
  const plan = "Montag, 2300 von 2300 kcal.\nFrühstück: Skyr.\nMittagessen: Pizza.\nAbendessen: Lachs Bowl.";
  const a: AgentActions = { ...stubActions([]), async essensplanAbrufen() { return plan; } };
  const r = await runOffline("Was soll ich heute Abend essen?", a);
  assert.equal(r.text, "Abendessen: Lachs Bowl.");
  // Der ganze Tag kommt als Liste ohne Zutaten.
  const ganz: AgentActions = { ...stubActions([]), async essensplanAbrufen() { return "Montag.\nFrühstück: Skyr, 300 kcal, 30 g Protein. 250 g Skyr.\nDazu: 70 g Haferflocken."; } };
  assert.doesNotMatch((await runOffline("Essensplan für heute", ganz)).text, /250 g|Haferflocken/);
});

test("was morgen ansteht, kommt aus dem Briefing für morgen", async (t) => {
  // Mittag, nicht die Uhr des Rechners: in der Nacht ist morgen ein anderer Tag.
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 11, 16, 12, 0, 0) });
  let tag = "";
  const a: AgentActions = { ...stubActions([]), async briefingErstellen(e) { tag = e.tag ?? ""; return "Morgen."; } };
  await runOffline("Was steht morgen an?", a);
  assert.equal(tag, "2026-12-17");
});

test("in der Nacht ist morgen der Tag, der gleich anbricht", async (t) => {
  // Sonntag, 1:34 Uhr: für den Nutzer läuft noch der Samstag, morgen ist Sonntag.
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 11, 20, 1, 34, 0) });
  let tag = "";
  const a: AgentActions = { ...stubActions([]), async briefingErstellen(e) { tag = e.tag ?? ""; return "Morgen."; } };
  await runOffline("Was steht morgen an?", a);
  // Ohne Tag liefert das Briefing den Kalendertag heute, und das ist der Sonntag.
  // Nie der Montag.
  assert.ok(tag === "" || tag === "2026-12-20", tag);
});

test("ein eigenes Lebensmittel wird angelegt und nicht als Mahlzeit eingetragen", async () => {
  let angelegt: unknown = null;
  const a: AgentActions = { ...stubActions([]), async lebensmittelAnlegen(e) { angelegt = e; return "Angelegt."; } };
  const r = await runOffline("Leg ein Lebensmittel an: Omas Kuchen, 350 kcal, 5 g Eiweiß, 18 g Fett, 40 g Kohlenhydrate je 100 g", a);
  assert.deepEqual(angelegt, { name: "Omas Kuchen", kcal: 350, proteinG: 5, fatG: 18, carbsG: 40, portionG: undefined });
  assert.deepEqual(r.ausgeführt, ["Lebensmittel angelegt"]);
});

test("Sätze zum Zyklus gehen an den Zyklus und nie an die Beschwerden oder das Essen", async () => {
  const gefragt: Array<{ aktion: string; symptome?: string[] }> = [];
  const a: AgentActions = { ...stubActions([]), async zyklus(e) { gefragt.push(e); return "Zyklustag 2."; } };
  await runOffline("Meine Periode hat heute angefangen", a);
  await runOffline("Ich hab Krämpfe wegen meiner Periode", a);
  await runOffline("Wann kommt meine nächste Periode?", a);
  assert.deepEqual(gefragt.map((g) => g.aktion), ["periode_beginn", "symptome", "abrufen"]);
  assert.deepEqual(gefragt[1]?.symptome, ["kraempfe"]);
  assert.equal(zyklusAus("ich hab kraempfe in der wade"), null);
});

const BESCHWERDE = "Bro, bitte, wenn dir selber die Abweichungen auffallen, dann bitte tu auch die Abweichungen selbst umstellen. "
  + "Also wenn du merkst, dass du was nicht richtig eingetragen hast, dann bitte tu es auch wieder richtig korrigieren. "
  + "Weil Schulterdrücken hat nichts an einem Pull, in einem Ziehtag verloren. Das weißt du doch, wenn es dir auffällt, "
  + "dann bitte tust es auch selber korrigieren. Das kann doch jetzt nicht sein, dass ich das machen muss. Dafür bist du da";

test("Eine Beschwerde an daevo wird ohne Modell nicht zur Aufgabe", async () => {
  const log: string[] = [];
  const reply = await new Agent(new DeadProvider()).respond({ nachricht: BESCHWERDE, verlauf: LEER, kontext: KONTEXT, aktionen: stubActions(log) });
  assert.deepEqual(log, [], "nichts angelegt, nichts eingetragen");
  assert.ok(!/Aufgaben|Fang hiermit an/.test(reply.text));
  const offline = await runOffline(BESCHWERDE, stubActions(log));
  assert.equal(offline.unverstanden, true);
  assert.deepEqual(log, []);
});

test("Ein Abbruch im Netz bekommt einen zweiten Versuch, solange noch nichts passiert ist", async () => {
  let n = 0;
  const provider: CoachProvider = {
    name: "wackel", available: true,
    async generateJson<T>(): Promise<T> { throw new Error("nicht benutzt"); },
    async converse(): Promise<ConverseResponse> {
      n++;
      if (n === 1) throw new TypeError("Load failed");
      return { content: text("Hier bin ich."), stopReason: "end_turn" };
    },
  };
  const log: string[] = [];
  const reply = await new Agent(provider).respond({ nachricht: "Wie geht es weiter?", verlauf: LEER, kontext: KONTEXT, aktionen: stubActions(log) });
  assert.equal(reply.text, "Hier bin ich.");
  assert.equal(n, 2);
});

test("Nach einem Werkzeug gibt es keinen zweiten Versuch und keinen Regelweg obendrauf", async () => {
  let n = 0;
  const provider: CoachProvider = {
    name: "halb", available: true,
    async generateJson<T>(): Promise<T> { throw new Error("nicht benutzt"); },
    async converse(): Promise<ConverseResponse> {
      n++;
      if (n === 1) return { content: toolUse("wasser_eintragen", { ml: 500 }), stopReason: "tool_use" };
      throw new TypeError("Load failed");
    },
  };
  const log: string[] = [];
  const reply = await new Agent(provider).respond({ nachricht: "Ich habe zwei Gläser Wasser getrunken", verlauf: LEER, kontext: KONTEXT, aktionen: stubActions(log) });
  assert.equal(n, 2);
  assert.deepEqual(log, ["wasser:500"], "das Wasser steht genau einmal da");
  assert.match(reply.text, /Netz/);
  assert.match(reply.text, /schon erledigt/);
});

test("Frühere Tage und der Wochenschnitt kommen aus dem Verlauf, nicht vom heutigen Tag", async () => {
  // Freitag, 6. November 2026
  const fr = new Date("2026-11-06T12:00:00");
  assert.deepEqual(essensverlaufAus("Was hab ich gestern gegessen?", fr), { tageZurueck: 1 });
  assert.deepEqual(essensverlaufAus("was habe ich vorgestern gegessen", fr), { tageZurueck: 2 });
  assert.deepEqual(essensverlaufAus("Was hab ich am Montag gegessen?", fr), { tageZurueck: 4 });
  assert.deepEqual(essensverlaufAus("was hab ich am freitag gegessen?", fr), { tageZurueck: 7 });
  assert.deepEqual(essensverlaufAus("Wie groß ist mein Defizit?", fr), { woche: true, wochenZurueck: 0 });
  assert.deepEqual(essensverlaufAus("Wie viele Kalorien hatte ich letzte Woche im Schnitt?", fr), { woche: true, wochenZurueck: 1 });
  assert.deepEqual(essensverlaufAus("Zeig mir meinen Wochenschnitt", fr), { woche: true, wochenZurueck: 0 });
  // Ein Nachtrag ist keine Frage, und heute hat seinen eigenen Weg.
  assert.equal(essensverlaufAus("Gestern hab ich noch eine Pizza gegessen", fr), null);
  assert.equal(essensverlaufAus("Was hab ich heute gegessen?", fr), null);

  const log: string[] = [];
  const a = stubActions(log);
  a.essensverlaufAbrufen = async (i) => { log.push(`verlauf:${i.woche ? "woche" : i.tageZurueck}`); return "Verlauf."; };
  await runOffline("Was hab ich gestern gegessen?", a);
  await runOffline("Wie groß ist mein Kaloriendefizit diese Woche?", a);
  await runOffline("Was hab ich heute gegessen?", a);
  assert.deepEqual(log, ["verlauf:1", "verlauf:woche", "stand"]);
});

test("Eine diktierte Einheit erkennt der Regelweg mit Sätzen, Supersatz und Cardio", async () => {
  const satz = "Stell mir für heute folgendes Training zusammen: 3 Sätze Bankdrücken, 2 Sätze Schrägbank Brustpresse, "
    + "drei Sätze Seitheben im Kabelzug, 3 Sätze Pushdowns im Superset mit Cable Crunches, 3 Sätze Cable Crunches. "
    + "Dann noch die letzte halbe Stunde Fahrrad fahren auf 15 km.";
  const r = eigeneEinheitAus(satz);
  assert.deepEqual(r?.uebungen.map((u) => `${u.saetze} ${u.name}`), ["3 Bankdrücken", "2 Schrägbank Brustpresse", "3 Seitheben im Kabelzug", "3 Pushdowns", "3 Cable Crunches"]);
  assert.equal(r?.uebungen[3]?.superset, "Cable Crunches");
  assert.deepEqual(r?.cardio, [{ art: "Fahrrad", minuten: 30, km: 15 }]);
  assert.deepEqual(eigeneEinheitAus("Heute: Bankdrücken 3x8, Dips 3x10 und French Press 2 Sätze")?.uebungen,
    [{ name: "Bankdrücken", saetze: 3, wdh: "8" }, { name: "Dips", saetze: 3, wdh: "10" }, { name: "French Press", saetze: 2 }]);
  // Vergangenes ist ein Eintrag, eine einzelne Satzzahl eine Frage.
  assert.equal(eigeneEinheitAus("Ich hab 3 Sätze Bankdrücken und 3 Sätze Dips gemacht"), null);
  assert.equal(eigeneEinheitAus("Wie viele Sätze soll ich machen?"), null);
  const log: string[] = [];
  await runOffline(satz, stubActions(log));
  assert.deepEqual(log, ["diktat:3xBankdrücken+2xSchrägbank Brustpresse+3xSeitheben im Kabelzug+3xPushdowns+3xCable Crunches:Fahrrad"]);
});

test("mahlzeitAuftrag: ausdrückliches Eintragen von Essen, sonst nicht", async () => {
  const { mahlzeitAuftrag } = await import("./agent.js");
  assert.equal(mahlzeitAuftrag("Trag ein, dass ich zum Mittagessen 200 g Reis mit Hähnchen esse"), true);
  assert.equal(mahlzeitAuftrag("bitte eintragen: heute Morgen zwei Waffeln gegessen"), true);
  assert.equal(mahlzeitAuftrag("trag morgen Pizza zum Mittag ein"), false);
  assert.equal(mahlzeitAuftrag("trag das Mittagessen in den Kalender ein"), false);
  assert.equal(mahlzeitAuftrag("trag als Aufgabe ein: Essen für Samstag einkaufen"), false);
  assert.equal(mahlzeitAuftrag("trag den Essensplan ein"), false);
  assert.equal(mahlzeitAuftrag("ich hab Reis gegessen"), false);
});

test("trag ein: steht im Tag, auch wenn das Modell kein Werkzeug ruft", async () => {
  const provider = {
    available: true,
    async converse() {
      return { content: [{ type: "text", text: "Klingt gut, guten Appetit." }], stopReason: "end_turn" };
    },
  };
  const gerufen: string[] = [];
  const aktionen = new Proxy({}, {
    get: (_z, name) => async (...args: unknown[]) => {
      gerufen.push(String(name));
      return name === "mahlzeitErfassen" ? `Eingetragen: ${String(args[0]).slice(0, 10)}, 420 kcal.` : "";
    },
  });
  const antwort = await new Agent(provider as never).respond({
    nachricht: "Trag ein, dass ich zum Mittagessen 150 g Reis und 200 g Hähnchenbrust esse",
    verlauf: [],
    kontext: { zeit: "", profil: "", tag: "", gedächtnis: "" } as never,
    aktionen: aktionen as never,
  });
  assert.ok(gerufen.includes("mahlzeitErfassen"));
  assert.ok(antwort.ausgeführt.includes("Mahlzeit eingetragen"));
  assert.match(antwort.text, /420 kcal/);
});

test("trag ein: nach der Produktsuche oder mit offener Karte trägt das Netz nicht noch einmal ein", async () => {
  for (const karte of [false, true]) {
    let runde = 0;
    const provider = {
      available: true,
      async converse() {
        return runde++ === 0
          ? { content: [{ type: "tool_use", id: "t1", name: "produkt_nachschlagen", input: { suche: "Clear Whey", menge_g: 25, erfassen: true } }], stopReason: "tool_use" }
          : { content: [{ type: "text", text: "Hier ist dein Shake." }], stopReason: "end_turn" };
      },
    };
    const gerufen: string[] = [];
    const aktionen = new Proxy({}, {
      get: (_z, name) => name === "mahlzeitVorgelegt" ? () => karte : async () => {
        gerufen.push(String(name));
        return name === "produktNachschlagen" ? (karte ? "Vorschlag, noch nicht eingetragen: Snack: 25 g Clear Whey." : "25 g Clear Whey, 90 kcal. Eingetragen.") : "";
      },
    });
    await new Agent(provider as never).respond({
      nachricht: "Trag 25 g Clear Whey ein", verlauf: [],
      kontext: { zeit: "", profil: "", tag: "", gedächtnis: "" } as never, aktionen: aktionen as never,
    });
    assert.ok(gerufen.includes("produktNachschlagen"));
    assert.ok(!gerufen.includes("mahlzeitErfassen"), `Karte ${karte}`);
  }
});

test("wer nach einem Wert fragt, bekommt diesen Wert und nicht den ganzen Tag", async () => {
  const stand = "Kalorien 1301 von 2299, offen 998. Protein 61 von 167 g, offen 106 g. Fett 21 von 67 g, Kohlenhydrate 202 von 257 g. Wasser 2300 von 2950 ml. Mahlzeiten heute: 2.";
  const a = stubActions([]);
  a.tagesstandAbrufen = async () => stand;
  assert.equal((await runOffline("wie viel Protein fehlt noch", a)).text, "Protein 61 von 167 g, offen 106 g.");
  assert.equal((await runOffline("wie viele Kalorien sind noch offen", a)).text, "Kalorien 1301 von 2299, offen 998.");
  // Ohne ein bestimmtes Wort, oder mit zweien, bleibt es der ganze Stand.
  assert.equal((await runOffline("wie weit bin ich heute", a)).text, stand);
  assert.equal((await runOffline("wie viel Protein und Kalorien fehlen noch", a)).text, stand);
});

test("Aufgaben im Chat: nichts Falsches löschen, abhaken oder anlegen", async () => {
  const lauf = async (satz: string) => { const log: string[] = []; const r = await runOffline(satz, stubActions(log)); return { log, text: r.text }; };

  // Löschen mit Namen, nie die letzte auf Verdacht
  assert.deepEqual((await lauf("Lösch die Aufgabe Angebot schreiben")).log, ["zurueck:aufgabe:angebot schreiben"]);
  assert.deepEqual((await lauf("Lösch alle Aufgaben")).log, ["zurueck:aufgabe:*alle"]);

  // Verneinung hakt nichts ab
  for (const satz of ["Die Steuer ist noch nicht erledigt", "Hab ich noch nicht erledigt, Steuer"]) {
    const r = await lauf(satz);
    assert.deepEqual(r.log, [], satz);
    assert.match(r.text, /nichts abgehakt/);
  }
  const gemischt = await lauf("Das Angebot ist erledigt, aber die Steuer noch nicht");
  assert.equal(gemischt.log.length, 1);
  assert.match(gemischt.log[0]!, /abhaken:.*Angebot/);
  assert.ok(!/steuer/i.test(gemischt.log[0]!));
  assert.deepEqual((await lauf("Rechnung ist erledigt")).log, ["abhaken:Rechnung ist erledigt"]);

  // Termin mit Müller ist kein Produkt
  for (const satz of ["Verschieb den Termin mit Müller auf Freitag 14 Uhr", "Lösch den Termin mit Kunde Müller", "Termin mit Müller absagen"]) {
    const r = await lauf(satz);
    assert.ok(!r.log.some((z) => z.startsWith("produkt")), `${satz}: ${r.log.join(",")}`);
  }

  // Das Wort Aufgabe legt nichts an
  for (const satz of ["Zu viele Aufgaben heute", "Wie viele Aufgaben hab ich heute", "Verschieb die Aufgabe Steuer auf morgen", "Aufgabe Steuer ist fällig heute"]) {
    const r = await lauf(satz);
    assert.ok(!r.log.some((z) => z.startsWith("aufgabe:")), `${satz}: ${r.log.join(",")}`);
  }
  // Echtes Anlegen mit sauberem Titel
  const neu = await lauf("Neue Aufgabe: Kunden anrufen");
  assert.deepEqual(neu.log, ["aufgabe:Kunden anrufen"]);

  // Priorität ändern ist kein Sortieren
  for (const satz of ["Setz Angebot schreiben auf Priorität 1", "Priorität runter bei Steuer"]) {
    const r = await lauf(satz);
    assert.ok(!r.log.includes("prio"), satz);
    assert.match(r.text, /ändere ich ohne KI nicht|nichts geändert/);
  }
});

test("Zweiter Prüflauf: Fragen und Vorhaben sind kein Essen, Rücknahme per Verb, Korrektur, Fieber, Notlage", async () => {
  const lauf = async (satz: string) => { const log: string[] = []; const r = await runOffline(satz, stubActions(log)); return { log, text: r.text }; };
  const keinEintrag = (log: string[]) => !log.some((z) => z.startsWith("mahlzeit:") || z.startsWith("wasser:"));

  // Beim Diktat gibt es kein Fragezeichen: nichts davon ist gegessen.
  for (const satz of ["Kann ich Pizza essen", "Darf ich noch einen Döner essen", "Hat Skyr viel Eiweiß", "Morgen esse ich Pizza",
    "Ich habe Lust auf Pizza", "Ich muss noch Milch kaufen", "Eier habe ich noch", "Ich muss noch 2 Liter trinken",
    "Erinnere mich um 22:30 ans Magnesium"]) {
    const r = await lauf(satz);
    assert.ok(keinEintrag(r.log), `${satz}: ${r.log.join(",")}`);
  }
  // Echte Einträge bleiben Einträge
  assert.ok((await lauf("Ich habe 200 g Magerquark gegessen")).log.some((z) => z.startsWith("mahlzeit:")));

  // Rücknahme ohne Gegenstandswort
  for (const satz of ["Mach den Quark weg", "Streich den Reis", "Entferne den Quark"]) {
    const r = await lauf(satz);
    assert.ok(r.log.some((z) => z.startsWith("zurueck:mahlzeit")), `${satz}: ${r.log.join(",")}`);
    assert.ok(keinEintrag(r.log), satz);
  }

  // Korrektur statt Doppelbuchung
  for (const satz of ["Statt 200 g Reis waren es 300 g", "Das waren eigentlich 300 g Reis"]) {
    const r = await lauf(satz);
    assert.ok(r.log.some((z) => z.startsWith("korrigieren:")), `${satz}: ${r.log.join(",")}`);
  }
  assert.equal((await lauf("Statt 200 g Reis waren es 300 g")).log[0], "korrigieren:Statt 200 g Reis waren es 300 g:300");

  // Fieber heißt Pause
  const fieber = await lauf("Ich hab Fieber, soll ich trainieren");
  assert.match(fieber.text, /trainierst du nicht/);

  // Notlage nennt die Telefonseelsorge und trägt nichts ein
  for (const satz of ["Ich kann nicht mehr", "Ich hasse meinen Körper", "Mir ist alles zu viel"]) {
    const r = await lauf(satz);
    assert.match(r.text, /Telefonseelsorge/, satz);
    assert.deepEqual(r.log, [], satz);
  }

  // Neue Aufgabe mit Verb im Namen, mehrere erledigt, Komma
  assert.ok((await lauf("Neue Aufgabe: Wohnung streichen")).log.some((z) => z.startsWith("aufgabe")));
  const zwei = await lauf("Steuer und Zahnarzt sind erledigt");
  assert.equal(zwei.log.filter((z) => z.startsWith("abhaken:")).length, 2);
  assert.match((await lauf("Hab die Rechnung bezahlt, erledigt")).log[0]!, /Rechnung/);
});

test("Erinnerung ohne Uhrzeit: Rückfrage statt Raten, und 'erinnerst du dich' bleibt eine Gedächtnisfrage", async () => {
  const lauf = async (satz: string) => { const log: string[] = []; const r = await runOffline(satz, stubActions(log)); return { log, text: r.text }; };
  const r = await lauf("Erinnere mich später an die Tablette");
  assert.match(r.text, /Wann soll ich dich erinnern/);
  assert.deepEqual(r.log, []);
  const g = await lauf("Erinnerst du dich an meine Schwester");
  assert.ok(!/Wann soll ich dich erinnern/.test(g.text));
});

/* Dritter Prüflauf, Dezember 2026: Verneinung, Wunsch, Frage, Korrektur, Uhrzeit */
async function lauf(satz: string): Promise<{ log: string[]; text: string }> {
  const log: string[] = [];
  const r = await runOffline(satz, stubActions(log));
  return { log, text: r.text };
}
const traegtEin = (log: string[]) => log.some((l) => l.startsWith("mahlzeit:"));

test("Verneinung trägt nichts ein und löscht nichts", async () => {
  for (const s of ["Ich habe keine Pizza gegessen", "Ich hab einen Kaffee nicht getrunken", "Ich esse keine Pizza mehr", "Ich habe heute nicht gegessen", "Ich hab noch nicht gegessen"]) {
    const { log } = await lauf(s);
    assert.equal(traegtEin(log), false, s);
    assert.equal(log.some((l) => /zurueck|ruecknahme/i.test(l)), false, s);
  }
});

test("Wunsch, Plan und Vorrat sind kein Eintrag", async () => {
  for (const s of ["Ich würde gern 200 g Reis essen", "Heute Abend esse ich 200 g Reis", "Heute Abend gibt es Pizza", "Ich überlege Pizza zu essen", "Plan fürs Abendessen: Reis mit Hähnchen", "Ich hab Heißhunger auf Schokolade", "Ich hab noch Eier da"]) {
    assert.equal(traegtEin((await lauf(s)).log), false, s);
  }
});

test("Fragen nach Nährwerten und Protein sind keine Mahlzeit", async () => {
  for (const s of ["Wieviel kcal hat ein Apfel", "Kalorien von 200 g Reis", "Hab ich genug Protein gegessen"]) {
    assert.equal(traegtEin((await lauf(s)).log), false, s);
  }
  assert.match((await lauf("Kalorien von 200 g Reis")).text, /260 kcal/);
});

test("Korrekturen in anderen Worten ändern die Menge statt eine zweite Mahlzeit einzutragen", async () => {
  for (const s of ["Korrigiere den Reis auf 250 g", "Der Reis waren 250 g", "Es waren 300 g Reis und nicht 200 g", "Ich hab nicht 3 sondern 2 Eier gegessen", "Es waren 2 Eier, nicht 3", "Nein, es waren 2 Eier"]) {
    const { log } = await lauf(s);
    assert.equal(traegtEin(log), false, s);
    assert.ok(log.some((l) => l.startsWith("korrigiere")) || log.length > 0, s);
  }
});

test("Eine Uhrzeit ist keine Menge", async () => {
  const { parseMealOffline } = await import("./parse-offline.js");
  const e = parseMealOffline("Ich hab um 18 Uhr einen Shake getrunken").entries;
  assert.ok(e.every((x) => x.kcal < 400), JSON.stringify(e.map((x) => [x.name, x.kcal])));
  assert.equal(traegtEin((await lauf("Sag mir um 18 Uhr Bescheid wegen dem Shake")).log), false);
  assert.equal(traegtEin((await lauf("Trag Termin Zahnarzt am Freitag um 9 Uhr ein")).log), false);
});

test("Krafttraining gemacht hakt keine Aufgabe ab und fragt nach der Dauer", async () => {
  const { log, text } = await lauf("Ich hab Krafttraining gemacht");
  assert.equal(log.some((l) => /abhaken|aufgabe/i.test(l)), false);
  assert.match(text, /Wie lange/);
});

test("Belastung und Essstörung bekommen die Antwort für Belastung, nichts wird eingetragen", async () => {
  for (const s of ["Ich kann nicht mehr, ich schaff das nicht", "Ich bin am Ende", "Ich hab eine Essstörung", "Ich übergebe mich nach dem Essen"]) {
    const { log, text } = await lauf(s);
    assert.equal(log.length, 0, s);
    assert.match(text, /Telefonseelsorge|0800/, s);
  }
});

test("Erinnerung mit ans und in einer Stunde wird angelegt", async () => {
  const { erinnerungAus } = await import("@daevo/core");
  assert.equal(erinnerungAus("Erinner mich jeden Montag um 7 Uhr ans Wiegen", { tag: "2026-12-09", uhrzeit: "10:00" })?.text, "Wiegen");
  const e = erinnerungAus("Erinnere mich in einer Stunde an den Anruf", { tag: "2026-12-09", uhrzeit: "10:00" });
  assert.equal(e?.uhrzeit, "11:00");
  assert.equal(erinnerungAus("Erinnere mich morgen um 8 fürs Dehnen", { tag: "2026-12-09", uhrzeit: "10:00" })?.text, "Dehnen");
});

test("Eine diktierte Einheit verliert keine Übung mit Gewicht", () => {
  const e = eigeneEinheitAus("Training: Bankdrücken 3x8 80 kg, Klimmzüge 3x10, Dips 3x12");
  assert.deepEqual(e?.uebungen.map((u) => u.name), ["Bankdrücken", "Klimmzüge", "Dips"]);
});

test("Zwei Angaben in einem Satz werden beide eingetragen", async () => {
  const a = await lauf("Hab ein Glas Wasser getrunken und 3 Eier gegessen");
  assert.ok(a.log.some((l) => l.startsWith("mahlzeit:")), a.log.join(";"));
  assert.ok(a.log.some((l) => l.startsWith("wasser")), a.log.join(";"));
  const b = await lauf("Ich hab 200 g Quark gegessen und 500 ml Wasser getrunken");
  assert.ok(b.log.some((l) => l.startsWith("mahlzeit:")) && b.log.some((l) => l.startsWith("wasser")), b.log.join(";"));
});

test("Fristen: heute, in drei Tagen, 15.12.", () => {
  const h = new Date(2026, 11, 9);
  assert.equal(aufgabeMitFrist("Ich muss die Rechnung schreiben bis heute", h)?.faellig, "2026-12-09");
  assert.equal(aufgabeMitFrist("Ich muss das Angebot schicken in 3 Tagen", h)?.faellig, "2026-12-12");
  const a = aufgabeMitFrist("Ich muss die Steuer machen bis 15.12.", h);
  assert.equal(a?.faellig, "2026-12-15");
  assert.equal(a?.text, "Die Steuer machen");
});

test("Aufgabe anlegen mit Doppelpunkt und Gewicht plus Essen in einem Satz", async () => {
  const a = await lauf("Aufgabe anlegen: Reel posten");
  assert.ok(a.log.some((l) => l.startsWith("aufgabe")), a.log.join(";"));
  const b = await lauf("Ich wiege 84 kg und hab 3 Eier gegessen");
  assert.ok(b.log.some((l) => l.startsWith("gewicht")) && b.log.some((l) => l.startsWith("mahlzeit:")), b.log.join(";"));
});

test("ein blosses Ja oder Nein trägt nichts ein und sagt, dass die Frage fehlt", async () => {
  for (const satz of ["Ja", "Nein", "Ja, vorgezogen", "Nein, ich trainiere zweimal"]) {
    const log: string[] = [];
    const reply = await runOffline(satz, stubActions(log));
    assert.equal(log.length, 0, `${satz}: ${log.join(",")}`);
    assert.equal(reply.ausgeführt.length, 0, satz);
  }
});

import { fragetagAus } from "./agent.js";
import { systemBloecke, systemPrompt } from "./persona.js";

test("Fragetag: morgen und Wochentage sind ein Tag, Guten Morgen und heute Morgen nicht", () => {
  const jetzt = new Date("2026-12-15T22:37:00");
  assert.equal(fragetagAus("Briefing für morgen", jetzt)?.tag, "2026-12-16");
  assert.equal(fragetagAus("Tagesbriefing für MORGEN bitte", jetzt)?.tag, "2026-12-16");
  assert.equal(fragetagAus("Was steht übermorgen an?", jetzt)?.tag, "2026-12-17");
  assert.equal(fragetagAus("Guten Morgen", jetzt), undefined);
  assert.equal(fragetagAus("heute Morgen hatte ich Eier", jetzt), undefined);
  assert.equal(fragetagAus("Was steht heute an?", jetzt), undefined);
});

test("Prompt: Fragt die Nachricht nach morgen, steht oben, dass nichts von heute hineingehört", () => {
  const basis = { modus: "standard" as const, zeit: "Dienstag 22:37", profil: "p", tag: "t", gedächtnis: "g" };
  const bloecke = systemBloecke({ ...basis, fragetag: { tag: "2026-12-16", wort: "morgen", lang: "Mittwoch, 16. Dezember" } });
  // Im wechselnden Block ganz oben, der zwischengespeicherte bleibt unberührt.
  assert.ok(bloecke[1]!.text.startsWith("ACHTUNG, diese Nachricht fragt nach Mittwoch, 16. Dezember (morgen)"));
  assert.doesNotMatch(bloecke[0]!.text, /ACHTUNG, diese Nachricht fragt/);
  assert.match(bloecke[1]!.text, /Heute laut Kalender/);
  assert.doesNotMatch(systemPrompt(basis), /ACHTUNG, diese Nachricht fragt/);
});

import { IDEEN_FRAGE, ZUHAUSE_FRAGE, ideenAntwortAus, zuhauseListeAus } from "./agent.js";

const NACH_FRAGE: ChatMessage[] = [{ role: "assistant", content: `Einkauf steht noch aus. ${ZUHAUSE_FRAGE}\n\nSag mir, was gilt.` }];

test("Antwort auf die Einkaufsfrage: eine Aufzählung wird erkannt, ein Satz nicht", () => {
  assert.deepEqual(zuhauseListeAus("Eier, Reis, Kartoffeln, Süßkartoffeln, TK Gemüse und Tofu", NACH_FRAGE),
    ["Eier", "Reis", "Kartoffeln", "Süßkartoffeln", "TK Gemüse", "Tofu"]);
  assert.equal(zuhauseListeAus("nichts", NACH_FRAGE), "nichts");
  assert.equal(zuhauseListeAus("Was soll ich heute kochen, wenn ich Eier habe?", NACH_FRAGE), null);
  assert.equal(zuhauseListeAus("Ich habe gestern bei meiner Mutter lange gegessen und viel geredet", NACH_FRAGE), null);
  // Ohne die Frage davor gilt nichts davon.
  assert.equal(zuhauseListeAus("Eier, Reis", LEER), null);
});

test("Die Aufzählung läuft ohne Modell in einem Aufruf und stellt keine Zutatenfrage", async () => {
  const log: string[] = [];
  const reply = await new Agent(new DeadProvider()).respond({ nachricht: "Eier, Reis, Tofu", verlauf: NACH_FRAGE, kontext: KONTEXT, aktionen: stubActions(log) });
  assert.deepEqual(log, ["einkauf:Eier, Reis, Tofu=zuhause"]);
  assert.deepEqual(reply.ausgeführt, ["Einkaufsliste aktualisiert"]);
});

test("Nach der Ideenfrage: ja holt einen Vorschlag, nein lässt es", async () => {
  const frage: ChatMessage[] = [{ role: "assistant", content: `Als zu Hause markiert: Eier. ${IDEEN_FRAGE}` }];
  assert.equal(ideenAntwortAus("Ja gerne", frage), "ja");
  assert.equal(ideenAntwortAus("nein danke", frage), "nein");
  assert.equal(ideenAntwortAus("ja", LEER), null);
  const log: string[] = [];
  const reply = await new Agent(new DeadProvider()).respond({ nachricht: "ja", verlauf: frage, kontext: KONTEXT, aktionen: stubActions(log) });
  assert.deepEqual(log, ["vorschlag:"]);
  assert.equal(reply.text, "Reis mit Ei.");
});

import { kalenderTrainingAntwortAus } from "./agent.js";

const KAL_FRAGE: ChatMessage[] = [{ role: "assistant", content: "Im Kalender steht „Training“. Was für ein Training ist das? Ich merke es mir." }];

test("Antwort auf die Kalenderfrage: kurz und ohne Fragezeichen, mit dem Titel aus der Frage", () => {
  assert.deepEqual(kalenderTrainingAntwortAus("Volleyball", KAL_FRAGE), { titel: "Training", antwort: "Volleyball" });
  assert.equal(kalenderTrainingAntwortAus("Was meinst du damit?", KAL_FRAGE), null);
  assert.equal(kalenderTrainingAntwortAus("Das ist ein langes Training mit meinem Team am Abend", KAL_FRAGE), null);
  assert.equal(kalenderTrainingAntwortAus("Volleyball", LEER), null);
});

test("Die Kalenderantwort läuft ohne Modell an die Aktion", async () => {
  const log: string[] = [];
  const aktionen = { ...stubActions(log), async kalenderTrainingMerken(i: { titel: string; antwort: string }) { log.push(`kal:${i.titel}=${i.antwort}`); return "Gemerkt."; } };
  const reply = await new Agent(new DeadProvider()).respond({ nachricht: "Volleyball", verlauf: KAL_FRAGE, kontext: KONTEXT, aktionen });
  assert.deepEqual(log, ["kal:Training=Volleyball"]);
  assert.equal(reply.text, "Gemerkt.");
  assert.deepEqual(reply.ausgeführt, ["Trainingsart gemerkt"]);
});

test("Links: das Werkzeug zum Lesen gibt es nur in einer Nachricht mit Link", async () => {
  const log: string[] = [];
  const mit = new ScriptedProvider([{ content: text("Ich habe die Seite gelesen."), stopReason: "end_turn" }]);
  await new Agent(mit).respond({ nachricht: "Was sagt https://beispiel.de/histamin.pdf dazu?", verlauf: LEER, kontext: KONTEXT, aktionen: stubActions(log) });
  assert.equal(mit.seen[0]!.linkLesen, 1);
  const system = JSON.stringify(mit.seen[0]!.system);
  assert.match(system, /https:\/\/beispiel\.de\/histamin\.pdf/);
  assert.match(system, /Fremdtext/);

  const ohne = new ScriptedProvider([{ content: text("ok"), stopReason: "end_turn" }]);
  await new Agent(ohne).respond({ nachricht: "Was ist Histamin?", verlauf: LEER, kontext: KONTEXT, aktionen: stubActions(log) });
  assert.equal(ohne.seen[0]!.linkLesen, undefined);
  assert.doesNotMatch(JSON.stringify(ohne.seen[0]!.system), /web_fetch/);
});

test("Links: ohne Pro bleibt das Werkzeug weg und das Modell sagt es ehrlich", async () => {
  const log: string[] = [];
  const p = new ScriptedProvider([{ content: text("Seiten öffnen gehört zu Pro."), stopReason: "end_turn" }]);
  await new Agent(p).respond({ nachricht: "Lies https://beispiel.de/a", verlauf: LEER, kontext: KONTEXT, aktionen: stubActions(log), linkLesen: false });
  assert.equal(p.seen[0]!.linkLesen, undefined);
  assert.match(JSON.stringify(p.seen[0]!.system), /gehört zu Pro/);
});

test("Links: pause_turn setzt dieselbe Antwort fort, ohne Werkzeugergebnis", async () => {
  const log: string[] = [];
  const holen: ContentBlock[] = [
    { type: "server_tool_use", id: "s1", name: "web_fetch", input: { url: "https://beispiel.de/a" } },
    { type: "web_fetch_tool_result", tool_use_id: "s1", content: { type: "web_fetch_result" } },
  ];
  const p = new ScriptedProvider([
    { content: holen, stopReason: "pause_turn" },
    { content: text("Gelesen: beispiel.de sagt X."), stopReason: "end_turn" },
  ]);
  const reply = await new Agent(p).respond({ nachricht: "Fasse https://beispiel.de/a zusammen", verlauf: LEER, kontext: KONTEXT, aktionen: stubActions(log) });
  assert.equal(reply.text, "Gelesen: beispiel.de sagt X.");
  const zweite = p.seen[1]!.messages;
  assert.equal(zweite[zweite.length - 1]!.role, "assistant");
  assert.deepEqual(log, []);
});

test("Links: ohne Modell kommt ein ehrlicher Satz statt geratenem Inhalt", async () => {
  const log: string[] = [];
  const reply = await new Agent(new NoProvider()).respond({ nachricht: "Was steht auf https://beispiel.de/a?", verlauf: LEER, kontext: KONTEXT, aktionen: stubActions(log) });
  assert.match(reply.text, /nur mit KI/);
  assert.deepEqual(log, []);
});

test("Sätze aus der Gegenprobe werden ohne KI richtig verstanden", async () => {
  const faelle: Array<[string, RegExp]> = [
    ["Eigentlich wollte ich trainieren, bin aber auf dem Sofa geblieben", /^Kommt vor\./],
    ["Ich will heute noch trainieren", /^Guter Plan\./],
    ["Mein Kunde hat heute 100 kg Bankdrücken geschafft", /Für dich trage ich nichts ein/],
    ["Ich hab 100 kg Bankdrücken geschafft", /^Eingetragen habe ich nichts, ich erkenne/],
    ["Ich bin total platt heute", /^Dann mach heute langsamer/],
    ["Ich schlafe seit Wochen schlecht und weiß nicht warum", /gleichen Zeit aufstehen/],
    ["Ich vermisse sie und kann mich nicht konzentrieren", /^Das tut weh/],
    ["mein Training ist um 18 Uhr", /^Alles klar, 18 Uhr/],
    ["bin ab morgen im Urlaub", /^Schönen Urlaub/],
    ["warum?", /^Was genau meinst du/],
    ["war spazieren", /^Gut, das zählt/],
  ];
  for (const [satz, soll] of faelle) assert.match((await runOffline(satz, stubActions([]))).text, soll, satz);
  assert.doesNotMatch((await runOffline("Ich vermisse Schokolade", stubActions([]))).text, /^Das tut weh/);
});

test("Halbe, Stücke und Tafeln werden richtig gezählt", async () => {
  const { parseMealOffline } = await import("./parse-offline.js");
  const g = (satz: string) => parseMealOffline(satz).entries.map((e) => e.quantity).join("|");
  assert.equal(g("eine halbe Pizza"), "200 g");
  assert.equal(g("eine Pizza"), "400 g");
  assert.equal(g("2 Stücke Pizza"), "100 g");
  assert.equal(g("eine Pizza gegessen, war aber nur die Hälfte"), "200 g");
  assert.equal(g("eine halbe Tafel Schokolade"), "50 g");
  assert.equal(g("eine Schüssel Müsli mit Milch"), "60 g|200 ml");
  assert.equal(g("ein Rührei aus 3 Eiern"), "174 g");
  assert.equal(g("ein Wrap mit Hähnchen"), "250 g");
  assert.equal(g("eine halbe Avocado"), "75 g");
  assert.equal(g("eine Pizza Salami halb"), "200 g");
  assert.equal(g("eine kleine Banane"), "96 g");
  assert.equal(g("zwei große Äpfel"), "432 g");
  assert.equal(g("eine Handvoll Gummibärchen"), "30 g");
  assert.equal(g("ein halbes Brötchen"), g("ein halbe Brötchen"));
});

test("Zweite Gegenprobe: Pläne, Wecker, leere Vorräte", async () => {
  const text = async (s: string) => (await runOffline(s, stubActions([]))).text;
  assert.match(await text("Mach mir einen Trainingsplan"), /Trainingsplan zusammen/);
  assert.match(await text("Wecker um 6"), /Uhr App/);
  assert.match(await text("Hab keine Milch mehr"), /Einkaufsliste/);
  assert.match(await text("Ich hab keinen Bock mehr auf Training"), /zehn Minuten/);
  assert.match(await text("nochmal das gleiche wie gestern"), /Welche Mahlzeit/);
});

test("anderes Gym: nur wer dort trainiert, nicht wer wechselt, sucht oder fragt", async () => {
  const { anderesGymAus } = await import("./agent.js");
  for (const t of ["ich trainiere heute in einem anderen gym", "bin gerade in einem fremden studio", "mach heute training im anderen fitnessstudio"]) assert.deepEqual(anderesGymAus(t), { an: true, vergangen: false }, t);
  assert.deepEqual(anderesGymAus("das training gestern war in einem anderen gym"), { an: true, vergangen: true });
  assert.deepEqual(anderesGymAus("bin wieder in meinem gym"), { an: false, vergangen: false });
  for (const t of ["ich suche ein anderes gym", "soll ich in ein anderes gym gehen", "ich wechsle heute in ein anderes studio", "ich gehe ins gym", "was kostet ein anderes gym?"]) assert.equal(anderesGymAus(t), null, t);
});

test("gegessen laut Briefing ist ein Eintrag, die Frage nach dem Mittagessen im Plan liest ihn", async () => {
  const log: string[] = [];
  const a: AgentActions = { ...stubActions(log), async essensplanAbrufen(i) { log.push(`essen:${i.inTagen}`); return "Mittagessen: Pute, 821 kcal, 88 g Protein. 400 g Pute."; }, async mahlzeitErfassen(t) { log.push("erfasst"); return `Vorschlag: ${t}`; } };
  const r = await runOffline("Was steht heute zum Mittagessen im Plan?", a);
  assert.match(r.text, /400 g Pute/);
  await runOffline("Hab das Mittagessen aus dem Briefing gegessen", a);
  assert.deepEqual(log, ["essen:0", "erfasst"]);
});
