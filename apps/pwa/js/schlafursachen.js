/**
 * Die Daten für die Suche nach Schlafursachen und der Text daraus. Der Kern
 * (`schlafUrsachen` in `supplements.ts`) rechnet, dieses Modul holt die Nächte
 * aus dem Speicher und schreibt den Satz für den Chat.
 *
 * Kein `document`, kein `window`: das Modul läuft in den Tests.
 */
import { ohneKleineZusaetze, schlafUrsachen, schlechteNacht, vorschlagZeit } from "@daevo/core";

const tagMinus = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
const nachSechs = (min) => { const m = min - 18 * 60; return m < 0 ? m + 1440 : m; };
const hhmmMin = (t) => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t ?? "")); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };

/**
 * Die letzten `tage` Nächte als Eingabe für den Kern. Eine Nacht gehört zum
 * Morgen, an dem sie endet. Gegessen und trainiert wurde am Abend davor.
 * Stress fehlt mit Absicht: daevo kennt ihn nur aus dem Wochenbogen, nicht je
 * Tag, und ein geratener Wert würde als Befund stehen.
 */
export function naechteAusSpeicher(store, heute, { tage = 30 } = {}) {
  const roh = [];
  for (let i = tage - 1; i >= 0; i--) {
    const tag = tagMinus(heute, i);
    const g = store.getDay(tag).gesundheit;
    const min = Number(g?.nacht ? ((g.nacht.tiefMin || 0) + (g.nacht.remMin || 0) + (g.nacht.kernMin || 0)) : g?.schlafMinuten) || 0;
    if (!(min > 0)) continue;
    roh.push({ tag, min, beginn: g?.nacht?.beginn ?? null });
  }
  if (!roh.length) return [];
  // Maßstab sind die bis zu zehn Nächte davor, mindestens sieben. Für die
  // letzten zwei Nächte sind es die zehn vor ihnen: sonst höbe die erste
  // schlechte Nacht den Maßstab der zweiten an und drückte ihn nach unten.
  const massstab = (i) => {
    const bis = i >= roh.length - 2 ? roh.length - 2 : i;
    const fenster = roh.slice(Math.max(0, bis - 10), bis);
    return fenster.length >= 7 ? fenster.reduce((sum, x) => sum + x.min, 0) / fenster.length : null;
  };
  return roh.map((x, i) => {
    const schnitt = massstab(i);
    const abend = store.getDay(tagMinus(x.tag, 1));
    const essen = ohneKleineZusaetze(abend.meals).filter((m) => (m.entries || []).length && m.source !== "health")
      .map((m) => hhmmMin(m.at)).filter((m) => m !== null);
    const training = (abend.trainings || []).map((t) => (hhmmMin(t.at) ?? -1) + (Number(t.minutes) || 0)).filter((m) => m >= 18 * 60);
    const bekannt = essen.length > 0 || (abend.trainings || []).length > 0;
    return {
      tag: x.tag,
      schlecht: schnitt === null ? false : schlechteNacht(x.min, schnitt),
      einschlafMin: x.beginn ? nachSechs(new Date(x.beginn).getHours() * 60 + new Date(x.beginn).getMinutes()) : null,
      letztesEssenMin: essen.length ? Math.max(0, nachSechs(Math.max(...essen)) >= 1000 ? 0 : nachSechs(Math.max(...essen))) : null,
      trainingEndeMin: training.length ? Math.max(...training) - 18 * 60 : bekannt ? 0 : null,
      stress: null,
    };
  });
}

const kurz = (u) => `${u.schlecht.n} von ${u.schlecht.von} schlechten Nächten, sonst ${u.sonst.n} von ${u.sonst.von}`;

/** Der Chat Text zum Befund. Nur das, was die Daten hergeben, und was daevo nicht sieht, als Frage. */
export function ursachenText(r, schlafenszeit = "23:00") {
  const teile = [`Ich habe deinen Schlaf analysiert. Er war die letzten ${r.folge} Nächte schlechter als dein Schnitt der zehn Nächte davor.`];
  if (r.ursachen.length) {
    teile.push(`Ich glaube, es liegt daran:\n${r.ursachen.map((u) => `- ${u.text} (${kurz(u)})`).join("\n")}`);
    if (r.routine.length) teile.push(`Probier mal:\n${r.routine.map((t) => `- ${t}`).join("\n")}`);
  } else {
    teile.push("In deinen Daten finde ich keinen klaren Grund. Meist liegt es an etwas, das ich nicht sehe:");
    teile.push(r.fragen.map((t) => `- ${t}`).join("\n"));
  }
  // Ohne Vorschläge (die Ansicht zeigt sie darunter einzeln) steht hier nichts.
  if (r.vorschlaege.length) {
    const v = r.vorschlaege.slice(0, 2).map((s) => `- ${s.name} ${s.dosis} um ${vorschlagZeit(s, schlafenszeit)}, ${s.wann}. ${s.belege}`);
    teile.push(`Wenn du etwas nehmen willst, als Orientierung und nicht als Muss:\n${v.join("\n")}\nUnter Supplements kannst du eins mit einem Tipp übernehmen. Bei Medikamenten oder einer Erkrankung klär es vorher ab.`);
    teile.push(`Quellen: ${r.vorschlaege.slice(0, 2).map((s) => s.quelle).join("; ")}`);
  }
  return teile.join("\n\n");
}

/** Gibt es heute etwas zu sagen? Der Text oder null, und nie zweimal für dieselbe letzte Nacht. */
export function schlafHinweis(store, heute, { schlafenszeit = "23:00", erzwingen = false } = {}) {
  const n = naechteAusSpeicher(store, heute);
  const r = schlafUrsachen(n);
  if (!r) return null;
  const letzte = n[n.length - 1]?.tag ?? "";
  // Die letzte Nacht muss die von heute oder gestern sein, sonst ist der
  // Hinweis über Tage alt und sagt nichts über jetzt.
  if (!erzwingen && letzte < tagMinus(heute, 1)) return null;
  // Höchstens einmal in sieben Tagen von selbst. In einer schlechten Woche kam
  // sonst jeden Morgen derselbe Satz über zwei schlechte Nächte.
  const zuletzt = store.getSettings().schlafHinweisNacht;
  if (!erzwingen && zuletzt && zuletzt > tagMinus(letzte, 7)) return null;
  return { text: ursachenText(r, schlafenszeit), nacht: letzte, ergebnis: r };
}
