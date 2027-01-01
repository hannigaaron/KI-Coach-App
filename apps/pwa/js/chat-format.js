/**
 * Aufzählungen im Chat als Tabelle.
 *
 * Eine Antwort mit acht Zeilen, die alle mit einem Strich beginnen, liest sich
 * als Textwand: die Punkte sind da, aber nichts trennt sie. Der Nutzer hat das
 * am Trainingsplan gesehen und will jede Aufzählung als Übersicht, wie er sie
 * von Claude kennt.
 *
 * Erkannt werden drei Formen, und jede kommt so auch aus Regelweg und Modell:
 * - Zeilen mit Strich oder Nummer vorn. Steht in den meisten "Name: Detail",
 *   wird daraus eine Tabelle mit zwei Spalten, sonst eine Liste mit Linien.
 * - Übungszeilen "Name: 3 x 6-10, 2 in Reserve" werden eine Tabelle mit
 *   Übung, Sätze, Wiederholungen und RIR. Ein Zusatz wie die Steigerung steht
 *   klein unter dem Namen.
 * - Tabellen mit senkrechten Strichen, erste Zeile die Spaltennamen.
 *
 * Alles andere bleibt Absatz. Kein Markdown sonst: ein Sternchen bleibt ein
 * Sternchen. Ohne `document`, damit es ohne Browser testbar bleibt.
 */

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// Das Modell schreibt Hervorhebungen manchmal als **so**. Roh dastehende
// Sternchen sehen aus wie ein Fehler der App, also wird daraus Fettdruck,
// und was übrig bleibt, fällt weg.
// Zahl und Einheit bleiben in einer Zeile, "48" oben und "g Protein" unten liest niemand flüssig.
const fett = (s) => esc(s).replace(/(\d) (g|kg|ml|l|kcal|Uhr|Min|Minuten|%)(?![\p{L}\d])/gu, "$1\u00a0$2").replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*\*/g, "");

const LISTE = /^\s*(?:[-•–*]|\d{1,2}[.)])\s+(.*)$/;
const TABELLE = /^\s*\|.*\|\s*$/;
const TRENNER = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
const UEBUNG = /^(\d+)\s*x\s*([\d–-]+(?:\s*(?:s|sek|min))?),\s*(\d+)\s*in Reserve(?:\.\s*(.*))?$/i;

/** Teilt "Name: Detail" am ersten Doppelpunkt, nicht an einer Uhrzeit. */
function paar(zeile) {
  const m = /^(.{1,60}?):\s+(.+)$/.exec(zeile);
  if (!m || /\d$/.test(m[1])) return null;
  return { name: m[1].trim(), wert: m[2].trim() };
}

function tabelleAusPipes(zeilen) {
  const zellen = (z) => z.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
  const reihen = zeilen.filter((z) => !TRENNER.test(z)).map(zellen);
  const [kopf, ...rest] = reihen;
  if (!kopf) return "";
  return `<table class="ct"><thead><tr>${kopf.map((k) => `<th>${fett(k)}</th>`).join("")}</tr></thead>` +
    `<tbody>${rest.map((r) => `<tr>${kopf.map((_, i) => `<td>${fett(r[i] ?? "")}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

function listeHtml(punkte) {
  const paare = punkte.map(paar);
  const uebungen = paare.map((p) => (p ? UEBUNG.exec(p.wert) : null));
  if (punkte.length >= 2 && uebungen.filter(Boolean).length >= Math.ceil(punkte.length * 0.6)) {
    const zeilen = punkte.map((roh, i) => {
      const p = paare[i];
      const u = uebungen[i];
      if (!p || !u) return `<tr><td colspan="4">${fett(roh)}</td></tr>`;
      const zusatz = u[4] ? `<span class="ct-zusatz">${esc(u[4])}</span>` : "";
      return `<tr><td class="ct-name">${esc(p.name)}${zusatz}</td><td class="ct-zahl">${esc(u[1])}</td>` +
        `<td class="ct-zahl">${esc(u[2])}</td><td class="ct-zahl">${esc(u[3])}</td></tr>`;
    });
    return `<table class="ct ct-training"><thead><tr><th>Übung</th><th>Sätze</th><th>Wdh</th><th>RIR</th></tr></thead>` +
      `<tbody>${zeilen.join("")}</tbody></table>`;
  }
  if (punkte.length >= 2 && paare.filter(Boolean).length >= Math.ceil(punkte.length * 0.6)) {
    return `<table class="ct ct-paare"><tbody>${punkte.map((roh, i) => {
      const p = paare[i];
      return p
        ? `<tr><th scope="row">${fett(p.name)}</th><td>${fett(p.wert)}</td></tr>`
        : `<tr><td colspan="2">${fett(roh)}</td></tr>`;
    }).join("")}</tbody></table>`;
  }
  return `<ul class="cl">${punkte.map((p) => `<li>${fett(p)}</li>`).join("")}</ul>`;
}

// Entscheidungen als Knöpfe. Das Modell hängt am Ende [[Ja|Nein]] oder
// [[Option A|Option B]] an, und für den Regelweg und alles, was ohne Marke
// kommt, erkennt `optionenAus` eine Ja Nein Frage am Satzende. Der Marke
// wird für Anzeige und Vorlesen entfernt, auch eine noch unfertige während
// des Strömens.
const MARKE = /\s*\[\[([^\]]*)\]\]\s*$/;
const MARKE_OFFEN = /\s*\[\[[^\]]*$/;
// Eine geschlossene Frage beginnt im Deutschen mit dem Verb, eine offene mit
// einem Fragewort. Daran hängt, ob Ja und Nein als Antwort taugen. "Ab wann"
// und "Um wie viel Uhr" tragen das Fragewort an zweiter oder dritter Stelle.
const FRAGEWORT = /^(wie|was|wann|wo|wohin|woher|warum|wieso|weshalb|welche[rnms]?|wer|wen|wem|wessen|womit|wofür|wofuer|woran|worauf|wovon|wozu|wieviel|wieviele|wieweit|inwiefern)$/i;

function istOffeneFrage(frage) {
  const woerter = frage.toLowerCase().replace(/[?,.!]/g, " ").split(/\s+/).filter(Boolean).slice(0, 3);
  return woerter.some((w) => FRAGEWORT.test(w));
}

export function ohneMarke(text) {
  return String(text ?? "").replace(MARKE, "").replace(MARKE_OFFEN, "");
}

/** Gibt Text ohne Marke und die Knöpfe zurück, höchstens vier, je höchstens 40 Zeichen. */
export function optionenAus(text) {
  const roh = String(text ?? "");
  const m = MARKE.exec(roh);
  if (m) {
    const optionen = m[1].split("|").map((o) => o.trim()).filter((o) => o && o.length <= 40).slice(0, 4)
      .map((o) => ({ label: o, text: o }));
    return { text: ohneMarke(roh), optionen: optionen.length >= 2 ? optionen : [] };
  }
  const sauber = ohneMarke(roh).trim();
  if (!sauber.endsWith("?")) return { text: sauber, optionen: [] };
  // Der letzte Satz ist die Frage, auf die gewartet wird. Davor gestellte
  // Fragen im selben Absatz bekommen keine eigenen Knöpfe.
  const absaetze = sauber.split(/\n+/);
  const letzter = absaetze[absaetze.length - 1];
  const saetze = letzter.split(/(?<=[.!?])\s+/);
  const frage = saetze[saetze.length - 1].trim();
  if (frage.length > 220) return { text: sauber, optionen: [] };
  // Eine Wahl zwischen zwei Dingen ("A oder B?") lässt sich aus dem Satz nicht
  // sauber in Knopftexte schneiden. Dafür setzt das Modell die Marke.
  if (/\boder\b/i.test(frage)) return { text: sauber, optionen: [] };
  if (istOffeneFrage(frage)) return { text: sauber, optionen: [] };
  return { text: sauber, optionen: [{ label: "Ja", text: "Ja" }, { label: "Nein", text: "Nein" }] };
}

// Eine Quelle mitten im Satz liest niemand mit, sie stört nur. Der Nutzer will
// sie, wenn überhaupt, ganz klein am Ende. Das Modell soll sie dort hinschreiben,
// und wo es "(Craven et al., 2022)" doch in den Satz setzt, rückt die App sie um.
// Erkannt wird nur, was sicher ein Beleg ist: "und andere" oder "et al." mit
// Jahr. "(Dezember 2026)" und "Anna und Ben 2024" bleiben stehen.
const BELEG = "\\p{Lu}[\\p{L}-]+(?:,? et al\\.?|,? (?:und|&) (?:andere|anderen|Kollegen))?,? ?(?:19|20)\\d{2}";
const SICHER = "\\p{Lu}[\\p{L}-]+,? (?:et al\\.?|(?:und|&) (?:andere|anderen|Kollegen)),? ?(?:19|20)\\d{2}";
const IN_KLAMMERN = new RegExp(`\\s*\\((?=[^()]*${SICHER})(${BELEG}(?:\\s*[;,]\\s*${BELEG})*)\\)`, "gu");
const NACH_KOMMA = new RegExp(`,\\s+(${SICHER})(?=[.!?]?(?:\\s|$))`, "gu");
const QUELLZEILE = /^\s*(?:\*\*)?Quellen?(?:\*\*)?:(?:\*\*)?\s*(.+?)\s*$/;

/** Trennt den Text von seinen Quellen: `{ text, quellen }`. */
export function quellenTrennen(text) {
  const quellen = [];
  const merken = (q) => { for (const teil of q.split(/\s*;\s*/)) if (teil && !quellen.includes(teil)) quellen.push(teil); };
  const zeilen = [];
  for (const z of String(text ?? "").split("\n")) {
    const m = QUELLZEILE.exec(z);
    if (m) { merken(m[1]); continue; }
    zeilen.push(z.replace(IN_KLAMMERN, (_, q) => { merken(q.replace(/(\d{4}),\s*/g, "$1; ")); return ""; })
      .replace(NACH_KOMMA, (_, q) => { merken(q); return ""; }));
  }
  return { text: zeilen.join("\n").trimEnd(), quellen };
}

/** Text einer Antwort als HTML, mit Aufzählungen als Tabelle, Quellen klein am Ende. */
export function chatHtml(text) {
  const { text: ohneQuellen, quellen } = quellenTrennen(ohneMarke(text));
  const zeilen = ohneQuellen.split("\n");
  const teile = [];
  let absatz = [];
  const absatzFertig = () => {
    if (absatz.length) teile.push(`<p class="cp">${fett(absatz.join("\n"))}</p>`);
    absatz = [];
  };
  for (let i = 0; i < zeilen.length; ) {
    if (TABELLE.test(zeilen[i])) {
      absatzFertig();
      const block = [];
      while (i < zeilen.length && (TABELLE.test(zeilen[i]) || TRENNER.test(zeilen[i]))) block.push(zeilen[i++]);
      teile.push(tabelleAusPipes(block));
      continue;
    }
    if (LISTE.test(zeilen[i])) {
      const punkte = [];
      while (i < zeilen.length && LISTE.test(zeilen[i])) punkte.push(LISTE.exec(zeilen[i++])[1].trim());
      // Ein einzelner Strich ist kein Aufzählung, sondern ein Satz.
      if (punkte.length < 2) { absatz.push(`- ${punkte[0]}`); continue; }
      absatzFertig();
      teile.push(listeHtml(punkte));
      continue;
    }
    if (!zeilen[i].trim()) absatzFertig();
    else absatz.push(zeilen[i]);
    i++;
  }
  absatzFertig();
  if (quellen.length) teile.push(`<p class="cq">${quellen.length === 1 ? "Quelle" : "Quellen"}: ${esc(quellen.join("; "))}</p>`);
  return teile.join("");
}

/** Für die Sprachausgabe: Tabellenzeilen als Sätze, ohne Striche. */
export function chatSprechbar(text) {
  return quellenTrennen(ohneMarke(text)).text.split("\n")
    .filter((z) => !TRENNER.test(z))
    .map((z) => z.replace(/\*\*/g, ""))
    .map((z) => (TABELLE.test(z) ? z.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()).filter(Boolean).join(", ") + "." : z))
    .join("\n");
}

/**
 * Die Karte für eine eingetragene Mahlzeit: Posten, Summe, was noch offen ist.
 *
 * Der Satz "Eingetragen: 200 g Hähnchenbrust (240 kcal), 250 g Reis (325 kcal)"
 * ist richtig und trotzdem kaum zu prüfen: der falsche Posten steht mitten in
 * der Zeile. Untereinander sieht man ihn sofort. Die Zahlen kommen aus dem
 * gespeicherten Eintrag, nie aus dem Text der Antwort.
 */
export function essenskarteHtml(karte) {
  if (!karte?.posten?.length) return "";
  return `<div class="ek"><b class="ek-titel">Eingetragen${karte.wann ? ` ${esc(karte.wann)}` : ""}.</b>` +
    `<ul>${karte.posten.map((p) => `<li>${esc([p.menge, p.name].filter(Boolean).join(" "))}, <span>${esc(p.kcal)} kcal</span></li>`).join("")}</ul>` +
    `<div class="ek-summe"><b>${esc(karte.kcal)} kcal und ${esc(karte.protein)} g Protein</b>${karte.rest ? `<span>${esc(karte.rest)}</span>` : ""}</div></div>`;
}

/** Der Text ohne die Sätze, die schon in der Karte stehen. Alles andere bleibt, auch jede Rückfrage. */
export function textOhneKarte(text, karte) {
  let t = String(text ?? "")
    .replace(/Eingetragen: [\s\S]*?Diese Mahlzeit zusammen -?\d+ kcal und \d+ g Protein\./g, "")
    .replace(/Für (?:heute|gestern|vorgestern), \d{2}:\d{2} Uhr(?: \([^)]*\))?\./g, "");
  if (karte?.rest) t = t.replace(karte.rest, "");
  return t.replace(/[ \t]{2,}/g, " ").replace(/^[ \t]+/gm, "").replace(/\n{3,}/g, "\n\n").trim();
}

/**
 * Unter der Antwort steht der sortierte Tag als Karte. Dieselben Aufgaben noch
 * einmal als Liste darüber sind doppelt, also fällt die Liste des Regelwegs weg.
 * Was das Modell selbst schreibt, bleibt.
 */
export function ohneTagesliste(text) {
  return String(text ?? "").split("\n")
    .filter((z, i, alle) => {
      if (/^(Dein Tag, wichtigstes zuerst:|Heute noch, in dieser Reihenfolge:|Das kann bis morgen warten:|Kann (bis morgen )?warten: )/.test(z)) return false;
      if (!/^- /.test(z)) return true;
      let k = i; while (k > 0 && /^- /.test(alle[k])) k--;
      return !/^(Dein Tag, wichtigstes zuerst:|Heute noch, in dieser Reihenfolge:|Das kann bis morgen warten:)/.test(alle[k]);
    }).join("\n").trim();
}
