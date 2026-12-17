import test from "node:test";
import assert from "node:assert/strict";

const speicher = new Map();
globalThis.localStorage = { getItem: (k) => (speicher.has(k) ? speicher.get(k) : null), setItem: (k, v) => speicher.set(k, String(v)), removeItem: (k) => speicher.delete(k), clear: () => speicher.clear(), key: (i) => [...speicher.keys()][i] ?? null, get length() { return speicher.size; } };
const { store } = await import("./storage.js");
const { naechteAusSpeicher, schlafHinweis, ursachenText } = await import("./schlafursachen.js");

const plus = (tag, n) => new Date(Date.parse(`${tag}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

function nacht(tag, dauerMin, essenUm) {
  const ende = new Date(`${tag}T06:30:00`).getTime();
  const d = store.getDay(tag);
  d.gesundheit = { schlafMinuten: dauerMin, nacht: { beginn: ende - (dauerMin + 20) * 60000, ende, tiefMin: 80, remMin: 90, kernMin: dauerMin - 170, wachMin: 20 } };
  store.setDay(tag, d);
  const vor = store.getDay(plus(tag, -1));
  vor.meals = [{ id: `m${tag}`, text: "", at: essenUm, source: "hand", entries: [{ name: "Essen", quantity: "1", kcal: 600, proteinG: 30, fatG: 20, carbsG: 60 }], feeling: null }];
  store.setDay(plus(tag, -1), vor);
}

test("Nächte aus dem Speicher: schlecht gegen den eigenen Schnitt, Essen am Abend davor", () => {
  speicher.clear();
  const heute = "2026-12-16";
  for (let i = 0; i < 12; i++) nacht(plus(heute, -i - 2), 450, "19:00");
  nacht(plus(heute, -1), 360, "22:15");
  nacht(heute, 350, "22:30");
  const n = naechteAusSpeicher(store, heute);
  assert.equal(n.length, 14);
  assert.equal(n.at(-1).schlecht, true);
  assert.equal(n.at(-2).schlecht, true);
  assert.equal(n[0].schlecht, false);
  assert.ok(n.at(-1).letztesEssenMin >= 210);
});

test("Schlafhinweis: Befund aus den Daten, einmal je letzter Nacht, mit Vorschlägen als Orientierung", () => {
  const heute = "2026-12-16";
  const h = schlafHinweis(store, heute, { schlafenszeit: "23:00" });
  assert.ok(h, "es gibt einen Hinweis");
  assert.match(h.text, /Ich habe deinen Schlaf analysiert/);
  assert.match(h.text, /letzten 2 Nächte schlechter/);
  assert.match(h.text, /Ich glaube, es liegt daran/);
  assert.match(h.text, /Probier mal/);
  assert.match(h.text, /letzte Mahlzeit lag nach 21:30/);
  assert.match(h.text, /Magnesium 200 mg elementares Magnesium um 21:30/);
  store.setSettings({ ...store.getSettings(), schlafHinweisNacht: h.nacht });
  assert.equal(schlafHinweis(store, heute), null);
});

test("Ohne klaren Grund fragt daevo, statt zu raten", () => {
  const r = { folge: 3, nachts: 20, ursachen: [], fragen: ["Wie spät hast du zuletzt Kaffee getrunken?"], vorschlaege: [], routine: [] };
  const t = ursachenText(r);
  assert.match(t, /keinen klaren Grund/);
  assert.match(t, /Kaffee/);
});

test("Werkzeuge: Supplements anzeigen, hinzufügen, ändern, entfernen und Schlaf analysieren", async () => {
  speicher.clear();
  const { buildActions } = await import("./assistant.js");
  const a = buildActions({});
  assert.match(await a.supplementsVerwalten({ aktion: "anzeigen" }), /noch keine Supplements/);
  assert.match(await a.supplementsVerwalten({ aktion: "hinzufuegen", name: "Magnesium", dosis: "200 mg", uhrzeit: "21:30" }), /Magnesium 200 mg um 21:30, mit Erinnerung/);
  assert.match(await a.supplementsVerwalten({ aktion: "aendern", name: "magnesium", uhrzeit: "22:00", erinnern: false }), /um 22:00, ohne Erinnerung/);
  assert.match(await a.supplementsVerwalten({ aktion: "anzeigen" }), /22:00: Magnesium 200 mg \(ohne Erinnerung\)/);
  assert.match(await a.supplementsVerwalten({ aktion: "aendern", name: "Zink", dosis: "5 mg" }), /steht nicht auf deiner Liste/);
  assert.match(await a.supplementsVerwalten({ aktion: "hinzufuegen", name: "X", uhrzeit: "abends" }), /verstehe ich nicht/);
  assert.match(await a.supplementsVerwalten({ aktion: "entfernen", name: "Magnesium" }), /von deiner Liste/);
  assert.match(await a.schlafAnalysieren(), /zehn Nächte/);
});

test("Maßstab: zehn Nächte davor, mindestens sieben, die erste schlechte Nacht hebt ihn nicht an", () => {
  speicher.clear();
  const heute = "2026-12-16";
  // Sechs gute Nächte reichen nicht als Maßstab für zwei schlechte.
  for (let i = 0; i < 6; i++) nacht(plus(heute, -i - 2), 450, "19:00");
  nacht(plus(heute, -1), 340, "22:30");
  nacht(heute, 330, "22:30");
  assert.equal(schlafHinweis(store, heute), null);
  // Mit sieben guten ist der Maßstab da, und beide letzten Nächte liegen weit darunter.
  nacht(plus(heute, -8), 450, "19:00");
  const h = schlafHinweis(store, heute, { erzwingen: true });
  assert.ok(h);
  assert.equal(h.ergebnis.folge, 2);
  // Auf den Tipp antwortet die App auch, wenn sie schon gemeldet hat.
  store.setSettings({ ...store.getSettings(), schlafHinweisNacht: h.nacht });
  assert.equal(schlafHinweis(store, heute), null);
  assert.ok(schlafHinweis(store, heute, { erzwingen: true }));
});
