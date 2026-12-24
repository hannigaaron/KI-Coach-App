/*
 * Der gemeinsame Kern der Werbefilme: Kurven, das d aus Punkten, das Telefon,
 * die Schrift, der Schluss mit Wortmarke. Jeder Film ist eine eigene Datei und
 * ruft am Ende `spielen(dauer, zeige)` auf. `zeige(t)` stellt das Bild zu jeder
 * Zeit her, ohne Uhr und ohne echten Zufall: so lässt sich jeder Film Bild für
 * Bild aufnehmen, und jeder Lauf ergibt dasselbe.
 */
const W = innerWidth, H = innerHeight, hoch = H > W;
const E = hoch ? W / 1080 : H / 1080;
const $ = (id) => document.getElementById(id);

const klemme = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const teil = (t, a, b) => klemme((t - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;
const raus = (k) => 1 - Math.pow(1 - k, 4);          // schnell rein, weich an
const rein = (k) => k * k * k;                        // zieht an
const sanft = (k) => (k < .5 ? 8 * k ** 4 : 1 - Math.pow(-2 * k + 2, 4) / 2);
const feder = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(2, -9 * k) * Math.cos(k * 9.2));
let saat = 7;
const zufall = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };

/** Schlüsselbilder: [[zeit, werte, kurve], ...], die Kurve gilt für den Weg dorthin. */
function lauf(t, liste) {
  if (t <= liste[0][0]) return liste[0][1];
  for (let i = 1; i < liste.length; i++) if (t < liste[i][0]) {
    const [a, von] = liste[i - 1], [b, nach, kurve = sanft] = liste[i];
    const k = kurve((t - a) / (b - a));
    return von.map((v, j) => mix(v, nach[j], k));
  }
  return liste[liste.length - 1][1];
}

/* ---------- Das d aus Punkten, dieselbe Geometrie wie orb.js ---------- */
const CX = 325, CY = 483, R = 215, TUBE = 70, SWEEP = 280 * Math.PI / 180, KAPPE = TUBE / R;
const punkte = [];
{
  const F = 30, faden = Array.from({ length: F }, () => [0.55 + zufall() * .45, zufall() * Math.PI * 2]);
  for (let f = 0; f < F; f++) {
    const b0 = f / F * Math.PI * 2, [r, s] = faden[f];
    for (let j = 0; j < 128; j++) {
      const a = -KAPPE + (j + zufall() * .6) / 128 * (SWEEP + 2 * KAPPE);
      const ueber = a < 0 ? -a : a > SWEEP ? a - SWEEP : 0;
      const kappe = ueber > 0 ? Math.sqrt(Math.max(0, 1 - (ueber / KAPPE) ** 2)) : 1;
      if (kappe < 1 && zufall() > kappe) continue;
      punkte.push({ ring: true, a, b: b0 + (zufall() - .5) * .18, r: r * kappe * (.9 + zufall() * .2), s, g: 2.1 + zufall() * 1.8, los: zufall() });
    }
    for (let j = 0; j < 50; j++) {
      let y, weite;
      do { y = -40 + zufall() * (CY + 40); const dy = y - 30; weite = y < 30 ? Math.sqrt(Math.max(0, 4900 - dy * dy)) : 70; } while (zufall() > weite / 70);
      punkte.push({ ring: false, y, b: b0 + (zufall() - .5) * .18, r: weite * r * (.9 + zufall() * .2), s, g: 2.1 + zufall() * 1.8, los: zufall() });
    }
  }
  for (const p of punkte) {
    const w = zufall() * Math.PI * 2, u = 2 * zufall() - 1;
    p.vx = Math.cos(w) * Math.sqrt(1 - u * u); p.vy = Math.sin(w) * Math.sqrt(1 - u * u); p.vz = u;
    p.fern = .35 + zufall() * .9; p.warte = zufall();
  }
}
function ort(p, t, amp) {
  const wa = p.ring ? p.a : Math.PI / 2 - (CY - p.y) / R;
  const welle = (Math.sin(wa * 3 + t * 1.1 + p.s) * .6 + Math.sin(wa * 5 - t * .7 + p.s * 1.7) * .3 + Math.sin(wa * 8 + t * 1.9) * .2) * amp;
  const b = p.b + t * .45, tiefe = .42 + .58 * (.5 + .5 * Math.sin(b));
  if (!p.ring) return [540 + Math.cos(b) * p.r + welle, p.y, tiefe * 1.1];
  const rad = R + Math.cos(b) * TUBE * p.r + welle, w = p.a - Math.PI / 2;
  const x = CX + Math.cos(w) * rad, y = CY + Math.sin(w) * rad;
  if (y < CY) { const u = klemme((Math.abs(x - 540) - 49) / 31.5); if (p.los >= u * u * (3 - 2 * u)) return null; }
  return [x, y, tiefe];
}
/**
 * Zeichnet das d. `ox, oy` ist der Ort der Entwurfsmitte (325, 360), `m` der
 * Massstab, `form` 0 (verstreut) bis 1 (Buchstabe), `weit` der Radius der Wolke.
 */
function dMalen(ctx, { ox, oy, m, form = 1, weit = 900, t, hell = 1, amp = 10, dreh = 0, korn = 1, farbe = "150,216,240" }) {
  if (hell <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  const eimer = Array.from({ length: 10 }, () => []);
  for (const p of punkte) {
    const o = ort(p, t * .8, amp); if (!o) continue;
    const k = form >= 1 ? 1 : sanft(klemme(form * 1.6 - p.warte * .6));
    let x = (o[0] - 325) * m, y = (o[1] - 360) * m, h = o[2], g = p.g * (.6 + h * .7) * m * korn;
    if (k < 1) {
      const w = dreh + (1 - k) * 1.5, c = Math.cos(w), s = Math.sin(w);
      const fx = (p.vx * c - p.vz * s) * p.fern * weit, fz = (p.vx * s + p.vz * c) * p.fern, fy = p.vy * p.fern * weit;
      const pz = 1 / (1.5 - fz * .55);
      x = mix(fx * pz, x, k); y = mix(fy * pz, y, k);
      g = mix(Math.max(1.1, 3.1 * E * pz), g, k); h = mix(klemme(.25 + pz * .45), h, k);
    }
    eimer[Math.min(9, Math.max(0, Math.round(h * hell * 10) - 1))].push(ox + x - g / 2, oy + y - g / 2, g);
  }
  eimer.forEach((e, i) => { ctx.fillStyle = `rgba(${farbe},${(i + 1) / 10})`; for (let j = 0; j < e.length; j += 3) ctx.fillRect(e[j], e[j + 1], e[j + 2], e[j + 2]); });
  ctx.restore();
}

const staub = $("staub"); staub.width = W; staub.height = H; const sctx = staub.getContext("2d");
const raum = $("raum");

const bild = (n) => { const i = new Image(); i.src = `app/${n}.jpg`; return i; };
const bereit = [];
function telefon() {
  const el = document.createElement("div"); el.className = "tel";
  el.innerHTML = '<div class="rahmen"></div><div class="schwarz"></div><div class="schirm"></div><div class="glanz"></div>';
  raum.append(el);
  const schirm = el.querySelector(".schirm");
  const ebene = (n) => { const i = bild(n); i.className = "voll"; bereit.push(i.decode()); schirm.append(i); return i; };
  const status = (uhr) => { const s = document.createElement("div"); s.className = "status"; s.innerHTML = `<span>${uhr}</span><i></i><b class="insel"></b>`; schirm.append(s); return s.firstChild; };
  /** Eine lange Seite, die im Telefon durchläuft: y ist der Weg in Bildpunkten der App. */
  const lang = (n, hoehe = 1400) => { const i = ebene(n); i.style.height = `${hoehe}px`; el.classList.add("laeuft"); return (y) => { i.style.transform = `translateY(${-y}px)`; }; };
  return { el, schirm, ebene, lang, status, glanz: el.querySelector(".glanz") };
}
const stellen = (tel, [x, y, s, rx = 0, ry = 0, rz = 0], op = 1) => {
  tel.el.style.visibility = op <= 0.001 ? "hidden" : "visible";
  tel.el.style.opacity = op;
  tel.el.style.transform = `translate3d(${x}px,${y}px,0) scale(${s * E}) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`;
  tel.glanz.style.setProperty("--g", `${ry * 2.2 + rx}%`);
};

/* ---------- Text ---------- */
const saetze = $("saetze");
/** zeilen: Text je Zeile, *fett*, _blau_. Jedes Wort steigt aus seiner Zeile. */
function satz(zeilen, { ab, bis, px, x, y, mitte = false, schritt = .055, je = null, art = "" }) {
  const el = document.createElement("div"); el.className = `satz ${art}`; el.style.fontSize = `${px * E}px`;
  el.style.left = `${x}px`; el.style.top = `${y}px`; if (mitte) { el.style.transform = "translate(-50%,-50%)"; el.style.textAlign = "center"; } else el.style.transform = "translateY(-50%)";
  el.innerHTML = zeilen.map((z) => `<span class="z">${z.split(" ").map((w) => {
    const blau = w.includes("_"), fett = w.includes("*"); const r = w.replace(/[_*]/g, "");
    return `<span class="w"><span class="${blau ? "blau" : ""}">${fett ? `<b>${r}</b>` : r}</span></span>`;
  }).join(" ")}</span>`).join("");
  saetze.append(el);
  const w = [...el.querySelectorAll(".w > span")];
  return (t) => {
    if (t < ab - .1 || t > bis + .45) { el.style.visibility = "hidden"; return; }
    el.style.visibility = "visible";
    w.forEach((s, i) => {
      const a = je ? je[i] : ab + i * schritt;
      const k = raus(teil(t, a, a + .6)), o = rein(teil(t, bis + i * .006, bis + .28 + i * .006));
      s.style.transform = `translateY(${(1 - k) * 155 - o * 155}%)`;
    });
  };
}
// Orte des d im Bildschirm: Mitte und Massstab in Bildpunkten der App (Entwurfsraum 860, Ursprung -105/-66)
const orbOrt = ([x, y, b]) => { const m = b / 860; return [x + (325 + 105) * m, y + (360 + 66) * m, m]; };
const ORB = orbOrt(window.ORBS?.[0] || [61.7, 228, 266.5]), ORBK = orbOrt(window.ORBS?.[1] || [127.8, 59, 134.5]);
const zeigen = (el, op) => { el.style.opacity = op; el.style.visibility = op <= .001 ? "hidden" : "visible"; };

/* ---------- Wortmarke ---------- */
const marke = $("marke"); marke.innerHTML = window.WORTMARKE || "";
const mBreit = hoch ? W * .74 : W * .43, mE = mBreit / 317.5, mX = (W - mBreit) / 2, mY = hoch ? H * .36 : H * .3;
Object.assign(marke.style, { width: `${mBreit}px`, left: `${mX}px`, top: `${mY}px` });
const mSvg = marke.querySelector("svg"), mD = mSvg.querySelector("g"), mRest = [...mSvg.querySelectorAll("path")].slice(2);
// Die Entwurfsmitte (325, 360) liegt in der Wortmarke bei (32.5, -40)
const dZiel = { ox: mX + (32.5 + 6) * mE, oy: mY + (-40 + 86) * mE, m: mE / 10 };

const ende = $("ende"), claim = ende.querySelector(".claim"), reihe = ende.querySelector(".reihe");
claim.textContent = "Evolve your daily life";
ende.style.top = `${mY + mBreit * .2926 + (hoch ? 60 : 46) * E}px`;
claim.style.cssText = `font-weight:300;font-size:${(hoch ? 50 : 44) * E}px;letter-spacing:-.02em;color:#cfdde6`;
reihe.style.cssText = `margin-top:${(hoch ? 110 : 84) * E}px;display:flex;${hoch ? "flex-direction:column;" : ""}gap:${(hoch ? 40 : 40) * E}px;align-items:center;justify-content:center`;
reihe.children[0].style.cssText = `font-size:${(hoch ? 48 : 36) * E}px;padding:${26 * E}px ${52 * E}px`;
reihe.children[1].style.cssText = `font-weight:500;font-size:${(hoch ? 52 : 40) * E}px;letter-spacing:-.03em`;

const ctaWort = reihe.children[0];

/**
 * Der Schluss: aus der Wolke wird das d, daraus die Wortmarke. `schlag` ist der
 * Treffer, auf dem die Marke steht, `vor` die Zeit davor, in der sich das d bildet.
 */
function schluss(t, schlag, { vor = 2.2 } = {}) {
  const a = schlag - vor, u = t - schlag;
  if (t > a) {
    const form = teil(t, a, a + vor * .57), fest = teil(u, -.15, .35), hin = sanft(teil(t, a + vor * .48, schlag - .1));
    const gross = { ox: W / 2, oy: H * .44, m: (hoch ? .8 : .62) * E };
    dMalen(sctx, { ox: mix(gross.ox, dZiel.ox, hin), oy: mix(gross.oy, dZiel.oy, hin), m: mix(gross.m, dZiel.m, hin), form, weit: (hoch ? W * .8 : H * .95) * raus(teil(t, a, a + .8)), t, amp: 8 * (1 - teil(t, schlag - .85, schlag)), hell: teil(t, a, a + .25) * (1 - fest), korn: 1.35, dreh: (t - a) * .3 });
  }
  zeigen(marke, u > -.25 ? 1 : 0);
  mD.style.opacity = sanft(teil(u, -.15, .35));
  mRest.forEach((p, i) => { const k = raus(teil(u, i * .09, .7 + i * .09)); p.style.opacity = k; p.style.transform = `translateX(${(1 - k) * -26}px)`; });
  marke.style.filter = `drop-shadow(0 0 ${34 * E}px rgba(150,216,240,${.42 * teil(u, -.15, .75)}))`;
  const c = raus(teil(u, .85, 1.65)); claim.style.opacity = c; claim.style.transform = `translateY(${(1 - c) * 26 * E}px)`;
  [...reihe.children].forEach((e, i) => { const k = raus(teil(u, 1.25 + i * .16, 1.95 + i * .16)); e.style.opacity = k; e.style.transform = `translateY(${(1 - k) * 30 * E}px) scale(${mix(.94, 1, k)})`; });
}

/* ---------- Bausteine für alle weiteren Filme ---------- */
/** Das Licht im Raum: Ort in Prozent, Stärke, Farbe als "r,g,b". */
function licht(x, y, kraft, farbe = "38,130,172") {
  $("schein").style.background = `radial-gradient(${hoch ? "70% 42%" : "46% 58%"} at ${x}% ${y}%, rgba(${farbe},${kraft}), rgba(${farbe.split(",").map((v) => Math.round(v * .42)).join(",")},${kraft * .6}) 45%, transparent 76%)`;
}
const farbMix = (a, b, k) => { const x = a.split(","), y = b.split(","); return x.map((v, i) => Math.round(mix(Number(v), Number(y[i]), k))).join(","); };

/**
 * Eine Szene mit Telefon auf der einen und Erklärung auf der anderen Seite.
 * `seite` 1 heisst Telefon rechts. Überschrift, darunter ein kurzer Satz, der
 * sagt, was daevo dort tut. Hochkant steht der Text immer oben.
 */
function erklaeren({ ab, bis, seite = 1, zeilen, hochZeilen, unter, hochUnter, je, unterAb, px = 122, hochPx = 104, vorzeile }) {
  const z = hoch ? hochZeilen ?? zeilen : zeilen, u = hoch ? hochUnter ?? unter : unter, p = hoch ? hochPx : px;
  const x = hoch ? W / 2 : seite > 0 ? W * .085 : W * .5, luecke = (hoch ? 26 : 34) * E, uPx = hoch ? 42 : 40, vPx = hoch ? 64 : 60;
  const hz = z.length * p * 1.04 * E, hu = u.length * uPx * 1.3 * E, hv = vorzeile ? vPx * 1.5 * E : 0, oben = hoch ? H * .115 : (H - hz - hu - hv - luecke) / 2;
  const teile = [
    satz(z, { ab, bis, px: p, x, y: oben + hv + hz / 2, mitte: hoch, je }),
    satz(u, { ab: unterAb ?? ab + .5, bis, px: uPx, x, y: oben + hv + hz + luecke + hu / 2, mitte: hoch, schritt: .028, art: "unter" }),
  ];
  if (vorzeile) teile.push(satz([vorzeile], { ab: ab - .12, bis, px: vPx, x, y: oben + hv * .4, mitte: hoch, art: "vor" }));
  return (t) => teile.forEach((f) => f(t));
}
/** Auftritt eines Telefons zu `erklaeren`: schwingt herein, treibt weiter, reisst weg. */
function auftritt(tel, t, ab, bis, seite = 1, { nah = 1, y = 0, zurueck = false } = {}) {
  const X = hoch ? 0 : seite * W * .2, Y = (hoch ? H * .21 : 0) + y * E, s = (hoch ? 1.42 : 1.12) * nah;
  const da = t > ab - .22 && t < bis + .14;
  if (!da) { stellen(tel, [0, 0, 1], 0); return; }
  const l = lauf(t, [
    [ab - .22, [X + seite * W * .75, Y + H * .06, s * .86, 6, -seite * 74, seite * 7]],
    [ab + .5, [X, Y, s, 3, -seite * (hoch ? 7 : 15), 0], raus],
    [bis - .24, [X - seite * 14 * E, Y - 8 * E, s * 1.05, 2, -seite * (hoch ? 2 : 7), 0], (k) => k],
    // `zurueck`: zur eigenen Seite hinaus, damit es nicht über die Schrift fliegt
    [bis + .14, [X - (zurueck ? -seite : seite) * W * (hoch ? 1.1 : .95), Y, s * .92, 4, (zurueck ? -seite : seite) * 62, -seite * 5], rein],
  ]);
  stellen(tel, l, 1);
}
/** Ein Stoss durch das ganze Bild, wenn der Schlag trifft. */
function stoss(t, zeiten, kraft = 1) {
  let s = 0; for (const [z, g = 1] of zeiten) if (t >= z && t < z + .5) s = Math.max(s, g * Math.exp(-(t - z) * 11));
  $("buehne").style.transform = s > .002 ? `scale(${1 + s * .028 * kraft})` : "none";
}
/** Bildschirme in einer Reihe, die auf jedem Schlag eins weiterrückt. */
function reihen(tels, t, ab, schritt, bis, { tief = hoch ? H * .12 : H * .3, gross = hoch ? 1.45 : 1.12 } = {}) {
  const ri = lauf(t, [[ab - .3, [-1.6]], [ab + .4, [0], raus], ...tels.slice(1).flatMap((_, j) => [[ab + (j + 1) * schritt - .06, [j + .05], (k) => k], [ab + (j + 1) * schritt + .36, [j + 1], raus]])])[0];
  const weg = rein(teil(t, bis - .4, bis));
  tels.forEach((tel, i) => {
    const d = i - ri, a = Math.abs(d), sicht = t > ab - .3 && t < bis ? klemme(2.6 - a) * (1 - weg) : 0, abst = hoch ? W * .74 : W * .25;
    stellen(tel, [Math.sign(d) * Math.min(a, 1) * abst + (a > 1 ? Math.sign(d) * (a - 1) * abst * .72 : 0), tief + a * 26 * E + weg * 60 * E, gross * (1 - Math.min(a, 2) * .15) * (1 - weg * .18), 4, -klemme(d, -1.6, 1.6) * 34, 0], sicht);
    tel.el.style.zIndex = 20 - Math.round(a * 4); tel.el.style.filter = a > .5 ? `brightness(${1 - Math.min(1, a - .5) * .42})` : "none";
  });
}
/** Das Netz der Lebensbereiche. `werte` 0 bis 1 je Achse, `an` wie weit die Achse schon da ist. */
function netz(ctx, { x, y, r, bereiche, werte, an, hell = 1, puls = 0, schrift = 40 }) {
  const n = bereiche.length, p = (i, k) => { const w = -Math.PI / 2 + i / n * Math.PI * 2; return [x + Math.cos(w) * r * k, y + Math.sin(w) * r * k]; };
  ctx.save(); ctx.globalAlpha = hell; ctx.lineJoin = "round";
  for (const ring of [.33, .66, 1]) { ctx.beginPath(); for (let i = 0; i <= n; i++) ctx.lineTo(...p(i % n, ring)); ctx.strokeStyle = `rgba(150,216,240,${ring === 1 ? .28 : .13})`; ctx.lineWidth = 1.6 * E; ctx.stroke(); }
  bereiche.forEach((b, i) => { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(...p(i, an[i])); ctx.strokeStyle = `rgba(${b.farbe},.4)`; ctx.lineWidth = 2 * E; ctx.stroke(); });
  ctx.beginPath(); werte.forEach((v, i) => ctx.lineTo(...p(i, Math.max(.03, v)))); ctx.closePath();
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(150,216,240,${.12 + puls * .3})`); g.addColorStop(1, `rgba(150,216,240,${.34 + puls * .3})`);
  ctx.fillStyle = g; ctx.shadowColor = "rgba(150,216,240,.8)"; ctx.shadowBlur = (24 + puls * 60) * E; ctx.fill(); ctx.strokeStyle = "#96d8f0"; ctx.lineWidth = 4 * E; ctx.stroke();
  bereiche.forEach((b, i) => {
    const [px, py] = p(i, Math.max(.03, werte[i])); ctx.beginPath(); ctx.arc(px, py, (9 + (b.glut ?? 0) * 16) * E, 0, 7); ctx.fillStyle = `rgb(${b.farbe})`; ctx.shadowColor = `rgb(${b.farbe})`; ctx.shadowBlur = (18 + (b.glut ?? 0) * 60) * E; ctx.fill();
    // Beschriftung mittig über oder unter der Spitze: seitlich daneben läuft sie im Hochformat aus dem Bild
    ctx.shadowBlur = 0; const [ex, ey] = p(i, 1), lx = ex, ly = ey + (ey > y + r * .3 ? 1.5 : -1.5) * schrift * E;
    ctx.globalAlpha = hell * (b.sicht ?? an[i]); ctx.font = `600 ${schrift * E * (1 + (b.glut ?? 0) * .22)}px Poppins`; ctx.letterSpacing = `${-1.4 * E}px`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = `rgb(${b.farbe})`; ctx.fillText(b.name, lx, ly); ctx.globalAlpha = hell;
  });
  ctx.restore();
}
const TON = { blau: "150,216,240", fitness: "46,195,121", essen: "230,148,173", schlaf: "182,160,233", tag: "76,185,213", kopf: "240,190,110" };

/** Meldet den Film an: Dauer in Sekunden und die Funktion, die ein Bild herstellt. */
function spielen(dauer, zeige) {
  window.DAUER = dauer; window.zeige = zeige;
  window.bereitZumBild = Promise.all([300, 500, 600].map((g) => document.fonts.load(`${g} 20px Poppins`)).concat(bereit)).then(() => { zeige(0); return true; });
  // Zum Ansehen im Browser: film.html?film=zeit&spiel
  if (new URLSearchParams(location.search).has("spiel")) bereitZumBild.then(() => { const s = performance.now(); (function r() { zeige(((performance.now() - s) / 1000) % dauer); requestAnimationFrame(r); })(); });
}
