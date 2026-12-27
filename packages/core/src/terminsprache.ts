import { foldUmlauts } from "./memory.js";
import { tagAusText, tagVerschieben } from "./tagwahl.js";

/**
 * Termine aus einem gesprochenen Satz, ohne Sprachmodell.
 *
 * Der Anlass: "Trag morgen um 15 Uhr Zahnarzt ein" landete im Regelweg beim
 * Essen, mit der Frage nach den Nährwerten von "Zahnarzt". Ein Coach, der den
 * Kalender kennt, muss den häufigsten Kalendersatz verstehen, auch ohne KI.
 *
 * Gelesen wird nur, was dasteht. Fehlt die Uhrzeit, fragt die App nach, statt
 * eine zu raten. Eine Stunde von 1 bis 6 ohne "früh" ist nachmittags gemeint:
 * niemand legt den Zahnarzt auf drei Uhr nachts. Die Antwort nennt die Zeit
 * immer, also fällt eine falsche Lesart sofort auf.
 */

export type TerminAktion = "eintragen" | "verschieben" | "loeschen" | "tag" | "woche" | "frei" | "wann" | "zeitfehlt" | "ganztags";

export interface TerminSatz {
  aktion: TerminAktion;
  /** Der neue Termin. */
  titel?: string;
  /** Woran ein bestehender erkannt wird. "letzter" ist der, um den es gerade ging. */
  suche?: string;
  tag?: string;
  uhrzeit?: string;
  minuten?: number;
  /** Ob die Dauer im Satz stand. Sonst nennt die Antwort die Annahme. */
  dauerGenannt?: boolean;
  /** Der letzte Tag eines ganztägigen Eintrags, eingeschlossen. */
  bisTag?: string;
  zielTag?: string;
  zielUhrzeit?: string;
  /** Der zweite Tag, für "am Wochenende". */
  tagZwei?: string;
  /** "jeden Montag": der Satz meint eine Serie. */
  serie?: boolean;
}

const ZAHL: Record<string, number> = { eins: 1, ein: 1, eine: 1, einer: 1, einem: 1, zwei: 2, drei: 3, vier: 4, fuenf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwoelf: 12 };
const Z = "(\\d{1,2}|eins|zwei|drei|vier|fuenf|sechs|sieben|acht|neun|zehn|elf|zwoelf)";
const zahl = (w: string): number => (/^\d/.test(w) ? Number(w) : ZAHL[w] ?? NaN);
const hhmm = (min: number): string => `${String(Math.floor(((min + 1440) % 1440) / 60)).padStart(2, "0")}:${String(((min % 60) + 60) % 60).padStart(2, "0")}`;

interface Zeit { von: number; bis?: number; rest: string }

/** Uhrzeit oder Zeitraum. `rest` ist der Satz ohne diese Stelle, für den Titel. */
export function zeitAusSatz(satz: string): Zeit | null {
  const t = foldUmlauts(satz.toLowerCase());
  const frueh = /\b(frueh|morgens|vormittags?|in der frueh|nachts)\b|\b(heute|morgen) (frueh|vormittag)\b/.test(t);
  const abend = /\b(abends?|heute abend|morgen abend|nachmittags?|spaet)\b/.test(t);
  // Dreizehn Uhr und später ist eindeutig. Darunter entscheidet der Satz.
  const tageszeit = (min: number, eindeutig: boolean): number => {
    const h = Math.floor(min / 60);
    if (eindeutig || h >= 13 || h === 0) return min;
    if (abend && h < 12) return min + 720;
    if (!frueh && h >= 1 && h <= 6) return min + 720;
    return min;
  };
  const treffer = (re: RegExp, lesen: (m: RegExpExecArray) => { von: number; bis?: number } | null): Zeit | null => {
    const m = re.exec(t);
    const z = m ? lesen(m) : null;
    if (!m || !z || !Number.isFinite(z.von) || z.von >= 1440 || (z.bis !== undefined && !Number.isFinite(z.bis))) return null;
    // Gefaltet ist "ü" zwei Zeichen, also wird im Original neu gesucht.
    return { ...z, rest: ohneStelle(satz, t, m.index, m[0].length) };
  };
  const minute = (s: string | undefined): number => (s ? Number(s) : 0);
  const u = `${Z}(?:\\s*uhr\\s*(\\d{2})(?!\\d)|[:.](\\d{2})(?:\\s*uhr)?|(?:\\s*uhr)?)`;
  const spanne = (a: number, b: number, eindeutigA: boolean): { von: number; bis: number } => {
    const von = tageszeit(a, eindeutigA);
    let bis = b;
    // "von 7 bis 9 abends", "von 11 bis 1": das Ende liegt immer nach dem Beginn.
    while (bis <= von) bis += 720;
    return { von, bis };
  };
  return treffer(new RegExp(`\\b(?:von|zwischen)\\s+${u}\\s*(?:bis|und|-|–)\\s*${u}`), (m) => spanne(zahl(m[1]!) * 60 + minute(m[2] ?? m[3]), zahl(m[4]!) * 60 + minute(m[5] ?? m[6]), false))
    ?? treffer(new RegExp(`\\b(?:um\\s+|ab\\s+)?(\\d{1,2})(?:[:.](\\d{2}))?(?:\\s*uhr)?\\s*(?:bis|-|–)\\s*(\\d{1,2})(?:[:.](\\d{2}))?\\s*uhr\\b`), (m) => spanne(Number(m[1]) * 60 + minute(m[2]), Number(m[3]) * 60 + minute(m[4]), false))
    ?? treffer(new RegExp(`\\b(?:(?:so|etwa|ca|circa|gegen|um|ab)\\s+)*halb\\s+${Z}\\b(?:\\s*uhr)?`), (m) => ({ von: tageszeit(zahl(m[1]!) * 60 - 30, false) }))
    ?? treffer(new RegExp(`\\b(?:(?:so|etwa|ca|circa|gegen|um|ab)\\s+)*(?:dreiviertel|drei viertel)\\s+${Z}\\b(?:\\s*uhr)?`), (m) => ({ von: tageszeit(zahl(m[1]!) * 60 - 15, false) }))
    ?? treffer(new RegExp(`\\b(?:(?:so|etwa|ca|circa|gegen|um|ab)\\s+)*(viertel|fuenf|zehn|zwanzig|\\d{1,2})(?:\\s+minuten)?\\s+(vor|nach)\\s+${Z}\\b(?:\\s*uhr)?`), (m) => {
      const v = m[1] === "viertel" ? 15 : m[1] === "zwanzig" ? 20 : zahl(m[1]!);
      return { von: tageszeit(zahl(m[3]!) * 60 + (m[2] === "vor" ? -v : v), false) };
    })
    ?? treffer(new RegExp(`\\b(?:(?:so|etwa|ca|circa|gegen|um|ab)\\s+)*(\\d{1,2}):(\\d{2})(?:\\s*uhr)?\\b`), (m) => ({ von: tageszeit(Number(m[1]) * 60 + Number(m[2]), false) }))
    ?? treffer(new RegExp(`\\b(?:(?:so|etwa|ca|circa|gegen|um|ab)\\s+)*${Z}\\s*uhr(?:\\s*(\\d{2})(?!\\d))?\\b`), (m) => ({ von: tageszeit(zahl(m[1]!) * 60 + minute(m[2]), false) }))
    ?? treffer(new RegExp(`\\b(?:so\\s+)?(?:um|gegen|ab)\\s+(?:so\\s+)?${Z}(?![\\d.,%]|\\s*(?:g|gramm|kg|ml|liter|minuten|min|stunden|mal|x)\\b)`), (m) => ({ von: tageszeit(zahl(m[1]!) * 60, false) }))
    ?? treffer(/\b(?:um|gegen)?\s*(mittag|mittags)\b(?=\s|$)/, () => null);
}

/** Schneidet die gefundene Stelle aus dem Original, obwohl im gefalteten Text gesucht wurde. */
function ohneStelle(satz: string, gefaltet: string, index: number, laenge: number): string {
  const karte: number[] = [];
  for (let i = 0; i < satz.length; i++) for (let k = foldUmlauts(satz[i]!.toLowerCase()).length; k > 0; k--) karte.push(i);
  if (karte.length !== gefaltet.length) return satz;
  const von = karte[index]!;
  const bis = karte[index + laenge - 1]! + 1;
  return `${satz.slice(0, von)} ${satz.slice(bis)}`;
}

/** Dauer in Minuten, "2 Stunden", "anderthalb Stunden", "90 Minuten". */
function dauerAus(t: string): { minuten: number; stelle: RegExp } | null {
  const m = /\b(?:fuer\s+|etwa\s+|rund\s+)*(\d+(?:[.,]\d+)?|eine|einer|einen|anderthalb|eineinhalb|zwei|drei|vier|fuenf|halbe|eine halbe|dreiviertel)\s*(stunden?|std|h|minuten|min)\b(?:\s+lang)?/.exec(t);
  if (!m) return null;
  const w = m[1]!;
  const n = w === "anderthalb" || w === "eineinhalb" ? 1.5 : /halbe/.test(w) ? 0.5 : w === "dreiviertel" ? 0.75 : /^\d/.test(w) ? Number(w.replace(",", ".")) : ZAHL[w] ?? NaN;
  const minuten = Math.round(/^(stunde|std|h)/.test(m[2]!) ? n * 60 : n);
  return minuten >= 5 && minuten <= 720 ? { minuten, stelle: /(?:für\s+|etwa\s+|rund\s+)*(?:\d+(?:[.,]\d+)?|eine halbe|eine|einer|einen|anderthalb|eineinhalb|zwei|drei|vier|fünf|halbe|dreiviertel)\s*(?:stunden?|std|h|minuten|min)(?![\wäöüß])(?:\s+lang)?/i } : null;
}

const WT = "(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonnabend|sonntag)";
const MON = "(?:januar|februar|märz|maerz|april|mai|juni|juli|august|september|oktober|november|dezember)";

/** Tage mit Namen, die im Gespräch wie ein Datum benutzt werden: Monat und Tag. */
const TAGNAMEN: Array<[string, number, number]> = [["silvester", 12, 31], ["heiligabend", 12, 24], ["heilig abend", 12, 24], ["neujahr", 1, 1], ["nikolaus", 12, 6]];

/**
 * Schreibt "Silvester" und "am 30." als volles Datum aus, immer das nächste.
 * Sonst stand die Party an Silvester im Kalender von heute, und "am 30. um 11
 * Uhr Friseur" fragte nach dem Tag.
 */
export function tageAusschreiben(satz: string, heute: string): string {
  const jahr = Number(heute.slice(0, 4));
  const iso = (j: number, m: number, d: number): string => `${j}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const text = (i: string): string => `${Number(i.slice(8))}.${Number(i.slice(5, 7))}.${i.slice(0, 4)}`;
  let s = satz;
  for (const [name, m, d] of TAGNAMEN) {
    s = s.replace(new RegExp(`(?<![\\wäöüß])(?:(?:an|am|zu|für)\\s+)?${name}(?![\\wäöüß-])`, "gi"), () => `am ${text(iso(jahr, m, d) >= heute ? iso(jahr, m, d) : iso(jahr + 1, m, d))}`);
  }
  return s.replace(new RegExp(`(?<![\\wäöüß])((?:am|den)\\s+)(\\d{1,2})\\.(?!\\s?\\d|\\s*(?:${MON}|geburtstag|hochzeitstag|bis|-|–))`, "gi"), (alles, vor: string, d: string) => {
    const tag = Number(d);
    // Der nächste Monat, in dem es den Tag gibt: der 31. nach dem 30. April ist im Mai.
    for (let i = 0; i < 4; i++) {
      const m = Number(heute.slice(5, 7)) - 1 + i;
      const x = new Date(Date.UTC(jahr, m, tag)).toISOString().slice(0, 10);
      if (tag >= 1 && tag <= 31 && Number(x.slice(8)) === tag && x >= heute) return `${vor}${text(x)}`;
    }
    return alles;
  });
}

/** Der Tag im Satz. "nächste Woche Dienstag" ist der Dienstag der Kalenderwoche danach. */
export function terminTag(eingabe: string, heute: string, nacht = false): string | undefined {
  const satz = tageAusschreiben(eingabe, heute);
  const t = foldUmlauts(satz.toLowerCase());
  const inN = /\bin\s+(\d{1,2}|einem|einer|zwei|drei|vier|fuenf|sechs)\s+(tag(?:en)?|wochen?)\b/.exec(t);
  const wt = new RegExp(`\\b${WT}`).exec(t)?.[0];
  if (inN) {
    const ziel = tagVerschieben(heute, zahl(inN[1]!) * (inN[2]!.startsWith("woche") ? 7 : 1));
    if (!wt || !inN[2]!.startsWith("woche")) return ziel;
    // "In zwei Wochen Montag": der Montag jener Woche und nicht der Tag genau 14 Tage weiter.
    const nr = ["sonntag", "montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag"].indexOf(wt === "sonnabend" ? "samstag" : wt);
    return tagVerschieben(ziel, ((nr + 6) % 7) - ((new Date(`${ziel}T00:00:00Z`).getUTCDay() + 6) % 7));
  }
  if (wt && /\bnaechste[nr]? woche\b|\bkommende[nr]? woche\b/.test(t)) {
    const nr = ["sonntag", "montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag"].indexOf(wt === "sonnabend" ? "samstag" : wt);
    const jetzt = new Date(`${heute}T00:00:00Z`).getUTCDay();
    return tagVerschieben(heute, 7 - ((jetzt + 6) % 7) + ((nr + 6) % 7));
  }
  return tagAusText(satz, heute, nacht)?.tag;
}

const TAGWORTE = new RegExp(
  `(?<![\\wäöüß])(?:(?:am|an|für|ab|nächste[nrs]?|kommende[nrs]?|diesen|dieser|den)\\s+)*(?:(?:nächste|kommende|diese)[nr]?\\s+woche\\s+)?(?:${WT}s?(?:\\s*(?:früh|morgens?|vormittag|mittag|nachmittag|abend|nacht)s?)?(?:\\s+(?:nächste|kommende)[nr]?\\s+woche)?`
  + `|übermorgen|uebermorgen|morgen|heute|\\d{1,2}\\.\\s?\\d{1,2}\\.(?:\\s?\\d{2,4})?|\\d{1,2}\\.\\s*${MON}(?:\\s+\\d{4})?|in\\s+(?:\\d{1,2}|einem|einer|zwei|drei|vier|fünf|sechs)\\s+(?:tag(?:en)?|wochen?))(?![\\wäöüß])`, "gi");
const TAGESZEIT = /(?<![\wäöüß])(?:(?:am|in der)\s+)?(?:früh|morgens|vormittags?|mittags?|nachmittags?|abends?|nachts)(?![\wäöüß])/gi;

/** Aus "Ich hab einen Termin beim Friseur" wird "Friseur", aus "zahnarzt" "Zahnarzt". */
function titelAus(rest: string): string {
  let s = ` ${rest} `
    .replace(TAGWORTE, " ").replace(TAGWORTE, " ").replace(TAGESZEIT, " ")
    .replace(/(?<![\wäöüß])(?:in|auf)\s+(?:den|meinen|mein|dem)\s+kalender(?![\wäöüß])/gi, " ")
    .replace(/(?<![\wäöüß])(?:trag\w*|notier\w*|schreib\w*|leg\w*|setz\w*|pack\w*|stell\w*|plan\w*|blockier\w*|reservier\w*|mach\w*|eintragen|einplanen|hinzufügen|erstell\w*|anlegen)(?![\wäöüß])/gi, " ")
    .replace(/(?<![\wäöüß])(?:bitte|mal|mir|noch|eben|schnell|kurz|dann|danach|und|auch|so|ungefähr|circa|ca|etwa|gegen|äh|ähm|halt|jetzt|doch|dafür|außerdem)(?![\wäöüß])/gi, " ")
    .replace(/(?<![\wäöüß])ich\s+(?:treff\w*|sehe?)\s+mich(?![\wäöüß])/gi, " Treffen ").replace(/(?<![\wäöüß])Zeit für\s+/g, " ")
    .replace(/(?<![\wäöüß])ich\s+(?:hab|habe|muss|treff\w*|geh\w*|bin|will|möchte)(?![\wäöüß])/gi, " ")
    .replace(/(?<![\wäöüß])(?:hab|habe|haben|muss|steht|ist|hätte)\s+(?:ich|wir)?(?![\wäöüß])/gi, " ")
    .replace(/(?<![\wäöüß])(?:um|von|bis|ab|am|an|für|ein|an|rein|zwischen)\s*(?=[,.!]|\s*$)/gi, " ")
    .replace(/[„“"!?]/g, " ").replace(/\s+/g, " ").trim();
  // Übrig gebliebene Wörtchen vorn und hinten, mehrmals, bis nichts mehr geht.
  for (let i = 0; i < 6; i++) {
    s = s.replace(/^(?:,|\.|um|von|bis|ab|am|an|für|den|die|das|der|dem|einen?|einem|einer|ein|neuen?|neuer|ich|wir|meinen?|mein|ab|zu|zum|zur|beim|bei|kalender|es|ne|'?ne|nen|nem|geht'?s|gehts|brauch\w*|block)(?=\s|$)\s*/i, "")
      .replace(/(?:\s*[,.]|(?:^|\s+)(?:um|von|bis|ab|am|an|für|ein|einen|rein|es|uhr|kalender))$/i, "").trim();
  }
  const t = /^termin(?:e|s)?\s+(?:beim|bei|zum|zur|mit(?:\s+(?:dem|der))?)\s+(.+)$/i.exec(s);
  if (t) s = /^termin\w*\s+mit/i.test(s) ? `Termin mit ${t[1]}` : t[1]!;
  s = s.replace(/^termin:?\s+(?=\S)(?!mit\b)/i, "");
  // Diktiert kommen Namen klein: "kunde schmidt", "meeting mit david".
  s = s.replace(/(?<![\wäöüß])((?:kund(?:e|in)|mit|bei|herr|frau|dr\.?)\s+)(?!(?:dem|der|den|meine[mnr]?|einem|einer|zwei|drei|allen|und|von|in|am|an)(?![\wäöüß]))([a-zäöüß])(?=[a-zäöüß]{2,})/gi, (_, v: string, b: string) => v + b.toUpperCase());
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
}

const FRAGE = /\?\s*$|^\s*(?:was|wann|wie|wo|welche\w*|hab(?:e|en)?\s+(?:ich|wir)|bin\s+ich|ist|gibt|steht|kann|passt)\b/i;
const EINTRAG = /\b(trag\w*|eintragen|eintrag|notier\w*|blockier\w*|reservier\w*|einplanen|plan\w*\b.*\bein|leg\w*\b.*\b(an|termin)|setz\w*\b.*\btermin|(neuer|neuen|einen|den) termin|in (den|meinen) kalender|\beinen block\b|pack\w*\b.*\bkalender)\b/;
/** Ein Fokus aus dem Kraftraum: das ist eine Einheit mit Übungen und kein bloßer Termin. */
const KRAFT = /\b(push|pull|beine|unterkoerper|oberkoerper|ganzkoerper|ruecken|brust|bizeps|trizeps|schultern?|krafttraining|training|trainieren|gym|workout|einheit|leg day)\b/;
const VORBEI = /\b(gegessen|getrunken|hatte|war|waren|gab|gemacht|gelaufen|gespielt|trainiert|geschlafen|gewesen|gefahren|gestern|vorgestern|gerade|eben|fertig|erledigt|geschafft)\b/;
const GANZER_TAG = /\b(ganztaegig\w*|ganztags|(?:den|einen) ganzen tag|ganzer tag)\b/;
const TAGAUS = `(?:${WT}|\\d{1,2}\\.\\s?(?:\\d{1,2}\\.(?:\\s?\\d{2,4})?|${MON}(?:\\s+\\d{4})?)?|heute|morgen|übermorgen|uebermorgen)`;
const SPANNE = new RegExp(`(?<![\\wäöüß])(?:(?:vom|von|ab)\\s+)?(${TAGAUS})\\s*(?:bis|-|–)\\s*(?:zum\\s+|einschließlich\\s+)?(?:nächsten\\s+)?(${TAGAUS})(?![\\wäöüß])`, "i");

/** "Vom 20. bis 27. Dezember", "Montag bis Freitag": erster und letzter Tag, und der Satz ohne die Spanne. */
function spanneAus(roh: string, heute: string, nacht?: boolean): { von: string; bis: string; ohne: string } | null {
  const m = SPANNE.exec(roh);
  if (!m) return null;
  // Der Monat steht oft nur hinten: "20. bis 27. Dezember".
  const monat = new RegExp(`(?:${MON}|\\.\\s?\\d{1,2}\\.)(?:\\s?\\d{2,4})?$`, "i").exec(m[2]!)?.[0] ?? "";
  const vonText = /^\d{1,2}\.\s?$/.test(m[1]!.trim()) && monat ? `${m[1]!.trim()}${monat.startsWith(".") ? monat.slice(1) : ` ${monat}`}` : m[1]!;
  const von = terminTag(vonText, heute, nacht);
  let bis = terminTag(m[2]!, heute, nacht);
  if (!von || !bis) return null;
  // "Freitag bis Sonntag" über das Wochenende hinaus: der letzte Tag liegt nach dem ersten.
  while (bis < von && new RegExp(WT, "i").test(m[2]!)) bis = tagVerschieben(bis, 7);
  return bis >= von ? { von, bis, ohne: roh.replace(m[0], " ").replace(/\s+/g, " ").trim() } : null;
}
const GANZTAGS = /\b(urlaub|geburtstag|ferien|feiertag|frei)\b/;

/**
 * Liest einen Terminsatz. `null`, wenn es keiner ist: der Rest des Regelwegs
 * kommt dann zum Zug. `essen` sagt, ob im Satz ein Lebensmittel mit Menge
 * steht, das weiss nur die Tabelle im Coach.
 */
export function terminAusSatz(satz: string, heute: string, opt: { nacht?: boolean; essen?: boolean } = {}): TerminSatz | null {
  const roh = tageAusschreiben(String(satz ?? "").trim().replace(/\s+/g, " "), heute)
    // "Um 20 Uhr Volleyball bis 22 Uhr": der Name steht zwischen Beginn und Ende.
    .replace(/(?<![\wäöüß])(?:um|ab|von)\s+(\d{1,2}(?::\d{2})?)(?:\s*uhr)?\s+((?!uhr|bis)[^\d,]{2,40}?)\s+bis\s+(\d{1,2}(?::\d{2})?)(?:\s*uhr|(?=\s*[.!]?$))/i, "von $1 bis $3 Uhr $2");
  // "Um 16 Uhr statt 15 Uhr": der Termin steht schon und rückt.
  const statt = /^(.*?)(?:\s+kommt|\s+ist)?\s+(?:erst\s+)?(?:um\s+)?(\d{1,2}(?::\d{2})?)(?:\s*uhr)?\s+statt\s+(?:um\s+)?(\d{1,2}(?::\d{2})?)(?:\s*uhr)?[.!]*$/i.exec(roh);
  if (statt) {
    const neu = zeitAusSatz(`um ${statt[2]} Uhr`), alt = zeitAusSatz(`um ${statt[3]} Uhr`), am = terminTag(statt[1]!, heute, opt.nacht), name = titelAus(statt[1]!).replace(/\s+kommt$/i, "").replace(/^(?:kundin|kunde|termin(?: mit)?)\s+/i, "");
    if (neu && alt && name && !KRAFT.test(foldUmlauts(name.toLowerCase()))) return { aktion: "verschieben", suche: name, ...(am ? { tag: am } : {}), uhrzeit: hhmm(alt.von), zielUhrzeit: hhmm(neu.von) };
  }
  const t = foldUmlauts(roh.toLowerCase());
  if (!roh || t.split(" ").length > 26) return null;
  if (/\berinner\w*\b|\bwecker\b|\baufgabe\b|\btodo\b|\beinkaufsliste\b|\bab (jetzt|sofort)\b|\bstandard\w*\b/.test(t)) return null;
  const tag = terminTag(roh, heute, opt.nacht);
  const pronomen = /\b(ihn|den termin|der termin|das)\b/;

  // Fragen an den Kalender.
  if (FRAGE.test(roh)) {
    if (opt.essen || /\b(essen|esse|trainier\w*|training|kochen|schlaf\w*|aufgaben?|to ?dos?|protein|kalorien|wasser|zu tun|erledigen|machen|muss ich)\b/.test(t)) return null;
    if (/\bnaechste[nr]? termin\b/.test(t) && !/\b(mit|beim|bei)\b/.test(t)) return { aktion: "wann", suche: "naechster" };
    if (/\bwann\b.*\b(termin|treffen|bin ich|hab ich|habe ich|ist)\b/.test(t) && !/\b(zeit|frei|luft|platz)\b/.test(t)) {
      const suche = titelAus(roh.replace(/^\s*wann\s+(?:ist|hab(?:e)?\s+ich|bin\s+ich|war)?/i, "").replace(/\b(?:mein|meine|der|die|das|nächste[rsn]?|termin)\b/gi, " "));
      return suche && !tag && suche.split(" ").length <= 4 ? { aktion: "wann", suche } : null;
    }
    if (/\bpasst\b.*\b(rein|noch|was)\b/.test(t) && zeitAusSatz(roh)) {
      const z = zeitAusSatz(roh)!;
      return { aktion: "frei", tag: tag ?? heute, uhrzeit: hhmm(z.von), minuten: z.bis ? z.bis - z.von : 60 };
    }
    if (/\b(frei|zeit|luft|platz)\b/.test(t) && !/\bsport\b/.test(t) && /\b(hab|habe|bin|ist|wann|passt)\b/.test(t)) {
      const z = zeitAusSatz(roh);
      if (!tag && /\bwochenende\b/.test(t)) {
        const wt = (new Date(`${heute}T00:00:00Z`).getUTCDay() + 6) % 7;
        const sa = tagVerschieben(heute, wt === 6 ? 0 : 5 - wt);
        return { aktion: "frei", tag: sa, ...(wt === 6 ? {} : { tagZwei: tagVerschieben(sa, 1) }) };
      }
      return { aktion: "frei", tag: tag ?? heute, ...(z ? { uhrzeit: hhmm(z.von), minuten: z.bis ? z.bis - z.von : 60 } : {}) };
    }
    if (/\b(diese|naechste|kommende)[nr]? woche\b/.test(t) && !/\b(abgenommen|zugenommen|gewogen|wieg\w*|gegessen|geschlafen|verbrannt)\b/.test(t)) return { aktion: "woche", tag: /\b(naechste|kommende)/.test(t) ? "naechste" : "diese" };
    if (tag && /\b(termin\w*|vor|kalender|geplant)\b/.test(t)) return { aktion: "tag", tag };
    return null;
  }

  // Absagen und löschen, nur mit einem Wort dafür.
  const ab = /\b(sag\w*\b.*\bab|absag\w*|abgesagt|faellt (?:\w+ )?(?:aus|flach|weg)|faellt aus|ausgefallen|loesch\w*|streich\w*|entfern\w*|storn\w*|cancel\w*)\b/;
  if (ab.test(t) && !opt.essen && !/\b(eintrag|mahlzeit|wasser|aufgabe|liste|reis|fruehstueck|mittagessen|abendessen)\b/.test(t)) {
    if (KRAFT.test(t) && !/\b(termin|kalender)\b/.test(t)) return null;
    if (/\balle\b.*\btermine\b/.test(t)) return { aktion: "loeschen", suche: "alle", tag: tag ?? heute };
    // "Mein Termin um 15 Uhr wurde abgesagt": die Uhrzeit sagt, welcher.
    const um = zeitAusSatz(roh);
    const name = titelAus((um?.rest ?? roh).replace(/(?<![\wäöüß])(?:sag\w*|absag\w*|abgesagt|fällt|faellt|aus|flach|weg|ausgefallen|lösch\w*|loesch\w*|streich\w*|entfern\w*|stornier\w*|cancel\w*|wurde|wird|ist|hat|hab|ab|raus|mein|meinen)(?![\wäöüß])/gi, " "))
      .replace(/^termin mit\s+/i, "").replace(/^(?:der |den )?termin$/i, "").trim();
    return { aktion: "loeschen", suche: name || "letzter", ...(tag ? { tag } : {}), ...(um ? { uhrzeit: hhmm(um.von) } : {}) };
  }

  // Verschieben mit Ziel. Das Training verschiebt `kalenderAuftragAus`, das kennt den Plan.
  const schieb = /^(.*?)\b(?:auf|zu|nach)\s+(.+)$/.exec(t);
  if (/\b(verschieb\w*|verleg\w*|schieb\w*|versch\w*)\b/.test(t)) {
    if (KRAFT.test(t) && !/\btermin\b/.test(t)) return null;
    const i = roh.toLowerCase().search(/(?<![\wäöüß])auf(?![\wäöüß])/);
    if (!schieb || i < 0) return null;
    const vorn = roh.slice(0, i), hinten = roh.slice(i + 3);
    const zielTag = terminTag(hinten, heute, opt.nacht);
    const z = zeitAusSatz(hinten) ?? zeitAusSatz(`um ${hinten.trim()}`);
    if (!zielTag && !z) return null;
    const vonTag = terminTag(vorn, heute, opt.nacht);
    const name = titelAus(vorn.replace(/(?<![\wäöüß])(?:verschieb\w*|verleg\w*|schieb\w*)(?![\wäöüß])/gi, " ").replace(/(?<![\wäöüß])(?:ihn|es)(?![\wäöüß])/gi, " "))
      .replace(/^termin mit\s+/i, "").replace(/^(?:den |der )?termin$/i, "").trim();
    return {
      aktion: "verschieben", suche: name || "letzter", ...(vonTag ? { tag: vonTag } : {}),
      ...(zielTag ? { zielTag } : {}), ...(z ? { zielUhrzeit: hhmm(z.von), ...(z.bis ? { minuten: z.bis - z.von } : {}) } : {}),
    };
  }

  // Ein neuer Termin.
  if (opt.essen || VORBEI.test(t) || /\bnicht\b|\bkein\w*\b/.test(t)) return null;
  const klar = EINTRAG.test(t);
  // "Am Freitag 20 bis 22 Uhr Training", "ich trainiere heute um 20 Uhr": ohne
  // Muskelgruppe ist das eine feste Zeit und keine Bestellung einer Einheit.
  const nurTraining = !klar && /\b(training|gym|trainiere|krafttraining|workout)\b/.test(t) && !/\b(push|pull|beine|unterkoerper|oberkoerper|ganzkoerper|ruecken|brust|bizeps|trizeps|schultern?|leg day|faellt|statt|ab jetzt|jede\w*|verschieb\w*|schaff\w*|minuten)\b|\w+tags\b/.test(t) && zeitAusSatz(roh) !== null && Boolean(tag);
  if (KRAFT.test(t) && !/\b(termin|kalender)\b/.test(t) && !nurTraining) return null;
  const serie = /\bjede[nrs]?\b|\b(montags|dienstags|mittwochs|donnerstags|freitags|samstags|sonntags|woechentlich|taeglich)\b/.test(t);
  // Ganze Tage: "Trag Samstag ganztägig Messe ein", "Urlaub vom 20. bis 27. Dezember".
  const ganzerTag = GANZER_TAG.test(t);
  if ((ganzerTag || (GANZTAGS.test(t) && !/\btermin\b/.test(t))) && (ganzerTag || klar || !/\b(bin|hab|habe|bald|endlich|brauch\w*|will|moechte)\b/.test(t))) {
    const spanne = spanneAus(roh, heute, opt.nacht);
    const von = spanne?.von ?? tag;
    if (spanne || von && !zeitAusSatz(roh) || klar && !zeitAusSatz(roh)) {
      const titel = titelAus((spanne?.ohne ?? roh).replace(/(?<![\wäöüß])(?:ganztägig\w*|ganztaegig\w*|ganztags|(?:für\s+)?(?:den|einen)\s+ganzen\s+tag|ganzer tag)(?![\wäöüß])/gi, " ").replace(/[:]/g, " ").replace(/\s+/g, " "))
        .replace(/^termin\s+/i, "").replace(/^hat\s+(.+?)\s+geburtstag$/i, "Geburtstag $1").replace(/^(.+?)\s+(?:hat\s+)?geburtstag$/i, "Geburtstag $1").replace(/^frei$/i, "Frei");
      if (titel && titel.length <= 60 && (klar || titel.split(" ").length <= 5)) return { aktion: "ganztags", titel, ...(von ? { tag: von } : {}), ...(spanne && spanne.bis > spanne.von ? { bisTag: spanne.bis } : {}) };
    }
  }
  const z = zeitAusSatz(roh);
  const dauer = dauerAus(t);
  // "Bis morgen 15 Uhr das Angebot": eine Frist ist eine Aufgabe und kein Termin.
  if (z && z.bis === undefined && /\bbis\b/.test(t)) return null;
  // "Jeden Montag um 18 Uhr Volleyball" gehört in den Trainingsplan, nicht als einzelner Termin in den Kalender.
  if (/\bjede[nrs]?\b|\b\w+tags\b/.test(t) && /\b(volleyball|fussball|basketball|handball|tennis|badminton|boxen|yoga|schwimmen|laufen|joggen|klettern)\b/.test(t)) return null;
  if (!z) {
    if (!klar && !(tag && /\b(termin|treffen|date|meeting|call|geburtstag|urlaub)\b/.test(t))) return null;
    // "Bin ab morgen im Urlaub" erzählt etwas und will nichts eingetragen haben.
    if (!klar && /\burlaub\b/.test(t)) return null;
    // "Trag 60 Minuten Volleyball ein" ist ein Training von heute, kein Termin.
    if (!tag && !/\b(termin|kalender)\b/.test(t)) return null;
    let ohne = roh;
    if (dauer) ohne = ohne.replace(dauer.stelle, " ");
    const titel = titelAus(ohne);
    return { aktion: "zeitfehlt", ...(titel ? { titel } : {}), ...(tag ? { tag } : {}), ...(dauer ? { minuten: dauer.minuten, dauerGenannt: true } : {}) };
  }
  // Ohne Auftragswort braucht es Tag oder Terminwort, sonst ist "um 15 Uhr
  // Müsli" plötzlich ein Termin.
  const terminwort = /\b(termin|treffen|date|meeting|call|zahnarzt|arzt|friseur|physio\w*|kunde|kundin|verabred\w*|besprechung|hochzeit|kino|konzert|therapie|vorstellungsgespraech|probetraining)\b/.test(t);
  if (!klar && !tag && !terminwort) return null;
  let rest = z.rest;
  if (dauer) rest = rest.replace(dauer.stelle, " ");
  const titel = nurTraining ? "Training" : titelAus(rest.replace(/(?<![\wäöüß])jede[nrs]?(?![\wäöüß])/gi, " ")) || (/\btermin\b/.test(t) ? "Termin" : "");
  if (!titel || titel.length > 80 || (!klar && titel.split(" ").length > 8)) return null;
  if (/^(aufstehen|aufwachen|wach|raus|bett|schlafen|ins bett|feierabend|fruehschicht|frueh ?dienst|spaet ?dienst|arbeiten|arbeit|schicht)\b/.test(foldUmlauts(titel.toLowerCase()))) return null;
  return {
    aktion: "eintragen", titel, tag: tag ?? heute, uhrzeit: hhmm(z.von),
    minuten: z.bis ? z.bis - z.von : dauer?.minuten ?? 60, dauerGenannt: Boolean(z.bis || dauer), ...(serie ? { serie: true } : {}),
  };
}
