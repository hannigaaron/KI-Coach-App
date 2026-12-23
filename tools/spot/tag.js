/*
 * "24 Stunden." Synthwave, 104 Schläge je Minute, 44 Schläge. Ein Tag als
 * Ring: was weg ist, was bleibt, und was daevo aus dem Rest macht.
 * Die Aufteilung ist ein Beispiel und so beschriftet.
 */
const B = 60 / 104, T = (b) => b * B;
const WEG = [["Schlaf", 7.5, "120,132,214"], ["Arbeit", 8.5, "66,140,176"], ["Wege", 1.5, "96,112,130"], ["Haushalt", 2, "150,112,70"], ["Handy", 2.5, "178,64,92"]], REST = [["Training", 1, "46,195,121"], ["Kochen", .5, "230,148,173"], ["Me Time", .5, "194,156,232"]];
const X0 = hoch ? W / 2 : W * .7, Y0 = hoch ? H * .57 : H * .5, RR = (hoch ? 350 : 350) * E;
const s0 = { x: hoch ? W / 2 : W * .075, y: hoch ? H * .17 : H / 2, mitte: hoch };
const SAETZE = [
  satz(["24 *Stunden.*"], { ab: .05, bis: T(3.4), px: hoch ? 150 : 210, x: W / 2, y: H / 2, mitte: true }),
  ...WEG.map(([n, h], i) => satz([n, `*${String(h).replace(".", ",")} h*`], { ab: T(4 + i * 2) - .04, bis: T(5.75 + i * 2), px: hoch ? 116 : 138, ...s0 })),
  satz(["Bleiben", "_*zwei.*_"], { ab: T(14), bis: T(18.4), px: hoch ? 140 : 180, ...s0 }),
  satz(["Was machst du", "*draus?*"], { ab: T(19), bis: T(23.2), px: hoch ? 118 : 96, ...s0 }),
  satz(["daevo plant sie", "_*mit dir.*_"], { ab: T(24), bis: T(31.4), px: hoch ? 118 : 94, ...s0 }),
  satz(["Beispiel für einen Arbeitstag"], { ab: T(5), bis: T(31.4), px: 28, x: hoch ? W / 2 : X0, y: H * (hoch ? .95 : .955), mitte: true, art: "unter", schritt: .02 }),
];
function zeige(t) {
  const b = t / B, an = (b >= 4 && b < 14) || (b >= 24 && b < 32) || (b >= 36 && b < 42), puls = an ? Math.exp(-((b % 1) * B) * 8) : 0;
  licht(hoch ? 50 : lauf(b, [[0, [50]], [4, [70]], [31, [70]], [35, [50]]])[0], hoch ? 58 : 50, lauf(b, [[0, [.2]], [4, [.55], raus], [14, [.4]], [15, [.2]], [23.8, [.25]], [24, [.85], raus], [32, [.4]], [36, [.85], raus], [44, [.4]]])[0] + puls * .1, b < 14 ? "90,70,160" : "38,130,172");
  stoss(t, [...WEG.map((_, i) => [T(4 + i * 2), .9]), [T(14), 1.4], [T(24), 2.2], [T(36), 2.2]]);
  for (const s of SAETZE) s(t);
  sctx.clearRect(0, 0, W, H);
  if (b > 3.2 && b < 32.8) {
    const weg = rein(teil(b, 31.4, 32.6)), da = raus(teil(b, 3.2, 4.4)), dick = 92 * E, r = RR * mix(.7, 1, da) * (1 + weg * 1.6) * (1 + puls * .008), leise = b > 14 ? mix(1, .22, sanft(teil(b, 14, 15.2))) : 1; let von = 0;
    sctx.save(); sctx.lineWidth = dick; sctx.strokeStyle = `rgba(150,216,240,${.08 * da * (1 - weg)})`; sctx.beginPath(); sctx.arc(X0, Y0, r, 0, 7); sctx.stroke();
    // Stundenstriche
    for (let i = 0; i < 24; i++) { const w = i / 24 * Math.PI * 2 - Math.PI / 2, l = i % 6 ? 14 : 30; sctx.strokeStyle = `rgba(214,232,242,${(i % 6 ? .25 : .6) * da * (1 - weg)})`; sctx.lineWidth = 3 * E; sctx.beginPath(); sctx.moveTo(X0 + Math.cos(w) * (r + dick * .72), Y0 + Math.sin(w) * (r + dick * .72)); sctx.lineTo(X0 + Math.cos(w) * (r + dick * .72 + l * E), Y0 + Math.sin(w) * (r + dick * .72 + l * E)); sctx.stroke(); } sctx.restore();
    const stueck = (a, l, f, k, hell, glut, dr = 0) => { sctx.save(); sctx.globalAlpha = hell * (1 - weg); sctx.lineWidth = dick; sctx.strokeStyle = `rgb(${f})`; if (glut) { sctx.shadowColor = `rgb(${f})`; sctx.shadowBlur = glut * E; } sctx.beginPath(); sctx.arc(X0, Y0, r + dr, (a / 24 - .25) * Math.PI * 2 + .012, ((a + l * k) / 24 - .25) * Math.PI * 2 - .012); if (k > .02) sctx.stroke(); sctx.restore(); };
    WEG.forEach(([, h, f], i) => { const ab = 4 + i * 2; stueck(von, h, f, raus(teil(b, ab, ab + 1)), leise, 60 * Math.exp(-Math.max(0, b - ab) * 1.6)); von += h; });
    if (b > 14) { const p = b < 24 ? .5 + .5 * Math.sin((b - 14) * Math.PI) : 0; if (b < 24.3) stueck(von, 2, "150,216,240", raus(teil(b, 14, 14.8)), 1 - teil(b, 24, 24.3), 40 + 60 * p, 10 * p * E);
      REST.forEach(([n, h, f], i) => { const ab = 24 + i, k = feder(teil(b, ab, ab + 1.2)); if (b < ab) return; stueck(von, h, f, 1, teil(b, ab, ab + .1), 30 + 70 * Math.exp(-(b - ab) * 1.4), (1 - k) * -160 * E + 16 * E); von += h; }); }
    // In der Mitte: was noch übrig ist
    let rest = 24; WEG.forEach(([, h], i) => { rest -= h * raus(teil(b, 4 + i * 2, 5 + i * 2)); });
    const hell = da * (1 - weg);
    if (b < 24) { wort(sctx, `${rest.toFixed(rest % 1 > .04 && rest % 1 < .96 ? 1 : 0).replace(".", ",")}`, X0, Y0 - 8 * E, 210, { hell, fett: 300, farbe: b > 14 ? "150,216,240" : "238,246,250", eng: -.06 }); wort(sctx, "Stunden übrig", X0, Y0 + 125 * E, 40, { hell, fett: 300, farbe: "180,197,209" }); }
    else REST.forEach(([n, h, f], i) => { const k = raus(teil(b, 24 + i, 24.8 + i)); wort(sctx, n, X0, Y0 + (i - 1) * 92 * E + (1 - k) * 40 * E, 64, { hell: k * (1 - weg), farbe: f }); });
  }
  schluss(t, T(36), { vor: T(4) });
  $("blende").style.opacity = 0;
}
spielen(T(44), zeige);
