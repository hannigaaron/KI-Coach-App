import type { Termin } from "./ical.js";
import { uhrzeit } from "./ical.js";
import { freienPlatzFinden, PUFFER_MIN } from "./kalenderplan.js";
import type { Tagesablauf } from "./tagesablauf.js";
import { tagesrandFuer } from "./tagesrand.js";
import type { TrainingSession, UserProfile } from "./types.js";

/**
 * Der Blick auf morgen, am Abend davor.
 *
 * `tagesablauf` liest einen Tag, aber nur, wenn jemand fragt. Ein Coach
 * sagt es am Vorabend von selbst: morgen hast du mittags keine Lücke, koch
 * heute eine Portion mehr. Dein Training um 18:15 liegt auf dem Termin mit
 * dem Kunden, frei wäre 20:00. Genau dann lässt sich noch etwas ändern, am
 * Morgen selbst ist es zu spät zum Vorkochen.
 *
 * Gerechnet, nicht geraten. Jeder Punkt hängt an einer Zahl aus Kalender
 * oder Profil, und es kommt nur etwas, wenn es etwas zu tun gibt. Ein Abend,
 * an dem jeden Tag eine Meldung kommt, wird weggewischt, mitsamt dem Abend,
 * an dem sie zählt.
 */

export type VorausArt = "vorkochen" | "training" | "frueh" | "voll" | "ueberschneidung";

export interface VorausPunkt {
  art: VorausArt;
  text: string;
  /** Wenige Wörter für die Karte im Briefing, was los ist. */
  kurz?: string;
  /** Wenige Wörter, was zu tun ist. Der ganze Satz steht in `text`. */
  tun?: string;
}

export interface Vorausblick {
  /** Der Tag, um den es geht. */
  tag: string;
  punkte: VorausPunkt[];
  /** Kurz für die Mitteilung: der wichtigste Punkt zuerst. */
  titel: string;
  text: string;
}

/** Ab diesem Anteil verplanter Wachzeit gilt ein Tag als voll. Regel der App. */
export const VOLL_AB = 0.6;
/** So lange braucht eine Mahlzeit mindestens. Wie in `tagesablauf`. */
const ESSEN_MIN = 20;

function zeitAmTag(tag: string, hhmm: string): number {
  const [h, m] = (hhmm || "00:00").split(":");
  return new Date(`${tag}T00:00:00`).getTime() + (Number(h) * 60 + Number(m)) * 60000;
}

/**
 * Paare, die sich um mindestens fünf Minuten überlappen. Derselbe Termin aus
 * zwei Kalendern (gleicher Titel, gleicher Beginn) ist keine Überschneidung,
 * und wer direkt hintereinander liegt, überlappt nicht.
 */
export function ueberlappendeTermine<T extends { titel: string; von: number; bis: number; daevo?: boolean; frei?: boolean }>(termine: T[]): Array<[T, T]> {
  // Wie die Wache auf dem iPhone: Einträge von daevo selbst, als frei markierte
  // und Blöcke ab zwölf Stunden (Dienst, Seminar, Dienstreise) zählen nicht.
  const liste = termine.filter((t) => !(t.daevo && !/training/i.test(t.titel)) && !t.frei && t.bis - t.von < 12 * 3600000).sort((x, y) => x.von - y.von);
  const paare: Array<[T, T]> = [];
  for (let i = 0; i < liste.length; i++) {
    for (let j = i + 1; j < liste.length; j++) {
      const a = liste[i]!, b = liste[j]!;
      if (b.von >= a.bis) break;
      if (a.titel === b.titel && a.von === b.von) continue;
      if (Math.min(a.bis, b.bis) - b.von >= 5 * 60000) paare.push([a, b]);
    }
  }
  return paare;
}

/** Typografische Anführungszeichen im Titel würden die Textmuster der Mitteilung zerreissen. */
function q(titel: string): string {
  return titel.replace(/[„“”"]/g, "'");
}

function wochentag(tag: string): number {
  return new Date(`${tag}T12:00:00`).getDay();
}

function dauerText(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} Minuten`;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} Stunden`;
}

/** Ob eine Lücke ein Zeitfenster um mindestens `min` Minuten berührt. */
function hatLuecke(a: Tagesablauf, von: string, bis: string, min: number): boolean {
  const f0 = zeitAmTag(a.tag, von);
  const f1 = zeitAmTag(a.tag, bis);
  return a.luecken.some((l) => Math.min(l.bis, f1) - Math.max(l.von, f0) >= min * 60000);
}

const ART_NAME: Record<string, string> = {
  strength: "Krafttraining", cardio: "Ausdauer", team_sport: "Mannschaftssport", mobility: "Mobilität",
};

/**
 * Was für morgen ansteht. `morgen` ist der fertig gelesene Tag, `termine` der
 * ganze Kalender, damit ein Ausweichplatz gefunden werden kann.
 *
 * Null heisst: nichts zu tun. Dann kommt auch keine Mitteilung.
 */
export function vorausblick(p: {
  morgen: Tagesablauf;
  termine: Termin[];
  profile: UserProfile;
  /**
   * Von wann aus gesprochen wird. "morgen" ist der Vorabend, "heute" das
   * Morgenbriefing: dann heisst es nicht "koch heute Abend vor", sondern
   * "nimm dir etwas mit".
   */
  fuer?: "morgen" | "heute";
  /** Wort für einen anderen Tag, etwa "Freitag" oder "übermorgen": ersetzt "morgen" in den Sätzen. */
  tagName?: string;
}): Vorausblick | null {
  const { morgen, termine, profile } = p;
  const heute = p.fuer === "heute";
  const wort = heute ? "heute" : (p.tagName?.trim() || "morgen");
  const tag = wort;
  const Tag = wort[0]!.toUpperCase() + wort.slice(1);
  // Ohne einen einzigen Termin weiss der Kalender nichts über morgen. Ein
  // leerer Tag ist hier keine Aussage, ein nicht verbundener Kalender auch
  // nicht.
  if (!morgen.termine.length) return null;
  const punkte: VorausPunkt[] = [];

  // Essen. Mittag zwischen 11 und 15 Uhr, Abend zwischen 17 und 21 Uhr.
  const ohneMittag = !hatLuecke(morgen, "11:00", "15:00", ESSEN_MIN);
  const ohneAbend = !hatLuecke(morgen, "17:00", "21:00", ESSEN_MIN + 10);
  if (ohneMittag && ohneAbend) {
    punkte.push({
      art: "vorkochen",
      text: heute
        ? "Heute hast du weder mittags noch abends eine Lücke zum Essen. Pack dir zwei Mahlzeiten ein, bevor du losgehst."
        : `${Tag} hast du weder mittags noch abends eine Lücke zum Essen. Koch heute Abend doppelt und pack `
          + "zwei Portionen ein, sonst fallen beide Mahlzeiten aus und der späte Abend wird zu groß.",
      kurz: "Keine Lücke zum Essen",
      tun: heute ? "Zwei Mahlzeiten einpacken" : "Heute Abend doppelt kochen",
    });
  } else if (ohneMittag) {
    punkte.push({
      art: "vorkochen",
      text: heute
        ? "Heute hast du zwischen 11 und 15 Uhr keine 20 Minuten frei. Nimm dir etwas mit oder iss vor 11 Uhr."
        : `${Tag} hast du zwischen 11 und 15 Uhr keine 20 Minuten frei. Koch heute Abend eine Portion mehr `
          + "und nimm sie mit.",
      kurz: "Mittags keine Lücke",
      tun: heute ? "Etwas mitnehmen" : "Eine Portion mehr kochen",
    });
  } else if (ohneAbend) {
    punkte.push({
      art: "vorkochen",
      text: heute
        ? "Heute hast du zwischen 17 und 21 Uhr keine halbe Stunde frei. Iss vorher etwas Richtiges oder nimm dir etwas mit."
        : `${Tag} hast du zwischen 17 und 21 Uhr keine halbe Stunde frei. Bereite das Abendessen heute vor, `
          + `dann steht es ${tag} in fünf Minuten auf dem Tisch.`,
      kurz: "Abends keine Lücke",
      tun: heute ? "Vorher richtig essen" : "Abendessen heute vorbereiten",
    });
  }

  // Training. Steht eins im Kalender, gilt das. Sonst die feste Einheit aus
  // dem Profil, und nur die lässt sich gegen den Kalender prüfen: ein
  // Mannschaftstraining hat eine feste Halle und Uhrzeit, das verschiebt
  // niemand allein.
  if (!morgen.training.length) {
    const einheiten = (profile.sessions || []).filter((s: TrainingSession) =>
      s.weekday === wochentag(morgen.tag) && s.type !== "team_sport" && /^\d{1,2}:\d{2}$/.test(s.startsAt));
    for (const s of einheiten) {
      const von = zeitAmTag(morgen.tag, s.startsAt);
      const bis = von + s.minutes * 60000;
      const puffer = PUFFER_MIN * 60000;
      const stoerer = morgen.termine.find((t) => t.von < bis + puffer && t.bis > von - puffer);
      if (!stoerer) continue;
      const art = ART_NAME[s.type] ?? "Training";
      const platz = freienPlatzFinden({
        termine, profile, wunsch: { minuten: s.minutes, ab: zeitAmTag(morgen.tag, "00:00"), tage: 1, uhrzeit: s.startsAt },
      });
      if (platz) {
        punkte.push({
          art: "training",
          text: `Dein ${art} um ${s.startsAt} liegt ${tag} auf „${q(stoerer.titel)}“. Frei wäre ${uhrzeit(platz.von)} `
            + `bis ${uhrzeit(platz.bis)}. Sag Bescheid, dann trage ich es dort ein.`,
          kurz: `${art} liegt auf „${q(stoerer.titel)}“`,
          tun: `Frei wäre ${uhrzeit(platz.von)} bis ${uhrzeit(platz.bis)}`,
        });
        continue;
      }
      const kurz = Math.min(30, s.minutes);
      const kurzPlatz = freienPlatzFinden({
        termine, profile, wunsch: { minuten: kurz, ab: zeitAmTag(morgen.tag, "00:00"), tage: 1, uhrzeit: s.startsAt },
      });
      punkte.push({
        art: "training",
        text: kurzPlatz
          ? `Für dein ${art} über ${s.minutes} Minuten ist ${tag} kein Platz, „${q(stoerer.titel)}“ liegt um ${s.startsAt}. `
            + `Für ${kurz} Minuten wäre ${uhrzeit(kurzPlatz.von)} frei, nur Grundübungen, unter Training für heute.`
          : `Für dein ${art} ist ${tag} kein Platz, auch keine halbe Stunde. Plan es lieber bewusst auf einen anderen `
            + `Tag, statt es ${tag} ausfallen zu lassen.`,
        kurz: `Kein Platz für ${art}`,
        tun: kurzPlatz ? `${kurz} Minuten ab ${uhrzeit(kurzPlatz.von)}` : "Bewusst auf einen anderen Tag legen",
      });
    }
  }

  // Zwei Termine übereinander, auch ein Training aus dem Kalender auf einem
  // Kundentermin. Das war die Lücke: das Profil wurde gegen den Kalender
  // geprüft, ein schon eingetragenes Training aber nicht, und die Wache auf
  // dem iPhone läuft nur, wann iOS sie weckt. Hier steht es am Vorabend.
  const ueber = ueberlappendeTermine(morgen.termine);
  if (ueber.length) {
    const [a, b] = ueber[0]!;
    const mehr = ueber.length > 1 ? ` Dazu ${ueber.length - 1} weitere Überschneidung${ueber.length > 2 ? "en" : ""}.` : "";
    punkte.unshift({
      art: "ueberschneidung",
      text: `${Tag} überschneiden sich „${q(a.titel)}“ (${uhrzeit(a.von)} bis ${uhrzeit(a.bis)}) und „${q(b.titel)}“ `
        + `(${uhrzeit(b.von)} bis ${uhrzeit(b.bis)}). Ist das gewollt? Sonst sag Bescheid, dann schiebe ich eines davon.${mehr}`,
      kurz: `„${q(a.titel)}“ und „${q(b.titel)}“ überschneiden sich`,
      tun: "Eines verschieben oder bewusst lassen",
    });
  }

  // Früher Start: der erste Termin liegt in der ersten Stunde nach dem
  // Aufstehen oder davor. Dann gehört das Frühstück auf den Abend vorher.
  const rand = tagesrandFuer(profile, morgen.tag);
  const aufstehen = zeitAmTag(morgen.tag, rand.wakeTime);
  // Gedenktage um 00:00 sind schon in `tagesablauf` aus den Terminen
  // genommen, hier steht nur, was wirklich Zeit braucht.
  const erster = morgen.termine[0]!;
  if (erster.von < aufstehen + 60 * 60000) {
    punkte.push({
      art: "frueh",
      text: erster.von < aufstehen
        ? (profile.wechselndeZeiten
          // Bei wechselnden Zeiten ist die Aufstehzeit im Profil eine Schätzung: "vor deiner Aufstehzeit" wäre eine Behauptung.
          ? `${Tag} beginnt „${q(erster.titel)}“ um ${uhrzeit(erster.von)}. Deine Zeiten wechseln, stell den Wecker passend dazu. `
          : `${Tag} beginnt „${q(erster.titel)}“ schon um ${uhrzeit(erster.von)}, vor deiner Aufstehzeit ${rand.wakeTime}. `)
          + (heute ? "Iss unterwegs etwas mit Protein." : "Stell den Wecker früher und geh heute entsprechend früher ins Bett.")
        : `${Tag} beginnt „${q(erster.titel)}“ um ${uhrzeit(erster.von)}, eine Stunde nach dem Aufstehen. `
          + (heute ? "Frühstück zuerst, bevor das Handy dich hat." : "Leg Frühstück und Tasche heute Abend bereit."),
      kurz: `Start um ${uhrzeit(erster.von)}`,
      tun: erster.von < aufstehen
        ? (heute ? "Unterwegs etwas mit Protein" : "Wecker früher, früher ins Bett")
        : (heute ? "Frühstück vor dem Handy" : "Frühstück und Tasche bereitlegen"),
    });
  }

  // Ein voller Tag allein ist eine Zahl und noch keine Aufgabe. Er kommt nur
  // als Einleitung, wenn es dazu etwas zu tun gibt, oder ab 75 Prozent.
  const voll = morgen.auslastung >= VOLL_AB;
  if (voll && (punkte.length || morgen.auslastung >= 0.75)) {
    const wach = Math.round((morgen.wachBis - morgen.wachVon) / 60000);
    punkte.unshift({
      art: "voll",
      text: `${Tag} ist voll: ${dauerText(morgen.belegtMinuten)} von ${dauerText(wach)} Wachzeit sind verplant.`,
      kurz: `${Tag} ist voll`,
      tun: `${dauerText(morgen.belegtMinuten)} von ${dauerText(wach)} verplant`,
    });
  }

  if (!punkte.length) return null;
  const haupt = punkte.find((x) => x.art !== "voll") ?? punkte[0]!;
  const titel = haupt.art === "ueberschneidung" ? "Zwei Termine überschneiden sich"
    : haupt.art === "vorkochen" ? (heute ? "Essen mitnehmen" : "Für morgen vorkochen")
    : haupt.art === "training" ? `Training ${tag}`
    : haupt.art === "frueh" ? `${Tag} geht es früh los`
    : `${Tag} ist voll`;
  return { tag: morgen.tag, punkte, titel, text: haupt.text };
}

/** Alle Punkte als Absatz, für den Coach und die Ansicht. */
export function vorausblickText(v: Vorausblick | null): string {
  if (!v) return "";
  return v.punkte.map((x) => x.text).join(" ");
}

/**
 * Wann die Mitteilung kommt: 20 Uhr, aber spätestens 90 Minuten vor der
 * Schlafenszeit des Abends. Wer um 21:30 schläft, kocht um 20 Uhr nicht mehr.
 */
export function vorausblickUhrzeit(profile: UserProfile, abendTag: string): string {
  const { sleepTime } = tagesrandFuer(profile, abendTag);
  const [h, m] = sleepTime.split(":").map(Number);
  let schlaf = (h ?? 23) * 60 + (m ?? 0);
  // Nach Mitternacht schlafen heisst für diese Rechnung: spät, also 20 Uhr.
  if (schlaf < 12 * 60) schlaf += 24 * 60;
  const min = Math.max(17 * 60, Math.min(20 * 60, schlaf - 90));
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}
