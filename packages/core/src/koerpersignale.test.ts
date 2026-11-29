import { test } from "node:test";
import assert from "node:assert/strict";
import { koerperlage, signalVon, koerperlageText } from "./koerpersignale.js";

const HEUTE = "2026-11-24";
function tage(n: number, f: (i: number) => Record<string, number>) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(`${HEUTE}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - i);
    return { tag: d.toISOString().slice(0, 10), ...f(i) };
  });
}

test("ohne sieben Tage eigenen Schnitt gibt es keine Lage", () => {
  assert.equal(koerperlage(tage(4, () => ({ hrv: 60, ruhepuls: 55 })), HEUTE).stufe, "offen");
});

test("HRV deutlich unter und Ruhepuls über dem Schnitt heisst angespannt", () => {
  const t = tage(20, (i) => (i === 0 ? { hrv: 45, ruhepuls: 62 } : { hrv: 60, ruhepuls: 55 }));
  const l = koerperlage(t, HEUTE);
  assert.equal(l.stufe, "angespannt");
  assert.equal(signalVon(t, "ruhepuls", HEUTE)!.abweichung, 7);
  assert.match(koerperlageText(l), /keine Stressmessung/);
});

test("HRV über dem Schnitt heisst entspannt, gleich heisst im Rahmen", () => {
  assert.equal(koerperlage(tage(20, (i) => (i === 0 ? { hrv: 70, ruhepuls: 54 } : { hrv: 60, ruhepuls: 55 })), HEUTE).stufe, "entspannt");
  assert.equal(koerperlage(tage(20, () => ({ hrv: 60, ruhepuls: 55 })), HEUTE).stufe, "im_rahmen");
});

test("ein Wert von gestern zählt, wenn heute noch keiner da ist", () => {
  const t = tage(20, (i) => (i === 0 ? ({} as Record<string, number>) : { hrv: 60 }));
  assert.equal(signalVon(t, "hrv", HEUTE)!.tag, "2026-11-23");
});

test("HRV wird mit Tagen derselben Zyklusphase verglichen", () => {
  // Zyklus von 28 Tagen: Tage 15 bis 28 sind Lutealphase mit niedriger HRV.
  const phaseVon = (tag: string) => {
    const i = Math.round((Date.parse(`${HEUTE}T12:00:00Z`) - Date.parse(`${tag}T12:00:00Z`)) / 86400000);
    return (i % 28) < 14 ? "luteal" : "follikel";
  };
  const t = tage(100, (i) => ({ hrv: (i % 28) < 14 ? 40 : 60 }));
  // Heute ist Lutealphase mit 40: gegen alle Tage wäre das 20 Prozent unter dem Schnitt, in der Phase ist es normal.
  const ohne = signalVon(t, "hrv", HEUTE)!;
  const mit = signalVon(t, "hrv", HEUTE, phaseVon)!;
  assert.equal(mit.phase, "luteal");
  assert.equal(mit.basis, 40);
  assert.equal(mit.richtung, "im_rahmen");
  assert.notEqual(ohne.richtung, "im_rahmen");
  assert.match(koerperlageText({ stufe: "im_rahmen", punkte: 0, signale: [mit], text: "" }), /in dieser Zyklusphase/);
});

test("ohne sieben Tage derselben Phase gilt der Schnitt der 28 Tage", () => {
  const t = tage(30, () => ({ hrv: 50 }));
  const s = signalVon(t, "hrv", HEUTE, () => "luteal")!;
  assert.equal(s.phase, "luteal");
  const wenig = signalVon(tage(30, () => ({ hrv: 50 })), "hrv", HEUTE, (tag) => (tag === HEUTE ? "luteal" : "follikel"))!;
  assert.equal(wenig.phase, undefined);
  assert.equal(wenig.basis, 50);
});
