/**
 * "Ich hab das Mittagessen wie geplant gegessen."
 *
 * Der Anlass: im Briefing stand das selbst gewählte Mittagessen mit 400 g
 * Putenhackfleisch, 200 g Süßkartoffel und einer halben Zucchini, und der Chat
 * fragte, wie viel davon gegessen wurde. Was geplant ist, hat Mengen und
 * Kalorien. Hier kommen sie in den Eintrag, ohne Schätzung und ohne Modell.
 *
 * Ohne Speicher und ohne Browser: die geplanten Mahlzeiten kommen herein.
 */
import { artAusSatz, foldUmlauts } from "@daevo/core";
import { parseMealOffline } from "@daevo/coach";

const falten = (t) => foldUmlauts(String(t ?? "").toLowerCase());

/** Ein Verweis auf den Plan. "Trainingsplan" und "Plan fürs Wochenende" sind keiner. */
const BEZUG = /\b(wie|laut|nach|gemaess|aus|aus dem|ausm|vom|im|auf|auf dem) ((dem|meinem|deinem|unserem|der|deiner|meiner) )?(geplant|plan|essensplan|wochenplan|tagesplan|ernaehrungsplan|briefing|vorschlag)\b|\bgeplante[nsrm]?\b|\bwie (abgemacht|vorgeschlagen|besprochen|vorgenommen)\b|\b(meine|deine) wahl\b/;

export const planBezug = (satz) => BEZUG.test(falten(satz)) && !/\btraining\w*\b/.test(falten(satz));

const stamm = (w) => w.replace(/(en|n|s|e)$/, "");
/** Meint das Wort diesen geplanten Posten? "Kartoffeln" trifft "Süßkartoffel", "Hack" trifft nichts. */
function meint(wort, name) {
  const w = stamm(falten(wort));
  if (w.length < 4) return false;
  return falten(name).replace(/[^a-z0-9 ]+/g, " ").split(" ").filter((x) => x.length >= 4)
    .some((n) => { const s = stamm(n); return s === w || (w.length >= 6 && s.endsWith(w)); });
}

const MENGE_DAVOR = /(\d+([.,/]\d+)?\s*(g|gr|gramm|kg|ml|l|stueck|scheiben?|el|tl)?|\b(halbe[rnms]?|ganze[rnms]?|doppelte\w*|eine?[nrms]?|zwei|drei|vier|fuenf|etwas|wenig|viel|mehr|weniger))\s*(\w+\s)?$/;
const OHNE_DAVOR = /\b(ohne|kein|keine|keinen|statt)\s*(die|den|das|der)?\s*$/;

/** Was im Satz zu einem geplanten Posten steht: nichts, genannt, mit eigener Menge oder "ohne". */
function erwaehnt(satz, name) {
  const t = falten(satz);
  for (const m of t.matchAll(/[a-z0-9]+/g)) {
    if (!meint(m[0], name)) continue;
    const davor = t.slice(0, m.index);
    return { wort: m[0], wie: OHNE_DAVOR.test(davor) ? "ohne" : MENGE_DAVOR.test(davor.slice(-30)) ? "menge" : "genannt" };
  }
  return null;
}

/**
 * Welche geplante Mahlzeit gemeint ist, mit den Posten daraus, und was im Satz
 * danach noch übrig ist. Null, wenn der Satz nichts mit dem Plan zu tun hat.
 *
 * `geplant`: [{ art, name, gericht, um, posten, wahl }], ohne das, was schon
 * gegessen ist. `jetzt` in Millisekunden.
 */
export function ausDemPlan(satz, { geplant = [], jetzt = Date.now() } = {}) {
  const mit = geplant.filter((g) => g.posten?.length);
  if (!mit.length) return null;
  const art = artAusSatz(satz);
  const bezug = planBezug(satz);
  let g = null;
  if (bezug) {
    // Ohne genannte Mahlzeit die letzte, die schon dran war, sonst die nächste.
    g = art ? mit.find((x) => x.art === art)
      : [...mit].filter((x) => x.um <= jetzt + 30 * 60000).sort((a, b) => b.um - a.um)[0] ?? [...mit].sort((a, b) => a.um - b.um)[0];
  } else {
    // Ohne den Verweis nur die eigene Wahl, und nur, wenn sie erkennbar gemeint
    // ist: "Putenhack und Zucchini gegessen". Ein Posten allein reicht nur mit
    // der passenden Mahlzeit, sonst bekäme der Reis am Mittag die Menge vom Abend.
    g = mit.filter((x) => x.wahl && (!art || x.art === art)).find((x) => {
      const n = x.posten.filter((p) => erwaehnt(satz, p.name)?.wie === "genannt").length;
      return n >= 2 || (n === 1 && (art === x.art || x.posten.length === 1));
    });
  }
  if (!g) return null;
  let rest = String(satz);
  const posten = [];
  const eigen = [];
  for (const p of g.posten) {
    const e = erwaehnt(satz, p.name);
    // Eine eigene Menge im Satz schlägt den Plan, der Posten geht den normalen Weg.
    if (e?.wie === "menge") { eigen.push(p.name); continue; }
    if (e) {
      const wort = String(satz).match(/[\p{L}\d]+/gu).find((w) => falten(w) === e.wort);
      if (wort) rest = rest.replace(e.wie === "ohne" ? new RegExp(`(ohne|keine?n?|statt)\\s+((die|den|das|der)\\s+)?${wort}`, "i") : wort, " ");
    }
    if (e?.wie === "ohne") continue;
    if (!bezug && !e) continue;
    posten.push(p);
  }
  if (!posten.length) return null;
  // Der Name des Gerichts steht für seine Posten und wird nicht noch einmal gelesen.
  if (g.gericht && !g.wahl) {
    for (const w of g.gericht.split(/[^\p{L}]+/u).filter((x) => x.length >= 4 && !eigen.some((n) => meint(x, n)))) {
      rest = rest.replace(new RegExp(`(?<!\\p{L})${w}(?!\\p{L})`, "iu"), " ");
    }
  }
  rest = rest.replace(/\s+/g, " ").trim();
  // Nur weiterlesen, wenn dort noch ein Lebensmittel steht.
  return { ...g, posten, rest: parseMealOffline(rest).entries.length || /\d/.test(rest) ? rest : "" };
}
