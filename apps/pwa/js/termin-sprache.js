/**
 * Termine aus dem Gespräch, geschrieben oder gesprochen.
 *
 * Gelesen wird der Satz in `packages/core/src/terminsprache.ts`, hier wird er
 * ausgeführt. Derselbe Weg für den Regelweg und für das Werkzeug der KI: in
 * der iPhone App mit verbundenem Kalender landet der Termin dort, sonst in
 * daevo. Vorher ging ohne verbundenen Kalender gar nichts, und mit KI wurde
 * aus "lösch den Termin" ein Terminvorschlag.
 *
 * Jede Antwort nennt Titel, Tag, Beginn und Ende. Eine falsch verstandene
 * Zeit fällt damit sofort auf, und ein Satz nimmt sie zurück.
 *
 * Fasst weder `document` noch `window` an.
 */
import { foldUmlauts, freienPlatzFinden, platzText, tagLang, tagVerschieben, tagWort } from "@daevo/core";
import { store, todayIso } from "./storage.js";
import { terminAendern, terminAnlegen, terminLoeschen } from "./kalender-bearbeiten.js";
import { kannSchreiben } from "./kalender-schreiben.js";

const NICHT = "Noch nicht gespeichert.";
const TRAINING = /\b(training\w*|gym|studio|workout|volleyball|krafttraining|push|pull|beine|ganzkoerper|laufen|joggen)\b/;
const falte = (s) => foldUmlauts(String(s ?? "").toLowerCase());
const uhr = (ms) => new Date(ms).toTimeString().slice(0, 5);
const iso = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const beginn = (tag, hhmm) => { const d = new Date(`${tag}T00:00:00`); d.setHours(Number(hhmm.slice(0, 2)), Number(hhmm.slice(3, 5)), 0, 0); return d.getTime(); };
const alle = () => store.getKalender().termine || [];
const wannText = (t) => {
  const w = tagWort(iso(t.von), todayIso());
  const tag = /^(heute|morgen)$/.test(w) ? w : tagLang(iso(t.von));
  if (t.ganztags) {
    const letzter = iso(t.bis - 1000);
    return letzter > iso(t.von) ? `${tagKurz(iso(t.von))} bis ${tagKurz(letzter)}, ganztägig` : `${tag}, ganztägig`;
  }
  return `${tag}, ${uhr(t.von)} bis ${uhr(t.bis)}`;
};
const tagKurz = (tag) => new Date(`${tag}T12:00:00`).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "long" });

/* Der Termin, um den es im Gespräch gerade ging. Nur für "den Termin" und "ihn". */
let zuletzt = null;
let rueckweg = null;
export function terminGedaechtnisLeeren() { zuletzt = null; rueckweg = null; }

/** Findet einen Termin nach Namen. Mehrere Treffer: der nächste ab jetzt, sonst der jüngste vergangene. */
export function terminSuchen({ suche, tag, uhrzeit } = {}, jetzt = Date.now()) {
  // Ein ganzer Tag wird nur beim Namen gefunden. "Den Termin" meint immer einen mit Uhrzeit.
  const mitNamen = suche && suche !== "letzter";
  const kandidaten = alle().filter((t) => (!t.ganztags || (mitNamen && !uhrzeit)) && (!tag || iso(t.von) === tag || (t.ganztags && t.von <= beginn(tag, "12:00") && t.bis > beginn(tag, "12:00"))) && (!uhrzeit || uhr(t.von) === uhrzeit));
  if (uhrzeit && (!suche || suche === "letzter")) return { treffer: kandidaten.filter((t) => t.bis >= jetzt).sort((a, b) => a.von - b.von) };
  if (!suche || suche === "letzter") {
    const da = zuletzt && alle().find((t) => t.von === zuletzt.von && t.titel === zuletzt.titel);
    if (da && (!tag || iso(da.von) === tag)) return { treffer: [da] };
    const kommend = kandidaten.filter((t) => t.bis >= jetzt && (tag || iso(t.von) === todayIso())).sort((a, b) => a.von - b.von);
    return { treffer: kommend, unklar: kommend.length !== 1 };
  }
  const s = falte(suche);
  // "der Kunde", "zum Arzt": die Beiwörter gehören nicht zum Namen.
  const worte = s.split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !/^(der|die|das|den|dem|mit|mein\w*|termin|beim|zum|zur|kunde|kundin|kunden|uhr)$/.test(w));
  const passt = (t) => { const n = falte(t.titel); return n.includes(s) || (worte.length > 0 && worte.every((w) => n.includes(w))); };
  const gefunden = kandidaten.filter(passt);
  const kommend = gefunden.filter((t) => t.bis >= jetzt).sort((a, b) => a.von - b.von);
  return { treffer: kommend.length ? kommend : tag ? gefunden : [] };
}

/** Was zur selben Zeit schon da liegt, als Zusatz zur Antwort. */
function konflikt(von, bis, ohne) {
  const im = alle().filter((t) => !t.ganztags && !t.frei && t !== ohne && !(ohne && t.von === ohne.von && t.titel === ohne.titel) && t.von < bis && t.bis > von && t.bis - t.von < 12 * 3600000);
  if (!im.length) return "";
  const t = im[0];
  if (!TRAINING.test(falte(t.titel))) return ` Achtung: das überschneidet sich mit „${t.titel}“, ${uhr(t.von)} bis ${uhr(t.bis)}.`;
  // Bei einer Überschneidung weicht das Training, nie der Termin. Regel des Nutzers.
  const platz = freienPlatzFinden({ termine: alle().filter((x) => x !== t), profile: store.getProfile() || {}, wunsch: { minuten: Math.round((t.bis - t.von) / 60000), ab: Math.max(Date.now(), beginn(iso(von), "00:00")), uhrzeit: uhr(t.von) } });
  return ` Dort liegt dein „${t.titel}“.${platz ? ` Frei wäre ${platzText(platz)}. Sag: verschieb das Training.` : ""}`;
}

/* Wo der Termin liegt, einmal je Sitzung: bei jedem Termin wiederholt liest es niemand mehr. */
let gesagt = false;
const SCHREIBT = () => { if (kannSchreiben() || gesagt) return ""; gesagt = true; return " Er steht nur in daevo, nicht im iPhone Kalender."; };

async function eintragen(a, jetzt) {
  const von = beginn(a.tag, a.uhrzeit);
  const bis = von + a.minuten * 60000;
  if (von < jetzt - 15 * 60000) return `${NICHT} ${uhr(von)} ist heute schon vorbei. Für welchen Tag soll ich „${a.titel}“ eintragen?`;
  const doppelt = alle().find((t) => t.von === von && falte(t.titel) === falte(a.titel));
  if (doppelt) { zuletzt = doppelt; return `${NICHT} „${doppelt.titel}“ steht schon da: ${wannText(doppelt)}.`; }
  const stoert = konflikt(von, bis, null);
  const r = await terminAnlegen({ titel: a.titel, von, bis });
  if (!r.ok) return `${NICHT} ${r.text}`;
  zuletzt = { titel: a.titel, von, bis };
  rueckweg = r.undo ? { undo: r.undo, text: `„${a.titel}“ ist wieder raus.` } : null;
  return `Termin steht: ${a.titel}, ${wannText(zuletzt)}.`
    + stoert
    + (a.serie ? " Nur dieser eine, Serien trage ich nicht ein." : "")
    + SCHREIBT();
}

async function ganztags(a) {
  if (!a.titel) return `${NICHT} Was soll drinstehen? Zum Beispiel: trag Samstag ganztägig Messe ein.`;
  if (!a.tag) return `${NICHT} An welchem Tag ist „${a.titel}“?`;
  const letzter = a.bisTag && a.bisTag > a.tag ? a.bisTag : a.tag;
  if (letzter < todayIso()) return `${NICHT} Der Tag ist schon vorbei.`;
  const von = beginn(a.tag, "00:00"), bis = beginn(tagVerschieben(letzter, 1), "00:00");
  const doppelt = alle().find((t) => t.ganztags && falte(t.titel) === falte(a.titel) && t.von < bis && t.bis > von);
  if (doppelt) { zuletzt = doppelt; return `${NICHT} „${doppelt.titel}“ steht schon da: ${wannText(doppelt)}.`; }
  const r = await terminAnlegen({ titel: a.titel, von, bis, ganztags: true });
  if (!r.ok) return `${NICHT} ${r.text}`;
  zuletzt = { titel: a.titel, von, bis, ganztags: true };
  rueckweg = r.undo ? { undo: r.undo, text: `„${a.titel}“ ist wieder raus.` } : null;
  // Ein ganzer Tag blockiert keine Uhrzeit. Was dort schon liegt, bleibt, und das soll er wissen.
  const drin = alle().filter((t) => !t.ganztags && t.von >= von && t.von < bis).length;
  return `Termin steht: ${a.titel}, ${wannText(zuletzt)}.${drin ? ` ${drin} ${drin === 1 ? "Termin liegt" : "Termine liegen"} in der Zeit, ${drin === 1 ? "er bleibt" : "sie bleiben"} stehen.` : ""}${SCHREIBT()}`;
}

async function verschieben(a, jetzt) {
  const { treffer, unklar } = terminSuchen(a, jetzt);
  if (unklar && treffer.length > 1) return `${NICHT} Welchen meinst du? ${treffer.slice(0, 4).map((t) => `„${t.titel}“ um ${uhr(t.von)}`).join(", ")}.`;
  const t = treffer[0];
  if (!t) return null;
  const tag = a.zielTag || iso(t.von);
  if (t.ganztags && a.zielUhrzeit) return `${NICHT} „${t.titel}“ gilt den ganzen Tag. Auf welchen Tag soll es?`;
  const von = beginn(tag, a.zielUhrzeit || uhr(t.von));
  const bis = von + (a.minuten ? a.minuten * 60000 : t.bis - t.von);
  if (t.ganztags ? bis < jetzt : von < jetzt) return `${NICHT} ${wannText({ von, bis, ganztags: t.ganztags })} liegt in der Vergangenheit.`;
  const alt = { ...t };
  const stoert = t.ganztags ? "" : konflikt(von, bis, t);
  const r = await terminAendern(t, { von, bis });
  if (!r.ok) return `${NICHT} ${r.text}`;
  zuletzt = { titel: t.titel, von, bis, ...(t.ganztags ? { ganztags: true } : {}) };
  rueckweg = r.undo ? { undo: r.undo, text: `„${t.titel}“ steht wieder: ${wannText(alt)}.` } : null;
  return `Termin verschoben: ${t.titel}, jetzt ${wannText(zuletzt)}.${stoert}`;
}

async function loeschen(a, jetzt) {
  if (a.suche === "alle") return `Alle auf einmal lösche ich nicht, sag mir welchen.\n${tagText(a.tag)}`;
  const { treffer, unklar } = terminSuchen(a, jetzt);
  if (unklar && treffer.length > 1) return `${NICHT} Welchen soll ich löschen? ${treffer.slice(0, 4).map((t) => `„${t.titel}“ um ${uhr(t.von)}`).join(", ")}.`;
  const t = treffer[0];
  if (!t) return null;
  // Mehrere gleichnamige Termine an verschiedenen Tagen: nie still den falschen.
  const gleiche = treffer.filter((x) => falte(x.titel) === falte(t.titel));
  const r = await terminLoeschen(t);
  if (!r.ok) return `${NICHT} ${r.text}`;
  zuletzt = null;
  rueckweg = r.undo ? { undo: r.undo, text: `„${t.titel}“ steht wieder: ${wannText(t)}.` } : null;
  return `Termin gelöscht: ${t.titel}, ${wannText(t)}.${gleiche.length > 1 && !a.tag ? ` Der nächste mit dem Namen am ${tagLang(iso(gleiche[1].von))} bleibt stehen.` : ""} Mit „rückgängig“ kommt er zurück.`;
}

function tagText(tag) {
  const amTag = alle().filter((t) => !t.ganztags && iso(t.von) === tag).sort((a, b) => a.von - b.von);
  const ganz = alle().filter((t) => t.ganztags && t.von < beginn(tag, "23:59") && t.bis > beginn(tag, "00:00"));
  const w = tagWort(tag, todayIso());
  const wort = /^(heute|morgen|übermorgen)$/.test(w) ? w.charAt(0).toUpperCase() + w.slice(1) : tagLang(tag);
  if (!amTag.length && !ganz.length) return `${wort} steht nichts im Kalender.`;
  return [`${wort}: ${amTag.length} ${amTag.length === 1 ? "Termin" : "Termine"}.`,
    ...ganz.map((t) => `- ganztägig: ${t.titel}`), ...amTag.map((t) => `- ${uhr(t.von)} bis ${uhr(t.bis)}: ${t.titel}`)].join("\n");
}

function freiText(a, jetzt) {
  const w = tagWort(a.tag, todayIso());
  const wort = /^(heute|morgen|übermorgen)$/.test(w) ? w : `am ${tagLang(a.tag)}`;
  if (a.uhrzeit) {
    const von = beginn(a.tag, a.uhrzeit), bis = von + (a.minuten || 60) * 60000;
    const im = alle().filter((t) => !t.ganztags && !t.frei && t.von < bis && t.bis > von).sort((x, y) => x.von - y.von);
    return im.length
      ? `Nein, ${wort} um ${a.uhrzeit} liegt „${im[0].titel}“, ${uhr(im[0].von)} bis ${uhr(im[0].bis)}.`
      : `Ja, ${wort} um ${a.uhrzeit} ist frei.`;
  }
  const profil = store.getProfile() || {};
  const start = Math.max(a.tag === todayIso() ? jetzt : 0, beginn(a.tag, profil.wakeTime || "07:00"));
  const ende = beginn(a.tag, /^(0|1)\d?:|^00/.test(profil.sleepTime || "") && Number(String(profil.sleepTime).slice(0, 2)) < 12 ? "23:59" : profil.sleepTime || "23:00");
  const belegt = alle().filter((t) => !t.ganztags && !t.frei && t.von < ende && t.bis > start).sort((x, y) => x.von - y.von);
  const luecken = [];
  let zeiger = start;
  for (const t of belegt) { if (t.von - zeiger >= 30 * 60000) luecken.push([zeiger, t.von]); zeiger = Math.max(zeiger, t.bis); }
  if (ende - zeiger >= 30 * 60000) luecken.push([zeiger, ende]);
  if (!belegt.length) return `${wort.charAt(0).toUpperCase() + wort.slice(1)} ist der Kalender leer.`;
  if (!luecken.length) return `${wort.charAt(0).toUpperCase() + wort.slice(1)} ist keine halbe Stunde frei.`;
  return [`${wort.charAt(0).toUpperCase() + wort.slice(1)} frei:`, ...luecken.map(([v, b]) => `- ${uhr(v)} bis ${uhr(b)}`)].join("\n");
}

/**
 * Führt einen gelesenen Satz aus. `null` heisst: diesen Termin gibt es nicht,
 * der Aufrufer darf es mit einer Aufgabe oder dem Training versuchen.
 */
export async function terminAusfuehren(a, { jetzt = Date.now() } = {}) {
  switch (a.aktion) {
    case "eintragen": return eintragen(a, jetzt);
    case "verschieben": return verschieben(a, jetzt);
    case "loeschen": return loeschen(a, jetzt);
    case "rueckgaengig": {
      if (!rueckweg) return null;
      const r = rueckweg; rueckweg = null; zuletzt = null;
      await r.undo();
      return `Zurückgenommen: ${r.text}`;
    }
    case "tag": return tagText(a.tag);
    case "woche": {
      const wt = (new Date(`${todayIso()}T12:00:00`).getDay() + 6) % 7;
      const start = a.tag === "naechste" ? tagVerschieben(todayIso(), 7 - wt) : todayIso();
      const tage = Array.from({ length: a.tag === "naechste" ? 7 : 7 - wt }, (_, i) => tagVerschieben(start, i));
      const zeilen = tage.flatMap((tag) => {
        const l = alle().filter((t) => !t.ganztags && iso(t.von) === tag).sort((x, y) => x.von - y.von);
        return l.length ? [`- ${tagLang(tag).replace(/,.*/, "")}: ${l.slice(0, 4).map((t) => `${uhr(t.von)} ${t.titel}`).join(", ")}${l.length > 4 ? ` und ${l.length - 4} weitere` : ""}`] : [];
      });
      return zeilen.length ? [a.tag === "naechste" ? "Nächste Woche:" : "Diese Woche:", ...zeilen].join("\n") : `${a.tag === "naechste" ? "Nächste" : "Diese"} Woche steht nichts im Kalender.`;
    }
    case "frei": return a.tagZwei ? `${freiText(a, jetzt)}\n${freiText({ ...a, tag: a.tagZwei }, jetzt)}` : freiText(a, jetzt);
    case "wann": {
      if (a.suche === "naechster") {
        const n = alle().filter((t) => !t.ganztags && t.von > jetzt).sort((x, y) => x.von - y.von)[0];
        return n ? `Dein nächster Termin: ${n.titel}, ${wannText(n)}.` : "Es steht kein Termin mehr im Kalender.";
      }
      const { treffer } = terminSuchen(a, jetzt);
      return treffer[0] ? `${treffer[0].titel}: ${wannText(treffer[0])}.` : `Einen Termin „${a.suche}“ finde ich nicht im Kalender.`;
    }
    case "zeitfehlt": return `Um wie viel Uhr${a.titel ? ` ist „${a.titel}“` : ""}? Eingetragen habe ich noch nichts.`;
    case "ganztags": return ganztags(a);
    default: return null;
  }
}
