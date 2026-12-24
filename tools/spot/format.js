/*
 * Das Anzeigen Format: heller Grund, große Schrift, Sperrbildschirm, Eingabe,
 * Klick, vier Kacheln, eine große Zahl, Balken, dunkler Schluss mit Logo.
 * Ein Film ist nur noch Inhalt: format({ ... }) in daevoeins.js und den anderen.
 * 120 Schläge je Minute, 50 Schläge, 25 Sekunden, gebaut für hochkant.
 *
 * Alles Wichtige steht zwischen 12 und 66 Prozent der Höhe: darunter liegen in
 * Reels und TikTok Knopf, Name und Symbole.
 */
function format(c) {
  const B = .5, T = (b) => b * B, MITTE = H * .41;
  const F = c.schrift || "Poppins", TXT = c.text || F, grad = `linear-gradient(100deg,${c.verlauf})`;
  const buehne = $("buehne"), welt = document.createElement("div");
  welt.style.cssText = "inset:0;transform-origin:50% 42%"; buehne.insertBefore(welt, $("blende"));
  $("vignette").style.display = "none"; $("schein").style.display = "none";
  const el = (html, css, in_ = welt) => { const e = document.createElement("div"); e.style.cssText = `position:absolute;${css}`; e.innerHTML = html; in_.append(e); return e; };
  const px = (v) => `${(v * E).toFixed(2)}px`;
  const zeig = (e, op, tr = "", weich = 0) => { e.style.visibility = op <= .002 ? "hidden" : "visible"; e.style.opacity = op; e.style.transform = tr; e.style.filter = weich > .15 ? `blur(${(weich * E).toFixed(1)}px)` : "none"; };
  const zahl = (v, art) => art === "zeit" ? `${Math.floor(v / 60)} h ${String(Math.round(v % 60)).padStart(2, "0")}` : art === "komma" ? v.toFixed(1).replace(".", ",") : Math.round(v).toLocaleString("de-DE");

  /** Überschrift. Eine Zeile mit ~ vorn trägt den Verlauf. Jede Zeile steigt aus ihrer Kante. */
  function titel(zeilen, { px: g = 118, y = MITTE, farbe = "#0d1013", pille = "", verlauf = grad } = {}) {
    const box = el(zeilen.map((z) => `<div style="overflow:hidden;padding:.06em .1em .2em;margin:-.06em 0 -.17em"><div class="l" style="display:inline-block;white-space:nowrap;padding:0 .04em .1em;margin-bottom:-.1em;${z[0] === "~" ? `background:${verlauf};-webkit-background-clip:text;color:transparent` : `color:${farbe}`}">${z.replace(/^~/, "")}</div></div>`).join("")
      + (pille ? `<div class="p" style="display:inline-flex;align-items:center;gap:.5em;margin-top:${px(44)};padding:.62em 1.15em;border-radius:99px;background:#fff;box-shadow:0 ${px(18)} ${px(50)} ${px(-18)} rgba(20,40,60,.35);font:500 ${px(36)} ${TXT};letter-spacing:-.02em;word-spacing:0;color:#1a2228"><i style="width:.5em;height:.5em;border-radius:50%;background:${c.punkt || "#2ec379"}"></i>${pille}</div>` : ""),
      `left:0;right:0;top:${y}px;text-align:center;font:600 ${px(g)}/1.08 ${F};letter-spacing:${c.eng || "-.045em"};word-spacing:${c.wort || "0"}`);
    const l = [...box.querySelectorAll(".l")], p = box.querySelector(".p");
    return (b, ab, bis, dy = 0) => {
      const da = b > ab - .1 && b < bis + .5, o = rein(teil(b, bis - .05, bis + .4));
      zeig(box, da ? 1 - o : 0, `translateY(calc(-50% + ${dy - o * 46 * E}px)) scale(${1 + (b - ab) * .006})`, o * 16);
      l.forEach((e, i) => { const k = raus(teil(b, ab + i * .28, ab + i * .28 + 1)); e.style.transform = `translateY(${(1 - k) * 118}%) rotate(${(1 - k) * 5}deg)`; e.style.filter = k < .97 ? `blur(${((1 - k) * 9 * E).toFixed(1)}px)` : "none"; });
      if (p) { const k = feder(teil(b, ab + .55, ab + 1.5)); p.style.transform = `scale(${.6 + .4 * k})`; p.style.opacity = teil(b, ab + .55, ab + .8); }
    };
  }

  /* ---------- Grund ---------- */
  const grund = el("", "inset:0"); const nacht = el("", `inset:0;background:${c.nacht || "#0b0e12"}`), schein = el("", "inset:0");
  const wasch = el("", `inset:-20%;background:radial-gradient(40% 34% at 22% 30%,${c.wasch[0]},transparent),radial-gradient(44% 36% at 80% 42%,${c.wasch[1]},transparent),radial-gradient(50% 36% at 45% 74%,${c.wasch[2]},transparent)`);
  grund.style.background = c.grund;

  /* ---------- 1: der Einstieg ---------- */
  const einstieg = titel(c.einstieg, { px: c.einstiegPx || 112 });

  /* ---------- 2: der Sperrbildschirm ---------- */
  const tel = telefon(); welt.append(raum); raum.style.position = "absolute"; tel.el.style.willChange = "auto"; tel.el.querySelector(".schirm").style.background = c.schirm;
  const sperre = el(`<div style="position:absolute;left:0;right:0;top:60px;text-align:center;color:#fff"><div style="font:500 17px ${TXT};opacity:.85">${c.sperre.tag}</div><div class="uhr" style="font:500 86px/1.02 ${F};letter-spacing:-.045em;font-variant-numeric:tabular-nums"></div></div>`, "inset:0", tel.schirm);
  tel.schirm.append(Object.assign(document.createElement("b"), { className: "insel", style: "position:absolute" }));
  const uhr = sperre.querySelector(".uhr"), ZEILE = 82;
  const meld = c.sperre.meldungen.map(([wer, was, zeit, farbe, zeichen]) => el(`<div style="flex:none;width:44px;height:44px;border-radius:11px;background:${farbe};display:grid;place-items:center;color:#fff;font:600 20px ${F};overflow:hidden">${zeichen}</div><div style="flex:1;min-width:0;font:400 14.5px/1.25 ${TXT};color:#2a343c;letter-spacing:-.01em"><b style="display:flex;justify-content:space-between;color:#0d1013;font-weight:600">${wer}<span style="font-weight:400;font-size:12.5px;color:#5c6a74">${zeit}</span></b><span style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${was}</span></div>`,
    `left:14px;right:14px;top:206px;height:70px;display:flex;align-items:center;gap:12px;padding:0 14px;border-radius:21px;background:rgba(246,250,252,.9);box-shadow:0 8px 24px -12px rgba(0,0,0,.4)`, sperre));

  /* ---------- 3: drei Schläge ---------- */
  const schlaege = c.schlaege.map(([z, p]) => titel(z, { px: 178, pille: p }));

  /* ---------- 4: die Eingabe ---------- */
  const eingabe = el(`<div class="t" style="font:500 ${px(50)}/1.32 ${TXT};letter-spacing:-.025em;color:#10161b"></div><div class="s" style="position:absolute;right:${px(34)};bottom:${px(34)};width:${px(92)};height:${px(92)};border-radius:${px(28)};background:#0d1013;display:grid;place-items:center"><svg viewBox="0 0 24 24" width="${px(44)}" height="${px(44)}" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg></div>`,
    `left:${px(90)};width:${px(900)};top:${MITTE - 200 * E}px;height:${px(400)};padding:${px(48)} ${px(54)};border-radius:${px(52)};background:#fff;box-shadow:0 ${px(60)} ${px(120)} ${px(-50)} rgba(20,40,60,.42),0 0 0 ${px(1.5)} rgba(20,40,60,.06)`);
  const etext = eingabe.querySelector(".t"), senden = eingabe.querySelector(".s");
  const knopf = el(c.knopf, `left:50%;top:${MITTE}px;white-space:nowrap;padding:${px(42)} ${px(74)};border-radius:${px(40)};background:#0d1013;color:#fff;font:600 ${px(56)} ${F};letter-spacing:-.03em;box-shadow:0 ${px(50)} ${px(90)} ${px(-36)} rgba(10,20,30,.6)`);
  const pfeil = el(`<svg viewBox="0 0 24 24" width="${px(92)}" height="${px(92)}"><path d="M5 3l14 8.200-6.200 1.300-3.100 5.900z" fill="#0d1013" stroke="#fff" stroke-width="1.500" stroke-linejoin="round"/></svg>`, "left:50%;top:50%");

  /* ---------- 5: vier Kacheln ---------- */
  const kopf = el(c.kacheln.titel, `left:0;right:0;top:${MITTE - 590 * E}px;text-align:center;font:600 ${px(34)} ${TXT};letter-spacing:.14em;text-transform:uppercase;color:#66757f`);
  const kachel = c.kacheln.liste.map(([name, unter, wert, farbe], i) => el(`<div style="display:flex;justify-content:space-between;align-items:center;font:600 ${px(48)} ${F};letter-spacing:-.035em">${name}<i style="width:${px(22)};height:${px(22)};border-radius:50%;background:${farbe}"></i></div><div><div class="u" style="font:500 ${px(31)} ${TXT};letter-spacing:-.015em">${unter}</div><div style="margin-top:${px(6)};font:600 ${px(c.kacheln.px || 86)}/1.04 ${F};letter-spacing:-.05em;white-space:nowrap">${wert}</div></div>`,
    `left:${W / 2 + (i % 2 ? 16 : -466) * E}px;top:${MITTE - 480 * E + Math.floor(i / 2) * 482 * E}px;width:${px(450)};height:${px(450)};padding:${px(44)} ${px(42)};border-radius:${px(54)};display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 ${px(44)} ${px(90)} ${px(-46)} rgba(20,40,60,.5)`));

  /* ---------- 6: die große Zahl ---------- */
  const gross = el(`<div style="display:inline-block;font:600 ${px(c.gross.px || 430)}/1 ${F};letter-spacing:-.065em;padding:0 .06em .1em;background:${grad};-webkit-background-clip:text;color:transparent">${c.gross.wert}</div><div class="u" style="margin-top:${px(20)};font:500 ${px(54)}/1.25 ${TXT};letter-spacing:-.03em;color:#46545e">${c.gross.unter}</div>`, `left:0;right:0;top:${MITTE}px;text-align:center`);

  /* ---------- 7: Aussage mit Balken ---------- */
  const aussage = titel(c.aussage, { px: c.aussagePx || 104 });
  const balken = c.balken.map((b, i) => el(`<div style="display:flex;justify-content:space-between;font:600 ${px(39)} ${TXT};letter-spacing:-.025em;color:#141b20"><span>${b.name}</span><span class="v" style="font-weight:500;color:#66757f;font-variant-numeric:tabular-nums"></span></div><div class="s" style="position:relative;margin-top:${px(20)};height:${px(b.monate ? 128 : 58)};border-radius:${px(b.monate ? 18 : 40)};${b.monate ? `display:flex;gap:${px(10)};align-items:flex-end` : "background:rgba(20,40,60,.09);overflow:hidden"}">${b.monate ? b.monate.map(() => `<i style="flex:1;border-radius:${px(12)};background:${b.dunkel ? "#aab6bf" : grad}"></i>`).join("") : b.teile ? b.teile.map(([f]) => `<i style="position:absolute;top:0;bottom:0;background:${f}"></i>`).join("") : `<i style="position:absolute;left:0;top:0;bottom:0;border-radius:inherit;background:${b.dunkel ? "#12181d" : grad}"></i>`}</div>`,
    `left:${px(100)};right:${px(100)};top:${MITTE + (60 + i * (c.balken[0].monate ? 250 : 180)) * E}px`));
  const fein = el(c.fein || "", `left:0;right:0;top:${MITTE + 590 * E}px;text-align:center;font:400 ${px(29)} ${TXT};color:#7b8891`);

  /* ---------- 8 und 9: dunkler Schluss ---------- */
  const foto = c.foto ? el(`<img src="app/coach/${c.foto}.jpg" style="width:100%;height:100%;object-fit:cover;object-position:${c.fotoOrt || "50% 20%"}">`, `left:50%;top:${H * .1}px;width:${px(620)};height:${px(700)};margin-left:${px(-310)};border-radius:${px(60)};overflow:hidden;box-shadow:0 0 ${px(140)} ${px(-20)} ${c.glut}`) : null;
  if (foto) bereit.push(foto.querySelector("img").decode());
  const schlussSatz = titel(c.schluss, { px: c.schlussPx || 124, farbe: "#f4f9fc", verlauf: `linear-gradient(100deg,${c.verlaufHell || "#4fb6dc,#96d8f0 50%,#d9f3fc"})`, y: c.foto ? H * .555 : MITTE });
  const logo = el(c.logo === "daevo" ? window.WORTMARKE : `<div style="height:69.700%;background:url(app/coach/logo.png) 0 0/100% auto no-repeat"></div><div style="position:absolute;left:0;right:0;bottom:0;height:22%;background:url(app/coach/logo.png) 0 100%/100% auto no-repeat;filter:brightness(0) invert(1)"></div>`,
    c.logo === "daevo" ? `left:${W * .15}px;width:${W * .7}px;top:${H * .27}px` : `left:${W * .2}px;width:${W * .6}px;height:${W * .6 * 650 / 1136}px;top:${H * .22}px`);
  if (c.logo === "daevo") { const v = logo.querySelector("svg"); v.style.cssText = "display:block;width:100%;height:auto;overflow:visible"; } else { const i = new Image(); i.src = "app/coach/logo.png"; bereit.push(i.decode()); }
  const claim = el(c.claim, `left:0;right:0;top:${H * .435}px;text-align:center;font:400 ${px(50)} ${TXT};letter-spacing:-.02em;color:#c4d3dc`);
  const cta = el(`<span style="display:inline-block;padding:${px(32)} ${px(62)};border-radius:99px;background:${c.ctaFarbe};color:#07131a;font:600 ${px(50)} ${F};letter-spacing:-.03em;box-shadow:0 ${px(20)} ${px(90)} ${px(-16)} ${c.glut}">${c.cta}</span><div style="margin-top:${px(40)};font:500 ${px(46)} ${TXT};letter-spacing:-.02em;color:#f4f9fc">${c.adresse}</div>`, `left:0;right:0;top:${H * .505}px;text-align:center`);
  for (const [g, f] of [[600, F], [500, F], [400, TXT], [500, TXT], [600, TXT]]) bereit.push(document.fonts.load(`${g} 40px ${f}`));

  function zeige(t) {
    const b = t / B;
    // Ein leichter Atem der Kamera, und ein Stoß auf jedem Bildwechsel
    let st = 0; for (const [z, g] of [[3, 1.3], [9, 1.2], [11, 1], [13, 1.3], [22, 1], [23, .8], [29, 1.6], [39, 1.6], [43, 1.8]]) if (b >= z && b < z + 1) st = Math.max(st, g * Math.exp(-(b - z) * 5.5));
    welt.style.transform = `scale(${1 + st * .022})`;
    zeig(nacht, Math.max(teil(b, 2.92, 3.02) * (1 - teil(b, 8.9, 9)), teil(b, 38.85, 39.05)));
    zeig(schein, Math.max(teil(b, 3, 3.4) * (1 - teil(b, 8.8, 9)) * .8, teil(b, 42.7, 43.6) * .95)); schein.style.background = `radial-gradient(${b < 20 ? "80% 46% at 50% 46%" : "62% 30% at 50% 31%"},${c.glut},transparent)`;
    zeig(wasch, teil(b, 22, 22.35) * (1 - sanft(teil(b, 22.7, 24.4))), `scale(${1 + teil(b, 22, 24.4) * .4}) rotate(${(b - 22) * 9}deg)`);

    einstieg(b, .1, 2.85);

    // Telefon
    if (b > 2.9 && b < 9.05) {
      const k = raus(teil(b, 2.95, 4.2)), u = teil(b, 3, 9);
      stellen(tel, [0, H * .05 + (1 - k) * H * .5 + u * -14 * E, 2.0 * (1 + u * .04), 7 - 5 * k, (1 - k) * -26 + Math.sin(b * .7) * 3.5, (1 - k) * 5], 1);
      const abs = meld.map((_, i) => 3.5 + (i / meld.length) * 4.9);
      // Die Uhr läuft mit den Mitteilungen: keine kommt aus der Zukunft
      const min = c.sperre.meldungen.map((q) => { const [h, m] = q[2].split(":").map(Number); return h * 60 + m; }), m = lauf(b, [[3, [Math.min(c.sperre.von, min[0])]], ...abs.map((x, i) => [x, [min[i]], (y) => y])])[0];
      uhr.textContent = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`;
      meld.forEach((e, i) => { const k2 = feder(teil(b, abs[i], abs[i] + .75)); let y = 0; for (let j = i + 1; j < meld.length; j++) y += raus(teil(b, abs[j], abs[j] + .5)) * ZEILE; const da = teil(b, abs[i], abs[i] + .15); e.style.visibility = da && y < 590 ? "visible" : "hidden"; e.style.opacity = da * (1 - teil(y, 500, 580)); e.style.transform = `translateY(${y + (1 - k2) * -46}px) scale(${.86 + .14 * k2})`; });
    } else stellen(tel, [0, 0, 1], 0);

    schlaege[0](b, 9.05, 10.75); schlaege[1](b, 11.05, 12.75); schlaege[2](b, 13.05, 15.7);

    // Eingabe
    { const k = raus(teil(b, 16, 16.9)), o = rein(teil(b, 20.6, 21.1)), n = Math.round(teil(b, 16.7, 19.7) * c.eingabe.length), fertig = b > 19.7, blink = fertig && Math.floor(b * 2) % 2 ? 0 : 1;
      zeig(eingabe, b > 15.9 && b < 21.2 ? k * (1 - o) : 0, `translateY(${(1 - k) * 160 * E}px) scale(${mix(.9, 1, k) - o * .3})`, (1 - k) * 14 + o * 14);
      etext.innerHTML = `${c.eingabe.slice(0, n)}<i style="display:inline-block;width:${px(4)};height:1.05em;margin-left:${px(4)};vertical-align:-.16em;background:${c.punkt2 || "#1e7fa8"};opacity:${blink}"></i>`;
      const d = b > 20.2 ? Math.exp(-(b - 20.2) * 7) : 0; senden.style.transform = `scale(${1 - d * .2})`; senden.style.background = b > 20.2 ? c.punkt2 || "#1e7fa8" : "#0d1013"; }
    { const k = feder(teil(b, 20.9, 21.9)), d = b >= 22 ? Math.exp(-(b - 22) * 8) : 0, o = rein(teil(b, 22.45, 23));
      zeig(knopf, b > 20.85 && b < 23.05 ? teil(b, 20.9, 21.1) * (1 - o) : 0, `translate(-50%,-50%) scale(${(.6 + .4 * k) * (1 - d * .1) * (1 + o * .5)})`, o * 18);
      const w = sanft(teil(b, 20.9, 21.85)); zeig(pfeil, b > 20.9 && b < 23 ? teil(b, 20.9, 21.2) * (1 - teil(b, 22.4, 22.7)) : 0, `translate(${mix(420, 130, w) * E}px,${(MITTE - H / 2) + mix(560, 10, w) * E}px) scale(${1 - d * .16})`); }

    // Kacheln: fallen herein, drehen sich nacheinander auf dunkel
    { const o = rein(teil(b, 28.5, 29)), da = b > 22.8 && b < 29.05; zeig(kopf, da ? teil(b, 23.2, 23.8) * (1 - o) : 0);
      kachel.forEach((e, i) => { const k = raus(teil(b, 22.9 + i * .22, 24 + i * .22)), f = sanft(teil(b, 25 + i * .75, 25.7 + i * .75)), dunkel = f > .5;
        e.style.background = dunkel ? "#0d1216" : "#fff"; e.style.color = dunkel ? "#f4f9fc" : "#0d1013"; e.querySelector(".u").style.color = dunkel ? "#9fb0bb" : "#66757f";
        zeig(e, da ? k * (1 - o) : 0, `perspective(${1600 * E}px) translateY(${(1 - k) * 260 * E}px) rotateY(${dunkel ? (f - 1) * 180 : f * 180}deg) scale(${(1 - Math.sin(f * Math.PI) * .06) * (1 - o * .25)})`, (1 - k) * 12 + o * 16); }); }

    // Große Zahl
    { const k = raus(teil(b, 28.95, 30)), o = rein(teil(b, 31.6, 32.1)); zeig(gross, b > 28.9 && b < 32.2 ? teil(b, 28.95, 29.3) * (1 - o) : 0, `translateY(-50%) scale(${mix(1.5, 1, k) + (b - 30) * .008 - o * .15})`, (1 - k) * 44 + o * 20); gross.querySelector(".u").style.opacity = teil(b, 29.7, 30.3); }

    // Aussage, rückt hoch, dann laufen die Balken
    const hochk = sanft(teil(b, 33.8, 34.8)); aussage(b, 32.1, 38.6, -hochk * 215 * E);
    c.balken.forEach((q, i) => { const e = balken[i], k = raus(teil(b, 34.1 + i * .25, 35 + i * .25)), l = sanft(teil(b, 34.9 + i * .35, 37.4 + i * .35)), o = teil(b, 38.5, 38.9); zeig(e, b > 34 && b < 39 ? k * (1 - o) : 0, `translateY(${(1 - k) * 70 * E}px)`, (1 - k) * 8);
      const s = [...e.querySelectorAll(".s i")], v = e.querySelector(".v");
      if (q.monate) { s.forEach((x, j) => { x.style.height = `${Math.max(5, q.monate[j] * raus(teil(b, 34.7 + j * .13 + i * .6, 35.5 + j * .13 + i * .6)))}%`; }); v.textContent = q.wert || ""; }
      else if (q.teile) { q.teile.forEach(([, von, bis], j) => { const x = raus(teil(b, 34.9 + j * .28, 35.7 + j * .28)); s[j].style.left = `${von / 24 * 100 + .3}%`; s[j].style.width = `${(bis - von) / 24 * 100 * x - .6}%`; s[j].style.borderRadius = px(12); }); v.textContent = q.wert || ""; }
      else { const w = mix(q.von || 0, q.bis, l); s[0].style.width = `${w}%`; v.textContent = q.text ? q.text(l, zahl) : ""; } });
    zeig(fein, c.fein && b > 34.6 && b < 39 ? teil(b, 34.8, 35.4) * (1 - teil(b, 38.5, 38.9)) : 0);

    if (foto) { const k = raus(teil(b, 39, 40.2)), o = rein(teil(b, 42.4, 42.9)); zeig(foto, b > 38.95 && b < 43 ? k * (1 - o) : 0, `translateY(${(1 - k) * 120 * E}px) scale(${mix(1.12, 1, k) - o * .1})`, (1 - k) * 20 + o * 18); foto.querySelector("img").style.transform = `scale(${1.12 - teil(b, 39, 43) * .08})`; }
    schlussSatz(b, 39.15, 42.4);
    { const k = raus(teil(b, 42.95, 44.2)); zeig(logo, b > 42.9 ? teil(b, 42.95, 43.4) : 0, `scale(${mix(1.3, 1, k) + (b - 44) * .002})`, (1 - k) * 30);
      const a = raus(teil(b, 44.2, 45.3)); zeig(claim, a, `translateY(${(1 - a) * 30 * E}px)`); const d = feder(teil(b, 45, 46.2)); zeig(cta, teil(b, 45, 45.4), `scale(${.8 + .2 * d + (b > 46.5 ? Math.sin((b - 46.5) * Math.PI) * .008 : 0)})`); }
    $("blende").style.opacity = 0;
  }
  spielen(T(50), zeige);
}
