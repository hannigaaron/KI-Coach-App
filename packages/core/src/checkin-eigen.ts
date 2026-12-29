/**
 * Eigene Wochen Check-ins: selbst gebaut oder aus einem vorhandenen Fragebogen.
 *
 * Coaches und viele Nutzer haben ihre Bögen schon, in den Notizen, in einem
 * Dokument oder als Nachricht. `fragebogenLesen` macht aus dem eingefügten Text
 * Fragen mit einer Art: Skala, Auswahl, Ja oder Nein, Dauer oder Text. Nach
 * festen Regeln und ohne Modell. Eine falsche Art ändert der Nutzer danach mit
 * einem Tipp, deshalb gilt im Zweifel Text: dort passt jede Antwort hinein.
 */
import { foldUmlauts } from "./memory.js";
import type { CheckinBogen, Frage, FrageTyp } from "./checkin.js";

export interface EigenerBogen extends CheckinBogen { erinnern: boolean }

export const EIGENE_MAX = 10;
export const FRAGEN_MAX = 60;
export const FRAGE_ARTEN_WAHL: { typ: FrageTyp; name: string }[] = [
  { typ: "text", name: "Text" }, { typ: "zahl", name: "Skala" }, { typ: "jaNein", name: "Ja oder Nein" },
  { typ: "auswahl", name: "Eine Auswahl" }, { typ: "mehrfach", name: "Mehrere möglich" }, { typ: "dauer", name: "Stunden und Minuten" },
];
const TYPEN = new Set(FRAGE_ARTEN_WAHL.map((x) => x.typ));

const kurz = (t: unknown, n: number) => String(t ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const ganz = (x: unknown, ersatz: number) => (Number.isFinite(Number(x)) && String(x ?? "").trim() !== "" ? Math.round(Number(x)) : ersatz);

/** Eine Frage, wie sie gespeichert werden darf, oder null ohne Text. */
export function frageBereinigen(roh: unknown, i = 0): Frage | null {
  if (!roh || typeof roh !== "object") return null;
  const r = roh as Record<string, unknown>;
  const text = kurz(r.text, 240);
  if (!text) return null;
  let typ = TYPEN.has(r.typ as FrageTyp) ? r.typ as FrageTyp : "text";
  const optionen = (Array.isArray(r.optionen) ? r.optionen : []).map((o) => kurz(o, 60)).filter((o, k, a) => o && a.indexOf(o) === k).slice(0, 12);
  // Eine Auswahl ohne zwei Möglichkeiten ist keine.
  if ((typ === "auswahl" || typ === "mehrfach") && optionen.length < 2) typ = "text";
  const f: Frage = { id: /^[\w-]{1,40}$/.test(String(r.id ?? "")) ? String(r.id) : `q${i + 1}`, text, typ, pflicht: r.pflicht === true };
  const hinweis = kurz(r.hinweis, 160);
  if (hinweis) f.hinweis = hinweis;
  if (typ === "auswahl" || typ === "mehrfach") f.optionen = optionen;
  if (typ === "zahl") {
    const min = Math.max(0, Math.min(1000, ganz(r.min, 1)));
    const max = Math.max(0, Math.min(1000, ganz(r.max, 10)));
    f.min = Math.min(min, max);
    f.max = Math.max(min, max) === f.min ? f.min + 10 : Math.max(min, max);
    if (kurz(r.vonWort, 24)) f.vonWort = kurz(r.vonWort, 24);
    if (kurz(r.bisWort, 24)) f.bisWort = kurz(r.bisWort, 24);
  }
  return f;
}

/** Ein eigener Bogen, wie er gespeichert werden darf, oder null ohne Frage. */
export function eigenerBogenBereinigen(roh: unknown): EigenerBogen | null {
  if (!roh || typeof roh !== "object") return null;
  const r = roh as Record<string, unknown>;
  const ids = new Set<string>();
  const fragen = (Array.isArray(r.fragen) ? r.fragen : []).slice(0, FRAGEN_MAX).map((f, i) => frageBereinigen(f, i)).filter((f): f is Frage => f !== null);
  // Zwei Fragen mit derselben Kennung teilten sich eine Antwort.
  for (const f of fragen) { let id = f.id; for (let n = 2; ids.has(id); n++) id = `${f.id}-${n}`; f.id = id; ids.add(id); }
  const id = String(r.id ?? "");
  if (!fragen.length || !/^eigen-[\w-]{1,40}$/.test(id)) return null;
  const uhr = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(r.uhrzeit)) ? String(r.uhrzeit) : "19:00";
  return {
    id, titel: kurz(r.titel, 40) || "Mein Check-in", einleitung: kurz(r.einleitung, 240),
    wochentag: Math.max(0, Math.min(6, ganz(r.wochentag, 0))), uhrzeit: uhr, erinnern: r.erinnern !== false, fragen,
  };
}

export function eigeneBoegenBereinigen(roh: unknown): EigenerBogen[] {
  return (Array.isArray(roh) ? roh : []).map(eigenerBogenBereinigen).filter((b): b is EigenerBogen => b !== null).slice(0, EIGENE_MAX);
}

/* ---------- Einen vorhandenen Fragebogen lesen ---------- */

const NUMMER = /^\s*(?:frage\s*)?\d{1,2}\s*[.):]\s+/i;
const PUNKT = /^\s*[-–—•*·▪►]\s+/;
const KASTEN = /^\s*(?:[☐□○◯◦❏▢]|\[\s?\]|\(\s?\)|[a-h]\))\s*/i;
const PFLICHT = /\s*(?:\*|\(\s*pflicht(?:feld|frage)?\s*\))\s*$/i;
const MEHRERE = /\(?\s*(mehrfach(?:auswahl|nennung(?:en)?)?|mehrere(?: antworten)?)(?: sind)?(?: möglich| erlaubt)?\s*\)?/i;

const optionenAus = (t: string): string[] => {
  const teile = t.split(/\s*[|/;]\s*|\s*,\s*(?:oder\s+)?|\s+oder\s+/).map((x) => x.replace(KASTEN, "").trim()).filter(Boolean);
  return teile.length >= 2 && teile.every((x) => x.length <= 40 && !/[?]/.test(x)) ? teile : [];
};
const jaNein = (o: string[]) => o.length === 2 && /^ja$/i.test(o[0]!) && /^nein$/i.test(o[1]!);

/** Die Art einer Frage aus ihrem Wortlaut. Klammern mit Angaben fallen aus dem Text. */
function frageAus(roh: string): Omit<Frage, "id"> {
  let text = roh.trim();
  let pflicht = false;
  if (PFLICHT.test(text)) { pflicht = true; text = text.replace(PFLICHT, "").trim(); }
  const mehrere = MEHRERE.test(text);
  if (mehrere) text = text.replace(MEHRERE, " ").replace(/\s+/g, " ").trim();
  const putzen = (t: string) => t.replace(/\(\s*\)/g, "").replace(/\s+/g, " ").replace(/\s+([?.!,:])/g, "$1").replace(/[\s:,;–—-]+$/, "").trim();

  // Skala: "(1-10)", "von 1 bis 10", "Skala 0 bis 100", "1 = schlecht, 10 = gut".
  const enden = /\b(\d{1,3})\s*=\s*([^,;/)\d]+?)\s*(?:[,;/]|\bbis\b|\bund\b)\s*(\d{1,3})\s*=\s*([^,;/)\d]+)/i.exec(text);
  const skala = /(?:auf einer\s+)?(?:skala\s*)?(?:von\s*)?\b(\d{1,3})\s*(?:-|–|—|bis)\s*(\d{1,3})\b\s*(%|prozent)?/i.exec(text);
  if (enden && Number(enden[3]) > Number(enden[1])) {
    const rest = putzen(text.replace(enden[0], "").replace(skala?.[0] ?? "\u0000", ""));
    return { text: rest || text, typ: "zahl", min: Number(enden[1]), max: Number(enden[3]), vonWort: enden[2]!.trim(), bisWort: enden[4]!.trim(), pflicht };
  }
  if (skala && Number(skala[1]) <= 1 && [3, 4, 5, 6, 7, 10, 100].includes(Number(skala[2]))) {
    return { text: putzen(text.replace(skala[0], "")) || text, typ: "zahl", min: Number(skala[1]), max: Number(skala[2]), pflicht };
  }

  // Möglichkeiten in Klammern oder nach dem Doppelpunkt: "Schlaf? (gut / mittel / schlecht)".
  const klammer = /\(([^()]{3,200})\)\s*[?.:]?\s*$/.exec(text);
  const hinten = /[?:]\s*([^?:]{3,200})$/.exec(text);
  for (const [quelle, inhalt] of [[klammer?.[0], klammer?.[1]], [hinten?.[1], hinten?.[1]]] as const) {
    const o = inhalt && /[|/]|,/.test(inhalt) || /^ja oder nein$/i.test(inhalt ?? "") ? optionenAus(inhalt!) : [];
    if (!o.length) continue;
    const frage = text.slice(0, text.lastIndexOf(quelle!)).trim();
    const sauber = putzen(frage) + (klammer && /\?\s*$/.test(text) && !/\?\s*$/.test(frage) ? "?" : "");
    if (!sauber) continue;
    if (jaNein(o)) return { text: sauber, typ: "jaNein", pflicht };
    return { text: sauber, typ: mehrere ? "mehrfach" : "auswahl", optionen: o, pflicht };
  }

  const t = foldUmlauts(text.toLowerCase());
  const rein = putzen(text);
  if (/\bprozent\b|%/.test(t)) return { text: rein, typ: "zahl", min: 0, max: 100, pflicht };
  if (/\bschlafdauer\b|\bwie (lange|viele stunden|viel)\b.*\b(geschlafen|schlaefst|schlaf)\b/.test(t)) return { text: rein, typ: "dauer", pflicht };
  if (/\bwie (oft|haeufig)\b.*\b(trainier|training|sport|einheit)/.test(t)) return { text: rein, typ: "zahl", min: 0, max: 14, pflicht };
  if (/^(hast|bist|warst|konntest|hattest|habe ich|bin ich|war ich)\b/.test(t) && !/\b(was|welche\w*|wie|wo|warum|woran)\b/.test(t)) return { text: rein, typ: "jaNein", pflicht };
  return { text: rein, typ: "text", pflicht };
}

export interface GelesenerBogen { titel: string; einleitung: string; fragen: Frage[] }

/** Liest einen eingefügten Fragebogen, eine Frage je Zeile oder Nummer, mit Möglichkeiten darunter. */
export function fragebogenLesen(eingabe: unknown): GelesenerBogen {
  const zeilen = String(eingabe ?? "").replace(/\r/g, "").replace(/\u00a0/g, " ").split("\n")
    .map((z) => z.replace(/^#+\s*/, "").replace(/\*\*(.+?)\*\*/g, "$1").trim()).filter((z) => z && !/^[_\-–—=.\s]+$/.test(z));
  if (!zeilen.length) return { titel: "", einleitung: "", fragen: [] };

  // Alles in einer Zeile: "1. Energie? 2. Schlaf?" oder mehrere Fragezeichen.
  let liste = zeilen;
  if (liste.length === 1) {
    const eine = liste[0]!;
    const nummern = eine.split(/\s+(?=\d{1,2}[.)]\s+\S)/);
    liste = nummern.length > 1 ? nummern : (eine.match(/[^?]+\?(?:\s*\([^)]*\))?|[^?]+$/g) ?? [eine]).map((x) => x.trim()).filter(Boolean);
  }

  const nummeriert = liste.filter((z) => NUMMER.test(z)).length >= 2;
  const mitZeichen = liste.filter((z) => /\?/.test(z)).length;
  // Striche sind nur dann Möglichkeiten, wenn die Fragen selbst anders aussehen.
  const striche = liste.filter((z) => PUNKT.test(z));
  const strichIstWahl = striche.length > 0 && !striche.some((z) => /\?/.test(z)) && (nummeriert || liste.some((z) => /\?/.test(z) && !PUNKT.test(z)));
  const istFrage = (z: string) => (nummeriert ? NUMMER.test(z) : mitZeichen ? /\?/.test(z) || (PUNKT.test(z) && !strichIstWahl) : true);

  let titel = "";
  const einleitung: string[] = [];
  const roh: { text: string; optionen: string[]; hinweis: string[] }[] = [];
  liste.forEach((z, i) => {
    const wahl = KASTEN.test(z) || (strichIstWahl && PUNKT.test(z) && !istFrage(z));
    const letzte = roh[roh.length - 1];
    if (wahl && letzte) { letzte.optionen.push(z.replace(PUNKT, "").replace(KASTEN, "").trim()); return; }
    // Die erste Zeile ohne Fragezeichen, Nummer und Angabe ist die Überschrift.
    if (i === 0 && liste.length > 1 && z.length <= 60 && !/\?/.test(z) && !NUMMER.test(z) && !PUNKT.test(z)
      && (nummeriert || mitZeichen > 0 || /\b(check-? ?in|fragebogen|wochen\w*|r(ü|ue)ckblick)\b/i.test(z)) && !/\d\s*(-|–|bis)\s*\d/.test(z)) {
      titel = z.replace(/:$/, "").slice(0, 40).trim();
      return;
    }
    if (istFrage(z)) { roh.push({ text: z.replace(NUMMER, "").replace(PUNKT, ""), optionen: [], hinweis: [] }); return; }
    // Eine Zeile zwischen den Fragen, die selbst wie eine aussieht: "Stress (1-10)".
    if (/\d\s*(-|–|bis)\s*\d/.test(z) || PFLICHT.test(z)) { roh.push({ text: z.replace(NUMMER, "").replace(PUNKT, ""), optionen: [], hinweis: [] }); return; }
    if (letzte) letzte.hinweis.push(z); else einleitung.push(z);
  });

  const fragen = roh.slice(0, FRAGEN_MAX).map((r, i) => {
    const f: Record<string, unknown> = { ...frageAus(r.text), id: `q${i + 1}` };
    const o = r.optionen.filter(Boolean);
    if (o.length >= 2) {
      delete f.min; delete f.max;
      if (jaNein(o)) f.typ = "jaNein";
      else { f.typ = f.typ === "mehrfach" || MEHRERE.test(`${r.text} ${r.hinweis.join(" ")}`) ? "mehrfach" : "auswahl"; f.optionen = o; }
    }
    const h = r.hinweis.filter((x) => !new RegExp(`^${MEHRERE.source}$`, "i").test(x)).join(" ");
    if (h) f.hinweis = h;
    return frageBereinigen(f, i);
  }).filter((f): f is Frage => f !== null);
  return { titel, einleitung: einleitung.join(" ").slice(0, 240), fragen };
}
