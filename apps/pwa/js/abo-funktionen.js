/**
 * Was zu welchem Abo gehört, an einer Stelle.
 *
 * Eine Entscheidung des Betreibers, keine Technik: wer eine Funktion
 * verschiebt, ändert hier eine Zeile, und Sperre, Abo Fenster und Test folgen.
 * `plus` und `pro` sind `true`, `false` oder ein Text für die Grenze
 * ("5", "unbegrenzt"). Die Testphase zählt wie Pro, damit man sieht, wofür
 * man zahlt. Ohne Abo (`frei`) ist die App gesperrt, siehe `sperreFuer`.
 * Ohne eigenen Server gibt es keine Stufen, dann ist alles offen.
 *
 * Die Nachrichten an die KI (voll 250 im Monat) zählt der Worker.
 */
export const ABO_FUNKTIONEN = [
  { id: "coach", name: "Coach im Gespräch", plus: "250 Nachrichten im Monat", pro: "700 Nachrichten im Monat" },
  { id: "fotos", name: "Fotos von Teller, Etikett und Kühlschrank", plus: true, pro: true },
  { id: "rezepte", name: "Rezepte aus deinem Vorrat mit allen Makros", plus: true, pro: true },
  { id: "eigene_rezepte", name: "Eigene Rezepte speichern", plus: "bis 5", pro: "ohne Grenze", werbung: "Eigene Rezepte ohne Grenze" },
  { id: "training", name: "Trainingspläne, Trainingsmodus und Uhr", plus: true, pro: true },
  { id: "training_anpassen", name: "Trainingsplan passt sich nach acht Wochen an", plus: false, pro: true, werbung: "Dein Trainingsplan tauscht nach acht Wochen festgefahrene Übungen aus" },
  { id: "essensplan_woche", name: "Essensplan für die Woche", plus: false, pro: true, werbung: "Essensplan für die Woche, auf deine Kalorien und Makros gerechnet" },
  { id: "essensplan_monat", name: "Monatsplan nach Woche A und B", plus: false, pro: true, werbung: "Monatsplan nach Woche A und B, mit Einkaufsliste" },
  { id: "plan_einstellen", name: "Plan einstellen: Fragebogen, Kochzeit, Mahlzeiten", plus: false, pro: true, werbung: "Plan einstellen: Allergien, Abneigungen, Kochzeit, Mahlzeiten" },
  { id: "haushalt", name: "Für Familie kochen: Mengen und Einkaufsliste für alle", plus: false, pro: true, werbung: "Für die Familie kochen, mit Portionsgrößen für Kinder" },
  { id: "plan_bearbeiten", name: "Plan bearbeiten: Gerichte tauschen, Portion ändern", plus: false, pro: true, werbung: "Gerichte tauschen und Portionen ändern, wie du willst" },
  { id: "stress_tage", name: "Stressige Tage mit schnellen Gerichten", plus: false, pro: true, werbung: "Stressige Tage: Gerichte bis 15 Minuten" },
  { id: "links_lesen", name: "Links im Chat lesen", plus: false, pro: true, werbung: "Links im Chat lesen: Artikel, Studien und PDFs, aus denen daevo antwortet" },
  { id: "plan_druck", name: "Plan als PDF drucken", plus: false, pro: true, werbung: "Plan als PDF für den Kühlschrank" },
];

/** Funktionen mit Werbetext für Pro: was nur Pro hat und was bei Pro mehr ist. Daraus entstehen die Haken im Abo Fenster. */
export function nurPro() {
  return ABO_FUNKTIONEN.filter((f) => f.pro && f.werbung);
}

/**
 * Ob eine Funktion für den Nutzer offen ist. Ohne eigenen Server immer, in der
 * Testphase wie Pro. Eine unbekannte Kennung ist zu: lieber eine Sperre zu viel
 * als eine Funktion, die jemand ohne Abo benutzt.
 */
export function funktionFrei(id, settings, konfig) {
  const f = ABO_FUNKTIONEN.find((x) => x.id === id);
  if (!f) return false;
  if (!konfig?.chatUrl) return true;
  const stufe = settings?.kontoStufe || "test";
  // "voll" ist die eine Stufe, die verkauft wird. "pro" gibt es nur noch für Konten, die der
  // Betreiber von Hand setzt, und es gilt wie "voll".
  if (stufe === "voll" || stufe === "pro" || stufe === "test") return Boolean(f.pro);
  if (stufe === "plus") return Boolean(f.plus);
  return false;
}
