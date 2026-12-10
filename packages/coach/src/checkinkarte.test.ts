import test from "node:test";
import assert from "node:assert/strict";
import { checkinKarte, karteSauber, karteText } from "./checkinkarte.js";
import type { CoachProvider } from "./provider.js";

const anbieter = (antwort: unknown, verfuegbar = true): CoachProvider => ({
  name: "test",
  available: verfuegbar,
  async generateJson<T>() { if (antwort instanceof Error) throw antwort; return antwort as T; },
  async converse() { throw new Error("nicht gebraucht"); },
});

test("karteSauber kürzt, streicht Gedankenstriche und begrenzt auf drei Punkte", () => {
  const k = karteSauber({
    kern: "Du hast schlecht geschlafen – das merkt man **heute**.",
    punkte: [1, 2, 3, 4].map((i) => ({ titel: `P${i}`, wert: "6 von 10", urteil: "gut", satz: "Passt." })),
    schritt: "Heute früher ins Bett.",
  });
  assert.ok(k);
  assert.equal(k!.punkte.length, 3);
  assert.ok(!/[–—*]/.test(k!.kern));
});

test("karteSauber verwirft Leeres und setzt ein unbekanntes Urteil auf mittel", () => {
  assert.equal(karteSauber({ kern: "", punkte: [], schritt: "" }), null);
  assert.equal(karteSauber(null), null);
  const k = karteSauber({ kern: "Alles ruhig.", punkte: [{ titel: "Schlaf", wert: "7", urteil: "super", satz: "Gut." }, { titel: "", satz: "x" }], schritt: "" });
  assert.equal(k!.punkte.length, 1);
  assert.equal(k!.punkte[0]!.urteil, "mittel");
});

test("checkinKarte: ohne Modell und bei Fehler null, sonst die Karte", async () => {
  const eingabe = { anlass: "tag" as const, werte: ["Energie 6 von 10"] };
  assert.equal(await checkinKarte(anbieter(null, false), eingabe), null);
  assert.equal(await checkinKarte(anbieter(new Error("503")), eingabe), null);
  const k = await checkinKarte(anbieter({ kern: "Mittlerer Tag.", punkte: [], schritt: "Wasser trinken." }), eingabe);
  assert.equal(k?.schritt, "Wasser trinken.");
  assert.match(karteText(k!), /Dein Schritt: Wasser trinken\./);
});
