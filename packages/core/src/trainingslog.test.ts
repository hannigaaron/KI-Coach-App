import assert from "node:assert/strict";
import test from "node:test";
import { uebungsplanBauen, zuSchwerZusammen, type PlanUebung, type Uebungsplan } from "./trainingsplan.js";
import {
  einheitHaeltZns, fortschritt, letzteEinheit, planAktualisieren, satzWert, steigerung, uebungsPunkte, uebungsTrend, type LogEintrag,
} from "./trainingslog.js";

const u = (id: string, pattern: string, gruppe: string, equipment = "barbell", level: PlanUebung["level"] = "intermediate", mechanics: PlanUebung["mechanics"] = "compound"): PlanUebung => ({
  id, name: id, pattern, gruppe, level, mechanics, primaryMuscles: ["X"], secondaryMuscles: [], equipment, repRange: "8-12",
});

const LIB: PlanUebung[] = [
  u("kniebeuge-langhantel", "knee_dominant", "beine"), u("beinpresse", "knee_dominant", "beine", "machine", "beginner"),
  u("kreuzheben", "hip_dominant", "beine"), u("hip-thrust", "hip_dominant", "beine"),
  u("bank1", "horizontal_push", "brust"), u("bank2", "horizontal_push", "brust", "dumbbell"),
  u("rudern1", "horizontal_pull", "ruecken"), u("zug1", "vertical_pull", "ruecken"),
  u("press1", "vertical_push", "schultern"), u("ausfall", "unilateral_legs", "beine", "dumbbell"),
  u("plank", "core_anti_extension", "rumpf", "bodyweight", "beginner", "isometric"),
];

test("Reserve zählt wie Wiederholungen", () => {
  assert.equal(satzWert({ kg: 80, wdh: 8, rir: 2 }), satzWert({ kg: 80, wdh: 10, rir: 0 }));
  assert.ok(Math.abs(satzWert({ kg: 100, wdh: 10, rir: null }) - 133.33) < 0.01);
  assert.equal(satzWert({ kg: 0, wdh: 12, rir: 3 }), 15);
  assert.equal(satzWert({ kg: 50, wdh: 0, rir: 2 }), 0);
});

const tag = (n: number) => new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10);
const reihe = (uebung: string, kgs: number[]): LogEintrag[] =>
  kgs.map((kg, i) => ({ datum: tag(i * 7), uebung, saetze: [{ kg, wdh: 8, rir: 2 }, { kg: kg - 10, wdh: 8, rir: 3 }] }));

test("Fortschritt braucht drei Einheiten und vergleicht Anfang mit Ende", () => {
  assert.equal(fortschritt(reihe("a", [60, 62]), "a").prozent, null);
  const f = fortschritt(reihe("a", [60, 60, 65, 70, 70]), "a");
  assert.equal(f.einheiten, 5);
  assert.ok(f.prozent! > 10 && f.prozent! < 20, String(f.prozent));
  assert.equal(fortschritt(reihe("a", [60, 60, 60, 60]), "a").prozent, 0);
});

test("Letzte Einheit ist die jüngste vor dem Tag", () => {
  const log = reihe("a", [60, 62, 64]);
  assert.equal(letzteEinheit(log, "a")!.saetze[0]!.kg, 64);
  assert.equal(letzteEinheit(log, "a", tag(14))!.saetze[0]!.kg, 62);
});

test("Schweres Kreuzheben und schwere Kniebeugen stehen nie in einer Einheit", () => {
  assert.ok(zuSchwerZusammen("kreuzheben", ["kniebeuge-langhantel"]));
  assert.ok(!zuSchwerZusammen("hip-thrust", ["kniebeuge-langhantel"]));
  for (const tage of [1, 2, 3, 4, 5] as const) for (const minuten of [30, 60, 90]) for (let variante = 0; variante < 6; variante++) {
    const plan = uebungsplanBauen({ tage, minuten, niveau: "advanced", ziel: "kraft", variante }, LIB);
    for (const e of plan.einheiten) assert.ok(einheitHaeltZns(e.positionen.map((p) => p.id)), `${tage}/${minuten}/${variante} ${e.titel}`);
  }
});

const mitDatum = (plan: Uebungsplan, datum: string) => ({ ...plan, gespeichertAm: `${datum}T10:00:00Z` });

test("Vor acht Wochen ändert sich nichts", () => {
  const plan = mitDatum(uebungsplanBauen({ tage: 3, minuten: 60, niveau: "intermediate", ziel: "muskel" }, LIB), tag(0));
  const r = planAktualisieren(plan, [], LIB, tag(50));
  assert.equal(r.faellig, false);
  assert.equal(r.plan, plan);
});

test("Nach acht Wochen bleibt, was wächst, und Festgefahrenes wird getauscht", () => {
  const plan = mitDatum(uebungsplanBauen({ tage: 2, minuten: 60, niveau: "intermediate", ziel: "muskel" }, LIB), tag(0));
  const ids = plan.einheiten.flatMap((e) => e.positionen.map((p) => p.id));
  const [waechst, steht] = ids.filter((id) => id !== "plank");
  const log = [...reihe(waechst!, [60, 62, 64, 66, 68]), ...reihe(steht!, [80, 80, 79, 80, 80])];
  const r = planAktualisieren(plan, log, LIB, tag(60));
  assert.equal(r.faellig, true);
  assert.ok(r.behalten.some((b) => b.id === waechst));
  const t = r.getauscht.find((x) => x.alt.id === steht);
  assert.ok(t, r.text);
  const neuIds = r.plan.einheiten.flatMap((e) => e.positionen.map((p) => p.id));
  assert.ok(!neuIds.includes(steht!) && neuIds.includes(t!.neu.id));
  assert.ok(neuIds.includes(waechst!));
  assert.equal((r.plan as { aktualisiertAm?: string }).aktualisiertAm, tag(60));
  assert.ok(r.text.includes("acht Wochen"));
  assert.equal(r.plan.einheiten.flatMap((e) => e.positionen).find((p) => p.id === t!.neu.id)!.seit, tag(60));
  for (const e of r.plan.einheiten) assert.ok(einheitHaeltZns(e.positionen.map((p) => p.id)));
});

test("Eine getauschte Übung bekommt ihre eigenen acht Wochen", () => {
  const plan = mitDatum(uebungsplanBauen({ tage: 2, minuten: 60, niveau: "intermediate", ziel: "muskel" }, LIB), tag(0));
  const steht = plan.einheiten[0]!.positionen[0]!.id;
  const log = reihe(steht, [80, 80, 80, 80, 80, 80, 80, 80]);
  const erst = planAktualisieren(plan, log, LIB, tag(60));
  const neu = erst.getauscht[0]!.neu.id;
  // Die neue Übung steht nach drei Wochen still, aber erst seit drei Wochen: sie bleibt.
  const log2 = [...log, ...[61, 68, 75, 80].map((n) => ({ datum: tag(n), uebung: neu, saetze: [{ kg: 50, wdh: 8, rir: 2 }] }))];
  const danach = planAktualisieren(erst.plan, log2, LIB, tag(81));
  assert.equal(danach.getauscht.length, 0);
  assert.equal(danach.faellig, false);
});

test("Eine Übung, die erst in Woche zehn feststeckt, wird dann getauscht und nicht erst am Ende", () => {
  const plan = mitDatum(uebungsplanBauen({ tage: 2, minuten: 60, niveau: "intermediate", ziel: "muskel" }, LIB), tag(0));
  const id = plan.einheiten[0]!.positionen[0]!.id;
  // Erst sechs Wochen Zuwachs, dann neun Wochen auf derselben Last.
  const kgs = [60, 62.5, 65, 67.5, 70, 72.5, ...Array(9).fill(72.5)];
  const log = reihe(id, kgs);
  assert.equal(planAktualisieren(plan, log, LIB, tag(49)).getauscht.length, 0);
  assert.ok(planAktualisieren(plan, log, LIB, tag(100)).getauscht.some((t) => t.alt.id === id));
});

test("Trend einer Übung: steigt, hält, fällt, offen", () => {
  assert.equal(uebungsTrend(reihe("a", [60, 62.5, 65, 67.5, 70]), "a", tag(30)).art, "steigt");
  assert.equal(uebungsTrend(reihe("a", [60, 60, 60, 60]), "a", tag(25)).art, "haelt");
  assert.equal(uebungsTrend(reihe("a", [70, 68, 64, 60]), "a", tag(25)).art, "faellt");
  assert.equal(uebungsTrend(reihe("a", [60, 62]), "a", tag(10)).art, "offen");
  const lange = uebungsTrend(reihe("a", [60, 60, 60, 60, 60, 60, 60, 60, 60]), "a", tag(56));
  assert.equal(lange.stillstand, true);
  assert.ok(lange.text.includes("tauscht daevo"));
  assert.equal(uebungsTrend(reihe("a", [60, 60, 60, 60]), "a", tag(25)).stillstand, false);
  // Mehr Wiederholungen bei gleichem Gewicht ist ein Zuwachs.
  const wdh = [6, 7, 8, 9, 10].map((w, i) => ({ datum: tag(i * 7), uebung: "b", saetze: [{ kg: 80, wdh: w, rir: 1 }] }));
  assert.equal(uebungsTrend(wdh, "b", tag(30)).art, "steigt");
  const pk = uebungsPunkte(reihe("a", [60, 62.5]), "a");
  assert.deepEqual(pk.map((x) => [x.kg, x.wdh]), [[60, 8], [62.5, 8]]);
});

test("Einmal die Woche bleiben die Übungen", () => {
  const plan = mitDatum(uebungsplanBauen({ tage: 1, minuten: 60, niveau: "intermediate", ziel: "muskel" }, LIB), tag(0));
  const id = plan.einheiten[0]!.positionen[0]!.id;
  const r = planAktualisieren(plan, reihe(id, [80, 80, 80, 80]), LIB, tag(60));
  assert.equal(r.getauscht.length, 0);
  assert.deepEqual(r.plan.einheiten, plan.einheiten);
});

test("Ohne Einträge wird nichts geraten", () => {
  const plan = mitDatum(uebungsplanBauen({ tage: 3, minuten: 60, niveau: "intermediate", ziel: "muskel" }, LIB), tag(0));
  const r = planAktualisieren(plan, [], LIB, tag(60));
  assert.equal(r.getauscht.length, 0);
  assert.ok(r.ohneDaten.length > 0);
});

test("Steigerung: erst Wiederholungen, dann Gewicht, zu hart heisst halten", () => {
  const e = (saetze: Array<[number, number, number | null]>): LogEintrag => ({ datum: "2026-10-01", uebung: "x", saetze: saetze.map(([kg, wdh, rir]) => ({ kg, wdh, rir })) });
  // Alle Arbeitssätze oben im Bereich: mehr Gewicht, wieder unten anfangen. Der Aufwärmsatz zählt nicht.
  assert.deepEqual(
    { ...steigerung(e([[40, 10, 3], [80, 10, 2], [80, 11, 2]]), "6-10", 2), text: "" },
    { art: "gewicht", kg: 82.5, wdh: 6, text: "" },
  );
  // Unter 20 kg in Schritten von 1 kg.
  assert.equal(steigerung(e([[12, 12, 2], [12, 12, 2]]), "10-12", 2)?.kg, 13);
  // Noch nicht oben: eine Wiederholung mehr als der schwächste Satz.
  const w = steigerung(e([[80, 8, 2], [80, 7, 2]]), "6-10", 2);
  assert.equal(w?.art, "wdh");
  assert.equal(w?.wdh, 8);
  assert.equal(w?.kg, 80);
  // Deutlich weniger Reserve als geplant: halten.
  assert.equal(steigerung(e([[80, 10, 0], [80, 9, 0]]), "6-10", 2)?.art, "halten");
  // Ohne Gewicht oben im Bereich: schwerer machen, kein Kilo raten.
  assert.equal(steigerung(e([[0, 15, 2]]), "8-15", 2)?.art, "variante");
  // Zeit statt Wiederholungen und kein letztes Mal: kein Vorschlag.
  assert.equal(steigerung(e([[0, 30, null]]), "30-45 s", 2), null);
  assert.equal(steigerung(null, "6-10", 2), null);
  assert.ok(!/undefined|NaN/.test(w!.text));
});

import { bestesGewicht } from "./trainingslog.js";

test("bestes Gewicht: schwerster Satz, bei Gleichstand mehr Wiederholungen, ohne Kilo-fremde Massen", () => {
  const log = [
    { datum: "2026-11-01", uebung: "bank", saetze: [{ kg: 80, wdh: 6, rir: 2 }, { kg: 60, wdh: 12, rir: null }] },
    { datum: "2026-11-15", uebung: "bank", saetze: [{ kg: 80, wdh: 8, rir: 1 }] },
    { datum: "2026-12-01", uebung: "bank", saetze: [{ kg: 75, wdh: 10, rir: 1 }] },
    { datum: "2026-12-02", uebung: "plank", masse: { last: "ohne", menge: "sek" }, saetze: [{ kg: 0, wdh: 0, rir: null, menge: 60 }] },
    { datum: "2026-12-03", uebung: "bank", saetze: [{ kg: 0, wdh: 20, rir: null }] },
  ];
  assert.deepEqual(bestesGewicht(log, "bank"), { kg: 80, wdh: 8, datum: "2026-11-15" });
  assert.equal(bestesGewicht(log, "plank"), null);
  assert.equal(bestesGewicht(log, "fremd"), null);
  // Vor einem Datum: der Rekord, der damals galt.
  assert.deepEqual(bestesGewicht(log, "bank", "2026-11-10"), { kg: 80, wdh: 6, datum: "2026-11-01" });
});

test("ein anderes Gym zählt nicht für Verlauf, Bestwert, letztes Mal und Trend", () => {
  const e = (datum: string, kg: number, anderesGym = false) => ({ datum, uebung: "seitheben-kabel", saetze: [{ kg, wdh: 10, rir: 1 }], ...(anderesGym ? { anderesGym } : {}) });
  const log = [e("2026-12-01", 14), e("2026-12-08", 14), e("2026-12-15", 14), e("2026-12-22", 30, true)];
  assert.equal(letzteEinheit(log, "seitheben-kabel")?.datum, "2026-12-15");
  assert.equal(bestesGewicht(log, "seitheben-kabel")?.kg, 14);
  assert.equal(uebungsTrend(log, "seitheben-kabel", "2026-12-28").art, "haelt");
  // Ohne die Markierung stand im Betrieb "+111,7 %" an der Übung.
  assert.equal(uebungsTrend([...log.slice(0, 3), e("2026-12-22", 30)], "seitheben-kabel", "2026-12-28").art, "steigt");
});
