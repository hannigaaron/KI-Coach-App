/*
 * Rechnet den Film Bild für Bild und verbindet ihn mit dem Ton.
 *   node tools/spot/rechnen.cjs quer            1920x1080, 60 Bilder je Sekunde
 *   node tools/spot/rechnen.cjs hoch            1080x1920 für Reels und TikTok
 *   node tools/spot/rechnen.cjs quer 3.1 9.4    nur diese Zeitpunkte als Vorschau
 */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const WURZEL = path.join(__dirname, "../.."), AUS = path.join(__dirname, "aus");
const [art = "quer", ...punkte] = process.argv.slice(2);
const [B, H] = art === "hoch" ? [1080, 1920] : [1920, 1080], FPS = 60, DAUER = 30, TEILE = 4;
const orte = JSON.parse(fs.readFileSync(path.join(__dirname, "app/orte.json"), "utf8"));
const TYP = { ".html": "text/html", ".js": "text/javascript", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
fs.mkdirSync(AUS, { recursive: true });

(async () => {
  const server = http.createServer((q, a) => fs.readFile(path.join(WURZEL, path.normalize(decodeURIComponent(new URL(q.url, "http://x").pathname))), (f, d) => { a.writeHead(f ? 404 : 200, { "content-type": TYP[path.extname(q.url.split("?")[0])] || "application/octet-stream" }); a.end(d); })).listen(0);
  const b = await chromium.launch({ args: ["--force-color-profile=srgb"] });
  const seite = async () => {
    const p = await b.newPage({ viewport: { width: B, height: H } });
    p.on("pageerror", (e) => console.log("FEHLER", e.message));
    await p.addInitScript(([o, svg]) => { window.BLOCK = o.block; window.ORBS = o.orbs; window.WORTMARKE = svg; }, [orte, fs.readFileSync(path.join(WURZEL, "apps/pwa/brand/daevo-wordmark.svg"), "utf8").replace(/<title>.*?<\/title>/, "").replace(/ width="\d+"/, "")]);
    await p.goto(`http://localhost:${server.address().port}/tools/spot/film.html`);
    await p.evaluate(() => window.bereitZumBild);
    return p;
  };
  if (punkte.length) {
    const p = await seite();
    for (const t of punkte) { await p.evaluate((t) => zeige(t), Number(t)); await p.screenshot({ path: path.join(AUS, `v-${art}-${Number(t).toFixed(2).padStart(5, "0")}.jpg`), type: "jpeg", quality: 85 }); }
  } else {
    const N = FPS * DAUER, je = N / TEILE;
    await Promise.all(Array.from({ length: TEILE }, async (_, k) => {
      const p = await seite();
      const ff = spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "10", "-pix_fmt", "yuv420p", path.join(AUS, `${art}-${k}.mp4`)], { stdio: ["pipe", "inherit", "inherit"] });
      for (let i = k * je; i < (k + 1) * je; i++) {
        await p.evaluate((t) => zeige(t), i / FPS);
        const d = await p.screenshot({ type: "jpeg", quality: 96 });
        if (!ff.stdin.write(d)) await new Promise((r) => ff.stdin.once("drain", r));
      }
      ff.stdin.end(); await new Promise((r) => ff.on("close", r));
    }));
    fs.writeFileSync(path.join(AUS, `${art}.txt`), Array.from({ length: TEILE }, (_, k) => `file '${art}-${k}.mp4'`).join("\n"));
  }
  await b.close(); server.close();
})();
