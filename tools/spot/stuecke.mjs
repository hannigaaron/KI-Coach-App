/*
 * Die Stücke zu den Filmen, je Film ein eigener Stil. Zeiten in Schlägen, genau
 * wie in den Filmdateien. Aufruf: node tools/spot/stuecke.mjs zeit
 */
import { studio } from "./klang.mjs";
const reihe = (a, b, s) => { const r = []; for (let i = a; i < b - 1e-6; i += s) r.push(i); return r; };

const STUECKE = {
  /* House, 126: Druck, Stille, dann fällt alles auf den Schlag */
  zeit() {
    const s = studio({ bpm: 126, dauer: 90 * 60 / 126 }), B = s.B, t = (b) => b * B;
    const AK = [[53, 60, 63, 67, 68], [49, 60, 63, 65, 68], [56, 60, 63, 67, 70], [51, 58, 62, 65, 70]], BA = [29, 25, 32, 27];
    const ak = (b) => Math.floor(((b % 16) + 16) % 16 / 4);
    // 0 bis 12: es füllt sich
    for (const b of reihe(0, 12, 1)) { s.kick(t(b), .4 + b * .02, { hoch: 60, lang: .09 }); s.tick(t(b + .5), .16, b % 2 ? .4 : -.4); }
    for (const b of reihe(0, 12, .5)) { const k = b / 12; for (const [j, m] of AK[ak(b)].slice(1).entries()) if ((b * 2 + j) % 3 !== 2) s.zupf(t(b), m, .1 + .07 * k, { pan: j * .4 - .6, lang: .05 + .09 * k, fc: 500 + 4200 * k * k }); s.tipp(t(b), .08 + .1 * k, Math.sin(b * 5) * .7); }
    s.bass(t(0), t(4), 29, .2, { fc: 80 }); s.bass(t(4), t(4), 25, .22, { fc: 140 }); s.bass(t(8), t(4), 24, .25, { fc: 300 });
    s.wirbel(t(8), t(12.9), .34); s.anlauf(t(6), t(12.95), 53, .1);
    s.stille(t(12.95), t(13)); s.bums(t(13), .85, 31); s.becken(t(13), .24, 1);
    s.klavier(t(13), 53, .3); s.klavier(t(13), 60, .22); s.klavier(t(13), 68, .24); s.zisch(t(14.2), t(1.5), 300, 9000, .3, { gipfel: .98 }); s.stille(t(15.7), t(16));
    // 16 bis 56 und 80 bis 88: der Beat
    const beat = (von, bis, { haken = true, dicht = 1 } = {}) => {
      for (const b of reihe(von, bis, 1)) { s.kick(t(b), .82); if (b % 2 === 1) s.klatsch(t(b), .5); s.hut(t(b + .5), .3, { lang: .06, pan: .12 }); }
      for (const b of reihe(von, bis, .25)) s.hut(t(b + (b * 4 % 2 ? .02 : 0)), [.05, .1, .04, .12][(b * 4) % 4], { pan: b * 4 % 2 ? .45 : -.4, lang: .014 });
      for (const b of reihe(von, bis, 4)) { const a = AK[ak(b)], n = BA[ak(b)];
        for (const [o, l] of [[.5, .3], [.75, .2], [1.5, .4], [2.5, .3], [2.75, .2], [3.5, .4]]) s.bass(t(b + o), t(l), n + (o === 2.75 ? 12 : 0), .34, { fc: 900 });
        for (const [o, l] of [[0, .7], [1.5, .55], [2.5, 1.3]]) s.saegen(t(b + o), t(l), a.map((m) => m + (m < 56 ? 12 : 0)).concat(a[4] + 12), .34 * dicht, { fc: (k) => 1500 + 3600 * (1 - k), stimmen: 5, raum: .25, aus: .09 });
        if (haken) for (const [o, l, m, vk] of [[0, .4, 72, "a"], [.75, .4, 75, "e"], [1.5, .8, 72, "a"], [2.75, .3, 70, "o"], [3.25, .5, [68, 68, 72, 74][ak(b)], "a"]]) s.stimme(t(b + o), t(l), m, .3, { vokal: vk, von: m - 1 });
      }
    };
    s.bums(t(16), .8, 31); s.becken(t(16), .5, 1.8); beat(16, 24, { haken: false }); 
    for (const b of reihe(24, 56, 8)) { s.becken(t(b), .3, 1); s.zisch(t(b - .5), t(1.1), 400, 4200, .24, { gipfel: .5 }); }
    beat(24, 40, { dicht: .7 }); beat(40, 56, { dicht: .9 });
    for (const b of reihe(40, 56, .5)) s.zupf(t(b), AK[ak(b)][1 + (b * 2) % 4] + 12, .13, { pan: Math.sin(b * 3) * .7, lang: .1, ech: .5 });
    for (const b of [23.5, 39.5, 55.5]) for (const o of [0, .125, .25, .375]) s.snare(t(b + o), .16 + o * .5, { ton: 240 });
    // Was im Bild passiert
    for (const b of [25.5, 26.25, 27]) { s.glocke(t(b), 84 + (b - 25.5) * 4, .16, (b - 26) * .5); s.tipp(t(b), .2); }
    for (const b of [48, 49, 50, 51]) s.glocke(t(b), [80, 84, 87, 92][b - 48], .1, .3);
    // 56 bis 72: Luft
    s.bums(t(56), .5, 29);
    for (const b of reihe(56, 80, 4)) { const a = AK[ak(b)]; s.saegen(t(b), t(4), a.concat(a[2] + 12), .26, { fc: b < 72 ? 750 + (b - 56) * 40 : (k) => 1300 + (b - 72 + k * 4) * 480, an: .25, aus: .5, raum: .6 }); a.forEach((m, j) => s.klavier(t(b + j * .06), m, .17)); s.klavier(t(b + 2), a[3] + 12, .14, { ech: .3 }); s.klavier(t(b + 2.75), a[4] + 12, .12, { ech: .3 }); s.bass(t(b), t(3.9), BA[ak(b)], .2, { fc: 60, art: "sinus" }); }
    [0, 2, 4, 6, 8].forEach((o, i) => { s.glocke(t(56 + o), [72, 75, 79, 80, 84][i], .26, i * .3 - .6); s.kick(t(56 + o), .35, { hoch: 40, duck: false }); });
    for (const b of reihe(66, 72, .5)) s.hut(t(b), .06, { pan: b % 1 ? .4 : -.4 });
    for (const b of reihe(72, 79.4, 1)) s.kick(t(b), .55); s.wirbel(t(74), t(79.6), .4); s.anlauf(t(72), t(79.7), 53, .13);
    for (const [o, m] of [[0, 72], [1.5, 75], [3, 79], [4, 72], [5.5, 77], [6.5, 80]]) s.stimme(t(72 + o), t(.6), m, .2, { vokal: "o", von: m - 2 });
    s.stille(t(79.7), t(80));
    // 80: die Marke
    s.bums(t(80), .95, 31); s.becken(t(80), .5, 2); beat(80, 88);
    s.bums(t(88), .6, 29); s.saegen(t(88), t(1.4), AK[0], .3, { fc: 1400, aus: .6, raum: .7 }); s.glocke(t(88), 84, .2);
    s.fertig("zeit", { pumpen: .62, ausklang: 1 });
  },

  /* Hip-Hop mit halbem Takt, 100: erst schlurfend, dann mit Haltung */
  montag() {
    const s = studio({ bpm: 100, dauer: 62 * .6, saat: 23 }), B = s.B, t = (b) => b * B;
    const AK = [[50, 57, 60, 64, 65], [46, 58, 62, 65, 69], [53, 57, 60, 64, 67], [48, 58, 60, 64, 67]], BA = [26, 22, 29, 24], ak = (b) => Math.floor((b % 16) / 4);
    // Blätter fallen: 0, 2.5, 4.5, 6, 7 – die Musik leiert
    for (const b of reihe(0, 8, .5)) { const a = AK[ak(b)]; s.klavier(t(b + (b % 1 ? .06 : 0)), a[[0, 2, 3, 1, 4, 2, 3, 1][(b * 2) % 8]] + (b % 2 ? 12 : 0), .2, { lang: .5 }); }
    for (const b of reihe(0, 8, 1)) s.tick(t(b), .1, b % 2 ? .3 : -.3, b % 2 ? 1900 : 2400);
    for (const b of [2.5, 4.5, 6, 7, 7.9]) { s.riss(t(b) - .06, .55, .2); s.kick(t(b), .45, { hoch: 50, duck: false }); }
    s.klang(0, t(16), () => s.rnd() * (Math.abs(s.rnd()) > .9996 ? 1 : .012), { v: .16, raum: 0 });
    s.saegen(t(8), t(4), AK[2], .2, { fc: 480, an: .3, aus: .4, raum: .6 }); s.klavier(t(8), 69, .24, { ech: .4 }); s.klavier(t(9), 72, .2, { ech: .4 });
    s.saegen(t(12), t(3.4), AK[3], .26, { fc: (k) => 500 + 5200 * k * k, an: .2, raum: .5 }); s.wirbel(t(13), t(15.4), .3); s.anlauf(t(12), t(15.45), 48, .12); s.stille(t(15.45), t(16));
    const HAKEN = [[0, 74], [.75, 77], [1.5, 81], [2.5, 79], [3, 77], [3.5, 74]], HAKEN2 = [[0, 74], [.75, 72], [1.5, 77], [2.25, 76], [3, 72], [3.5, 69]];
    const beat = (von, bis, { haken = 1, voll = 1 } = {}) => {
      for (const b of reihe(von, bis, 4)) { const n = BA[ak(b)], a = AK[ak(b)];
        for (const o of [0, 1.75, 2.5]) if (o !== 1.75 || voll > .8) s.kick(t(b + o), .85, { tief: 43, lang: .13 });
        s.acht(t(b), t(1.6), n, .52, n + 12 * 0); s.acht(t(b + 1.75), t(.65), n + (ak(b) % 2 ? 7 : 0), .46); s.acht(t(b + 2.5), t(1.4), n + (ak(b) === 3 ? 5 : 0), .5, n);
        s.klatsch(t(b + 2) - .004, .5); s.snare(t(b + 2), .62, { ton: 172, lang: .12 });
        for (const o of reihe(0, 4, .25)) s.hut(t(b + o), [.17, .06, .12, .07][(o * 4) % 4], { pan: o % 1 ? .25 : -.1, lang: .018 });
        const r = ak(b) % 2 ? 3.5 : 1.5; for (let i = 0; i < 6; i++) s.hut(t(b + r + i / 12), .07 + i * .02, { pan: -.5 + i * .2, lang: .012 }); s.hut(t(b + 3), .16, { lang: .12, pan: .2 });
        s.saegen(t(b), t(3.8), a, .2 * voll, { fc: 1500, an: .02, raum: .4, stimmen: 5 }); a.slice(1).forEach((m) => s.klavier(t(b), m, .12));
        if (haken) for (const [o, m] of (ak(b) % 2 ? HAKEN2 : HAKEN)) { s.zupf(t(b + o), m, .24, { lang: .15, ech: .45, pan: -.1 }); s.glocke(t(b + o), m + 12, .08, .25, { lang: .3 }); if (haken > 1) s.stimme(t(b + o), t(.42), m, .2, { vokal: o % 1 ? "e" : "a", von: m - 2 }); }
      }
    };
    s.bums(t(16), .9, 30); s.becken(t(16), .45, 1.6); beat(16, 20, { haken: 0 }); beat(20, 32); beat(32, 44, { haken: 2 });
    for (const b of [20, 26, 32, 38]) { s.zisch(t(b - .5), t(1), 350, 3600, .26, { gipfel: .52 }); s.becken(t(b), .2, .7); s.tick(t(b), .2, 0, 1500); s.tick(t(b + .25), .14, 0, 2000); }
    for (let i = 0; i < 24; i++) s.klang(t(27.6) + i * .055, .05, (x) => Math.sin(6.283 * (1050 + i * 28) * x) * Math.exp(-x * 120), { v: .07, raum: .3 }); s.glocke(t(30), 86, .18);
    s.zisch(t(33), t(.6), 500, 4200, .3, { gipfel: .85 }); s.bums(t(33.5), .45, 36); s.glocke(t(33.5), 81, .2, .3); s.glocke(t(33.75), 86, .18, .3);
    // 44 bis 52: dreissig Tage, Punkt für Punkt
    for (const b of [44, 48]) { s.saegen(t(b), t(b === 44 ? 4 : 3.4), AK[b === 44 ? 1 : 3], .26, { fc: (k) => (b === 44 ? 700 : 1700) + k * (b === 44 ? 1000 : 4000), an: .1, aus: .3, raum: .55 }); AK[b === 44 ? 1 : 3].forEach((m) => s.klavier(t(b), m, .2)); }
    for (let i = 0; i < 30; i++) { const k = i / 29, b = 44.5 + 6 * (1 - (1 - k) ** 1.35); s.zupf(t(b), [62, 65, 69, 72, 74, 77][i % 6] + 12 * Math.floor(i / 12), .12 + .08 * k, { lang: .07 + .05 * k, pan: Math.sin(i) * .6 }); }
    s.wirbel(t(48.5), t(51.5), .36); s.anlauf(t(48), t(51.55), 50, .13); s.stille(t(51.55), t(52));
    s.bums(t(52), 1, 30); s.becken(t(52), .5, 2); beat(52, 60, { haken: 2 }); s.bums(t(60), .6, 27); s.saegen(t(60), t(1), AK[0], .26, { fc: 1200, aus: .5, raum: .7 }); s.glocke(t(60), 86, .18);
    s.fertig("montag", { pumpen: .4, ausklang: .9, echoZeit: .75 });
  },

  /* Drum and Bass, 174: schnell, dicht, kurz */
  apps() {
    const s = studio({ bpm: 174, dauer: 134 * 60 / 174, saat: 37, hallSek: 2 }), B = s.B, t = (b) => b * B;
    const AK = [[52, 59, 62, 66, 67], [48, 59, 62, 64, 67], [55, 59, 62, 66, 69], [50, 57, 61, 64, 69]], BA = [28, 24, 31, 26], ak = (b) => Math.floor(((b - 16) % 32 + 32) % 32 / 8);
    [0, 2, 4, 6, 8].forEach((b, i) => { s.kick(t(b), .75, { duck: false }); s.snare(t(b + 1), .22 + i * .05, { ton: 230 }); s.saegen(t(b), t(.8), [52, 59, 64, 67].map((m) => m + [0, 1, 3, 5, 7][i]), .3, { fc: 1600 + i * 600, aus: .06, raum: .3 }); s.zupf(t(b), 76 + [0, 1, 3, 5, 7][i], .22, { pan: i * .3 - .6 }); s.zisch(t(b) - .12, .22, 700, 3800, .2, { gipfel: .6 }); });
    s.reese(t(0), t(10), 28, .13, { tempo: .5, fc: 260 }); for (const b of reihe(0, 14.5, .5)) s.hut(t(b), .07 + b * .006, { pan: b % 1 ? .4 : -.3 });
    s.wirbel(t(10), t(15), .42); s.anlauf(t(8), t(15.1), 52, .14); s.stille(t(15.1), t(16));
    const beat = (von, bis, { ton = 1, haken = true } = {}) => {
      for (const b of reihe(von, bis, 4)) { const z = (b / 4) % 2;
        for (const o of z ? [0, 1.5, 2.5] : [0, 2.5]) s.kick(t(b + o), .85, { tief: 50, lang: .1 });
        for (const o of [1, 3]) { s.snare(t(b + o), .78, { ton: 200, lang: .1 }); s.klatsch(t(b + o), .2); }
        for (const o of [1.75, 2.25, 3.75]) s.snare(t(b + o), .13, { ton: 230, lang: .04 });
        for (const o of reihe(0, 4, .5)) s.hut(t(b + o), o % 1 ? .2 : .12, { lang: o % 1 ? .035 : .02, pan: o % 1 ? .3 : -.25 }); for (const o of reihe(.25, 4, .5)) s.hut(t(b + o), .05, { pan: -.4, lang: .012 });
        const n = BA[ak(b)]; for (const [o, l, h] of [[0, .9, 0], [1.25, .6, 0], [2, .45, 12], [2.5, 1.3, 0]]) s.reese(t(b + o), t(l), n + h * (z ? 1 : 0), .25, { tempo: 2, fc: 620 });
        s.saegen(t(b), t(3.9), AK[ak(b)].map((m) => m + 12), .2 * ton, { fc: 2600, an: .02, raum: .45, aus: .1 });
        if (haken) for (const [o, l, m] of z ? [[0, .9, 78], [1, .4, 76], [1.5, 1, 74], [3, .7, 71]] : [[0, 1.4, 74], [1.5, .9, 76], [2.5, 1.3, 71]]) { s.stimme(t(b + o), t(l), m, .27, { vokal: o ? "e" : "a", von: m - 2 }); s.zupf(t(b + o), m + 12, .1, { ech: .5 }); }
      }
    };
    s.bums(t(16), .9, 31); s.becken(t(16), .5, 1.5); beat(16, 24, { haken: false }); beat(24, 44);
    for (const b of [24, 28, 32, 36, 40]) { s.zisch(t(b) - .16, .32, 500, 4600, .28, { gipfel: .55 }); s.becken(t(b), .16, .5); }
    s.bums(t(44), .6, 30); for (const b of [44, 48]) { const a = AK[b === 44 ? 0 : 3]; s.saegen(t(b), t(4), a.map((m) => m + 12), .3, { fc: (k) => 900 + k * 1500 + (b - 44) * 500, an: .05, raum: .6 }); a.forEach((m) => s.klavier(t(b), m, .2)); }
    // Vier Paare: vier Schläge Frage mit Luft, dann fällt der Beat mit der Antwort
    [52, 64, 76, 88].forEach((b, i) => {
      const a = AK[[1, 3, 0, 2][i]];
      s.saegen(t(b), t(3.7), a.map((m) => m + 12), .24, { fc: (k) => 500 + 3800 * k * k, an: .04, raum: .55 }); a.slice(1).forEach((m) => s.klavier(t(b), m, .18)); s.klavier(t(b + 1.5), a[4] + 12, .14, { ech: .4 });
      for (const o of reihe(0, 3.5, .5)) s.hut(t(b + o), .08 + o * .02, { pan: o % 1 ? .4 : -.3 }); s.tick(t(b), .16, 0, 1700);
      s.wirbel(t(b + 2), t(b + 3.7), .3); s.stille(t(b + 3.75), t(b + 4));
      s.bums(t(b + 4), .7, 31); s.becken(t(b + 4), .34, 1); beat(b + 4, b + 12, { haken: i % 2 === 1, ton: .9 }); s.zisch(t(b + 4) - .14, .4, 500, 4600, .28, { gipfel: .4 });
      [76, 79, 83].forEach((m, k) => s.glocke(t(b + 4 + k * .5), m, .13, k * .3 - .3, { lang: .4 }));
    });
    s.glocke(t(93), 88, .2, -.3); s.glocke(t(93.5), 91, .16, -.3);
    // 100 bis 116: alles öffnet sich, dann die Marke
    s.bums(t(100), .6, 30); for (const [b, k] of [[100, 1], [106, 0], [110, 3]]) { const a = AK[k]; s.saegen(t(b), t(b === 100 ? 6 : b === 106 ? 4 : 5.3), a.map((m) => m + 12), .32, { fc: (x) => 900 + (b - 100) * 260 + x * 1500, an: .05, raum: .6 }); a.forEach((m) => s.klavier(t(b), m, .22)); s.klavier(t(b + 2), a[3] + 12, .16, { ech: .4 }); }
    s.bums(t(106), .6, 32); s.becken(t(106), .24, 1.2); for (const [o, l, m] of [[0, 1.4, 74], [1.5, .9, 76], [2.5, 2.5, 78], [6, 1.4, 79], [7.5, .9, 78], [8.5, 2.5, 74]]) s.stimme(t(100 + o), t(l), m, .2, { vokal: "o", von: m - 2 });
    s.wirbel(t(109), t(115.3), .42); s.anlauf(t(107), t(115.35), 52, .13); s.stille(t(115.35), t(116));
    s.bums(t(116), 1, 31); s.becken(t(116), .5, 1.8); beat(116, 132); s.bums(t(132), .55, 28); s.saegen(t(132), t(1), AK[0], .24, { fc: 1500, aus: .4, raum: .7 });
    s.fertig("apps", { pumpen: .35, ausklang: .75, echoZeit: 1.5 });
  },

  /* Ruhig, 84: Klavier allein, dann öffnet es sich */
  balance() {
    const s = studio({ bpm: 84, dauer: 42 * 60 / 84, saat: 53, hallSek: 3.6 }), B = s.B, t = (b) => b * B;
    const AK = [[44, 56, 60, 63, 67], [51, 55, 58, 62, 67], [46, 58, 62, 65, 69], [48, 55, 60, 63, 70]], BA = [32, 27, 34, 36], ak = (b) => Math.floor((b % 16) / 4);
    const LAUF = [0, 2, 3, 4, 2, 3, 4, 3];
    const klavier = (von, bis, v, dichte = .5) => { for (const b of reihe(von, bis, dichte)) { const a = AK[ak(b)], i = (b / .5) % 8; s.klavier(t(b) + (s.rnd() + 1) * .006, a[LAUF[Math.floor(i)]] + (i > 3 && i % 2 === 0 ? 12 : 0), v * (b % 4 === 0 ? 1.25 : b % 1 ? .72 : .95), { lang: 1.3, ech: .15, raum: .5 }); } };
    const MEL = [[0, 75], [1.5, 74], [2, 72], [4, 70], [5.5, 67], [6, 70], [8, 74], [9.5, 72], [10, 70], [12, 72], [13, 75], [14, 79]];
    s.klavier(t(0), 44, .3, { lang: 1.6 }); s.klavier(t(0), 63, .26, { lang: 1.5 }); s.klavier(t(1.5), 67, .2, { ech: .3 }); s.klavier(t(2.5), 72, .2, { ech: .3 });
    klavier(4, 13, .17); s.saegen(t(0), t(8), [44, 56, 63], .1, { fc: 330, an: 1.5, aus: 1, raum: .7 }); s.saegen(t(8), t(5), [46, 58, 65], .11, { fc: 380, an: .8, aus: 1, raum: .7 });
    // Ein Bereich nach dem anderen geht aus
    [[5, 70], [7, 67], [9, 63], [11, 58]].forEach(([b, m]) => { s.glocke(t(b), m, .2, 0, { lang: 1.2 }); s.zisch(t(b), 1.1, 2600, 260, .09, { gipfel: .1 }); s.bums(t(b), .22, 30); });
    s.klavier(t(13), 48, .24, { lang: 1.6 }); s.klavier(t(13), 60, .2); s.klavier(t(14), 63, .16, { ech: .5 }); s.zisch(t(13), t(3), 250, 5200, .16, { gipfel: .97 });
    // 16: daevo
    s.bums(t(16), .7, 30); s.becken(t(16), .2, 1.8);
    for (const b of reihe(16, 40, 4)) { const a = AK[ak(b)], v = b < 28 ? .17 : .27, f = b < 28 ? 900 + (b - 16) * 50 : 2300; s.saegen(t(b), t(4), a.concat(b >= 28 ? [a[3] + 12] : []), v, { fc: f, an: .18, aus: .5, raum: .6, stimmen: 7 }); s.bass(t(b), t(3.8), BA[ak(b)], b < 28 ? .2 : .27, { fc: 120, art: "sinus" }); }
    klavier(16, 28, .17); klavier(28, 40, .2);
    for (const b of reihe(18, 34, 1)) { const stark = b >= 28; s.kick(t(b), stark ? .6 : .34, { hoch: stark ? 130 : 60, lang: .15 }); if (b % 2 === 1 && b >= 22) s.klatsch(t(b), stark ? .3 : .14); }
    for (const b of reihe(22, 34, .5)) s.hut(t(b), b < 28 ? .05 : .1, { pan: b % 1 ? .4 : -.3, lang: b % 1 ? .04 : .018 });
    for (const [o, m] of MEL) { if (o < 12) { s.glocke(t(16 + o), m + 12, .1, .2, { lang: .7 }); } if (o < 6) { s.stimme(t(28 + o), t(o % 2 ? .5 : 1.4), m, .22, { vokal: "o", von: m - 1, raum: .6 }); s.klavier(t(28 + o), m + 12, .2, { ech: .3 }); } }
    s.wirbel(t(26.5), t(27.9), .16); s.anlauf(t(25), t(28), 56, .07); s.bums(t(28), .7, 32); s.becken(t(28), .32, 1.8);
    s.zisch(t(23.3), t(.8), 500, 3600, .2, { gipfel: .8 }); s.glocke(t(24), 79, .2, .3); s.glocke(t(24.25), 82, .16, .3);
    [28, 28.5, 29, 29.5, 30].forEach((b, i) => s.glocke(t(b), [75, 79, 82, 87, 91][i], .14, i * .3 - .6));
    s.anlauf(t(32), t(34), 56, .08); s.bums(t(34), .85, 32); s.becken(t(34), .4, 2.4); [68, 75, 79, 84].forEach((m, i) => s.glocke(t(34 + i * .25), m, .2, i * .3 - .45, { lang: 1.4 }));
    s.klavier(t(38), 80, .2, { ech: .3 }); s.klavier(t(39), 87, .16, { ech: .3 }); s.klavier(t(40), 44, .24); s.klavier(t(40), 75, .18);
    s.fertig("balance", { pumpen: .28, hall: .62, ausklang: 2, druck: 1.35 });
  },
};
for (const n of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(STUECKE)) STUECKE[n]();
