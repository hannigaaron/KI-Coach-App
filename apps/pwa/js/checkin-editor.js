/**
 * Das Blatt "Eigener Check-in": erst die Wahl zwischen selbst erstellen und
 * einen vorhandenen Fragebogen einfügen, dann derselbe Editor für beides. Aus
 * dem eingefügten Text macht `fragebogenLesen` im Kern Fragen, und der Nutzer
 * sieht sie, bevor etwas gespeichert ist.
 */
import { FRAGE_ARTEN_WAHL, FRAGEN_MAX, fragebogenLesen } from "@daevo/core";
import { eigenenBogenLoeschen, eigenenBogenSpeichern, bogenNach } from "./eigene-checkins.js";
import { newId } from "./storage.js";

const TAGE = [[1, "Montag"], [2, "Dienstag"], [3, "Mittwoch"], [4, "Donnerstag"], [5, "Freitag"], [6, "Samstag"], [0, "Sonntag"]];
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function checkinEditorStarten({ store, melde, fertig }) {
  const blatt = document.getElementById("ceBlatt");
  const inhalt = document.getElementById("ceInhalt");
  const fuss = document.getElementById("ceFuss");
  const titel = document.getElementById("ceTitel");
  const hinweis = document.getElementById("ceMeldung");
  // Solange das Blatt offen ist, steht eine Meldung darin.
  const sagen = (t) => { hinweis.textContent = t; hinweis.hidden = !t; };
  let seite = "wahl";
  let bogen = null;
  let text = "";
  let neu = true;
  let geaendert = false;
  let gewarnt = false;
  let loeschen = false;

  const leereFrage = () => ({ id: `q${newId()}`, text: "", typ: "text", pflicht: false });
  const leererBogen = () => ({ id: `eigen-${newId()}`, titel: "", einleitung: "", wochentag: 0, uhrzeit: "19:00", erinnern: true, fragen: [leereFrage()] });

  function schliessen() {
    blatt.hidden = true;
    document.body.classList.remove("blatt-offen");
    bogen = null; text = ""; geaendert = false; gewarnt = false; loeschen = false;
  }
  /** Zwölf getippte Fragen sind mit einem Tipp daneben nicht weg. */
  function schliessenFragen() {
    if (geaendert && !gewarnt) { gewarnt = true; sagen("Noch nicht gespeichert. Tipp nochmal zum Verwerfen."); return; }
    schliessen();
  }

  function frageHtml(f, i) {
    const art = f.typ;
    const zusatz = art === "auswahl" || art === "mehrfach"
      ? `<div class="field"><label for="ce-o-${i}">Antworten, eine je Zeile</label><textarea id="ce-o-${i}" rows="3" data-ce="optionen" placeholder="Gut&#10;Mittel&#10;Schlecht">${esc((f.optionen || []).join("\n"))}</textarea></div>`
      : art === "zahl"
        ? `<div class="field-row"><div class="field"><label for="ce-min-${i}">Von</label><input id="ce-min-${i}" type="number" inputmode="numeric" min="0" max="1000" data-ce="min" value="${f.min ?? 1}"></div><div class="field"><label for="ce-max-${i}">Bis</label><input id="ce-max-${i}" type="number" inputmode="numeric" min="1" max="1000" data-ce="max" value="${f.max ?? 10}"></div></div>`
        : "";
    return `<li class="ce-frage" data-ce-i="${i}">
      <div class="ce-kopf"><b>Frage ${i + 1}</b><span>
        <button type="button" class="ce-klein" data-ce-hoch="${i}" aria-label="Frage ${i + 1} nach oben"${i === 0 ? " disabled" : ""}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button>
        <button type="button" class="ce-klein" data-ce-weg="${i}" aria-label="Frage ${i + 1} löschen"><span class="kreuz"></span></button></span></div>
      <div class="field"><textarea id="ce-t-${i}" aria-label="Frage ${i + 1}" rows="2" maxlength="240" data-ce="text" placeholder="Wie war dein Energielevel?">${esc(f.text)}</textarea></div>
      <div class="field"><label for="ce-a-${i}">Antwort als</label><select id="ce-a-${i}" data-ce="typ">${FRAGE_ARTEN_WAHL.map((a) => `<option value="${a.typ}"${a.typ === art ? " selected" : ""}>${a.name}</option>`).join("")}</select></div>
      ${zusatz}
      <label class="ce-pflicht"><input type="checkbox" data-ce="pflicht"${f.pflicht ? " checked" : ""}><span>Muss beantwortet werden</span></label>
    </li>`;
  }

  function zeichnen() {
    loeschen = false;
    sagen("");
    fuss.hidden = seite === "wahl";
    if (seite === "wahl") {
      titel.textContent = "Eigener Check-in";
      inhalt.innerHTML = `<div class="ce-wahl">
        <button type="button" data-ce-seite="editor"><b>Check-in erstellen</b><span>Fragen selbst schreiben</span></button>
        <button type="button" data-ce-seite="einfuegen"><b>Vorhandenen Fragebogen einfügen</b><span>Text einfügen, daevo macht Fragen daraus</span></button>
      </div>`;
      return;
    }
    if (seite === "einfuegen") {
      titel.textContent = "Fragebogen einfügen";
      inhalt.innerHTML = `<div class="field"><label for="ceText">Dein Fragebogen</label><textarea id="ceText" class="ce-text" rows="12" placeholder="1. Wie war dein Energielevel? (1-10)&#10;2. Wie war dein Schlaf? (gut / mittel / schlecht)&#10;3. Worauf bist du stolz?">${esc(text)}</textarea></div>`;
      fuss.innerHTML = `<button type="button" class="ghost" data-ce-seite="wahl">Zurück</button><button type="button" class="primary" data-ce-lesen>Weiter</button>`;
      return;
    }
    titel.textContent = neu ? "Neuer Check-in" : "Check-in bearbeiten";
    inhalt.innerHTML = `<div class="field"><label for="ceName">Name</label><input id="ceName" type="text" maxlength="40" data-ce-b="titel" placeholder="Mein Wochen Check-in" value="${esc(bogen.titel)}"></div>
      <div class="field-row"><div class="field"><label for="ceTag">Jede Woche am</label><select id="ceTag" data-ce-b="wochentag">${TAGE.map(([n, w]) => `<option value="${n}"${n === bogen.wochentag ? " selected" : ""}>${w}</option>`).join("")}</select></div>
      <div class="field"><label for="ceUhr">Um</label><input id="ceUhr" type="time" data-ce-b="uhrzeit" value="${esc(bogen.uhrzeit)}"></div></div>
      <label class="ce-pflicht"><input type="checkbox" data-ce-b="erinnern"${bogen.erinnern ? " checked" : ""}><span>Erinnere mich daran</span></label>
      <ol class="ce-fragen" id="ceFragen">${bogen.fragen.map(frageHtml).join("")}</ol>
      <button type="button" class="ghost breit" data-ce-dazu>Frage hinzufügen</button>`;
    fuss.innerHTML = `${neu ? "" : `<button type="button" class="ghost gefahr" data-ce-loeschen>Löschen</button>`}<button type="button" class="primary" data-ce-speichern>Speichern</button>`;
  }
  const fragenNeu = () => { document.getElementById("ceFragen").innerHTML = bogen.fragen.map(frageHtml).join(""); };

  inhalt.addEventListener("input", (ev) => {
    const el = ev.target;
    gewarnt = false;
    sagen("");
    if (el.id === "ceText") { text = el.value; geaendert = Boolean(text.trim()); return; }
    if (!bogen) return;
    geaendert = true;
    const feld = el.dataset.ceB;
    if (feld) { bogen[feld] = feld === "erinnern" ? el.checked : feld === "wochentag" ? Number(el.value) : el.value; return; }
    const f = bogen.fragen[Number(el.closest("[data-ce-i]")?.dataset.ceI)];
    if (!f || !el.dataset.ce) return;
    const was = el.dataset.ce;
    if (was === "pflicht") f.pflicht = el.checked;
    else if (was === "optionen") f.optionen = el.value.split("\n").map((x) => x.trim()).filter(Boolean);
    else if (was === "typ") { f.typ = el.value; fragenNeu(); }
    else f[was] = el.value;
  });

  blatt.addEventListener("click", (ev) => {
    const z = (s) => ev.target.closest(s);
    // Neben das Blatt getippt schliesst nur die Wahl, nie einen halben Bogen.
    if (ev.target === blatt) { if (seite === "wahl") schliessen(); return; }
    if (z("#ceZu")) { schliessenFragen(); return; }
    const s = z("[data-ce-seite]");
    if (s) {
      seite = s.dataset.ceSeite;
      if (seite === "editor") { bogen = leererBogen(); neu = true; }
      zeichnen();
      inhalt.scrollTop = 0;
      return;
    }
    if (z("[data-ce-lesen]")) {
      const r = fragebogenLesen(text);
      if (!r.fragen.length) { sagen("Füg erst deinen Fragebogen ein."); return; }
      bogen = { ...leererBogen(), titel: r.titel, einleitung: r.einleitung, fragen: r.fragen };
      neu = true; seite = "editor"; geaendert = true;
      zeichnen();
      inhalt.scrollTop = 0;
      sagen(`${r.fragen.length} ${r.fragen.length === 1 ? "Frage" : "Fragen"} übernommen. Schau kurz drüber.`);
      return;
    }
    if (z("[data-ce-dazu]")) {
      if (bogen.fragen.length >= FRAGEN_MAX) { sagen(`Höchstens ${FRAGEN_MAX} Fragen.`); return; }
      bogen.fragen.push(leereFrage());
      fragenNeu();
      const feld = document.getElementById(`ce-t-${bogen.fragen.length - 1}`);
      feld?.focus();
      feld?.scrollIntoView({ block: "center" });
      return;
    }
    const weg = z("[data-ce-weg]");
    if (weg) { bogen.fragen.splice(Number(weg.dataset.ceWeg), 1); geaendert = true; if (!bogen.fragen.length) bogen.fragen.push(leereFrage()); fragenNeu(); return; }
    const hoch = z("[data-ce-hoch]");
    if (hoch) { const i = Number(hoch.dataset.ceHoch); [bogen.fragen[i - 1], bogen.fragen[i]] = [bogen.fragen[i], bogen.fragen[i - 1]]; geaendert = true; fragenNeu(); return; }
    if (z("[data-ce-loeschen]")) {
      if (!loeschen) { loeschen = true; z("[data-ce-loeschen]").textContent = "Wirklich löschen"; return; }
      eigenenBogenLoeschen(store, bogen.id);
      schliessen();
      melde("Check-in gelöscht. Deine Antworten bleiben im Tagebuch.");
      fertig(null);
      return;
    }
    if (z("[data-ce-speichern]")) {
      const ohne = bogen.fragen.find((f) => f.text.trim() && (f.typ === "auswahl" || f.typ === "mehrfach") && (f.optionen || []).length < 2);
      if (ohne) { sagen(`Mindestens zwei Antworten für: ${ohne.text}`); return; }
      if (!bogen.fragen.some((f) => f.text.trim())) { sagen("Schreib mindestens eine Frage."); return; }
      const b = eigenenBogenSpeichern(store, bogen);
      if (!b) { sagen("Mehr als zehn eigene Check-ins gehen nicht. Lösch erst einen."); return; }
      schliessen();
      melde("Gespeichert");
      fertig(b.id);
    }
  });

  return {
    /** Ohne Kennung die Wahl für einen neuen, mit Kennung der Editor. */
    oeffnen(id = null) {
      const da = id ? bogenNach(store, id) : null;
      bogen = da ? structuredClone(da) : null;
      neu = !da; seite = da ? "editor" : "wahl"; text = ""; geaendert = false; gewarnt = false;
      zeichnen();
      blatt.hidden = false;
      document.body.classList.add("blatt-offen");
      inhalt.scrollTop = 0;
    },
  };
}
