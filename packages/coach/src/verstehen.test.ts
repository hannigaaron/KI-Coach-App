import { test } from "node:test";
import assert from "node:assert/strict";
import { Agent, runOffline, type AgentActions } from "./agent.js";
import { glaetten, grundAus, tatsachen, zahlAusWort } from "./verstehen.js";
import { AGENT_TOOLS } from "./tools.js";
import type { CoachProvider, ConverseRequest, ConverseResponse } from "./provider.js";

test("Zahlwörter werden Ziffern, kleine Wörter bleiben", () => {
  for (const [wort, zahl] of [["zweihundert", 200], ["hundertfünfzig", 150], ["fünfundvierzig", 45], ["zweitausendfünfhundert", 2500], ["dreißig", 30]] as const) {
    assert.equal(zahlAusWort(wort), zahl, wort);
  }
  assert.equal(zahlAusWort("Hähnchen"), null);
  assert.equal(glaetten("Hey Davo, zweihundert Gramm Reis"), "200 Gramm Reis");
  assert.equal(glaetten("um viertel nach neun ein Brot"), "um 9:15 Uhr ein Brot");
  assert.equal(glaetten("tausend Dank"), "tausend Dank");
  assert.equal(glaetten("um zwei Kilo abgenommen"), "um zwei Kilo abgenommen");
  assert.equal(glaetten("Hallo Davo"), "Hallo");
});

test("der Grund je Satzteil", () => {
  assert.equal(grundAus("morgen 45 min laufen"), "vorhaben");
  assert.equal(grundAus("heute abend 200 g Skyr", 14), "vorhaben");
  assert.equal(grundAus("heute abend 200 g Skyr", 21), null);
  assert.equal(grundAus("heute morgen 3 Eier"), null);
  assert.equal(grundAus("war mit meiner Freundin 60 Minuten im Gym"), null);
  assert.equal(grundAus("letzten Freitag 60 Minuten trainiert"), null);
  assert.deepEqual(tatsachen("Pizza gegessen, morgen will ich laufen").rest, "Pizza gegessen");
});

/** Ein Anbieter, der erst ein Werkzeug ruft und dann einen Satz schreibt. */
function anbieter(name: string, input: Record<string, unknown>, gesehen: ConverseRequest[]): CoachProvider {
  let runde = 0;
  return {
    name: "test", available: true,
    async generateJson() { throw new Error("nicht gebraucht"); },
    async converse(req: ConverseRequest): Promise<ConverseResponse> {
      gesehen.push({ ...req, messages: [...req.messages] });
      return runde++ === 0
        ? { stopReason: "tool_use", content: [{ type: "tool_use", id: "t1", name, input }] }
        : { stopReason: "end_turn", content: [{ type: "text", text: "Fertig." }] };
    },
  } as unknown as CoachProvider;
}
const KONTEXT = { profil: "", tag: "", gedächtnis: "", zeit: "" };

test("das Modell kann Training, Wasser und Gewicht für einen früheren Tag eintragen", async () => {
  for (const name of ["training_eintragen", "wasser_eintragen", "gewicht_eintragen", "mahlzeit_korrigieren"]) {
    const w = AGENT_TOOLS.find((t) => t.name === name)!;
    assert.ok("tag" in (w.input_schema as { properties: object }).properties, name);
  }
  const log: unknown[] = [];
  const aktionen = { async trainingEintragen(i: unknown) { log.push(i); return "Kraft, 60 Minuten eingetragen, gestern."; } } as unknown as AgentActions;
  await new Agent(anbieter("training_eintragen", { art: "strength", minuten: 60, tag: "gestern" }, [])).respond({ nachricht: "Gestern 60 Minuten trainiert", verlauf: [], kontext: KONTEXT, aktionen });
  assert.equal((log[0] as { tag: string }).tag, "gestern");
});

test("ohne Dauer trägt das Modell kein Training ein, statt eine Stunde zu erfinden", async () => {
  const log: string[] = [];
  const aktionen = { async trainingEintragen() { log.push("training"); return "x"; } } as unknown as AgentActions;
  const r = await new Agent(anbieter("training_eintragen", { art: "strength" }, [])).respond({ nachricht: "Hab Beine gemacht", verlauf: [], kontext: KONTEXT, aktionen });
  assert.deepEqual([log, r.ausgeführt], [[], []]);
});

test("ein Werkzeug ohne Wirkung hinterlässt keinen Vermerk", async () => {
  const aktionen = { async mahlzeitKorrigieren() { return "Dazu finde ich heute keinen Eintrag mit Reis."; } } as unknown as AgentActions;
  const r = await new Agent(anbieter("mahlzeit_korrigieren", { posten: "Reis", neueMenge: 200 }, [])).respond({ nachricht: "Der Reis waren 200 g", verlauf: [], kontext: KONTEXT, aktionen });
  assert.deepEqual(r.ausgeführt, []);
});

test("eine Bitte um einen Termin geht mit Titel und Uhrzeit an den Kalender", async () => {
  const log: unknown[] = [];
  const aktionen = new Proxy({}, { get: (_z, n) => (n === "then" ? undefined : async (i: unknown) => { if (n === "standardAusSatz") return null; log.push([n, i]); return "ok"; }) }) as AgentActions;
  await runOffline("trag morgen um 15 Uhr einen Termin mit Lisa ein", aktionen);
  const [name, auftrag] = log[0] as [string, { titel: string; uhrzeit: string }];
  assert.deepEqual([name, auftrag.titel, auftrag.uhrzeit], ["kalenderTermin", "Termin mit Lisa", "15:00"]);
});
