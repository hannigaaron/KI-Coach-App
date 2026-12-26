/**
 * Die Übersichtskarte nach einem Training: Strecke, Puls, Tempo, Zeit und
 * Kalorien, so wie sie die Uhr oder das Wearable aufgezeichnet hat, im Look
 * von daevo. Als Karte im Chat und als Bild zum Teilen.
 *
 * Es steht nur, was gemessen wurde. Ohne Strecke gibt es kein Tempo, ohne Puls
 * keinen Ring dafür: eine Karte mit erfundenen Zahlen wäre schlimmer als eine
 * mit weniger. Dauer und Kalorien kommen aus dem Eintrag, der Rest nur, wenn
 * das Gerät ihn geliefert hat.
 *
 * `kennzahlenAus` und `trainingskarteHtml` fassen weder `document` noch
 * `window` an, die Tests laufen ohne Browser.
 */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const zahlDe = (x, stellen = 1) => new Intl.NumberFormat("de-DE", { maximumFractionDigits: stellen }).format(x);

/** Arten, bei denen ein Tempo in Minuten je Kilometer Sinn hat. */
const MIT_TEMPO = /lauf|jogg|geh|spazier|wander|walk|run|treppe/i;

export const ART_TITEL = { strength: "Krafttraining", team_sport: "Mannschaftstraining", cardio: "Ausdauertraining", mobility: "Mobility" };

/** Sekunden als "30:36" oder "1:05:12". */
export function dauerText(sekunden) {
  const s = Math.max(0, Math.round(sekunden));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const zwei = (x) => String(x).padStart(2, "0");
  return h ? `${h}:${zwei(m)}:${zwei(r)}` : `${m}:${zwei(r)}`;
}

/** Tempo als "13:35" je Kilometer, oder null. */
export function paceText(sekunden, km) {
  if (!(sekunden > 0) || !(km > 0.05)) return null;
  const je = sekunden / km;
  if (je > 3600) return null;
  return dauerText(je);
}

/**
 * Aus einem Training die Karte: bis zu drei Ringe und darunter bis zu vier
 * Zahlen. `t` hat die Felder eines Eintrags im Tag (`minutes`, `seconds`,
 * `kcal`, `puls`, `pulsMax`, `distanceKm`, `name`, `type`) oder der Meldung aus
 * Health (`minuten`, `sekunden`, `distanzKm`, `art`).
 */
export function kennzahlenAus(t) {
  const minuten = Number(t.minutes ?? t.minuten) || 0;
  const sekunden = Number(t.seconds ?? t.sekunden) || minuten * 60;
  const km = Number(t.distanceKm ?? t.distanzKm) || 0;
  const kcal = Number(t.kcal) || 0;
  const puls = Number(t.puls) || 0;
  const pulsMax = Number(t.pulsMax) || 0;
  const name = String(t.name || ART_TITEL[t.type ?? t.art] || "Training");
  const tempo = MIT_TEMPO.test(name) ? paceText(sekunden, km) : null;

  const ringe = [];
  if (km > 0) ringe.push({ id: "distanz", wert: zahlDe(km, 2), einheit: "km", name: "Distanz", gross: true });
  else ringe.push({ id: "dauer", wert: dauerText(sekunden), einheit: "", name: "Zeit", gross: true });
  const seite = [];
  if (puls > 0) seite.push({ id: "puls", wert: String(Math.round(puls)), einheit: "bpm", name: "Ø Herzfrequenz" });
  if (tempo) seite.push({ id: "pace", wert: tempo, einheit: "/km", name: "Ø Pace" });
  else if (pulsMax > 0 && puls > 0) seite.push({ id: "pulsmax", wert: String(Math.round(pulsMax)), einheit: "bpm", name: "Max. Puls" });
  else if (kcal > 0 && seite.length < 2) seite.push({ id: "kcal", wert: String(Math.round(kcal)), einheit: "kcal", name: "Kalorien" });
  ringe.push(...seite);

  const zahlen = [];
  if (km > 0) zahlen.push({ wert: dauerText(sekunden), name: "Gesamtzeit" });
  if (kcal > 0 && !ringe.some((r) => r.id === "kcal")) zahlen.push({ wert: String(Math.round(kcal)), name: "Gesamtkalorien" });
  if (pulsMax > 0 && !ringe.some((r) => r.id === "pulsmax")) zahlen.push({ wert: String(Math.round(pulsMax)), name: "Max. Puls" });
  if (Number(t.steps) > 0) zahlen.push({ wert: Math.round(t.steps).toLocaleString("de-DE"), name: "Schritte" });
  return { titel: name, tag: t.tag ?? t.datum ?? "", uhrzeit: t.at ?? t.uhrzeit ?? "", ringe, zahlen };
}

const RING_FARBEN = { distanz: ["#f59e42", "#ffd08a"], puls: ["#4f9cff", "#9b7bff"], pace: ["#2fd36f", "#8cf2a8"], pulsmax: ["#ff6b8b", "#ffb0c0"], kcal: ["#96d8f0", "#d6f0fa"], dauer: ["#96d8f0", "#d6f0fa"] };
export const ringFarbe = (id) => RING_FARBEN[id] ?? RING_FARBEN.kcal;

const WOCHENTAG = ["So.", "Mo.", "Di.", "Mi.", "Do.", "Fr.", "Sa."];
const MONAT = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sep.", "Okt.", "Nov.", "Dez."];

/** "15. Dez. um 18:54" */
export function kopfZeile(tag, uhrzeit) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(tag))) return uhrzeit ? `um ${uhrzeit}` : "";
  const d = new Date(`${tag}T12:00:00Z`);
  return `${WOCHENTAG[d.getUTCDay()]} ${d.getUTCDate()}. ${MONAT[d.getUTCMonth()]}${uhrzeit ? ` um ${uhrzeit}` : ""}`;
}

/** Die Karte im Chat, als HTML. Immer auf dunklem Grund, wie das Bild. */
export function trainingskarteHtml(karte) {
  const ringe = karte.ringe.map((r) => {
    const [a, b] = ringFarbe(r.id);
    return `<div class="tk-ring${r.gross ? " gross" : ""}" style="--a:${a};--b:${b};--z:${String(r.wert).length}"><b>${esc(r.wert)}</b><small>${esc(r.einheit)}</small><span>${esc(r.name)}</span></div>`;
  }).join("");
  const zahlen = karte.zahlen.map((z) => `<div><b>${esc(z.wert)}</b><span>${esc(z.name)}</span></div>`).join("");
  return `<div class="tk"><header><b>${esc(karte.titel)}</b><small>${esc(kopfZeile(karte.tag, karte.uhrzeit))}</small></header>`
    + `<div class="tk-ringe">${ringe}</div>${zahlen ? `<div class="tk-zahlen">${zahlen}</div>` : ""}`
    + `<button type="button" class="tk-teilen" data-karte-teilen>Als Bild teilen</button></div>`;
}

function bildLaden(src) {
  return new Promise((ok, fehler) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = fehler;
    img.src = src;
  });
}

/** Der Ring als Bogen von oben im Uhrzeigersinn, 300 Grad, runde Enden. Wie der Aktivitätsring im Logo. */
function ringZeichnen(g, x, y, r, dicke, farben) {
  const verlauf = g.createLinearGradient(x - r, y - r, x + r, y + r);
  verlauf.addColorStop(0, farben[0]);
  verlauf.addColorStop(1, farben[1]);
  g.lineCap = "round";
  g.lineWidth = dicke;
  g.strokeStyle = "rgba(255,255,255,0.08)";
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = verlauf;
  g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (300 / 360)); g.stroke();
}

/** Zeichnet die Karte als PNG, 1080 mal 1920. Schrift ist Satoshi, wenn sie geladen ist. */
export async function trainingsbild(karte) {
  const B = 1080, H = 1920;
  const c = document.createElement("canvas");
  c.width = B; c.height = H;
  const g = c.getContext("2d");
  const grund = g.createLinearGradient(0, 0, 0, H);
  grund.addColorStop(0, "#0b0d10"); grund.addColorStop(0.55, "#0e1620"); grund.addColorStop(1, "#0f2a3a");
  g.fillStyle = grund; g.fillRect(0, 0, B, H);
  const schein = g.createRadialGradient(B / 2, 880, 40, B / 2, 880, 720);
  schein.addColorStop(0, "rgba(150,216,240,0.14)"); schein.addColorStop(1, "rgba(150,216,240,0)");
  g.fillStyle = schein; g.fillRect(0, 0, B, H);

  const schrift = (gewicht, groesse) => `${gewicht} ${groesse}px Satoshi, system-ui, -apple-system, sans-serif`;
  g.textAlign = "left";
  g.fillStyle = "#ffffff"; g.font = schrift(700, 84);
  const titel = karte.titel.length > 20 ? `${karte.titel.slice(0, 19)}…` : karte.titel;
  g.fillText(titel, 90, 250);
  g.fillStyle = "#96d8f0"; g.font = schrift(500, 40);
  g.fillText(kopfZeile(karte.tag, karte.uhrzeit), 90, 316);

  // Drei Ringe: der größte in der Mitte, die anderen links und rechts darunter versetzt.
  g.textAlign = "center";
  const ringe = karte.ringe.slice(0, 3);
  const platz = ringe.length === 1 ? [[B / 2, 820, 230]]
    : ringe.length === 2 ? [[B / 2, 700, 230], [B / 2, 1190, 170]]
    : [[B / 2, 670, 220], [B * 0.27, 1190, 170], [B * 0.73, 1190, 170]];
  ringe.forEach((r, i) => {
    const [x, y, rad] = platz[i];
    ringZeichnen(g, x, y, rad, rad > 200 ? 26 : 22, ringFarbe(r.id));
    g.fillStyle = "#ffffff";
    // "1:16:38" ist breiter als "542". Die Schrift wird kleiner, bis die Zahl in den Ring passt.
    let gr = rad > 200 ? 108 : 74;
    do { g.font = schrift(700, gr); gr -= 4; } while (g.measureText(r.wert).width > rad * 1.6 && gr > 30);
    g.fillText(r.wert, x, y + (rad > 200 ? 18 : 14));
    g.fillStyle = "#c9d3df"; g.font = schrift(500, rad > 200 ? 42 : 34);
    g.fillText(r.einheit, x, y + (rad > 200 ? 74 : 56));
    g.fillStyle = "#8b97a8"; g.font = schrift(500, 34);
    g.fillText(r.name, x, y + rad + 58);
  });

  // Die Zahlen darunter, zwei Spalten.
  const zahlen = karte.zahlen.slice(0, 4);
  zahlen.forEach((z, i) => {
    const x = i % 2 === 0 ? 180 : 600, y = 1545 + Math.floor(i / 2) * 120;
    g.textAlign = "left";
    g.fillStyle = "rgba(255,255,255,0.16)"; g.fillRect(x, y - 70, 300, 3);
    g.fillStyle = "#ffffff"; g.font = schrift(700, 62); g.fillText(z.wert, x, y);
    g.fillStyle = "#8b97a8"; g.font = schrift(500, 34); g.fillText(z.name, x, y + 46);
  });

  try {
    const marke = await bildLaden("brand/daevo-wordmark-white.svg");
    const mh = 64, mb = mh * (marke.width / marke.height || 3.2);
    g.drawImage(marke, (B - mb) / 2, H - 150, mb, mh);
  } catch {
    // Ohne Wortmarke bleibt das Bild ohne Absender, gesetzter Text ersetzt sie nicht.
  }
  return new Promise((ok) => c.toBlob(ok, "image/png"));
}

/** Teilt das Bild, sonst lädt es herunter. Ein Abbruch im Teilen ist kein Fehler. */
export async function trainingTeilen(karte) {
  const blob = await trainingsbild(karte);
  const datei = new File([blob], `daevo-${String(karte.titel).toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${karte.tag || "heute"}.png`, { type: "image/png" });
  if (navigator.canShare?.({ files: [datei] })) {
    try { await navigator.share({ files: [datei], title: karte.titel }); return "geteilt"; } catch (e) { if (e?.name === "AbortError") return "abgebrochen"; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = datei.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return "gespeichert";
}
