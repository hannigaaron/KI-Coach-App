import { bereichVon } from "./balance.js";
import { gedenkArt, geburtstagsName, istGanztagsartig } from "./gedenktage.js";
import type { Termin } from "./ical.js";
import { uhrzeit } from "./ical.js";
import type { MacroTargets, UserProfile } from "./types.js";
import { tagesrandFuer } from "./tagesrand.js";

/**
 * Den Tag lesen, nicht nur anzeigen.
 *
 * Ein Kalender allein coacht niemanden. Was hier passiert: aus den Terminen
 * werden die Lücken, aus den Lücken werden Essensfenster, und aus dem
 * Verhältnis von Terminen zu Schlafzeit werden die Sätze, die ein Coach am
 * Vorabend sagen würde.
 *
 * Alles hier ist gerechnet, nichts geraten. Jede Empfehlung hängt an einer
 * Zahl aus dem Kalender oder aus dem Profil. Das Sprachmodell bekommt das
 * Ergebnis und formuliert es, es erfindet keine Zeiten dazu.
 */

export interface Luecke {
  von: number;
  bis: number;
  minuten: number;
}

export interface Essensfenster {
  /** Wievielte Mahlzeit des Tages. */
  nummer: number;
  /** Empfohlener Zeitpunkt. */
  um: number;
  /** Wie viel Zeit dafür da ist. */
  minuten: number;
  /** Was in diese Mahlzeit gehört, in Gramm Protein. */
  proteinG: number;
  kcal: number;
  /** Warum genau hier. */
  grund: string;
}

export interface Tagesablauf {
  tag: string;
  /** Termine des Tages, ohne ganztägige. */
  termine: Termin[];
  /** Ganztägige Einträge ohne Geburtstage und Feiertage. */
  ganztags: Termin[];
  /** Namen derer, die an diesem Tag Geburtstag haben. Feiertage stehen nirgends. */
  geburtstage: string[];
  /** Wach von, wach bis, aus dem Profil. */
  wachVon: number;
  wachBis: number;
  /** Wie viel des Wachtags verplant ist, zwischen 0 und 1. */
  auslastung: number;
  /** Minuten, die im Kalender belegt sind. */
  belegtMinuten: number;
  luecken: Luecke[];
  /** Der längste freie Block, für Arbeit, die Konzentration braucht. */
  fokusblock: Luecke | null;
  essensfenster: Essensfenster[];
  /** Termine, die als Training gelesen werden. */
  training: Termin[];
  /** Was auffällt. Jede Zeile mit Grund. */
  hinweise: string[];
}

/** Wie lange eine Mahlzeit im Alltag mindestens braucht. */
const MIN_ESSEN_MINUTEN = 20;
/** Ab hier ist ein freier Block für konzentrierte Arbeit brauchbar. */
const MIN_FOKUS_MINUTEN = 60;

/**
 * Was als eigenes Training zählt.
 *
 * Nicht jede Zeile mit "Training" im Titel. Dieser Nutzer ist Trainer: "Rolf
 * pt Studio" und "Athletiktraining" sind seine Arbeit, nicht seine Einheit.
 * Die Unterscheidung steht schon im Balance Board, deshalb wird sie hier
 * benutzt statt ein zweites Mal gebaut. Alles, was nicht in den Bereich
 * Fitness fällt, ist kein eigenes Training.
 */
function istTraining(titel: string): boolean {
  return bereichVon(titel) === "fitness";
}

/**
 * Wertet einen Tag aus.
 *
 * `jetzt` ist der Bezugspunkt für "der Tag ist schon halb rum". Der Aufrufer
 * gibt ihn mit, damit sich das Ergebnis testen lässt.
 */
export function tagesablauf(params: {
  tag: string;
  termine: Termin[];
  profile: UserProfile;
  ziele: MacroTargets;
  mahlzeiten?: number;
}): Tagesablauf {
  const { tag, profile, ziele } = params;
  const mahlzeiten = Math.max(2, Math.min(6, params.mahlzeiten ?? 4));

  // Die Zeiten dieses Tages, nicht die aus dem Profil. Wer im Schichtdienst
  // arbeitet, hat an keinem Tag dieselben Ränder, und eine falsche Wachzeit
  // verschiebt jede freie Lücke und jede Mahlzeit.
  const rand = tagesrandFuer(profile, tag);
  const wachVon = zeitAmTag(tag, rand.wakeTime);
  // Geht jemand nach Mitternacht ins Bett, endet der Wachtag am nächsten Tag.
  const rohBis = zeitAmTag(tag, rand.sleepTime);
  // Nach Mitternacht über die Ortszeit des Folgetags, nicht mit 24 Stunden
  // addieren: an den Tagen der Zeitumstellung läge das Ende sonst eine Stunde daneben.
  const naechster = (() => { const d = new Date(`${tag}T12:00:00`); d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; })();
  const wachBis = rohBis > wachVon ? rohBis : zeitAmTag(naechster, rand.sleepTime);

  // Derselbe Termin aus zwei Kalendern, etwa ein Feiertag in iCloud und in
  // Google, steht sonst doppelt da und zählt doppelt in der Auslastung.
  const gesehen = new Set<string>();
  const alle = params.termine
    .filter((t) => !istSchlafMarker(t.titel))
    .filter((t) => {
      const k = `${t.titel.trim().toLowerCase()}|${t.ganztags ? new Date(t.von).toDateString() : t.von}|${t.ganztags ? "" : t.bis}`;
      if (gesehen.has(k)) return false;
      gesehen.add(k);
      return true;
    })
    .sort((a, b) => a.von - b.von);
  // Geburtstage und Feiertage sind keine Termine und keine Aufgaben. Feiertage
  // fallen ganz weg, Geburtstage stehen als Namen am Ende des Briefings.
  const art = (t: Termin) => t.art ?? gedenkArt(t);
  const geburtstage = [...new Set(alle.filter((t) => art(t) === "geburtstag").map((t) => geburtstagsName(t.titel)).filter(Boolean))];
  const ohneGedenk = alle.filter((t) => !art(t));
  const ganztags = ohneGedenk.filter((t) => istGanztagsartig(t)).map((t) => ({ ...t, ganztags: true }));
  const termine = ohneGedenk.filter((t) => !istGanztagsartig(t));

  const belegt = verschmelze(termine.map((t) => ({ von: t.von, bis: t.bis })));
  const belegtImWachfenster = belegt
    .map((b) => ({ von: Math.max(b.von, wachVon), bis: Math.min(b.bis, wachBis) }))
    .filter((b) => b.bis > b.von);
  const belegtMinuten = Math.round(
    belegtImWachfenster.reduce((s, b) => s + (b.bis - b.von), 0) / 60000,
  );
  const wachMinuten = Math.max(1, Math.round((wachBis - wachVon) / 60000));

  const luecken = freieBloecke(belegtImWachfenster, wachVon, wachBis);
  const fokusblock = luecken
    .filter((l) => l.minuten >= MIN_FOKUS_MINUTEN)
    .sort((a, b) => b.minuten - a.minuten)[0] ?? null;

  const training = termine.filter((t) => istTraining(t.titel));
  const essensfenster = verteileMahlzeiten({ luecken, wachVon, wachBis, mahlzeiten, ziele, training });

  const hinweise = pruefe({
    tag, termine, ganztags, wachVon, wachBis, luecken, training, profile, belegtMinuten, wachMinuten,
  });

  return {
    tag,
    termine,
    ganztags,
    geburtstage,
    wachVon,
    wachBis,
    auslastung: Math.min(1, belegtMinuten / wachMinuten),
    belegtMinuten,
    luecken,
    fokusblock,
    essensfenster,
    training,
    hinweise,
  };
}

/**
 * Ein Eintrag wie "SLEEP" oder "Schlafen" ist kein Termin, sondern die
 * Schlafenszeit im Kalender. Als Termin gezählt, meldete der Tag "endet 66
 * Minuten nach deiner Schlafenszeit" und legte die letzte Mahlzeit davor.
 * Nur der ganze Titel zählt, "Schlafcoaching mit Kunde" bleibt ein Termin.
 */
export function istSchlafMarker(titel: string): boolean {
  const kern = String(titel ?? "").replace(/[^\p{L}\s]/gu, "").trim().toLowerCase();
  return /^(sleep|schlaf|schlafen|schlafenszeit|bett|bettzeit|ins bett|nachtruhe|bedtime)$/.test(kern);
}

/**
 * Die Schlafenszeit eines Abends aus dem Kalender, wenn dort ein Eintrag wie
 * "SLEEP" steht. Wer sie so plant, plant sie je Tag, und eine Erinnerung
 * "eine Stunde vor dem Schlafen" soll dann an genau diesem Abend kommen und
 * nicht zur Zeit aus dem Profil. Gezählt wird ein Beginn zwischen 15 Uhr und
 * 5 Uhr früh danach, denn eine Nacht beginnt auch nach Mitternacht.
 */
export function schlafenszeitAusKalender(termine: { titel: string; von: number; ganztags?: boolean }[], tagIso: string): string | null {
  const von = new Date(`${tagIso}T15:00:00`).getTime();
  const bis = von + 14 * 3600_000;
  const treffer = (termine ?? [])
    .filter((t) => !t.ganztags && istSchlafMarker(t.titel) && t.von >= von && t.von < bis)
    .sort((a, b) => a.von - b.von)[0];
  if (!treffer) return null;
  const d = new Date(treffer.von);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function zeitAmTag(tagIso: string, hhmm: string): number {
  const [h, m] = (hhmm || "00:00").split(":");
  // Ortszeit setzen statt Millisekunden addieren, sonst liegt alles an den
  // beiden Tagen der Zeitumstellung eine Stunde daneben.
  const d = new Date(`${tagIso}T00:00:00`);
  d.setMinutes(Number(h) * 60 + Number(m));
  return d.getTime();
}

/** Ueberlappende Termine zu Blöcken zusammenfassen. Sonst zählt Zeit doppelt. */
function verschmelze(bloecke: { von: number; bis: number }[]): { von: number; bis: number }[] {
  const sortiert = bloecke.slice().sort((a, b) => a.von - b.von);
  const out: { von: number; bis: number }[] = [];
  for (const b of sortiert) {
    const letzter = out[out.length - 1];
    if (letzter && b.von <= letzter.bis) letzter.bis = Math.max(letzter.bis, b.bis);
    else out.push({ ...b });
  }
  return out;
}

function freieBloecke(belegt: { von: number; bis: number }[], von: number, bis: number): Luecke[] {
  const out: Luecke[] = [];
  let zeiger = von;
  for (const b of belegt) {
    if (b.von > zeiger) out.push(luecke(zeiger, b.von));
    zeiger = Math.max(zeiger, b.bis);
  }
  if (zeiger < bis) out.push(luecke(zeiger, bis));
  return out.filter((l) => l.minuten >= 5);
}

function luecke(von: number, bis: number): Luecke {
  return { von, bis, minuten: Math.round((bis - von) / 60000) };
}

/**
 * Verteilt die Mahlzeiten auf den Tag.
 *
 * Die Regel dahinter ist einfach und bewährt: gleichmässige Abstände über den
 * Wachtag, Protein gleichmässig auf die Mahlzeiten, und keine Mahlzeit dort,
 * wo ein Termin steht. Liegt der rechnerische Zeitpunkt in einem Termin, wandert
 * er in die nächste Lücke, die lang genug ist.
 *
 * Um ein Training herum wird verschoben: die Mahlzeit davor rückt vor den
 * Start, damit nicht auf leeren Magen trainiert wird, die danach so bald wie
 * möglich hinter das Ende.
 */
function verteileMahlzeiten(params: {
  luecken: Luecke[];
  wachVon: number;
  wachBis: number;
  mahlzeiten: number;
  ziele: MacroTargets;
  training: Termin[];
}): Essensfenster[] {
  const { luecken, wachVon, wachBis, mahlzeiten, ziele, training } = params;
  const brauchbar = luecken.filter((l) => l.minuten >= MIN_ESSEN_MINUTEN);
  if (brauchbar.length === 0) return [];

  // Erste Mahlzeit eine Stunde nach dem Aufstehen, letzte zwei Stunden vor dem
  // Schlafen. Dazwischen gleichmässig.
  const ersteZeit = wachVon + 60 * 60000;
  const letzteZeit = Math.max(ersteZeit, wachBis - 2 * 60 * 60000);
  const abstand = mahlzeiten > 1 ? (letzteZeit - ersteZeit) / (mahlzeiten - 1) : 0;

  const proteinJe = Math.round(ziele.proteinG / mahlzeiten);
  const kcalJe = Math.round(ziele.kcal / mahlzeiten);

  // Erst die Wunschzeiten, dann die Trainings dazwischenfunken lassen, dann
  // erst in die Lücken legen. In dieser Reihenfolge, weil sonst die Mahlzeit
  // vor dem Training schon woanders liegt und sich nicht mehr verschieben lässt.
  const wuensche: { um: number; grund: string }[] = [];
  for (let i = 0; i < mahlzeiten; i++) {
    wuensche.push({ um: ersteZeit + abstand * i, grund: "gleichmässiger Abstand über den Tag" });
  }

  for (const t of training) {
    const ziel = t.von - 90 * 60000;
    // Die letzte Mahlzeit, die vor dem Training liegen könnte. Ohne eine solche
    // Mahlzeit ginge er leer ins Training, und das ist der häufigste Grund für
    // eine schlechte Einheit.
    let index = -1;
    let abstandBest = Infinity;
    for (let i = 0; i < wuensche.length; i++) {
      const w = wuensche[i]!;
      if (w.um > t.von) continue;
      const d = Math.abs(w.um - ziel);
      if (d < abstandBest) { abstandBest = d; index = i; }
    }
    if (index >= 0 && ziel > ersteZeit) {
      wuensche[index] = { um: ziel, grund: `90 Minuten vor ${t.titel}, damit du nicht leer reingehst` };
    }
  }

  const out: Essensfenster[] = [];
  const belegteFenster: number[] = [];
  for (const wunsch of wuensche.sort((a, b) => a.um - b.um)) {
    const platz = naechsterPlatz(brauchbar, wunsch.um, belegteFenster);
    if (platz === null) continue;
    belegteFenster.push(platz);
    const verschoben = Math.abs(platz - wunsch.um) > 10 * 60000;
    out.push({
      nummer: out.length + 1,
      um: platz,
      minuten: brauchbar.find((l) => platz >= l.von && platz <= l.bis)?.minuten ?? MIN_ESSEN_MINUTEN,
      proteinG: proteinJe,
      kcal: kcalJe,
      grund: verschoben
        ? "in die nächste freie Lücke geschoben, weil zur Wunschzeit ein Termin steht"
        : wunsch.grund,
    });
  }
  return out.sort((a, b) => a.um - b.um).map((e, i) => ({ ...e, nummer: i + 1 }));
}

/** Sucht den Zeitpunkt in einer Lücke, der dem Wunsch am nächsten liegt. */
function naechsterPlatz(luecken: Luecke[], wunsch: number, schonBelegt: number[]): number | null {
  let bester: number | null = null;
  let abstand = Infinity;
  for (const l of luecken) {
    const kandidat = Math.min(Math.max(wunsch, l.von + 5 * 60000), l.bis - 5 * 60000);
    if (kandidat < l.von || kandidat > l.bis) continue;
    if (schonBelegt.some((b) => Math.abs(b - kandidat) < 60 * 60000)) continue;
    const d = Math.abs(kandidat - wunsch);
    if (d < abstand) { abstand = d; bester = Math.round(kandidat); }
  }
  return bester;
}

/**
 * Was am Tag auffällt.
 *
 * Jeder Hinweis nennt die Zahl, auf der er beruht. Ein Coach, der sagt "dein
 * Tag ist zu voll", ohne zu sagen wie voll, sagt nichts.
 */
function pruefe(p: {
  tag: string;
  termine: Termin[];
  ganztags: Termin[];
  wachVon: number;
  wachBis: number;
  luecken: Luecke[];
  training: Termin[];
  profile: UserProfile;
  belegtMinuten: number;
  wachMinuten: number;
}): string[] {
  const hinweise: string[] = [];
  const erster = p.termine[0];
  const letzter = p.termine[p.termine.length - 1];

  if (erster && erster.von < p.wachVon) {
    const minuten = Math.round((p.wachVon - erster.von) / 60000);
    hinweise.push(
      `${erster.titel} beginnt um ${uhrzeit(erster.von)}, das sind ${minuten} Minuten vor deiner Aufstehzeit ` +
      `${tagesrandFuer(p.profile, p.tag).wakeTime}. Entweder heute früher aufstehen oder den Termin schieben.`,
    );
  }

  if (letzter && letzter.bis > p.wachBis) {
    const minuten = Math.round((letzter.bis - p.wachBis) / 60000);
    hinweise.push(
      `${letzter.titel} endet um ${uhrzeit(letzter.bis)}, also ${minuten} Minuten nach deiner Schlafenszeit ` +
      `${tagesrandFuer(p.profile, p.tag).sleepTime}. Rechne mit ${minuten} Minuten weniger Schlaf oder verschieb den Morgen.`,
    );
  }

  const quote = p.belegtMinuten / p.wachMinuten;
  if (quote >= 0.7) {
    hinweise.push(
      `${p.belegtMinuten} von ${p.wachMinuten} Wachminuten sind verplant, das sind ${Math.round(quote * 100)} Prozent. ` +
      "An so einem Tag hältst du keine neuen Vorhaben. Halte die Mindeststandards und mehr nicht.",
    );
  }

  // Geprüft wird die Ueberschneidung mit dem Mittagsfenster, nicht die
  // Anfangsstunde der Lücke. Eine Lücke, die um 15 Uhr beginnt, hilft mittags
  // nicht, hätte aber eine Prüfung auf die Startstunde bestanden.
  const mittagVon = new Date(`${p.tag}T11:00:00`).getTime();
  const mittagBis = new Date(`${p.tag}T15:00:00`).getTime();
  const mittags = p.luecken.filter((l) => {
    const ueberschneidung = Math.min(l.bis, mittagBis) - Math.max(l.von, mittagVon);
    return ueberschneidung >= MIN_ESSEN_MINUTEN * 60000;
  });
  if (mittags.length === 0 && p.termine.length > 0) {
    hinweise.push(
      "Zwischen 11 und 15 Uhr hast du keine Lücke von 20 Minuten. Nimm dir heute etwas Vorbereitetes mit, " +
      "sonst fällt die Mahlzeit aus und der Abend wird zu groß.",
    );
  }

  for (const t of p.training) {
    const davor = p.termine.filter((x) => x.bis <= t.von && t.von - x.bis < 45 * 60000);
    if (davor.length > 0) {
      hinweise.push(
        `Vor ${t.titel} um ${uhrzeit(t.von)} liegen weniger als 45 Minuten Puffer. ` +
        "Essen und Anfahrt gehen sich da nicht aus. Iss die Mahlzeit davor früher.",
      );
    }
    const spaet = new Date(t.bis).getHours();
    if (spaet >= 21) {
      hinweise.push(
        `${t.titel} endet um ${uhrzeit(t.bis)}. Nach spätem Training braucht der Puls Zeit. ` +
        `Rechne damit, dass du nicht um ${tagesrandFuer(p.profile, p.tag).sleepTime} schläfst, und plan den nächsten Morgen entsprechend.`,
      );
    }
  }

  if (p.termine.length === 0 && p.ganztags.length === 0) {
    hinweise.push("Heute steht nichts im Kalender. Ein leerer Tag zerfällt ohne Plan. Setz dir drei feste Blöcke.");
  }

  return hinweise;
}

/**
 * Was vom Tag noch übrig ist.
 *
 * Für die Priorisierung am Nachmittag: wie viel Zeit steht bis zur
 * Schlafenszeit noch frei, und wie viel war heute schon belegt. Das zweite ist
 * ein Näherungswert für gearbeitete Zeit. Ein Termin ist nicht immer Arbeit,
 * aber es ist die einzige Zahl, die die App wirklich hat, und sie steht in
 * jeder Begründung dabei.
 */
export function restDesTages(a: Tagesablauf, jetzt: number): {
  freieMinuten: number;
  belegtBisJetzt: number;
  restMinuten: number;
} {
  const bis = a.wachBis;
  const von = Math.max(a.wachVon, Math.min(jetzt, bis));
  const frei = a.luecken
    .map((l) => Math.max(0, Math.min(l.bis, bis) - Math.max(l.von, von)))
    .reduce((s, ms) => s + ms, 0);
  const belegt = a.termine
    .map((t) => Math.max(0, Math.min(t.bis, jetzt) - Math.max(t.von, a.wachVon)))
    .reduce((s, ms) => s + ms, 0);
  return {
    freieMinuten: Math.round(frei / 60000),
    belegtBisJetzt: Math.round(belegt / 60000),
    restMinuten: Math.max(0, Math.round((bis - von) / 60000)),
  };
}

/**
 * Sucht im Kalender die Einheiten, die wirklich regelmässig stattfinden.
 *
 * Der Trainingsplan im Profil ist gepflegt oder nicht. Der Kalender ist die
 * Wirklichkeit. Wenn dienstags um 19 Uhr seit sechs Wochen Volleyball steht,
 * dann ist das der Plan, egal was im Profil eingetragen ist.
 *
 * Erkannt wird über Wochentag und Startzeit auf eine Viertelstunde genau. Zwei
 * Vorkommen reichen nicht, sonst wird aus einem Nachholtermin ein fester
 * Wochentermin. Ab drei gilt es als Serie.
 */
export function trainingsplanAusKalender(
  termine: Termin[],
  mindestVorkommen = 3,
): { weekday: number; startsAt: string; minutes: number; titel: string; vorkommen: number }[] {
  const gruppen = new Map<string, { von: number; dauer: number; titel: string }[]>();
  for (const t of termine) {
    if (t.ganztags || !istTraining(t.titel)) continue;
    const d = new Date(t.von);
    const viertel = Math.round((d.getHours() * 60 + d.getMinutes()) / 15) * 15;
    const schluessel = `${d.getDay()}|${viertel}`;
    const liste = gruppen.get(schluessel) ?? [];
    liste.push({ von: t.von, dauer: t.bis - t.von, titel: t.titel });
    gruppen.set(schluessel, liste);
  }

  const out: { weekday: number; startsAt: string; minutes: number; titel: string; vorkommen: number }[] = [];
  for (const [schluessel, liste] of gruppen) {
    if (liste.length < mindestVorkommen) continue;
    const [tagRoh, minutenRoh] = schluessel.split("|");
    const minuten = Number(minutenRoh);
    const dauer = Math.round(liste.reduce((s, e) => s + e.dauer, 0) / liste.length / 60000);
    out.push({
      weekday: Number(tagRoh),
      startsAt: `${String(Math.floor(minuten / 60)).padStart(2, "0")}:${String(minuten % 60).padStart(2, "0")}`,
      minutes: Math.max(15, Math.round(dauer / 5) * 5),
      titel: liste[0]!.titel,
      vorkommen: liste.length,
    });
  }
  return out.sort((a, b) => a.weekday - b.weekday || a.startsAt.localeCompare(b.startsAt));
}

/**
 * Der Tag in Worten, für den Prompt und für die Anzeige.
 *
 * Bewusst als Text und nicht als Tabelle: der Coach soll daraus reden können,
 * ohne die Zahlen umzuformen.
 */
/**
 * `essen` ersetzt die gleichmässige Aufteilung, wenn der Aufrufer die
 * Mahlzeiten aus `tagesessen` hat: mit Rezept, Training und dem, was schon
 * gegessen ist.
 */
export function tagesablaufText(a: Tagesablauf, essen?: string): string {
  const zeilen: string[] = [];
  zeilen.push(`Tag ${a.tag}. Wach von ${uhrzeit(a.wachVon)} bis ${uhrzeit(a.wachBis)}.`);

  if (a.ganztags.length) {
    zeilen.push(`Ganztägig: ${a.ganztags.map((t) => t.titel).join(", ")}.`);
  }
  if (a.geburtstage.length) zeilen.push(`Geburtstag: ${a.geburtstage.join(", ")}. Gratulieren nicht vergessen, ganz am Ende des Tages erwähnen.`);

  if (a.termine.length === 0) {
    zeilen.push("Keine Termine mit Uhrzeit.");
  } else {
    zeilen.push("Termine:");
    for (const t of a.termine) {
      zeilen.push(`- ${uhrzeit(t.von)} bis ${uhrzeit(t.bis)} ${t.titel}${t.ort ? `, ${t.ort}` : ""}`);
    }
    zeilen.push(`Verplant: ${a.belegtMinuten} Minuten, ${Math.round(a.auslastung * 100)} Prozent des Wachtags.`);
  }

  if (a.fokusblock) {
    zeilen.push(
      `Längster freier Block: ${uhrzeit(a.fokusblock.von)} bis ${uhrzeit(a.fokusblock.bis)}, ` +
      `${a.fokusblock.minuten} Minuten.`,
    );
  }

  if (essen) {
    zeilen.push("Vorschlag für die Mahlzeiten:", essen);
  } else if (a.essensfenster.length) {
    zeilen.push("Vorschlag für die Mahlzeiten:");
    for (const e of a.essensfenster) {
      zeilen.push(`- ${uhrzeit(e.um)} etwa ${e.kcal} kcal und ${e.proteinG} g Protein, ${e.grund}`);
    }
  }

  if (a.hinweise.length) {
    zeilen.push("Was auffällt:");
    for (const h of a.hinweise) zeilen.push(`- ${h}`);
  }

  return zeilen.join("\n");
}

/** Kurzfassung über mehrere Tage, für den Blick auf die Woche. */
export function wochenText(ablaeufe: Tagesablauf[]): string {
  const mitTerminen = ablaeufe.filter((a) => a.termine.length + a.ganztags.length > 0);
  if (mitTerminen.length === 0) {
    return "In den nächsten Tagen steht nichts im Kalender. Entweder ist die Woche wirklich frei, "
      + "oder der Kalender ist nicht mehr aktuell. Im Profil unter Verbindungen lädst du ihn neu.";
  }

  // Der Satz vorneweg ist der eigentliche Wert. Sieben Zeilen mit Datum und
  // Minutenzahl beantworten keine Frage, sie schieben die Arbeit auf den
  // Leser. Was zählt: wie voll ist die Woche, welcher Tag ist der harte, und
  // wo liegt der längste zusammenhängende Block.
  const belegt = ablaeufe.reduce((sum, a) => sum + a.belegtMinuten, 0);
  const anzahl = ablaeufe.reduce((sum, a) => sum + a.termine.length + a.ganztags.length, 0);
  const vollster = [...ablaeufe].sort((a, b) => b.belegtMinuten - a.belegtMinuten)[0];
  const laengster = [...ablaeufe]
    .filter((a) => a.fokusblock)
    .sort((a, b) => (b.fokusblock?.minuten ?? 0) - (a.fokusblock?.minuten ?? 0))[0];

  const kopf: string[] = [
    `${anzahl} ${anzahl === 1 ? "Termin" : "Termine"} in ${ablaeufe.length} Tagen, zusammen ${dauer(belegt)}.`,
  ];
  if (vollster && vollster.belegtMinuten > 0) {
    kopf.push(`Am vollsten ist ${tagName(vollster.tag)} mit ${dauer(vollster.belegtMinuten)}.`);
  }
  if (laengster && laengster.fokusblock) {
    kopf.push(
      `Der längste freie Block liegt ${tagName(laengster.tag)} von `
      + `${uhrzeit(laengster.fokusblock.von)} bis ${uhrzeit(laengster.fokusblock.bis)}.`,
    );
  }

  // Danach die Tage, aber nur die mit Terminen. Eine Zeile "nichts im
  // Kalender" trägt keine Information und drängt die Tage weg, die eine
  // tragen.
  const zeilen: string[] = [];
  for (const a of mitTerminen) {
    const n = a.termine.length + a.ganztags.length;
    const teile = [`${tagName(a.tag)}: ${n} ${n === 1 ? "Termin" : "Termine"}`];
    if (a.belegtMinuten > 0) teile.push(dauer(a.belegtMinuten));
    if (a.training.length) teile.push(`Training ${a.training.map((t) => uhrzeit(t.von)).join(", ")}`);
    if (a.fokusblock && a.fokusblock.minuten >= 90) {
      teile.push(`frei ${uhrzeit(a.fokusblock.von)} bis ${uhrzeit(a.fokusblock.bis)}`);
    }
    zeilen.push(teile.join(", ") + ".");
  }

  const leer = ablaeufe.length - mitTerminen.length;
  const fuss = leer > 0 ? `\n\nOhne Termin: ${leer} ${leer === 1 ? "Tag" : "Tage"}.` : "";
  return `${kopf.join(" ")}\n\n${zeilen.join("\n")}${fuss}`;
}

/** Wochentag und Datum, so wie man es sagt. */
function tagName(tag: string): string {
  const d = new Date(`${tag}T12:00:00`);
  return `${d.toLocaleDateString("de-DE", { weekday: "long" })}, ${d.getDate()}.${d.getMonth() + 1}.`;
}

/**
 * Minuten als Dauer, wie ein Mensch sie nennt.
 *
 * "180 Minuten verplant" rechnet der Leser jedes Mal selbst um. Unter einer
 * Stunde bleiben Minuten stehen, dort ist die Umrechnung unnötig.
 */
function dauer(minuten: number): string {
  if (minuten < 60) return `${minuten} Minuten`;
  const h = Math.floor(minuten / 60);
  const m = minuten % 60;
  if (m === 0) return `${h} ${h === 1 ? "Stunde" : "Stunden"}`;
  return `${h}:${String(m).padStart(2, "0")} Stunden`;
}
