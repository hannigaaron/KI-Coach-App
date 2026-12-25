/* Die Plakate für Instagram, 1080 x 1350: node tools/spot/bilder4.cjs [name ...], ergibt aus/plakate4/<n>-<name>.png. Vorher die Geräte rechnen, siehe geraet.py */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const WURZEL = path.join(__dirname, "../.."), AUS = path.join(__dirname, "aus/plakate4"); fs.mkdirSync(AUS, { recursive: true });
(async () => {
  const TYP = { ".html": "text/html", ".js": "text/javascript", ".cjs": "text/javascript", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
  const server = http.createServer((q, a) => fs.readFile(path.join(WURZEL, path.normalize(decodeURIComponent(new URL(q.url, "http://x").pathname))), (f, d) => { a.writeHead(f ? 404 : 200, { "content-type": TYP[path.extname(q.url)] || "application/octet-stream" }); a.end(d); })).listen(0);
  const b = await chromium.launch({ args: ["--force-color-profile=srgb"] }), p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  p.on("pageerror", (e) => console.log("FEHLER", e.message)); p.on("response", (r) => r.status() === 404 && console.log("FEHLT", r.url()));
  await p.addInitScript((n) => { window.NUR = n; }, process.argv.slice(2));
  const wort = (n) => fs.readFileSync(path.join(WURZEL, `apps/pwa/brand/${n}.svg`), "utf8").replace(/<title>.*?<\/title>/, "").replace(/ width="\d+"/, "");
  await p.addInitScript(([a, b]) => { window.WORT = a; window.WORT_HELLGRUND = b; }, [wort("daevo-wordmark"), wort("daevo-wordmark-deep")]);
  await p.goto(`http://localhost:${server.address().port}/tools/spot/bilder4.html`); await p.evaluate(() => Promise.all([document.fonts.load("700 80px Satoshi").then(() => document.fonts.ready).then(() => new Promise((r) => setTimeout(r, 500))), ...[...document.images].map((b) => b.decode().catch(() => {}))]));
  // Nichts darf über den Rand laufen, und kein Text auf einem anderen liegen
  console.log(await p.evaluate(() => [...document.querySelectorAll(".p")].flatMap((e) => {
    const o = e.getBoundingClientRect(), kasten = [...e.querySelectorAll(".logo,.claim,h1,.u,.i,.knopf,.url")].map((x) => { const r = document.createRange(); r.selectNodeContents(x); const b = x.matches(".knopf,.logo,.url") ? x.getBoundingClientRect() : r.getBoundingClientRect(); return [x.className || "h1", b.left - o.left, b.top - o.top, b.right - o.left, b.bottom - o.top]; }), f = [];
    kasten.forEach((a, i) => { if (a[1] < 40 || a[3] > 1040 || a[4] > 1330) f.push(`${e.dataset.name}: ${a[0]} am Rand ${a.slice(1).map(Math.round)}`); kasten.slice(i + 1).forEach((b) => { if (Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 2 && Math.min(a[4], b[4]) - Math.max(a[2], b[2]) > 8) f.push(`${e.dataset.name}: ${a[0]} auf ${b[0]}`); }); });
    return f; }).join("\n") || "Alles hat Platz."));
  for (const [i, n] of await p.evaluate(() => [...document.querySelectorAll(".p")].map((e) => [Number(e.id.slice(1)), e.dataset.name]))) await p.locator(`#p${i}`).screenshot({ path: path.join(AUS, `${String(i).padStart(2, "0")}-${n}.png`) });
  await b.close(); server.close();
})();
