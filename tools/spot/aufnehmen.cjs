/*
 * Nimmt die Bildschirme für den Werbefilm aus der echten App auf, mit den
 * Beispieldaten der Demo. Vorher: npm run build:demo. Aufruf aus dem Projekt:
 *   node tools/spot/aufnehmen.cjs
 * Schreibt nach tools/spot/app (nicht im Repo).
 */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const DEMO = process.env.DEMO || path.join(__dirname, "../../dist-demo"), ZIEL = path.join(__dirname, "app");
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

  async function neu(uhr, hoehe = 800) {
    const ctx = await b.newContext({ viewport: { width: 390, height: hoehe }, deviceScaleFactor: 3, serviceWorkers: "block", colorScheme: "dark", hasTouch: true, isMobile: true, timezoneId: "Europe/Berlin", locale: "de-DE" });
    await ctx.route((u) => !u.href.startsWith("http://localhost"), (r) => r.abort());
    const p = await ctx.newPage();
    await p.clock.install({ time: new Date(`${process.env.DATUM || "2026-12-22"}T${uhr}:00+01:00`) });
    await p.goto(basis); await p.clock.runFor(3500);
    const klick = (muster) => p.evaluate((m) => { const alle = [...document.querySelectorAll("button")].filter((x) => new RegExp(m).test(x.textContent)); (alle.find((x) => x.offsetParent) ?? alle[0])?.click(); }, muster);
    await klick("Einführung beenden"); await p.clock.runFor(500);
    // Ohne Einführung, und ohne das d: das zeichnet der Film selbst, damit es sich bewegt.
    await p.addStyleTag({ content: ".ef-ebene{display:none!important} .orb-canvas{visibility:hidden!important} .orb::after{opacity:.0!important}" });
    return {
      p, klick,
      bild: (n) => p.screenshot({ path: path.join(ZIEL, `${n}.jpg`), type: "jpeg", quality: 94 }),
      geh: async (v, t = 2500) => {
        // Unter Last ging der erste Klick manchmal verloren, und das Bild zeigte die falsche Seite
        const offen = () => p.evaluate((v) => { const r = document.querySelector(`[data-view="${v}"]`)?.getBoundingClientRect(); return Boolean(r && r.height > 0); }, v);
        for (let i = 0; i < 5; i++) { await p.evaluate((v) => { let k = document.querySelector(`[data-go="${v}"]`); if (!k) { k = document.createElement("button"); k.dataset.go = v; k.hidden = true; document.body.append(k); } k.click(); }, v); await p.clock.runFor(t); if (await offen()) return; }
        throw new Error(`Seite ${v} ging nicht auf`);
      },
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
    // Für "Was kommt zu kurz": derselbe Tag, dazu eine Stunde für sich selbst
    await p.evaluate(async () => {
      const { store } = await import("/js/storage.js");
      const k = store.getKalender(), z = (h) => new Date(2026, 11, 22, h).getTime();
      k.termine.push({ ...k.termine[0], uid: "me", eid: "me", titel: "Me Time", ort: "", von: z(19), bis: z(20), ganztags: false, daevo: true });
      store.setKalender(k);
    });
    await geh("assistant", 500); await geh("kalender"); await bild("kalender-me");
  };

  // Für die weiteren Filme: die Woche vor und nach dem Planen, lange Seiten zum Durchlaufen, das Briefing am Morgen
  const woche = async () => {
    const { p, klick, bild, geh } = await neu("12:20");
    await geh("kalender"); await klick("^\\s*Woche\\s*$"); await p.clock.runFor(1500); await bild("woche-vor");
    await p.evaluate(async () => {
      const { store } = await import("/js/storage.js");
      const k = store.getKalender(), vorlage = k.termine[0];
      const z = (t, h, m) => new Date(2026, 11, t, h, m).getTime();
      for (const [t, h, titel] of [[22, 17, "Krafttraining"], [24, 17, "Krafttraining"], [26, 14, "Laufen"]]) k.termine.push({ ...vorlage, uid: `film${t}`, eid: `film${t}`, titel, ort: "", von: z(t, h, 0), bis: z(t, h + 1, 30), ganztags: false, daevo: true });
      store.setKalender(k);
    });
    await geh("assistant", 500); await geh("kalender"); await klick("^\\s*Woche\\s*$"); await p.clock.runFor(1500); await bild("woche-nach");
  };
  const lang = async () => {
    const { bild, geh } = await neu("12:20", 1400);
    for (const v of ["rezepte", "uebungen", "checkin"]) { await geh(v, 3500); await bild(`lang-${v}`); }
  };
  const morgens = async () => {
    const { p, klick, bild, geh } = await neu("06:40");
    await geh("tag"); await klick("Tagesbriefing"); await p.clock.runFor(1500); await bild("briefing-1");
    for (const i of [2, 3]) { await p.mouse.click(330, 500); await p.clock.runFor(1500); await bild(`briefing-${i}`); }
  };

  // Zwei echte Antworten für "Fünf Apps", ganz auf einer langen Seite
  const antworten = () => Promise.all([["lang-schlaf", "Hab schlecht geschlafen. Soll ich heute trainieren?"], ["lang-sortiert", "Plane meinen Tag"]].map(async ([n, frage]) => {
    const { p, klick, bild } = await neu("12:20", 1900);
    await p.fill("#chatInput", frage); await p.press("#chatInput", "Enter"); await p.clock.runFor(500); await klick("Ohne KI weiter");
    for (let i = 0; i < 5; i++) { await p.clock.runFor(1500); await p.waitForTimeout(100); }
    await p.evaluate(() => { document.querySelector("#transcript").scrollTop = 0; }); await bild(n);
  }));

  // Für die zehn Filme der zweiten Runde: Schlaf, Muskelkater, Diktat, kurze Antworten
  const runde2 = () => Promise.all([
    (async () => { const { p, bild, geh } = await neu("07:10", 1900); await geh("schlaf"); await bild("lang-schlafseite"); await geh("heute"); await bild("lang-heute"); await geh("balance"); await bild("lang-balance"); })(),
    (async () => {
      const { p, bild, geh } = await neu("08:30", 1500);
      for (let tag = 0; tag < 4; tag++) {
        await p.evaluate((n) => { const d = new Date(Date.UTC(2026, 11, 22 - n)).toISOString().slice(0, 10); return import("/js/storage.js").then(({ store }) => store.setSettings({ ...store.getSettings(), katerGefragt: "2026-12-22", muskelkater: { brust: d, trizeps: d, schulter_vorn: d } })); }, tag);
        await geh("assistant", 400); await geh("bereitschaft"); await p.evaluate(() => { document.querySelector('[data-view="bereitschaft"] .scroll').scrollTop = 480; }); await p.clock.runFor(300); await bild(`kater-${tag}`);
      }
    })(),
    ...[["frage-essen", "Zwei Eier, zwei Scheiben Vollkornbrot und 200 g Skyr"], ["frage-protein", "Wie viel Protein fehlt mir heute noch?"], ["frage-magnesium", "Erinnere mich um 21 Uhr an Magnesium"], ["frage-training", "Wann passt heute ein Training rein?"]].map(async ([n, frage]) => {
      const { p, klick, bild } = await neu("12:20", 1100);
      await p.fill("#chatInput", frage); await p.press("#chatInput", "Enter"); await p.clock.runFor(500); await klick("Ohne KI weiter");
      for (let i = 0; i < 5; i++) { await p.clock.runFor(1500); await p.waitForTimeout(100); }
      await p.evaluate(() => { document.querySelector("#transcript").scrollTop = 0; }); await bild(n);
      console.log(n, "|", (await p.evaluate(() => [...document.querySelectorAll("#transcript .msg, #transcript > *")].at(-1)?.innerText || "")).replace(/\s+/g, " ").slice(0, 400));
    }),
  ]);

  // Der neue Look in der App: Sonnenaufgang im Briefing, Abendroutine, Tag als Ring und Band, Rezeptkarte
  const ruhe = (p, ms = 2600) => p.waitForTimeout(ms);
  const vollerTag = (p) => p.evaluate(async () => {
    const { store } = await import("/js/storage.js"); const k = store.getKalender(), z = (h, m) => new Date(2026, 11, 22, h, m).getTime();
    for (const [titel, a, b] of [["Krafttraining", [17, 30], [18, 45]], ["Me Time", [20, 0], [21, 30]]]) k.termine.push({ ...k.termine[0], uid: titel, eid: titel, titel, ort: "", von: z(...a), bis: z(...b), ganztags: false, daevo: true });
    store.setKalender(k);
  });
  const runde3 = () => Promise.all([
    (async () => { const { p, bild, geh } = await neu("06:40", 844); await vollerTag(p); await geh("tag"); await p.evaluate(() => document.querySelector("#btnBriefingMorgen").click()); for (const i of [1, 2, 3]) { if (i > 1) await p.mouse.click(330, 500); await p.clock.runFor(1200); await ruhe(p); await bild(`neu-morgen-${i}`); } })(),
    (async () => { const { p, bild, geh } = await neu("21:40", 844); await vollerTag(p); await geh("checkin"); await p.evaluate(() => window.daevoAbend?.()); await p.clock.runFor(800); await p.evaluate(() => [...document.querySelectorAll("button")].find((x) => /Abendroutine|Schlafroutine/.test(x.textContent) && x.offsetParent)?.click()); await p.clock.runFor(1500); await ruhe(p); await bild("neu-abend"); })(),
    (async () => { const { p, bild, geh } = await neu("20:15", 844); await vollerTag(p); await geh("tag"); await p.evaluate(() => document.querySelector("#btnBriefingAbend").click()); for (const i of [1, 2, 3]) { if (i > 1) await p.mouse.click(330, 500); await p.clock.runFor(1200); await ruhe(p); await bild(`neu-abend-${i}`); } })(),
    (async () => { const { p, bild, geh } = await neu("12:20", 1400); await vollerTag(p); await geh("kalender"); await ruhe(p); await bild("neu-ring"); await geh("tag"); await ruhe(p); await bild("neu-band"); })(),
    // Derselbe Rest wie im Film: rund 700 kcal am Abend, dann blättern bis zum Hähnchen Curry
    (async () => {
      const { p, bild, geh } = await neu("18:40", 1400); await geh("rezepte"); await ruhe(p, 800);
      const offen = await p.evaluate(() => Number(document.querySelector("#rzRest b").textContent.replace(/\D/g, "")));
      await p.evaluate(async (n) => { const { store, todayIso } = await import("/js/storage.js"); const d = store.getDay(todayIso()); d.meals.push({ id: "film", text: "Mittag", at: "13:00", source: "hand", feeling: null, entries: [{ name: "Bowl mit Lachs", quantity: "1 Portion", kcal: n, proteinG: 30, fatG: 20, carbsG: 60 }] }); store.setDay(todayIso(), d); }, offen - 700);
      await geh("assistant", 400); await geh("rezepte"); await ruhe(p, 800); await p.evaluate(() => [...document.querySelectorAll('[data-view="rezepte"] button')].find((x) => x.textContent.trim() === "Abend")?.click()); await ruhe(p, 500);
      for (let i = 0; i < 40 && !/Hähnchen Curry/.test(await p.textContent("#rzKarte h2")); i++) { await p.evaluate(() => document.querySelector("#rzWeiter").click()); await p.clock.runFor(200); }
      console.log(await p.textContent("#rzRest"), "|", await p.textContent("#rzKarte h2")); await ruhe(p, 1200); await bild("neu-rezepte");
    })(),
  ]);

  // Runde 4: der Chat versteht Termine, Aufgaben und Fragen, dazu der Feiertag. Jeder Name ist ein Gespräch.
  const GESPRAECHE = {
    termin: ["-Trag Sonntag um 10 Uhr Friseur ein", "Morgen um 17 Uhr Zahnarzt"], aufgaben: ["Ich muss heute noch einkaufen, die Wäsche machen und Mama anrufen"], alltag: ["-Trag Sonntag um 10 Uhr Friseur ein", "Um 14 Uhr Teams Call, um 16 Uhr mit Mia zum Zahnarzt, dem Steuerberater antworten und einkaufen"], ben: ["-Trag Sonntag um 10 Uhr Friseur ein", "Um 14 Uhr Teams Call, um 16 Uhr mit Ben zum Zahnarzt, dem Steuerberater antworten und einkaufen"],
    frei: ["Trag morgen um 15 Uhr Zahnarzt ein", "Bin ich morgen um 15:30 frei?"], kaffee: ["Bis wann darf ich heute noch Kaffee trinken?"], schlaf: ["-Trag Sonntag um 10 Uhr Friseur ein", "Trag heute 20 bis 22:30 Uhr Volleyball ein", "Wann soll ich heute ins Bett?"],
    schulter: ["Meine Schulter zwickt, was soll ich trainieren?"], kreatin: ["Ist Kreatin sinnvoll?", "Woher weißt du das?"], gemischt: ["3 Eier gegessen, 60 Minuten trainiert und ich muss noch einkaufen"],
    eiweiss: ["Wie viel Protein pro Mahlzeit?"], bauch: ["Wie nehme ich am Bauch ab?"],
  };
  const runde4 = () => Promise.all([...Object.entries(GESPRAECHE).map(async ([n, saetze]) => {
    // 792 hoch: mit der Statusleiste passt das Eingabefeld ganz auf das iPhone
    const { p, klick, bild } = await neu("12:20", n === "alltag" || n === "ben" ? 792 : 844);
    // Ein Satz mit Minus davor ist nur Vorlauf und steht nicht im Bild
    for (const [k, roh] of saetze.entries()) { const f = roh.replace(/^-/, ""); if (k && saetze[k - 1][0] === "-") await p.evaluate(() => document.querySelectorAll("#transcript > *").forEach((e) => { e.dataset.vor = "1"; }));
      await p.fill("#chatInput", f); await p.press("#chatInput", "Enter"); await p.clock.runFor(500); await klick("Ohne KI weiter"); for (let i = 0; i < 4; i++) { await p.clock.runFor(1500); await p.waitForTimeout(80); } }
    if (saetze[0][0] === "-") await p.addStyleTag({ content: "#transcript > *:nth-child(-n+2){display:none!important}" });
    await p.waitForTimeout(100); await bild(`chat-${n}`);
    console.log(n, "|", (await p.evaluate(() => [...document.querySelectorAll("#transcript > *")].map((e) => e.innerText).join(" >> "))).replace(/\s+/g, " ").slice(0, 420));
  })]);
  // Ein Gespräch allein: node tools/spot/aufnehmen.cjs chat alltag
  if (process.argv[2] === "chat") { for (const k of Object.keys(GESPRAECHE)) if (k !== process.argv[3]) delete GESPRAECHE[k]; await runde4(); await b.close(); server.close(); return; }
  // DATUM=2026-12-25 node tools/spot/aufnehmen.cjs feiertag
  if (process.argv[2] === "feiertag") { const { bild, geh, p } = await neu("10:35", 844); await geh("tag"); await p.waitForTimeout(1500); await bild("feiertag"); await b.close(); server.close(); return; }
  // Nur die Liste der Übungen, wenn sich ihre Zahl ändert
  if (process.argv[2] === "uebungen") { const { bild, geh } = await neu("12:20", 1400); await geh("uebungen", 3500); await bild("lang-uebungen"); await b.close(); server.close(); return; }
  if (process.argv[2] === "runde4") { await runde4(); await b.close(); server.close(); return; }

  // Ein Name hinter dem Befehl nimmt nur diesen Teil neu auf
  if (process.argv[2] === "runde3") { await runde3(); await b.close(); server.close(); return; }
  if (process.argv[2] === "runde2") { await runde2(); await b.close(); server.close(); return; }
  if (process.argv[2] === "antworten") { await antworten(); await b.close(); server.close(); return; }
  await Promise.all([antworten(), gespraech(), heute(), rest(), woche(), lang(), morgens()]);
  fs.writeFileSync(path.join(ZIEL, "orte.json"), JSON.stringify(orte));
  await b.close(); server.close();
})();
