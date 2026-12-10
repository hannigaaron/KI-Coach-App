import test from "node:test";
import assert from "node:assert/strict";

class SpeicherAttrappe {
  constructor() { this.inhalt = new Map(); }
  get length() { return this.inhalt.size; }
  key(i) { return [...this.inhalt.keys()][i] ?? null; }
  getItem(k) { return this.inhalt.has(k) ? this.inhalt.get(k) : null; }
  setItem(k, v) { this.inhalt.set(String(k), String(v)); }
  removeItem(k) { this.inhalt.delete(k); }
  clear() { this.inhalt.clear(); }
}
globalThis.localStorage = new SpeicherAttrappe();

const { store } = await import("./storage.js");
const { bearbeitbar, terminAendern, terminAnlegen, terminLoeschen, terminHerkunft } = await import("./kalender-bearbeiten.js");

const morgen = (h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(h, m, 0, 0); return d.getTime(); };
let aufrufe = [];
function lage({ nativ }) {
  localStorage.clear();
  aufrufe = [];
  store.setSettings({ appleKalender: nativ });
  store.setKalender({ quellen: [], termine: [] });
  if (nativ) {
    globalThis.Capacitor = {
      isNativePlatform: () => true,
      nativePromise: async (plugin, methode, daten) => {
        aufrufe.push({ methode, daten });
        if (methode === "termine") return { termine: [] };
        if (methode === "anlegen") return { eid: "neu-1" };
        return { ok: true };
      },
    };
  } else delete globalThis.Capacitor;
}

test("Ohne iPhone: anlegen, ändern, löschen und zurücknehmen bleiben in daevo", async () => {
  lage({ nativ: false });
  const a = await terminAnlegen({ titel: "  Zahnarzt ", von: morgen(10), bis: morgen(11) });
  assert.ok(a.ok, a.text);
  let liste = store.getKalender().termine;
  assert.equal(liste.length, 1);
  assert.equal(liste[0].titel, "Zahnarzt");
  assert.equal(terminHerkunft(liste[0]), "lokal");

  const g = await terminAendern(liste[0], { titel: "Zahnarzt Dr. Weiß", von: morgen(11), bis: morgen(12) });
  assert.ok(g.ok, g.text);
  liste = store.getKalender().termine;
  assert.equal(liste[0].titel, "Zahnarzt Dr. Weiß");
  assert.equal(liste[0].von, morgen(11));
  await g.undo();
  assert.equal(store.getKalender().termine[0].von, morgen(10));

  const w = await terminLoeschen(store.getKalender().termine[0]);
  assert.ok(w.ok);
  assert.equal(store.getKalender().termine.length, 0);
  await w.undo();
  assert.equal(store.getKalender().termine.length, 1);
});

test("Prüfung: leerer Titel, Ende vor Beginn, mehr als ein Tag", async () => {
  lage({ nativ: false });
  assert.match((await terminAnlegen({ titel: " ", von: morgen(10), bis: morgen(11) })).text, /Titel/);
  assert.match((await terminAnlegen({ titel: "X", von: morgen(11), bis: morgen(10) })).text, /Ende/);
  assert.match((await terminAnlegen({ titel: "X", von: morgen(10), bis: morgen(10) + 30 * 3600000 })).text, /einen Tag/);
  assert.equal(store.getKalender().termine.length, 0);
});

test("Fremder Termin aus einer Datei lässt sich nicht ändern und sagt warum", async () => {
  lage({ nativ: false });
  const t = { uid: "f", titel: "Kunde", von: morgen(9), bis: morgen(10), quelle: "Google Kalender" };
  const f = bearbeitbar(t);
  assert.equal(f.ja, false);
  assert.match(f.grund, /Google Kalender/);
  assert.equal((await terminAendern(t, { titel: "X" })).ok, false);
  assert.equal((await terminLoeschen(t)).ok, false);
});

test("Mit iPhone geht alles über das Plugin, mit Bestätigung für fremde Termine", async () => {
  lage({ nativ: true });
  const a = await terminAnlegen({ titel: "Call", von: morgen(14), bis: morgen(15), ort: "Zoom" });
  assert.ok(a.ok, a.text);
  const an = aufrufe.find((x) => x.methode === "anlegen");
  assert.equal(an.daten.titel, "Call");
  assert.equal(an.daten.ort, "Zoom");

  const fremd = { uid: "e", eid: "e1", titel: "Kunde Müller", von: morgen(9), bis: morgen(10), schreibbar: true };
  const g = await terminAendern(fremd, { von: morgen(10), bis: morgen(11) });
  assert.ok(g.ok, g.text);
  const ae = aufrufe.find((x) => x.methode === "aendern");
  assert.equal(ae.daten.bestaetigt, true);
  assert.equal(ae.daten.eid, "e1");
  assert.equal(ae.daten.von, morgen(10));

  const w = await terminLoeschen(fremd);
  assert.ok(w.ok);
  assert.equal(aufrufe.find((x) => x.methode === "loeschen").daten.bestaetigt, true);

  const nurLesen = { uid: "l", eid: "l1", titel: "Feiertag", von: morgen(9), bis: morgen(10), schreibbar: false };
  assert.equal(bearbeitbar(nurLesen).ja, false);
});
