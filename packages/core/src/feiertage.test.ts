import { test } from "node:test";
import assert from "node:assert/strict";
import { feiertag, feiertagsplan, feiertagText } from "./feiertage.js";

const a = (id: string, x: object = {}) => ({ id, text: id, minuten: 30, wichtigkeit: 2 as const, erledigt: false, erstellt: "2026-12-20T10:00:00Z", ...x }) as never;
const tage = [["2026-12-26", true], ["2026-12-27", false], ["2026-12-28", false], ["2026-12-29", false], ["2026-12-30", false]]
  .map(([tag, f]) => ({ tag: String(tag), feiertag: Boolean(f), freieMinuten: 300, termine: 2 }));

test("die bundesweiten Feiertage sind gerechnet, regionale kommen aus dem Kalender", () => {
  for (const [tag, name] of [["2026-01-01", "Neujahr"], ["2026-04-03", "Karfreitag"], ["2026-04-06", "Ostermontag"], ["2026-05-14", "Christi Himmelfahrt"], ["2026-05-25", "Pfingstmontag"],
    ["2027-03-26", "Karfreitag"], ["2027-05-06", "Christi Himmelfahrt"], ["2026-10-03", "Tag der Deutschen Einheit"], ["2026-12-25", "1. Weihnachtstag"], ["2026-12-26", "2. Weihnachtstag"]] as const) assert.equal(feiertag(tag), name, tag);
  assert.equal(feiertag("2026-12-24"), null);
  assert.equal(feiertag("2026-06-04"), null);
  assert.equal(feiertag("2026-06-04", ["Fronleichnam (Feiertag)"]), "Fronleichnam");
  assert.equal(feiertag("2026-06-04", ["Geburtstag Oma"]), null);
});

test("nur Fälliges bleibt, der Rest geht auf freie Werktage und nie hinter die Frist", () => {
  const p = feiertagsplan([a("heute fällig", { faellig: "2026-12-25" }), a("wichtig überfällig", { faellig: "2026-12-22", wichtigkeit: 3 }), a("alt", { faellig: "2026-12-20", wichtigkeit: 1 }),
    a("vor Montag", { faellig: "2026-12-27" }), a("bis Dienstag", { faellig: "2026-12-29" }), ...["1", "2", "3", "4"].map((x) => a(x)), a("schon verschoben", { ab: "2026-12-30" }), a("fertig", { erledigt: true })], "2026-12-25", tage);
  assert.deepEqual(p.noetig.map((x) => x.id).sort(), ["heute fällig", "vor Montag", "wichtig überfällig"]);
  assert.equal(p.rest.length, 6);
  for (const r of p.rest) assert.ok(["2026-12-28", "2026-12-29", "2026-12-30"].includes(r.tag), `${r.aufgabe.id} ${r.tag}`);
  assert.ok(p.rest.find((r) => r.aufgabe.id === "bis Dienstag")!.tag <= "2026-12-29");
  const jeTag = p.rest.filter((r) => r.tag === "2026-12-28").length;
  assert.ok(jeTag <= 3 && jeTag > 0);
});

test("der Hinweis nennt Feiertag, Zahl und bei voller Woche die Termine", () => {
  assert.equal(feiertagText("Neujahr", { noetig: [a("x")], rest: [] }, 12), "Heute ist Feiertag: Neujahr. Mach nur das Nötigste, das ist eine Aufgabe. Rundherum stehen 12 Termine, die Pause hast du dir verdient.");
  assert.equal(feiertagText("Neujahr", { noetig: [], rest: [] }, 2, "morgen"), "Morgen ist Feiertag: Neujahr. Nichts davon muss morgen sein. Der Rest des Tages gehört dir.");
});
