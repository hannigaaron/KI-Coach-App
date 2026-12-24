/**
 * Die Ansicht des Familienbuchs, geteilt von daevo und der eigenen App für
 * Coaching Kunden.
 *
 * Eine Quelle für beide: sonst läuft jede Korrektur zweimal und nach drei
 * Wochen sind es zwei verschiedene Bücher. Die Ansicht kennt weder die Marke
 * noch den Speicher. Beides kommt vom Gastgeber:
 *
 *   lesen()          gibt den gespeicherten Stand zurück (oder null)
 *   schreiben(stand) speichert ihn
 *   bild(id)         Adresse des Fotos oder null
 *   coaching         { url, text } oder null, dann steht kein Angebot da
 *   toast(text)      kurze Meldung
 *
 * Gerechnet wird im Kern (`@daevo/core`, `familienbuch.ts`). Diese Datei
 * zeichnet und trägt Eingaben zurück, mehr nicht.
 */
import {
  BUCH, FAMILIEN_FILTER, WOCHE_TAGE, buchEinkauf, buchFiltern, buchRezept, buchZutaten,
  portionenFaktor, portionFuerZiel, standBereinigen, PERSONEN_MAX, PORTION_MIN, PORTION_MAX,
  airfryerFuer, airfryerKurz, AIRFRYER_HINWEIS, buchWerte, AUSSCHLUESSE, ZEIT_WAHL, GANG_FOLGE, GANG_NAMEN, wahlPasst, ersatzVorschlag,
  SLOTS, SLOT_NAMEN, planFuellen, planLeer, slotPasst,
} from "@daevo/core";

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Zeichen: Linien in einer Stärke mit runden Enden, wie in der übrigen App.
const SVG = (inhalt, groesse = 20) =>
  `<svg viewBox="0 0 24 24" width="${groesse}" height="${groesse}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inhalt}</svg>`;
const Z = {
  herz: (voll) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="${voll ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>`,
  uhr: SVG('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', 15),
  zurueck: SVG('<path d="M15 5l-7 7 7 7"/>'),
  zu: SVG('<path d="M6 6l12 12M18 6L6 18"/>'),
  plus: SVG('<path d="M12 5v14M5 12h14"/>'),
  minus: SVG('<path d="M5 12h14"/>'),
  haken: SVG('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 16),
  buch: SVG('<path d="M5 4.5h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3V4.5z"/><path d="M8 17h10"/>', 22),
  woche: SVG('<rect x="4" y="5.5" width="16" height="14" rx="3"/><path d="M4 10h16M9 3.5v4M15 3.5v4"/>', 22),
  korb: SVG('<path d="M4 9h16l-1.6 9.5a2 2 0 0 1-2 1.5H7.6a2 2 0 0 1-2-1.5L4 9z"/><path d="M8.5 9l2.5-4.5M15.5 9L13 4.5"/>', 22),
  teilen: SVG('<path d="M12 15V4M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>', 18),
  airfryer: SVG('<rect x="4.5" y="4" width="15" height="13" rx="4"/><path d="M9 20.5h6M12 8v5M9.5 10.5h5"/>'),
  tausch: SVG('<path d="M7 7h11l-3-3.5M17 17H6l3 3.5"/>', 18),
  topf: SVG('<path d="M5 10h14v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4v-6zM3 10h18M9 6.5c0-1.5 1.5-1.5 1.5-3M14 6.5c0-1.5 1.5-1.5 1.5-3"/>', 18),
};

const TABS = [
  { id: "rezepte", name: "Rezepte", z: Z.buch },
  { id: "airfryer", name: "Airfryer", z: Z.airfryer },
  { id: "woche", name: "Woche", z: Z.woche },
  { id: "einkauf", name: "Einkauf", z: Z.korb },
  { id: "favoriten", name: "Favoriten", z: Z.herz(false) },
];

export function familienbuchStarten({ wurzel, lesen, schreiben, bild = () => null, coaching = null, toast = () => {}, kopf = "", installiert = false, ziel = () => null }) {
  let stand = standBereinigen(lesen());
  const z = { tab: "rezepte", filter: "alle", suche: "", detail: null, af: false, start: null, zuletzt: null, tag: (new Date().getDay() + 6) % 7, ersatzSeed: 1, wahlAlle: false, koch: null, wahlTag: null, wahlSlot: "abend", wahlSuche: "", wahl: false, planId: null };
  let wake = null;

  const sichern = () => schreiben(stand);

  /**
   * Der Tag des Plans im Schnitt, für eine Erwachsenenportion wie im Rezept.
   * Nur aus Tagen, an denen alle gewählten Mahlzeiten stehen: ein halber Tag
   * ergäbe einen Schnitt, der zu keinem Ziel passt.
   */
  function tagesSchnitt() {
    const aktiv = stand.slots;
    const werte = (id) => buchWerte(buchRezept(id));
    const volle = aktiv.length > 1 ? [0, 1, 2, 3, 4, 5, 6].filter((i) => aktiv.every((sl) => stand.plan[sl][i])) : [];
    if (!volle.length) return null;
    const t = volle.map((i) => aktiv.reduce((a, sl) => { const w = werte(stand.plan[sl][i]); return { k: a.k + w.kcal, p: a.p + w.proteinG }; }, { k: 0, p: 0 }));
    return { kcal: t.reduce((a, x) => a + x.k, 0) / t.length, protein: t.reduce((a, x) => a + x.p, 0) / t.length, tage: volle.length };
  }
  /** Das Tagesziel aus der App, oder null (im Buch für Kunden gibt es keins). */
  const zielWert = () => { try { const t = ziel(); return t?.kcal > 0 ? t : null; } catch { return null; } };
  /** Die Größe der Erwachsenenportion: die gewählte, sonst die, die den Plan auf das Ziel bringt, sonst 1. */
  function portionWert() {
    if (stand.tisch.portion) return stand.tisch.portion;
    const t = zielWert(), sch = tagesSchnitt();
    return (t && sch && portionFuerZiel(sch.kcal, t.kcal)) || 1;
  }
  /** Der Tisch mit der wirksamen Portion, für Einkauf und Mengen. */
  const tischEff = () => ({ ...stand.tisch, portion: portionWert() });
  const portionText = (f) => `×${String(Math.round(f * 100) / 100).replace(".", ",")}`;
  const istFavorit = (id) => stand.favoriten.includes(id);
  const personenText = () => {
    const { erwachsene: e, kinder: k } = stand.tisch;
    return `${e} ${e === 1 ? "Erwachsener" : "Erwachsene"}${k ? `, ${k} ${k === 1 ? "Kind" : "Kinder"}` : ""}`;
  };

  wurzel.classList.add("fb");
  wurzel.innerHTML = `
    <div class="fb-seite" id="fbSeite"></div>
    <nav class="fb-tabs" id="fbTabs" aria-label="Familienbuch">${TABS.map((t) =>
      `<button type="button" data-fb-tab="${t.id}">${t.z}<span>${t.name}</span></button>`).join("")}</nav>
    <div class="fb-blatt" id="fbBlatt" hidden></div>
    <div class="fb-koch" id="fbKoch" hidden></div>`;
  const seite = wurzel.querySelector("#fbSeite");
  const tabs = wurzel.querySelector("#fbTabs");
  const blatt = wurzel.querySelector("#fbBlatt");
  const kochen = wurzel.querySelector("#fbKoch");

  // ---------- Bausteine ----------

  function karte(r, mitAf = false) {
    const af = mitAf ? airfryerFuer(r.id) : null;
    const w = buchWerte(r);
    const url = bild(r.id);
    const foto = url && r.foto
      ? `<img src="${esc(url)}" alt="" loading="lazy" decoding="async">`
      : `<span class="fb-platz">${esc(r.name.slice(0, 1))}</span>`;
    return `<article class="fb-karte">
      <button type="button" class="fb-karte-tipp" data-fb-offen="${r.id}" aria-label="${esc(r.name)} öffnen">
        <span class="fb-bild">${foto}</span>
        <span class="fb-karte-text"><b>${esc(r.name)}</b><small>${Z.uhr}${r.minuten} Min</small><small class="fb-werte">${w.kcal} kcal, ${w.proteinG} g Protein</small>${af ? `<small class="fb-af-kurz">${esc(airfryerKurz(af))}</small>` : ""}</span>
      </button>
      <button type="button" class="fb-herz ${istFavorit(r.id) ? "an" : ""}" data-fb-herz="${r.id}" aria-pressed="${istFavorit(r.id)}" aria-label="${istFavorit(r.id) ? "Favorit entfernen" : "Als Favorit merken"}">${Z.herz(istFavorit(r.id))}</button>
    </article>`;
  }

  function stepper(wert, name, min, max, art) {
    return `<div class="fb-stepper"><span>${name}</span>
      <button type="button" data-fb-tisch="${art}:-1" aria-label="${name} weniger" ${wert <= min ? "disabled" : ""}>${Z.minus}</button>
      <output aria-live="polite">${wert}</output>
      <button type="button" data-fb-tisch="${art}:1" aria-label="${name} mehr" ${wert >= max ? "disabled" : ""}>${Z.plus}</button></div>`;
  }
  const portionHtml = () => {
    const f = portionWert();
    const auto = !stand.tisch.portion;
    return `<div class="fb-stepper fb-portion"><span>Deine Portion${auto && zielWert() ? " (nach deinem Ziel)" : ""}</span>
      <button type="button" data-fb-portion="-0.1" aria-label="Portion kleiner" ${f <= PORTION_MIN ? "disabled" : ""}>${Z.minus}</button>
      <output aria-live="polite">${portionText(f)}</output>
      <button type="button" data-fb-portion="0.1" aria-label="Portion größer" ${f >= PORTION_MAX ? "disabled" : ""}>${Z.plus}</button></div>
      ${!auto ? `<p class="fb-hinweis"><button type="button" class="fb-link" data-fb-portion="auto">Wieder nach meinem Ziel</button></p>` : ""}`;
  };
  const tischHtml = () => `<div class="fb-tisch">
    ${stepper(stand.tisch.erwachsene, "Erwachsene", 1, PERSONEN_MAX - stand.tisch.kinder, "erwachsene")}
    ${stepper(stand.tisch.kinder, "Kinder", 0, PERSONEN_MAX - stand.tisch.erwachsene, "kinder")}
    ${zielWert() ? portionHtml() : ""}</div>`;

  // ---------- Seiten ----------

  function rezepteSeite() {
    const liste = buchFiltern(z.filter, z.suche);
    return `${kopf}
      <header class="fb-kopf"><h1>Was kommt heute auf den Tisch?</h1>
        <p>${BUCH.length} Gerichte. Ein Topf, alle satt.</p>
        <p class="fb-kopf-zeile">Woche planen in vier Fragen. Danach steht nur noch das Kochen an.</p></header>
      <div class="fb-suche"><input type="search" id="fbSuche" placeholder="Gericht suchen" value="${esc(z.suche)}" autocomplete="off" enterkeyhint="search" aria-label="Gericht suchen"></div>
      <div class="fb-chips" role="group" aria-label="Filter">${FAMILIEN_FILTER.map((f) =>
        `<button type="button" class="${z.filter === f.id ? "on" : ""}" data-fb-filter="${f.id}" aria-pressed="${z.filter === f.id}">${f.name}</button>`).join("")}</div>
      <div class="fb-raster" id="fbRaster">${listeHtml(liste)}</div>
      ${coachingHtml()}${faqHtml()}${ctaHtml()}`;
  }
  const listeHtml = (liste, mitAf = false) => liste.length ? liste.map((r) => karte(r, mitAf)).join("") : `<p class="fb-leer">Dazu gibt es nichts. Probier einen anderen Filter.</p>`;

  function airfryerSeite() {
    const liste = buchFiltern("airfryer", z.suche);
    return `${kopf}
      <header class="fb-kopf"><h1>Aus dem Airfryer</h1>
        <p>${buchFiltern("airfryer").length} Gerichte mit Grad, Zeit und Modus.</p></header>
      <div class="fb-suche"><input type="search" id="fbSuche" placeholder="Gericht suchen" value="${esc(z.suche)}" autocomplete="off" enterkeyhint="search" aria-label="Gericht suchen"></div>
      <details class="fb-info"><summary>So lesen sich die Angaben</summary><p>${esc(AIRFRYER_HINWEIS)}</p></details>
      <div class="fb-raster" id="fbRaster">${listeHtml(liste, true)}</div>${ctaHtml()}`;
  }

  // Nur vor dem ersten Plan. Danach lag der Knopf dauerhaft über den Rezepten,
  // obwohl man selten neu plant: "Woche neu planen" steht dann im Reiter Woche.
  const ctaHtml = () => stand.gestartet ? "" : `<div class="fb-cta"><button type="button" class="fb-knopf voll" data-fb-start>Woche planen</button></div>`;

  function faqHtml() {
    const fragen = [
      ...(installiert ? [] : [["Ist das eine App?", "Ja, im Browser. Auf dem iPhone öffnest du den Link in Safari und tippst auf Teilen, dann auf Zum Home-Bildschirm. Danach liegt sie wie eine App auf dem Handy und läuft im Supermarkt auch ohne Netz."]]),
      ["Wie rechnet ihr für mehrere Personen?", "Du stellst Erwachsene und Kinder ein. Ein Kind zählt als 0,6 Portionen, das ist ein Richtwert. Zutaten und Einkaufsliste rechnen danach mit."],
      ["Was, wenn mir ein Gericht nicht schmeckt?", "Im Wochenplan tippst du auf den Tag und wählst ein anderes. Oder du füllst die Woche neu, gesetzte Tage bleiben dabei stehen."],
      ["Kann ich Zutaten ausschließen?", "Ja, beim Planen. Das ist eine Hilfe beim Aussuchen. Bei einer Allergie liest du die Zutaten trotzdem selbst und fragst im Zweifel nach."],
      ["Wie genau sind Kalorien und Protein?", "Sie sind aus den Zutatenmengen gerechnet, für eine Erwachsenenportion. Das ist eine Schätzung und keine Messung."],
      ["Wie genau sind die Airfryer Zeiten?", "Es sind Richtwerte für einen Korb mit 4 bis 5 Litern. Dein Gerät kann abweichen, sieh deshalb ein bis zwei Minuten früher nach."],
      ["Wo liegen meine Daten?", "Nur auf deinem Gerät. Es gibt kein Konto und keinen Server, auf dem dein Plan liegt."],
    ];
    return `<section class="fb-faq"><h2>Gut zu wissen</h2>${fragen.map(([f, a]) => `<details><summary>${esc(f)}</summary><p>${esc(a)}</p></details>`).join("")}</section>`;
  }

  /** Das Blatt mit den drei Fragen: wer isst mit, was soll nicht drin sein, wie viel Zeit. Gespeichert wird erst mit dem Knopf. */
  function startHtml() {
    const d = z.start;
    const je = d.slots.map((sl) => [sl, BUCH.filter((r) => slotPasst(r, sl) && wahlPasst(r, d)).length]);
    const passend = je.reduce((a, [, n]) => a + n, 0);
    const leer = je.filter(([, n]) => !n).map(([sl]) => SLOT_NAMEN[sl]);
    return `<div class="fb-detail fb-wahlblatt fb-startblatt" role="dialog" aria-modal="true" aria-label="Woche planen">
      <div class="fb-detail-kopf"><button type="button" class="fb-rund" data-fb-zu aria-label="Schließen">${Z.zurueck}</button>
        <b class="fb-detail-titel">Woche planen</b></div>
      <div class="fb-detail-inhalt">
        <section class="fb-block"><h3>1. Wer isst mit?</h3>${tischHtml()}</section>
        <section class="fb-block"><h3>2. Welche Mahlzeiten?</h3>
          <div class="fb-wuensche" role="group" aria-label="Mahlzeiten">${SLOTS.map((sl) =>
            `<button type="button" class="${d.slots.includes(sl) ? "on" : ""}" data-fb-slot="${sl}" aria-pressed="${d.slots.includes(sl)}">${SLOT_NAMEN[sl]}</button>`).join("")}</div></section>
        <section class="fb-block"><h3>3. Was soll nicht drin sein?</h3>
          <div class="fb-wuensche" role="group" aria-label="Ausschlüsse">${AUSSCHLUESSE.map((a) =>
            `<button type="button" class="${d.ausschluss.includes(a.id) ? "on" : ""}" data-fb-aus="${a.id}" aria-pressed="${d.ausschluss.includes(a.id)}">${esc(a.name)}</button>`).join("")}</div>
          <p class="fb-hinweis">Eine Hilfe beim Aussuchen. Bei einer Allergie liest du die Zutaten trotzdem selbst.</p></section>
        <section class="fb-block"><h3>4. Wie viel Zeit hast du?</h3>
          <div class="fb-wuensche" role="group" aria-label="Zeit">${[...ZEIT_WAHL, null].map((m) =>
            `<button type="button" class="${d.maxMinuten === m ? "on" : ""}" data-fb-zeit="${m ?? ""}" aria-pressed="${d.maxMinuten === m}">${m ? `Bis ${m} Min` : "Egal"}</button>`).join("")}</div></section>
        <p class="fb-hinweis ${leer.length ? "fb-warn" : ""}" aria-live="polite">${leer.length ? `Für ${esc(leer.join(" und "))} passt nichts. Nimm einen Wunsch heraus.` : esc(je.map(([sl, n]) => `${SLOT_NAMEN[sl]} ${n}`).join(", ")) + " Gerichte passen dazu."}</p>
        <div class="fb-aktionen"><button type="button" class="fb-knopf voll" data-fb-planen-los ${passend ? "" : "disabled"}>Woche füllen</button></div>
      </div></div>`;
  }

  function coachingHtml() {
    if (!coaching?.url) return "";
    return `<section class="fb-coach"><h2>${esc(coaching.titel || "Deine Portion ist individuell")}</h2>
      <p>${esc(coaching.text || "Wie viel du isst, hängt von deinem Ziel ab. Im Coaching rechne ich das für dich aus.")}</p>
      <a class="fb-knopf" href="${esc(coaching.url)}" target="_blank" rel="noopener">${esc(coaching.knopf || "Gespräch anfragen")}</a></section>`;
  }

  const TAG_KURZ = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
  const wunschObj = () => ({ ausschluss: stand.ausschluss, maxMinuten: stand.maxMinuten });

  function mahlzeitHtml(i, slot) {
    const id = stand.plan[slot][i];
    const r = id ? buchRezept(id) : null;
    if (!r) {
      return `<div class="fb-mahl leer"><span class="fb-slot">${SLOT_NAMEN[slot]}</span>
        <button type="button" class="fb-wahl" data-fb-ersetzen="${i}:${slot}">${Z.plus}<span>Gericht vorschlagen</span></button></div>`;
    }
    const w = buchWerte(r), url = bild(r.id);
    return `<div class="fb-mahl">
      <button type="button" class="fb-mahl-tipp" data-fb-offen="${r.id}" aria-label="${esc(r.name)} öffnen">
        <span class="fb-mini">${url && r.foto ? `<img src="${esc(url)}" alt="" loading="lazy">` : `<span class="fb-platz">${esc(r.name.slice(0, 1))}</span>`}</span>
        <span class="fb-mahl-text"><small class="fb-slot">${SLOT_NAMEN[slot]}</small><b>${esc(r.name)}</b>
          <small>${r.minuten} Min</small><small>${w.kcal} kcal, ${w.proteinG} g Protein</small></span></button>
      <button type="button" class="fb-tausch" data-fb-ersetzen="${i}:${slot}" aria-label="${SLOT_NAMEN[slot]} am ${WOCHE_TAGE[i]} ersetzen">${Z.tausch}<span>Ändern</span></button></div>`;
  }
  const gesetztZahl = () => SLOTS.reduce((n, sl) => n + stand.plan[sl].filter(Boolean).length, 0);

  /** Eine Leiste für die sieben Tage, darunter nur der gewählte Tag. Sieben Karten mit je vier Gerichten waren zu viel auf einmal. */
  function wocheSeite() {
    const aktiv = stand.slots, i = z.tag;
    const gefuellt = (t) => aktiv.filter((sl) => stand.plan[sl][t]).length;
    const leiste = TAG_KURZ.map((n, t) => `<button type="button" class="${t === i ? "on" : ""}" data-fb-tag="${t}" aria-pressed="${t === i}" aria-label="${WOCHE_TAGE[t]}, ${gefuellt(t)} von ${aktiv.length} Mahlzeiten">
      <b>${n}</b><i class="${gefuellt(t) === aktiv.length ? "voll" : gefuellt(t) ? "teil" : ""}"></i></button>`).join("");
    const ids = aktiv.map((sl) => stand.plan[sl][i]).filter(Boolean);
    const pf = portionWert();
    const summe0 = ids.reduce((a, id) => { const w = buchWerte(buchRezept(id)); return { k: a.k + w.kcal, p: a.p + w.proteinG }; }, { k: 0, p: 0 });
    const summe = { k: Math.round(summe0.k * pf), p: Math.round(summe0.p * pf) };
    const wunsch = [...stand.ausschluss.map((id) => AUSSCHLUESSE.find((a) => a.id === id)?.name).filter(Boolean), stand.maxMinuten ? `Bis ${stand.maxMinuten} Min` : null].filter(Boolean);
    const gesetzt = gesetztZahl();
    return `<header class="fb-kopf"><h1>Dein Wochenplan</h1></header>
      <div class="fb-leiste" role="group" aria-label="Wochentag">${leiste}</div>
      <section class="fb-tagblock" aria-label="${WOCHE_TAGE[i]}">
        <div class="fb-tagkopf"><h2>${WOCHE_TAGE[i]}</h2>
          <p>${ids.length ? `${summe.k} kcal, ${summe.p} g Protein` : "Noch nichts geplant"}</p></div>
        ${aktiv.map((sl) => mahlzeitHtml(i, sl)).join("")}
        ${ids.length ? `<p class="fb-hinweis">${pf === 1 ? "Für eine Erwachsenenportion" : `Für deine Portion ${portionText(pf)}`}${aktiv.includes("snack") ? "" : ", ohne Snack"}.</p>` : ""}
      </section>
      <div class="fb-aktionen">
        <button type="button" class="fb-knopf" data-fb-fuellen>Freie Plätze füllen</button>
        <button type="button" class="fb-knopf leise" data-fb-leeren ${gesetzt ? "" : "disabled"}>Leeren</button></div>
      <details class="fb-details"><summary>Woche im Schnitt, Personen und Wünsche</summary>
        ${wochenSumme()}
        <p class="fb-wunschzeile">${wunsch.length ? esc(wunsch.join(", ")) : "Keine Wünsche gesetzt"} <button type="button" class="fb-link" data-fb-start>Ändern</button></p>
        <section class="fb-block"><h2>Wer isst mit?</h2>${tischHtml()}<p class="fb-hinweis">Ein Kind zählt als 0,6 Portionen. Das ist ein Richtwert.</p></section></details>
      <button type="button" class="fb-knopf voll" data-fb-tab="einkauf" ${gesetzt ? "" : "disabled"}>Zur Einkaufsliste</button>
      <button type="button" class="fb-knopf leise fb-neu" data-fb-start>${stand.gestartet ? "Woche neu planen" : "Woche planen"}</button>`;
  }

  /**
   * Der Schnitt der Woche. Mit mehreren Mahlzeiten pro Tag ist es der Tag, gerechnet nur aus
   * Tagen, an denen alle gewählten Mahlzeiten stehen. Mit einer Mahlzeit ist es
   * der Schnitt je Gericht. Ein Tagesziel steht nicht daneben: das Buch kennt keins.
   */
  function wochenSumme() {
    const aktiv = stand.slots;
    const werte = (id) => buchWerte(buchRezept(id));
    let kcal = 0, protein = 0, text = "", n = 0, etikett = "";
    const volle = aktiv.length > 1 ? [0, 1, 2, 3, 4, 5, 6].filter((i) => aktiv.every((sl) => stand.plan[sl][i])) : [];
    if (volle.length) {
      const t = volle.map((i) => aktiv.reduce((a, sl) => { const w = werte(stand.plan[sl][i]); return { k: a.k + w.kcal, p: a.p + w.proteinG }; }, { k: 0, p: 0 }));
      kcal = Math.round(t.reduce((a, x) => a + x.k, 0) / t.length); protein = Math.round(t.reduce((a, x) => a + x.p, 0) / t.length);
      etikett = "pro Tag";
      text = `Schnitt aus ${volle.length} vollständigen ${volle.length === 1 ? "Tag" : "Tagen"}${aktiv.includes("snack") ? "" : ", ohne Snack"}, für eine Erwachsenenportion.`;
    } else {
      const ids = SLOTS.flatMap((sl) => stand.plan[sl]).filter(Boolean);
      n = ids.length;
      if (!n) return "";
      kcal = Math.round(ids.reduce((a, id) => a + werte(id).kcal, 0) / n); protein = Math.round(ids.reduce((a, id) => a + werte(id).proteinG, 0) / n);
      etikett = "je Gericht";
      text = `Schnitt aus ${n} ${n === 1 ? "Gericht" : "Gerichten"}, für eine Erwachsenenportion.`;
    }
    const pf = portionWert();
    if (volle.length && pf !== 1) { kcal = Math.round(kcal * pf); protein = Math.round(protein * pf); }
    const zw = zielWert();
    if (volle.length && zw) {
      text = `Schnitt aus ${volle.length} vollständigen ${volle.length === 1 ? "Tag" : "Tagen"}${aktiv.includes("snack") ? "" : ", ohne Snack"}, für deine Portion ${portionText(pf)}. Dein Ziel in daevo: ${zw.kcal} kcal und ${zw.proteinG} g Protein.`;
    }
    const von = z.zuletzt ?? { kcal: 0, protein: 0 };
    z.zuletzt = { kcal, protein };
    return `<section class="fb-summe" aria-label="Durchschnitt">
      <div><output data-fb-zaehl="${kcal}" data-fb-von="${von.kcal}">${kcal}</output><small>kcal ${etikett}</small></div>
      <div><output data-fb-zaehl="${protein}" data-fb-von="${von.protein}">${protein}</output><small>g Protein ${etikett}</small></div>
      <p>${text}</p></section>`;
  }

  /** Zählt die Zahlen von ihrem letzten Stand auf den neuen. Mit weniger Bewegung steht der Wert sofort da. */
  function zaehlen() {
    const reduziert = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    for (const o of seite.querySelectorAll("output[data-fb-zaehl]")) {
      const ziel = Number(o.dataset.fbZaehl), von = Number(o.dataset.fbVon);
      if (reduziert || von === ziel || !window.requestAnimationFrame) continue;
      const t0 = performance.now(), dauer = 700;
      const schritt = (t) => {
        const p = Math.min(1, (t - t0) / dauer);
        o.textContent = String(Math.round(von + (ziel - von) * (1 - Math.pow(1 - p, 3))));
        if (p < 1 && o.isConnected) requestAnimationFrame(schritt);
      };
      o.textContent = String(von);
      requestAnimationFrame(schritt);
    }
  }

  function einkaufSeite() {
    const liste = buchEinkauf(stand.plan, tischEff());
    if (!liste.length) {
      return `<header class="fb-kopf"><h1>Einkaufsliste</h1></header>
        <p class="fb-leer">Die Liste füllt sich, sobald im Wochenplan Gerichte stehen.</p>
        <button type="button" class="fb-knopf voll" data-fb-tab="woche">Zum Wochenplan</button>`;
    }
    const offen = liste.filter((x) => !stand.gekauft.includes(x.key));
    const erledigt = liste.filter((x) => stand.gekauft.includes(x.key));
    const zeile = (x) => `<li><label class="fb-zeile ${stand.gekauft.includes(x.key) ? "fertig" : ""}">
      <input type="checkbox" data-fb-kauf="${x.key}" ${stand.gekauft.includes(x.key) ? "checked" : ""}>
      <span class="fb-box">${Z.haken}</span><span class="fb-name">${esc(x.name)}</span><span class="fb-menge">${esc(x.menge)}</span></label></li>`;
    return `<header class="fb-kopf"><h1>Einkaufsliste</h1><p>Für ${esc(personenText())}, ${gesetztZahl()} Gerichte.</p></header>
      ${GANG_FOLGE.map((g) => { const z2 = offen.filter((x) => x.gang === g); return z2.length ? `<h2 class="fb-unter">${GANG_NAMEN[g]}</h2><ul class="fb-einkauf">${z2.map(zeile).join("")}</ul>` : ""; }).join("")}
      ${erledigt.length ? `<h2 class="fb-unter">Im Korb</h2><ul class="fb-einkauf">${erledigt.map(zeile).join("")}</ul>` : ""}
      <div class="fb-aktionen">
        <button type="button" class="fb-knopf" data-fb-teilen>${Z.teilen}Liste teilen</button>
        <button type="button" class="fb-knopf leise" data-fb-zuruecksetzen ${erledigt.length ? "" : "disabled"}>Haken löschen</button></div>`;
  }

  function favoritenSeite() {
    const liste = stand.favoriten.map(buchRezept).filter(Boolean);
    return `<header class="fb-kopf"><h1>Deine Favoriten</h1><p>Was bei euch gut ankommt, merkst du dir mit dem Herz.</p></header>
      ${liste.length ? `<div class="fb-raster">${liste.map(karte).join("")}</div>` : `<p class="fb-leer">Noch nichts gemerkt. Tipp bei einem Gericht auf das Herz.</p>`}`;
  }

  // ---------- Detail, Wahl, Kochmodus ----------

  function detailHtml(r) {
    const posten = buchZutaten(r, tischEff());
    const url = bild(r.id);
    const afD = airfryerFuer(r.id);
    const af = !!afD && z.af;
    const schritte = af ? afD.schritte : r.schritte;
    return `<div class="fb-detail" role="dialog" aria-modal="true" aria-label="${esc(r.name)}">
      <div class="fb-detail-kopf">
        <button type="button" class="fb-rund" data-fb-zu aria-label="Schließen">${Z.zurueck}</button>
        <button type="button" class="fb-rund fb-herz ${istFavorit(r.id) ? "an" : ""}" data-fb-herz="${r.id}" aria-pressed="${istFavorit(r.id)}" aria-label="Favorit">${Z.herz(istFavorit(r.id))}</button></div>
      ${url && r.foto ? `<div class="fb-held"><img src="${esc(url)}" alt=""></div>` : ""}
      <div class="fb-detail-inhalt">
        <h2>${esc(r.name)}</h2>
        <p class="fb-meta">${Z.uhr}${r.minuten} Min${r.geraete.length ? `, ${esc(r.geraete.join(" oder "))}` : ""}</p>
        ${afD ? `<div class="fb-umschalter" role="group" aria-label="Zubereitung">
          <button type="button" class="${af ? "" : "on"}" data-fb-af="0" aria-pressed="${!af}">Pfanne oder Ofen</button>
          <button type="button" class="${af ? "on" : ""}" data-fb-af="1" aria-pressed="${af}">Airfryer</button></div>` : ""}
        <section class="fb-block"><h3>Für wen?</h3>${tischHtml()}</section>
        <section class="fb-block"><h3>Zutaten</h3>
          <ul class="fb-zutaten">${posten.map((p) => `<li><span>${esc(p.name)}</span><b>${esc(p.menge)}</b></li>`).join("")}</ul></section>
        ${af ? `<section class="fb-block"><h3>Einstellungen</h3>
          <ul class="fb-einstellung">${afD.stufen.map((s) => `<li><span>${esc(s.was)}</span><b>${s.grad} °C</b><b>${esc(s.min)} Min</b><em>${esc(s.modus)}</em></li>`).join("")}</ul>
          ${afD.tipp ? `<p class="fb-tipp">${esc(afD.tipp)}</p>` : ""}
          <details class="fb-info"><summary>So lesen sich die Angaben</summary><p>${esc(AIRFRYER_HINWEIS)}</p></details></section>` : ""}
        <section class="fb-block"><h3>So geht's</h3>
          <ol class="fb-schritte">${schritte.map((s) => `<li>${esc(s)}</li>`).join("")}</ol></section>
        <div class="fb-aktionen">
          <button type="button" class="fb-knopf voll" data-fb-koch="${r.id}" data-fb-koch-af="${af ? 1 : 0}">${Z.topf}Kochmodus</button>
          <button type="button" class="fb-knopf" data-fb-planen="${r.id}">In die Woche</button></div>
      </div></div>`;
  }

  const wahlTreffer = () => buchFiltern("alle", z.wahlSuche).filter((r) => slotPasst(r, z.wahlSlot) && (z.wahlAlle || wahlPasst(r, wunschObj())));

  function wahlHtml() {
    const tag = z.wahlTag, slot = z.wahlSlot;
    const r0 = z.planId ? buchRezept(z.planId) : null;
    const erlaubt = r0 ? (r0.art === "fruehstueck" ? ["fruehstueck"] : r0.art === "snack" ? ["snack"] : ["mittag", "abend"]) : SLOTS;
    const tagZeile = (n, i) => `<li><div class="fb-tagzeile"><span>${n}</span><div>${erlaubt.map((sl) => {
      const bel = stand.plan[sl][i] ? buchRezept(stand.plan[sl][i])?.name : "";
      return `<button type="button" data-fb-tagwahl="${i}:${sl}">${SLOT_NAMEN[sl]}${bel ? `<small>${esc(bel)}</small>` : ""}</button>`;
    }).join("")}</div></div></li>`;
    let inhalt;
    if (tag == null) inhalt = `<ul class="fb-tagwahl">${WOCHE_TAGE.map(tagZeile).join("")}</ul>`;
    else {
      const akt = stand.plan[slot][tag] ? buchRezept(stand.plan[slot][tag]) : null;
      const url = akt ? bild(akt.id) : null;
      inhalt = `<section class="fb-ersatz">
          ${akt ? `<div class="fb-ersatz-jetzt"><span class="fb-mini">${url && akt.foto ? `<img src="${esc(url)}" alt="">` : `<span class="fb-platz">${esc(akt.name.slice(0, 1))}</span>`}</span>
            <span><small class="fb-slot">Jetzt geplant</small><b>${esc(akt.name)}</b></span></div>` : `<p class="fb-hinweis">Hier steht noch nichts.</p>`}
          <div class="fb-aktionen"><button type="button" class="fb-knopf voll" data-fb-vorschlag>${akt ? "Anderen Vorschlag" : "Vorschlag holen"}</button>
            ${akt ? `<button type="button" class="fb-knopf leise" data-fb-platz-leer>Entfernen</button>` : ""}</div></section>
        <h3 class="fb-unter">Oder selbst wählen</h3>
        <div class="fb-suche"><input type="search" id="fbWahlSuche" placeholder="Gericht suchen" value="${esc(z.wahlSuche)}" autocomplete="off" aria-label="Gericht suchen"></div>
        <ul class="fb-liste" id="fbWahlListe">${wahlListe(wahlTreffer())}</ul>
        ${stand.ausschluss.length || stand.maxMinuten ? `<button type="button" class="fb-link" data-fb-alle>${z.wahlAlle ? "Nur Gerichte, die zu meinen Wünschen passen" : "Auch Gerichte außerhalb meiner Wünsche zeigen"}</button>` : ""}`;
    }
    return `<div class="fb-detail fb-wahlblatt" role="dialog" aria-modal="true" aria-label="Gericht wählen">
      <div class="fb-detail-kopf"><button type="button" class="fb-rund" data-fb-zu aria-label="Schließen">${Z.zurueck}</button>
        <b class="fb-detail-titel">${tag == null ? "Welcher Tag?" : `${WOCHE_TAGE[tag]}, ${SLOT_NAMEN[slot]}`}</b></div>
      <div class="fb-detail-inhalt">${inhalt}</div></div>`;
  }
  const wahlListe = (liste) => liste.length ? liste.map((r) => `<li><button type="button" data-fb-setzen="${r.id}"><b>${esc(r.name)}</b><small>${r.minuten} Min, ${buchWerte(r).proteinG} g Protein</small></button></li>`).join("") : `<li class="fb-leer">Dazu gibt es nichts.</li>`;

  function kochHtml() {
    const r = buchRezept(z.koch.id);
    const schritte = kochSchritte();
    const n = schritte.length, i = z.koch.i;
    const zutaten = buchZutaten(r, tischEff());
    return `<div class="fb-koch-kopf"><button type="button" class="fb-rund" data-fb-kochende aria-label="Kochmodus beenden">${Z.zu}</button>
        <span>${esc(r.name)}</span></div>
      <div class="fb-koch-balken" aria-hidden="true">${schritte.map((_, k) => `<i class="${k <= i ? "an" : ""}"></i>`).join("")}</div>
      <div class="fb-koch-inhalt">
        <p class="fb-koch-zaehler">Schritt ${i + 1} von ${n}</p>
        <p class="fb-koch-text">${esc(schritte[i])}</p>
        ${i === 0 ? `<details class="fb-koch-zutaten"><summary>Zutaten für ${esc(personenText())}</summary><ul>${zutaten.map((p) => `<li>${esc(p.menge)} ${esc(p.name)}</li>`).join("")}</ul></details>` : ""}
      </div>
      <div class="fb-koch-knoepfe">
        <button type="button" class="fb-knopf leise" data-fb-schritt="-1" ${i === 0 ? "disabled" : ""}>Zurück</button>
        ${i < n - 1 ? `<button type="button" class="fb-knopf voll" data-fb-schritt="1">Weiter</button>` : `<button type="button" class="fb-knopf voll" data-fb-kochende>Guten Appetit</button>`}
      </div>`;
  }

  /** Die Schritte, die im Kochmodus laufen: die Airfryer Fassung, wenn sie gewählt war. */
  function kochSchritte() {
    const r = buchRezept(z.koch.id);
    return z.koch.af && airfryerFuer(r.id) ? airfryerFuer(r.id).schritte : r.schritte;
  }

  async function wachhalten(an) {
    try {
      if (an && "wakeLock" in navigator) wake = await navigator.wakeLock.request("screen");
      else if (!an && wake) { await wake.release(); wake = null; }
    } catch { /* Ohne Wachhalten geht der Bildschirm irgendwann aus, das Rezept bleibt benutzbar. */ }
  }

  // ---------- Zeichnen ----------

  function zeichnen() {
    for (const b of tabs.querySelectorAll("[data-fb-tab]")) {
      const an = b.dataset.fbTab === z.tab;
      b.classList.toggle("on", an);
      b.setAttribute("aria-current", an ? "page" : "false");
    }
    seite.innerHTML = { rezepte: rezepteSeite, airfryer: airfryerSeite, woche: wocheSeite, einkauf: einkaufSeite, favoriten: favoritenSeite }[z.tab]();
    blattZeichnen();
    zaehlen();
  }
  function blattZeichnen() {
    if (z.start) blatt.innerHTML = startHtml();
    else if (z.wahl) blatt.innerHTML = wahlHtml();
    else if (z.detail) blatt.innerHTML = detailHtml(buchRezept(z.detail));
    blatt.hidden = !(z.start || z.wahl || z.detail);
    document.documentElement.classList.toggle("fb-offen", !blatt.hidden || !kochen.hidden);
  }
  function kochZeichnen() {
    kochen.hidden = !z.koch;
    if (z.koch) kochen.innerHTML = kochHtml();
    document.documentElement.classList.toggle("fb-offen", !blatt.hidden || !kochen.hidden);
  }

  function aendern(fn) { fn(); sichern(); zeichnen(); }

  // ---------- Eingaben ----------

  wurzel.addEventListener("click", async (ev) => {
    const a = (sel) => ev.target.closest(sel);
    let t;
    if ((t = a("[data-fb-tab]")) && t.dataset.fbTab) { z.tab = t.dataset.fbTab; z.detail = null; z.wahl = false; z.start = null; zeichnen(); seite.scrollTop = 0; window.scrollTo?.(0, 0); return; }
    if ((t = a("[data-fb-herz]"))) {
      const id = t.dataset.fbHerz;
      aendern(() => { stand.favoriten = istFavorit(id) ? stand.favoriten.filter((x) => x !== id) : [id, ...stand.favoriten]; });
      return;
    }
    if (a("[data-fb-start]")) {
      z.start = { ausschluss: [...stand.ausschluss], maxMinuten: stand.maxMinuten, slots: [...stand.slots] };
      z.detail = null; z.wahl = false; blattZeichnen(); blatt.scrollTop = 0; return;
    }
    if ((t = a("[data-fb-slot]"))) {
      const sl = t.dataset.fbSlot, d = z.start;
      const neu = d.slots.includes(sl) ? d.slots.filter((x) => x !== sl) : [...d.slots, sl];
      if (neu.length) d.slots = SLOTS.filter((x) => neu.includes(x)); // mindestens eine Mahlzeit
      blatt.innerHTML = startHtml(); return;
    }
    if ((t = a("[data-fb-aus]"))) {
      const id = t.dataset.fbAus, d = z.start;
      d.ausschluss = d.ausschluss.includes(id) ? d.ausschluss.filter((x) => x !== id) : [...d.ausschluss, id];
      // Vegan schliesst vegetarisch ein, beides zugleich wäre doppelt gemeint.
      if (id === "vegan" && d.ausschluss.includes("vegan")) d.ausschluss = d.ausschluss.filter((x) => x !== "vegetarisch");
      if (id === "vegetarisch" && d.ausschluss.includes("vegetarisch")) d.ausschluss = d.ausschluss.filter((x) => x !== "vegan");
      blatt.innerHTML = startHtml(); return;
    }
    if ((t = a("[data-fb-zeit]"))) { z.start.maxMinuten = t.dataset.fbZeit ? Number(t.dataset.fbZeit) : null; blatt.innerHTML = startHtml(); return; }
    if (a("[data-fb-planen-los]")) {
      const d = z.start; z.start = null; z.tab = "woche"; z.detail = null;
      aendern(() => {
        stand.ausschluss = d.ausschluss; stand.maxMinuten = d.maxMinuten; stand.slots = d.slots; stand.gestartet = true;
        stand.plan = planFuellen(planLeer(), d.slots, "alle", Date.now() & 0xffff, { ausschluss: d.ausschluss, maxMinuten: d.maxMinuten }); stand.gekauft = [];
      });
      toast("Woche gefüllt"); window.scrollTo?.(0, 0); return;
    }
    if ((t = a("[data-fb-af]"))) { z.af = t.dataset.fbAf === "1"; blattZeichnen(); return; }
    if ((t = a("[data-fb-offen]"))) { z.detail = t.dataset.fbOffen; z.af = z.tab === "airfryer"; z.wahl = false; blattZeichnen(); blatt.scrollTop = 0; return; }
    if (a("[data-fb-zu]")) {
      // Aus der Tageswahl geht es zurück zum Gericht, erst danach zur Liste.
      if (z.start) z.start = null; else if (z.wahl) { z.wahl = false; z.wahlTag = null; z.planId = null; } else z.detail = null;
      blattZeichnen(); return;
    }
    if ((t = a("[data-fb-filter]"))) { z.filter = t.dataset.fbFilter; zeichnen(); return; }
    if ((t = a("[data-fb-portion]"))) {
      const w = t.dataset.fbPortion;
      aendern(() => {
        if (w === "auto") { const { portion, ...rest } = stand.tisch; stand.tisch = rest; return; }
        const neu = Math.min(PORTION_MAX, Math.max(PORTION_MIN, Math.round((portionWert() + Number(w)) * 20) / 20));
        stand.tisch = { ...stand.tisch, portion: neu };
      });
      return;
    }
    if ((t = a("[data-fb-tisch]"))) {
      const [art, d] = t.dataset.fbTisch.split(":");
      aendern(() => { stand.tisch = { ...stand.tisch, [art]: stand.tisch[art] + Number(d) }; });
      return;
    }
    if (a("[data-fb-fuellen]")) { aendern(() => { stand.plan = planFuellen(stand.plan, stand.slots, "alle", Date.now() & 0xffff, { ausschluss: stand.ausschluss, maxMinuten: stand.maxMinuten }); stand.gekauft = []; }); toast("Woche gefüllt"); return; }
    if (a("[data-fb-leeren]")) { aendern(() => { stand.plan = planLeer(); stand.gekauft = []; }); return; }
    if ((t = a("[data-fb-raus]"))) { const [i, sl] = t.dataset.fbRaus.split(":"); aendern(() => { stand.plan[sl][Number(i)] = null; stand.gekauft = []; }); return; }
    if ((t = a("[data-fb-tag]"))) { z.tag = Number(t.dataset.fbTag); zeichnen(); return; }
    if ((t = a("[data-fb-ersetzen]"))) {
      const [i, sl] = t.dataset.fbErsetzen.split(":");
      z.wahl = true; z.wahlTag = Number(i); z.wahlSlot = sl; z.wahlSuche = ""; z.wahlAlle = false; z.planId = null; z.detail = null;
      blattZeichnen(); blatt.scrollTop = 0; return;
    }
    if (a("[data-fb-vorschlag]")) {
      const sl = z.wahlSlot, tag = z.wahlTag;
      const id = ersatzVorschlag(stand.plan, sl, tag, wunschObj(), (z.ersatzSeed++ * 7919 + Date.now()) & 0xffff);
      if (!id) { toast("Dazu gibt es nichts anderes."); return; }
      aendern(() => { stand.plan[sl][tag] = id; stand.gekauft = []; });
      return;
    }
    if (a("[data-fb-platz-leer]")) {
      const sl = z.wahlSlot, tag = z.wahlTag;
      z.wahl = false; z.wahlTag = null;
      aendern(() => { stand.plan[sl][tag] = null; stand.gekauft = []; });
      return;
    }
    if (a("[data-fb-alle]")) { z.wahlAlle = !z.wahlAlle; blatt.innerHTML = wahlHtml(); return; }
    if ((t = a("[data-fb-wahl]"))) { const [i, sl] = t.dataset.fbWahl.split(":"); z.wahl = true; z.wahlTag = Number(i); z.wahlSlot = sl; z.wahlSuche = ""; z.detail = null; blattZeichnen(); return; }
    if ((t = a("[data-fb-planen]"))) { z.planId = t.dataset.fbPlanen; z.wahl = true; z.wahlTag = null; blattZeichnen(); return; }
    if ((t = a("[data-fb-tagwahl]"))) {
      const [i, sl] = t.dataset.fbTagwahl.split(":"), tag = Number(i);
      if (z.planId) {
        const id = z.planId; z.planId = null; z.wahl = false; z.detail = null; z.wahlTag = null;
        aendern(() => { stand.plan[sl][tag] = id; stand.gekauft = []; });
        toast(`${buchRezept(id).name} steht am ${WOCHE_TAGE[tag]}, ${SLOT_NAMEN[sl]}`);
      }
      return;
    }
    if ((t = a("[data-fb-setzen]"))) {
      const id = t.dataset.fbSetzen, tag = z.wahlTag, sl = z.wahlSlot;
      z.wahl = false; z.wahlTag = null;
      aendern(() => { stand.plan[sl][tag] = id; stand.gekauft = []; });
      return;
    }
    if (a("[data-fb-zuruecksetzen]")) { aendern(() => { stand.gekauft = []; }); return; }
    if (a("[data-fb-teilen]")) {
      const offen = buchEinkauf(stand.plan, tischEff()).filter((x) => !stand.gekauft.includes(x.key));
      const text = ["Einkaufsliste", ...GANG_FOLGE.flatMap((g) => { const l = offen.filter((x) => x.gang === g); return l.length ? ["", GANG_NAMEN[g], ...l.map((x) => `${x.menge} ${x.name}`)] : []; })].join("\n");
      try {
        if (navigator.share) await navigator.share({ text });
        else { await navigator.clipboard.writeText(text); toast("Liste kopiert"); }
      } catch { /* Abbruch im Teilen Dialog ist kein Fehler. */ }
      return;
    }
    if ((t = a("[data-fb-koch]"))) { z.koch = { id: t.dataset.fbKoch, i: 0, af: t.dataset.fbKochAf === "1" }; kochZeichnen(); wachhalten(true); return; }
    if ((t = a("[data-fb-schritt]"))) {
      const n = kochSchritte().length;
      z.koch.i = Math.min(n - 1, Math.max(0, z.koch.i + Number(t.dataset.fbSchritt)));
      kochZeichnen(); return;
    }
    if (a("[data-fb-kochende]")) { z.koch = null; kochZeichnen(); wachhalten(false); return; }
  });

  wurzel.addEventListener("change", (ev) => {
    const k = ev.target.closest("[data-fb-kauf]");
    if (!k) return;
    const key = k.dataset.fbKauf;
    aendern(() => { stand.gekauft = k.checked ? [...stand.gekauft, key] : stand.gekauft.filter((x) => x !== key); });
  });

  // Die Suche zeichnet nur die Liste neu, sonst verliert das Feld nach jedem Buchstaben den Fokus.
  wurzel.addEventListener("input", (ev) => {
    if (ev.target.id === "fbSuche") {
      z.suche = ev.target.value;
      const af = z.tab === "airfryer";
      wurzel.querySelector("#fbRaster").innerHTML = listeHtml(buchFiltern(af ? "airfryer" : z.filter, z.suche), af);
    } else if (ev.target.id === "fbWahlSuche") {
      z.wahlSuche = ev.target.value;
      wurzel.querySelector("#fbWahlListe").innerHTML = wahlListe(wahlTreffer());
    }
  });

  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && z.koch) wachhalten(true); });
  zeichnen();

  return {
    zeichnen,
    neuLesen() { stand = standBereinigen(lesen()); zeichnen(); },
    /** Für den Gastgeber: ein offenes Blatt oder den Kochmodus zuerst schliessen. Gibt zurück, ob etwas zu war. */
    zurueck() {
      if (z.koch) { z.koch = null; kochZeichnen(); wachhalten(false); return true; }
      if (z.start) { z.start = null; blattZeichnen(); return true; }
      if (z.wahl) { z.wahl = false; z.planId = null; z.wahlTag = null; blattZeichnen(); return true; }
      if (z.detail) { z.detail = null; blattZeichnen(); return true; }
      return false;
    },
  };
}
