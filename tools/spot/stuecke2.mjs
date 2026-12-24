/*
 * Die Stücke zur zweiten Runde, je Film ein eigener Stil. Zeiten in Schlägen,
 * genau wie in den Filmdateien. Aufruf: node tools/spot/stuecke2.mjs hunger
 */
import { studio } from "./klang.mjs";
const reihe = (a, b, s) => { const r = []; for (let i = a; i < b - 1e-6; i += s) r.push(i); return r; };
/** Anlauf bis kurz vor `ziel`, dann Stille, dann der Treffer. */
const treffer = (s, t, ziel, { von = 4, ton = 53, stark = .9, luft = .3 } = {}) => { s.wirbel(t(ziel - von / 2), t(ziel - luft), .34); s.anlauf(t(ziel - von), t(ziel - luft), ton, .12); s.stille(t(ziel - luft), t(ziel)); s.bums(t(ziel), stark, 31); s.becken(t(ziel), .46, 1.8); };
const schlusston = (s, t, b, ak, bass) => { s.bums(t(b), .6, 29); s.saegen(t(b), t(1.4), ak, .28, { fc: 1400, aus: .6, raum: .7 }); s.glocke(t(b), ak[ak.length - 1] + 12, .18); s.bass(t(b), t(1.2), bass, .24, { fc: 90, art: "sinus" }); };

const STUECKE = {
  /* Funk-House, 122: gezupfter Bass, Offbeat-Hut, Klavierakkorde */
  hunger() {
    const s = studio({ bpm: 122, dauer: 48 * 60 / 122, saat: 71 }), t = (b) => b * s.B;
    const AK = [[57, 60, 64, 67, 71], [50, 60, 65, 69, 72], [55, 59, 62, 65, 69], [48, 59, 64, 67, 71]], BA = [33, 26, 31, 24], ak = (b) => Math.floor(b % 16 / 4);
    const LINIE = [[0, 0, .4], [.75, 0, .2], [1, 12, .2], [1.75, 7, .2], [2.25, 10, .2], [2.75, 12, .3], [3.5, 7, .3]];
    const beat = (von, bis, voll = 1) => { for (const b of reihe(von, bis, 1)) { s.kick(t(b), .82); if (b % 2 === 1) s.klatsch(t(b), .46); s.hut(t(b + .5), .28, { lang: .055, pan: .15 }); s.hut(t(b + .25), .07, { pan: -.4 }); s.hut(t(b + .75), .09, { pan: .4 }); }
      for (const b of reihe(von, bis, 4)) { const a = AK[ak(b)]; for (const [o, n, l] of LINIE) s.bass(t(b + o), t(l), BA[ak(b)] + n, .34, { fc: 1500, q: .5 }); for (const o of [.5, 1.25, 2.5, 3.25]) a.slice(1).forEach((m) => s.klavier(t(b + o), m, .13 * voll, { lang: .35 })); s.saegen(t(b), t(3.8), a, .13 * voll, { fc: 1800, an: .05, raum: .4 }); } };
    for (const b of [0, 1, 2, 3]) { AK[0].forEach((m) => s.klavier(t(b), m, .2, { lang: .4 })); s.kick(t(b), .6); s.klatsch(t(b + .5), .16 + b * .05); } s.bass(t(0), t(3.6), 33, .3, { fc: 300 }); s.wirbel(t(4), t(5.7), .3); s.zisch(t(4), t(2), 300, 6000, .22, { gipfel: .95 });
    beat(6, 14, .8); for (const b of [7.45, 9.45, 11.45]) { s.zisch(t(b), t(.7), 3800, 400, .3, { gipfel: .3, p0: -.6, p1: .6 }); s.klang(t(b - .75), .16, (x) => Math.sign(Math.sin(6.283 * 155 * x)) * Math.exp(-x * 10) * .5, { v: .16, raum: .2 }); }
    s.stille(t(13.7), t(14)); s.bums(t(14), .7, 33); [76, 79, 83, 88].forEach((m, i) => s.glocke(t(14 + i * .25), m, .22, i * .3 - .4)); AK[3].forEach((m) => s.klavier(t(14), m, .24)); beat(16, 24, 1);
    s.zisch(t(23.4), t(1.2), 400, 4600, .28, { gipfel: .5 }); s.becken(t(24), .4, 1.4); beat(24, 32, 1.15); for (const [o, l, m] of [[0, .7, 76], [1, .4, 79], [1.5, .9, 81], [2.75, .6, 79], [4, .7, 76], [5, .4, 74], [5.5, 1.4, 72]]) s.stimme(t(24 + o), t(l), m, .26, { vokal: o % 1 ? "e" : "a", von: m - 2 });
    AK[2].forEach((m) => s.klavier(t(32), m, .2)); s.saegen(t(32), t(3.6), AK[2].map((m) => m + 12), .22, { fc: (k) => 600 + 5000 * k * k, raum: .5 }); treffer(s, t, 36, { ton: 55 }); beat(36, 46, 1.1); schlusston(s, t, 46, AK[0], 33);
    s.fertig("hunger", { pumpen: .5, ausklang: .9 });
  },

  /* Trap, 140 im halben Takt: 808, Rollen, Glocke in Moll */
  kater() {
    const s = studio({ bpm: 140, dauer: 60 * 60 / 140, saat: 83 }), t = (b) => b * s.B;
    const BA = [37, 37, 33, 35], AK = [[49, 56, 61, 64], [49, 56, 59, 64], [45, 57, 61, 64], [47, 54, 59, 63]], ak = (b) => Math.floor(b % 32 / 8), MEL = [[0, 73], [1.5, 76], [2, 75], [3, 73], [4, 68], [5.5, 71], [6, 73]];
    const beat = (von, bis, { mel = true } = {}) => { for (const b of reihe(von, bis, 8)) { const n = BA[ak(b)], L = Math.min(8, bis - b);
        for (const o of [0, 1.5, 5, 6.5]) if (o < L) { s.kick(t(b + o), .85, { tief: 44, lang: .13 }); s.acht(t(b + o), t(o === 1.5 ? 2.2 : 1.3), n + (o === 6.5 ? 3 : 0), .5, n); }
        for (const o of [2, 6]) if (o < L) { s.klatsch(t(b + o), .52); s.snare(t(b + o), .5, { ton: 190 }); }
        for (const o of reihe(0, L, .5)) s.hut(t(b + o), o % 1 ? .11 : .17, { pan: .15, lang: .02 }); for (const r of [3, 7]) if (r < L) for (let i = 0; i < 6; i++) s.hut(t(b + r + i / 6), .07 + i * .022, { pan: -.5 + i * .2, lang: .012 });
        s.saegen(t(b), t(L - .2), AK[ak(b)], .13, { fc: 700, an: .05, raum: .5 }); if (mel) for (const [o, m] of MEL) if (o < L) { s.glocke(t(b + o), m, .2, o % 2 ? .3 : -.3, { lang: .5 }); s.zupf(t(b + o), m + 12, .07, { ech: .5 }); } } };
    s.saegen(t(0), t(4), AK[0], .2, { fc: (k) => 300 + 1600 * k, an: .1, raum: .6 }); s.kick(t(0), .7); s.glocke(t(0), 73, .26); s.glocke(t(1.5), 76, .22); s.glocke(t(3), 68, .2);
    for (const b of [4, 7, 10]) { s.bums(t(b), .6, 34); s.snare(t(b), .6, { ton: 170 }); s.becken(t(b), .16, .6); s.acht(t(b), t(2.4), 37 - (b - 4) / 3 * 2, .5); s.zisch(t(b) - .16, .3, 600, 4600, .28, { gipfel: .55 }); for (const o of reihe(0, 3, .5)) s.hut(t(b + o), .14, { pan: o % 1 ? .4 : -.3 }); }
    s.zisch(t(12), t(2), 4000, 200, .2, { gipfel: .2 }); s.saegen(t(13), t(10.6), [37, 49, 56], .14, { fc: 260, an: 1, raum: .8 }); for (const b of reihe(14, 23.5, 1)) s.kick(t(b), .26, { hoch: 40, lang: .1, duck: false });
    [18, 19.5, 21, 22.5].forEach((b, i) => { s.tipp(t(b), .3); s.bums(t(b), .36, 36); s.glocke(t(b), [61, 64, 68, 73][i], .26, i * .3 - .4, { lang: 1 }); });
    s.anlauf(t(20), t(23.7), 49, .13); s.stille(t(23.7), t(24)); s.bums(t(24), .95, 29); s.becken(t(24), .46, 1.6); beat(24, 40); [28, 32, 36].forEach((b, i) => { s.zisch(t(b) - .2, .4, 500, 4200, .28, { gipfel: .5 }); s.becken(t(b), .2, .8); s.glocke(t(b), [76, 80, 85][i], .24); }); [80, 85, 88].forEach((m, i) => s.glocke(t(36 + i * .5), m, .2, i * .3 - .3));
    beat(40, 48, { mel: false }); for (const b of [43.5, 44.5, 45.5]) s.tick(t(b), .2, 0, 1800); s.saegen(t(48), t(3.6), AK[3].map((m) => m + 12), .24, { fc: (k) => 500 + 5200 * k * k, raum: .5 }); treffer(s, t, 52, { ton: 49, stark: 1 }); beat(52, 59); schlusston(s, t, 59, AK[0], 25);
    s.fertig("kater", { pumpen: .4, ausklang: .5 });
  },

  /* Lo-Fi, 80: verstimmtes Klavier, müder Beat, danach klar und warm */
  nacht() {
    const s = studio({ bpm: 80, dauer: 34 * .75, saat: 97, hallSek: 3.2 }), t = (b) => b * s.B;
    const AK = [[53, 60, 64, 67, 72], [52, 59, 62, 67, 71], [50, 57, 60, 65, 69], [55, 59, 62, 65, 69]], BA = [29, 28, 26, 31], ak = (b) => Math.floor(b % 16 / 4);
    const klav = (b, m, v, l = 1) => s.klavier(t(b) + (s.rnd() + 1) * .009, m, v, { lang: l, raum: .5, ech: .15 });
    s.klang(0, t(10), () => s.rnd() * (Math.abs(s.rnd()) > .9994 ? 1 : .014), { v: .18, raum: 0 });
    for (const b of reihe(0, 10, 2)) { const a = AK[ak(b)]; a.forEach((m, j) => klav(b + j * .04, m, .15)); klav(b + 1, a[4] + 12, .1); klav(b + 1.5, a[3] + 12, .09); s.bass(t(b), t(1.7), BA[ak(b)], .26, { fc: 90, art: "sinus" }); }
    for (const b of reihe(0, 10, 1)) { s.kick(t(b + (b % 2 ? .53 : 0)), .5, { hoch: 70, lang: .13 }); if (b % 2) s.snare(t(b) + .02, .34, { ton: 165, lang: .1 }); for (const o of [0, .56]) s.hut(t(b + o), .09, { pan: .2, lang: .02 }); }
    // Der Daumen: jedes neue Video ein Wischen, immer dichter
    for (let i = 1; i <= 22; i++) s.zisch(t(10 * Math.pow(i / 22, 1 / 1.5)) - .1, .2, 1400, 3200, .13, { gipfel: .4, raum: .1 });
    s.anlauf(t(7), t(9.95), 41, .09, 1); s.stille(t(9.97), t(10.1)); s.bums(t(10.1), .6, 28); klav(10.6, 53, .22, 1.6); klav(11.4, 60, .18, 1.6); klav(12.2, 63, .16, 1.6); s.zisch(t(12), t(2), 250, 4200, .14, { gipfel: .96 });
    s.bums(t(14), .5, 31); for (const b of reihe(14, 32, 4)) { const a = AK[ak(b + 2)], v = b < 20 ? .16 : .24; s.saegen(t(b), t(4), a.concat(a[2] + 12), v, { fc: 900 + (b - 14) * 90, an: .3, aus: .6, raum: .7, stimmen: 7 }); s.bass(t(b), t(3.8), BA[ak(b + 2)], .24, { fc: 110, art: "sinus" }); reihe(0, 4, .5).forEach((o, i) => klav(b + o, a[[0, 2, 4, 3, 1, 3, 4, 2][i]] + (i % 4 === 2 ? 12 : 0), .13)); }
    for (const b of reihe(16, 32, 1)) { s.kick(t(b), b % 2 ? .2 : .55, { hoch: 80, lang: .14 }); if (b % 2) s.klatsch(t(b), .24); for (const o of [.5]) s.hut(t(b + o), .1, { pan: .3, lang: .04 }); }
    [72, 76, 79, 84].forEach((m, i) => { s.glocke(t(20.3 + i), m, .24, i * .35 - .5, { lang: 1.2 }); s.zisch(t(20.3 + i), .5, 600, 3000, .08, { gipfel: .7 }); });
    s.anlauf(t(26.2), t(27.9), 53, .07); s.bums(t(28), .8, 31); s.becken(t(28), .34, 2); [65, 72, 76, 79, 84].forEach((m, i) => s.glocke(t(28 + i * .25), m, .18, i * .3 - .6, { lang: 1.3 })); klav(32, 53, .2, 1.6); klav(32, 72, .16, 1.6);
    s.fertig("nacht", { pumpen: .28, hall: .6, ausklang: 1.6, druck: 1.35 });
  },

  /* Phonk, 140: verzerrte Kuhglocke, harte 808, davor Mitteilungstöne */
  meldungen() {
    const s = studio({ bpm: 140, dauer: 54 * 60 / 140, saat: 101 }), t = (b) => b * s.B;
    const glocke = (b, m, v = .2, pan = 0) => { const f = 440 * 2 ** ((m - 69) / 12); s.klang(t(b), .3, (x) => Math.tanh(3 * (Math.sign(Math.sin(6.283 * f * x)) * .5 + Math.sign(Math.sin(6.283 * f * 1.504 * x)) * .5) * Math.exp(-x * 13)), { v, pan, raum: .22, ech: .2 }); };
    // Jede Mitteilung ein Ton, dieselben Zeiten wie im Bild
    for (let i = 0; i < 64; i++) { const b = 14 * Math.pow(i / 63, .42); s.glocke(t(b), [79, 84, 81, 86, 88, 76][i % 6], .13 + .05 * (i < 6), Math.sin(i * 2.3) * .8, { lang: .16, raum: .2, ech: 0 }); s.tipp(t(b), .1, Math.sin(i * 2.3) * .7); }
    for (const b of reihe(0, 14, 1)) s.kick(t(b), .2 + b * .035, { hoch: 60, lang: .1 }); s.reese(t(2), t(11.9), 28, .13, { tempo: 1, fc: 300 }); s.wirbel(t(9), t(13.9), .4); s.anlauf(t(7), t(13.95), 52, .15); s.stille(t(14), t(14.4)); s.klang(t(14.4), t(1.5), (x) => Math.sin(6.283 * 5200 * x) * .5 * Math.exp(-x * 1.4), { v: .05, raum: .5 }); s.stille(t(15.9), t(16));
    const MEL = [[0, 64], [.75, 64], [1.5, 67], [2, 64], [3, 62], [3.5, 59], [4, 64], [4.75, 64], [5.5, 71], [6, 69], [7, 67], [7.5, 62]], BA = [40, 40, 36, 38];
    const beat = (von, bis, hart = 1) => { for (const b of reihe(von, bis, 4)) { const n = BA[Math.floor((b - 16) / 4) % 4]; for (const o of [0, 1.5, 2.5]) { s.kick(t(b + o), .88, { tief: 46, lang: .12 }); s.acht(t(b + o), t(o === 2.5 ? 1.3 : .9), n + (o === 2.5 ? 0 : 0), .54, n); } s.klatsch(t(b + 2), .5); s.snare(t(b + 2), .5, { ton: 180 }); for (const o of reihe(0, 4, .5)) s.hut(t(b + o), o % 1 ? .2 : .13, { lang: o % 1 ? .05 : .02, pan: .2 }); for (const o of reihe(.25, 4, .5)) s.hut(t(b + o), .06, { pan: -.4 }); }
      for (const b of reihe(von, bis, 8)) for (const [o, m] of MEL) if (b + o < bis) glocke(b + o, m + 12, .15 * hart, o % 2 ? .25 : -.2); for (const b of reihe(von, bis, 4)) s.saegen(t(b), t(3.8), [52, 59, 64, 67].map((m) => m + [0, 0, -4, -2][Math.floor((b - 16) / 4) % 4]), .12, { fc: 1300, raum: .4 }); };
    s.bums(t(16), 1, 29); s.becken(t(16), .5, 1.8); s.zisch(t(16), t(1.4), 5200, 300, .4, { gipfel: .08 }); beat(16, 36);
    for (const b of [22, 25, 28]) { s.glocke(t(b), 88, .28, 0, { lang: .5 }); s.glocke(t(b + .25), 93, .24, 0, { lang: .6 }); }
    s.saegen(t(36), t(3.6), [55, 62, 67, 71], .26, { fc: (k) => 500 + 5200 * k * k, raum: .5 }); treffer(s, t, 40, { ton: 52, stark: 1 }); beat(40, 52, 1.1); schlusston(s, t, 52, [52, 59, 64, 67, 71], 28);
    s.fertig("meldungen", { pumpen: .45, ausklang: .8 });
  },

  /* Synthwave, 104: laufender Achtelbass, breite Flächen, Tom-Wirbel */
  tag() {
    const s = studio({ bpm: 104, dauer: 44 * 60 / 104, saat: 113, hallSek: 3 }), t = (b) => b * s.B;
    const AK = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]], BA = [33, 29, 24, 31], ak = (b) => Math.floor(b % 16 / 4);
    const tom = (b, m, v) => { let ph = 0; s.klang(t(b), .5, (x) => { ph += 6.283 * (440 * 2 ** ((m - 69) / 12) * (1 + 1.2 * Math.exp(-x * 26))) / 48000; return Math.tanh(1.8 * Math.sin(ph)) * Math.exp(-x * 7); }, { v, raum: .35, bus: "schlag" }); };
    const bassen = (von, bis, v) => { for (const b of reihe(von, bis, .5)) s.bass(t(b), t(.42), BA[ak(b)] + (b % 1 ? 12 : 0), v, { fc: 700 }); };
    const flaeche = (von, bis, v, fc) => { for (const b of reihe(von, bis, 4)) s.saegen(t(b), t(Math.min(4, bis - b)), AK[ak(b)].concat(AK[ak(b)][1] + 12), v, { fc, an: .05, aus: .3, raum: .55, stimmen: 7 }); };
    const beat = (von, bis) => { for (const b of reihe(von, bis, 1)) { s.kick(t(b), .78); if (b % 2) s.snare(t(b), .62, { ton: 185, lang: .16, raum: .5 }); s.hut(t(b + .5), .2, { lang: .05 }); s.hut(t(b), .08); } };
    s.saegen(t(0), t(4), AK[0].concat(76), .24, { fc: (k) => 300 + 2600 * k, an: .05, raum: .7, stimmen: 7 }); s.bums(t(0), .5, 33); s.wirbel(t(2.5), t(3.9), .24);
    bassen(4, 14, .26); beat(4, 14); flaeche(4, 14, .16, 1500);
    [4, 6, 8, 10, 12].forEach((b, i) => { s.zisch(t(b) - .14, .3, 500, 4200, .24, { gipfel: .55 }); s.zupf(t(b), [81, 79, 76, 72, 69][i], .26, { lang: .3, ech: .5 }); s.zupf(t(b + .5), [76, 74, 72, 69, 64][i], .2, { lang: .3, ech: .5 }); });
    s.bums(t(14), .7, 30); s.becken(t(14), .24, 1.6); flaeche(14, 24, .18, 650); for (const b of reihe(14, 23.5, 1)) s.tick(t(b), .16, b % 2 ? .4 : -.4, b % 2 ? 1700 : 2200); for (const [b, m] of [[14, 76], [15.5, 74], [17, 72], [19, 76], [20.5, 79], [22, 81]]) s.klavier(t(b), m, .2, { ech: .45 });
    [55, 52, 48, 45].forEach((m, i) => { tom(22.5 + i * .25, m, .5); tom(22.625 + i * .25, m, .4); }); s.anlauf(t(20), t(23.7), 57, .13); s.stille(t(23.75), t(24)); s.bums(t(24), .95, 31); s.becken(t(24), .5, 1.8);
    bassen(24, 32, .3); beat(24, 32); flaeche(24, 32, .24, 2600); const HK = [[0, 1.4, 76], [1.5, .9, 81], [2.5, 1.3, 79], [4, 1.4, 77], [5.5, .9, 76], [6.5, 1.3, 72]]; for (const [o, l, m] of HK) { s.saegen(t(24 + o), t(l), [m], .16, { fc: 3600, stimmen: 3, raum: .5 }); s.stimme(t(24 + o), t(l), m, .16, { vokal: "a", von: m - 1 }); } [81, 84, 88].forEach((m, i) => s.glocke(t(24 + i), m, .22, i * .4 - .4));
    flaeche(32, 35.6, .26, (k) => 700 + 5200 * k * k); treffer(s, t, 36, { ton: 57, stark: 1 }); bassen(36, 42, .3); beat(36, 42); flaeche(36, 42, .24, 2600); for (const [o, l, m] of HK) if (o < 5.6) s.saegen(t(36 + o), t(l), [m], .17, { fc: 3600, stimmen: 3, raum: .5 }); schlusston(s, t, 42, AK[0].concat(76), 33);
    s.fertig("tag", { pumpen: .5, hall: .55, ausklang: 1 });
  },

  /* Techno, 138: rollender Bass, jeder Schlag ein Wort */
  ausreden() {
    const s = studio({ bpm: 138, dauer: 44 * 60 / 138, saat: 127, hallSek: 2 }), t = (b) => b * s.B;
    const rollen = (von, bis, v = .3) => { for (const b of reihe(von, bis, .25)) if (b % 1) s.bass(t(b), t(.2), 29 + (b % 2 === 1.75 ? 3 : 0), v * (b % 1 === .5 ? 1.1 : .85), { fc: 420, q: .5 }); };
    const beat = (von, bis) => { for (const b of reihe(von, bis, 1)) { s.kick(t(b), .95, { tief: 46, hoch: 220, lang: .16 }); s.hut(t(b + .5), .3, { lang: .07 }); if (b % 2) s.klatsch(t(b), .44); } for (const b of reihe(von, bis, .25)) s.hut(t(b), .06, { pan: b % .5 ? .4 : -.3, lang: .012 }); rollen(von, bis); };
    const stich = (b, a, v = .32) => s.saegen(t(b), t(.35), a, v, { fc: (k) => 5200 - 4200 * k, aus: .08, raum: .4, stimmen: 7 });
    [0, 2, 4, 6, 8].forEach((b, i) => { s.bums(t(b), .75, 32); s.kick(t(b), .8); stich(b, [53, 60, 65].map((m) => m + [0, -2, -4, -5, -7][i]), .34); s.zisch(t(b + 1) - .05, .26, 2400, 6200, .4, { gipfel: .35, p0: -.7, p1: .7 }); s.snare(t(b + 1), .5, { ton: 220 }); for (const o of [.5, 1.5]) s.hut(t(b + o), .2, { lang: .04 }); });
    rollen(0, 10, .22); for (const b of reihe(10, 12, .5)) { s.kick(t(b), .8); s.snare(t(b), .3 + (b - 10) * .1); stich(b, [53, 56, 60], .26); } for (const b of reihe(12, 14.4, .25)) { s.kick(t(b), .6, { duck: false }); s.snare(t(b), .3 + (b - 12) * .14, { ton: 200 + (b - 12) * 60 }); } s.anlauf(t(8), t(14.45), 53, .17); s.stille(t(14.5), t(16));
    s.bums(t(16), 1, 29); s.becken(t(16), .5, 1.5); beat(16, 26); [16, 18, 20, 22, 24].forEach((b, i) => { stich(b, [[65, 68, 72, 77], [63, 67, 70, 75], [61, 65, 68, 73], [63, 67, 70, 75], [65, 72, 77, 80]][i], .4); stich(b + .75, [65, 68, 72], .2); s.stimme(t(b), t(.8), [77, 75, 73, 75, 80][i], .3, { vokal: "a", von: 70 }); s.becken(t(b), .2, .6); });
    s.zisch(t(26.4), t(1.4), 6000, 200, .36, { gipfel: .1 }); s.saegen(t(28), t(3.6), [53, 60, 65, 68], .24, { fc: (k) => 400 + 6000 * k * k, raum: .5 }); treffer(s, t, 32, { ton: 53, stark: 1 }); beat(32, 42); for (const b of reihe(32, 42, 2)) { stich(b, [65, 68, 72, 77], .3); stich(b + .75, [65, 68, 72], .16); stich(b + 1.5, [63, 68, 72], .2); } schlusston(s, t, 42, [53, 60, 65, 68, 72], 29);
    s.fertig("ausreden", { pumpen: .6, ausklang: .7, druck: 1.4 });
  },

  /* Drum and Bass, 172: hell, in Dur, mit Bläserstichen */
  uebungen() {
    const s = studio({ bpm: 172, dauer: 64 * 60 / 172, saat: 131, hallSek: 2 }), t = (b) => b * s.B;
    const AK = [[50, 57, 62, 66, 69], [47, 57, 62, 66, 71], [43, 55, 59, 62, 66], [45, 57, 61, 64, 69]], BA = [26, 23, 31, 33], ak = (b) => Math.floor(b % 32 / 8);
    const STARTS = [0, 2, 4, 6, 8, 9, 10, 11, 12, 13, 14, 15];
    STARTS.forEach((b, i) => { s.kick(t(b), .85); s.snare(t(b + (i < 4 ? 1 : .5)), .4, { ton: 220 }); s.saegen(t(b), t(i < 4 ? .8 : .4), AK[0].slice(1).map((m) => m + [0, 0, 2, 2, 4, 4, 5, 5, 7, 7, 9, 11][i]), .3, { fc: 3400, aus: .06, raum: .3, stimmen: 7 }); s.zisch(t(b) - .1, .2, 800, 4200, .22, { gipfel: .55, p0: i % 2 ? .5 : -.5 }); });
    s.reese(t(0), t(15.4), 26, .14, { tempo: 1, fc: 320 }); for (const b of reihe(0, 15.4, .5)) s.hut(t(b), .09 + b * .008, { pan: b % 1 ? .4 : -.3 }); s.wirbel(t(12), t(15.4), .4); s.anlauf(t(10), t(15.45), 50, .13); s.stille(t(15.5), t(16));
    const beat = (von, bis, { sing = true, ton = 1 } = {}) => { for (const b of reihe(von, bis, 4)) { const z = (b / 4) % 2; for (const o of z ? [0, 1.5, 2.5] : [0, 2.5]) s.kick(t(b + o), .86, { tief: 50, lang: .1 }); for (const o of [1, 3]) { s.snare(t(b + o), .78, { ton: 205 }); s.klatsch(t(b + o), .18); } for (const o of [1.75, 2.25, 3.75]) s.snare(t(b + o), .12, { ton: 230, lang: .04 }); for (const o of reihe(0, 4, .5)) s.hut(t(b + o), o % 1 ? .2 : .12, { lang: o % 1 ? .035 : .02, pan: o % 1 ? .3 : -.25 });
        const n = BA[ak(b)]; for (const [o, l, h] of [[0, 1.2, 0], [1.5, .4, 12], [2, .4, 0], [2.5, 1.3, 7]]) s.bass(t(b + o), t(l), n + h, .32, { fc: 900 }); s.saegen(t(b), t(3.9), AK[ak(b)].map((m) => m + 12), .2 * ton, { fc: 3000, an: .02, raum: .45, stimmen: 7 }); if (sing) for (const [o, l, m] of z ? [[0, .9, 78], [1, .9, 81], [2.5, 1.2, 76]] : [[0, 1.4, 74], [1.5, .9, 76], [2.5, 1.3, 78]]) s.stimme(t(b + o), t(l), m, .26, { vokal: o ? "e" : "a", von: m - 2 }); } };
    s.bums(t(16), 1, 31); s.becken(t(16), .5, 1.6); beat(16, 28); s.zisch(t(27.6), .4, 500, 4600, .28, { gipfel: .5 }); beat(28, 40, { sing: false, ton: .8 }); for (const b of reihe(28, 40, .5)) s.zupf(t(b), AK[ak(b)][1 + (b * 2) % 4] + 24, .1, { pan: Math.sin(b * 3) * .7, lang: .08, ech: .5 });
    beat(40, 48); [40, 41.5, 43].forEach((b, i) => { s.becken(t(b), .16, .5); s.glocke(t(b), 78 + i * 4, .2, i * .4 - .4); }); s.saegen(t(48), t(3.6), AK[3].map((m) => m + 12), .28, { fc: (k) => 700 + 5600 * k * k, raum: .5 }); treffer(s, t, 52, { ton: 50, stark: 1 }); beat(52, 62 - 2); beat(60, 62, { sing: false }); schlusston(s, t, 62, AK[0], 26);
    s.fertig("uebungen", { pumpen: .38, ausklang: .7, echoZeit: 1.5 });
  },

  /* Offen und hell, 96: Klavier, Streicherfläche, sanfter Schlag */
  morgen() {
    const s = studio({ bpm: 96, dauer: 40 * .625, saat: 139, hallSek: 3.6 }), t = (b) => b * s.B;
    const AK = [[50, 57, 61, 66, 69], [55, 59, 62, 66, 71], [47, 57, 62, 66, 69], [57, 61, 64, 69, 73]], BA = [38, 31, 35, 33], ak = (b) => Math.floor(b % 16 / 4), LAUF = [0, 2, 4, 3, 1, 3, 4, 2];
    const kl = (b, m, v, l = 1.2) => s.klavier(t(b) + (s.rnd() + 1) * .006, m, v, { lang: l, raum: .5, ech: .2 });
    s.saegen(t(0), t(7), [38, 50, 57, 62, 69], .2, { fc: (k) => 250 + 1900 * k * k, an: 2, aus: .8, raum: .8, stimmen: 7 }); s.zisch(0, t(6.6), 300, 3000, .1, { gipfel: .9 }); [[1, 62], [2, 66], [3, 69], [4, 73], [5, 74], [5.5, 78]].forEach(([b, m]) => { kl(b, m, .2); s.glocke(t(b), m + 12, .08); });
    for (const b of [7, 9.5]) { s.bums(t(b), .34, 34); kl(b, b === 7 ? 47 : 45, .24, 1.6); kl(b, b === 7 ? 62 : 61, .2); kl(b + 1, b === 7 ? 66 : 64, .16); } s.zisch(t(9.5), t(2.4), 300, 6000, .16, { gipfel: .97 }); s.wirbel(t(10.5), t(11.9), .16);
    const beat = (von, bis, v = 1) => { for (const b of reihe(von, bis, 4)) { const a = AK[ak(b)], L = Math.min(4, bis - b); s.saegen(t(b), t(L), a.concat(a[2] + 12), .2 * v, { fc: 1900, an: .12, aus: .5, raum: .6, stimmen: 7 }); s.bass(t(b), t(L - .1), BA[ak(b)] - 12 * (BA[ak(b)] > 34 ? 1 : 0), .26, { fc: 150, art: "sinus" }); reihe(0, L, .5).forEach((o, i) => kl(b + o, a[LAUF[i]] + 12, .15 * v)); } for (const b of reihe(von, bis, 1)) { s.kick(t(b), .62, { hoch: 120 }); if (b % 2) s.klatsch(t(b), .3); s.hut(t(b + .5), .13, { lang: .045, pan: .2 }); s.hut(t(b + .75), .05, { pan: -.3 }); } };
    s.bums(t(12), .75, 32); s.becken(t(12), .34, 1.8); beat(12, 25); [[0, 78], [1.5, 76], [2.5, 73], [4.5, 74], [6, 78], [7, 81], [8.5, 83], [10, 81], [11.5, 78]].forEach(([o, m]) => s.glocke(t(12 + o), m, .15, Math.sin(o) * .5, { lang: .7 })); for (const b of [16.5, 20.5]) { s.zisch(t(b) - .2, .5, 500, 3600, .18, { gipfel: .5 }); s.tick(t(b), .16, 0, 1500); }
    s.saegen(t(25), t(4.7), AK[3].concat(76), .24, { fc: (k) => 600 + 4600 * k * k, an: .1, raum: .6 }); [69, 73, 76, 81].forEach((m, i) => kl(25.8 + i * .5, m, .2)); treffer(s, t, 30, { von: 3, ton: 50, stark: .85, luft: .15 }); beat(30, 38, 1.15); for (const [o, l, m] of [[0, 1.4, 74], [1.5, .9, 78], [2.5, 1.4, 81], [4, 1.4, 83], [5.5, .9, 81], [6.5, 1.4, 78]]) s.stimme(t(30 + o), t(l), m, .2, { vokal: "o", von: m - 1, raum: .6 }); kl(38, 50, .24, 1.6); kl(38, 78, .2, 1.6); s.saegen(t(38), t(1), AK[0], .18, { fc: 1200, aus: .8, raum: .8 });
    s.fertig("morgen", { pumpen: .32, hall: .6, ausklang: 1.4, druck: 1.35 });
  },

  /* UK Garage, 130: Schlag mit Schwung, Orgelstiche, zerschnittene Stimme */
  sprich() {
    const s = studio({ bpm: 130, dauer: 52 * 60 / 130, saat: 149 }), t = (b) => (Math.floor(b * 2) / 2 + (b * 2 % 1 ? (b * 2 % 1 === .5 ? .29 : (b * 2 % 1) / 2) : 0)) * s.B;
    const AK = [[52, 59, 62, 67, 69], [57, 60, 64, 67, 71], [50, 60, 64, 65, 69], [55, 59, 62, 66, 69]], BA = [28, 33, 26, 31], ak = (b) => Math.floor(((b - 2) % 16 + 16) % 16 / 4);
    const orgel = (b, a, v, l = .25) => a.forEach((m) => { const f = 440 * 2 ** ((m - 69) / 12); s.klang(t(b), l + .1, (x) => (Math.sin(6.283 * f * x) + .6 * Math.sin(12.566 * f * x) + .35 * Math.sin(18.85 * f * x)) * Math.min(1, x / .004) * Math.exp(-x * 5) * .5, { v, raum: .3, ech: .3 }); });
    const beat = (von, bis, { leise = false } = {}) => { for (const b of reihe(von, bis, 4)) { const a = AK[ak(b)], n = BA[ak(b)], v = leise ? .55 : 1; for (const o of [0, 1.75, 2.5]) s.kick(t(b + o), .84 * v, { lang: .12 }); for (const o of [1, 3]) { s.snare(t(b + o), .5 * v, { ton: 215, lang: .07 }); s.klatsch(t(b + o), .36 * v); } for (const o of reihe(0, 4, .25)) s.hut(t(b + o), [.06, .05, .22, .09][(o * 4) % 4] * v, { pan: o % .5 ? -.35 : .2, lang: o % 1 === .5 ? .05 : .015 }); s.snare(t(b + 2.75), .1, { ton: 260, lang: .03 });
        if (!leise) { for (const [o, l, h] of [[0, .6, 0], [.75, .3, 12], [1.75, .5, 0], [2.5, .4, 7], [3.25, .5, 10]]) s.acht(t(b + o), .28 * l * 2, n + h + 12, .4); for (const o of [.5, 1.25, 2.25, 3.5]) orgel(b + o, a.slice(1), .11); for (const [o, m, vk] of [[.5, 74, "a"], [1.25, 76, "o"], [2.5, 79, "a"], [3.25, 74, "e"]]) s.stimme(t(b + o), .16, m, .24, { vokal: vk, von: m - 3 }); } else s.bass(t(b), t(3.6), n, .2, { fc: 110, art: "sinus" }); } };
    orgel(0, AK[0], .2, .5); s.kick(0, .8); orgel(.75, AK[0], .16); s.klatsch(t(1), .4); s.zisch(t(1), t(1), 400, 5000, .22, { gipfel: .95 });
    // Sprechen leise, die Antwort laut
    for (const ab of [2, 13, 24]) { beat(ab, ab + 4, { leise: true }); s.saegen(t(ab), t(4.6), AK[ak(ab)], .12, { fc: (k) => 400 + 2600 * k * k, raum: .5 }); s.wirbel(t(ab + 4), t(ab + 4.9), .24); s.stille(t(ab + 4.85), t(ab + 5)); s.bums(t(ab + 5), .7, 33); s.becken(t(ab + 5), .3, 1); s.glocke(t(ab + 5), 83, .24); s.glocke(t(ab + 5.5), 86, .2, .3);
      for (const b of [ab + 5]) { const L = 6; for (const o of reihe(0, L, 1)) { s.kick(t(b + o), o % 2 ? 0.001 : .84); if (o % 2) { s.klatsch(t(b + o), .4); s.snare(t(b + o), .5, { ton: 215 }); } s.hut(t(b + o + .5), .24, { lang: .05 }); s.hut(t(b + o + .25), .07, { pan: -.4 }); s.hut(t(b + o + .75), .1, { pan: .4 }); const a = AK[Math.floor(o / 4)], n = BA[Math.floor(o / 4)]; s.acht(t(b + o + (o % 2 ? .75 : 0)), .3, n + 12 + (o % 3 === 2 ? 7 : 0), .42); orgel(b + o + .5, a.slice(1), .11); s.stimme(t(b + o + .5), .16, [74, 76, 79, 74, 81, 79][o], .24, { vokal: "aoe"[o % 3], von: 71 }); } } }
    s.saegen(t(35), t(4.6), AK[3].map((m) => m + 12), .24, { fc: (k) => 600 + 5200 * k * k, raum: .5 }); treffer(s, t, 40, { ton: 52, stark: .95 }); beat(40, 48); beat(48, 50, {}); schlusston(s, t, 50.5, AK[0], 28);
    s.fertig("sprich", { pumpen: .42, ausklang: .8 });
  },

  /* Afro House, 112: Trommeln im Dreier gegen Vier, Marimba, warmer Bass */
  alltag() {
    const s = studio({ bpm: 112, dauer: 48 * 60 / 112, saat: 151 }), t = (b) => b * s.B;
    const AK = [[53, 60, 63, 67, 72], [49, 60, 63, 65, 68], [51, 58, 63, 67, 70], [48, 58, 60, 63, 67]], BA = [29, 25, 27, 24], ak = (b) => Math.floor(b % 16 / 4);
    const trommel = (b, m, v, pan) => { let ph = 0; s.klang(t(b), .3, (x) => { ph += 6.283 * 440 * 2 ** ((m - 69) / 12) * (1 + .5 * Math.exp(-x * 60)) / 48000; return (Math.sin(ph) + .25 * s.rnd() * Math.exp(-x * 200)) * Math.exp(-x * 13); }, { v, pan, raum: .25, bus: "schlag" }); };
    const marimba = (b, m, v, pan = 0) => { const f = 440 * 2 ** ((m - 69) / 12); s.klang(t(b), .6, (x) => (Math.sin(6.283 * f * x) + .3 * Math.sin(6.283 * f * 3.93 * x) * Math.exp(-x * 30)) * Math.exp(-x * 9) * Math.min(1, x / .002), { v, pan, raum: .35, ech: .3 }); };
    const MU = [0, .75, 1.5, 2.25, 3, 3.5];
    const beat = (von, bis, voll = 1) => { for (const b of reihe(von, bis, 1)) { s.kick(t(b), .78); s.hut(t(b + .5), .2, { lang: .05, pan: .2 }); if (b % 2) s.klatsch(t(b), .32); } for (const b of reihe(von, bis, 4)) { const L = Math.min(4, bis - b), a = AK[ak(b)]; MU.forEach((o, i) => { if (o >= L) return; trommel(b + o, [57, 62, 57, 64, 60, 62][i], .3, i % 2 ? .5 : -.4); marimba(b + o, a[[2, 4, 3, 4, 2, 3][i]] + 12, .24 * voll, i % 2 ? -.3 : .3); }); reihe(0, L, .25).forEach((o) => s.hut(t(b + o), .04, { pan: -.5, lang: .012 })); for (const [o, l, h] of [[0, 1.2, 0], [1.5, .5, 0], [2.5, .4, 12], [3, .8, 7]]) if (o < L) s.bass(t(b + o), t(l), BA[ak(b)] + h, .32, { fc: 500 }); s.saegen(t(b), t(L - .1), a, .16 * voll, { fc: 1500, an: .1, aus: .4, raum: .55 }); } };
    MU.forEach((o, i) => { trommel(o, 57 + i, .34, i % 2 ? .4 : -.4); marimba(o, [72, 75, 72, 79, 75, 77][i], .24); }); s.saegen(0, t(3.7), AK[0], .16, { fc: (k) => 300 + 2000 * k, an: .3, raum: .6 }); s.stille(t(3.75), t(4)); s.bums(t(4), .9, 31); s.becken(t(4), .3, 1.2); [72, 75, 79, 84].forEach((m, i) => marimba(4 + i * .25, m, .3)); s.wirbel(t(4.8), t(5.9), .22);
    beat(6, 24); [6, 12, 18].forEach((b, i) => { s.zisch(t(b) - .2, .45, 500, 4000, .26, { gipfel: .5 }); s.becken(t(b), .22, .9); [0, .5, 1].forEach((o, j) => { s.glocke(t(b + 1.6 + o), [79, 84, 87][j] - i, .2, j * .4 - .4); s.zisch(t(b + 1.4 + o), .2, 900, 3600, .12, { gipfel: .7 }); }); });
    s.wirbel(t(22.5), t(23.8), .26); s.bums(t(24), .8, 31); s.becken(t(24), .4, 1.6); beat(24, 32, 1.2); for (const [o, l, m] of [[0, .7, 72], [.75, .6, 75], [1.5, 1.2, 79], [3, .8, 77], [4, .7, 75], [4.75, .6, 72], [5.5, 1.6, 70]]) s.stimme(t(24 + o), t(l), m, .26, { vokal: o % 1 ? "e" : "a", von: m - 2 });
    s.saegen(t(32), t(3.6), AK[3].map((m) => m + 12), .22, { fc: (k) => 500 + 5000 * k * k, raum: .5 }); treffer(s, t, 36, { ton: 53, stark: .95 }); beat(36, 46, 1.15); schlusston(s, t, 46, AK[0], 29);
    s.fertig("alltag", { pumpen: .46, ausklang: .9 });
  },
};
for (const n of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(STUECKE)) STUECKE[n]();
