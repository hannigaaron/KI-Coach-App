/**
 * Ein Essensplan aus dem, was zu Hause ist.
 *
 * Der Rezeptplan der App kennt den Vorrat nur als Gleichstand beim Sortieren.
 * Wer sagt "mach mir einen Plan aus meinem Kühlschrank", bekam deshalb Linsen
 * und Vollkornnudeln, die nie im Haus waren, und das Modell baute daraus
 * Kartoffeln zum Frühstück und Tofu mittags und abends. Hier entscheidet nur
 * der Vorrat, und die Regeln einer Mahlzeit stehen im Code, nicht im Prompt.
 *
 * Regeln:
 * - Nur Zutaten, die der Nutzer hat. Öl zum Braten ist eingerechnet, und der
 *   Plan sagt das.
 * - Was im Plan fehlt, wird gefragt und nie eingebaut, `passt`. Im Betrieb
 *   stand Vollkornbrot im Plan, das niemand genannt hatte: der alte Vorrat lief
 *   mit, obwohl ein Foto vom Kühlschrank dabei war.
 * - Frühstück: Ei, Skyr, Quark, Joghurt, Proteinpulver oder Tofu, dazu Gemüse
 *   oder Obst und, wenn da, Brot oder Haferflocken. Zuerst das, was ein ganzes
 *   Frühstück ergibt. Nie Reis, Kartoffeln, Fisch oder Hack.
 * - Mittag und Abend: eine Eiweißquelle, eine Beilage, Gemüse. Fleisch und
 *   Fisch vor Tofu, Tofu vor Ei.
 * - Am selben Tag nie dieselbe Eiweißquelle zweimal, nie dieselbe Beilage zu
 *   Mittag und Abend. Über die Tage kommt dran, was am seltensten dran war.
 * - Mengen aus dem Ziel der Mahlzeit, in Schritten von 5 Gramm. Reicht der
 *   Vorrat nicht für das Ziel, sagt der Plan es, statt Mengen zu erfinden.
 */
import { foldUmlauts, tagLang, verteileRest, ZUTATEN, type MahlzeitArt, type Rest, type ZutatKey } from "@daevo/core";
import { findFood, foodGenau, type FoodRef } from "./foods.js";
import { zahlAusWort } from "./verstehen.js";

interface Zutat {
  key: string;
  label: string;
  per100: { kcal: number; proteinG: number; fatG: number; carbsG: number };
  pieceG?: number;
  gekocht?: boolean;
  /** Eine Schätzung, kein Wert der Tabelle: wird im Plan genannt. */
  hinweis?: string;
}

export interface VorratPosten {
  name: string;
  menge: string;
  gramm: number;
  kcal: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
}

export interface VorratMahlzeit {
  art: MahlzeitArt;
  name: string;
  posten: VorratPosten[];
  summe: Rest;
}

export interface VorratTag {
  datum: string;
  mahlzeiten: VorratMahlzeit[];
  summe: Rest;
  ziel: Rest;
}

export interface Vorratsplan {
  tage: VorratTag[];
  /** Was im Vorrat steht, aber nicht erkannt wurde. */
  nichtErkannt: string[];
  /** Was dem Plan fehlt, etwa ein Frühstück ohne Frühstückszutat. */
  fehlt: string[];
  hinweise: string[];
  /** Woraus der Plan gebaut ist, in den Worten der Tabelle. */
  zutaten: string[];
  /** Was da ist und in keiner Mahlzeit steckt. */
  uebrig: string[];
  /** Was gut dazu passen würde und nicht da ist, höchstens zwei. Wird gefragt, nie eingebaut. */
  passt: string[];
  nurMahlzeit?: boolean;
}

const FRUEH_EIWEISS = ["ei", "skyr", "magerquark", "huettenkaese", "griechischer_joghurt", "naturjoghurt", "whey", "tofu"];
const MILCHIG = ["skyr", "magerquark", "huettenkaese", "griechischer_joghurt", "naturjoghurt"];
/** Zu Kartoffeln eine richtige Mahlzeit, zu Reis nicht. */
const QUARKIG = ["magerquark", "huettenkaese", "skyr"];
const FLUESSIG = ["haferdrink", "milch", "sojadrink", "mandeldrink"];
const KAESE = ["gouda", "mozzarella", "feta"];
const KNOLLEN = ["kartoffeln", "suesskartoffel"];
const FLEISCH_FISCH = ["haehnchenbrust", "putenbrust", "putenhack", "rinderhack", "rindersteak", "schweinefilet", "lachs", "fisch", "thunfisch", "garnelen"];
const HAUPT_EIWEISS = [...FLEISCH_FISCH, "tofu", "ei", "linsen", "kichererbsen", ...QUARKIG];
const BEILAGE_HAUPT = ["reis_gekocht", "express_reis", "nudeln_gekocht", "kartoffeln", "suesskartoffel", "gnocchi", "spaetzle"];
const BEILAGE_FRUEH = ["haferflocken", "vollkornbrot", "mischbrot", "toast", "broetchen"];
const GEMUESE = ["tomate", "paprika", "brokkoli", "gurke", "karotte", "zucchini", "spinat", "champignons", "blattsalat", "tkgemuese", "aubergine", "blumenkohl", "bohnen", "erbsen", "mais", "spargel", "rosenkohl", "kohlrabi", "zwiebel"];
const OBST = ["banane", "apfel", "beeren", "birne", "kiwi", "orange", "mandarine", "weintrauben", "kirschen", "pfirsich", "mango", "ananas", "melone", "wassermelone", "pflaume", "granatapfel"];
/** Roh essbar oder frisch am Morgen gewohnt. */
const FRUEH_GEMUESE = ["tomate", "paprika", "gurke", "spinat", "champignons", "zwiebel", "blattsalat"];

const OEL: Zutat = { key: "oel", label: "Öl", per100: { kcal: 884, proteinG: 0, fatG: 100, carbsG: 0 } };

function aus(f: FoodRef): Zutat {
  return { key: f.key, label: f.label, per100: f.per100, pieceG: f.pieceG, gekocht: f.state === "gekocht" };
}

/** Eine Angabe aus dem Vorrat als Zutat, oder null. */
function zutatVon(wort: string): Zutat | null {
  const t = wort.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").trim();
  if (/^(tk )?(pfannen)?gemuese( tiefgekuehlt)?$/.test(t) || /^tk gemuese/.test(t)) {
    return { key: "tkgemuese", label: "TK Gemüse", per100: ZUTATEN.gemuese.per100, hinweis: "TK Gemüse ist mit dem Wert für Pfannengemüse gerechnet." };
  }
  if (/^(fisch|fischfilet|fischfilets|weisser fisch)$/.test(t)) {
    return { key: "fisch", label: "Fisch", per100: ZUTATEN.kabeljau.per100, hinweis: "Fisch ist als Kabeljau gerechnet. Lachs hat mehr Fett und Kalorien." };
  }
  if (/^(reibe|streu|gratin|schnitt|scheiben|back)kaese$|^(geriebener|gerieben) kaese$|^kaese( gerieben| scheiben)?$/.test(t)) {
    const gouda = findFood("gouda");
    if (gouda) return { ...aus(gouda), label: "Käse", hinweis: "Käse ist als Gouda gerechnet." };
  }
  // Der Vorrat steht im Plural: "Süßkartoffeln", "Tomaten", "Eier".
  const f = findFood(wort) ?? [wort.replace(/(en|n|e|s)$/i, ""), wort.replace(/ln$/i, "l")].map((w) => (w.length >= 3 ? findFood(w) : null)).find(Boolean) ?? null;
  return f ? aus(f) : null;
}

const r5 = (x: number) => Math.round(x / 5) * 5;
const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const r1 = (x: number) => Math.round(x * 10) / 10;

function posten(z: Zutat, gramm: number): VorratPosten {
  const f = gramm / 100;
  const stueck = z.pieceG && z.key === "ei" ? Math.round(gramm / z.pieceG) : 0;
  return {
    name: stueck ? (stueck === 1 ? "Ei" : "Eier") : `${z.label}${z.gekocht ? " (gekocht)" : ""}`,
    menge: stueck ? `${stueck}` : `${Math.round(gramm)} ${FLUESSIG.includes(z.key) ? "ml" : "g"}`,
    gramm: Math.round(gramm),
    kcal: Math.round(z.per100.kcal * f),
    proteinG: r1(z.per100.proteinG * f),
    fatG: r1(z.per100.fatG * f),
    carbsG: r1(z.per100.carbsG * f),
  };
}

function summe(ps: VorratPosten[]): Rest {
  const s = ps.reduce((a, p) => ({ kcal: a.kcal + p.kcal, proteinG: a.proteinG + p.proteinG, fatG: a.fatG + p.fatG, carbsG: a.carbsG + p.carbsG }), { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0 });
  return { kcal: Math.round(s.kcal), proteinG: Math.round(s.proteinG), fatG: Math.round(s.fatG), carbsG: Math.round(s.carbsG) };
}

const und = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} und ${xs[xs.length - 1]}`);

/** Die Grenzen einer Eiweißquelle in Gramm je Mahlzeit. */
function grenzen(z: Zutat, fruehstueck: boolean): [number, number] {
  // Höchstens vier Eier je Hauptmahlzeit: eine Packung soll für zwei Tage reichen.
  if (z.key === "ei") return [116, fruehstueck ? 290 : 232];
  if (["skyr", "magerquark", "huettenkaese", "griechischer_joghurt", "naturjoghurt"].includes(z.key)) return [150, 400];
  if (z.key === "tofu") return [150, 350];
  if (z.key === "whey") return [30, 60];
  return [100, 280];
}

export interface VorratsplanEingabe {
  vorrat: string[];
  /** Das Tagesziel je Datum. */
  zielFuer: (datum: string) => Rest;
  start: string;
  tage: number;
  arten?: MahlzeitArt[];
  /** Für nur eine Mahlzeit: worauf sich das Ziel verteilt. Sonst bekäme das Abendessen den ganzen Tag. */
  verteilAuf?: MahlzeitArt[];
  /** Welche Mahlzeiten an einem Tag noch kommen: heute Nachmittag kein Frühstück mehr. */
  artenFuer?: (datum: string) => MahlzeitArt[];
  /** Ob eine Zutat vorgeschlagen werden darf, nach Allergien und Ausschlüssen. */
  darf?: (k: ZutatKey) => boolean;
}

const tagPlus = (tag: string, n: number) => new Date(Date.parse(`${tag}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

export function vorratsplanBauen(e: VorratsplanEingabe): Vorratsplan {
  const nichtErkannt: string[] = [];
  const zutaten = new Map<string, Zutat>();
  for (const wort of e.vorrat) {
    const z = zutatVon(String(wort));
    if (!z) { if (!nichtErkannt.includes(wort)) nichtErkannt.push(wort); continue; }
    if (!zutaten.has(z.key)) zutaten.set(z.key, z);
  }
  const habe = (keys: string[]) => keys.filter((k) => zutaten.has(k)).map((k) => zutaten.get(k)!);
  const arten: MahlzeitArt[] = (e.arten?.length ? e.arten : (["fruehstueck", "mittagessen", "abendessen"] as MahlzeitArt[])).filter((a) => a !== "snack");
  const fehlt: string[] = [];
  const hinweise = [...new Set([...zutaten.values()].map((z) => z.hinweis).filter((h): h is string => Boolean(h)))];

  const fruehEiweiss = habe(FRUEH_EIWEISS);
  const hauptEiweiss = habe(HAUPT_EIWEISS);
  const beilagen = habe(BEILAGE_HAUPT);
  const gemuese = habe(GEMUESE);
  const fruehBeilagen = habe(BEILAGE_FRUEH);
  const obst = habe(OBST);
  const fluessig = habe(FLUESSIG)[0] ?? null;
  const kaese = habe(KAESE)[0] ?? null;
  const hatHafer = zutaten.has("haferflocken");
  const hatBrot = fruehBeilagen.some((b) => b.key !== "haferflocken");
  const benutzt = new Set<string>();
  const fruehGemuese = gemuese.filter((g) => FRUEH_GEMUESE.includes(g.key));

  if (arten.includes("fruehstueck") && !fruehEiweiss.length) fehlt.push("Fürs Frühstück ist nichts im Vorrat, das passt: Ei, Skyr, Quark, Joghurt, Proteinpulver oder Tofu.");
  if ((arten.includes("mittagessen") || arten.includes("abendessen")) && !hauptEiweiss.length) fehlt.push("Für Mittag und Abend fehlt eine Eiweißquelle, etwa Fleisch, Fisch, Tofu oder Eier.");
  if ((arten.includes("mittagessen") || arten.includes("abendessen")) && !beilagen.length) fehlt.push("Für Mittag und Abend fehlt eine Beilage wie Reis, Nudeln oder Kartoffeln.");
  if (arten.includes("fruehstueck") && fruehEiweiss.length && fruehEiweiss.every((z) => z.key === "ei" || z.key === "tofu") && !hatBrot) fehlt.push("Das Frühstück bleibt klein, weil Brot oder Haferflocken fehlen. Reis und Kartoffeln gehören nicht an den Morgen.");
  if (!gemuese.length && !obst.length) fehlt.push("Gemüse oder Obst steht nicht im Vorrat.");

  const nutzung = new Map<string, number>();
  // Was gestern in derselben Mahlzeit dran war, kommt heute nicht wieder.
  let gesternSlot = new Map<string, string>();
  let heuteSlot = new Map<string, string>();
  const nutze = (z: Zutat) => { benutzt.add(z.key); nutzung.set(z.key, (nutzung.get(z.key) ?? 0) + 1); };
  const wenigste = <T extends Zutat>(liste: T[], verboten: Set<string>, rang: (z: T) => number = () => 0): T | null => {
    const frei = liste.filter((z) => !verboten.has(z.key));
    if (!frei.length) return null;
    return [...frei].sort((a, b) => rang(a) - rang(b) || (nutzung.get(a.key) ?? 0) - (nutzung.get(b.key) ?? 0) || liste.indexOf(a) - liste.indexOf(b))[0]!;
  };
  const gemuesePaar = (liste: Zutat[]): Zutat[] => {
    const sortiert = [...liste].sort((a, b) => (nutzung.get(a.key) ?? 0) - (nutzung.get(b.key) ?? 0) || liste.indexOf(a) - liste.indexOf(b));
    return sortiert.slice(0, 2);
  };

  const tage: VorratTag[] = [];
  for (let d = 0; d < Math.max(1, Math.min(7, e.tage)); d++) {
    const datum = tagPlus(e.start, d);
    const ziel = e.zielFuer(datum);
    const heuteArten: MahlzeitArt[] = (e.artenFuer?.(datum) ?? arten).filter((a) => arten.includes(a));
    const anteile = verteileRest(ziel, e.verteilAuf?.length ? e.verteilAuf : heuteArten).anteile.filter((a) => heuteArten.includes(a.art));
    const heuteEiweiss = new Set<string>();
    const heuteBeilage = new Set<string>();
    gesternSlot = heuteSlot;
    heuteSlot = new Map<string, string>();
    const mahlzeiten: VorratMahlzeit[] = [];

    for (const anteil of anteile) {
      if (anteil.art === "snack") continue;
      if (anteil.art === "fruehstueck") {
        const gestern = gesternSlot.get("fruehstueck");
        // Ein ganzes Frühstück vor einem halben: Rührei ohne Brot kommt erst dran,
        // wenn nichts mit Haferflocken geht.
        const ganz = (z: Zutat) => (z.key === "ei" || z.key === "tofu" ? hatBrot : hatHafer || (z.key !== "whey" && obst.length > 0));
        const gute = fruehEiweiss.filter(ganz);
        const auswahl = gute.length ? gute : fruehEiweiss;
        const eiweiss = wenigste(auswahl, new Set([...heuteEiweiss, ...(gestern && auswahl.length > 1 ? [gestern] : [])]));
        if (!eiweiss) continue;
        nutze(eiweiss);
        heuteEiweiss.add(eiweiss.key);
        heuteSlot.set("fruehstueck", eiweiss.key);
        const teile: VorratPosten[] = [];
        const namen: string[] = [];
        const herzhaft = eiweiss.key === "ei" || eiweiss.key === "tofu";
        const [gmin, gmax] = grenzen(eiweiss, true);
        const gEiweiss = eiweiss.key === "ei"
          ? klemme(Math.round(anteil.proteinG * 0.7 / (eiweiss.per100.proteinG * (eiweiss.pieceG ?? 58) / 100)) * (eiweiss.pieceG ?? 58), gmin, gmax)
          : r5(klemme(anteil.proteinG * 0.7 / (eiweiss.per100.proteinG / 100), gmin, gmax));
        teile.push(posten(eiweiss, gEiweiss));
        let beilage: Zutat | null = null;
        if (herzhaft) {
          const paar = gemuesePaar(fruehGemuese);
          for (const z of paar) { nutze(z); teile.push(posten(z, 100)); namen.push(z.label); }
          beilage = wenigste(fruehBeilagen.filter((b) => b.key !== "haferflocken" && b.key !== "muesli"), new Set());
          if (kaese && eiweiss.key === "ei") { nutze(kaese); teile.push(posten(kaese, 30)); namen.push(kaese.label); }
        } else {
          const o = wenigste(obst, new Set());
          if (o) { nutze(o); teile.push(posten(o, 120)); namen.push(o.label); }
          beilage = wenigste(fruehBeilagen.filter((b) => b.key === "haferflocken"), new Set());
          if (fluessig && (beilage || eiweiss.key === "whey")) { nutze(fluessig); teile.push(posten(fluessig, 250)); namen.push(fluessig.label); }
        }
        if (herzhaft) teile.push(posten(OEL, 5));
        const bisher = summe(teile).kcal;
        if (beilage) {
          const kcalG = beilage.per100.kcal / 100;
          const gBeilage = r5(klemme((anteil.kcal - bisher) / kcalG, beilage.key === "haferflocken" ? 30 : 60, beilage.key === "haferflocken" ? 120 : 160));
          nutze(beilage);
          teile.push(posten(beilage, gBeilage));
        }
        const eiName = eiweiss.key === "ei" ? "Rührei" : eiweiss.key === "tofu" ? "Tofu Rührei" : eiweiss.label;
        let name: string;
        if (herzhaft) {
          const dazu = [...namen, beilage?.label].filter((x): x is string => Boolean(x));
          name = `${eiName}${dazu.length ? ` mit ${und(dazu)}` : ""}`;
        } else {
          const pulver = eiweiss.key === "whey";
          const dazu = [pulver && beilage ? eiweiss.label : beilage?.label, ...namen].filter((x): x is string => Boolean(x));
          name = `${pulver ? (beilage ? beilage.label : "Proteinshake") : eiweiss.label}${dazu.length ? ` mit ${und(dazu)}` : ""}`;
        }
        mahlzeiten.push({ art: "fruehstueck", name, posten: teile, summe: summe(teile) });
        continue;
      }

      // Mittag und Abend. Fleisch und Fisch vor Tofu, Tofu vor Ei.
      // Tofu steht neben Fleisch und Fisch, damit er in der Abwechslung vorkommt. Ei erst danach.
      // Quark und Hüttenkäse nur zu Kartoffeln, die heute noch frei sind.
      const knolleFrei = beilagen.some((b) => KNOLLEN.includes(b.key) && !heuteBeilage.has(b.key));
      const stufe = (z: Zutat) => (z.key === "ei" || z.key === "linsen" || z.key === "kichererbsen" ? 1 : QUARKIG.includes(z.key) ? 2 : 0);
      const moeglich = hauptEiweiss.filter((z) => !QUARKIG.includes(z.key) || knolleFrei);
      const gesternP = gesternSlot.get(anteil.art);
      const gesperrt = new Set([...heuteEiweiss, ...(gesternP && hauptEiweiss.filter((z) => z.key !== "ei").length > 2 ? [gesternP] : [])]);
      // Ist nur eine Eiweißquelle da, gibt es sie zweimal. Ein Plan ohne Abendessen hilft niemandem.
      const eiweiss = wenigste(moeglich, gesperrt, stufe) ?? wenigste(moeglich, heuteEiweiss, stufe) ?? wenigste(moeglich, new Set(), stufe);
      if (!eiweiss) continue;
      const nochmal = heuteEiweiss.has(eiweiss.key);
      const quark = QUARKIG.includes(eiweiss.key);
      nutze(eiweiss);
      heuteEiweiss.add(eiweiss.key);
      heuteSlot.set(anteil.art, eiweiss.key);
      const gesternB = gesternSlot.get(`${anteil.art}-beilage`);
      const wahlBeilagen = quark ? beilagen.filter((b) => KNOLLEN.includes(b.key)) : beilagen;
      const beilage = wenigste(wahlBeilagen, new Set([...heuteBeilage, ...(gesternB && wahlBeilagen.length > 2 ? [gesternB] : [])])) ?? wenigste(wahlBeilagen, heuteBeilage) ?? wenigste(wahlBeilagen, new Set());
      if (beilage) heuteSlot.set(`${anteil.art}-beilage`, beilage.key);
      const teile: VorratPosten[] = [];
      const [gmin, gmax] = grenzen(eiweiss, false);
      const gEiweiss = eiweiss.key === "ei"
        ? klemme(Math.round(anteil.proteinG * 0.75 / (eiweiss.per100.proteinG * (eiweiss.pieceG ?? 58) / 100)) * (eiweiss.pieceG ?? 58), gmin, nochmal ? gmin : gmax)
        : r5(klemme(anteil.proteinG * 0.75 / (eiweiss.per100.proteinG / 100), gmin, gmax));
      teile.push(posten(eiweiss, gEiweiss));
      const gem = gemuese.length ? gemuesePaar(gemuese) : [];
      for (const z of gem) { nutze(z); teile.push(posten(z, z.key === "tkgemuese" ? 200 : 120)); }
      if (kaese && eiweiss.key === "ei") { nutze(kaese); teile.push(posten(kaese, 40)); }
      if (!quark) teile.push(posten(OEL, 8));
      if (beilage) {
        heuteBeilage.add(beilage.key);
        nutze(beilage);
        const kcalG = beilage.per100.kcal / 100;
        const bisher = summe(teile).kcal;
        const [bmin, bmax] = beilage.key === "kartoffeln" ? [200, 550] : beilage.key === "suesskartoffel" ? [200, 550] : [120, 450];
        teile.push(posten(beilage, r5(klemme((anteil.kcal - bisher) / kcalG, bmin, bmax))));
      }
      const beilName = beilage ? beilage.label : "";
      const mit = und([beilName, ...gem.map((z) => z.label), eiweiss.key === "ei" && kaese ? kaese.label : ""].filter(Boolean));
      const gemName = gem.length ? ` und ${und(gem.map((z) => z.label))}` : "";
      let name: string;
      const hack = eiweiss.key === "putenhack" || eiweiss.key === "rinderhack";
      if (hack && beilage && ["reis_gekocht", "express_reis", "nudeln_gekocht"].includes(beilage.key)) name = `${eiweiss.label} ${beilName} Pfanne${gem.length ? ` mit ${und(gem.map((z) => z.label))}` : ""}`;
      else if (hack && beilage?.key === "suesskartoffel") name = `${eiweiss.label} Süßkartoffel Pfanne${gemName}`;
      else if (quark) name = `${beilName} mit ${und([eiweiss.label, ...gem.map((z) => z.label)])}`;
      else if (eiweiss.key === "tofu") name = `Tofu Gemüsepfanne${mit ? ` mit ${mit}` : ""}`;
      else if (eiweiss.key === "ei") name = `Spiegeleier${mit ? ` mit ${mit}` : ""}`;
      else name = `${eiweiss.label}${mit ? ` mit ${mit}` : ""}`;
      mahlzeiten.push({ art: anteil.art, name, posten: teile, summe: summe(teile) });
    }
    // Fehlt danach etwas, kommt ein Snack aus dem, was da ist.
    const s = summe(mahlzeiten.flatMap((m) => m.posten));
    if (!e.verteilAuf?.length && mahlzeiten.length && (ziel.proteinG - s.proteinG > ziel.proteinG * 0.1 || ziel.kcal - s.kcal > ziel.kcal * 0.08)) {
      const snack = snackAus(zutaten, fluessig, obst, heuteEiweiss);
      if (snack) {
        const mit = [...mahlzeiten.map((m) => ({ ...m })), snack.mahlzeit];
        beilagenKuerzen(mit, ziel.kcal, [...beilagen, ...fruehBeilagen].map((b) => `${b.label}${b.gekocht ? " (gekocht)" : ""}`));
        // Passt er auch mit kleineren Beilagen nicht hinein, bleibt er weg.
        if (summe(mit.flatMap((m) => m.posten)).kcal <= ziel.kcal * 1.06) { for (const k of snack.keys) benutzt.add(k); mahlzeiten.splice(0, mahlzeiten.length, ...mit); }
      }
    }
    tage.push({ datum, mahlzeiten, summe: summe(mahlzeiten.flatMap((m) => m.posten)), ziel });
  }
  const passt = passtDazu(arten, e.darf ?? (() => true), {
    // Für ein einzelnes Gericht reicht, dass irgendein Eiweiß da ist.
    fleisch: hauptEiweiss.some((z) => FLEISCH_FISCH.includes(z.key) || z.key === "tofu" || Boolean(e.verteilAuf?.length)), frueh: fruehEiweiss.length > 0, brotOderHafer: hatBrot || hatHafer,
    beilage: beilagen.length > 0, gruen: gemuese.length > 0, obst: obst.length > 0, suess: hatHafer || fruehEiweiss.some((z) => MILCHIG.includes(z.key)),
  });
  return { tage, nichtErkannt, fehlt, hinweise, passt, zutaten: [...zutaten.values()].map((z) => (z.key === "ei" ? "Eier" : z.label)), uebrig: [...zutaten.values()].filter((z) => !benutzt.has(z.key)).map((z) => z.label), ...(e.verteilAuf?.length ? { nurMahlzeit: true } : {}) };
}

/** Der Snack bringt Protein. Seine Kalorien gehen von Reis und Kartoffeln ab, sonst läge der Tag darüber. */
function beilagenKuerzen(mahlzeiten: VorratMahlzeit[], ziel: number, namen: string[]): void {
  for (let i = 0; i < 6; i++) {
    const zuviel = summe(mahlzeiten.flatMap((m) => m.posten)).kcal - ziel;
    if (zuviel <= ziel * 0.02) return;
    const groesste = mahlzeiten.flatMap((m) => m.posten.map((p) => ({ m, p }))).filter((x) => namen.includes(x.p.name) && x.p.gramm > (x.p.name === "Haferflocken" ? 50 : 120)).sort((a, b) => b.p.kcal - a.p.kcal)[0];
    if (!groesste) return;
    const { m, p } = groesste;
    const neu = r5(Math.max(p.name === "Haferflocken" ? 50 : 120, p.gramm * Math.max(0.6, 1 - zuviel / p.kcal)));
    const f = neu / p.gramm;
    m.posten = m.posten.map((x) => (x === p ? { ...x, menge: `${neu} g`, gramm: neu, kcal: Math.round(p.kcal * f), proteinG: r1(p.proteinG * f), fatG: r1(p.fatG * f), carbsG: r1(p.carbsG * f) } : x));
    m.summe = summe(m.posten);
  }
}

/** Shake, Skyr oder Quark aus dem Vorrat, die Reihenfolge der Snacks von Coach Aaron. */
function snackAus(zutaten: Map<string, Zutat>, fluessig: Zutat | null, obst: Zutat[], heute: Set<string>): { mahlzeit: VorratMahlzeit; keys: string[] } | null {
  const whey = zutaten.get("whey");
  const milchig = MILCHIG.filter((k) => zutaten.has(k) && !heute.has(k)).map((k) => zutaten.get(k)!)[0];
  const quelle = whey ?? milchig;
  if (!quelle) return null;
  const teile = [posten(quelle, whey ? 30 : 250)];
  const keys = [quelle.key];
  const namen: string[] = [];
  if (whey && fluessig) { teile.push(posten(fluessig, 300)); keys.push(fluessig.key); namen.push(fluessig.label); }
  if (obst[0]) { teile.push(posten(obst[0], 120)); keys.push(obst[0].key); namen.push(obst[0].label); }
  return { keys, mahlzeit: { art: "snack", name: `${whey ? "Proteinshake" : quelle.label}${namen.length ? ` mit ${und(namen)}` : ""}`, posten: teile, summe: summe(teile) } };
}

/** Was den Plan besser machen würde. Nur eine Frage wert, wenn es wirklich fehlt. */
function passtDazu(arten: MahlzeitArt[], darf: (k: ZutatKey) => boolean, da: { fleisch: boolean; frueh: boolean; brotOderHafer: boolean; beilage: boolean; gruen: boolean; obst: boolean; suess: boolean }): string[] {
  const haupt = arten.some((a) => a !== "fruehstueck");
  const frueh = arten.includes("fruehstueck");
  const erste = (...k: Array<[ZutatKey, string]>) => k.find(([x]) => darf(x))?.[1];
  return [
    haupt && !da.fleisch ? erste(["haehnchen", "Hähnchenbrust"], ["tofu", "Tofu"]) : undefined,
    haupt && !da.beilage ? erste(["reis", "Reis"], ["kartoffeln", "Kartoffeln"]) : undefined,
    frueh && !da.frueh ? erste(["skyr", "Skyr"], ["ei", "Eier"], ["sojajoghurt", "Sojajoghurt"]) : undefined,
    frueh && !da.brotOderHafer ? erste(["haferflocken", "Haferflocken"]) : undefined,
    haupt && !da.gruen ? erste(["paprika", "Paprika"], ["brokkoli", "Brokkoli"]) : undefined,
    frueh && da.suess && !da.obst ? erste(["beeren", "Beeren"], ["banane", "Banane"]) : undefined,
  ].filter((x): x is string => Boolean(x)).slice(0, 2);
}

const ART_NAME: Record<string, string> = { fruehstueck: "Frühstück", mittagessen: "Mittag", abendessen: "Abend", snack: "Snack" };

/** Die Frage nach dem, was fehlt. Daran erkennt `vorratAntwortAus` die Antwort. */
export const PASST_FRAGE = "Hast du das da oder besorgst du es noch?";

/** `gespeichert`: der Nutzer hat nichts genannt und nichts fotografiert. Dann steht da, womit gerechnet wurde. */
export function vorratsplanText(p: Vorratsplan, { gespeichert = false, unsicher = [] }: { gespeichert?: boolean; unsicher?: string[] } = {}): string {
  if (!p.tage.length || p.tage.every((t) => t.mahlzeiten.length === 0)) {
    return ["Daraus lässt sich kein Plan bauen.", ...p.fehlt, p.nichtErkannt.length ? `Nicht erkannt: ${p.nichtErkannt.join(", ")}.` : ""].filter(Boolean).join(" ");
  }
  const zeilen: string[] = [gespeichert ? `Aus deinem gespeicherten Vorrat: ${p.zutaten.join(", ")}. Ist davon etwas weg, sag es mir.` : `Nur aus dem, was du hast: ${p.zutaten.join(", ")}.`];
  for (const t of p.tage) {
    zeilen.push("", `**${tagLang(t.datum)}**`);
    for (const m of t.mahlzeiten) {
      const mengen = m.posten.filter((x) => x.name !== "Öl").map((x) => `${x.menge} ${x.name}`).join(", ");
      zeilen.push(`- ${ART_NAME[m.art] ?? m.art}: ${m.name}. ${mengen}. ${m.summe.kcal} kcal, ${m.summe.proteinG} g Protein.`);
    }
    if (p.nurMahlzeit) continue;
    const dk = t.ziel.kcal - t.summe.kcal;
    const dp = t.ziel.proteinG - t.summe.proteinG;
    zeilen.push(`- Am Tag: ${t.summe.kcal} von ${t.ziel.kcal} kcal, ${t.summe.proteinG} von ${t.ziel.proteinG} g Protein.${dk > t.ziel.kcal * 0.08 || dp > t.ziel.proteinG * 0.1 ? ` Es fehlen etwa ${und([dk > t.ziel.kcal * 0.08 ? `${dk} kcal` : "", dp > t.ziel.proteinG * 0.1 ? `${dp} g Protein` : ""].filter(Boolean))}, mehr gibt dein Vorrat nicht her.` : ""}`);
  }
  const rest = [...p.fehlt];
  const klein = [...p.hinweise];
  if (p.nichtErkannt.length) rest.push(`Nicht erkannt und nicht verplant: ${p.nichtErkannt.join(", ")}.`);
  if (unsicher.length) rest.push(`Auf dem Foto unsicher und deshalb nicht verplant: ${unsicher.join(", ")}.`);
  if (p.uebrig.length) rest.push(`Noch übrig: ${p.uebrig.join(", ")}.`);
  if (p.tage.some((t) => t.mahlzeiten.some((m) => m.posten.some((x) => x.name === "Öl")))) klein.push("Öl zum Braten ist eingerechnet.");
  const frage = p.passt.length ? `Gut passen würde noch: ${und(p.passt)}. ${PASST_FRAGE} [[Hab ich da|So lassen]]` : "";
  // Jeder Teil ein eigener Absatz, die Annahmen zusammen in einem.
  return [zeilen.join("\n"), rest.join(" "), klein.join(" "), frage].filter(Boolean).join("\n\n");
}

/* ---------- Was der Nutzer sagt ---------- */

const saubereWoerter = (t: string) => String(t ?? "").replace(/[^\p{L}\p{N}%-]+/gu, " ").split(" ").filter(Boolean);
/** Wörter, die in der Tabelle stehen, in einer Bitte um einen Plan aber kein Lebensmittel sind. */
const KEIN_ESSEN = /^(mahlzeit|essen|snacks?|fruehstueck|mittagessen|abendessen|ei|shake)$/;

/** Alle Lebensmittel in einem Text mit ihrer Stelle, auch ohne Kommas gesprochen. Nur was die Tabelle genau kennt. */
function lebensmittelIn(text: string): Array<{ name: string; key: string; ab: number; weg: boolean }> {
  const w = saubereWoerter(text);
  const aus: Array<{ name: string; key: string; ab: number; weg: boolean }> = [];
  for (let i = 0; i < w.length; i++) {
    for (let n = Math.min(3, w.length - i); n >= 1; n--) {
      const wort = w.slice(i, i + n).join(" ");
      if (n === 1 && KEIN_ESSEN.test(foldUmlauts(wort.toLowerCase()))) break;
      const sonder = n <= 2 && /gem(ü|ue)se|k(ä|ae)se|fisch/i.test(wort) ? zutatVon(wort) : null;
      const f = foodGenau(wort) ?? sonder;
      if (!f) continue;
      const davor = foldUmlauts(w.slice(Math.max(0, i - 2), i).join(" ").toLowerCase());
      aus.push({ name: wort, key: f.key, ab: i, weg: /\b(kein|keine|keinen|ohne)\b/.test(davor) });
      i += n - 1;
      break;
    }
  }
  return aus;
}

/**
 * Was der Nutzer als vorhanden nennt: "ich hab zusätzlich noch Haferflocken,
 * Reis und Kartoffeln". Ein Wunsch wie "gern mit Hähnchen" zählt nicht.
 * `dazu` heisst: kommt zum gespeicherten Vorrat, statt ihn zu ersetzen.
 */
export function genannterVorrat(nachricht: string): { da: string[]; nicht: string[]; dazu: boolean } {
  const w = saubereWoerter(nachricht).map((x) => foldUmlauts(x.toLowerCase()));
  const alle = lebensmittelIn(nachricht);
  const hab = w.findIndex((x, i) => /^(hab|habe|haette|haben|uebrig)$/.test(x) && !/^(lust|hunger|bock)$/.test(w[i + 1] ?? ""));
  // "Aus Kartoffeln, Quark und Gurke": die Aufzählung reicht, solange nur Bindewörter und Mengen dazwischenstehen.
  let ende = -1;
  const reihe = new Set<number>();
  for (const l of alle) {
    const davor = w.slice(ende >= 0 ? ende : Math.max(0, l.ab - 1), l.ab);
    const weiter = ende >= 0 ? davor.every((x) => /^(und|oder|sowie|noch|auch|etwas|bisschen|ein|eine|einen|\d+|g|gramm)$/.test(x)) : /^(aus|nur)$/.test(davor[0] ?? "");
    if (!weiter) { ende = -1; if (!/^(aus|nur)$/.test(w[l.ab - 1] ?? "")) continue; }
    if (!l.weg) reihe.add(l.ab);
    ende = l.ab + l.name.split(" ").length;
  }
  const nachher = alle.filter((l) => !l.weg && ((hab >= 0 && l.ab > hab) || reihe.has(l.ab)));
  // "Eier, Reis und Brokkoli hab ich noch da": die Liste steht davor.
  const davor = !nachher.length && hab >= 0 && /^(ich|noch|da|hier|daheim|zuhause|zu|hause|im|kuehlschrank)$/.test(w[hab + 1] ?? "") ? alle.filter((l) => !l.weg && l.ab < hab) : [];
  const aus = nachher.length ? nachher : davor;
  return { da: [...new Map(aus.map((l) => [l.key, l.name])).values()], nicht: alle.filter((l) => l.weg).map((l) => l.name), dazu: /\b(zusaetzlich|ausserdem|dazu noch|auch noch|neben dem|im vorrat (steht|stehen))\b/.test(w.join(" ")) };
}

/** Ein Auftrag für einen Plan oder ein Gericht aus dem, was da ist. Null, wenn es keiner ist. */
export function vorratsplanAuftrag(nachricht: string, mitBild = false): { tage?: number; arten?: MahlzeitArt[]; heute: boolean } | null {
  const t = foldUmlauts(String(nachricht ?? "").toLowerCase()).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  // "Zu Hause" allein reicht nicht: "Ich hab zu Hause viel Stress und plane meine Woche."
  const genannt = genannterVorrat(nachricht).da.length;
  const vomEssen = genannt > 0 || /\b(ess\w*|koch\w*|\w*essensplan|mahlzeit\w*|gericht\w*|rezept\w*)\b/.test(t);
  const quelle = /\b(kuehlschrank\w*|vorrat\w*|vorraete\w*|was ich (\w+ ){0,2}(hab|habe)|(hab|habe) ich (\w+ ){0,3}(da|hier|uebrig))\b/.test(t) || (vomEssen && /\b(zu ?hause|daheim)\b/.test(t)) || (genannt > 1 && /\b(daraus|damit|davon|aus)\b/.test(t)) || (mitBild && /\b(daraus|damit|davon|hab|habe)\b/.test(t));
  if (!quelle || /\b(gegessen|gefruehstueckt|einkaufsliste|training\w*)\b/.test(t)) return null;
  const plan = /\b(\w*plan|plaene|durchgeplant|planst?|mahlzeiten|plane)\b/.test(t);
  const machen = /\b(was (kann|koennte|koennt|soll|sollte) ich|was (laesst|kann man|koennte man)|stell\w*|mach\w*|erstell\w*|bau\w*|zusammenstell\w*|gib|schreib\w*|plan\w*|sag mir|koch\w*)\b/.test(t);
  const essen = plan || /\b(ess\w*|koch\w*|mahlzeit\w*|gericht\w*|rezept\w*|zusammen)\b/.test(t);
  if (!machen || !essen) return null;
  const n = /\b(\w+) (?:naechsten? )?tage?n?\b/.exec(t) ?? null;
  const zahl = n ? (/^\d+$/.test(n[1]!) ? Number(n[1]) : zahlAusWort(n[1]!)) : null;
  const tage = zahl ? Math.min(7, Math.max(1, zahl)) : /\b(ganze |diese |naechste )?woche\b/.test(t) ? 7 : undefined;
  const arten: MahlzeitArt[] = [];
  if (/\bfruehstueck\w*\b/.test(t)) arten.push("fruehstueck");
  if (/\b(mittag\w*)\b/.test(t)) arten.push("mittagessen");
  if (/\b(abend\w*)\b/.test(t)) arten.push("abendessen");
  const spanne = /\bfruehstueck bis (zum )?abend\w*\b/.test(t);
  // Ohne Tage und ohne Plan ist eine Mahlzeit gemeint: "Was kann ich daraus kochen?"
  const eine = !tage && !plan && !spanne;
  return { ...(tage ? { tage } : {}), heute: /\bheute\b/.test(t), ...(spanne ? {} : arten.length ? { arten } : eine ? { arten: [] } : {}) };
}

/** Die Antwort auf `PASST_FRAGE`: alles da, so lassen, oder nur ein Teil. Null, wenn es keine ist. */
export function vorratAntwort(nachricht: string, letzte: string): { dazu: string[] } | "lassen" | null {
  const m = /Gut passen würde noch: ([^.]+)\./.exec(letzte);
  if (!m || !letzte.includes(PASST_FRAGE)) return null;
  const t = foldUmlauts(nachricht.toLowerCase()).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  if (!t || t.split(" ").length > 14 || /\?/.test(nachricht)) return null;
  const genannt = lebensmittelIn(nachricht).filter((l) => !l.weg && !new RegExp(`\\b${foldUmlauts(l.name.toLowerCase())} (hab ich |habe ich |ist |leider )?(nicht|keine?)\\b`).test(t)).map((l) => l.name);
  if (genannt.length) return { dazu: genannt };
  if (/^(so lassen|nein|nee|ne|nope|passt so|lass (es )?so|lass|hab ich (beides )?nicht|hab ich nicht da|habe ich nicht|weder noch|nichts davon|brauch\w* ich nicht)\b/.test(t)) return "lassen";
  if (/^(ja|jap|jo|klar|hab ich|habe ich|beides|alles da|ist da|besorg\w* ich|kauf\w* ich|hol\w* ich|kann ich (besorgen|holen|kaufen))\b/.test(t)) return { dazu: m[1]!.split(/, | und /).map((x) => x.trim()).filter(Boolean) };
  return null;
}

/** Ob zwei Namen dasselbe Lebensmittel meinen: "Brot" und "Vollkornbrot". */
export function gleichesLebensmittel(a: string, b: string): boolean {
  const x = zutatVon(a)?.key;
  return foldUmlauts(a.toLowerCase()) === foldUmlauts(b.toLowerCase()) || (x !== undefined && x === zutatVon(b)?.key);
}

/** Nur was in den Texten wirklich vorkommt. Gegen Zutaten, die das Modell dazudenkt. */
export function belegteZutaten(liste: string[], texte: string[]): string[] {
  const da = new Set(texte.flatMap((t) => lebensmittelIn(t).filter((l) => !l.weg).map((l) => l.key)));
  const roh = foldUmlauts(texte.join(" ").toLowerCase());
  return liste.map((x) => String(x).trim()).filter((x) => x && (da.has(zutatVon(x)?.key ?? "") || roh.includes(foldUmlauts(x.toLowerCase()))));
}

/**
 * Lebensmittel in einer Antwort, die weder im Plan noch in der Frage stehen.
 * Das Modell darf den Plan umformulieren, aber nichts hineinschreiben.
 */
export function fremdeZutaten(antwort: string, planText: string): string[] {
  const MAHLZEIT = /^[^\p{L}]*(Frühstück|Mittag\w*|Abend\w*|Snack)\b/u;
  const keys = (zeilen: string[]) => new Set(zeilen.flatMap((z) => lebensmittelIn(z).map((l) => l.key)));
  const alle = planText.split("\n");
  // In einer Mahlzeit gilt nur, was in den Mahlzeiten steht. Daneben auch, was der Plan als fehlend oder unsicher nennt.
  const inMahlzeit = keys(alle.filter((z) => MAHLZEIT.test(z)));
  const daneben = keys(alle);
  return [...new Set(antwort.split("\n").flatMap((z) => lebensmittelIn(z).filter((l) => !l.weg && !(MAHLZEIT.test(z) ? inMahlzeit : daneben).has(l.key) && !/^(oel|olivenoel)$/.test(l.key)).map((l) => l.name)))];
}
