/**
 * Der stressige Alltag in einem Satz: "Um 11 Uhr Teams Call, um 15 Uhr mit Mia
 * zum Zahnarzt, dem Steuerberater antworten und einkaufen."
 *
 * Vorher wurde daraus ohne Sprachmodell ein einziger Termin mit dem ganzen Satz
 * als Titel, oder gleich eine Einkaufsliste. Hier bekommt jedes Stück seinen
 * Platz: mit Uhrzeit in den Kalender, ohne auf die Liste. Zerlegt wird nur, wenn
 * jedes Stück sicher eins von beiden ist. Sonst null, und die anderen Wege lesen
 * den Satz wie bisher: ein falsch zerlegter Satz ist schlimmer als eine Rückfrage.
 */
import { foldUmlauts } from "./memory.js";
import { aufgabenTitel, GANG_MUSTER, gangTitel, type AufgabenPunkt } from "./aufgabensprache.js";
import { terminAusSatz, terminTag, type TerminSatz } from "./terminsprache.js";

const klein = (s: string): string => foldUmlauts(s.toLowerCase());
/** Was schon passiert ist, gegessen oder trainiert wird oder eine Erinnerung ist, hat eigene Wege. */
const ANDERES = /\?|\b(erinner\w*|weck\w*|statt|verschieb\w*|loesch\w*|streich\w*|absag\w*|gegessen|getrunken|trainiert|geschlafen|gemacht|erledigt|geschafft|war|hatte|waren|gewesen|gestern|kcal|gramm|\d+ ?(g|ml|kg|km)|training|krafttraining|gym|push|pull|workout|essen|fruehstueck\w*|mittagessen|abendessen|bin|bett|schlaf\w*|\w*gestanden|\w*gewacht|nicht|kein\w*|wenn|weil|ob|dass|jeden|jede)\b/;
const UHR = /(?<![\d:.])(?:um|ab|von|gegen)\s+\d{1,2}(?::\d{2})?(?!\s*(?:\d|%|minuten|stunden|mal))|\d{1,2}(?::\d{2})?\s*uhr|\d{1,2}:\d{2}/i;
const TAGWORT = /(?<![\wäöüß])(übermorgen|heute|morgen|(?:am\s+)?(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag))(?![\wäöüß])/i;
const RAHMEN = /^(?:(?:also|okay|so|bitte|trag\w*|ich|mir|hab|habe|muss|müsste|sollte|soll|noch|auch|dann|danach|außerdem|dazu|und|heute|eben)(?=\s|$)[\s,:]*)+/i;
const KURZ = /^(einkaufen|aufraeumen|putzen|waschen|staubsaugen|saugen|tanken|packen|buegeln|abwaschen|kochen|rasenmaehen|einkaufen gehen)$/;
/** Ein Vorhaben endet auf ein Verb, oder es ist ein Gang: "mit Mia zum Zahnarzt". */
const VORHABEN = /[a-zäöüß]{3,}(?:en|ern|eln)$/i;

export interface AlltagSatz { termine: TerminSatz[]; aufgaben: AufgabenPunkt[] }

export function alltagAusSatz(satz: string, heute: string, opt: { nacht?: boolean } = {}): AlltagSatz | null {
  const roh = String(satz ?? "").trim().replace(/\s+/g, " ").replace(/[.!]+$/, "");
  const t = klein(roh);
  if (!UHR.test(roh) || ANDERES.test(t) || roh.split(" ").length > 60) return null;
  // Ein Punkt trennt nur vor einem neuen Satz, nicht in "5. Januar".
  const teile = roh.split(/\s*[,;]\s*(?:und\s+)?|[.!]\s+(?=[A-ZÄÖÜ])|\s+(?:und|sowie)\s+(?:dann\s+|danach\s+)?/i)
    .map((x) => x.trim().replace(/\s+(?:ein|eintragen|machen)$/i, (m) => (/machen/i.test(m) ? m : ""))).filter(Boolean);
  if (teile.length < 2) return null;
  const termine: TerminSatz[] = [];
  const aufgaben: AufgabenPunkt[] = [];
  let tagWort = "";
  for (const teil of teile) {
    const w = TAGWORT.exec(teil)?.[1];
    if (w) tagWort = w;
    if (UHR.test(teil)) {
      const kern = teil.replace(RAHMEN, "").replace(/\s+muss ich(?=\s|$)|\s+hab(?:e)? ich(?=\s|$)/i, " ").trim();
      const a = terminAusSatz(`Trag ${w ? "" : `${tagWort || "heute"} `}${kern} ein`, heute, opt);
      // Ein Termin trägt einen Namen. "Um 7 aufgestanden" ist keiner.
      if (!/(?:^|\s)[A-ZÄÖÜ]/.test(kern)) return null;
      if (!a || a.aktion !== "eintragen" || !a.titel || !a.uhrzeit || !a.tag) return null;
      const titel = gangTitel(a.titel);
      if (titel.length < 3 || titel.split(" ").length > 6) return null;
      termine.push({ ...a, titel: titel.charAt(0).toUpperCase() + titel.slice(1) });
      continue;
    }
    const inhalt = teil.replace(RAHMEN, "").trim();
    const titel = aufgabenTitel(inhalt);
    if (titel.length < 3 || titel.split(" ").length > 9 || !(VORHABEN.test(titel) || GANG_MUSTER.test(inhalt))) return null;
    if (!titel.includes(" ") && !KURZ.test(klein(titel))) return null;
    const faellig = terminTag(teil, heute) ?? (tagWort ? terminTag(tagWort, heute) : heute) ?? heute;
    aufgaben.push({ text: GANG_MUSTER.test(inhalt) ? gangTitel(titel) : titel, faellig });
  }
  return termine.length && termine.length + aufgaben.length > 1 ? { termine, aufgaben } : null;
}
