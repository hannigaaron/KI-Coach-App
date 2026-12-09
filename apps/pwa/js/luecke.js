/**
 * Die Trainingslücke, auf Seite der App.
 *
 * Drei Aufgaben, die zusammengehören und deshalb in einer Datei stehen:
 * die Lücke erkennen, den Worker mit der Nachricht beauftragen, und die
 * Antwort einsammeln, die der Nutzer direkt in der Benachrichtigung gegeben
 * hat.
 *
 * Warum der Umweg über den Worker: eine geschlossene App kann sich nicht
 * selbst benachrichtigen. Das Web gibt einer Seite dafür nichts, und
 * `showTrigger` hat es nie über einen Versuch hinaus geschafft. Der einzige
 * Weg zu einer geschlossenen App ist Push, und Push kommt von aussen.
 *
 * Diese Datei fasst weder `document` noch `window` an. Sie ist damit ohne
 * Browser testbar, wie storage.js und assistant.js auch.
 */

import { LUECKEN_ANTWORTEN, LUECKE_UHRZEIT, bereichVon, lueckenText, schieflageFinden, trainingslueckeFinden } from "@daevo/core";

/** Derselbe Name wie im Service Worker. Wer ihn hier ändert, bricht beides. */
export const ANTWORT_CACHE = "daevo-antworten";

/**
 * Wann die Frage rausgeht, als Zeitpunkt.
 *
 * Heute um 18:00, und wenn das vorbei ist, morgen um 18:00. Abends, weil die
 * Frage "was ist dazwischen gekommen" erst dann beantwortbar ist. Wer sie
 * morgens bekommt, hat den Tag noch vor sich und keine Antwort.
 */
export function naechsterZeitpunkt(jetzt = new Date()) {
  const [stunde, minute] = LUECKE_UHRZEIT.split(":").map(Number);
  const ziel = new Date(jetzt);
  ziel.setHours(stunde, minute, 0, 0);
  if (ziel.getTime() <= jetzt.getTime()) ziel.setDate(ziel.getDate() + 1);
  return ziel.getTime();
}

/**
 * Sucht die Lücke in den gespeicherten Tagen.
 *
 * Der Rückblick geht über die Tage, die wirklich im Speicher stehen. Ein
 * leerer Tag ist ein Tag ohne Training, und einer, der gar nicht existiert,
 * auch. Die Unterscheidung wäre hier ohne Wert.
 */
/**
 * Tage mit Training aus allen Quellen ausser den eingetragenen Einheiten:
 * das Protokoll des Trainingsmodus, ein gestartetes Training und Trainings
 * im Kalender, über dieselbe Zuordnung wie das Balance Board.
 * "Athletiktraining" mit Kunden ist dort Arbeit und zählt hier nicht.
 */
export function trainingsTageAusQuellen(store, heute = new Date().toISOString().slice(0, 10)) {
  const s = store.getSettings() || {};
  const tage = new Set();
  for (const e of Array.isArray(s.trainingslog) ? s.trainingslog : []) if (e?.datum) tage.add(e.datum);
  if (s.trainingEntwurf?.datum) tage.add(s.trainingEntwurf.datum);
  const jetzt = Date.now();
  for (const t of store.getKalender?.().termine || []) {
    if (!Number.isFinite(Number(t?.von)) || Number(t.von) > jetzt || t.ganztags) continue;
    // Was daevo eingetragen hat, heisst "Training: Pull" und ist immer ein
    // eigenes Training, auch ohne ein Wort aus der Liste des Boards.
    if (!t.daevo && bereichVon(String(t.titel || "")) !== "fitness") continue;
    const d = new Date(Number(t.von));
    tage.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
  }
  return [...tage].filter((t) => t <= heute);
}

export function lueckeAusSpeicher(store, heute = new Date().toISOString().slice(0, 10)) {
  const tage = {};
  for (const tag of store.allDays()) tage[tag] = store.getDay(tag);
  const profil = store.getProfile();
  const einstellungen = store.getSettings();
  return trainingslueckeFinden({
    tage,
    heute,
    geplanteEinheiten: Array.isArray(profil?.sessions) ? profil.sessions.length : 0,
    zuletztGefragt: einstellungen?.lueckeGefragt ?? null,
    gefragt: Array.isArray(einstellungen?.lueckeGefragtListe) ? einstellungen.lueckeGefragtListe : [],
    trainingsTage: trainingsTageAusQuellen(store, heute),
  });
}

/** Merkt die Frage, für die Grenze von zwei je Woche. Die letzten zehn reichen. */
export function lueckeGefragtMerken(store, tag) {
  const s = store.getSettings();
  const liste = [...new Set([...(Array.isArray(s.lueckeGefragtListe) ? s.lueckeGefragtListe : []), tag])].sort().slice(-10);
  store.setSettings({ ...s, lueckeGefragt: tag, lueckeGefragtListe: liste });
}

/**
 * Beauftragt den Worker mit der Frage.
 *
 * Mitgeschickt wird die Anzahl Tage, nicht der Text. Den baut der Worker
 * selbst, siehe workers/push/src/auftrag.ts. Das Gerät kann damit keinen
 * eigenen Text auf einen Sperrbildschirm legen, auch nicht auf den eigenen.
 *
 * Gemerkt wird der Tag der Frage erst, wenn der Worker sie angenommen hat.
 * Wer ihn vorher setzt, verliert die Frage bei jedem Netzfehler still und
 * fragt drei Tage lang nicht mehr.
 */
export async function lueckeMelden({ store, worker, endpoint, luecke, jetzt = new Date(), holen = fetch }) {
  if (!luecke || !worker || !endpoint) return null;

  const antwort = await holen(`${String(worker).replace(/\/+$/, "")}/auftrag`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      endpoint,
      art: "trainingsluecke",
      at: naechsterZeitpunkt(jetzt),
      tageOhne: luecke.tageOhne,
      geplanteEinheiten: store.getProfile()?.sessions?.length ?? 0,
    }),
  });
  if (!antwort.ok) {
    const grund = await antwort.json().catch(() => ({}));
    throw new Error(grund.fehler || `Der Worker hat mit ${antwort.status} geantwortet.`);
  }

  lueckeGefragtMerken(store, jetzt.toISOString().slice(0, 10));
  return luecke;
}

/**
 * Sucht die Schieflage im Life Balance Board.
 *
 * Gerechnet wird über die letzten vier Wochen und nicht über eine. Eine Woche
 * ist eine Momentaufnahme: wer eine harte Projektwoche hatte, hat kein Muster,
 * sondern eine harte Projektwoche. Erst über vier Wochen ist ein leerer
 * Bereich eine Aussage.
 */
export function schieflageAusSpeicher(store, balanceFuer, heute = new Date().toISOString().slice(0, 10)) {
  const b = balanceFuer(28);
  // Tage mit gemessener Zeit, nicht Tage im Zeitraum. Ein leeres Board über
  // vier Wochen ist keine Schieflage, sondern ein Board ohne Daten.
  //
  // Gezählt wird aus denselben drei Quellen, aus denen das Board seine
  // Minuten nimmt: Kalendertermine, eingetragene Trainings und Zeit, die der
  // Coach gebucht hat. Nur die eigenen Einträge zu zählen würde jeden
  // übergehen, dessen Zeit vollständig im Kalender steht.
  const grenze = new Date(Date.parse(`${heute}T00:00:00Z`) - 28 * 86400000).toISOString().slice(0, 10);
  const tage = new Set();
  for (const z of store.getZeiten()) if (z?.tag >= grenze && z.tag <= heute) tage.add(z.tag);
  for (const tag of store.allDays()) {
    if (tag < grenze || tag > heute) continue;
    if ((store.getDay(tag).trainings?.length || 0) > 0) tage.add(tag);
  }
  for (const termin of store.getKalender().termine || []) {
    // `von` sind Millisekunden, nicht ein Datum als Text.
    if (!Number.isFinite(Number(termin?.von))) continue;
    const tag = new Date(Number(termin.von)).toISOString().slice(0, 10);
    if (tag >= grenze && tag <= heute) tage.add(tag);
  }
  const tageMitZeit = tage.size;

  return schieflageFinden({
    bereiche: b.bereiche,
    tageMitZeit,
    heute,
    zuletztGemeldet: store.getSettings()?.schieflageGemeldet ?? null,
  });
}

/**
 * Beauftragt den Worker mit der Meldung.
 *
 * Wie bei der Trainingslücke geht die Kennung des Bereichs raus und nicht sein
 * Name. Der Worker baut den Text selbst, damit über diesen Weg kein fremder
 * Text auf einen Sperrbildschirm gelangt.
 */
export async function schieflageMelden({ store, worker, endpoint, schieflage, jetzt = new Date(), holen = fetch }) {
  if (!schieflage || !worker || !endpoint) return null;

  const antwort = await holen(`${String(worker).replace(/\/+$/, "")}/auftrag`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      endpoint,
      art: "schieflage",
      at: naechsterZeitpunkt(jetzt),
      bereich: schieflage.fehlt.bereich,
      gegenBereich: schieflage.frisst?.bereich,
      prozent: Math.round(schieflage.fehlt.anteil * 100),
      minutenOffen: Math.max(1, schieflage.fehlt.minutenOffen),
    }),
  });
  if (!antwort.ok) {
    const grund = await antwort.json().catch(() => ({}));
    throw new Error(grund.fehler || `Der Worker hat mit ${antwort.status} geantwortet.`);
  }

  store.setSettings({ ...store.getSettings(), schieflageGemeldet: jetzt.toISOString().slice(0, 10) });
  return schieflage;
}

/**
 * Holt die Antworten ab, die im Service Worker abgelegt wurden.
 *
 * Gelesen und gelöscht in einem Durchgang. Eine Antwort, die liegen bleibt,
 * wird beim nächsten Öffnen ein zweites Mal verarbeitet, und dann steht
 * derselbe Grund zweimal im Gedächtnis.
 */
export async function antwortenAbholen(cacheSpeicher = globalThis.caches) {
  if (!cacheSpeicher?.open) return [];
  let cache;
  try {
    cache = await cacheSpeicher.open(ANTWORT_CACHE);
  } catch {
    return [];
  }
  const raus = [];
  for (const anfrage of await cache.keys()) {
    const treffer = await cache.match(anfrage);
    if (treffer) {
      try {
        raus.push(await treffer.json());
      } catch {
        // Ein kaputter Eintrag wird weggeräumt statt übersprungen. Sonst
        // bleibt er für immer liegen.
      }
    }
    await cache.delete(anfrage);
  }
  return raus.sort((a, b) => (a.at || 0) - (b.at || 0));
}

/**
 * Schreibt eine Antwort in das Gedächtnis.
 *
 * Kategorie `muster`, nicht `fakt`. "Keine Zeit gehabt" ist wiederkehrendes
 * Verhalten und keine Tatsache, die gilt. Wichtigkeit 4, damit der Coach es
 * bei der nächsten Planung findet: ein Grund, der dreimal auftaucht, ist die
 * eigentliche Information.
 *
 * Gibt den Satz zurück, den die App anzeigt, oder null bei einer Antwort,
 * die es nicht gibt.
 */
export function antwortVerarbeiten(eintrag, { store, brain }) {
  const wahl = LUECKEN_ANTWORTEN.find((a) => a.id === eintrag?.aktion);
  if (!wahl) return null;

  const datum = new Date(eintrag.at || Date.now()).toISOString().slice(0, 10);
  const text = `Training ausgefallen am ${datum}: ${wahl.satz}`;
  brain.add({ text, art: "muster", wichtigkeit: 4, schlagworte: ["training", "luecke"], quelle: "nutzer" });

  // Die Frage ist beantwortet, also wird der Zähler zurückgesetzt. Sonst
  // fragt die App drei Tage lang nicht, obwohl der Grund schon dasteht und
  // eine Reaktion darauf gerade jetzt etwas bringen würde.
  store.setSettings({ ...store.getSettings(), lueckeAntwort: { id: wahl.id, at: eintrag.at || Date.now() } });
  return wahl.satz;
}


/**
 * Hat der Nutzer gerade Ruhe nötig? Dann fragt daevo nicht nach Training:
 * ein gestrichenes Training im Morgen Check-in zählt drei Tage, die Antwort
 * "krank oder verletzt" auf die Lücke sieben. Wer krank im Bett liegt, will
 * nicht hören, dass er seit fünf Tagen nicht trainiert hat.
 */
export function ruhephase(store, heute) {
  const tag = (n) => { const d = new Date(`${heute}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
  for (let n = 0; n < 3; n++) {
    if ((store.getDay(tag(n)).checkins || []).some((c) => c.trainingGestrichen)) return true;
  }
  const a = store.getSettings().lueckeAntwort;
  if (a?.id === "krank" && Number.isFinite(Number(a.at))) {
    const her = (Date.parse(`${heute}T12:00:00Z`) - Number(a.at)) / 86400000;
    if (her < 7) return true;
  }
  return false;
}

/** Titel und Text der Lücke für einen späteren Zustelltag: es sind dann einen Tag mehr. */
export function lueckeFuerTag(luecke, plusTage, einheiten) {
  if (!plusTage) return luecke;
  const tageOhne = luecke.tageOhne + plusTage;
  return { ...luecke, tageOhne, ...lueckenText(tageOhne, einheiten) };
}
