/**
 * Eine Aktivität von Hand eintragen: Art oder Name, Dauer, dazu freiwillig
 * verbrannte Kalorien, Schritte, Distanz und eine Notiz.
 *
 * Kein `document`, kein `window`: das Modul läuft auch in den Tests.
 *
 * Die Kalorien schlägt `verbrauchSchaetzen` aus dem Kern vor, der Nutzer darf
 * sie überschreiben, etwa mit dem Wert seiner Uhr. Eine geschätzte Zahl trägt
 * `kcalGeschaetzt` und steht im Tag mit "ca.", damit sie nicht wie eine
 * gemessene aussieht.
 */
import { AKTIVITAETSWERTE, aktivitaetFinden, foldUmlauts } from "@daevo/core";

export const ARTEN = [
  { id: "strength", label: "Kraft" },
  { id: "cardio", label: "Ausdauer" },
  { id: "team_sport", label: "Mannschaftssport" },
  { id: "mobility", label: "Mobilität" },
];

/** Die Art zu einem getippten Namen, oder null, wenn der Name nicht bekannt ist. */
export function artZuName(name) {
  return aktivitaetFinden(name)?.art ?? null;
}

/** Namen für die Auswahl, nach Anfang des Getippten. */
export function aktivitaetVorschlaege(begriff, anzahl = 6) {
  const k = foldUmlauts(String(begriff ?? "").toLowerCase().trim());
  return AKTIVITAETSWERTE.map((w) => w.name).filter((n) => foldUmlauts(n.toLowerCase()).startsWith(k)).slice(0, anzahl);
}

/** Der Satz unter den Kalorien: woher die Zahl kommt. Leer ohne Schätzung. */
export function schaetzungText(s, { minuten, gewichtKg }) {
  if (!s) return "";
  const kg = String(Math.round(gewichtKg * 10) / 10).replace(".", ",");
  const woher = s.ausTempo ? "Tempo" : "Intensität";
  return s.name
    ? `Geschätzt für ${s.name} aus ${minuten} min, ${kg} kg und ${woher}. Mit Uhr trägst du deren Wert ein.`
    : "Diese Aktivität kenne ich nicht, das ist nur ein grober Wert für die Art.";
}

const zahl = (v) => {
  const t = String(v ?? "").trim().replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
};

/**
 * Prüft die Eingabe und baut den Eintrag. Gibt `{ fehler }` oder `{ training }`.
 * Grenzen verhindern Tippfehler, nicht Leistung: 24 Stunden, 5000 kcal,
 * 100000 Schritte, 500 km.
 */
export function aktivitaetBauen(eingabe, { id, jetzt = "12:00" } = {}) {
  const name = String(eingabe?.name ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
  const art = ARTEN.some((a) => a.id === eingabe?.art) ? eingabe.art : (artZuName(name) ?? null);
  if (!art) return { fehler: "Wähle eine Art oder tipp einen Namen wie Volleyball oder Laufen." };
  const minuten = zahl(eingabe?.minuten);
  if (minuten === null || Number.isNaN(minuten) || minuten <= 0) return { fehler: "Die Dauer in Minuten fehlt." };
  if (minuten > 1440) return { fehler: "Mehr als 24 Stunden geht nicht an einem Tag." };
  const grenzen = [
    ["kcal", "Die verbrannten Kalorien", 5000],
    ["schritte", "Die Schritte", 100000],
    ["km", "Die Distanz", 500],
  ];
  const werte = {};
  for (const [feld, wort, max] of grenzen) {
    const w = zahl(eingabe?.[feld]);
    if (w === null) continue;
    if (Number.isNaN(w) || w < 0) return { fehler: `${wort} sind keine gültige Zahl.` };
    if (w > max) return { fehler: `${wort} liegen über ${max.toLocaleString("de-DE")}. Prüf die Zahl.` };
    werte[feld] = w;
  }
  const at = /^\d{2}:\d{2}$/.test(eingabe?.at ?? "") ? eingabe.at : jetzt;
  const notiz = String(eingabe?.notiz ?? "").trim().slice(0, 300);
  return {
    training: {
      id,
      type: art,
      minutes: Math.round(minuten),
      at,
      ...(name ? { name } : {}),
      ...(notiz ? { note: notiz } : {}),
      ...(werte.kcal ? { kcal: Math.round(werte.kcal), ...(eingabe.kcalGeschaetzt ? { kcalGeschaetzt: true } : {}) } : {}),
      ...(werte.schritte ? { steps: Math.round(werte.schritte) } : {}),
      ...(werte.km ? { distanceKm: Math.round(werte.km * 100) / 100 } : {}),
      source: "hand",
    },
  };
}
