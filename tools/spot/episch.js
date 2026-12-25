/*
 * Baut die zwanzig epischen Reels aus drehbuch.js. Jede Szene ist eine Funktion
 * der Schläge, jeder Schnitt trifft einen Schlag, und jede Aufnahme kommt aus
 * der echten App (aufnehmen.cjs).
 */
const FILM = DREHBUCH[new URLSearchParams(location.search).get("film")], B = 60 / FILM.bpm, T = (b) => b * B, TONF = FILM.ton;
ctaWort.textContent = "Jetzt folgen";
const hex = (f) => `rgb(${f})`;
const lage = (css, html = "") => { const e = document.createElement("div"); e.style.cssText = `visibility:hidden;${css}`; e.innerHTML = html; $("buehne").insertBefore(e, $("saetze")); return e; };
const flaeche = lage("inset:0"), nah = lage(`inset:0;perspective:${1500 * E}px;overflow:hidden;background:#05070a`), tiefe = lage(`inset:0;perspective:${1200 * E}px;overflow:hidden;transform-style:preserve-3d`);
const gross = lage(`left:0;right:0;top:${H * .47}px;text-align:center;line-height:1;letter-spacing:-.06em;font-weight:600;white-space:nowrap`);
// Das Telefon fährt beim Zoom unter die Überschrift, nicht hinter sie: oben liegt ein Verlauf.
const schatten = lage(`left:0;right:0;top:0;height:${H * .32}px;background:linear-gradient(180deg,#07090c 0%,#07090c 62%,rgba(7,9,12,0) 100%)`);
const breit = {}; const breite = (w) => (breit[w] ??= (() => { const c = document.createElement("canvas").getContext("2d"); c.font = "600 100px Poppins"; return c.measureText(w).width * .96 - w.length * 5; })());
const zaehler = lage(`left:0;right:0;top:${H * .43}px;text-align:center;line-height:1;font-variant-numeric:tabular-nums`, `<div style="font-weight:600;font-size:${400 * E}px;letter-spacing:-.07em"></div><p style="font-weight:300;font-size:${92 * E}px;letter-spacing:-.03em;margin-top:${34 * E}px"></p>`);
const blitz = lage(`inset:0;background:radial-gradient(90% 60% at 50% 45%,#fff,${hex(TONF)} 50%,rgba(${TONF},.5))`);
document.head.insertAdjacentHTML("beforeend", `<style>.blau{color:${hex(TONF)}} .flieg{position:absolute;left:50%;top:50%;border-radius:${46 * E}px;object-fit:cover;box-shadow:0 60px 120px -40px #000,0 0 0 2px rgba(255,255,255,.12);will-change:transform;backface-visibility:hidden}</style>`);

/* ---------- Nahaufnahmen: Bild, Höhe, Mitte x und y in App Punkten, sichtbare Breite ---------- */
const MOTIV = {
  ring: ["neu-ring", 1400, 268, 400, 230], ring2: ["neu-ring", 1400, 110, 480, 190], ring3: ["neu-ring", 1400, 200, 462, 330], band: ["neu-band", 1400, 195, 235, 260],
  schlaf: ["lang-schlafseite", 1900, 125, 250, 185], schlaf2: ["lang-schlafseite", 1900, 280, 210, 170], phasen: ["lang-schlafseite", 1900, 190, 868, 160],
  brust: ["kater-3", 1500, 90, 590, 150], beine: ["kater-3", 1500, 90, 730, 200], brust2: ["kater-3", 1500, 290, 590, 160], beine2: ["kater-3", 1500, 290, 730, 190],
  netz: ["lang-balance", 1900, 195, 300, 260], mond: ["neu-abend-1", 844, 290, 165, 210], sonne: ["neu-morgen-1", 844, 195, 640, 330], sonne2: ["neu-morgen-1", 844, 195, 420, 390],
};
const nahBild = {};
for (const [, , o] of FILM.szenen.filter((s) => s[0] === "nah")) for (const n of o.m) if (!nahBild[n]) { const i = bild(MOTIV[n][0]); bereit.push(i.decode()); i.style.cssText = `position:absolute;left:0;top:0;width:390px;height:${MOTIV[n][1]}px;transform-origin:0 0;visibility:hidden`; nah.append(i); nahBild[n] = i; }
nah.insertAdjacentHTML("beforeend", '<div style="position:absolute;inset:0;background:radial-gradient(70% 52% at 50% 48%,transparent 40%,rgba(5,7,10,.94) 100%)"></div>');
const zf = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const SPEISE = ["haehnchen-curry-reis", "protein-pancakes", "lachs-reis-bowl", "shakshuka", "quark-beeren", "spaghetti-bolognese", "mexican-beef-bowl", "skyr-beeren-flavour", "ofen-feta-pasta", "thunfisch-wrap", "haehnchen-reis-brokkoli", "chili", "overnight-oats-vegan", "high-protein-pizza", "caprese-haehnchen", "whey-quark-bowl"];

/** Die Schriftgröße, bei der auch die längste Zeile Luft zum Rand hat. */
const passend = (z, px) => { const c = document.createElement("canvas").getContext("2d"); const w = Math.max(...z.map((l) => { c.font = `${l.includes("*") ? 600 : 400} 100px Poppins`; return c.measureText(l.replace(/[*_]/g, "")).width; })); return Math.min(px, 92000 / w); };

/* ---------- Szenen: jede gibt eine Funktion (Schlag seit Beginn, Sekunde) zurück ---------- */
const HINTER = { nacht: ["transparent", "#eef6fa"], blau: ["linear-gradient(160deg,#c4ecfa,#96d8f0 55%,#63bfe2)", "#07131a"], weiss: ["linear-gradient(180deg,#ffffff,#e9f1f5)", "#0b1218"] };
const BAU = {
  wort(ab, lang, { w, grund, je = 1 }) {
    return (b) => {
      const i = Math.min(w.length - 1, Math.floor(b / je)), u = b - i * je, [g, f] = HINTER[grund[i] || "nacht"], k = raus(teil(u, 0, .42 * Math.max(.6, je)));
      if (!w[i]) return;
      zeigen(flaeche, g === "transparent" ? 0 : 1); $("vignette").style.opacity = g === "transparent" ? 1 : 0; flaeche.style.background = g;
      zeigen(gross, 1); gross.textContent = w[i]; gross.style.color = grund[i] === "nacht" && i === w.length - 1 ? hex(TONF) : f;
      const px = Math.min(330, 88000 / breite(w[i])); gross.style.fontSize = `${px * E}px`;
      gross.style.transform = `translateY(-50%) scale(${mix(1.55, 1, k) + u * .035}) rotate(${(1 - k) * (i % 2 ? 3 : -3)}deg)`; gross.style.filter = k < .98 ? `blur(${((1 - k) * 22 * E).toFixed(1)}px)` : "none";
    };
  },
  satz(ab, lang, { z, px }) { const s = satz(z, { ab: T(ab) + .04, bis: T(ab + lang) - .34, px: passend(z, px), x: W / 2, y: H * .45, mitte: true, schritt: Math.min(.16, T(lang) * .06) }); return (b, t, immer) => { if (immer) s(t); }; },
  nah(ab, lang, { m, je }) {
    return (b) => {
      const i = Math.min(m.length - 1, Math.floor(b / je)), u = (b - i * je) / je, [, , cx, cy, breite] = MOTIV[m[i]], e = nahBild[m[i]], ruck = Math.exp(-u * 7), ri = i % 2 ? -1 : 1;
      zeigen(nah, 1); for (const x of Object.values(nahBild)) x.style.visibility = "hidden";
      e.style.visibility = "visible"; const g = W / breite * mix(1.02, 1.32, i % 3 === 1 ? 1 - u : u) * 1.1;
      e.style.transform = `translate(${W / 2}px,${H * .48}px) rotateY(${ri * mix(26, 8, u)}deg) rotateX(${ri * 6 * (1 - u)}deg) rotateZ(${ri * mix(-9, -2, u)}deg) scale(${g * (1 + ruck * .16)}) translate(${-(cx + ri * 16 * (u - .5))}px,${-(cy - ri * 12 * (u - .5))}px)`;
      e.style.filter = `brightness(${1.12 + ruck * 1.4}) contrast(1.08) saturate(1.25)${ruck > .06 ? ` blur(${(ruck * 10 * E).toFixed(1)}px)` : ""}`;
    };
  },
  tel(ab, lang, { n, z, von, bis, hoehe = 844 }) {
    const tel = telefon(), namen = [].concat(n); tel.el.style.filter = "brightness(1.06)";
    const seiten = namen.map((x) => { const i = tel.ebene(x); i.style.cssText = `top:0;height:${/^(tippen|antwort|uebungen|balance|woche|kalender)/.test(x) ? 800 : hoehe}px;left:0;width:390px;position:absolute`; return i; });
    const kopf = satz(z, { ab: T(ab) + .12, bis: T(ab + lang) - .3, px: passend(z, z.length > 1 ? 104 : 118), x: W / 2, y: H * .135, mitte: true, schritt: .09 });
    const seite = (Math.round(ab) % 2 ? 1 : -1);
    return (b, t, immer) => {
      if (immer) { kopf(t); if (b < -.3 || b > lang + .1) { stellen(tel, [0, 0, 1], 0); return; } } else return;
      zeigen(schatten, teil(b, 0, .6) );
      const k = sanft(teil(b, .9, lang - .6)), y = mix(von[0], bis[0], k), s = 1.86 * mix(von[1], bis[1], k), an = raus(teil(b, -.3, 1.1)), weg = rein(teil(b, lang - .55, lang + .1));
      seiten.forEach((e, i) => { e.style.visibility = i === Math.min(seiten.length - 1, Math.floor(teil(b, .8, lang - 1.2) * seiten.length)) ? "visible" : "hidden"; });
      // Der Punkt y der App liegt immer in der Mitte des Feldes unter der Überschrift
      const Y = H * .1 - (y - 422) * s * E;
      stellen(tel, [seite * W * .9 * (1 - an) - seite * W * 1.2 * weg, Y + (1 - an) * 200 * E, s * mix(.82, 1, an), mix(18, 3, an), seite * mix(58, 5 - k * 9, an) - seite * weg * 50, seite * mix(12, 0, an)], 1);
    };
  },
  flug(ab, lang, { b: art }) {
    const pfad = art === "rezepte" ? SPEISE.map((x) => `${FOTO}rezepte/${x}.jpg`) : ["bankdruecken", "beinpresse", "hip-thrust", "klimmzug-breit", "dips", "goblet-kniebeuge", "hammer-curl", "ab-wheel", "frontkniebeuge", "brustgestuetztes-rudern", "arnold-press", "hackenschmidt-kniebeuge", "invertiertes-rudern", "bayesian-curl-kabel", "incline-curl", "enges-bankdruecken"].map((x) => `${FOTO}uebungen/${x}.jpg`);
    const N = 30, teile = Array.from({ length: N }, (_, i) => { const e = new Image(); e.className = "flieg"; e.src = pfad[i % pfad.length]; bereit.push(e.decode()); const w = zf() * Math.PI * 2, r = .3 + zf() * .55; e.style.width = e.style.height = `${460 * E}px`; e.style.margin = `${-230 * E}px`; tiefe.append(e); return { e, x: Math.cos(w) * r * W * .75, y: Math.sin(w) * r * H * .5, z: i / N, d: (zf() - .5) * 50 }; });
    return (b, t, immer) => {
      if (immer) { if (b < 0 || b >= lang) teile.forEach((p) => { p.e.style.visibility = "hidden"; }); return; }
      zeigen(tiefe, 1); const lauf_ = b / lang * 1.6 + rein(teil(b, lang - 1.2, lang)) * .5;
      for (const p of teile) { const q = (p.z + lauf_) % 1, z = mix(-5200, 1050, q); p.e.style.visibility = "visible"; p.e.style.opacity = Math.min(1, q * 5) * (1 - teil(q, .93, 1)); p.e.style.filter = `brightness(${.35 + q * .85})`; p.e.style.zIndex = Math.round(q * 100); p.e.style.transform = `translate3d(${p.x * E * 1.35}px,${p.y * 1.25}px,${z * E}px) rotateY(${p.d}deg) rotateZ(${p.d * .35}deg)`; }
    };
  },
  wand(ab, lang, { n }) {
    const ganz = document.createElement("div"); ganz.style.cssText = "position:absolute;left:50%;top:50%;transform-style:preserve-3d;visibility:hidden"; tiefe.append(ganz);
    const b0 = 430 * E, h0 = 931 * E, l = 40 * E; const spalten = [0, 1, 2, 3].map((s) => { const c = document.createElement("div"); c.style.cssText = `position:absolute;left:${(s - 2) * (b0 + l)}px;top:0`; ganz.append(c); for (let i = 0; i < 6; i++) { const x = n[(s * 3 + i) % n.length], e = document.createElement("div"); e.style.cssText = `position:absolute;left:0;top:${(i - 3) * (h0 + l)}px;width:${b0}px;height:${h0}px;border-radius:${50 * E}px;overflow:hidden;background:#0d1016;box-shadow:0 0 0 ${3 * E}px rgba(255,255,255,.16)`; const img = bild(x); bereit.push(img.decode()); img.style.cssText = "width:100%;display:block"; e.append(img); c.append(e); } return c; });
    return (b, t, immer) => {
      if (immer) { if (b < 0 || b >= lang) ganz.style.visibility = "hidden"; return; }
      zeigen(tiefe, 1); ganz.style.visibility = "visible"; const k = b / lang, an = raus(teil(b, 0, 1.4));
      ganz.style.transform = `translate3d(0,${mix(300, 0, an) * E}px,${mix(-1900, -260, an) * E + k * 260 * E}px) rotateX(${mix(38, 22, k)}deg) rotateZ(${mix(-26, -12, k)}deg) rotateY(${mix(-12, 6, k)}deg)`;
      spalten.forEach((c, i) => { c.style.transform = `translateY(${(i % 2 ? 1 : -1) * mix(-420, 420, k) * E}px)`; });
    };
  },
  zahl(ab, lang, { von, bis, unter, art }) {
    return (b) => {
      const k = raus(teil(b, 0, lang * .62)), v = mix(von, bis, k), fertig = teil(b, lang * .55, lang * .62);
      zeigen(zaehler, 1); const [z, u] = zaehler.children;
      z.textContent = art === "uhr" ? `${String(Math.floor(v + .0001)).padStart(2, "0")}:${String(Math.floor((v + .0001) % 1 * 60)).padStart(2, "0")}` : Math.round(v); z.style.fontSize = `${(art === "uhr" ? 340 : 470) * E}px`;
      u.textContent = unter; u.style.opacity = fertig; z.style.color = fertig > .5 ? hex(TONF) : "#eef6fa"; z.style.textShadow = `0 0 ${90 * E}px rgba(${TONF},${.6 * fertig})`;
      zaehler.style.transform = `translateY(-50%) scale(${mix(.86, 1, raus(teil(b, 0, .5))) + (fertig > 0 ? .07 * Math.exp(-(b - lang * .55) * 4) : 0)})`;
    };
  },
};
const SZ = FILM.szenen.map(([art, lang, o], i) => ({ art, lang, ab: FILM.szenen[i].ab, f: BAU[art](FILM.szenen[i].ab, lang, o) }));
const TREFFER = SZ.map((s) => T(s.ab)).concat(T(FILM.marke));

function zeige(t) {
  const b = t / B; sctx.clearRect(0, 0, W, H);
  $("vignette").style.opacity = 1; for (const e of [flaeche, nah, tiefe, gross, zaehler, schatten]) zeigen(e, 0); for (const x of Object.values(nahBild)) x.style.visibility = "hidden";
  const ende_ = FILM.marke - 3, akt = SZ.findLast((s) => b >= s.ab), u = akt ? b - akt.ab : 0, puls = Math.exp(-(b % 1) * 3.4);
  for (const s of SZ) if (!/^(wort|nah|zahl)$/.test(s.art)) s.f(b - s.ab, t, true);
  if (b < ende_) akt.f(u, t);
  // Licht und Punkte im Raum: atmen im Takt, zum Ende zieht es sich zusammen
  licht(50, b < ende_ ? 46 + Math.sin(b * .4) * 6 : 44, b < ende_ ? .3 + puls * .16 : .12 + .5 * teil(b, ende_, FILM.marke), farbMix(TONF, "20,90,130", b < ende_ ? .35 : teil(b, ende_, FILM.marke)));
  if (b < ende_ && akt.art !== "nah") dMalen(sctx, { ox: W / 2, oy: H * .46, m: E, form: 0, weit: W * (1.05 + .1 * Math.sin(b * .3)), t, hell: akt.art === "tel" ? .16 : .24 + puls * .12, dreh: t * .22, korn: 1.1, farbe: TONF });
  schluss(t, T(FILM.marke), { vor: T(2.9) });
  stoss(t, TREFFER.map((z, i) => [z, i === TREFFER.length - 1 ? 2.2 : 1.5]));
  { let h = 0; TREFFER.forEach((z, i) => { const v = b - z / B; if (v >= 0 && v < 1.4 && i) h = Math.max(h, (i === TREFFER.length - 1 ? .8 : .42) * Math.exp(-v * 7)); }); zeigen(blitz, h < .01 ? 0 : h); }
  $("blende").style.opacity = teil(b, FILM.dauer - .9, FILM.dauer - .1);
}
spielen(T(FILM.dauer), zeige);
