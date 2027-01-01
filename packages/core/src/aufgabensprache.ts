import { foldUmlauts } from "./memory.js";
import { tagVerschieben } from "./tagwahl.js";
import { terminTag, zeitAusSatz } from "./terminsprache.js";

/**
 * Aufgaben aus einem gesprochenen Satz, ohne Sprachmodell.
 *
 * Vorher verstand der Regelweg nur eine Liste fester Verben: "Ich muss bis
 * Freitag das Angebot rausschicken" bekam "nicht verstanden", und aus
 * "einkaufen, die Wäsche machen und Mama anrufen" fiel die Wäsche still weg.
 * Gelesen wird hier die Form des Satzes und nicht das einzelne Verb.
 *
 * Jede Antwort nennt den Titel. Abhaken, streichen und einstufen führt der
 * Aufrufer nur aus, wenn es die Aufgabe gibt, sonst geht der Satz weiter.
 */

export interface AufgabenPunkt { text: string; faellig?: string; minuten?: number; wichtigkeit?: number }
export type AufgabenSatz =
  | { aktion: "anlegen"; punkte: AufgabenPunkt[] }
  | { aktion: "abhaken" | "loeschen"; suche: string }
  | { aktion: "einstufen"; suche: string; wichtigkeit: 1 | 2 | 3 }
  | { aktion: "alleverschieben"; tag: string }
  | { aktion: "restverschieben" }
  | { aktion: "verschieben"; suche: string; tag: string }
  | { aktion: "liste" };

/** Was nach "ich muss" steht und trotzdem nichts für eine Liste ist. */
const KEINE_AUFGABE = /\b(essen|trinken|trainieren|schlafen|abnehmen|zunehmen|laufen|joggen|weinen|kotzen|heulen|lachen|sagen|zugeben|gestehen|sterben|arbeiten|aufstehen|gehen|warten|reden|sein|werden|haben|koennen|denken|ueberlegen|pinkeln|wissen|verstehen|lernen damit|weg|los|raus|ins gym|zum training|aufhoeren|durchhalten|aufpassen|schaffen|dehnen|schwimmen|ruhen|ausruhen|erholen|entscheiden|erzaehlen|beichten|zusammenreissen|runterkommen|abschalten|entspannen|kaempfen)$|^(nichts|nix|nicht)\b|^(dir|dich|euch)\b/;
const VORSILBE = "ab|an|auf|aus|ein|mit|nach|raus|rein|rauf|runter|weg|vor|zurueck|zurück|um|zu|hin|her|los|fertig|frei|durch|weiter|zusammen";

const klein = (s: string): string => foldUmlauts(s.toLowerCase());

/** "anzurufen" wird "anrufen", "zu schreiben" wird "schreiben". */
function ohneZu(s: string): string {
  return s.replace(new RegExp(`(?<![\\wäöüß])(${VORSILBE})zu([\\wäöüß]+(?:en|ern|eln))(?![\\wäöüß])`, "gi"), "$1$2")
    .replace(/(?<![\wäöüß])zu\s+([\wäöüß]+(?:en|ern|eln))\s*$/i, "$1");
}

const TAG = "(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|morgen|übermorgen|uebermorgen|heute)";

/** Der Satz ohne Frist, Dauer und Füllwörter: "noch dringend die Versicherung kündigen" wird "Versicherung kündigen". */
export function aufgabenTitel(roh: string): string {
  let s = ` ${ohneZu(roh.trim().replace(/[.!]+$/, ""))} `
    .replace(/(?<![\wäöüß])(?:bis\s+)?(?:zum\s+)?(?:ende|anfang|mitte)\s+(?:des\s+monats|der\s+woche|des\s+jahres|des\s+tages|januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember)(?![\wäöüß])/gi, " ")
    .replace(/(?<![\wäöüß])(?:bis\s+)?(?:zum|am|dieses|nächstes|dieses)\s+wochenende(?![\wäöüß])/gi, " ")
    .replace(/(?<![\wäöüß])(?:bis\s+)?(?:diese|nächste|kommende)[nr]?\s+woche(?![\wäöüß])/gi, " ")
    .replace(new RegExp(`(?<![\\wäöüß])(?:(?:bis|am|zum|für|ab)\\s+)*(?:(?:nächste[nrs]?|kommende[nrs]?)\\s+)?${TAG}(?:\\s*(?:früh|vormittag|mittag|nachmittag|abend))?(?:\\s+(?:um\\s+)?\\d{1,2}(?:[:.]\\d{2})?\\s*uhr)?(?![\\wäöüß])`, "gi"), " ")
    .replace(/(?<![\wäöüß])(?:bis|am|zum)\s+\d{1,2}\.\s?(?:\d{1,2}\.?(?:\s?\d{2,4})?|(?:januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember))(?![\wäöüß])/gi, " ")
    .replace(/(?<![\wäöüß])in\s+(?:\d{1,2}|einem|einer|zwei|drei|vier|fünf)\s+(?:tag(?:en)?|wochen?)(?![\wäöüß])/gi, " ")
    .replace(/\s*,?\s*(?:das\s+)?(?:dauert|braucht)(?![\wäöüß]).*$/i, " ")
    .replace(/(?<![\wäöüß])(?:ist\s+)?(?:sehr\s+|echt\s+|super\s+)?(?:dringend|unbedingt|wichtig|asap)(?![\wäöüß])/gi, " ")
    .replace(/\s+/g, " ").trim();
  for (let i = 0; i < 6; i++) {
    s = s.replace(/^muss\s+ich\s+/i, "").replace(/^(?:,|:|-|und|noch|auch|mal|wieder|dann|danach|nachher|später|gleich|bitte|endlich|eigentlich|irgendwann|schnell|kurz|ich|die|das|den|der|dem|meinen|meine|mein)(?=\s|$)\s*/i, "")
      .replace(/(?:\s*[,:-]|(?:^|\s+)(?:und|noch|bis|am|bitte|mal|muss|soll|sollte))$/i, "").trim();
  }
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
}

/** Die Frist im Satz. "Diese Woche" und "zum Wochenende" enden am Freitag und Samstag. */
export function aufgabenFrist(satz: string, heute: string): string | undefined {
  const t = klein(satz);
  const d = new Date(`${heute}T00:00:00Z`);
  const wt = (d.getUTCDay() + 6) % 7;
  if (/\bende des monats\b|\bmonatsende\b/.test(t)) return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
  const imMonat = /\b(anfang|mitte|ende) (januar|februar|maerz|april|mai|juni|juli|august|september|oktober|november|dezember)\b/.exec(t);
  if (imMonat) {
    const m = ["januar", "februar", "maerz", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "dezember"].indexOf(imMonat[2]!);
    const am = (j: number): string => new Date(imMonat[1] === "ende" ? Date.UTC(j, m + 1, 0) : Date.UTC(j, m, imMonat[1] === "mitte" ? 15 : 5)).toISOString().slice(0, 10);
    return am(d.getUTCFullYear()) >= heute ? am(d.getUTCFullYear()) : am(d.getUTCFullYear() + 1);
  }
  if (/\bende des jahres\b|\bjahresende\b/.test(t)) return `${d.getUTCFullYear()}-12-31`;
  if (/\bwochenende\b/.test(t)) return tagVerschieben(heute, Math.max(0, 5 - wt));
  const nenntTag = /\b(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)\b/.test(t);
  if (/\bende der woche\b|\bdiese woche\b/.test(t) && !nenntTag) return tagVerschieben(heute, wt <= 4 ? 4 - wt : 6 - wt);
  if (/\b(naechste|kommende)[nr]? woche\b/.test(t) && !nenntTag) return tagVerschieben(heute, 7 - wt + 4);
  return terminTag(satz, heute);
}

function minutenAus(t: string): number | undefined {
  const m = /\b(\d+(?:[.,]\d+)?|eine|einen|eineinhalb|anderthalb|zwei|drei|vier|halbe)\s*(stunden?|std|h|minuten|min)\b/.exec(t);
  if (!m) return undefined;
  const wort: Record<string, number> = { eine: 1, einen: 1, eineinhalb: 1.5, anderthalb: 1.5, zwei: 2, drei: 3, vier: 4, halbe: 0.5 };
  const n = wort[m[1]!] ?? Number(m[1]!.replace(",", "."));
  return Math.round(/^(st|h)/.test(m[2]!) ? n * 60 : n);
}

function punkt(roh: string, ganz: string, heute: string): AufgabenPunkt | null {
  const t = klein(roh);
  const titel = aufgabenTitel(roh);
  if (titel.length < 3 || titel.length > 90) return null;
  const faellig = aufgabenFrist(roh, heute)
    // "Heute noch einkaufen und Mama anrufen" gilt für beide, "bis Freitag das Angebot" nur fürs Angebot.
    ?? (/\bbis\b/.test(klein(ganz)) ? undefined : aufgabenFrist(ganz, heute));
  // "Bis morgen 15 Uhr": die Frist kennt nur den Tag, also steht die Uhrzeit im Titel.
  const uhr = /\bbis\b/.test(t) ? zeitAusSatz(roh) : null;
  const zeit = uhr && uhr.bis === undefined ? ` (bis ${String(Math.floor(uhr.von / 60)).padStart(2, "0")}:${String(uhr.von % 60).padStart(2, "0")})` : "";
  const minuten = minutenAus(t);
  return {
    text: titel + zeit,
    ...(faellig ? { faellig } : {}), ...(minuten ? { minuten } : {}),
    ...(/\b(dringend|unbedingt|wichtig|asap)\b/.test(t) ? { wichtigkeit: 3 } : {}),
  };
}

/** Ein Gang ist auch ein Vorhaben: "mit Mia zum Zahnarzt". Training hat eigene Wege. */
export const GANG_MUSTER = /^(?:mit\s+\S+(?:\s+\S+)?\s+)?(?:zum|zur|in die|ins)\s+(?!Training|Gym|Sport|Essen)[A-ZÄÖÜ]\S+$/;

/** "Mit Mia zum Zahnarzt" heisst im Kalender "Zahnarzt mit Mia". */
export function gangTitel(titel: string): string {
  const m = /^mit\s+(.+?)\s+(?:zum|zur|in die|ins)\s+(.+)$/i.exec(titel.trim());
  if (m) return `${m[2]} mit ${m[1]}`;
  return titel.trim().replace(/^(?:zum|zur)\s+(?=[A-ZÄÖÜ])/, "");
}

const istGang = (s: string): boolean => GANG_MUSTER.test(s.trim().replace(/^(?:(?:noch|heute|morgen|dann|auch)\s+)+/i, ""));
const infinitiv = (s: string): boolean => /[a-zäöüß]{3,}(?:en|ern|eln)(?:\s*\([^)]*\))?$/i.test(s) || /(?:^|\s)tun$/i.test(s);

/**
 * Liest einen Aufgabensatz. `essen` sagt, ob ein Lebensmittel mit Menge drinsteht,
 * das weiss nur die Tabelle im Coach.
 */
export function aufgabeAusSatz(satz: string, heute: string, opt: { essen?: boolean } = {}): AufgabenSatz | null {
  const roh = String(satz ?? "").trim().replace(/\s+/g, " ");
  const t = klein(roh);
  if (!roh || t.split(" ").length > 40) return null;

  // Die Liste zeigen, bevor eine Frage aussortiert wird.
  if (/^(?:und )?(?:was|welche\w*|zeig\w*|wie viele?|gib|sag|meine|hab ich|habe ich|sind)\b.*\b(aufgaben|to ?-?dos?|to-dos?|todos?|aufgabenliste)\b/.test(t) && !/\b(anlegen|loesch\w*|verschieb\w*|woche|morgen|sinnvoll\w*|reihenfolge|zuerst)\b/.test(t)) return { aktion: "liste" };
  if (/\?\s*$/.test(roh) || /^(?:was|wie|wann|warum|wieso|wo|wer|welche\w*|soll|sollte ich|muss ich|kann|darf ich|ist|sind)\b/.test(t)) return null;
  if (opt.essen || /\berinner\w*\b|\bweck\w*\b/.test(t)) return null;

  if (/^(?:ja,? )?(?:bitte )?(?:verschieb|schieb|verteil|verleg)\w*\b.*\b(?:rest|uebrige\w*|unwichtige\w*)\b/.test(t)) return { aktion: "restverschieben" };
  if (/^(?:bitte )?(?:verschieb|schieb|verleg)\w*\b.*\balle(?:s)?\b/.test(t) && !/\b(termine?|training\w*)\b/.test(t)) {
    const tag = aufgabenFrist(roh, heute);
    if (tag) return { aktion: "alleverschieben", tag };
  }

  // "Die Steuer kann ich erst nächste Woche machen", "mach ich morgen".
  const spaeter = /^(.+?)\s+(?:kann|schaff\w*|mach\w*)\s+ich\s+(?:erst\s+|lieber\s+|dann\s+)*(.+?)(?:\s+(?:machen|erledigen))?[.!]*$/i.exec(roh);
  if (spaeter && !/\b(training|gym|sport|essen)\b/.test(t)) {
    const tag = /\bwoche\b/i.test(spaeter[2]!) && !/tag\b|mittwoch/i.test(spaeter[2]!) ? tagVerschieben(heute, 7 - ((new Date(`${heute}T00:00:00Z`).getUTCDay() + 6) % 7)) : terminTag(spaeter[2]!, heute);
    if (tag && tag > heute) return { aktion: "verschieben", suche: spaeter[1]!, tag };
  }

  // Einstufen.
  const stufe = /\b(?:auf |ist |hat )?prio(?:ritaet)? ?(1|2|3|eins|zwei|drei)\b/.exec(t);
  const wichtig = /^(?:die |der |das |den |mach\w* |setz\w* |stuf\w* )?.+\b(?:ist|sind|wird)\s+(?:jetzt |sehr |echt |super |richtig )?(wichtig|dringend|unwichtig|nicht (?:so )?wichtig|nicht (?:so )?dringend|nebensaechlich)$/.exec(t.replace(/[.!]+$/, ""));
  const setz = /^(?:bitte )?(?:mach|setz|stuf)\w*\b.*\b(wichtiger|unwichtiger|hoch|runter|wichtig|dringend)(?: ein)?$/.exec(t.replace(/[.!]+$/, ""));
  if (stufe || wichtig || setz) {
    const wort = stufe?.[1] ?? wichtig?.[1] ?? setz![1]!;
    const wichtigkeit = /^(1|eins|wichtig|dringend|wichtiger|hoch)$/.test(wort) ? 3 : /^(2|zwei)$/.test(wort) ? 2 : 1;
    const suche = roh.replace(/(?<![\wäöüß])(?:bitte|mach\w*|setz\w*|stuf\w*|auf|ist|sind|wird|hat|jetzt|sehr|echt|super|richtig|nicht|so|prio(?:rität)?|1|2|3|eins|zwei|drei|wichtig(?:er)?|unwichtig(?:er)?|dringend|nebensächlich|hoch|runter|ein|die|der|das|den|aufgabe)(?![\wäöüß])/gi, " ").replace(/[.!]/g, "").replace(/\s+/g, " ").trim();
    if (suche) return { aktion: "einstufen", suche, wichtigkeit };
  }

  // Abhaken. Training und Essen haben eigene Wege.
  if (!/\b(training|einheit|workout|gym|sport|essen|nicht|kein\w*|noch offen)\b/.test(t)) {
    const hak = /^(?:bitte )?hak\w*\s+(?:mal |bitte )?(.+?)\s+ab[.!]*$/i.exec(roh) ?? /^(.+?)\s+abhaken[.!]*$/i.exec(roh)
      ?? /^(?:ich )?(?:bin|hab|habe)?\s*(?:ich )?(?:jetzt )?(?:mit\s+)(.+?)\s+(?:bin ich )?(?:jetzt )?(?:fertig|durch)[.!]*$/i.exec(roh)
      ?? /^(?:ich )?bin (?:jetzt )?(?:fertig|durch) mit\s+(.+?)[.!]*$/i.exec(roh)
      ?? /^(?:ich\s+)?(?:hab|habe)\s+(.+?)\s+(?:endlich\s+|jetzt\s+|schon\s+)*(?:fertig|geschafft|erledigt)[.!]*$/i.exec(roh)
      ?? /^(.+?)\s+(?:ist|sind|wäre)\s+(?:jetzt |schon |endlich )*(?:fertig|erledigt|geschafft|durch|gemacht|abgeschlossen|raus)(?:\s+\S+t|\s+\S+en)?[.!]*$/i.exec(roh);
    const schon = /^(.+?)\s+(?:hab|habe)\s+ich\s+(?:schon|bereits|gestern|eben|gerade)(?:\s+(?:gemacht|erledigt|fertig))?[.!]*$/i.exec(roh);
    if (schon && schon[1]!.split(" ").length <= 5) return { aktion: "abhaken", suche: schon[1]! };
    if (hak && hak[1]!.split(" ").length <= 6 && !/,|(?<![\wäöüß])und(?![\wäöüß])/i.test(hak[1]!)) return { aktion: "abhaken", suche: hak[1]! };
  }

  // Streichen.
  const weg = /^(?:bitte )?(?:streich\w*|lösch\w*|vergiss|entfern\w*)\s+(?:mal |bitte )?(.+?)(?:\s+(?:von|aus)\s+(?:der|meiner)\s+(?:to-?do ?)?liste)?[.!]*$/i.exec(roh)
    ?? /^ich muss (?:doch )?nicht mehr\s+(?:zum |zur |zu |ins )?(.+?)[.!]*$/i.exec(roh)
    ?? /^(.+?)\s+(?:hat sich erledigt|fällt weg|brauch\w* ich nicht mehr|muss ich (?:doch )?nicht mehr(?: machen)?|kann weg)[.!]*$/i.exec(roh);
  if (weg && weg[1]!.split(" ").length <= 6 && !/^(das|es|ihn|sie|alles|den termin|den eintrag)$/i.test(weg[1]!)) return { aktion: "loeschen", suche: weg[1]! };

  // Anlegen. Erst der Rahmen, dann der Inhalt.
  if (/\b(einkaufsliste|einkaufszettel|kalender|termin)\b/.test(t)) return null;
  const klar = /^(?:bitte\s+)?(?:(?:leg|erstell|mach|schreib|notier|trag|setz|pack)\w*\s+)?(?:mir\s+)?(?:bitte\s+)?(?:eine?\s+)?(?:neue[rs]?\s+)?(?:aufgabe|to-?\s?do)(?:\s+(?:an|draus|daraus))?\s*[:,-]?\s+(?!(?:ist|sind|liste|verschieb\w*|lösch\w*|erledigt|fertig)(?![\wäöüß]))(.+)$/i.exec(roh)
    ?? /^(.+?)\s+(?:als aufgabe|auf (?:die|meine) to-?\s?do[- ]?liste|auf (?:die|meine) aufgabenliste)(?:\s+(?:an|anlegen|eintragen|setzen))?[.!]*$/i.exec(roh)
    ?? /^(?:bitte\s+)?(?:schreib|notier|vermerk)\w*\s+(?:mir\s+)?(?:mal\s+)?(?:bitte\s+)?(?:auf\s*)?[:,]?\s*(?:dass\s+ich\s+)?(.+?)(?:\s+(?:muss|soll|sollte))?(?:\s+auf)?[.!]*$/i.exec(roh)
    ?? /^(?:denk|merk)\w*\s+(?:dir\s+|bitte\s+)*(?:dran|daran)?,?\s*dass\s+ich\s+(.+?)\s+(?:muss|soll|sollte)[.!]*$/i.exec(roh)
    ?? /^(?:ich\s+)?(?:darf|will|sollte)\s+(?:ich\s+)?nicht\s+vergessen,?\s*(.+)$/i.exec(roh)
    ?? /^(?:bitte\s+)?(?:daran|dran)\s+denken\s*[:,]?\s*(.+)$/i.exec(roh)
    ?? /^nicht\s+vergessen\s*[:,]?\s*(.+)$/i.exec(roh);
  const muss = klar ? null : /^(?:(?:und|dann|danach|außerdem|ach|oh|heute|morgen|übermorgen|später|nachher|gleich|bald)\s+)*(?:ich\s+)?(?:muss|müsste|sollte|soll)\s+(?:ich\s+)?(?!nicht(?![\wäöüß])|kein)(.+)$/i.exec(roh)
    // "Bis morgen 15 Uhr das Angebot rausschicken".
    ?? /^(bis\s+.+)$/i.exec(roh);
  if (!klar && !muss) return null;
  // "Wenn ich muss, dann" und Sätze über andere sind keine Liste.
  if (muss && /\b(wenn|weil|aber|obwohl|glaub\w*|er|sie|wir|dass|hab|habe|hatte|war|gegessen|getrunken|trainiert|geschlafen)\b/.test(t)) return null;
  // "Aufgabe Steuer ist fällig heute" spricht über eine bestehende.
  if (klar && /^aufgabe [^:]*\b(ist|sind|war|hat)\b/.test(t)) return null;
  const inhalt = (klar ?? muss)![1]!;
  const teile = inhalt.split(/\s*,\s*(?:und\s+)?|\s+und\s+(?:dann\s+)?/i).map((s) => ohneZu(s.trim())).filter(Boolean)
    .map((s) => s.replace(/^(?:ich\s+)?muss\s+(?:ich\s+)?(?:noch\s+)?/i, "").replace(/\s+muss$/i, ""));
  // Nur wenn jeder Teil für sich ein Vorhaben ist, sind es mehrere: "Milch
  // und Eier kaufen" bleibt eins. "Einkaufen und zum Training" auch.
  const jeder = teile.length > 1 && teile.every((s) => infinitiv(aufgabenTitel(s)) || istGang(s));
  const stuecke = jeder ? teile : [ohneZu(inhalt)];
  const punkte: AufgabenPunkt[] = [];
  for (const s of stuecke) {
    const p = punkt(s, roh, heute);
    if (!p) continue;
    if (jeder && istGang(s)) { punkte.push({ ...p, text: gangTitel(p.text) }); continue; }
    const pt = klein(p.text.replace(/\s*\([^)]*\)$/, ""));
    if (muss && (!infinitiv(p.text) || (KEINE_AUFGABE.test(pt) && !/\beinkaufen gehen$/.test(pt)))) return null;
    if (klar && !/\baufgabe\b|\bto-?\s?do/.test(t) && !infinitiv(p.text)) return null;
    // "Ich muss kochen" ohne Gegenstand: nur, was allein für sich steht.
    if (muss && !p.text.includes(" ") && !/^(einkaufen|aufraeumen|putzen|waschen|staubsaugen|saugen|tanken|packen|buegeln|abwaschen|kochen|rasenmaehen)$/.test(pt)) return null;
    punkte.push(p);
  }
  return punkte.length ? { aktion: "anlegen", punkte: punkte.slice(0, 10) } : null;
}
