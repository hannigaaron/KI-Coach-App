/**
 * Die Ansicht "Rezepte".
 *
 * Eine Karte auf einmal, nicht eine Liste. Eine Liste mit zwanzig Rezepten
 * liest man quer und entscheidet sich für keines. Eine Karte stellt eine Frage:
 * dieses hier? Das Kreuz zeigt das nächste, das Plus trägt es ein.
 *
 * Die Zahlen kommen aus `rezeptVorschlaege` in assistant.js und damit aus dem
 * Rechenkern. Diese Datei rechnet nichts, sie zeigt nur.
 */
import { MAHLZEITEN, STUFEN, ZUTATEN, einkaufsMenge, haushaltText, mahlzeitFaktor, personFaktor, eiweissHinweis, mengenSchritt, passung, postenMenge, postenSumme, postenTauschen, tauschOptionen } from "@daevo/core";
import { essensplanEinkauf, essenWahlFuer, essensplanRechnen, essensplanAenderungenLesen, essensplanAendern, essensplanStress, essensplanAlternativen, haushaltLesen, haushaltSetzen, planAngabenSetzen, planWunschLesen, rezeptEintragen, rezeptVorschlaege } from "./assistant.js";
import { todayIso, store } from "./storage.js";
import { mahlzeitInfo, mahlzeitSumme, planPostenText, plantageText, tagSumme } from "@daevo/core";
import { meinPlanAn, meinPlanLesen, meinPlanSetzen } from "./mein-wochenplan.js";
import { dayNumbers, meinPlanEinkauf } from "./assistant.js";
import { ALLERGENE_EU, AUSSCHLUESSE, GERAETE, UNVERTRAEGLICHKEITEN } from "./anamnese.js";
import { symbol } from "./symbole.js";
import { planDruckHtml } from "./plan-druck.js";

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const ART_SYMBOL = { fruehstueck: "sonne", hauptmahlzeit: "flamme", snack: "apfel" };
// Kurze Namen, damit die vier Mahlzeiten in eine Zeile passen. In zwei
// Zeilen stand der Snack allein unter den drei anderen.
const KURZNAME = { fruehstueck: "Frühstück", mittagessen: "Mittag", abendessen: "Abend", snack: "Snack" };
const ART_NAME = { fruehstueck: "Frühstück", hauptmahlzeit: "Hauptmahlzeit", snack: "Snack" };
const WOCHENTAG = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const zahl = (n) => Math.round(n).toLocaleString("de-DE");

/**
 * Baut die Ansicht und gibt eine Funktion zum Neuzeichnen zurück.
 *
 * `beiEintrag` kommt aus app.js und zeichnet den Rest der App neu. Diese Datei
 * soll nicht wissen, welche Ansichten es sonst noch gibt.
 */
export function rezepteAnsicht({ wurzel, toast, beiEintrag, planFrei = () => true, proOeffnen = () => {}, inKalender = null, interview = null }) {
  // `anpassung` hält die geänderten Zutaten je Rezept: wer Linsen gegen
  // Hähnchen tauscht und dann das nächste Rezept ansieht, findet beim
  // Zurückkommen seinen Tausch wieder. `tausch` ist die offene Zeile.
  const zustand = { art: null, index: 0, verworfen: new Set(), modus: "einzeln", tag: 0, offen: -1, anpassung: new Map(), tausch: -1 };

  const el = (id) => wurzel.querySelector(`#${id}`);

  function zeichnen() {
    const woche = zustand.modus === "woche";
    el("rzEinzeln").hidden = woche;
    el("rzWoche").hidden = !woche;
    for (const b of wurzel.querySelectorAll("[data-rz-modus]")) {
      const an = b.dataset.rzModus === zustand.modus;
      b.classList.toggle("on", an);
      b.setAttribute("aria-selected", String(an));
    }
    // Was Pro braucht, trägt das schon am Reiter. Wer erst nach dem Tippen
    // erfährt, dass es gesperrt ist, fühlt sich hereingelegt.
    const reiter = wurzel.querySelector('[data-rz-modus="woche"]');
    if (reiter) reiter.innerHTML = planFrei() ? "Wochenplan" : 'Wochenplan <span class="pro-chip">Abo</span>';
    return woche ? wocheZeichnen() : einzelnZeichnen();
  }

  /**
   * Der Wochenplan, ein Tag auf einmal. Sieben Tage untereinander mit je vier
   * Gerichten sind 28 Zeilen, und darin findet niemand den Donnerstag.
   */
  function wocheZeichnen() {
    // Ohne Pro steht der echte Plan verschwommen hinter einem Schloss, wie bei
    // Sleep Cycle. Ein leerer Kasten mit "gehört zu Pro" zeigt nicht, was man
    // bekäme, und wer es nicht sieht, will es auch nicht.
    const gesperrt = !planFrei();
    el("rzWoche").classList.toggle("pro-gesperrt", gesperrt);
    // Nicht nur verschwommen: nichts im gesperrten Plan nimmt Tastatur oder Hilfstechnik an.
    for (const kind of el("rzWoche").children) {
      if (kind.classList.contains("pro-schleier")) continue;
      if (gesperrt) kind.setAttribute("inert", ""); else kind.removeAttribute("inert");
    }
    el("rzWoche").querySelector(".pro-schleier")?.remove();
    if (gesperrt) {
      el("rzWoche").insertAdjacentHTML("beforeend", `<div class="pro-schleier">
        <div class="pro-schloss">${symbol("schloss", { groesse: 22 })}</div>
        <span class="pro-chip">Abo</span>
        <h2>Dein Essensplan für die Woche</h2>
        <p>Woche oder Monat, gerechnet auf deine Kalorien und Makros, für dich oder die ganze Familie. Mit Einkaufsliste, stressigen Tagen und PDF für den Kühlschrank.</p>
        <button type="button" class="primary breit" data-ep-pro>Mit Abo freischalten</button>
      </div>`);
    }
    // Ohne Pro bleibt der eigene Plan aussen vor, hinter dem Schloss steht der gerechnete.
    const mein = gesperrt ? null : meinPlanLesen(store);
    quelleZeichnen(mein, gesperrt);
    el("epEigen").hidden = !mein?.an;
    el("epVorschlag").hidden = Boolean(mein?.an);
    if (mein?.an) return eigenenZeichnen(mein);
    wurzel.querySelector(".ep-aktionen").hidden = gesperrt;
    const plan = zustand.plan ?? (zustand.plan = essensplanRechnen());
    if (zustand.tag >= plan.tage.length) zustand.tag = 0;
    const tag = plan.tage[zustand.tag];
    const z = plan.tage[0].ziel;
    if (!el("epHaushalt").open) haushaltZeichnen(z.kcal);
    if (!el("epAngaben").open) angabenZeichnen();
    el("epZiel").textContent = `Gerechnet auf ${zahl(z.kcal)} kcal und ${z.proteinG} g Protein am Tag, an Trainingstagen auf dein höheres Ziel.`;

    for (const b of el("epZeitraum").querySelectorAll("[data-ep-zeit]")) {
      const an = (b.dataset.epZeit === "monat") === (plan.tage.length > 7);
      b.classList.toggle("on", an);
      b.setAttribute("aria-selected", String(an));
    }
    const heute = todayIso();
    // Sieben gleich breite Felder für die Woche, in der der gewählte Tag liegt.
    // Vorher liefen die Pillen rechts aus dem Bild, und "Do 24." stand
    // angeschnitten am Rand. Bei Monatsplänen gehört jede Woche ihre eigene Reihe.
    const reiheStart = Math.floor(zustand.tag / 7) * 7;
    el("epTage").innerHTML = plan.tage.slice(reiheStart, reiheStart + 7).map((t, k) => {
      const i = reiheStart + k;
      const d = new Date(`${t.datum}T12:00:00`);
      const name = t.datum === heute ? "Heute" : WOCHENTAG[d.getDay()];
      return `<button type="button" class="ep-feld${i === zustand.tag ? " on" : ""}" role="tab" aria-selected="${i === zustand.tag}" data-ep-tag="${i}"><small>${name}</small><b>${d.getDate()}</b><i aria-hidden="true"></i></button>`;
    }).join("");

    // Stressiger Tag: Gerichte bis 15 Minuten, für diesen Tag oder die ganze Woche.
    const wocheStart = Math.floor(zustand.tag / 7) * 7;
    const wocheTage = plan.tage.slice(wocheStart, wocheStart + 7);
    const alleStress = wocheTage.every((t) => t.stress);
    el("epStress").innerHTML = `<button type="button" class="pill${tag.stress ? " on" : ""}" data-ep-stress="tag" aria-pressed="${!!tag.stress}">Stressiger Tag</button>
      <button type="button" class="pill${alleStress ? " on" : ""}" data-ep-stress="woche" aria-pressed="${alleStress}">Ganze Woche stressig</button>
      ${tag.stress ? '<small>Gerichte bis 15 Minuten, Aufgewärmtes und Snacks bleiben.</small>' : ""}`;
    const s = tag.summe;
    const zt = tag.ziel;
    const zeile = (name, art, ist, soll) => `<div class="balken-zeile ep-zeile"><div class="balken-kopf"><span>${name}</span><span><b>${zahl(ist)}</b> von ${zahl(soll)} g</span></div><div class="balken"><i class="${art}" style="width:${Math.min(100, soll > 0 ? (ist / soll) * 100 : 0).toFixed(1)}%"></i></div></div>`;
    const darfEintragen = tag.datum <= heute;
    // Was der Nutzer für diesen Tag selbst gewählt hat, gilt im Briefing und Kalender.
    const eigene = new Map(essenWahlFuer(tag.datum).map((w) => [w.art, w.name]));
    el("epTag").innerHTML = `
      <div class="ep-werte">
        <div class="ep-gross"><b>${zahl(s.kcal)}</b><span>von ${zahl(zt.kcal)} kcal</span></div>
        ${zeile("Protein", "protein", s.proteinG, zt.proteinG)}
        ${zeile("Kohlenhydrate", "kohlenhydrate", s.carbsG, zt.carbsG)}
        ${zeile("Fett", "fett", s.fatG, zt.fatG)}
      </div>
      <ul class="ep-liste">${tag.mahlzeiten.map((m, i) => {
        const e = m.empfehlung;
        const offen = zustand.offen === i;
        const marke = m.stressErsatz ? '<em class="ep-marke">schnell</em>' : m.vorkochen === "doppelt" ? '<em class="ep-marke">doppelt kochen</em>'
          : m.vorkochen === "vorgekocht" ? '<em class="ep-marke">vom Vortag</em>' : "";
        return `<li class="ep-mahlzeit${offen ? " offen" : ""}">
          <button type="button" class="ep-kopf" data-ep-m="${i}" aria-expanded="${offen}">
            ${e.rezept.foto ? `<img src="./img/rezepte/${encodeURIComponent(e.rezept.id)}.jpg" alt="" width="64" height="48" loading="lazy" decoding="async">` : `<span class="ep-bild">${symbol("apfel", { groesse: 22 })}</span>`}
            <span class="ep-text">
              <small>${escapeHtml(m.name)}${marke}</small>
              <strong>${escapeHtml(e.rezept.name)}</strong>
              <span>${zahl(e.summe.kcal)} kcal · ${e.summe.proteinG} g Protein · ${e.rezept.minuten} Min.</span>
              ${eigene.has(m.art) ? `<span class="ep-wahl">Du hast gewählt: ${escapeHtml(eigene.get(m.art))}</span>` : ""}
            </span>
          </button>
          ${offen ? `<div class="ep-detail">
            ${m.vorkochen === "doppelt" ? zusammenHtml(m, plan.tage[zustand.tag + 1], plan.personen ? mahlzeitFaktor(plan.personen, m.art, zt.kcal) : 1) : ""}
            ${m.vorkochen === "vorgekocht" ? '<p class="sub">Vom Vortag aufwärmen. Die Menge unten ist deine Portion für heute.</p>' : ""}
            <ul class="rz-zutaten">${e.posten.map((p) => `<li><span>${escapeHtml(p.name)}</span><b>${escapeHtml(p.menge)}</b></li>`).join("")}</ul>
            ${fuerAlleHtml(m, plan.personen, zt.kcal)}
            ${m.vorkochen === "vorgekocht" ? "" : `<ol class="rz-schritte">${e.rezept.schritte.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ol>`}
            ${bearbeitenHtml(m, tag, i)}
            ${darfEintragen ? `<button type="button" class="ghost breit" data-ep-eintragen="${i}">Gegessen, eintragen</button>` : ""}
          </div>` : ""}
        </li>`;
      }).join("")}</ul>
      ${tag.ergaenzung.length ? `<p class="ep-ergaenzung"><b>Dazu am Tag:</b> ${tag.ergaenzung.map((p) => `${escapeHtml(p.menge)} ${escapeHtml(p.name)}`).join(" und ")}.</p>` : ""}`;

    el("epHinweis").textContent = [...plan.hinweise,
      "Nährwerte sind Richtwerte. Allergien aus deinem Fragebogen sind berücksichtigt, prüf trotzdem die Zutaten."].join(" ");
  }

  /** Einladung zum Interview, oder der Umschalter zwischen dem eigenen Plan und dem Vorschlag. */
  function quelleZeichnen(mein, gesperrt) {
    el("epQuelle").hidden = gesperrt || !interview;
    el("epQuelle").innerHTML = mein
      ? `<div class="ue-modus ep-quelle" role="tablist" aria-label="Welcher Plan gilt">
          <button type="button" role="tab" class="${mein.an ? "on" : ""}" aria-selected="${mein.an}" data-ep-quelle="mein">Mein Plan</button>
          <button type="button" role="tab" class="${mein.an ? "" : "on"}" aria-selected="${!mein.an}" data-ep-quelle="daevo">Von daevo</button></div>`
      : `<button type="button" class="ep-einladung" data-ep-interview><span><b>Plan aus deinem Essen</b><small>Erzähl, was du sowieso isst. daevo macht es besser.</small></span><i aria-hidden="true">${symbol("mikrofon", { groesse: 22 })}</i></button>`;
  }

  /** Der eigene Plan, ein Tag auf einmal wie der Vorschlag, die nächsten sieben Tage. */
  function eigenenZeichnen(mein) {
    const heute = todayIso();
    const tage = Array.from({ length: 7 }, (_, i) => { const d = new Date(`${heute}T12:00:00`); d.setDate(d.getDate() + i); return d; });
    if (zustand.eigenTag === undefined || zustand.eigenTag > 6) zustand.eigenTag = 0;
    const d = tage[zustand.eigenTag];
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const w = d.getDay();
    const s = tagSumme(mein.mahlzeiten, w);
    const z = dayNumbers(iso).targets;
    const zeile = (name, art, ist, soll) => `<div class="balken-zeile ep-zeile"><div class="balken-kopf"><span>${name}</span><span><b>${zahl(ist)}</b> von ${zahl(soll)} g</span></div><div class="balken"><i class="${art}" style="width:${Math.min(100, soll > 0 ? (ist / soll) * 100 : 0).toFixed(1)}%"></i></div></div>`;
    el("epEigen").innerHTML = `
      <div class="pills ep-tage" role="tablist" aria-label="Tag">${tage.map((t, i) => `<button type="button" class="ep-feld${i === zustand.eigenTag ? " on" : ""}" role="tab" aria-selected="${i === zustand.eigenTag}" data-ep-eigentag="${i}"><small>${i ? WOCHENTAG[t.getDay()] : "Heute"}</small><b>${t.getDate()}</b><i aria-hidden="true"></i></button>`).join("")}</div>
      <div class="ep-werte">
        <div class="ep-gross"><b>${zahl(s.kcal)}</b><span>von ${zahl(z.kcal)} kcal</span></div>
        ${zeile("Protein", "protein", s.proteinG, z.proteinG)}
        ${zeile("Kohlenhydrate", "kohlenhydrate", s.carbsG, z.carbsG)}
        ${zeile("Fett", "fett", s.fatG, z.fatG)}
      </div>
      <ul class="ep-eigene">${["fruehstueck", "mittagessen", "abendessen", "snack"].map((art) => {
        const m = mein.mahlzeiten.find((x) => x.art === art && x.tage.includes(w));
        const q = m && mahlzeitSumme(m);
        return `<li><div class="ep-ekopf"><b>${escapeHtml(mahlzeitInfo(art).name)}</b><button type="button" class="link-knopf" data-ep-eaendern="${art}">${m ? "Ändern" : "Hinzufügen"}</button></div>
          ${m ? `<p>${m.posten.map((p) => escapeHtml(planPostenText(p))).join(", ")}</p><small>${zahl(q.kcal)} kcal · ${q.proteinG} g Protein · ${escapeHtml(plantageText(m.tage))}</small>` : "<small>Nichts geplant</small>"}</li>`;
      }).join("")}</ul>
      <div class="ep-eaktionen">
        <button type="button" class="primary breit" data-ep-e="besser">Noch mal verbessern</button>
        <button type="button" class="ghost breit" data-ep-e="einkauf">Zutaten in die Einkaufsliste</button>
        <button type="button" class="ghost breit" data-ep-e="neu">Neu erzählen</button>
        <button type="button" class="ghost breit gefahr" data-ep-e="weg">Plan löschen</button>
      </div>`;
  }

  /**
   * Was für heute und morgen zusammen in den Topf kommt. Die Portionen beider
   * Tage sind einzeln gerechnet, an einem Trainingstag ist die zweite grösser.
   * Wer vorkocht, will eine Zahl je Zutat und nicht zwei zum Addieren.
   */
  function zusammenHtml(m, morgen, faktor = 1) {
    const zweite = morgen?.mahlzeiten.find((x) => x.art === m.art && x.empfehlung.rezept.id === m.empfehlung.rezept.id);
    if (!zweite) return "";
    const summe = new Map();
    for (const p of [...m.empfehlung.posten, ...zweite.empfehlung.posten]) {
      const alt = summe.get(p.key);
      summe.set(p.key, { key: p.key, name: p.name, gramm: (alt?.gramm ?? 0) + p.gramm, stueck: p.menge.endsWith(" g") ? null : p.menge, n: (alt?.n ?? 0) + (Number.parseInt(p.menge, 10) || 0) });
    }
    const zeilen = [...summe.values()].map((z) => {
      // Mit Mitessern wächst der Topf wie die Einkaufsliste, sonst widersprechen sich beide.
      const menge = faktor > 1 ? einkaufsMenge(z.key, z.gramm * faktor) : z.stueck ? `${z.n} ${z.stueck.replace(/^\d+\s*/, "")}` : `${z.gramm} g`;
      return `<li><span>${escapeHtml(z.name)}</span><b>${escapeHtml(menge)}</b></li>`;
    }).join("");
    return `<p class="sub">Koch heute für zwei Tage. Morgen gibt es das Gericht noch einmal. So viel kommt zusammen in den Topf:</p>
      <ul class="rz-zutaten">${zeilen}</ul>
      <h3 class="section-title">Davon deine Portion heute</h3>`;
  }

  /** Die Zutaten für alle am Tisch, wenn jemand mitisst. Deine Portion steht darüber. */
  function fuerAlleHtml(m, personen, eigeneKcal) {
    if (!personen?.length) return "";
    const f = mahlzeitFaktor(personen, m.art, eigeneKcal);
    if (f <= 1) return "";
    const zeilen = m.empfehlung.posten.map((p) => `<li><span>${escapeHtml(p.name)}</span><b>${escapeHtml(einkaufsMenge(p.key, p.gramm * f))}</b></li>`).join("");
    return `<h3 class="section-title">Für alle zusammen, ${String(f).replace(".", ",")} Portionen</h3><ul class="rz-zutaten">${zeilen}</ul>`;
  }

  /** Portion kleiner oder größer, anderes Gericht, zurück zum Vorschlag. */
  function bearbeitenHtml(m, tag, i) {
    const aus = `data-ep-datum="${tag.datum}" data-ep-art="${m.art}"`;
    const alternativen = zustand.tausch === i ? essensplanAlternativen(tag.datum, m.art) : null;
    return `<div class="ep-bearbeiten">
      <button type="button" class="ghost" data-ep-portion="-0.1" ${aus} aria-label="Portion kleiner">Kleiner</button>
      <button type="button" class="ghost" data-ep-portion="0.1" ${aus} aria-label="Portion größer">Größer</button>
      <button type="button" class="ghost" data-ep-tausch="${i}">Anderes Gericht</button>
      ${m.geaendert ? `<button type="button" class="ghost" data-ep-zurueck ${aus}>Zurücksetzen</button>` : ""}
    </div>
    ${alternativen ? `<ul class="ep-alternativen">${alternativen.length ? alternativen.map((x) => `<li><button type="button" data-ep-wahl="${escapeHtml(x.rezept.id)}" ${aus}><b>${escapeHtml(x.rezept.name)}</b><small>${zahl(x.summe.kcal)} kcal · ${x.summe.proteinG} g Protein · ${x.rezept.minuten} Min.</small></button></li>`).join("") : "<li>Kein anderes Gericht passt zu deinen Angaben.</li>"}</ul>` : ""}`;
  }

  const FORMEN = [["omnivor", "Ich esse alles"], ["flexitarisch", "Flexitarisch"], ["vegetarisch", "Vegetarisch"], ["pescetarisch", "Pescetarisch"], ["vegan", "Vegan"]];
  const haken = (name, liste, optionen) => optionen.map((o) => `<label><input type="checkbox" data-ea="${name}" value="${escapeHtml(o)}"${liste.includes(o) ? " checked" : ""}> ${escapeHtml(o)}</label>`).join("");

  /** "Plan einstellen": die Antworten aus dem Fragebogen, zum Prüfen und Ändern. */
  function angabenZeichnen() {
    const profil = store.getProfile() || {};
    const e = profil.ernaehrung || {};
    const w = planWunschLesen();
    el("epAngabenForm").innerHTML = `
      <label class="ea-feld">Ernährungsform
        <select data-ea-form>${FORMEN.map(([id, name]) => `<option value="${id}"${id === (e.form || "omnivor") ? " selected" : ""}>${name}</option>`).join("")}</select></label>
      <fieldset class="ea-gruppe"><legend>Allergien</legend>${haken("allergien", e.allergien || [], ALLERGENE_EU)}</fieldset>
      <fieldset class="ea-gruppe"><legend>Unverträglichkeiten</legend>${haken("unvertraeglichkeiten", e.unvertraeglichkeiten || [], UNVERTRAEGLICHKEITEN)}</fieldset>
      <fieldset class="ea-gruppe"><legend>Ausschlüsse</legend>${haken("ausschluesse", e.ausschluesse || [], AUSSCHLUESSE)}</fieldset>
      <label class="ea-feld">Das mag ich nicht
        <input type="text" data-ea-meiden maxlength="300" placeholder="Pilze, Koriander" value="${escapeHtml((e.meiden || []).join(", "))}"></label>
      <fieldset class="ea-gruppe"><legend>Mahlzeiten am Tag</legend>${ART_WAHL.map(([id, name]) => `<label><input type="checkbox" data-ea="arten" value="${id}"${w.arten.includes(id) ? " checked" : ""}> ${name}</label>`).join("")}</fieldset>
      <label class="ea-feld">Wie lange darf Kochen dauern?
        <select data-ea-minuten>${[[0, "Egal"], [20, "Bis 20 Minuten"], [30, "Bis 30 Minuten"], [45, "Bis 45 Minuten"]].map(([m, n]) => `<option value="${m}"${m === w.maxMinuten ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      <label class="ea-feld ea-zeile"><input type="checkbox" data-ea-vorkochen${w.vorkochen ? " checked" : ""}> Abendessen zwei Tage hintereinander, einmal kochen</label>
      <fieldset class="ea-gruppe"><legend>Küchengeräte (nichts gewählt: alles möglich)</legend>${haken("geraete", e.geraete || [], GERAETE)}</fieldset>
      <label class="ea-feld">Schritte pro Tag im Schnitt
        <input type="number" inputmode="numeric" min="1000" max="40000" step="500" data-ea-schritte value="${Number(profil.dailySteps) || ""}"></label>`;
  }

  function angabenLesen() {
    const gewaehlt = (n) => [...el("epAngabenForm").querySelectorAll(`[data-ea="${n}"]`)].filter((c) => c.checked).map((c) => c.value);
    const f = el("epAngabenForm");
    return {
      form: f.querySelector("[data-ea-form]").value, allergien: gewaehlt("allergien"), unvertraeglichkeiten: gewaehlt("unvertraeglichkeiten"),
      ausschluesse: gewaehlt("ausschluesse"), geraete: gewaehlt("geraete"), meiden: f.querySelector("[data-ea-meiden]").value,
      dailySteps: f.querySelector("[data-ea-schritte]").value, arten: gewaehlt("arten"),
      maxMinuten: Number(f.querySelector("[data-ea-minuten]").value), vorkochen: f.querySelector("[data-ea-vorkochen]").checked,
    };
  }

  const ART_WAHL = [["fruehstueck", "Frühstück"], ["mittagessen", "Mittag"], ["abendessen", "Abend"], ["snack", "Snack"]];

  /** Die Personen als Zeilen: Name, Stufe, Faktor, bei welchen Mahlzeiten. */
  function haushaltZeichnen(eigeneKcal) {
    const personen = haushaltLesen();
    el("epHaushaltKopf").textContent = personen.length ? `Wer isst mit? ${haushaltText(personen)}` : "Wer isst mit? Nur du";
    el("epPersonen").innerHTML = personen.map((p, i) => {
      const arten = p.arten ?? ART_WAHL.map((a) => a[0]);
      return `<div class="ep-person" data-ep-p="${i}">
        <input type="text" maxlength="30" value="${escapeHtml(p.name)}" data-ep-name aria-label="Name">
        <select data-ep-stufe aria-label="Größe der Portion">${STUFEN.map((s) => `<option value="${s.id}"${s.id === p.stufe ? " selected" : ""}>${escapeHtml(s.name)}</option>`).join("")}</select>
        <label class="ep-faktor">Portion im Vergleich zu dir
          <input type="number" inputmode="decimal" min="0.2" max="2" step="0.05" value="${personFaktor(p, eigeneKcal)}" data-ep-faktor></label>
        <div class="ep-arten">${ART_WAHL.map(([id, name]) => `<label><input type="checkbox" data-ep-art="${id}"${arten.includes(id) ? " checked" : ""}> ${name}</label>`).join("")}</div>
        <button type="button" class="ghost" data-ep-person-weg="${i}">Entfernen</button>
      </div>`;
    }).join("");
  }

  function haushaltSpeichern() {
    const liste = [...el("epPersonen").querySelectorAll(".ep-person")].map((zeile) => {
      const arten = [...zeile.querySelectorAll("[data-ep-art]")].filter((c) => c.checked).map((c) => c.dataset.epArt);
      const roh = zeile.querySelector("[data-ep-faktor]").value;
      return { name: zeile.querySelector("[data-ep-name]").value, stufe: zeile.querySelector("[data-ep-stufe]").value, faktor: roh ? Number(roh) : undefined, arten };
    });
    haushaltSetzen(liste);
    zustand.plan = essensplanRechnen();
  }

  function einzelnZeichnen() {
    const r = rezeptVorschlaege({ art: zustand.art });
    zustand.art = r.art;
    const liste = r.empfehlungen.filter((e) => !zustand.verworfen.has(e.rezept.id));
    if (zustand.index >= liste.length) zustand.index = 0;
    const e = liste[zustand.index];

    const rest = Math.round(r.rest.kcal);
    // Wird für morgen geplant, gilt der Rest von heute nicht. Vorher stand
    // "291 kcal übrig, im Rahmen" über einem Rezept, das mit dem vollen
    // Tagesziel von morgen gerechnet war.
    el("rzRest").innerHTML = r.morgen
      ? "Für <b>morgen</b>, mit vollem Tagesziel."
      : rest >= 0 ? `Noch <b>${zahl(rest)} kcal</b> offen.` : `<b>${zahl(-rest)} kcal</b> über dem Ziel.`;
    el("rzRest").classList.toggle("drueber", !r.morgen && rest < 0);

    // Angeboten werden die Mahlzeiten, die heute noch kommen, plus Snack. Ein
    // Frühstück um 20 Uhr ist trotzdem wählbar, wenn man es antippt: es steht
    // dann für morgen da.
    // Feste Reihenfolge, der Snack zuletzt. Nach Uhrzeit sortiert stand er
    // zwischen Mittag und Abend und sah aus wie eine Hauptmahlzeit.
    el("rzArten").innerHTML = ["fruehstueck", "mittagessen", "abendessen", "snack"]
      .map((art) => MAHLZEITEN.find((m) => m.art === art))
      .map((m) => `<button type="button" class="pill${m.art === r.art ? " on" : ""}" data-rz-art="${m.art}"
        aria-pressed="${m.art === r.art}">${escapeHtml(KURZNAME[m.art] || m.name)}</button>`).join("");

    el("rzFuerMorgen").hidden = !r.morgen;
    if (!r.ziel) {
      el("rzKarte").innerHTML = `<div class="rz-leer">${escapeHtml(r.hinweis || "Für heute ist nichts mehr offen.")}</div>`;
      el("rzAktionen").hidden = true;
      el("rzDetail").innerHTML = "";
      el("rzHinweis").textContent = "";
      return;
    }
    if (!e) {
      zustand.aktuell = null;
      el("rzKarte").innerHTML = `<div class="rz-leer">${r.empfehlungen.length
        ? "Das waren alle passenden Rezepte. Tipp auf eine andere Mahlzeit oder komm später wieder."
        : "Zu deinen Angaben passt für diese Mahlzeit keines meiner Rezepte."}</div>`;
      el("rzAktionen").hidden = !r.empfehlungen.length;
      el("rzDetail").innerHTML = "";
      zeigeAusgeblendet(r);
      return;
    }

    el("rzAktionen").hidden = false;
    const eigene = zustand.anpassung.get(e.rezept.id);
    if (eigene) {
      const summe = postenSumme(eigene);
      Object.assign(e, { posten: eigene, summe, passung: passung(summe, e.ziel), angepasst: true });
    }
    zustand.ernaehrung = r.ernaehrung;
    el("rzKarte").innerHTML = `
      ${e.rezept.foto
        ? `<img class="rz-foto" src="./img/rezepte/${encodeURIComponent(e.rezept.id)}.jpg" alt="" width="800" height="600" decoding="async">`
        : `<div class="rz-bild" style="--ton: var(--makro-${e.rezept.art === "snack" ? "protein" : e.rezept.art === "fruehstueck" ? "kohlenhydrate" : "fett"})">
        ${symbol(ART_SYMBOL[e.rezept.art] || "apfel", { groesse: 64, klasse: "rz-symbol" })}
      </div>`}
      <span class="rz-passung">${e.passung} % passend</span>
      <div class="rz-titel">
        <h2>${escapeHtml(e.rezept.name)}</h2>
        <span>${e.rezept.minuten} Minuten · ${zahl(e.summe.kcal)} kcal · ${Math.round(e.summe.proteinG)} g Protein</span>
      </div>`;
    el("rzZeit").innerHTML = `<b>${e.rezept.minuten}</b> Min.`;

    const s = e.summe;
    const z = e.ziel;
    const zeile = (name, ist, soll, einheit) => `<div class="kv"><span>${name}</span><b>${ist} ${einheit}</b><span class="rz-soll">${soll > 0 ? `Ziel ${soll}` : "Tagesziel erreicht"}</span></div>`;
    el("rzDetail").innerHTML = `
      <div class="rz-werte">
        ${zeile("Kalorien", s.kcal, z.kcal, "kcal")}
        ${zeile("Protein", s.proteinG, z.proteinG, "g")}
        ${zeile("Kohlenhydrate", s.carbsG, z.carbsG, "g")}
        ${zeile("Fett", s.fatG, z.fatG, "g")}
      </div>
      ${hinweisHtml(e, r)}
      <div class="rz-zutaten-kopf"><h3 class="section-title">Zutaten für deine Portion</h3>${e.angepasst ? '<button type="button" class="link-knopf" data-rz-zurueck>Original</button>' : ""}</div>
      <ul class="rz-zutaten rz-bearbeitbar">${e.posten.map((p, i) => zutatHtml(e, p, i)).join("")}</ul>
      <h3 class="section-title">So geht es</h3>
      <ol class="rz-schritte">${e.rezept.schritte.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ol>`;
    zeigeAusgeblendet(r);
    el("rzEintragen").dataset.index = String(zustand.index);
    zustand.aktuell = e;
    zustand.morgen = r.morgen;
  }

  /**
   * Eine Zutat mit Menge zum Ändern und Tauschen. Minus und Plus in Schritten
   * von 10 g oder einem Stück, Tauschen zeigt Zutaten mit derselben Aufgabe,
   * bei Eiweiss die hochwertigen zuerst, `tauschOptionen` im Kern.
   */
  function zutatHtml(e, p, i) {
    const offen = zustand.tausch === i;
    const optionen = offen
      ? tauschOptionen(p.key, zustand.ernaehrung, e.posten.map((x) => x.key)).slice(0, 10)
        .map((k) => `<button type="button" class="pill" data-rz-neu="${k}">${escapeHtml(ZUTATEN[k].name)}</button>`).join("")
      : "";
    return `<li class="rz-zeile${offen ? " offen" : ""}">
      <span class="rz-name">${escapeHtml(p.name)}${e.imVorrat.includes(p.name) ? '<i class="rz-vorrat">im Vorrat</i>' : ""}<small>${Math.round(p.kcal)} kcal · ${Math.round(p.proteinG)} g Protein</small></span>
      <span class="rz-menge">
        <button type="button" class="rz-mini" data-rz-weniger="${i}" aria-label="Weniger ${escapeHtml(p.name)}">−</button>
        <b>${escapeHtml(p.menge)}</b>
        <button type="button" class="rz-mini" data-rz-mehr="${i}" aria-label="Mehr ${escapeHtml(p.name)}">+</button>
        <button type="button" class="rz-mini rz-tausch" data-rz-tausch="${i}" aria-expanded="${offen}" aria-label="${escapeHtml(p.name)} austauschen"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg></button>
      </span>
      ${offen ? `<div class="rz-optionen">${optionen || '<span class="sub">Nichts Passendes zum Tauschen.</span>'}<button type="button" class="pill rz-weg" data-rz-weg="${i}">Weglassen</button></div>` : ""}
    </li>`;
  }

  /** Der Hinweis zum Eiweiss, `eiweissHinweis` im Kern, nur wenn es einen gibt. */
  function hinweisHtml(e, r) {
    const t = eiweissHinweis(e.posten, e.rezept.art, r.ernaehrung);
    return t ? `<p class="rz-eiweiss">${symbol("idee", { groesse: 18 })}<span>${escapeHtml(t)}</span></p>` : "";
  }

  /** Ändert die Zutaten des aktuellen Rezepts und zeichnet neu. */
  function anpassen(aendern) {
    const e = zustand.aktuell;
    if (!e) return;
    const neu = aendern(e.posten);
    if (!neu.length) { toast("Mindestens eine Zutat muss bleiben."); return; }
    zustand.anpassung.set(e.rezept.id, neu);
    zeichnen();
  }

  function zeigeAusgeblendet(r) {
    const n = r.ausgeblendet.length;
    el("rzHinweis").textContent = (n
      ? `${n} ${n === 1 ? "Rezept passt" : "Rezepte passen"} nicht zu deinen Angaben und ${n === 1 ? "ist" : "sind"} ausgeblendet, etwa ${r.ausgeblendet[0].name}: ${r.ausgeblendet[0].grund}. `
      : "")
      + "Nährwerte sind Richtwerte, Markenprodukte weichen ab.";
  }

  /**
   * Wischen wie im Film: die Karte folgt dem Finger, weit genug heisst "zeig
   * mir ein anderes". Senkrechtes Scrollen bleibt, `touch-action: pan-y`.
   */
  const karte = el("rzKarte");
  let zug = null;
  const ablegen = (ev) => {
    if (!zug) return;
    const dx = ev.type === "pointerup" ? ev.clientX - zug.x : 0;
    zug = null;
    karte.style.transition = "transform .28s cubic-bezier(.2,.8,.2,1), opacity .28s";
    if (Math.abs(dx) < 90) { karte.style.transform = ""; return; }
    karte.style.transform = `translateX(${Math.sign(dx) * 130}%) rotate(${Math.sign(dx) * 16}deg)`;
    karte.style.opacity = "0";
    setTimeout(() => { karte.style.transition = "none"; karte.style.transform = ""; karte.style.opacity = ""; el("rzWeiter").click(); }, 230);
  };
  karte.addEventListener("pointerdown", (ev) => { if (zustand.aktuell && !ev.target.closest("button")) zug = { x: ev.clientX }; });
  karte.addEventListener("pointermove", (ev) => {
    if (!zug) return;
    const dx = ev.clientX - zug.x;
    if (Math.abs(dx) < 8) return;
    karte.setPointerCapture?.(ev.pointerId);
    karte.style.transition = "none";
    karte.style.transform = `translateX(${dx}px) rotate(${dx * 0.045}deg)`;
  });
  karte.addEventListener("pointerup", ablegen);
  karte.addEventListener("pointercancel", ablegen);

  // Der Haushalt: Änderungen speichern sofort, der Plan rechnet neu.
  const kcalEigen = () => (zustand.plan ?? essensplanRechnen()).tage[0].ziel.kcal;
  wurzel.addEventListener("change", (event) => {
    const zeile = event.target.closest?.(".ep-person");
    if (!zeile) return;
    if (!planFrei()) return proOeffnen();
    // Eine neue Stufe gilt, bis jemand den Faktor selbst setzt.
    if (event.target.matches("[data-ep-stufe]")) zeile.querySelector("[data-ep-faktor]").value = "";
    haushaltSpeichern();
    // Nur eine neue Stufe verändert den Faktor im Feld. Sonst bliebe nach dem
    // Verlassen eines Felds der Fokus nicht, wo der Nutzer hintippt.
    if (event.target.matches("[data-ep-stufe]")) haushaltZeichnen(kcalEigen());
    else el("epHaushaltKopf").textContent = haushaltLesen().length ? `Wer isst mit? ${haushaltText(haushaltLesen())}` : "Wer isst mit? Nur du";
    zeichnen();
  });
  wurzel.addEventListener("click", (event) => {
    // Alles im Wochenplan ausser dem Knopf zum Freischalten gehört zu Pro.
    if (!planFrei() && event.target.closest("#rzWoche") && !event.target.closest("[data-ep-pro]")) { event.preventDefault(); return proOeffnen(); }
    if (event.target.closest("[data-ep-interview]")) return interview.oeffnen();
    const quelle = event.target.closest("[data-ep-quelle]");
    if (quelle) { meinPlanAn(store, quelle.dataset.epQuelle === "mein"); zeichnen(); return beiEintrag(); }
    const eigentag = event.target.closest("[data-ep-eigentag]");
    if (eigentag) { zustand.eigenTag = Number(eigentag.dataset.epEigentag); return zeichnen(); }
    const eaendern = event.target.closest("[data-ep-eaendern]");
    if (eaendern) return interview.aendern(eaendern.dataset.epEaendern, (new Date(`${todayIso()}T12:00:00`).getDay() + zustand.eigenTag) % 7);
    const eknopf = event.target.closest("[data-ep-e]");
    if (eknopf) {
      const was = eknopf.dataset.epE;
      if (was === "besser") return interview.verbessern();
      if (was === "neu") return interview.oeffnen();
      if (was === "einkauf") { const n = meinPlanEinkauf(); beiEintrag(); return toast(`${n} Zutaten für sieben Tage stehen in deiner Einkaufsliste.`); }
      if (eknopf.textContent !== "Wirklich löschen") { eknopf.textContent = "Wirklich löschen"; return undefined; }
      meinPlanSetzen(store, []);
      zeichnen();
      beiEintrag();
      return toast("Dein Plan ist gelöscht. Es gelten wieder die Vorschläge von daevo.");
    }
    const zeit = event.target.closest("[data-ep-zeit]");
    if (zeit) {
      zustand.plan = essensplanRechnen({ monat: zeit.dataset.epZeit === "monat" });
      zustand.tag = 0; zustand.offen = -1; zustand.tausch = -1;
      return zeichnen();
    }
    const stress = event.target.closest("[data-ep-stress]");
    if (stress && zustand.plan) {
      const w0 = Math.floor(zustand.tag / 7) * 7;
      const tage = stress.dataset.epStress === "woche" ? zustand.plan.tage.slice(w0, w0 + 7) : [zustand.plan.tage[zustand.tag]];
      const an = !tage.every((t) => t.stress);
      zustand.plan = essensplanStress(tage.map((t) => t.datum), an);
      zustand.offen = -1;
      return zeichnen();
    }
    const portion = event.target.closest("[data-ep-portion]");
    if (portion) {
      const { epDatum: d, epArt: a } = portion.dataset;
      const tag = zustand.plan.tage.find((t) => t.datum === d);
      const m = tag.mahlzeiten.find((x) => x.art === a);
      // Die Stufe rechnet gegen die jetzige Portion, in 10 Prozent Schritten, 50 bis 150 Prozent der Empfehlung.
      const alt = essensplanAenderungenLesen()[`${d}|${a}`]?.faktor ?? 1;
      const neu = Math.round((alt + Number(portion.dataset.epPortion)) * 10) / 10;
      zustand.plan = essensplanAendern(d, a, { faktor: Math.min(1.5, Math.max(0.5, neu)) });
      return zeichnen();
    }
    const epTausch = event.target.closest("[data-ep-tausch]");
    if (epTausch) {
      const i = Number(epTausch.dataset.epTausch);
      zustand.tausch = zustand.tausch === i ? -1 : i;
      return zeichnen();
    }
    const wahl = event.target.closest("[data-ep-wahl]");
    if (wahl) {
      zustand.plan = essensplanAendern(wahl.dataset.epDatum, wahl.dataset.epArt, { rezeptId: wahl.dataset.epWahl, faktor: 1 });
      zustand.tausch = -1;
      return zeichnen();
    }
    const zurueck = event.target.closest("[data-ep-zurueck]");
    if (zurueck) {
      zustand.plan = essensplanAendern(zurueck.dataset.epDatum, zurueck.dataset.epArt, null);
      return zeichnen();
    }
    if (event.target.closest("#epDrucken") && zustand.plan) {
      document.getElementById("druck").innerHTML = planDruckHtml(zustand.plan);
      document.body.classList.add("druckt");
      const fertig = () => { document.body.classList.remove("druckt"); window.removeEventListener("afterprint", fertig); };
      window.addEventListener("afterprint", fertig);
      window.print();
      return;
    }
    if (event.target.closest("#epAngabenSpeichern")) {
      const a = angabenLesen();
      if (!a.arten.length) return toast("Wähle mindestens eine Mahlzeit.");
      planAngabenSetzen(a);
      zustand.plan = essensplanRechnen({ neu: true });
      zustand.offen = -1;
      el("epAngaben").open = false;
      toast("Plan neu gerechnet. Einzelne Änderungen und stressige Tage sind dabei zurückgesetzt.");
      return zeichnen();
    }
    if (event.target.closest("#epPersonNeu")) {
      haushaltSetzen([...haushaltLesen(), { name: "Person", stufe: "erw" }]);
      zustand.plan = essensplanRechnen();
      haushaltZeichnen(kcalEigen());
      return zeichnen();
    }
    const personWeg = event.target.closest("[data-ep-person-weg]");
    if (personWeg) {
      haushaltSetzen(haushaltLesen().filter((_, i) => i !== Number(personWeg.dataset.epPersonWeg)));
      zustand.plan = essensplanRechnen();
      haushaltZeichnen(kcalEigen());
      return zeichnen();
    }

    const modus = event.target.closest("[data-rz-modus]");
    if (modus) {
      zustand.modus = modus.dataset.rzModus;
      zustand.plan = null;
      return zeichnen();
    }
    if (event.target.closest("[data-ep-pro]")) return proOeffnen();
    const tag = event.target.closest("[data-ep-tag]");
    if (tag) {
      zustand.tag = Number(tag.dataset.epTag);
      zustand.offen = -1;
      return zeichnen();
    }
    const kopf = event.target.closest("[data-ep-m]");
    if (kopf) {
      const i = Number(kopf.dataset.epM);
      zustand.offen = zustand.offen === i ? -1 : i;
      return zeichnen();
    }
    const eintragen = event.target.closest("[data-ep-eintragen]");
    if (eintragen && zustand.plan) {
      const t = zustand.plan.tage[zustand.tag];
      const m = t.mahlzeiten[Number(eintragen.dataset.epEintragen)];
      rezeptEintragen(m.empfehlung, { day: t.datum, art: m.art });
      toast(`${m.empfehlung.rezept.name} eingetragen, ${m.empfehlung.summe.kcal} kcal und ${m.empfehlung.summe.proteinG} g Protein.`);
      beiEintrag();
      return;
    }
    if (event.target.closest("#epAnders")) {
      zustand.plan = essensplanRechnen({ andere: true });
      zustand.offen = -1;
      return zeichnen();
    }
    if (event.target.closest("#epKalender") && zustand.plan && inKalender) {
      inKalender(zustand.plan);
      return;
    }
    if (event.target.closest("#epEinkauf") && zustand.plan) {
      const n = essensplanEinkauf(zustand.plan);
      toast(`${n} Zutaten für die Woche stehen in der Einkaufsliste. Was im Vorrat liegt, steht dort als zuhause.`);
      return;
    }
    const weniger = event.target.closest("[data-rz-weniger]");
    const mehr = event.target.closest("[data-rz-mehr]");
    if ((weniger || mehr) && zustand.aktuell) {
      const i = Number((weniger || mehr).dataset[weniger ? "rzWeniger" : "rzMehr"]);
      const p = zustand.aktuell.posten[i];
      const schritt = mengenSchritt(p);
      return anpassen((liste) => postenMenge(liste, i, p.gramm + (mehr ? schritt : -schritt)));
    }
    const tausch = event.target.closest("[data-rz-tausch]");
    if (tausch) {
      const i = Number(tausch.dataset.rzTausch);
      zustand.tausch = zustand.tausch === i ? -1 : i;
      return zeichnen();
    }
    const neu = event.target.closest("[data-rz-neu]");
    if (neu && zustand.tausch >= 0) {
      const i = zustand.tausch;
      zustand.tausch = -1;
      return anpassen((liste) => postenTauschen(liste, i, neu.dataset.rzNeu));
    }
    const weg = event.target.closest("[data-rz-weg]");
    if (weg) {
      const i = Number(weg.dataset.rzWeg);
      zustand.tausch = -1;
      return anpassen((liste) => liste.filter((_, j) => j !== i));
    }
    if (event.target.closest("[data-rz-zurueck]") && zustand.aktuell) {
      zustand.anpassung.delete(zustand.aktuell.rezept.id);
      zustand.tausch = -1;
      return zeichnen();
    }
    const art = event.target.closest("[data-rz-art]");
    if (art) {
      zustand.art = art.dataset.rzArt;
      zustand.index = 0;
      zustand.tausch = -1;
      return zeichnen();
    }
    if (event.target.closest("#rzWeiter")) {
      if (zustand.aktuell) zustand.verworfen.add(zustand.aktuell.rezept.id);
      zustand.tausch = -1;
      return zeichnen();
    }
    if (event.target.closest("#rzEintragen") && zustand.aktuell) {
      const e = zustand.aktuell;
      // Für morgen geplant heisst auch für morgen eingetragen. Im heutigen Tag
      // stünde es als gegessen und verschöbe den Rest von heute.
      const tag = zustand.morgen ? morgenIso() : undefined;
      rezeptEintragen(e, { art: zustand.art, ...(tag ? { day: tag } : {}) });
      toast(`${e.rezept.name} ${tag ? "für morgen " : ""}eingetragen, ${e.summe.kcal} kcal und ${e.summe.proteinG} g Protein.`);
      zustand.anpassung.delete(e.rezept.id);
      zustand.verworfen.clear();
      zustand.index = 0;
      beiEintrag();
      return zeichnen();
    }
  });

  return { zeichnen };
}

/** Das Datum von morgen in Ortszeit, JJJJ-MM-TT. */
function morgenIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
