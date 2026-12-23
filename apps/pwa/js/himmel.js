/**
 * Der Himmel hinter dem Briefing und der Abendroutine, und der Tag als Band.
 *
 * Beides kam aus den Werbefilmen: dort ging am Morgen die Sonne auf, und der
 * Tag lag als farbiges Band über 24 Stunden. Der Nutzer wollte, dass die App
 * so aussieht wie das, womit sie wirbt.
 *
 * Alles hier gibt nur HTML zurück, gezeichnet wird in styles.css. Kein
 * `document`, damit es ohne Browser getestet werden kann.
 */
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** Sterne an festen Stellen: jeden Abend derselbe Himmel, ohne Zufall. */
const STERNE = (() => {
  let s = 41;
  const z = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  return Array.from({ length: 46 }, () => {
    const g = 1 + z() * 1.8;
    return `<b style="left:${(z() * 100).toFixed(1)}%;top:${(z() * 72).toFixed(1)}%;width:${g.toFixed(1)}px;height:${g.toFixed(1)}px;--w:${(z() * 6).toFixed(1)}s;--o:${(0.35 + z() * 0.6).toFixed(2)}"></b>`;
  }).join("");
})();

export function himmelHtml(art) {
  return art === "nacht"
    ? `<div class="himmel nacht" aria-hidden="true"><i class="hi-daemmer"></i><i class="hi-sterne">${STERNE}</i><i class="hi-mond"><svg viewBox="0 0 100 100"><path d="M62 8a42 42 0 1 0 30 62A36 36 0 0 1 62 8z"/></svg></i></div>`
    : '<div class="himmel morgen" aria-hidden="true"><i class="hi-sonne"></i><i class="hi-luft"></i></div>';
}

/* ---------- Der Tag als Band ---------- */

const TAG_MIN = 1440;

/**
 * Die Blöcke des Tages in Minuten ab Mitternacht, aus dem Tagesablauf des
 * Kerns. Schlaf aus Aufsteh und Schlafenszeit, Termine aus dem Kalender,
 * Training erkannt, Essen an den vorgeschlagenen Zeiten.
 */
export function bandBloecke(ablauf, { mitternacht, istTraining = () => false, istFuerMich = () => false, istArbeit = () => false, punkte = null } = {}) {
  const m = (t) => Math.round((t - mitternacht) / 60000);
  const aus = [];
  const dazu = (art, von, bis, titel) => {
    const a = Math.max(0, von), b = Math.min(TAG_MIN, bis);
    if (b - a >= 5) aus.push({ art, von: a, bis: b, titel });
  };
  dazu("schlaf", 0, m(ablauf.wachVon), "Schlaf");
  if (m(ablauf.wachBis) > TAG_MIN) {
    // Wer nach Mitternacht schläft, schlief heute früh erst ab dieser Uhrzeit.
    aus[0] = { ...aus[0], von: Math.min(m(ablauf.wachBis) - TAG_MIN, aus[0]?.bis ?? 0) };
  } else dazu("schlaf", m(ablauf.wachBis), TAG_MIN, "Schlaf");
  for (const t of ablauf.termine) dazu(istTraining(t) ? "training" : istFuerMich(t) ? "ich" : istArbeit(t) ? "arbeit" : "termin", m(t.von), m(t.bis), t.titel);
  // Essen und Training aus dem Briefing, damit Band und Karten dieselbe Uhrzeit
  // nennen. Ohne Briefing die Essensfenster aus dem Ablauf.
  if (punkte) {
    for (const p of punkte) {
      if (p.um == null) continue;
      if (p.art === "essen") dazu("essen", m(p.um), m(p.um) + 40, p.titel);
      if (p.art === "training" && !aus.some((b) => b?.art === "training")) dazu("training", m(p.um), p.bis ? m(p.bis) : m(p.um) + 60, p.titel);
    }
  } else for (const e of ablauf.essensfenster) dazu("essen", m(e.um), m(e.um) + Math.min(45, e.minuten || 30), "Essen");
  return aus.filter((b) => b && b.bis > b.von);
}

const NAME = { schlaf: "Schlaf", arbeit: "Arbeit", termin: "Termine", essen: "Essen", training: "Training", ich: "Zeit für dich", frei: "Frei" };

export function bandHtml(bloecke, { jetzt = null } = {}) {
  const p = (x) => `${((x / TAG_MIN) * 100).toFixed(2)}%`;
  const uhr = (x) => `${Math.floor(x / 60) % 24}:${String(x % 60).padStart(2, "0")}`;
  const arten = Object.keys(NAME).filter((a) => bloecke.some((b) => b.art === a));
  return `<div class="tb-spur">${bloecke.map((b, i) => `<i class="tb-${b.art}" style="left:${p(b.von)};width:${p(b.bis - b.von)};--i:${i}" title="${esc(`${b.titel}, ${uhr(b.von)} bis ${uhr(b.bis)}`)}">${(b.art === "schlaf" || b.art === "arbeit") && b.bis - b.von >= 210 ? NAME[b.art] : ""}</i>`).join("")}${jetzt === null ? "" : `<em style="left:${p(jetzt)}"></em>`}</div>
    <div class="tb-stunden" aria-hidden="true">${[0, 6, 12, 18, 24].map((h) => `<span>${h}</span>`).join("")}</div>
    <p class="tb-legende">${arten.map((a) => `<span class="tb-${a}">${NAME[a]}</span>`).join("")}</p>`;
}

/* ---------- Der Tag als Ring ---------- */

/** Was zwischen den Blöcken frei bleibt, ab `min` Minuten am Stück. */
export function freieBloecke(bloecke, min = 45) {
  const belegt = [...bloecke].sort((a, b) => a.von - b.von);
  const aus = [];
  let ab = 0;
  for (const b of belegt) {
    if (b.von - ab >= min) aus.push({ art: "frei", von: ab, bis: b.von, titel: "Frei" });
    ab = Math.max(ab, b.bis);
  }
  if (TAG_MIN - ab >= min) aus.push({ art: "frei", von: ab, bis: TAG_MIN, titel: "Frei" });
  return aus;
}

const RING = { mitte: 180, r: 128, dick: 34 };
const punkt = (min, r) => { const w = (min / TAG_MIN) * Math.PI * 2 - Math.PI / 2; return `${(RING.mitte + Math.cos(w) * r).toFixed(2)} ${(RING.mitte + Math.sin(w) * r).toFixed(2)}`; };
const uhrText = (x) => `${Math.floor(x / 60) % 24}:${String(x % 60).padStart(2, "0")}`;
export const dauerText = (min) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, "0")}` : ""}`);

/** Ein Ringstück als Fläche. Zwischen zwei Stücken bleibt ein Spalt von gut einem Grad. */
function stueck(b, r, dick) {
  const spalt = Math.min(5, (b.bis - b.von) / 4), von = b.von + spalt, bis = b.bis - spalt, gross = bis - von > TAG_MIN / 2 ? 1 : 0;
  const a = r + dick / 2, i = r - dick / 2;
  return `M${punkt(von, a)}A${a} ${a} 0 ${gross} 1 ${punkt(bis, a)}L${punkt(bis, i)}A${i} ${i} 0 ${gross} 0 ${punkt(von, i)}Z`;
}

/** Welcher Block gerade läuft. Kurze gehen vor, denn Essen liegt oft in einem langen. */
export function blockUm(bloecke, jetzt) {
  return bloecke.map((b, i) => ({ ...b, i })).filter((b) => jetzt >= b.von && jetzt < b.bis).sort((a, b) => (a.bis - a.von) - (b.bis - b.von))[0] ?? null;
}

/**
 * Der Tag als Ring über 24 Stunden, 0 Uhr oben. Hervorgehoben ist, was daevo
 * plant oder was gut tut: Essen, Training, Zeit für dich. Schlaf und Arbeit
 * liegen ruhig darunter. In der Mitte steht der gewählte Block, sonst was
 * jetzt gerade ist.
 */
export function ringHtml(bloecke, { jetzt = null, gewaehlt = null } = {}) {
  const alle = [...bloecke, ...freieBloecke(bloecke)].sort((a, b) => a.von - b.von || (b.bis - b.von) - (a.bis - a.von));
  // Kurze Blöcke zuletzt zeichnen, sonst verschwindet das Mittagessen unter der Arbeit.
  const reihenfolge = alle.map((b, i) => ({ ...b, i })).sort((a, b) => (b.bis - b.von) - (a.bis - a.von));
  const laeuft = jetzt === null ? null : blockUm(alle, jetzt);
  // In einer kurzen Lücke zählt, was als Nächstes kommt, nicht der Morgen.
  const i0 = jetzt === null || laeuft ? -1 : alle.findIndex((b) => b.von >= jetzt);
  const naechster = i0 >= 0 ? { ...alle[i0], i: i0 } : null;
  const wahl = gewaehlt !== null && alle[gewaehlt] ? { ...alle[gewaehlt], i: gewaehlt } : laeuft ?? naechster ?? { ...(alle.find((b) => b.art !== "schlaf") ?? alle[0]), i: alle.findIndex((b) => b.art !== "schlaf") };
  const striche = Array.from({ length: 24 }, (_, h) => { const g = h % 6 === 0; return `<path d="M${punkt(h * 60, 153)}L${punkt(h * 60, g ? 163 : 157)}" class="tr-strich${g ? " gross" : ""}"/>`; }).join("");
  const zahlen = [[0, 180, 10], [6, 353, 185], [12, 180, 359], [18, 7, 185]].map(([h, x, y]) => `<text x="${x}" y="${y}" class="tr-zahl">${h}</text>`).join("");
  const vor = gewaehlt === null && laeuft ? "Jetzt" : gewaehlt === null && naechster ? "Gleich" : uhrText(wahl.von) + " bis " + uhrText(wahl.bis);
  const nach = gewaehlt === null && laeuft ? `noch ${dauerText(wahl.bis - jetzt)}, bis ${uhrText(wahl.bis)}` : gewaehlt === null && naechster ? `ab ${uhrText(wahl.von)}, ${dauerText(wahl.bis - wahl.von)}` : dauerText(wahl.bis - wahl.von);
  // Kein Wort wird getrennt: ein langes macht die Schrift kleiner.
  const lang = Math.max(...wahl.titel.split(/[\s-]+/).map((w) => w.length));
  const zeiger = jetzt === null ? "" : `<path d="M${punkt(jetzt, 106)}L${punkt(jetzt, 150)}" class="tr-zeiger"/>`;
  const legende = ["schlaf", "arbeit", "termin", "essen", "training", "ich", "frei"].filter((a) => alle.some((b) => b.art === a))
    .map((a) => { const s = alle.filter((b) => b.art === a).reduce((n, b) => n + b.bis - b.von, 0); return `<span class="tb-${a}"><b>${NAME[a]}</b>${dauerText(s)}</span>`; }).join("");
  return `<div class="tagesring"><svg viewBox="-4 -6 368 372" role="group" aria-label="Dein Tag als Ring über 24 Stunden">
      <circle cx="180" cy="180" r="${RING.r}" class="tr-spur"/>${striche}${zahlen}
      ${reihenfolge.map((b) => `<path d="${stueck(b, RING.r, RING.dick)}" class="tr-stueck tb-${b.art}${b.i === wahl.i ? " an" : ""}" data-tr="${b.i}" tabindex="0" role="button" aria-label="${esc(`${b.titel}, ${uhrText(b.von)} bis ${uhrText(b.bis)}`)}" style="--i:${b.i}"/>`).join("")}${zeiger}</svg>
      <div class="tr-mitte tb-${wahl.art}"><small>${esc(vor)}</small><b${lang > 9 ? ` style="font-size:${Math.max(12, Math.round(21 * 9.5 / lang))}px"` : ""}>${esc(wahl.titel)}</b><span>${esc(nach)}</span></div></div>
    <div class="tr-legende">${legende}</div>`;
}
