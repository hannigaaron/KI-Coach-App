/**
 * Misst, wie viele typische Sätze der Regelweg ohne KI und ohne Netz ganz
 * versteht: jeder Posten gefunden, keiner offen. Aufruf:
 *   npx tsx tools/messung/essen-messen.ts [--offen]
 * Die Zahl ist die Untergrenze: mit Open Food Facts und KI kommt mehr dazu.
 */
import { readFileSync } from "node:fs";
import { parseMealOffline } from "../../packages/coach/src/parse-offline.js";

const saetze = readFileSync(new URL("./essen-saetze.txt", import.meta.url), "utf8").split("\n").map((s) => s.trim()).filter(Boolean);
let ganz = 0;
const luecken: string[] = [];
for (const satz of saetze) {
  const r = parseMealOffline(satz);
  if (r.entries.length > 0 && r.unresolved.length === 0) ganz++;
  else luecken.push(`${satz}  =>  gefunden ${r.entries.length}, offen: ${r.unresolved.join(" | ") || "alles"}`);
}
console.log(`${ganz} von ${saetze.length} ganz erkannt (${Math.round((ganz / saetze.length) * 100)} Prozent)`);
if (process.argv.includes("--offen")) console.log(luecken.join("\n"));
