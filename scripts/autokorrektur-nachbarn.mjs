/**
 * Erzeugt apps/pwa/js/autokorrektur-nachbarn.js: übliche deutsche Wörter und
 * Namen, die nah an einem bekannten Wort klingen und deshalb nie korrigiert
 * werden dürfen.
 *
 *   npm run build und dann node scripts/autokorrektur-nachbarn.mjs liste.txt
 *
 * liste.txt: ein Wort je Zeile, klein, häufigste zuerst. Benutzt wurde die
 * deutsche Liste aus wordfreq 3.1.1, davon die ersten 100000. Neu erzeugen,
 * wenn viele neue Lebensmittel, Übungen oder Alltagswörter dazukommen.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";

// Diese stehen in der Liste nur, weil sie Vertipper sind.
const DOCH = new Set(["lind", "riffchen", "bisopf", "giesen", "sontag", "waser", "calendar"]);
if (isMainThread) {
  const ziel = new URL("../apps/pwa/js/autokorrektur-nachbarn.js", import.meta.url);
  // Was schon geschützt war, bleibt es. Mit neuen Zielen entsteht oft nur ein
  // Gleichstand, und der verdeckt hier ein Wort, das im Alltag doch getroffen wird.
  const alt = readFileSync(ziel, "utf8").match(/"(.*)"/)?.[1].split(" ").filter(Boolean) ?? [];
  writeFileSync(ziel, 'export const NACHBARN = "";\n');
  const woerter = readFileSync(process.argv[2], "utf8").split("\n").filter(Boolean).slice(0, 100000);
  const teile = await Promise.all([0, 1, 2, 3].map((k) => new Promise((ok, nein) => {
    new Worker(new URL(import.meta.url), { workerData: woerter.filter((_, i) => i % 4 === k) }).on("message", ok).on("error", nein);
  })));
  const nah = [...new Set([...alt, ...teile.flat()])].sort();
  writeFileSync(ziel, `/* Erzeugt von scripts/autokorrektur-nachbarn.mjs, nicht von Hand ändern. */\nexport const NACHBARN = "${nah.join(" ")}";\n`);
  console.log(nah.length, "Wörter");
} else {
  const { autokorrektur } = await import("../apps/pwa/js/autokorrektur.js");
  parentPort.postMessage(workerData.filter((w) => !DOCH.has(w) && autokorrektur(w, { alle: true }).toLowerCase() !== w));
}
