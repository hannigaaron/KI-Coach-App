/**
 * Die Kalenderseite als eine Zeitleiste: oben sieben Tage zum Antippen,
 * darunter der gewählte Tag mit Terminen, Essen, Aufgaben und Training in
 * der Reihenfolge der Uhr.
 *
 * Vorher standen dort dieselben Dinge viermal: das sortierte Briefing, die
 * Termine, die Mahlzeiten und der Tag im Detail mit einem Datumsfeld. Wer
 * wissen will, was um zwei ist, liest eine Leiste und nicht vier Listen. Die
 * Sortierung nach Stufen bleibt im Briefing, im Chat und im Morgen Check-in.
 *
 * Fasst weder `document` noch `window` an, getestet in
 * `kalender-zeitleiste.test.js`.
 */
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const WT = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const plus = (iso, n) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

/** Sieben Tage ab heute als Knöpfe, der gewählte ist hervorgehoben. */
export function tageLeisteHtml(heute, gewaehlt, anzahl = 7) {
  return Array.from({ length: anzahl }, (_, i) => {
    const tag = plus(heute, i);
    const d = new Date(`${tag}T12:00:00`);
    const an = tag === gewaehlt;
    return `<button type="button" class="kz-tag${an ? " an" : ""}" data-kal-tag="${tag}" aria-pressed="${an}" aria-label="${d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}">`
      + `<small>${WT[d.getDay()]}</small><b>${d.getDate()}</b></button>`;
  }).join("");
}

const ART = { termin: "Termin", essen: "Essen", aufgabe: "Aufgabe", training: "Training", arbeit: "Arbeit", ich: "Für dich" };

const strich = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ZEICHEN = {
  fertig: strich('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  ersetzen: strich('<path d="M4 8h13l-3-3M20 16H7l3 3"/>'),
  verschieben: strich('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  weg: strich('<path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7"/>'),
};

/**
 * Was sich mit einem Punkt tun lässt, wenn jemand ihn zur Seite wischt.
 * "Gegessen" gibt es nur heute: morgen ist noch nichts gegessen. Ein Training
 * ersetzt man nur heute, weil die Zusammenstellung immer für heute rechnet.
 */
export function aktionenFuer(p, { heute = true } = {}) {
  const verschieben = { tun: "verschieben", text: "Verschieben" };
  const ersetzen = { tun: "ersetzen", text: "Ersetzen" };
  // Vier Knöpfe nebeneinander: "Verschieben" passt dort nicht hinein, und beim
  // Essen verschiebt sich ohnehin nur die Uhrzeit.
  if (p.art === "essen" && p.mahlzeit) return [...(heute ? [{ tun: "fertig", text: "Gegessen" }] : []), ersetzen, { ...verschieben, kurz: "Zeit" }, { tun: "weg", text: "Löschen" }];
  if (p.art === "termin" && p.uid) return [ersetzen, verschieben, { tun: "weg", text: "Löschen" }];
  if (p.art === "aufgabe" && p.id) return [{ tun: "fertig", text: "Erledigt" }, verschieben, { tun: "weg", text: "Löschen" }];
  if (p.art === "training") return [...(heute ? [ersetzen] : []), verschieben, { tun: "weg", text: "Löschen" }];
  return [];
}

function aktionenHtml(p, i, heute) {
  const liste = aktionenFuer(p, { heute });
  if (!liste.length) return "";
  return `<div class="kz-tun" data-anzahl="${liste.length}">${liste.map((a) =>
    `<button type="button" class="kz-tun-${a.tun}" data-kz-tun="${a.tun}" data-kz="${i}" aria-label="${a.text}: ${esc(p.titel)}">${ZEICHEN[a.tun]}<span>${a.kurz ?? a.text}</span></button>`).join("")}</div>`;
}

/**
 * Die Leiste. `punkte` aus `briefingPunkte`, `jetzt` die Stelle des
 * nächsten Punkts oder -1, `uhr` macht aus Millisekunden "14:00",
 * `tausch` baut den Knopf zum Austauschen eines Essens,
 * `block` nennt die Art aus dem Ring, damit Punkt und Ring dieselbe Farbe
 * haben. Der Feierabend steht nicht als Karte da: er ist eine Grenze und kein Termin.
 */
export function zeitleisteHtml(punkte, { jetzt = -1, uhr, tausch = () => "", block = () => null, heute = true } = {}) {
  const liste = punkte.map((p, i) => ({ p, i })).filter(({ p }) => p.art !== "feierabend");
  if (!liste.length) return `<p class="kz-leer">Nichts eingetragen. Ein freier Tag, oder der Kalender ist nicht verbunden.</p>`;
  return `<ol class="kz-leiste">${liste.map(({ p, i }) => {
    const zeit = p.um === null || p.um === undefined ? "offen" : uhr(p.um);
    const bild = p.art === "essen" && p.foto && p.rezeptId
      ? `<img class="kz-bild" src="img/rezepte/${encodeURIComponent(p.rezeptId)}.jpg" alt="" loading="lazy" width="56" height="56">` : "";
    const haken = p.art === "aufgabe" && p.id
      ? `<button type="button" class="kz-haken" data-erledigt="${esc(p.id)}" aria-label="Erledigt: ${esc(p.titel)}"></button>` : "";
    let unter = p.unter ?? "";
    if (p.art === "essen") unter = unter.split(", ").slice(1, 3).join(" · ");
    if (p.art === "termin") unter = unter.replace(/^Termin /, "");
    if (p.art === "aufgabe") unter = unter.replace(/^Aufgabe, ?/, "").replace(/^Aufgabe$/, "");
    const konflikt = p.konflikt?.length
      ? `<small class="kz-konflikt"><span aria-hidden="true">!</span> Überschneidet sich mit ${esc(p.konflikt.join(", "))}</small>` : "";
    const rezept = p.art === "essen" && p.rezeptId ? ` data-rezept="${esc(p.rezeptId)}" role="button" tabindex="0"` : "";
    const art = p.art === "aufgabe" ? "aufgabe" : block(p) ?? p.art;
    return `<li class="kz-punkt kz-${p.art}${i === jetzt ? " jetzt" : ""}${p.konflikt?.length ? " kz-ueber" : ""}">`
      + `<time>${esc(zeit)}</time><span class="kz-dot${art === "aufgabe" ? "" : ` tb-${art}`}" aria-hidden="true"></span>`
      // Die Aktionen liegen hinter der Karte und kommen beim Wischen hervor.
      + `<div class="kz-bahn">${aktionenHtml(p, i, heute)}<div class="kz-karte"${rezept}>${haken}${bild}`
      // Austauschen sitzt als kleines Zeichen hinter den Kalorien, wie im
      // Entwurf: ein beschrifteter Knopf je Essen war grösser als das Gericht.
      + `<div class="kz-text"><b>${esc(p.titel)}</b>${unter || p.art === "essen" ? `<small>${esc(unter)}${p.art === "essen" ? tausch(p, zeit) : ""}</small>` : ""}${konflikt}</div>`
      + `<span class="kz-art${art === "aufgabe" ? "" : ` tb-${art}`}">${ART[art] ?? ART[p.art] ?? ""}</span></div></div></li>`;
  }).join("")}</ol>`;
}

/** "5 h verplant · frei 15:45 bis 22:45" aus dem Tagesablauf. */
export function tagZeile(a, { uhr, dauer }) {
  const teile = [];
  if (a.belegtMinuten > 0) teile.push(`${dauer(a.belegtMinuten)} verplant`);
  if (a.fokusblock) teile.push(`frei ${uhr(a.fokusblock.von)} bis ${uhr(a.fokusblock.bis)}`);
  const ganz = [...(a.geburtstage ?? []).map((n) => `${n} hat Geburtstag`), ...(a.ganztags ?? []).map((t) => t.titel)];
  if (ganz.length) teile.push(ganz.join(", "));
  return teile.join(" · ") || "Nichts verplant";
}
