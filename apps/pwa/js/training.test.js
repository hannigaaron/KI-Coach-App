import test from "node:test";
import assert from "node:assert/strict";
import { abdeckungsLuecken, einheitHaeltZns, positionFuer, reizVon, uebungsplanBauen } from "@daevo/core";
import { UEBUNGEN } from "./uebungen-daten.js";
import { STANDARD_WUNSCH, aktualisierungHtml, planFuer, planPruefen, verlaufHtml } from "./plaene.js";
import {
  FREI_TITEL, auswahlHtml, auswahlListe, entwurfFrei, uebungHinzu, uebungRaus, uebungVerschieben,
  entwurfAbschliessen, entwurfBegonnen, entwurfNeu, entwurfTauschen, ersatzVorschlaege, satzAbhaken, satzDazu, satzSetzen,
  trainingHtml, zahlAus,
  supersatzWeiter, masseSetzen, satzText, standardMasse,
} from "./training.js";
import { abschlussDaten, abschlussHtml } from "./abschluss.js";

const HEUTE = "2026-10-21";
const plan = { ...planFuer({ tage: 3, minuten: 60, niveau: "intermediate", ziel: "muskel" }), gespeichertAm: "2026-08-01T10:00:00Z" };
const nachId = new Map(UEBUNGEN.map((u) => [u.id, u]));

test("Zahlen mit Komma werden gelesen, leer bleibt leer", () => {
  assert.equal(zahlAus("62,5"), 62.5);
  assert.equal(zahlAus(""), null);
  assert.equal(zahlAus("abc"), null);
  assert.equal(zahlAus("0"), 0);
});

test("Der Entwurf übernimmt die Werte vom letzten Mal", () => {
  const id = plan.einheiten[0].positionen[0].id;
  const log = [{ datum: "2026-10-14", uebung: id, einheit: "Ganzkörper A", saetze: [{ kg: 60, wdh: 7, rir: 2 }, { kg: 50, wdh: 6, rir: 3 }] }];
  const e = entwurfNeu(plan, 0, log, HEUTE, "2026-10-21T17:00:00Z");
  const s = e.uebungen[0].saetze;
  assert.equal(s[0].kg, 60);
  assert.equal(s[1].kg, 50);
  assert.equal(s[0].rir, plan.einheiten[0].positionen[0].reserve);
  assert.ok(!entwurfBegonnen(e));
  const html = trainingHtml(e, log);
  assert.ok(html.includes("RIR") && !html.includes("10RM"));
  assert.ok(html.includes(">60<") || html.includes('value="60"'));
});

test("Nur abgehakte Sätze gehen ins Protokoll, und doppeltes Beenden zählt einmal", () => {
  let e = entwurfNeu(plan, 0, [], HEUTE, "2026-10-21T17:00:00Z");
  e = satzSetzen(e, 0, 0, "kg", 62.5);
  e = satzSetzen(e, 0, 0, "wdh", 8);
  e = satzSetzen(e, 0, 0, "rir", 2);
  e = satzAbhaken(e, 0, 0);
  e = satzDazu(e, 0);
  assert.equal(e.uebungen[0].saetze.length, plan.einheiten[0].positionen[0].saetze + 1);
  assert.ok(entwurfBegonnen(e));
  const r = entwurfAbschliessen(e, [], Date.parse("2026-10-21T18:05:00Z"));
  assert.equal(r.eintraege.length, 1);
  assert.deepEqual(r.eintraege[0].saetze, [{ kg: 62.5, wdh: 8, rir: 2 }]);
  assert.equal(r.minuten, 65);
  const zweimal = entwurfAbschliessen(e, r.log, Date.parse("2026-10-21T18:05:00Z"));
  assert.equal(zweimal.log.length, 1);
});

test("Ersetzen schlägt dieselbe Bewegung vor und ändert den Plan", () => {
  const p = plan.einheiten[0].positionen[0];
  const vorschlaege = ersatzVorschlaege(plan, 0, p.id);
  assert.ok(vorschlaege.length > 0 && vorschlaege.length <= 3);
  for (const v of vorschlaege) assert.equal(v.pattern, nachId.get(p.id).pattern);
  const e = entwurfNeu(plan, 0, [], HEUTE);
  const r = entwurfTauschen(e, plan, 0, vorschlaege[0].id, []);
  assert.equal(r.entwurf.uebungen[0].id, vorschlaege[0].id);
  assert.equal(r.plan.einheiten[0].positionen[0].id, vorschlaege[0].id);
  assert.equal(r.plan.einheiten[0].positionen[0].saetze, p.saetze);
});

test("Nach acht Wochen tauscht der Plan Festgefahrenes und bietet den alten Stand an", () => {
  const ids = plan.einheiten.flatMap((e) => e.positionen.map((p) => p.id));
  const log = [];
  for (let w = 0; w < 8; w++) {
    const datum = new Date(Date.UTC(2026, 7, 3 + w * 7)).toISOString().slice(0, 10);
    log.push({ datum, uebung: ids[0], saetze: [{ kg: 60 + w * 2.5, wdh: 8, rir: 2 }] });
    log.push({ datum, uebung: ids[1], saetze: [{ kg: 50, wdh: 8, rir: 2 }] });
  }
  const neu = planPruefen(plan, log, HEUTE);
  assert.ok(neu);
  const neueIds = neu.einheiten.flatMap((e) => e.positionen.map((p) => p.id));
  assert.ok(neueIds.includes(ids[0]));
  assert.ok(!neu.einheiten[0].positionen.some((p) => p.id === ids[1]));
  assert.ok(neu.aktualisierung.vorher);
  for (const e of neu.einheiten) assert.ok(einheitHaeltZns(e.positionen.map((p) => p.id)));
  assert.ok(aktualisierungHtml(neu, HEUTE).includes("Alten Plan behalten"));
  assert.equal(planPruefen({ ...plan, gespeichertAm: "2026-10-01T10:00:00Z" }, log, HEUTE), null);
});

test("Kein echter Plan stellt schweres Kreuzheben und schwere Kniebeugen in eine Einheit", () => {
  for (const tage of [1, 2, 3, 4, 5]) for (const minuten of [30, 45, 60, 75, 90]) for (const niveau of ["beginner", "intermediate", "advanced"]) {
    for (let variante = 0; variante < 4; variante++) {
      for (const e of planFuer({ tage, minuten, niveau, ziel: "kraft", variante }).einheiten) {
        assert.ok(einheitHaeltZns(e.positionen.map((p) => p.id)), `${tage}/${minuten}/${niveau} ${e.titel}`);
      }
    }
  }
});

test("Freies Training: Übungen dazu, Sätze abhaken, speichern unter eigenem Titel", () => {
  let e = entwurfFrei(HEUTE, "2026-10-21T17:00:00Z");
  assert.equal(e.uebungen.length, 0);
  assert.ok(trainingHtml(e, []).includes("Freies Training ohne Plan"));
  e = uebungHinzu(e, "bankdruecken", []);
  e = uebungHinzu(e, "klimmzug", []);
  assert.equal(e.uebungen.length, 2);
  assert.equal(e.aktiv, 1);
  assert.ok(e.uebungen[0].saetze.length >= 2);
  // Dieselbe Übung nochmal springt nur zu ihr.
  assert.equal(uebungHinzu(e, "bankdruecken", []).uebungen.length, 2);
  e = satzSetzen(e, 0, 0, "kg", 80);
  e = satzSetzen(e, 0, 0, "wdh", 8);
  e = satzAbhaken(e, 0, 0);
  const r = entwurfAbschliessen(e, [], Date.parse("2026-10-21T17:45:00Z"));
  assert.equal(r.eintraege.length, 1);
  assert.equal(r.eintraege[0].einheit, FREI_TITEL);
  assert.equal(r.minuten, 45);
  assert.equal(uebungRaus(e, 1).uebungen.length, 1);
});

test("Beim nächsten freien Training kommen die Sätze vom letzten Mal", () => {
  const log = [{ datum: "2026-10-14", uebung: "bankdruecken", einheit: FREI_TITEL, saetze: [{ kg: 80, wdh: 8, rir: 2 }, { kg: 80, wdh: 7, rir: 1 }, { kg: 75, wdh: 8, rir: 1 }, { kg: 75, wdh: 8, rir: 1 }] }];
  const e = uebungHinzu(entwurfFrei(HEUTE), "bankdruecken", log);
  assert.equal(e.uebungen[0].saetze.length, 4);
  assert.equal(e.uebungen[0].saetze[2].kg, 75);
});

test("Die Auswahl findet über den Namen und zeigt zuletzt Gemachtes zuerst", () => {
  const log = [{ datum: "2026-10-14", uebung: "klimmzug", saetze: [{ kg: 0, wdh: 8, rir: 2 }] }];
  const leer = auswahlListe("", entwurfFrei(HEUTE), log);
  assert.equal(leer[0].id, "klimmzug");
  assert.ok(leer[0].zuletzt);
  const bank = auswahlListe("bankdrücken", entwurfFrei(HEUTE), log);
  // Die Brustpresse heisst im Studio auch "Bankdrücken Maschine" und trifft über ihren Alias.
  assert.ok(bank.length > 0 && bank.every((u) => /bank/i.test([u.name, ...(u.alias ?? [])].join(" "))));
  const ohne = auswahlListe("bankdrücken", uebungHinzu(entwurfFrei(HEUTE), "bankdruecken", []), log);
  assert.ok(!ohne.some((u) => u.id === "bankdruecken"));
});

test("Der Verlauf zeigt gespeicherte Trainings mit Sätzen, neuestes zuerst", () => {
  const log = [
    { datum: "2026-10-14", uebung: "bankdruecken", einheit: FREI_TITEL, saetze: [{ kg: 80, wdh: 8, rir: 2 }] },
    { datum: "2026-10-20", uebung: "klimmzug", einheit: "Ganzkörper A", saetze: [{ kg: 0, wdh: 8, rir: null }, { kg: 0, wdh: 7, rir: 1 }] },
  ];
  const html = verlaufHtml(log);
  assert.ok(html.indexOf("Ganzkörper A") < html.indexOf(FREI_TITEL));
  assert.ok(html.includes("80 kg × 8, 2 RIR"));
  assert.ok(html.includes("1 Übung, 2 Sätze"));
  assert.equal(verlaufHtml([]), "");
});

/* ---------- Fokus und Training für heute, gegen die echte Datenbank ---------- */

import { einzeltrainingBauen, fehlendePartien, wocheTrainiert } from "@daevo/core";
import { heuteEinheit, heuteVorschlag } from "./plaene.js";

const partieVon = (id) => {
  const u = nachId.get(id);
  if (u.pattern.startsWith("core_")) return "rumpf";
  return { elbow_flexion: "arme", elbow_extension: "arme", hip_dominant: "po", hip_abd_add: "po" }[u.pattern] ?? u.gruppe;
};

test("Fokus Arme: in jeder Oberkörpereinheit kommen die Arme zuerst, danach schwer vor leicht", () => {
  const plan = uebungsplanBauen({ tage: 4, minuten: 60, niveau: "intermediate", ziel: "muskel", fokus: ["arme"] }, UEBUNGEN);
  for (const e of plan.einheiten.filter((x) => x.titel.startsWith("Oberkörper"))) {
    const partien = e.positionen.map((p) => partieVon(p.id));
    const letzteArm = partien.lastIndexOf("arme");
    assert.ok(letzteArm >= 0, e.titel);
    assert.ok(partien.slice(0, letzteArm + 1).every((x) => x === "arme"), `${e.titel}: ${partien.join(",")}`);
    const rest = e.positionen.slice(letzteArm + 1).map((p) => nachId.get(p.id).mechanics);
    const ersteIso = rest.indexOf("isolation");
    if (ersteIso >= 0) assert.ok(!rest.slice(ersteIso).includes("compound"), e.titel);
  }
  // Am Beintag keine Armübung.
  for (const e of plan.einheiten.filter((x) => x.titel.startsWith("Unterkörper"))) {
    assert.ok(!e.positionen.some((p) => partieVon(p.id) === "arme"), e.titel);
  }
  assert.ok(plan.hinweise.some((h) => h.includes("Dein Fokus: Arme")));
});

test("Fokus Arme in 45 Minuten: Bizeps und Trizeps je 2 bis 3 Sätze vorn, die Beine geben die Zeit", () => {
  for (const niveau of ["beginner", "intermediate", "advanced"]) {
    for (const tage of [1, 2, 3]) {
      const plan = uebungsplanBauen({ tage, minuten: 45, niveau, ziel: "muskel", fokus: ["arme"] }, UEBUNGEN);
      const ohne = uebungsplanBauen({ tage, minuten: 45, niveau, ziel: "muskel" }, UEBUNGEN);
      plan.einheiten.forEach((e, i) => {
        const muster = e.positionen.map((p) => nachId.get(p.id).pattern);
        const bizeps = e.positionen[muster.indexOf("elbow_flexion")];
        const trizeps = e.positionen[muster.indexOf("elbow_extension")];
        assert.ok(bizeps && trizeps, `${niveau} ${tage} ${e.titel}`);
        for (const p of [bizeps, trizeps]) assert.ok(p.saetze >= 2 && p.saetze <= 3, `${p.name} ${p.saetze}`);
        assert.deepEqual(e.positionen.slice(0, 2).map((p) => partieVon(p.id)), ["arme", "arme"]);
        assert.ok(e.dauerMin <= 45, `${e.titel} ${e.dauerMin}`);
        // Mindestens eine Beinübung bleibt, und Drücken und Ziehen behalten ihre Sätze.
        assert.ok(e.positionen.some((p) => ["beine", "po"].includes(partieVon(p.id))), e.titel);
        const satz = (pl, f) => pl.positionen.filter((p) => f(partieVon(p.id))).reduce((s, p) => s + p.saetze, 0);
        const oben = (x) => ["brust", "ruecken", "schultern"].includes(x);
        assert.ok(satz(e, oben) >= satz(ohne.einheiten[i], oben) - 1, e.titel);
      });
      assert.ok(plan.hinweise.some((h) => h.includes("Bizeps und Trizeps")));
      assert.ok(!plan.hinweise.some((h) => h.includes("nur Grundübungen")));
    }
  }
});

test("Fokus Core bleibt am Ende", () => {
  const plan = uebungsplanBauen({ tage: 3, minuten: 60, niveau: "intermediate", ziel: "muskel", fokus: ["rumpf"] }, UEBUNGEN);
  for (const e of plan.einheiten) {
    const partien = e.positionen.map((p) => partieVon(p.id));
    const erste = partien.indexOf("rumpf");
    if (erste >= 0) assert.ok(partien.slice(erste).every((x) => x === "rumpf"), e.titel);
  }
});

test("30 Minuten Beine und Core: Grundübungen für die Beine, Core am Ende, passt in die Zeit", () => {
  const e = einzeltrainingBauen({ minuten: 30, gruppen: ["beine", "rumpf"], niveau: "intermediate", ziel: "muskel" }, UEBUNGEN);
  assert.ok(e.dauerMin <= 30);
  const partien = e.positionen.map((p) => partieVon(p.id));
  assert.equal(partien[partien.length - 1], "rumpf");
  assert.ok(nachId.get(e.positionen[0].id).mechanics === "compound");
  assert.ok(!partien.includes("brust") && !partien.includes("arme"));
  assert.ok(einheitHaeltZns(e.positionen.map((p) => p.id)));
});

test("Jede Zeit und jede Partie ergibt eine Einheit, die in die Zeit passt und die Regeln hält", () => {
  for (const minuten of [20, 30, 45, 60, 75, 90]) for (const g of ["beine", "po", "brust", "ruecken", "schultern", "arme", "rumpf"]) {
    for (const niveau of ["beginner", "intermediate"]) {
      const e = einzeltrainingBauen({ minuten, gruppen: [g], niveau, ziel: "muskel" }, UEBUNGEN);
      assert.ok(e && e.positionen.length, `${minuten}/${g}/${niveau}`);
      assert.ok(e.dauerMin <= minuten + 5, `${minuten}/${g}/${niveau}: ${e.dauerMin}`);
      assert.ok(einheitHaeltZns(e.positionen.map((p) => p.id)));
    }
  }
  assert.equal(einzeltrainingBauen({ minuten: 30, gruppen: [], niveau: "intermediate", ziel: "muskel" }, UEBUNGEN), null);
});

test("Nach Push und Pull schlägt daevo Beine, Po und Core vor", () => {
  const log = [
    { datum: "2026-10-19", uebung: "bankdruecken", saetze: [{}, {}, {}] },
    { datum: "2026-10-19", uebung: "arnold-press", saetze: [{}] },
    { datum: "2026-10-19", uebung: "trizeps-druecken-kabel", saetze: [{}] },
    { datum: "2026-10-20", uebung: "klimmzug", saetze: [{}] },
    { datum: "2026-10-20", uebung: "langhantel-curl", saetze: [{}] },
    { datum: "2026-10-12", uebung: "kniebeuge-langhantel", saetze: [{}] },
  ];
  assert.deepEqual(fehlendePartien(wocheTrainiert(log, UEBUNGEN, HEUTE)), ["beine", "po", "rumpf"]);
  const v = heuteVorschlag(log, HEUTE);
  assert.deepEqual(v.gruppen, ["beine", "po", "rumpf"]);
  assert.ok(v.text.includes("Noch offen: Beine, Po, Core"));
  assert.deepEqual(heuteVorschlag([], HEUTE).gruppen, []);
  const e = heuteEinheit({ minuten: 30, gruppen: v.gruppen, variante: 0 }, { niveau: "intermediate", ziel: "muskel" });
  assert.ok(e.dauerMin <= 30);
});

test("Steigerung übernehmen setzt nur offene Sätze", async () => {
  const { steigerungUebernehmen } = await import("./training.js");
  const entwurf = { aktiv: 0, uebungen: [{ id: "x", saetze: [{ kg: 80, wdh: 10, rir: 2, fertig: true }, { kg: 80, wdh: 10, rir: 2, fertig: false }] }] };
  const neu = steigerungUebernehmen(entwurf, 0, { art: "gewicht", kg: 82.5, wdh: 6, text: "" });
  assert.deepEqual(neu.uebungen[0].saetze.map((x) => [x.kg, x.wdh]), [[80, 10], [82.5, 6]]);
  // Ohne Kilo im Vorschlag bleibt das Gewicht.
  const ohne = steigerungUebernehmen(entwurf, 0, { art: "wdh", kg: null, wdh: 11, text: "" });
  assert.deepEqual(ohne.uebungen[0].saetze[1], { kg: 80, wdh: 11, rir: 2, fertig: false });
});

test("Push ohne Curl und hintere Schulter, Pull mit hinterer Schulter und ohne Trizeps", () => {
  const W = { minuten: 75, niveau: "advanced", ziel: "muskel", ort: "studio", beschwerden: [], meiden: [], fokus: [] };
  const muster = (e) => e.positionen.map((p) => UEBUNGEN.find((u) => u.id === p.id).pattern);
  const push = einzeltrainingBauen({ ...W, gruppen: ["brust", "schultern", "trizeps"] }, UEBUNGEN);
  const pull = einzeltrainingBauen({ ...W, gruppen: ["ruecken", "bizeps"] }, UEBUNGEN);
  assert.ok(!muster(push).includes("elbow_flexion"), muster(push).join(","));
  assert.ok(!push.positionen.some((p) => p.id === "face-pull"), push.positionen.map((p) => p.id).join(","));
  assert.ok(!muster(pull).includes("elbow_extension"), muster(pull).join(","));
  assert.ok(pull.positionen.some((p) => UEBUNGEN.find((u) => u.id === p.id).primaryMuscles.some((m) => /hintere Schulter/.test(m)) || p.id === "face-pull"));
});

test("60 Minuten Arme füllen die Zeit und treffen alle Köpfe", () => {
  const e = einzeltrainingBauen({ minuten: 60, gruppen: ["bizeps", "trizeps"], niveau: "intermediate", ziel: "muskel" }, UEBUNGEN);
  const muster = e.positionen.map((p) => UEBUNGEN.find((u) => u.id === p.id).pattern);
  assert.ok(muster.filter((m) => m === "elbow_flexion").length >= 3);
  assert.ok(muster.filter((m) => m === "elbow_extension").length >= 2);
  assert.equal(new Set(e.positionen.map((p) => p.id)).size, e.positionen.length, "keine Übung doppelt");
  assert.ok(e.dauerMin >= 45, `nur ${e.dauerMin} Minuten`);
});

test("Wer eine Partie nennt, bekommt sie ganz: Latissimus und oberer Rücken, alle Köpfe, obere Brust", () => {
  const erwartet = { ruecken: ["lat", "oben"], bizeps: ["kurz", "lang", "brachialis"], trizeps: ["kurz", "lang"], brust: ["mitte", "oben"] };
  for (const minuten of [30, 45, 60, 75, 90]) {
    for (const gruppen of [["ruecken", "bizeps"], ["brust", "schultern", "trizeps"], ["ruecken"], ["bizeps", "trizeps"], ["brust"], ["ruecken", "bizeps", "schultern"]]) {
      // Drei Partien mit je zwei bis drei Übungen passen in 30 Minuten nicht.
      if (minuten < 45 && gruppen.length > 2) continue;
      const e = einzeltrainingBauen({ minuten, gruppen, niveau: "intermediate", ziel: "muskel" }, UEBUNGEN);
      const reize = {};
      for (const p of e.positionen) { const r = reizVon(nachId.get(p.id)); if (r) (reize[r.familie] ??= new Set()).add(r.reiz); }
      for (const g of gruppen) for (const f of Object.keys(erwartet).filter((k) => k === g)) {
        for (const r of erwartet[f]) assert.ok(reize[f]?.has(r), `${minuten}/${gruppen}: ${f} ohne ${r}: ${e.positionen.map((p) => p.id)}`);
      }
      assert.ok(e.dauerMin <= minuten + 5, `${minuten}/${gruppen}: ${e.dauerMin}`);
    }
  }
});

test("Fehlt einer selbst diktierten Einheit ein Teil des Muskels, sagt die App es und ändert nichts", () => {
  const luecken = abdeckungsLuecken(["t-bar-rudern", "face-pull", "incline-curl", "curl-kabel-liegend"], UEBUNGEN);
  assert.ok(luecken.includes("Latissimus"), luecken.join(","));
  assert.ok(!luecken.includes("oberer Rücken"));
  assert.ok(luecken.includes("Brachialis"));
  assert.ok(!luecken.includes("langer Kopf des Bizeps"));
  assert.deepEqual(abdeckungsLuecken(["bankdruecken"], UEBUNGEN), ["obere Brust"]);
  // Ohne Bizeps in der Einheit gibt es keine Lücke im Bizeps.
  assert.deepEqual(abdeckungsLuecken(["kniebeuge-langhantel"], UEBUNGEN), []);
});

test("Über die Woche kommen alle Köpfe des Bizeps vor", () => {
  const plan = uebungsplanBauen({ tage: 5, minuten: 75, niveau: "intermediate", ziel: "muskel" }, UEBUNGEN);
  const koepfe = new Set(plan.einheiten.flatMap((e) => e.positionen).map((p) => reizVon(nachId.get(p.id))).filter((r) => r?.familie === "bizeps").map((r) => r.reiz));
  assert.deepEqual([...koepfe].sort(), ["brachialis", "kurz", "lang"]);
});

test("Pull mit Schultern ist ein Zugtag: kein Drücken, nur die hintere Schulter", () => {
  for (const minuten of [45, 60, 75]) {
    for (const gruppen of [["ruecken", "bizeps", "schultern"], ["ruecken", "bizeps", "schultern", "rumpf"], ["ruecken", "schultern"]]) {
      const e = einzeltrainingBauen({ minuten, gruppen, niveau: "intermediate", ziel: "muskel" }, UEBUNGEN);
      const muster = e.positionen.map((p) => nachId.get(p.id).pattern);
      assert.ok(!muster.some((m) => m.endsWith("_push")), `${minuten}/${gruppen}: ${e.positionen.map((p) => p.id)}`);
    }
  }
});

test("Übungen lassen sich verschieben, die aktive bleibt aktiv, und der Plan zieht mit", () => {
  const e0 = { ...entwurfNeu(plan, 0, [], HEUTE), aktiv: 1 };
  const ids = e0.uebungen.map((u) => u.id);
  const { entwurf, plan: p2 } = uebungVerschieben(e0, plan, 2, 0);
  assert.deepEqual(entwurf.uebungen.map((u) => u.id), [ids[2], ids[0], ids[1], ...ids.slice(3)]);
  assert.equal(entwurf.uebungen[entwurf.aktiv].id, ids[1], "die aktive Übung bleibt dieselbe");
  assert.deepEqual(p2.einheiten[0].positionen.map((p) => p.id).slice(0, 3), [ids[2], ids[0], ids[1]]);
  // Getauscht wird danach an der neuen Stelle, im Plan und im Training gleich.
  const ersatz = UEBUNGEN.find((u) => u.id === "hammer-curl-sitzend");
  const t = entwurfTauschen(entwurf, p2, 0, ersatz.id, []);
  assert.equal(t.entwurf.uebungen[0].id, ersatz.id);
  assert.equal(t.plan.einheiten[0].positionen[0].id, ersatz.id);
  assert.equal(uebungVerschieben(e0, plan, 1, 1).entwurf, e0);
});

test("Ersetzen geht mit jeder Übung, eine andere Bewegung bekommt ihre eigene Dosis", () => {
  const frei = uebungHinzu(entwurfFrei(HEUTE), "kniebeuge-langhantel", []);
  const saetze = frei.uebungen[0].ziel.saetze;
  const { entwurf } = entwurfTauschen(frei, null, 0, "hammer-curl-sitzend", []);
  assert.equal(entwurf.uebungen[0].id, "hammer-curl-sitzend");
  assert.equal(entwurf.uebungen[0].ziel.saetze, saetze, "die Zahl der Sätze bleibt");
  const regel = positionFuer(UEBUNGEN.find((u) => u.id === "hammer-curl-sitzend"), STANDARD_WUNSCH);
  assert.equal(entwurf.uebungen[0].ziel.wdh, regel.wdh, "Wiederholungen aus der Regel für den Curl, nicht von der Kniebeuge");
  assert.equal(entwurf.uebungen[0].ziel.reserve, regel.reserve);
  const html = auswahlHtml(auswahlListe("hammer", frei, []), "hammer", "ersatz", "Kniebeuge");
  assert.match(html, /data-tr-ersatz="hammer-curl-sitzend"/);
  assert.match(html, /Kniebeuge ersetzen durch/);
  assert.ok(!html.includes("data-tr-dazu"));
});

test("Supersatz: nach dem Satz ohne Pause zum Partner, nach beiden Pause und zurück zur ersten", () => {
  const satz = (fertig = false) => ({ kg: 20, wdh: 10, rir: 1, fertig });
  const e = { aktiv: 0, uebungen: [
    { id: "a", name: "Pushdown", superset: "A", ziel: {}, saetze: [satz(true), satz()] },
    { id: "b", name: "Cable Crunch", superset: "A", ziel: {}, saetze: [satz(), satz()] },
    { id: "c", name: "Bankdrücken", ziel: {}, saetze: [satz()] },
  ] };
  assert.deepEqual(supersatzWeiter(e, 0, 0), { ziel: 1, pause: false });
  e.uebungen[1].saetze[0].fertig = true;
  assert.deepEqual(supersatzWeiter(e, 1, 0), { ziel: 0, pause: true });
  assert.equal(supersatzWeiter(e, 2, 0), null);
});

test("Halteübungen laufen in Sekunden, Ausdauer in Minuten auf einer Stufe", () => {
  assert.deepEqual(standardMasse(nachId.get("plank"), { wdh: "20-60s" }, "Plank"), { last: "ohne", menge: "sek" });
  assert.deepEqual(standardMasse(null, { wdh: "10" }, "Fahrrad"), { last: "stufe", menge: "min" });
  assert.deepEqual(standardMasse(null, { wdh: "10" }, "Rudergerät"), { last: "stufe", menge: "min" });
  assert.deepEqual(standardMasse(nachId.get("bankdruecken"), { wdh: "6-10" }, "Bankdrücken"), { last: "kg", menge: "wdh" });
});

test("Ein Plank steht in Sekunden da, ohne Wdh und ohne RIR, und geht so ins Protokoll", () => {
  const p = { ...positionFuer(nachId.get("plank"), STANDARD_WUNSCH), id: "plank", name: "Plank" };
  let e = entwurfNeu({ einheiten: [{ titel: "Core", positionen: [p] }] }, 0, [], HEUTE);
  const u = e.uebungen[0];
  assert.deepEqual(u.masse, { last: "ohne", menge: "sek" });
  assert.equal(u.saetze[0].menge, 20);
  assert.equal(u.saetze[0].rir, null);
  const html = trainingHtml(e, []);
  assert.ok(html.includes(">SEK<"), "Kopf zeigt Sekunden");
  assert.ok(!/Wdh ·/.test(html), "kein Wdh im Ziel");
  assert.ok(html.includes("Sek"), html.match(/tr-ziel">[^<]*/)?.[0]);
  e = satzSetzen(e, 0, 0, "menge", 45);
  e = satzAbhaken(e, 0, 0);
  const r = entwurfAbschliessen(e, [], Date.parse(e.start) + 600000);
  assert.equal(r.eintraege.length, 1);
  assert.deepEqual(r.eintraege[0].masse, { last: "ohne", menge: "sek" });
  assert.equal(r.eintraege[0].saetze[0].menge, 45);
  assert.equal(r.eintraege[0].saetze[0].wdh, 0);
  // Das nächste Mal beginnt mit denselben Massen und dem Wert von damals.
  const naechster = entwurfNeu({ einheiten: [{ titel: "Core", positionen: [p] }] }, 0, r.log, "2026-10-23");
  assert.equal(naechster.uebungen[0].saetze[0].menge, 45);
  // Im Abschluss steht der beste Satz in Sekunden, nicht "0 Wdh".
  const d = abschlussDaten(r.eintraege, { titel: "Core", datum: HEUTE });
  assert.ok(abschlussHtml(d).includes("bester 45 s"));
});

test("Die Einheit lässt sich je Spalte wechseln, Kilo und Wiederholungen bleiben unberührt", () => {
  let e = entwurfNeu(plan, 0, [], HEUTE);
  e = satzSetzen(e, 0, 0, "kg", 60);
  e = masseSetzen(e, 0, "menge", "min");
  e = masseSetzen(e, 0, "last", "stufe");
  assert.deepEqual(e.uebungen[0].masse, { last: "stufe", menge: "min" });
  assert.equal(e.uebungen[0].saetze[0].kg, 60);
  const html = trainingHtml(e, [], { einheitWahl: "last" });
  assert.ok(html.includes('data-tr-masse="last:kmh"'));
  assert.ok(html.includes(">STUFE<") && html.includes(">MIN<"));
  e = satzSetzen(e, 0, 0, "menge", 20);
  e = satzSetzen(e, 0, 0, "last", 8);
  e = satzAbhaken(e, 0, 0);
  const r = entwurfAbschliessen(e, []);
  assert.deepEqual(r.eintraege[0].saetze[0], { kg: 0, wdh: 0, rir: null, menge: 20, last: 8 });
  assert.equal(satzText(r.eintraege[0].saetze[0], r.eintraege[0].masse), "20 min · Stufe 8");
  // Unbekannte Einheiten ändern nichts.
  assert.equal(masseSetzen(e, 0, "last", "pfund"), e);
});

test("Kilo und Wiederholungen bleiben im Protokoll wie bisher, ohne Masse", () => {
  let e = entwurfNeu(plan, 0, [], HEUTE);
  e = satzSetzen(e, 0, 0, "kg", 50);
  e = satzSetzen(e, 0, 0, "wdh", 8);
  e = satzAbhaken(e, 0, 0);
  const r = entwurfAbschliessen(e, []);
  assert.equal("masse" in r.eintraege[0], false);
  assert.deepEqual(r.eintraege[0].saetze[0], { kg: 50, wdh: 8, rir: e.uebungen[0].saetze[0].rir });
  assert.equal(satzText({ kg: 50, wdh: 8 }), "50 kg × 8");
});

import { entwurfAusLog as ausLog, rueckblickSpeichern as rbSpeichern, notizSetzen as notizS, letzteNotiz as lNotiz } from "./training.js";

test("Notiz je Übung geht ins Protokoll und kommt beim nächsten Mal wieder", () => {
  const plan = planFuer({ ...STANDARD_WUNSCH, tage: 2, minuten: 45 });
  let e = entwurfNeu(plan, 0, [], "2026-11-10", "2026-11-10T10:00:00Z");
  e = notizS(e, 0, "Sitz auf 4");
  e = satzAbhaken(e, 0, 0);
  const r = entwurfAbschliessen(e, [], Date.parse("2026-11-10T11:00:00Z"));
  assert.equal(r.eintraege.find((x) => x.uebung === e.uebungen[0].id).notiz, "Sitz auf 4");
  assert.equal(lNotiz(r.log, e.uebungen[0].id, "2026-11-12"), "Sitz auf 4");
  const neu = entwurfNeu(plan, 0, r.log, "2026-11-12", "2026-11-12T10:00:00Z");
  assert.equal(neu.uebungen[0].notiz, "Sitz auf 4");
});

test("Ein früheres Training lässt sich öffnen und korrigieren", () => {
  const log = [
    { datum: "2026-11-14", uebung: "bankdruecken", einheit: "Freies Training", saetze: [{ kg: 80, wdh: 8, rir: 2 }] },
    { datum: "2026-11-14", uebung: "kniebeuge", einheit: "Freies Training", saetze: [{ kg: 100, wdh: 5, rir: 2 }] },
    { datum: "2026-11-12", uebung: "bankdruecken", einheit: "Freies Training", saetze: [{ kg: 77.5, wdh: 8, rir: 2 }] },
  ];
  const e = ausLog(log, "2026-11-14", "Freies Training");
  assert.equal(e.rueckblick, true);
  assert.equal(e.uebungen.length, 2);
  assert.ok(e.uebungen.every((u) => u.saetze.every((s) => s.fertig)));
  let k = satzDazu(e, 0);
  k = satzSetzen(k, 0, 1, "kg", 80); k = satzSetzen(k, 0, 1, "wdh", 7); k = satzAbhaken(k, 0, 1);
  k = { ...k, uebungen: k.uebungen.filter((u) => u.id !== "kniebeuge") };
  const neu = rbSpeichern(k, log);
  assert.equal(neu.filter((x) => x.datum === "2026-11-14").length, 1, "entfernte Übung ist weg");
  assert.equal(neu.find((x) => x.datum === "2026-11-14").saetze.length, 2);
  assert.ok(neu.some((x) => x.datum === "2026-11-12"), "andere Tage bleiben");
});

import { schmerzHinweis, trainingHtml as tHtml, entwurfFrei as eFrei } from "./training.js";

test("eine Notiz mit Schmerz wird beim nächsten Mal ein Hinweis, eine Einstellung nicht", () => {
  assert.match(schmerzHinweis("Leichtes Ziehen in der rechten Schulter"), /ersten Satz leichter/);
  assert.match(schmerzHinweis("Ist mir in den Rücken reingefahren"), /Letztes Mal notiert/);
  assert.match(schmerzHinweis("Knie tut weh bei tiefer Position"), /Achtung|ersten Satz/);
  assert.match(schmerzHinweis("Schmerzen im Ellbogen"), /ersten Satz/);
  assert.equal(schmerzHinweis("Sitz auf 4, Griff eng"), "");
  assert.equal(schmerzHinweis(""), "");
});

test("Training für heute bringt nur, was gewählt ist, auch mit Fokus im Plan", () => {
  // Im Betrieb: Brust, Schultern, Trizeps gewählt, Rücken als Fokus des Plans, oben stand "Klimmzug breit".
  const gehoert = { beine: "beine", po: "beine", brust: "brust", ruecken: "ruecken", schultern: "schultern", bizeps: "arme", trizeps: "arme", rumpf: "rumpf" };
  const partien = Object.keys(gehoert);
  const nachId = new Map(UEBUNGEN.map((u) => [u.id, u]));
  for (let m = 1; m < 2 ** partien.length; m++) {
    const gruppen = partien.filter((_, i) => (m >> i) & 1);
    for (const fokus of [["ruecken"], ["po"], ["arme"], ["brust", "beine"]]) {
      const e = einzeltrainingBauen({ minuten: 60, gruppen, niveau: "advanced", ziel: "muskel", fokus }, UEBUNGEN);
      for (const p of e?.positionen ?? []) {
        const u = nachId.get(p.id);
        // Die hintere Schulter gehört an einem Rückentag dazu, sie zieht mit.
        const passt = gruppen.some((g) => gehoert[g] === u.gruppe) || (u.gruppe === "schultern" && gruppen.includes("ruecken"));
        assert.ok(passt, `${gruppen.join("+")} mit Fokus ${fokus}: ${u.name}`);
        if (u.pattern === "elbow_flexion") assert.ok(gruppen.includes("bizeps"), `${gruppen.join("+")}: ${u.name}`);
        if (u.pattern === "elbow_extension") assert.ok(gruppen.includes("trizeps"), `${gruppen.join("+")}: ${u.name}`);
      }
    }
  }
});

test("Supersatz verbinden stellt beide hintereinander, lösen und entfernen räumen die Marke weg", async () => {
  const { supersatzVerbinden, supersatzLoesen, uebungRaus: raus, uebungHinzu: dazu, entwurfFrei: frei, trainingHtml: html, entwurfNeu: neu } = await import("./training.js");
  let e = frei("2026-12-26");
  for (const id of ["bankdruecken", "beinpresse", "plank", "hammer-curl-sitzend"]) e = dazu(e, id, []);
  const ids = e.uebungen.map((u) => u.id);
  assert.ok(ids.length >= 3, ids.join());
  e = { ...e, aktiv: 0 };
  let r = supersatzVerbinden(e, null, 0, ids.length - 1).entwurf;
  assert.deepEqual(r.uebungen.slice(0, 2).map((u) => [u.id, u.superset]), [[ids[0], "A"], [ids.at(-1), "A"]]);
  assert.equal(r.aktiv, 0);
  assert.match(html(r, []), /Supersatz mit [\s\S]*data-tr-trennen/);
  assert.match(html(r, []), /tr-band/);
  assert.match(html(e, [], { waehlen: true, verbinden: true }), /data-tr-partner="/);
  assert.ok(raus(r, 1).uebungen.every((u) => !u.superset), "ohne Partner kein Supersatz");
  assert.ok(supersatzLoesen(r, null, 0).entwurf.uebungen.every((u) => !u.superset));
  // Nach vorn holen: der Partner stand vor der aktiven Übung.
  r = supersatzVerbinden({ ...e, aktiv: 2 }, null, 2, 0).entwurf;
  assert.deepEqual(r.uebungen.map((u) => u.id).slice(1, 3), [ids[2], ids[0]]);
  // Aus dem Plan: die Marke gilt auch dort, Stellen in Plan und Training bleiben gleich.
  const { STANDARD_WUNSCH: wunsch } = await import("./plaene.js");
  const plan = { wunsch, einheiten: [{ titel: "X", positionen: e.uebungen.map((u) => ({ id: u.id, name: u.name, saetze: 2, wdh: "8-12", reserve: 1, pauseSek: 90 })) }] };
  const p = supersatzVerbinden(neu(plan, 0, [], "2026-12-26"), plan, 0, 2);
  assert.deepEqual(p.plan.einheiten[0].positionen.map((x) => x.id), p.entwurf.uebungen.map((x) => x.id));
  assert.equal(p.plan.einheiten[0].positionen[1].superset, "A");
  // Nur heute dazugekommen: der Plan bleibt unberührt.
  const mehr = { ...neu(plan, 0, [], "2026-12-26") };
  mehr.uebungen = [...mehr.uebungen, { ...mehr.uebungen[0], id: "extra", name: "Extra" }];
  const q = supersatzVerbinden(mehr, plan, 0, mehr.uebungen.length - 1);
  assert.equal(q.plan, plan);
  assert.equal(q.entwurf.uebungen.at(-1).superset, "A");
});

test("Strecke, Zeit und Sekunden kommen aus der Übung und nicht als Wiederholungen", () => {
  const m = (id) => standardMasse(nachId.get(id), null, nachId.get(id).name);
  assert.deepEqual(m("ski-ergometer"), { last: "ohne", menge: "m" });
  assert.deepEqual(m("sandsack-ausfallschritt"), { last: "kg", menge: "m" });
  assert.deepEqual(m("laufband"), { last: "stufe", menge: "min" });
  assert.deepEqual(m("battle-rope"), { last: "ohne", menge: "sek" });
  assert.deepEqual(m("burpees"), { last: "kg", menge: "wdh" });
});

test("Anderes Gym: die Sätze stehen im Protokoll, aber nicht als letztes Mal und nicht als Rekord", async () => {
  const { entwurfAusLog, rueckblickSpeichern, letztesMal, letzteNotiz } = await import("./training.js");
  const { rekorde } = await import("./storys.js");
  const alt = [{ datum: "2026-12-01", uebung: "bankdruecken", einheit: "Push", saetze: [{ kg: 60, wdh: 8, rir: 2 }], notiz: "Bank auf 3" }];
  const e = { titel: "Push", datum: "2026-12-08", start: "2026-12-08T10:00:00Z", anderesGym: true, uebungen: [{ id: "bankdruecken", name: "Bankdrücken", notiz: "Bank auf 7", ziel: {}, saetze: [{ kg: 100, wdh: 8, rir: 1, fertig: true }] }] };
  const r = entwurfAbschliessen(e, alt, Date.parse("2026-12-08T11:00:00Z"));
  assert.equal(r.eintraege[0].anderesGym, true);
  assert.equal(letztesMal(r.log, "bankdruecken", "2026-12-15").datum, "2026-12-01");
  assert.equal(letzteNotiz(r.log, "bankdruecken", "2026-12-15"), "Bank auf 3");
  assert.deepEqual(rekorde(r.eintraege, r.log, "2026-12-08"), []);
  // Im Rückblick umgestellt, zählt es wieder.
  const blick = entwurfAusLog(r.log, "2026-12-08", "Push");
  assert.equal(blick.anderesGym, true);
  const wieder = rueckblickSpeichern({ ...blick, anderesGym: false }, r.log);
  assert.equal(letztesMal(wieder, "bankdruecken", "2026-12-15").datum, "2026-12-08");
});

test("Suche im Training: was so heisst, steht vor dem, was den Muskel nur mittrainiert", async () => {
  const { auswahlListe } = await import("./training.js");
  const namen = (t) => auswahlListe(t, { uebungen: [], aktiv: 0 }, []).map((u) => u.name);
  const bein = namen("bein");
  assert.ok(bein.indexOf("Beinbeuger sitzend") >= 0 && bein.indexOf("Beinbeuger sitzend") < 5, bein.slice(0, 6).join(", "));
  assert.ok(!bein.slice(0, 5).includes("Bird Dog"));
  // Der alte Name und der Name aus dem Studio finden dieselbe Übung.
  for (const t of ["Beinbeuger sitzend", "sitzendes Beinbeugen", "Beincurl sitzend"]) assert.equal(namen(t)[0], "Beinbeuger sitzend", t);
});
