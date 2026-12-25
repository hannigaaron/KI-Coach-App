/* Die Plakate für Instagram, 1080 x 1350: node tools/spot/bilder3.cjs, ergibt aus/plakate/daevo-plakat-<n>-<name>.png */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const WURZEL = path.join(__dirname, "../.."), AUS = path.join(__dirname, "aus/plakate"); fs.mkdirSync(AUS, { recursive: true });
(async () => {
  const TYP = { ".html": "text/html", ".js": "text/javascript", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
  const server = http.createServer((q, a) => fs.readFile(path.join(WURZEL, path.normalize(decodeURIComponent(new URL(q.url, "http://x").pathname))), (f, d) => { a.writeHead(f ? 404 : 200, { "content-type": TYP[path.extname(q.url)] || "application/octet-stream" }); a.end(d); })).listen(0);
  const b = await chromium.launch({ args: ["--force-color-profile=srgb"] }), p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  p.on("pageerror", (e) => console.log("FEHLER", e.message)); p.on("response", (r) => r.status() === 404 && console.log("FEHLT", r.url()));
  // Dunkel wie daevo-lockup-mono-black, auf hellem Grund
  await p.addInitScript((svg) => { window.WORT_HELL = svg; window.WORT_DUNKEL = svg.replace(/#96D8F0/gi, "#0B0D10"); }, fs.readFileSync(path.join(WURZEL, "apps/pwa/brand/daevo-wordmark.svg"), "utf8").replace(/<title>.*?<\/title>/, "").replace(/ width="\d+"/, ""));
  await p.goto(`http://localhost:${server.address().port}/tools/spot/bilder3.html`); await p.evaluate(() => document.fonts.ready); await p.waitForLoadState("networkidle");
  // Keine Zeile darf über den Rand laufen oder in den Ausschnitt ragen
  console.log(await p.evaluate(() => [...document.querySelectorAll(".p")].flatMap((e) => { const h = e.querySelector("h1"), r = document.createRange(); r.selectNodeContents(h); const b = r.getBoundingClientRect(), f = e.querySelector(".feld")?.getBoundingClientRect(), o = e.getBoundingClientRect(); return b.right > 1040 || (f && b.bottom > f.top) || b.bottom - o.top > 1240 ? [`${e.dataset.name}: rechts ${Math.round(b.right)}, unten ${Math.round(b.bottom - o.top)}, Feld ${f ? Math.round(f.top - o.top) : ""}`] : []; }).join("\n") || "Alle Zeilen passen."));
  for (const [i, n] of (await p.evaluate(() => [...document.querySelectorAll(".p")].map((e) => e.dataset.name))).entries()) await p.locator(`#p${i + 1}`).screenshot({ path: path.join(AUS, `daevo-plakat-${String(i + 1).padStart(2, "0")}-${n}.png`) });
  await b.close(); server.close();
})();
