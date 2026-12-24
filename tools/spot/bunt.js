/*
 * Bausteine für die zweite Runde: Fotos als Karten im Raum, Wände aus vielen
 * Bildern, Bögen, die Muskelkarte, Mitteilungen. Die Daten kommen aus
 * app/stoff.js, also aus der App selbst. Lädt nach kern.js.
 */
const FOTO = "../../apps/pwa/img/";
const gericht = (id) => (window.STOFF?.rezepte ?? []).find((r) => r.id === id);
/** Eine Ebene für Dinge im Raum. `vor` ist das Element, vor dem sie liegt. */
function ebene(vor = raum, tiefe = 1900) { const e = document.createElement("div"); e.style.cssText = `inset:0;perspective:${tiefe}px;transform-style:preserve-3d`; $("buehne").insertBefore(e, vor); return e; }
/** Eine Fotokarte, Mitte im Ursprung. Titel und Zeile stehen auf dunklem Verlauf. */
function foto(eltern, src, { b, h, titel = "", unter = "", px = 44, r = 44 }) {
  const e = document.createElement("div"); e.className = "foto";
  e.style.cssText = `width:${b}px;height:${h}px;margin:${-h / 2}px 0 0 ${-b / 2}px;border-radius:${r * E}px`;
  const i = new Image(); i.src = FOTO + src; bereit.push(i.decode()); e.append(i);
  if (titel) e.insertAdjacentHTML("beforeend", `<div class="fuss" style="padding:${px * 2.2 * E}px ${px * .9 * E}px ${px * .75 * E}px;font-size:${px * E}px">${titel}${unter ? `<small style="font-size:${px * .72 * E}px">${unter}</small>` : ""}</div>`);
  eltern.append(e); return e;
}
/** Stellt ein Element in den Raum: Ort in Bildpunkten, Drehung in Grad. */
const legen = (e, { x = 0, y = 0, z = 0, s = 1, rx = 0, ry = 0, rz = 0, op = 1 }) => {
  e.style.visibility = op <= .001 ? "hidden" : "visible"; e.style.opacity = op;
  e.style.transform = `translate3d(${x}px,${y}px,${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${s})`;
};
/** Eine Wand aus Bildern. Gibt das Element und die Kacheln mit Losnummer zurück. */
function wandAus(eltern, liste, { spalten, b, h, luecke = 16 }) {
  const w = document.createElement("div"); w.className = "wand"; eltern.append(w);
  const zeilen = Math.ceil(liste.length / spalten);
  return { w, zeilen, kacheln: liste.map((src, i) => { const e = foto(w, src, { b, h, r: 22 }), x = (i % spalten - (spalten - 1) / 2) * (b + luecke), y = (Math.floor(i / spalten) - (zeilen - 1) / 2) * (h + luecke); return { e, x, y, los: zufall(), fern: Math.hypot(x, y) }; }) };
}
/** Ein Bogen mit runden Enden, Winkel in Umdrehungen ab oben. */
function bogen(ctx, x, y, r, dick, von, bis, farbe, { hell = 1, glut = 0 } = {}) {
  if (bis - von < .0005 || hell <= 0) return;
  ctx.save(); ctx.globalAlpha = hell; ctx.lineCap = "round"; ctx.lineWidth = dick; ctx.strokeStyle = `rgb(${farbe})`; if (glut) { ctx.shadowColor = `rgb(${farbe})`; ctx.shadowBlur = glut; }
  ctx.beginPath(); ctx.arc(x, y, r, (von - .25) * Math.PI * 2, (bis - .25) * Math.PI * 2); ctx.stroke(); ctx.restore();
}
/** Text auf die Leinwand, Poppins, mittig. */
function wort(ctx, text, x, y, px, { farbe = "238,246,250", hell = 1, fett = 600, links = false, eng = -.04 } = {}) {
  if (hell <= 0) return; ctx.save(); ctx.globalAlpha = hell; ctx.font = `${fett} ${px * E}px Poppins`; ctx.letterSpacing = `${px * eng * E}px`; ctx.textAlign = links ? "left" : "center"; ctx.textBaseline = "middle"; ctx.fillStyle = `rgb(${farbe})`; ctx.fillText(text, x, y); ctx.restore();
}
/** Die ganze Fläche in einer Farbe, für harte Schnitte. Liegt unter Schrift und Bild. */
const flut = document.createElement("div"); flut.style.cssText = "inset:0;visibility:hidden"; $("buehne").insertBefore(flut, raum);
const fluten = (farbe) => { flut.style.visibility = farbe ? "visible" : "hidden"; if (farbe) flut.style.background = farbe; };
/** Die Muskelkarte der App. `farbe(partien)` gibt "r,g,b" und Deckung oder null. */
function koerper(eltern) {
  const e = document.createElement("div"); e.className = "koerper";
  e.innerHTML = `<svg viewBox="112 -8 542 512"><path d="${STOFF.umriss}" fill="#1b232d"/>${STOFF.flaechen.map(([, d]) => `<path d="${d}" fill="#566474"/>`).join("")}${STOFF.flaechen.map(([p, d]) => `<path class="f" data-p="${p.join(",")}" d="${d}" fill="#fff" opacity="0"/>`).join("")}</svg>`;
  eltern.append(e); const f = [...e.querySelectorAll(".f")].map((x) => [x, x.dataset.p.split(",")]);
  return { e, faerben: (wahl) => f.forEach(([x, p]) => { const w = wahl(p); x.setAttribute("opacity", w ? w[1] : 0); if (w) { x.setAttribute("fill", `rgb(${w[0]})`); x.style.filter = w[2] ? `drop-shadow(0 0 ${w[2]}px rgb(${w[0]}))` : "none"; } }) };
}
/** Eine Blase wie im Gespräch der App. */
function blase(html, { eigen = false, px = 44, breite }) {
  const e = document.createElement("div"); e.className = `blase ${eigen ? "eigen" : ""}`; e.style.cssText = `font-size:${px * E}px;width:${breite * E}px;margin-left:${-breite / 2 * E}px`; e.innerHTML = html; $("saetze").append(e); return e;
}
