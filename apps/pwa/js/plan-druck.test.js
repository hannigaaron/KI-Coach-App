import { test } from "node:test";
import assert from "node:assert/strict";
import { essensplanBauen, essensplanMonat } from "@daevo/core";
import { planDruckHtml } from "./plan-druck.js";

const ZIEL = { kcal: 3000, proteinG: 175, fatG: 85, carbsG: 380 };

test("Druckansicht: Übersicht, Einkaufsliste und jedes Rezept, ohne kaputte Werte", () => {
  const plan = essensplanBauen({ ziel: ZIEL, start: "2026-11-02" });
  const html = planDruckHtml(plan);
  assert.match(html, /Mein Essensplan/);
  assert.match(html, /Einkaufsliste/);
  assert.equal((html.match(/pd-rezept/g) || []).length, new Set(plan.tage.flatMap((t) => t.mahlzeiten.map((m) => m.empfehlung.rezept.id))).size);
  assert.doesNotMatch(html, /undefined|NaN|null/);
});

test("Druckansicht: Monat in vier Tabellen, Mitesser mit Menge für alle", () => {
  const plan = essensplanMonat({ ziel: ZIEL, start: "2026-11-02", personen: [{ name: "Mia", stufe: "kind" }] });
  const html = planDruckHtml(plan, { titel: "Plan <Familie>" });
  assert.equal((html.match(/<table/g) || []).length, 4);
  assert.match(html, /für 2 Personen/);
  assert.match(html, /alle: /);
  assert.match(html, /Plan &lt;Familie&gt;/);
});
