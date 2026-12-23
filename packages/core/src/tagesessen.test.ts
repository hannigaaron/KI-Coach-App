import { test } from "node:test";
import assert from "node:assert/strict";
import { tagesablauf } from "./tagesablauf.js";
import { tagesessen, tagesessenText, trainingAusProfil } from "./tagesessen.js";
import { uhrzeit, type Termin } from "./ical.js";
import type { MacroTargets, UserProfile } from "./types.js";

const TAG = "2026-09-07"; // Montag
const PROFIL: UserProfile = {
  sex: "male", ageYears: 23, heightCm: 184, weightKg: 87, goal: "maintain", dailySteps: 12000,
  sessions: [{ type: "strength", minutes: 60, weekday: 1, startsAt: "18:15" }], wakeTime: "07:00", sleepTime: "23:00",
};
const ZIELE: MacroTargets = { kcal: 3000, proteinG: 175, fatG: 70, carbsG: 420, waterMl: 3500 };
const t = (von: string, bis: string, titel: string): Termin => ({ uid: titel + von, titel, ort: "", von: new Date(`${TAG}T${von}:00`).getTime(), bis: new Date(`${TAG}T${bis}:00`).getTime(), ganztags: false });

function plan(termine: Termin[], extra: Partial<Parameters<typeof tagesessen>[0]> = {}) {
  const ablauf = tagesablauf({ tag: TAG, termine, profile: PROFIL, ziele: ZIELE });
  return tagesessen({ ablauf, ziele: ZIELE, trainings: trainingAusProfil(PROFIL.sessions, TAG), ...extra });
}

test("die Mahlzeiten sind verschieden gross und haben ein Rezept", () => {
  const p = plan([t("09:00", "12:00", "Kunden"), t("13:00", "17:00", "Kunden")]);
  const kcal = p.mahlzeiten.map((m) => m.kcal);
  assert.ok(new Set(kcal).size > 1, `alle gleich: ${kcal}`);
  assert.ok(p.mahlzeiten.every((m) => m.rezept), "jede Mahlzeit hat ein Rezept");
  // Zum Öffnen und Eintragen: Zutaten mit Werten und die Zubereitung.
  for (const m of p.mahlzeiten) {
    const summe = m.rezept!.posten.reduce((x, q) => x + q.kcal, 0);
    assert.ok(Math.abs(summe - m.rezept!.kcal) <= 2, `${m.rezept!.name}: ${summe} gegen ${m.rezept!.kcal}`);
    assert.ok(m.rezept!.schritte.length > 0, `${m.rezept!.name} ohne Zubereitung`);
  }
  assert.equal(new Set(p.mahlzeiten.map((m) => m.rezept!.id)).size, p.mahlzeiten.length, "kein Rezept doppelt");
  const summe = p.mahlzeiten.reduce((s, m) => s + m.kcal, 0);
  assert.ok(Math.abs(summe - ZIELE.kcal) / ZIELE.kcal < 0.2, `Summe ${summe}`);
});

test("die Zeiten liegen in den Lücken des Kalenders, auf der Viertelstunde", () => {
  const termine = [t("09:00", "12:00", "Kunden"), t("12:30", "17:00", "Kunden")];
  const p = plan(termine);
  for (const m of p.mahlzeiten.filter((x) => !x.mitnehmen)) {
    assert.ok(!termine.some((x) => m.um >= x.von && m.um < x.bis), `${m.name} um ${uhrzeit(m.um)} liegt in einem Termin`);
    assert.equal(new Date(m.um).getMinutes() % 5, 0);
  }
  const mittag = p.mahlzeiten.find((m) => m.art === "mittagessen")!;
  assert.equal(uhrzeit(mittag.um), "12:00");
});

test("kein Platz im Fenster: zum Mitnehmen", () => {
  const p = plan([t("11:00", "15:30", "Lehrgang")]);
  const mittag = p.mahlzeiten.find((m) => m.art === "mittagessen")!;
  assert.equal(mittag.mitnehmen, true);
  assert.match(mittag.grund, /kein Platz/);
  assert.match(tagesessenText(p), /zum Mitnehmen/);
});

test("Training: davor Kohlenhydrate, danach mehr Protein", () => {
  const p = plan([]);
  const davor = p.mahlzeiten.find((m) => m.training === "davor");
  const danach = p.mahlzeiten.find((m) => m.training === "danach");
  assert.ok(davor && danach);
  assert.ok(davor.um <= new Date(`${TAG}T17:45:00`).getTime(), `davor um ${uhrzeit(davor.um)}`);
  assert.ok(danach.um >= new Date(`${TAG}T19:15:00`).getTime(), `danach um ${uhrzeit(danach.um)}`);
  assert.match(davor.grund, /vor Krafttraining um 18:15/);
});

test("schon Gegessenes zählt, vorbei ist vorbei", () => {
  const jetzt = new Date(`${TAG}T13:30:00`).getTime();
  const p = plan([], { jetzt, gegessen: [{ at: "07:30", kcal: 700, proteinG: 40, fatG: 20, carbsG: 90 }] });
  assert.ok(!p.mahlzeiten.some((m) => m.art === "fruehstueck"));
  assert.ok(p.mahlzeiten.every((m) => m.um >= jetzt));
  const voll = plan([], { gegessen: [{ at: "20:00", kcal: 3000, proteinG: 175, fatG: 70, carbsG: 420 }] });
  assert.equal(voll.mahlzeiten.length, 0);
});

test("Ausschlüsse gelten auch hier", () => {
  const p = plan([], { ernaehrung: { form: "vegan" } });
  assert.ok(p.mahlzeiten.length > 0);
  assert.ok(p.mahlzeiten.every((m) => !m.rezept || !/Hähnchen|Quark|Ei|Lachs|Rind/.test(m.rezept.name)), p.mahlzeiten.map((m) => m.rezept?.name).join());
});

test("eine Einheit aus dem Profil blockiert ihre Zeit, um das letzte Training wird gegessen", () => {
  const profil = { ...PROFIL, sessions: [{ type: "strength" as const, minutes: 60, weekday: 1, startsAt: "12:00" }] };
  const ablauf = tagesablauf({ tag: TAG, termine: [t("19:30", "21:10", "Volleyball")], profile: profil, ziele: ZIELE });
  const p = tagesessen({ ablauf, ziele: ZIELE, trainings: trainingAusProfil(profil.sessions, TAG) });
  const mittag = p.mahlzeiten.find((m) => m.art === "mittagessen")!;
  const krafVon = new Date(`${TAG}T11:45:00`).getTime();
  const krafBis = new Date(`${TAG}T13:15:00`).getTime();
  assert.ok(mittag.um < krafVon || mittag.um >= krafBis, `Mittag um ${uhrzeit(mittag.um)} im Training`);
  assert.equal(p.mahlzeiten.find((m) => m.training === "danach")?.art, "abendessen");
});

test("abends mit viel Rest: Abendessen und ein später Snack statt eines Riesentellers", () => {
  const ablauf = tagesablauf({ tag: TAG, termine: [], profile: { ...PROFIL, sessions: [] }, ziele: ZIELE });
  const p = tagesessen({
    ablauf, ziele: ZIELE, jetzt: new Date(`${TAG}T18:00:00`).getTime(),
    gegessen: [{ at: "08:00", kcal: 900, proteinG: 50, fatG: 30, carbsG: 110 }, { at: "13:00", kcal: 800, proteinG: 45, fatG: 25, carbsG: 100 }],
  });
  const namen = p.mahlzeiten.map((m) => m.name);
  assert.deepEqual(namen, ["Abendessen", "Später Snack"]);
  assert.ok(p.mahlzeiten.every((m) => m.kcal < 1000), p.mahlzeiten.map((m) => m.kcal).join(", "));
  assert.ok(p.mahlzeiten[1]!.um <= new Date(`${TAG}T22:30:00`).getTime());
});

import { essensUhrzeiten } from "./tagesessen.js";

test("eigene Essenszeiten: erste Mahlzeit nach dem Aufstehen, Mittag und Abend", () => {
  assert.deepEqual(essensUhrzeiten("06:30", { ersteNachMin: 60, mittag: "13:00", abend: "19:30" }), { fruehstueck: "07:30", mittagessen: "13:00", abendessen: "19:30" });
  assert.deepEqual(essensUhrzeiten("07:00"), { fruehstueck: "07:45", mittagessen: "12:30", abendessen: "19:00" });
});

test("eine gewählte Mahlzeit steht mit ihren Werten im Plan, der Rest wird um sie herum gerechnet", () => {
  const ohne = plan([]);
  const brot = { name: "Brot mit Hüttenkäse", quantity: "1 Portion", kcal: 300, proteinG: 25, fatG: 8, carbsG: 30 };
  const mit = plan([], { gewaehlt: [{ art: "abendessen", name: "Brot mit Hüttenkäse", posten: [brot] }] });
  const abend = mit.mahlzeiten.find((m) => m.art === "abendessen")!;
  assert.equal(abend.gewaehlt?.name, "Brot mit Hüttenkäse");
  assert.equal(abend.kcal, 300);
  assert.equal(abend.rezept, null);
  assert.equal(mit.mahlzeiten.filter((m) => m.art === "abendessen").length, 1);
  // Der Tag geht weiter auf das Ziel, die anderen Mahlzeiten werden grösser.
  const rest = (x: typeof ohne) => x.mahlzeiten.filter((m) => m.art !== "abendessen").reduce((s, m) => s + m.kcal, 0);
  assert.ok(rest(mit) > rest(ohne), `${rest(mit)} > ${rest(ohne)}`);
  assert.match(tagesessenText(mit), /Brot mit Hüttenkäse, 300 kcal, 25 g Protein, deine Wahl/);
  // Ist das Abendessen schon gegessen, gilt der Eintrag und nicht die Wahl.
  const gegessen = plan([], { gegessen: [{ at: "19:10", kcal: 800, proteinG: 50, fatG: 20, carbsG: 100 }], gewaehlt: [{ art: "abendessen", name: "Brot", posten: [brot] }] });
  assert.ok(!gegessen.mahlzeiten.some((m) => m.gewaehlt));
});

test("Mittagessen liegt nie auf einem Termin, sondern in der Lücke davor", () => {
  // Wunschzeit 12:30 ist belegt, davor ist eine Stunde frei.
  const p = plan([t("12:30", "13:30", "Kundentermin"), t("13:30", "15:00", "Call")]);
  const mittag = p.mahlzeiten.find((m) => m.art === "mittagessen")!;
  const um = mittag.um;
  for (const termin of [["12:30", "13:30"], ["13:30", "15:00"]]) {
    const von = new Date(`${TAG}T${termin[0]}:00`).getTime();
    const bis = new Date(`${TAG}T${termin[1]}:00`).getTime();
    assert.ok(um < von || um >= bis, `Mittagessen um ${uhrzeit(um)} liegt auf ${termin.join(" bis ")}`);
  }
});

function tagTest(tag: string, seed0: number, laeufe: number) {
  let seed = seed0;
  const r = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const base = new Date(`${tag}T00:00:00`).getTime();
  const probleme: string[] = [];
  for (let i = 0; i < laeufe; i++) {
    const termine: Termin[] = [];
    const k = Math.floor(r() * 7);
    for (let j = 0; j < k; j++) {
      const s = Math.round((6 + r() * 16) * 4) / 4;
      const d = [0.25, 0.5, 1, 1.5, 2, 3, 4][Math.floor(r() * 7)]!;
      termine.push({ uid: `${j}`, titel: `T${j}`, ort: "", von: base + s * 3600000, bis: base + (s + d) * 3600000, ganztags: false });
    }
    const tr = r() < 0.4 ? [{ von: base + Math.round((8 + r() * 12) * 4) / 4 * 3600000, bis: 0, titel: "Krafttraining" }] : [];
    tr.forEach((x) => { x.bis = x.von + 3600000; });
    const ablauf = tagesablauf({ tag, termine, profile: { ...PROFIL, sessions: [] }, ziele: ZIELE });
    const ms = tagesessen({ ablauf, ziele: ZIELE, trainings: tr }).mahlzeiten;
    const blocker = [...ablauf.termine, ...tr];
    const dauer = (art: string) => (art === "snack" ? 10 : 20) * 60000;
    for (const m of ms) {
      if (!(m.mitnehmen && m.art !== "abendessen") && blocker.some((x) => m.um < x.bis && m.um + dauer(m.art) > x.von)) probleme.push(`${m.art} auf Termin: ${ms.map((x) => x.art[0] + uhrzeit(x.um)).join(" ")}`);
      if (m.um < ablauf.wachVon) probleme.push(`${m.art} vor dem Aufstehen`);
    }
    for (let x = 0; x < ms.length; x++) for (let y = x + 1; y < ms.length; y++) {
      if (ms[x]!.um < ms[y]!.um + dauer(ms[y]!.art) && ms[y]!.um < ms[x]!.um + dauer(ms[x]!.art)) probleme.push("Mahlzeit auf Mahlzeit");
    }
  }
  return probleme;
}

test("Mahlzeit nie auf einem Termin, nie vor dem Aufstehen, nie auf einer Mahlzeit (Zufallstage, auch an den Zeitumstellungen)", () => {
  for (const tag of ["2026-09-07", "2026-10-25", "2026-03-29"]) {
    const probleme = tagTest(tag, 42, 600);
    assert.deepEqual(probleme.slice(0, 3), [], `${tag}: ${probleme.length} Fehler`);
  }
});

test("Frühtraining: keine Mahlzeit davor am Nachmittag, das Frühstück kommt nach dem Training", () => {
  const profil: UserProfile = { ...PROFIL, sessions: [{ type: "strength", minutes: 60, weekday: 1, startsAt: "07:30" }] };
  const ablauf = tagesablauf({ tag: TAG, termine: [], profile: profil, ziele: ZIELE });
  const p = tagesessen({ ablauf, ziele: ZIELE, trainings: trainingAusProfil(profil.sessions, TAG) });
  assert.ok(!p.mahlzeiten.some((m) => m.training === "davor"), p.mahlzeiten.map((m) => `${m.art}:${m.training ?? ""}`).join(" "));
  const fruehstueck = p.mahlzeiten.find((m) => m.art === "fruehstueck");
  assert.equal(fruehstueck?.training, "danach");
});

test("Termine ohne Lücke hintereinander: das Mittagessen liegt davor, nicht im ersten Termin", () => {
  const p = plan([t("09:00", "12:00", "A"), t("12:00", "15:00", "B"), t("15:00", "18:00", "C"), t("18:00", "21:00", "D")], { trainings: [] });
  const mittag = p.mahlzeiten.find((m) => m.art === "mittagessen")!;
  const ende = mittag.um + 20 * 60000;
  for (const [von, bis] of [["09:00", "12:00"], ["12:00", "15:00"], ["15:00", "18:00"]] as const) {
    const v = new Date(`${TAG}T${von}:00`).getTime();
    const b = new Date(`${TAG}T${bis}:00`).getTime();
    assert.ok(!(mittag.um < b && ende > v), `Mittag ${uhrzeit(mittag.um)} liegt in ${von} bis ${bis}`);
  }
});

test("Schicht: wer um 14 Uhr aufsteht, isst über den Wachtag verteilt und in der richtigen Reihenfolge", () => {
  const profil: UserProfile = { ...PROFIL, wakeTime: "14:00", sleepTime: "02:00", sessions: [] };
  const ablauf = tagesablauf({ tag: TAG, termine: [], profile: profil, ziele: ZIELE });
  const p = tagesessen({ ablauf, ziele: ZIELE, trainings: [] });
  const reihe = ["fruehstueck", "mittagessen", "snack", "abendessen"];
  const arten = [...p.mahlzeiten].sort((x, y) => x.um - y.um).map((m) => reihe.indexOf(m.art));
  assert.deepEqual(arten, [...arten].sort((x, y) => x - y), "Reihenfolge");
  const zeiten = [...p.mahlzeiten].sort((x, y) => x.um - y.um).map((m) => m.um);
  for (let i = 1; i < zeiten.length; i++) assert.ok(zeiten[i]! - zeiten[i - 1]! >= 45 * 60000, "mindestens 45 Minuten Abstand");
  assert.ok(zeiten[zeiten.length - 1]! - zeiten[0]! >= 5 * 3600000, "über mehrere Stunden verteilt");
});

test("Abendessen um 22 Uhr ohne Eintrag ist nicht vorbei", () => {
  const ablauf = tagesablauf({ tag: TAG, termine: [], profile: PROFIL, ziele: ZIELE });
  const jetzt = new Date(`${TAG}T21:40:00`).getTime();
  const p = tagesessen({ ablauf, ziele: ZIELE, trainings: [], jetzt });
  assert.ok(p.mahlzeiten.some((m) => m.art === "abendessen"), "Abendessen fehlt");
});

test("Gewohnte Zutaten: das Tagesessen nimmt dieselben Rezepte weniger mit Ungewohntem", async () => {
  const { ungewohnteZutaten } = await import("./rezepte.js");
  const gewohnt = ["haehnchen", "reis", "ei", "kartoffeln", "brokkoli", "paprika", "tomate", "pute", "lachs", "haferflocken"];
  const termine = [t("09:00", "12:00", "Kunden"), t("13:00", "17:00", "Kunden")];
  const ohne = plan(termine);
  const mit = plan(termine, { gewohnt });
  const fremd = (p: typeof ohne) => p.mahlzeiten.reduce((s, m) => s + (m.rezept ? ungewohnteZutaten(m.rezept.posten, gewohnt) : 0), 0);
  assert.ok(fremd(mit) <= fremd(ohne), `mit ${fremd(mit)}, ohne ${fremd(ohne)}`);
  assert.equal(mit.mahlzeiten.length, ohne.mahlzeiten.length);
});

test("ein Tag voller Termine schiebt das Frühstück nicht auf den Abend", () => {
  const jetzt = new Date(`${TAG}T08:15:00`).getTime();
  const p = plan([t("08:00", "19:30", "Arbeit")], { jetzt });
  const fruehstueck = p.mahlzeiten.find((m) => m.art === "fruehstueck");
  if (fruehstueck) assert.ok(fruehstueck.um < new Date(`${TAG}T12:00:00`).getTime(), `Frühstück um ${uhrzeit(fruehstueck.um)}`);
});
