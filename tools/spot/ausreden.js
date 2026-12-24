/*
 * "Keine Zeit. Kein Plan." Techno, 138 Schläge je Minute, 44 Schläge.
 * Nur Schrift, harte Schnitte zwischen Schwarz und Logoblau.
 */
const B = 60 / 138, T = (b) => b * B;
ctaWort.textContent = "Fang heute an";
const HELLGRUND = "linear-gradient(165deg,#b4e4f6,#96d8f0 45%,#6fc4e4)";
const wer = document.createElement("div"); wer.style.cssText = "inset:0;overflow:hidden"; $("buehne").insertBefore(wer, $("marke"));
/** Ein Wort über die volle Breite. Die Grösse kommt aus der gemessenen Breite. */
const riesig = (zeilen, dunkel) => { const e = document.createElement("div"); e.style.cssText = `position:absolute;left:50%;top:50%;white-space:nowrap;text-align:center;line-height:.96;letter-spacing:-.055em;font-weight:600;font-size:100px;color:${dunkel ? "#0b0d10" : "#eef6fa"}`; e.innerHTML = zeilen.map((z) => `<div class="zz" style="position:relative;display:table;margin:0 auto">${z}</div>`).join(""); wer.append(e); return { e, zz: [...e.querySelectorAll(".zz")], fertig: false }; };
const passen = (r) => { if (r.fertig) return; r.fertig = true; const b = Math.max(...r.zz.map((z) => z.offsetWidth)), px = Math.min(100 * W * (hoch ? .86 : .8) / b, (hoch ? 400 : 420) * E); r.e.style.fontSize = `${px}px`; r.px = px; };
const AUS = [["Keine", "Zeit."], ["Kein", "Plan."], ["Keine", "Lust."], ["Zu", "müde."], ["Ab", "Montag."]].map((z) => { const r = riesig(z); r.zz.forEach((x) => { x.insertAdjacentHTML("beforeend", `<div class="strich" style="position:absolute;left:-4%;top:52%;width:108%;height:.09em;background:#e2566c;transform-origin:0 50%;border-radius:9px"></div>`); }); return r; });
const AN = [[["30 Minuten", "reichen."], 1], [["Dein Plan", "steht."], 0], [["Dann", "leichter."], 1], [["Müde?", "Locker."], 0], [["Heute."], 1]].map(([z, d]) => ({ ...riesig(z, d), d }));

function zeige(t) {
  const b = t / B, an = (b >= 16 && b < 26) || (b >= 32 && b < 42), puls = Math.exp(-((b % 1) * B) * 9);
  let grund = null, neg = false;
  AUS.forEach(passen); AN.forEach(passen);
  // Ausreden: eine je zwei Schläge, dann im Wechsel immer schneller
  let wahl = -1, u = 0; if (b < 10) { wahl = Math.floor(b / 2); u = b - wahl * 2; } else if (b < 12) { wahl = Math.floor(b * 2) % 5; u = 2; } else if (b < 14.5) { wahl = Math.floor(b * 4) % 5; u = 2; }
  AUS.forEach((r, i) => {
    const da = i === wahl; r.e.style.visibility = da ? "visible" : "hidden"; if (!da) return;
    const k = raus(teil(u, 0, .35)), s = b < 10 ? mix(1.5, 1, k) + u * .02 : 1 + (b - 10) * .06, wack = b >= 10 ? Math.sin(b * 40) * 1.4 : 0;
    r.e.style.transform = `translate(-50%,-50%) scale(${s}) rotate(${(i % 2 ? 1 : -1) * 2 + wack}deg)`; r.e.style.opacity = b < 10 ? 1 - teil(u, 1.9, 2) * .3 : .92;
    r.zz.forEach((z, j) => { z.lastChild.style.transform = `scaleX(${raus(teil(u, 1 + j * .22, 1.35 + j * .22))})`; });
  });
  const ANT = [16, 18, 20, 22, 24], j = b >= 16 && b < 27.4 ? ANT.filter((x) => b >= x).length - 1 : -1;
  AN.forEach((r, i) => {
    r.e.style.visibility = i === j ? "visible" : "hidden"; if (i !== j) return; const v = b - ANT[i], k = raus(teil(v, 0, .4)), weg = rein(teil(b, 26.4, 27.4));
    if (r.d) { grund = HELLGRUND; neg = true; }
    r.e.style.transform = `translate(-50%,-50%) scale(${(mix(.7, 1, k) + v * .015 + puls * .012) * (1 + weg * 5)}) rotate(${(1 - k) * (i % 2 ? 8 : -8)}deg)`; r.e.style.opacity = 1;
  });
  // Nach "Heute" fällt das Blau in der Mitte zusammen
  fluten(grund); if (b > 26.4) flut.style.clipPath = `circle(${mix(120, 0, sanft(teil(b, 26.4, 27.6)))}% at 50% 50%)`; else flut.style.clipPath = "none";
  $("vignette").style.opacity = neg ? 0 : 1;
  licht(50, 50, lauf(b, [[0, [.3]], [10, [.35]], [14.5, [.8]], [14.6, [.03]], [16, [.5]], [27, [.3]], [32, [.85], raus], [44, [.4]]])[0] + (an ? puls * .12 : 0), b < 15 ? "150,40,60" : "38,130,172");
  stoss(t, [...[0, 2, 4, 6, 8].map((x) => [T(x), 1.6]), ...ANT.map((x) => [T(x), 2]), [T(32), 2.4]]);
  sctx.clearRect(0, 0, W, H); schluss(t, T(32), { vor: T(4) });
  $("blende").style.opacity = 0;
}
spielen(T(44), zeige);
