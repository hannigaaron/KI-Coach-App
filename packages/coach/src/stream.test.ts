import { test } from "node:test";
import assert from "node:assert/strict";
import { AnthropicProvider } from "./anthropic.js";
import type { Verbrauch } from "./provider.js";

/**
 * Das Streamen der Antwort.
 *
 * Geprüft wird gegen einen nachgebauten Datenstrom, nicht gegen die echte API.
 * Was hier zählt: die Blöcke kommen vollständig wieder zusammen, der Text
 * erreicht die Oberfläche in Stücken, und der Verbrauch wird trotzdem gemeldet.
 */

function sse(zeilen: string[]): Response {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder();
      // Absichtlich in kleine Häppchen zerlegt, quer über die Ereignisgrenzen.
      const text = zeilen.join("");
      for (let i = 0; i < text.length; i += 7) {
        controller.enqueue(encoder.encode(text.slice(i, i + 7)));
      }
      controller.close();
    },
  });
  return new Response(body, { status: 200, headers: { "content-type": "text/event-stream" } });
}

function ereignis(daten: unknown): string {
  return `event: x\ndata: ${JSON.stringify(daten)}\n\n`;
}

const TEXT_STROM = [
  ereignis({ type: "message_start", message: { usage: { input_tokens: 12, cache_read_input_tokens: 5000 } } }),
  ereignis({ type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }),
  ereignis({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "Zwei Eier" } }),
  ereignis({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text: " sind drin." } }),
  ereignis({ type: "content_block_stop", index: 0 }),
  ereignis({ type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 9 } }),
  ereignis({ type: "message_stop" }),
];

function anbieter(zeilen: string[], onVerbrauch?: (v: Verbrauch) => void): AnthropicProvider {
  return new AnthropicProvider({
    apiKey: "sk-test",
    model: "claude-sonnet-5-5",
    onVerbrauch,
    fetchImpl: async () => sse(zeilen),
  });
}

test("der Text kommt in Stücken an und ergibt am Ende die ganze Antwort", async () => {
  const stuecke: string[] = [];
  const antwort = await anbieter(TEXT_STROM).converse({
    system: "s",
    messages: [{ role: "user", content: "hi" }],
    tools: [],
    onText: (s) => stuecke.push(s),
  });
  assert.deepEqual(stuecke, ["Zwei Eier", " sind drin."]);
  assert.deepEqual(antwort.content, [{ type: "text", text: "Zwei Eier sind drin." }]);
  assert.equal(antwort.stopReason, "end_turn");
});

test("der Verbrauch wird auch beim Streamen gemeldet", async () => {
  const gemeldet: Verbrauch[] = [];
  await anbieter(TEXT_STROM, (v) => gemeldet.push(v)).converse({
    system: "s",
    messages: [{ role: "user", content: "hi" }],
    tools: [],
    onText: () => {},
  });
  assert.equal(gemeldet.length, 1);
  assert.deepEqual(gemeldet[0], {
    inputTokens: 12, outputTokens: 9, cacheReadTokens: 5000,
    cacheWriteTokens: 0, modell: "claude-sonnet-5-5",
  });
});

test("ein Werkzeugaufruf wird aus den Teilstücken wieder zusammengesetzt", async () => {
  const zeilen = [
    ereignis({ type: "message_start", message: { usage: { input_tokens: 10 } } }),
    ereignis({ type: "content_block_start", index: 0, content_block: { type: "tool_use", id: "t1", name: "wasser_eintragen", input: {} } }),
    ereignis({ type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: '{"ml"' } }),
    ereignis({ type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: ": 500}" } }),
    ereignis({ type: "content_block_stop", index: 0 }),
    ereignis({ type: "message_delta", delta: { stop_reason: "tool_use" }, usage: { output_tokens: 4 } }),
  ];
  const antwort = await anbieter(zeilen).converse({
    system: "s", messages: [{ role: "user", content: "hi" }], tools: [], onText: () => {},
  });
  assert.equal(antwort.stopReason, "tool_use");
  assert.deepEqual(antwort.content, [{ type: "tool_use", id: "t1", name: "wasser_eintragen", input: { ml: 500 } }]);
});

test("kaputtes JSON im Werkzeugaufruf kippt nicht die ganze Antwort", async () => {
  const zeilen = [
    ereignis({ type: "content_block_start", index: 0, content_block: { type: "tool_use", id: "t1", name: "wasser_eintragen", input: {} } }),
    ereignis({ type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: '{"ml": 5' } }),
    ereignis({ type: "content_block_stop", index: 0 }),
    ereignis({ type: "message_delta", delta: { stop_reason: "tool_use" } }),
  ];
  const antwort = await anbieter(zeilen).converse({
    system: "s", messages: [{ role: "user", content: "hi" }], tools: [], onText: () => {},
  });
  assert.deepEqual(antwort.content, [{ type: "tool_use", id: "t1", name: "wasser_eintragen", input: {} }]);
});

test("ohne onText läuft der Aufruf wie bisher in einem Stück", async () => {
  let gesendet: Record<string, unknown> = {};
  const provider = new AnthropicProvider({
    apiKey: "sk-test",
    model: "claude-sonnet-5-5",
    fetchImpl: async (_url, init) => {
      gesendet = JSON.parse(String((init as RequestInit).body));
      return new Response(
        JSON.stringify({ content: [{ type: "text", text: "ok" }], stop_reason: "end_turn" }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    },
  });
  const antwort = await provider.converse({ system: "s", messages: [{ role: "user", content: "hi" }], tools: [] });
  assert.equal(gesendet.stream, undefined);
  assert.equal(antwort.content.length, 1);
});

test("mit onText wird stream gesetzt", async () => {
  let gesendet: Record<string, unknown> = {};
  const provider = new AnthropicProvider({
    apiKey: "sk-test",
    model: "claude-sonnet-5-5",
    fetchImpl: async (_url, init) => {
      gesendet = JSON.parse(String((init as RequestInit).body));
      return sse(TEXT_STROM);
    },
  });
  await provider.converse({ system: "s", messages: [{ role: "user", content: "hi" }], tools: [], onText: () => {} });
  assert.equal(gesendet.stream, true);
});

/**
 * Der Denkblock.
 *
 * Genau hier ist die App im Betrieb gestorben. Der Block kam leer an, die
 * Teilstücke wurden ignoriert, und beim nächsten Werkzeugaufruf lehnte die API
 * ab: "each thinking block must contain thinking". Danach war das ganze
 * Gespräch unbrauchbar, nicht nur die eine Nachricht.
 */
const DENK_STROM = [
  ereignis({ type: "message_start", message: { usage: { input_tokens: 10 } } }),
  ereignis({ type: "content_block_start", index: 0, content_block: { type: "thinking", thinking: "" } }),
  ereignis({ type: "content_block_delta", index: 0, delta: { type: "thinking_delta", thinking: "Erst den" } }),
  ereignis({ type: "content_block_delta", index: 0, delta: { type: "thinking_delta", thinking: " Kalender lesen." } }),
  ereignis({ type: "content_block_delta", index: 0, delta: { type: "signature_delta", signature: "sig-abc" } }),
  ereignis({ type: "content_block_stop", index: 0 }),
  ereignis({ type: "content_block_start", index: 1, content_block: { type: "text", text: "" } }),
  ereignis({ type: "content_block_delta", index: 1, delta: { type: "text_delta", text: "Diese Woche." } }),
  ereignis({ type: "content_block_stop", index: 1 }),
  ereignis({ type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 7 } }),
];

test("der Denkblock wird vollständig zusammengesetzt, mit Signatur", async () => {
  const stuecke: string[] = [];
  const antwort = await anbieter(DENK_STROM).converse({
    system: "s",
    messages: [{ role: "user", content: "hi" }],
    tools: [],
    onText: (s) => stuecke.push(s),
  });
  assert.deepEqual(antwort.content, [
    { type: "thinking", thinking: "Erst den Kalender lesen.", signature: "sig-abc" },
    { type: "text", text: "Diese Woche." },
  ]);
  // Der Denktext gehört nicht in die Blase. Angezeigt wird nur die Antwort.
  assert.deepEqual(stuecke, ["Diese Woche."]);
});

test("ein abgerissener Denkblock fliegt raus statt den Verlauf zu vergiften", async () => {
  const abriss = [
    ereignis({ type: "content_block_start", index: 0, content_block: { type: "thinking", thinking: "" } }),
    ereignis({ type: "content_block_delta", index: 0, delta: { type: "thinking_delta", thinking: "halb" } }),
    ereignis({ type: "content_block_stop", index: 0 }),
    ereignis({ type: "content_block_start", index: 1, content_block: { type: "text", text: "" } }),
    ereignis({ type: "content_block_delta", index: 1, delta: { type: "text_delta", text: "Trotzdem da." } }),
    ereignis({ type: "content_block_stop", index: 1 }),
    ereignis({ type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 3 } }),
  ];
  const antwort = await anbieter(abriss).converse({
    system: "s",
    messages: [{ role: "user", content: "hi" }],
    tools: [],
    // Ohne onText läuft der Aufruf über den Weg ohne Datenstrom.
    onText: () => {},
  });
  // Ohne Signatur ist der Block wertlos, die Antwort selbst bleibt.
  assert.deepEqual(antwort.content, [{ type: "text", text: "Trotzdem da." }]);
});

test("ein Denkblock ohne Text, aber mit Signatur bleibt im Verlauf", async () => {
  // So schicken Opus 5.5, Sonnet 5.5 und Haiku 5.5 ihr Denken: der Text ist
  // leer, die Signatur da. Die API nimmt den Block so zurück, gemessen am
  // Worker. Wer ihn verwirft, nimmt dem Modell nach dem Werkzeugaufruf den
  // eigenen Gedankengang.
  const verdeckt = [
    ereignis({ type: "content_block_start", index: 0, content_block: { type: "thinking", thinking: "" } }),
    ereignis({ type: "content_block_delta", index: 0, delta: { type: "signature_delta", signature: "sig-xyz" } }),
    ereignis({ type: "content_block_stop", index: 0 }),
    ereignis({ type: "content_block_start", index: 1, content_block: { type: "text", text: "" } }),
    ereignis({ type: "content_block_delta", index: 1, delta: { type: "text_delta", text: "Fertig." } }),
    ereignis({ type: "content_block_stop", index: 1 }),
    ereignis({ type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 3 } }),
  ];
  const antwort = await anbieter(verdeckt).converse({
    system: "s",
    messages: [{ role: "user", content: "hi" }],
    tools: [],
    onText: () => {},
  });
  assert.deepEqual(antwort.content, [
    { type: "thinking", thinking: "", signature: "sig-xyz" },
    { type: "text", text: "Fertig." },
  ]);
});

test("Seiten lesen: das Werkzeug geht nur mit linkLesen mit, der Aufruf auf dem Server bleibt im Verlauf", async () => {
  const bodies: Array<{ tools: Array<{ type?: string; name: string; max_uses?: number; max_content_tokens?: number }> }> = [];
  const strom = [
    ereignis({ type: "message_start", message: { usage: { input_tokens: 10 } } }),
    ereignis({ type: "content_block_start", index: 0, content_block: { type: "server_tool_use", id: "s1", name: "web_fetch", input: {} } }),
    ereignis({ type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: "{\"url\":\"https://a.de" } }),
    ereignis({ type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: "/x\"}" } }),
    ereignis({ type: "content_block_stop", index: 0 }),
    ereignis({ type: "content_block_start", index: 1, content_block: { type: "web_fetch_tool_result", tool_use_id: "s1", content: { type: "web_fetch_result" } } }),
    ereignis({ type: "content_block_stop", index: 1 }),
    ereignis({ type: "message_delta", delta: { stop_reason: "pause_turn" }, usage: { output_tokens: 3 } }),
  ];
  const p = new AnthropicProvider({
    apiKey: "sk-test",
    model: "claude-sonnet-5-5",
    fetchImpl: async (_url, init) => { bodies.push(JSON.parse(String(init?.body))); return sse(strom); },
  });
  const r = await p.converse({ system: "s", messages: [{ role: "user", content: "x" }], tools: [], linkLesen: 2, onText: () => {} });
  assert.equal(r.stopReason, "pause_turn");
  const web = bodies[0]!.tools.find((t) => t.name === "web_fetch");
  assert.equal(web?.type, "web_fetch_20260318");
  assert.equal(web?.max_uses, 2);
  assert.ok((web?.max_content_tokens ?? 0) > 0);
  const aufruf = r.content[0] as { type: string; input: { url: string } };
  assert.equal(aufruf.type, "server_tool_use");
  assert.equal(aufruf.input.url, "https://a.de/x");
  assert.equal(r.content[1]!.type, "web_fetch_tool_result");

  await p.converse({ system: "s", messages: [{ role: "user", content: "x" }], tools: [], onText: () => {} });
  assert.equal(bodies[1]!.tools.some((t) => t.name === "web_fetch"), false);
});
