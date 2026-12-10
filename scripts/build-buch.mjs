/**
 * Baut das Familienbuch als eigene App nach dist-buch.
 *
 * Die Ansicht (`apps/pwa/js/familienbuch.js`, `apps/pwa/familienbuch.css`) und
 * der Rechenkern kommen aus derselben Quelle wie in daevo. Hier wird nichts
 * kopiert und weitergepflegt, nur beim Bauen zusammengelegt, damit eine
 * Korrektur an einer Stelle in beiden Apps ankommt.
 *
 * Das Impressum liegt nur einmal im Baum, in `apps/pwa/rechtliches`. Es wird
 * beim Bauen übernommen: dieselbe Person, dieselben Angaben, kein zweiter
 * Ort, an dem sie veralten.
 */
import { cp, mkdir, rm, readdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { satoshiHolen } from "./schrift-holen.mjs";

const root = process.cwd();
const out = join(root, "dist-buch");

if (!existsSync(join(root, "packages/core/dist/index.js"))) {
  console.error('Fehlt: packages/core/dist/index.js\nZuerst "npm run build" ausführen.');
  process.exit(1);
}

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(join(root, "apps/buch"), out, { recursive: true, filter: (q) => !q.endsWith(".test.js") });

// Geteilt mit daevo.
await cp(join(root, "apps/pwa/familienbuch.css"), join(out, "familienbuch.css"));
await mkdir(join(out, "js"), { recursive: true });
await cp(join(root, "apps/pwa/js/familienbuch.js"), join(out, "js/familienbuch.js"));

await mkdir(join(out, "lib/core"), { recursive: true });
for (const e of await readdir(join(root, "packages/core/dist"), { withFileTypes: true })) {
  if (e.isFile() && e.name.endsWith(".js") && !e.name.endsWith(".test.js")) {
    await cp(join(root, "packages/core/dist", e.name), join(out, "lib/core", e.name));
  }
}

// Nur die Fotos der Rezepte, die im Buch stehen. Rund 60 Dateien statt des ganzen Bildordners von daevo.
const { BUCH } = await import(join(root, "packages/core/dist/index.js"));
await mkdir(join(out, "img/rezepte"), { recursive: true });
let fotos = 0;
for (const r of BUCH) {
  const quelle = join(root, "apps/pwa/img/rezepte", `${r.id}.jpg`);
  if (r.foto && existsSync(quelle)) { await cp(quelle, join(out, "img/rezepte", `${r.id}.jpg`)); fotos++; }
}

const schriftDa = await satoshiHolen(join(out, "schrift"), join(root, "node_modules/.cache/daevo-schrift"));
if (!schriftDa) console.warn("Satoshi fehlt, das Buch zeigt die Systemschrift.");

// Rechtstexte: Impressum aus daevo, mit den Links dieser App.
const recht = join(root, "apps/pwa/rechtliches");
await cp(join(recht, "recht.css"), join(out, "rechtliches/recht.css"));
const nav = '<nav class="recht"><a href="datenschutz.html">Datenschutz</a><a href="impressum.html">Impressum</a></nav>';
const impressum = (await readFile(join(recht, "impressum.html"), "utf8"))
  .replace(/<nav class="recht">[\s\S]*?<\/nav>/, nav)
  .replace(/<title>[^<]*<\/title>/, "<title>Impressum Familienbuch</title>");
await writeFile(join(out, "rechtliches/impressum.html"), impressum);

await writeFile(join(out, ".nojekyll"), "");

// Syntax und Verweise prüfen, bevor etwas veröffentlicht wird.
const dateien = ["app.js", "config.js", "js/familienbuch.js", "sw.js"];
for (const d of dateien) {
  try { execFileSync(process.execPath, ["--check", join(out, d)], { stdio: "pipe" }); }
  catch (f) { console.error(`\nSyntaxfehler in ${d}\n${String(f.stderr || f.message).trim()}\n`); process.exit(1); }
}
const sw = await readFile(join(out, "sw.js"), "utf8");
const kern = [...(sw.match(/const KERN = \[([^\]]*)\]/)?.[1] ?? "").matchAll(/"\.\/([^"]*)"/g)].map((m) => m[1]).filter(Boolean);
const fehlend = kern.filter((k) => !existsSync(join(out, k)));
if (fehlend.length) { console.error(`Der Service Worker nennt Dateien, die es nicht gibt: ${fehlend.join(", ")}`); process.exit(1); }

const config = await readFile(join(out, "config.js"), "utf8");
if (/sk-ant-|BEGIN [A-Z ]*PRIVATE KEY/.test(config)) { console.error("In config.js steht etwas Geheimes. Die Datei geht ins Netz."); process.exit(1); }

console.log(`dist-buch gebaut, ${BUCH.length} Rezepte, ${fotos} Fotos.`);
if (/url:\s*""/.test(config)) console.warn("Hinweis: coaching.url in apps/buch/config.js ist leer, das Buch zeigt dann kein Angebot.");
const offen = (await readFile(join(out, "rechtliches/datenschutz.html"), "utf8")).match(/class="offen"/g)?.length ?? 0;
if (offen) console.warn(`Achtung, ${offen} offene Stelle in der Datenschutzerklärung, vor dem Start ausfüllen.`);
console.warn("Hinweis: apps/buch/brand/logo.svg ist ein Platzhalter. Das Originallogo ersetzen.");
