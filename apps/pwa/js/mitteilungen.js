/**
 * Mitteilungen in der iPhone App, ohne Server.
 *
 * Im Web kam jede Mitteilung vom Worker, weil eine geschlossene Web App sich
 * nicht selbst melden kann. Nativ plant die App sie selbst bei iOS ein,
 * `MitteilungenPlugin.swift`, und iOS stellt sie zu, auch wenn die App zu
 * ist. Damit hängen sie an den Zahlen des Nutzers und nicht an einem Cron
 * für alle: das Runterfahren kommt zu seiner Schlafenszeit, nicht um 21 Uhr.
 *
 * Geplant werden sieben Tage im Voraus und bei jedem Öffnen neu. iOS hält
 * höchstens 64 ausstehende Mitteilungen je App und verwirft den Rest still,
 * deshalb die Obergrenze von 60.
 *
 * Kein `document`, kein `window`: das Modul läuft auch in den Tests.
 */
import { katerFrageDran } from "./regeneration-daten.js";
import { nochGeplant } from "./training-erkannt.js";
import { eigeneAmTag } from "./eigene-checkins.js";
import { heuteTrainiert, laeuftSeit, trainingStand } from "./training-stand.js";
import { ohneKleineZusaetze, feiertag, letzterAbendtermin, CHECKIN_BOEGEN, abendplan, stundenText, LUECKE_UHRZEIT, nachfrageUhrzeit, erinnerungAmTag, erinnerungUhrzeit, impulseFuerTag, impulsNoetig, erledigteImpulse, waterTargetMl, macroTargets, morgenUhrzeit, rueckblickArt, nachfrageNoetig, schlafenszeitAusKalender, tagesrandFuer, wochentagVon, supplementsNachZeit, supplementsBereinigen, gruppeText, ERFASSEN_UHRZEIT, ZIEL_UHRZEIT, ZIEL_TAGE_OHNE, ZIEL_ABSTAND_TAGE, erfassenAmWochentag, erfassenAnstoss, zielAnstoss, warumAusNotizen } from "@daevo/core";

/**
 * Aufsteh und Schlafenszeit eines Tages für die Mitteilungen. Was der Nutzer
 * in daevo eingetragen hat, gilt zuerst: die Ausnahme für genau diesen Tag,
 * dann die Zeit je Wochentag aus dem Profil. Erst wenn dort für diesen Tag
 * nichts steht, zählt ein Eintrag wie "SLEEP" im Kalender, und danach der
 * Schnitt. Der Betreiber pflegt seine Zeiten je Tag in der App, und ein
 * Kalendereintrag darf sie nicht still überschreiben.
 */
export function randMitKalender(profil, tag, termine = []) {
  const rand = tagesrandFuer(profil, tag);
  if (profil.tagesausnahmen?.[tag]?.sleepTime) return rand;
  const wt = wochentagVon(tag);
  if (profil.randModus === "wochentag" && wt !== null && profil.wochenraender?.[String(wt)]?.sleepTime) return rand;
  const ausKalender = schlafenszeitAusKalender(termine, tag);
  return ausKalender ? { ...rand, sleepTime: ausKalender } : rand;
}

const TRAINING_TITEL = /training|gym|studio|workout|volleyball|fu(ss|ß)ball|tennis|laufen|joggen|crossfit|push|pull|ganzk/i;

/**
 * Der letzte Termin eines Abends für Feierabend, Abendroutine und ihre
 * Mitteilung, aus Kalender und festen Trainingstagen. Eine Quelle für alle
 * drei: sonst sagt die Mitteilung "Handy weg", während das Briefing das
 * Training bis 22 Uhr kennt.
 */
export function spaeterTerminFuer(profil, tag, termine = []) {
  const basis = new Date(`${tag}T00:00:00`).getTime();
  const { sleepTime } = randMitKalender(profil, tag, termine);
  const bett = basis + (minuten(sleepTime) + (minuten(sleepTime) < 720 ? 1440 : 0)) * 60000;
  const amTag = termine.filter((t) => t.von >= basis + 12 * 3600000 && t.von < bett);
  const wochentag = new Date(`${tag}T12:00:00`).getDay();
  const trainingDa = termine.some((t) => !t.ganztags && t.von >= basis && t.von < basis + 86400000 && TRAINING_TITEL.test(t.titel || ""));
  const ausProfil = trainingDa ? [] : (profil.sessions || []).filter((s) => Number(s.weekday) === wochentag && /^\d{1,2}:\d{2}$/.test(String(s.startsAt || "")))
    .map((s) => { const von = basis + minuten(s.startsAt) * 60000; return { von, bis: von + (Number(s.minutes) || 60) * 60000, titel: "Training" }; });
  const t = letzterAbendtermin([...amTag, ...ausProfil], basis + 17 * 3600000, bett);
  return t ? { titel: String(t.titel).trim(), ende: Math.round((t.bis - basis) / 60000), training: TRAINING_TITEL.test(t.titel) } : null;
}
import { mitteilungErlaubt } from "./mitteilungs-bereiche.js";
import { lueckeAusSpeicher, lueckeFuerTag, lueckeGefragtMerken, ruhephase, trainingsTageAusQuellen } from "./luecke.js";

export const MAX_GEPLANT = 60;

// Wer wie wichtig ist, wenn gekürzt oder entzerrt werden muss. Eigene
// Erinnerungen und die Nachfrage nach einem schwachen Morgen gehen immer vor,
// dann die zwei, die etwas über diesen Nutzer wissen (Lücke, Abend), dann
// Check-ins und Rückblicke, zuletzt die Impulse, die für alle gleich sind.
const RANG = { eigene: 9, eigencheck: 9, nachfrage: 9, luecke: 6, ziel: 4, erfassen: 3, runterfahren: 5, morgen: 5, wochencheck: 4, rueckblick: 4, vorausblick: 4, ueberschneidung: 8, muskelkater: 6,
  protein: 3, trinken: 3, shake: 2, energie: 2, stress: 2, pause: 2 };
const rang = (m) => RANG[m.art] ?? 1;
/** Mehr als so viele Mitteilungen am Tag liest niemand, ausser den eigenen Erinnerungen. */
export const MAX_JE_TAG = 6;
/** So viele Minuten liegen mindestens zwischen zwei Mitteilungen. */
export const MIN_ABSTAND_MIN = 25;
const TAGE_VORAUS = 7;

function tagPlus(tag, n) {
  const d = new Date(`${tag}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function minuten(uhrzeit) {
  const [h, m] = String(uhrzeit).split(":").map(Number);
  return h * 60 + m;
}

function uhrzeitAus(min) {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/**
 * Was in den nächsten sieben Tagen kommt, als Liste für das Plugin.
 *
 * `jetzt` ist die lokale Uhrzeit als { tag, uhrzeit }. Was davor liegt, fällt
 * weg: eine Mitteilung von heute Morgen, die abends nachgereicht wird, ist
 * keine Erinnerung mehr, sondern Lärm.
 */
/**
 * Wohin ein Tipp auf eine Mitteilung führt. Vorher landete fast jede im
 * Chat auf der Startseite, auch der Wochenrückblick und die Erinnerung ans
 * Trinken. Der Nutzer will die Seite, um die es geht: Trinken auf Heute beim
 * Wasser, Eiweiss und Nachlegen auf Heute mit offenem Erfassen, der
 * Rückblick im Bericht, der Blick auf morgen im Kalender, der Wochenbogen
 * im Bogen. Fragen, die man mit einer Zahl oder einem Satz beantwortet,
 * Energie, Stress und die fünf Minuten, bleiben im Chat: dort steht die
 * Frage, und dort wird geantwortet.
 */
export const MITTEILUNG_ZIEL = {
  protein: { ansicht: "heute", aktion: "erfassen" },
  shake: { ansicht: "heute", aktion: "erfassen" },
  trinken: { ansicht: "heute", aktion: "wasser" },
  rueckblick: { ansicht: "bericht", aktion: "rueckblick" },
  vorausblick: { ansicht: "kalender", aktion: "morgen" },
  ueberschneidung: { ansicht: "kalender", aktion: "morgen" },
  wochencheck: { ansicht: "wochencheck" },
  // Der eigene Bogen von heute steht dort vorn, siehe faelligerBogen.
  eigencheck: { ansicht: "wochencheck" },
  runterfahren: { ansicht: "abend" },
  energie: { ansicht: "assistant", aktion: "frage" },
  stress: { ansicht: "assistant", aktion: "frage" },
  pause: { ansicht: "assistant", aktion: "frage" },
  // Die Karte zum Antippen, siehe katerFrageZeigen in app.js.
  muskelkater: { ansicht: "bereitschaft", aktion: "muskelkater" },
  training: { ansicht: "assistant" },
  schlaf: { ansicht: "schlaf" },
  // Supplements: ein Tipp öffnet die Übersicht mit dem, was jetzt dran ist.
  supplements: { ansicht: "supplements" },
  antwort: { ansicht: "assistant" },
  // Das Training liegt im Kalender, ein Tipp auf die Meldung zur
  // Überschneidung soll dorthin und nicht auf die Startseite.
  kalender: { ansicht: "kalender" },
  termine: { ansicht: "kalender" },
};

/** So lange darf ein Text mit Terminen im Voraus feststehen. Regel der App. */
export const FRISCH_MIN = 180;

/** Minuten von `jetzt` bis zur Zustellung. */
export function minutenBis(jetzt, ziel) {
  const zeit = (tag, uhr) => new Date(`${tag}T${uhr || "00:00"}:00`).getTime();
  return Math.round((zeit(ziel.tag, ziel.uhrzeit) - zeit(jetzt.tag, jetzt.uhrzeit)) / 60000);
}

/**
 * Höchstens MAX_JE_TAG Mitteilungen am Tag, und zwischen zwei Mitteilungen
 * mindestens MIN_ABSTAND_MIN Minuten. Eigene Erinnerungen und die Nachfrage
 * zählen nicht mit und bleiben, wie sie sind. Im Betrieb kamen am Mittwoch um
 * 18 Uhr der Stress-Impuls, der Check-in und die Lücke zur selben Minute, und
 * ein normaler Tag hatte neun. Wer so viel bekommt, liest keine mehr.
 *
 * Fällt eine Mitteilung auf die Zeit einer wichtigeren, rückt sie in
 * Schritten nach hinten, solange sie vor `spaetestens` liegt, sonst fällt sie weg.
 */
export function entzerren(liste, spaetestens = () => 1380) {
  const nachTag = new Map();
  for (const m of liste) nachTag.set(m.tag, [...(nachTag.get(m.tag) || []), m]);
  const aus = [];
  for (const [tag, tagListe] of nachTag) {
    // Supplements legt der Nutzer mit Uhrzeit selbst an, wie eigene Erinnerungen.
    const istFest = (m) => m.art === "eigene" || m.art === "eigencheck" || m.art === "nachfrage" || m.art === "supplements";
    const fest = tagListe.filter(istFest);
    const rest = tagListe.filter((m) => !istFest(m))
      .sort((a, b) => rang(b) - rang(a) || minuten(a.uhrzeit) - minuten(b.uhrzeit))
      .slice(0, MAX_JE_TAG);
    const belegt = fest.map((m) => minuten(m.uhrzeit));
    const behalten = [];
    for (const m of rest) {
      const t0 = minuten(m.uhrzeit);
      let gesetzt = null;
      // Erst nach hinten, dann bei wichtigen Mitteilungen (Rang 5 und höher)
      // auch nach vorn: der Abend ging sonst verloren, wenn eine eigene
      // Erinnerung zehn Minuten danach lag.
      const versuche = [0, 1, 2, 3, ...(rang(m) >= 5 ? [-1, -2] : [])];
      for (const schritt of versuche) {
        if (gesetzt !== null) break;
        const t = t0 + schritt * MIN_ABSTAND_MIN;
        if (t < 0 || t > spaetestens(tag)) continue;
        if (belegt.every((b) => Math.abs(b - t) >= MIN_ABSTAND_MIN)) gesetzt = t;
      }
      if (gesetzt === null) continue;
      belegt.push(gesetzt);
      if (gesetzt === t0) behalten.push(m);
      // Über Mitternacht gehört die Mitteilung zum nächsten Kalendertag.
      else if (gesetzt >= 1440) behalten.push({ ...m, tag: tagPlus(m.tag, 1), uhrzeit: uhrzeitAus(gesetzt) });
      else behalten.push({ ...m, uhrzeit: uhrzeitAus(gesetzt) });
    }
    aus.push(...fest, ...behalten);
  }
  return aus;
}

/* Diese kommen zur gewählten Zeit, egal was im Kalender steht. */
const FEST = new Set(["eigene", "eigencheck", "supplements", "morgen", "nachfrage", "runterfahren", "vorausblick", "ueberschneidung"]);

/**
 * Keine Frage mitten in einen Termin. "Hattest du heute fünf Minuten für
 * dich" kam um 21 Uhr, mitten im Training von 20 bis 22 Uhr. Jetzt wartet sie
 * bis zehn Minuten nach dem Ende. Wäre das zu nah am Schlafen, entfällt sie.
 * Blöcke über drei Stunden sind Arbeit, da bleibt alles, wie es ist.
 */
export function ausTerminHeraus(m, termine, profil, spaetestens) {
  if (FEST.has(m.art)) return m;
  const basis = new Date(`${m.tag}T00:00:00`).getTime();
  const wochentag = new Date(`${m.tag}T12:00:00`).getDay();
  const imKalender = termine.filter((t) => !t.ganztags && !t.frei && t.bis - t.von <= 3 * 3600000)
    .map((t) => ({ von: Math.round((t.von - basis) / 60000), bis: Math.round((t.bis - basis) / 60000), training: TRAINING_TITEL.test(t.titel || "") }));
  const amTag = imKalender.filter((t) => t.von >= 0 && t.von < 1440);
  const ausPlan = amTag.some((t) => t.training) ? [] : (profil.sessions || [])
    .filter((s) => Number(s.weekday) === wochentag && /^\d{1,2}:\d{2}$/.test(String(s.startsAt || "")))
    .map((s) => ({ von: minuten(s.startsAt), bis: minuten(s.startsAt) + (Number(s.minutes) || 60) }));
  const belegt = [...amTag, ...ausPlan].sort((a, b) => a.von - b.von);
  let t = minuten(m.uhrzeit);
  const start = t;
  for (const b of belegt) if (t >= b.von && t < b.bis) t = b.bis + 10;
  if (t === start) return m;
  return t > spaetestens(m.tag) || t >= 1440 ? null : { ...m, uhrzeit: uhrzeitAus(t) };
}

/**
 * Das Training, das gerade in daevo läuft, als Block für `ausTerminHeraus`:
 * zwischen zwei Sätzen fragt niemand nach dem Stresslevel. Gerechnet mit 90
 * Minuten ab Beginn, mindestens noch 30 ab jetzt. Endet es früher, plant die
 * App beim Beenden neu.
 */
function laufenderBlock(store, jetzt) {
  const von = laeuftSeit(store, jetzt.tag);
  if (!von) return [];
  const nun = new Date(`${jetzt.tag}T${jetzt.uhrzeit || "00:00"}:00`).getTime();
  return [{ von, bis: Math.min(von + 3 * 3600000, Math.max(von + 90 * 60000, nun + 30 * 60000)), titel: "Training" }];
}

/** Steht an diesem Tag ab dieser Uhrzeit noch ein Training an, im Kalender oder im Profil? */
export function trainingKommtNoch(store, tag, uhrzeit) {
  return nochGeplant({ heute: tag, abMinute: minuten(uhrzeit), profil: store.getProfile() || {}, termine: store.getKalender?.().termine || [] }).length > 0;
}

export function mitteilungsPlan({ store, jetzt, luecke = null, ziel = null, vorausblicke = [] }) {
  const profil = store.getProfile();
  const aus = store.getSettings().mitteilungenAus || {};
  const plan = [];

  const eigene = store.getSettings().eigeneErinnerungen || [];
  const termine = store.getKalender?.().termine || [];
  for (let i = 0; i < TAGE_VORAUS; i++) {
    const tag = tagPlus(jetzt.tag, i);
    for (const e of eigene) {
      if (!erinnerungAmTag(e, tag)) continue;
      // Ohne Profil gibt es keine Schlafenszeit. Eine Erinnerung, die daran
      // hängt, fällt dann aus, statt auf eine geratene Uhrzeit zu rutschen.
      const rand = profil ? randMitKalender(profil, tag, termine) : null;
      const uhrzeit = e.bezug ? (rand ? erinnerungUhrzeit(e, rand) : null) : e.uhrzeit;
      if (!uhrzeit) continue;
      plan.push({ id: `eigene-${e.id}-${tag}`, tag, uhrzeit, titel: "Erinnerung", text: e.text, art: "eigene" });
    }
    // Eigene Check-ins: Tag und Uhrzeit hat der Nutzer selbst gesetzt.
    for (const b of eigeneAmTag(store, tag)) {
      plan.push({ id: `eigencheck-${b.id}-${tag}`, tag, uhrzeit: b.uhrzeit, titel: b.titel, text: `Dein Check-in ist dran: ${b.fragen.length} ${b.fragen.length === 1 ? "Frage" : "Fragen"}.`, art: "eigencheck" });
    }
    // Supplements: eine Mitteilung je Uhrzeit mit allem, was dann dran ist, nur
    // für die mit Erinnerung. Die Einnahmen des Tages stehen auf der Seite. Was
    // dort schon abgehakt ist, fehlt in der Mitteilung.
    const genommen = store.getSettings().supplementsGenommen?.[tag] ?? [];
    for (const g of supplementsNachZeit(supplementsBereinigen(store.getSettings().supplements).filter((x) => x.erinnern && !genommen.includes(x.id)))) {
      plan.push({ id: `supp-${g.zeit.replace(":", "")}-${tag}`, tag, uhrzeit: g.zeit, titel: "Supplements", text: gruppeText(g), art: "supplements" });
    }
    // An drei Abenden der Woche: ist alles eingetragen? Heute entfällt sie,
    // wenn schon drei Mahlzeiten oder 90 Prozent der Kalorien dastehen. Für spätere Tage kennt niemand den
    // Stand, deshalb behauptet der Text nichts.
    if (!aus.impulse && erfassenAmWochentag(wochentagVon(tag)) && !(i === 0 && tagSchonErfasst(store, tag))) {
      const e = erfassenAnstoss(tag);
      plan.push({ id: `erfassen-${tag}`, tag, uhrzeit: ERFASSEN_UHRZEIT, titel: e.titel, text: e.text, art: "erfassen", kategorie: "essen" });
    }
    if (!aus.impulse) {
      const lage = i === 0 ? impulsLage(store, tag) : null;
      for (const impuls of impulseFuerTag(tag)) {
        if (lage && !impulsNoetig(impuls.art, lage)) continue;
        // Mittwochs um 18 Uhr fragt der Zwischencheck selbst nach dem Stress.
        if (impuls.art === "stress" && stressFragtDerBogen(store, tag)) continue;
        // Eine Frage bekommt "Antworten": auf der Uhr und am Sperrbildschirm
        // tippt oder diktiert man die Antwort, ohne die App zu öffnen. Ohne
        // das stand auf der Uhr nur "Schließen" unter der Frage.
        // Die festen Uhrzeiten gelten für einen Tag, der um 7 beginnt. Wer
        // 2 Stunden oder mehr davon abweicht (Nachtschicht), bekommt sie
        // um denselben Abstand verschoben, sonst kommt "Mittagessen
        // ausgefallen?" mitten im Schlaf oder gar nicht.
        const versatz = profil ? minuten(tagesrandFuer(profil, tag).wakeTime) - 420 : 0;
        const verschoben = Math.abs(versatz) >= 120 ? minuten(impuls.at) + versatz : minuten(impuls.at);
        const impulsTag = verschoben >= 1440 ? tagPlus(tag, 1) : tag;
        const impulsZeit = uhrzeitAus(verschoben);
        plan.push({ id: `impuls-${impuls.art}-${tag}`, tag: impulsTag, uhrzeit: impulsZeit, titel: impuls.titel, text: impuls.text, art: impuls.art, ...(KATEGORIE_IMPULS[impuls.art] ? { kategorie: KATEGORIE_IMPULS[impuls.art] } : impuls.frage ? { kategorie: "frage" } : {}) });
      }
    }
    // Am Tag nach einem Krafttraining: wo zieht es? Die Antwort ist ein Tipp auf
    // die Muskelkarte. Nur für heute und morgen, denn weiter weiss niemand,
    // ob trainiert wurde.
    if (!aus.muskelkater && i < 2 && katerFrageDran(store, tag)) {
      const auf = profil ? minuten(tagesrandFuer(profil, tag).wakeTime) : 420;
      plan.push({
        id: `muskelkater-${tag}`, tag, uhrzeit: uhrzeitAus(Math.min(1380, auf + 180)),
        titel: "Wo hast du Muskelkater?", text: "Gestern war Krafttraining. Tipp die Muskeln an, dann weiß daevo, was wieder belastbar ist.", art: "muskelkater",
      });
    }
    if (!aus.morgen && profil) {
      // Eine halbe Stunde nach der Aufstehzeit dieses Tages. Ist der
      // Check-in heute schon gemacht, kommt die Mitteilung nicht.
      const gemacht = i === 0 && (store.getDay(tag).checkins || []).some((c) => c.kind === "morning" && c.morgen);
      // Morgens Fitheit 1 oder 2: mittags fragt daevo nach, ob trainiert wird.
      const heuteMorgen = i === 0 ? (store.getDay(tag).checkins || []).filter((c) => c.kind === "morning" && c.morgen).pop() : null;
      // Wer inzwischen trainiert hat, hat die Frage beantwortet.
      if (heuteMorgen && !heuteMorgen.nachgefragt && nachfrageNoetig(heuteMorgen.morgen) && !heuteTrainiert(store, tag)) {
        const um = nachfrageUhrzeit(tagesrandFuer(profil, tag).wakeTime);
        plan.push({
          id: `nachfrage-${tag}`, tag, uhrzeit: um,
          titel: "Wie geht es dir jetzt?",
          text: trainingKommtNoch(store, tag, um) ? "Davon hängt ab, ob heute Training dran ist. Eine Zahl reicht." : "Heute Morgen ging es dir nicht gut. Eine Zahl reicht.",
          art: "nachfrage",
        });
      }
      const mittag = new Date(`${tag}T12:00:00`).getTime();
      const frei = feiertag(tag, termine.filter((t) => t.ganztags && t.von <= mittag && t.bis > mittag).map((t) => String(t.titel || "")));
      if (!gemacht) {
        plan.push({
          id: `morgen-${tag}`, tag, uhrzeit: morgenUhrzeit(tagesrandFuer(profil, tag).wakeTime),
          titel: frei ? `Heute ist ${frei}` : "Guten Morgen",
          text: frei ? "Feiertag. Mach nur das Nötigste, der Rest kann auf freie Tage." : "Wie hast du geschlafen? Vier Fragen, dann plant daevo deinen Tag.", art: "morgen",
        });
      }
    }
    // Mittwoch Zwischenstand, Sonntag Rückblick, eine halbe Stunde nach dem
    // Check-in derselben Tage. Der Text steht nicht in der Mitteilung: sie ist
    // Tage im Voraus geplant, die Zahlen wären beim Ankommen alt. Gerechnet
    // wird beim Antippen.
    const rueckblick = rueckblickArt(tag);
    if (!aus.rueckblick && rueckblick) {
      plan.push({
        id: `rueckblick-${tag}`, tag, uhrzeit: rueckblick === "woche" ? "20:00" : "18:30",
        titel: rueckblick === "woche" ? "Dein Wochenrückblick" : "Zwischenstand zur Wochenmitte",
        text: rueckblick === "woche" ? "Wie lief deine Woche? Zahlen, was gut lief, was besser geht und dein Fokus für nächste Woche."
          : "Montag bis heute: was läuft, was fehlt und worauf du bis Sonntag achtest.",
        art: "rueckblick",
      });
    }
    // Der Wochenbogen, Mittwoch und Sonntag. Vorher kam er nur als Web Push
    // über den Worker und in der iPhone App gar nicht. Ist er heute schon
    // abgeschickt, kommt nichts.
    const bogen = CHECKIN_BOEGEN.find((b) => b.wochentag === new Date(`${tag}T12:00:00`).getDay());
    const bogenFertig = bogen && (store.getCheckinBoegen?.() || []).some((b) => b.bogen === bogen.id && b.tag === tag);
    if (!aus.wochencheck && bogen && !bogenFertig) {
      plan.push({
        id: `wochencheck-${tag}`, tag, uhrzeit: bogen.uhrzeit, titel: "Check-in",
        text: bogen.id === "woche" ? "Dein Wochenbogen ist dran: wie war die Woche? Zwei Minuten." : "Zwischencheck zur Wochenmitte: Energie, Laune, Stress. Eine Minute.",
        art: "wochencheck", bogen: bogen.id,
      });
    }
    // Liegt der Nutzer laut Abendroutine schon im Bett, kommt nichts mehr.
    if (!aus.runterfahren && profil && !store.getSettings().abend?.[tag]?.zuBett) {
      // Die Abendroutine, 90 Minuten vor der Schlafenszeit dieses Tages, mit
      // Wochentag, Ausnahmen und SLEEP im Kalender. Ein Tipp öffnet das
      // Blatt mit dem Ablauf, siehe abend.js. Vorher kamen 45 Minuten vorher
      // nur zwei Sätze, und für Lüften, Supplements und Lesen war es da zu spät.
      const { sleepTime } = randMitKalender(profil, tag, termine);
      const p = abendplan(sleepTime, randMitKalender(profil, tagPlus(tag, 1), termine).wakeTime, spaeterTerminFuer(profil, tag, termine));
      // Liegt die Schlafenszeit nach Mitternacht (kleiner als die Aufstehzeit),
      // gehört der Abend noch zu diesem Tag und die Mitteilung kann auf den
      // nächsten Kalendertag fallen: 01:30 Schlafen, 90 Minuten davor, ist 00:00.
      const wakeMin = minuten(randMitKalender(profil, tag, termine).wakeTime);
      let abs = minuten(p.start);
      // Der Abend beginnt nie vor Mittag: eine frühere Uhrzeit liegt nach Mitternacht.
      if (abs <= wakeMin || abs < 720) abs += 1440;
      const rollt = abs >= 1440;
      plan.push({
        id: `runterfahren-${tag}`,
        tag: rollt ? tagPlus(tag, 1) : tag,
        uhrzeit: uhrzeitAus(rollt ? abs - 1440 : abs),
        titel: "Dein Abend",
        text: `Um ${(p.schritte.find((s) => s.id === "handy") ?? p.schritte[0]).uhrzeit} Handy weg, um ${p.schlafenszeit} schlafen. Das sind ${stundenText(p.schlafMinuten)} bis zu deinem Wecker.`,
        art: "runterfahren",
      });
    }
  }

  // Am Abend vor einem Tag, an dem etwas vorzubereiten ist: vorkochen,
  // Training verlegen, früh los. Der Text kommt aus `vorausblick` im Kern,
  // gerechnet aus Kalender und Profil.
  for (const v of vorausblicke) {
    // Eine Überschneidung kommt immer, unabhängig von der Bereichswahl, und hat einen eigenen Schalter.
    const art = v.art === "ueberschneidung" ? "ueberschneidung" : "vorausblick";
    if (aus[art] || (art === "vorausblick" && aus.vorausblick)) continue;
    {
      // Der Text ist beim Planen festgelegt, iOS führt zur Zustellung keinen
      // Code aus. Termine und Fokus stehen deshalb nur drin, wenn die
      // Mitteilung bald kommt. Sonst steht ein Termin, den der Nutzer
      // inzwischen eingetragen hat, nicht darin, und die Mitteilung nennt
      // den falschen ersten Termin. Das Tippen rechnet immer neu.
      const frisch = minutenBis(jetzt, v) <= FRISCH_MIN;
      plan.push({
        id: `voraus-${v.tag}`, tag: v.tag, uhrzeit: v.uhrzeit,
        titel: frisch ? v.titel : (art === "ueberschneidung" ? "Zwei Termine überschneiden sich" : "Dein Blick auf morgen"),
        text: frisch ? v.text
          : art === "ueberschneidung"
            ? "Beim letzten Abgleich lagen zwei Termine für morgen übereinander. Tipp darauf, dann prüfe ich es mit deinem aktuellen Kalender."
            : "Termine und Fokus für morgen liegen bereit. Tipp darauf, dann rechne ich sie mit deinem aktuellen Kalender.",
        art, kategorie: "frage",
      });
    }
  }

  if (ziel && !aus.impulse) {
    plan.push({ id: `ziel-${ziel.tag}`, tag: ziel.tag, uhrzeit: ZIEL_UHRZEIT, titel: ziel.titel, text: ziel.text, art: "ziel" });
  }

  if (luecke) {
    // Der Zustelltag steht an der Lücke selbst: neu berechnet, wanderte sie
    // bei jedem Öffnen nach 18 Uhr auf den nächsten Tag.
    const tag = luecke.tag ?? (minuten(jetzt.uhrzeit) < minuten(LUECKE_UHRZEIT) ? jetzt.tag : tagPlus(jetzt.tag, 1));
    plan.push({ id: `luecke-${tag}`, tag, uhrzeit: LUECKE_UHRZEIT, titel: luecke.titel, text: luecke.text, art: "luecke", kategorie: "luecke" });
  }

  // An einem Ruhetag (Training im Morgen Check-in gestrichen, oder krank
  // geantwortet) entfallen Lücke, Shake, Energie, Stress und die Frage nach
  // der Pause. Alles andere (Protein, Trinken, Abend, Morgen, Rückblick,
  // eigene Erinnerungen, Nachfrage) bleibt.
  // Gilt für jeden geplanten Tag nach derselben Regel, nicht nur für heute.
  if (profil) {
    const still = new Set(["luecke", "ziel", "shake", "energie", "stress", "pause"]);
    const ruhe = new Map();
    for (let i = plan.length - 1; i >= 0; i--) {
      if (!still.has(plan[i].art)) continue;
      if (!ruhe.has(plan[i].tag)) ruhe.set(plan[i].tag, ruhephase(store, plan[i].tag));
      if (ruhe.get(plan[i].tag)) plan.splice(i, 1);
    }
  }

  // Nach einem belastenden Gespräch (Modus psyche, `belastetBis`) kommen
  // nur Mitteilungen, die nie stören. Ein Eiweiss Impuls oder eine Frage nach
  // dem Training einen Abend nach einem Gespräch über Scham wäre Lärm.
  const belastetBis = store.getSettings()?.belastetBis ?? 0;
  if (belastetBis > Date.now()) {
    const bleibt = new Set(["eigene", "eigencheck", "nachfrage", "supplements", "runterfahren", "kalender", "morgen", "antwort"]);
    // Nur was vor dem Ende der 24 Stunden liegt: spätere Tage planen wieder alles.
    const vorEnde = (m) => new Date(`${m.tag}T${m.uhrzeit}:00`).getTime() < belastetBis;
    for (let i = plan.length - 1; i >= 0; i--) if (!bleibt.has(plan[i].art) && vorEnde(plan[i])) plan.splice(i, 1);
  }

  // Nichts ausser einer selbst gesetzten Erinnerung kommt ausserhalb der
  // Wachzeit dieses Tages. Wer um 11 aufsteht, braucht um 9 keinen Eiweiss
  // Impuls, und nach der Schlafenszeit fragt niemand nach der Energie.
  const imWachfenster = (m) => {
    if (m.art === "eigene" || m.art === "eigencheck" || m.art === "supplements" || !profil) return true;
    const rand = randMitKalender(profil, m.tag, termine);
    const von = minuten(rand.wakeTime);
    let bis = minuten(rand.sleepTime);
    if (bis <= von) bis += 1440;
    const t = minuten(m.uhrzeit);
    // Das Ende gehört nicht mehr dazu: um die Schlafenszeit kommt nichts.
    if ((t >= von && t < bis) || (t + 1440 >= von && t + 1440 < bis)) return true;
    // Nach Mitternacht gehört die Zeit noch zum Wachfenster des Vortags.
    const vortag = randMitKalender(profil, tagPlus(m.tag, -1), termine);
    const vVon = minuten(vortag.wakeTime);
    let vBis = minuten(vortag.sleepTime);
    if (vBis <= vVon) vBis += 1440;
    return t + 1440 >= vVon && t + 1440 < vBis;
  };

  const einstellungen = store.getSettings();
  const spaetestens = (tag) => {
    if (!profil) return 1380;
    const rand = randMitKalender(profil, tag, termine);
    const von = minuten(rand.wakeTime);
    let bis = minuten(rand.sleepTime);
    if (bis <= von) bis += 1440;
    return bis - 60;
  };
  const belegteZeit = [...termine, ...laufenderBlock(store, jetzt)];
  const ausgewichen = plan.map((m) => (profil ? ausTerminHeraus(m, belegteZeit, profil, spaetestens) : m)).filter(Boolean);
  return entzerren(ausgewichen
    .filter((m) => mitteilungErlaubt(einstellungen, m.art))
    .filter(imWachfenster), spaetestens)
    .filter((m) => m.tag > jetzt.tag || minuten(m.uhrzeit) > minuten(jetzt.uhrzeit))
    .sort((a, b) => `${a.tag} ${a.uhrzeit}`.localeCompare(`${b.tag} ${b.uhrzeit}`))
    // Wenn gekürzt werden muss, gehen eigene Erinnerungen vor, dann die
    // Lücke. Eine vergessene Tablette wiegt schwerer als ein Trinkimpuls,
    // und die Lücke ist die einzige Mitteilung, die etwas über diesen
    // Nutzer sagt.
    .sort((a, b) => rang(b) - rang(a))
    .slice(0, MAX_GEPLANT)
    .sort((a, b) => `${a.tag} ${a.uhrzeit}`.localeCompare(`${b.tag} ${b.uhrzeit}`));
}

/**
 * Die Lücke für den Plan. Einmal gefunden, bleibt sie im Plan, bis sie
 * zugestellt ist oder wieder trainiert wurde. Ohne das fiele sie beim nächsten
 * Öffnen am selben Tag heraus, denn dann gilt sie als schon gefragt.
 *
 * Ist die Uhrzeit der Frage vorbei, ist sie zugestellt und wird nicht noch
 * einmal geplant. Vorher blieb sie bis gestern gültig und rutschte bei jedem
 * Öffnen nach 18 Uhr auf den nächsten Abend: drei Tage hintereinander, obwohl
 * die Regel sagt, nie an zwei Tagen kurz hintereinander. Der Zustelltag steht
 * an der Lücke, und bei einem späteren Tag zählt der Titel einen Tag mehr.
 */
export function lueckeFuerPlan(store, heute, uhrzeit = "00:00") {
  // Wer krank ist oder das Training gestrichen hat, wird nicht gefragt.
  if (ruhephase(store, heute)) {
    if (store.getSettings().lueckeGeplant) store.setSettings({ ...store.getSettings(), lueckeGeplant: null });
    return null;
  }
  const geplant = store.getSettings().lueckeGeplant;
  if (geplant) {
    const zugestellt = geplant.tag < heute || (geplant.tag === heute && minuten(uhrzeit) >= minuten(LUECKE_UHRZEIT));
    // Seit dem Planen trainiert, in der App, in Health oder im Kalender? Dann
    // ist die Frage erledigt.
    const weitere = new Set(trainingsTageAusQuellen(store, heute));
    let trainiert = false;
    for (let t = geplant.seit || geplant.tag; t <= heute; t = tagPlus(t, 1)) {
      if ((store.getDay(t).trainings || []).length || weitere.has(t)) { trainiert = true; break; }
    }
    if (zugestellt || trainiert) {
      store.setSettings({ ...store.getSettings(), lueckeGeplant: null });
      if (trainiert) return null;
    } else {
      return trainingKommtNoch(store, geplant.tag, LUECKE_UHRZEIT) ? null : geplant;
    }
  }
  const neu = lueckeAusSpeicher(store, heute);
  if (!neu) return null;
  const tag = minuten(uhrzeit) < minuten(LUECKE_UHRZEIT) ? heute : tagPlus(heute, 1);
  // Um 18 Uhr zu fragen, warum kein Training war, während um 20 Uhr eins im
  // Kalender steht, ist die falsche Frage zur falschen Zeit.
  if (trainingKommtNoch(store, tag, LUECKE_UHRZEIT)) return null;
  const einheiten = store.getProfile()?.sessions?.length ?? 0;
  const lueckeTag = lueckeFuerTag(neu, tag === heute ? 0 : 1, einheiten);
  lueckeGefragtMerken(store, tag);
  const gemerkt = { tag, seit: heute, tageOhne: lueckeTag.tageOhne, titel: lueckeTag.titel, text: lueckeTag.text };
  store.setSettings({ ...store.getSettings(), lueckeGeplant: gemerkt });
  return gemerkt;
}

/**
 * Der Anstoß zum Ziel, wenn drei Tage lang kein Training zu sehen war.
 *
 * Höchstens einmal in sieben Tagen, `settings.zielAm`. Wie bei der Lücke steht
 * der Zustelltag an der geplanten Mitteilung selbst, sonst wanderte sie bei
 * jedem Öffnen nach 18:45 auf den nächsten Tag. Hat der Nutzer seit dem
 * Planen trainiert, oder ist er krank oder hat das Training gestrichen, fällt
 * sie weg. Ohne ein einziges Training in den 60 Tagen davor kommt nichts: das
 * wäre keine Lücke, sondern keine Datenlage.
 */
export function zielFuerPlan(store, heute, uhrzeit = "00:00") {
  const s = store.getSettings();
  if (s.mitteilungenAus?.impulse) return null;
  if (ruhephase(store, heute)) {
    if (s.zielGeplant) store.setSettings({ ...s, zielGeplant: null });
    return null;
  }
  const quellen = new Set(trainingsTageAusQuellen(store, heute));
  const trainiertAm = (t) => (store.getDay(t).trainings || []).length > 0 || quellen.has(t);
  const geplant = s.zielGeplant;
  if (geplant) {
    const zugestellt = geplant.tag < heute || (geplant.tag === heute && minuten(uhrzeit) >= minuten(ZIEL_UHRZEIT));
    let trainiert = false;
    for (let t = geplant.seit || geplant.tag; t <= heute; t = tagPlus(t, 1)) {
      if (trainiertAm(t)) { trainiert = true; break; }
    }
    if (zugestellt || trainiert) {
      store.setSettings({ ...store.getSettings(), zielGeplant: null });
      if (trainiert) return null;
    } else {
      return trainingKommtNoch(store, geplant.tag, ZIEL_UHRZEIT) ? null : geplant;
    }
  }
  const tageZwischen = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);
  if (s.zielAm && tageZwischen(s.zielAm, heute) < ZIEL_ABSTAND_TAGE) return null;
  if (trainiertAm(heute)) return null;
  for (let i = 1; i <= ZIEL_TAGE_OHNE; i++) if (trainiertAm(tagPlus(heute, -i))) return null;
  let hatte = false;
  for (let i = ZIEL_TAGE_OHNE + 1; i <= 60; i++) if (trainiertAm(tagPlus(heute, -i))) { hatte = true; break; }
  if (!hatte) return null;
  const tag = minuten(uhrzeit) < minuten(ZIEL_UHRZEIT) ? heute : tagPlus(heute, 1);
  if (trainingKommtNoch(store, tag, ZIEL_UHRZEIT)) return null;
  const { titel, text } = zielAnstoss(warumAusNotizen(store.getMemories?.() || []));
  const gemerkt = { tag, seit: heute, titel, text };
  store.setSettings({ ...store.getSettings(), zielGeplant: gemerkt, zielAm: tag });
  return gemerkt;
}

/**
 * Knöpfe direkt an der Mitteilung. Wer ans Trinken erinnert wird, tippt
 * 0,5 Liter und ist fertig, wer ans Essen erinnert wird, tippt oder diktiert
 * es. Die Knöpfe stehen in `MitteilungenPlugin.swift`, auf der Uhr dieselben.
 */
const KATEGORIE_IMPULS = { trinken: "trinken", protein: "essen", shake: "essen" };

/** Summe eines Nährwerts über alles, was an diesem Tag eingetragen ist. */
const summe = (d, feld) => (d.meals || []).flatMap((m) => m.entries || []).reduce((s, e) => s + (Number(e[feld]) || 0), 0);

/** "Ist alles eingetragen?" ist beantwortet: drei Mahlzeiten oder 90 Prozent des Kalorienziels. */
function tagSchonErfasst(store, tag) {
  if (impulsLage(store, tag).mahlzeiten.length >= 3) return true;
  const profil = store.getProfile();
  return Boolean(profil) && summe(store.getDay(tag), "kcal") >= macroTargets(profil).kcal * 0.9;
}

/** Der Zwischencheck am Mittwoch enthält die Frage nach dem Stress. */
function stressFragtDerBogen(store, tag) {
  const s = store.getSettings();
  return wochentagVon(tag) === CHECKIN_BOEGEN.find((b) => b.id === "mitte").wochentag
    && !s.mitteilungenAus?.wochencheck && mitteilungErlaubt(s, "wochencheck");
}

/** Was heute schon eingetragen ist, für `impulsNoetig`. */
export function impulsLage(store, tag) {
  const d = store.getDay(tag);
  const profil = store.getProfile();
  const beantwortet = store.getSettings().impulsBeantwortet || {};
  return {
    mahlzeiten: ohneKleineZusaetze(d.meals).filter((m) => (m.entries || []).length).map((m) => String(m.at || "")),
    wasserMl: Number(d.waterMl) || 0,
    wasserZielMl: profil ? waterTargetMl(profil) : undefined,
    proteinG: summe(d, "proteinG"),
    proteinZielG: profil ? macroTargets(profil).proteinG : undefined,
    checkins: (d.checkins || []).map((c) => c.kind),
    beantwortet: Object.keys(beantwortet).filter((art) => beantwortet[art] === tag),
  };
}

/** Welche Impulse heute schon erledigt sind. Geht an den Push Worker, damit er sie auslässt. */
export function erledigtHeute(store, tag) {
  const arten = erledigteImpulse(impulsLage(store, tag));
  if (stressFragtDerBogen(store, tag) && !arten.includes("stress")) arten.push("stress");
  return { tag, arten };
}

/** Gibt dem nativen Teil, was daevo schon weiss. Eine App ohne diesen Aufruf (älterer Build) plant trotzdem. */
export async function trainingStandSenden({ aufruf, store, tag }) {
  try { await aufruf("Mitteilungen", "stand", trainingStand(store, tag)); } catch { /* älterer Build der iPhone App */ }
}

/** Plant alles neu bei iOS. Gibt die Zahl der geplanten Mitteilungen zurück. */
export async function mitteilungenPlanen({ aufruf, store, jetzt, vorausblicke = [] }) {
  const settings = store.getSettings();
  if (!settings.mitteilungenGefragt) {
    const { erlaubt } = await aufruf("Mitteilungen", "berechtigen");
    store.setSettings({ ...store.getSettings(), mitteilungenGefragt: true, mitteilungenErlaubt: Boolean(erlaubt) });
  }
  const plan = mitteilungsPlan({ store, jetzt, luecke: lueckeFuerPlan(store, jetzt.tag, jetzt.uhrzeit), ziel: zielFuerPlan(store, jetzt.tag, jetzt.uhrzeit), vorausblicke });
  await trainingStandSenden({ aufruf, store, tag: jetzt.tag });
  await aufruf("Mitteilungen", "planen", { eintraege: plan });
  return plan.length;
}
