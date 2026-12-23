/*
 * "Dein Alltag ist nicht normal? Gut." Afro House, 112 Schläge je Minute,
 * 48 Schläge. Drei Tage als Band über 24 Stunden, daevo schiebt Schlaf,
 * Essen und Training dorthin, wo Platz ist. Die Tage sind Beispiele.
 */
const B = 60 / 112, T = (b) => b * B;
const F = { Schlaf: "104,118,204", Arbeit: "70,88,106", Essen: "230,148,173", Training: "46,195,121", Frei: "194,156,232" };
const TAGE = [["Frühschicht", "Aufstehen 4:45", [["Schlaf", 0, 4.75], ["Arbeit", 6, 8], ["Essen", 14.5, .9], ["Training", 16, 1.25], ["Frei", 18, 1.6], ["Schlaf", 21, 3]]], ["Büro", "Aufstehen 7:00", [["Schlaf", 0, 7], ["Arbeit", 8.5, 9], ["Essen", 12.5, .9], ["Training", 18, 1.25], ["Frei", 20, 1.7], ["Schlaf", 23, 1]]], ["Nachtschicht", "Aufstehen 14:30", [["Arbeit", 0, 6], ["Schlaf", 7, 7.5], ["Essen", 15, .9], ["Training", 16.5, 1.25], ["Frei", 18.5, 1.7], ["Arbeit", 22, 2]]]];
const STARTS = [6, 12, 18];
const m = { x: W / 2, mitte: true };
const SAETZE = [
  satz(hoch ? ["Dein Alltag", "ist nicht *normal?*"] : ["Dein Alltag ist nicht *normal?*"], { ab: .05, bis: T(3.5), px: hoch ? 118 : 132, ...m, y: H / 2 }), satz(["_*Gut.*_"], { ab: T(4) - .04, bis: T(5.5), px: hoch ? 260 : 320, ...m, y: H / 2 }),
  ...TAGE.flatMap(([n, a], i) => [satz([`*${n}.*`], { ab: T(STARTS[i]) - .04, bis: T(STARTS[i] + 5.4), px: hoch ? 128 : 150, ...m, y: H * (hoch ? .2 : .2) }), satz([a], { ab: T(STARTS[i] + .5), bis: T(STARTS[i] + 5.4), px: hoch ? 58 : 56, ...m, y: H * (hoch ? .27 : .33), art: "vor" })]),
  satz(["daevo passt zu _*dir.*_"], { ab: T(24), bis: T(31.4), px: hoch ? 100 : 122, ...m, y: H * (hoch ? .16 : .16) }), satz(["Nicht umgekehrt."], { ab: T(26), bis: T(31.4), px: hoch ? 64 : 64, ...m, y: H * (hoch ? .225 : .275), art: "unter" }),
];
/** Ein Tag als Band. `k` baut ihn auf, `bunt` hebt die Blöcke von daevo hervor. */
function band(b0, b, tag, x, y, br, h, hell, gross) {
  const px = (s) => x - br / 2 + s / 24 * br, rr = 18 * E; sctx.save(); sctx.globalAlpha = hell; sctx.beginPath(); sctx.roundRect(x - br / 2, y - h / 2, br, h, rr); sctx.fillStyle = "rgba(150,216,240,.07)"; sctx.fill(); sctx.clip();
  tag[2].forEach(([n, von, l], i) => { const plan = n !== "Arbeit" && n !== "Schlaf", ab = plan ? b0 + 1.6 + i * .5 : b0 + .1 + i * .12, k = plan ? feder(teil(b, ab, ab + .9)) : raus(teil(b, ab, ab + .7)); if (b < ab) return; const g = plan ? Math.exp(-(b - ab) * 1.2) : 0; sctx.globalAlpha = hell * Math.min(1, (b - ab) * 6); sctx.fillStyle = `rgb(${F[n]})`; sctx.shadowColor = `rgb(${F[n]})`; sctx.shadowBlur = (plan ? 22 + 60 * g : 0) * E; sctx.beginPath(); sctx.roundRect(px(von) + 3 * E, y - h / 2 + (plan ? (1 - k) * -h * 1.2 : 0) + 6 * E, l / 24 * br * (plan ? 1 : k) - 6 * E, h - 12 * E, 12 * E); sctx.fill(); if (gross && !plan && l > 3) { sctx.shadowBlur = 0; sctx.globalAlpha *= teil(b, ab + .3, ab + .8); sctx.fillStyle = "rgba(255,255,255,.85)"; sctx.font = `500 ${(hoch ? 38 : 40) * E}px Poppins`; sctx.textAlign = "center"; sctx.textBaseline = "middle"; sctx.fillText(n, px(von + l / 2), y); } });
  sctx.restore();
}
function zeige(t) {
  const b = t / B, an = (b >= 6 && b < 32) || (b >= 36 && b < 46), puls = an ? Math.exp(-((b % 1) * B) * 7) : 0;
  licht(50, 56, lauf(b, [[0, [.25]], [4, [.7], raus], [6, [.5]], [31, [.6]], [34, [.2]], [36, [.85], raus], [48, [.4]]])[0] + puls * .1, b < 6 ? "38,130,172" : b < 12 ? "170,110,52" : b < 18 ? "38,130,172" : b < 24 ? "92,80,170" : "38,130,172");
  stoss(t, [[T(4), 2], ...STARTS.map((x) => [T(x), 1.2]), [T(24), 1.8], [T(36), 2.2]]);
  for (const s of SAETZE) s(t);
  sctx.clearRect(0, 0, W, H);
  const br = W * (hoch ? .88 : .84);
  TAGE.forEach((tag, i) => { const b0 = STARTS[i], u = b - b0; if (u < 0 || u > 6) return; const hell = teil(u, 0, .4) * (1 - teil(u, 5.4, 5.9)), h = (hoch ? 300 : 230) * E * (1 + puls * .01), y = H * (hoch ? .52 : .6);
    band(b0, b, tag, W / 2, y, br, h, hell, true);
    for (const s of [0, 6, 12, 18, 24]) wort(sctx, String(s), W / 2 - br / 2 + s / 24 * br * .985 + 12 * E, y + h / 2 + 46 * E, 32, { hell: hell * .8, fett: 300, farbe: "180,197,209" });
    ["Essen", "Training", "Frei"].forEach((n, j) => { const ab = b0 + 1.6 + tag[2].findIndex((x) => x[0] === n) * .5, k = raus(teil(b, ab, ab + .8)); wort(sctx, n === "Frei" ? "Zeit für dich" : n, hoch ? W / 2 : W / 2 + (j - 1) * 430 * E, y + h / 2 + (hoch ? 170 + j * 92 : 150) * E + (1 - k) * 30 * E, hoch ? 66 : 58, { farbe: F[n], hell: k * hell }); }); });
  if (b > 23.9 && b < 32.6) { const weg = rein(teil(b, 31.2, 32.4)); TAGE.forEach((tag, i) => { const k = raus(teil(b, 24 + i * .5, 25.4 + i * .5)), y = H * (hoch ? .4 : .47) + i * (hoch ? 330 : 205) * E + (1 - k) * 200 * E, h = (hoch ? 170 : 110) * E; band(-99, b, tag, W / 2 + weg * (i % 2 ? 1 : -1) * W, y, br, h, k * (1 - weg), false); wort(sctx, tag[0], W / 2 - br / 2 + 6 * E + weg * (i % 2 ? 1 : -1) * W, y - h / 2 - 40 * E, hoch ? 46 : 38, { hell: k * (1 - weg), links: true, fett: 500, farbe: "200,215,225" }); }); }
  schluss(t, T(36), { vor: T(3.4) });
  $("blende").style.opacity = 0;
}
spielen(T(48), zeige);
