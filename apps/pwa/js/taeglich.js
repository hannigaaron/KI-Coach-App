/**
 * Trägt hinterlegtes Essen selbst in den Tag ein, siehe
 * packages/core/src/taeglich.ts.
 *
 * Eine Web App läuft nur, solange sie offen ist. Eingetragen wird deshalb beim
 * Öffnen, beim Zurückkommen und jede Minute, was bis dahin fällig war. Ein
 * vergangener Tag wird nur nachgeholt, wenn an ihm schon etwas steht: an einem
 * ganz leeren Tag weiss niemand, ob der Nutzer im Urlaub war.
 *
 * Kein `document`, kein `window`: läuft auch in den Tests.
 */
import { TAEGLICH_NACHHOLEN_TAGE, taeglichBereinigen, taeglichFaellig, taeglichOffen } from "@daevo/core";
import { newId, nowTime, store, todayIso } from "./storage.js";

export const taeglichListe = () => taeglichBereinigen(store.getSettings().taeglich);

export function taeglichSchreiben(liste) {
  store.setSettings({ ...store.getSettings(), taeglich: taeglichBereinigen(liste) });
}

/** Legt einen Eintrag an und trägt ihn für heute gleich ein, wenn die Uhrzeit vorbei ist. */
export function taeglichAnlegen({ entries, uhrzeit, art, wochentage = [] }) {
  // Ein Löffel Öl um 21:30 ist kein Abendessen. Sonst gälte es als gegessen,
  // und daevo schlüge für den Abend nichts mehr vor.
  if (!art && entries.reduce((s, e) => s + (Number(e.kcal) || 0), 0) < 150) art = "snack";
  const neu = {
    id: newId(), uhrzeit: uhrzeit || nowTime(), ...(art ? { art } : {}), wochentage, aktiv: true, seit: todayIso(),
    entries: entries.map(({ name, quantity, kcal, proteinG, fatG, carbsG }) => ({ name, quantity, kcal, proteinG, fatG, carbsG })),
  };
  const vorher = taeglichListe();
  taeglichSchreiben([...vorher, neu]);
  const drin = taeglichListe().find((e) => e.id === neu.id) ?? null;
  if (drin) taeglichEintragen();
  return drin;
}

/** Gibt zurück, wie viele Mahlzeiten dazukamen. */
export function taeglichEintragen(jetzt = new Date()) {
  const liste = taeglichListe();
  if (!liste.length) return 0;
  let neu = 0;
  for (let i = 0; i <= TAEGLICH_NACHHOLEN_TAGE; i++) {
    const d = new Date(jetzt.getTime());
    d.setDate(d.getDate() - i);
    const tag = todayIso(d);
    const daten = store.getDay(tag);
    if (i > 0 && !daten.meals.length) continue;
    const faellig = taeglichFaellig(liste, { tag, jetzt: i ? null : nowTime(jetzt), erledigt: daten.taeglichErledigt || [] });
    if (!faellig.length) continue;
    for (const e of faellig) {
      const entries = taeglichOffen(e, daten.meals);
      if (!entries.length) continue;
      daten.meals.push({ id: newId(), text: "", at: e.uhrzeit, source: "taeglich", taeglich: e.id, entries: entries.map((p) => ({ ...p })), feeling: null, ...(e.art ? { art: e.art } : {}) });
      neu++;
    }
    daten.meals.sort((a, b) => String(a.at).localeCompare(String(b.at)));
    daten.taeglichErledigt = [...(daten.taeglichErledigt || []), ...faellig.map((e) => e.id)];
    store.setDay(tag, daten);
  }
  return neu;
}
