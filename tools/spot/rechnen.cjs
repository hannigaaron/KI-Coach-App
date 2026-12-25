/*
 * Rechnet einen Film Bild für Bild.
 *   node tools/spot/rechnen.cjs zeit quer            1920x1080, 60 Bilder je Sekunde
 *   node tools/spot/rechnen.cjs zeit hoch            1080x1920 für Reels und TikTok
 *   node tools/spot/rechnen.cjs zeit quer 3.1 9.4    nur diese Zeitpunkte als Vorschau
 *   CTA="Jetzt folgen" node tools/spot/rechnen.cjs zeit hoch   nur das Ende mit anderem Knopf, siehe vorstart.sh
 */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const WURZEL = path.join(__dirname, "../.."), AUS = path.join(__dirname, "aus");
const [film = "satz", art = "quer", ...punkte] = process.argv.slice(2);
const [B, H] = art === "hoch" ? [1080, 1920] : [1920, 1080], FPS = Number(process.env.FPS) || 60, TEILE = 4;
const CTA = process.env.CTA || "", ALT = ["3 Tage kostenlos testen", "Jetzt ausprobieren", "Lücke finden"];
const orte = JSON.parse(fs.readFileSync(path.join(__dirname, "app/orte.json"), "utf8"));
const TYP = { ".html": "text/html", ".js": "text/javascript", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
fs.mkdirSync(AUS, { recursive: true });

(async () => {
  const server = http.createServer((q, a) => fs.readFile(path.join(WURZEL, path.normalize(decodeURIComponent(new URL(q.url, "http://x").pathname))), (f, d) => { a.writeHead(f ? 404 : 200, { "content-type": TYP[path.extname(q.url.split("?")[0])] || "application/octet-stream" }); a.end(d); })).listen(0);
  const b = await chromium.launch({ args: ["--force-color-profile=srgb"] });
  const seite = async () => {
    const p = await b.newPage({ viewport: { width: B, height: H } });
    p.on("pageerror", (e) => console.log("FEHLER", e.message));
    await p.addInitScript(([o, svg]) => { window.ORTE = o; window.BLOCK = o.block; window.ORBS = o.orbs; window.WORTMARKE = svg; }, [orte, fs.readFileSync(path.join(WURZEL, "apps/pwa/brand/daevo-wordmark.svg"), "utf8").replace(/<title>.*?<\/title>/, "").replace(/ width="\d+"/, "")]);
    await p.goto(`http://localhost:${server.address().port}/tools/spot/film.html?film=${film}`);
    await p.evaluate(() => window.bereitZumBild);
    if (CTA) await p.evaluate(([alt, neu]) => { /* format.js bringt einen eigenen Knopf mit, der steht zuletzt */ window.KNOPF = [...document.querySelectorAll("#buehne span")].sort((a, b) => Number(!!b.closest("#ende")) - Number(!!a.closest("#ende"))).filter((e) => !e.children.length && alt.includes(e.textContent)).pop(); if (window.KNOPF) KNOPF.textContent = neu; }, [ALT, CTA]);
    return p;
  };
  if (punkte.length) {
    const p = await seite();
    for (const t of punkte) { await p.evaluate((t) => zeige(t), Number(t)); await p.screenshot({ path: path.join(AUS, `v-${film}-${art}-${Number(t).toFixed(2).padStart(5, "0")}.jpg`), type: "jpeg", quality: 85 }); }
  } else {
    const erste = await seite(), dauer = await erste.evaluate(() => window.DAUER), N = Math.round(FPS * dauer);
    // Mit anderem Knopf reicht das Ende: ab dem letzten Bild, auf dem der Knopf noch nicht zu sehen ist
    const A = CTA ? await erste.evaluate(([n, f]) => { const sicht = (e) => { let o = 1; for (; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e); o *= c.visibility === "hidden" ? 0 : Number(c.opacity); } return o; }; for (let i = n - 60; i > 0; i -= 3) { zeige(i / f); if (sicht(KNOPF) < .002) return i; } return 0; }, [N, FPS]) : 0;
    const je = Math.ceil((N - A) / TEILE); await erste.close();
    await Promise.all(Array.from({ length: TEILE }, async (_, k) => {
      const p = await seite();
      const ff = spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "10", "-pix_fmt", "yuv420p", path.join(AUS, `${film}-${art}-${k}.mp4`)], { stdio: ["pipe", "inherit", "inherit"] });
      for (let i = A + k * je; i < Math.min(N, A + (k + 1) * je); i++) {
        await p.evaluate((t) => zeige(t), i / FPS);
        const d = await p.screenshot({ type: "jpeg", quality: 96 });
        if (!ff.stdin.write(d)) await new Promise((r) => ff.stdin.once("drain", r));
      }
      ff.stdin.end(); await new Promise((r) => ff.on("close", r));
    }));
    fs.writeFileSync(path.join(AUS, `${film}-${art}.txt`), Array.from({ length: TEILE }, (_, k) => `file '${film}-${art}-${k}.mp4'`).join("\n"));
    if (CTA) console.log(A / FPS);
  }
  await b.close(); server.close();
})();
