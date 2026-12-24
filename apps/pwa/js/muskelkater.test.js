import test from "node:test";
import assert from "node:assert/strict";
import { katerFrageDran, katerTage, katerUmschalten, kraftAmTag } from "./regeneration-daten.js";
import { mitteilungsPlan, MITTEILUNG_ZIEL } from "./mitteilungen.js";

const speicher = (tage = {}, settings = {}) => ({
  getSettings: () => settings, getProfile: () => null, getKalender: () => ({ termine: [] }),
  getDay: (t) => ({ meals: [], trainings: [], checkins: [], ...(tage[t] || {}) }), getCheckinBoegen: () => [],
});
const KRAFT = { trainings: [{ type: "strength", minutes: 60, at: "18:00" }] };

test("ein Tipp setzt Muskelkater, ein zweiter nimmt ihn weg, ein späterer setzt ihn neu", () => {
  let s = katerUmschalten({}, ["schulter_vorn", "schulter_seite"], "2026-12-22");
  assert.deepEqual(katerTage(s, "2026-12-24"), { schulter_vorn: 2, schulter_seite: 2 });
  assert.equal(s.katerGefragt, "2026-12-22");
  assert.deepEqual(katerTage(katerUmschalten(s, ["schulter_vorn", "schulter_seite"], "2026-12-22"), "2026-12-22"), {});
  s = katerUmschalten(s, ["schulter_vorn"], "2026-12-29");
  assert.equal(katerTage(s, "2026-12-29").schulter_vorn, 0);
});

test("gefragt wird nur am Tag nach einem Krafttraining und nur einmal", () => {
  const st = speicher({ "2026-12-21": KRAFT });
  assert.equal(kraftAmTag(st, "2026-12-21"), true);
  assert.equal(katerFrageDran(st, "2026-12-22"), true);
  assert.equal(katerFrageDran(st, "2026-12-23"), false);
  assert.equal(katerFrageDran(speicher({ "2026-12-21": KRAFT }, { katerGefragt: "2026-12-22" }), "2026-12-22"), false);
  assert.equal(katerFrageDran(speicher({ "2026-12-21": { trainings: [{ type: "cardio", minutes: 60 }] } }), "2026-12-22"), false);
});

test("die Mitteilung steht nach dem Eintragen für den nächsten Tag im Plan und öffnet die Karte", () => {
  const jetzt = { tag: "2026-12-21", uhrzeit: "20:00" };
  const plan = (s) => mitteilungsPlan({ store: speicher({ "2026-12-21": KRAFT }, s), jetzt }).filter((m) => m.art === "muskelkater");
  assert.deepEqual(plan({}).map((m) => [m.tag, m.uhrzeit]), [["2026-12-22", "10:00"]]);
  assert.equal(plan({ mitteilungenAus: { muskelkater: true } }).length, 0);
  assert.equal(MITTEILUNG_ZIEL.muskelkater.ansicht, "bereitschaft");
});
