import { test } from "node:test";
import assert from "node:assert/strict";
import { tagesablauf } from "./tagesablauf.js";
import { tagesessen, trainingAusProfil } from "./tagesessen.js";
import { briefingPunkte, naechsterPunkt, tagesbriefing } from "./tagesbriefing.js";
import { vorausblick } from "./vorausblick.js";
import type { Termin } from "./ical.js";
import type { MacroTargets, UserProfile } from "./types.js";

const TAG = "2026-09-07"; // Montag
const PROFIL: UserProfile = {
  sex: "male", ageYears: 23, heightCm: 184, weightKg: 87, goal: "maintain", dailySteps: 12000,
  sessions: [{ type: "strength", minutes: 60, weekday: 1, startsAt: "18:15" }], wakeTime: "07:00", sleepTime: "23:00",
};
const ZIELE: MacroTargets = { kcal: 3000, proteinG: 175, fatG: 70, carbsG: 420, waterMl: 3500 };
const t = (von: string, bis: string, titel: string): Termin => ({ uid: titel + von, titel, ort: "", von: new Date(`${TAG}T${von}:00`).getTime(), bis: new Date(`${TAG}T${bis}:00`).getTime(), ganztags: false });
const ganz = (titel: string): Termin => ({ uid: titel, titel, ort: "", von: new Date(`${TAG}T00:00:00`).getTime(), bis: new Date(`${TAG}T23:59:00`).getTime(), ganztags: true });

function briefing(art: "morgen" | "abend", termine: Termin[], aufgaben: Array<{ text: string; um?: string; wichtig?: boolean }> = []) {
  const ablauf = tagesablauf({ tag: TAG, termine, profile: PROFIL, ziele: ZIELE });
  const essen = tagesessen({ ablauf, ziele: ZIELE, trainings: trainingAusProfil(PROFIL.sessions, TAG) });
  return tagesbriefing({
    art, datum: "Montag, 7. September", ablauf, essen,
    vorausblick: vorausblick({ morgen: ablauf, termine, profile: PROFIL, fuer: art === "morgen" ? "heute" : "morgen" }),
    training: { titel: "Krafttraining", um: "18:15", minuten: 60 }, aufgaben, ziele: ZIELE,
    heute: art === "abend" ? { kcal: 2100, zielKcal: 3000, proteinG: 120, zielProteinG: 175, erledigt: 2 } : undefined,
    standards: [],
  });
}

test("morgens: Tag, Fokus, Zu tun, Essen mit Rezepten", () => {
  const b = briefing("morgen", [t("09:00", "12:00", "Kunde Müller"), t("14:00", "16:00", "Athletiktraining")], [{ text: "Angebot schreiben", wichtig: true }]);
  const titel = b.abschnitte.map((a) => a.titel);
  assert.deepEqual(titel.slice(0, 2), ["Dein Tag", "Fokus"]);
  assert.ok(titel.includes("Zu tun") && titel.includes("Essen"));
  assert.match(b.abschnitte[1]!.zeilen[0]!, /Angebot schreiben/);
  assert.match(b.kurz, /2 Termine, der erste um 09:00/);
  const essen = b.abschnitte.find((a) => a.titel === "Essen")!;
  assert.ok(essen.zeilen.slice(1).every((z) => /^\d\d:\d\d .+: .+, \d+ kcal/.test(z)), essen.zeilen.join("\n"));
  assert.doesNotMatch(b.text, /—|–/);
});

test("abends: zuerst der heutige Stand, Protein fehlt wird gesagt", () => {
  const b = briefing("abend", [t("07:30", "08:00", "Kunde früh")]);
  assert.equal(b.abschnitte[0]!.titel, "Heute");
  assert.match(b.abschnitte[0]!.zeilen.join(" "), /fehlen noch 55 g/);
  assert.ok(b.abschnitte.some((a) => a.titel === "Heute Abend vorbereiten"));
  assert.match(b.kurz, /Frühstück und Tasche/);
});

test("Feiertage und Schlaftermine stehen nicht im Briefing", () => {
  const b = briefing("morgen", [ganz("Allerheiligen"), ganz("Allerheiligen"), t("10:00", "11:00", "Kunde"), t("22:30", "23:00", "SLEEP")]);
  const tag = b.abschnitte.find((a) => a.titel === "Dein Tag")!.zeilen.join("\n");
  assert.doesNotMatch(tag, /Allerheiligen/);
  assert.doesNotMatch(tag, /SLEEP/);
  assert.match(tag, /1 Termin,/);
});

test("ohne Kalender sagt das Briefing das", () => {
  const b = tagesbriefing({
    art: "morgen", datum: "Montag", ablauf: null, essen: null, vorausblick: null, training: null,
    aufgaben: [], ziele: ZIELE, standards: [],
  });
  assert.match(b.text, /Kein Kalender verbunden/);
  assert.ok(b.kurz.length > 0);
});

test("die Punkte stehen nach Uhrzeit, und das Nächste ist das erste, das noch nicht vorbei ist", () => {
  const b = briefing("morgen", [t("09:00", "12:00", "Kunde Müller")], [{ text: "Angebot schreiben", um: "13:30", wichtig: true }, { text: "Steuer" }]);
  const zeiten = b.punkte.map((p) => p.um);
  const mitZeit = zeiten.filter((z) => z !== null) as number[];
  assert.deepEqual(mitZeit, [...mitZeit].sort((a, c) => a - c));
  assert.equal(b.punkte[b.punkte.length - 1]!.titel, "Steuer");
  assert.ok(b.punkte.some((p) => p.art === "essen" && p.rezeptId));
  assert.ok(b.punkte.some((p) => p.art === "training"));
  const um10 = new Date(`${TAG}T10:00:00`).getTime();
  assert.equal(b.punkte[naechsterPunkt(b.punkte, um10)]!.titel, "Kunde Müller");
  const um13 = new Date(`${TAG}T13:20:00`).getTime();
  assert.notEqual(b.punkte[naechsterPunkt(b.punkte, um13)]!.titel, "Kunde Müller");
});

test("der Fokus sagt nur 'zuerst', wenn die Aufgabe wirklich als erste dran ist", () => {
  const spaeter = briefing("morgen", [t("12:30", "14:45", "Mittagessen")], [
    { text: "Slide schreiben", um: "11:00", wichtig: true },
    { text: "Denise antworten", um: "08:45" },
  ]);
  const fokus = spaeter.abschnitte.find((a) => a.titel === "Fokus")!.zeilen[0]!;
  assert.doesNotMatch(fokus, /zuerst/);
  assert.match(fokus, /Slide schreiben um 11:00\. Das ist heute das Wichtigste\./);
  const frueh = briefing("morgen", [], [{ text: "Slide schreiben", um: "08:45", wichtig: true }, { text: "Denise antworten", um: "11:00" }]);
  assert.match(frueh.abschnitte.find((a) => a.titel === "Fokus")!.zeilen[0]!, /eingeplant um 08:45\. Das zuerst/);
});

test("ohneEigeneUhrzeit: die Uhrzeit im Titel fällt nur weg, wenn sie dem Beginn entspricht", async () => {
  const { ohneEigeneUhrzeit } = await import("./tagesbriefing.js");
  assert.equal(ohneEigeneUhrzeit("13:15 Uhr Silke Call", "13:15"), "Silke Call");
  assert.equal(ohneEigeneUhrzeit("14:00 Uhr Simone Pt", "13:00"), "14:00 Uhr Simone Pt");
  assert.equal(ohneEigeneUhrzeit("Arbeit dafits Studio", "08:00"), "Arbeit dafits Studio");
});

test("die Karten: feste Reihenfolge, wenig Text, leere Karten fallen weg", () => {
  const b = briefing("abend", [t("07:30", "08:00", "Kunde früh"), t("09:00", "12:00", "Kunde Müller")], [{ text: "Angebot schreiben", wichtig: true }]);
  const arten = b.folien.map((f) => f.art);
  assert.deepEqual(arten.slice(0, 3), ["start", "rueckblick", "fokus"]);
  assert.equal(arten[arten.length - 1], "ende");
  // Die Reihenfolge ist jeden Tag dieselbe, auch wenn Karten fehlen.
  const ordnung = ["start", "rueckblick", "fokus", "tag", "tun", "achtung", "essen", "untergrenze", "ende"];
  assert.deepEqual([...arten].sort((x, y) => ordnung.indexOf(x) - ordnung.indexOf(y)), arten);
  assert.ok(!arten.includes("untergrenze"), "ohne Standards keine Karte");
  const fokus = b.folien.find((f) => f.art === "fokus");
  assert.equal(fokus?.art === "fokus" && fokus.haupt, "Angebot schreiben");
  const achtung = b.folien.find((f) => f.art === "achtung");
  assert.ok(achtung?.art === "achtung" && achtung.punkte.some((p) => p.kurz === "Start um 07:30" && /Frühstück/.test(p.tun)));
  // Auf einer Karte stehen Stichworte, keine Absätze.
  for (const p of achtung?.art === "achtung" ? achtung.punkte : []) assert.ok(p.kurz.length <= 40 && p.tun.length <= 60, p.kurz + p.tun);
});

test("die Karten abends: ohne Essen kein Rat, Protein nachzuholen", () => {
  const ablauf = tagesablauf({ tag: TAG, termine: [], profile: PROFIL, ziele: ZIELE });
  const b = tagesbriefing({
    art: "abend", datum: "Montag, 7. September", ablauf, essen: null, vorausblick: null, training: null, aufgaben: [], ziele: ZIELE,
    heute: { kcal: 0, zielKcal: 3000, proteinG: 0, zielProteinG: 175, erledigt: 0 },
    standards: ["Ich liege an mindestens fünf Tagen die Woche vor 23:00 im Bett: diese Woche 0 von 5, es fehlen noch 5"],
  });
  const r = b.folien.find((f) => f.art === "rueckblick");
  assert.ok(r?.art === "rueckblick" && /kein Essen/.test(r.satz) && !/Shake/.test(r.satz));
  const u = b.folien.find((f) => f.art === "untergrenze");
  assert.deepEqual(u?.art === "untergrenze" && u.punkte[0], { titel: "Liege an mindestens fünf Tagen die Woche vor 23:00 im Bett", stand: "0 von 5" });
});

test("der Abendblick hat nur Inhalt, wenn morgen etwas ansteht", () => {
  const leer = briefing("abend", []);
  assert.equal(leer.hatInhalt, false);
  const mitTermin = briefing("abend", [t("09:00", "10:00", "Kunde Müller")]);
  assert.equal(mitTermin.hatInhalt, true);
});

test("Überschneidung: beide Punkte der Zeitachse tragen den Titel des anderen", () => {
  const b = briefing("morgen", [t("14:00", "15:30", "Krafttraining Ganzkörper"), t("14:00", "15:30", "Martina Call"), t("09:00", "10:00", "Kunde")]);
  const training = b.punkte.find((p) => p.titel === "Krafttraining Ganzkörper")!;
  const call = b.punkte.find((p) => p.titel === "Martina Call")!;
  assert.deepEqual(call.konflikt, ["Krafttraining Ganzkörper"]);
  assert.deepEqual(training.konflikt, ["Martina Call"]);
  assert.equal(b.punkte.find((p) => p.titel === "Kunde")!.konflikt, undefined);
});

test("Überschneidung: ein Frühstück um 06:40 endet vor einem Termin um 07:00, um 06:50 nicht", () => {
  const ablauf = tagesablauf({ tag: TAG, termine: [t("07:00", "08:00", "Kunde Müller")], profile: PROFIL, ziele: ZIELE });
  const um = (hm: string) => new Date(`${TAG}T${hm}:00`).getTime();
  const mahlzeit = (hm: string) => ({ um: um(hm), name: "Frühstück", art: "fruehstueck", kcal: 600, proteinG: 40 });
  for (const [hm, konflikt] of [["06:40", false], ["06:50", true]] as const) {
    const punkte = briefingPunkte({ ablauf, essen: { mahlzeiten: [mahlzeit(hm)] } as never, vorausblick: null, training: null, aufgaben: [], ziele: ZIELE } as never);
    const essen = punkte.find((p) => p.art === "essen")!;
    assert.equal(Boolean(essen.konflikt), konflikt, hm);
  }
});
