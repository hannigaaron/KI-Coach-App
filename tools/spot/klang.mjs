/*
 * Das Studio für die Werbefilme: Trommeln, Bass, Flächen, Klavier, Stimme und
 * Raum, alles gerechnet. Keine Samples, keine Lizenz, kein Dienst. `stuecke.mjs`
 * schreibt damit je Film ein eigenes Stück.
 */
import { mkdirSync, writeFileSync } from "node:fs";
export const SR = 48000;
const PI2 = Math.PI * 2;
export const hz = (m) => 440 * 2 ** ((m - 69) / 12);

export function studio({ bpm, dauer, saat = 11, hallSek = 2.6 }) {
  const N = Math.round(SR * (dauer + .4)), B = 60 / bpm;
  const spur = () => [new Float32Array(N), new Float32Array(N)];
  const S = { schlag: spur(), musik: spur(), hall: spur(), echo: spur() };
  const rnd = () => { saat = (saat * 16807) % 2147483647; return saat / 1073741823.5 - 1; };
  const kicks = [], stillen = [];

  /** Zustandsfilter nach Zavalishin, bleibt auch bei schnellen Fahrten ruhig. */
  const filter = () => {
    let s1 = 0, s2 = 0, g = 0, z = 0, letzt = -1; const o = { l: 0, b: 0, h: 0 };
    return (x, fc, q = .8) => {
      if (z++ % 8 === 0 && fc !== letzt) { g = Math.tan(Math.PI * Math.min(Math.max(fc, 20), 20000) / SR); letzt = fc; }
      const h = (x - (q + g) * s1 - s2) / (1 + g * (g + q)), b = g * h + s1, l = g * b + s2;
      s1 = g * h + b; s2 = g * b + l; o.l = l; o.b = b; o.h = h; return o;
    };
  };
  const huelle = (t, a, d) => Math.min(1, t / a) * Math.exp(-Math.max(0, t - a) / d);
  /** Ein Klang aus `f(t)`, einkanalig, mit Anteil in Raum und Echo. */
  function klang(ab, laenge, f, { v = 1, pan = 0, raum = .2, ech = 0, bus = "musik" } = {}) {
    const i0 = Math.round(ab * SR), n = Math.round(laenge * SR), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4), Z = S[bus];
    for (let i = 0; i < n; i++) {
      const j = i0 + i; if (j < 0) continue; if (j >= N) break;
      const x = f(i / SR) * v * Math.min(1, (n - i) / 200); Z[0][j] += x * l; Z[1][j] += x * r;
      if (raum) { S.hall[0][j] += x * raum * l; S.hall[1][j] += x * raum * r; }
      if (ech) { S.echo[0][j] += x * ech * l; S.echo[1][j] += x * ech * r; }
    }
  }
  const saege = (f) => { const dt = f / SR; let ph = Math.abs(rnd()); return () => { ph += dt; if (ph >= 1) ph -= 1; let x = 2 * ph - 1; if (ph < dt) { const u = ph / dt; x -= u + u - u * u - 1; } else if (ph > 1 - dt) { const u = (ph - 1) / dt; x -= u * u + u + u + 1; } return x; }; };

  const M = {
    B, N, S, rnd, klang, filter, huelle, kicks,
    /* ---------- Schlagzeug ---------- */
    kick(ab, v = .8, { tief = 47, hoch = 170, lang = .17, duck = true } = {}) {
      let ph = 0; if (duck) kicks.push(ab);
      klang(ab, .55, (t) => { ph += PI2 * (tief + hoch * Math.exp(-t * 42) + 900 * Math.exp(-t * 700)) / SR; return Math.tanh(1.9 * Math.sin(ph)) * huelle(t, .0008, lang) + .22 * rnd() * Math.exp(-t * 700); }, { v, raum: .02, bus: "schlag" });
    },
    klatsch(ab, v = .4) {
      for (const s of [-1, 1]) { const f = filter(), g = filter(); klang(ab, .45, (t) => { const e = (t < .011 ? Math.exp(-t * 260) : t < .022 ? Math.exp(-(t - .011) * 260) : Math.exp(-(t - .022) * 24)); return g(f(rnd(), 1350, .75).b * 1.7, 700, 1.2).h * e; }, { v: v * .8, pan: s * .55, raum: .32, bus: "schlag" }); }
    },
    snare(ab, v = .5, { ton = 188, lang = .09, raum = .22 } = {}) {
      const f = filter(); let ph = 0;
      klang(ab, .4, (t) => { ph += PI2 * (ton + 130 * Math.exp(-t * 60)) / SR; return Math.tanh(1.5 * (Math.sin(ph) * huelle(t, .0006, .055) * .9 + f(rnd(), 2100, .9).h * huelle(t, .0006, lang) * .75)); }, { v, raum, bus: "schlag" });
    },
    hut(ab, v = .1, { lang = .025, pan = 0 } = {}) {
      const f = filter(), fr = [3170, 4230, 5340, 6270, 7410, 8730]; const ph = fr.map(() => Math.abs(rnd()));
      klang(ab, lang * 7, (t) => { let x = 0; for (let k = 0; k < 6; k++) { ph[k] += fr[k] / SR; ph[k] %= 1; x += ph[k] < .5 ? 1 : -1; } return f(x * .16 + rnd() * .55, 8200, .8).h * huelle(t, .0006, lang); }, { v, pan, raum: .04, bus: "schlag" });
    },
    becken(ab, v = .3, lang = 1.1) { for (const s of [-1, 1]) { const f = filter(); klang(ab, lang * 3, (t) => f(rnd(), 5200 - 1500 * Math.min(1, t), 1).h * huelle(t, .001, lang * .55), { v: v * .5, pan: s * .8, raum: .3, bus: "schlag" }); } },
    /** Wirbel, der dichter und heller wird, von `ab` bis `bis`. */
    wirbel(ab, bis, v = .35) {
      let t = ab; while (t < bis - .01) { const k = (t - ab) / (bis - ab); M.snare(t, v * (.25 + .75 * k), { ton: 180 + 170 * k, lang: .05, raum: .15 }); t += B / (k < .5 ? 2 : k < .8 ? 4 : 8); }
    },
    /* ---------- Bass ---------- */
    bass(ab, laenge, m, v = .3, { fc = 700, q = .7, art = "saege" } = {}) {
      const f = hz(m), a = saege(f), b = saege(f * 1.006), fl = filter(); let ph = 0;
      klang(ab, laenge + .04, (t) => { ph += PI2 * f / SR; const e = Math.min(1, t / .004) * Math.min(1, Math.max(0, (laenge + .04 - t) / .035)); const o = fl((a() + b()) * .5, 90 + fc * Math.exp(-t * 7), q).l; return Math.tanh(1.5 * (Math.sin(ph) * .85 + o * (art === "sinus" ? .15 : .8))) * e; }, { v, raum: 0 });
    },
    /** 808: Sinus mit Sättigung, gleitet von `von` auf `m`. */
    acht(ab, laenge, m, v = .5, von = m) {
      let ph = 0; klang(ab, laenge + .08, (t) => { const n = von + (m - von) * Math.min(1, t / .09); ph += PI2 * (hz(n) + 60 * Math.exp(-t * 60)) / SR; const s = Math.sin(ph); return (Math.tanh(2.6 * s) * .62 + s * .3) * Math.min(1, t / .003) * Math.exp(-t * .9) * Math.min(1, Math.max(0, (laenge + .08 - t) / .07)); }, { v, raum: 0 });
    },
    /** Knurrender Bass für schnelle Stücke: verstimmte Sägen, wandernder Filter. */
    reese(ab, laenge, m, v = .25, { tempo = 1, fc = 500 } = {}) {
      const f = hz(m); for (const s of [-1, 1]) { const o = [saege(f * 2 * (1 + s * .004)), saege(f * 2 * (1 - s * .007)), saege(f * (1 + s * .003))], fl = filter(); klang(ab, laenge + .04, (t) => Math.tanh(2.2 * fl((o[0]() + o[1]() + o[2]()) * .4, fc * (1.6 + Math.sin(PI2 * tempo * t / B / 4 - 1)) + 120, .55).l) * Math.min(1, t / .005) * Math.min(1, Math.max(0, (laenge + .04 - t) / .035)), { v: v * .7, pan: s * .6, raum: .03 }); }
      let ph = 0; klang(ab, laenge + .04, (t) => { ph += PI2 * f / SR; return Math.sin(ph) * Math.min(1, t / .005) * Math.min(1, Math.max(0, (laenge + .04 - t) / .035)); }, { v: v * 1.5, raum: 0 });
    },
    /* ---------- Harmonie ---------- */
    /** Breite Sägezahnfläche. `fc` Zahl oder Funktion von t (0 bis 1). */
    saegen(ab, laenge, toene, v = .2, { fc = 2400, an = .01, aus = .12, raum = .3, stimmen = 5, q = 1 } = {}) {
      for (const m of toene) for (let s = 0; s < stimmen; s++) {
        const w = stimmen > 1 ? (s / (stimmen - 1)) * 2 - 1 : 0, o = saege(hz(m) * 2 ** (w * 15 / 1200)), fl = filter(), pan = w * .85, gf = typeof fc === "function" ? fc : () => fc;
        klang(ab, laenge + aus, (t) => fl(o(), gf(Math.min(1, t / laenge)), q).l * Math.min(1, t / an) * (t > laenge ? Math.max(0, 1 - (t - laenge) / aus) : 1), { v: v / Math.sqrt(toene.length * stimmen), pan, raum });
      }
    },
    /** Kurzer gezupfter Ton mit schliessendem Filter. */
    zupf(ab, m, v = .2, { pan = 0, lang = .16, fc = 4200, raum = .3, ech = .3 } = {}) {
      const f = hz(m), a = saege(f * 1.003), b = saege(f * .997), fl = filter(); klang(ab, lang * 6, (t) => fl((a() + b()) * .5, 220 + fc * Math.exp(-t / (lang * .6)), .6).l * huelle(t, .002, lang), { v, pan, raum, ech });
    },
    klavier(ab, m, v = .2, { pan = (m - 64) / 40, lang = 1, raum = .35, ech = 0 } = {}) {
      const f = hz(m), n = Math.min(10, Math.floor(9000 / f)), d = lang * 2.4 * 2 ** ((60 - m) / 24), fl = filter();
      const t0 = Array.from({ length: n }, (_, k) => ({ w: PI2 * f * (k + 1) * Math.sqrt(1 + .00035 * (k + 1) ** 2), a: Math.exp(-k * .62) * (k === 6 ? .3 : 1), d: d / (1 + k * .55) }));
      klang(ab, Math.min(6, d * 3), (t) => { let x = 0; for (const p of t0) x += p.a * Math.sin(p.w * t) * (.65 * Math.exp(-t / p.d) + .35 * Math.exp(-t / (p.d * .22))); return (x * Math.min(1, t / .002) + fl(rnd(), 900, .8).b * .5 * Math.exp(-t * 90)) * .6; }, { v, pan, raum, ech });
    },
    glocke(ab, m, v = .16, pan = 0, { raum = .6, ech = .3, lang = .8 } = {}) { const f = hz(m); klang(ab, lang * 4, (t) => Math.sin(PI2 * f * t + 1.7 * Math.exp(-t * 6) * Math.sin(PI2 * f * 2.001 * t)) * huelle(t, .002, lang) + .22 * Math.sin(PI2 * f * 3.01 * t) * huelle(t, .002, lang * .3), { v, pan, raum, ech }); },
    /** Stimmartiger Ton: Sägen durch die Resonanzen eines Vokals. */
    stimme(ab, laenge, m, v = .2, { vokal = "a", pan = 0, raum = .35, ech = .35, von = m } = {}) {
      const F = { a: [800, 1250, 2800], o: [430, 850, 2600], e: [480, 1900, 2600], u: [330, 720, 2300] }[vokal];
      for (const s of [-1, 1]) { let ph = Math.abs(rnd()); const fl = F.map(() => filter()), tp = filter(); klang(ab, laenge + .07, (t) => { const n = von + (m - von) * Math.min(1, t / .05) + .12 * Math.sin(PI2 * 5.6 * t) * Math.min(1, t * 3), f = hz(n) * (1 + s * .003); ph += f / SR; ph %= 1; const q = 2 * ph - 1; let x = 0; for (let k = 0; k < 3; k++) x += fl[k](q, F[k], [.16, .14, .2][k]).b * [1, .7, .35][k] * .5; return tp(x, 5200, 1).l * Math.min(1, t / .012) * Math.min(1, Math.max(0, (laenge + .07 - t) / .06)); }, { v, pan: pan + s * .45, raum, ech }); }
    },
    /* ---------- Geräusche ---------- */
    zisch(ab, laenge, von, nach, v = .2, { p0 = 0, p1 = 0, gipfel = .6, raum = .35 } = {}) { const f = filter(); let i = 0; const n = laenge * SR; for (const s of [-1, 1]) { i = 0; klang(ab, laenge, () => { const k = i++ / n, a = k < gipfel ? (k / gipfel) ** 2 : ((1 - k) / (1 - gipfel)) ** 1.6; return f(rnd(), von * (nach / von) ** k, .6).b * a; }, { v, pan: Math.max(-1, Math.min(1, (p0 + p1) / 2 + s * .5)), raum }); } },
    bums(ab, v = .8, tief = 33) { let ph = 0; const f = filter(); klang(ab, 3.2, (t) => { ph += PI2 * (tief + 75 * Math.exp(-t * 13)) / SR; return Math.tanh(1.8 * Math.sin(ph)) * huelle(t, .002, .62) + f(rnd(), 1800 * Math.exp(-t * 7) + 70, .9).l * .6 * huelle(t, .001, .28); }, { v, raum: .4, bus: "schlag" }); },
    /** Anziehender Ton vor einem Treffer. */
    anlauf(ab, bis, m, v = .12, okt = 2) { const L = bis - ab, a = saege(1), fl = filter(); let p1 = 0, p2 = 0; klang(ab, L, (t) => { const k = t / L, f = hz(m) * 2 ** (k * k * okt); p1 = (p1 + f / SR) % 1; p2 = (p2 + f * 1.007 / SR) % 1; return fl(p1 + p2 - 1, 300 + 6000 * k * k, .8).l * k ** 1.6; }, { v, raum: .3 }); M.zisch(ab, L, 300, 8000, v * 1.6, { gipfel: .97 }); },
    tipp(ab, v = .1, pan = 0) { const f = filter(), g = 1900 + rnd() * 350; klang(ab, .06, (t) => f(rnd(), g, .35).b * Math.exp(-t * 130) + .5 * Math.sin(PI2 * 190 * t) * Math.exp(-t * 110), { v, pan, raum: .12, bus: "schlag" }); },
    tick(ab, v = .1, pan = 0, f = 2500) { klang(ab, .08, (t) => Math.sin(PI2 * f * t) * Math.exp(-t * 170) + .4 * rnd() * Math.exp(-t * 500), { v, pan, raum: .4, bus: "schlag" }); },
    /** Papier, das abreisst. */
    riss(ab, v = .3, pan = 0) { const f = filter(); let k = 1; klang(ab, .3, (t) => { if (Math.abs(rnd()) < .012) k = .3 + Math.abs(rnd()); return f(rnd(), 2300 + 4200 * t / .3, .7).b * k * Math.min(1, t / .01) * Math.exp(-Math.max(0, t - .14) * 22); }, { v, pan, raum: .15, bus: "schlag" }); },
    stille(a, b) { stillen.push([a, b]); },
    /* ---------- Mischung ---------- */
    fertig(name, { pumpen = .55, hall = .5, echo = .3, ausklang = 1.4, echoZeit = .75, druck = 1.25 } = {}) {
      { const d = Math.round(echoZeit * B * SR), e = S.echo; let a = 0, b = 0; for (let i = d; i < N; i++) { a += .35 * (e[1][i - d] - a); b += .35 * (e[0][i - d] - b); e[0][i] += a * .45; e[1][i] += b * .45; } }
      for (const k of [0, 1]) { const h = filter(); for (let i = 0; i < N; i++) S.hall[k][i] = h(S.hall[k][i] + S.echo[k][i] * .3, 190, 1.2).h; }
      const nass = faltung(S.hall, hallSek, rnd, N), duck = new Float32Array(N).fill(1), dl = Math.round(Math.min(.32, B * .72) * SR);
      for (const t of kicks) { const j0 = Math.round(t * SR); for (let i = 0; i < dl && j0 + i < N; i++) duck[j0 + i] = Math.min(duck[j0 + i], 1 - pumpen + pumpen * (i / dl) ** 1.1); }
      const aus = spur(), hp = [filter(), filter()], frei = new Float32Array(N).fill(1);
      for (const [a, b] of stillen) for (let i = Math.max(0, Math.round((a - .015) * SR)); i < Math.min(N, b * SR); i++) frei[i] = Math.max(0, (a - i / SR) / .015);
      // Kleber: Summenkompressor, 2,2 zu 1, langsam genug, dass der Schlag durchkommt
      let env = 0; const at = Math.exp(-1 / (.012 * SR)), re = Math.exp(-1 / (.14 * SR)); let spitze = 0;
      for (let i = 0; i < N; i++) {
        const t = i / SR, x = [0, 1].map((k) => hp[k]((S.schlag[k][i] + (S.musik[k][i] + S.echo[k][i] * echo) * duck[i] + nass[k][i] * hall * (.45 + .55 * duck[i])) * frei[i], 26, 1.3).h);
        const p = Math.max(Math.abs(x[0]), Math.abs(x[1])); env = p > env ? at * env + (1 - at) * p : re * env + (1 - re) * p;
        const g = env > .32 ? (env / .32) ** (1 / 2.2 - 1) : 1, e = Math.min(1, t / .008) * (t > dauer - ausklang ? Math.max(0, (dauer - t) / ausklang) ** 1.4 : 1);
        for (const k of [0, 1]) { const y = Math.tanh(x[k] * g * druck) * e; aus[k][i] = y; spitze = Math.max(spitze, Math.abs(y)); }
      }
      const buf = Buffer.alloc(44 + N * 4); buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(N * 4, 40);
      for (let i = 0; i < N; i++) for (const k of [0, 1]) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, aus[k][i] || 0)) * 32000), 44 + i * 4 + k * 2);
      const ziel = new URL("aus/", import.meta.url); mkdirSync(ziel, { recursive: true }); writeFileSync(new URL(`ton-${name}.wav`, ziel), buf);
      console.log(name, "Spitze", spitze.toFixed(2), "Dauer", dauer);
    },
  };
  return M;
}

/** Raum: Faltung mit einem gerechneten Nachhall, je Seite ein eigener. */
function faltung(ein, sek, rnd, N) {
  let G = 1; while (G < N + SR * sek) G <<= 1;
  const cos = new Float64Array(G / 2), sin = new Float64Array(G / 2); for (let i = 0; i < G / 2; i++) { cos[i] = Math.cos(PI2 * i / G); sin[i] = Math.sin(PI2 * i / G); }
  const fft = (re, im, inv) => {
    for (let i = 1, j = 0; i < G; i++) { let b = G >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let q = re[i]; re[i] = re[j]; re[j] = q; q = im[i]; im[i] = im[j]; im[j] = q; } }
    for (let l = 2; l <= G; l <<= 1) { const h = l >> 1, st = G / l; for (let i = 0; i < G; i += l) for (let k = 0; k < h; k++) { const c = cos[k * st], s = inv ? sin[k * st] : -sin[k * st], a = i + k, b = a + h, xr = re[b] * c - im[b] * s, xi = re[b] * s + im[b] * c; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; } }
    if (inv) for (let i = 0; i < G; i++) { re[i] /= G; im[i] /= G; }
  };
  return [0, 1].map((k) => {
    const re = new Float64Array(G), im = new Float64Array(G), hr = new Float64Array(G), hi = new Float64Array(G); re.set(ein[k]);
    let lp = 0, e = 0; for (let i = 0; i < SR * sek; i++) { const t = i / SR, a = .6 * Math.exp(-t * 1.2) + .07; lp += a * (rnd() - lp); hr[i + 700] = lp * Math.exp(-6.9 * t / sek) * Math.min(1, t / .015); e += hr[i + 700] ** 2; }
    fft(re, im); fft(hr, hi); const n = 1 / Math.sqrt(e); for (let i = 0; i < G; i++) { const a = re[i], b = im[i]; re[i] = (a * hr[i] - b * hi[i]) * n; im[i] = (a * hi[i] + b * hr[i]) * n; } fft(re, im, true);
    return re;
  });
}
