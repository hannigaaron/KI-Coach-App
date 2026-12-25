/**
 * Bewegung, die etwas sagt.
 *
 * Ringe und Balken laufen von ihrem letzten Stand auf den neuen, Zahlen
 * zählen hoch, Zeilen gleiten heraus statt zu verschwinden, und eine Zeile
 * lässt sich zum Löschen nach links wischen. Jede dieser Bewegungen
 * beantwortet eine Frage: was hat sich geändert, und wohin ist es gegangen.
 * Ein Balken, der ohne Übergang von 40 auf 70 Prozent springt, zeigt den
 * neuen Stand, aber nicht, dass die Mahlzeit eben ihn verschoben hat.
 *
 * Der Weg ist ein Beobachter auf dem Dokument und kein Aufruf an jeder
 * Stelle, die zeichnet. Die App baut Ringe und Balken bei jeder Änderung neu
 * auf, und eine Übergangsregel im Stylesheet greift bei einem neuen Element
 * nie. Gemerkt wird je Ring der letzte Wert, über die Kennung des nächsten
 * Vorfahren mit `id` und die Stelle darin. Beim ersten Zeichnen laufen sie
 * von null: das Öffnen der App sieht dann lebendig aus statt fertig.
 *
 * Wer in den Bedienungshilfen weniger Bewegung eingestellt hat, bekommt
 * keine davon. Die Werte stimmen trotzdem, nur ohne Weg dorthin.
 *
 * Gemessen wird nichts, alles läuft über die Web Animations API auf der
 * Grafikkarte, soweit der Browser es kann: Strichlänge, Breite, Deckkraft
 * und Verschiebung.
 */

const KURVE = "cubic-bezier(0.22, 1, 0.36, 1)";
const DAUER = 720;
const alt = new Map();
// Elemente, die schon einmal gelaufen sind. Ein Element, das bleibt und nur
// seinen Wert ändert, übernimmt die Übergangsregel im Stylesheet, und zwei
// Bewegungen übereinander ruckeln.
const gesehen = new WeakSet();
const ZAHLEN = "[data-zaehlen], .held-zahl, #kcalEaten";

export const wenigBewegung = () => Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

function schluessel(el, art) {
  const anker = el.closest("[id]");
  const id = anker?.id ?? "seite";
  const liste = anker ? [...anker.querySelectorAll(art)] : [];
  return `${id}|${art}|${liste.indexOf(el)}`;
}

const sichtbar = (el) => !el.closest("[hidden]") && el.getClientRects().length > 0;

/** Ein Bogen ist ein Kreis mit `stroke-dasharray` "Länge Umfang". */
function bogenLaenge(kreis) {
  const teile = String(kreis.getAttribute("stroke-dasharray") ?? "").split(/[\s,]+/).map(Number);
  if (teile.length !== 2 || !teile.every(Number.isFinite)) return null;
  const r = Number(kreis.getAttribute("r"));
  if (!(r > 0) || Math.abs(teile[1] - 2 * Math.PI * r) > 1) return null;
  return { laenge: teile[0], umfang: teile[1] };
}

function boegen(wurzel) {
  for (const kreis of wurzel.querySelectorAll("svg circle[stroke-dasharray]")) {
    if (gesehen.has(kreis) || !sichtbar(kreis)) continue;
    gesehen.add(kreis);
    const b = bogenLaenge(kreis);
    if (!b) continue;
    const k = schluessel(kreis, "svg circle[stroke-dasharray]");
    const von = alt.get(k) ?? 0;
    alt.set(k, b.laenge);
    if (Math.abs(von - b.laenge) < 0.5) continue;
    kreis.animate(
      [{ strokeDasharray: `${von} ${b.umfang}` }, { strokeDasharray: `${b.laenge} ${b.umfang}` }],
      { duration: DAUER, easing: KURVE },
    );
  }
}

function balken(wurzel) {
  for (const i of wurzel.querySelectorAll(".balken > i, .ab-partien i")) {
    if (gesehen.has(i) || !sichtbar(i)) continue;
    gesehen.add(i);
    const ziel = i.getBoundingClientRect().width;
    const k = schluessel(i, ".balken > i, .ab-partien i");
    const von = alt.get(k) ?? 0;
    alt.set(k, ziel);
    if (Math.abs(von - ziel) < 1 || !ziel) continue;
    const start = Math.max(0, Math.min(1, von / ziel));
    i.animate([{ transform: `scaleX(${start})` }, { transform: "scaleX(1)" }], { duration: DAUER, easing: KURVE });
  }
}

/** Liest "1.234,5" als 1234.5. */
function zahlLesen(text) {
  const m = String(text).trim().match(/^(-?[\d.]+(?:,\d+)?)(.*)$/);
  if (!m) return null;
  const wert = Number(m[1].replace(/\./g, "").replace(",", "."));
  return Number.isFinite(wert) ? { wert, rest: m[2], komma: m[1].includes(",") } : null;
}

const format = (x, komma) => new Intl.NumberFormat("de-DE", { maximumFractionDigits: komma ? 1 : 0 }).format(x);

/** Zählt eine Zahl von `von` auf ihren Wert. Der Text am Ende bleibt stehen. */
const zaehltGerade = new WeakSet();
function zaehlen(el, von, ziel) {
  const start = performance.now();
  // Jedes Bild ändert den Text, und der Beobachter sähe darin eine neue
  // Zahl. Solange gezählt wird, gilt das Element als beschäftigt.
  zaehltGerade.add(el);
  const endText = el.textContent;
  let geschrieben = endText;
  const schritt = (t) => {
    // Hat die App inzwischen selbst einen neuen Wert geschrieben, gilt der.
    if (el.textContent !== geschrieben) { zaehltGerade.delete(el); return; }
    const p = Math.min(1, (t - start) / DAUER);
    const e = 1 - (1 - p) ** 3;
    geschrieben = p < 1 ? `${format(von + (ziel.wert - von) * e, ziel.komma)}${ziel.rest}` : endText;
    el.textContent = geschrieben;
    if (p < 1) requestAnimationFrame(schritt);
    else requestAnimationFrame(() => zaehltGerade.delete(el));
  };
  requestAnimationFrame(schritt);
}

function zahlen(wurzel) {
  for (const el of wurzel.querySelectorAll(ZAHLEN)) {
    if (zaehltGerade.has(el) || !sichtbar(el) || el.children.length) continue;
    const ziel = zahlLesen(el.textContent);
    if (!ziel || Math.abs(ziel.wert) > 1e6) continue;
    const k = schluessel(el, ZAHLEN);
    const von = alt.get(k) ?? 0;
    alt.set(k, ziel.wert);
    if (von === ziel.wert) continue;
    zaehlen(el, von, ziel);
  }
}

/** Läuft einmal über das Dokument oder einen Teil davon. */
export function laufen(wurzel = document) {
  if (wenigBewegung()) return;
  try {
    boegen(wurzel);
    balken(wurzel);
    zahlen(wurzel);
  } catch {
    // Bewegung ist eine Zugabe. Ein Fehler hier darf nichts anderes aufhalten.
  }
}

/** Zahlen in einem frisch gefüllten Bereich hochzählen, ohne Gedächtnis. */
export function zahlenZaehlen(wurzel) {
  if (wenigBewegung()) return;
  for (const el of wurzel.querySelectorAll("[data-zaehlen]")) {
    const ziel = zahlLesen(el.textContent);
    if (!ziel) continue;
    alt.set(schluessel(el, ZAHLEN), ziel.wert);
    zaehlen(el, 0, ziel);
  }
  balken(wurzel);
}

/**
 * Beobachtet das Dokument und lässt nach jedem Neuzeichnen laufen,
 * gebündelt auf ein Bild. Ein Eingabefeld, das tippt, löst nichts aus:
 * geprüft werden nur Bereiche, in die Elemente eingefügt wurden.
 */
export function bewegungStarten() {
  if (!globalThis.MutationObserver || !document.body) return;
  let geplant = false;
  const beobachter = new MutationObserver((liste) => {
    if (geplant) return;
    if (!liste.some((m) => m.addedNodes.length)) return;
    geplant = true;
    requestAnimationFrame(() => { geplant = false; laufen(document); });
  });
  beobachter.observe(document.body, { childList: true, subtree: true });
  // Auf dem iPhone greift :active erst mit einem Listener für Berührungen.
  document.addEventListener("touchstart", () => {}, { passive: true });
  laufen(document);
}

/** Eine Zeile gleitet aus und klappt zusammen, dann `fertig`. */
export function zeileRaus(el, fertig = () => {}) {
  if (!el || wenigBewegung() || !el.animate) { fertig(); return; }
  const hoehe = el.getBoundingClientRect().height;
  el.style.overflow = "hidden";
  const a = el.animate([
    { transform: el.style.transform || "translateX(0)", opacity: 1, height: `${hoehe}px` },
    { transform: "translateX(-24%)", opacity: 0, height: `${hoehe}px`, offset: 0.55 },
    { transform: "translateX(-24%)", opacity: 0, height: "0px", paddingTop: "0px", paddingBottom: "0px", marginTop: "0px", marginBottom: "0px" },
  ], { duration: 340, easing: KURVE, fill: "forwards" });
  a.onfinish = fertig;
}

/**
 * Wischen zum Löschen. Ab einem Drittel der Breite oder einem schnellen
 * Schwung löscht die Zeile, darunter federt sie zurück. Senkrechte
 * Bewegungen bleiben Scrollen: entschieden wird nach den ersten acht Pixeln.
 */
export function wischenZumLoeschen(liste, auswahl, loeschen) {
  if (!liste) return;
  let zeile = null; let x0 = 0; let y0 = 0; let t0 = 0; let dx = 0; let richtung = null;
  const zurueck = (el) => {
    el.style.transition = `transform 260ms ${KURVE}`;
    el.style.transform = "";
    el.classList.remove("wischt");
    setTimeout(() => { el.style.transition = ""; }, 280);
  };
  liste.addEventListener("touchstart", (e) => {
    const z = e.target.closest(auswahl);
    if (!z || e.touches.length !== 1) return;
    zeile = z; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = performance.now(); dx = 0; richtung = null;
  }, { passive: true });
  liste.addEventListener("touchmove", (e) => {
    if (!zeile) return;
    const mx = e.touches[0].clientX - x0;
    const my = e.touches[0].clientY - y0;
    if (!richtung && Math.hypot(mx, my) > 8) richtung = Math.abs(mx) > Math.abs(my) * 1.2 && mx < 0 ? "x" : "y";
    if (richtung !== "x") return;
    e.preventDefault();
    dx = Math.min(0, mx);
    zeile.classList.add("wischt");
    zeile.style.transform = `translateX(${dx}px)`;
  }, { passive: false });
  liste.addEventListener("touchend", () => {
    if (!zeile) return;
    const z = zeile; zeile = null;
    if (richtung !== "x") return;
    const breite = z.getBoundingClientRect().width;
    const schnell = -dx / Math.max(1, performance.now() - t0) > 0.6;
    if (-dx > breite / 3 || (schnell && -dx > 40)) {
      z.style.transition = `transform 180ms ${KURVE}`;
      z.style.transform = `translateX(-${breite}px)`;
      setTimeout(() => loeschen(z), 170);
    } else zurueck(z);
  });
  liste.addEventListener("touchcancel", () => { if (zeile) zurueck(zeile); zeile = null; });
  // Der Klick nach einem Wischen öffnet die Zeile nicht.
  liste.addEventListener("click", (e) => {
    if (e.target.closest(auswahl)?.classList.contains("wischt")) { e.stopPropagation(); e.preventDefault(); }
  }, true);
}

/**
 * Wischen legt Aktionen frei. In `bahn` liegen die Aktionen (`aktionen`) und
 * darüber die Karte (`karte`). Die Karte folgt dem Finger nach links oder
 * rechts und rastet auf der Breite der Knöpfe ein. Nichts passiert ohne einen
 * Tipp auf einen Knopf: ein Termin, der beim Scrollen aus Versehen
 * verschwindet, ist schlimmer als ein Tipp mehr.
 *
 * Zeiger statt Berührung, damit es mit der Maus am Laptop genauso geht.
 * Senkrecht bleibt Scrollen, das regelt `touch-action: pan-y` im CSS.
 */
export function wischenAktionen(liste, { bahn, karte, aktionen, spueren = () => {} }) {
  if (!liste) return { schliessen: () => {} };
  let offen = null;
  let zug = null;
  let ebenGewischt = false;
  const setzen = (b, x, weich) => {
    const k = b.querySelector(karte);
    if (!k) return;
    k.style.transition = weich && !wenigBewegung() ? `transform 240ms ${KURVE}` : "none";
    k.style.transform = x ? `translateX(${x}px)` : "";
    b.classList.toggle("nach-rechts", x > 0);
  };
  const breite = (b) => b.querySelector(aktionen)?.getBoundingClientRect().width || 0;
  const schliessen = (b = offen) => {
    if (!b) return;
    if (offen === b) offen = null;
    setzen(b, 0, true);
    b.classList.remove("offen");
    // Erst wenn die Karte wieder darüber liegt, verschwinden die Knöpfe.
    setTimeout(() => { if (offen !== b && zug?.b !== b) b.classList.remove("wischt"); }, wenigBewegung() ? 0 : 250);
  };
  const oeffnen = (b, seite) => {
    if (offen && offen !== b) schliessen(offen);
    offen = b;
    b.classList.add("wischt", "offen");
    setzen(b, seite * breite(b), true);
  };

  liste.addEventListener("pointerdown", (e) => {
    ebenGewischt = false;
    const b = e.target.closest(bahn);
    if (offen && offen !== b) schliessen();
    if (!b || !b.querySelector(aktionen) || !e.isPrimary || e.button > 0 || e.target.closest(aktionen)) return;
    const start = offen === b ? (b.classList.contains("nach-rechts") ? 1 : -1) * breite(b) : 0;
    zug = { b, id: e.pointerId, x0: e.clientX, y0: e.clientY, start, x: start, letzte: e.clientX, zeit: e.timeStamp, tempo: 0, los: false };
  });
  liste.addEventListener("pointermove", (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    const mx = e.clientX - zug.x0;
    if (!zug.los) {
      const my = e.clientY - zug.y0;
      if (Math.hypot(mx, my) <= 8) return;
      if (Math.abs(mx) <= Math.abs(my) * 1.2) { zug = null; return; }
      zug.los = true;
      zug.b.classList.add("wischt");
      try { zug.b.setPointerCapture(zug.id); } catch { /* der Zeiger ist schon weg */ }
    }
    const dt = e.timeStamp - zug.zeit;
    if (dt > 0) { zug.tempo = (e.clientX - zug.letzte) / dt; zug.letzte = e.clientX; zug.zeit = e.timeStamp; }
    const w = breite(zug.b);
    const roh = zug.start + mx;
    // Über die Knöpfe hinaus geht es nur zäh weiter.
    zug.x = Math.abs(roh) > w ? Math.sign(roh) * (w + (Math.abs(roh) - w) * 0.2) : roh;
    setzen(zug.b, zug.x, false);
  });
  const ende = (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    const z = zug;
    zug = null;
    if (!z.los) return;
    ebenGewischt = true;
    const seite = Math.sign(z.x) || -1;
    const schwung = z.tempo * seite;
    const auf = schwung > 0.4 || (schwung > -0.4 && Math.abs(z.x) > breite(z.b) * 0.35);
    if (auf) { if (offen !== z.b) spueren("leicht"); oeffnen(z.b, seite); } else schliessen(z.b);
  };
  liste.addEventListener("pointerup", ende);
  liste.addEventListener("pointercancel", ende);
  liste.addEventListener("dragstart", (e) => { if (e.target.closest(bahn)) e.preventDefault(); });
  // Der Klick nach dem Wischen öffnet nichts, und ein Tipp auf die
  // verschobene Karte schiebt sie nur zurück.
  liste.addEventListener("click", (e) => {
    const b = e.target.closest(bahn);
    const knopf = e.target.closest(aktionen);
    if (ebenGewischt || (b && b === offen && !knopf)) {
      if (!ebenGewischt) schliessen(b);
      ebenGewischt = false;
      e.stopPropagation();
      e.preventDefault();
    }
  }, true);
  document.addEventListener("pointerdown", (e) => { if (offen && !liste.contains(e.target)) schliessen(); });
  // Mit der Tastatur: ein Knopf mit Fokus zeigt seine Aktionen.
  liste.addEventListener("focusin", (e) => {
    const b = e.target.closest(bahn);
    if (e.target.closest(aktionen)) { if (b !== offen) oeffnen(b, -1); } else if (offen && b !== offen) schliessen();
  });
  liste.addEventListener("focusout", (e) => { if (offen && !zug && e.relatedTarget && !offen.contains(e.relatedTarget)) schliessen(); });
  return { schliessen };
}

/** So breit ist der Streifen am linken Rand, in dem das Wischen beginnen darf. */
export const MENUE_RAND = 36;

/**
 * Ob das Menü nach dem Loslassen offen steht. `anteil` ist, wie viel davon zu
 * sehen ist (0 bis 1), `tempo` die Geschwindigkeit in Pixeln je Millisekunde,
 * nach rechts positiv. Ein schneller Schwung zählt mehr als der Weg.
 */
export function menueOffenNach(anteil, tempo) {
  if (tempo > 0.4) return true;
  if (tempo < -0.4) return false;
  return anteil > 0.4;
}

/**
 * Das Menü vom linken Rand hereinwischen und nach links wieder hinaus. Es
 * folgt dem Finger. Gehört wird nur auf `flaeche`, den Startbildschirm: Blätter
 * liegen daneben im Dokument und lösen deshalb nichts aus. Senkrechte
 * Bewegungen bleiben Scrollen.
 */
export function menueWischen({ flaeche, menue, oeffnen, schliessen }) {
  if (!flaeche || !menue) return;
  let zug = null;
  let uhr = 0;
  const sauber = () => { clearTimeout(uhr); menue.style.transition = ""; menue.style.transform = ""; };
  const stellen = (x) => { menue.style.transform = `translateX(${x}px)`; };

  const los = (e, warOffen) => {
    if (e.touches.length !== 1) { abbruch(); return; }
    const t = e.touches[0];
    if (!warOffen && (!menue.hidden || t.clientX > MENUE_RAND)) return;
    zug = { warOffen, x0: t.clientX, y0: t.clientY, richtung: null, x: 0, breite: 0, letzte: t.clientX, zeit: e.timeStamp, tempo: 0 };
  };
  const ziehen = (e) => {
    if (!zug) return;
    const t = e.touches[0];
    const mx = t.clientX - zug.x0;
    const my = t.clientY - zug.y0;
    if (!zug.richtung) {
      if (Math.hypot(mx, my) <= 8) return;
      const passt = zug.warOffen ? mx < 0 : mx > 0;
      if (!passt || Math.abs(mx) <= Math.abs(my) * 1.2) { zug = null; return; }
      zug.richtung = "x";
      sauber();
      if (!zug.warOffen) oeffnen();
      zug.breite = menue.getBoundingClientRect().width || 1;
    }
    if (e.cancelable) e.preventDefault();
    const dt = e.timeStamp - zug.zeit;
    if (dt > 0) { zug.tempo = (t.clientX - zug.letzte) / dt; zug.letzte = t.clientX; zug.zeit = e.timeStamp; }
    zug.x = Math.min(0, Math.max(-zug.breite, (zug.warOffen ? 0 : -zug.breite) + mx));
    stellen(zug.x);
  };
  const fertig = (offen) => {
    const { breite } = zug;
    zug = null;
    const ende = () => { sauber(); if (!offen) schliessen(); };
    if (wenigBewegung()) { ende(); return; }
    menue.style.transition = `transform 240ms ${KURVE}`;
    stellen(offen ? 0 : -breite);
    uhr = setTimeout(ende, 250);
  };
  const loslassen = (e) => {
    if (!zug?.richtung) { zug = null; return; }
    // Wer den Finger vor dem Loslassen still hält, schwingt nicht mehr.
    const tempo = e.timeStamp - zug.zeit > 80 ? 0 : zug.tempo;
    fertig(menueOffenNach(1 + zug.x / zug.breite, tempo));
  };
  function abbruch() {
    if (zug?.richtung) fertig(zug.warOffen); else zug = null;
  }

  for (const [el, warOffen] of [[flaeche, false], [menue, true]]) {
    el.addEventListener("touchstart", (e) => los(e, warOffen), { passive: true });
    el.addEventListener("touchmove", ziehen, { passive: false });
    el.addEventListener("touchend", loslassen);
    el.addEventListener("touchcancel", abbruch);
  }
}

/**
 * Zurück mit dem Finger vom linken Rand, wie in iOS. Die Seite folgt, darunter
 * liegt schon der Startbildschirm. Losgelassen drückt die Geste den Zurück
 * Knopf der Seite, damit es nur einen Weg zurück gibt und nicht zwei, die
 * auseinanderlaufen.
 *
 * `seite()` gibt die offene Seite oder null, `knopf(seite)` ihren Zurück Knopf,
 * `verlaesst(knopf)` ob er die Seite verlässt. Bei einer Unterseite rückt sie
 * nur ein Stück mit, sonst käme der Startbildschirm hervor und ginge wieder.
 */
export function zurueckWischen({ start, seite, knopf, verlaesst }) {
  let zug = null;
  const lang = 110;
  const aufraeumen = ({ el, geht }) => {
    for (const s of ["transition", "transform", "zIndex", "boxShadow"]) el.style[s] = "";
    if (geht && !el.hidden) start.hidden = true;
  };
  const enden = (weg) => {
    const z = zug;
    zug = null;
    if (!z.richtung) return;
    const ende = () => {
      if (weg) z.k.click();
      aufraeumen(z);
      // Der Startbildschirm liegt schon da und darf nicht noch einmal hereinrutschen.
      if (weg && z.geht) start.classList.remove("kommt-zurueck", "kommt-rein");
    };
    if (wenigBewegung()) { ende(); return; }
    z.el.style.transition = `transform 220ms ${KURVE}`;
    z.el.style.transform = `translateX(${weg && z.geht ? z.breite : 0}px)`;
    setTimeout(ende, weg && !z.geht ? 0 : 220);
  };
  document.addEventListener("touchstart", (e) => {
    if (zug || e.touches.length !== 1) { if (zug) enden(false); return; }
    const t = e.touches[0], el = seite();
    if (!el || t.clientX > MENUE_RAND || !el.contains(e.target)) return;
    const k = knopf(el);
    if (k) zug = { el, k, geht: verlaesst(k), x0: t.clientX, y0: t.clientY, richtung: null, x: 0, breite: 1, letzte: t.clientX, zeit: e.timeStamp, tempo: 0 };
  }, { passive: true });
  document.addEventListener("touchmove", (e) => {
    if (!zug) return;
    const t = e.touches[0], mx = t.clientX - zug.x0, my = t.clientY - zug.y0;
    if (!zug.richtung) {
      if (Math.hypot(mx, my) <= 8) return;
      if (mx <= Math.abs(my) * 1.2) { zug = null; return; }
      zug.richtung = "x";
      zug.breite = zug.el.getBoundingClientRect().width || 1;
      zug.el.classList.remove("kommt-zurueck", "kommt-rein");
      if (zug.geht) { start.classList.remove("kommt-zurueck", "kommt-rein"); start.hidden = false; zug.el.style.zIndex = "2"; zug.el.style.boxShadow = "0 0 40px rgba(0, 0, 0, .35)"; }
    }
    if (e.cancelable) e.preventDefault();
    const dt = e.timeStamp - zug.zeit;
    if (dt > 0) { zug.tempo = (t.clientX - zug.letzte) / dt; zug.letzte = t.clientX; zug.zeit = e.timeStamp; }
    zug.x = Math.max(0, mx);
    zug.el.style.transform = `translateX(${zug.geht ? zug.x : Math.min(48, zug.x * 0.3)}px)`;
  }, { passive: false });
  document.addEventListener("touchend", (e) => {
    if (!zug) return;
    const tempo = e.timeStamp - zug.zeit > 80 ? 0 : zug.tempo;
    enden(Boolean(zug.richtung) && menueOffenNach(zug.x / (zug.geht ? zug.breite : lang * 2), tempo));
  });
  document.addEventListener("touchcancel", () => { if (zug) enden(false); });
}
