import test from "node:test";
import assert from "node:assert/strict";
import { blockLayout, minutenAusPixel, monatHtml, montagVon, plus, rasterHtml, termineAmTag, titelFuer, weiter, zeitpunkt, STUNDE_PX } from "./kalender-raster.js";

const T = (tag, h, m = 0) => new Date(`${tag}T00:00:00`).setHours(h, m, 0, 0);

test("Montag, Titel und Schritte je Ansicht", () => {
  assert.equal(montagVon("2026-12-10"), "2026-12-07");
  assert.equal(montagVon("2026-12-13"), "2026-12-07");
  assert.equal(titelFuer("tag", "2026-12-10"), "Do. 10. Dezember");
  assert.equal(titelFuer("woche", "2026-12-10"), "7. bis 13. Dezember");
  assert.equal(titelFuer("monat", "2026-12-10"), "Dezember 2026");
  assert.equal(weiter("woche", "2026-12-10", 1), "2026-12-17");
  assert.equal(weiter("monat", "2026-12-31", 1), "2027-01-01");
  assert.equal(weiter("tag", "2026-12-10", -1), "2026-12-09");
});

test("Termine am Tag: ganztägig und Geburtstage getrennt, über Mitternacht an beiden Tagen", () => {
  const t = [
    { uid: "a", titel: "Zoe Geburtstag", von: T("2026-12-10", 0), bis: T("2026-12-11", 0) },
    { uid: "b", titel: "Call", von: T("2026-12-10", 9), bis: T("2026-12-10", 10) },
    { uid: "c", titel: "Nachtschicht", von: T("2026-12-10", 22), bis: T("2026-12-11", 1) },
  ];
  const heute = termineAmTag(t, "2026-12-10");
  assert.deepEqual(heute.ganz.map((x) => x.uid), ["a"]);
  assert.deepEqual(heute.zeit.map((x) => x.uid), ["b", "c"]);
  assert.deepEqual(termineAmTag(t, "2026-12-11").zeit.map((x) => x.uid), ["c"]);
});

test("Überlappende Termine bekommen Spalten nebeneinander, getrennte bleiben breit", () => {
  const z = [
    { uid: "a", titel: "A", von: T("2026-12-10", 9), bis: T("2026-12-10", 11) },
    { uid: "b", titel: "B", von: T("2026-12-10", 10), bis: T("2026-12-10", 12) },
    { uid: "c", titel: "C", von: T("2026-12-10", 13), bis: T("2026-12-10", 14) },
  ];
  const b = blockLayout(z, "2026-12-10");
  assert.equal(b[0].spalten, 2);
  assert.equal(b[1].spalten, 2);
  assert.notEqual(b[0].spalte, b[1].spalte);
  assert.equal(b[2].spalten, 1);
  assert.equal(b[2].von, 13 * 60);
});

test("Ein Termin über Mitternacht endet im Raster um 24 Uhr, ein kurzer hat Mindesthöhe", () => {
  const b = blockLayout([{ uid: "n", titel: "N", von: T("2026-12-10", 23), bis: T("2026-12-11", 2) }, { uid: "k", titel: "K", von: T("2026-12-10", 8), bis: T("2026-12-10", 8, 5) }], "2026-12-10");
  assert.equal(b.find((x) => x.t.uid === "n").bis, 1440);
  const k = b.find((x) => x.t.uid === "k");
  assert.ok(k.bis - k.von >= 20);
});

test("Pixel und Minuten: auf Viertelstunden gerundet, Zeitpunkt in Ortszeit", () => {
  assert.equal(minutenAusPixel(STUNDE_PX * 9), 9 * 60);
  assert.equal(minutenAusPixel(STUNDE_PX * 9 + 5), 9 * 60);
  assert.equal(minutenAusPixel(STUNDE_PX * 9 + 12), 9 * 60 + 15);
  assert.equal(minutenAusPixel(-30), 0);
  assert.equal(zeitpunkt("2026-12-10", 9 * 60 + 30), T("2026-12-10", 9, 30));
});

test("Raster: Tag mit einer, Woche mit sieben Spalten, Titel escaped, Jetzt Linie nur heute", () => {
  const t = [{ uid: "x", titel: "<img onerror=1>", von: T("2026-12-10", 9), bis: T("2026-12-10", 10), daevo: true }];
  const tag = rasterHtml(["2026-12-10"], t, { heute: "2026-12-10", jetzt: T("2026-12-10", 12) });
  assert.equal((tag.match(/data-kr-spalte=/g) || []).length, 1);
  assert.ok(!tag.includes("<img onerror"));
  assert.match(tag, /kr-jetzt/);
  const tage = Array.from({ length: 7 }, (_, i) => plus("2026-12-07", i));
  const woche = rasterHtml(tage, t, { heute: "2026-12-10" });
  assert.equal((woche.match(/data-kr-spalte=/g) || []).length, 7);
  assert.equal((woche.match(/kr-jetzt/g) || []).length, 1);
  assert.match(woche, /kr-kopf/);
  assert.ok(!rasterHtml(["2026-12-11"], t, { heute: "2026-12-10" }).includes("kr-jetzt"));
});

test("Monat: ein Feld je Tag, Punkte nach Herkunft, Wochen so viele wie nötig", () => {
  const t = [{ uid: "a", titel: "A", von: T("2026-12-10", 9), bis: T("2026-12-10", 10), quelle: "daevo" }];
  const h = monatHtml("2026-12-10", t, { heute: "2026-12-10", gewaehlt: "2026-12-10" });
  assert.match(h, /data-kr-tag="2026-12-10"/);
  assert.match(h, /kr-p kr-lokal/);
  const zellen = (h.match(/kr-zelle/g) || []).length;
  assert.ok(zellen === 35 || zellen === 42, `Zellen: ${zellen}`);
  assert.equal(zellen % 7, 0);
});
