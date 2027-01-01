/**
 * Die Übungsansicht: Liste, Filter und Detailseite.
 *
 * Ein Tipp auf eine Übung öffnet die Detailseite mit Foto, trainierten Muskeln,
 * drei bis vier Schritten zur Ausführung und dem Link zu einem Erklärvideo. Die
 * Daten stehen in `uebungen-daten.js`.
 *
 * Alles, was Suche und Filter entscheidet, ist ohne Browser getestet. Nur
 * `uebungenStarten` fasst `document` an und wird deshalb erst beim Aufruf
 * ausgeführt.
 */
import { ACHTUNG } from "./uebungen-hinweise.js";
import { foldUmlauts } from "@daevo/core";
import { UEBUNGEN } from "./uebungen-daten.js";
import { fortschrittHtml } from "./uebungskurve.js";

export const GRUPPEN = [
  { id: "alle", name: "Alle" },
  { id: "beine", name: "Beine und Gesäß" },
  { id: "brust", name: "Brust" },
  { id: "ruecken", name: "Rücken" },
  { id: "schultern", name: "Schultern" },
  { id: "arme", name: "Arme" },
  { id: "rumpf", name: "Rumpf" },
  { id: "ganzkoerper", name: "Ganzkörper" },
];

export const GERAETE = {
  barbell: "Langhantel",
  dumbbell: "Kurzhantel",
  machine: "Maschine",
  cable: "Kabelzug",
  bodyweight: "Körpergewicht",
  kettlebell: "Kettlebell",
  trap_bar: "Trap Bar",
  resistance_band: "Widerstandsband",
  medicine_ball: "Medizinball",
  smith_machine: "Multipresse",
  equipment: "Ab Wheel",
  sled: "Schlitten",
  sandbag: "Sandsack",
  rope: "Battle Rope",
  cardio: "Ausdauergerät",
};

export const NIVEAUS = { beginner: "Einsteiger", intermediate: "Fortgeschritten", advanced: "Erfahren" };
export const ARTEN = { compound: "Mehrgelenkig", isolation: "Eingelenkig", isometric: "Halteübung" };

/**
 * Wie Leute nach einem Muskel suchen, ohne den Fachnamen zu kennen. Die
 * Anzeige bleibt beim Fachnamen, den jedes Studio benutzt.
 */
const MUSKEL_ALIAS = {
  Gluteus: "Gesäß Po",
  "Gluteus medius": "Gesäß Po",
  Beinbeuger: "hintere Oberschenkel Hamstrings",
  Quadrizeps: "vordere Oberschenkel",
  Latissimus: "Rücken breiter Rückenmuskel",
  Rhomboiden: "Rücken",
  Rückenstrecker: "Rücken unterer Rücken",
  Trapez: "Nacken Rücken",
  Brust: "Brustmuskel",
  "obere Brust": "Brustmuskel",
  Bizeps: "Oberarm",
  Trizeps: "Oberarm",
  "Trizeps (langer Kopf)": "Oberarm",
  Brachialis: "Oberarm",
  Bauch: "Bauchmuskeln Sixpack",
  Rumpf: "Core Bauch",
  Gastrocnemius: "Waden",
  Soleus: "Waden",
  Adduktoren: "Innenseite Oberschenkel",
  Unterarme: "Griffkraft",
  Unterarm: "Griffkraft",
  "oberer Rücken": "Rücken",
  "mittlerer Rücken": "Rücken",
  "hintere Schulter": "Schultern",
  "seitliche Schulter": "Schultern",
  "vordere Schulter": "Schultern",
};

/**
 * Ob ein Suchwort trifft. Im Studio heisst es "Trizeps Extensions überkopf"
 * oder "Pushdowns", in der Datenbank "Trizepsstrecken über Kopf". Deshalb
 * trifft ein Wort auch ohne Leerzeichen im Namen und ohne Plural-s am Ende.
 */
function trifft(heu, wort) {
  if (heu.includes(wort)) return true;
  const zusammen = heu.replace(/[\s()-]/g, "");
  if (zusammen.includes(wort)) return true;
  // Endungen weg: "Face pulls" ist der Face Pull, "Crunches" der Crunch,
  // "Kniebeugen" die Kniebeuge. Vorher fiel "pulls" durch, weil die Regel
  // erst ab sechs Buchstaben galt.
  // "Klimmzüge" ist im Plural umgelautet: der Klimmzug steht als "klimmzug" da.
  for (const stamm of [wort.replace(/es$/, ""), wort.replace(/(s|n|e)$/, ""), wort.replace(/en$/, ""), wort.replace(/ue(g|b|t)en?$/, "u$1"), wort.replace(/ae(tz|ng|ll)en?$/, "a$1")]) {
    if (stamm !== wort && stamm.length >= 4 && zusammen.includes(stamm)) return true;
  }
  return false;
}

/** Wörter für ein Gerät. Sie tragen eine Suche nicht allein, sonst steht bei "Bankdrück Maschine" jede Maschine oben. */
const GERAET_WOERTER = new Set(["maschine", "kabel", "kabelzug", "seilzug", "kurzhantel", "kurzhanteln", "langhantel", "multipresse", "smith", "machine", "cable", "dumbbell", "barbell", "kettlebell", "band"]);

const norm = (text) => foldUmlauts(String(text ?? "").toLowerCase());

/**
 * Filtert die Datenbank. Der Suchtext trifft Name, englischen Namen, die
 * Suchwörter in `alias`, Muskeln und Gerät. Jedes Wort muss irgendwo vorkommen, die Reihenfolge ist egal. Trifft so nichts, zählen die Einträge mit den meisten Treffern.
 * Ohne Umlautfaltung fände "Gesaess" das Gesäß nicht und "Gesäß" nicht
 * "Gesaess".
 */
export function uebungenFiltern({ text = "", gruppe = "alle", geraet = "alle" } = {}, liste = UEBUNGEN) {
  const woerter = norm(text).split(/\s+/).filter(Boolean);
  const passend = liste.filter((u) => (gruppe === "alle" || u.gruppe === gruppe) && (geraet === "alle" || u.equipment === geraet));
  if (!woerter.length) return passend;
  const treffer = passend.map((u) => {
    const muskeln = [...u.primaryMuscles, ...u.secondaryMuscles];
    const heu = norm([u.name, u.nameEn, ...(u.alias ?? []), ...muskeln, ...muskeln.map((m) => MUSKEL_ALIAS[m] ?? ""), GERAETE[u.equipment]].join(" "));
    return { u, zahl: woerter.filter((w) => trifft(heu, w)).length };
  });
  // Erst, was so heisst, dann, was den Muskel nur mittrainiert. Alphabetisch
  // stand bei "bein" der Bird Dog vor dem Beinbeuger sitzend.
  const rang = (u) => {
    const name = norm(u.name);
    const teile = name.split(/[\s()-]+/);
    if (name.startsWith(woerter.join(" "))) return 0;
    if (woerter.every((w) => teile.some((t) => t.startsWith(w)))) return 1;
    if (woerter.every((w) => trifft(name, w))) return 2;
    return woerter.every((w) => trifft(norm([u.name, u.nameEn, ...(u.alias ?? [])].join(" ")), w)) ? 3 : 4;
  };
  const alle = treffer.filter((t) => t.zahl === woerter.length).map((t) => [rang(t.u), t.u])
    .sort((a, b) => a[0] - b[0]).map(([, u]) => u);
  if (alle.length || woerter.length < 2) return alle;
  // Trifft kein Eintrag jedes Wort, kommen die mit den meisten Treffern. Im
  // Studio fiel "Isolation Curl" ins Leere, obwohl zehn Curls dastehen: ein
  // leeres Ergebnis ist schlechter als eines, das fast passt. Mindestens ein
  // Wort mit vier Zeichen muss treffen, sonst trüge "an" die Liste.
  // Ein Gerät allein trägt keinen Treffer: erst zählt, was die Übung ist,
  // dann wiegt das Gerät mit.
  const kern = woerter.filter((w) => w.length >= 4 && !GERAET_WOERTER.has(w));
  if (!kern.length) return [];
  const gewertet = treffer.map(({ u }) => {
    const namen = norm([u.name, u.nameEn, ...(u.alias ?? [])].join(" "));
    const k = kern.filter((w) => trifft(namen, w)).length;
    const g = woerter.filter((w) => GERAET_WOERTER.has(w) && trifft(norm([u.name, GERAETE[u.equipment] ?? "", ...(u.alias ?? [])].join(" ")), w)).length;
    return { u, k, wert: k * 10 + g };
  }).filter((t) => t.k > 0);
  const beste = Math.max(0, ...gewertet.map((t) => t.k));
  return gewertet.filter((t) => t.k === beste).sort((a, b) => b.wert - a.wert).map((t) => t.u);
}

export function uebungNach(id, liste = UEBUNGEN) {
  return liste.find((u) => u.id === id) ?? null;
}

const kommaListe = (felder) => felder.join(", ");

/** Pfade der Fotos. Eines je Übung, dazu ein Hochformat Ausschnitt für das Raster. */
export const fotoPfad = (u) => `./img/uebungen/${u.id}.jpg`;
// Eine neue Übung ohne Foto bekommt eine neutrale Kachel, bis ein geprüftes Bild da ist.
export const vorschauPfad = (u) => (u.ohneFoto ? "./img/uebungen/kachel/ohne-foto.svg" : `./img/uebungen/kachel/${u.id}.jpg`);
export const alternativPfad = (u) => `./img/uebungen/alternative/${u.id}.jpg`;

/**
 * Der Link zum Video. Nur die Kennung ist gespeichert, die Adresse wird hier
 * gebaut: so kann kein Eintrag auf eine andere Seite zeigen als YouTube.
 */
/**
 * Die Adresse des Erklärvideos, gebaut aus der Kennung und nie gespeichert.
 * `quelle: "drive"` ist ein eigenes Video von Coach Aaron in Google Drive.
 * Es muss für "Jeder mit dem Link" freigegeben sein, sonst landet der Nutzer
 * vor einer Anmeldung bei Google.
 */
export const videoLink = (u) => (u.video.quelle === "drive"
  ? `https://drive.google.com/file/d/${u.video.id}/view`
  // Eine Übung, die daevo nicht kennt, hat kein geprüftes Video. Dann führt
  // der Knopf zur Suche auf YouTube mit Name und "Ausführung", ehrlich als
  // Suche beschriftet statt eines geratenen Videos.
  : u.video.quelle === "suche"
    ? `https://www.youtube.com/results?search_query=${encodeURIComponent(`${u.video.id} richtige Ausführung`)}`
    : `https://www.youtube.com/watch?v=${u.video.id}`);

/** Die Zeile in der Liste: Muskeln und Gerät, mehr nicht. */
export function untertitel(u) {
  return `${kommaListe(u.primaryMuscles)} · ${GERAETE[u.equipment] ?? u.equipment}`;
}

const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function listeHtml(treffer) {
  if (!treffer.length) return '<li class="ue-leer">Keine Übung gefunden.<br>Versuch einen Muskel oder ein Gerät.</li>';
  // Eine Zeile je Übung statt einer Kachel. Zwei Kacheln je Bildschirmbreite
  // hiessen vier Übungen je Bildschirm, und wer die Kniebeuge sucht, scrollt
  // durch zwanzig Fotos. Als Zeile passen neun hinein, und Gerät und Muskel
  // stehen lesbar daneben statt klein auf dem Foto.
  return treffer
    .map((u) => `<li><button class="ue-zeile" type="button" data-uebung="${esc(u.id)}">
      <img class="ue-karte-bild" src="${esc(vorschauPfad(u))}" alt="" width="400" height="500" loading="lazy" decoding="async">
      <span class="ue-zeile-text"><b>${esc(u.name)}</b>`
      + `<span class="ue-zeile-meta"><span class="ue-zeile-geraet">${esc(GERAETE[u.equipment] ?? u.equipment ?? "")}</span>`
      + `<span>${esc(u.primaryMuscles.join(", "))}</span></span></span>
      <span class="ue-zeile-pfeil" aria-hidden="true"></span></button></li>`)
    .join("");
}

const mitPunkt = (liste) => liste.map(esc).join(" · ");

/** Hauptmuskeln und unterstützende Muskeln als Text. Leer, wenn es keine gibt. */
export const hauptmuskelnText = (u) => mitPunkt(u.primaryMuscles);
export const nebenmuskelnText = (u) => mitPunkt(u.secondaryMuscles);
export const gruppenName = (u) => GRUPPEN.find((g) => g.id === u.gruppe)?.name ?? "";

/** Die Schritte und als letzter Punkt, worauf man achtet. */
export function schritteHtml(u) {
  const achtung = u.achtung ?? ACHTUNG[u.id];
  return u.steps.map((s) => `<li>${esc(s)}</li>`).join("")
    + (achtung ? `<li class="ue-achtung"><b>Darauf achten:</b> ${esc(achtung)}</li>` : "");
}

/**
 * Eine Übung, die nicht in der Datenbank steht, etwa aus einem diktierten
 * oder importierten Plan. Vorher liess sie sich gar nicht öffnen und hatte
 * weder Anleitung noch Video. Die Schritte schreibt daevo einmal und merkt
 * sie, `info`, das Video ist eine Suche auf YouTube.
 */
export function eigeneUebung(id, name, info = null) {
  return {
    id, name, nameEn: info?.nameEn ?? "", eigen: true,
    primaryMuscles: info?.muskeln ?? [], secondaryMuscles: [],
    equipment: info?.geraet ?? "", level: "", repRange: info?.wdh ?? "",
    steps: info?.steps?.length ? info.steps : [], achtung: info?.achtung ?? "",
    gruppe: "", video: { quelle: "suche", id: name, kanal: "Suche auf YouTube" },
  };
}

/** Drei Kennzahlen in einer Zeile: Niveau, Wiederholungen, Gerät. Leere fallen weg. */
export function metaHtml(u) {
  const zelle = (wert, name) => (wert ? `<div class="ue-stat"><b>${esc(wert)}</b><span>${name}</span></div>` : "");
  return [
    zelle(NIVEAUS[u.level] ?? u.level, "Niveau"),
    zelle(u.repRange, "Wdh."),
    zelle(GERAETE[u.equipment] ?? u.equipment, "Gerät"),
  ].join("");
}

/** Ein zweiter Aufbau derselben Übung, falls die Datenbank einen kennt. Leer, wenn nicht. */
export function alternativeHtml(u) {
  if (!u.alternative) return "";
  const schritte = u.alternative.steps.map((s) => `<li>${esc(s)}</li>`).join("");
  return `<h3 class="ue-abschnitt">${esc(u.alternative.titel)}</h3>
    <div class="ue-alt-bild"><img src="${esc(alternativPfad(u))}" alt="${esc(u.name)}: zweiter Aufbau" width="960" height="720" loading="lazy" decoding="async"></div>
    <ol class="ue-schritte">${schritte}</ol>`;
}

/** Der feste Knopf am unteren Rand: öffnet das Erklärvideo auf YouTube. */
export function videoHtml(u) {
  if (u.video.quelle === "suche") {
    return `<a class="ue-cta-knopf" href="${esc(videoLink(u))}" target="_blank" rel="noopener noreferrer">
    <span class="ue-play" aria-hidden="true"></span><span>Erklärvideos suchen</span></a>
    <p class="ue-cta-fuss">öffnet die Suche auf YouTube</p>`;
  }
  const dauer = u.video.dauer ? ` · ${esc(u.video.dauer)} Min.` : "";
  return `<a class="ue-cta-knopf" href="${esc(videoLink(u))}" target="_blank" rel="noopener noreferrer">
    <span class="ue-play" aria-hidden="true"></span><span>Erklärvideo ansehen</span></a>
    <p class="ue-cta-fuss">${esc(u.video.kanal)}${dauer} · öffnet ${u.video.quelle === "drive" ? "Google Drive" : "YouTube"}</p>`;
}

const $ = (id) => document.getElementById(id);

/**
 * Hängt die Ansicht ein. Wird einmal beim Start gerufen.
 */
export function uebungenStarten({ log = () => [], heute = () => new Date().toISOString().slice(0, 10), eigeneQuelle = () => null, infoHolen = async () => null } = {}) {
  const zustand = { text: "", gruppe: "alle", geraet: "alle" };

  $("ueGruppen").innerHTML = GRUPPEN.map((g) => `<button type="button" class="ue-tab${g.id === "alle" ? " on" : ""}" data-gruppe="${g.id}" role="tab" aria-selected="${g.id === "alle"}">${g.name}</button>`).join("");

  // Das Gerät als zweite Zeile, kleiner als die Muskelgruppe. Wer im Studio
  // an der Maschine steht oder zu Hause nur Kurzhanteln hat, sucht genau so.
  const GERAETE_WAHL = [["alle", "Alle Geräte"], ["machine", "Maschine"], ["cable", "Kabel"], ["smith_machine", "Multipresse"], ["dumbbell", "Kurzhantel"], ["barbell", "Langhantel"], ["bodyweight", "Körpergewicht"]];
  $("ueGeraete").innerHTML = GERAETE_WAHL.map(([id, name]) => `<button type="button" class="ue-tab${id === "alle" ? " on" : ""}" data-geraet="${id}" role="tab" aria-selected="${id === "alle"}">${name}</button>`).join("");
  $("ueGeraete").addEventListener("click", (event) => {
    const knopf = event.target.closest("[data-geraet]");
    if (!knopf) return;
    zustand.geraet = knopf.dataset.geraet;
    for (const k of $("ueGeraete").children) {
      k.classList.toggle("on", k === knopf);
      k.setAttribute("aria-selected", String(k === knopf));
    }
    knopf.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    zeichnen();
  });

  const zeichnen = () => {
    const treffer = uebungenFiltern(zustand);
    $("ueListe").innerHTML = listeHtml(treffer);
    $("ueZaehler").textContent = treffer.length === UEBUNGEN.length ? `${UEBUNGEN.length} Übungen` : `${treffer.length} von ${UEBUNGEN.length}`;
  };

  $("ueSuche").addEventListener("input", () => { zustand.text = $("ueSuche").value; zeichnen(); });
  $("ueGruppen").addEventListener("click", (event) => {
    const knopf = event.target.closest("[data-gruppe]");
    if (!knopf) return;
    zustand.gruppe = knopf.dataset.gruppe;
    for (const k of $("ueGruppen").children) {
      k.classList.toggle("on", k === knopf);
      k.setAttribute("aria-selected", String(k === knopf));
    }
    knopf.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    zeichnen();
  });

  const schliessen = () => {
    $("ueDetail").hidden = true;
    $("ueFoto").removeAttribute("src");
  };
  $("ueDetailZu").addEventListener("click", schliessen);

  // Übung oder Fortschritt. Der Fortschritt wird beim Umschalten neu
  // gerechnet, denn zwischen zwei Blicken kann ein Training liegen.
  let offen = null;
  const reiter = (name) => {
    const fort = name === "fortschritt";
    $("ueInfo").hidden = fort;
    $("ueFortschritt").hidden = !fort;
    $("ueVideo").hidden = fort;
    for (const [id, an] of [["ueReiterInfo", !fort], ["ueReiterFortschritt", fort]]) {
      $(id).classList.toggle("on", an);
      $(id).setAttribute("aria-selected", String(an));
    }
    if (fort && offen) $("ueFortschritt").innerHTML = fortschrittHtml(log(), offen.id, heute());
  };
  $("ueReiterInfo").addEventListener("click", () => reiter("info"));
  $("ueReiterFortschritt").addEventListener("click", () => reiter("fortschritt"));

  const zeigeDetail = (u, ansicht = "info") => {
    offen = u;
    reiter(ansicht);
    // Eine eigene Übung hat kein Foto. Ein leerer Rahmen sähe aus wie ein
    // kaputtes Bild.
    $("ueFoto").hidden = Boolean(u.eigen || u.ohneFoto);
    if (!u.eigen && !u.ohneFoto) $("ueFoto").src = fotoPfad(u);
    $("ueFoto").alt = `${u.name}: so sieht die Ausführung aus`;
    $("ueGruppe").textContent = gruppenName(u);
    $("ueTitel").textContent = u.name;
    $("ueEnglisch").textContent = u.nameEn;
    $("ueHaupt").innerHTML = hauptmuskelnText(u);
    const neben = nebenmuskelnText(u);
    $("ueNebenZeile").hidden = !neben;
    $("ueNeben").innerHTML = neben;
    $("ueMeta").innerHTML = metaHtml(u);
    $("ueSchritte").innerHTML = u.eigen && !u.steps.length
      ? '<li class="ue-achtung">daevo schreibt die Anleitung für diese Übung, einen Moment.</li>'
      : schritteHtml(u);
    $("ueMeta").hidden = Boolean(u.eigen && !u.repRange);
    $("ueAlternative").innerHTML = alternativeHtml(u);
    $("ueVideo").innerHTML = videoHtml(u);
    $("ueDetail").hidden = false;
    $("ueDetail").querySelector(".scroll")?.scrollTo({ top: 0 });
  };

  $("ueListe").addEventListener("click", (event) => {
    const knopf = event.target.closest("[data-uebung]");
    const u = knopf && uebungNach(knopf.dataset.uebung);
    if (u) zeigeDetail(u);
  });

  /**
   * Mein Plan, Anpassen oder Übungen. Mein Plan und Anpassen teilen sich
   * einen Bereich, `plAnsicht` und `plKonfig` darin. Die Fragen stehen nicht
   * mehr über dem Plan: wer Training öffnet, will trainieren und nicht jedes
   * Mal Tage und Minuten einstellen.
   */
  const MODI = { plaene: "ueModusPlaene", anpassen: "ueModusAnpassen", uebungen: "ueModusUebungen" };
  const modus = (name) => {
    if (!MODI[name]) name = "uebungen";
    const plaene = name !== "uebungen";
    $("ueBereichUebungen").hidden = plaene;
    $("ueBereichPlaene").hidden = !plaene;
    $("plAnsicht").hidden = name !== "plaene";
    $("plKonfig").hidden = name !== "anpassen";
    for (const [n, id] of Object.entries(MODI)) {
      $(id).classList.toggle("on", n === name);
      $(id).setAttribute("aria-selected", String(n === name));
    }
    document.dispatchEvent(new CustomEvent("daevo-planmodus", { detail: name }));
  };
  for (const id of Object.values(MODI)) {
    $(id).addEventListener("click", () => { modus($(id).dataset.modus); $(id).closest(".scroll")?.scrollTo({ top: 0 }); });
  }

  zeichnen();
  const oeffne = (id, ansicht) => {
    const u = uebungNach(id);
    if (u) return zeigeDetail(u, ansicht);
    const eigen = eigeneQuelle(id);
    if (!eigen) return;
    const e = eigeneUebung(id, eigen.name, eigen.info);
    zeigeDetail(e, ansicht);
    if (e.steps.length) return;
    // Die Anleitung kommt einmal aus dem Modell und wird gemerkt. Ist die
    // Seite inzwischen eine andere, wird nichts überschrieben.
    infoHolen(id, eigen.name).then((info) => {
      if (offen?.id !== id) return;
      if (info) zeigeDetail(eigeneUebung(id, eigen.name, info), ansicht);
      else $("ueSchritte").innerHTML = '<li class="ue-achtung">Eine Anleitung braucht die KI. Das Erklärvideo unten zeigt die Ausführung.</li>';
    }).catch(() => {});
  };
  return { schliessen, modus, oeffne };
}
