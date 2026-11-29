/**
 * Rendert jede Ansicht der Fassung für Nutzer und prüft sie, oder macht
 * daraus die Screenshots für den App Store.
 *
 *   npm run build:demo
 *   node tools/store/ansichten.mjs breiten            Überlauf bei 320 bis 768 Pixeln
 *   node tools/store/ansichten.mjs screenshots <Ordner>   Store Bilder, 1320 x 2868
 *
 * Playwright liegt nicht im Projekt (keine Abhängigkeit). Pfad über
 * PLAYWRIGHT, Standard /opt/node-tools/node_modules/playwright/index.mjs.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT || "/opt/node-tools/node_modules/playwright/index.mjs").href);
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../dist-demo");
const TYP = { ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".html": "text/html", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => {
  let u = q.url.split("?")[0];
  if (u.endsWith("/")) u += "index.html";
  try { const d = fs.readFileSync(path.join(root, u)); r.setHeader("content-type", TYP[path.extname(u)] || "application/octet-stream"); r.end(d); }
  catch { r.statusCode = 404; r.end(); }
}).listen(0);
const port = srv.address().port;

const ANSICHTEN = ["assistant", "heute", "essen", "rezepte", "einkauf", "uebungen", "bereitschaft", "schlaf", "tag", "kalender", "balance", "standards", "checkin", "bericht", "empfehlungen", "profil"];
const modus = process.argv[2] || "breiten";

async function seite(browser, opt) {
  const pg = await browser.newPage(opt);
  await pg.clock.install({ time: new Date("2026-11-26T10:40:00") });
  await pg.goto(`http://localhost:${port}/`);
  await pg.waitForTimeout(2500);
  await pg.evaluate(() => {
    const k = "daevo.v1.settings";
    const s = JSON.parse(localStorage.getItem(k) || "{}");
    Object.assign(s, { einfuehrungGesehen: true, berechtigungenGefragt: true, morgenAngeboten: "2026-11-26", kiEinwilligung: { fassung: 99, ja: false } });
    localStorage.setItem(k, JSON.stringify(s));
  });
  await pg.reload();
  await pg.waitForTimeout(2500);
  return pg;
}

async function zeige(pg, name) {
  await pg.evaluate((n) => {
    for (const el of document.querySelectorAll(".blatt:not([hidden]), #aboBlatt:not([hidden]), #kiBlatt:not([hidden])")) el.hidden = true;
    document.querySelector(`[data-go="${n}"]`)?.click();
  }, name);
  await pg.waitForTimeout(700);
}

const browser = await chromium.launch();
if (modus === "breiten") {
  let fehler = 0;
  for (const breite of [320, 360, 375, 390, 414, 768]) {
    const pg = await seite(browser, { viewport: { width: breite, height: 800 }, colorScheme: "dark" });
    for (const name of ANSICHTEN) {
      await zeige(pg, name);
      const r = await pg.evaluate(() => {
        const sicht = document.querySelector(".view:not([hidden])");
        if (!sicht) return { ok: false, grund: "keine Ansicht sichtbar" };
        const b = window.innerWidth;
        // Ein Streifen zum Wischen darf breiter sein als der Bildschirm.
        const imStreifen = (e) => { for (let x = e.parentElement; x && x !== sicht; x = x.parentElement) { const o = getComputedStyle(x).overflowX; if (o === "auto" || o === "scroll" || o === "hidden") return true; } return false; };
        const raus = [...sicht.querySelectorAll("*")].filter((e) => {
          const c = e.getBoundingClientRect();
          return c.width > 0 && c.height > 0 && (c.right > b + 1 || c.left < -1) && !imStreifen(e);
        }).slice(0, 3).map((e) => `${e.tagName.toLowerCase()}${e.className ? "." + String(e.className).split(" ")[0] : ""}`);
        const quer = document.documentElement.scrollWidth > b + 1;
        return { ok: !quer && !raus.length, grund: quer ? "Seite scrollt seitlich" : raus.join(", ") };
      });
      if (!r.ok) { fehler++; console.log(`${breite}px ${name}: ${r.grund}`); }
    }
    await pg.close();
  }
  console.log(fehler ? `${fehler} Ansichten mit Überlauf.` : "Alle Ansichten passen in jede Breite.");
  process.exitCode = fehler ? 1 : 0;
} else if (modus === "screenshots") {
  const out = process.argv[3] || "store-screenshots";
  fs.mkdirSync(out, { recursive: true });
  const pg = await seite(browser, { viewport: { width: 440, height: 956 }, colorScheme: "dark", deviceScaleFactor: 3 });
  const bilder = [["01-start", "assistant"], ["02-heute", "heute"], ["03-essen", "essen"], ["04-training", "uebungen"], ["05-schlaf", "schlaf"], ["06-kalender", "kalender"], ["07-tag", "tag"]];
  for (const [datei, name] of bilder) {
    await zeige(pg, name);
    await pg.screenshot({ path: path.join(out, `${datei}.png`) });
    console.log(`${datei}.png`);
  }
  await pg.close();
}
await browser.close();
srv.close();
