/* Die Bilder für Instagram, 1080 x 1350: node tools/spot/bilder.cjs, ergibt aus/daevo-bild-<n>-<name>.png */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const WURZEL = path.join(__dirname, "../..");
const NAMEN = ["keine-zeit", "ein-satz", "eine-app", "lebensbereiche", "heute"];
(async () => {
  const TYP = { ".html": "text/html", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
  const server = http.createServer((q, a) => fs.readFile(path.join(WURZEL, path.normalize(decodeURIComponent(new URL(q.url, "http://x").pathname))), (f, d) => { a.writeHead(f ? 404 : 200, { "content-type": TYP[path.extname(q.url)] || "application/octet-stream" }); a.end(d); })).listen(0);
  const b = await chromium.launch({ args: ["--force-color-profile=srgb"] }), p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  p.on("pageerror", (e) => console.log("FEHLER", e.message)); p.on("requestfailed", (r) => console.log("FEHLT", r.url()));
  await p.addInitScript((svg) => { window.WORTMARKE = svg; }, fs.readFileSync(path.join(WURZEL, "apps/pwa/brand/daevo-wordmark.svg"), "utf8").replace(/<title>.*?<\/title>/, "").replace(/ width="\d+"/, ""));
  await p.goto(`http://localhost:${server.address().port}/tools/spot/bilder.html`); await p.evaluate(() => document.fonts.ready);
  for (const [i, n] of NAMEN.entries()) await p.locator(`#b${i + 1}`).screenshot({ path: path.join(__dirname, "aus", `daevo-bild-${i + 1}-${n}.png`) });
  await b.close(); server.close();
})();
