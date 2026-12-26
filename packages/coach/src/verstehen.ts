import { foldUmlauts } from "@daevo/core";
import { parseMealOffline } from "./parse-offline.js";
import type { ChatMessage } from "./provider.js";

/**
 * Was ein Satz bedeutet, bevor der Regelweg etwas daraus macht.
 *
 * Der Regelweg erkennt Wörter: Pizza, Minuten, Wasser. Er wusste nicht, ob das
 * Erzählte passiert ist, wem es passiert ist und worauf sich der Satz bezieht.
 * "Meine Schwester hat Pizza gegessen", "morgen 45 min laufen" und "hab heute
 * nicht 60 Minuten trainiert" standen deshalb alle als Eintrag im Tag. Jeder
 * Zweig hatte dagegen eigene Wortlisten, und jede hatte andere Lücken.
 *
 * Diese Datei beantwortet die Frage einmal für alle Zweige, die eintragen.
 */

const falten = (s: string): string => foldUmlauts(String(s ?? "").toLowerCase()).replace(/[’']/g, "");

/* ---------- Glätten: was die Spracherkennung schreibt ---------- */

const EINER: Record<string, number> = {
  ein: 1, eins: 1, eine: 1, einen: 1, zwei: 2, zwo: 2, drei: 3, vier: 4, fuenf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9,
  zehn: 10, elf: 11, zwoelf: 12, dreizehn: 13, vierzehn: 14, fuenfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19,
};
const ZEHNER: Record<string, number> = {
  zwanzig: 20, dreissig: 30, vierzig: 40, fuenfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90,
};

/** Ein deutsches Zahlwort unter 10000 als Zahl, sonst null. "zweihundertfünfzig" ist 250. */
export function zahlAusWort(wort: string): number | null {
  const w = falten(wort);
  if (!w) return null;
  if (w in EINER) return EINER[w]!;
  if (w in ZEHNER) return ZEHNER[w]!;
  const tausend = /^(.*?)tausend(?:und)?(.*)$/.exec(w);
  if (tausend) {
    const vorn = tausend[1] ? zahlAusWort(tausend[1]) : 1;
    const hinten = tausend[2] ? zahlAusWort(tausend[2]) : 0;
    return vorn === null || hinten === null || vorn > 9 ? null : vorn * 1000 + hinten;
  }
  const hundert = /^(.*?)hundert(?:und)?(.*)$/.exec(w);
  if (hundert) {
    const vorn = hundert[1] ? zahlAusWort(hundert[1]) : 1;
    const hinten = hundert[2] ? zahlAusWort(hundert[2]) : 0;
    return vorn === null || hinten === null || vorn > 19 ? null : vorn * 100 + hinten;
  }
  const paar = /^(\w+?)und(\w+)$/.exec(w);
  if (paar && paar[2]! in ZEHNER) {
    const e = EINER[paar[1]!];
    return e !== undefined && e < 10 ? ZEHNER[paar[2]!]! + e : null;
  }
  return null;
}

const NAME = "(?:davo|daevo|dävo|devo|däwo|dawo|deivo|davoh|daivo)";
const MASS = "(?:gramm|g|kg|kilo|ml|milliliter|liter|l|prozent|euro|cm|km|stunden?|std|min|minuten?|tagen?|wochen?|mal|stück|scheiben?|gläser|glas)";

/** Zahlen und Uhrzeiten aus gesprochener Sprache als Ziffern. Alles andere bleibt, wie es dasteht. */
export function zahlenGlaetten(satz: string): string {
  let s = String(satz ?? "");
  // "zwei hundert Gramm": die Erkennung trennt lange Zahlwörter.
  s = s.replace(/\b(ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun)\s+hundert(?=\s|\b)/gi, "$1hundert");
  // "87 Komma 2" auf der Waage wurde 87.
  s = s.replace(/(\d+)\s+komma\s+(\d+)\b/gi, "$1,$2")
    .replace(/(\d+)\s+komma\s+(null|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun)\b/gi, (_, a: string, b: string) => `${a},${/^null$/i.test(b) ? 0 : zahlAusWort(b)}`);
  s = s.replace(/(?<![\wäöüß])(anderthalb|eineinhalb|einundeinhalb)(?![\wäöüß])/gi, "1,5");
  s = s.replace(/(?<![\wäöüß])(ein|zwei|drei|vier|fünf|sechs)(?:und)?\s?einhalb(?![\wäöüß])/gi, (_, z: string) => `${zahlAusWort(z)},5`);
  s = s.replace(/(?<![\wäöüß])(?:ein(?:en)?\s+)?dreiviertel\s?stunde(?![\wäöüß])/gi, "45 Minuten")
    .replace(/(?<![\wäöüß])(?:einer?|ne)?\s*viertel\s?stunde(?![\wäöüß])/gi, " 15 Minuten")
    .replace(/(?<![\wäöüß])(?:einen?\s+)?(?:dreiviertel|drei\s+viertel)\s?liter(?![\wäöüß])/gi, "750 ml")
    .replace(/(?<![\wäöüß])(?:einen?\s+)?viertel\s?liter(?![\wäöüß])/gi, "250 ml")
    .replace(/(?<![\wäöüß])(?:einen?\s+)?halben?r?\s+liter(?![\wäöüß])/gi, "500 ml");
  // Erst die Uhrzeit, dann die Zahl: "um halb acht drei Eier" sind drei Eier um halb acht.
  const stunde = "(\\d{1,2}|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf)";
  const uhr = (h: string, versatz: number, min: string): string => {
    const n = (/^\d/.test(h) ? Number(h) : zahlAusWort(h) ?? 0) + versatz;
    return `${n < 0 ? 23 : n}:${min} Uhr`;
  };
  s = s.replace(new RegExp(`(?<=\\b(?:um|gegen|ab|bis|von|nach|vor)\\s+)halb\\s+${stunde}(?![\\wäöüß])(?:\\s*uhr)?`, "gi"), (_, h: string) => uhr(h, -1, "30"))
    .replace(new RegExp(`(?<=\\b(?:um|gegen|ab|bis)\\s+)(?:viertel|15)\\s+nach\\s+${stunde}(?![\\wäöüß])(?:\\s*uhr)?`, "gi"), (_, h: string) => uhr(h, 0, "15"))
    .replace(new RegExp(`(?<=\\b(?:um|gegen|ab|bis)\\s+)(?:viertel|15)\\s+vor\\s+${stunde}(?![\\wäöüß])(?:\\s*uhr)?`, "gi"), (_, h: string) => uhr(h, -1, "45"))
    .replace(/(?<=\b(?:um|gegen|ab|bis)\s+)(eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf)(?=\s+uhr\b)/gi, (h) => String(zahlAusWort(h)))
    .replace(new RegExp(`(?<=\\bum\\s+)(\\d{1,2})(?![\\d:.,%]|\\s*(?:uhr|x|%|${MASS})\\b)`, "gi"), "$1 Uhr")
    // "Um 9 hab ich 3 Eier gegessen": ohne das Wort Uhr galt die 9 als Menge.
    .replace(new RegExp(`(?<=\\bum\\s+)(\\d{1,2}|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf)(?=\\s+(?:hab|habe|hatte|gab|war|morgens|abends|mittags|einen?|zwei|drei|vier|fünf|\\d))(?!\\s+${MASS}\\b)`, "gi"),
      (h) => `${/^\d/.test(h) ? h : zahlAusWort(h)} Uhr`);
  // Zahlwörter ab 13 und Zusammensetzungen. Kleine Zahlen bleiben Wörter: "ein" ist meist ein Artikel, und die Mengensuche kennt sie.
  return s.replace(/[A-Za-zÄÖÜäöüß]+/g, (w, stelle: number) => {
    if (w.length < 6) return w;
    if (/^(hundert|tausend)$/i.test(w) && !new RegExp(`^\\s*(?:${MASS}|schritte)\\b`, "i").test(s.slice(stelle + w.length))) return w;
    const n = zahlAusWort(w);
    return n !== null && n >= 13 ? String(n) : w;
  });
}

/** Der Satz ohne Anrede und Fülllaute, Zahlen als Ziffern. */
/**
 * "Hey, kannst du mir für Dienstag um 9 den Steuerberater eintragen" wird
 * "trag für Dienstag um 9 den Steuerberater ein". Die Bitte landete sonst im
 * Titel des Termins.
 */
const AUFTRAG: Record<string, [string, string]> = {
  eintragen: ["trag", "ein"], blocken: ["trag", "ein"], blockieren: ["trag", "ein"], reservieren: ["trag", "ein"], einplanen: ["trag", "ein"],
  "löschen": ["lösch", ""], streichen: ["streich", ""], entfernen: ["entfern", ""], verschieben: ["verschieb", ""], verlegen: ["verleg", ""],
  aufschreiben: ["schreib auf", ""], notieren: ["notier", ""], absagen: ["sag", "ab"], abhaken: ["hak", "ab"], erinnern: ["erinner", ""],
};
function hoeflichZuAuftrag(satz: string): string {
  const s = satz.replace(/^\s*(?:hey|hi|hallo|ok|okay|so|also|na|du|bitte|ach|achso|oh)[ ,]+(?=(?:kannst|könntest|kannste|würdest|trag|schreib|lösch|verschieb|erinner|ich)(?![\wäöüß]))/i, "");
  const m = /^\s*(?:kannst|könntest|kannste|würdest)\s+(?:du\s+)?(?:(?:mir|mal|bitte|eben|kurz|noch|vielleicht)\s+)*(.+?)\s*[.?!]*$/i.exec(s);
  if (!m) return s;
  const verben = Object.keys(AUFTRAG).join("|");
  const inhalt = m[1]!;
  const vorn = new RegExp(`^(${verben}),?\\s+(dass .+)$`, "i").exec(inhalt);
  if (vorn) return `${AUFTRAG[vorn[1]!.toLowerCase()]![0]} ${vorn[2]}`;
  const hinten = new RegExp(`^(.+?)\\s+(${verben})$`, "i").exec(inhalt);
  if (!hinten) return s;
  const [a, b] = AUFTRAG[hinten[2]!.toLowerCase()]!;
  return `${a} ${hinten[1]!.replace(/^Zeit für\s+/i, "")}${b ? ` ${b}` : ""}`;
}

export function glaetten(satz: string): string {
  const roh = String(satz ?? "");
  let s = roh
    .replace(/(^|\s)(?:ähm?|öhm?|ehm|hmm+)[,.]*(?=\s|$)/gi, "$1")
    .replace(new RegExp(`^\\s*(?:(?:hey|hi|hallo|ok|okay|na|du|also)[ ,]+)?${NAME}(?:\\s*[,:!.]+\\s*|\\s+)(?=\\S)`, "i"), "")
    .replace(new RegExp(`[ ,]+${NAME}\\s*([.!?]*)\\s*$`, "i"), "$1")
    // "Muss Oma anrufen": im Gesprochenen fehlt das Ich.
    .replace(/^\s*muss (?!ich\b|man\b|das\b)/i, "Ich muss ");
  s = s.replace(/^\s*wie immer[, ]+/i, "")
    // "Kannst du 200 g Reis eintragen?" ist ein Auftrag mit Fragezeichen.
    .replace(/^(\s*(?:kannst|könntest|würdest|kannste) (?:du )?.*\b(?:eintragen|aufschreiben|notieren|löschen|rausnehmen|verschieben|abhaken|anlegen|entfernen))\s*\?+\s*$/i, "$1")
    .replace(/[, ]*\b(?:würde ich (?:mal )?sagen|sag(?:e)? ich mal|schätze ich(?: mal)?|sagen wir(?: mal)?)\b,?\s*/gi, " ")
    // "Lasagne gemacht, hab zwei Stücke gegessen": die Stücke sind von der Lasagne.
    .replace(/^.*?\b([A-ZÄÖÜ][a-zäöüß]+) (?:gemacht|gekocht|gebacken|mitgebracht|bestellt)(?:,| und)? (?:ich )?hab(?:e)? (?:ich )?(?:davon )?((?:\d+|eine?n?|zwei|drei|vier) (?:kleine |große )?(?:Stücke?|Teller|Portion(?:en)?|Schüsseln?))(?: davon)?( gegessen)?/, "Ich hab $2 $1$3")
    .replace(/\bnicht ganz (?=\d|ein|zwei|drei)/gi, "fast ")
    // Die Erkennung hört "hat", wenn jemand "hab" sagt. Ohne Subjekt ist er selbst gemeint.
    .replace(/^\s*hat (?=(?:heute |gestern |gerade |eben |vorhin )*(?:\d|ein|zwei|drei|vier|fünf)[^?]*\b(?:gegessen|getrunken|trainiert|gemacht)\b[^?]*$)/i, "hab ");
  s = hoeflichZuAuftrag(s);
  s = zahlenGlaetten(s).replace(/[ \t]{2,}/g, " ").trim();
  return s || roh;
}

/* ---------- Passiert oder nicht ---------- */

export type Grund = "gewohnheit" | "andere" | "verneint" | "hypothetisch" | "vorhaben" | "offen";

const PERSON = "(?:schwester|bruder|mutter|mama|mami|vater|papa|freund(?:in|e|innen)?|frau|mann|kumpel|kumpels|kolleg(?:e|in|en|innen)|kund(?:e|in|en|innen)|klient(?:in|en)?|sohn|tochter|kind|kinder|hund|katze|oma|opa|grosseltern|eltern|nachbar(?:in|n)?|chef(?:in)?|baby|mitbewohner(?:in)?|partner(?:in)?|cousine?|tante|onkel|trainer(?:in)?|geschwister)";

/** Partizip oder Präteritum: der Satzteil erzählt etwas, das vorbei ist. */
const VORBEI = /\b(gegessen|gessen|getrunken|genommen|genascht|verputzt|verdrueckt|vernichtet|verschlungen|reingezogen|reingehauen|trainiert|telefoniert|meditiert|verbracht|hatte|hatten|war|waren|gab|gabs|gelaufen|geschwommen|gefahren|gesprungen|geschlafen|gewogen|ge[a-z]{2,}t)\b/;
const KEIN_PARTIZIP = /\b(geht|gehts|gesamt|geraet|gesund|gibt|gericht|gewicht|gemuet)\b/g;
const vorbei = (t: string): boolean => VORBEI.test(t.replace(KEIN_PARTIZIP, " "));

const WOCHENTAG = "(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonnabend|sonntag)";
const FUELL = new RegExp(`\\b(heute|gestern|vorgestern|frueh|morgen|mittag|abend|nachmittag|vormittag|morgens|mittags|abends|nachts|eben|gerade|grad|vorhin|also|und|dann|danach|noch|schon|erst|am|zum|zu|um|gegen|uhr|so|ja|nein|hey|super|lecker|${WOCHENTAG})\\b|[\\d:.,!-]+`, "g");

function istAndere(t: string): boolean {
  if (/\b(ich|wir|mir|mich|uns)\b/.test(t)) return false;
  if (/\b(gedauert|gekostet|geschmeckt|gutgetan|gut getan|geburtstag)\b/.test(t)) return false;
  // Hat, isst, trinkt und wiegt sind nie die erste Person. Steht davor jemand,
  // ist es dessen Essen. Steht nichts davor, hat die Erkennung "hab" verhört.
  const dritte = /^(.*?)\b(hat|isst|trinkt|wiegt|frisst)\b\s*(.*)$/.exec(t);
  if (dritte) {
    const davor = dritte[1]!.replace(FUELL, " ").trim();
    if (davor && !parseMealOffline(davor).entries.length) return true;
    if (new RegExp(`^(?:heute |gestern )?(?:mein\\w*|unser\\w*|er|sie|jemand|(?:der|die|das) )\\b`).test(dritte[3]!) && new RegExp(`\\b(${PERSON}|er|sie|jemand)\\b`).test(dritte[3]!)) return true;
  }
  // "Die Kinder hatten Nudeln", "mein Bruder war 60 Minuten laufen". Nicht "mit meiner Freundin".
  const p = new RegExp(`(?:^|\\s)((?:\\w+\\s+){0,2})${PERSON}\\b(.*)$`).exec(t);
  return Boolean(p && !/\b(mit|bei|von|vom|fuer|zu|zum|zur|ohne|beim)\s/.test(p[1]!) && /^\s*(\w+\s+){0,3}?(haben|hatte|hatten|essen|trinken|war|waren|trainiert|spielt)\b/.test(p[2]!));
}

/**
 * Warum aus diesem Satzteil nichts eingetragen werden darf, oder null, wenn
 * nichts dagegen spricht. `stunde` entscheidet bei "heute Abend": um 14 Uhr ist
 * das ein Plan, um 21 Uhr eine Erzählung.
 */
export function grundAus(satzteil: string, stunde = new Date().getHours()): Grund | null {
  // "Trainiert, obwohl ich nicht wollte": der Nebensatz verneint nicht, was davor steht.
  const t = falten(satzteil).trim().replace(/(?<=\S)\s+(obwohl|weil|damit|bevor|nachdem|auch wenn)\b.*$/, "");
  if (!t) return null;
  const war = vorbei(t);
  if (istAndere(t)) return "andere";
  if (/\b(angenommen|stell dir vor|was waere|waere|haette|haetten|koennte|wuerde)\b/.test(t) && !/\b(wuerde|koennte) (ich )?(mal )?(sagen|schaetzen)\b/.test(t)) return "hypothetisch";
  if (!war && /\b(immer|jedes mal|meistens|normalerweise|manchmal|oft|jeden (tag|morgen|mittag|abend)|taeglich)\b/.test(t) && !/\btrag\w*\b/.test(t)) return "gewohnheit";
  if (/\b(wenn|falls)\b/.test(t) && !/\b(egal wenn|wenn du|wenn es (geht|passt))\b/.test(t)) return "hypothetisch";
  if (/\b(kein|keine|keinen|keinem|keiner|nicht|nichts|nix|nie|niemals|ausfallen|ausgelassen|weggelassen|verzichtet|uebersprungen|geskippt)\b|\bfaellt\b.*\baus\b/.test(t)
    && !/\bnicht (ganz|nur|mehr als|viel mehr|genau|sicher)\b|\bnichts (ausser|als)\b|\bkein(e)? (problem|ahnung|plan)\b|\bob\b.*\bnicht\b/.test(t)) return "verneint";
  const morgen = /\bmorgen\b/.test(t.replace(/\b(guten|heute|gestern|vorgestern|jeden|diesen|am|den|frueh)\s+morgen\b/g, " ")) || /\buebermorgen\b/.test(t);
  if (morgen && !war) return "vorhaben";
  if (/\btrag\w*\b/.test(t)) return null;
  if (war && !/\b(gekocht|bestellt|gekauft|gebacken|geholt)\b/.test(t)) return null;
  if (/\b(bock|lust|hunger|appetit|heisshunger|geluest\w*) auf\b/.test(t)) return "vorhaben";
  if (/\b(gleich|nachher|spaeter|demnaechst|bald|naechste\w*|kommende\w*)\b/.test(t)) return "vorhaben";
  if (/\b(will|wollen|moechte|moechten|werde|werden|wollte|wollten|plane|muss|muessen|soll|sollte|geh|gehe|gehn|gehen)\b/.test(t)) return "vorhaben";
  if (/\b(hab|habe|haben) (\w+ )?vor\b.*\bzu\b/.test(t)) return "vorhaben";
  if (stunde < 17 && /\bheute abend\b/.test(t)) return "vorhaben";
  if (stunde < 14 && stunde >= 3 && /\bheute nachmittag\b/.test(t)) return "vorhaben";
  if (/\bheute nacht\b/.test(t) && stunde >= 6) return "vorhaben";
  if (new RegExp(`\\b${WOCHENTAG}s?\\b`).test(t) && !/\b(letzt\w*|vergangen\w*|vorig\w*)\b/.test(t)) return "vorhaben";
  if (/\b(gekocht|bestellt|gekauft|gebacken|geholt|koche|bestelle?|kaufe)\b|\bmach\w* (ich )?mir\b/.test(t)) return "offen";
  return null;
}

/** Zerlegt einen Satz an Kommas, Punkten und Bindewörtern und behält die Trenner. */
export function satzteile(satz: string): Array<{ text: string; trenner: string }> {
  const aus: Array<{ text: string; trenner: string }> = [];
  const stuecke = String(satz ?? "").split(/(\s*[,;]\s+|(?<!\bca|\bz|\bB|\bca|\d)[.!]\s+|\s+(?:und|aber|oder|dafür|dafuer|sondern|danach|dann|während)\s+)/i);
  let trenner = "";
  for (let i = 0; i < stuecke.length; i += 2) {
    const text = stuecke[i] ?? "";
    // "aber dann doch nicht": zwei Trenner hintereinander sind einer.
    if (text.trim()) {
      // "Hab aber Pizza gegessen": das Hab allein ist kein Satzteil.
      const vorher = aus[aus.length - 1];
      if (vorher && /^\s*(?:ich\s+)?(?:hab|habe|war|bin|hatte)(?:\s+ich)?\s*$/i.test(vorher.text)) vorher.text += ` ${text}`;
      else aus.push({ text, trenner });
      trenner = "";
    }
    trenner += stuecke[i + 1] ?? "";
  }
  return aus;
}

/**
 * Was in einem Satz passiert ist, und was nicht.
 *
 * `rest` trägt nur die Satzteile, aus denen etwas eingetragen werden darf.
 * "Hab Pizza gegessen und heute Abend will ich trainieren" behält die Pizza.
 * Ein Teil ohne eigenes Verb übernimmt den Grund von davor: in "meine Schwester
 * hat Pizza und Salat gegessen" gehört auch der Salat der Schwester.
 */
export function tatsachen(satz: string, stunde = new Date().getHours()): { rest: string; gruende: Grund[]; urteile: Array<Grund | null> } {
  const teile = satzteile(satz);
  const urteile: Array<Grund | null> = [];
  for (let i = 0; i < teile.length; i++) {
    const t = falten(teile[i]!.text);
    const trenner = falten(teile[i]!.trenner);
    let g = grundAus(teile[i]!.text, stunde);
    const davor = urteile[i - 1] ?? null;
    if (!g && davor) {
      const wechsel = /\b(aber|sondern|dafuer|waehrend)\b/.test(trenner);
      const eigen = /\b(ich|wir|hab|habe|hatte|trag\w*|nur|bin)\b/.test(t);
      const vorherVorbei = vorbei(falten(teile[i - 1]!.text));
      if (davor === "andere" && !wechsel && !eigen) g = "andere";
      else if ((davor === "vorhaben" || davor === "hypothetisch" || davor === "offen" || davor === "gewohnheit") && !wechsel && !(vorbei(t) || /\b(hab|habe|hatte|trag\w*)\b/.test(t))) g = davor;
      else if (davor === "verneint" && /\b(und|oder)\b/.test(trenner) && !eigen && !vorherVorbei && vorbei(t)) g = "verneint";
    }
    // "Pizza bestellt und gegessen": gegessen ist sie damit doch.
    if (!g && davor === "offen" && /\b(gegessen|getrunken|verputzt|verdrueckt)\b/.test(t) && !parseMealOffline(teile[i]!.text).entries.length) urteile[i - 1] = null;
    // "Doch nicht" nimmt zurück, was davor stand: "Pizza gegessen, aber dann doch nicht".
    if (g === "verneint" && /^(dann )?(doch|lieber) nicht\b/.test(t.trim())) for (let j = 0; j < i; j++) urteile[j] = "verneint";
    // "Reis und Salat hat meine Schwester gegessen": der erste Teil hat kein eigenes Verb.
    if (g && g !== "verneint" && i > 0 && urteile[i - 1] === null && /\bund\b/.test(trenner)
      // "Hab mir zwei Brezeln und einen Cappuccino geholt": das Verb steht hinten und gilt für beides.
      // Ohne das kam nur die Brezel an, und der Cappuccino fehlte ohne ein Wort.
      && (g === "offen" || !/\b(hab|habe|hatte|esse|trinke|trag\w*)\b/.test(falten(teile[i - 1]!.text))) && !vorbei(falten(teile[i - 1]!.text))
      && parseMealOffline(teile[i]!.text).entries.length > 0 && parseMealOffline(teile[i - 1]!.text).entries.length > 0) urteile[i - 1] = g;
    urteile.push(g);
  }
  const gruende = urteile.filter((g): g is Grund => g !== null);
  if (!gruende.length) return { rest: satz, gruende, urteile };
  let rest = "";
  teile.forEach((t, i) => { if (!urteile[i]) rest += (rest ? (/[,;.!]/.test(t.trenner) ? ", " : " und ") : "") + t.text.trim(); });
  return { rest: rest.trim(), gruende, urteile };
}

/* ---------- Worauf sich ein kurzer Satz bezieht ---------- */

export type EintragArt = "mahlzeit" | "wasser" | "training" | "gewicht" | "aufgabe" | "erinnerung";

function textAus(m: ChatMessage | undefined): string {
  if (!m) return "";
  return typeof m.content === "string" ? m.content : m.content.map((b) => ("text" in b ? String(b.text) : "")).join("");
}

/** Die letzte Antwort und die Nachricht davor. */
export function letztesPaar(verlauf: ChatMessage[]): { frage: string; antwort: string } {
  const i = verlauf.length - 1;
  if (i < 0 || verlauf[i]!.role !== "assistant") return { frage: "", antwort: "" };
  return { antwort: textAus(verlauf[i]), frage: verlauf[i - 1]?.role === "user" ? textAus(verlauf[i - 1]) : "" };
}

/** Was die letzte Antwort eingetragen hat. Nur aus ihrem Wortlaut, damit ein "lösch das" nie etwas Älteres trifft. */
export function eintragArtAus(antwort: string): EintragArt | null {
  if (/^Steht auf der Liste:/m.test(antwort)) return "aufgabe";
  if (/^Erinnerung angelegt/m.test(antwort)) return "erinnerung";
  // Die Karte mit dem Vorschlag, wie die App sie in den Verlauf schreibt.
  if (/^\[Karte [^,]+, (vorgeschlagen|vom Nutzer bestätigt)/m.test(antwort)) return "mahlzeit";
  if (/^(Eingetragen:|Korrigiert:|Verschoben:|Getauscht:)/m.test(antwort) && /kcal/.test(antwort)) return "mahlzeit";
  if (/\d ml (eingetragen|Wasser)/.test(antwort)) return "wasser";
  if (/, \d+ Minuten( eingetragen|\.)/.test(antwort)) return "training";
  if (/\d kg eingetragen/.test(antwort)) return "gewicht";
  return null;
}
