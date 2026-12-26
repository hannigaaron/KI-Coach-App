// Prüft gerendert, ob irgendwo ein Wort oder eine Zahl in zwei Zeilen bricht
// oder über den Rand reicht. Regel des Nutzers: gilt für jeden Knopf und jede
// Karte. Gemessen wird in 320, 360 und 390 Pixeln, hell und dunkel, über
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
  for (const breite of [320, 360, 390]) for (const modus of (process.env.MODUS || 'dark,light').split(',')) {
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
      // Eine Trainingskarte über eine Stunde: daran brach die Zeit im Ring um.
      const { kennzahlenAus } = await import('/js/trainingskarte.js');
      store.setGespraeche([{ id: 'g', titel: '', zuletzt: new Date().toISOString(), nachrichten: [
        { role: 'user', text: 'Training', at: new Date().toISOString() },
        { role: 'assistant', text: 'Stark.', at: new Date().toISOString(), trainingskarte: kennzahlenAus({ name: 'Krafttraining', minutes: 76, sekunden: 4598, kcal: 542, date: tag, at: '11:49' }) },
        { role: 'assistant', text: 'Lauf.', at: new Date().toISOString(), trainingskarte: kennzahlenAus({ name: 'Halbmarathon', minutes: 128, sekunden: 7698, distanceKm: 21.1, puls: 162, pulsMax: 188, kcal: 1640, date: tag, at: '09:00' }) },
      ] }]);
      store.setAktivesGespraech('g');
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
        // Alles ausserhalb der Knöpfe: Karten, Titel, Zahlen. Umbruch nach einem Bindestrich ist erlaubt.
        const alle = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let t;
        while ((t = alle.nextNode())) {
          const el = t.parentElement;
          if (!el || !t.nodeValue.trim() || el.closest('script, style, button, .chip, summary, [role=tab], [role=button], svg, .konto-kennung') || !sichtbar(el)) continue;
          if (getComputedStyle(el).textOverflow === 'ellipsis') continue;
          const re = /[^\s\-\/–]+/g; let m;
          while ((m = re.exec(t.nodeValue))) {
            if (/https?:|\.\w{2,}/.test(m[0])) continue;
            const rg = document.createRange(); rg.setStart(t, m.index); rg.setEnd(t, m.index + m[0].length);
            const rects = [...rg.getClientRects()].filter((x) => x.width > 0);
            if (!rects.length) continue;
            const wo = (el.closest('[class]')?.className || el.tagName) + ' | ' + el.textContent.trim().slice(0, 40);
            if (new Set(rects.map((x) => Math.round(x.top))).size > 1) aus.push({ art: 'gebrochen', wort: m[0], knopf: wo });
            else if (Math.max(...rects.map((x) => x.right)) > innerWidth + 1) {
              let e = el, rollt = false;
              for (; e; e = e.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(e).overflowX) && e !== document.body && e !== document.documentElement) { rollt = true; break; }
              if (!rollt) aus.push({ art: 'ueber den Rand', wort: m[0], knopf: wo });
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
