/*
 * "Dein Handy will deine Zeit." Phonk, 140 Schläge je Minute, 54 Schläge.
 * Die Mitteilungen sind erfunden und nennen keine Marke. Die drei von daevo
 * stehen so in der App.
 */
const B = 60 / 140, T = (b) => b * B;
const D = (window.WORTMARKE || "").match(/<g[\s\S]*?<\/g>/)?.[0] ?? "";
const QUELLEN = [["Videos", "#b8324f", ["Neu für dich: 14 Clips", "Das musst du sehen", "Jemand ist live"]], ["Shop", "#c07a1e", ["Nur heute: 20 % auf alles", "Dein Warenkorb wartet", "Letzte Chance"]], ["Gruppe", "#2f8a57", ["37 neue Nachrichten", "Wer bringt was mit?", "Foto"]], ["News", "#4a5ba8", ["Eilmeldung", "Das Wichtigste vom Tag", "10 Dinge, die du wissen musst"]], ["Spiel", "#7a45a8", ["Deine Leben sind voll", "Komm zurück", "Tägliche Belohnung"]], ["Mail", "#2a7ea5", ["Newsletter", "Re: Re: Re: Kurze Frage", "Ihre Rechnung"]]];
const PX = hoch ? 38 : 34, BREIT = (hoch ? 900 : 820) * E;
const lage = ebene(raum, 1700);
const melde = (name, farbe, text, zeit, d) => { const e = document.createElement("div"); e.className = "melde"; e.style.cssText = `width:${BREIT}px;margin-left:${-BREIT / 2}px;font-size:${PX * E}px`; e.innerHTML = `<i style="background:${farbe}">${d ? `<svg viewBox="-4 -92 74 104">${D}</svg>` : ""}</i><div><b>${name}</b><span>${text}</span></div><em>${zeit}</em>`; lage.append(e); return e; };
const N = 64, flutListe = Array.from({ length: N }, (_, i) => { const [n, f, t] = QUELLEN[Math.floor(zufall() * 6)], k = i / (N - 1); return { e: melde(n, f, t[Math.floor(zufall() * 3)], "jetzt"), ab: T(14 * Math.pow(k, .42)), x: i < 5 ? 0 : (zufall() - .5) * W * (hoch ? .5 : .72), y: i < 5 ? (i - 2) * 150 * E : (zufall() - .5) * H * .92, rz: i < 5 ? 0 : (zufall() - .5) * 16, w: zufall() * Math.PI * 2, los: zufall() }; });
const GUT = [["Guten Morgen", "Wie hast du geschlafen? Vier Fragen, dann plant daevo deinen Tag.", "7:00", 22], ["Wo hast du Muskelkater?", "Gestern war Krafttraining. Tipp die Muskeln an, dann weiß daevo, was wieder belastbar ist.", "9:30", 25], ["Dein Abend", "Um 21:45 Handy weg, um 22:45 schlafen.", "21:15", 28]].map(([n, t, z, ab]) => ({ e: melde(n, "#0e1a22", t, z, true), ab: T(ab) }));
const m = { x: W / 2, y: H / 2, mitte: true };
const SAETZE = [
  satz(hoch ? ["Dein Handy", "will deine *Zeit.*"] : ["Dein Handy will deine *Zeit.*"], { ab: T(8), bis: T(13.6), px: hoch ? 118 : 132, ...m, je: null, schritt: .1 }),
  satz(hoch ? ["daevo gibt sie", "dir _*zurück.*_"] : ["daevo gibt sie dir _*zurück.*_"], { ab: T(16.3), bis: T(20.8), px: hoch ? 128 : 138, ...m }),
  satz(["Nur, was dir *hilft.*"], { ab: T(22), bis: T(35.2), px: hoch ? 98 : 112, x: W / 2, y: H * (hoch ? .17 : .15), mitte: true }),
  satz(["Höchstens sechs Impulse am Tag."], { ab: T(30), bis: T(35.2), px: hoch ? 52 : 48, x: W / 2, y: H * (hoch ? .8 : .9), mitte: true, schritt: .04, art: "unter" }),
];

function zeige(t) {
  const b = t / B, an = (b >= 16 && b < 36) || (b >= 40 && b < 52), takt = b % 4, puls = an ? Math.max(Math.exp(-takt * B * 7), takt >= 2.5 ? Math.exp(-(takt - 2.5) * B * 7) : 0) : 0;
  licht(50, 50, lauf(b, [[0, [.12]], [14, [.75]], [14.05, [.05]], [16, [.04]], [16.2, [.7], raus], [36, [.4]], [40, [.85], raus], [54, [.4]]])[0] + puls * .1, b < 14.5 ? "150,40,60" : "38,130,172");
  stoss(t, [[T(16), 2], [T(22), 1.1], [T(25), 1.1], [T(28), 1.1], [T(40), 2.2]]);
  for (const s of SAETZE) s(t);
  // Es füllt sich, dann bleibt alles stehen, dann fliegt es weg
  const zittern = b < 14 ? teil(b, 6, 14) * 7 * E : 0;
  flutListe.forEach((f, i) => {
    const u = t - f.ab; if (u < 0 || b > 17.4) { legen(f.e, { op: 0 }); return; }
    const k = feder(teil(u, 0, .45)), g = raus(teil(b, 16 + f.los * .25, 17.3 + f.los * .1)), z = zittern * Math.sin(t * 60 + i * 2);
    legen(f.e, { x: f.x + z + Math.cos(f.w) * g * W * 1.3, y: f.y + Math.sin(f.w) * g * H * 1.1 - (1 - k) * 90 * E, z: (1 - k) * 240 + g * 500, s: mix(1.15, 1, k), rz: f.rz * k + g * 80 * (f.los - .5), op: teil(u, 0, .06) * (1 - g * .6) });
    f.e.style.filter = b > 7.6 && b < 16 ? "brightness(.42)" : "none";
  });
  GUT.forEach((g, i) => { const u = t - g.ab, w = rein(teil(b, 35 + i * .2, 36 + i * .2)); if (u < -.1 || w >= 1) { legen(g.e, { op: 0 }); return; } const k = feder(teil(u, 0, .7)); legen(g.e, { y: (i - 1) * (hoch ? 250 : 215) * E + (hoch ? 0 : 10 * E) + (1 - k) * 160 * E - w * H * .5, z: (1 - k) * -300, rx: (1 - k) * -40, s: (hoch ? 1.06 : 1) * (1 + puls * .006), op: teil(u, 0, .1) * (1 - w) }); g.e.style.boxShadow = `0 24px 60px -24px #000,inset 0 0 0 1.5px rgba(150,216,240,.45),0 0 ${70 * Math.exp(-Math.max(0, u) * 3)}px rgba(150,216,240,.9)`; });
  sctx.clearRect(0, 0, W, H);
  // Der Zähler oben
  if (b < 16) wort(sctx, String(Math.round(1 + 213 * Math.pow(teil(b, 0, 14), 2.2))), W / 2, H * (hoch ? .12 : .13), hoch ? 150 : 130, { hell: teil(b, 0, .4) * (1 - teil(b, 15.6, 16)), farbe: "255,170,180", fett: 600 });
  schluss(t, T(40), { vor: T(4) });
  $("blende").style.opacity = b >= 14 && b < 16 ? .82 * teil(b, 14, 14.1) : 0;
}
spielen(T(54), zeige);
