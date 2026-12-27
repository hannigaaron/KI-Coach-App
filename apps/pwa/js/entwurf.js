/**
 * Essen ist erst ein Vorschlag und steht erst nach einem Ja im Tag.
 *
 * Der Anlass: im Betrieb stand ein Clear Whey zweimal im Tag, eine Mahlzeit
 * erschien erst beim zweiten Sagen und dann doppelt, und ein ganzer Tag lag
 * unter Abendessen. Eintragen ohne Rückfrage macht aus jedem Missverständnis
 * eine falsche Zahl. Jetzt legt jeder Weg über Sprache, Text, Foto und
 * Produktsuche einen Entwurf an. Die Karte zeigt Posten, Summe und die
 * vermutete Mahlzeit, und nur ein Tipp oder ein Ja trägt ein.
 *
 * Die Entwürfe liegen in `settings.entwuerfe`, das Gespräch trägt nur ihre
 * Kennungen. So steht ein offener Entwurf nach einem Neustart noch da.
 *
 * Kein `document`, kein `window`: läuft auch in den Tests.
 */
import {
  MAHLZEIT_ARTEN, artVermuten, artVon, foldUmlauts, istMahlzeitArt, ohneDoppelte, schluessel as postenSchluessel, zeitZurArt,
} from "@daevo/core";
import { essensTag, nowTime, newId, store, todayIso } from "./storage.js";

export const ART_WORT = { fruehstueck: "Frühstück", mittagessen: "Mittagessen", abendessen: "Abendessen", snack: "Snack" };
const HOECHSTENS = 30;

const alle = () => store.getSettings().entwuerfe || [];
const schreiben = (liste) => store.setSettings({ ...store.getSettings(), entwuerfe: liste.slice(-HOECHSTENS) });
export const entwurfNach = (id) => alle().find((e) => e.id === id) ?? null;
export function entwurfAendern(id, patch) {
  schreiben(alle().map((e) => (e.id === id ? { ...e, ...patch } : e)));
  return entwurfNach(id);
}

const summeVon = (posten, feld) => Math.round(posten.reduce((s, e) => s + (Number(e[feld]) || 0), 0));

/**
 * Was im Tag schon steht, mit der Zeit, zu der es eingetragen wurde. Ein
 * Frühstück, das abends nachgetragen wird, steht um 08:00. Für "gerade eben
 * schon gesagt" zählt aber der Abend.
 */
function bestehende(tag, jetzt) {
  return (store.getDay(tag).meals || []).flatMap((m) => {
    // Von selbst Eingetragenes steht immer zur Wahl: wer es zusätzlich sagt, meint dasselbe.
    const frisch = m.taeglich || Number(m.erfasst) > 0 && Date.now() - m.erfasst < 2 * 3600000;
    return (m.entries || []).map((eintrag) => ({ eintrag, at: frisch ? jetzt : m.at || jetzt }));
  });
}

/**
 * Sammelt die Entwürfe einer Nachricht. Mehrere Werkzeugaufrufe für dieselbe
 * Mahlzeit ergeben eine Karte, und derselbe Posten kommt je Nachricht nur
 * einmal hinein, egal über welchen Weg.
 */
export function entwurfSammler(nachricht = "") {
  const ids = [];
  return {
    nachricht,
    ids,
    beruehrt(id) { if (!ids.includes(id)) ids.push(id); },
    vorlegen({ tag, at, satz = "", text = "", source, entries, hinweis = "", absicht = false, extra = {} }) {
      const meine = ids.map(entwurfNach).filter(Boolean);
      const gesehen = new Set(meine.flatMap((e) => [...e.entries, ...e.doppelt]).map(postenSchluessel));
      const frisch = entries.filter((e) => !gesehen.has(postenSchluessel(e)));
      const { behalten, verworfen } = absicht ? { behalten: frisch, verworfen: [] } : ohneDoppelte(bestehende(tag, at), frisch, at);
      const art = artVermuten({ satz: satz || nachricht, at, kcal: summeVon(behalten, "kcal"), vorhanden: store.getDay(tag).meals });
      const da = meine.find((e) => e.stand === "offen" && e.tag === tag && e.art === art);
      if (!frisch.length) return da ?? meine[0] ?? null;
      if (da) {
        return entwurfAendern(da.id, {
          entries: [...da.entries, ...behalten], doppelt: [...da.doppelt, ...verworfen],
          hinweis: [da.hinweis, hinweis].filter(Boolean).join(" "),
        });
      }
      const neu = {
        id: newId(), tag, at, art, text: text || satz || nachricht, source, entries: behalten, doppelt: verworfen,
        hinweis, stand: "offen", erstellt: Date.now(), ...extra,
      };
      // Sagt er dasselbe noch einmal, weil der erste Vorschlag noch offen ist,
      // löst der neue ihn ab. Sonst liessen sich beide bestätigen.
      const keys = new Set([...behalten, ...verworfen].map(postenSchluessel));
      schreiben([...alle().map((e) => (e.stand === "offen" && !ids.includes(e.id) && e.tag === tag
        && e.entries.some((x) => keys.has(postenSchluessel(x))) ? { ...e, stand: "ersetzt" } : e)), neu]);
      ids.push(neu.id);
      return neu;
    },
  };
}

/** Trägt den Entwurf ein, genau einmal. Ein zweiter Tipp gibt dieselbe Mahlzeit zurück. */
export function entwurfEintragen(id) {
  const e = entwurfNach(id);
  if (!e || !e.entries.length) return null;
  if (e.stand === "eingetragen") return { tag: e.tag, id: e.mahlzeitId, schon: true };
  if (e.stand !== "offen") return null;
  const mahlzeitId = newId();
  const at = zeitZurArt(e.art, e.at, e.tag === todayIso() ? nowTime() : undefined);
  // Erst der Stand, dann der Eintrag: scheitert das Speichern, steht lieber nichts da als zweimal dasselbe.
  entwurfAendern(id, { stand: "eingetragen", mahlzeitId });
  store.addMeal(e.tag, {
    id: mahlzeitId, text: e.text, at, art: e.art, source: e.source, entries: e.entries, feeling: null, erfasst: Date.now(),
    ...(e.sicherheit ? { sicherheit: e.sicherheit } : {}), ...(e.annahme ? { annahme: e.annahme } : {}),
    ...(e.korrigiert ? { korrigiert: true } : {}),
  });
  const daten = store.getDay(e.tag);
  daten.meals.sort((a, b) => String(a.at).localeCompare(String(b.at)));
  store.setDay(e.tag, daten);
  return { tag: e.tag, id: mahlzeitId };
}

export const entwurfVerwerfen = (id) => (entwurfNach(id)?.stand === "offen" ? entwurfAendern(id, { stand: "verworfen" }) : null);
export const entwurfArt = (id, art) => (istMahlzeitArt(art) && entwurfNach(id)?.stand === "offen" ? entwurfAendern(id, { art }) : null);

/** Neue Posten aus dem Editor. Ohne Posten ist der Entwurf verworfen. */
export function entwurfPosten(id, entries) {
  if (entwurfNach(id)?.stand !== "offen") return null;
  return entries.length ? entwurfAendern(id, { entries, korrigiert: true }) : entwurfVerwerfen(id);
}

/** Was als schon eingetragen erkannt war, kommt auf Wunsch doch dazu. */
export function entwurfTrotzdem(id) {
  const e = entwurfNach(id);
  return e?.stand === "offen" ? entwurfAendern(id, { entries: [...e.entries, ...e.doppelt], doppelt: [] }) : null;
}

/** Offene Entwürfe von heute und gestern, für die Seite Ernährung nach einem Neustart. */
export function offeneEntwuerfe() {
  return alle().filter((e) => e.stand === "offen" && Date.now() - e.erstellt < 24 * 3600000);
}

/** Die offenen Entwürfe unter der letzten Antwort im Gespräch. Nur auf sie bezieht sich ein "ja". */
export function entwuerfeImGespraech(chat = store.getChat()) {
  const letzte = chat.at(-1);
  return letzte?.role === "assistant" ? (letzte.entwuerfe || []).map(entwurfNach).filter((e) => e?.stand === "offen") : [];
}

const JA = /^(ja|jo|joa|jap|jep|yes|genau|richtig|passt|stimmt|ok|okay|perfekt|super|gerne|eintragen|speichern|wirklich|doch|nochmal)( (so|wirklich|nochmal|doch|das|es|bitte|genau|passt|stimmt|danke|gerne|eintragen|speichern|perfekt|so eintragen|trag es ein|trag das ein|trag es so ein|trag das so ein|mach das|passt so|stimmt so))*$|^(bitte )?trag (es|das|alles)?( so)?( bitte)? ?ein$|^(so|alles) eintragen$/;
const NEIN = /^(nein|ne|nee|noe|doch nicht|verwerfen|abbrechen|vergiss es|lass es|lass|weg damit|nicht eintragen)( (danke|nicht|bitte|nicht eintragen|lass es|verwerfen|vergiss es|doch nicht))*$/;
const ART = /^(?:nein )?(?:das )?(?:war|ist|als|zum|es war|das war|das ist)? ?(?:mein|der|das|ein)? ?(fruehstueck|mittag|mittagessen|abendessen|abendbrot|snack|zwischenmahlzeit)$/;

/** Liest eine kurze Antwort auf "Soll ich das so eintragen?". Alles andere ist null und geht an den Coach. */
export function antwortLesen(text) {
  const t = foldUmlauts(String(text ?? "").toLowerCase()).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  if (JA.test(t)) return { was: "ja" };
  if (NEIN.test(t)) return { was: "nein" };
  const m = ART.exec(t);
  if (m) return { was: "art", art: { fruehstueck: "fruehstueck", mittag: "mittagessen", mittagessen: "mittagessen", abendessen: "abendessen", abendbrot: "abendessen" }[m[1]] ?? "snack" };
  return null;
}

const postenText = (e) => [String(e.quantity ?? "").trim(), e.name].filter(Boolean).join(" ");

/** Ein Entwurf als Satz, für Vorlesen, Uhr und den Verlauf des Modells. */
export function entwurfSatz(e) {
  return `${ART_WORT[e.art]}: ${e.entries.map(postenText).join(", ")}, zusammen ${summeVon(e.entries, "kcal")} kcal und ${summeVon(e.entries, "proteinG")} g Protein.`;
}

/** Was das Modell im Verlauf über die Karte wissen muss, sonst hält es einen Vorschlag für eingetragen. */
export function entwuerfeFuersModell(ids = []) {
  const wort = { offen: "vorgeschlagen, NICHT eingetragen, Antwort steht aus", eingetragen: "vom Nutzer bestätigt und eingetragen", verworfen: "verworfen, nicht eingetragen", ersetzt: "ersetzt, nicht eingetragen" };
  // Die Schreibweise "200 g Reis (260 kcal)" liest auch der Regelweg: "nee, 150 g"
  // findet daran, was gemeint ist.
  return ids.map(entwurfNach).filter(Boolean).map((roh) => {
    const m = roh.stand === "eingetragen" ? (store.getDay(roh.tag).meals || []).find((x) => x.id === roh.mahlzeitId) : null;
    if (roh.stand === "eingetragen" && !m) return "[Karte, inzwischen wieder gelöscht]";
    const e = m ? { ...roh, entries: m.entries || [], art: artVon(m) ?? roh.art } : roh;
    const posten = [...e.entries, ...(e.entries.length ? [] : e.doppelt)];
    return `[Karte ${ART_WORT[e.art]}, ${wort[e.stand]}: ${posten.map((x) => `${postenText(x)} (${Math.round(Number(x.kcal) || 0)} kcal)`).join(", ")}]`;
  }).join("\n");
}

const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function tagWort(tag) {
  const heute = essensTag();
  if (tag === heute) return "";
  const n = Math.round((Date.parse(`${heute}T12:00:00`) - Date.parse(`${tag}T12:00:00`)) / 86400000);
  return n === 1 ? "gestern" : n === 2 ? "vorgestern" : tag;
}

/** Die Karte. Offen mit Auswahl und Knöpfen, danach ruhig mit dem Stand. */
export function entwurfKarteHtml(id) {
  let e = entwurfNach(id);
  if (!e || e.stand === "ersetzt") return "";
  // Nach dem Eintragen gilt der Tag: wer dort eine Menge ändert, sieht hier dieselbe Zahl.
  const m = e.stand === "eingetragen" ? (store.getDay(e.tag).meals || []).find((x) => x.id === e.mahlzeitId) : null;
  if (e.stand === "eingetragen" && !m) return `<div class="ew ew-zu"><b class="ew-stand">Wieder gelöscht</b></div>`;
  if (m) e = { ...e, entries: m.entries || [], art: artVon(m) ?? e.art };
  const offen = e.stand === "offen";
  const wann = tagWort(e.tag);
  const kopf = offen
    ? `<p class="ew-frage" id="ew-f-${esc(e.id)}">Welche Mahlzeit war das${wann ? `, ${wann}` : ""}?</p>`
      + `<div class="ew-arten" role="group" aria-labelledby="ew-f-${esc(e.id)}">${MAHLZEIT_ARTEN.map((a) => `<button type="button" class="ew-art${a === e.art ? " an" : ""}" data-ew-art="${a}" aria-pressed="${a === e.art}">${ART_WORT[a]}</button>`).join("")}</div>`
    : `<b class="ew-stand">${e.stand === "eingetragen" ? `Eingetragen, ${ART_WORT[e.art]}${wann ? ` ${wann}` : ""}` : "Nicht eingetragen"}</b>`;
  const liste = e.entries.length
    ? `<ul class="ew-posten">${e.entries.map((x) => `<li><span><b>${esc(x.name)}</b><small>${esc(x.quantity ?? "")}</small></span><span class="ew-zahl">${Math.round(Number(x.kcal) || 0)} kcal</span></li>`).join("")}</ul>`
      + `<p class="ew-summe"><b>${summeVon(e.entries, "kcal")} kcal</b><span>${[["proteinG", "Protein"], ["carbsG", "Kohlenhydrate"], ["fatG", "Fett"]].map(([f, w]) => `${summeVon(e.entries, f)}\u00a0g\u00a0${w}`).join(", ")}</span></p>`
    : "";
  const doppelt = offen && e.doppelt?.length
    ? `<p class="ew-doppelt"><span>Steht schon im Tag: ${esc(e.doppelt.map(postenText).join(", "))}</span>${e.entries.length ? `<button type="button" class="text-knopf" data-ew="trotzdem">Nochmal dazu</button>` : ""}</p>` : "";
  const hinweis = offen && e.hinweis ? `<p class="ew-hinweis">${esc(e.hinweis)}</p>` : "";
  const knoepfe = offen
    ? `${e.entries.length ? `<p class="ew-frage">Soll ich das so eintragen?</p>` : ""}<div class="ew-knoepfe">${e.entries.length ? `<button type="button" class="primary" data-ew="eintragen">Eintragen</button><button type="button" class="ghost" data-ew="aendern">Ändern</button><button type="button" class="text-knopf" data-ew="verwerfen">Verwerfen</button>`
      : `<button type="button" class="primary" data-ew="trotzdem">Ja, nochmal</button><button type="button" class="ghost" data-ew="verwerfen">Nein</button>`}</div>`
    : e.stand === "eingetragen" ? `<div class="ew-knoepfe"><button type="button" class="text-knopf" data-ew="oeffnen">Ändern</button></div>` : "";
  return `<div class="ew${offen ? "" : " ew-zu"}" data-entwurf="${esc(e.id)}">${kopf}${liste}${hinweis}${doppelt}${knoepfe}</div>`;
}
