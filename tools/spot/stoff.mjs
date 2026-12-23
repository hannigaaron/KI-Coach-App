/*
 * Holt echte Daten der App für die Filme: Gerichte mit Nährwerten, Übungen,
 * die Muskelkarte. Schreibt app/stoff.js (nicht im Repo).
 *   APP=/pfad/zum/projekt node tools/spot/stoff.mjs
 * Vorher in diesem Projekt npm run build, damit packages/core/dist aktuell ist.
 */
import { writeFileSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
const APP = process.env.APP || new URL("../..", import.meta.url).pathname;
const lade = (p) => import(pathToFileURL(`${APP}/${p}`).href);
const kern = await lade("packages/core/dist/rezepte-daten.js"), { UEBUNGEN } = await lade("apps/pwa/js/uebungen-daten.js"), { UMRISS, FLAECHEN } = await lade("apps/pwa/js/muskelkarte-pfade.js");
const rechnen = await lade("packages/core/dist/index.js");
const liste = Object.values(kern).find((x) => Array.isArray(x) && x[0]?.minuten);
const rezepte = liste.filter((r) => r.foto).map((r) => { const s = (f) => rechnen.rezeptPortion(r).posten.reduce((a, p) => a + (p[f] ?? 0), 0), n = { kcal: s("kcal"), proteinG: s("proteinG") || s("protein") }; return { id: r.id, name: r.name, minuten: r.minuten, kcal: Math.round(n.kcal ?? 0), protein: Math.round(n.proteinG ?? 0) }; });
const uebungen = UEBUNGEN.filter((u) => existsSync(`${APP}/apps/pwa/img/uebungen/${u.id}.jpg`)).map((u) => ({ id: u.id, name: u.name.replace(/\s*\(.*?\)/, "") }));
writeFileSync(new URL("app/stoff.js", import.meta.url), `window.STOFF=${JSON.stringify({ rezepte, uebungen, umriss: UMRISS, flaechen: FLAECHEN })};`);
console.log(rezepte.length, "Gerichte", uebungen.length, "Übungen", rezepte.slice(0, 3));
