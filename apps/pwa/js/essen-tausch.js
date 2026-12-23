/**
 * "Statt Reis nimm 300g Kartoffeln" im Feld "Was isst du stattdessen?" ist
 * keine Mahlzeit, sondern eine Änderung am Vorschlag. Vorher wurde der ganze
 * Satz als Essen gelesen, übrig blieben 300 g Kartoffeln mit 231 kcal als
 * Mittagessen, und Hähnchen und Brokkoli waren weg.
 *
 * Ohne `document` und `window`, damit es ohne Browser testbar ist.
 */

/** Zerlegt "Statt A nimm B" in { alt, neu }, oder null, wenn der Satz anders gemeint ist. */
export function austauschAus(text) {
  const t = String(text || "").trim().replace(/[.!]+$/, "");
  const m = /^(?:statt|anstatt|anstelle von|ersetze|ersetz|tausch(?:e)?)\s+(.+?)\s+(?:nimm|nehme|nehm|mach|iss|esse|nehmen|nimmst|durch|mit|gegen|lieber)\s+(?:lieber\s+)?(.+)$/i.exec(t);
  if (!m) return null;
  const alt = m[1].trim();
  const neu = m[2].trim();
  return alt && neu ? { alt, neu } : null;
}

const norm = (s) => String(s || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");

/**
 * Setzt `neu` an die Stelle der Zutat, die `alt` nennt. Gibt die neue Liste
 * zurück, oder null, wenn der Vorschlag nichts mit `alt` enthält: dann ist
 * die Frage besser als ein Raten.
 */
export function zutatTauschen(zutaten, alt, neu) {
  const a = norm(alt);
  const liste = Array.isArray(zutaten) ? zutaten : [];
  const i = liste.findIndex((z) => norm(z).includes(a));
  if (i < 0) return null;
  return liste.map((z, k) => (k === i ? neu : z));
}
