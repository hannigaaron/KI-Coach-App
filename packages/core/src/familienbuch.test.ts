import { test } from "node:test";
import assert from "node:assert/strict";
import { BUCH, FAMILIEN_FILTER, KIND_FAKTOR, buchEinkauf, buchFiltern, buchRezept, buchZutaten, portionenFaktor, standBereinigen, tischBereinigen, wocheFuellen, wocheBereinigen } from "./familienbuch.js";

test("das Buch trägt Hauptgerichte, Frühstücke und Snacks, und jede Kennung gibt es nur einmal", () => {
  assert.ok(BUCH.length >= 30, String(BUCH.length));
  assert.ok(["hauptmahlzeit", "fruehstueck", "snack"].every((a) => BUCH.some((r) => r.art === a)));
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
  // Ältere Stände trugen nur das Abendessen.
  assert.equal(s.plan.abend[0], "chili");
  assert.equal(s.plan.abend[1], null);
  assert.deepEqual(s.plan.mittag, Array(7).fill(null));
  assert.deepEqual(s.gekauft, ["nudeln"]);
  assert.equal(s.tisch.erwachsene, 3);
  assert.deepEqual(standBereinigen("kaputt").favoriten, []);
});

import { AIRFRYER, airfryerKurz } from "./airfryer.js";
import { ersatzVorschlag, SLOTS, planFuellen, planLeer, slotPasst, slotsBereinigen, AUSSCHLUESSE, GANG, GANG_FOLGE, PROTEIN_VIEL_G, buchWerte, wahlPasst } from "./familienbuch.js";
import { ZUTATEN } from "./rezepte-daten.js";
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

test("Werte: Kalorien und Protein einer Portion stimmen mit den Zutaten überein", () => {
  const r = buchRezept("spaghetti-bolognese")!;
  const w = buchWerte(r);
  const soll = r.zutaten.reduce((a, { z, g }) => a + (ZUTATEN[z].per100.proteinG * g) / 100, 0);
  assert.equal(w.proteinG, Math.round(soll));
  assert.ok(w.kcal > 300 && w.kcal < 1000);
});

test("Viel Protein: der Filter trifft nur Gerichte ab der Grenze und nicht alle", () => {
  const viel = buchFiltern("protein");
  assert.ok(viel.length >= 15 && viel.length < BUCH.length);
  for (const r of viel) assert.ok(buchWerte(r).proteinG >= PROTEIN_VIEL_G, r.id);
  for (const r of BUCH.filter((x) => !viel.includes(x))) assert.ok(buchWerte(r).proteinG < PROTEIN_VIEL_G, r.id);
});

test("Einkauf: jede Zutat hat einen Gang, die Liste folgt dem Weg durch den Laden", () => {
  for (const k of Object.keys(ZUTATEN)) assert.ok(GANG_FOLGE.includes(GANG[k as keyof typeof GANG]), k);
  const woche = wocheFuellen(Array(7).fill(null), "alle", 3);
  const zeilen = buchEinkauf(woche, { erwachsene: 2, kinder: 0 });
  const idx = zeilen.map((z) => GANG_FOLGE.indexOf(z.gang));
  assert.deepEqual(idx, [...idx].sort((a, b) => a - b));
  assert.ok(new Set(idx).size >= 3);
});

test("Wünsche: Ausschlüsse sperren, was sie sollen", () => {
  const frei = { ausschluss: [], maxMinuten: null };
  assert.ok(BUCH.every((r) => wahlPasst(r, frei)));
  for (const r of BUCH.filter((x) => wahlPasst(x, { ausschluss: ["vegan"], maxMinuten: null }))) {
    assert.ok(!r.zutaten.some((z) => ["haehnchen", "pute", "rinderhack", "lachs", "ei", "milch", "feta", "mozzarella", "skyr"].includes(z.z)), r.id);
  }
  assert.ok(!wahlPasst(buchRezept("lachs-reis-bowl")!, { ausschluss: ["fischfrei"], maxMinuten: null }));
  assert.ok(!wahlPasst(buchRezept("garnelen-nudeln")!, { ausschluss: ["fischfrei"], maxMinuten: null }));
  assert.ok(!wahlPasst(buchRezept("spaghetti-bolognese")!, { ausschluss: ["glutenfrei"], maxMinuten: null }));
  assert.ok(!wahlPasst(buchRezept("tofu-pfanne")!, { ausschluss: ["sojafrei"], maxMinuten: null }));
  assert.ok(!wahlPasst(buchRezept("chili")!, { ausschluss: [], maxMinuten: 20 }));
  assert.ok(AUSSCHLUESSE.length >= 6);
});

test("Wünsche: die Woche hält sich daran, auch wenn wenig übrig bleibt", () => {
  for (const ids of [["vegan"], ["vegetarisch", "laktosefrei"], ["glutenfrei", "nussfrei"], ["vegan", "glutenfrei", "sojafrei"]]) {
    for (const maxMinuten of [null, 20, 30]) {
      const wahl = { ausschluss: ids, maxMinuten };
      const erlaubt = BUCH.filter((r) => r.art === "hauptmahlzeit" && wahlPasst(r, wahl));
      const w = wocheFuellen(Array(7).fill(null), "alle", 5, wahl);
      if (!erlaubt.length) { assert.ok(w.every((x) => x === null)); continue; }
      assert.ok(w.every((x) => x && erlaubt.some((r) => r.id === x)), `${ids} ${maxMinuten}`);
      for (let i = 1; i < 7; i++) if (erlaubt.length > 1) assert.notEqual(w[i], w[i - 1], `${ids} ${maxMinuten} Tag ${i}`);
    }
  }
});

test("Stand: neue Felder haben Vorgaben und werden bereinigt", () => {
  const leer = standBereinigen(null);
  assert.deepEqual([leer.ausschluss, leer.maxMinuten, leer.gestartet], [[], null, false]);
  const s = standBereinigen({ ausschluss: ["vegan", "quatsch"], maxMinuten: 25, gestartet: "ja" });
  assert.deepEqual([s.ausschluss, s.maxMinuten, s.gestartet], [["vegan"], null, false]);
  assert.equal(standBereinigen({ maxMinuten: 30, gestartet: true }).maxMinuten, 30);
});

test("Plan: alle Mahlzeiten der Woche sind gefüllt, passend zur Art und ohne dasselbe Gericht am selben Tag", () => {
  const p = planFuellen(planLeer(), [...SLOTS], "alle", 4);
  for (const slot of SLOTS) {
    assert.equal(p[slot].length, 7);
    for (const id of p[slot]) assert.ok(id && slotPasst(buchRezept(id)!, slot), `${slot} ${id}`);
  }
  for (let i = 0; i < 7; i++) assert.equal(new Set(SLOTS.map((s) => p[s][i])).size, SLOTS.length, `Tag ${i}`);
  // Über die Woche kommt jedes Gericht höchstens einmal je Mahlzeit vor, solange die Auswahl reicht.
  for (const slot of SLOTS) assert.equal(new Set(p[slot]).size, 7, slot);
});

test("Plan: nur gewählte Mahlzeiten werden gefüllt, gesetzte Plätze bleiben", () => {
  const start = planLeer();
  start.mittag[2] = "chili";
  const p = planFuellen(start, ["mittag"], "alle", 9);
  assert.equal(p.mittag[2], "chili");
  assert.ok(p.mittag.every(Boolean));
  assert.ok(p.fruehstueck.every((x) => x === null) && p.abend.every((x) => x === null));
});

test("Plan: Wünsche gelten für jede Mahlzeit, auch fürs Frühstück", () => {
  const wahl = { ausschluss: ["vegan"], maxMinuten: null };
  const p = planFuellen(planLeer(), [...SLOTS], "alle", 2, wahl);
  for (const slot of SLOTS) for (const id of p[slot]) if (id) assert.ok(wahlPasst(buchRezept(id)!, wahl), `${slot} ${id}`);
});

test("Plan: der Einkauf zählt alle Mahlzeiten, und Mahlzeiten ohne Angabe heissen alle drei", () => {
  const p = planLeer();
  p.fruehstueck[0] = "protein-pancakes"; p.abend[0] = "chili";
  const nur = buchEinkauf(p.abend, { erwachsene: 1, kinder: 0 }).length;
  const alle = buchEinkauf(p, { erwachsene: 1, kinder: 0 }).length;
  assert.ok(alle > nur);
  assert.deepEqual(slotsBereinigen(undefined), SLOTS);
  assert.deepEqual(slotsBereinigen(["abend", "quatsch"]), ["abend"]);
});

test("Buch: Snacks sind drin und liegen als Mahlzeit zwischen Mittag und Abend", () => {
  const sn = buchFiltern("snack");
  assert.ok(sn.length >= 10 && sn.every((r) => r.art === "snack"));
  assert.deepEqual(SLOTS, ["fruehstueck", "mittag", "snack", "abend"]);
  const p = planFuellen(planLeer(), ["snack"], "alle", 6);
  assert.ok(p.snack.every((id) => id && slotPasst(buchRezept(id)!, "snack")));
  assert.ok(p.abend.every((x) => x === null));
});

test("Buch: jedes Frühstück ist drin und trägt den Filter Frühstück", () => {
  const f = buchFiltern("fruehstueck");
  assert.ok(f.length >= 15 && f.every((r) => r.art === "fruehstueck"));
});

test("Ersatz: ein anderes Gericht für denselben Platz, passend zur Mahlzeit, nie das aktuelle und nie doppelt am Tag", () => {
  const p = planFuellen(planLeer(), [...SLOTS], "alle", 8);
  for (const slot of SLOTS) {
    for (let tag = 0; tag < 7; tag++) {
      for (const seed of [1, 2, 3]) {
        const id = ersatzVorschlag(p, slot, tag, undefined, seed)!;
        assert.ok(id && slotPasst(buchRezept(id)!, slot), `${slot} ${tag}`);
        assert.notEqual(id, p[slot][tag]);
        for (const anderer of SLOTS.filter((x) => x !== slot)) assert.notEqual(id, p[anderer][tag]);
      }
    }
  }
});

test("Ersatz: ein leerer Platz bekommt einen Vorschlag, Wünsche gelten, ohne Treffer kommt null", () => {
  assert.ok(ersatzVorschlag(planLeer(), "snack", 0, undefined, 4));
  const vegan = { ausschluss: ["vegan"], maxMinuten: null };
  for (const seed of [1, 2, 3, 4, 5]) {
    const id = ersatzVorschlag(planLeer(), "abend", 2, vegan, seed);
    if (id) assert.ok(wahlPasst(buchRezept(id)!, vegan), id);
  }
  assert.equal(ersatzVorschlag(planLeer(), "snack", 0, { ausschluss: ["vegan", "glutenfrei", "sojafrei", "nussfrei"], maxMinuten: 0 }, 1), null);
});

import { portionFuerZiel } from "./familienbuch.js";

test("Portion nach Ziel: 3088 kcal gegen 1619 gibt Faktor 1,9, begrenzt, auf 0,05 gerundet", () => {
  assert.equal(portionFuerZiel(1619, 3088), 1.9);
  assert.equal(portionFuerZiel(1600, 1600), 1);
  assert.equal(portionFuerZiel(1000, 9000), 3);
  assert.equal(portionFuerZiel(3000, 500), 0.5);
  assert.equal(portionFuerZiel(0, 3000), null);
  assert.equal(portionFuerZiel(1600, 0), null);
});

test("Tisch: die Portion skaliert nur die Erwachsenen, Kinder bleiben bei 0,6", () => {
  assert.equal(portionenFaktor({ erwachsene: 1, kinder: 0 }), 1);
  assert.equal(portionenFaktor({ erwachsene: 1, kinder: 0, portion: 1.9 }), 1.9);
  assert.equal(portionenFaktor({ erwachsene: 2, kinder: 1, portion: 1.5 }), 3.6);
  assert.deepEqual(tischBereinigen({ erwachsene: 1, kinder: 0, portion: 9 }), { erwachsene: 1, kinder: 0, portion: 3 });
  assert.deepEqual(tischBereinigen({ erwachsene: 1, kinder: 0, portion: "x" }), { erwachsene: 1, kinder: 0 });
});
