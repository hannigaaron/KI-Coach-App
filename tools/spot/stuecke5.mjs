/*
 * Die Musik der zwanzig epischen Reels, je Film ein eigenes Stück aus
 * drehbuch.js: Tempo, Grundton, Stil. Jeder Schnitt bekommt seinen Treffer.
 *   node tools/spot/stuecke5.mjs epischa
 */
import { readFileSync } from "node:fs";
import { studio } from "./klang.mjs";
const DREHBUCH = new Function(`${readFileSync(new URL("drehbuch.js", import.meta.url), "utf8")};return DREHBUCH`)();
const reihe = (a, b, s) => { const r = []; for (let i = a; i < b - 1e-6; i += s) r.push(i); return r; };
const name = process.argv[2], f = DREHBUCH[name], nr = name.charCodeAt(name.length - 1);
const g = f.grund, s = studio({ bpm: f.bpm, dauer: f.dauer * 60 / f.bpm, saat: 300 + nr * 7, hallSek: f.stil === "weit" ? 4 : 3 }), t = (b) => b * s.B;
const ende = f.marke - 3, moll = [0, 3, 7, 10, 12], folge = [[0, -4, 3, -2], [0, 3, -4, -2], [0, -2, -4, -5], [0, 5, 3, -2]][nr % 4], akkord = (b) => g + folge[Math.floor(b / 4) % 4];
// Erster Teil dünn, ab dem ersten Telefon oder Flug voll: dort fällt der Schlag
const fall = f.szenen.find((x) => /tel|flug|wand/.test(x[0])).ab;
const treffer = f.szenen.map((x) => x.ab).filter((b) => b > 0);

/* ---------- Auftakt ---------- */
s.saegen(0, t(fall), [g, g + 7, g + 12], .15, { fc: (k) => 180 + 1900 * k ** 2.6, an: 1, aus: .1, raum: .7 }); s.bums(0, .7, 30);
for (const b of reihe(0, fall, 1)) { s.kick(t(b), .5 + .25 * (b / fall), { hoch: 60, tief: 42, lang: .16, duck: false }); if (f.stil !== "weit") s.tick(t(b + .5), .12, b % 2 ? .5 : -.5, 1900); }
for (const x of f.szenen.filter((x) => x[0] === "wort" && x.ab < fall)) for (const b of reihe(x.ab, x.ab + x[1], x[2].je ?? 1)) { s.bums(t(b), .5, 38); s.klatsch(t(b), .22); s.zisch(t(b) - .06, .18, 1200, 5200, .16, { gipfel: .35, p0: b % 2 ? .6 : -.6 }); }
s.wirbel(t(Math.max(0, fall - 2)), t(fall - .05), .4); s.anlauf(t(Math.max(0, fall - 3)), t(fall - .05), g, .15, 3); s.zisch(t(Math.max(0, fall - 2.5)), t(Math.min(2.4, fall)), 300, 8000, .22, { gipfel: .97 }); s.stille(t(fall - .12), t(fall));

/* ---------- Voll ---------- */
s.bums(t(fall), 1, 28); s.becken(t(fall), .5, 1.8);
for (const b of reihe(fall, ende, 1)) {
  const p = b - fall, a = akkord(p), v = b % 1;
  if (f.stil === "hart") { s.kick(t(b), .92, { tief: 46 }); if (p % 2 === 1) { s.klatsch(t(b), .5); s.snare(t(b), .3); } for (const o of [.25, .5, .75]) s.hut(t(b + o), o === .5 ? .16 : .07, { lang: o === .5 ? .05 : .02, pan: o - .5 }); s.bass(t(b + .5), t(.42), a - 12, .34, { fc: 900 }); if (p % 1 === 0) s.zupf(t(b + .75), a + 24 + moll[(p * 3) % 5], .13, { lang: .14 }); }
  if (f.stil === "tief") { if (p % 4 === 0 || p % 4 === 2.5 || p % 4 === 3) s.kick(t(b), .9, { tief: 44 }); if (p % 4 === 2) { s.snare(t(b), .6, { lang: .13 }); s.klatsch(t(b), .45); } if (p % 4 === 0) s.acht(t(b), t(2.3), a - 12, .5); if (p % 4 === 3) s.acht(t(b), t(.9), a - 5, .38, a - 12); for (const o of [0, .25, .5, .75]) s.hut(t(b + o), o % .5 ? .06 : .12, { lang: .02, pan: o - .4 }); if (p % 4 === 3) for (const o of [.66, .83]) s.hut(t(b + o), .1, { lang: .02 }); s.zupf(t(b), a + 24 + moll[(p * 2) % 5], .14, { ech: .5 }); }
  if (f.stil === "dunkel") { if (p % 4 === 0 || p % 4 === 1.5) s.kick(t(b), .95, { tief: 42 }); if (p % 4 === 2) { s.snare(t(b), .62, { lang: .15 }); s.klatsch(t(b), .5); } if (p % 4 === 0) s.reese(t(b), t(3.8), a - 12, .2, { tempo: 2, fc: 640 }); for (const o of [0, .5]) s.hut(t(b + o), .1, { lang: .03 }); s.glocke(t(b), a + 24 + moll[(p * 2) % 5], .1, p % 2 ? .4 : -.4, { lang: 1 }); }
  if (f.stil === "weit") { if (p % 2 === 0) s.kick(t(b), .85, { tief: 40, lang: .24 }); if (p % 4 === 3) s.bums(t(b), .45, 44); s.klavier(t(b), a + 24 + moll[(p * 2) % 5], .2, { lang: 1.6, raum: .6, ech: .2 }); s.klavier(t(b + .5), a + 24 + moll[(p * 2 + 2) % 5], .13, { lang: 1.4, raum: .6, ech: .2 }); if (p % 4 === 0) s.bass(t(b), t(3.7), a - 12, .32, { fc: 120, art: "sinus" }); }
  if (p % 4 === 0) s.saegen(t(b), t(Math.min(3.9, ende - b)), [a + 12, a + 15 + (folge[Math.floor(p / 4) % 4] === 3 || folge[Math.floor(p / 4) % 4] === -4 ? 1 : 0), a + 19, a + 24], f.stil === "weit" ? .27 : .2, { fc: f.stil === "weit" ? 1500 + p * 90 : 2300, an: f.stil === "weit" ? .3 : .02, raum: .55, stimmen: 7 });
}
for (const b of treffer.filter((b) => b > fall)) { s.bums(t(b), .7, 32); s.becken(t(b), .28, 1); s.zisch(t(b) - t(.5), t(.5), 500, 6500, .2, { gipfel: .95 }); }
for (const x of f.szenen.filter((x) => x.ab > fall && /wort|nah/.test(x[0]))) for (const b of reihe(x.ab, x.ab + x[1], x[2].je ?? 1)) { s.klatsch(t(b), .24); s.zisch(t(b) - .07, .22, 900, 4600, .2, { gipfel: .35, p0: b % 2 ? .6 : -.6 }); s.tick(t(b), .2, 0, 1700); }
for (const x of f.szenen.filter((x) => x[0] === "zahl")) for (let i = 0; i < 26; i++) s.tick(t(x.ab + x[1] * .6 * (1 - (1 - i / 26) ** .35)), .13, i % 2 ? .4 : -.4, 1500 + i * 60);

/* ---------- Sog und Marke ---------- */
s.saegen(t(ende), t(2.9), [g + 12, g + 19, g + 24], .2, { fc: (k) => 300 + 5000 * k ** 3, an: .4, raum: .7 }); s.anlauf(t(ende), t(f.marke - .1), g, .16, 3); s.zisch(t(ende), t(2.95), 300, 8500, .26, { gipfel: .98 }); s.wirbel(t(ende + 1), t(f.marke - .1), .4); s.stille(t(f.marke - .14), t(f.marke));
s.bums(t(f.marke), 1, 27); s.kick(t(f.marke), .8, { tief: 40 }); s.becken(t(f.marke), .5, 2.4);
s.saegen(t(f.marke), t(6.8), [g, g + 12, g + 16, g + 19, g + 24, g + 28], .3, { fc: (k) => 4000 - 3000 * k, an: .02, aus: .8, raum: .8, stimmen: 7 }); s.bass(t(f.marke), t(6.4), g - 12, .34, { fc: 110, art: "sinus" });
[24, 28, 31, 36, 40].forEach((m, i) => s.glocke(t(f.marke + .25 * i), g + m, .11, i % 2 ? .4 : -.4, { lang: 1.8 }));
s.fertig(name, { pumpen: f.stil === "hart" ? .6 : f.stil === "weit" ? .3 : .45, hall: .5, ausklang: 1.4, druck: 1.35 });
