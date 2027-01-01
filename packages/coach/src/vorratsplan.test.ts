import { test } from "node:test";
import assert from "node:assert/strict";
import { PASST_FRAGE, belegteZutaten, fremdeZutaten, genannterVorrat, gleichesLebensmittel, vorratAntwort, vorratsplanAuftrag, vorratsplanBauen, vorratsplanText } from "./vorratsplan.js";

/** Der Satz aus dem Betrieb, gesprochen und ohne Kommas. */
const SATZ = "Das hab ich noch in meinem Kühlschrank sag mir mal bitte kurz was ich daraus noch essen könnte für die nächsten zwei Tage also von Frühstück bis Abendessen durchgeplant ich hab zusätzlich noch Haferflocken Proteinpulver Hafermilch Reis Kartoffeln und Süßkartoffeln stell mir mal bitte was mit meinen Werten zusammen danke";
const ziel = { kcal: 2800, proteinG: 150, fatG: 85, carbsG: 350 };
const bau = (vorrat: string[], tage = 2) => vorratsplanBauen({ vorrat, zielFuer: () => ziel, start: "2027-01-02", tage });

test("der diktierte Satz ist ein Auftrag für zwei ganze Tage und nennt sechs Lebensmittel", () => {
  assert.deepEqual(vorratsplanAuftrag(SATZ, true), { tage: 2, heute: false });
  assert.deepEqual(genannterVorrat(SATZ).da, ["Haferflocken", "Proteinpulver", "Hafermilch", "Reis", "Kartoffeln", "Süßkartoffeln"]);
});

test("im Plan steht nichts, das nicht genannt ist", () => {
  const listen = [
    ["Skyr", "Eier", "Käse", "Zucchini", "Haferflocken", "Proteinpulver", "Hafermilch", "Reis", "Kartoffeln"],
    ["Eier", "Reis"], ["Magerquark", "Kartoffeln", "Gurke"], ["Hähnchenbrust", "Brokkoli", "Nudeln", "Milch", "Haferflocken"], ["Tofu", "Paprika", "Reis", "Banane"],
  ];
  for (const vorrat of listen) {
    const p = bau(vorrat, 3);
    const posten = p.tage.flatMap((t) => t.mahlzeiten.flatMap((m) => m.posten.map((x) => x.name.replace(/ \(gekocht\)/, "")))).filter((n) => n !== "Öl");
    for (const n of new Set(posten)) assert.ok(vorrat.some((v) => gleichesLebensmittel(v, n)), `${n} nicht in ${vorrat.join(", ")}`);
    assert.ok(p.tage.every((t) => t.mahlzeiten.length >= 2), vorrat.join(", "));
  }
});

test("was gut passen würde, wird gefragt und steht in keiner Mahlzeit", () => {
  const text = vorratsplanText(bau(["Eier", "Reis", "Zucchini"]));
  const [plan, frage] = text.split("Gut passen würde noch: ");
  assert.match(frage!, /Hähnchenbrust/);
  assert.match(frage!, /\[\[Hab ich da\|So lassen\]\]$/);
  assert.doesNotMatch(plan!.split("Das Frühstück")[0]!, /Hähnchen|Haferflocken/);
  const voll = vorratsplanText(bau(["Eier", "Reis", "Zucchini", "Hähnchenbrust", "Haferflocken", "Skyr", "Beeren"]));
  assert.ok(!voll.includes(PASST_FRAGE));
});

test("Vorgeschlagen wird nichts, was der Nutzer nicht verträgt oder nicht isst", () => {
  const p = vorratsplanBauen({ vorrat: ["Eier", "Reis"], zielFuer: () => ziel, start: "2027-01-02", tage: 2, darf: (k) => k !== "haehnchen" && k !== "haferflocken" });
  assert.ok(!p.passt.includes("Hähnchenbrust"));
  assert.ok(p.passt.includes("Tofu"));
});

test("Ja, Nein und Teile davon", () => {
  const frage = `Plan.\nGut passen würde noch: Hähnchenbrust und Beeren. ${PASST_FRAGE} [[Hab ich da|So lassen]]`;
  assert.deepEqual(vorratAntwort("Hab ich da", frage), { dazu: ["Hähnchenbrust", "Beeren"] });
  assert.deepEqual(vorratAntwort("Besorg ich", frage), { dazu: ["Hähnchenbrust", "Beeren"] });
  assert.deepEqual(vorratAntwort("Nur Beeren", frage), { dazu: ["Beeren"] });
  assert.deepEqual(vorratAntwort("Beeren hab ich, Hähnchenbrust nicht", frage), { dazu: ["Beeren"] });
  for (const t of ["So lassen", "nein", "Nee hab ich nicht", "passt so", "hab ich beides nicht"]) assert.equal(vorratAntwort(t, frage), "lassen", t);
  assert.equal(vorratAntwort("Wie viel Schlaf brauche ich?", frage), null);
  assert.equal(vorratAntwort("Hab ich da", "Etwas anderes."), null);
});

test("Aufzählungen, Wünsche und Verneinungen", () => {
  assert.deepEqual(genannterVorrat("Stell mir aus Kartoffeln, Magerquark und Gurke was zusammen").da, ["Kartoffeln", "Magerquark", "Gurke"]);
  assert.deepEqual(genannterVorrat("Eier, Reis und Brokkoli hab ich noch da").da, ["Eier", "Reis", "Brokkoli"]);
  assert.deepEqual(genannterVorrat("Mach mir aus meinem Kühlschrank einen Plan, gern mit Hähnchen").da, []);
  assert.deepEqual(genannterVorrat("Ich hab Reis und Eier, aber kein Brot").nicht, ["Brot"]);
  assert.equal(genannterVorrat("Plan aus meinem Vorrat, ich hab zusätzlich noch Reis").dazu, true);
});

test("welche Sätze einen Plan aus dem Vorrat meinen", () => {
  for (const s of ["Mach mir einen Plan aus meinem Kühlschrank", "Ich hab noch Eier, Reis und Brokkoli da, was kann ich daraus kochen?", "Erstell mir einen Essensplan für 3 Tage aus dem, was ich da habe", "Was kann ich aus meinem Vorrat kochen?"]) assert.ok(vorratsplanAuftrag(s), s);
  for (const s of ["Was hab ich heute gegessen?", "Ich hab zwei Eier und Reis gegessen", "Hab ich noch Eier im Kühlschrank?", "Mach mir einen Trainingsplan für zu Hause", "Was soll ich heute essen?", "Setz Milch auf die Einkaufsliste, hab keine mehr daheim", "Mach mir einen Essensplan aus dem was ich normalerweise esse", "Ich hab zu Hause viel Stress und plane meine Woche", "Ich hab Lust auf Pizza"]) assert.equal(vorratsplanAuftrag(s), null, s);
  assert.deepEqual(vorratsplanAuftrag("Was kann ich heute zum Abendessen aus meinem Kühlschrank kochen?"), { heute: true, arten: ["abendessen"] });
});

test("das Modell kann nichts in den Plan hineinschreiben", () => {
  const text = vorratsplanText(bau(["Eier", "Reis", "Zucchini"]));
  assert.deepEqual(fremdeZutaten("Frühstück: Rührei mit Vollkornbrot. Mittag: Reis mit Nudeln.", text), ["Vollkornbrot", "Nudeln"]);
  assert.deepEqual(fremdeZutaten("Mittag: 4 Eier mit Reis und Zucchini", text), []);
  assert.deepEqual(belegteZutaten(["Reis", "Vollkornbrot"], ["ich hab noch Reis"]), ["Reis"]);
});

test("mit Snack liegt der Tag nicht über dem Kalorienziel", () => {
  for (const kcal of [1800, 2300, 2800]) {
    const z = { kcal, proteinG: 165, fatG: kcal / 32, carbsG: kcal / 9 };
    const p = vorratsplanBauen({ vorrat: ["Skyr", "Eier", "Käse", "Zucchini", "Haferflocken", "Proteinpulver", "Hafermilch", "Reis", "Kartoffeln", "Süßkartoffeln"], zielFuer: () => z, start: "2027-01-02", tage: 3 });
    for (const t of p.tage) assert.ok(t.summe.kcal <= kcal * 1.06, `${kcal}: ${t.summe.kcal}`);
    if (kcal > 1800) assert.ok(p.tage.some((t) => t.mahlzeiten.some((m) => m.art === "snack")), String(kcal));
  }
});
