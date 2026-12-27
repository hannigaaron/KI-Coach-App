/*
 * "Über 200 Übungen." Drum and Bass, 172 Schläge je Minute, 64 Schläge. Die Fotos
 * der App im Takt, dann alle auf einmal, dann die Seite selbst.
 */
const B = 60 / 172, T = (b) => b * B;
ctaWort.textContent = "Jetzt trainieren";
const U = STOFF.uebungen, find = (n) => U.find((u) => u.name.startsWith(n));
const FOLGE = ["Bankdrücken", "Kniebeuge", "Klimmzug", "Kreuzheben", "Dips", "Schulterdrücken", "Ausfallschritt", "Seitheben", "Beinpresse", "Hip Thrust", "Latzug", "Plank"].map((n, i) => find(n) ?? U[i * 11 + 3]);
const STARTS = [0, 2, 4, 6, 8, 9, 10, 11, 12, 13, 14, 15];
const hinten = ebene(raum), schatten = ebene(raum), vorn = ebene(raum, 1500);
const wand = wandAus(hinten, U.map((u) => `uebungen/kachel/${u.id}.jpg`), { spalten: hoch ? 11 : 17, b: 236 * E, h: 177 * E, luecke: 12 });
const KB = (hoch ? 980 : 1040) * E, karten = FOLGE.map((u) => foto(vorn, `uebungen/${u.id}.jpg`, { b: KB, h: KB * .75, titel: u.name, px: hoch ? 60 : 58, r: 56 }));
const dunkel = document.createElement("div"); schatten.append(dunkel);
const tel = telefon(), telL = tel.lang("lang-uebungen"); tel.status("17:00");
const ZUHAUSE = ["Liegestütz", "Plank", "Beckenheben", "Glute Bridge", "Bird Dog"].map(find).filter(Boolean).slice(0, 3), daheim = ZUHAUSE.map((u) => foto(vorn, `uebungen/${u.id}.jpg`, { b: (hoch ? 800 : 560) * E, h: (hoch ? 420 : 480) * E, titel: u.name, px: 42, r: 44 }));
const SAETZE = [
  satz(["_*Über 200*_ *Übungen.*"], { ab: T(18), bis: T(27.2), px: hoch ? 104 : 170, x: W / 2, y: H * .48, mitte: true, schritt: .12 }),
  erklaeren({ ab: T(28) - .05, bis: T(39.3), seite: 1, zeilen: ["Mit *Bild*", "und _*Video.*_"], px: 112, unter: ["Dazu Muskelgruppe, Gerät", "und eine einfache Erklärung."] }),
  satz(["Auch ohne _*Geräte.*_"], { ab: T(40), bis: T(47.2), px: hoch ? 88 : 116, x: W / 2, y: H * (hoch ? .13 : .14), mitte: true }),
];
function zeige(t) {
  const b = t / B, takt = b % 2, an = (b >= 16 && b < 48) || (b >= 52 && b < 62), puls = an ? Math.exp(-takt * B * 9) : 0;
  licht(hoch ? 50 : b > 28 && b < 40 ? 70 : 50, hoch ? 62 : 50, lauf(b, [[0, [.45]], [15.5, [.75]], [16, [.6]], [28, [.55]], [47, [.55]], [49, [.2]], [52, [.85], raus], [64, [.4]]])[0] + puls * .12, b < 16 ? "38,110,172" : b < 40 ? "30,120,90" : "38,130,172");
  stoss(t, [...STARTS.map((x) => [T(x), x < 8 ? 1.4 : .9]), [T(16), 2], [T(28), 1.2], [T(40), 1.2], [T(52), 2.2]]);
  for (const s of SAETZE) s(t);
  // Karte für Karte, erst alle zwei Schläge, dann jeden
  karten.forEach((e, i) => {
    const ab = STARTS[i], ende = STARTS[i + 1] ?? 16, u = b - ab, d = i % 2 ? 1 : -1; if (u < 0 || b > ende + .5 || b > 16.1) { legen(e, { op: 0 }); return; }
    const k = raus(teil(u, 0, .7)), w = rein(teil(b, ende - .05, ende + .5)); e.style.zIndex = i;
    legen(e, { x: d * (1 - k) * W * .42, y: hoch ? 0 : 62 * E, z: (1 - k) * 520 - w * 700, s: 1 + u * .018, ry: d * (1 - k) * -42, rz: d * mix(9, 1.6, k), op: 1 - w }); e.firstChild.style.transform = `scale(${1.12 - u * .02})`;
  });
  // Die Wand
  const da = b >= 15.9 && b < 28.4; hinten.style.display = dunkel.style.display = da ? "block" : "none";
  if (da) { const k = raus(teil(b, 16, 21)), weg = rein(teil(b, 27, 28.3)); wand.w.style.transform = `rotateX(${mix(46, 16, k)}deg) rotateZ(${mix(30, -7, k)}deg) translate3d(0,${(b - 16) * -10 * E}px,0) scale(${mix(4, hoch ? .92 : 1.04, k) * (1 + weg * 2)})`;
    for (const q of wand.kacheln) legen(q.e, { x: q.x, y: q.y, z: Math.sin(b * .9 + q.fern * .005) * 30 * E + 60 * E * puls * (q.los > .8 ? 1 : 0), op: 1 - rein(teil(b, 26.8 + q.los, 27.4 + q.los)) });
    dunkel.style.cssText = `position:absolute;inset:0;background:radial-gradient(${hoch ? "95% 24%" : "70% 44%"} at 50% 48%,rgba(7,9,12,${.9 * teil(b, 17.6, 19)}) 30%,rgba(7,9,12,.12))`; }
  auftritt(tel, t, T(28), T(39.6), 1, { nah: 1.04 }); telL(620 * sanft(teil(b, 30, 39)));
  daheim.forEach((e, i) => { const ab = 40 + i * 1.5, u = b - ab, w = rein(teil(b, 46.6 + i * .2, 47.8 + i * .2)); if (u < 0 || w >= 1) { legen(e, { op: 0 }); return; } const k = raus(teil(u, 0, 1.6)), n = (daheim.length - 1) / 2; legen(e, { x: hoch ? 0 : (i - n) * 600 * E, y: hoch ? (i - n) * 450 * E + H * .06 : 70 * E, z: (1 - k) * 600 - w * 500, ry: hoch ? 0 : (i - n) * -9 * k, rz: (i - 1) * 1.5, s: 1 + puls * .008, op: Math.min(1, u * 5) * (1 - w) }); });
  sctx.clearRect(0, 0, W, H);
  if (b < 16) { const n = Math.min(200, Math.round(1 + 199 * Math.pow(teil(b, 0, 15.6), 1.8))); wort(sctx, n < 200 ? String(n) : "200+", W / 2, H * (hoch ? .17 : .075), hoch ? 190 : 104, { fett: 600, farbe: "150,216,240", eng: -.06 }); }
  schluss(t, T(52), { vor: T(5) });
  $("blende").style.opacity = 0;
}
spielen(T(64), zeige);
