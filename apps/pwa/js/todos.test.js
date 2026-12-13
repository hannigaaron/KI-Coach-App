import { test } from "node:test";
import assert from "node:assert/strict";
import { fokusModell, metaZeile, todosHtml, DANACH_SICHTBAR } from "./todos.js";

const a = (id, text, extra = {}) => ({ id, text, minuten: 30, quelle: "nutzer", ...extra });
const ctx = { heuteIso: "2026-12-13", tagGesagt: (i) => i, minutenKurz: (n) => `${n} min` };

test("To-dos: gross steht nur die erste Aufgabe von heute, zwei folgen blass, der Rest ist eine Zahl", () => {
  const m = fokusModell({ heute: [a(1, "A"), a(2, "B"), a(3, "C"), a(4, "D"), a(5, "E")], morgen: [a(6, "F")], spaeter: [] });
  assert.equal(m.jetzt.id, 1);
  assert.deepEqual(m.danach.map((x) => x.id), [2, 3]);
  assert.equal(DANACH_SICHTBAR, 2);
  assert.equal(m.rest.length, 2);
  assert.equal(m.warten.length, 1);
  const html = todosHtml(m, ctx);
  assert.match(html, /Nächster Schritt/);
  assert.match(html, /data-todo-erledigt="1"/);
  assert.equal((html.match(/data-todo-erledigt/g) || []).length, 1);
  assert.match(html, /und 2 weitere für heute/);
});

test("To-dos: nach dem Abhaken rückt die nächste nach", () => {
  const liste = [a(1, "A"), a(2, "B"), a(3, "C")];
  const nachher = liste.filter((x) => x.id !== 1);
  assert.equal(fokusModell({ heute: nachher }).jetzt.id, 2);
});

test("To-dos: ist heute alles getan, steht morgen nur als Ausblick da, nie als Auftrag", () => {
  const m = fokusModell({ heute: [], morgen: [a(7, "Morgen zuerst")], spaeter: [] });
  assert.equal(m.jetzt, null);
  assert.equal(m.ausblick.id, 7);
  const html = todosHtml(m, ctx);
  assert.match(html, /Für heute erledigt/);
  assert.match(html, /Morgen steht als Erstes an: Morgen zuerst/);
  assert.ok(!html.includes("data-todo-erledigt"));
});

test("To-dos: ohne jede Aufgabe steht ein leerer Zustand da", () => {
  const m = fokusModell({ heute: [], morgen: [], spaeter: [] });
  assert.ok(m.leer);
  assert.match(todosHtml(m, ctx), /Nichts offen/);
  assert.ok(fokusModell(undefined).leer);
});

test("To-dos: eine Aufgabe aus Todoist wird nur abgehakt, nicht verschoben oder gestrichen", () => {
  const html = todosHtml(fokusModell({ heute: [a(1, "Aus Todoist", { quelle: "todoist" })] }), ctx);
  assert.match(html, /data-todo-erledigt/);
  assert.ok(!html.includes("data-todo-morgen") && !html.includes("data-todo-streichen"));
});

test("To-dos: Text aus Aufgaben wird maskiert, Meta nennt Frist und nur echte Dauer", () => {
  const html = todosHtml(fokusModell({ heute: [a(1, '<b>x</b> "y"', { faellig: "2026-12-13" })] }), ctx);
  assert.ok(!html.includes("<b>x</b>"));
  assert.match(html, /heute fällig · 30 min/);
  assert.equal(metaZeile(a(1, "t", { dauerAngenommen: true }), ctx), "");
  assert.equal(metaZeile(a(1, "t", { faellig: "2026-12-10" }), ctx), "überfällig seit 2026-12-10 · 30 min");
});
