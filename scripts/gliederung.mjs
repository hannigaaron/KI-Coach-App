#!/usr/bin/env node
// Zeigt von einer grossen Datei nur die Köpfe: Funktionen, Klassen, Konstanten
// und Abschnitte mit Zeilennummer. Danach liest man gezielt einen Bereich statt
// der ganzen Datei. app.js hat über 9000 Zeilen, und jede Gesamtlesung kostet
// Token, die niemand braucht. Idee von `outline` in fastsh (MIT), neu geschrieben.
//   node scripts/gliederung.mjs apps/pwa/js/app.js [Suchwort]
import fs from "node:fs";

const [datei, suche] = process.argv.slice(2);
if (!datei) { console.error("Aufruf: node scripts/gliederung.mjs <Datei> [Suchwort]"); process.exit(1); }
const zeilen = fs.readFileSync(datei, "utf8").split("\n");
const KOPF = [
  /^\s*(export\s+)?(default\s+)?(async\s+)?function\*?\s+[\w$]+/,
  /^\s*(export\s+)?(abstract\s+)?class\s+[\w$]+/,
  /^\s*export\s+(const|let|var|type|interface|enum)\s+[\w$]+/,
  /^(const|let|var)\s+[\w$]+\s*=\s*(async\s*)?(\(|function|[\w$]+\s*=>)/,
  /^(const|let|var)\s+[A-ZÄÖÜ_0-9]{3,}\s*=/,
  /^\s*(interface|type|enum)\s+[\w$]+/,
  /^\/\*\*?\s*$/, // Blockkommentar am Anfang: nur mit Folgezeile, siehe unten
  /^\s*<section\b[^>]*data-view=/,
  /^#{1,3}\s+\S/,
];
const ausgabe = [];
zeilen.forEach((z, i) => {
  const n = i + 1;
  if (/^\/\*\*?\s*$/.test(z)) {
    const naechste = (zeilen[i + 1] || "").replace(/^\s*\*\s?/, "").trim();
    if (naechste && (!suche || naechste.toLowerCase().includes(suche.toLowerCase()))) ausgabe.push(`${n}\t# ${naechste.slice(0, 100)}`);
    return;
  }
  if (!KOPF.some((r) => r.test(z))) return;
  const text = z.trim().slice(0, 110);
  if (suche && !text.toLowerCase().includes(suche.toLowerCase())) return;
  ausgabe.push(`${n}\t${text}`);
});
console.log(`${datei}: ${zeilen.length} Zeilen, ${ausgabe.length} Köpfe`);
console.log(ausgabe.join("\n"));
