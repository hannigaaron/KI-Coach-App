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
 * - Nur Zutaten aus dem Vorrat. Öl zum Braten gilt als vorhanden.
 * - Frühstück: Ei, Skyr, Quark, Joghurt oder Tofu, dazu Gemüse oder Obst und,
 *   wenn da, Brot oder Haferflocken. Nie Reis, Kartoffeln, Fisch oder Hack.
 * - Mittag und Abend: eine Eiweißquelle, eine Beilage, Gemüse. Fleisch und
 *   Fisch vor Tofu, Tofu vor Ei.
 * - Am selben Tag nie dieselbe Eiweißquelle zweimal, nie dieselbe Beilage zu
 *   Mittag und Abend. Über die Tage kommt dran, was am seltensten dran war.
 * - Mengen aus dem Ziel der Mahlzeit, in Schritten von 5 Gramm. Reicht der
 *   Vorrat nicht für das Ziel, sagt der Plan es, statt Mengen zu erfinden.
 */
import { tagLang, verteileRest, ZUTATEN, type MahlzeitArt, type Rest } from "@daevo/core";
import { findFood, type FoodRef } from "./foods.js";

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
}

const FRUEH_EIWEISS = ["ei", "skyr", "magerquark", "huettenkaese", "griechischer_joghurt", "naturjoghurt", "tofu"];
const FLEISCH_FISCH = ["haehnchenbrust", "putenbrust", "putenhack", "rinderhack", "rindersteak", "schweinefilet", "lachs", "fisch", "thunfisch", "garnelen"];
const HAUPT_EIWEISS = [...FLEISCH_FISCH, "tofu", "ei"];
const BEILAGE_HAUPT = ["reis_gekocht", "express_reis", "nudeln_gekocht", "kartoffeln", "suesskartoffel"];
const BEILAGE_FRUEH = ["haferflocken", "vollkornbrot", "mischbrot", "toast", "broetchen"];
const GEMUESE = ["tomate", "paprika", "brokkoli", "gurke", "karotte", "zucchini", "spinat", "champignons", "blattsalat", "tkgemuese", "zwiebel"];
const OBST = ["banane", "apfel", "beeren", "birne", "kiwi", "orange", "mandarine", "weintrauben"];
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
    menge: stueck ? `${stueck}` : `${Math.round(gramm)} g`,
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
  if (z.key === "ei") return [fruehstueck ? 116 : 174, 348];
  if (["skyr", "magerquark", "huettenkaese", "griechischer_joghurt", "naturjoghurt"].includes(z.key)) return [150, 400];
  if (z.key === "tofu") return [150, 350];
  return [100, 280];
}

export interface VorratsplanEingabe {
  vorrat: string[];
  /** Das Tagesziel je Datum. */
  zielFuer: (datum: string) => Rest;
  start: string;
  tage: number;
  arten?: MahlzeitArt[];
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
  const arten = (e.arten?.length ? e.arten : (["fruehstueck", "mittagessen", "abendessen"] as MahlzeitArt[])).filter((a) => a !== "snack");
  const fehlt: string[] = [];
  const hinweise = [...new Set([...zutaten.values()].map((z) => z.hinweis).filter((h): h is string => Boolean(h)))];

  const fruehEiweiss = habe(FRUEH_EIWEISS);
  const hauptEiweiss = habe(HAUPT_EIWEISS);
  const beilagen = habe(BEILAGE_HAUPT);
  const gemuese = habe(GEMUESE);
  const fruehBeilagen = habe(BEILAGE_FRUEH);
  const obst = habe(OBST);
  const fruehGemuese = gemuese.filter((g) => FRUEH_GEMUESE.includes(g.key));

  if (arten.includes("fruehstueck") && !fruehEiweiss.length) fehlt.push("Fürs Frühstück ist nichts im Vorrat, das passt: Ei, Skyr, Quark, Joghurt oder Tofu.");
  if ((arten.includes("mittagessen") || arten.includes("abendessen")) && !hauptEiweiss.length) fehlt.push("Für Mittag und Abend fehlt eine Eiweißquelle, etwa Fleisch, Fisch, Tofu oder Eier.");
  if ((arten.includes("mittagessen") || arten.includes("abendessen")) && !beilagen.length) fehlt.push("Für Mittag und Abend fehlt eine Beilage wie Reis, Nudeln oder Kartoffeln.");
  if (arten.includes("fruehstueck") && fruehEiweiss.some((z) => z.key === "ei" || z.key === "tofu") && !fruehBeilagen.length) fehlt.push("Das Frühstück bleibt klein, weil Brot oder Haferflocken fehlen. Reis und Kartoffeln gehören nicht an den Morgen.");
  if (!gemuese.length && !obst.length) fehlt.push("Gemüse oder Obst steht nicht im Vorrat.");

  const nutzung = new Map<string, number>();
  // Was gestern in derselben Mahlzeit dran war, kommt heute nicht wieder.
  let gesternSlot = new Map<string, string>();
  let heuteSlot = new Map<string, string>();
  const nutze = (z: Zutat) => nutzung.set(z.key, (nutzung.get(z.key) ?? 0) + 1);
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
    const anteile = verteileRest(ziel, arten).anteile;
    const heuteEiweiss = new Set<string>();
    const heuteBeilage = new Set<string>();
    gesternSlot = heuteSlot;
    heuteSlot = new Map<string, string>();
    const mahlzeiten: VorratMahlzeit[] = [];

    for (const anteil of anteile) {
      if (anteil.art === "fruehstueck") {
        const gestern = gesternSlot.get("fruehstueck");
        const eiweiss = wenigste(fruehEiweiss, new Set([...heuteEiweiss, ...(gestern && fruehEiweiss.length > 1 ? [gestern] : [])]));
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
        } else {
          const o = wenigste(obst, new Set());
          if (o) { nutze(o); teile.push(posten(o, 120)); namen.push(o.label); }
          beilage = wenigste(fruehBeilagen.filter((b) => b.key === "haferflocken"), new Set());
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
          name = `${eiName}${namen.length ? ` mit ${und(namen)}` : ""}${beilage ? ` und ${beilage.label}` : ""}`;
        } else {
          const dazu = [beilage?.label, ...namen].filter((x): x is string => Boolean(x));
          name = `${eiweiss.label}${dazu.length ? ` mit ${und(dazu)}` : ""}`;
        }
        mahlzeiten.push({ art: "fruehstueck", name, posten: teile, summe: summe(teile) });
        continue;
      }

      // Mittag und Abend. Fleisch und Fisch vor Tofu, Tofu vor Ei.
      // Tofu steht neben Fleisch und Fisch, damit er in der Abwechslung vorkommt. Ei erst danach.
      const stufe = (z: Zutat) => (z.key === "ei" ? 1 : 0);
      const gesternP = gesternSlot.get(anteil.art);
      const gesperrt = new Set([...heuteEiweiss, ...(gesternP && hauptEiweiss.filter((z) => z.key !== "ei").length > 2 ? [gesternP] : [])]);
      const eiweiss = wenigste(hauptEiweiss, gesperrt, stufe) ?? wenigste(hauptEiweiss, heuteEiweiss, stufe);
      if (!eiweiss) continue;
      nutze(eiweiss);
      heuteEiweiss.add(eiweiss.key);
      heuteSlot.set(anteil.art, eiweiss.key);
      const gesternB = gesternSlot.get(`${anteil.art}-beilage`);
      const beilage = wenigste(beilagen, new Set([...heuteBeilage, ...(gesternB && beilagen.length > 2 ? [gesternB] : [])])) ?? wenigste(beilagen, heuteBeilage);
      if (beilage) heuteSlot.set(`${anteil.art}-beilage`, beilage.key);
      const teile: VorratPosten[] = [];
      const [gmin, gmax] = grenzen(eiweiss, false);
      const gEiweiss = eiweiss.key === "ei"
        ? klemme(Math.round(anteil.proteinG * 0.75 / (eiweiss.per100.proteinG * (eiweiss.pieceG ?? 58) / 100)) * (eiweiss.pieceG ?? 58), gmin, gmax)
        : r5(klemme(anteil.proteinG * 0.75 / (eiweiss.per100.proteinG / 100), gmin, gmax));
      teile.push(posten(eiweiss, gEiweiss));
      const gem = gemuese.length ? gemuesePaar(gemuese) : [];
      for (const z of gem) { nutze(z); teile.push(posten(z, z.key === "tkgemuese" ? 200 : 120)); }
      teile.push(posten(OEL, 8));
      if (beilage) {
        heuteBeilage.add(beilage.key);
        nutze(beilage);
        const kcalG = beilage.per100.kcal / 100;
        const bisher = summe(teile).kcal;
        const [bmin, bmax] = beilage.key === "kartoffeln" ? [200, 550] : beilage.key === "suesskartoffel" ? [200, 550] : [120, 450];
        teile.push(posten(beilage, r5(klemme((anteil.kcal - bisher) / kcalG, bmin, bmax))));
      }
      const beilName = beilage ? beilage.label : "";
      const mit = und([beilName, ...gem.map((z) => z.label)].filter(Boolean));
      const gemName = gem.length ? ` und ${und(gem.map((z) => z.label))}` : "";
      let name: string;
      const hack = eiweiss.key === "putenhack" || eiweiss.key === "rinderhack";
      if (hack && beilage && ["reis_gekocht", "express_reis", "nudeln_gekocht"].includes(beilage.key)) name = `${eiweiss.label} ${beilName} Pfanne${gem.length ? ` mit ${und(gem.map((z) => z.label))}` : ""}`;
      else if (hack && beilage?.key === "suesskartoffel") name = `${eiweiss.label} Süßkartoffel Pfanne${gemName}`;
      else if (eiweiss.key === "tofu") name = `Tofu Gemüsepfanne${mit ? ` mit ${mit}` : ""}`;
      else if (eiweiss.key === "ei") name = `Spiegeleier${mit ? ` mit ${mit}` : ""}`;
      else name = `${eiweiss.label}${mit ? ` mit ${mit}` : ""}`;
      mahlzeiten.push({ art: anteil.art, name, posten: teile, summe: summe(teile) });
    }
    tage.push({ datum, mahlzeiten, summe: summe(mahlzeiten.flatMap((m) => m.posten)), ziel });
  }
  return { tage, nichtErkannt, fehlt, hinweise };
}

const ART_NAME: Record<string, string> = { fruehstueck: "Frühstück", mittagessen: "Mittag", abendessen: "Abend" };

export function vorratsplanText(p: Vorratsplan): string {
  if (!p.tage.length || p.tage.every((t) => t.mahlzeiten.length === 0)) {
    return ["Aus deinem Vorrat lässt sich kein Plan bauen.", ...p.fehlt, p.nichtErkannt.length ? `Nicht erkannt: ${p.nichtErkannt.join(", ")}.` : ""].filter(Boolean).join(" ");
  }
  const zeilen: string[] = [];
  for (const t of p.tage) {
    zeilen.push(`${tagLang(t.datum)}`);
    for (const m of t.mahlzeiten) {
      const mengen = m.posten.filter((x) => x.name !== "Öl").map((x) => `${x.menge} ${x.name}`).join(", ");
      zeilen.push(`${ART_NAME[m.art] ?? m.art}: ${m.name}. ${mengen}, dazu Öl zum Braten. ${m.summe.kcal} kcal, ${m.summe.proteinG} g Protein.`);
    }
    const dk = t.ziel.kcal - t.summe.kcal;
    const dp = t.ziel.proteinG - t.summe.proteinG;
    zeilen.push(`Tag: ${t.summe.kcal} kcal und ${t.summe.proteinG} g Protein, Ziel ${t.ziel.kcal} kcal und ${t.ziel.proteinG} g Protein.${dk > t.ziel.kcal * 0.08 || dp > t.ziel.proteinG * 0.1 ? ` Es fehlen etwa ${Math.max(0, dk)} kcal und ${Math.max(0, dp)} g Protein. Das schließt ein Snack, etwa Skyr, Quark oder ein Shake.` : ""}`);
  }
  const rest = [...p.fehlt, ...p.hinweise];
  if (p.nichtErkannt.length) rest.push(`Nicht erkannt und nicht verplant: ${p.nichtErkannt.join(", ")}.`);
  return [...zeilen, ...rest].join("\n");
}
