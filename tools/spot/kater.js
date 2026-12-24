/*
 * "Wo zieht's?" Trap im halben Takt, 140 Schläge je Minute, 60 Schläge.
 * Die Muskelkarte der App: antippen, dann läuft die Farbe über drei Tage
 * von Rot nach Grün. Dieselben Farben wie in regeneration.ts.
 */
const B = 60 / 140, T = (b) => b * B;
const hsl = (h) => { const a = .72 * .5, f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (.5 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return `${f(0)},${f(8)},${f(4)}`; };
const TAGE = [8, 29, 76, 140].map(hsl), BLAU = "150,216,240";
const vorn = ebene(raum), mann = koerper(vorn), GEUEBT = ["brust", "schulter_vorn", "trizeps", "quadrizeps"];
const FOTOS = ["bankdruecken", "dips", "kniebeuge-langhantel"].map((id, i) => STOFF.uebungen.find((u) => u.id === id) ?? STOFF.uebungen.find((u) => [/^Bankdrücken/, /^Dips/, /^Kniebeuge/][i].test(u.name)));
const karten = FOTOS.map((u) => foto(vorn, `uebungen/${u.id}.jpg`, { b: (hoch ? 900 : 900) * E, h: 675 * E, titel: u.name, px: 52, r: 52 }));
// Orte der Tipps in der Karte: Brust, Schulter, Oberschenkel, Trizeps hinten
const TIPPS = [[222, 122, 18, ["brust"]], [186, 112, 19.5, ["schulter_vorn"]], [213, 290, 21, ["quadrizeps"]], [463, 150, 22.5, ["trizeps"]]];
const tel = telefon(); const stufen = [0, 1, 2, 3].map((n) => tel.lang(`kater-${n}`, 1500)); tel.status("8:30");
const seite = { x: hoch ? W / 2 : W * .075, y: hoch ? H * .165 : H / 2, mitte: hoch };
const tag = (ab, bis, a, b, px = hoch ? 118 : 128) => [satz([a], { ab: T(ab) - .04, bis: T(bis), px: hoch ? 62 : 64, x: seite.x, y: seite.y - (hoch ? 100 : 118) * E, mitte: hoch, art: "vor" }), satz([b], { ab: T(ab) + .06, bis: T(bis), px, ...seite })];
const SAETZE = [
  satz(["*Montag.*"], { ab: .02, bis: T(3.4), px: hoch ? 190 : 250, x: W / 2, y: H * .5, mitte: true }),
  ...tag(16, 23.4, "Dienstag", "Wo *zieht's?*"),
  ...tag(24, 27.5, "Heute", "Schonen."), ...tag(28, 31.5, "Morgen", "Nur leicht."), ...tag(32, 35.5, "Übermorgen", "Fast da."), ...tag(36, 40.4, "Nach drei Tagen", "_*Bereit.*_"),
  erklaeren({ ab: T(41) - .05, bis: T(47.4), seite: -1, zeilen: ["Du siehst,", "was *geht.*"], unter: ["Tipp an, wo du Muskelkater hast.", "daevo zeigt dir, was wieder", "belastbar ist."] }),
];

function zeige(t) {
  const b = t / B, takt = b % 4, an = (b >= 24 && b < 48) || (b >= 52 && b < 60), puls = an ? Math.max(Math.exp(-takt * B * 7), takt >= 2.5 ? Math.exp(-(takt - 2.5) * B * 7) : 0) : 0;
  const stufe = b < 28 ? 0 : b < 32 ? 1 : b < 36 ? 2 : 3, F = b < 24 ? "150,50,44" : [TAGE[0], TAGE[1], TAGE[2], "30,150,90"][stufe];
  licht(hoch ? 50 : b >= 16 && b < 41 ? 68 : 50, hoch ? 60 : 50, lauf(b, [[0, [.3]], [4, [.5]], [15.6, [.3]], [16, [.25]], [24, [.6], raus], [48, [.4]], [52, [.8], raus], [60, [.45]]])[0] + puls * .12, b < 14 || b > 48 ? "38,130,172" : F);
  stoss(t, [...[4, 7, 10].map((x) => [T(x), 1.4]), [T(24), 2], [T(28), 1], [T(32), 1], [T(36), 1.8], [T(41), .8], [T(52), 2.2]]);
  for (const s of SAETZE) s(t);
  // Montag: drei Übungen knallen herein
  karten.forEach((e, i) => { const u = b - 4 - i * 3; if (u < -.05 || u > 3.3) { legen(e, { op: 0 }); return; } const k = raus(teil(u, -.05, .8)), w = rein(teil(u, 2.7, 3.2)); legen(e, { x: (i % 2 ? -1 : 1) * ((1 - k) * W * .5 - w * W * .9), y: 0, z: (1 - k) * 700, s: 1 + u * .02, ry: (i % 2 ? -1 : 1) * (mix(40, 4, k) - w * 30), rz: (i % 2 ? 2 : -2), op: teil(u, -.05, .1) }); });
  // Die Karte
  const da = b > 13 && b < 41.6; mann.e.style.display = da ? "block" : "none";
  if (da) {
    const k = raus(teil(b, 13, 15.5)), w = rein(teil(b, 40.6, 41.5)), s = (hoch ? 1.86 : 1.72) * E * (1 + (b - 14) * .0035 + puls * .012);
    mann.e.style.transform = `translate3d(${(hoch ? 0 : W * .19) + w * W * .8}px,${(hoch ? H * .1 : 0) + (1 - k) * H * .5}px,${(1 - k) * -900}px) rotateY(${mix(70, Math.sin(b * .22) * 7, k)}deg) scale(${s})`; mann.e.style.opacity = k;
    const wechsel = Math.exp(-Math.max(0, (b - [24, 28, 32, 36][stufe]) * B) * 5);
    mann.faerben((p) => { const tipp = TIPPS.find((x) => p.some((q) => x[3].includes(q))); if (!tipp || b < tipp[2]) return null; const f = Math.exp(-(b - tipp[2]) * B * 5); return [b < 24 ? TAGE[0] : TAGE[stufe], .86 * Math.min(1, teil(b, tipp[2], tipp[2] + .3)), 3 + 14 * Math.max(f, b >= 24 ? wechsel : 0)]; });
    mann.e.querySelector("svg").style.filter = b >= 36 ? `drop-shadow(0 0 ${10 + 26 * wechsel}px rgba(46,195,121,.55))` : "none";
  }
  sctx.clearRect(0, 0, W, H);
  // Der Finger: ein Ring auf jedem Tipp
  if (b > 16 && b < 24.5) { const s = (hoch ? 1.86 : 1.72) * E * (1 + (b - 14) * .0035), cx = W / 2 + (hoch ? 0 : W * .19), cy = H / 2 + (hoch ? H * .1 : 0);
    for (const [x, y, ab] of TIPPS) { const u = (b - ab) * B; if (u < -.25 || u > .7) continue; const X = cx + (x - 383) * s, Y = cy + (y - 248) * s; sctx.save(); sctx.beginPath(); sctx.arc(X, Y, (u < 0 ? mix(60, 26, teil(u, -.25, 0)) : 26) * E, 0, 7); sctx.fillStyle = `rgba(255,255,255,${.5 * (u < 0 ? teil(u, -.25, 0) : 1 - teil(u, .05, .3))})`; sctx.fill(); if (u > 0) { sctx.beginPath(); sctx.arc(X, Y, (26 + 130 * raus(teil(u, 0, .7))) * E, 0, 7); sctx.strokeStyle = `rgba(${TAGE[0]},${1 - teil(u, 0, .7)})`; sctx.lineWidth = 5 * E; sctx.stroke(); } sctx.restore(); } }
  auftritt(tel, t, T(41), T(47.6), -1, { nah: 1.04 }); { const i = Math.min(3, Math.max(0, Math.floor(b - 42.5))); [...tel.schirm.querySelectorAll("img")].forEach((x, j) => { x.style.visibility = j === i && b > 40 && b < 49 ? "visible" : "hidden"; }); stufen.forEach((f) => f(260)); }
  schluss(t, T(52), { vor: T(4.4) });
  $("blende").style.opacity = 0;
}
spielen(T(60), zeige);
