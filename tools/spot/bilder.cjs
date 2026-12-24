/* Die Bilder für Instagram, 1080 x 1350: node tools/spot/bilder.cjs [neu], mit "neu" nur 16 bis 35, ergibt aus/daevo-bild-<n>-<name>.png
   CTA="Jetzt folgen" node tools/spot/bilder.cjs   Fassung vor dem Start im App Store, nach aus/vorstart */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const WURZEL = path.join(__dirname, "../..");
const CTA = process.env.CTA || "", AUS = path.join(__dirname, "aus", CTA ? "vorstart" : ""); fs.mkdirSync(AUS, { recursive: true });
const NAMEN = ["keine-zeit", "ein-satz", "eine-app", "lebensbereiche", "heute", "woche", "bereitschaft", "rezepte", "zu-kurz", "briefing", "standards", "uebungen", "kopf-voll", "jeden-tag", "gespraech"];
(async () => {
  const TYP = { ".html": "text/html", ".js": "text/javascript", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
  const server = http.createServer((q, a) => fs.readFile(path.join(WURZEL, path.normalize(decodeURIComponent(new URL(q.url, "http://x").pathname))), (f, d) => { a.writeHead(f ? 404 : 200, { "content-type": TYP[path.extname(q.url.split("?")[0])] || "application/octet-stream" }); a.end(d); })).listen(0);
  const b = await chromium.launch({ args: ["--force-color-profile=srgb"] }), p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  p.on("pageerror", (e) => console.log("FEHLER", e.message)); p.on("requestfailed", (r) => console.log("FEHLT", r.url()));
  await p.addInitScript((svg) => { window.WORTMARKE = svg; }, fs.readFileSync(path.join(WURZEL, "apps/pwa/brand/daevo-wordmark.svg"), "utf8").replace(/<title>.*?<\/title>/, "").replace(/ width="\d+"/, ""));
  // Das d aus Punkten kommt aus dem Kern der Filme
  await p.goto(`http://localhost:${server.address().port}/tools/spot/film.html?film=zeit`);
  const d = await p.evaluate(() => { const c = document.createElement("canvas"); c.width = 1100; c.height = 1240; const x = c.getContext("2d"); dMalen(x, { ox: 550, oy: 620, m: 1.36, t: 3, amp: 10, korn: 1.15 }); return c.toDataURL().split(",")[1]; });
  fs.writeFileSync(path.join(__dirname, "aus/d.png"), Buffer.from(d, "base64"));
  await p.goto(`http://localhost:${server.address().port}/tools/spot/bilder.html`); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => console.log("Bild fehlt", i.src)))));
  if (CTA) await p.evaluate((neu) => document.querySelectorAll(".cta").forEach((e) => { if (["3 Tage kostenlos testen", "Jetzt ausprobieren", "Probier es aus"].includes(e.textContent)) e.textContent = neu; }), CTA);
  const neu = await p.evaluate(() => [...document.querySelectorAll(".bild[data-name]")].map((e) => [e.id.slice(1), e.dataset.name]));
  for (const [nr, n] of neu) await p.locator(`#b${nr}`).screenshot({ path: path.join(AUS, `daevo-bild-${nr}-${n}.png`) });
  if (process.argv[2] !== "neu") for (const [i, n] of NAMEN.entries()) await p.locator(`#b${i + 1}`).screenshot({ path: path.join(AUS, `daevo-bild-${i + 1}-${n}.png`) });
  await b.close(); server.close();
})();
