/*
 * Nimmt die Bildschirme für den Werbefilm aus der echten App auf, mit den
 * Beispieldaten der Demo. Vorher: npm run build:demo. Aufruf aus dem Projekt:
 *   node tools/spot/aufnehmen.cjs
 * Schreibt nach tools/spot/app (nicht im Repo).
 */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const DEMO = path.join(__dirname, "../../dist-demo"), ZIEL = path.join(__dirname, "app");
const TYP = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json" };
fs.mkdirSync(ZIEL, { recursive: true });
const orte = { orbs: [], block: null };

(async () => {
  const server = http.createServer((q, a) => {
    let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
    fs.readFile(path.join(DEMO, path.normalize(p)), (f, d) => { if (f) { a.writeHead(404); a.end(); } else { a.writeHead(200, { "content-type": TYP[path.extname(p)] || "application/octet-stream" }); a.end(d); } });
  }).listen(0);
  const basis = `http://localhost:${server.address().port}/`;
  const b = await chromium.launch();

  async function neu(uhr) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 3, serviceWorkers: "block", colorScheme: "dark", hasTouch: true, isMobile: true, timezoneId: "Europe/Berlin", locale: "de-DE" });
    await ctx.route((u) => !u.href.startsWith("http://localhost"), (r) => r.abort());
    const p = await ctx.newPage();
    await p.clock.install({ time: new Date(`2026-12-22T${uhr}:00+01:00`) });
    await p.goto(basis); await p.clock.runFor(3500);
    const klick = (muster) => p.evaluate((m) => [...document.querySelectorAll("button")].find((x) => new RegExp(m).test(x.textContent))?.click(), muster);
    await klick("Einführung beenden"); await p.clock.runFor(500);
    // Ohne Einführung, und ohne das d: das zeichnet der Film selbst, damit es sich bewegt.
    await p.addStyleTag({ content: ".ef-ebene{display:none!important} .orb-canvas{visibility:hidden!important} .orb::after{opacity:.0!important}" });
    return {
      p, klick,
      bild: (n) => p.screenshot({ path: path.join(ZIEL, `${n}.jpg`), type: "jpeg", quality: 94 }),
      geh: async (v, t = 2500) => { await p.evaluate((v) => document.querySelector(`[data-go="${v}"]`).click(), v); await p.clock.runFor(t); },
    };
  }

  const gespraech = async () => {
    const { p, klick, bild } = await neu("12:20");
    await bild("start");
    orte.orbs[0] = await p.evaluate(() => { const r = document.querySelector("#orb canvas").getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
    const worte = "200 g Hähnchen, 250 g Reis und Brokkoli".split(" ");
    for (let i = 1; i <= worte.length; i++) { await p.fill("#chatInput", worte.slice(0, i).join(" ")); await p.clock.runFor(120); await bild(`tippen-${i}`); }
    await p.press("#chatInput", "Enter"); await p.clock.runFor(500);
    await klick("Ohne KI weiter");
    for (let i = 0; i < 6; i++) { await p.clock.runFor(1500); await p.waitForTimeout(100); }
    orte.orbs[1] = await p.evaluate(() => { const r = document.querySelector("#orb canvas").getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
    await bild("antwort");
  };

  const heute = async () => {
    const { p, bild, geh } = await neu("12:20");
    await p.addStyleTag({ content: "*{transition:none!important;animation:none!important}" });
    const posten = [["Hähnchenbrust", 240, 46, 5, 0], ["Reis", 325, 7, 1, 71], ["Brokkoli", 51, 4, 1, 10]];
    for (let k = 0; k <= 30; k++) {
      await p.evaluate(async ([posten, f]) => {
        const { store, todayIso } = await import("/js/storage.js");
        const t = todayIso(), d = store.getDay(t);
        d.meals = d.meals.filter((m) => m.id !== "film");
        if (f > 0) d.meals.push({ id: "film", text: "Mittagessen", at: "12:20", source: "text", feeling: null, entries: posten.map(([name, a, b, c, e]) => ({ name, quantity: "1", kcal: a * f, proteinG: b * f, fatG: c * f, carbsG: e * f })) });
        store.setDay(t, d);
      }, [posten, k / 30]);
      await geh("heute", 1500);
      await bild(`heute-${String(k).padStart(2, "0")}`);
    }
  };

  const rest = async () => {
    const { p, bild, geh } = await neu("12:20");
    await geh("kalender"); await bild("kalender-vor");
    await p.evaluate(async () => {
      const { store } = await import("/js/storage.js");
      const k = store.getKalender(), z = (h, m) => new Date(2026, 11, 22, h, m).getTime();
      const vorlage = k.termine[0];
      k.termine.push({ ...vorlage, uid: "film", eid: "film", titel: "Krafttraining", ort: "", von: z(17, 0), bis: z(18, 15), ganztags: false, daevo: true });
      store.setKalender(k);
    });
    await geh("assistant", 500); await geh("kalender"); await bild("kalender-nach");
    orte.block = await p.evaluate(() => { let e = [...document.querySelectorAll('[data-view="kalender"] *')].find((x) => x.children.length === 0 && x.textContent.trim() === "Krafttraining"); while (e.parentElement.getBoundingClientRect().height < 90 && e.parentElement.getBoundingClientRect().width < 340) e = e.parentElement; const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
    for (const v of ["bereitschaft", "balance", "uebungen", "tag"]) { await geh(v); await bild(v); }
  };

  await Promise.all([gespraech(), heute(), rest()]);
  fs.writeFileSync(path.join(ZIEL, "orte.json"), JSON.stringify(orte));
  await b.close(); server.close();
})();
