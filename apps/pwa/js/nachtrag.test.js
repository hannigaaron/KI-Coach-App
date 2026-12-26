import { test } from "node:test";
import assert from "node:assert/strict";

class S { constructor() { this.i = new Map(); } getItem(k) { return this.i.get(k) ?? null; } setItem(k, v) { this.i.set(k, String(v)); } removeItem(k) { this.i.delete(k); } clear() { this.i.clear(); } }
globalThis.localStorage = new S();
const { store } = await import("./storage.js");
const N = await import("./nachtrag.js");
const TAG = "2026-12-26";
const UHR = { id: "hk-1", type: "strength", minutes: 76, at: "11:49", note: "Krafttraining, aus Apple Health", quelle: "health", kcal: 542 };
const frisch = (trainings) => { localStorage.clear(); store.setDay(TAG, { ...store.getDay(TAG), trainings }); };

test("22 Sätze in 7 Minuten sind nachgetragen, eine echte Einheit nicht", () => {
  assert.equal(N.istNachtrag({ entwurf: {}, minuten: 7, saetze: 22 }), true);
  assert.equal(N.istNachtrag({ entwurf: {}, minuten: 48, saetze: 22 }), false);
  assert.equal(N.istNachtrag({ entwurf: {}, minuten: 1, saetze: 1 }), false, "ein einzelner Satz kann schnell gehen");
  assert.equal(N.istNachtrag({ entwurf: { nachtrag: true }, minuten: 40, saetze: 10 }), true);
});

test("das Training von der Uhr gehört dazu, solange es noch keine Sätze hat und vorher begann", () => {
  const start = new Date(2026, 11, 26, 13, 46).toISOString();
  assert.equal(N.healthTraining([UHR], start)?.id, "hk-1");
  assert.equal(N.healthTraining([{ ...UHR, protokoll: true }], start), null);
  assert.equal(N.healthTraining([{ ...UHR, type: "team_sport" }], start), null);
  assert.equal(N.healthTraining([{ ...UHR, at: "18:00" }], start), null);
  assert.equal(N.healthTraining([{ ...UHR, id: "a", at: "08:00" }, UHR], start).id, "hk-1", "das letzte davor");
});

test("die Sätze hängen am Training aus Health, ein zweites entsteht nicht", () => {
  frisch([UHR]);
  N.anHealthHaengen(store, TAG, "hk-1", "Freies Training");
  const t = store.getDay(TAG).trainings;
  assert.deepEqual([t.length, t[0].minutes, t[0].kcal, t[0].note, t[0].at], [1, 76, 542, "Freies Training", "11:49"]);
});

test("ein früheres Training mit 7 Minuten lässt sich richtigstellen und zählt nicht doppelt", () => {
  frisch([UHR, { id: "e", type: "strength", minutes: 7, at: "13:46", note: "Freies Training" }]);
  N.dauerMerken(store, TAG, "Freies Training", 7);
  assert.equal(N.dauerLesen(store, TAG, "Freies Training"), 7);
  N.dauerSetzen(store, TAG, "Freies Training", 75);
  assert.deepEqual(store.getDay(TAG).trainings.map((t) => t.id), ["hk-1"]);
  assert.equal(N.dauerLesen(store, TAG, "Freies Training"), 75);
  frisch([{ id: "e", type: "strength", minutes: 7, at: "13:46", note: "Push" }]);
  N.dauerSetzen(store, TAG, "Push", 60);
  assert.equal(store.getDay(TAG).trainings[0].minutes, 60);
});

test("der Vorschlag rechnet Sätze und Pausen, im Supersatz eine Pause für beide", () => {
  const u = (n, superset) => ({ superset, ziel: { pauseSek: 120 }, saetze: Array.from({ length: n }, () => ({ fertig: true })) });
  assert.equal(N.dauerSchaetzen([u(10), u(10)]), 55);
  assert.equal(N.dauerSchaetzen([u(10, "A"), u(10, "A")]), 35);
  assert.equal(N.dauerSchaetzen([]), 10);
});
