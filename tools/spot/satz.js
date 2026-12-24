/*
 * Der Werbefilm, 30 Sekunden, komplett gerechnet. `zeige(t)` stellt das Bild zu
 * jeder Zeit her, ohne Uhr und ohne echten Zufall: so lässt er sich Bild für
 * Bild aufnehmen, und jeder Lauf ergibt denselben Film.
 *
 * Takt: 96 Schläge je Minute, ein Schlag 0,625 s, 48 Schläge. Alle Schnitte
 * liegen auf einem Schlag, `ton.mjs` rechnet mit denselben Zeiten.
 *
 * Die Bildschirme sind Aufnahmen der echten App mit Beispieldaten.
 */
const B = 0.625;
/* ---------- Aufbau ---------- */
// Gedanken: Text, Ort im Raum (Anteil der halben Breite und Höhe), Tiefe, Zeit
const GEDANKEN = [
  ["Was esse ich heute?", -.46, -.34, 60, 2.5], ["Steuer bis Freitag", .5, .3, -120, 2.5 + B], ["Training. Aber wann?", .34, -.42, 160, 2.5 + 1.5 * B],
  ["Mama zurückrufen", -.52, .36, -60, 2.5 + 2 * B], ["Zu wenig Protein", .02, .55, 120, 2.5 + 2.25 * B], ["Schlaf ich genug?", -.1, -.62, -200, 2.5 + 2.5 * B],
  ["Angebot fertig machen", .56, -.08, -260, 2.5 + 2.75 * B], ["Einkaufen", -.66, .02, 200, 2.5 + 3 * B], ["Physio Termin", .24, .12, -420, 2.5 + 3.125 * B],
  ["Wasser trinken", -.26, .16, -340, 2.5 + 3.25 * B], ["Schon wieder zu spät", .52, .76, 40, 2.5 + 3.375 * B], ["Morgen wirklich", -.3, -.1, 330, 2.5 + 3.5 * B],
  ["Kundentermin 11 Uhr", .1, -.2, 60, 2.5 + 3.625 * B], ["Ab Montag", -.7, -.6, -100, 2.5 + 3.75 * B],
].map(([text, x, y, z, ab], i) => {
  const el = document.createElement("div"); el.className = "gedanke"; el.textContent = text; el.style.fontSize = `${(hoch ? 46 : 46) * E}px`; raum.append(el);
  return { el, x: x * (hoch ? .62 : .8) * W / 2 * 1.15, y: y * (hoch ? 1.02 : .86) * H / 2, z, ab, dreh: ((i * 37) % 13) - 6 };
});

const haupt = telefon();
const S = { start: haupt.ebene("start") };
S.tippen = Array.from({ length: 8 }, (_, i) => haupt.ebene(`tippen-${i + 1}`));
S.antwort = haupt.ebene("antwort");
S.heute = Array.from({ length: 31 }, (_, i) => haupt.ebene(`heute-${String(i).padStart(2, "0")}`));
S.kalender = haupt.ebene("kalender-vor");
const BLOCK = window.BLOCK || [46, 535, 332, 48];
const block = document.createElement("div"); block.className = "block";
block.style.cssText = `left:${BLOCK[0]}px;top:${BLOCK[1] + 44}px;width:${BLOCK[2]}px;height:${BLOCK[3]}px;overflow:hidden;border-radius:9px`;
{ const i = bild("kalender-nach"); bereit.push(i.decode()); i.style.cssText = `left:${-BLOCK[0]}px;top:${-BLOCK[1]}px;width:390px;height:800px;max-width:none`; block.append(i); }
const blockLicht = document.createElement("div"); blockLicht.style.cssText = "position:absolute;inset:0;background:#96d8f0;mix-blend-mode:screen"; block.append(blockLicht);
haupt.schirm.append(block);
const orbC = document.createElement("canvas"); orbC.width = 1170; orbC.height = 2400; orbC.className = "voll"; orbC.style.cssText = "left:0;top:44px;width:390px;height:800px"; haupt.schirm.append(orbC);
const octx = orbC.getContext("2d");
const uhrTel = haupt.status("12:20");

// Der Reigen: fünf Bildschirme, ein Wort je Schlag
const REIGEN = ["heute-30", "uebungen", "bereitschaft", "tag", "balance"].map((n) => { const t = telefon(); t.ebene(n); t.status("12:20"); return t; });

/* ---------- Text ---------- */
const links = hoch ? W / 2 : W * .085, tY = hoch ? H * .15 : H * .5, m = hoch;
const WORTZEIT = [8.125, 8.4375, 8.75, 9.0625, 9.375, 9.6875, 10, 10.3125];
const SAETZE = [
  satz(["*7:12* Uhr."], { ab: .12, bis: 1.12, px: hoch ? 170 : 190, x: W / 2, y: H / 2, mitte: true }),
  satz(hoch ? ["Dein Kopf", "ist schon *voll.*"] : ["Dein Kopf ist schon *voll.*"], { ab: 1.25, bis: 2.42, px: hoch ? 128 : 132, x: W / 2, y: H / 2, mitte: true }),
  satz(["Sag es *einfach.*"], { ab: 6.25, bis: 7.35, px: hoch ? 118 : 112, x: W / 2, y: hoch ? H * .8 : H * .885, mitte: true, je: [6.25, 6.4, 6.875] }),
  satz(hoch ? ["„200 g Hähnchen,", "250 g Reis", "und Brokkoli.“"] : ["„200 g", "Hähnchen,", "250 g Reis und", "Brokkoli.“"], { ab: 8, bis: 10.66, px: hoch ? 92 : 118, x: links, y: tY, mitte: m, je: WORTZEIT.map((z) => z - .08) }),
  satz(["Ein *Satz.*", "_*Eingetragen.*_"], { ab: 11.0, bis: 12.35, px: hoch ? 122 : 142, x: links, y: tY, mitte: m, je: [11.0, 11.1, 11.25 + B / 2] }),
  satz(["Kein *Suchen.*", "Keine *Tabellen.*"], { ab: 14.8, bis: 16.1, px: hoch ? 112 : 124, x: links, y: tY, mitte: m, je: [14.8, 14.88, 15.0 + B / 4, 15.08 + B / 4] }),
  satz(hoch ? ["Dein *Training* findet", "seine _*Lücke.*_"] : ["Dein *Training*", "findet seine", "_*Lücke.*_"], { ab: 16.4, bis: 20.12, px: hoch ? 98 : 116, x: links, y: hoch ? H * .12 : tY, mitte: m, je: [16.4, 16.5, 17.5, 17.6, 18.125] }),
  ...["Essen.", "Training.", "Schlaf.", "Kopf."].map((w, i) => satz([`*${w}*`], { ab: 20.625 + i * B, bis: 20.625 + (i + 1) * B - .16, px: hoch ? 170 : 210, x: W / 2, y: hoch ? H * .15 : H * .15, mitte: true })),
  satz(["Ein _*Coach.*_"], { ab: 23.125, bis: 24.2, px: hoch ? 170 : 210, x: W / 2, y: H * .15, mitte: true }),
];

function zeige(t) {
  // Lichtstimmung
  const l = lauf(t, [[0, [50, 60, .1]], [4.9, [50, 50, .34]], [5.2, [50, 50, 0]], [5.7, [50, 46, .62], raus], [7.5, [66, 50, .42]], [12.5, [55, 40, .5]], [16.25, [70, 60, .42]], [20.6, [50, 80, .55]], [24.4, [50, 50, .3]], [25.6, [50, 42, .55], raus], [30, [50, 42, .45]]]);
  $("schein").style.background = `radial-gradient(${hoch ? "70% 42%" : "46% 58%"} at ${l[0]}% ${l[1]}%, rgba(38,130,172,${l[2]}), rgba(16,58,80,${l[2] * .55}) 45%, transparent 76%)`;

  for (const s of SAETZE) s(t);

  // Gedanken: kommen immer schneller, die Kamera fährt hinein, dann saugt es sie in die Mitte
  const sog = rein(teil(t, 4.72, 5.12));
  GEDANKEN.forEach((g, i) => {
    const an = feder(teil(t, g.ab, g.ab + .55));
    if (t < g.ab || t > 5.14) { g.el.style.visibility = "hidden"; return; }
    const fahrt = (t - 2.5) * 95 + rein(teil(t, 2.5, 5)) * 160;
    const x = g.x * (1 - sog) + Math.sin(t * .9 + i) * 10 * E, y = g.y * (1 - sog) + Math.cos(t * .8 + i * 2) * 9 * E, z = (g.z + fahrt) * (1 - sog);
    const ferne = Math.abs(z - 120);
    g.el.style.visibility = "visible";
    g.el.style.opacity = klemme(teil(t, g.ab, g.ab + .1)) * (1 - sog * .9) * klemme(1.25 - ferne / 900);
    g.el.style.filter = ferne > 130 ? `blur(${Math.min(7, (ferne - 130) / 60) * E}px)` : "none";
    g.el.style.transform = `translate(-50%,-50%) translate3d(${x}px,${y}px,${z}px) rotate(${g.dreh * (1 - sog) * .7}deg) scale(${mix(.7, 1, an) * (1 - sog * .85)})`;
  });

  // Das d: entsteht aus der Wolke, wandert ins Telefon, kommt am Ende zurück
  sctx.clearRect(0, 0, W, H);
  const d0 = { ox: W / 2, oy: H * (hoch ? .43 : .42), m: (hoch ? 1.02 : .84) * E };
  if (t > 5.0 && t < 8.3) {
    const form = teil(t, 5.02, 6.5), weg = sanft(teil(t, 7.3, 8.1));
    const z = orbImTelefon(t);
    dMalen(sctx, { ox: mix(d0.ox, z.x, weg), oy: mix(d0.oy, z.y, weg), m: mix(d0.m * (1 + (t - 5) * .02), z.m, weg), form, weit: raus(teil(t, 5.0, 5.7)) * (hoch ? W * .75 : H * .8), t, amp: 10 + 14 * (1 - teil(t, 6.2, 7.2)), hell: 1 - teil(t, 8.0, 8.12), korn: mix(1, 1.25, weg) });
  }

  // Das grosse Telefon
  const X = hoch ? 0 : W * .19, Y = hoch ? H * .115 : 0, s0 = hoch ? 1.62 : 1.1;
  const drift = Math.sin(t * .7) * 1.2;
  const lage = lauf(t, [
    [7.35, [X + (hoch ? 0 : 260 * E), Y + H * .75, s0 * .96, 24, hoch ? -8 : -34, 4]],
    [8.35, [X, Y, s0, 3, hoch ? -5 : -15, 0], raus],
    [10.6, [X, Y, s0 * 1.03, 2, hoch ? -2 : -11, 0]],
    [12.42, [X, Y, s0 * 1.05, 1, hoch ? 1 : -7, 0]],
    [12.5, [hoch ? 0 : W * .0, hoch ? H * .36 : H * .74, s0 * (hoch ? 1.72 : 2.35), 10, 4, -1.5]],
    [14.35, [0, hoch ? H * .33 : H * .70, s0 * (hoch ? 1.62 : 2.2), 6, -2, 0], (k) => k],
    [15.0, [X, Y, s0, 2, hoch ? -3 : -13, 0]],
    [16.25, [X, Y, s0 * 1.02, 2, hoch ? -1 : -10, 0]],
    [17.3, [X * .96, Y + (hoch ? 10 : -40) * E, s0 * (hoch ? 1.02 : 1.34), 4, hoch ? 3 : -13, 0]],
    [20.3, [X * .96, Y - (hoch ? 10 : 90) * E, s0 * (hoch ? 1.06 : 1.44), 3, hoch ? -3 : -7, 0], (k) => k],
    [20.95, [X * .5 - W * (hoch ? 1.1 : .8), Y - 60 * E, s0 * .95, 2, 46, -3], rein],
  ]);
  lage[4] += drift;
  // Ab der Mitte des Films liegt das Bild tiefer, damit der Kalender mittig steht
  if (t > 16.25 && t < 21) lage[1] -= sanft(teil(t, 16.25, 17.3)) * (hoch ? 0 : 130) * E;
  stellen(haupt, lage, t < 7.3 || t > 20.95 ? 0 : 1);
  const w = WORTZEIT.filter((z) => t >= z).length;
  const imHeute = t >= 12.5 && t < 16.25;
  zeigen(S.start, t < WORTZEIT[0] ? 1 : 0);
  S.tippen.forEach((e, i) => zeigen(e, t < 10.7 && w === i + 1 ? 1 : 0));
  const an = t >= 10.7 && t < 12.5;
  zeigen(S.antwort, an ? 1 : 0);
  // Erst die eigene Blase, dann die Antwort Zeile für Zeile
  const zu = t < 11.2 ? mix(110, 218, sanft(teil(t, 10.98, 11.18))) : mix(218, 480, sanft(teil(t, 11.25, 11.95)));
  S.antwort.style.clipPath = an && t < 12 ? `polygon(0 0,100% 0,100% ${zu}px,0 ${zu}px,0 700px,100% 700px,100% 100%,0 100%,0 0)` : "none";
  haupt.schirm.style.background = an ? "linear-gradient(180deg,#0d1016 40%,#101c26 82%,#1d3645)" : "#0d1016";
  const zahl = Math.round(30 * sanft(teil(t, 12.75, 14.2)));
  S.heute.forEach((e, i) => zeigen(e, imHeute && i === zahl ? 1 : 0));
  const kal = t >= 16.25;
  zeigen(S.kalender, kal ? 1 : 0);
  const bk = feder(teil(t, 17.42, 18.1));
  zeigen(block, kal && t > 17.4 ? teil(t, 17.42, 17.5) : 0);
  block.style.transform = `translateX(${(1 - bk) * 190}px) scale(${mix(1.16, 1.02, bk)})`;
  const glut = teil(t, 17.4, 17.6) * (1 - .55 * sanft(teil(t, 18.3, 19.6)));
  blockLicht.style.opacity = .42 * glut;
  block.style.boxShadow = `0 0 ${70 * glut}px rgba(150,216,240,${.9 * glut}), 0 0 0 1.5px rgba(150,216,240,${glut})`;
  uhrTel.textContent = "12:20";
  octx.clearRect(0, 0, 1170, 2400);
  if (t >= 8.0 && t < 12.5) {
    // Beim Sprechen wogt das d stärker, so wie in der App
    const spricht = t > 8.1 && t < 10.7 ? Math.abs(Math.sin(t * 9)) * 18 + 10 : 8;
    const klein = sanft(teil(t, 10.65, 11.1));
    const [ox, oy, om] = [mix(ORB[0], ORBK[0], klein), mix(ORB[1], ORBK[1], klein), mix(ORB[2], ORBK[2], klein)];
    const gr = octx.createRadialGradient(ox * 3, oy * 3, 0, ox * 3, oy * 3, om * 3 * 520);
    gr.addColorStop(0, "rgba(90,170,205,.26)"); gr.addColorStop(1, "rgba(90,170,205,0)"); octx.fillStyle = gr; octx.fillRect(0, 0, 1170, 2400);
    dMalen(octx, { ox: ox * 3, oy: oy * 3, m: om * 3, t: t * 1.6, amp: spricht, korn: 1.25, hell: 1 });
  }

  // Reigen
  const rt = (t - 20.625) / B, ri = lauf(t, [[20.3, [-1.6]], [20.625 + .42, [0], raus], ...[1, 2, 3, 4].flatMap((i) => [[20.625 + i * B - .06, [i - 1 + .05], (k) => k], [20.625 + i * B + .38, [i], raus]]), [24.3, [4.12], (k) => k]])[0];
  const weg = rein(teil(t, 23.85, 24.3));
  REIGEN.forEach((tel, i) => {
    const d = i - ri, a = Math.abs(d), sicht = t > 20.3 && t < 24.32 ? klemme(2.6 - a) * (1 - weg) : 0;
    const abst = hoch ? W * .74 : W * .25;
    stellen(tel, [Math.sign(d) * Math.min(a, 1) * abst + (a > 1 ? Math.sign(d) * (a - 1) * abst * .72 : 0), (hoch ? H * .1 : H * .3) + a * 26 * E + weg * 60 * E, (hoch ? 1.5 : 1.12) * (1 - Math.min(a, 2) * .15) * (1 - weg * .18), 4, -klemme(d, -1.6, 1.6) * 34, 0], sicht);
    tel.el.style.zIndex = 20 - Math.round(a * 4);
    tel.el.style.filter = a > .5 ? `brightness(${1 - Math.min(1, a - .5) * .42})` : "none";
  });

  schluss(t, 26.25);

  $("blende").style.opacity = Math.max(1 - teil(t, 0, .1), 0);
}
/** Wo das d des Telefons in der Bühne steht, gemessen an der Lage bei Ankunft. */
function orbImTelefon() {
  const X = hoch ? 0 : W * .19, Y = hoch ? H * .115 : 0, s = (hoch ? 1.62 : 1.1) * E;
  return { x: W / 2 + X + (ORB[0] - 195) * s * .97, y: H / 2 + Y + (ORB[1] + 44 + 12 - 434) * s, m: ORB[2] * s };
}

spielen(30, zeige);
