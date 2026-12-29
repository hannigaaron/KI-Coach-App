/**
 * Das Interview zum eigenen Wochenplan: fünf Fragen, eine auf einmal, gesprochen
 * oder getippt. Danach steht, was daevo verstanden hat, und danach, was es nach
 * dem 80/20 System von Coach Aaron verbessern würde, jede Änderung mit Häkchen.
 *
 * Gelesen und gerechnet wird im Kern, `gewohnheitsplan.ts`, die Posten kommen
 * aus demselben Weg wie beim Eintragen, `essenLesen`. Diese Datei fragt und zeigt.
 */
import { PLAN_FRAGEN, antwortenZuTagen, essplanBereinigen, isstNichts, mahlzeitInfo, mahlzeitSumme, planHinweise, planMahlzeitSetzen, planPostenText, planSchnitt, planVorschlaege, plantageText, schonBeantwortet, vorschlaegeAnwenden } from "@daevo/core";
import { essenLesen, meinPlanErnaehrung, meinPlanZiel } from "./assistant.js";
import { meinPlanLesen, meinPlanSetzen } from "./mein-wochenplan.js";
import { newId, store } from "./storage.js";
import { symbol } from "./symbole.js";

const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const zahl = (n) => Math.round(n).toLocaleString("de-DE");
const WOCHE = [1, 2, 3, 4, 5, 6, 0];
const TAG_KURZ = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const TAG_LANG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
const ARTEN = ["fruehstueck", "mittagessen", "abendessen", "snack"];

/** `diktat` kommt aus app.js, `diktatInFeld` samt Welle: `start`, `fertig`, `aus`, `hoert`. */
export function wochenplanInterviewStarten({ diktat, melde, fertig, vorDerKi = async () => {} }) {
  const el = (id) => document.getElementById(id);
  const blatt = el("wiBlatt");
  const inhalt = el("wiInhalt");
  const feld = el("wiText");
  const fuss = el("wiFuss");
  const sagen = (t) => { el("wiMeldung").textContent = t; el("wiMeldung").hidden = !t; };
  // Jedes Essen nur einmal lesen: wer zurückgeht und eine Antwort ändert, wartet nicht auf alle.
  const gelesen = new Map();
  let s = null;
  let lauf = 0;

  const neu = () => ({ seite: "frage", i: 0, antworten: {}, mit: new Map(), plan: [], offen: new Map(), vorschlaege: [], aus: new Set(), aendern: null, zurueck: null, geaendert: false, gewarnt: false });
  const lies = (text) => {
    if (!gelesen.has(text)) gelesen.set(text, essenLesen(text).catch((e) => { console.error(e); gelesen.delete(text); return { posten: [], offen: [text] }; }));
    return gelesen.get(text);
  };

  function schliessen() {
    diktat.aus();
    lauf++;
    blatt.hidden = true;
    document.body.classList.remove("blatt-offen");
    s = null;
  }
  /** Fünf gesprochene Antworten sind mit einem Tipp daneben nicht weg. */
  function schliessenFragen() {
    if (s?.geaendert && !s.gewarnt) { s.gewarnt = true; sagen("Noch nicht gespeichert. Tipp nochmal zum Verwerfen."); return; }
    schliessen();
  }

  /* ---------- Zeichnen ---------- */

  const werte = (w) => `${zahl(w.kcal)} kcal · ${zahl(w.proteinG)} g Protein`;

  function knoepfe() {
    if (!s || (s.seite !== "frage" && s.seite !== "aendern")) return;
    const hoert = diktat.hoert;
    const text = Boolean(feld.value.trim());
    el("wiFeld").classList.toggle("hoert", hoert);
    const zurueck = s.seite === "aendern" || s.i > 0;
    fuss.innerHTML = hoert ? `<button type="button" class="primary" data-wi="diktat">Fertig</button>`
      : `${zurueck ? `<button type="button" class="ghost" data-wi="zurueck">Zurück</button>` : ""}
        ${text ? `<button type="button" class="ghost wi-mikro" data-wi="diktat" aria-label="Weiter diktieren">${symbol("mikrofon", { groesse: 22 })}</button><button type="button" class="primary" data-wi="weiter">${s.seite === "aendern" ? "Übernehmen" : "Weiter"}</button>`
          : `<button type="button" class="primary" data-wi="diktat">Diktieren</button>`}`;
    const nein = el("wiNein");
    if (nein) nein.hidden = hoert || text;
  }

  function mahlzeitHtml(m) {
    const w = mahlzeitSumme(m);
    const offen = s.offen.get(m.id);
    return `<li class="wi-mahlzeit">
      <div class="wi-tage" role="group" aria-label="Tage">${WOCHE.map((d) => `<button type="button" data-wi-tag="${d}" data-wi-m="${esc(m.id)}" aria-pressed="${m.tage.includes(d)}" aria-label="${TAG_LANG[d]}">${TAG_KURZ[d]}</button>`).join("")}</div>
      <p class="wi-posten">${m.posten.map((p) => esc(planPostenText(p))).join(", ")}</p>
      ${offen?.length ? `<p class="wi-offen">Nicht erkannt: ${esc(offen.join(", "))}</p>` : ""}
      <div class="wi-zeile"><span>${werte(w)}</span><button type="button" class="link-knopf" data-wi-aendern="${esc(m.id)}">Ändern</button></div>
    </li>`;
  }

  function vorherNachher(vorher, nachher, ziel) {
    const zeile = (name, a, b, z, e) => `<div><span>${name}</span><b>${zahl(b)}<i>${e}</i></b><small>Ziel ${zahl(z)}</small><small>Bisher ${zahl(a)}</small></div>`;
    return `${zeile("Kalorien am Tag", vorher.kcal, nachher.kcal, ziel.kcal, " kcal")}${zeile("Protein am Tag", vorher.proteinG, nachher.proteinG, ziel.proteinG, " g")}`;
  }
  const gewaehlt = () => s.vorschlaege.filter((v) => !s.aus.has(v.id));
  const summenNeu = () => { el("wiSummen").innerHTML = vorherNachher(planSchnitt(s.plan), planSchnitt(vorschlaegeAnwenden(s.plan, gewaehlt())), meinPlanZiel()); };

  function zeichnen() {
    if (!s) return;
    sagen("");
    diktat.aus();
    s.gewarnt = false;
    const mitFeld = s.seite === "frage" || s.seite === "aendern";
    el("wiFeld").hidden = !mitFeld;
    el("wiStand").hidden = !mitFeld;
    el("wiStand").textContent = "";
    fuss.hidden = s.seite === "lesen";
    el("wiWeg").hidden = s.seite !== "frage";
    blatt.querySelector(".blatt-scroll").scrollTop = 0;

    if (s.seite === "frage") {
      const f = PLAN_FRAGEN[s.i];
      el("wiTitel").textContent = "Dein Wochenplan";
      el("wiWeg").innerHTML = PLAN_FRAGEN.map((_, k) => `<i${k <= s.i ? ' class="an"' : ""}></i>`).join("");
      el("wiWeg").setAttribute("aria-label", `Frage ${s.i + 1} von ${PLAN_FRAGEN.length}`);
      inhalt.innerHTML = `<h3 class="wi-frage">${esc(f.frage)}</h3>${s.i === 0 ? '<p class="sub">Eine bis drei Varianten je Mahlzeit reichen.</p>' : ""}`;
      feld.value = s.antworten[f.id] || "";
      feld.placeholder = f.beispiel;
      el("wiUnten").innerHTML = `<button type="button" class="ghost breit" id="wiNein" data-wi="nein">${esc(f.nein)}</button>`;
      knoepfe();
      return;
    }
    if (s.seite === "aendern") {
      const { art, tage } = s.aendern;
      el("wiTitel").textContent = `${mahlzeitInfo(art).name} ändern`;
      inhalt.innerHTML = `<h3 class="wi-frage">Was soll es geben?</h3><p class="sub">${esc(plantageText(tage))}</p>`;
      feld.value = s.aendern.text || "";
      feld.placeholder = "200 g Reis mit 150 g Hähnchen und Brokkoli";
      el("wiUnten").innerHTML = `${s.aendern.auchEinzeln ? `<div class="pills wi-wann">${[[tage, plantageText(tage)], [[s.aendern.tag], `Nur ${TAG_LANG[s.aendern.tag]}`], [WOCHE, "Jeden Tag"]]
        .filter(([t], k, l) => l.findIndex(([x]) => x.join() === t.join()) === k)
        .map(([t, n]) => `<button type="button" class="pill${t.join() === s.aendern.gilt.join() ? " on" : ""}" data-wi-gilt="${t.join()}">${esc(n)}</button>`).join("")}</div>` : ""}
        ${s.aendern.gibtEs ? `<button type="button" class="ghost breit gefahr" data-wi="weg">Mahlzeit entfernen</button>` : ""}`;
      knoepfe();
      return;
    }
    el("wiUnten").innerHTML = "";
    if (s.seite === "lesen") {
      el("wiTitel").textContent = "Einen Moment";
      inhalt.innerHTML = `<div class="wi-warten" role="status"><b id="wiFertig">0 von ${s.zuLesen}</b><span>Ich rechne deine Mahlzeiten durch.</span></div>`;
      return;
    }
    if (s.seite === "pruefen") {
      el("wiTitel").textContent = "So isst du gerade";
      inhalt.innerHTML = `<p class="sub">Im Schnitt ${werte(planSchnitt(s.plan))}. Stimmt das?</p>
        ${ARTEN.map((art) => {
          const da = s.plan.filter((m) => m.art === art);
          return `<section class="wi-art"><h3>${esc(mahlzeitInfo(art).name)}</h3>${da.length ? `<ul class="wi-liste">${da.map(mahlzeitHtml).join("")}</ul>` : ""}
            <button type="button" class="link-knopf" data-wi-dazu="${art}">${da.length ? "Variante hinzufügen" : "Hinzufügen"}</button></section>`;
        }).join("")}`;
      fuss.innerHTML = `<button type="button" class="ghost" data-wi="zurueck">Zurück</button><button type="button" class="primary" data-wi="verbessern">Jetzt verbessern</button>`;
      return;
    }
    // Vorschläge
    el("wiTitel").textContent = s.vorschlaege.length ? "So wird er besser" : "Dein Plan passt";
    const hinweise = planHinweise(s.plan);
    const gruppen = s.plan.filter((m) => s.vorschlaege.some((v) => v.mahlzeitId === m.id));
    inhalt.innerHTML = `<div class="wi-summen" id="wiSummen"></div>
      ${s.vorschlaege.length ? "" : '<p class="sub">Protein, Gemüse und Kalorien stimmen. Ich ändere nichts.</p>'}
      ${gruppen.map((m) => `<section class="wi-art"><h3>${esc(mahlzeitInfo(m.art).name)} <small>${esc(plantageText(m.tage))}</small></h3>
        <p class="wi-posten">${m.posten.map((p) => esc(planPostenText(p))).join(", ")}</p>
        <ul class="wi-raete">${s.vorschlaege.filter((v) => v.mahlzeitId === m.id).map((v) => `<li><label class="wi-rat"><input type="checkbox" data-wi-rat="${esc(v.id)}"${s.aus.has(v.id) ? "" : " checked"}><span><b>${esc(v.titel)}</b><small>${esc(v.grund)}</small></span></label></li>`).join("")}</ul></section>`).join("")}
      ${hinweise.length ? `<p class="wi-hinweis">${hinweise.map(esc).join(" ")}</p>` : ""}`;
    summenNeu();
    fuss.innerHTML = `<button type="button" class="ghost" data-wi="${s.nurRat ? "zu" : "zurueck"}">${s.nurRat ? "Abbrechen" : "Zurück"}</button><button type="button" class="primary" data-wi="speichern">Plan übernehmen</button>`;
  }

  /* ---------- Ablauf ---------- */

  function geheFrage(richtung) {
    let i = s.i + richtung;
    while (PLAN_FRAGEN[i] && s.mit.has(PLAN_FRAGEN[i].id)) i += richtung;
    return i;
  }

  async function lesen() {
    const teile = antwortenZuTagen(s.antworten);
    if (!teile.length) { sagen("Erzähl mir mindestens eine Mahlzeit."); return; }
    const texte = [...new Set(teile.map((t) => t.text))];
    // Ohne Zustimmung liest die eingebaute Tabelle, das Interview geht trotzdem.
    await vorDerKi();
    if (!s) return;
    document.body.classList.add("blatt-offen");
    s.seite = "lesen"; s.zuLesen = texte.length;
    zeichnen();
    const mein = ++lauf;
    let da = 0;
    const ergebnis = new Map(await Promise.all(texte.map(async (t) => {
      const r = await lies(t);
      if (mein === lauf && el("wiFertig")) el("wiFertig").textContent = `${++da} von ${texte.length}`;
      return [t, r];
    })));
    // Inzwischen geschlossen oder neu gestartet: dieses Ergebnis gehört niemandem mehr.
    if (mein !== lauf || !s) return;
    s.offen = new Map();
    const nichts = [];
    s.plan = essplanBereinigen(teile.map((t, k) => {
      const r = ergebnis.get(t.text);
      const id = `m${k + 1}`;
      if (r.offen.length) s.offen.set(id, r.offen);
      if (!r.posten.length) nichts.push(t.text);
      return { id, art: t.art, posten: r.posten, tage: t.tage };
    }));
    s.seite = s.plan.length ? "pruefen" : "frage";
    zeichnen();
    if (nichts.length) sagen(`Das konnte ich nicht lesen: ${nichts.join(", ")}. Füg es unten noch einmal hinzu.`);
  }

  function weiterFrage() {
    const f = PLAN_FRAGEN[s.i];
    const text = feld.value.trim();
    s.antworten[f.id] = text;
    s.geaendert = true;
    // Eine Antwort, die schon Mittag und Abend erzählt, erspart diese Fragen.
    for (const [a, von] of s.mit) if (von === f.id) s.mit.delete(a);
    for (const a of schonBeantwortet(f.id, text)) {
      if (PLAN_FRAGEN.findIndex((x) => x.id === a) < s.i) continue;
      s.mit.set(a, f.id);
      delete s.antworten[a];
    }
    const i = geheFrage(1);
    if (i < PLAN_FRAGEN.length) { s.i = i; zeichnen(); } else void lesen();
  }

  function verbessern() {
    s.vorschlaege = planVorschlaege(s.plan, meinPlanZiel(), meinPlanErnaehrung());
    s.aus = new Set();
    s.seite = "rat";
    zeichnen();
  }

  function aendernOeffnen(a) {
    s.aendern = { gilt: a.tage, ...a };
    s.zurueck = s.seite;
    s.seite = "aendern";
    zeichnen();
  }

  async function aendernFertig() {
    const text = feld.value.trim();
    if (!text || isstNichts(text)) { mahlzeitWeg(); return; }
    const { art, gilt } = s.aendern;
    sagen("Ich rechne das durch.");
    fuss.querySelector(".primary").disabled = true;
    const mein = ++lauf;
    await vorDerKi();
    document.body.classList.add("blatt-offen");
    const r = await lies(text);
    if (mein !== lauf || !s) return;
    if (!r.posten.length) { sagen("Daraus konnte ich kein Essen lesen. Sag es mit Menge, etwa 200 g Reis mit Hähnchen."); fuss.querySelector(".primary").disabled = false; return; }
    const id = newId();
    if (r.offen.length) s.offen.set(id, r.offen);
    uebernehmen(planMahlzeitSetzen(s.plan, art, gilt, { id, posten: r.posten }), r.offen);
  }
  function mahlzeitWeg() { uebernehmen(planMahlzeitSetzen(s.plan, s.aendern.art, s.aendern.gilt, null), []); }

  /** Aus dem Interview zurück zur Übersicht, aus dem fertigen Plan direkt gespeichert. */
  function uebernehmen(plan, offen) {
    s.plan = plan;
    if (s.zurueck === null || s.zurueck === "direkt") {
      meinPlanSetzen(store, plan, { an: true });
      schliessen();
      melde(offen.length ? `Gespeichert. Nicht erkannt: ${offen.join(", ")}` : "Wochenplan geändert");
      fertig();
      return;
    }
    s.geaendert = true;
    s.seite = "pruefen";
    s.aendern = null;
    zeichnen();
  }

  blatt.addEventListener("click", (ev) => {
    if (!s) return;
    if (ev.target.closest("#wiZu")) { schliessenFragen(); return; }
    if (ev.target === blatt) return;
    const gilt = ev.target.closest("[data-wi-gilt]");
    if (gilt) {
      s.aendern.gilt = gilt.dataset.wiGilt.split(",").map(Number);
      for (const b of blatt.querySelectorAll("[data-wi-gilt]")) b.classList.toggle("on", b === gilt);
      return;
    }
    const tag = ev.target.closest("[data-wi-tag]");
    if (tag) {
      const d = Number(tag.dataset.wiTag);
      const m = s.plan.find((x) => x.id === tag.dataset.wiM);
      const an = m.tage.includes(d);
      // Ein Tag gehört je Mahlzeit einer Variante: antippen holt ihn hierher.
      const plan = s.plan.map((x) => (x.art !== m.art ? x : { ...x, tage: x === m && !an ? [...x.tage, d] : x.tage.filter((t) => t !== d) }));
      if (plan.find((x) => x.id === m.id).tage.length === 0) { sagen("Mindestens ein Tag muss bleiben. Sonst tipp auf Ändern und entferne die Mahlzeit."); return; }
      const leer = plan.filter((x) => !x.tage.length);
      s.plan = essplanBereinigen(plan);
      const oben = blatt.querySelector(".blatt-scroll").scrollTop;
      zeichnen();
      blatt.querySelector(".blatt-scroll").scrollTop = oben;
      if (leer.length) sagen(`${leer[0].name} hat keinen Tag mehr und ist raus.`);
      return;
    }
    const aend = ev.target.closest("[data-wi-aendern]");
    if (aend) {
      const m = s.plan.find((x) => x.id === aend.dataset.wiAendern);
      aendernOeffnen({ art: m.art, tage: m.tage, text: m.posten.map(planPostenText).join(", "), gibtEs: true });
      return;
    }
    const dazu = ev.target.closest("[data-wi-dazu]");
    if (dazu) {
      const art = dazu.dataset.wiDazu;
      const belegt = new Set(s.plan.filter((m) => m.art === art).flatMap((m) => m.tage));
      const frei = WOCHE.filter((d) => !belegt.has(d));
      // Sind alle Tage vergeben, bekommt die neue Variante erst einmal den Samstag.
      aendernOeffnen({ art, tage: frei.length ? frei : [6], text: "" });
      return;
    }
    const was = ev.target.closest("[data-wi]")?.dataset.wi;
    if (was === "zu") schliessen();
    else if (was === "diktat") { if (diktat.hoert) diktat.fertig(); else diktat.start(); }
    else if (was === "nein") { feld.value = PLAN_FRAGEN[s.i].nein; weiterFrage(); }
    else if (was === "weiter") { if (s.seite === "aendern") void aendernFertig(); else weiterFrage(); }
    else if (was === "weg") mahlzeitWeg();
    else if (was === "verbessern") verbessern();
    else if (was === "zurueck") {
      if (s.seite === "aendern") {
        if (s.zurueck === "direkt") { schliessen(); return; }
        s.seite = "pruefen";
      } else if (s.seite === "rat") s.seite = "pruefen";
      else if (s.seite === "pruefen") { s.seite = "frage"; s.i = PLAN_FRAGEN.length - 1; }
      else { s.antworten[PLAN_FRAGEN[s.i].id] = feld.value.trim(); s.i = Math.max(0, geheFrage(-1)); }
      zeichnen();
    } else if (was === "speichern") {
      const plan = vorschlaegeAnwenden(s.plan, gewaehlt());
      meinPlanSetzen(store, plan, { an: true, ...(s.nurRat ? {} : { antworten: s.antworten }) });
      schliessen();
      melde("Dein Wochenplan steht. Er gilt ab sofort im Briefing und Kalender.");
      fertig();
    }
  });
  inhalt.addEventListener("change", (ev) => {
    const rat = ev.target.closest("[data-wi-rat]");
    if (!rat || !s) return;
    if (rat.checked) s.aus.delete(rat.dataset.wiRat); else s.aus.add(rat.dataset.wiRat);
    summenNeu();
  });
  feld.addEventListener("input", () => { if (s) { s.geaendert = true; s.gewarnt = false; } sagen(""); knoepfe(); });

  const zeigen = () => { zeichnen(); blatt.hidden = false; document.body.classList.add("blatt-offen"); };
  return {
    /** Nach jedem Wechsel des Mikrofons. */
    knoepfe,
    /** Das Interview von vorn. Frühere Antworten stehen schon da. */
    oeffnen() {
      s = { ...neu(), antworten: { ...(meinPlanLesen(store)?.antworten || {}) } };
      zeigen();
    },
    /** Den gespeicherten Plan noch einmal verbessern lassen. */
    verbessern() {
      const plan = meinPlanLesen(store);
      if (!plan) return;
      s = { ...neu(), plan: plan.mahlzeiten, nurRat: true };
      verbessern();
      blatt.hidden = false;
      document.body.classList.add("blatt-offen");
    },
    /** Eine Mahlzeit im gespeicherten Plan ändern, aus der Ansicht eines Tages. */
    aendern(art, wochentag) {
      const plan = meinPlanLesen(store);
      const m = plan?.mahlzeiten.find((x) => x.art === art && x.tage.includes(wochentag));
      const belegt = new Set((plan?.mahlzeiten || []).filter((x) => x.art === art).flatMap((x) => x.tage));
      const tage = m?.tage ?? WOCHE.filter((d) => !belegt.has(d));
      s = { ...neu(), plan: plan?.mahlzeiten ?? [], seite: "aendern", zurueck: "direkt",
        aendern: { art, tage, gilt: tage, tag: wochentag, auchEinzeln: true, gibtEs: Boolean(m), text: m ? m.posten.map(planPostenText).join(", ") : "" } };
      zeigen();
    },
  };
}
