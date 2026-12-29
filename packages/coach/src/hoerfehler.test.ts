import { test } from "node:test";
import assert from "node:assert/strict";
import { hoerfehlerAnwenden, hoerfehlerBeheben } from "./hoerfehler.js";
import type { CoachProvider } from "./provider.js";

const SATZ = "Erstell mir einen Trainingsplan für heute Fokusrust, Schulter, Beatarch, für 45 bis 50 Minuten";

test("der Satz aus dem Betrieb vom 28. Dezember 2026", async () => {
  let gesehen = "";
  const provider = { available: true, generateJson: async (r: { user: string }) => {
    gesehen = r.user;
    return { korrekturen: [{ gehoert: "Fokusrust", gemeint: "Fokus Brust", sicher: true }, { gehoert: "Beatarch", gemeint: "Bizeps", sicher: true }] };
  } } as unknown as CoachProvider;
  assert.equal(await hoerfehlerBeheben(provider, SATZ, { woerter: ["Seal Row"] }),
    "Erstell mir einen Trainingsplan für heute Fokus Brust, Schulter, Bizeps, für 45 bis 50 Minuten");
  assert.match(gesehen, /Seal Row/);
});

test("Zahlen, Verneinungen und ganze Sätze ändert das Modell nie", () => {
  const nie: Array<[string, string]> = [["45 bis 50 Minuten", "40 bis 50 Minuten"], ["Schulter", "keine Schulter"], ["heute", "heute zwei Stunden"],
    ["Schulter", "Schulter und danach noch Rücken und Beine"], ["Schult", "Brust"], ["Bauch", "Brust"]];
  for (const [gehoert, gemeint] of nie) assert.equal(hoerfehlerAnwenden(SATZ, [{ gehoert, gemeint, sicher: true }]), SATZ, `${gehoert} ${gemeint}`);
});

test("Unsicheres und Kaputtes bleibt, wie es gehört wurde", async () => {
  assert.equal(hoerfehlerAnwenden(SATZ, [{ gehoert: "Beatarch", gemeint: "Bauch", sicher: false }]), SATZ);
  assert.equal(hoerfehlerAnwenden(SATZ, "quatsch"), SATZ);
  assert.equal(hoerfehlerAnwenden(SATZ, [null, {}]), SATZ);
  const kaputt = { available: true, generateJson: async () => { throw new Error("402"); } } as unknown as CoachProvider;
  assert.equal(await hoerfehlerBeheben(kaputt, SATZ), SATZ);
  const aus = { available: false, generateJson: async () => assert.fail("darf nicht fragen") } as unknown as CoachProvider;
  assert.equal(await hoerfehlerBeheben(aus, SATZ), SATZ);
});
