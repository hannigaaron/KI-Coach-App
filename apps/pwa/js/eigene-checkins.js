/**
 * Eigene Wochen Check-ins im Speicher, `settings.eigeneBoegen`. Regeln und
 * Einlesen stehen im Kern, `checkin-eigen.ts`, das Blatt in `checkin-editor.js`.
 *
 * Kein `document`, kein `window`: läuft auch in den Tests.
 */
import { CHECKIN_BOEGEN, EIGENE_MAX, bogenFuer, eigenerBogenBereinigen, eigeneBoegenBereinigen } from "@daevo/core";

export const eigeneBoegen = (store) => eigeneBoegenBereinigen(store.getSettings().eigeneBoegen);
export const istEigener = (id) => String(id ?? "").startsWith("eigen-");
export const alleBoegen = (store) => [...CHECKIN_BOEGEN, ...eigeneBoegen(store)];
export const bogenNach = (store, id) => (istEigener(id) ? eigeneBoegen(store).find((b) => b.id === id) ?? null : bogenFuer(id));

/** Speichert neu oder ersetzt. Gibt den Bogen zurück, oder null, wenn keine Frage darin steht oder die Liste voll ist. */
export function eigenenBogenSpeichern(store, roh) {
  const b = eigenerBogenBereinigen(roh);
  if (!b) return null;
  const liste = eigeneBoegen(store);
  const da = liste.some((x) => x.id === b.id);
  if (!da && liste.length >= EIGENE_MAX) return null;
  store.setSettings({ ...store.getSettings(), eigeneBoegen: da ? liste.map((x) => (x.id === b.id ? b : x)) : [...liste, b] });
  return b;
}

/** Löscht den Bogen. Ausgefüllte bleiben im Tagebuch, sie tragen ihre Fragen selbst. */
export function eigenenBogenLoeschen(store, id) {
  store.setSettings({ ...store.getSettings(), eigeneBoegen: eigeneBoegen(store).filter((b) => b.id !== id) });
}

const erledigt = (store, id, tag) => (store.getCheckinBoegen?.() || []).some((b) => b.bogen === id && b.tag === tag);
const wochentag = (tag) => new Date(`${tag}T12:00:00`).getDay();

/** Eigene Check-ins mit Erinnerung, die an diesem Tag noch offen sind. */
export const eigeneAmTag = (store, tag) => eigeneBoegen(store).filter((b) => b.erinnern && b.wochentag === wochentag(tag) && !erledigt(store, b.id, tag));

/**
 * Welcher Bogen beim Öffnen dasteht: der von heute, der zuletzt fällig war und
 * noch offen ist. Eine Mitteilung trägt nur ihre Art, und mit zwei Bögen am
 * selben Sonntag öffnete sie sonst immer den ersten.
 */
export function faelligerBogen(store, tag, uhrzeit) {
  const offen = alleBoegen(store).filter((b) => b.wochentag === wochentag(tag) && !erledigt(store, b.id, tag))
    .sort((a, b) => a.uhrzeit.localeCompare(b.uhrzeit));
  return offen.filter((b) => b.uhrzeit <= uhrzeit).at(-1) ?? offen[0] ?? CHECKIN_BOEGEN.find((b) => b.wochentag === wochentag(tag)) ?? CHECKIN_BOEGEN[0];
}

/** Der Eintrag fürs Tagebuch. Ein eigener Bogen nimmt Titel und Fragen mit. */
export function bogenEintrag(bogen, tag, werte) {
  return { bogen: bogen.id, tag, werte: { ...werte }, ...(istEigener(bogen.id) ? { titel: bogen.titel, fragen: bogen.fragen } : {}) };
}
