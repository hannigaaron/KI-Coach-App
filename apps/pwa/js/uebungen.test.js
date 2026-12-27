import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { UEBUNGEN } from "./uebungen-daten.js";
import {
  ARTEN, GERAETE, GRUPPEN, NIVEAUS, alternativPfad, alternativeHtml, fotoPfad, gruppenName, hauptmuskelnText, listeHtml, metaHtml, nebenmuskelnText,
  schritteHtml, uebungNach, uebungenFiltern, videoHtml, videoLink, vorschauPfad,
} from "./uebungen.js";

/**
 * Die Übungsdatenbank und ihre Ansicht.
 *
 * Geprüft wird, was die Detailseite voraussetzt: jede Übung hat Muskeln, drei
 * bis vier Schritte, ein Foto und einen Videolink. Fehlt eines davon, bleibt
 * beim Antippen eine leere Stelle stehen, und das sieht man erst im Browser.
 */

const pwa = join(dirname(fileURLToPath(import.meta.url)), "..");
const imPfad = (relativ) => join(pwa, relativ.replace(/^\.\//, ""));

test("Jede Übung hat die Angaben, die die Detailseite zeigt", () => {
  assert.ok(UEBUNGEN.length >= 70);
  const ids = new Set();
  for (const u of UEBUNGEN) {
    assert.ok(!ids.has(u.id), `doppelte Kennung ${u.id}`);
    ids.add(u.id);
    assert.match(u.id, /^[a-z0-9-]+$/, `Kennung ${u.id} muss ASCII sein`);
    assert.ok(u.name && u.nameEn, u.id);
    assert.ok(u.primaryMuscles.length >= 1, `${u.id} ohne Hauptmuskel`);
    assert.ok(u.steps.length >= 3 && u.steps.length <= 4, `${u.id} hat ${u.steps.length} Schritte`);
    for (const schritt of u.steps) assert.ok(schritt.trim().length > 3, `${u.id}: leerer Schritt`);
    assert.ok(GRUPPEN.some((g) => g.id === u.gruppe), `${u.id}: Gruppe ${u.gruppe}`);
    assert.ok(u.equipment in GERAETE, `${u.id}: Gerät ${u.equipment}`);
    assert.ok(u.level in NIVEAUS, `${u.id}: Niveau ${u.level}`);
    assert.ok(u.mechanics in ARTEN, `${u.id}: Art ${u.mechanics}`);
    assert.ok(u.repRange, u.id);
  }
});

test("Zu jeder Übung gibt es ein Foto und eine Vorschau, und beide sind klein genug", () => {
  assert.ok(existsSync(imPfad(vorschauPfad({ ohneFoto: true }))));
  for (const u of UEBUNGEN) {
    if (u.ohneFoto) { assert.ok(!existsSync(imPfad(fotoPfad(u))), `${u.id}: Foto ist da, ohneFoto kann weg`); continue; }
    const gross = imPfad(fotoPfad(u));
    const klein = imPfad(vorschauPfad(u));
    assert.ok(existsSync(gross), `Foto fehlt: ${u.id}`);
    assert.ok(existsSync(klein), `Vorschau fehlt: ${u.id}`);
    assert.ok(statSync(gross).size > 20_000 && statSync(gross).size < 400_000, `${u.id}: Foto ${statSync(gross).size} Byte`);
    assert.ok(statSync(klein).size > 8_000 && statSync(klein).size < 60_000, `${u.id}: Kachel ${statSync(klein).size} Byte`);
  }
});

test("Jede Übung verweist auf ein Video mit gültiger Kennung", () => {
  for (const u of UEBUNGEN) {
    // Eine Übung ohne geprüftes Video führt auf die YouTube Suche. Geraten wird keine Kennung.
    if (u.video.quelle === "suche") { assert.ok(u.video.id, `${u.id}: Suchbegriff`); continue; }
    assert.match(u.video.id, u.video.quelle === "drive" ? /^[A-Za-z0-9_-]{25,44}$/ : /^[A-Za-z0-9_-]{11}$/, `${u.id}: Videokennung`);
    assert.ok(u.video.titel && u.video.kanal, `${u.id}: Titel oder Kanal fehlt`);
    if (u.video.quelle !== "drive") assert.equal(videoLink(u), `https://www.youtube.com/watch?v=${u.video.id}`);
  }
});

test("Der Videoknopf öffnet YouTube in neuem Fenster und nennt Kanal und Dauer", () => {
  const u = uebungNach("kreuzheben");
  const html = videoHtml(u);
  assert.match(html, /href="https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}"/);
  assert.match(html, /target="_blank"/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.ok(html.includes(u.video.kanal));
  assert.match(html, /Min\./);
  // Ohne Dauer steht kein leeres Stück da.
  assert.doesNotMatch(videoHtml({ ...u, video: { ...u.video, dauer: "" } }), /Min\./);
});

test("Die Texte tragen echte Umlaute statt Umschreibungen und keine Gedankenstriche", () => {
  for (const u of UEBUNGEN) {
    const text = [u.name, ...u.primaryMuscles, ...u.secondaryMuscles, ...u.steps].join(" ");
    assert.doesNotMatch(text, /\b\w*(Gesaess|Rueck|Schluessel|Koerper|fuer|ueber)\w*\b/i, `${u.id}: Umschreibung`);
    assert.doesNotMatch(text, /[–—]/, `${u.id}: Gedankenstrich`);
  }
});

test("Die Suche findet nach Name, Muskel und Gerät", () => {
  assert.ok(uebungenFiltern({ text: "kniebeuge" }).length >= 3);
  assert.ok(uebungenFiltern({ text: "quadrizeps" }).every((u) => u.primaryMuscles.concat(u.secondaryMuscles).includes("Quadrizeps")));
  assert.ok(uebungenFiltern({ text: "kurzhantel" }).length >= 5);
  assert.deepEqual(uebungenFiltern({ text: "gibtsnicht" }), []);
});

test("Butterfly am Kabel auf der Bank, liegende Brustpresse und Dip Maschine stehen bei der Suche oben", () => {
  const erste = (text) => uebungenFiltern({ text })[0]?.id;
  for (const t of ["Butterfly am Kabelzug sitzend auf einer Bank", "butterfly kabelzug bank"]) assert.equal(erste(t), "butterfly-kabel-sitzend", t);
  for (const t of ["Brustpresse liegend", "Brustpresse liegend Maschine", "Bankdrückmaschine"]) assert.equal(erste(t), "brustpresse-liegend-maschine", t);
  for (const t of ["Dip Maschine", "Dipmaschine", "Dips an der Maschine"]) assert.equal(erste(t), "dip-maschine", t);
  assert.equal(erste("Dips"), "dips");
});

test("Die Suche ignoriert Umlaute und Reihenfolge", () => {
  const mit = uebungenFiltern({ text: "Gesäß" }).map((u) => u.id);
  const ohne = uebungenFiltern({ text: "gesaess" }).map((u) => u.id);
  assert.ok(mit.length > 0);
  assert.deepEqual(mit, ohne);
  assert.deepEqual(uebungenFiltern({ text: "langhantel kniebeuge" }).map((u) => u.id), uebungenFiltern({ text: "kniebeuge langhantel" }).map((u) => u.id));
});

test("Gruppe und Gerät schränken ein und lassen sich kombinieren", () => {
  const brust = uebungenFiltern({ gruppe: "brust" });
  assert.ok(brust.length >= 8 && brust.every((u) => u.gruppe === "brust"));
  const nurKabel = uebungenFiltern({ geraet: "cable" });
  assert.ok(nurKabel.every((u) => u.equipment === "cable"));
  const beides = uebungenFiltern({ gruppe: "ruecken", geraet: "cable" });
  assert.ok(beides.length >= 1 && beides.every((u) => u.gruppe === "ruecken" && u.equipment === "cable"));
  assert.equal(uebungenFiltern({}).length, UEBUNGEN.length);
});

test("Jede Gruppe ist mit Übungen belegt", () => {
  for (const g of GRUPPEN) {
    if (g.id === "alle") continue;
    assert.ok(uebungenFiltern({ gruppe: g.id }).length >= 3, g.id);
  }
});

test("Die Detailseite zeigt Gruppe, Muskeln, Schritte und drei Kennzahlen", () => {
  const u = uebungNach("bankdruecken");
  assert.ok(u);
  assert.equal(gruppenName(u), "Brust");
  assert.equal(hauptmuskelnText(u), "Brust");
  assert.match(nebenmuskelnText(u), /Trizeps/);
  assert.equal((schritteHtml(u).match(/<li>/g) ?? []).length, u.steps.length);
  const meta = metaHtml(u);
  assert.equal((meta.match(/class="ue-stat"/g) ?? []).length, 3);
  assert.match(meta, /Langhantel/);
  assert.match(meta, /5-10/);
  assert.equal(uebungNach("gibtsnicht"), null);
});

test("Eine Übung ohne unterstützende Muskeln liefert einen leeren Text, damit die Zeile entfällt", () => {
  assert.equal(nebenmuskelnText({ secondaryMuscles: [] }), "");
});

test("Die Kacheln zeigen Foto, Namen und Hauptmuskel, maskieren Zeichen und melden einen leeren Treffer", () => {
  const html = listeHtml([{ id: 'x"y', name: "<b>A&B</b>", primaryMuscles: ["Brust"], secondaryMuscles: [], equipment: "cable" }]);
  assert.doesNotMatch(html, /<b>A/);
  assert.match(html, /&lt;b&gt;A&amp;B/);
  assert.match(html, /data-uebung="x&quot;y"/);
  assert.match(html, /class="ue-karte-bild"/);
  assert.match(html, /<span>Brust<\/span>/);
  assert.match(listeHtml([]), /Keine Übung gefunden/);
});

test("Die Bandvarianten kennen den zweiten Aufbau mit Foto und vier Schritten", () => {
  for (const id of ["klimmzug-breit-band", "klimmzug-eng-band"]) {
    const u = uebungNach(id);
    assert.ok(u.alternative, id);
    assert.ok(u.alternative.steps.length >= 3 && u.alternative.steps.length <= 4);
    const bild = imPfad(alternativPfad(u));
    assert.ok(existsSync(bild), `Foto fehlt: ${id}`);
    assert.ok(statSync(bild).size > 20_000 && statSync(bild).size < 400_000);
    const html = alternativeHtml(u);
    assert.match(html, /Band von unten einspannen/);
    assert.match(html, /alternative\/klimmzug-(breit|eng)-band\.jpg/);
    assert.equal((html.match(/<li>/g) ?? []).length, u.alternative.steps.length);
  }
  assert.equal(alternativeHtml(uebungNach("kreuzheben")), "");
});

test("Jede Übung mit zweitem Aufbau hat ihn vollständig", () => {
  for (const u of UEBUNGEN.filter((x) => x.alternative)) {
    assert.ok(u.alternative.titel && u.alternative.steps.length >= 3, u.id);
    assert.ok(existsSync(imPfad(alternativPfad(u))), `${u.id}: Foto`);
    assert.doesNotMatch([u.alternative.titel, ...u.alternative.steps].join(" "), /[–—]/);
  }
});

test("Die Suche findet, was im Studio gesagt wird", () => {
  const findet = (text, id) => assert.ok(uebungenFiltern({ text }).some((u) => u.id === id), `${text} findet ${id} nicht`);
  for (const id of ["bankdruecken-multipresse", "schraegbankdruecken-multipresse", "schulterdruecken-multipresse", "kniebeuge-multipresse",
    "bulgarian-split-squat-multipresse", "ausfallschritt-multipresse", "hip-thrust-multipresse"]) findet("Multipresse", id);
  findet("Trizeps Extensions überkopf", "overhead-trizeps");
  findet("Trizeps Pushdowns einarmig", "trizeps-pushdown-einarmig");
  findet("Pushdown abgelegt", "trizeps-pushdown-abgelegt");
  findet("Seitheben einarmig", "seitheben-kabel");
  findet("Reverse Butterfly Kabel", "reverse-butterfly-kabel");
  findet("Kickback", "kickback-seitlich-kabel");
  findet("Hammer Curl Seil", "hammer-curl-kabel-seil");
  findet("Hammer Curl einarmig", "hammer-curl-kabel-einarmig");
  findet("Curl Stange Kabel", "curl-kabel-stange");
  findet("Rudern Schrägbank breit", "rudern-schraegbank-breit");
  findet("Breites Kurzhantelrudern", "rudern-schraegbank-breit");
  findet("Hammer Curl Kabel", "hammer-curl-kabel-seil");
  findet("Hammer Curl sitzend", "hammer-curl-sitzend");
  findet("Rudern Schrägbank eng", "rudern-schraegbank-eng");
  findet("Reverse Fly Schrägbank", "reverse-fly-schraegbank");
  findet("Butterfly Schrägbank", "butterfly-schraegbank-kurzhantel");
  findet("Butterfly sitzend Kabel", "butterfly-kabel-sitzend");
  findet("von unten nach oben", "cable-fly-unten-oben");
  findet("von oben nach unten", "cable-crossover");
  assert.ok(uebungenFiltern({ geraet: "smith_machine" }).length >= 7);
  assert.equal(GERAETE.smith_machine, "Multipresse");
});

test("ein eigenes Video aus Google Drive öffnet Drive und sagt das", () => {
  const u = { video: { quelle: "drive", id: "1ZfwNRnH91xKjaLNLG3bkdY4F8pp8OTvi", titel: "Trizeps", kanal: "Coach Aaron" } };
  assert.equal(videoLink(u), "https://drive.google.com/file/d/1ZfwNRnH91xKjaLNLG3bkdY4F8pp8OTvi/view");
  assert.match(videoHtml(u), /öffnet Google Drive/);
});

test("jede Übung hat einen Punkt Darauf achten, und er steht in der Anleitung", async () => {
  const { ACHTUNG } = await import("./uebungen-hinweise.js");
  for (const u of UEBUNGEN) {
    assert.ok(ACHTUNG[u.id]?.length > 20, `${u.id} hat keinen Hinweis`);
    assert.match(schritteHtml(u), /Darauf achten/);
  }
  for (const id of Object.keys(ACHTUNG)) assert.ok(UEBUNGEN.some((u) => u.id === id), `${id} gibt es nicht`);
});

test("eine eigene Übung: Suche auf YouTube statt eines geratenen Videos", async () => {
  const { eigeneUebung, videoLink, videoHtml } = await import("./uebungen.js");
  const u = eigeneUebung("eigen-zercher-squat", "Zercher Squat", { steps: ["a b c d", "e f g h", "i j k l"], achtung: "Rücken gerade halten.", muskeln: ["Quadrizeps"] });
  assert.match(videoLink(u), /youtube\.com\/results\?search_query=Zercher%20Squat/);
  assert.match(videoHtml(u), /Erklärvideos suchen/);
  assert.match(schritteHtml(u), /Rücken gerade halten/);
});

test("Alle acht Stationen von HYROX und die gewünschten Übungen stehen in der Bibliothek", () => {
  const ids = (text) => uebungenFiltern({ text }).map((u) => u.id);
  assert.deepEqual(ids("HYROX").sort(), ["burpee-weitsprung", "farmers-walk", "ruder-ergometer", "sandsack-ausfallschritt", "schlitten-schieben", "schlitten-ziehen", "ski-ergometer", "wall-balls"]);
  assert.ok(ids("Step Up").length >= 5);
  for (const [t, id] of [["Einarmiges Latziehen von oben", "latzug-einarmig"], ["Trizeps Kickback Kabel", "trizeps-kickback-kabel"], ["Battle Rope", "battle-rope"], ["Burpees", "burpees"],
    ["Trap Bar Kreuzheben", "trap-bar-kreuzheben"], ["Bulgarian Split Squat Multipresse", "bulgarian-split-squat-multipresse"], ["Schulterpresse", "schulterdruecken-maschine"]]) assert.ok(ids(t).includes(id), `${t} findet ${id} nicht`);
});
