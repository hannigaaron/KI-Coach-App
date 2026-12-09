import { test } from "node:test";
import assert from "node:assert/strict";
import { aenderungsSchluessel, essensplanAnpassen, essensplanBauen, essensplanMonat } from "./essensplan.js";
import { REZEPTE } from "./rezepte-daten.js";
import { mahlzeitFaktor, personFaktor, personenBereinigen, type Person } from "./haushalt.js";

const ZIEL = { kcal: 3000, proteinG: 175, fatG: 85, carbsG: 380 };
const START = "2026-11-02";
const kind: Person = { name: "Mia", stufe: "kind-klein" };
const frau: Person = { name: "Lena", stufe: "erw" };

test("der Faktor kommt aus dem Bedarf gegen dein Ziel, eigener Faktor schlägt die Stufe", () => {
  assert.equal(personFaktor(kind, 3000), 0.5);
  assert.equal(personFaktor(frau, 3000), 0.75);
  assert.equal(personFaktor({ ...frau, faktor: 1.2 }, 3000), 1.2);
  assert.equal(personFaktor({ name: "x", stufe: "kleinkind", faktor: 0.01 }, 3000), 0.2);
});

test("wer bei einer Mahlzeit nicht mitisst, zählt dort nicht", () => {
  const kita = { ...kind, arten: ["fruehstueck" as const, "abendessen" as const] };
  assert.equal(mahlzeitFaktor([kita, frau], "mittagessen", 3000), 1.75);
  assert.equal(mahlzeitFaktor([kita, frau], "abendessen", 3000), 2.25);
  assert.equal(mahlzeitFaktor([], "abendessen", 3000), 1);
});

test("Personen werden bereinigt: unbekannte Stufe, Länge, Obergrenze", () => {
  const p = personenBereinigen([{ name: "  Papa ", stufe: "gibtsnicht" }, 5, null, { name: "x".repeat(99), stufe: "kind", arten: ["abendessen"] }]);
  assert.equal(p.length, 2);
  assert.equal(p[0]!.stufe, "erw");
  assert.equal(p[0]!.name, "Papa");
  assert.equal(p[1]!.name.length, 30);
  assert.deepEqual(p[1]!.arten, ["abendessen"]);
  assert.equal(personenBereinigen(Array.from({ length: 20 }, () => ({ stufe: "kind" }))).length, 8);
  assert.deepEqual(personenBereinigen("kaputt"), []);
});

test("Mitesser ändern nur die Einkaufsmengen, nie deine Nährwerte", () => {
  const allein = essensplanBauen({ ziel: ZIEL, start: START });
  const familie = essensplanBauen({ ziel: ZIEL, start: START, personen: [kind, frau] });
  assert.deepEqual(familie.tage.map((t) => t.summe), allein.tage.map((t) => t.summe));
  const reis = (p: typeof allein) => p.einkauf.reduce((s, x) => s + x.gramm, 0);
  const verhaeltnis = reis(familie) / reis(allein);
  // Rund 1 + 0,5 + 0,75 auf den Rezepten, die Ergänzung bleibt deine allein.
  assert.ok(verhaeltnis > 2 && verhaeltnis < 2.25, String(verhaeltnis));
  assert.equal(familie.personen.length, 2);
});

test("Zeitgrenze und Mahlzeitenwahl wirken im Plan, Snacks bleiben von der Zeit unberührt", () => {
  const schnell = essensplanBauen({ ziel: ZIEL, start: START, maxMinuten: 20, arten: ["fruehstueck", "abendessen"] });
  for (const t of schnell.tage) {
    assert.deepEqual([...new Set(t.mahlzeiten.map((m) => m.art))].sort(), ["abendessen", "fruehstueck"]);
    for (const m of t.mahlzeiten) assert.ok(m.empfehlung.rezept.minuten <= 20, `${m.empfehlung.rezept.name} ${m.empfehlung.rezept.minuten}`);
  }
});

test("Monat nach Woche A und B: Woche 3 ist Woche 1, Woche 4 ist Woche 2", () => {
  const m = essensplanMonat({ ziel: ZIEL, start: START });
  const namen = (w: number) => m.tage.slice(w * 7, w * 7 + 7).map((t) => t.mahlzeiten.map((x) => x.empfehlung.rezept.id).join("+"));
  assert.deepEqual(namen(2), namen(0));
  assert.deepEqual(namen(3), namen(1));
  assert.notDeepEqual(namen(1), namen(0));
  assert.match(m.hinweise.join(" "), /Woche A und Woche B/);
});

test("Stressiger Tag: Gerichte bis 15 Minuten, Snacks und Aufgewärmtes bleiben, Nährwerte aus den Zutaten", () => {
  const plan = essensplanBauen({ ziel: ZIEL, start: START });
  const i = plan.tage.findIndex((t) => t.mahlzeiten.some((m) => m.art !== "snack" && m.empfehlung.rezept.minuten > 15 && m.vorkochen !== "vorgekocht"));
  assert.ok(i >= 0);
  const d = plan.tage[i]!.datum;
  const neu = essensplanAnpassen(plan, { [aenderungsSchluessel(d, "stress")]: { stress: true } });
  const tag = neu.tage[i]!;
  assert.equal(tag.stress, true);
  assert.ok(tag.mahlzeiten.some((m) => m.stressErsatz));
  for (const m of tag.mahlzeiten) if (m.stressErsatz) assert.ok(m.empfehlung.rezept.minuten <= 15, m.empfehlung.rezept.name);
  const ids = tag.mahlzeiten.map((m) => m.empfehlung.rezept.id);
  assert.equal(new Set(ids).size, ids.length, "kein Gericht doppelt am Tag");
  const sum = tag.mahlzeiten.flatMap((x) => x.empfehlung.posten).concat(tag.ergaenzung).reduce((s, p) => s + p.kcal, 0);
  assert.equal(tag.summe.kcal, Math.round(sum));
  // Ein selbst gewähltes Gericht bleibt.
  const m0 = plan.tage[i]!.mahlzeiten.find((m) => m.art !== "snack" && m.empfehlung.rezept.minuten > 15)!;
  const eigen = REZEPTE.find((r) => r.art === m0.empfehlung.rezept.art && r.minuten > 15 && r.id !== m0.empfehlung.rezept.id)!;
  const mit = essensplanAnpassen(plan, { [aenderungsSchluessel(d, "stress")]: { stress: true }, [aenderungsSchluessel(d, m0.art)]: { rezeptId: eigen.id } });
  assert.equal(mit.tage[i]!.mahlzeiten.find((m) => m.art === m0.art)!.empfehlung.rezept.id, eigen.id);
  // Die anderen Tage bleiben.
  // Der Tag danach darf mitwandern: ein Vorkochen Paar bleibt zusammen.
  assert.deepEqual(neu.tage.filter((_, k) => k !== i && k !== i + 1), plan.tage.filter((_, k) => k !== i && k !== i + 1));
});

test("Monat: 28 Tage, Einkauf zählt alles", () => {
  const m = essensplanMonat({ ziel: ZIEL, start: START });
  assert.equal(m.tage.length, 28);
  assert.equal(m.tage[27]!.datum, "2026-11-29");
  const einmal = essensplanBauen({ ziel: ZIEL, start: START });
  assert.ok(m.einkauf.reduce((s, x) => s + x.gramm, 0) > 3 * einmal.einkauf.reduce((s, x) => s + x.gramm, 0));
});

test("Tauschen und Portion ändern rechnet Tag und Einkauf neu, Nährwerte aus den Zutaten", () => {
  const plan = essensplanBauen({ ziel: ZIEL, start: START });
  const tag = plan.tage[2]!;
  const mittag = tag.mahlzeiten.find((x) => x.art === "mittagessen")!;
  const anderes = REZEPTE.find((r) => r.art === mittag.empfehlung.rezept.art && r.id !== mittag.empfehlung.rezept.id)!;
  const neu = essensplanAnpassen(plan, { [aenderungsSchluessel(tag.datum, "mittagessen")]: { rezeptId: anderes.id } });
  const m2 = neu.tage[2]!.mahlzeiten.find((x) => x.art === "mittagessen")!;
  assert.equal(m2.empfehlung.rezept.id, anderes.id);
  assert.equal(m2.geaendert, true);
  const sum = neu.tage[2]!.mahlzeiten.flatMap((x) => x.empfehlung.posten).concat(neu.tage[2]!.ergaenzung).reduce((s, p) => s + p.kcal, 0);
  assert.equal(neu.tage[2]!.summe.kcal, Math.round(sum));
  // Andere Tage bleiben unberührt.
  assert.deepEqual(neu.tage[0], plan.tage[0]);
  // Kleinere Portion: weniger kcal, auch im Einkauf.
  const klein = essensplanAnpassen(plan, { [aenderungsSchluessel(tag.datum, "mittagessen")]: { faktor: 0.7 } });
  assert.ok(klein.tage[2]!.mahlzeiten.find((x) => x.art === "mittagessen")!.empfehlung.summe.kcal < mittag.empfehlung.summe.kcal);
  // Ohne Änderungen ist es derselbe Plan.
  assert.equal(essensplanAnpassen(plan, {}), plan);
});

test("Tausch am Abend eines Vorkochen-Paars nimmt die Markierung bei beiden Tagen weg", () => {
  const plan = essensplanBauen({ ziel: ZIEL, start: START });
  const i = plan.tage.findIndex((t) => t.mahlzeiten.some((m) => m.vorkochen === "doppelt"));
  assert.ok(i >= 0);
  const anderes = REZEPTE.find((r) => r.art === "hauptmahlzeit" && r.id !== plan.tage[i]!.mahlzeiten.find((m) => m.art === "abendessen")!.empfehlung.rezept.id)!;
  const neu = essensplanAnpassen(plan, { [aenderungsSchluessel(plan.tage[i]!.datum, "abendessen")]: { rezeptId: anderes.id } });
  for (const k of [i, i + 1]) assert.equal(neu.tage[k]!.mahlzeiten.find((m) => m.art === "abendessen")!.vorkochen, undefined);
});

test("Ein gespeicherter Tausch fliegt raus, wenn das Gericht inzwischen gesperrt ist", () => {
  const plan = essensplanBauen({ ziel: ZIEL, start: START });
  const m = plan.tage[2]!.mahlzeiten.find((x) => x.art === "mittagessen")!;
  const mitSoja = REZEPTE.find((r) => r.art === m.empfehlung.rezept.art && r.zutaten.some((z) => z.z === "sojasauce"))!;
  assert.ok(mitSoja);
  const key = aenderungsSchluessel(plan.tage[2]!.datum, "mittagessen");
  const ohne = essensplanAnpassen(plan, { [key]: { rezeptId: mitSoja.id } }, { ernaehrung: { allergien: ["Soja"] } });
  assert.notEqual(ohne.tage[2]!.mahlzeiten.find((x) => x.art === "mittagessen")!.empfehlung.rezept.id, mitSoja.id);
  const mit = essensplanAnpassen(plan, { [key]: { rezeptId: mitSoja.id } }, { ernaehrung: {} });
  assert.equal(mit.tage[2]!.mahlzeiten.find((x) => x.art === "mittagessen")!.empfehlung.rezept.id, mitSoja.id);
});

test("Kleiner und Größer wirken auch an der Grenze der Empfehlung", () => {
  const plan = essensplanBauen({ ziel: { kcal: 1500, proteinG: 110, fatG: 50, carbsG: 170 }, start: START });
  const k = aenderungsSchluessel(plan.tage[0]!.datum, "mittagessen");
  const alt = plan.tage[0]!.mahlzeiten.find((x) => x.art === "mittagessen")!.empfehlung.summe.kcal;
  const klein = essensplanAnpassen(plan, { [k]: { faktor: 0.5 } }).tage[0]!.mahlzeiten.find((x) => x.art === "mittagessen")!.empfehlung.summe.kcal;
  assert.ok(klein < alt * 0.65, `${klein} gegen ${alt}`);
});

test("Vorrat Reis macht aus Eiern keinen Vorrat, ganze Wörter zählen", () => {
  const plan = essensplanBauen({ ziel: ZIEL, start: START, vorrat: ["Reis"] });
  const ei = plan.einkauf.find((x) => x.key === ("ei" as never));
  if (ei) assert.equal(ei.imVorrat, false);
  const reis = plan.einkauf.find((x) => x.name.toLowerCase().startsWith("reis"));
  if (reis) assert.equal(reis.imVorrat, true);
});

test("Eine ganze stressige Woche ist nicht jeden Tag dasselbe Mittagessen", () => {
  const plan = essensplanBauen({ ziel: ZIEL, start: START });
  const a: Record<string, { stress: boolean }> = {};
  for (const t of plan.tage) a[aenderungsSchluessel(t.datum, "stress")] = { stress: true };
  const neu = essensplanAnpassen(plan, a);
  const mittag = neu.tage.map((t) => t.mahlzeiten.find((m) => m.art === "mittagessen")?.empfehlung.rezept.id);
  assert.ok(new Set(mittag).size >= 3, mittag.join(","));
});

test("Stress bei einem Vorkochen Paar: beide Abende bleiben ein Paar mit demselben schnellen Gericht", () => {
  const plan = essensplanBauen({ ziel: ZIEL, start: START });
  const i = plan.tage.findIndex((t) => t.mahlzeiten.some((m) => m.vorkochen === "doppelt" && m.empfehlung.rezept.minuten > 15));
  if (i < 0) return;
  const neu = essensplanAnpassen(plan, { [aenderungsSchluessel(plan.tage[i]!.datum, "stress")]: { stress: true } });
  const heute = neu.tage[i]!.mahlzeiten.find((m) => m.art === "abendessen")!;
  const morgen = neu.tage[i + 1]!.mahlzeiten.find((m) => m.art === "abendessen")!;
  assert.equal(heute.empfehlung.rezept.id, morgen.empfehlung.rezept.id);
  assert.equal(heute.vorkochen, "doppelt");
  assert.equal(morgen.vorkochen, "vorgekocht");
});

test("Anpassen verändert den übergebenen Plan nicht", () => {
  const plan = essensplanBauen({ ziel: ZIEL, start: START });
  const vorher = JSON.stringify(plan);
  essensplanAnpassen(plan, { [aenderungsSchluessel(plan.tage[0]!.datum, "stress")]: { stress: true } });
  assert.equal(JSON.stringify(plan), vorher);
});
