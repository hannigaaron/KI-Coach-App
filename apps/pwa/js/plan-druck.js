/**
 * Der Essensplan zum Ausdrucken, für den Kühlschrank.
 *
 * Reines HTML aus dem gerechneten Plan, ohne `document`, damit es ohne Browser
 * getestet wird. Seite 1: die Übersicht, je Tag die Gerichte. Dann die
 * Einkaufsliste zum Abhaken, danach jedes Gericht einmal mit Zutaten und
 * Schritten. Die Nährwerte stehen so da, wie der Kern sie aus den Zutaten
 * rechnet. Mit Mitessern steht bei jedem Gericht auch die Menge für alle.
 */
import { einkaufsMenge, mahlzeitFaktor } from "@daevo/core";

const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const WT = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const KURZ = { fruehstueck: "Frühstück", mittagessen: "Mittag", abendessen: "Abend", snack: "Snack" };

function datumKurz(iso) {
  const d = new Date(`${iso}T12:00:00`);
  return `${WT[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}.`;
}

/** Ein Block je Woche, damit ein Monat auf mehrere Seiten passt. */
function uebersicht(plan) {
  const arten = ["fruehstueck", "mittagessen", "snack", "abendessen"].filter((a) => plan.tage.some((t) => t.mahlzeiten.some((m) => m.art === a)));
  const wochen = [];
  for (let i = 0; i < plan.tage.length; i += 7) wochen.push(plan.tage.slice(i, i + 7));
  return wochen.map((tage, w) => `<table class="pd-tabelle">
    ${wochen.length > 1 ? `<caption>Woche ${w + 1}</caption>` : ""}
    <thead><tr><th></th>${tage.map((t) => `<th>${esc(datumKurz(t.datum))}${t.stress ? "<small>stressig</small>" : ""}</th>`).join("")}</tr></thead>
    <tbody>${arten.map((a) => `<tr><th>${KURZ[a]}</th>${tage.map((t) => {
      const m = t.mahlzeiten.find((x) => x.art === a);
      return `<td>${m ? `${esc(m.empfehlung.rezept.name)}<small>${m.empfehlung.summe.kcal} kcal${m.vorkochen === "doppelt" ? ", doppelt kochen" : m.vorkochen === "vorgekocht" ? ", vom Vortag" : ""}</small>` : ""}</td>`;
    }).join("")}</tr>`).join("")}
    <tr class="pd-summe"><th>Tag</th>${tage.map((t) => `<td>${t.summe.kcal} kcal<small>${t.summe.proteinG} g Protein</small></td>`).join("")}</tr></tbody>
  </table>`).join("");
}

function einkauf(plan) {
  if (!plan.einkauf.length) return "";
  return `<section class="pd-seite"><h2>Einkaufsliste</h2>
    <ul class="pd-einkauf">${plan.einkauf.map((p) => `<li><span class="pd-box"></span>${esc(p.name)}<b>${esc(p.menge)}</b>${p.imVorrat ? "<small>zuhause</small>" : ""}</li>`).join("")}</ul></section>`;
}

function rezepte(plan) {
  const gesehen = new Map();
  for (const t of plan.tage) for (const m of t.mahlzeiten) if (!gesehen.has(m.empfehlung.rezept.id)) gesehen.set(m.empfehlung.rezept.id, { m, ziel: t.ziel });
  const mitessen = plan.personen?.length > 0;
  return `<section class="pd-seite"><h2>Rezepte</h2>${[...gesehen.values()].map(({ m, ziel }) => {
    const e = m.empfehlung;
    const f = mitessen ? mahlzeitFaktor(plan.personen, m.art, ziel.kcal) : 1;
    return `<article class="pd-rezept"><h3>${esc(e.rezept.name)}</h3>
      <p>${e.rezept.minuten} Minuten, deine Portion ${e.summe.kcal} kcal, ${e.summe.proteinG} g Protein</p>
      <ul>${e.posten.map((p) => `<li>${esc(p.name)}<b>${esc(p.menge)}</b>${f > 1 ? `<i>alle: ${esc(einkaufsMenge(p.key, p.gramm * f))}</i>` : ""}</li>`).join("")}</ul>
      <ol>${e.rezept.schritte.map((s) => `<li>${esc(s)}</li>`).join("")}</ol></article>`;
  }).join("")}</section>`;
}

/**
 * `plan` aus `essensplanRechnen`. Gibt den Inhalt für den Druckbereich zurück.
 */
export function planDruckHtml(plan, { titel = "Mein Essensplan" } = {}) {
  const von = plan.tage[0]?.datum;
  const bis = plan.tage.at(-1)?.datum;
  const z = plan.tage[0]?.ziel;
  const personen = plan.personen?.length ? ` · für ${plan.personen.length + 1} Personen` : "";
  return `<section class="pd-seite">
    <h1>${esc(titel)}</h1>
    <p class="pd-unter">${esc(datumKurz(von))} bis ${esc(datumKurz(bis))}${esc(personen)}${z ? ` · Ziel ${z.kcal} kcal, ${z.proteinG} g Protein` : ""}</p>
    ${uebersicht(plan)}
    <p class="pd-fuss">Nährwerte sind Richtwerte, aus den Zutaten gerechnet. Kein Ersatz für ärztlichen oder ernährungsberaterischen Rat. daevo</p>
  </section>${einkauf(plan)}${rezepte(plan)}`;
}
