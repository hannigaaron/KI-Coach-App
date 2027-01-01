import test, { mock } from "node:test";
import assert from "node:assert/strict";

/**
 * Ein Plan je Tag, überall derselbe. Anlass: im Briefing stand das selbst
 * gewählte Mittagessen mit 400 g Putenhackfleisch, der Chat las den Wochenplan,
 * nannte "Linsen Curry" und fragte nach den Mengen.
 */
mock.timers.enable({ apis: ["Date"], now: new Date(2026, 11, 29, 17, 4, 0) });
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
const { store, todayIso } = await import("./storage.js");
const A = await import("./assistant.js");
const { ausDemPlan, planBezug } = await import("./plan-gegessen.js");
const { entwurfNach, entwurfSammler } = await import("./entwurf.js");
const HEUTE = todayIso();
const P = (name, quantity, kcal, proteinG) => ({ name, quantity, kcal, proteinG, fatG: 5, carbsG: 10 });
const PUTE = [P("Putenhackfleisch", "400 g", 632, 84), P("Süßkartoffel", "200 g", 172, 3), P("Zucchini", "100 g", 17, 1)];
const NAME = "400g Putenhackfleisch, 200g Süßkartoffel, eine halbe Zucchini";

function frisch({ wahl = true, wochenplan = true } = {}) {
  localStorage.clear();
  store.setProfile({ name: "A", sex: "male", ageYears: 23, heightCm: 184, weightKg: 87, goal: "maintain", dailySteps: 12000, wakeTime: "07:00", sleepTime: "23:45", sessions: [] });
  if (wochenplan) A.essensplanRechnen();
  if (wahl) A.essenWahlSetzen(HEUTE, "mittagessen", { name: NAME, posten: PUTE });
}
async function sagen(satz) {
  const sammler = entwurfSammler(satz);
  const text = await A.buildActions({ entwurf: sammler }).mahlzeitErfassen(satz);
  return { text, entwuerfe: sammler.ids.map(entwurfNach) };
}

test("der Chat kennt die eigene Wahl aus dem Briefing und nennt kein anderes Mittagessen", async () => {
  frisch();
  const text = await A.buildActions({}).essensplanAbrufen({ inTagen: 0 });
  const mittag = text.split("\n").filter((z) => z.startsWith("Mittagessen:"));
  assert.equal(mittag.length, 1);
  assert.match(mittag[0], /Putenhackfleisch.*selbst gewählt.*821 kcal, 88 g Protein.*400 g Putenhackfleisch, 200 g Süßkartoffel, 100 g Zucchini/);
});

test("Briefing, Kalender, Chat und Wochenplan nennen dieselben Gerichte", async () => {
  frisch({ wahl: false });
  for (const n of [1, 2, 3]) {
    const tag = new Date(Date.parse(`${HEUTE}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
    const woche = A.essensplanRechnen().tage.find((t) => t.datum === tag);
    const chat = await A.buildActions({}).essensplanAbrufen({ inTagen: n });
    for (const m of A.tagesessenFuer(tag).mahlzeiten) {
      const w = woche.mahlzeiten.find((x) => x.art === m.art);
      if (w) assert.equal(m.rezept.name, w.empfehlung.rezept.name, `${tag} ${m.art}`);
      assert.ok(chat.includes(m.rezept.name), `${tag} ${m.rezept.name}`);
    }
  }
});

test("ein getauschtes Gericht im Wochenplan steht auch im Briefing", () => {
  frisch({ wahl: false });
  const tag = new Date(Date.parse(`${HEUTE}T12:00:00Z`) + 86400000).toISOString().slice(0, 10);
  const neu = A.essensplanAlternativen(tag, "abendessen")[2].rezept;
  A.essensplanAendern(tag, "abendessen", { rezeptId: neu.id });
  const jetzt = A.essensplanRechnen().tage.find((t) => t.datum === tag).mahlzeiten.find((m) => m.art === "abendessen").empfehlung.rezept.name;
  assert.equal(A.tagesessenFuer(tag).mahlzeiten.find((m) => m.art === "abendessen").rezept.name, jetzt);
});

test("ohne Wochenplan beginnt durch eine Frage keiner", async () => {
  frisch({ wochenplan: false });
  const text = await A.buildActions({}).essensplanAbrufen({ inTagen: 0 });
  assert.match(text, /Mittagessen: .*Putenhackfleisch/);
  assert.equal(store.getSettings().essensplan, undefined);
});

for (const satz of [
  "Ich hab das Mittagessen wie geplant gegessen",
  "Hab zum Mittag das gegessen was im Plan steht",
  "Mittagessen laut Briefing gegessen",
  "Zum Mittagessen gab es Putenhackfleisch, Zucchini und Süßkartoffel",
  "Hab Putenhackfleisch mit Kartoffeln und Zucchini gegessen",
]) {
  test(`Mengen aus dem Plan statt einer Rückfrage: ${satz}`, async () => {
    frisch();
    const { text, entwuerfe: [e] } = await sagen(satz);
    assert.deepEqual(e.entries.map((x) => `${x.quantity} ${x.name}`), ["400 g Putenhackfleisch", "200 g Süßkartoffel", "100 g Zucchini"]);
    assert.equal(e.art, "mittagessen");
    assert.equal(e.at, "12:30");
    assert.match(text, /Mengen aus deinem geplanten Mittagessen/);
    assert.doesNotMatch(text, /[Ww]ie viel/);
  });
}

test("was dazukam und was anders war, gilt vor dem Plan", async () => {
  frisch();
  const a = (await sagen("Mittagessen wie geplant gegessen, dazu 50 g Schokolade")).entwuerfe[0];
  assert.equal(a.entries.length, 4);
  assert.match(a.entries[3].name, /Schokolade/);
  frisch();
  const b = (await sagen("Mittagessen wie geplant gegessen, aber ohne Zucchini")).entwuerfe[0];
  assert.deepEqual(b.entries.map((x) => x.name), ["Putenhackfleisch", "Süßkartoffel"]);
  frisch();
  const c = (await sagen("Mittagessen wie geplant gegessen, aber nur 300 g Süßkartoffel")).entwuerfe[0];
  const s = c.entries.filter((x) => /kartoffel/i.test(x.name));
  assert.equal(s.length, 1);
  assert.match(s[0].quantity, /300/);
});

test("andere Sätze bleiben, wie sie waren", () => {
  const geplant = [{ art: "abendessen", name: "Abendessen", um: Date.now(), wahl: true, gericht: "Reis mit Hähnchen", posten: [P("Reis", "200 g", 260, 5), P("Hähnchen", "150 g", 160, 34)] }];
  assert.equal(ausDemPlan("Zum Mittag 100 g Reis gegessen", { geplant }), null);
  assert.equal(ausDemPlan("Zum Mittag Reis gegessen", { geplant }), null, "der Reis am Abend ist nicht der vom Mittag");
  assert.equal(ausDemPlan("Eine Banane gegessen", { geplant }), null);
  assert.equal(planBezug("Training wie geplant gemacht"), false);
  assert.equal(planBezug("laut Trainingsplan"), false);
});

test("nach dem Eintragen steht das Mittagessen nicht mehr als offen da", async () => {
  frisch();
  const { entwuerfe: [e] } = await sagen("Mittagessen wie geplant gegessen");
  A.vorschlagBestaetigen(e.id);
  const text = await A.buildActions({}).essensplanAbrufen({ inTagen: 0 });
  assert.match(text, /Schon eingetragen: Mittagessen mit Putenhackfleisch/);
  assert.ok(!text.split("\n").some((z) => z.startsWith("Mittagessen:")));
});
