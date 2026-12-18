/**
 * Die Kalenderansicht als Raster: Tag und Woche mit Stundenlinien und
 * Terminen als Blöcke, Monat als Übersicht. Reine Funktionen, die Text
 * zurückgeben. Die Oberfläche und das Ziehen stehen in `kalender-ui.js`.
 *
 * Vorher war die Kalenderseite eine Liste mit Uhrzeiten. Wer einen Kalender
 * sucht, will sehen, wie lang ein Termin ist und was daneben liegt, und
 * das zeigt nur eine Fläche, deren Höhe die Dauer ist.
 *
 * Fasst weder `document` noch `window` an, getestet in
 * `kalender-raster.test.js`.
 */
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");

export const STUNDE_PX = 52;
export const RASTER_MIN = 15;
const WT = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

/** Lokaler Tag als "2026-12-10". Über `toISOString` verschöbe die Zeitzone den Tag. */
export const tagVon = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const plus = (iso, n) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return tagVon(d); };
export const tagBeginn = (iso) => new Date(`${iso}T00:00:00`).getTime();
export const uhr = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
/** Minuten seit Mitternacht in Ortszeit. */
export const minutenImTag = (ms) => { const d = new Date(ms); return d.getHours() * 60 + d.getMinutes(); };

/** Der Montag der Woche, in der `iso` liegt. */
export function montagVon(iso) {
  const w = new Date(`${iso}T12:00:00`).getDay();
  return plus(iso, w === 0 ? -6 : 1 - w);
}

/** Die Zeile über der Ansicht: "Do. 10. Dezember", "7. bis 13. Dezember", "Dezember 2026". */
export function titelFuer(modus, tag) {
  const d = new Date(`${tag}T12:00:00`);
  if (modus === "monat") return `${MONATE[d.getMonth()]} ${d.getFullYear()}`;
  if (modus === "woche") {
    const a = new Date(`${montagVon(tag)}T12:00:00`);
    const b = new Date(`${plus(montagVon(tag), 6)}T12:00:00`);
    return a.getMonth() === b.getMonth()
      ? `${a.getDate()}. bis ${b.getDate()}. ${MONATE[b.getMonth()]}`
      : `${a.getDate()}. ${MONATE[a.getMonth()].slice(0, 3)}. bis ${b.getDate()}. ${MONATE[b.getMonth()].slice(0, 3)}.`;
  }
  return `${WT[d.getDay()]}. ${d.getDate()}. ${MONATE[d.getMonth()]}`;
}

/** Ein Schritt vor oder zurück, je nach Ansicht. */
export function weiter(modus, tag, richtung) {
  if (modus === "monat") {
    const d = new Date(`${tag}T12:00:00`);
    d.setDate(1);
    d.setMonth(d.getMonth() + richtung);
    return tagVon(d);
  }
  return plus(tag, richtung * (modus === "woche" ? 7 : 1));
}

/** Ganztägig, oder um 00:00 beginnend und mindestens zwölf Stunden lang, wie ein Geburtstag. */
export function istGanz(t) {
  return Boolean(t.ganztags) || (minutenImTag(t.von) === 0 && t.bis - t.von >= 12 * 3600000);
}

/** Termine eines Tages, ganztägige getrennt. Ein Termin über Mitternacht zählt an beiden Tagen. */
export function termineAmTag(termine, tag) {
  const von = tagBeginn(tag);
  const bis = tagBeginn(plus(tag, 1));
  const liste = termine.filter((t) => t.bis > von && t.von < bis);
  return {
    ganz: liste.filter(istGanz).sort((a, b) => String(a.titel).localeCompare(String(b.titel), "de")),
    zeit: liste.filter((t) => !istGanz(t)).sort((a, b) => a.von - b.von || a.bis - b.bis),
  };
}

/**
 * Die Spalten für überlappende Termine, wie im Apple Kalender: wer sich mit
 * einem anderen überschneidet, bekommt eine schmalere Spalte daneben statt
 * darüber. Gruppen sind Ketten von Terminen, die sich berühren.
 */
export function blockLayout(zeit, tag) {
  const von0 = tagBeginn(tag);
  const bis0 = tagBeginn(plus(tag, 1));
  const bloecke = zeit.map((t) => ({
    t,
    von: Math.max(0, Math.round((Math.max(t.von, von0) - von0) / 60000)),
    bis: Math.min(1440, Math.round((Math.min(t.bis, bis0) - von0) / 60000)),
    spalte: 0,
    spalten: 1,
  })).map((b) => ({ ...b, bis: Math.max(b.bis, b.von + 20) }));
  let gruppe = [];
  let gruppenEnde = -1;
  const abschliessen = () => {
    const n = gruppe.reduce((m, b) => Math.max(m, b.spalte + 1), 1);
    gruppe.forEach((b) => { b.spalten = n; });
    gruppe = [];
  };
  for (const b of bloecke) {
    if (gruppe.length && b.von >= gruppenEnde) abschliessen();
    const belegt = new Set(gruppe.filter((x) => x.bis > b.von).map((x) => x.spalte));
    let s = 0;
    while (belegt.has(s)) s++;
    b.spalte = s;
    gruppe.push(b);
    gruppenEnde = Math.max(gruppenEnde, b.bis);
  }
  abschliessen();
  return bloecke;
}

/** Aus einer Höhe im Raster Minuten seit Mitternacht, auf `raster` Minuten gerundet. */
export function minutenAusPixel(y, stunde = STUNDE_PX, raster = RASTER_MIN) {
  const m = (y / stunde) * 60;
  return Math.max(0, Math.min(1440, Math.round(m / raster) * raster));
}

/** Milliseconds für Tag und Minuten seit Mitternacht. Über die Zeitumstellung stimmt die Uhrzeit, nicht die Stundenzahl. */
export function zeitpunkt(tag, minuten) {
  const d = new Date(`${tag}T00:00:00`);
  d.setHours(Math.floor(minuten / 60), minuten % 60, 0, 0);
  return d.getTime();
}

const art = (t) => (t.quelle === "daevo" ? "lokal" : t.daevo ? "daevo" : "fremd");

function blockHtml(b, wochenmodus) {
  const t = b.t;
  const top = (b.von / 60) * STUNDE_PX;
  const hoehe = Math.max(((b.bis - b.von) / 60) * STUNDE_PX, 18);
  const breit = 100 / b.spalten;
  const klein = hoehe < 34;
  const id = esc(t.uid ?? `${t.titel}-${t.von}`);
  return `<div class="kr-ev kr-${art(t)}${klein ? " klein" : ""}${wochenmodus ? " woche" : ""}" role="button" tabindex="0" data-kr-ev="${id}"`
    + ` style="top:${top}px;height:${hoehe}px;left:calc(${b.spalte * breit}% + 1px);width:calc(${breit}% - 3px)"`
    + ` aria-label="${esc(t.titel)}, ${uhr(t.von)} bis ${uhr(t.bis)}">`
    + `<b>${esc(t.titel)}</b>${klein ? "" : `<small>${uhr(t.von)}${wochenmodus ? "" : ` bis ${uhr(t.bis)}`}</small>`}`
    + `<i class="kr-griff" data-kr-griff aria-hidden="true"></i></div>`;
}

function stundenHtml() {
  return Array.from({ length: 24 }, (_, h) => `<span style="top:${h * STUNDE_PX}px">${h === 0 ? "" : `${pad(h)}:00`}</span>`).join("");
}

/**
 * Tag oder Woche. `tage` sind die Tage der Spalten, ein oder sieben.
 * `jetzt` ist die Zeit für die rote Linie, nur an heute sichtbar.
 */
export function rasterHtml(tage, termine, { heute, gewaehlt, jetzt = Date.now() } = {}) {
  const woche = tage.length > 1;
  const proTag = tage.map((tag) => ({ tag, ...termineAmTag(termine, tag) }));
  const kopf = woche
    ? `<div class="kr-kopf" style="--n:${tage.length}"><span></span>${tage.map((tag) => {
      const d = new Date(`${tag}T12:00:00`);
      return `<button type="button" class="kr-kopf-tag${tag === heute ? " heute" : ""}${tag === gewaehlt ? " an" : ""}" data-kr-tag="${tag}" aria-label="${d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}">`
        + `<small>${WT[d.getDay()]}</small><b>${d.getDate()}</b></button>`;
    }).join("")}</div>` : "";
  const ganz = proTag.some((p) => p.ganz.length)
    ? `<div class="kr-ganz" style="--n:${tage.length}"><span>ganztägig</span>${proTag.map((p) =>
      `<div>${p.ganz.slice(0, 3).map((t) => `<em class="kr-chip">${esc(t.titel)}</em>`).join("")}${p.ganz.length > 3 ? `<em class="kr-chip mehr">+${p.ganz.length - 3}</em>` : ""}</div>`).join("")}</div>` : "";
  const spalten = proTag.map((p) => {
    const bloecke = blockLayout(p.zeit, p.tag).map((b) => blockHtml(b, woche)).join("");
    const linie = p.tag === heute
      ? `<div class="kr-jetzt" style="top:${(minutenImTag(jetzt) / 60) * STUNDE_PX}px"><i></i></div>` : "";
    return `<div class="kr-spalte${p.tag === heute ? " heute" : ""}" data-kr-spalte="${p.tag}">${linie}${bloecke}</div>`;
  }).join("");
  return `${kopf}${ganz}<div class="kr-scroll" id="krScroll"><div class="kr-grid" style="--n:${tage.length};--std:${STUNDE_PX}px">`
    + `<div class="kr-stunden" aria-hidden="true">${stundenHtml()}</div>${spalten}</div></div>`;
}

/** Der Monat als Übersicht: je Tag die Zahl und bis zu drei Punkte, ein Tipp öffnet den Tag. */
export function monatHtml(tag, termine, { heute, gewaehlt } = {}) {
  const d = new Date(`${tag}T12:00:00`);
  const erster = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`;
  const start = montagVon(erster);
  const zellen = Array.from({ length: 42 }, (_, i) => plus(start, i));
  // Nur so viele Wochen, wie der Monat braucht.
  const letzte = zellen.map((z) => z.slice(0, 7)).lastIndexOf(erster.slice(0, 7));
  const wochen = Math.ceil((letzte + 1) / 7);
  const kopf = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((w) => `<span>${w}</span>`).join("");
  const felder = zellen.slice(0, wochen * 7).map((z) => {
    const { ganz, zeit } = termineAmTag(termine, z);
    const alle = [...ganz, ...zeit];
    const punkte = alle.slice(0, 3).map((t) => `<i class="kr-p kr-${art(t)}"></i>`).join("");
    const mehr = alle.length > 3 ? `<small>+${alle.length - 3}</small>` : "";
    const aus = z.slice(0, 7) !== erster.slice(0, 7);
    return `<button type="button" class="kr-zelle${aus ? " aus" : ""}${z === heute ? " heute" : ""}${z === gewaehlt ? " an" : ""}" data-kr-tag="${z}" aria-label="${new Date(`${z}T12:00:00`).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}${alle.length ? `, ${alle.length} Termine` : ""}">`
      + `<b>${Number(z.slice(8))}</b><span class="kr-ps">${punkte}${mehr}</span></button>`;
  }).join("");
  return `<div class="kr-monat"><div class="kr-monat-kopf">${kopf}</div><div class="kr-monat-grid">${felder}</div></div>${agendaHtml(termine, gewaehlt || heute)}`;
}

/**
 * Die Termine des gewählten Tages unter dem Monat. Ein Tipp auf einen Tag
 * wählt ihn nur noch, statt die Ansicht zu wechseln: der Monat bleibt stehen,
 * darunter steht, was an diesem Tag ist. Mit Streifen links in der Farbe der
 * Quelle, ohne Kasten um jede Zeile. Wer den ganzen Tag sehen will, tippt auf
 * "Tag öffnen".
 */
function agendaHtml(termine, tag) {
  if (!tag) return "";
  const { ganz, zeit } = termineAmTag(termine, tag);
  const kopf = new Date(`${tag}T12:00:00`).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
  const zeile = (t, wann) => `<div class="kr-agenda-ev kr-${art(t)}" role="button" tabindex="0" data-kr-ev="${esc(t.uid ?? `${t.titel}-${t.von}`)}">`
    + `<small>${wann}</small><b>${esc(t.titel)}</b></div>`;
  const zeilen = [...ganz.map((t) => zeile(t, "ganztägig")), ...zeit.map((t) => zeile(t, uhr(t.von)))].join("");
  return `<div class="kr-agenda"><div class="kr-agenda-kopf"><h3>${esc(kopf)}</h3><button type="button" class="kr-agenda-auf" data-kr-tagoeffnen>Tag öffnen</button></div>`
    + (zeilen || `<p class="kr-agenda-leer">Nichts eingetragen.</p>`) + `</div>`;
}
