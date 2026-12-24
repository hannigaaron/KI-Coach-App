import test from "node:test";
import assert from "node:assert/strict";
import { chatHtml, chatSprechbar, essenskarteHtml, ohneTagesliste, quellenTrennen, textOhneKarte } from "./chat-format.js";

test("Übungszeilen werden eine Tabelle mit Sätzen, Wiederholungen und RIR", () => {
  const html = chatHtml("Training für heute steht.\n- Bankdrücken: 3 x 6-10, 2 in Reserve. Heute 82,5 kg\n- Dips: 3 x 6-10, 2 in Reserve");
  assert.match(html, /<p class="cp">Training für heute steht.<\/p>/);
  assert.match(html, /ct-training/);
  assert.match(html, /<td class="ct-name">Bankdrücken<span class="ct-zusatz">Heute 82,5 kg<\/span><\/td><td class="ct-zahl">3<\/td><td class="ct-zahl">6-10<\/td><td class="ct-zahl">2<\/td>/);
  assert.doesNotMatch(html, /- Dips/);
});

test("Name und Detail werden zwei Spalten, eine Uhrzeit trennt nicht", () => {
  const html = chatHtml("- 14:00 Kunde: Angebot mitnehmen\n- Einkauf: Quark und Reis");
  assert.match(html, /<th scope="row">14:00 Kunde<\/th><td>Angebot mitnehmen<\/td>/);
  assert.match(html, /<th scope="row">Einkauf<\/th>/);
});

test("Punkte ohne Doppelpunkt werden eine Liste, ein einzelner bleibt Text", () => {
  assert.match(chatHtml("- Wasser trinken\n- früh ins Bett"), /<ul class="cl"><li>Wasser trinken<\/li><li>früh ins Bett<\/li><\/ul>/);
  assert.doesNotMatch(chatHtml("- nur einer"), /<ul/);
});

test("Tabellen mit Strichen werden echte Tabellen und vorgelesen ohne Striche", () => {
  const t = "| Tag | Training |\n|---|---|\n| Montag | Push |\n| Dienstag | Pull |";
  const html = chatHtml(t);
  assert.match(html, /<th>Tag<\/th><th>Training<\/th>/);
  assert.match(html, /<td>Montag<\/td><td>Push<\/td>/);
  assert.equal(chatSprechbar(t), "Tag, Training.\nMontag, Push.\nDienstag, Pull.");
});

test("Text wird maskiert", () => {
  assert.match(chatHtml("<b>x</b>"), /&lt;b&gt;/);
  assert.match(chatHtml("- <i>: a\n- b: c"), /&lt;i&gt;/);
});

test("Sternchen um eine Hervorhebung werden Fettdruck und stehen nie roh da", () => {
  const html = chatHtml("**Vor dem Start:** Iss etwas Schnelles.");
  assert.match(html, /<strong>Vor dem Start:<\/strong>/);
  assert.ok(!html.includes("**"));
  assert.ok(!chatSprechbar("**Achtung** jetzt").includes("*"));
});

test("Entscheidungen werden zu Knöpfen", async () => {
  const { optionenAus, chatHtml, chatSprechbar } = await import("./chat-format.js");
  assert.deepEqual(optionenAus("Passt dir das? [[Ja|Nein]]").optionen.map((o) => o.label), ["Ja", "Nein"]);
  assert.deepEqual(optionenAus("Welche Zeit? [[Um 14 Uhr|Um 17 Uhr|Morgen]]").optionen.map((o) => o.label), ["Um 14 Uhr", "Um 17 Uhr", "Morgen"]);
  assert.equal(optionenAus("Passt dir das? [[Ja|Nein]]").text, "Passt dir das?");
  assert.equal(optionenAus("Soll ich es morgen eintragen?").optionen.length, 2);
  assert.equal(optionenAus("Wie viel Reis war es?").optionen.length, 0);
  assert.equal(optionenAus("Soll ich das auf Dienstag oder Freitag legen?").optionen.length, 0);
  assert.equal(optionenAus("Hast du Hunger? Soll ich etwas vorschlagen?").optionen.length, 2);
  assert.equal(optionenAus("Möchtest du das morgen früh machen?").optionen.length, 2);
  assert.equal(optionenAus("Gehst du heute noch ins Studio?").optionen.length, 2);
  assert.equal(optionenAus("Um wie viel Uhr trainierst du?").optionen.length, 0);
  assert.equal(optionenAus("Ab wann passt es dir?").optionen.length, 0);
  assert.equal(optionenAus("Welche Übung willst du tauschen?").optionen.length, 0);
  assert.ok(!chatHtml("Frage? [[Ja|Nein]]").includes("[["));
  assert.ok(!chatHtml("Frage? [[Ja|Ne").includes("[["));
  assert.ok(!chatSprechbar("Frage? [[Ja|Nein]]").includes("[["));
});

test("eine eingetragene Mahlzeit steht als Karte da, der Satz dazu fällt weg", () => {
  const karte = { posten: [{ menge: "200 g", name: "Hähnchen <b>", kcal: 240 }], kcal: 240, protein: 46, rest: "Offen sind noch 1244 kcal und 71 g Protein." };
  const html = essenskarteHtml(karte);
  assert.match(html, /200 g Hähnchen &lt;b&gt;, <span>240 kcal<\/span>/);
  assert.match(html, /240 kcal und 46 g Protein/);
  const satz = "Eingetragen: 200 g Hähnchen (240 kcal). Diese Mahlzeit zusammen 240 kcal und 46 g Protein.";
  assert.equal(textOhneKarte(`${satz} ${karte.rest}`, karte), "");
  assert.equal(textOhneKarte(`${satz} Wie viel Soße war dabei? ${karte.rest}`, karte), "Wie viel Soße war dabei?", "eine Rückfrage darf nie verschwinden");
  assert.equal(essenskarteHtml(undefined), "");
});

test("Quellen stehen nie im Satz, sondern klein am Ende, und werden nicht vorgelesen", () => {
  const html = chatHtml("Schlaf zählt (Craven et al., 2022). Die Leistung sinkt, Watson und andere 2015.\n- Eins\n- Zwei\nQuelle: EFSA 2006\nGute Nacht.");
  assert.match(html, /Schlaf zählt\. Die Leistung sinkt\./);
  assert.match(html, /Gute Nacht\.<\/p><p class="cq">Quellen: Craven et al\., 2022; Watson und andere 2015; EFSA 2006<\/p>$/);
  assert.doesNotMatch(chatSprechbar("Schlaf zählt (Craven et al., 2022).\nQuelle: EFSA 2006"), /Craven|EFSA/);
  assert.deepEqual(quellenTrennen("Belegt (McNulty und andere 2020, Colenso-Semple 2023).").quellen, ["McNulty und andere 2020", "Colenso-Semple 2023"]);
});

test("ein Datum in Klammern ist keine Quelle", () => {
  for (const t of ["Stand (Dezember 2026) gilt.", "Seit dem Marathon (Berlin 2024) läufst du mehr.", "Das war im Sommer, Juli 2025.", "Verletzt (Bandscheibenvorfall 2024)."]) assert.deepEqual(quellenTrennen(t), { text: t, quellen: [] });
});

test("über dem sortierten Tag steht die Liste nicht noch einmal", () => {
  assert.equal(ohneTagesliste("Dein Tag, wichtigstes zuerst:\n- 12:35 bis 12:45: Physio\n- 13:45 bis 14:30: Plan\nKein Platz mehr für: Einkauf (60 Minuten).\nKann warten: Steuer."), "Kein Platz mehr für: Einkauf (60 Minuten).");
  const modell = "Fang mit dem Plan an.\n- Plan zuerst\n- Einkauf danach";
  assert.equal(ohneTagesliste(modell), modell);
});
