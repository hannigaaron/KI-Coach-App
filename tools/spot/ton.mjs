/*
 * Musik und Geräusche zum Film, gerechnet statt aufgenommen: keine Samples,
 * keine Lizenz, kein Dienst. Schreibt aus/ton-satz.wav, 48 kHz Stereo.
 * Die Zeiten sind die aus satz.js, 96 Schläge je Minute.
 */
import { mkdirSync, writeFileSync } from "node:fs";
const SR = 48000, DAUER = 30.4, N = Math.round(SR * DAUER), B = 0.625;
const spur = () => [new Float32Array(N), new Float32Array(N)];
const trocken = spur(), hall = spur(), flaeche = spur(), echo = spur();
let saat = 11; const rnd = () => { saat = (saat * 16807) % 2147483647; return saat / 1073741823.5 - 1; };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const add = (z, i, v, pan = 0) => { if (i < 0 || i >= N) return; z[0][i] += v * Math.cos((pan + 1) * Math.PI / 4); z[1][i] += v * Math.sin((pan + 1) * Math.PI / 4); };
/** Ein Klang: `f(t)` ab Zeit `ab`, trocken und anteilig in den Raum. */
function klang(ab, laenge, f, { v = 1, pan = 0, raum = .2, ech = 0 } = {}) {
  const i0 = Math.round(ab * SR), n = Math.round(laenge * SR);
  for (let i = 0; i < n; i++) { const x = f(i / SR, i) * v; add(trocken, i0 + i, x, pan); if (raum) add(hall, i0 + i, x * raum, pan * .6); if (ech) add(echo, i0 + i, x * ech, pan); }
}
/** Zustandsfilter: tief, band, hoch. */
function filter() { let l = 0, b = 0; return (x, fc, q = .8) => { const f = 2 * Math.sin(Math.PI * Math.min(fc, 11000) / SR); let h = 0; for (let k = 0; k < 2; k++) { h = x - l - q * b; b += f * .5 * h * 1; l += f * .5 * b * 1; } return { l, b, h }; }; }
const huelle = (t, a, d) => Math.min(1, t / a) * Math.exp(-Math.max(0, t - a) / d);
const PI2 = Math.PI * 2;

/* ---------- Bausteine ---------- */
// Weicher Holzstab: Grundton und zwei unharmonische Teiltöne
const stab = (ab, m, v = .2, pan = 0, o = {}) => { const f = hz(m); klang(ab, 1.6, (t) => Math.sin(PI2 * f * t) * huelle(t, .002, .34) + .28 * Math.sin(PI2 * f * 3.93 * t) * huelle(t, .001, .07) + .1 * Math.sin(PI2 * f * 9.2 * t) * huelle(t, .001, .02), { v, pan, raum: .35, ech: .35, ...o }); };
const glocke = (ab, m, v = .16, pan = 0) => { const f = hz(m); v *= 1.35; klang(ab, 3.2, (t) => Math.sin(PI2 * f * t + 1.6 * Math.exp(-t * 5) * Math.sin(PI2 * f * 2 * t)) * huelle(t, .003, .8) + .25 * Math.sin(PI2 * f * 2.003 * t) * huelle(t, .003, .5), { v, pan, raum: .7, ech: .3 }); };
const trommel = (ab, v = .6) => { let ph = 0; klang(ab, .5, (t) => { ph += PI2 * (46 + 95 * Math.exp(-t * 34)) / SR; return Math.sin(ph) * huelle(t, .002, .16) + .12 * rnd() * Math.exp(-t * 400); }, { v: v * .72, raum: .05 }); };
const bums = (ab, v = .9, tief = 34) => { let ph = 0; const f = filter(); klang(ab, 3, (t) => { ph += PI2 * (tief + 60 * Math.exp(-t * 12)) / SR; return Math.tanh(1.5 * Math.sin(ph)) * huelle(t, .004, .75) + f(rnd(), 900 * Math.exp(-t * 6) + 60).l * .5 * huelle(t, .002, .25); }, { v: v * .62, raum: .4 }); };
const zisch = (ab, laenge, von, nach, v = .2, pan0 = 0, pan1 = 0, gipfel = .6) => { v *= 1.5; const f = filter(), i0 = Math.round(ab * SR), n = Math.round(laenge * SR); for (let i = 0; i < n; i++) { const k = i / n, a = k < gipfel ? (k / gipfel) ** 2 : ((1 - k) / (1 - gipfel)) ** 1.6; const x = f(rnd(), von * (nach / von) ** k, .55).b * a * v, p = pan0 + (pan1 - pan0) * k; add(trocken, i0 + i, x, p); add(hall, i0 + i, x * .45, p); } };
const tipp = (ab, v = .1, pan = 0) => { const f = filter(), g = 1900 + rnd() * 350; klang(ab, .06, (t) => f(rnd(), g, .35).b * Math.exp(-t * 130) + .5 * Math.sin(PI2 * 190 * t) * Math.exp(-t * 110), { v, pan, raum: .12 }); };
const schnipp = (ab, v = .12) => { const f = filter(); klang(ab, .2, (t) => f(rnd(), 1750, .5).b * (Math.exp(-t * 60) + .5 * Math.exp(-Math.abs(t - .011) * 500)), { v, raum: .5 }); };
const hut = (ab, v = .03, pan = 0) => { v *= 1.8; const f = filter(); klang(ab, .06, (t) => f(rnd(), 9000, .9).h * Math.exp(-t * 90), { v, pan, raum: .05 }); };

/* ---------- Flächen ---------- */
// [von, bis, Töne, Öffnung des Filters, Lautstärke]
const AKKORDE = [
  [0, 5.02, [38, 50, 57, 62], 260, .5],
  [5.12, 7.5, [46, 53, 60, 62, 69], 1100, .62],
  [7.5, 10, [46, 58, 62, 65, 72], 700, .55], [10, 12.5, [41, 57, 60, 65, 69], 900, .55],
  [12.5, 15, [48, 55, 60, 64, 71], 1000, .5], [15, 17.5, [50, 57, 60, 65, 69], 1100, .5],
  [17.5, 20, [46, 58, 62, 65, 72], 1500, .55], [20, 22.5, [48, 55, 60, 67, 74], 1900, .55], [22.5, 24, [50, 57, 62, 65, 72], 2300, .55],
  [24.0, 26.25, [46, 53, 60, 62, 69], 700, .5], [26.25, 30.3, [41, 53, 57, 60, 67, 72], 1500, .66],
];
for (const [a, b, toene, fc, v] of AKKORDE) for (const [j, m] of toene.entries()) for (const [s, c] of [[-1, -7], [0, 0], [1, 6]]) {
  const f = hz(m) * 2 ** (c / 1200), i0 = Math.round(a * SR), n = Math.round((b - a + .9) * SR), fl = filter(); let ph = Math.abs(rnd());
  const dt = f / SR, pan = s * .7 * (j ? 1 : .15);
  for (let i = 0; i < n; i++) {
    const t = i / SR; ph += dt; if (ph >= 1) ph -= 1;
    let x = 2 * ph - 1; if (ph < dt) { const u = ph / dt; x -= u + u - u * u - 1; } else if (ph > 1 - dt) { const u = (ph - 1) / dt; x -= u * u + u + u + 1; }
    const e = Math.min(1, t / (a === 5.12 ? 1.1 : .22)) * (t > b - a ? Math.max(0, 1 - (t - (b - a)) / .85) : 1);
    const y = fl(x, fc * (.75 + .25 * Math.sin(t * 1.3 + j)) * (a === 26.25 ? .5 + Math.min(1, t / 1.2) : 1), 1.1).l * e * v * .1 * (j ? 1 : 1.3);
    add(flaeche, i0 + i, y, pan);
  }
}

/* ---------- 7:12 Uhr: Ticken, Gedanken, Enge ---------- */
for (let i = 0; i < 8; i++) { const v = .13 - (i % 2) * .05; klang(.0 + i * B, .08, (t) => Math.sin(PI2 * (i % 2 ? 2100 : 2600) * t) * Math.exp(-t * 170) + .5 * rnd() * Math.exp(-t * 500), { v, pan: i % 2 ? .25 : -.25, raum: .5 }); }
bums(.12, .4, 40); bums(1.25, .45, 37);
const GEDANKEN = [0, 1, 1.5, 2, 2.25, 2.5, 2.75, 3, 3.125, 3.25, 3.375, 3.5, 3.625, 3.75];
const ORTE = [-.46, .5, .34, -.52, .02, -.1, .56, -.66, .24, -.26, .66, -.3, .1, -.7], TON = [74, 77, 75, 81, 74, 82, 77, 86, 75, 81, 87, 82, 89, 93];
GEDANKEN.forEach((s, i) => { stab(2.5 + s * B, TON[i], .1 + i * .006, ORTE[i], { raum: .5, ech: .2 }); tipp(2.5 + s * B, .09, ORTE[i]); });
zisch(2.9, 2.14, 180, 5200, .34, -.3, .3, .97);
{ let ph = 0; klang(3.4, 1.62, (t) => { ph += PI2 * (73 * 2 ** (t / 1.62 * 2)) / SR; return Math.sin(ph + .8 * Math.sin(ph * 2)) * (t / 1.62) ** 3; }, { v: .16, raum: .3 }); }

/* ---------- Das d entsteht ---------- */
bums(5.12, 1, 32); zisch(5.1, 1.7, 5200, 420, .2, .4, -.3, .12);
for (let i = 0; i < 26; i++) stab(5.25 + (i / 26) ** 1.3 * 1.35, [70, 74, 77, 81, 82, 86, 89, 93][Math.floor((rnd() + 1) * 3.99)], .026 + i * .001, rnd() * .8, { raum: .8, ech: .4 });
glocke(6.25, 74, .13, -.2); glocke(6.875, 77, .15, .2);

/* ---------- Puls ---------- */
const kicks = []; const schlag = (a, b, v) => { for (let t = a; t < b - .01; t += B) { trommel(t, v); kicks.push(t); } };
schlag(7.5, 12.5, .42); schlag(12.5, 20.6, .62); schlag(20.625, 23.8, .8);
for (let t = 15 + B; t < 23.8; t += 2 * B) schnipp(t, .3);
for (let i = 0, t = 12.5; t < 23.75; t += B / 4, i++) hut(t, [.05, .022, .036, .022][i % 4] * (t > 20 ? 1.5 : 1), i % 2 ? .35 : -.2);
const BASS = [[7.5, 34], [10, 41 - 12], [12.5, 36], [15, 38], [17.5, 34], [20, 36], [22.5, 38]];
for (const [a, m] of BASS) for (const [o, l] of [[0, .9], [1.5, .4], [2.5, .55], [3.5, .4]]) { const t0 = a + o * B; if (t0 > 23.7) continue; const f = hz(m); klang(t0, l * B + .12, (t) => (Math.sin(PI2 * f * t) + .6 * Math.sin(PI2 * 2 * f * t) + .28 * Math.sin(PI2 * 3 * f * t)) * Math.min(1, t / .008) * Math.min(1, Math.max(0, (l * B + .12 - t) / .08)), { v: t0 < 12.4 ? .1 : .14, raum: 0 }); }
// Läufer auf Sechzehnteln, folgt dem Akkord
const LAUF = [0, 2, 1, 3, 2, 4, 3, 1];
for (let i = 0, t = 7.5; t < 23.74; t += B / 4, i++) {
  const ak = AKKORDE.findLast((x) => t >= x[0] - .001)[2]; const n = ak[1 + LAUF[i % 8] % (ak.length - 1)] + 12;
  const stark = i % 4 === 0 ? 1 : i % 2 ? .5 : .72, voll = t < 10 ? .5 : t < 12.5 ? .7 : 1;
  if (t < 10.6 && i % 2) continue;
  stab(t, n, .2 * stark * voll, Math.sin(i * 1.7) * .55);
}

/* ---------- Bedienen ---------- */
[8.125, 8.4375, 8.75, 9.0625, 9.375, 9.6875, 10, 10.3125].forEach((t, i) => { tipp(t, .26, .3); if (i % 2 === 0) tipp(t + .09, .14, .34); });
zisch(7.45, .8, 300, 1900, .17, -.2, .5, .7);
zisch(10.6, .32, 700, 3600, .2, .3, .5, .7);
glocke(11.5625, 81, .17, .3); glocke(11.5625 + B / 4, 84, .19, .35);
zisch(12.2, .55, 260, 2600, .24, .4, 0, .62); bums(12.5, .5, 36);
for (let i = 1; i <= 30; i++) { const y = i / 30, k = y < .5 ? (y / 8) ** .25 : 1 - ((1 - y) * 2) ** .25 / 2; klang(12.75 + k * 1.45, .05, (t) => Math.sin(PI2 * (1050 + i * 26) * t) * Math.exp(-t * 120), { v: .055, raum: .3 }); }
glocke(14.22, 79, .17); glocke(14.22 + B / 4, 84, .15);
zisch(14.4, .8, 2200, 300, .15, 0, .5, .3);
zisch(16.1, .8, 300, 1500, .16, .5, .2, .6);
zisch(17.12, .42, 500, 4200, .26, .9, .3, .8); bums(17.5, .6, 38); glocke(17.5, 77, .17, .3); glocke(17.5 + B / 4, 82, .18, .3); glocke(18.125, 86, .12, .2);
for (let i = 0; i < 5; i++) { const t = 20.625 + i * B; zisch(t - .22, .4, 400, 3400, .24, .8, -.4, .6); klang(t, .4, (x) => [0, 4, 7, 12].reduce((s, h) => s + Math.sin(PI2 * hz(60 + [0, 0, 2, 2, 5][i] + h) * x), 0) * huelle(x, .004, .11), { v: .055, raum: .6, ech: .3 }); }
bums(20.625, .7, 36);

/* ---------- Schluss ---------- */
zisch(23.1, .95, 300, 6500, .3, -.4, .4, .96);
bums(24.05, .7, 34); zisch(24.05, 1.4, 4200, 500, .14, .3, -.3, .1);
for (let i = 0; i < 18; i++) stab(24.3 + (i / 18) * 1.1, [70, 74, 77, 82, 86, 89][Math.floor((rnd() + 1) * 2.99)], .03, rnd() * .8, { raum: .8, ech: .4 });
zisch(25.5, .78, 400, 5200, .2, 0, 0, .95);
bums(26.25, 1.05, 32);
[72, 77, 81, 84].forEach((m, i) => glocke(26.25 + i * B / 4, m, .2 - i * .012, (i - 1.5) * .25));
glocke(27.5, 84, .1, -.2); glocke(27.5 + B / 2, 89, .09, .2);

/* ---------- Raum: Faltung mit einem gerechneten Nachhall ---------- */
const G = 1 << 21;
function fft(re, im, inv) {
  for (let i = 1, j = 0; i < G; i++) { let b = G >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let l = 2; l <= G; l <<= 1) { const w = PI2 / l * (inv ? 1 : -1), h = l >> 1, wr = Math.cos(w), wi = Math.sin(w);
    const cr = new Float64Array(h), ci = new Float64Array(h); cr[0] = 1; for (let k = 1; k < h; k++) { if (k % 512 === 0) { cr[k] = Math.cos(w * k); ci[k] = Math.sin(w * k); } else { cr[k] = cr[k - 1] * wr - ci[k - 1] * wi; ci[k] = cr[k - 1] * wi + ci[k - 1] * wr; } }
    for (let i = 0; i < G; i += l) for (let k = 0; k < h; k++) { const a = i + k, b = a + h, xr = re[b] * cr[k] - im[b] * ci[k], xi = re[b] * ci[k] + im[b] * cr[k]; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; } }
  if (inv) for (let i = 0; i < G; i++) { re[i] /= G; im[i] /= G; }
}
// Beide Kanäle als Real und Imaginärteil, je Seite ein eigener Nachhall
function raeumlich(ein, sek) {
  return [0, 1].map((k) => {
    const re = new Float64Array(G), im = new Float64Array(G), hr = new Float64Array(G), hi = new Float64Array(G); re.set(ein[k]);
    let lp = 0; for (let i = 0; i < SR * sek; i++) { const t = i / SR, dämpf = Math.exp(-6.9 * t / sek), a = .55 * Math.exp(-t * 1.1) + .06; lp += a * (rnd() - lp); hr[i + 900] = lp * dämpf * Math.min(1, t / .02); }
    let e = 0; for (const x of hr) e += x * x; const n = 1 / Math.sqrt(e);
    fft(re, im); fft(hr, hi); for (let i = 0; i < G; i++) { const a = re[i], b = im[i]; re[i] = (a * hr[i] - b * hi[i]) * n; im[i] = (a * hi[i] + b * hr[i]) * n; } fft(re, im, true);
    return re;
  });
}
// Echo auf punktierten Achteln, springt zwischen den Seiten
{ const d = Math.round(.75 * B * SR); let lpL = 0, lpR = 0; for (let i = d; i < N; i++) { lpL += .35 * (echo[1][i - d] - lpL); lpR += .35 * (echo[0][i - d] - lpR); echo[0][i] += lpL * .42; echo[1][i] += lpR * .42; } }
for (const k of [0, 1]) for (let i = 0; i < N; i++) hall[k][i] += flaeche[k][i] * .5 + echo[k][i] * .3;
const nass = raeumlich(hall, 2.8);

/* ---------- Summe: Flächen weichen dem Schlag, dann sanft begrenzen ---------- */
const aus = spur(), duck = new Float32Array(N).fill(1);
for (const t of kicks) for (let i = 0; i < .3 * SR; i++) { const j = Math.round(t * SR) + i; if (j < N) duck[j] = Math.min(duck[j], .45 + .55 * (i / (.3 * SR)) ** .8); }
for (const k of [0, 1]) for (let i = 0; i < N; i++) {
  const t = i / SR;
  // Die Stille vor dem d: alles bricht für einen Achtelschlag ab
  const stille = t > 5.02 && t < 5.12 ? .0 : t >= 5.0 && t <= 5.02 ? (5.02 - t) / .02 : 1;
  const e = Math.min(1, t / .01) * (t > 28.9 ? Math.max(0, (30 - t) / 1.1) ** 1.3 : 1);
  aus[k][i] = Math.tanh((trocken[k][i] + flaeche[k][i] * duck[i] + (echo[k][i] - 0) * .28 + nass[k][i] * .55 * (.6 + .4 * duck[i])) * 1.15 * stille) * e || 0;
}
const buf = Buffer.alloc(44 + N * 4); buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(N * 4, 40);
let spitze = 0; for (let i = 0; i < N; i++) for (const k of [0, 1]) { spitze = Math.max(spitze, Math.abs(aus[k][i])); buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, aus[k][i])) * 32000), 44 + i * 4 + k * 2); }
mkdirSync(new URL("aus/", import.meta.url), { recursive: true }); writeFileSync(new URL("aus/ton-satz.wav", import.meta.url), buf);
console.log("Spitze", spitze.toFixed(3));
