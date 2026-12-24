/*
 * Musik für das Anzeigen Format (format.js): 120 Schläge, 50 Schläge lang, vier
 * Fassungen mit eigenen Akkorden und eigenem Klang, dieselben Einsätze wie im Bild.
 *   node tools/spot/stuecke3.mjs werbeeins
 */
import { studio } from "./klang.mjs";
const reihe = (a, b, s) => { const r = []; for (let i = a; i < b - 1e-6; i += s) r.push(i); return r; };
const FASSUNG = {
  werbeeins: { saat: 131, ak: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]], ba: [33, 29, 36, 31], lead: "zupf", mel: [[0, 76], [.75, 79], [1.5, 76], [2.5, 72], [3, 74]], meld: 6, takt: "gerade" },
  werbezwei: { saat: 137, ak: [[50, 57, 60, 65], [46, 53, 58, 62], [53, 57, 60, 65], [48, 55, 58, 64]], ba: [38, 34, 29, 36], lead: "glocke", mel: [[0, 77], [1, 74], [1.75, 77], [2.5, 81], [3.25, 79]], meld: 9, takt: "gebrochen" },
  coacheins: { saat: 139, ak: [[52, 59, 64, 67], [48, 55, 60, 64], [55, 59, 62, 67], [50, 57, 62, 66]], ba: [28, 36, 31, 38], lead: "klavier", mel: [[0, 71], [.5, 76], [1.5, 74], [2.25, 71], [3, 79]], meld: 8, takt: "gerade" },
  coachzwei: { saat: 149, ak: [[53, 60, 64, 69], [55, 59, 62, 67], [57, 60, 64, 69], [52, 59, 64, 67]], ba: [29, 31, 33, 28], lead: "klavier", mel: [[0, 72], [1, 76], [1.5, 79], [2.5, 77], [3.25, 76]], meld: 7, takt: "gebrochen" },
};
const name = process.argv[2], f = FASSUNG[name]; if (!f) throw new Error(`Unbekannt: ${name}`);
const s = studio({ bpm: 120, dauer: 25, saat: f.saat }), t = (b) => b * s.B, ak = (b) => Math.floor(((b % 16) + 16) % 16 / 4);
const lead = (b, m, v) => f.lead === "glocke" ? s.glocke(t(b), m, v, (m % 5 - 2) * .2, { lang: .5 }) : f.lead === "zupf" ? s.zupf(t(b), m, v, { pan: (m % 5 - 2) * .2, ech: .35 }) : s.klavier(t(b), m, v, { lang: .6, ech: .2 });
const beat = (von, bis, { voll = 1, mel = true } = {}) => {
  for (const b of reihe(von, bis, 1)) {
    if (f.takt === "gerade" || b % 4 !== 2) s.kick(t(b), .8 * voll); if (f.takt === "gebrochen" && b % 4 === 2) s.kick(t(b + .5), .7 * voll);
    if (b % 2 === 1) s.klatsch(t(b), .4 * voll); s.hut(t(b + .5), .2 * voll, { lang: .045, pan: .2 }); s.hut(t(b + .25), .06, { pan: -.4 }); s.hut(t(b + .75), .08, { pan: .4 });
  }
  for (const b of reihe(von, bis, 4)) { const L = Math.min(4, bis - b), a = f.ak[ak(b)]; for (const [o, n, l] of [[0, 0, .6], [1.5, 0, .3], [2, 12, .3], [2.75, 7, .4], [3.5, 0, .3]]) if (o < L) s.bass(t(b + o), t(l), f.ba[ak(b)] + n, .32 * voll, { fc: 900, q: .6 });
    for (const o of [.5, 1.5, 2.5, 3.5]) if (o < L) s.saegen(t(b + o), t(.3), a, .13 * voll, { fc: 2600, aus: .1, raum: .3 }); if (mel) for (const [o, m] of f.mel) if (o < L) lead(b + o, m, .16); }
};
const schlag = (b, v = .6) => { s.bums(t(b), v, 33); s.becken(t(b), .2 + v * .16, .9); };
// Einstieg, dann das Telefon: jede Mitteilung ein kurzer Doppelton, immer dichter
s.saegen(t(0), t(2.7), f.ak[0], .2, { fc: (k) => 500 + 2600 * k, an: .02, raum: .5 }); s.kick(t(0), .7); s.kick(t(1), .5); s.kick(t(2), .6); lead(0, f.ak[0][3] + 12, .2); lead(.5, f.ak[0][2] + 12, .16); s.zisch(t(1.6), t(1.35), 300, 5200, .22, { gipfel: .95 });
schlag(3, .7); beat(3, 9, { voll: .8, mel: false }); for (let i = 0; i < f.meld; i++) { const b = 3.5 + i / f.meld * 4.9; s.glocke(t(b), 84, .15, .3, { lang: .18 }); s.glocke(t(b) + .075, 91, .13, .3, { lang: .22 }); s.tipp(t(b), .12); }
s.zisch(t(8.1), t(.85), 400, 5600, .26, { gipfel: .92 }); s.stille(t(8.85), t(9));
// Drei Schläge, jeder auf seinem Akkord
[9, 11, 13].forEach((b, i) => { schlag(b, .55 + i * .12); s.saegen(t(b), t(1.5), f.ak[i], .24, { fc: (k) => 4200 - 3000 * k, aus: .3, raum: .5 }); s.bass(t(b), t(1.4), f.ba[i], .34, { fc: 500 }); s.klatsch(t(b + 1), .34); s.hut(t(b + .5), .16, { lang: .05 }); s.hut(t(b + 1.5), .18, { lang: .05 }); s.zisch(t(b) - .12, .24, 900, 4200, .16, { gipfel: .5 }); });
// Tippen, fast ohne Musik
s.saegen(t(15.6), t(5.2), f.ak[0], .1, { fc: 900, an: .3, aus: .3, raum: .7 }); for (const b of reihe(16, 21, 1)) s.kick(t(b), .3, { hoch: 60, duck: false });
for (let i = 0; i < 26; i++) s.tipp(t(16.75 + i / 26 * 2.95) + s.rnd() * .012, .13 + Math.abs(s.rnd()) * .08); s.tick(t(20.2), .3, 0, 1500); s.zisch(t(20.4), t(.7), 700, 3200, .14, { gipfel: .5 });
// Klick, Kacheln, vier Umschläge
s.tick(t(22), .42, 0, 2100); s.tipp(t(22), .4); s.zisch(t(22), t(1.1), 300, 6400, .3, { gipfel: .85 }); schlag(23, .75); beat(23, 28.6); [25.35, 26.1, 26.85, 27.6].forEach((b, i) => { s.tick(t(b), .2, i * .3 - .45, 1200 + i * 260); s.zisch(t(b) - .1, .22, 1200, 3800, .12, { gipfel: .5 }); });
s.zisch(t(27.8), t(1.15), 300, 6200, .28, { gipfel: .97 }); s.stille(t(28.75), t(28.95)); s.bums(t(29), .95, 29); s.becken(t(29), .42, 1.6); s.saegen(t(29), t(2.8), f.ak[1].concat(f.ak[1][0] + 24), .28, { fc: (k) => 5200 - 4200 * k, aus: .4, raum: .7 }); s.bass(t(29), t(2.6), f.ba[1], .36, { fc: 300 }); lead(30, f.ak[1][3] + 12, .2); lead(30.5, f.ak[1][2] + 12, .16);
beat(32, 38.6); s.zisch(t(34.9), t(2.4), 260, 2400, .12, { gipfel: .95 }); for (const b of reihe(35, 37.4, .25)) s.tick(t(b), .07, 0, 900 + (b - 35) * 500);
s.zisch(t(37.9), t(.95), 4600, 260, .24, { gipfel: .2 }); s.stille(t(38.7), t(39)); s.bums(t(39), .85, 28); s.saegen(t(39), t(3.7), f.ak[2], .24, { fc: (k) => 500 + 3600 * k * k, an: .02, raum: .7 }); s.bass(t(39), t(3.4), f.ba[2], .32, { fc: 160, art: "sinus" }); lead(39.5, f.ak[2][3] + 12, .18); lead(40.5, f.ak[2][2] + 12, .16); s.wirbel(t(41.5), t(42.7), .24);
s.stille(t(42.75), t(43)); schlag(43, .95); beat(43, 47.9, { voll: .9 }); s.bums(t(48), .5, 29); s.saegen(t(48), t(1.6), f.ak[0], .24, { fc: 1500, aus: .6, raum: .8 }); s.glocke(t(48), f.ak[0][3] + 24, .16); s.bass(t(48), t(1.4), f.ba[0], .26, { fc: 90, art: "sinus" });
s.fertig(name, { pumpen: .42, ausklang: .9 });
