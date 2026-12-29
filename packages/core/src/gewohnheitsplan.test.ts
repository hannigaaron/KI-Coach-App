import { test } from "node:test";
import assert from "node:assert/strict";
import {
  antwortVarianten, antwortenZuTagen, aufTageVerteilen, essplanAenderungAus, essplanBereinigen, isstNichts, mahlzeitSumme, mengeAendern,
  freieMahlzeiten, planEinkauf, planHinweise, planMahlzeitSetzen, planSchnitt, planVorschlaege, schonBeantwortet, plantageText, vorschlaegeAnwenden, willEigenenPlan, type EssplanMahlzeit,
} from "./gewohnheitsplan.js";

const p = (name: string, quantity: string, kcal: number, proteinG: number, fatG = 0, carbsG = 0) => ({ name, quantity, kcal, proteinG, fatG, carbsG });
const alle = [1, 2, 3, 4, 5, 6, 0];
const lies = (t: string) => aufTageVerteilen(antwortVarianten(t)).map((v) => `${v.tage.join("")} ${v.text}`);

test("Häufigkeit und Wochentage im Satz verteilen die Woche", () => {
  assert.deepEqual(lies("Unter der Woche Skyr mit Beeren und am Wochenende Croissant mit Nutella"), ["12345 Skyr mit Beeren", "60 Croissant mit Nutella"]);
  assert.deepEqual(lies("freitags Pizza, sonst Brot mit Käse"), ["5 Pizza", "123460 Brot mit Käse"]);
  assert.deepEqual(lies("montags bis freitags Brot mit Wurst"), ["12345 Brot mit Wurst"]);
  assert.deepEqual(lies("Unter der Woche Müsli, freitags Croissant"), ["1234 Müsli", "5 Croissant"]);
  assert.deepEqual(lies("Müsli oder so"), ["1234560 Müsli"]);
  const selten = lies("Meistens Haferflocken, manchmal zwei Brötchen mit Käse");
  assert.equal(selten.length, 2);
  assert.ok(selten[0]!.split(" ")[0]!.length > selten[1]!.split(" ")[0]!.length);
});

test("nach dem Oder gelten dieselben Tage", () => {
  assert.deepEqual(lies("Am Wochenende Rührei oder Pfannkuchen, sonst Müsli"), ["6 Rührei", "0 Pfannkuchen", "12345 Müsli"]);
});

test("nichts essen ist eine Antwort und kein Essen", () => {
  for (const t of ["nichts", "Ich esse morgens eigentlich nichts", "Ich frühstücke nicht", "lasse ich weg, gar nichts", "Ich habe keinen Hunger", "", "frühstücke ich nicht, erst"]) assert.equal(isstNichts(t), true, t);
  for (const t of ["Müsli", "keinen Kaffee, nur Tee", "Reis", "nicht viel, ein Apfel"]) assert.equal(isstNichts(t), false, t);
  assert.deepEqual(antwortVarianten("Ich esse morgens eigentlich nichts"), []);
  assert.deepEqual(antwortenZuTagen({ fruehstueck: "samstags nichts, sonst Müsli" }), [{ art: "fruehstueck", text: "Müsli", tage: [1, 2, 3, 4, 5, 0] }]);
});

test("das Wochenende geht vor und kennt mehrere Mahlzeiten", () => {
  const w = antwortenZuTagen({
    fruehstueck: "Haferflocken mit Milch", mittagessen: "nichts", abendessen: "Brot mit Käse", snack: "abends Chips",
    wochenende: "Samstags Brunch mit Rührei und Brötchen, abends Pizza",
  });
  assert.deepEqual(w.map((x) => [x.art, x.text, x.tage.join("")]), [
    ["fruehstueck", "Haferflocken mit Milch", "123450"], ["fruehstueck", "Rührei und Brötchen", "6"],
    ["abendessen", "Brot mit Käse", "123450"], ["abendessen", "Pizza", "6"], ["snack", "Chips", "1234560"],
  ]);
  assert.equal(antwortenZuTagen({ fruehstueck: "Müsli", wochenende: "Nichts, alles gleich" }).length, 1);
  const frei = antwortenZuTagen({ fruehstueck: "Müsli", mittagessen: "Reis", wochenende: "Am Wochenende frühstücke ich nichts, dafür mittags Döner" });
  assert.deepEqual(frei.map((x) => `${x.art} ${x.text} ${x.tage.join("")}`), ["fruehstueck Müsli 12345", "mittagessen Reis 12345", "mittagessen Döner 60"]);
});

test("wer alles auf einmal erzählt, wird nicht noch einmal gefragt", () => {
  const t = "Morgens Müsli mit Joghurt, mittags Reis mit Hähnchen und abends Brot mit Käse";
  assert.deepEqual(schonBeantwortet("fruehstueck", t).sort(), ["abendessen", "mittagessen"]);
  assert.deepEqual(antwortenZuTagen({ fruehstueck: t }).map((x) => `${x.art} ${x.text}`), ["fruehstueck Müsli mit Joghurt", "mittagessen Reis mit Hähnchen", "abendessen Brot mit Käse"]);
  assert.deepEqual(schonBeantwortet("fruehstueck", "Meistens Müsli, manchmal Brot"), []);
});

const plan = (): EssplanMahlzeit[] => essplanBereinigen([
  { id: "f", art: "fruehstueck", tage: alle, posten: [p("Haferflocken", "60 g", 223, 8, 4, 36), p("Milch 1,5 %", "200 ml", 94, 7, 3, 10)] },
  { id: "m", art: "mittagessen", tage: alle, posten: [p("Nudeln, gekocht", "250 g", 395, 14, 2, 78), p("Tomatensoße", "150 g", 75, 2, 3, 9)] },
  { id: "a", art: "abendessen", tage: alle, posten: [p("Vollkornbrot", "90 g", 198, 7, 2, 37), p("Gouda", "50 g", 178, 12, 14, 0)] },
  { id: "s", art: "snack", tage: alle, posten: [p("Chips", "150 g", 800, 9, 50, 78), p("Cola", "500 ml", 210, 0, 0, 53)] },
]);

test("die Vorschläge bringen den Plan an das Ziel und lassen das Essen stehen", () => {
  const ziel = { kcal: 2200, proteinG: 140 };
  const vorher = planSchnitt(plan());
  const v = planVorschlaege(plan(), ziel);
  const nach = vorschlaegeAnwenden(plan(), v);
  const s = planSchnitt(nach);
  assert.ok(vorher.proteinG < 70, String(vorher.proteinG));
  assert.ok(s.proteinG >= 126, `${s.proteinG} g`);
  assert.ok(Math.abs(s.kcal - ziel.kcal) <= ziel.kcal * 0.08, `${s.kcal} kcal`);
  assert.ok(v.some((x) => /Cola gegen Zero/.test(x.titel)));
  assert.ok(v.some((x) => /Chips statt 150 g/.test(x.titel)));
  // Alles ausser der Cola liegt noch auf dem Teller.
  for (const n of ["Haferflocken", "Nudeln, gekocht", "Vollkornbrot", "Gouda", "Chips"]) assert.ok(nach.some((m) => m.posten.some((q) => q.name === n)), n);
  // Jeder Vorschlag lässt sich einzeln weglassen.
  for (const x of v) assert.ok(planSchnitt(vorschlaegeAnwenden(plan(), v.filter((y) => y !== x))).kcal > 0);
});

test("die Vorschläge achten auf Unverträglichkeit, Ernährungsform und Ausschlüsse", () => {
  const namen = (e: Parameters<typeof planVorschlaege>[2]) => planVorschlaege(plan(), { kcal: 2200, proteinG: 140 }, e).flatMap((v) => v.schritte.flatMap((s) => (s.typ === "dazu" ? [s.posten.name] : []))).join(", ");
  assert.doesNotMatch(namen({ form: "vegan" }), /Skyr|Quark|Hähnchen|Ei\b|Hüttenkäse|Pudding|Thunfisch|Schinken/);
  assert.doesNotMatch(namen({ unvertraeglichkeiten: ["Laktose"] }), /Skyr|Hüttenkäse(?!.*laktosefrei)/);
  assert.match(namen({}), /Skyr/);
});

test("ein Plan, der passt, bekommt keine Vorschläge", () => {
  const gut = essplanBereinigen([
    { art: "fruehstueck", tage: alle, posten: [p("Skyr", "350 g", 220, 38, 1, 14), p("Haferflocken", "80 g", 298, 11, 6, 47), p("Beeren", "100 g", 45, 1, 0, 8), p("Walnüsse", "20 g", 131, 3, 13, 1)] },
    { art: "mittagessen", tage: alle, posten: [p("Hähnchenbrust", "180 g", 290, 55, 6, 0), p("Reis, gekocht", "200 g", 260, 5, 1, 56), p("Brokkoli", "200 g", 68, 6, 1, 8)] },
    { art: "abendessen", tage: alle, posten: [p("Lachs", "180 g", 370, 38, 24, 0), p("Kartoffeln", "350 g", 270, 7, 0, 56), p("Salat", "100 g", 15, 1, 0, 2)] },
  ]);
  const s = planSchnitt(gut);
  assert.deepEqual(planVorschlaege(gut, { kcal: s.kcal, proteinG: 150 }), []);
});

test("Mengen: Stücke bleiben ganz, ohne Zahl ändert sich nichts", () => {
  assert.equal(mengeAendern(p("Brötchen", "110 g", 300, 9), 0.65)!.quantity, "55 g");
  assert.equal(mengeAendern(p("Reis", "200 g", 260, 5), 1.3)!.quantity, "260 g");
  assert.equal(mengeAendern(p("Suppe", "ein Teller", 260, 5), 1.3), null);
});

test("beschädigte Pläne werden sauber, je Tag und Mahlzeit gibt es eine", () => {
  assert.deepEqual(essplanBereinigen(null), []);
  assert.deepEqual(essplanBereinigen([{ art: "brunch" }, null, { art: "snack", tage: [1], posten: [] }]), []);
  const b = essplanBereinigen([{ id: "x", art: "snack", tage: [1, 2, 9], posten: [p("Milch", "100 ml", 50, 3), p("Milch", "200 ml", 100, 6)] }, { id: "x", art: "snack", tage: [2, 3], posten: [p("Apfel", "1 Stück", 80, 0)] }]);
  assert.deepEqual(b.map((m) => [m.id, m.tage]), [["x", [1, 2]], ["xx", [3]]]);
  assert.equal(b[0]!.posten[0]!.quantity, "300 ml");
  assert.equal(mahlzeitSumme(b[0]!).kcal, 150);
});

test("eine Mahlzeit an einem Tag ändern lässt die anderen Tage stehen", () => {
  const neu = planMahlzeitSetzen(plan(), "abendessen", [5], { id: "neu", posten: [p("Pizza", "1 Stück", 900, 35)] });
  assert.deepEqual(neu.filter((m) => m.art === "abendessen").map((m) => [m.posten[0]!.name, m.tage]).sort(), [["Pizza", [5]], ["Vollkornbrot", [1, 2, 3, 4, 6, 0]]]);
  assert.equal(planMahlzeitSetzen(plan(), "snack", alle, null).some((m) => m.art === "snack"), false);
});

test("der Einkauf zählt die Woche zusammen", () => {
  const e = new Map(planEinkauf(plan()).map((x) => [x.name, x.menge]));
  assert.equal(e.get("Haferflocken"), "420 g");
  assert.equal(e.get("Cola"), "3,5 l");
});

test("Tage als Text", () => {
  assert.equal(plantageText(alle), "Jeden Tag");
  assert.equal(plantageText([1, 2, 3, 4, 5]), "Mo bis Fr");
  assert.equal(plantageText([6, 0]), "Sa und So");
  assert.equal(plantageText([1, 3, 5]), "Mo, Mi und Fr");
  assert.equal(plantageText([2]), "Di");
});

test("Sätze im Chat, die den eigenen Plan meinen", () => {
  for (const s of ["Ich will meinen eigenen Wochenplan fürs Essen zusammenstellen", "Mach mir einen Essensplan aus dem was ich normalerweise esse", "Kannst du mich für einen Essensplan interviewen"]) assert.equal(willEigenenPlan(s), true, s);
  for (const s of ["Erstell mir einen Trainingsplan", "Was steht im Wochenplan?", "mach mir einen essensplan aus meinem kühlschrank", "Mach mir einen eigenen Trainingsplan für die Woche"]) assert.equal(willEigenenPlan(s), false, s);
  assert.deepEqual(essplanAenderungAus("Ändere in meinem Wochenplan das Frühstück auf Skyr mit Beeren"), { art: "fruehstueck", tage: null, text: "Skyr mit Beeren", weg: false });
  assert.deepEqual(essplanAenderungAus("Im Wochenplan soll es freitags abends Pizza geben"), { art: "abendessen", tage: [5], text: "Pizza", weg: false });
  assert.deepEqual(essplanAenderungAus("Streich im Essensplan den Snack am Montag"), { art: "snack", tage: [1], text: "", weg: true });
  assert.equal(essplanAenderungAus("Was gibt es laut Essensplan zum Frühstück?"), null);
});

/* Die Regeln aus den Unterlagen von Coach Aaron, jede einzeln. */
const viel = { kcal: 2600, proteinG: 150 };
const eins = (art: EssplanMahlzeit["art"], ...posten: ReturnType<typeof p>[]) => essplanBereinigen([{ id: "x", art, tage: alle, posten }]);

test("Aaron: rund 30 g Protein in jede der drei Mahlzeiten, gleich verteilt", () => {
  const v = planVorschlaege(plan(), { kcal: 2600, proteinG: 90 });
  for (const id of ["f", "m", "a"]) assert.ok(v.some((x) => x.id === `${id}-eiweiss`), id);
  for (const m of vorschlaegeAnwenden(plan(), v)) if (m.art !== "snack") assert.ok(mahlzeitSumme(m).proteinG >= 25, `${m.art} ${mahlzeitSumme(m).proteinG}`);
});

test("Aaron: Gemüse oder Obst in jede Mahlzeit, süßes Frühstück bekommt Beeren", () => {
  assert.ok(planVorschlaege(eins("fruehstueck", p("Haferflocken", "60 g", 223, 8), p("Skyr", "300 g", 189, 33)), viel).some((x) => /Beeren/.test(x.titel)));
  assert.ok(!planVorschlaege(eins("fruehstueck", p("Haferflocken", "60 g", 223, 8), p("Skyr", "300 g", 189, 33), p("Banane", "120 g", 107, 1)), viel).some((x) => /gemuese/.test(x.id)));
  assert.ok(planVorschlaege(eins("abendessen", p("Vollkornbrot", "90 g", 189, 6), p("Käse", "50 g", 190, 11)), viel).some((x) => /Paprika/.test(x.titel)));
});

test("Aaron: mittags weniger Kohlenhydrate, abends sind sie erwünscht", () => {
  const w = essplanBereinigen([
    { id: "m", art: "mittagessen", tage: alle, posten: [p("Hähnchenbrust", "200 g", 330, 60, 7, 0), p("Reis, gekocht", "300 g", 390, 8, 1, 84), p("Brokkoli", "150 g", 51, 4, 1, 7)] },
    { id: "a", art: "abendessen", tage: alle, posten: [p("Lachs", "180 g", 370, 38, 24, 0), p("Salat", "100 g", 15, 1, 0, 2)] },
  ]);
  const v = planVorschlaege(w, { kcal: 1700, proteinG: 110 });
  assert.match(v.find((x) => x.id === "m-menge")!.titel, /^210 g Reis statt 300 g/);
  assert.match(v.find((x) => x.id === "a-beilage")!.titel, /Kartoffeln dazu/);
});

test("Aaron: Nudeln höchstens zweimal die Woche, die ersten zwei Tage bleiben", () => {
  const w = eins("abendessen", p("Nudeln, gekocht", "250 g", 390, 13, 2, 76), p("Bolognesesoße", "250 g", 320, 25, 18, 14));
  const v = planVorschlaege(w, { kcal: 750, proteinG: 40 });
  assert.deepEqual(v.find((x) => x.id === "x-nudeln")!.tage, [3, 4, 5, 6, 0]);
  const nach = vorschlaegeAnwenden(w, v);
  assert.deepEqual(nach.map((m) => [m.posten[0]!.name, m.tage]), [["Nudeln, gekocht", [1, 2]], ["Reis, gekocht", [3, 4, 5, 6, 0]]]);
  assert.equal(new Set(nach.map((m) => m.id)).size, 2);
});

test("Aaron: Vollkorn statt Weißmehl, Käse light, wenn die Kalorien es brauchen", () => {
  const w = eins("abendessen", p("Brötchen", "110 g", 300, 9, 2, 60), p("Gouda", "75 g", 284, 17, 24, 0), p("Gurke", "150 g", 22, 1));
  const v = planVorschlaege(w, { kcal: 500, proteinG: 40 });
  assert.ok(v.some((x) => /Vollkornbrot statt Brötchen/.test(x.titel)));
  assert.ok(v.some((x) => /Gouda als Light/.test(x.titel) && x.delta.kcal < 0));
  assert.ok(!planVorschlaege(w, { kcal: 3000, proteinG: 40 }).some((x) => /Light/.test(x.titel)));
});

test("Aaron: 20 Prozent sind frei und bekommen keinen Rat", () => {
  const w = essplanBereinigen([
    { id: "f", art: "fruehstueck", tage: alle, posten: [p("Skyr", "300 g", 189, 33)] },
    { id: "m", art: "mittagessen", tage: alle, posten: [p("Hähnchenbrust", "200 g", 330, 60), p("Brokkoli", "200 g", 68, 6)] },
    { id: "a", art: "abendessen", tage: [1, 2, 3, 4, 6, 0], posten: [p("Kartoffeln", "300 g", 231, 6, 0, 51), p("Lachs", "150 g", 312, 30)] },
    { id: "p", art: "abendessen", tage: [5], posten: [p("Pizza Margherita", "350 g", 880, 35, 32, 110)] },
  ]);
  assert.equal(freieMahlzeiten(w).frei.has("p"), true);
  assert.equal(planVorschlaege(w, { kcal: 1500, proteinG: 170 }).some((x) => x.mahlzeitId === "p"), false);
  assert.match(planHinweise(w)[0]!, /freien 20 %/);
  const jeden = eins("mittagessen", p("Döner", "350 g", 750, 38, 34, 70));
  assert.match(planHinweise(jeden)[0]!, /^7 von 7 Mahlzeiten sind Fast Food oder Süßes\. In deine freien 20 % passt eine/);
});

test("Aaron: fehlt eine der drei Mahlzeiten, steht das da, ohne sie einzuplanen", () => {
  const w = plan().filter((m) => m.art !== "fruehstueck");
  assert.ok(planHinweise(w).some((x) => /Dir fehlt das Frühstück/.test(x)));
  assert.equal(planVorschlaege(w, viel).some((x) => /fruehstueck/.test(x.mahlzeitId)), false);
});

test("dieselbe Mahlzeit unter der Woche und am Wochenende ist eine Variante", () => {
  const w = antwortenZuTagen({ abendessen: "freitags Pizza, sonst Brot mit Käse", wochenende: "abends Pizza" });
  assert.deepEqual(w.map((x) => `${x.text} ${x.tage.join("")}`), ["Brot mit Käse 1234", "Pizza 560"]);
});
