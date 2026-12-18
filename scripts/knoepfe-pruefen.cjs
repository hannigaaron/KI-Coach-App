// Prüft gerendert, ob in einem Knopf ein Wort in zwei Zeilen bricht oder über
// den Rand des Knopfs reicht. Regel des Nutzers: ein Wort im Knopf steht ganz
// in einer Zeile. Gemessen wird in 360 und 390 Pixeln, hell und dunkel, über
// jede Ansicht und jedes Blatt. Zeilen mit Auslassungspunkten kürzen bewusst.
// Aufruf: npm run build:pwa, dann den Vorschauserver starten
//   PORT=8103 node scripts/serve-pages.mjs &
//   PORT=8103 node scripts/knoepfe-pruefen.cjs
// Braucht Playwright, das ist keine Abhängigkeit der App.
const { chromium } = require('playwright');
const PORT = process.env.PORT || '8099';
(async () => {
  const b = await chromium.launch();
  const befunde = new Map();
  for (const breite of [360, 390]) for (const modus of ['dark', 'light']) {
    const ctx = await b.newContext({ viewport: { width: breite, height: 800 }, serviceWorkers: 'block', colorScheme: modus });
    const p = await ctx.newPage();
    await p.goto(`http://localhost:${PORT}/`);
    await p.evaluate(async () => {
      const { store, todayIso } = await import('/js/storage.js');
      store.setProfile({ name: 'A', sex: 'male', ageYears: 23, heightCm: 184, weightKg: 87, goal: 'lean_bulk', dailySteps: 12000, wakeTime: '07:00', sleepTime: '23:00', sessions: [{ type: 'strength', minutes: 60, weekday: 1, startsAt: '18:15' }] });
      store.setSettings({ ...store.getSettings(), einfuehrungGesehen: true, anamneseFertig: true });
      const tag = todayIso(); const d = store.getDay(tag);
      const e = (name, quantity, kcal, proteinG, fatG, carbsG) => ({ name, quantity, kcal, proteinG, fatG, carbsG });
      d.meals = [{ id: 'm1', text: 'x', at: '08:00', source: 'text', feeling: null, entries: [e('Haferflocken', '150 g', 559, 20, 10, 88)] }];
      store.setDay(tag, d);
    });
    await p.reload(); await p.waitForTimeout(3000);
    await p.addStyleTag({ content: '.ef-ebene{display:none!important}' });
    const ansichten = await p.evaluate(() => [...document.querySelectorAll('section.view')].map((s) => s.dataset.view));
    const blaetter = await p.evaluate(() => [...document.querySelectorAll('.blatt')].map((s) => s.id));
    const messen = async (name) => {
      const r = await p.evaluate(() => {
        const aus = [];
        const sichtbar = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !el.closest('[hidden]'); };
        for (const el of document.querySelectorAll('button, .chip, summary, [role=tab], [role=button]')) {
          if (!sichtbar(el)) continue;
          // Eine Zeile mit Auslassungspunkten kürzt bewusst, sie bricht kein Wort um.
          if (el.querySelector('[class*=zeile-text] b, .ue-zeile-meta')) continue;
          const box = el.getBoundingClientRect();
          const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          let n;
          while ((n = w.nextNode())) {
            const text = n.nodeValue; const re = /\S+/g; let m;
            while ((m = re.exec(text))) {
              const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
              const rects = [...rg.getClientRects()].filter((x) => x.width > 0);
              if (!rects.length) continue;
              const zeilen = new Set(rects.map((x) => Math.round(x.top))).size;
              const links = Math.min(...rects.map((x) => x.left)), rechts = Math.max(...rects.map((x) => x.right));
              if (zeilen > 1) aus.push({ art: 'gebrochen', wort: m[0], knopf: (el.id ? '#' + el.id : el.className || el.tagName) + ' | ' + (el.textContent || '').trim().slice(0, 40) });
              else if (rechts > box.right + 1 || links < box.left - 1) aus.push({ art: 'ueber den Rand', wort: m[0], knopf: (el.id ? '#' + el.id : el.className || el.tagName) + ' | ' + (el.textContent || '').trim().slice(0, 40) });
            }
          }
        }
        return aus;
      });
      for (const x of r) { const k = `${x.art}: ${x.wort} | ${x.knopf}`; if (!befunde.has(k)) befunde.set(k, []); befunde.get(k).push(`${name}@${breite}${modus[0]}`); }
    };
    for (const a of ansichten) {
      await p.evaluate((a) => { document.querySelectorAll('section.view').forEach((s) => { s.hidden = s.dataset.view !== a; }); }, a);
      await p.waitForTimeout(150); await messen('ansicht:' + a);
    }
    for (const id of blaetter) {
      await p.evaluate((id) => { document.getElementById(id).hidden = false; }, id);
      await p.waitForTimeout(100); await messen('blatt:' + id);
      await p.evaluate((id) => { document.getElementById(id).hidden = true; }, id);
    }
    await ctx.close();
  }
  await b.close();
  for (const [k, v] of befunde) console.log(k, '=>', [...new Set(v)].slice(0, 4).join(', '));
  console.log('Befunde:', befunde.size);
})();
