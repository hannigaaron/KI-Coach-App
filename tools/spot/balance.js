/*
 * "Was kommt bei dir zu kurz?" Ruhig, Klavier, 84 Schläge je Minute,
 * 42 Schläge. Alle Zeiten in Schlägen, dieselben wie in stuecke.mjs.
 */
const B = 60 / 84, T = (b) => b * B;

// Die fünf Bereiche der App, in ihren Farben. `aus` ist der Schlag, auf dem einer weg ist.
const BEREICHE = [["Karriere", "66,186,211", 99], ["Fitness", "46,195,121", 5], ["Wellbeing", "156,169,232", 11], ["Me Time", "194,156,232", 9], ["Familie", "229,145,201", 7]].map(([name, farbe, aus]) => ({ name, farbe, aus }));
const ANFANG = [.72, .8, .78, .74, .82], ENDE = [.8, .88, .86, .84, .9];

const bal = telefon(); bal.ebene("balance"); bal.status("12:20");
const kal = telefon(); kal.ebene("kalender-nach"); kal.status("12:20");
const ME = [62, 683, 310, 53], block = document.createElement("div"); block.className = "block";
block.style.cssText = `left:${ME[0]}px;top:${ME[1] + 44}px;width:${ME[2]}px;height:${ME[3]}px;overflow:hidden;border-radius:9px`;
{ const i = bild("kalender-me"); bereit.push(i.decode()); i.style.cssText = `left:${-ME[0]}px;top:${-ME[1]}px;width:390px;height:800px;max-width:none`; block.append(i); }
const blockLicht = document.createElement("div"); blockLicht.style.cssText = "position:absolute;inset:0;background:#c29ce8;mix-blend-mode:screen"; block.append(blockLicht); kal.schirm.append(block);

const seitlich = { px: hoch ? 122 : 116, x: hoch ? W / 2 : W * .085, y: hoch ? H * .2 : H / 2, mitte: hoch, schritt: .11 };
const SAETZE = [
  satz(["Was kommt bei dir", "*zu kurz?*"], { ab: .25, bis: T(3.7), px: hoch ? 108 : 150, x: W / 2, y: H / 2, mitte: true, schritt: .12 }),
  satz(["Erst der *Sport.*"], { ab: T(5) - .05, bis: T(6.7), ...seitlich }),
  satz(["Dann die *Familie.*"], { ab: T(7) - .05, bis: T(8.7), ...seitlich, px: hoch ? 112 : 98 }),
  satz(["Dann *du.*"], { ab: T(9) - .05, bis: T(10.7), ...seitlich }),
  satz(["Am Ende", "*die Kraft.*"], { ab: T(11) - .05, bis: T(12.6), ...seitlich }),
  satz(hoch ? ["Und du merkst es", "*zu spät.*"] : ["Und du merkst es *zu spät.*"], { ab: T(13), bis: T(15.5), px: hoch ? 112 : 128, x: W / 2, y: H / 2, mitte: true, schritt: .1 }),
  erklaeren({ ab: T(16) - .05, bis: T(21.5), seite: 1, zeilen: ["daevo sieht,", "was *fehlt.*"], unter: ["Dein Kalender und deine Einträge", "zeigen, wofür Zeit da war."] }),
  erklaeren({ ab: T(22) - .05, bis: T(27.4), seite: -1, zeilen: ["Und schafft", "_*Platz*_ dafür."], unter: ["Ein Termin mit Uhrzeit,", "genau dort, wo du frei hast."] }),
  satz(hoch ? ["Für alles, was", "dir _*wichtig*_ ist."] : ["Für alles,", "was dir", "_*wichtig*_ ist."], { ab: T(28), bis: T(31.4), ...seitlich, px: hoch ? 118 : 132, schritt: .09 }),
];

function zeige(t) {
  const b = t / B, puls = b >= 18 && b < 34 ? Math.exp(-((b % 1) * B) * 6) * (b >= 28 ? 1 : .5) : 0;
  const farbe = b < 13 ? "58,84,120" : b >= 22 && b < 27.6 ? "104,72,150" : "38,130,172";
  const l = lauf(b, [[0, [50, 50, .16]], [4, [66, 52, .42]], [12, [66, 52, .16]], [13, [50, 50, .1]], [15.6, [50, 50, .08]], [16.6, [70, 50, .55], raus], [21, [70, 50, .5]], [23, [30, 50, .55]], [27, [30, 50, .5]], [28.4, [66, 52, .8], raus], [31.5, [60, 50, .5]], [33.5, [50, 46, .3]], [34.4, [50, 42, .75], raus], [42, [50, 42, .4]]]);
  licht(hoch ? 50 : l[0], hoch && b > 4 && b < 32 ? 62 : l[1], l[2] + puls * .07, farbe);
  stoss(t, [[T(16), 1], [T(28), 1.6], [T(34), 1.6]]);
  for (const s of SAETZE) s(t);

  sctx.clearRect(0, 0, W, H);
  // Das Netz: erst voll, dann verliert es einen Bereich nach dem anderen, am Ende füllt es sich
  const N = { x: hoch ? W / 2 : W * .74, y: hoch ? H * .56 : H * .53, r: (hoch ? 360 : 360) * E, schrift: hoch ? 46 : 42 };
  if (b > 3.6 && b < 13.4) {
    const werte = BEREICHE.map((x, i) => mix(ANFANG[i] * raus(teil(b, 3.7 + i * .12, 4.7 + i * .12)), .1 + .02 * i, sanft(teil(b, x.aus, x.aus + 1.3))) + (i === 0 ? .2 * teil(b, 5, 12) : 0));
    BEREICHE.forEach((x) => { x.sicht = 1 - .72 * sanft(teil(b, x.aus + .2, x.aus + 1.4)); x.glut = b >= x.aus ? Math.exp(-(b - x.aus) * 2.4) : 0; });
    netz(sctx, { ...N, r: N.r * mix(1, 1.05, teil(b, 4, 13)), bereiche: BEREICHE, werte, an: BEREICHE.map(() => 1), hell: teil(b, 3.6, 4.4) * (1 - teil(b, 12.6, 13.3)) });
  }
  if (b > 27.6 && b < 32.6) {
    BEREICHE.forEach((x, i) => { x.sicht = 1; x.glut = b >= 28 + i * .5 ? Math.exp(-(b - 28 - i * .5) * 1.4) : 0; });
    const weg = rein(teil(b, 31.2, 32.4));
    netz(sctx, { ...N, r: N.r * (1 + puls * .015 + weg * 1.4), bereiche: BEREICHE, werte: ENDE.map((v, i) => mix(.12, v, feder(teil(b, 28 + i * .5, 29.6 + i * .5)))), an: BEREICHE.map(() => 1), hell: teil(b, 27.6, 28) * (1 - weg), puls: Math.exp(-Math.max(0, b - 30) * .8) * (b >= 30 ? 1 : 0) });
  }

  auftritt(bal, t, T(16), T(21.6), 1, { nah: 1 + (hoch ? .05 : .16) * sanft(teil(b, 18.3, 20)), y: -(hoch ? 0 : 130) * sanft(teil(b, 18.3, 20)) });
  auftritt(kal, t, T(22), T(27.6), -1, { nah: 1 + (hoch ? .05 : .14) * sanft(teil(b, 23, 25)), y: -(hoch ? 70 : 210) * sanft(teil(b, 23, 25)) });
  const bk = feder(teil(b, 24, 25)), glut = teil(b, 24, 24.15) * (1 - .5 * sanft(teil(b, 25, 27)));
  zeigen(block, teil(b, 24, 24.1)); block.style.transform = `translateX(${(1 - bk) * -190}px) scale(${mix(1.2, 1.04, bk)})`; blockLicht.style.opacity = .4 * glut;
  block.style.boxShadow = `0 0 ${70 * glut}px rgba(194,156,232,${.9 * glut}),0 0 0 1.5px rgba(194,156,232,${glut})`;
  schluss(t, T(34), { vor: T(2.5) });
  $("blende").style.opacity = 0;
}
spielen(T(42), zeige);
