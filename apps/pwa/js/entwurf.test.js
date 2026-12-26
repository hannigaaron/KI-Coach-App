/**
 * Essen steht erst nach einem Ja im Tag, und dann genau einmal.
 *
 * Der Anlass: ein Clear Whey um 20:11 und um 20:12, ein Tag voller Mahlzeiten,
 * die alle unter Abendessen lagen, und eine Mahlzeit, die erst beim zweiten
 * Sagen kam und dann doppelt.
 */
import { mock, test } from "node:test";
import assert from "node:assert/strict";

mock.timers.enable({ apis: ["Date"], now: new Date(2026, 9, 14, 20, 11).getTime() });

class SpeicherAttrappe {
  constructor() { this.inhalt = new Map(); }
  getItem(k) { return this.inhalt.has(k) ? this.inhalt.get(k) : null; }
  setItem(k, v) { this.inhalt.set(k, String(v)); }
  removeItem(k) { this.inhalt.delete(k); }
  clear() { this.inhalt.clear(); }
}
globalThis.localStorage = new SpeicherAttrappe();
globalThis.fetch = async () => { throw new TypeError("fetch failed"); };

const { store } = await import("./storage.js");
const { ask, buildActions, vorschlagBestaetigen, textOhneEintrag } = await import("./assistant.js");
const E = await import("./entwurf.js");

const HEUTE = "2026-10-14";
const WHEY = { name: "Clear Whey", quantity: "25 g", kcal: 90, proteinG: 21, fatG: 0, carbsG: 1 };
const STEAK = { name: "Steak", quantity: "300 g", kcal: 600, proteinG: 75, fatG: 33, carbsG: 0 };

function frisch() {
  localStorage.clear();
  store.setProfile({ name: "Test", sex: "male", ageYears: 30, heightCm: 180, weightKg: 87, goal: "maintain", dailySteps: 9000, wakeTime: "07:00", sleepTime: "23:00", sessions: [] });
  store.setGespraeche([{ id: "g1", titel: "", nachrichten: [], zuletzt: new Date().toISOString() }]);
  store.setAktivesGespraech("g1");
}
const mahlzeiten = (tag = HEUTE) => store.getDay(tag).meals;
const essen = (tag = HEUTE) => mahlzeiten(tag).flatMap((m) => m.entries.map((e) => `${e.quantity} ${e.name}`));
const lege = (s, entries, mehr = {}) => s.vorlegen({ tag: HEUTE, at: "20:11", source: "datenbank", entries, ...mehr });

test("derselbe Posten über zwei Werkzeuge ergibt eine Karte mit einem Posten", () => {
  frisch();
  const s = E.entwurfSammler("Clear Whey getrunken");
  lege(s, [WHEY]);
  lege(s, [{ ...WHEY }], { source: "claude" });
  assert.equal(s.ids.length, 1);
  assert.equal(E.entwurfNach(s.ids[0]).entries.length, 1);
});

test("zweimal auf Eintragen tippen trägt einmal ein", () => {
  frisch();
  const s = E.entwurfSammler("Clear Whey");
  lege(s, [WHEY]);
  const a = vorschlagBestaetigen(s.ids[0]);
  const b = vorschlagBestaetigen(s.ids[0]);
  assert.equal(a.id, b.id);
  assert.deepEqual(essen(), ["25 g Clear Whey"]);
});

test("dasselbe noch einmal gesagt: vor dem Ja löst der neue Vorschlag den alten ab, danach kommt eine Rückfrage", () => {
  frisch();
  const s1 = E.entwurfSammler("Clear Whey"); lege(s1, [WHEY]);
  const s2 = E.entwurfSammler("Clear Whey"); lege(s2, [WHEY]);
  assert.equal(E.entwurfNach(s1.ids[0]).stand, "ersetzt");
  assert.equal(vorschlagBestaetigen(s1.ids[0]), null, "der alte lässt sich nicht mehr eintragen");
  vorschlagBestaetigen(s2.ids[0]);
  const s3 = E.entwurfSammler("Clear Whey"); lege(s3, [WHEY]);
  const e = E.entwurfNach(s3.ids[0]);
  assert.deepEqual([e.entries.length, e.doppelt.length], [0, 1]);
  assert.match(E.entwurfKarteHtml(e.id), /Steht schon im Tag: 25 g Clear Whey/);
  assert.equal(vorschlagBestaetigen(e.id), null);
  E.entwurfTrotzdem(e.id);
  vorschlagBestaetigen(e.id);
  assert.equal(essen().length, 2, "auf Wunsch doch zweimal");
});

test("die Mahlzeit ist vorgewählt, und die Wahl geht vor die Uhrzeit", () => {
  frisch();
  const s = E.entwurfSammler("Steak"); lege(s, [STEAK]);
  assert.equal(E.entwurfNach(s.ids[0]).art, "abendessen");
  vorschlagBestaetigen(s.ids[0]);
  const k = E.entwurfSammler("Clear Whey"); lege(k, [WHEY]);
  assert.equal(E.entwurfNach(k.ids[0]).art, "snack", "klein und nach dem Abendessen");
  const m = E.entwurfSammler("Steak zum Mittagessen"); lege(m, [{ ...STEAK, quantity: "200 g", kcal: 400 }]);
  assert.equal(E.entwurfNach(m.ids[0]).art, "mittagessen");
  E.entwurfArt(m.ids[0], "fruehstueck");
  vorschlagBestaetigen(m.ids[0]);
  const f = mahlzeiten().find((x) => x.art === "fruehstueck");
  assert.ok(f.at < "11:00", `ein Frühstück steht nicht um ${f.at}`);
  assert.equal(mahlzeiten()[0].id, f.id, "in der Reihenfolge des Tages");
});

test("mehrere Mahlzeiten in einem Satz werden mehrere Karten", async () => {
  frisch();
  const r = await ask("zum Frühstück 300 g Skyr, mittags 200 g Reis und 150 g Hähnchen");
  assert.deepEqual(r.entwuerfe.map((id) => E.entwurfNach(id).art), ["fruehstueck", "mittagessen"]);
  assert.deepEqual(essen(), []);
  await ask("ja");
  assert.deepEqual(essen(), ["300 g Skyr", "200 g Reis", "150 g Hähnchenbrust"]);
});

test("Ja, Nein, eine Mahlzeit und eine Korrektur beziehen sich auf die offene Karte", async () => {
  frisch();
  await ask("200 g Reis gegessen");
  await ask("das war Mittagessen");
  let id = store.getChat().at(-1).entwuerfe[0];
  assert.equal(E.entwurfNach(id).art, "mittagessen");
  await ask("nee, 150 g");
  id = store.getChat().at(-1).entwuerfe[0];
  assert.equal(E.entwurfNach(id).entries[0].quantity, "150 g");
  assert.deepEqual(essen(), []);
  await ask("ja passt");
  assert.deepEqual(essen(), ["150 g Reis"]);
  assert.equal(mahlzeiten()[0].art, "mittagessen");
  await ask("lösch das wieder");
  assert.deepEqual(essen(), []);
  await ask("200 g Magerquark gegessen");
  assert.match((await ask("nein")).text, /nichts eingetragen/);
  await ask("ja");
  assert.deepEqual(essen(), [], "nach dem Nein trägt ein Ja nichts ein");
});

test("ein Ja gilt nur direkt unter der Karte", async () => {
  frisch();
  await ask("200 g Reis gegessen");
  await ask("Wie viel Wasser habe ich heute getrunken?");
  await ask("ja");
  assert.deepEqual(essen(), []);
  assert.equal(E.offeneEntwuerfe().length, 1, "der Vorschlag wartet auf der Seite Ernährung");
});

test("kurze Antworten werden erkannt, ganze Sätze gehen an den Coach", () => {
  for (const t of ["ja", "Ja!", "jo passt", "ja bitte eintragen", "trag ein", "Trag das so ein", "ok", "ja wirklich"]) assert.equal(E.antwortLesen(t)?.was, "ja", t);
  for (const t of ["nein", "nee", "doch nicht", "lass es"]) assert.equal(E.antwortLesen(t)?.was, "nein", t);
  assert.equal(E.antwortLesen("nein, das war Frühstück")?.art, "fruehstueck");
  assert.equal(E.antwortLesen("Snack")?.art, "snack");
  for (const t of ["ja aber ohne Reis", "nein es waren 200 g", "ja und trag noch 500 ml Wasser ein", "zum Frühstück Skyr", "was meinst du", ""]) assert.equal(E.antwortLesen(t), null, t);
});

test("ohne Karte trägt die Aktion weiter direkt ein, mit Riegel gegen Doppeltes", async () => {
  frisch();
  const a = buildActions({});
  await a.mahlzeitErfassen("200 g Magerquark");
  await a.mahlzeitErfassen("200 g Magerquark");
  assert.deepEqual(essen(), ["200 g Magerquark"]);
});

test("ein Satz des Modells, der Eingetragenes behauptet, fällt weg", () => {
  assert.equal(textOhneEintrag("Eingetragen, 90 kcal. Trink heute noch ein Glas Wasser.", { modell: true }), "Trink heute noch ein Glas Wasser.");
  assert.equal(textOhneEintrag("Alles eingetragen, super!", { modell: true, nurEssen: true }), "");
});

test("ein Foto ist auch nur ein Vorschlag", async () => {
  frisch();
  const s = E.entwurfSammler("");
  const anbieter = {
    available: true,
    async generateJson() {
      return { beschreibung: "Teller mit Reis", entries: [{ name: "Reis", quantity: "200 g", kcal: 257, proteinG: 5, fatG: 1, carbsG: 57 }], annahme: "Teller 26 cm", sicherheit: "mittel", rueckfrage: "War Öl dabei?" };
    },
  };
  const a = buildActions({ anhaenge: [{ mediaType: "image/jpeg", data: "x" }], anbieter, entwurf: s });
  assert.match(await a.fotoAlsMahlzeit({}), /^Vorschlag, noch nicht eingetragen: Abendessen: 200 g Reis/);
  assert.deepEqual(essen(), []);
  assert.match(E.entwurfKarteHtml(s.ids[0]), /War Öl dabei\?/);
  vorschlagBestaetigen(s.ids[0]);
  assert.deepEqual(essen(), ["200 g Reis"]);
  assert.equal(mahlzeiten()[0].source, "foto");
});
