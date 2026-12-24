import { test } from "node:test";
import assert from "node:assert/strict";
import { ARBEITSGRENZE_MINUTEN, fristWort, planText, priorisiere, type Aufgabe } from "./aufgaben.js";

const HEUTE = "2026-09-07";

function a(teile: Partial<Aufgabe> & { text: string }): Aufgabe {
  return {
    id: teile.text, minuten: 30, wichtigkeit: 2, erledigt: false,
    erstellt: `${HEUTE}T08:00:00.000Z`, faellig: null, ...teile,
  };
}

const BASIS = { tag: HEUTE, freieMinuten: 240, bereitsGearbeitet: 120 };

test("eine Frist heute schlägt jede Wichtigkeit", () => {
  const plan = priorisiere({
    ...BASIS,
    aufgaben: [
      a({ text: "Wichtig ohne Frist", wichtigkeit: 3 }),
      a({ text: "Mittel mit Frist heute", wichtigkeit: 2, faellig: HEUTE }),
    ],
  });
  assert.equal(plan.heute[0]!.text, "Mittel mit Frist heute");
});

test("unter gleicher Frist entscheidet die Wichtigkeit", () => {
  const plan = priorisiere({
    ...BASIS,
    aufgaben: [
      a({ text: "Nebensache", wichtigkeit: 1, faellig: HEUTE }),
      a({ text: "Hauptsache", wichtigkeit: 3, faellig: HEUTE }),
    ],
  });
  assert.equal(plan.heute[0]!.text, "Hauptsache");
});

test("was nicht mehr in die freie Zeit passt, wandert auf morgen", () => {
  const plan = priorisiere({
    ...BASIS, freieMinuten: 60, bereitsGearbeitet: 0,
    aufgaben: [
      a({ text: "Erste", minuten: 45, wichtigkeit: 3 }),
      a({ text: "Zweite", minuten: 45, wichtigkeit: 3 }),
    ],
  });
  assert.deepEqual(plan.heute.map((x) => x.text), ["Erste"]);
  assert.deepEqual(plan.morgen.map((x) => x.text), ["Zweite"]);
  assert.equal(plan.geplanteMinuten, 45);
});

test("über der Arbeitsgrenze kommt nichts mehr dazu", () => {
  const plan = priorisiere({
    tag: HEUTE, freieMinuten: 300, bereitsGearbeitet: ARBEITSGRENZE_MINUTEN + 30,
    aufgaben: [a({ text: "Noch was", wichtigkeit: 3, faellig: HEUTE })],
  });
  assert.equal(plan.heute.length, 0);
  assert.equal(plan.morgen.length, 1);
  assert.ok(plan.begruendung.some((b) => b.includes("über deiner Grenze")));
});

test("die Grenze schlägt den Kalender, auch wenn noch Zeit frei wäre", () => {
  // Neun Stunden gearbeitet, vier Stunden Kalender frei. Rechnerisch passt
  // viel, tatsächlich nur noch eine Stunde bis zur Grenze.
  const plan = priorisiere({
    tag: HEUTE, freieMinuten: 240, bereitsGearbeitet: 540,
    aufgaben: [
      a({ text: "A", minuten: 60, wichtigkeit: 3 }),
      a({ text: "B", minuten: 60, wichtigkeit: 3 }),
    ],
  });
  assert.equal(plan.geplanteMinuten, 60);
});

test("erledigte Aufgaben tauchen nirgends auf", () => {
  const plan = priorisiere({ ...BASIS, aufgaben: [a({ text: "Fertig", erledigt: true })] });
  assert.equal(plan.heute.length + plan.morgen.length + plan.spaeter.length, 0);
});

test("Nebensächliches ohne Frist landet nicht auf morgen, sondern auf später", () => {
  const plan = priorisiere({
    ...BASIS, freieMinuten: 0, bereitsGearbeitet: 0,
    aufgaben: [a({ text: "Irgendwann", wichtigkeit: 1 })],
  });
  assert.equal(plan.spaeter.length, 1);
  assert.equal(plan.morgen.length, 0);
});

test("passt alles, steht keine Begründung da, sonst nennt jede eine Zahl", () => {
  assert.deepEqual(priorisiere({ ...BASIS, aufgaben: [a({ text: "A" })] }).begruendung, []);
  const plan = priorisiere({ ...BASIS, bereitsGearbeitet: 24 * 60, aufgaben: [a({ text: "A" })] });
  assert.ok(plan.begruendung.length > 0);
  assert.match(plan.begruendung[0]!, /\d/);
});

test("der Text trennt heute von morgen", () => {
  const text = planText(priorisiere({
    ...BASIS, freieMinuten: 30, bereitsGearbeitet: 0,
    aufgaben: [a({ text: "Jetzt", minuten: 30, wichtigkeit: 3 }), a({ text: "Später", minuten: 60, wichtigkeit: 3 })],
  }));
  assert.ok(text.includes("Heute noch"));
  assert.ok(text.includes("Das kann bis morgen warten"));
  assert.ok(text.includes("Jetzt"));
});

test("ohne Aufgaben sagt der Text das auch", () => {
  assert.equal(planText(priorisiere({ ...BASIS, aufgaben: [] })), "Keine offenen Aufgaben.");
});

test("eine verschobene Aufgabe steht heute nicht im Plan, auch wenn Zeit wäre", () => {
  const plan = priorisiere({
    ...BASIS,
    aufgaben: [
      a({ text: "Morgen", wichtigkeit: 3, ab: "2026-09-08" }),
      a({ text: "Nächste Woche", wichtigkeit: 3, ab: "2026-09-14" }),
      a({ text: "Heute" }),
    ],
  });
  assert.deepEqual(plan.heute.map((x) => x.text), ["Heute"]);
  assert.deepEqual(plan.morgen.map((x) => x.text), ["Morgen"]);
  assert.deepEqual(plan.spaeter.map((x) => x.text), ["Nächste Woche"]);
});

test("ab heute zählt wieder normal", () => {
  const plan = priorisiere({ ...BASIS, aufgaben: [a({ text: "Wieder da", ab: HEUTE })] });
  assert.deepEqual(plan.heute.map((x) => x.text), ["Wieder da"]);
});

test("Fristen stehen als Wort da und nicht als Datenbankzeile", () => {
  assert.equal(fristWort("2026-11-03", "2026-11-03"), "fällig heute");
  assert.equal(fristWort("2026-11-04", "2026-11-03"), "fällig morgen");
  assert.equal(fristWort("2026-11-02", "2026-11-03"), "seit gestern überfällig");
  assert.equal(fristWort("2026-10-30", "2026-11-03"), "überfällig seit 30. Okt.");
  assert.equal(fristWort("2026-11-12", "2026-11-03"), "fällig 12. Nov.");
});

test("höchstens fünf Aufgaben stehen auf heute, der Rest wartet", async () => {
  const { priorisiere, MAX_HEUTE } = await import("./aufgaben.js");
  const aufgaben = Array.from({ length: 12 }, (_, i) => ({
    id: `a${i}`, text: `Aufgabe ${i}`, minuten: 20, wichtigkeit: 2 as const, faellig: null, erstellt: "2026-11-01", erledigt: false,
  }));
  const plan = priorisiere({ aufgaben: aufgaben as never, tag: "2026-12-09", freieMinuten: 600, bereitsGearbeitet: 0 });
  assert.equal(plan.heute.length, MAX_HEUTE);
  assert.equal(plan.heute.length + plan.morgen.length + plan.spaeter.length, 12);
});

test("Geld und Umsatz schlagen Wichtigkeit, auch ausserhalb der ersten fünf nach Wichtigkeit", () => {
  const aufgaben = [
    ...Array.from({ length: 5 }, (_, i) => a({ text: `Normal ${i}`, wichtigkeit: 2 })),
    a({ text: "Rechnung bezahlen", wichtigkeit: 1 }),
    a({ text: "Angebot an Kunde Müller", wichtigkeit: 1 }),
  ];
  const plan = priorisiere({ ...BASIS, freieMinuten: 600, bereitsGearbeitet: 0, aufgaben });
  const heute = plan.heute.map((x) => x.text);
  assert.equal(heute.length, 5);
  assert.ok(heute.includes("Rechnung bezahlen"), heute.join(", "));
  assert.ok(heute.includes("Angebot an Kunde Müller"), heute.join(", "));
});

test("eine grosse überfällige Aufgabe wird nicht von kleinen ohne Frist verdrängt", () => {
  const plan = priorisiere({
    tag: HEUTE, freieMinuten: 90, bereitsGearbeitet: 0,
    aufgaben: [
      a({ text: "Überfällig gross", minuten: 120, wichtigkeit: 3, faellig: "2026-09-04" }),
      a({ text: "Klein a", minuten: 30, wichtigkeit: 1 }),
      a({ text: "Klein b", minuten: 30, wichtigkeit: 1 }),
    ],
  });
  // Die grosse Aufgabe passt auch allein nicht in 90 Minuten. Sie sperrt den Tag nicht:
  // die kleinen kommen rein, die grosse bleibt sichtbar auf morgen, mit Hinweis zum Aufteilen.
  assert.deepEqual(plan.heute.map((x) => x.text), ["Klein a", "Klein b"]);
  assert.ok(plan.morgen.some((x) => x.text === "Überfällig gross"));
  assert.ok(plan.begruendung.some((t) => /grösser als heute frei ist/.test(t)));
});

test("eine grosse überfällige Aufgabe, die passt, geht vor kleinen ohne Frist", () => {
  const plan = priorisiere({
    tag: HEUTE, freieMinuten: 150, bereitsGearbeitet: 0,
    aufgaben: [
      a({ text: "Überfällig gross", minuten: 120, wichtigkeit: 3, faellig: "2026-09-04" }),
      a({ text: "Klein a", minuten: 30, wichtigkeit: 1 }),
      a({ text: "Klein b", minuten: 30, wichtigkeit: 1 }),
    ],
  });
  assert.deepEqual(plan.heute.map((x) => x.text), ["Überfällig gross", "Klein a"]);
});

test("gleiche Rangzahl: die Reihenfolge der Eingabe ändert das Ergebnis nicht", () => {
  const liste = Array.from({ length: 7 }, (_, i) => a({ text: `Aufgabe ${i}`, wichtigkeit: 2 }));
  const eins = priorisiere({ ...BASIS, freieMinuten: 600, bereitsGearbeitet: 0, aufgaben: liste });
  const zwei = priorisiere({ ...BASIS, freieMinuten: 600, bereitsGearbeitet: 0, aufgaben: [...liste].reverse() });
  assert.deepEqual(eins.heute.map((x) => x.text), zwei.heute.map((x) => x.text));
});

test("Stufen: Komposita zählen, Zufallstreffer nicht", async () => {
  const { aufgabeStufe } = await import("./sortierung.js");
  const stufe = (text: string) => aufgabeStufe({ text, wichtigkeit: 1 }, HEUTE).stufe;
  for (const t of ["Stromrechnung bezahlen", "Steuererklärung abgeben", "Kundenangebot erstellen", "Kundentermin Müller", "Rechnungen schreiben"]) {
    assert.equal(stufe(t), 1, t);
  }
  for (const t of ["Zahlen lernen", "Bank im Garten streichen", "Konto Yoga buchen", "Vertrag Handyanbieter kündigen", "Frist verlängern lassen", "Steuerung der Heizung prüfen"]) {
    assert.equal(stufe(t), 3, t);
  }
});

test("Dauer in Stunden steht in der richtigen Zahl", () => {
  const plan = priorisiere({ ...BASIS, freieMinuten: 60, bereitsGearbeitet: 0, aufgaben: [] });
  assert.ok(!plan.begruendung.join(" ").includes("1 Stunden"));
});
