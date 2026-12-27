import { foldUmlauts } from "./memory.js";
import { aufgabenRang, type Aufgabe } from "./aufgaben.js";
import { tagVerschieben } from "./tagwahl.js";

/**
 * Feiertage: nur das Nötigste, der Rest wandert auf freie Zeit danach.
 *
 * Wunsch des Nutzers: wer sonst volle Tage hat, soll am Feiertag nicht die
 * ganze Liste vor sich haben. Verschoben wird nie still. Die App zeigt, was
 * nötig ist, und verteilt den Rest erst auf einen Tipp oder einen Satz.
 */

/** Ostersonntag nach der Gaußschen Osterformel in der Fassung von Lichtenberg. */
function ostern(jahr: number): string {
  const k = Math.floor(jahr / 100), m = 15 + Math.floor((3 * k + 3) / 4) - Math.floor((8 * k + 13) / 25), s = 2 - Math.floor((3 * k + 3) / 4);
  const a = jahr % 19, d = (19 * a + m) % 30, r = Math.floor((d + Math.floor(a / 11)) / 29), og = 21 + d - r;
  const sz = 7 - ((jahr + Math.floor(jahr / 4) + s) % 7), oe = 7 - ((og - sz) % 7);
  return new Date(Date.UTC(jahr, 2, og + oe)).toISOString().slice(0, 10);
}

/** Feiertage, die nur in manchen Bundesländern gelten. Sie zählen, wenn sie im Kalender des Nutzers stehen. */
const REGIONAL = /^(heilige drei koenige|internationaler frauentag|fronleichnam|mariae himmelfahrt|weltkindertag|reformationstag|allerheiligen|buss- und bettag|buss und bettag|ostersonntag|pfingstsonntag)\b/;

/**
 * Der Name des Feiertags oder null. Die neun bundesweiten sind gerechnet, die
 * regionalen kommen aus ganztägigen Einträgen im Kalender: das Bundesland
 * fragt daevo nicht ab.
 */
export function feiertag(tag: string, ganztaegig: string[] = []): string | null {
  const jahr = Number(tag.slice(0, 4));
  const fest: Record<string, string> = {
    "01-01": "Neujahr", "05-01": "Tag der Arbeit", "10-03": "Tag der Deutschen Einheit", "12-25": "1. Weihnachtstag", "12-26": "2. Weihnachtstag",
  };
  if (fest[tag.slice(5)]) return fest[tag.slice(5)]!;
  const o = ostern(jahr);
  for (const [n, name] of [[-2, "Karfreitag"], [1, "Ostermontag"], [39, "Christi Himmelfahrt"], [50, "Pfingstmontag"]] as const) if (tagVerschieben(o, n) === tag) return name;
  return ganztaegig.find((t) => REGIONAL.test(foldUmlauts(t.toLowerCase())))?.replace(/\s*\(.*\)$/, "") ?? null;
}

export interface FreierTag { tag: string; freieMinuten: number; termine: number; feiertag?: boolean }
export interface Feiertagsplan {
  /** Was heute wirklich sein muss. */
  noetig: Aufgabe[];
  /** Der Rest, jeder mit seinem neuen Tag. */
  rest: { aufgabe: Aufgabe; tag: string }[];
}

/** Mehr als zwei Stunden und drei verschobene Aufgaben bekommt kein Tag dazu. Regel der App. */
const MAX_MINUTEN = 120;
const MAX_JE_TAG = 3;

/**
 * Teilt die offenen Aufgaben in nötig und Rest.
 *
 * Nötig ist, was heute fällig ist, und Wichtiges, das überfällig ist oder vor
 * dem nächsten Arbeitstag fällig wird. Der Rest geht auf den ersten Tag mit
 * Luft, nie auf einen Feiertag oder Sonntag und nie hinter die eigene Frist.
 */
export function feiertagsplan(aufgaben: Aufgabe[], heute: string, tage: FreierTag[]): Feiertagsplan {
  const offen = aufgaben.filter((a) => !a.erledigt && !(a.ab && a.ab > heute))
    .sort((x, y) => aufgabenRang(y, heute) - aufgabenRang(x, heute));
  const moeglich = tage.filter((t) => t.tag > heute && !t.feiertag && new Date(`${t.tag}T12:00:00Z`).getUTCDay() !== 0);
  const naechster = moeglich[0]?.tag ?? tagVerschieben(heute, 1);
  const muss = (a: Aufgabe) => Boolean(a.faellig) && (a.faellig === heute || (a.wichtigkeit >= 3 && a.faellig! < naechster) || (a.faellig! > heute && a.faellig! < naechster));
  const noetig = offen.filter(muss);
  const last = new Map(moeglich.map((t) => [t.tag, { minuten: 0, zahl: 0 }]));
  for (const a of aufgaben) {
    const l = !a.erledigt ? last.get((a.ab && a.ab > heute ? a.ab : a.faellig && a.faellig > heute ? a.faellig : "")!) : undefined;
    if (l) { l.minuten += a.minuten; l.zahl++; }
  }
  const rest = offen.filter((a) => !muss(a)).map((aufgabe) => {
    const bis = aufgabe.faellig && aufgabe.faellig > heute ? aufgabe.faellig : null;
    const erlaubt = moeglich.filter((t) => !bis || t.tag <= bis);
    const passt = erlaubt.find((t) => {
      const l = last.get(t.tag)!;
      return l.zahl < MAX_JE_TAG && l.minuten + aufgabe.minuten <= Math.max(MAX_MINUTEN, aufgabe.minuten) && l.minuten + aufgabe.minuten <= t.freieMinuten;
    });
    // Nirgends Luft: dorthin, wo bisher am wenigsten liegt, statt gar nicht.
    const ziel = passt ?? [...erlaubt].sort((x, y) => last.get(x.tag)!.minuten - last.get(y.tag)!.minuten)[0];
    const tag = ziel?.tag ?? naechster;
    const l = last.get(tag);
    // Was schon mit Frist an diesem Tag zählt, zählt nicht doppelt.
    if (l && aufgabe.faellig !== tag) { l.minuten += aufgabe.minuten; l.zahl++; }
    return { aufgabe, tag };
  });
  return { noetig, rest };
}

/** Der Hinweis für Liste, Briefing und Chat. `volleTage` sind die Termine der Woche drumherum. */
export function feiertagText(name: string, plan: Feiertagsplan, termineWoche = 0, wort = "heute"): string {
  const Wort = wort === "heute" || wort === "morgen" ? wort.charAt(0).toUpperCase() + wort.slice(1) : `Am ${wort.charAt(0).toUpperCase()}${wort.slice(1)}`;
  const dann = wort === "heute" || wort === "morgen" ? wort : "an dem Tag";
  const woche = termineWoche >= 10 ? ` Rundherum stehen ${termineWoche} Termine, die Pause hast du dir verdient.` : " Der Rest des Tages gehört dir.";
  if (!plan.noetig.length) return `${Wort} ist Feiertag: ${name}. Nichts davon muss ${dann} sein.${woche}`;
  const n = plan.noetig.length;
  return `${Wort} ist Feiertag: ${name}. Mach nur das Nötigste, das ${n === 1 ? "ist eine Aufgabe" : `sind ${n} Aufgaben`}.${woche}`;
}
