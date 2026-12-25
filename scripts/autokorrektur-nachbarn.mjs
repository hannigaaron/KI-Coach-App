/**
 * Erzeugt apps/pwa/js/autokorrektur-nachbarn.js: übliche deutsche Wörter, die
 * nah an einem Lebensmittel klingen und deshalb nie korrigiert werden dürfen.
 *
 *   npm run build und dann node scripts/autokorrektur-nachbarn.mjs liste.txt
 *
 * liste.txt: ein Wort je Zeile, häufigste zuerst. Benutzt wurde die deutsche
 * Liste aus wordfreq 3.1.1, davon die ersten 60000. Neu erzeugen, wenn die
 * Tabelle viele neue Lebensmittel bekommt.
 */
import { readFileSync, writeFileSync } from "node:fs";
const ziel = new URL("../apps/pwa/js/autokorrektur-nachbarn.js", import.meta.url);
writeFileSync(ziel, 'export const NACHBARN = "";\n');
const { essenKorrigieren } = await import("../apps/pwa/js/autokorrektur.js");
// Diese stehen in der Liste nur, weil sie Namen oder Vertipper sind.
const DOCH = new Set(["lind", "riffchen", "bisopf"]);
const woerter = readFileSync(process.argv[2], "utf8").split("\n").filter(Boolean).slice(0, 60000);
const nah = woerter.filter((w) => !DOCH.has(w) && essenKorrigieren(w, { immer: true }).toLowerCase() !== w);
writeFileSync(ziel, `/* Erzeugt von scripts/autokorrektur-nachbarn.mjs, nicht von Hand ändern. */\nexport const NACHBARN = "${nah.sort().join(" ")}";\n`);
console.log(nah.length, "Wörter");
