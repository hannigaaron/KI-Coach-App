/*
 * "Sag's einfach." UK Garage, 130 Schläge je Minute, 52 Schläge. Drei Sätze
 * und die Antworten, die der Regelweg der App in der Demo darauf gab
 * (aufnehmen.cjs runde2), bei Magnesium um den Hinweis auf den Browser gekürzt.
 */
const B = 60 / 130, T = (b) => b * B;
ctaWort.textContent = "Jetzt ausprobieren";
const RUNDEN = [
  [2, "Zwei Eier, zwei Scheiben Vollkornbrot und 200 g Skyr", '<b class="blau">Eingetragen.</b><br>116 g Ei, 166 kcal<br>90 g Vollkornbrot, 189 kcal<br>200 g Skyr, 126 kcal<hr><b>481 kcal und 43 g Protein</b>', "40,130,96"],
  [13, "Wann passt heute ein Training rein?", 'Wenn du trainieren willst, ist <b class="blau">16:00 bis 17:00</b> frei.', "38,130,172"],
  [24, "Erinnere mich um 21 Uhr an Magnesium", '<b class="blau">Erinnerung angelegt.</b><br>Magnesium, täglich, 21:00', "104,72,150"],
].map(([ab, frage, antwort, farbe]) => { const w = frage.split(" "), e = blase(w.map((x) => `<span>${x}</span>`).join(" "), { eigen: true, px: hoch ? 62 : 58, breite: hoch ? 900 : 1080 }), a = blase(antwort, { px: hoch ? 50 : 44, breite: hoch ? 860 : 900 }); return { ab, e, a, w: [...e.querySelectorAll("span")], farbe }; });
const SAETZE = [satz(["Sag's *einfach.*"], { ab: .05, bis: T(1.7), px: hoch ? 146 : 200, x: W / 2, y: H / 2, mitte: true }), satz(hoch ? ["Reden wie *immer.*", "_*daevo*_ macht den Rest."] : ["Reden wie *immer.* _*daevo*_ macht den Rest."], { ab: T(35), bis: T(37.2), px: hoch ? 92 : 88, x: W / 2, y: H / 2, mitte: true })];
function zeige(t) {
  const b = t / B, r = RUNDEN.filter((x) => b >= x.ab - .1).pop(), an = (b >= 2 && b < 35) || (b >= 40 && b < 50), puls = an ? Math.exp(-(((b + .5) % 1) * B) * 8) * .5 + Math.exp(-((b % 2) * B) * 8) : 0;
  licht(50, hoch ? 60 : 50, lauf(b, [[0, [.3]], [2, [.45]], [34, [.5]], [37, [.2]], [40, [.85], raus], [52, [.4]]])[0] + puls * .08, b > 34.8 || !r ? "38,130,172" : r.farbe);
  stoss(t, [...RUNDEN.map((x) => [T(x.ab + 5), 1.4]), [T(35), 1], [T(40), 2.2]]);
  for (const s of SAETZE) s(t);
  sctx.clearRect(0, 0, W, H);
  let laut = 0;
  for (const x of RUNDEN) {
    const u = b - x.ab, da = u > -.1 && u < 11; x.e.style.visibility = x.a.style.visibility = da ? "visible" : "hidden"; if (!da) continue;
    const spricht = u < 4.4, k = raus(teil(u, -.1, .7)), hin = sanft(teil(u, 4.3, 5.1)), weg = rein(teil(u, 9.9, 10.8)); if (spricht) laut = 1;
    x.w.forEach((s, i) => { const o = teil(u, .3 + i / x.w.length * 3.7, .5 + i / x.w.length * 3.7); s.style.opacity = o; s.style.color = o < 1 ? "#96d8f0" : ""; });
    const mitteY = H * (hoch ? .36 : .36), obenY = H * (hoch ? .24 : .13);
    x.e.style.top = `${mix(mitteY, obenY, hin)}px`; x.e.style.opacity = k * (1 - weg); x.e.style.transform = `translate(${mix(0, hoch ? 40 : 120, hin) * E}px,${(1 - k) * 90 * E - weg * 200 * E}px) scale(${mix(1, hoch ? .82 : .74, hin)})`; x.e.style.transformOrigin = "100% 0";
    const f = feder(teil(u, 5, 6)); x.a.style.top = `${H * (hoch ? .43 : .4)}px`; x.a.style.opacity = teil(u, 5, 5.12) * (1 - weg); x.a.style.transform = `translate(${-(hoch ? 40 : 120) * E}px,${(1 - f) * 120 * E - weg * 260 * E}px) scale(${mix(.8, 1.06, f) + (u - 5) * .003})`;
    x.a.style.transformOrigin = "0 0"; x.a.style.boxShadow = `inset 0 0 0 1.5px rgba(150,216,240,.3),0 40px 90px -40px #000,0 0 ${110 * Math.exp(-Math.max(0, u - 5) * .9) * teil(u, 5, 5.1)}px rgba(${x.farbe},1)`;
    // Die Stimme: Balken, so lange gesprochen wird
    const n = hoch ? 34 : 56, hell = teil(u, 0, .4) * (1 - teil(u, 4.2, 4.8)); if (hell > 0) { sctx.save(); sctx.globalAlpha = hell; sctx.fillStyle = "#96d8f0"; sctx.shadowColor = "#96d8f0"; sctx.shadowBlur = 18 * E; for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) / n, a = Math.abs(Math.sin(t * 11 + i * .9) * .5 + Math.sin(t * 17.3 + i * 1.7) * .3 + Math.sin(t * 6.1 - i * .5) * .35) * Math.exp(-q * q * 7) * (.55 + .45 * Math.sin(t * 5.2) ** 2), h = (14 + a * (hoch ? 320 : 240)) * E, X = W / 2 + q * W * (hoch ? .86 : .62); sctx.beginPath(); sctx.roundRect(X - 6 * E, H * (hoch ? .66 : .72) - h / 2, 12 * E, h, 6 * E); sctx.fill(); } sctx.restore(); }
  }
  schluss(t, T(40), { vor: T(2.8) });
  $("blende").style.opacity = 0;
}
spielen(T(52), zeige);
