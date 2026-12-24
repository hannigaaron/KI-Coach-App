/*
 * Das ruhige Format für die Coaching Filme. Der Auftraggeber fand format.js dafür
 * zu schnell und zu hektisch. Hier gilt: 76 Schläge, 11 Takte, rund 35 Sekunden,
 * eine Sache je Szene, weiche Blenden, nichts zuckt. Ein Film ist eine Liste von
 * Szenen: ruhig([{ art, takte, ... }]). Die Musik steht in stuecke4.mjs.
 */
function ruhig(szenen) {
  const TAKT = 4 * 60 / 76, C = COACH, F = C.schrift, X = C.text, MITTE = H * .43;
  const grad = `linear-gradient(100deg,${C.verlauf})`, gradHell = "linear-gradient(100deg,#5cc6e6,#93ddf4 50%,#d9f3fc)";
  $("vignette").style.display = "none"; $("schein").style.display = "none"; zeigen($("marke"), 0); zeigen($("ende"), 0);
  const welt = document.createElement("div"); welt.style.cssText = `inset:0;background:${C.grund}`; $("buehne").insertBefore(welt, $("blende"));
  const px = (v) => `${(v * E).toFixed(2)}px`;
  const el = (html, css, in_) => { const e = document.createElement("div"); e.style.cssText = `position:absolute;${css}`; e.innerHTML = html; in_.append(e); return e; };
  /** Weich hinein: Sinus statt Feder. `ab` in Sekunden seit Beginn der Szene. */
  const weich = (t, ab, lang = 1.3) => { const k = teil(t, ab, ab + lang); return 1 - (1 - k) ** 3; };
  const rein1 = (e, k, y = 34) => { e.style.opacity = k; e.style.transform = `translateY(${((1 - k) * y * E).toFixed(2)}px)`; };
  /** Zeilen, die nacheinander aufgehen. ~ trägt den Verlauf. */
  const zeilen = (z, { g = 118, y = MITTE, dunkel = false, je = .55, ab = .25, links = null } = {}, in_) => {
    const box = el(z.map((s) => `<div class="l" style="white-space:nowrap;padding:.02em .06em .14em;margin-bottom:-.14em;${s[0] === "~" ? `background:${dunkel ? gradHell : grad};-webkit-background-clip:text;color:transparent` : `color:${dunkel ? "#f4f9fc" : "#0d1013"}`}">${s.replace(/^~/, "") || "&nbsp;"}</div>`).join(""), `left:${links === null ? 0 : px(links)};right:0;top:${y}px;transform:translateY(-50%);text-align:${links === null ? "center" : "left"};font:600 ${px(g)}/1.12 ${F};letter-spacing:-.034em;word-spacing:.06em`, in_);
    const l = [...box.querySelectorAll(".l")]; return (t) => l.forEach((e, i) => rein1(e, weich(t, ab + i * je, 1.5)));
  };
  const klein = (text, y, { g = 46, dunkel = false, fett = 500 } = {}, in_) => el(text, `left:${px(90)};right:${px(90)};top:${y}px;text-align:center;font:${fett} ${px(g)}/1.38 ${X};letter-spacing:-.02em;color:${dunkel ? "#c4d3dc" : "#46545e"}`, in_);
  const karte = (css) => `background:#fff;border-radius:${px(46)};box-shadow:0 ${px(40)} ${px(90)} ${px(-46)} rgba(20,40,60,.42),0 0 0 ${px(1.5)} rgba(20,40,60,.05);${css}`;
  const haken = `<svg viewBox="0 0 24 24" width="${px(38)}" height="${px(38)}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path class="h" d="M5 12.500l4.500 4.500L19 7.500" pathLength="1" stroke-dasharray="1"/></svg>`;

  const BAU = {
    titel(s, in_) { const a = zeilen(s.zeilen, { g: s.px || 118, dunkel: s.dunkel, je: s.je || .7, y: s.unter ? MITTE - 40 * E : MITTE }, in_), u = s.unter ? klein(s.unter, MITTE + (s.zeilen.length * (s.px || 118) * .58 + 26) * E, { dunkel: s.dunkel }, in_) : null; return (t) => { a(t); if (u) rein1(u, weich(t, .5 + s.zeilen.length * .7)); }; },
    /** Bildfüllendes Foto, unverändert, langsame Fahrt. Text unten im Verlauf. */
    foto(s, in_) {
      const i = new Image(); i.src = `app/coach/${s.bild}.jpg`; bereit.push(i.decode()); i.style.cssText = `position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:${s.ort || "50% 30%"};transform-origin:${s.ziel || "50% 26%"}`; in_.append(i);
      el("", `inset:0;background:linear-gradient(180deg,rgba(12,16,19,.18),transparent 26%,rgba(12,16,19,.12) 38%,rgba(12,16,19,.86) ${s.hoch ? 58 : 62}%,#0c1013 ${s.hoch ? 70 : 88}%)`, in_);
      const a = zeilen(s.zeilen, { g: s.px || 104, y: H * .575, dunkel: true, ab: .6 }, in_), u = s.unter ? klein(s.unter, H * .575 + (s.zeilen.length * (s.px || 104) * .56 + 26) * E, { dunkel: true, g: 44 }, in_) : null;
      return (t, k) => { i.style.transform = `translateY(${-(s.hoch || 0) * H}px) scale(${1.02 + k * .07})`; a(t); if (u) rein1(u, weich(t, 1 + s.zeilen.length * .55)); };
    },
    /** Eine Zeile nach der anderen, mit Haken. `durch` streicht statt abzuhaken. */
    liste(s, in_) {
      const n = s.punkte.length, hh = s.punkte[0][1] ? 164 : 132, y0 = MITTE - (n * (hh + 24) - 24) / 2 * E + 70 * E, kopf = zeilen(s.zeilen, { g: s.px || 84, y: y0 - (s.zeilen.length * 46 + 62) * E }, in_);
      const p = s.punkte.map(([a, b], i) => el(`<div class="k" style="flex:none;width:${px(66)};height:${px(66)};border-radius:50%;background:${s.durch ? "#aab6bf" : grad};display:grid;place-items:center">${s.nummer ? `<b style="color:#fff;font:600 ${px(36)} ${F}">${i + 1}</b>` : haken}</div><div style="min-width:0"><div style="font:600 ${px(48)}/1.2 ${F};letter-spacing:-.03em;color:#0d1013;white-space:nowrap">${a}</div>${b ? `<div style="margin-top:${px(4)};font:400 ${px(35)}/1.3 ${X};letter-spacing:-.015em;color:#5c6a74;white-space:nowrap">${b}</div>` : ""}</div>`, `left:${px(80)};right:${px(80)};top:${y0 + i * (hh + 24) * E}px;height:${px(hh)};display:flex;align-items:center;gap:${px(34)};padding:0 ${px(42)};${karte("")}`, in_));
      const je = s.je || .95; return (t) => { kopf(t); p.forEach((e, i) => { const ab = 1.1 + i * je; rein1(e, weich(t, ab, 1.2), 46); const h = e.querySelector(".h"); if (h) h.style.strokeDashoffset = 1 - sanft(teil(t, ab + .5, ab + 1.1)); }); };
    },
    /** Ein Gespräch. Ich: links, Aaron: rechts mit seinem Zeichen. */
    chat(s, in_) {
      const kopf = klein(s.kopf, H * .125, { g: 36 }, in_); let y = H * .185; const teile = s.blasen.map(([wer, text, z]) => { const ich = wer === "a", hh = z * 62 + 64, e = el(text, `${ich ? `right:${px(70)};` : `left:${px(70)};`}top:${y}px;max-width:${px(800)};padding:${px(32)} ${px(42)};border-radius:${px(48)};border-bottom-${ich ? "right" : "left"}-radius:${px(14)};font:500 ${px(45)}/${px(62)} ${X};letter-spacing:-.02em;${ich ? `background:${"linear-gradient(135deg,#10708d,#1a8fb2)"};color:#fff` : `background:#fff;color:#141b20`};box-shadow:0 ${px(26)} ${px(60)} ${px(-34)} rgba(20,40,60,.4)`, in_); y += (hh + 30) * E; return e; });
      const je = s.je || 1.55; return (t) => { kopf.style.opacity = weich(t, .1); teile.forEach((e, i) => rein1(e, weich(t, .5 + i * je, .9), 40)); };
    },
    /** Eine echte Kundenstimme von der Website, wörtlich. */
    zitat(s, in_) {
      const st = el("★★★★★", `left:0;right:0;top:${MITTE - (s.zeilen.length * 45 + 130) * E}px;text-align:center;font:400 ${px(54)}/1 ${X};letter-spacing:.14em;color:#e0a526`, in_), a = zeilen(s.zeilen, { g: s.px || 74, je: .4, ab: .3 }, in_), u = klein("Kundenstimme von meiner Website", MITTE + (s.zeilen.length * 45 + 60) * E, { g: 34 }, in_);
      return (t) => { st.style.opacity = weich(t, 0); a(t); rein1(u, weich(t, .8 + s.zeilen.length * .4)); };
    },
    /** Zwölf Monate mit und ohne Mindeststandard, dieselbe Grafik wie auf der Website, schematisch. */
    balken(s, in_) {
      const kopf = zeilen(s.zeilen, { g: s.px || 92, y: H * .2 }, in_), R = [["Ohne Mindeststandard", [92, 84, 70, 12, 5, 60, 48, 9, 5, 5, 34, 5], "#aab6bf"], ["Mit Mindeststandard", [66, 72, 80, 46, 48, 84, 88, 50, 78, 92, 96, 62], grad]];
      const r = R.map(([n, w, f], i) => { const e = el(`<div style="font:600 ${px(42)} ${X};letter-spacing:-.025em;color:#141b20">${n}</div><div style="display:flex;gap:${px(12)};align-items:flex-end;height:${px(190)};margin-top:${px(22)}">${w.map(() => `<i style="flex:1;border-radius:${px(12)};background:${f}"></i>`).join("")}</div>`, `left:${px(100)};right:${px(100)};top:${H * .285 + i * 330 * E}px`, in_); return { e, w, s: [...e.querySelectorAll("i")] }; });
      const f = klein("Dranbleiben über zwölf Monate, schematisch", H * .285 + 680 * E, { g: 31 }, in_);
      return (t) => { kopf(t); r.forEach(({ e, w, s }, i) => { const ab = 1.2 + i * 3; rein1(e, weich(t, ab), 40); s.forEach((x, j) => { x.style.height = `${Math.max(4, w[j] * weich(t, ab + .3 + j * .16, 1))}%`; }); }); f.style.opacity = weich(t, 2.4); };
    },
    /** Eine Zeile je Schlag, die durchgestrichen wird: die Ausreden aus dem eigenen Kopf. */
    aufschub(s, in_) {
      const n = s.punkte.length, z = s.punkte.map((p, i) => { const e = el(`<span style="position:relative;display:inline-block">${p}<i style="position:absolute;left:-.1em;right:-.1em;top:54%;height:${px(7)};border-radius:9px;background:#1a8fb2;transform-origin:0 50%"></i></span>`, `left:0;right:0;top:${MITTE + (i - (n - 1) / 2) * 150 * E - 60 * E}px;text-align:center;font:600 ${px(92)}/1.2 ${F};letter-spacing:-.034em;word-spacing:.06em;color:#0d1013`, in_); return [e, e.querySelector("i")]; });
      const je = s.je || 1.15; return (t) => z.forEach(([e, i], j) => { const ab = .3 + j * je, k = weich(t, ab), d = sanft(teil(t, ab + 1.1, ab + 1.9)); rein1(e, k); e.style.opacity = k * (1 - d * .6); i.style.transform = `scaleX(${d})`; });
    },
    schluss(s, in_) {
      const g = el("", `inset:0;background:radial-gradient(64% 32% at 50% 32%,${C.glut},transparent)`, in_);
      const logo = el(`<div style="height:69.7%;background:url(app/coach/logo.png) 0 0/100% auto no-repeat"></div><div style="position:absolute;left:0;right:0;bottom:0;height:22%;background:url(app/coach/logo.png) 0 100%/100% auto no-repeat;filter:brightness(0) invert(1)"></div>`, `left:${W * .2}px;width:${W * .6}px;height:${W * .6 * 650 / 1136}px;top:${H * .21}px`, in_); const i = new Image(); i.src = "app/coach/logo.png"; bereit.push(i.decode());
      const c = klein(s.claim || C.claim, H * .425, { dunkel: true, g: 50, fett: 400 }, in_), k = el(`<span style="display:inline-block;padding:${px(34)} ${px(64)};border-radius:99px;background:${C.ctaFarbe};color:#07131a;font:600 ${px(50)} ${F};letter-spacing:-.03em">Kostenloses Erstgespräch</span>`, `left:0;right:0;top:${H * .492}px;text-align:center`, in_), a = klein(C.adresse, H * .575, { dunkel: true, g: 46 }, in_); a.style.color = "#f4f9fc";
      return (t) => { g.style.opacity = weich(t, .1, 2.4); rein1(logo, weich(t, .3, 1.8), 24); rein1(c, weich(t, 1.1)); rein1(k, weich(t, 1.7)); rein1(a, weich(t, 2.2)); };
    },
  };
  let ab = 0; const S = szenen.map((s) => { const dunkel = s.dunkel || s.art === "schluss" || s.art === "foto", e = el("", `inset:0;overflow:hidden;background:${dunkel ? C.nacht : C.grund}`, welt), von = ab; ab += s.takte * TAKT; return { e, von, bis: ab, mal: BAU[s.art](s, e) }; });
  for (const [g, f] of [[600, F], [400, X], [500, X], [600, X]]) bereit.push(document.fonts.load(`${g} 40px ${f}`));
  const BLENDE = .9;
  spielen(ab, (t) => { S.forEach((s, i) => {
    const an = t >= s.von - BLENDE / 2 - .01 && t < s.bis + BLENDE / 2 + .01 || (i === S.length - 1 && t >= s.von); if (!an) { s.e.style.visibility = "hidden"; return; }
    // Die neue Szene legt sich weich über die alte, die alte bleibt darunter stehen
    const o = i ? sanft(teil(t, s.von - BLENDE / 2, s.von + BLENDE / 2)) : 1; s.e.style.visibility = "visible"; s.e.style.opacity = o; s.mal(t - s.von - (i ? .12 : 0), teil(t, s.von - BLENDE / 2, s.bis + BLENDE / 2));
  }); $("blende").style.opacity = teil(t, ab - .9, ab - .1) * .999; });
}
