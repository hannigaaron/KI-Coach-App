import type { FoodEntry } from "./types.js";
import { portionInGramm } from "./produkt.js";

/**
 * Mengen an einem eingetragenen Posten ändern.
 *
 * Bisher war eine erfasste Mahlzeit endgültig. Wer sich vertippt hat oder dem
 * Modell eine Menge nachschärfen wollte, musste den ganzen Eintrag löschen und
 * alles neu sagen. Beim Tracken ist das der häufigste Handgriff überhaupt: die
 * Schätzung stimmt fast, und man zieht sie von 180 auf 150 Gramm.
 *
 * Ein `FoodEntry` trägt absolute Nährwerte für seine Menge, keine Werte je 100
 * Gramm. Skaliert wird deshalb über das Verhältnis der Mengen. Das ist exakt,
 * solange die Nährwerte linear zur Menge stehen, und das tun sie: 300 Gramm
 * Reis haben genau das Anderthalbfache von 200 Gramm.
 */

/** Wie die Menge eines Postens aussieht, sobald sie sich rechnen lässt. */
export interface Menge {
  zahl: number;
  /** Die Einheit, wie sie dastand. Leer, wenn nur eine Zahl da war. */
  einheit: string;
}

/**
 * Liest die Menge eines Postens.
 *
 * Nicht über `portionInGramm`, weil hier auch Angaben ohne Einheit zählen: das
 * Modell schreibt "2 Eier" oder "1 Portion", und auch die lassen sich
 * verdoppeln. Umgerechnet wird nichts, es geht nur um das Verhältnis.
 */
export function mengeLesen(quantity: string): Menge | null {
  const t = String(quantity ?? "").toLowerCase().replace(",", ".").trim();
  const treffer = t.match(/(\d+(?:\.\d+)?)\s*([a-zäöüß]*)/);
  if (!treffer) return null;
  const zahl = Number(treffer[1]);
  if (!Number.isFinite(zahl) || zahl <= 0) return null;
  return { zahl, einheit: (treffer[2] ?? "").trim() };
}

/** Lässt sich dieser Posten über die Menge skalieren. */
export function skalierbar(eintrag: FoodEntry): boolean {
  return mengeLesen(eintrag.quantity) !== null;
}

/**
 * Setzt die Menge eines Postens neu und rechnet die Nährwerte mit.
 *
 * Gerundet wird erst am Ende und je Wert einzeln. Wer zwischendrin rundet,
 * sammelt über fünf Posten ein paar Kalorien Abweichung ein, und dann stimmt
 * die Summe der Zeilen nicht mit der Gesamtsumme überein. Genau das fällt beim
 * Nachrechnen sofort auf und kostet Vertrauen.
 *
 * Protein, Fett und Kohlenhydrate auf eine Nachkommastelle, Kalorien ganz.
 * Ein halbes Gramm Fett ist beim Tracken eine Angabe, eine halbe Kalorie nicht.
 */
export function mengeSetzen(eintrag: FoodEntry, neueZahl: number): FoodEntry {
  const alt = mengeLesen(eintrag.quantity);
  if (!alt || !Number.isFinite(neueZahl) || neueZahl <= 0) return eintrag;
  // Gerechnet wird von der Menge aus, bei der die Bearbeitung begann, und nie
  // vom letzten Stand. Wer 250 g löscht und 1, 12, 125 tippt, durchläuft
  // 1 g, und dort rundet Protein auf 0,0. Vom letzten Stand aus blieb es für
  // immer bei 0, im Betrieb stand dann überall 000. Ein Wechsel der Einheit
  // setzt die Grundlage zurück, `mengeInEinheitSetzen`.
  const mb = (eintrag as FoodEntry & { mengeBasis?: MengeBasis }).mengeBasis;
  // Die Grundlage gilt nur, solange sie zum Posten passt. Hat etwas anderes die
  // Menge geändert, etwa der Coach, stimmen die Kalorien nicht mehr überein.
  const passt = mb && mb.einheit === alt.einheit && mb.zahl > 0 && Math.abs(mb.kcal * alt.zahl / mb.zahl - eintrag.kcal) <= 1;
  const basis: MengeBasis = mb && passt
    ? mb
    : { zahl: alt.zahl, einheit: alt.einheit, kcal: eintrag.kcal, proteinG: eintrag.proteinG, fatG: eintrag.fatG, carbsG: eintrag.carbsG, faserG: eintrag.faserG, zuckerG: eintrag.zuckerG, salzG: eintrag.salzG };
  const faktor = neueZahl / basis.zahl;
  return {
    ...eintrag,
    quantity: mengeSchreiben(neueZahl, alt.einheit),
    kcal: Math.round(basis.kcal * faktor),
    proteinG: runde1(basis.proteinG * faktor),
    fatG: runde1(basis.fatG * faktor),
    carbsG: runde1(basis.carbsG * faktor),
    ...(basis.faserG !== undefined ? { faserG: runde1(basis.faserG * faktor) } : {}),
    ...(basis.zuckerG !== undefined ? { zuckerG: runde1(basis.zuckerG * faktor) } : {}),
    ...(basis.salzG !== undefined ? { salzG: Math.round(basis.salzG * faktor * 100) / 100 } : {}),
    mengeBasis: basis,
  } as FoodEntry;
}

interface MengeBasis {
  zahl: number;
  einheit: string;
  kcal: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  faserG?: number;
  zuckerG?: number;
  salzG?: number;
}

/**
 * Schreibt eine Menge so, wie sie dastehen soll.
 *
 * Ganze Zahlen ohne Nachkommastelle: "150 g" und nicht "150.0 g". Bei einer
 * Einheit steht ein Leerzeichen davor, ohne Einheit bleibt die nackte Zahl.
 */
export function mengeSchreiben(zahl: number, einheit: string): string {
  const z = Number.isInteger(zahl) ? String(zahl) : String(runde1(zahl));
  return einheit ? `${z} ${einheit}` : z;
}

/**
 * Ein neuer Posten aus Nährwerten je 100 Gramm.
 *
 * Der Weg für Barcode und Suche. `naehrwerteFuer` in `produkt.ts` rechnet
 * dasselbe für ein Produkt aus Open Food Facts, hier geht es um Werte, die von
 * irgendwoher kommen, auch von Hand eingetippt.
 */
export function eintragAus100g(
  name: string,
  gramm: number,
  je100: { kcal: number; proteinG: number; fatG: number; carbsG: number },
): FoodEntry {
  const f = gramm / 100;
  return {
    name: String(name ?? "").trim() || "Unbenannt",
    quantity: mengeSchreiben(gramm, "g"),
    kcal: Math.round(je100.kcal * f),
    proteinG: runde1(je100.proteinG * f),
    fatG: runde1(je100.fatG * f),
    carbsG: runde1(je100.carbsG * f),
  };
}

/**
 * Die Werte je 100 Gramm aus einem bestehenden Posten.
 *
 * Gebraucht, sobald der Nutzer im Editor eine Menge ändert und die App zeigen
 * soll, worauf sie rechnet. Geht nur, wenn die Menge eine Gewichtsangabe ist:
 * "2 Eier" hat keine 100 Gramm Basis.
 */
export function je100gAus(eintrag: FoodEntry): { kcal: number; proteinG: number; fatG: number; carbsG: number } | null {
  const gramm = portionInGramm(eintrag.quantity);
  if (!gramm || gramm <= 0) return null;
  const f = 100 / gramm;
  return {
    kcal: Math.round(eintrag.kcal * f),
    proteinG: runde1(eintrag.proteinG * f),
    fatG: runde1(eintrag.fatG * f),
    carbsG: runde1(eintrag.carbsG * f),
  };
}

function runde1(wert: number): number {
  return Math.round(wert * 10) / 10;
}

/**
 * Mengen in Haushaltsmassen.
 *
 * Wer Müsli mit Milch isst, wiegt die Milch nicht, er nimmt ein Glas. Nur
 * Gramm anzubieten hiess, dass jemand ein Glas in Gramm umrechnen muss, und
 * das tut beim dritten Mal niemand mehr. Deshalb lässt sich jeder Posten mit
 * Gewichtsangabe in diesen Einheiten erfassen, mit einer Anzahl davor,
 * 0,5 EL genauso wie 2 Gläser.
 *
 * Esslöffel 15 und Teelöffel 5 sind dieselben Faustwerte wie im Regelweg,
 * `parse-offline.ts`, das Glas 250 ml wie in `agent.ts`. Tasse, Handvoll,
 * Schüssel und Teller sind Annahmen der App und keine Messung. Die Gramm
 * stehen deshalb in jeder Menge dabei, "1 Teller (350 g)", und wer es genau
 * will, stellt auf Gramm.
 */
export interface Einheit {
  id: string;
  /** So steht es in der Auswahl und in der Menge. */
  name: string;
  /** Gramm je Einheit. Milliliter zählen wie Gramm, siehe `portionInGramm`. */
  gramm: number;
}

export const EINHEITEN: Einheit[] = [
  { id: "g", name: "g", gramm: 1 },
  { id: "ml", name: "ml", gramm: 1 },
  { id: "l", name: "L", gramm: 1000 },
  { id: "el", name: "EL", gramm: 15 },
  { id: "tl", name: "TL", gramm: 5 },
  { id: "tasse", name: "Tasse", gramm: 150 },
  { id: "glas", name: "Glas", gramm: 250 },
  { id: "handvoll", name: "Handvoll", gramm: 30 },
  { id: "schuessel_klein", name: "kleine Schüssel", gramm: 250 },
  { id: "schuessel", name: "Schüssel", gramm: 400 },
  { id: "teller", name: "Teller", gramm: 350 },
];

/** Wie eine Menge in Einheiten aussieht: Anzahl, Einheit und die Gramm dahinter. */
export interface MengeInEinheit {
  anzahl: number;
  einheit: Einheit;
  gramm: number;
}

/** Die Grundlage, auf der ein Posten umgerechnet wird. */
export interface PostenBasis {
  gramm: number;
  kcal: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
}

/** Ein Posten, der seine Grundlage mitträgt, damit wiederholtes Umstellen nicht wegrundet. */
export type PostenMitBasis = FoodEntry & {
  basis?: PostenBasis;
  stueckG?: number;
  /** Gramm einer ganzen Packung, aus Open Food Facts oder von Hand. */
  packungG?: number;
  /** Einheiten, die der Nutzer für diesen Posten selbst angelegt hat. */
  eigeneEinheiten?: { name: string; gramm: number }[];
};

function falten(text: string): string {
  return text.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
}

/** Welche Einheit am Anfang einer Menge steht, "1,5 EL (23 g)" ist EL. */
function einheitVorn(quantity: string, liste: Einheit[] = EINHEITEN): { anzahl: number; einheit: Einheit } | null {
  const t = falten(String(quantity ?? "")).replace(",", ".").trim();
  const m = t.match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
  if (!m) return null;
  const anzahl = Number(m[1]);
  if (!Number.isFinite(anzahl) || anzahl <= 0) return null;
  const rest = m[2]!.replace(/\(.*$/, "").trim();
  // Die längste Bezeichnung zuerst: "kleine Schüssel" vor "Schüssel".
  const sortiert = [...liste].sort((a, b) => b.name.length - a.name.length);
  const einheit = sortiert.find((e) => {
    const n = falten(e.name);
    return rest === n || rest.startsWith(`${n} `) || (n.length > 2 && rest.startsWith(n));
  });
  if (!einheit) return null;
  return { anzahl, einheit };
}

/**
 * Wie viel Gramm hinter der Menge eines Postens stehen, oder null.
 *
 * "150 g", "200 ml", "1,5 EL (23 g)", "4 Stück (ca. 36 g)" und "1 Teller"
 * lassen sich lesen. "2 Eier" ohne Gramm nicht: dafür fehlt das Stückgewicht.
 */
export function grammVonMenge(quantity: string): number | null {
  const direkt = portionInGramm(quantity);
  if (direkt) return direkt;
  const vorn = einheitVorn(quantity);
  return vorn ? vorn.anzahl * vorn.einheit.gramm : null;
}

/** Die Grundlage eines Postens, aus der gespeicherten oder aus der Menge. */
export function postenBasis(eintrag: PostenMitBasis): PostenBasis | null {
  if (eintrag.basis && eintrag.basis.gramm > 0) return eintrag.basis;
  const gramm = grammVonMenge(eintrag.quantity);
  if (!gramm || gramm <= 0) return null;
  return { gramm, kcal: eintrag.kcal, proteinG: eintrag.proteinG, fatG: eintrag.fatG, carbsG: eintrag.carbsG };
}

/**
 * Die Einheiten, die für einen Posten gehen, mit Stück, wenn das
 * Stückgewicht bekannt ist. Null, wenn sich die Menge nicht in Gramm lesen
 * lässt: dann bleibt im Editor das Feld für die Zahl allein.
 */
export function einheitenFuer(eintrag: PostenMitBasis): Einheit[] | null {
  if (!postenBasis(eintrag)) return null;
  const liste = [...EINHEITEN];
  let stelle = 2;
  const stueck = stueckGramm(eintrag);
  if (stueck) liste.splice(stelle++, 0, { id: "stueck", name: "Stück", gramm: stueck });
  const packung = packungGramm(eintrag);
  if (packung) {
    for (const [id, name, teil] of PACKUNG_TEILE) {
      liste.splice(stelle++, 0, { id, name, gramm: Math.round((packung / teil) * 10) / 10 });
    }
  }
  const belegt = new Set(liste.map((e) => falten(e.name)));
  for (const eigen of eintrag.eigeneEinheiten ?? []) {
    const n = falten(eigen.name);
    if (!n || belegt.has(n) || !(eigen.gramm > 0)) continue;
    belegt.add(n);
    liste.push({ id: eigenId(eigen.name), name: eigen.name, gramm: eigen.gramm });
  }
  return liste;
}

/** Die Packung und ihre Bruchteile, wie sie in der Auswahl stehen. */
const PACKUNG_TEILE: [string, string, number][] = [
  ["packung", "Packung", 1],
  ["packung_2", "halbe Packung", 2],
  ["packung_3", "Drittel Packung", 3],
  ["packung_4", "Viertel Packung", 4],
];

/** Kennung einer eigenen Einheit, aus dem Namen, damit sie über das Neuladen stabil bleibt. */
export function eigenId(name: string): string {
  return `eigen_${falten(name).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")}`;
}

/** Gramm einer ganzen Packung, aus dem Posten. Null, wenn keine bekannt ist. */
export function packungGramm(eintrag: PostenMitBasis): number | null {
  return Number(eintrag.packungG) > 0 ? Number(eintrag.packungG) : null;
}

/**
 * Liest eine Packungsangabe wie "500 g", "1 l", "6 x 125 g" oder "2 x 0,33 l".
 * Bei mehreren gleichen Stücken ist die Packung die Summe und das Stück der
 * einzelne Becher oder die einzelne Dose. Alles andere bleibt unbekannt:
 * eine geratene Packung wäre falsch, sobald jemand eine halbe isst.
 */
export function packungAusAngabe(angabe: string): { packungG: number; stueckG?: number } | null {
  const t = falten(String(angabe ?? "")).replace(",", ".");
  const mehrfach = t.match(/(\d+)\s*x\s*(\d+(?:\.\d+)?)\s*(kg|g|ml|cl|l)\b/);
  if (mehrfach) {
    const anzahl = Number(mehrfach[1]);
    const einzel = portionInGramm(`${mehrfach[2]} ${mehrfach[3]}`);
    if (anzahl >= 2 && anzahl <= 48 && einzel) return { packungG: Math.round(anzahl * einzel * 10) / 10, stueckG: einzel };
  }
  const gramm = portionInGramm(t);
  return gramm && gramm > 0 && gramm <= 5000 ? { packungG: gramm } : null;
}

/**
 * Ändert, wie viel Gramm eine Einheit dieses Postens hat, und rechnet die
 * Menge mit. Gilt für Stück, Packung (ganze Packung, auch bei "halbe Packung")
 * und eigene Einheiten: "1 Ei = 55 g".
 * Die Zahl der Einheiten bleibt, die Gramm und damit die Nährwerte ändern sich.
 */
export function einheitGrammSetzen(eintrag: PostenMitBasis, einheitId: string, gramm: number, anzahl: number): PostenMitBasis {
  if (!(gramm > 0) || gramm > 5000) return eintrag;
  let neu: PostenMitBasis = eintrag;
  if (einheitId === "stueck") neu = { ...eintrag, stueckG: gramm };
  else if (einheitId.startsWith("packung")) {
    // Die Gramm sind die der ganzen Packung, auch wenn eine halbe gewählt ist.
    neu = { ...eintrag, packungG: gramm };
  } else if (einheitId.startsWith("eigen_")) {
    neu = { ...eintrag, eigeneEinheiten: (eintrag.eigeneEinheiten ?? []).map((e) => (eigenId(e.name) === einheitId ? { ...e, gramm } : e)) };
  } else return eintrag;
  return mengeInEinheitSetzen(neu, anzahl, einheitId);
}

/**
 * Legt eine eigene Einheit an, etwa "Riegel" mit 45 g. Heisst sie Stück oder
 * Packung, setzt sie stattdessen deren Gramm: so gibt es nie zwei Stück.
 * Null, wenn Name oder Gramm nicht taugen.
 */
export function eigeneEinheitAnlegen(eintrag: PostenMitBasis, name: string, gramm: number): { posten: PostenMitBasis; einheitId: string } | null {
  const sauber = String(name ?? "").trim().replace(/\s+/g, " ");
  if (!sauber || sauber.length > 24 || !(gramm > 0) || gramm > 5000) return null;
  const n = falten(sauber);
  if (n === "stueck" || n === "stk") return { posten: { ...eintrag, stueckG: gramm }, einheitId: "stueck" };
  if (n === "packung") return { posten: { ...eintrag, packungG: gramm }, einheitId: "packung" };
  if (EINHEITEN.some((e) => falten(e.name) === n)) return null;
  const rest = (eintrag.eigeneEinheiten ?? []).filter((e) => falten(e.name) !== n);
  return { posten: { ...eintrag, eigeneEinheiten: [...rest, { name: sauber, gramm }] }, einheitId: eigenId(sauber) };
}

/** Nimmt eine eigene Einheit wieder weg. */
export function eigeneEinheitEntfernen(eintrag: PostenMitBasis, einheitId: string): PostenMitBasis {
  const rest = (eintrag.eigeneEinheiten ?? []).filter((e) => eigenId(e.name) !== einheitId);
  const { eigeneEinheiten: _alt, ...ohne } = eintrag;
  return rest.length ? { ...ohne, eigeneEinheiten: rest } : ohne;
}

/** Gramm je Stück, aus dem Posten oder aus "4 Stück (ca. 36 g)". */
export function stueckGramm(eintrag: PostenMitBasis): number | null {
  if (Number(eintrag.stueckG) > 0) return Number(eintrag.stueckG);
  const t = falten(String(eintrag.quantity ?? "")).replace(",", ".");
  const m = t.match(/^(\d+(?:\.\d+)?)\s*(stueck|stk|scheiben?|kugeln?)\b/);
  if (!m) return null;
  const gramm = portionInGramm(eintrag.quantity);
  const anzahl = Number(m[1]);
  return gramm && anzahl > 0 ? Math.round((gramm / anzahl) * 10) / 10 : null;
}

/** Welche Anzahl und Einheit die Menge eines Postens gerade zeigt. */
export function mengeInEinheitLesen(eintrag: PostenMitBasis): MengeInEinheit | null {
  const einheiten = einheitenFuer(eintrag);
  if (!einheiten) return null;
  const basis = postenBasis(eintrag)!;
  const vorn = einheitVorn(eintrag.quantity, einheiten);
  if (vorn) {
    const e = einheiten.find((x) => x.id === vorn.einheit.id) ?? vorn.einheit;
    return { anzahl: vorn.anzahl, einheit: e, gramm: vorn.anzahl * e.gramm };
  }
  const t = falten(String(eintrag.quantity ?? ""));
  const stueck = einheiten.find((x) => x.id === "stueck");
  if (stueck && /^\d+(?:[.,]\d+)?\s*(stueck|stk)\b/.test(t)) {
    const anzahl = Number(t.replace(",", ".").match(/^\d+(?:\.\d+)?/)![0]);
    return { anzahl, einheit: stueck, gramm: basis.gramm };
  }
  const ml = /\d\s*(ml|l|cl)\b/.test(t);
  const e = einheiten.find((x) => x.id === (ml ? "ml" : "g"))!;
  const gramm = grammVonMenge(eintrag.quantity) ?? basis.gramm;
  return { anzahl: Math.round(gramm * 10) / 10, einheit: e, gramm };
}

/**
 * Setzt einen Posten auf Anzahl mal Einheit und rechnet die Nährwerte mit.
 *
 * Gerechnet wird immer von der Grundlage aus und nicht vom letzten Stand.
 * Wer zehnmal zwischen EL und Glas wechselt, hätte sonst zehnmal gerundet.
 */
export function mengeInEinheitSetzen(eintrag: PostenMitBasis, anzahl: number, einheitId: string): PostenMitBasis {
  const basis = postenBasis(eintrag);
  const einheiten = einheitenFuer(eintrag);
  const einheit = einheiten?.find((e) => e.id === einheitId);
  if (!basis || !einheit || !Number.isFinite(anzahl) || anzahl <= 0) return eintrag;
  const gramm = anzahl * einheit.gramm;
  const f = gramm / basis.gramm;
  const zahl = String(Number.isInteger(anzahl) ? anzahl : runde2(anzahl)).replace(".", ",");
  const quantity = einheit.id === "g" || einheit.id === "ml" || einheit.id === "l"
    ? `${zahl} ${einheit.name}`
    : `${zahl} ${einheit.name} (${Math.round(gramm)} g)`;
  const stueck = stueckGramm(eintrag);
  const { mengeBasis: _alt, ...ohneMengeBasis } = eintrag as PostenMitBasis & { mengeBasis?: unknown };
  return {
    ...ohneMengeBasis,
    quantity,
    kcal: Math.round(basis.kcal * f),
    proteinG: runde1(basis.proteinG * f),
    fatG: runde1(basis.fatG * f),
    carbsG: runde1(basis.carbsG * f),
    basis,
    ...(stueck ? { stueckG: stueck } : {}),
  };
}

function runde2(wert: number): number {
  return Math.round(wert * 100) / 100;
}
