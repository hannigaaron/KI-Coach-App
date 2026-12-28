/*
 * "Nur noch eins." Lo-Fi, 80 Schläge je Minute, 34 Schläge. Die Uhr läuft,
 * der Daumen auch. Dann ein Abend mit Plan und der Schlafindex der App.
 */
const B = 60 / 80, T = (b) => b * B;
ctaWort.textContent = "Schlaf besser";
/* ---------- Der Strom aus Videos: Farbflächen, keine fremden Inhalte ---------- */
const strom = telefon(); const FARBEN = [["#7a2d4e", "#2a1230"], ["#2c5a78", "#0f2433"], ["#7c5a1f", "#2f1d0c"], ["#3a6b48", "#10261a"], ["#5a3c86", "#1b1231"], ["#8a3a2a", "#2d110d"]];
const clips = Array.from({ length: 26 }, (_, i) => { const e = document.createElement("div"), [a, b] = FARBEN[i % 6]; e.style.cssText = `position:absolute;left:0;top:0;width:390px;height:844px;background:radial-gradient(90% 60% at ${20 + zufall() * 60}% ${20 + zufall() * 50}%,${a},${b})`;
  e.innerHTML = `<div style="position:absolute;right:16px;bottom:150px;display:grid;gap:22px">${'<div style="width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,.22)"></div>'.repeat(4)}</div><div style="position:absolute;left:18px;bottom:96px;width:${150 + zufall() * 90}px;height:13px;border-radius:9px;background:rgba(255,255,255,.4)"></div><div style="position:absolute;left:18px;bottom:68px;width:${190 + zufall() * 70}px;height:11px;border-radius:9px;background:rgba(255,255,255,.2)"></div><div style="position:absolute;left:50%;top:46%;margin:-38px;width:76px;height:76px;border-radius:50%;background:rgba(255,255,255,.14);display:grid;place-items:center"><div style="margin-left:7px;border:solid transparent;border-width:17px 0 17px 27px;border-left-color:rgba(255,255,255,.75)"></div></div>`; strom.schirm.append(e); return e; });
const uhr = strom.status("23:41"); uhr.parentElement.style.zIndex = 3; uhr.parentElement.style.background = "none";
const schl = telefon(); schl.ebene("neu-abend"); schl.status("21:40");

const grossUhr = (t) => { const b = t / B, m = lauf(b, [[0, [23 * 60 + 41]], [3, [24 * 60 + 26]], [6, [25 * 60 + 12]], [9.6, [26 * 60 + 38]]].map(([x, v]) => [x, v, (k) => k]))[0]; const h = Math.floor(m / 60) % 24; return `${h}:${String(Math.floor(m % 60)).padStart(2, "0")}`; };
const q = { px: hoch ? 116 : 128, x: hoch ? W / 2 : W * .085, y: hoch ? H * .19 : H * .6, mitte: hoch };
const SAETZE = [
  satz(["Nur noch *eins.*"], { ab: T(.6), bis: T(3), ...q }), satz(["Noch *eins.*"], { ab: T(3.6), bis: T(6), ...q }), satz(["Okay. *Letztes.*"], { ab: T(6.6), bis: T(9.7), ...q }),
  satz(hoch ? ["Und morgen", "*müde.*"] : ["Und morgen *müde.*"], { ab: T(10.6), bis: T(13.2), px: hoch ? 150 : 170, x: W / 2, y: H / 2, mitte: true, schritt: .12 }),
  erklaeren({ ab: T(14) - .05, bis: T(19.4), seite: 1, zeilen: ["Dein Abend", "mit _*Plan.*_"], unter: ["daevo meldet sich 90 Minuten", "vor deiner Schlafenszeit."] }),
  satz(["Am Morgen siehst du,", "wie es *war.*"], { ab: T(20), bis: T(25.4), px: hoch ? 88 : 74, x: hoch ? W / 2 : W * .085, y: hoch ? H * .17 : H / 2, mitte: hoch }),
];
const TEILE5 = [["Dauer", "142,211,240", 44, 45], ["Rhythmus", "243,207,142", 20, 20], ["Ruhe", "243,164,187", 15, 15], ["Tiefschlaf", "116,219,176", 10, 10], ["REM", "196,178,244", 10, 10]];

function zeige(t) {
  const b = t / B, tief = b < 10.2;
  licht(hoch ? 50 : lauf(b, [[0, [68]], [10, [68]], [14, [70]], [20, [68]], [28, [50]]])[0], hoch ? 62 : 50, lauf(b, [[0, [.5]], [9.8, [.75]], [10.1, [.04]], [13.4, [.06]], [14.5, [.6]], [20, [.5]], [27, [.5]], [28, [.8], raus], [34, [.4]]])[0], tief ? "120,40,60" : b < 20 ? "60,64,150" : "70,90,170");
  stoss(t, [[T(10), 1.4], [T(20), 1], [T(28), 1.6]]);
  for (const s of SAETZE) s(t);
  // Der Strom: der Daumen wird schneller
  const weit = b < 0 ? 0 : 22 * Math.pow(teil(b, 0, 10), 1.5), i0 = Math.floor(weit), fr = sanft(klemme((weit - i0) * mix(3, 1.2, teil(b, 0, 9))));
  clips.forEach((e, i) => { const p = i - i0 - fr; e.style.visibility = tief && Math.abs(p) < 1 ? "visible" : "hidden"; e.style.transform = `translateY(${p * 844}px)`; });
  uhr.textContent = grossUhr(t);
  const X = hoch ? 0 : W * .19, k = raus(teil(b, 0, 1.2)), ab = teil(b, 9.96, 10.06);
  stellen(strom, tief ? [X, (hoch ? H * .2 : 0) + (1 - k) * 300 * E, (hoch ? 1.42 : 1.1) * (1 + b * .012), 4, hoch ? Math.sin(b * .5) * 4 : -14 + b * .5, Math.sin(b * .7) * 1.2] : [0, 0, 1], tief ? k * (1 - ab) : 0);
  sctx.clearRect(0, 0, W, H);
  if (tief) wort(sctx, grossUhr(t), hoch ? W / 2 : W * .085, hoch ? H * .3 : H * .36, hoch ? 170 : 230, { farbe: "255,214,214", hell: teil(b, .1, .6) * (1 - ab), fett: 300, links: !hoch, eng: -.05 });
  auftritt(schl, t, T(14), T(19.6), 1);
  // Der Schlafindex, Bogen für Bogen wie in der App
  if (b > 19.8 && b < 26.4) {
    const x = hoch ? W / 2 : W * .71, y = hoch ? H * .56 : H * .5, r = (hoch ? 330 : 290) * E, dick = 38 * E, weg = rein(teil(b, 25.2, 26.2)), s = 1 + weg * 1.2; let von = .012, summe = 0;
    // Vier Glocken im Ton, Tiefschlaf und REM teilen sich die letzte
    TEILE5.forEach(([name, f, wert, max], n) => { const i = Math.min(n, 3), l = max / 100 - .024, a = raus(teil(b, 20.3 + i, 21.6 + i)); bogen(sctx, x, y, r * s, dick, von, von + l, "38,48,60", { hell: .8 * teil(b, 19.8, 20.4) * (1 - weg) }); bogen(sctx, x, y, r * s, dick, von, von + l * a * wert / max, f, { hell: 1 - weg, glut: (14 + 50 * Math.exp(-Math.max(0, b - 20.3 - i) * 1.5)) * E }); summe += wert * a; von += max / 100;
      const reihe = n < 3 ? 0 : 1, lx = x + (reihe ? (n - 3.5) * 290 : (n - 1) * 290) * E, ly = y + r + (110 + reihe * 66) * E; wort(sctx, `${name} ${Math.round(wert * a)}`, lx, ly, 40, { farbe: f, hell: teil(b, 20.3 + i, 20.8 + i) * (1 - weg), fett: 500 }); });
    wort(sctx, String(Math.round(summe)), x, y, 260, { hell: teil(b, 20.2, 20.6) * (1 - weg), fett: 300, eng: -.06 }); wort(sctx, "Schlafindex", x, y - 150 * E, 34, { farbe: "160,178,192", hell: teil(b, 20.2, 20.6) * (1 - weg), fett: 500, eng: 0 });
  }
  schluss(t, T(28), { vor: T(2) });
  $("blende").style.opacity = b >= 9.98 && b < 10.4 ? 1 - teil(b, 10.1, 10.4) : 0;
}
spielen(T(34), zeige);
