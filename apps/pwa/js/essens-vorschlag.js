/*
 * Was passt noch in den Tag: je offener Mahlzeit ein Gericht als Karte mit Foto.
 *
 * Vorher stand hier ein Absatz aus Zahlen und Zutaten, einmal vom Modell und
 * darunter noch einmal aus den Rezepten. Der Nutzer: "viel zu viel Text". Jetzt
 * zählt ein Blick: Foto, Name, drei Zahlen, ein Plus. Zutaten erst auf Tipp.
 */
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const zahl = (n) => Math.round(n).toLocaleString("de-DE");
const menge = (p) => (p.menge.endsWith(" g") ? `${p.menge} ${p.name}` : p.menge);

/** Eine Zeile je Mahlzeit. `blick` hält je Art, das wievielte Gericht gerade gezeigt wird. */
export function vorschlagHtml(gruppen, blick = {}) {
  return gruppen.map(({ art, name, ziel, empfehlungen }) => {
    const kopf = `<div class="vs-kopf"><b>${esc(name)}</b>${gruppen.length > 1 ? `<span>${zahl(ziel.kcal)} kcal, ${zahl(ziel.proteinG)} g Protein</span>` : ""}</div>`;
    if (!empfehlungen.length) return `<section class="vs">${kopf}<p class="vs-leer">Dazu passt gerade kein Rezept.</p></section>`;
    const e = empfehlungen[(blick[art] ?? 0) % empfehlungen.length];
    const bild = e.rezept.foto
      ? `<img src="img/rezepte/${encodeURIComponent(e.rezept.id)}.jpg" alt="" loading="lazy" width="112" height="112">`
      : `<span class="vs-ohnebild" aria-hidden="true"></span>`;
    return `<section class="vs" data-vs="${esc(art)}">${kopf}
      <div class="vs-karte">${bild}
        <div class="vs-text"><b>${esc(e.rezept.name)}</b><span>${zahl(e.summe.kcal)} kcal<br>${zahl(e.summe.proteinG)} g Protein, ${e.rezept.minuten}&nbsp;Min.</span></div>
        <button type="button" class="vs-plus" data-vs-plus aria-label="${esc(e.rezept.name)} eintragen"><span aria-hidden="true"></span></button></div>
      <div class="vs-fuss"><details><summary>Zutaten</summary><ul>${e.posten.map((p) => `<li>${esc(menge(p))}</li>`).join("")}</ul></details>
        ${empfehlungen.length > 1 ? '<button type="button" class="vs-anders" data-vs-anders>Anderes Gericht</button>' : ""}</div></section>`;
  }).join("");
}

/**
 * Hängt die Karten in ein Element. `gruppen` rechnet neu, `eintragen` bekommt
 * das gewählte Gericht. Gibt eine Funktion zum Neuzeichnen zurück.
 */
export function vorschlagAnsicht(wurzel, { gruppen, eintragen, leer = "" }) {
  const blick = {};
  let stand = [];
  const zeichnen = () => {
    stand = gruppen();
    wurzel.innerHTML = stand.length ? vorschlagHtml(stand, blick) : leer ? `<p class="vs-leer">${esc(leer)}</p>` : "";
  };
  wurzel.addEventListener("click", (ev) => {
    const art = ev.target.closest("[data-vs]")?.dataset.vs;
    const g = stand.find((x) => x.art === art);
    if (!g) return;
    if (ev.target.closest("[data-vs-anders]")) { blick[art] = (blick[art] ?? 0) + 1; zeichnen(); return; }
    if (ev.target.closest("[data-vs-plus]")) eintragen(g.empfehlungen[(blick[art] ?? 0) % g.empfehlungen.length], g.art);
  });
  return zeichnen;
}
