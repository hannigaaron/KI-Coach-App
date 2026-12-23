/*
 * "Was koche ich heute?" Funk-House, 122 Schläge je Minute, 48 Schläge.
 * Karten zum Wischen: drei passen nicht, die vierte passt. Die Gründe stimmen
 * mit den Nährwerten der App überein, ausgesucht wird nach Zahlen.
 */
const B = 60 / 122, T = (b) => b * B;
// Zwei ältere Fotos haben einen hellen Grund und fielen aus der Wand heraus
const alle = STOFF.rezepte.filter((r) => !["spaghetti-bolognese", "garnelen-reispfanne"].includes(r.id));
const WAHL = [["lachs-kartoffeln", "Zu lang."], ["overnight-oats-vegan", "Zu wenig Protein."], ["lachs-zitronen-pasta", "Zu viel."], ["haehnchen-curry-reis", "Passt."]].map(([id, t]) => [gericht(id), t]);
const hinten = ebene(raum), schatten = ebene(raum), vorn = ebene(raum, 1700);
const wand = wandAus(hinten, alle.map((r) => `rezepte/${r.id}.jpg`), { spalten: hoch ? 7 : 11, b: 300 * E, h: 225 * E });
const KB = (hoch ? 880 : 800) * E, karten = WAHL.map(([r]) => foto(vorn, `rezepte/${r.id}.jpg`, { b: KB, h: KB * (hoch ? 1.12 : .74), titel: r.name, unter: `${r.minuten} Minuten · ${r.kcal} kcal · ${r.protein} g Protein`, px: hoch ? 50 : 42, r: 56 }));
const siegel = WAHL.map(([, t], i) => { const e = document.createElement("div"); e.textContent = t; e.style.cssText = `position:absolute;left:50%;top:${26 * E}px;transform:translateX(-50%);white-space:nowrap;font-weight:600;letter-spacing:-.03em;font-size:${54 * E}px;padding:${14 * E}px ${36 * E}px;border-radius:99px;${i === 3 ? "background:#96d8f0;color:#07131a" : "background:#e2566c;color:#fff"}`; karten[i].append(e); return e; });
const rez = telefon(), rezL = rez.lang("neu-rezepte"); rez.status("18:40");
const oben = { x: W / 2, y: hoch ? H * .15 : H * .115, mitte: true };
const SAETZE = [
  satz(hoch ? ["Was koche", "ich _*heute?*_"] : ["Was koche ich _*heute?*_"], { ab: .05, bis: T(5.4), px: hoch ? 176 : 190, x: W / 2, y: H / 2, mitte: true, je: [.02, T(1), T(2), T(3)] }),
  satz(["Noch *700 kcal* offen."], { ab: T(6), bis: T(15.4), px: hoch ? 78 : 74, ...oben }),
  erklaeren({ ab: T(16) - .05, bis: T(23.4), seite: 1, zeilen: ["daevo kennt", "deinen _*Rest.*_"], unter: ["Kalorien, Protein und Zeit.", "daevo schlägt vor, was passt."] }),
  satz(["_*77*_ *Gerichte.*"], { ab: T(25), bis: T(31.4), px: hoch ? 156 : 210, x: W / 2, y: H * .47, mitte: true }),
  satz(["Mit Zutaten und Nährwerten."], { ab: T(26.5), bis: T(31.4), px: hoch ? 58 : 62, x: W / 2, y: H * .47 + (hoch ? 140 : 170) * E, mitte: true, schritt: .04 }),
];
const dunkel = document.createElement("div"); schatten.append(dunkel);

function zeige(t) {
  const b = t / B, an = (b >= 14 && b < 32) || (b >= 36 && b < 46), puls = an ? Math.exp(-((b % 1) * B) * 9) : 0;
  licht(50, hoch ? 58 : 50, lauf(b, [[0, [.1]], [6, [.5]], [15, [.6]], [24, [.55]], [32, [.2]], [36, [.8], raus], [48, [.45]]])[0] + puls * .12, b < 15 ? "150,78,60" : b < 24 ? "150,78,104" : "38,130,172");
  stoss(t, [[T(14), 1.8], [T(16), 1], [T(24), 1.6], [T(36), 2.2], ...[6, 8, 10].map((x) => [T(x), .7])]);
  for (const s of SAETZE) s(t);

  // Die Wand: erst nah und dunkel hinter der Frage, später von ganz nah bis ganz weit
  const spaet = b > 23.7 && b < 32.4, frueh = b < 6.4; dunkel.style.display = hinten.style.display = spaet || frueh ? "block" : "none";
  if (frueh || spaet) {
    const f = teil(b, 0, 6.4), k = raus(teil(b, 23.8, 27.5)), weg = rein(teil(b, 31, 32.3));
    wand.w.style.transform = frueh ? `rotateX(22deg) rotateZ(-8deg) translate3d(0,${mix(120, -180, f) * E}px,0) scale(${mix(1.5, 1.7, f)})` : `rotateX(${mix(38, 14, k)}deg) rotateZ(${mix(-22, -5, k)}deg) translate3d(0,${(b - 24) * -14 * E}px,0) scale(${mix(3.4, hoch ? .86 : 1, k) * (1 + weg * 1.8)})`;
    for (const q of wand.kacheln) { const da = frueh ? raus(teil(b, q.los * 2.2, q.los * 2.2 + .7)) : 1 - rein(teil(b, 30.8 + q.los * .9, 31.4 + q.los * .9)); legen(q.e, { x: q.x, y: q.y, z: frueh ? (1 - da) * 400 : Math.sin(b * 1.4 + q.fern * .004) * 26 * E, s: mix(.7, 1, da), op: da }); }
    dunkel.style.cssText = `display:block;position:absolute;inset:0;background:radial-gradient(${hoch ? "95% 34%" : "70% 60%"} at 50% 48%,rgba(7,9,12,${frueh ? .9 : .86 * teil(b, 24.6, 25.4)}),rgba(7,9,12,${frueh ? .5 : .16}))`;
  }
  // Wischen
  karten.forEach((e, i) => {
    const ab = 6 + i * 2, u = b - ab, letzte = i === 3; if (b < 5.7 || b > 16.3 || u > 2.4 + (letzte ? 2.2 : 0)) { legen(e, { op: 0 }); return; }
    const liegt = Math.max(0, -u / 2), rein0 = teil(b, 5.7, 6.3), wisch = letzte ? 0 : rein(teil(u, 1.45, 2.1)), jubel = letzte ? feder(teil(b, 14, 15.2)) : 0, fort = letzte ? rein(teil(b, 15.5, 16.2)) : 0;
    legen(e, { x: (i % 2 ? 1 : -1) * wisch * W * 1.1, y: (hoch ? 60 : 62) * E - liegt * 34 * E + (1 - raus(rein0)) * H * .8 - fort * H, z: -Math.min(3, liegt) * 130, s: 1 + jubel * .05, rz: (i % 2 ? 1 : -1) * (wisch * 24 + (liegt < .01 ? 0 : 0)), op: 1 });
    e.style.zIndex = 9 - i; e.style.filter = `brightness(${mix(1, .45, Math.min(1, liegt))})`;
    const k = feder(teil(u, letzte ? 2 : .7, letzte ? 2.8 : 1.2)); siegel[i].style.opacity = teil(u, letzte ? 2 : .7, letzte ? 2.1 : .78); siegel[i].style.transform = `translateX(-50%) scale(${mix(2, 1, k)}) rotate(${letzte ? 0 : (i % 2 ? 4 : -4)}deg)`;
    e.style.boxShadow = letzte ? `0 50px 110px -40px #000,0 0 ${90 * jubel}px rgba(150,216,240,${.8 * jubel}),0 0 0 ${3 * jubel}px #96d8f0` : "";
  });
  auftritt(rez, t, T(16), T(23.6), 1, { nah: 1.04 }); rezL(430 * sanft(teil(b, 17.5, 23)));
  sctx.clearRect(0, 0, W, H);
  schluss(t, T(36), { vor: T(4) });
  $("blende").style.opacity = 0;
}
spielen(T(48), zeige);
