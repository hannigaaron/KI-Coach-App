/**
 * Ein Training von der Uhr, das daevo nicht geplant hatte.
 *
 * Wer mit der Apple Watch trainiert, sagt es daevo nicht noch einmal. Vorher
 * stand das Training still im Tag, und der Kalender zeigte weiter das
 * Krafttraining um 18 Uhr, obwohl es um 16 Uhr schon erledigt war. Jetzt
 * meldet sich daevo, lobt, trägt es in den Kalender, falls dort noch nichts
 * steht, und fragt, ob ein noch geplantes Training damit vorgezogen war.
 *
 * Gefragt und nicht gestrichen: zweimal am Tag zu trainieren ist bei diesem
 * Nutzer normal, Kraft am Nachmittag und Volleyball am Abend. Ein Plan, der
 * still verschwindet, ist schlimmer als eine Frage.
 *
 * Ohne `document` und `window`, damit es ohne Browser testbar ist.
 */
import { bereichVon } from "@daevo/core";
import { kennzahlenAus } from "./trainingskarte.js";

export const ART_NAME = { strength: "Krafttraining", team_sport: "Mannschaftstraining", cardio: "Ausdauertraining", mobility: "Mobility" };

// Ein Termin gilt nur als Training, wenn sein Titel danach aussieht. Das Flag
// "von daevo" allein reicht nicht: ein falsch gesetztes Flag hat einen
// Kundentermin als Training gelten lassen und ihn gelöscht.
export const TRAININGSTITEL = /training|gym|studio|workout|ganzkörper|ganzkoerper|oberkörper|oberkoerper|unterkörper|unterkoerper|push|pull|beine|volleyball|laufen|cardio|mobility/i;

/** Die Art aus dem Titel eines Termins, oder null, wenn er nur "Training" heisst. */
export function artAusTitel(titel) {
  const t = String(titel || "").toLowerCase();
  if (/volleyball|fu(ß|ss)ball|handball|basketball|tennis|badminton|mannschaft/.test(t)) return "team_sport";
  if (/lauf|jogg|cardio|ausdauer|rad(fahren|tour)|fahrrad|spinning|schwimm|crosstrainer/.test(t)) return "cardio";
  if (/mobility|dehn|yoga|stretch|beweglich/.test(t)) return "mobility";
  if (/kraft|push|pull|bein|ganzk(ö|oe)rper|oberk(ö|oe)rper|unterk(ö|oe)rper|gym|workout|r(ü|ue)cken|brust/.test(t)) return "strength";
  return null;
}

/** "Training: Krafttraining" heisst im Satz einfach Krafttraining. */
const kurzTitel = (titel) => String(titel || "Training").replace(/^\s*training\s*[:,-]\s*(?=\S)/i, "").trim() || "Training";

/** So nah beieinander und so lang muss es sein, damit eine andere Art eine Frage wert ist. Regel der App. */
const NAH_MIN = 180;
const LANG_MIN = 45;

const minutenVon = (hhmm) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(hhmm || ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
const hhmm = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const tagBeginn = (iso) => new Date(`${iso}T00:00:00`).getTime();

/**
 * Was heute nach diesem Training noch als Training geplant ist: aus dem
 * Kalender, was das Balance Board als Fitness liest oder daevo eingetragen
 * hat, und aus dem Profil die Einheiten des Wochentags. Ein Termin im
 * Kalender schlägt das Profil zur selben Zeit.
 */
export function nochGeplant({ heute, abMinute, profil = {}, termine = [] }) {
  const beginn = tagBeginn(heute);
  const ausKalender = termine
    .filter((t) => t.von >= beginn && t.von < beginn + 86400000)
    .filter((t) => bereichVon(String(t.titel || "")) === "fitness" || (t.daevo && TRAININGSTITEL.test(String(t.titel || ""))))
    .map((t) => ({ um: Math.round((t.von - beginn) / 60000), titel: kurzTitel(t.titel), art: artAusTitel(t.titel), eid: t.eid, von: t.von }))
    .filter((t) => t.um >= abMinute);
  const wochentag = new Date(`${heute}T12:00:00`).getDay();
  const ausProfil = (profil.sessions || [])
    .filter((s) => s.weekday === wochentag)
    .map((s) => ({ um: minutenVon(s.startsAt), titel: ART_NAME[s.type] || "Training", art: s.type }))
    .filter((s) => s.um !== null && s.um >= abMinute)
    .filter((s) => !ausKalender.some((k) => Math.abs(k.um - s.um) <= 60));
  return [...ausKalender, ...ausProfil].sort((a, b) => a.um - b.um);
}

/**
 * Die Nachricht zu neuen Trainings aus Health, oder null.
 *
 * Nur Trainings von heute, die noch nicht gemeldet wurden. Ein Training von
 * gestern zu loben, das beim ersten Abgleich nach Wochen auftaucht, wäre
 * Lärm.
 */
export function trainingErkannt({ neue = [], heute, profil = {}, termine = [], gemeldet = [], uebungenSchonDa = false, jetzt = null }) {
  const frisch = neue.filter((w) => w?.tag === heute && !gemeldet.includes(String(w.id)));
  if (!frisch.length) return null;
  const letztes = frisch.reduce((a, b) => ((minutenVon(b.uhrzeit) ?? 0) >= (minutenVon(a.uhrzeit) ?? 0) ? b : a));
  const start = minutenVon(letztes.uhrzeit) ?? 0;
  const ende = start + Math.round(Number(letztes.minuten) || 0);
  // Der Name aus Apple Fitness, etwa Volleyball, schlägt die grobe Art.
  const name = letztes.name || ART_NAME[letztes.art] || "Training";
  // "Schon" passt nur, solange der Tag jung ist. Um halb zwölf nachts klingt
  // es, als wäre das Training eben erst gewesen, und es war am Nachmittag.
  const spaet = jetzt !== null && jetzt >= 18 * 60;
  const teile = [
    `Mega stark, dass du heute ${spaet ? "" : "schon "}trainiert hast: ${Math.round(letztes.minuten)} Minuten ${name}${letztes.uhrzeit ? ` um ${letztes.uhrzeit}` : ""}. Ich hab es eingetragen.`,
  ];
  // Gleiche Art in den nächsten Stunden ist die Frage wert. Ein Volleyball am
  // Abend nach Kraft am Nachmittag ist ein zweites Training und kein
  // vorgezogenes, darüber muss niemand reden.
  // Was vor der aktuellen Uhrzeit lag, ist nicht mehr "noch" geplant: ein
  // Training um 20:00 um 23:31 zu erwähnen war falsch. Es ist entweder
  // gemacht oder ausgefallen, und beides klärt die Uhr schon.
  const geplant = nochGeplant({ heute, abMinute: Math.max(ende, jetzt ?? 0), profil, termine })
    .map((g) => ({ ...g, frage: !g.art || !letztes.art || g.art === letztes.art ? "gleich" : "anders" }))
    // Laufen um 11 ist kein vorgezogenes Krafttraining um 14 Uhr. Eine andere
    // Art ist nur dann ein Thema, wenn beides lang ist und dicht aufeinander
    // folgt, und dann geht es darum, ob die zweite Einheit noch Sinn ergibt.
    // Volleyball mit der Mannschaft kürzt niemand ab, dort bleibt es still.
    .filter((g) => g.frage === "gleich" || (Number(letztes.minuten) >= LANG_MIN && letztes.art !== "mobility" && (g.art === "strength" || g.art === "cardio") && g.um - ende <= NAH_MIN));
  // Die Uhr kennt Dauer und Puls, aber keine Übungen und kein Gewicht. Nur das
  // kann der Nutzer nachtragen, und nur bei Kraft: bei Ausdauer oder Volleyball
  // gäbe es keine Übungen. Steht heute schon ein Satz im Protokoll, ist es
  // erledigt.
  const uebungenFrage = letztes.art === "strength" && !uebungenSchonDa;
  if (uebungenFrage) teile.push("Willst du deine Übungen und Gewichte eintragen?");
  const naechstes = geplant[0] ?? null;
  if (naechstes) {
    const um = hhmm(naechstes.um);
    teile.push(naechstes.frage === "gleich"
      ? `Um ${um} steht noch ${naechstes.titel} im Plan. War das schon diese Einheit, oder kommt sie noch?`
      : `Um ${um} steht noch ${naechstes.titel} an. Fühlst du dich fit dafür, oder machst du es kürzer?`);
  }
  // Die Karte mit dem, was die Uhr aufgezeichnet hat. Nur gesetzt, wenn es etwas zu zeigen gibt außer der Dauer.
  const karte = kennzahlenAus(letztes);
  const reich = karte.ringe.length > 1 || karte.zahlen.length > 0;
  const optionen = !naechstes ? undefined : naechstes.frage === "gleich"
    ? [{ label: "War sie schon", text: "Das war sie schon" }, { label: "Kommt noch", text: "Kommt noch" }]
    : [{ label: "Bin fit", text: "Ich bin fit und trainiere noch" }, { label: "Kürzer", text: "Ich mache es kürzer" }, { label: "Heute nicht", text: "Heute nicht mehr" }];
  return { text: teile.join(" "), optionen, ids: frisch.map((w) => String(w.id)), training: { ...letztes, ende }, naechstes, uebungenFrage, karte: reich ? karte : null };
}

/** Wie die Antwort auf die Frage gemeint ist: "vorgezogen", "zweimal", "kuerzer", "ausfall" oder null. */
export function antwortAufFrage(text) {
  const t = String(text || "").toLowerCase();
  // Nur kurze Antworten sind eindeutig. In einer langen Nachricht steckt meist
  // mehr, etwa eine Regel für die Zukunft, und die gehört zum Coach.
  if (t.trim().split(/\s+/).length > 8) return null;
  if (/kürzer|kuerzer|leichter|locker/.test(t)) return "kuerzer";
  if (/heute nicht|nicht mehr|streich|fällt aus|faellt aus|lass(e)? (ich|es|das)|zu müde|zu muede|pause/.test(t)) return "ausfall";
  if (/kommt noch|bin fit|trainiere noch|zieh.*durch|zweimal|zwei mal|nochmal|noch mal|beides|später noch|spaeter noch|heute abend noch|auch noch/.test(t)) return "zweimal";
  if (/vorgezogen|vorverlegt|früher gemacht|frueher gemacht|statt|stattdessen|ersetzt|reicht|das war|war (sie|es|das) schon|nur einmal/.test(t)) return "vorgezogen";
  return null;
}

/**
 * Was daevo auf die Antwort sagt. `jetzt` in Minuten: fünf Minuten vor dem
 * Training zu raten, 90 Minuten vorher zu essen, hilft niemandem.
 */
export function antwortSatz(gemeint, frage, jetzt) {
  const um = hhmm(frage.um);
  const bald = frage.um - jetzt < 75;
  const essen = bald
    ? "Iss jetzt etwas Leichtes mit Kohlenhydraten, etwa eine Banane, und nimm Wasser mit."
    : "Iss etwa 90 Minuten vorher eine Mahlzeit mit Protein und Kohlenhydraten, und trink bis dahin mindestens einen halben Liter.";
  if (gemeint === "vorgezogen") return `Alles klar, dann ist ${frage.titel} für heute erledigt.`;
  if (gemeint === "ausfall") return `Gut entschieden, Erholung gehört dazu. ${frage.titel} um ${um} fällt heute aus.`;
  if (gemeint === "kuerzer") return `Dann bleibt ${frage.titel} um ${um}, aber kurz: die zwei oder drei wichtigsten Übungen, je zwei Sätze, und hör auf, bevor es zäh wird. ${essen}`;
  return `Dann bleibt ${frage.titel} um ${um} stehen. ${essen}`;
}
