/*
 * "Keine Zeit war gestern." House, 126 Schläge je Minute, 90 Schläge.
 * Alle Zeiten in Schlägen, dieselben wie in stuecke.mjs.
 */
const B = 60 / 126, T = (b) => b * B;

/* ---------- 0 bis 13: der Kalender läuft voll ---------- */
const WAS = ["Meeting", "E-Mails", "Pendeln", "Haushalt", "Deadline", "Rückruf", "Einkauf", "Überstunden", "Steuer", "Wäsche", "Termin", "Kinder abholen", "Präsentation", "Arzt", "Telefonat"];
const wand = document.createElement("div"); wand.className = "wand";
// Eigener Raum hinter allem, sonst schieben sich die Kacheln durch Telefon und Schrift
const hinten = document.createElement("div"); hinten.style.cssText = "inset:0;perspective:1900px"; $("buehne").insertBefore(hinten, raum); hinten.append(wand);
const SP = hoch ? 5 : 9, BR = (hoch ? 270 : 262) * E, HR = 92 * E, REIHEN = hoch ? 24 : 15;
const kacheln = [];
for (let s = 0; s < SP; s++) for (let r = 0; r < REIHEN;) {
  const h = 1 + Math.floor(zufall() * 2.4), el = document.createElement("div"); el.className = "kachel"; el.textContent = WAS[Math.floor(zufall() * WAS.length)];
  el.style.cssText = `left:${(s - SP / 2) * BR + 6 * E}px;top:${(r - REIHEN / 2) * HR + 5 * E}px;width:${BR - 12 * E}px;height:${h * HR - 10 * E}px;font-size:${27 * E}px`;
  wand.append(el);
  kacheln.push({ el, los: zufall(), dreh: (zufall() - .5) * 70, weg: zufall() }); r += h;
}
// Erst einzelne, dann immer mehr auf einmal
kacheln.slice().sort((a, b) => a.los - b.los).forEach((k, i, a) => { k.ab = T(Math.round(12 * (i / a.length) ** .42 * 4) / 4); });
const dunkel = document.createElement("div"); dunkel.style.cssText = `position:absolute;inset:0;background:radial-gradient(${hoch ? "85% 34%" : "62% 60%"} at 50% 50%,rgba(7,9,12,.93) 35%,rgba(7,9,12,.35))`; hinten.append(dunkel);

/* ---------- Telefone ---------- */
const kal = telefon(); kal.ebene("woche-vor"); const nach = "woche-nach";
const WOCHE = [[106, 641, 43, 79, 25.5], [196, 641, 43, 79, 26.25], [285, 485, 43, 80, 27]].map(([x, y, w, h, ab]) => {
  const el = document.createElement("div"); el.className = "block"; el.style.cssText = `left:${x}px;top:${y + 44}px;width:${w}px;height:${h}px;overflow:hidden;border-radius:8px`;
  const i = bild(nach); bereit.push(i.decode()); i.style.cssText = `left:${-x}px;top:${-y}px;width:390px;height:800px;max-width:none`; el.append(i);
  const l = document.createElement("div"); l.style.cssText = "position:absolute;inset:0;background:#96d8f0;mix-blend-mode:screen"; el.append(l); kal.schirm.append(el);
  return { el, l, ab: T(ab) };
});
kal.status("12:20");
const ueb = telefon(), uebL = ueb.lang("lang-uebungen"); ueb.status("12:20");
const rez = telefon(), rezL = rez.lang("lang-rezepte"); rez.status("12:20");
const std = telefon(), stdL = std.lang("lang-standards"); std.status("12:20");

/* ---------- Text ---------- */
const gross = hoch ? 152 : 210, mitteY = H / 2, zeile = gross * .56 * E;
const SAETZE = [
  satz(["Keine *Zeit*"], { ab: .02, bis: T(12.55), px: gross, x: W / 2, y: mitteY - zeile, mitte: true }),
  satz(["für _*Sport.*_"], { ab: T(1), bis: T(3.7), px: gross, x: W / 2, y: mitteY + zeile, mitte: true }),
  satz(["zum _*Kochen.*_"], { ab: T(4.3), bis: T(7.7), px: gross, x: W / 2, y: mitteY + zeile, mitte: true }),
  satz(["für _*dich.*_"], { ab: T(8.3), bis: T(12.55), px: gross, x: W / 2, y: mitteY + zeile, mitte: true }),
  satz(["War *gestern.*"], { ab: T(13) - .04, bis: T(15.6), px: hoch ? 150 : 210, x: W / 2, y: mitteY, mitte: true }),
  satz(["daevo schafft dir _*Zeit.*_"], { ab: T(18.6), bis: T(23.2), px: hoch ? 88 : 112, x: W / 2, y: hoch ? H * .79 : H * .885, mitte: true }),
  erklaeren({ ab: T(24) - .05, bis: T(31.5), seite: 1, zeilen: ["Plant deine", "*Woche.*"], unter: ["daevo findet freie Lücken", "für Training, Essen und Me Time."] }),
  erklaeren({ ab: T(32) - .05, bis: T(39.5), seite: -1, zeilen: ["Strukturiert", "dein *Training.*"], unter: ["Schlecht geschlafen?", "Dein Plan passt sich an."] }),
  erklaeren({ ab: T(40) - .05, bis: T(47.5), seite: 1, zeilen: ["Macht *Essen*", "einfach."], unter: ["Rezepte passend zu deinen Zielen.", "Erfassen mit einem Satz."] }),
  erklaeren({ ab: T(48) - .05, bis: T(55.4), seite: -1, zeilen: ["Baut gute", "*Gewohnheiten.*"], px: 112, unter: ["Kleine Standards, kurze Check-ins,", "Erinnerungen zur richtigen Zeit."] }),
  satz(["Die wichtigsten", "*Lebensbereiche.*"], { ab: T(56) + .05, bis: T(65.4), px: hoch ? 104 : 96, x: hoch ? W / 2 : W * .085, y: hoch ? H * .19 : H / 2, mitte: hoch }),
  satz(["In _*einer*_ App."], { ab: T(66), bis: T(71.6), px: hoch ? 128 : 112, x: hoch ? W / 2 : W * .085, y: hoch ? H * .19 : H / 2, mitte: hoch }),
  satz(["Das ist modernes", "*Life Coaching.*"], { ab: T(72), bis: T(75.6), px: hoch ? 112 : 158, x: W / 2, y: mitteY, mitte: true }),
  satz(["Das ist"], { ab: T(80), bis: 99, px: hoch ? 84 : 80, x: W / 2, y: mY - (hoch ? 90 : 72) * E, mitte: true }),
];
const BEREICHE = [["Fitness", TON.fitness], ["Ernährung", TON.essen], ["Schlaf", TON.schlaf], ["Tagesstruktur", TON.tag], ["Reflexion", TON.kopf]].map(([name, farbe]) => ({ name, farbe }));
const VOLL = [.92, .84, .78, .9, .8];

function zeige(t) {
  const b = t / B, puls = b >= 16 && b < 88 ? Math.exp(-((b % 1) * B) * 9) : 0, beat = (b >= 16 && b < 56) || (b >= 80 && b < 88);
  const l = lauf(b, [[0, [50, 50, .12]], [12.8, [50, 50, .5]], [13, [50, 50, .1]], [15.8, [50, 50, .05]], [16.4, [50, 44, .75], raus], [23, [50, 44, .5]], [25, [70, 50, .5]], [31, [70, 50, .5]], [33, [30, 50, .5]], [39, [30, 50, .5]], [41, [70, 50, .5]], [47, [70, 50, .5]], [49, [30, 50, .5]], [55, [30, 50, .5]], [58, [60, 55, .3]], [72, [60, 55, .5]], [79, [50, 45, .25]], [80.4, [50, 42, .8], raus], [90, [50, 42, .45]]]);
  const farbe = b > 32 && b < 40 ? "30,120,90" : b >= 40 && b < 48 ? "150,78,104" : b >= 48 && b < 56 ? "140,100,40" : "38,130,172";
  licht(hoch ? 50 : l[0], hoch && b > 24 && b < 56 ? 66 : l[1], l[2] + (beat ? puls * .12 : 0), farbe);
  stoss(t, [[T(13), 1.6], [T(16), 2.2], [T(80), 2.2], ...[24, 32, 40, 48].map((x) => [T(x), 1])]);
  for (const s of SAETZE) s(t);

  // Kacheln
  const da = b < 15.4; hinten.style.display = da ? "block" : "none";
  if (da) {
    const eng = teil(b, 0, 12.8), f = Math.max(0, t - T(13));
    wand.style.transform = `rotateX(${mix(26, 16, eng)}deg) rotateZ(${mix(-9, -5, eng)}deg) scale(${mix(.86, 1.16, eng * eng)})`;
    
    for (const k of kacheln) {
      if (t < k.ab) { k.el.style.visibility = "hidden"; continue; }
      const an = feder(teil(t, k.ab, k.ab + .4)), g = Math.max(0, f - k.weg * .12);
      k.el.style.visibility = "visible"; k.el.style.opacity = klemme(teil(t, k.ab, k.ab + .06)) * (1 - teil(f, .55, 1.05));
      k.el.style.transform = `translate3d(${k.dreh * g * 6 * E}px,${(g * g * 2600 - Math.sin(Math.min(g * 6, 3.14)) * 40) * E}px,${g * 200}px) rotate(${k.dreh * g}deg) scale(${mix(1.5, 1, an)})`;
      k.el.style.filter = `brightness(${1 + 1.3 * Math.exp(-(t - k.ab) * 7)})`;
    }
  }

  sctx.clearRect(0, 0, W, H);
  if (b > 15.95 && b < 24.2) {
    const durch = rein(teil(b, 22.9, 24.1));
    dMalen(sctx, { ox: W / 2, oy: H * (hoch ? .42 : .42), m: (hoch ? 1.05 : .84) * E * (1 + (t - T(16)) * .025 + puls * .015) * (1 + durch * 5), form: teil(b, 16, 19.4), weit: raus(teil(b, 16, 17.6)) * (hoch ? W * .85 : H * .9), t, amp: 10 + 16 * puls, hell: (1 - teil(b, 23.4, 24.1)), dreh: (t - T(16)) * .25, korn: 1.1 });
  }

  // Woche
  auftritt(kal, t, T(24), T(31.6), 1, { nah: 1.04 });
  for (const w of WOCHE) { const k = feder(teil(t, w.ab, w.ab + .6)), g = teil(t, w.ab, w.ab + .08) * (1 - .55 * sanft(teil(t, w.ab + .5, w.ab + 1.6))); zeigen(w.el, teil(t, w.ab, w.ab + .06)); w.el.style.transform = `translateY(${(1 - k) * -90}px) scale(${mix(1.7, 1.06, k)})`; w.l.style.opacity = .5 * g; w.el.style.boxShadow = `0 0 ${50 * g}px rgba(150,216,240,${g}),0 0 0 1.5px rgba(150,216,240,${g})`; }
  auftritt(ueb, t, T(32), T(39.6), -1, { nah: 1.04 }); uebL(480 * sanft(teil(b, 33, 39.4)));
  auftritt(rez, t, T(40), T(47.6), 1, { nah: 1.04 }); rezL(500 * sanft(teil(b, 42, 47.2)));
  auftritt(std, t, T(48), T(55.5), -1, { nah: 1.04 }); stdL(0);

  // Das Netz: ein Bereich je zwei Schläge
  if (b >= 55.8 && b < 72.6) {
    const an = BEREICHE.map((x, i) => raus(teil(b, 56 + i * 2, 57 + i * 2))), weg = rein(teil(b, 71.4, 72.4));
    BEREICHE.forEach((x, i) => { x.glut = Math.exp(-Math.max(0, b - 56 - i * 2) * 1.3) * (b >= 56 + i * 2 ? 1 : 0) + (b > 66 ? Math.exp(-(b - 66) * 1.2) * .7 : 0); });
    netz(sctx, { x: hoch ? W / 2 : W * .72, y: hoch ? H * .55 : H * .53, r: (hoch ? 330 : 350) * E * (1 + weg * 1.6) * (1 + (b - 56) * .003), bereiche: BEREICHE, werte: VOLL.map((v, i) => v * feder(teil(b, 56 + i * 2, 58 + i * 2))), an, hell: teil(b, 55.8, 56.3) * (1 - weg), puls: b > 66 ? Math.exp(-(b - 66) * .9) : 0, schrift: hoch ? 42 : 40 });
  }
  schluss(t, T(80), { vor: T(4.4) });
  $("blende").style.opacity = 0;
}
spielen(T(90), zeige);
