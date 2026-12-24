/*
 * Der Trailer zum 1. Januar 2027: macht neugierig, erklärt nichts. 100 Schläge je
 * Minute, 44 Schläge. Alle Nahaufnahmen sind Ausschnitte echter Bildschirme, so
 * eng, dass niemand die App erkennt. Kein Wort davon, dass es eine App ist.
 */
const B = .6, T = (b) => b * B;
ctaWort.textContent = "Jetzt folgen"; reihe.children[1].textContent = "Bald.";
reihe.insertBefore(reihe.children[1], reihe.children[0]); // erst "Bald.", dann der Knopf
reihe.children[0].style.fontSize = `${104 * E}px`; reihe.children[0].style.fontWeight = 600; reihe.style.marginTop = `${70 * E}px`;
const nah = document.createElement("div"); nah.style.cssText = `inset:0;visibility:hidden;perspective:${1500 * E}px;overflow:hidden;background:#05070a`; $("buehne").insertBefore(nah, $("saetze"));
const blitz = document.createElement("div"); blitz.style.cssText = "inset:0;visibility:hidden;background:radial-gradient(90% 60% at 50% 45%,#dff5fd,#96d8f0 45%,rgba(30,127,168,.6))"; $("buehne").insertBefore(blitz, $("saetze"));

/* ---------- Nahaufnahmen: Bild, Mitte in Bildpunkten der App, sichtbare Breite, Fahrt, Kippung ---------- */
const MOTIV = {
  ring: ["neu-ring", 268, 400, 230], ring2: ["neu-ring", 110, 480, 190], ring3: ["neu-ring", 200, 462, 330],
  schlaf: ["lang-schlafseite", 125, 250, 185], schlaf2: ["lang-schlafseite", 280, 210, 170], phasen: ["lang-schlafseite", 190, 868, 160],
  brust: ["kater-3", 90, 590, 150], beine: ["kater-3", 90, 730, 200], essen: ["+haehnchen-curry-reis.jpg", 195, 195, 215], essen2: ["+haehnchen-curry-reis.jpg", 230, 215, 150],
  netz: ["lang-balance", 195, 300, 260], mond: ["neu-abend-1", 290, 165, 210], sonne: ["neu-morgen-1", 195, 712, 106], bogen: ["bereitschaft", 262, 150, 150],
};
const HOEHE = { "neu-ring": 1400, "lang-schlafseite": 1900, "kater-3": 1500, "neu-rezepte": 1400, "lang-balance": 1900, "neu-abend-1": 844, "neu-morgen-1": 844, bereitschaft: 800 };
const bilder = {}; for (const [k, [n]] of Object.entries(MOTIV)) { const i = n[0] === "+" ? Object.assign(new Image(), { src: `${FOTO}rezepte/${n.slice(1)}` }) : bild(n); bereit.push(i.decode()); i.style.cssText = "position:absolute;left:0;top:0;width:390px;transform-origin:0 0;visibility:hidden"; i.style.height = HOEHE[n] ? `${HOEHE[n]}px` : "auto"; nah.append(i); bilder[k] = i; }
const rand = document.createElement("div"); rand.style.cssText = "position:absolute;inset:0;background:radial-gradient(70% 52% at 50% 48%,transparent 40%,rgba(5,7,10,.94) 100%)"; nah.append(rand);
/** Ab Schlag, Motiv, Fahrt x, Fahrt y, Zoom von, Zoom bis, Kippung y, Kippung z */
const SCHNITT = [
  [16, "ring", -34, 16, 1, 1.25, 24, -8], [17, "mond", 20, 6, 1.5, 1.05, -16, 4],
  [19.5, "brust", 0, 14, 1, 1.18, -26, 6], [20, "essen", 24, 0, 1.3, 1.1, 18, -5], [20.5, "schlaf", 0, 20, 1.05, 1.3, -22, 8], [21, "sonne", 0, 0, 1, 1.25, 0, 0], [21.5, "netz", -10, 0, .9, 1.35, 26, -10],
  [23.5, "bogen", 14, 8, 1.2, 1, -24, -6], [24, "phasen", -60, 0, 1.1, 1.15, 28, 4], [24.5, "ring2", 0, -30, 1.1, 1.3, -20, 10], [25, "schlaf2", -18, 10, 1.3, 1.05, 18, -8],
  [25.5, "beine", 0, -20, 1.1, 1.2, -18, 0], [25.75, "essen2", 0, 0, 1, 1.2, 14, 6], [26, "mond", 0, 0, 1, 1.2, -12, 0], [26.25, "ring", 0, 0, 1.3, 1.1, 20, 12], [26.5, "netz", 0, 0, 1.4, 1.2, -20, 0], [26.75, "sonne", 0, 0, 1.3, 1.5, 0, 0], [27, "bogen", 0, 0, 1, 1.2, 22, -10], [27.25, "schlaf", 0, 0, 1.2, 1.4, -16, 6], [27.5, "ring3", 0, 0, .7, 1.25, 0, 40], [28, null],
];
const WORTE = [[18, 19.5], [22, 23.5]];

const m = { x: W / 2, y: H * .44, mitte: true };
const SAETZE = [
  satz(["1. *Januar.*"], { ab: T(.6), bis: T(3), px: 128, ...m }),
  satz(["Jedes Jahr", "derselbe *Plan.*"], { ab: T(3.7), bis: T(6.6), px: 122, schritt: .13, ...m }),
  satz(["Dieses Mal", "ist etwas", "_*anders.*_"], { ab: T(12.2), bis: T(15.25), px: 148, schritt: .17, ...m }),
  satz(["Er *plant.*", "Er *coacht.*"], { ab: T(18) - .06, bis: T(18.95), px: 176, schritt: .04, ...m }),
  satz(["Er denkt", "*mit.*"], { ab: T(22) - .06, bis: T(22.9), px: 210, schritt: .04, ...m }),
  satz(["Und er ist", "_*fast_ _da.*_"], { ab: T(28.6), bis: T(31), px: 150, schritt: .2, ...m }),
];
// Die Jahre laufen immer schneller durch, 2027 bleibt stehen
const JAHRE = [[7, "2022"], [8, "2023"], [8.75, "2024"], [9.3, "2025"], [9.7, "2026"], [10, "2027"]];
const jahr = document.createElement("div"); jahr.style.cssText = `left:0;right:0;top:${H * .44}px;text-align:center;font-size:${330 * E}px;line-height:1;letter-spacing:-.065em;font-variant-numeric:tabular-nums;visibility:hidden`; $("buehne").insertBefore(jahr, $("saetze"));

function zeige(t) {
  const b = t / B; sctx.clearRect(0, 0, W, H);
  const herz = [0, 1, 2, 3, 4, 5, 6].reduce((s, z) => (b >= z && b < z + 1 ? Math.exp(-(b - z) * 4) + (b >= z + .3 ? .6 * Math.exp(-(b - z - .3) * 5) : 0) : s), 0);
  licht(50, 44, b < 16 ? .08 + herz * .22 + .3 * teil(b, 10, 10.1) * (1 - teil(b, 10.1, 13)) + .35 * teil(b, 12, 15.4) * (1 - teil(b, 15.4, 15.5)) : b < 28 ? .5 : .06 + .55 * teil(b, 30.5, 34) + .3 * (b >= 34 ? Math.exp(-(b - 34) * 1.2) : 0));
  stoss(t, [[T(10), 1.6], [T(16), 2], [T(17), 1], [T(18), 1.6], [T(22), 1.6], [T(28), 1], [T(34), 2]]);
  for (const s of SAETZE) s(t);

  // Punkte: erst Staub, dann ein Strudel vor dem Einschlag
  if (b < 15.5) dMalen(sctx, { ox: W / 2, oy: H * .44, m: 1.2 * E, form: 0, weit: W * mix(1.15, .55, sanft(teil(b, 11.5, 15.5))), t, hell: .16 + herz * .16 + .6 * teil(b, 11.5, 15.4), dreh: t * .12 + rein(teil(b, 11, 15.5)) * 5, korn: 1 });

  // Jahre
  { let j = -1; JAHRE.forEach(([z], i) => { if (b >= z) j = i; }); const an = j >= 0 && b < 12.1;
    zeigen(jahr, an ? 1 - rein(teil(b, 11.7, 12.05)) : 0);
    if (an) { const [z, text] = JAHRE[j], neu = j === 5, k = raus(teil(b, z, z + (neu ? .9 : .5))); jahr.textContent = text; jahr.style.fontWeight = neu ? 600 : 300; jahr.style.color = neu ? "#96d8f0" : `rgba(238,246,250,${.85 - .5 * teil(b, z, z + .9)})`;
      jahr.style.textShadow = neu ? `0 0 ${90 * E}px rgba(150,216,240,.7)` : "none"; jahr.style.transform = `translateY(-50%) scale(${neu ? mix(1.7, 1, k) + (b - z) * .02 : mix(1.14, 1, k)})`; jahr.style.filter = k < .98 ? `blur(${((1 - k) * (neu ? 26 : 12) * E).toFixed(1)}px)` : "none"; } }

  // Schnitte
  const i = SCHNITT.findLastIndex(([z]) => b >= z), s = SCHNITT[i], text = WORTE.some(([a, z]) => b >= a && b < z), da = s && s[1] && !text;
  zeigen(nah, da ? 1 : 0); for (const e of Object.values(bilder)) e.style.visibility = "hidden";
  if (da) { const [z, n, fx, fy, za, zb, ky, kz] = s, bis = Math.min(SCHNITT[i + 1][0], ...WORTE.map(([a]) => (a > z ? a : 99))), k = teil(b, z, bis), [, cx, cy, sicht] = MOTIV[n], e = bilder[n], g = W / sicht * mix(za, zb, k) * 1.12, ruck = Math.exp(-(b - z) * 9);
    e.style.visibility = "visible"; e.style.transform = `translate(${W / 2}px,${H * .48}px) rotateY(${ky * (1 - k * .5)}deg) rotateZ(${kz * (1 - k * .4)}deg) scale(${g * (1 + ruck * .12)}) translate(${-(cx + fx * (k - .5))}px,${-(cy + fy * (k - .5))}px)`;
    e.style.filter = `brightness(${1.15 + ruck * 1.3}) contrast(1.08) saturate(1.2)${ruck > .06 ? ` blur(${(ruck * 9 * E).toFixed(1)}px)` : ""}`; }
  // Weisser Einschlag
  { let h = 0; for (const [z, g] of [[10, .35], [16, .9], [28, .5], [34, .8]]) if (b >= z && b < z + 1.5) h = Math.max(h, g * Math.exp(-(b - z) * 6)); zeigen(blitz, h < .01 ? 0 : h); }
  schluss(t, T(34), { vor: 2.1 });
  $("blende").style.opacity = teil(b, 43.1, 43.9);
}
spielen(T(44), zeige);
