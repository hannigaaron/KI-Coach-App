import test from "node:test";
import assert from "node:assert/strict";

class SpeicherAttrappe {
  constructor() { this.inhalt = new Map(); }
  get length() { return this.inhalt.size; }
  key(i) { return [...this.inhalt.keys()][i] ?? null; }
  getItem(k) { return this.inhalt.has(k) ? this.inhalt.get(k) : null; }
  setItem(k, v) { this.inhalt.set(String(k), String(v)); }
  removeItem(k) { this.inhalt.delete(k); }
  clear() { this.inhalt.clear(); }
}
globalThis.localStorage = new SpeicherAttrappe();

const { store } = await import("./storage.js");
const { KONFIG } = await import("./konfig.js");
const { kaufenNativ, produktId, startAnlass } = await import("./kauf.js");

test("Produktkennung aus der Konfiguration, sonst nach Schema", () => {
  assert.equal(produktId("plus", "monat", {}), "de.daevo.plus.monat");
  assert.equal(produktId("pro", "jahr", { abo: { appstore: { proJahr: "x.pro.y" } } }), "x.pro.y");
});

test("Startfenster nur mit Testphase ab Abo, ohne Abo und einmal", () => {
  const stand = { stufe: "frei", testphaseMitAbo: true, quelle: null };
  assert.equal(startAnlass(stand).art, "start");
  assert.equal(startAnlass({ ...stand, testphaseMitAbo: false }), null);
  assert.equal(startAnlass({ ...stand, quelle: "appstore" }), null);
  assert.equal(startAnlass({ ...stand, stufe: "plus" }), null);
  assert.equal(startAnlass(stand, { start: true }), null);
});

test("Kauf: Beleg geht an den Server, Abbruch ist kein Fehler", async () => {
  KONFIG.chatUrl = "https://w.dev";
  store.setSettings({ kontoToken: "t".repeat(30) });
  let gesendet;
  const holen = async (url, init) => { gesendet = { url, body: JSON.parse(init.body) }; return new Response(JSON.stringify({ ok: true, stufe: "plus", bis: "2026-11-04" })); };
  const r = await kaufenNativ("plus", "monat", { aufruf: async (_p, m, d) => { assert.equal(m, "kaufen"); assert.equal(d.id, "de.daevo.plus.monat"); return { jws: "a.b.c" }; }, holen });
  assert.deepEqual(r, { ok: true, stufe: "plus", bis: "2026-11-04" });
  assert.equal(gesendet.url, "https://w.dev/appstore");
  assert.equal(gesendet.body.jws, "a.b.c");
  assert.deepEqual(await kaufenNativ("plus", "monat", { aufruf: async () => { throw new Error("abgebrochen"); }, holen }), { abgebrochen: true });
  KONFIG.chatUrl = "";
});

test("die Testphase ist in App, Server und Bedingungen dieselbe", async () => {
  const { readFileSync } = await import("node:fs");
  const { TESTTAGE } = await import("./kauf.js");
  const lesen = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
  assert.equal(Number(/TESTTAGE = (\d+)/.exec(lesen("../../../workers/push/src/konto.ts"))[1]), TESTTAGE);
  const wort = { 3: "drei", 5: "fünf", 7: "sieben" }[TESTTAGE];
  assert.match(lesen("../rechtliches/nutzungsbedingungen.html"), new RegExp(`${wort} Tage kostenlos testen`));
  assert.equal(startAnlass({ stufe: "frei", testphaseMitAbo: true, quelle: null }).marke, `${TESTTAGE} Tage kostenlos`);
  const seite = lesen("../../../landing/index.html");
  assert.ok(seite.includes(`${TESTTAGE} Tage kostenlos testen`), "die Website nennt andere Testtage");
  assert.doesNotMatch(seite, TESTTAGE === 7 ? /3 Tage kostenlos/ : /7 Tage kostenlos/);
});

test("die Website verlinkt keine Demo und trägt dieselben Rechtstexte wie die App", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  const lesen = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
  for (const seite of ["index.html", "liste/index.html"]) assert.doesNotMatch(lesen(`../../../landing/${seite}`), /pages\.dev/);
  // Kopien, weil die Website ohne Bauschritt hochgeladen wird. Nach einer Änderung:
  // cp apps/pwa/rechtliches/* landing/rechtliches/
  for (const datei of readdirSync(new URL("../rechtliches/", import.meta.url))) {
    assert.equal(lesen(`../../../landing/rechtliches/${datei}`), lesen(`../rechtliches/${datei}`), datei);
  }
});
