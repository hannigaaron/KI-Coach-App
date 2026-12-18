#!/usr/bin/env node
// Die Prüfung vor jedem Commit in einem Aufruf, mit kurzer Ausgabe: je Schritt
// eine Zeile, bei einem Fehler nur dessen Ende. Vorher vier Aufrufe, deren
// Ausgabe jedes Mal in den Verlauf lief. Idee von run_batch und der gekürzten
// Ausgabe in fastsh (MIT), neu geschrieben.
//   node scripts/pruefen.mjs            Tests und alle drei Builds
//   node scripts/pruefen.mjs test pwa   nur diese Schritte
import { spawnSync } from "node:child_process";

const SCHRITTE = {
  test: ["npm", ["test"]],
  pwa: ["npm", ["run", "build:pwa"]],
  demo: ["npm", ["run", "build:demo"]],
  buch: ["npm", ["run", "build:buch"]],
  ios: ["node", ["scripts/ios-pruefen.mjs"]],
};
const wahl = process.argv.slice(2);
const namen = wahl.length ? wahl : Object.keys(SCHRITTE);
let fehler = 0;
for (const name of namen) {
  const s = SCHRITTE[name];
  if (!s) { console.error(`Unbekannt: ${name}. Möglich: ${Object.keys(SCHRITTE).join(", ")}`); process.exit(2); }
  const t0 = Date.now();
  const r = spawnSync(s[0], s[1], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const text = (r.stdout || "") + (r.stderr || "");
  const dauer = ((Date.now() - t0) / 1000).toFixed(1);
  if (r.status === 0) {
    let info = "";
    if (name === "test") {
      const p = /# pass (\d+)/.exec(text), f = /# fail (\d+)/.exec(text);
      info = ` ${p?.[1] ?? "?"} bestanden, ${f?.[1] ?? "?"} fehlgeschlagen`;
    } else {
      info = " " + (text.trim().split("\n").filter(Boolean).pop() ?? "");
    }
    console.log(`ok     ${name} (${dauer} s)${info}`);
  } else {
    fehler++;
    console.log(`FEHLER ${name} (${dauer} s), Ende der Ausgabe:`);
    console.log(text.trim().split("\n").slice(-30).join("\n"));
  }
}
process.exit(fehler ? 1 : 0);
