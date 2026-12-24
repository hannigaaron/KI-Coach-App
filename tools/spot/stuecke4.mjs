/*
 * Der Trailer und die ruhigen Coaching Filme (ruhig.js).
 *   node tools/spot/stuecke4.mjs trailer
 */
import { studio } from "./klang.mjs";
const reihe = (a, b, s) => { const r = []; for (let i = a; i < b - 1e-6; i += s) r.push(i); return r; };

/** Ruhig: 76 Schläge, warmes Klavier, weiche Fläche, leiser Takt. Nichts knallt, kein Riser. */
const RUHIG = {
  coacheins: { saat: 211, takte: 11, ak: [[53, 60, 64, 67, 72], [57, 60, 64, 67, 71], [50, 57, 60, 65, 69], [55, 59, 62, 65, 69]], ba: [29, 33, 26, 31], art: "klavier", schlag: "besen" },
  coachzwei: { saat: 223, takte: 11, ak: [[48, 55, 59, 64, 67], [45, 55, 60, 64, 67], [53, 57, 60, 64, 69], [55, 60, 62, 65, 69]], ba: [36, 33, 29, 31], art: "zupf", schlag: "sanft" },
  coachdrei: { saat: 227, takte: 11, ak: [[50, 57, 61, 66, 69], [47, 54, 57, 62, 66], [55, 59, 62, 66, 71], [45, 57, 61, 64, 69]], ba: [38, 35, 31, 33], art: "zupf", schlag: "besen" },
  coachvier: { saat: 229, takte: 11, ak: [[52, 59, 62, 67, 71], [48, 55, 59, 64, 67], [55, 59, 62, 66, 71], [50, 57, 62, 66, 69]], ba: [28, 36, 31, 38], art: "klavier", schlag: "ohne" },
  coachfuenf: { saat: 233, takte: 11, ak: [[51, 58, 62, 67, 70], [48, 55, 58, 63, 67], [56, 60, 63, 67, 72], [58, 62, 65, 68, 72]], ba: [27, 36, 32, 34], art: "klavier", schlag: "sanft" },
  coachsechs: { saat: 239, takte: 11, ak: [[57, 60, 64, 67, 71], [53, 60, 64, 67, 69], [48, 55, 60, 64, 67], [55, 59, 62, 64, 69]], ba: [33, 29, 36, 31], art: "zupf", schlag: "besen" },
};
function ruhig(name, f) {
  const n = f.takte * 4, s = studio({ bpm: 76, dauer: n * 60 / 76, saat: f.saat, hallSek: 3.6 }), t = (b) => b * s.B, ende = n - 4;
  const ton = (b, m, v, l = 1.3) => { const x = t(b) + (s.rnd() + 1) * .008; if (f.art === "klavier") s.klavier(x, m, v, { lang: l, raum: .5, ech: .12 }); else { s.zupf(x, m, v * .8, { lang: .3 * l, fc: 1500, raum: .5, ech: .3, pan: (m % 5 - 2) * .15 }); s.klavier(x, m, v * .45, { lang: l, raum: .5 }); } };
  // Läuft als gebrochener Akkord in Achteln, im zweiten Durchgang eine Stimme höher
  const LAUF = f.saat % 2 ? [0, 2, 3, 4, 2, 3, 1, 3] : [0, 2, 4, 3, 1, 3, 2, 4], hell = [[0, 4, 0], [1.5, 3, 12], [2.5, 4, 0]];
  for (const b of reihe(0, n, 4)) { const i = b / 4, a = f.ak[i % 4], letzt = b >= ende, auf = Math.min(1, .55 + i * .12);
    s.saegen(t(b), t(letzt ? 3.6 : 4.1), a.slice(0, 4), .11 * auf, { fc: 620 + i * 60, an: .7, aus: 1.2, raum: .7, stimmen: 7 });
    s.bass(t(b), t(letzt ? 3.5 : 2.6), f.ba[i % 4], .2 * auf, { fc: 80, art: "sinus" }); if (!letzt && i > 1) s.bass(t(b + 3), t(.9), f.ba[i % 4] + 7, .12, { fc: 80, art: "sinus" });
    if (letzt) { a.forEach((m, j) => ton(b + j * .12, m, .17, 2.2)); ton(b + 1.5, a[4] + 12, .1, 2); continue; }
    LAUF.forEach((k, j) => ton(b + j / 2, a[k], (j % 4 ? .1 : .15) * auf)); if (i > 1) for (const [o, k, h] of hell) if (i % 2 || !o) ton(b + o, a[k] + 12 - (h ? 12 : 0) + h, .085, 1.7); }
  if (f.schlag !== "ohne") for (const b of reihe(8, ende, 1)) { if (b % 4 === 0 || b % 4 === 2.5) s.kick(t(b), .34, { hoch: 60, lang: .16 }); if (b % 4 === 2) f.schlag === "besen" ? s.zisch(t(b) - .02, .24, 2600, 3600, .11, { gipfel: .12, raum: .3 }) : s.klatsch(t(b), .12); for (const o of [0, .5]) s.hut(t(b + o) + (o ? .03 : 0), o ? .05 : .03, { lang: .03, pan: .25 }); }
  s.fertig(name, { pumpen: .12, hall: .65, echo: .3, ausklang: 2.6, druck: 1.1 });
}

const STUECKE = {
  /* 100 Schläge: Herzschlag, Jahre als Ticken, Sog, Einschlag, dunkler Takt, Stille, Marke */
  trailer() {
    const s = studio({ bpm: 100, dauer: 44 * .6, saat: 251, hallSek: 3.4 }), t = (b) => b * s.B;
    const brumm = (b, l, m, v = .4) => { s.saegen(t(b), t(l), [m, m + 7, m + 12], v, { fc: (k) => 2600 * Math.exp(-k * 3.2) + 160, an: .012, aus: .5, raum: .7, stimmen: 7 }); s.bums(t(b), v * 2, 28); s.bass(t(b), t(l), m - 12, v * .7, { fc: 260 }); };
    for (const b of [0, 1, 2, 3, 4, 5, 6]) { s.kick(t(b), .55, { hoch: 40, tief: 40, lang: .14, duck: false }); s.kick(t(b + .3), .32, { hoch: 36, tief: 38, lang: .12, duck: false }); }
    s.saegen(0, t(15.3), [26, 38, 45], .16, { fc: (k) => 140 + 1500 * k ** 4, an: 2, aus: .1, raum: .7 }); s.glocke(t(.6), 74, .13, -.3, { lang: 1.6 }); s.glocke(t(3.7), 77, .11, .3, { lang: 1.6 }); s.glocke(t(5.2), 69, .11, 0, { lang: 1.6 });
    [7, 8, 8.75, 9.3, 9.7].forEach((b, i) => { s.tick(t(b), .4 + i * .05, i % 2 ? .4 : -.4, 1500 + i * 200); s.bums(t(b), .26 + i * .07, 40); s.zisch(t(b), .35, 3000, 500, .12, { gipfel: .1 }); }); s.zisch(t(8), t(1.95), 300, 7000, .24, { gipfel: .97 });
    brumm(10, 2.4, 38, .34); s.becken(t(10), .25, 1.4); [74, 81].forEach((m) => s.glocke(t(10), m, .14, 0, { lang: 2 }));
    [12.2, 12.9, 13.7].forEach((b, i) => s.kick(t(b), .4 + i * .1, { hoch: 50, duck: false })); s.wirbel(t(13), t(15.4), .3); s.anlauf(t(12), t(15.45), 38, .17, 3); for (const b of reihe(14, 15.4, .25)) s.stimme(t(b), t(.2), 62 + (b - 14) * 5, .09, { vokal: "a" }); s.stille(t(15.45), t(16));
    // Der Takt, halbes Tempo: Bass knurrt, jeder Schnitt trifft
    brumm(16, 1.9, 26 + 12, .46); s.becken(t(16), .5, 1.8);
    for (const [von, bis, m] of [[16, 20, 38], [20, 24, 34], [24, 28, 36]]) { for (const b of reihe(von, bis, 1)) { if (b % 4 === 0 || b % 4 === 1.5) s.kick(t(b), .95, { tief: 44 }); if (b % 4 === 2) { s.snare(t(b), .6, { lang: .14 }); s.klatsch(t(b), .5); } } s.kick(t(von + 1.5), .8); s.kick(t(von + 3.5), .7);
      s.reese(t(von), t(bis - von - .1), m - 12, .22, { tempo: 2, fc: 700 }); s.saegen(t(von), t(3.8), [m + 12, m + 19, m + 24, m + 27], .15, { fc: 1700, an: .05, raum: .5 }); for (const o of reihe(0, 4, .25)) s.hut(t(von + o), o % 1 ? .07 : .13, { lang: .02, pan: o % .5 ? .4 : -.3 }); [0, .75, 1.5, 2.25, 3, 3.5].forEach((o, i) => s.zupf(t(von + o), m + 36 + [0, 7, 3, 12, 10, 7][i], .15, { ech: .5 })); }
    for (const b of [17, 19.5, 20, 20.5, 21, 21.5, 23.5, 24, 24.5, 25]) { s.zisch(t(b) - .08, .26, 900, 4600, .2, { gipfel: .35, p0: b % 1 ? .6 : -.6 }); s.tick(t(b), .2, 0, 1700); }
    for (const b of [18, 22]) { s.bums(t(b), .75, 31); s.becken(t(b), .24, .9); } s.wirbel(t(25.5), t(27.95), .5); for (const b of reihe(25.5, 27.75, .25)) s.tick(t(b), .3, (b % .5 ? .5 : -.5), 1300 + (b - 25.5) * 700); s.anlauf(t(25), t(27.95), 50, .15);
    // Schnitt auf nichts, dann sammelt sich alles
    s.bums(t(28), .9, 27); s.klavier(t(28.6), 62, .24, { lang: 2, raum: .7 }); s.klavier(t(28.9), 69, .16, { lang: 2, raum: .7 }); s.klavier(t(30), 74, .22, { lang: 2, raum: .7 }); for (const b of [29, 30, 31, 32]) { s.kick(t(b), .4, { hoch: 40, tief: 40, duck: false }); s.kick(t(b + .3), .24, { hoch: 36, tief: 38, duck: false }); }
    s.saegen(t(30.4), t(3.3), [50, 57, 62, 65], .2, { fc: (k) => 300 + 4600 * k ** 3, an: 1, raum: .7 }); s.anlauf(t(31), t(33.7), 38, .15, 3); s.zisch(t(31.5), t(2.2), 300, 8000, .24, { gipfel: .98 }); s.stille(t(33.72), t(34));
    brumm(34, 4, 38, .42); s.becken(t(34), .5, 2.4); s.saegen(t(34), t(8), [50, 57, 62, 66, 69, 74], .26, { fc: (k) => 3800 - 2900 * k, an: .02, aus: .8, raum: .8, stimmen: 7 }); s.bass(t(34), t(7.5), 26, .3, { fc: 110, art: "sinus" }); [74, 78, 81, 86, 90].forEach((m, i) => s.glocke(t(34.2 + i * .5), m, .17, i * .3 - .6, { lang: 1.6 })); for (const b of [36, 38, 40]) { s.kick(t(b), .5); s.klatsch(t(b + 1), .22); } s.klavier(t(41), 62, .2, { lang: 2.2, raum: .7 }); s.klavier(t(41), 50, .2, { lang: 2.2, raum: .7 });
    s.fertig("trailer", { pumpen: .38, hall: .6, ausklang: 1.6, druck: 1.4 });
  },
};
const name = process.argv[2]; if (RUHIG[name]) ruhig(name, RUHIG[name]); else if (STUECKE[name]) STUECKE[name](); else throw new Error(`Unbekannt: ${name}`);
