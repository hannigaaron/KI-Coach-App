/**
 * Trainingssätze aus einem gesprochenen oder getippten Satz.
 *
 * Zwei Dinge liest diese Datei, beide ohne Modell:
 *
 * - Was gemacht wurde: "Bankdrücken 3x8 80 kg", "Klimmzüge 8, 7, 6", "ich hab
 *   aus dem Plan nur Bankdrücken und Rudern gemacht und stattdessen noch zwei
 *   Sätze Seitheben am Kabelzug".
 * - Was sich am Plan ändert: "tausch Kniebeuge gegen Beinpresse", "nimm Dips
 *   aus dem Plan", "Bankdrücken im Plan auf 4x6".
 *
 * Ob ein Wort eine Übung ist, weiss nur die Datenbank der App. Sie kommt als
 * `kennt` herein. Ohne diese Prüfung wäre "2 Sätze geschrieben" ein Training.
 * Gelesen wird nur, was dasteht: fehlt das Gewicht, bleibt es leer, und die
 * App fragt. Ein geratenes Gewicht stünde danach in der Kurve.
 */
import { foldUmlauts } from "./memory.js";

export interface SatzAngabe { kg?: number; wdh?: number; menge?: number }

export interface GemachteUebung {
  name: string;
  /** Wie viele Sätze gesagt wurden. Fehlt die Zahl, entscheidet der Plan oder eine Rückfrage. */
  anzahl?: number;
  saetze: SatzAngabe[];
  /** Sekunden oder Meter statt Wiederholungen. */
  einheit?: "sek" | "m";
  rir?: number;
}

export interface Protokoll {
  art: "protokoll";
  uebungen: GemachteUebung[];
  weggelassen: string[];
  /** "nur": genau die genannten Übungen aus dem Plan. "ganz": alles, ausser `weggelassen`. */
  plan?: "nur" | "ganz";
  /** "Die ersten drei Übungen." */
  erste?: number;
  letztesMal?: boolean;
  minuten?: number;
  tag?: string;
  /** Der Satz selbst, damit die App den Namen einer Einheit darin findet. */
  satz?: string;
  /** Satzteile, die weder Übung noch Füllwort sind. Der Aufrufer entscheidet, wohin damit. */
  rest: string[];
}

export interface PlanUebungSatz {
  art: "plan";
  aktion: "tauschen" | "entfernen" | "hinzufuegen" | "werte";
  uebung: string;
  neu?: string;
  saetze?: number;
  /** Ein Satz mehr oder weniger. */
  mehr?: number;
  wdh?: string;
  pauseSek?: number;
  nurHeute: boolean;
  satz?: string;
}

/** Zahlen zu dem, wonach die App gerade gefragt hat: "12 mit 10 kg". */
export interface Nachtrag { art: "nachtrag"; angabe: GemachteUebung; letztesMal?: boolean }

export type TrainingsAuftrag = Protokoll | PlanUebungSatz | Nachtrag | { art: "umbenennen"; neu: string } | { art: "rueckgaengig" };

type Kennt = (name: string) => boolean;

const Z: Record<string, string> = { ein: "1", eine: "1", einen: "1", einem: "1", zwei: "2", drei: "3", vier: "4", fünf: "5", fuenf: "5", sechs: "6", sieben: "7", acht: "8", neun: "9", zehn: "10", elf: "11", zwölf: "12", zwoelf: "12", fünfzehn: "15", zwanzig: "20" };
const G = "(?<![\\wäöüß])", E = "(?![\\wäöüß])";
const falte = (s: string): string => foldUmlauts(s.toLowerCase());
const zahl = (s: string): number => Number(s.replace(",", "."));

/** Schreibweisen auf eine bringen: "drei mal acht" wird "3x8", "Kilo" wird "kg". */
export function satzGlaetten(satz: string): string {
  return ` ${String(satz ?? "").replace(/\s+/g, " ").trim()} `
    .replace(/[„“"»«]/g, "")
    .replace(/(\d)\s*(?:kilogramm|kilos?|kgs?)(?![\wäöüß])/gi, "$1 kg")
    .replace(new RegExp(`${G}(${Object.keys(Z).join("|")})(?=\\s+(?:weitere[nr]?\\s+|kurze[nr]?\\s+)?(?:sätze?n?|satz|sets?|runden?|mal|x|wdh|wiederholung|reps?|kg|kilo|minuten|min|sekunden|übungen|uebungen))`, "gi"), (m) => Z[m.toLowerCase()]!)
    .replace(new RegExp(`(\\d+)\\s*(?:mal|×|\\*)\\s*(${Object.keys(Z).join("|")}|\\d+)${E}`, "gi"), (_, a: string, b: string) => `${a}x${Z[b.toLowerCase()] ?? b}`)
    .replace(/(\d+)\s*x\s*(?=\d)/gi, "$1x")
    .replace(/(\d+)\s*(?:runden?|durchgänge|durchgang|sets?|saetze|sätzen?|satze|satz)(?![\wäöüß])/gi, "$1 Sätze")
    .replace(/(\d+)\s*(?:wiederholung(?:en)?|wdhs?\.?|reps?)(?![\wäöüß])/gi, "$1 Wdh")
    // "10, 8 und 6 Wiederholungen" sind drei Sätze. Nur die Zahl vor dem Wort zu
    // lesen machte daraus dreimal 6.
    .replace(/(?<![\dx.,])(\d{1,3}(?:\s*,\s*\d{1,3})*\s*(?:,|und)\s*\d{1,3})\s*Wdh/gi, (_, l: string) => l.replace(/\s*(?:,|und)\s*/gi, ", "))
    .replace(/(\d+)\s*(?:sekunden|sek\.?|s)(?![\wäöüß])/gi, "$1 Sek")
    .replace(/(\d+)\s*(?:kilo|kg)\s*(?=\w)/gi, "$1 kg ")
    .replace(/(\d+)er(?=\s+(?:kurzhantel\w*|hantel\w*|kh))/gi, "$1 kg")
    .replace(/(\d+(?:[.,]\d+)?)\s*kg\s*x\s*/gi, "$1kg×")
    .replace(/\s+/g, " ").trim();
}

/** Nimmt die Zahlen aus einem Stück und gibt zurück, was davon übrig bleibt. */
export function angabeLesen(stueck: string): { angabe: Omit<GemachteUebung, "name">; rest: string } {
  let s = ` ${stueck} `;
  const nimm = (re: RegExp): RegExpExecArray | null => {
    const m = re.exec(s);
    if (m) s = `${s.slice(0, m.index)} ${s.slice(m.index + m[0].length)}`;
    return m;
  };
  const a: Omit<GemachteUebung, "name"> = { saetze: [] };
  const r = nimm(/(?:mit\s+)?(\d)\s*(?:wdh\s+)?(?:in\s+reserve|im\s+tank|rir)(?![\wäöüß])|(?:mit\s+)?rir\s*(\d)/i);
  if (r) a.rir = Number(r[1] ?? r[2]);
  const koerper = nimm(/(?:mit\s+|nur\s+)?(?:ohne\s+(?:zusatz)?gewicht|(?:eigenem\s+)?(?:körper|koerper|eigen)gewicht)(?![\wäöüß])/i) !== null;
  nimm(/(?:zusatz(?:gewicht)?)(?![\wäöüß])/i);
  nimm(/(?:je|pro)\s+(?:seite|arm|bein|hand|hantel)(?![\wäöüß])/i);

  // "80 kg x 8, 80 kg x 8, 75 kg x 7" oder "80x8, 75x7": jeder Satz einzeln.
  const einzeln: SatzAngabe[] = [];
  for (;;) {
    const m = nimm(/(\d+(?:[.,]\d+)?)kg×(\d{1,3})(?!\s*(?:kg|x|\d))/i) ?? nimm(/(?<![\dx,.])(1[3-9]|[2-9]\d|[1-4]\d\d)(?:[.,]\d+)?x(\d{1,2})(?![\dx])(?!\s*kg)/i);
    if (!m) break;
    einzeln.push({ kg: zahl(m[1]!), wdh: Number(m[2]) });
  }
  const paare = [...s.matchAll(/(\d+(?:[.,]\d+)?)\s*kg\s*(?:für|fuer|mit|a|à)?\s*(\d{1,2})(?!\s*(?:kg|sätze|x|[.,]?\d))(?:\s*wdh)?/gi)];
  if (paare.length > 1) {
    for (const m of paare) { einzeln.push({ kg: zahl(m[1]!), wdh: Number(m[2]) }); s = s.replace(m[0], " "); }
  }

  const drei = nimm(/(?<!\d)(\d{1,2})x(\d{1,3})x(\d+(?:[.,]\d+)?)(?:\s*kg)?/i);
  const anzahl = nimm(/(?<![\d,.])(\d{1,2})\s*Sätze/i);
  // "5x100 kg" ohne Leerzeichen sind fünf Wiederholungen mit 100, "3x8 80 kg" sind drei Sätze.
  const mitKg = !drei ? nimm(/(?<!\d)(\d{1,2})x(\d{2,3}(?:[.,]\d+)?)\s*kg/i) : null;
  const zwei = !drei && !mitKg ? nimm(/(?<!\d)(\d{1,2})x(\d{1,3})(?:\s*(?:-|bis)\s*(\d{1,2}))?(\s*Sek|\s*m(?![\wäöüß]))?(?:\s*wdh)?/i) : null;
  const kg = nimm(/(?:mit\s+|bei\s+|@\s*|à\s*|auf\s+|je\s+)*(\d+(?:[.,]\d+)?)\s*kg(?![\wäöüß])/i);
  const sek = nimm(/(?:je\s+|à\s*|für\s+)?(\d{1,3})\s*Sek(?![\wäöüß])/i);
  const wdh = nimm(/(?:je\s+|à\s*|mit\s+|a\s+)*(\d{1,3})\s*Wdh/i);
  // Übrige Zahlen sind Wiederholungen je Satz: "Klimmzüge 8, 7, 6".
  const lose = [...s.matchAll(/(?<![\wäöüß,.])(\d{1,3})(?![\wäöüß]|[.,]\d)/g)].map((m) => Number(m[1])).filter((n) => n > 0 && n <= 100);
  if (lose.length) s = s.replace(/(?:(?:je|à|a|mit|mal)\s+)?(?<![\wäöüß,.])\d{1,3}(?![\wäöüß]|[.,]\d)/g, " ");

  // "1x5 mit 180": sind die Wiederholungen klar, ist die Zahl hinter "mit" das Gewicht.
  let mitZahl: number | undefined;
  if (zwei && !zwei[4] && !kg) {
    const m = /(?:mit|bei|@)\s*(\d{1,3})(?!\d|\s*(?:Wdh|Sek|kg|x))/i.exec(stueck);
    if (m) { mitZahl = Number(m[1]); if (lose[lose.length - 1] === mitZahl) lose.pop(); s = s.replace(/(?:mit|bei|@)\s*\d{0,3}(?=\s|$)/i, " "); }
  }
  const gewicht = mitZahl !== undefined ? mitZahl : drei ? zahl(drei[3]!) : mitKg ? zahl(mitKg[2]!) : kg ? zahl(kg[1]!) : koerper ? 0 : undefined;
  const mit = (x: SatzAngabe): SatzAngabe => (gewicht === undefined ? x : { ...x, kg: x.kg ?? gewicht });
  if (einzeln.length) {
    const n = anzahl ? Number(anzahl[1]) : einzeln.length;
    a.saetze = einzeln.length === 1 && n > 1 ? Array.from({ length: n }, () => ({ ...einzeln[0]! })) : einzeln;
    a.anzahl = a.saetze.length;
  } else {
    const n = drei ? Number(drei[1]) : anzahl ? Number(anzahl[1]) : zwei ? Number(zwei[1]) : undefined;
    const w = drei ? Number(drei[2]) : mitKg ? Number(mitKg[1]) : zwei && !zwei[4] && !anzahl ? Number(zwei[2]) : wdh ? Number(wdh[1]) : undefined;
    const zeit = sek ? Number(sek[1]) : zwei?.[4] ? Number(zwei[2]) : undefined;
    if (zeit !== undefined) {
      a.einheit = zwei?.[4] && /m/.test(zwei[4]) ? "m" : "sek";
      a.anzahl = n ?? 1;
      a.saetze = Array.from({ length: a.anzahl }, () => mit({ menge: zeit }));
    } else if (w === undefined && lose.length > 1) {
      a.saetze = lose.map((x) => mit({ wdh: x }));
      a.anzahl = Math.max(n ?? 0, lose.length);
    } else {
      const reps = w ?? lose[0];
      if (n !== undefined || reps !== undefined || gewicht !== undefined) {
        if (n !== undefined) a.anzahl = n;
        else if (reps !== undefined || gewicht !== undefined) a.anzahl = 1;
        a.saetze = Array.from({ length: a.anzahl ?? 0 }, () => mit(reps === undefined ? {} : { wdh: reps }));
      }
    }
  }
  if (a.anzahl !== undefined && a.anzahl > 12) { a.anzahl = 12; a.saetze = a.saetze.slice(0, 12); }
  return { angabe: a, rest: s.replace(/\s+/g, " ").trim() };
}

/** Wörter, die um eine Übung herumstehen und nicht zu ihrem Namen gehören. */
const DRUMRUM = /(?<![\wäöüß])(?:ich|wir|hab|habe|haben|heute|gestern|vorgestern|nur|noch|auch|nochmal|eben|gerade|vorhin|dann|danach|zuerst|zum schluss|am ende|am anfang|insgesamt|jeweils|je|dazu|zusätzlich|extra|bloß|bloss|leider|doch|mal|so|halt|also|ja|ok|okay|hey|hi|von|vom|aus dem|aus|in dem|im|dem|den|der|die|das|des|ein|eine|einen|paar|weitere|weiteren|mit|mir|bei|beim|für|a|à|plan|trainingsplan|training|einheit|workout|gym|studio|sätze|satz|gemacht|geschafft|absolviert|gedrückt|gezogen|gebeugt|gehoben|trainiert|fertig|erledigt|geschafft|war|waren|gab|es|und|trag\w*|schreib\w*|notier\w*|ein|auf|bitte|protokollier\w*|log\w*|übung|übungen|ersten?|kg|wdh|sek|gewicht|wiederholungen|statt)(?![\wäöüß])/gi;
const namePutzen = (s: string): string => {
  let t = ` ${s} `.replace(/[.:!?()]/g, " ").replace(/\s+/g, " ").trim();
  // Nur vorn und hinten: "Seitheben am Kabelzug" und "Trizeps mit Seil" behalten ihre Mitte.
  for (let i = 0; i < 12; i++) {
    const vorher = t;
    t = t.replace(new RegExp(`^${DRUMRUM.source}\\s*`, "i"), "").replace(new RegExp(`\\s*${DRUMRUM.source}$`, "i"), "")
      .replace(/^[\s,x×-]+|[\s,x×-]+$/g, "").replace(/\s+(?:am|an|zu)$/i, "").trim();
    if (t === vorher) break;
  }
  return t;
};

const VORBEI = /\b(gemacht|geschafft|absolviert|gedrueckt|gezogen|gebeugt|gehoben|trainiert|durchgezogen|weggelassen|ausgelassen|erledigt|fertig|hab|habe|haben)\b/;
const KOMMT = /\b(will|moechte|werde|wuerde|koennte|soll|sollte|morgen|uebermorgen|naechste\w*|stell|bau|plan mir|plane|nachher|spaeter|ab jetzt|kuenftig)\b/;
const WEG = /\b(weggelassen|ausgelassen|nicht|kein\w*|ausser|ohne|uebersprungen|gestrichen)\b/;

/** Trennt in Stücke. Reine Zahlen hinter einem Komma gehören zur Übung davor. */
function stuecke(s: string): string[] {
  const roh = s.split(/\s*[;\n]\s*|,\s+|,(?=[a-zäöüß])|\.\s+|\s+(?:und|sowie|plus|aber|dann|danach|außerdem|ausserdem|dafür|dafuer|stattdessen|anschließend|anschliessend)(?=\s)/i).map((x) => x.trim()).filter(Boolean);
  const aus: string[] = [];
  for (const x of roh) {
    const nurZahl = !/[a-zäöüß]/i.test(x.replace(/(?<=\d)\s*(?:kg|x|×|wdh|sek|sätze)+|(?:^|\s)(?:mit|je|bei|x|dann|à|a|einmal|noch|kg×?\d*)(?=\s|$)/gi, ""));
    if (nurZahl && aus.length) aus[aus.length - 1] += `, ${x}`;
    else aus.push(x);
  }
  return aus;
}

/** Zwei Übungen ohne Trenner: "Kniebeugen Beinpresse". Gibt die Stelle, an der beide bekannt sind. */
function zweiNamen(s: string, kennt: Kennt): [string, string] | null {
  const w = s.split(" ");
  for (let i = 1; i < w.length; i++) {
    const a = namePutzen(w.slice(0, i).join(" ")), b = namePutzen(angabeLesen(w.slice(i).join(" ")).rest);
    if (a && b && kennt(a) && kennt(b)) return [a, w.slice(i).join(" ")];
  }
  return null;
}

/**
 * Liest, was im Training passiert ist. `null`, wenn der Satz kein Training mit
 * Übungen ist.
 */
export function protokollAusSatz(satz: string, kennt: Kennt): Protokoll | null {
  const roh = satzGlaetten(satz);
  const t = falte(roh);
  if (!roh || t.length > 600 || /\?\s*$/.test(roh) || /^(was|wie|wann|welche\w*|soll|kann|darf|muss ich|zeig|warum|wieso|tausch\w*|ersetz\w*|erinner\w*)\b/.test(t)) return null;
  const vorbei = VORBEI.test(t) || /^(trag|notier\w*|schreib\w*|log\w*|protokollier\w*)\b/.test(t);
  if (KOMMT.test(t) && !/\b(gemacht|geschafft|absolviert|weggelassen|ausgelassen)\b/.test(t)) return null;

  const p: Protokoll = { art: "protokoll", uebungen: [], weggelassen: [], rest: [] };
  if (/\bwie (das )?(letztes|letzte|beim letzten|letzten) mal\b/.test(t)) p.letztesMal = true;
  let s = roh.replace(/(?<![\wäöüß])(?:genau\s+)?wie\s+(?:das\s+|beim\s+)?letzte[sn]?\s+mal(?![\wäöüß])/i, " ");
  const dauer = /(\d{2,3})\s*(?:minuten|min)(?![\wäöüß])/i.exec(s);
  if (dauer) { p.minuten = Number(dauer[1]); s = s.replace(dauer[0], " "); }

  const vomPlan = /\b(push|pull|beine|oberkoerper|unterkoerper|ganzkoerper|plan|trainingsplan|einheit|training|workout|uebungen|programm)\b/.test(t);
  const erste = /\b(?:nur\s+)?(?:die\s+)?ersten?\s+(\d+|zwei|drei|vier|fuenf|sechs)\s+uebungen\b/.exec(t);
  if (erste && vorbei) { p.erste = Number(Z[erste[1]!] ?? erste[1]); p.plan = "nur"; s = s.replace(/(?:nur\s+)?(?:die\s+)?ersten?\s+\S+\s+(?:übungen|uebungen)/i, " "); }
  else if (vomPlan && /\b(alles|alle uebungen|ganze[nrs]?|komplett\w*|vollstaendig|wie geplant|nach plan|durchgezogen)\b/.test(t) && vorbei) p.plan = "ganz";
  else if (/\b(nur|bloss|lediglich)\b/.test(t) && vorbei) p.plan = "nur";
  s = s.replace(/(?<![\wäöüß])(?:bis auf|außer|ausser)(?![\wäöüß])/gi, ", ohne").replace(/(?<![\wäöüß])(?:alles|alle|ganze[nrs]?|komplett\w*|vollständig\w*|wie geplant|nach plan|durchgezogen|lediglich)(?![\wäöüß])/gi, " ").replace(/\s+/g, " ").trim();

  let ohneWeiter = false;
  for (const teil of stuecke(s)) {
    let x = teil;
    // "Statt Kniebeugen Beinpresse gemacht" und "Beinpresse statt Kniebeugen".
    const vorn = /^(.*?)(?<![\wäöüß])(?:an)?statt(?![\wäöüß])\s+(?:der|die|den|dem|das)?\s*(.+)$/i.exec(x);
    if (vorn) {
      const davor = namePutzen(angabeLesen(vorn[1]!).rest);
      if (davor && kennt(davor)) {
        const alt = angabeLesen(vorn[2]!);
        const name = namePutzen(alt.rest);
        if (!kennt(name)) return null;
        p.weggelassen.push(name);
        // Die Zahlen gehören zur neuen Übung, auch wenn sie hinten stehen.
        x = `${vorn[1]} ${(vorn[2]!.match(/\d[\d.,x×]*|(?<![\wäöüß])(?:kg|Sätze|Wdh|Sek)(?![\wäöüß])/g) ?? []).join(" ")}`;
      } else {
        const zwei = zweiNamen(vorn[2]!, kennt);
        if (!zwei) {
          const name = namePutzen(vorn[2]!);
          if (kennt(name)) { p.weggelassen.push(name); continue; }
          return null;
        }
        p.weggelassen.push(zwei[0]); x = zwei[1];
      }
    }
    const f = falte(x);
    const { angabe, rest } = angabeLesen(x);
    const neg: boolean = WEG.test(f) || (ohneWeiter && !angabe.saetze.length && !VORBEI.test(f));
    const name = namePutzen(rest.replace(/(?<![\wäöüß])(?:weggelassen|ausgelassen|übersprungen|gestrichen|nicht|keine?n?|ohne)(?![\wäöüß])/gi, " ").replace(/\s+/g, " "));
    if (!name) {
      // "3 Sätze gemacht" ohne Namen hängt an der Übung davor.
      const letzte = p.uebungen[p.uebungen.length - 1];
      if (angabe.saetze.length && letzte && !letzte.saetze.length) Object.assign(letzte, angabe);
      ohneWeiter = neg && /\b(ohne|ausser)\b/.test(f);
      continue;
    }
    if (/^(push|pull|beine?|brust|ruecken|schultern?|arme?|bizeps|trizeps|bauch|core|oberkoerper|unterkoerper|ganzkoerper|krafttraining|kraft|sport)( [a-c1-4])?$/.test(falte(name))) { ohneWeiter = false; continue; }
    if (!kennt(name)) { p.rest.push(teil); ohneWeiter = false; continue; }
    if (neg) { p.weggelassen.push(name); ohneWeiter = true; continue; }
    ohneWeiter = false;
    p.uebungen.push({ name, ...angabe });
  }

  if (!p.uebungen.length && !p.weggelassen.length && !p.erste && p.plan !== "ganz") return null;
  const mitZahl = p.uebungen.filter((u) => u.saetze.length);
  if (!vorbei) {
    // Ohne "gemacht" zählt nur, was wie ein Protokoll aussieht: eine Übung mit
    // Zahlen, oder mehrere, von denen eine ein Gewicht trägt. "Bankdrücken 3x8,
    // Dips 3x10" ist die Bestellung einer Einheit.
    if (!mitZahl.length || mitZahl.length !== p.uebungen.length || p.weggelassen.length || p.rest.length) return null;
    if (p.uebungen.length > 1 && (/[a-z]:/i.test(roh) || !p.uebungen.some((u) => u.saetze.some((x) => x.kg !== undefined)))) return null;
    if (p.uebungen.length === 1 && !mitZahl[0]!.saetze.some((x) => x.wdh !== undefined || x.menge !== undefined || x.kg !== undefined)) return null;
  }
  // "Nur 60 Minuten Rudern gemacht" ist eine Dauer und kein Satz.
  if (p.minuten && !mitZahl.length && !p.weggelassen.length && p.plan !== "ganz" && !p.erste) return null;
  if (!p.uebungen.length && p.weggelassen.length && !p.plan) {
    if (!vomPlan && !/\b(weggelassen|ausgelassen|uebersprungen)\b/.test(t)) return null;
  }
  return p;
}

/* ---------- Den Plan ändern ---------- */

const PLANWORT = /\b(trainingsplan|plan|einheit|programm)\b/;
const DAUERHAFT = /\b(ab jetzt|ab sofort|kuenftig|in zukunft|immer|dauerhaft|grundsaetzlich|ab heute|von jetzt an)\b/;
const INS = /\b(?:in|im|ins|zu[mr]?|auf)\b(?: \w+)? \S*(?:plan|einheit|programm|push|pull|bein\w*|oberkoerper\w*|unterkoerper\w*|ganzkoerper\w*)\b/;
/** Was um den Auftrag herumsteht. Der Name einer Einheit bleibt im ganzen Satz und wird in der App gesucht. */
const ORT = /(?<![\wäöüß])(?:(?:dauerhaft|bitte|mal|einfach|lieber|ab jetzt|ab sofort|ab heute|künftig|in zukunft|von jetzt an|immer|nur|für heute|heute|diesmal|auch|noch|wieder|mir|jetzt|gleich)|(?:in|im|aus|vom|von|zu|zum|am|an|auf|für)\s+(?:den|dem|der|die|das|meinen|meinem|meiner|mein)?\s*(?:trainings?plan|plan|training|programm|einheit(?:\s+\S+)?|(?:push|pull|beine?|bein|oberkörper|unterkörper|ganzkörper|rücken|brust)[- ]?(?:tag|training|einheit)?(?:\s+[a-c1-4](?![\wäöüß]))?))(?![\wäöüß])/gi;

export function planUebungAusSatz(satz: string, kennt: Kennt): PlanUebungSatz | null {
  const roh = satzGlaetten(satz).replace(/[.!]+$/, "");
  const t = falte(roh);
  if (!roh || t.length > 240 || /\?\s*$/.test(roh) || /^(was|wie|wann|welche\w*|warum|wieso|zeig)\b/.test(t)) return null;
  if (/\b(gemacht|geschafft|absolviert|weggelassen|ausgelassen|gegessen)\b/.test(t)) return null;
  const nurHeute = /\b(heute|diesmal)\b/.test(t) && !DAUERHAFT.test(t);
  const kern = roh.replace(ORT, " ").replace(/\s+/g, " ").trim();
  const fertig = (x: Omit<PlanUebungSatz, "art" | "nurHeute">): PlanUebungSatz => ({ art: "plan", nurHeute, ...x });
  const name = (x: string): string => namePutzen(x);
  const werte = (x: string): Pick<PlanUebungSatz, "saetze" | "wdh" | "pauseSek"> & { rest: string } => {
    let r = ` ${x} `;
    const aus: Pick<PlanUebungSatz, "saetze" | "wdh" | "pauseSek"> = {};
    const nimm = (re: RegExp) => { const m = re.exec(r); if (m) r = r.replace(m[0], " "); return m; };
    const pm = nimm(/(\d+(?:[.,]\d+)?)\s*(minuten?|min|sek|sekunden)\s*(?:pause)?/i);
    if (pm && /pause/i.test(x)) aus.pauseSek = Math.round(zahl(pm[1]!) * (/^m/i.test(pm[2]!) ? 60 : 1));
    nimm(/pausen?(?:zeit)?/i);
    const zwei = nimm(/(\d{1,2})x(\d{1,2}(?:\s*(?:-|bis)\s*\d{1,2})?)/i);
    if (zwei) { aus.saetze = Number(zwei[1]); aus.wdh = zwei[2]!.replace(/\s*bis\s*/i, "-").replace(/\s/g, ""); }
    const n = nimm(/(\d{1,2})\s*Sätze/i);
    if (n) aus.saetze = Number(n[1]);
    const w = nimm(/(\d{1,2}(?:\s*(?:-|bis)\s*\d{1,2})?)\s*(?:Wdh|wiederholungen)/i);
    if (w) aus.wdh = w[1]!.replace(/\s*bis\s*/i, "-").replace(/\s/g, "");
    return { ...aus, rest: r.replace(/(?<![\wäöüß])(?:auf|mit|zu|à|je)(?=\s*$|\s+(?:auf|mit)\b)/gi, " ").replace(/\s+/g, " ").trim() };
  };

  // Tauschen.
  const tausch = /^(?:.*?\s)?(?:tausch\w*|ersetz\w*|wechs[el]+\w*)\s+(.+?)\s+(?:gegen|durch|mit|zu)\s+(.+?)(?:\s+(?:aus|ein|ersetzen|tauschen))?$/i.exec(kern)
    ?? /^(?:.*?\s)?(?:statt|anstatt|anstelle von)\s+(.+?),?\s+(?:will ich|möchte ich|mach ich|mache ich|nehm ich|nehme ich|kommt|soll)\s+(.+?)(?:\s+(?:machen|rein|nehmen|kommen))?$/i.exec(kern)
    ?? /^(?:.*?\s)?(?:nimm|mach|schmeiß|streich|wirf)\s+(.+?)\s+(?:raus|weg)?,?\s*(?:und\s+)?(?:dafür|stattdessen)\s+(.+?)(?:\s+(?:rein|dazu|hin))?$/i.exec(kern);
  if (tausch) {
    const v = werte(tausch[2]!);
    const alt = name(tausch[1]!), neu = name(v.rest);
    if (alt && neu && kennt(alt) && kennt(neu)) return fertig({ aktion: "tauschen", uebung: alt, neu, ...(v.saetze ? { saetze: v.saetze } : {}), ...(v.wdh ? { wdh: v.wdh } : {}) });
  }
  // "Beinpresse statt Kniebeuge", ohne "gemacht": nur mit Plan oder heute, sonst ist es unklar.
  const statt = /^(?:(?:ich\s+)?(?:will|möchte|nimm|mach\w*|nehme?)\s+)?(.+?)\s+(?:statt|anstatt|anstelle von)\s+(.+?)(?:\s+(?:machen|rein|nehmen))?$/i.exec(kern);
  if (statt && (PLANWORT.test(t) || nurHeute || DAUERHAFT.test(t) || /\b(nimm|mach|will|moechte)\b/.test(t))) {
    const v = werte(statt[1]!);
    const neu = name(v.rest), alt = name(statt[2]!);
    if (alt && neu && kennt(alt) && kennt(neu)) return fertig({ aktion: "tauschen", uebung: alt, neu, ...(v.saetze ? { saetze: v.saetze } : {}), ...(v.wdh ? { wdh: v.wdh } : {}) });
  }

  // "Heute statt Kniebeugen Beinpresse": beide Namen stehen ohne Trenner da.
  const ohneTrenner = /^(?:statt|anstatt|anstelle von)\s+(.+)$/i.exec(kern);
  if (ohneTrenner) {
    const zweier = zweiNamen(ohneTrenner[1]!, kennt);
    if (zweier) {
      const v = werte(zweier[1]);
      return fertig({ aktion: "tauschen", uebung: zweier[0], neu: name(v.rest), ...(v.saetze ? { saetze: v.saetze } : {}), ...(v.wdh ? { wdh: v.wdh } : {}) });
    }
  }

  // "Mach aus Klimmzug lieber Latzug".
  const ausX = /^(?:.*?\s)?mach\w*\s+aus\s+(.+)$/i.exec(kern);
  const paar = ausX ? zweiNamen(ausX[1]!, kennt) : null;
  if (paar) return fertig({ aktion: "tauschen", uebung: paar[0], neu: name(werte(paar[1]).rest) });

  // "Ich will kein Kreuzheben mehr im Plan."
  const kein = /(?<![\wäöüß])keine?n?\s+(.+?)\s+mehr(?:\s+(?:machen|haben|drin))?$/i.exec(kern);
  if (kein && (PLANWORT.test(t) || DAUERHAFT.test(t) || /\bmachen$/.test(t))) {
    const u = name(kein[1]!);
    if (u && kennt(u)) return fertig({ aktion: "entfernen", uebung: u });
  }

  // Ein Satz mehr oder weniger.
  const delta = /(\d|einen?|zwei)?\s*(?:Sätze|satz)\s+(mehr|weniger)|(?:noch|zusätzlich)\s+(\d|einen?|zwei)\s+(?:Sätze|satz)/i.exec(kern);
  if (delta && /\b(mehr|weniger)\b/.test(t)) {
    const n = Number(Z[(delta[1] ?? "1").toLowerCase()] ?? delta[1] ?? 1) || 1;
    const u = name(kern.replace(delta[0], " ").replace(/(?<![\wäöüß])(?:mach\w*|gib|bei|beim|will|ich)(?![\wäöüß])/gi, " "));
    if (u && kennt(u)) return fertig({ aktion: "werte", uebung: u, mehr: /weniger/i.test(delta[2]!) ? -n : n });
  }

  // Raus damit.
  const raus = /^(?:.*?\s)?(?:nimm|nehme?|streich\w*|entfern\w*|lösch\w*|schmeiß\w*|wirf|lass|mach)\s+(.+?)(?:\s+(?:raus|weg|rausnehmen))?$/i.exec(kern);
  if (raus && (/\baus (?:dem |der |meinem |meiner )?\S*(?:plan|einheit|programm|tag|training)\b/.test(t) || /\b(raus|weg|streich\w*|entfern\w*|loesch\w*|rausnehmen)\b/.test(t))) {
    const u = name(raus[1]!);
    if (u && kennt(u)) return fertig({ aktion: "entfernen", uebung: u });
    return null;
  }

  // Dazu.
  const dazu = /^(?:.*?\s)?(?:füg\w*|nimm|nehme?|pack\w*|setz\w*|bau\w*|trag|will|möchte|brauch\w*)\s+(.+?)(?:\s+(?:dazu|hinzu|rein|auf|ein|mit rein|hinzufügen|dazunehmen|einbauen))?$/i.exec(kern);
  if (dazu && (/\b(dazu|hinzu|rein|hinzufuegen|dazunehmen|einbauen)\b/.test(t) || (INS.test(t) && /\b(fueg|pack|trag|setz|bau)\w*\b/.test(t))) && !/\bauf\s+\d/.test(falte(kern))) {
    const v = werte(dazu[1]!);
    const u = name(v.rest);
    if (u && kennt(u)) return fertig({ aktion: "hinzufuegen", uebung: u, ...(v.saetze ? { saetze: v.saetze } : {}), ...(v.wdh ? { wdh: v.wdh } : {}), ...(v.pauseSek ? { pauseSek: v.pauseSek } : {}) });
  }

  // Werte: "Bankdrücken auf 4x6", "bei Klimmzügen 2 Minuten Pause".
  const v = werte(kern);
  if (v.saetze === undefined && v.wdh === undefined && v.pauseSek === undefined) return null;
  const auftrag = /^(mach|aender|stell|setz|erhoeh|reduzier|senk)\w*\b/.test(falte(kern)) || PLANWORT.test(t) || DAUERHAFT.test(t) || (v.pauseSek !== undefined && !nurHeute) || /\bnur noch\b/.test(t);
  if (!auftrag || /\bkg\b/.test(t)) return null;
  const u = name(v.rest.replace(/(?<![\wäöüß])(?:mach\w*|änder\w*|stell\w*|setz\w*|erhöh\w*|reduzier\w*|senk\w*|soll|sollen|haben|sein|sind)(?![\wäöüß])/gi, " ").replace(/\s+/g, " "));
  if (!u || !kennt(u)) return null;
  return fertig({ aktion: "werte", uebung: u, ...(v.saetze ? { saetze: v.saetze } : {}), ...(v.wdh ? { wdh: v.wdh } : {}), ...(v.pauseSek ? { pauseSek: v.pauseSek } : {}) });
}

/** "12 mit 10 kg", "80 kg", "wie letztes Mal", direkt nach der Frage der App. */
export function nachtragAusSatz(satz: string): Nachtrag | null {
  const roh = satzGlaetten(satz);
  const t = falte(roh);
  if (/\bwie (das |beim )?letzte\w* mal\b/.test(t)) return { art: "nachtrag", angabe: { name: "", saetze: [] }, letztesMal: true };
  const { angabe, rest } = angabeLesen(roh);
  if (!angabe.saetze.length || namePutzen(rest).replace(/(?<![\wäöüß])(?:jedes|jeden|alle|mal|ungefähr|circa|etwa|beide)(?![\wäöüß])/gi, "").trim()) return null;
  return { art: "nachtrag", angabe: { name: "", ...angabe } };
}
