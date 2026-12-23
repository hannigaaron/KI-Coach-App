/*
 * "Fünf Apps." Warum eine reicht. Drum and Bass, 174 Schläge je Minute,
 * 74 Schläge. Alle Zeiten in Schlägen, dieselben wie in stuecke.mjs.
 */
const B = 60 / 174, T = (b) => b * B;

/* ---------- Fünf Kacheln, eigene Zeichen, keine fremden Marken ---------- */
const ORTE = hoch ? [[-.26, -.075], [.26, -.075], [-.26, .11], [.26, .11], [0, .295]] : [[-.36, .1], [-.18, .1], [0, .1], [.18, .1], [.36, .1]];
const APPS = [
  ["Kalorien App", "#c65b45,#7d2c22", '<path d="M12 3c1 4 5 5.500 5 10.500a5 5 0 0 1-10 0c0-2 1-3 2-4 .5 1.500 1.500 2 2 2C12 9 10.500 6 12 3z"/>'],
  ["Trainings App", "#4c9a63,#235436", '<path d="M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12"/>'],
  ["Kalender", "#b99035,#6d4f13", '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>'],
  ["To-do Liste", "#6474c4,#2f3a78", '<path d="M4 7l1.500 1.500L8.500 5.500M4 16l1.500 1.500 3-3M12 7h8M12 16h8"/>'],
  ["Schlaf Tracker", "#8a62b8,#472c68", '<path d="M19.500 14.500A8 8 0 1 1 9.500 4.500a6.500 6.500 0 0 0 10 10z"/>'],
].map(([name, f, svg], i) => {
  const g = (hoch ? 250 : 230) * E, el = document.createElement("div"); el.className = "app"; el.innerHTML = `<svg viewBox="0 0 24 24">${svg}</svg>`;
  el.style.cssText = `width:${g}px;height:${g}px;margin:${-g / 2}px 0 0 ${-g / 2}px;background:linear-gradient(160deg,${f})`; raum.append(el);
  const s = document.createElement("div"); s.textContent = name; s.style.cssText = `position:absolute;left:50%;top:${g + 20 * E}px;transform:translateX(-50%);white-space:nowrap;font-weight:500;font-size:${(hoch ? 40 : 34) * E}px;letter-spacing:-.02em;color:#c9d6df`; el.append(s);
  return { el, i, ab: T(i * 2), x: ORTE[i][0] * W, y: ORTE[i][1] * H };
});

const REIGEN = ["heute-30", "uebungen", "kalender-nach", "tag", "bereitschaft"].map((n) => { const t = telefon(); t.ebene(n); t.status("12:20"); return t; });
const WORTE = [["Essen.", TON.essen], ["Training.", TON.fitness], ["Kalender.", TON.tag], ["Aufgaben.", TON.kopf], ["Erholung.", TON.schlaf]];

const oben = hoch ? H * .19 : H * .25;
const SAETZE = [
  satz(hoch ? ["Für jedes Ziel", "*eine App?*"] : ["Für jedes Ziel *eine App?*"], { ab: .02, bis: T(9.6), px: hoch ? 124 : 128, x: W / 2, y: oben, mitte: true, schritt: .09 }),
  satz(hoch ? ["Und keine kennt", "*die andere.*"] : ["Und keine kennt *die andere.*"], { ab: T(10), bis: T(14.6), px: hoch ? 112 : 128, x: W / 2, y: oben, mitte: true }),
  satz(["_*Eine*_ reicht."], { ab: T(18), bis: T(23.2), px: hoch ? 140 : 124, x: W / 2, y: hoch ? H * .79 : H * .885, mitte: true }),
  ...WORTE.map(([w], i) => satz([`*${w}*`], { ab: T(24 + i * 4) - .04, bis: T(28 + i * 4) - .17, px: hoch ? 168 : 200, x: W / 2, y: hoch ? H * .19 : H * .14, mitte: true })),
  satz(hoch ? ["Und alles greift", "_*ineinander.*_"] : ["Und alles greift _*ineinander.*_"], { ab: T(44), bis: T(51.6), px: hoch ? 118 : 124, x: W / 2, y: H * (hoch ? .43 : .42), mitte: true }),
  satz(hoch ? ["Schlecht geschlafen?", "Dein Training wird leichter."] : ["Schlecht geschlafen? Dein Training wird leichter."], { ab: T(46), bis: T(51.6), px: hoch ? 56 : 54, x: W / 2, y: H * (hoch ? .57 : .59), mitte: true, art: "unter", schritt: .035 }),
];

function zeige(t) {
  const b = t / B, takt = ((b % 4) + 4) % 4, an = (b >= 16 && b < 44) || (b >= 56 && b < 72);
  const puls = an ? Math.max(Math.exp(-(takt % 2 >= 1 ? takt % 2 - 1 : 9) * B * 10), Math.exp(-takt * B * 10)) : 0;
  const wi = klemme(Math.floor((b - 24) / 4), 0, 4), dkl = (f) => f.split(",").map((v) => Math.round(v * .62)).join(",");
  const farbe = b >= 24 && b < 44 ? farbMix(dkl(WORTE[Math.max(0, wi - 1)][1]), dkl(WORTE[wi][1]), teil(b, 24 + wi * 4, 24.6 + wi * 4)) : b < 15 ? "70,70,90" : "38,130,172";
  const l = lauf(b, [[0, [50, 60, .4]], [14, [50, 58, .6]], [15.2, [50, 58, 0], rein], [16, [50, 44, .1]], [16.4, [50, 44, .8], raus], [23, [50, 44, .5]], [25, [50, 74, .55]], [43, [50, 74, .55]], [45, [50, 50, .3]], [55, [50, 46, .35]], [56.4, [50, 42, .85], raus], [74, [50, 42, .45]]]);
  licht(l[0], l[1], l[2] + puls * .12, farbe);
  stoss(t, [...APPS.map((a) => [a.ab, .9]), [T(16), 2.4], [T(56), 2.4], ...[24, 28, 32, 36, 40].map((x) => [T(x), .9])]);
  for (const s of SAETZE) s(t);

  // Kacheln: springen auf den Schlag, zittern, dann saugt es sie in die Mitte
  const sog = rein(teil(b, 14.1, 15.2));
  for (const a of APPS) {
    const da = t >= a.ab && b < 15.25; a.el.style.visibility = da ? "visible" : "hidden"; if (!da) continue;
    const k = feder(teil(t, a.ab, a.ab + .5)), unruhe = teil(b, 9.5, 14) * 9 * E, dr = sog * (a.i % 2 ? 260 : -260);
    a.el.style.opacity = teil(t, a.ab, a.ab + .05) * (1 - teil(b, 15, 15.25));
    a.el.firstElementChild.nextElementSibling.style.opacity = 1 - teil(b, 14, 14.5);
    a.el.style.transform = `translate3d(${a.x * (1 - sog) + Math.sin(t * 47 + a.i * 2) * unruhe}px,${a.y * (1 - sog) + Math.cos(t * 53 + a.i * 3) * unruhe - H * .02 * sog}px,${(1 - k) * 500}px) rotate(${(1 - k) * (a.i % 2 ? 24 : -24) + dr}deg) scale(${mix(.4, 1, k) * (1 - sog * .86)})`;
  }

  sctx.clearRect(0, 0, W, H);
  if (b > 15.9 && b < 24.2) {
    const durch = rein(teil(b, 22.6, 24));
    dMalen(sctx, { ox: W / 2, oy: H * .42, m: (hoch ? 1.05 : .84) * E * (1 + (t - T(16)) * .03 + puls * .02) * (1 + durch * 5), form: teil(b, 16, 19), weit: raus(teil(b, 16, 17.6)) * (hoch ? W * .85 : H * .9), t: t * 1.3, amp: 10 + 18 * puls, hell: 1 - teil(b, 23.1, 24), dreh: (t - T(16)) * .3, korn: 1.1 });
  }
  reihen(REIGEN, t, T(24), T(4), T(44), { tief: hoch ? H * .15 : H * .32, gross: hoch ? 1.42 : 1.12 });
  schluss(t, T(56), { vor: T(4.1) });
  $("blende").style.opacity = 0;
}
spielen(T(74), zeige);
