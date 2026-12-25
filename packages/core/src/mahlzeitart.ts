/**
 * Welche Mahlzeit ein Eintrag ist, und wie ein Satz mit mehreren Mahlzeiten
 * zerfällt.
 *
 * Vorher entschied allein die Uhrzeit. Wer abends den ganzen Tag nachtrug,
 * sah Skyr, Shake und Mittagessen als ein Abendessen mit 246 g Protein. Jetzt
 * trägt eine Mahlzeit ihre Art selbst, `art`, und die Uhrzeit ist nur noch
 * die Vermutung, wenn keine dasteht.
 */
import { foldUmlauts } from "./memory.js";
import { artZurUhrzeit } from "./herkunft.js";
import type { MahlzeitArt } from "./verteilung.js";

export const MAHLZEIT_ARTEN: MahlzeitArt[] = ["fruehstueck", "mittagessen", "abendessen", "snack"];

/** Die Zeit, zu der eine Mahlzeit steht, wenn nur ihre Art bekannt ist. Dieselben wie in `essenszeit.ts`. */
const ZEIT: Record<MahlzeitArt, string> = { fruehstueck: "08:00", mittagessen: "12:30", snack: "15:30", abendessen: "19:00" };

const WORT: Array<[MahlzeitArt, RegExp]> = [
  ["snack", /\b(als snack|zum snack|snacks?|zwischendurch|zwischenmahlzeit|nachmittags|am nachmittag|zum nachtisch)\b/],
  ["fruehstueck", /\b(fruehstueck\w*|gefruehstueckt|morgens|am morgen|heute morgen|gestern morgen|heute frueh)\b/],
  ["mittagessen", /\b(mittagessen|mittags|(?:zu|zum|am|heute|gestern) mittag)\b/],
  ["abendessen", /\b(abendessen|abendbrot|abends|(?:zum|am|heute|gestern) abend)\b/],
];

const falten = (t: string) => foldUmlauts(String(t ?? "").toLowerCase());

/** Die Mahlzeit, die im Satz beim Namen genannt ist. Bei mehreren verschiedenen null, dann hilft `mahlzeitenTeilen`. */
export function artAusSatz(satz: string): MahlzeitArt | null {
  const t = falten(satz);
  const arten = WORT.filter(([, re]) => re.test(t)).map(([a]) => a);
  return arten.length === 1 ? arten[0]! : null;
}

export const istMahlzeitArt = (x: unknown): x is MahlzeitArt => MAHLZEIT_ARTEN.includes(x as MahlzeitArt);

/** Die Art einer eingetragenen Mahlzeit: was gewählt ist, sonst was die Uhrzeit nahelegt. */
export function artVon(m: { art?: unknown; at?: string }): MahlzeitArt | null {
  return istMahlzeitArt(m.art) ? m.art : artZurUhrzeit(m.at);
}

/**
 * Die Vermutung für einen neuen Eintrag: das Wort im Satz, sonst die Uhrzeit.
 * Ist die Hauptmahlzeit zu dieser Zeit schon eingetragen und das Neue klein,
 * ist es eher ein Snack als ein zweites Abendessen. 250 kcal ist eine Regel
 * der App.
 */
export function artVermuten(p: {
  satz: string; at: string; kcal: number; vorhanden?: Array<{ art?: unknown; at?: string }>;
}): MahlzeitArt {
  const gesagt = artAusSatz(p.satz);
  if (gesagt) return gesagt;
  const uhr = artZurUhrzeit(p.at) ?? "snack";
  return uhr !== "snack" && p.kcal < 250 && (p.vorhanden ?? []).some((m) => artVon(m) === uhr) ? "snack" : uhr;
}

/**
 * Die Uhrzeit zu einer gewählten Art. Passt die vorhandene schon, bleibt sie,
 * und ein Snack geht zu jeder Zeit. Sonst die feste Zeit der Mahlzeit, aber
 * nie später als `spaetestens`: gegessen ist, was schon passiert ist.
 */
export function zeitZurArt(art: MahlzeitArt, at: string, spaetestens?: string): string {
  if (art === "snack" || artZurUhrzeit(at) === art) return at;
  const zeit = ZEIT[art];
  return spaetestens && zeit > spaetestens ? spaetestens : zeit;
}

/**
 * "Zum Frühstück Skyr, mittags Reis mit Hähnchen" sind zwei Mahlzeiten. Gibt
 * die Stücke in der Reihenfolge des Satzes, bei höchstens einer Mahlzeit den
 * ganzen Satz. Steht die erste Mahlzeit vor dem Essen, gehört alles danach zu
 * ihr, sonst alles davor: "Skyr zum Frühstück, Reis zum Mittag".
 */
export function mahlzeitenTeilen(satz: string): string[] {
  const roh = String(satz ?? "");
  // Umlaute falten ändert die Länge, die Stellen müssen aber im Original stimmen.
  const karte: number[] = [];
  let t = "";
  for (let i = 0; i < roh.length; i++) {
    const g = falten(roh[i]!);
    for (let k = 0; k < g.length; k++) karte.push(i);
    t += g;
  }
  karte.push(roh.length);
  const stellen: Array<{ art: MahlzeitArt; von: number; bis: number }> = [];
  for (const [art, re] of WORT) {
    for (const m of t.matchAll(new RegExp(re.source, "g"))) stellen.push({ art, von: m.index!, bis: m.index! + m[0].length });
  }
  stellen.sort((a, b) => a.von - b.von);
  // Dieselbe Mahlzeit zweimal hintereinander genannt ist eine.
  const folge = stellen.filter((s, i) => i === 0 || s.art !== stellen[i - 1]!.art);
  if (new Set(folge.map((s) => s.art)).size < 2) return [roh.trim()].filter(Boolean);
  const davor = t.slice(0, folge[0]!.von).replace(/\b(heute|gestern|vorgestern|ich|hab\w*|hatte|es|gab|gegessen|zum|zu|am|mein\w*|also|und|trag\w*|bitte|ein|dass|als|war\w*|das|esse|esst)\b|[^a-z0-9]/g, "");
  const stuecke = davor.length < 3
    ? folge.map((s, i) => {
        const vorn = i === 0 ? 0 : s.von - (/(?:\b(?:zum|zu|am|als|und|dann|heute|gestern) ?)+$/.exec(t.slice(0, s.von))?.[0].length ?? 0);
        const n = folge[i + 1];
        const ende = n ? n.von - (/(?:\b(?:zum|zu|am|als|und|dann|heute|gestern) ?)+$/.exec(t.slice(0, n.von))?.[0].length ?? 0) : t.length;
        return roh.slice(karte[vorn]!, karte[ende]!);
      })
    : folge.map((s, i) => roh.slice(karte[i === 0 ? 0 : folge[i - 1]!.bis]!, karte[i === folge.length - 1 ? t.length : s.bis]!));
  return stuecke.map((x) => x.replace(/^[\s,.;]+|[\s,;]+$/g, "").replace(/^(und|dann)\s+/i, "")).filter((x) => x.length > 2);
}
