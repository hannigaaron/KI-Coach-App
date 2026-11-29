import type { FoodEntry } from "./types.js";

/**
 * Ballaststoffe, Zucker und Salz je 100 g für die häufigsten Lebensmittel der
 * Tabelle, in Gramm: [Ballaststoffe, Zucker, Salz].
 *
 * Gerundete Richtwerte aus gängigen Nährwerttabellen (BLS, USDA), für die
 * übliche Form des Lebensmittels. Nicht jeder Posten hat Werte: Markenprodukte
 * und Gerichte ohne feste Zusammensetzung fehlen bewusst, eine erfundene Zahl
 * ist schlimmer als eine Lücke. Deshalb zeigt die App Summen immer als
 * "mindestens" und nennt, aus wie vielen Posten sie stammen.
 */
export const MIKRO: Record<string, [number, number, number]> = {
  haehnchenbrust: [0, 0, 0.15], putenbrust: [0, 0, 0.15], rinderhack: [0, 0, 0.15], putenhack: [0, 0, 0.15], lachs: [0, 0, 0.15],
  ei: [0, 0.4, 0.35], magerquark: [0, 4, 0.1], skyr: [0, 4, 0.1], huettenkaese: [0, 3, 0.8], griechischer_joghurt: [0, 4, 0.1],
  naturjoghurt: [0, 5, 0.1], honig: [0, 80, 0], haferdrink: [0.8, 3.5, 0.1], milch: [0, 4.8, 0.1], gouda: [0, 0, 1.7],
  haferflocken: [10, 1, 0], reis_gekocht: [0.4, 0, 0], nudeln_gekocht: [1.8, 0.6, 0], kartoffeln: [1.7, 0.8, 0], suesskartoffel: [3, 6, 0.1],
  vollkornbrot: [6.5, 3, 1.2], mischbrot: [4, 3, 1.2], toast: [3, 4, 1.1], brezel: [3, 1, 3], croissant: [2, 6, 1], baguette: [2.5, 2, 1.5],
  banane: [2, 12, 0], apfel: [2, 10, 0], beeren: [3, 6, 0], orange: [2, 8.5, 0], kiwi: [3, 9, 0], birne: [3, 10, 0],
  brokkoli: [3, 1.5, 0.05], tomate: [1, 3, 0], gurke: [0.6, 2, 0], paprika: [2, 4, 0], zwiebel: [1.8, 5, 0], karotte: [3, 5, 0.1],
  zucchini: [1, 2.5, 0], spinat: [2, 0.5, 0.2], butter: [0, 0.5, 0.05], olivenoel: [0, 0, 0], mandeln: [10, 4, 0], erdnussbutter: [6, 9, 1],
  avocado: [6.5, 0.7, 0], tofu: [1, 0.5, 0.05], pizza: [2.5, 3, 1.3], pommes: [3, 0.5, 0.8], ketchup: [1, 22, 2], mayonnaise: [0, 2, 1.5],
  salami: [0, 1, 4.5], kochschinken: [0, 0.5, 2.2], muesli: [8, 20, 0.1], cornflakes: [3, 8, 1.5], cola: [0, 10.6, 0], marmelade: [1, 60, 0],
  nussnougatcreme: [3, 55, 0.1], vollmilchschokolade: [2, 55, 0.2], zartbitterschokolade: [10, 38, 0], gummibaerchen: [0, 46, 0],
  chips: [4, 0.5, 1.4], zucker: [0, 100, 0], frischkaese: [0, 3, 0.8], mozzarella: [0, 1, 0.5], feta: [0, 1, 2.8], parmesan: [0, 0, 1.6],
  sahne: [0, 3, 0.1], speck: [0, 0, 5], mango: [1.8, 14, 0], ananas: [1.4, 10, 0], erdbeeren: [2, 5, 0], himbeeren: [6.5, 4.5, 0],
  blaubeeren: [2.5, 10, 0], walnuesse: [6.7, 2.6, 0], cashews: [3, 6, 0], datteln: [8, 64, 0], rosinen: [4, 60, 0], chiasamen: [34, 0, 0],
  leinsamen: [27, 1.5, 0], bier: [0, 0.2, 0], orangensaft: [0.2, 8.4, 0], apfelsaft: [0.1, 10, 0], limonade: [0, 10.5, 0],
  snickers: [1.5, 48, 0.3], kekse: [2.5, 25, 0.5], popcorn: [10, 0.5, 1.5], reiswaffel: [3, 0.5, 0.8], quinoa: [2.5, 0.9, 0], couscous: [1.4, 0.3, 0],
  dinkelbrot: [5, 3, 1.1],
};

const r1 = (x: number): number => Math.round(x * 10) / 10;

/** Die drei Werte für eine Menge in Gramm, oder nichts, wenn das Lebensmittel nicht in der Tabelle steht. */
export function mikroFuer(key: string, gramm: number): Pick<FoodEntry, "faserG" | "zuckerG" | "salzG"> | null {
  const m = MIKRO[key];
  if (!m || !Number.isFinite(gramm) || gramm <= 0) return null;
  const f = gramm / 100;
  return { faserG: r1(m[0] * f), zuckerG: r1(m[1] * f), salzG: Math.round(m[2] * f * 100) / 100 };
}

export interface MikroSumme {
  faserG: number;
  zuckerG: number;
  salzG: number;
  /** Posten mit Werten und Posten insgesamt. */
  mit: number;
  von: number;
}

/**
 * Die Summe über alle Posten, die Werte tragen. Posten ohne Werte zählen
 * nicht mit und stehen in `von`: die Summe ist ein Mindestwert, kein Stand.
 */
export function mikroSumme(posten: FoodEntry[]): MikroSumme {
  const s: MikroSumme = { faserG: 0, zuckerG: 0, salzG: 0, mit: 0, von: posten.length };
  for (const p of posten) {
    if (p.faserG === undefined && p.zuckerG === undefined && p.salzG === undefined) continue;
    s.mit++;
    s.faserG += p.faserG ?? 0;
    s.zuckerG += p.zuckerG ?? 0;
    s.salzG += p.salzG ?? 0;
  }
  s.faserG = r1(s.faserG);
  s.zuckerG = r1(s.zuckerG);
  s.salzG = Math.round(s.salzG * 100) / 100;
  return s;
}

/**
 * Orientierung nach den Empfehlungen: Ballaststoffe mindestens 30 g am Tag
 * (DGE), freier Zucker unter 10 Prozent der Energie und Salz höchstens 6 g
 * (WHO und DGE). Zucker hier ist Gesamtzucker, auch aus Obst und Milch, und
 * deshalb nur ein Hinweis, kein Grenzwert.
 */
export const MIKRO_RICHTWERT = { faserG: 30, salzG: 6 } as const;
