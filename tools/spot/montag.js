/*
 * "Ab Montag." Gegen das Aufschieben. Hip-Hop im halben Takt, 100 Schläge je
 * Minute, 62 Schläge. Alle Zeiten in Schlägen, dieselben wie in stuecke.mjs.
 */
const B = .6, T = (b) => b * B;
ctaWort.textContent = "Fang heute an";

/* ---------- Der Abreisskalender ---------- */
const BL = 620 * E, HL = 640 * E;
const BLAETTER = [["Ab", "Montag."], ["Ab", "morgen."], ["Nach dem", "Urlaub."], ["Im neuen", "Jahr."], ["Oder halt", "irgendwann.", 92]].map(([a, z, px = 132], i) => {
  const el = document.createElement("div"); el.className = "blatt"; el.style.cssText = `width:${BL}px;height:${HL}px;margin:${-HL / 2}px 0 0 ${-BL / 2}px;z-index:${10 - i}`;
  el.innerHTML = `<div class="kopf" style="height:${130 * E}px;font-size:${44 * E}px">Ich fang an</div><div class="text" style="height:${HL - 130 * E}px;font-size:${px * E}px"><span><span style="font-weight:300">${a}</span><br>${z}</span></div>`;
  raum.append(el);
  return { el, weg: T([2.5, 4.5, 6, 7, 7.9][i]), i, seite: i % 2 ? -1 : 1 };
});

/* ---------- Telefone ---------- */
const mor = telefon(), M1 = mor.ebene("briefing-1"), M2 = mor.ebene("briefing-2"), M3 = mor.ebene("briefing-3"); mor.status("6:40");
const ess = telefon(), E0 = Array.from({ length: 31 }, (_, i) => ess.ebene(`heute-${String(i).padStart(2, "0")}`)); ess.status("12:20");
const tra = telefon(); tra.ebene("kalender-vor");
const BK = window.BLOCK, block = document.createElement("div"); block.className = "block";
block.style.cssText = `left:${BK[0]}px;top:${BK[1] + 44}px;width:${BK[2]}px;height:${BK[3]}px;overflow:hidden;border-radius:9px`;
{ const i = bild("kalender-nach"); bereit.push(i.decode()); i.style.cssText = `left:${-BK[0]}px;top:${-BK[1]}px;width:390px;height:800px;max-width:none`; block.append(i); }
const blockLicht = document.createElement("div"); blockLicht.style.cssText = "position:absolute;inset:0;background:#96d8f0;mix-blend-mode:screen"; block.append(blockLicht); tra.schirm.append(block); tra.status("12:20");
const abe = telefon(), abeL = abe.lang("lang-checkin"); abe.status("21:45");

/* ---------- Text ---------- */
const mitte = { x: W / 2, y: H / 2, mitte: true };
const SAETZE = [
  satz(["Kennst *du?*"], { ab: T(8.3), bis: T(11.4), px: hoch ? 172 : 210, ...mitte }),
  satz(hoch ? ["Diesmal", "mit _*Plan.*_"] : ["Diesmal mit _*Plan.*_"], { ab: T(12), bis: T(15.35), px: hoch ? 172 : 180, ...mitte }),
  satz(["daevo geht mit dir *los.*"], { ab: T(17), bis: T(19.5), px: hoch ? 86 : 112, x: W / 2, y: hoch ? H * .79 : H * .885, mitte: true }),
  erklaeren({ ab: T(20) - .05, bis: T(25.5), seite: 1, vorzeile: "6:40 Uhr", zeilen: ["Dein Tag auf", "*einen Blick.*"], unter: ["Das Briefing sagt dir, was zählt", "und wann du frei hast."] }),
  erklaeren({ ab: T(26) - .05, bis: T(31.5), seite: -1, vorzeile: "12:20 Uhr", zeilen: ["Ein *Satz.*", "Essen *steht drin.*"], px: 104, unter: ["daevo rechnet Kalorien", "und Protein gleich mit."] }),
  erklaeren({ ab: T(32) - .05, bis: T(37.5), seite: 1, vorzeile: "17:00 Uhr", zeilen: ["*Training* in der", "freien *Lücke.*"], px: 108, unter: ["daevo liest deinen Kalender", "und schlägt die Zeit vor."] }),
  erklaeren({ ab: T(38) - .05, bis: T(43.5), seite: -1, vorzeile: "21:45 Uhr", zeilen: ["Kurz", "*reflektieren.*"], unter: ["Ein kleiner Check-in am Abend.", "Du siehst, was dir guttut."] }),
  satz(["Jeden Tag", "ein Stück _*weiter.*_"], { ab: T(44) + .05, bis: T(50), px: hoch ? 118 : 110, x: hoch ? W / 2 : W * .085, y: hoch ? H * .22 : H / 2, mitte: hoch }),
];

function zeige(t) {
  const b = t / B, takt = ((b % 4) + 4) % 4, an = (b >= 16 && b < 44) || (b >= 52 && b < 60);
  const puls = an ? Math.max(Math.exp(-takt * B * 7), takt >= 2 ? Math.exp(-(takt - 2) * B * 7) : 0) : 0;
  const farbe = b < 8.2 ? "60,72,84" : b >= 20 && b < 26 ? "170,110,52" : b >= 26 && b < 32 ? "40,130,96" : b >= 32 && b < 38 ? "38,130,172" : b >= 38 && b < 44 ? "92,80,170" : "38,130,172";
  const l = lauf(b, [[0, [50, 50, .55]], [8, [50, 50, .4]], [8.3, [50, 50, .22]], [15.5, [50, 50, .4]], [16, [50, 44, .75], raus], [20, [70, 50, .55]], [25, [70, 50, .5]], [26.5, [30, 50, .5]], [31, [30, 50, .5]], [32.5, [70, 50, .5]], [37, [70, 50, .5]], [38.5, [30, 50, .55]], [43, [30, 50, .5]], [46, [68, 52, .4]], [51.5, [50, 46, .3]], [52.3, [50, 42, .8], raus], [62, [50, 42, .45]]]);
  licht(hoch ? 50 : l[0], hoch && b > 20 && b < 50 ? 64 : l[1], l[2] + puls * .1, farbe);
  stoss(t, [...BLAETTER.map((x) => [x.weg, .8]), [T(16), 2.2], [T(52), 2.2], ...[20, 26, 32, 38].map((x) => [T(x), 1])]);
  for (const s of SAETZE) s(t);

  // Blätter reissen ab und segeln nach unten weg, das nächste liegt schon da
  for (const x of BLAETTER) {
    const u = t - x.weg, vor = x.i ? BLAETTER[x.i - 1].weg : -1;
    x.el.style.visibility = u > .95 || t < vor - .02 ? "hidden" : "visible"; if (u > .95) continue;
    const f = Math.max(0, u), zieh = rein(teil(u, -.16, 0)), an0 = x.i ? 1 : raus(teil(t, 0, .5)), kipp = Math.sin(t * 1.3) * 1.6;
    x.el.style.opacity = 1 - teil(u, .55, .95);
    x.el.style.transform = `translate3d(${x.seite * f * 620 * E}px,${(f * f * 1900 - zieh * 14 + (1 - an0) * 300) * E}px,${f * 420 + x.i * -1}px) rotateX(${zieh * 12 + f * 70}deg) rotateZ(${kipp + x.seite * f * 46}deg) scale(${(hoch ? 1.18 : 1.05) + t * .008})`;
    x.el.style.filter = `brightness(${x.i && u < -.02 ? mix(.72, 1, teil(t, vor, vor + .25)) : 1})`;
  }

  sctx.clearRect(0, 0, W, H);
  if (b > 15.95 && b < 20.2) {
    const durch = rein(teil(b, 19.1, 20.1));
    dMalen(sctx, { ox: W / 2, oy: H * .42, m: (hoch ? 1.05 : .84) * E * (1 + (t - T(16)) * .025 + puls * .02) * (1 + durch * 5), form: teil(b, 16, 18.1), weit: raus(teil(b, 16, 17)) * (hoch ? W * .85 : H * .9), t, amp: 10 + 16 * puls, hell: 1 - teil(b, 19.5, 20.1), dreh: (t - T(16)) * .25, korn: 1.1 });
  }

  auftritt(mor, t, T(20), T(25.6), 1); const k1 = sanft(teil(b, 21.6, 22.1)), k2 = sanft(teil(b, 23.6, 24.1));
  [M1, M2, M3].forEach((e, i) => { const p = i - k1 - k2; zeigen(e, Math.abs(p) < 1 ? 1 : 0); e.style.transform = `translateX(${p * 390}px)`; });
  auftritt(ess, t, T(26), T(31.6), -1); const zahl = Math.round(30 * sanft(teil(b, 27.6, 29.9))); E0.forEach((e, i) => zeigen(e, b > 25 && b < 32.2 && i === zahl ? 1 : 0));
  auftritt(tra, t, T(32), T(37.6), 1);
  const bk = feder(teil(b, 33.5, 34.6)), glut = teil(b, 33.5, 33.7) * (1 - .55 * sanft(teil(b, 34.5, 36.5)));
  zeigen(block, teil(b, 33.5, 33.62)); block.style.transform = `translateX(${(1 - bk) * 190}px) scale(${mix(1.2, 1.04, bk)})`; blockLicht.style.opacity = .42 * glut;
  block.style.boxShadow = `0 0 ${70 * glut}px rgba(150,216,240,${.9 * glut}),0 0 0 1.5px rgba(150,216,240,${glut})`;
  auftritt(abe, t, T(38), T(43.6), -1); abeL(430 * sanft(teil(b, 39.2, 43.4)));

  // Dreissig Tage. Jeder Punkt leuchtet auf dem Ton, der dazu klingt.
  if (b > 43.9 && b < 50.9) {
    const sp = 6, abst = (hoch ? 132 : 116) * E, zx = hoch ? W / 2 : W * .77, zy = hoch ? H * .58 : H * .5, sog = rein(teil(b, 50, 50.8));
    for (let i = 0; i < 30; i++) {
      const k = i / 29, z = 44.5 + 6 * (1 - (1 - k) ** 1.35), x = (i % sp - (sp - 1) / 2) * abst, y = (Math.floor(i / sp) - 2) * abst, a = teil(b, z, z + .12), n = Math.exp(-Math.max(0, b - z) * 2.2) * a;
      const px = zx + x * (1 - sog) + (W / 2 - zx) * sog, py = zy + y * (1 - sog), da = raus(teil(b, 43.9 + k * .3, 44.3 + k * .3));
      sctx.globalAlpha = da * (1 - teil(b, 50.5, 50.8)); sctx.beginPath(); sctx.arc(px, py, (38 + n * 16) * E * (1 - sog * .8) * da, 0, 7);
      sctx.fillStyle = "rgba(150,216,240,.09)"; sctx.fill(); sctx.lineWidth = 2 * E; sctx.strokeStyle = "rgba(150,216,240,.28)"; sctx.stroke();
      if (a > 0) { sctx.shadowColor = "#96d8f0"; sctx.shadowBlur = (16 + n * 70) * E; sctx.globalAlpha *= a; sctx.fillStyle = n > .5 ? "#e6f7fd" : "#96d8f0"; sctx.fill(); sctx.shadowBlur = 0; }
    }
    sctx.globalAlpha = 1;
  }
  schluss(t, T(52), { vor: T(1.9) });
  $("blende").style.opacity = 0;
}
spielen(T(62), zeige);
