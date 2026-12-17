import test from "node:test";
import assert from "node:assert/strict";
import { bestesSatz, masseAus } from "./masse.js";

test("masseAus: gültige Angaben, halbe werden ergänzt, Unsinn ist null", () => {
  assert.deepEqual(masseAus({ last: "stufe", menge: "min" }), { last: "stufe", menge: "min" });
  assert.deepEqual(masseAus({ last: "ohne", menge: "Sekunden" }), { last: "ohne", menge: "wdh" });
  assert.deepEqual(masseAus({ menge: "sek" }), { last: "kg", menge: "sek" });
  assert.equal(masseAus({ last: "kuchen", menge: "stunden" }), null);
  assert.equal(masseAus(undefined), null);
});

test("bestesSatz: Plank nach Sekunden, Ergometer nach Stufe, nur gleiche Masse", () => {
  const sek = { last: "ohne", menge: "sek" };
  const log = [
    { datum: "2026-12-01", uebung: "plank", masse: sek, saetze: [{ kg: 0, wdh: 0, menge: 45, rir: null }, { kg: 0, wdh: 0, menge: 60, rir: null }] },
    { datum: "2026-12-08", uebung: "plank", masse: sek, saetze: [{ kg: 0, wdh: 0, menge: 55, rir: null }] },
    { datum: "2026-12-09", uebung: "plank", masse: { last: "ohne", menge: "min" }, saetze: [{ kg: 0, wdh: 0, menge: 2, rir: null }] },
  ];
  const b = bestesSatz(log, "plank", sek);
  assert.equal(b.satz.menge, 60);
  assert.equal(b.datum, "2026-12-01");
  const erg = { last: "stufe", menge: "min" };
  const log2 = [
    { datum: "2026-12-01", uebung: "erg", masse: erg, saetze: [{ kg: 0, wdh: 0, menge: 30, last: 10, rir: null }] },
    { datum: "2026-12-05", uebung: "erg", masse: erg, saetze: [{ kg: 0, wdh: 0, menge: 20, last: 12, rir: null }] },
  ];
  assert.equal(bestesSatz(log2, "erg", erg).satz.last, 12);
  assert.equal(bestesSatz(log2, "erg", { last: "kg", menge: "wdh" }), null);
});
