/*
 * "Guten Morgen." Hell und offen, 96 Schläge je Minute, 40 Schläge.
 * Die Sonne geht auf, dann das Briefing der App, Karte für Karte.
 */
const B = 60 / 96, T = (b) => b * B;
ctaWort.textContent = "Starte wacher";
const himmel = document.createElement("div"); himmel.style.cssText = "inset:0"; $("buehne").insertBefore(himmel, raum);
const tels = [1, 2, 3].map((n) => { const x = telefon(); x.ebene(`neu-morgen-${n}`); x.status("6:40"); return x; });
const m = { x: W / 2, y: H / 2, mitte: true }, unten = { x: W / 2, y: H * (hoch ? .15 : .115), mitte: true };
const SAETZE = [
  satz(["Guten _*Morgen.*_"], { ab: T(2), bis: T(6), px: hoch ? 128 : 170, x: W / 2, y: H * (hoch ? .6 : .67), mitte: true, schritt: .18 }),
  satz(["Kein *Scrollen.*"], { ab: T(7) - .05, bis: T(8.8), px: hoch ? 134 : 180, ...m }), satz(["Kein *Grübeln.*"], { ab: T(9.5) - .05, bis: T(11.3), px: hoch ? 134 : 180, ...m }),
  satz(["Was zuerst *zählt.*"], { ab: T(12), bis: T(16), px: hoch ? 98 : 104, ...unten }), satz(["Wann du _*frei*_ hast."], { ab: T(16.6), bis: T(20), px: hoch ? 98 : 104, ...unten }), satz(["Was heute *ansteht.*"], { ab: T(20.6), bis: T(25.2), px: hoch ? 98 : 104, ...unten }),
  satz(hoch ? ["Erst wissen.", "Dann _*losgehen.*_"] : ["Erst wissen. Dann _*losgehen.*_"], { ab: T(25.8), bis: T(28), px: hoch ? 124 : 126, ...m }),
];
function zeige(t) {
  const b = t / B, an = (b >= 12 && b < 25) || (b >= 30 && b < 38), puls = an ? Math.exp(-((b % 1) * B) * 6) : 0;
  // Die Sonne: steigt über den unteren Rand, danach nur noch ihr Schein
  const auf = sanft(teil(b, 0, 6.5)), rest = 1 - .72 * sanft(teil(b, 6.4, 8)), zu = 1 - teil(b, 27, 29.5), y = mix(118, 82, auf);
  himmel.style.background = `radial-gradient(${hoch ? "120% 60%" : "80% 100%"} at 50% ${y}%,rgba(255,214,150,${.95 * auf * rest * zu}),rgba(238,140,96,${.6 * auf * rest * zu}) 22%,rgba(140,70,120,${.4 * auf * rest * zu}) 46%,rgba(30,60,96,${.35 * auf * zu}) 70%,transparent 92%)`;
  licht(50, 46, lauf(b, [[0, [0]], [11.8, [.05]], [12, [.5], raus], [25, [.45]], [28, [.3]], [30, [.8], raus], [40, [.4]]])[0] + puls * .08, b < 27 ? "170,110,52" : "38,130,172");
  stoss(t, [[T(12), 1.6], [T(16.5), .8], [T(20.5), .8], [T(30), 1.8]]);
  for (const s of SAETZE) s(t);
  sctx.clearRect(0, 0, W, H);
  if (b < 6.6) { const k = raus(teil(b, .3, 2)); wort(sctx, "6:40", W / 2, H * (hoch ? .42 : .4) + (1 - k) * 60 * E, hoch ? 330 : 400, { fett: 300, hell: k * (1 - teil(b, 5.9, 6.4)), eng: -.06, farbe: "255,244,226" }); }
  // Drei Karten des Briefings als Reihe, die weiterrückt
  const ri = lauf(b, [[11.6, [-1.3]], [12.6, [0], raus], [16.2, [0]], [17, [1], raus], [20.2, [1]], [21, [2], raus], [30, [2]]])[0], weg = rein(teil(b, 24.6, 25.8));
  tels.forEach((x, i) => { const d = i - ri, a = Math.abs(d), da = b > 11.5 && b < 25.9; stellen(x, [d * (hoch ? W * .78 : W * .27), (hoch ? H * .13 : H * .17) + a * 26 * E + weg * H, (hoch ? 1.5 : 1.12) * (1 - Math.min(1.4, a) * .16) * (1 + puls * .004), 2, clamp3(-d * 24), 0], da ? klemme(2.4 - a) : 0); x.el.style.filter = `brightness(${mix(1, .42, Math.min(1, a))})`; x.el.style.zIndex = 5 - Math.round(a); });
  schluss(t, T(30), { vor: T(2.4) });
  $("blende").style.opacity = 1 - teil(b, 0, .8);
}
function clamp3(v) { return Math.max(-34, Math.min(34, v)); }
spielen(T(40), zeige);
