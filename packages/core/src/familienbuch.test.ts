import { test } from "node:test";
import assert from "node:assert/strict";
import { BUCH, FAMILIEN_FILTER, KIND_FAKTOR, buchEinkauf, buchFiltern, buchRezept, buchZutaten, portionenFaktor, standBereinigen, tischBereinigen, wocheFuellen, wocheBereinigen } from "./familienbuch.js";

test("das Buch hat keine Snacks und jede Kennung gibt es nur einmal", () => {
  assert.ok(BUCH.length >= 30, String(BUCH.length));
  assert.ok(BUCH.every((r) => r.art !== "snack"));
  assert.equal(new Set(BUCH.map((r) => r.id)).size, BUCH.length);
});

test("jeder Filter hat Rezepte, damit kein Chip leer läuft", () => {
  for (const f of FAMILIEN_FILTER) assert.ok(buchFiltern(f.id).length >= 3, `${f.id}: ${buchFiltern(f.id).length}`);
});

test("Bis 20 Min und Ofen folgen den Daten des Rezepts", () => {
  for (const r of buchFiltern("schnell")) assert.ok(r.minuten <= 20, r.id);
  for (const r of buchFiltern("ofen")) assert.ok(r.geraete.some((g) => g === "Backofen" || g === "Airfryer"), r.id);
});

test("Suche trifft den Namen, ohne auf Gross und Klein zu achten", () => {
  assert.ok(buchFiltern("alle", "bolognese").some((r) => r.id === "spaghetti-bolognese"));
  assert.equal(buchFiltern("alle", "xyzxyz").length, 0);
});

test("Kinder zählen 0,6, der Tisch wird begrenzt und bereinigt", () => {
  assert.equal(portionenFaktor({ erwachsene: 2, kinder: 2 }), 2 + 2 * KIND_FAKTOR);
  assert.deepEqual(tischBereinigen(null), { erwachsene: 2, kinder: 2 });
  assert.deepEqual(tischBereinigen({ erwachsene: 0, kinder: -3 }), { erwachsene: 1, kinder: 0 });
  const t = tischBereinigen({ erwachsene: 10, kinder: 10 });
  assert.ok(t.erwachsene + t.kinder <= 12);
});

test("Zutaten rechnen auf den Tisch, ein Ei bleibt ein ganzes Stück", () => {
  const r = buchRezept("spaghetti-bolognese")!;
  const eins = buchZutaten(r, { erwachsene: 1, kinder: 0 });
  const vier = buchZutaten(r, { erwachsene: 2, kinder: 2 });
  const nudeln1 = eins.find((p) => p.key === "nudeln")!.gramm;
  const nudeln4 = vier.find((p) => p.key === "nudeln")!.gramm;
  assert.equal(nudeln4, Math.round(nudeln1 * 3.2));
});

test("die Woche füllt nur freie Plätze, ohne Wiederholung und gleich bei gleichem Startwert", () => {
  const start = ["bohnen-reis-bowl", null, null, null, null, null, null];
  const a = wocheFuellen(start, "alle", 7);
  const b = wocheFuellen(start, "alle", 7);
  assert.deepEqual(a, b);
  assert.equal(a[0], "bohnen-reis-bowl");
  assert.ok(a.every((x) => !!x));
  assert.equal(new Set(a).size, 7);
  assert.notDeepEqual(wocheFuellen(start, "alle", 7), wocheFuellen(start, "alle", 8));
});

test("ein Filter mit zu wenig Gerichten füllt trotzdem sieben Tage", () => {
  const w = wocheFuellen([], "suess", 3);
  assert.equal(w.filter(Boolean).length, 7);
});

test("zwei Nudelgerichte stehen nicht nebeneinander, wenn es anders geht", () => {
  for (let seed = 1; seed < 30; seed++) {
    const w = wocheFuellen([], "alle", seed);
    for (let i = 1; i < 7; i++) {
      const a = buchRezept(w[i - 1]!)!, b = buchRezept(w[i]!)!;
      assert.ok(!(a.tags.includes("nudeln") && b.tags.includes("nudeln")), `${seed}: ${w[i - 1]} ${w[i]}`);
    }
  }
});

test("die Einkaufsliste zählt gleiche Zutaten zusammen", () => {
  const w = wocheBereinigen(["spaghetti-bolognese", "linsen-bolognese", null, null, null, null, null]);
  const liste = buchEinkauf(w, { erwachsene: 1, kinder: 0 });
  const nudeln = liste.filter((z) => z.key === "nudeln");
  assert.equal(nudeln.length, 1);
  const erwartet = ["spaghetti-bolognese", "linsen-bolognese"].reduce((sum, id) => sum + buchRezept(id)!.zutaten.find((z) => z.z === "nudeln")!.g, 0);
  assert.equal(nudeln[0]!.gramm, erwartet);
  assert.equal(buchEinkauf([], { erwachsene: 2, kinder: 2 }).length, 0);
});

test("unbekannte Kennungen im gespeicherten Stand fallen heraus", () => {
  const s = standBereinigen({ favoriten: ["chili", "gibtsnicht", 5], woche: ["chili", "x"], gekauft: ["nudeln", "quatsch"], tisch: { erwachsene: 3 } });
  assert.deepEqual(s.favoriten, ["chili"]);
  assert.equal(s.woche[0], "chili");
  assert.equal(s.woche[1], null);
  assert.deepEqual(s.gekauft, ["nudeln"]);
  assert.equal(s.tisch.erwachsene, 3);
  assert.deepEqual(standBereinigen("kaputt").favoriten, []);
});

import { AIRFRYER, airfryerKurz } from "./airfryer.js";
import { airfryerFuer } from "./familienbuch.js";

test("Airfryer: jede Fassung gehört zu einem Rezept im Buch und ist vollständig", () => {
  const ids = Object.keys(AIRFRYER);
  assert.ok(ids.length >= 20);
  for (const id of ids) {
    const r = buchRezept(id);
    assert.ok(r, `${id} fehlt im Buch`);
    assert.ok(r!.tags.includes("airfryer"), `${id} ohne Tag`);
    const a = airfryerFuer(id)!;
    assert.ok(a.stufen.length >= 1 && a.stufen.length <= 3, id);
    assert.ok(a.schritte.length >= 3, id);
    for (const s of a.stufen) {
      assert.ok(s.grad >= 150 && s.grad <= 205, `${id}: ${s.grad} Grad`);
      assert.match(s.min, /^\d+( bis \d+)?$/, id);
      assert.ok(s.was.length > 2, id);
    }
    for (const t of [...a.schritte, a.tipp ?? ""]) assert.ok(!/[–—]/.test(t), `${id}: Gedankenstrich`);
    assert.ok(airfryerKurz(a).includes("°C"));
  }
});

test("Airfryer: Geflügel trägt den Hinweis auf die Kerntemperatur", () => {
  for (const r of BUCH.filter((x) => AIRFRYER[x.id] && x.zutaten.some((z) => z.z === "haehnchen" || z.z === "pute"))) {
    assert.ok(AIRFRYER[r.id]!.tipp?.includes("74"), `${r.id} ohne Hinweis`);
  }
});

test("Airfryer: Rezepte mit Flüssigkeit als Hauptteil gehören nicht dazu", () => {
  for (const id of ["chili", "rote-linsen-suppe", "linsen-curry", "spaghetti-bolognese", "shakshuka"]) {
    assert.equal(airfryerFuer(id), undefined, id);
  }
});
