/* Coaching, Anzeige 1: "Dir fehlt kein Wissen." Alle Aussagen stehen so auf der Website. */
const N = (wer, was, zeit, f, z) => [wer, was, zeit, f, z];
format({ ...COACH,
  einstieg: ["Dir fehlt kein Wissen.", "~Dir fehlt Struktur."], einstiegPx: 104,
  sperre: { tag: "Montag, 5. Januar", von: 7 * 60 + 30, bis: 20 * 60 + 40, meldungen: [N("Kalender", "Meeting vorgezogen auf 08:00", "07:30", "#d8475c", "K"), N("Arbeit", "Hast du kurz Zeit?", "09:12", "#4a5ba8", "A"), N("Kalender", "Termin verschoben", "11:05", "#d8475c", "K"), N("Familie", "Kannst du heute einkaufen?", "13:20", "#2f8a57", "F"), N("Arbeit", "Wir bräuchten das bis morgen", "16:48", "#4a5ba8", "A"), N("Studio", "Wir haben dich lange nicht gesehen", "18:00", "#12181d", "S"), N("Lieferdienst", "Wieder das Übliche?", "19:30", "#c07a1e", "L"), N("Notiz", "Ab Montag wirklich", "20:40", "#b99035", "N")] },
  schlaege: [[["Volle", "Woche."], "8 Dinge kommen dazwischen"], [["Kein", "Training."], "Ab Montag dann"], [["Kennst", "~du?"], "Genau dafür gibt es das"]],
  eingabe: "Fitter werden, ohne mein ganzes Leben umzukrempeln", knopf: "Erstgespräch buchen",
  kacheln: { titel: "Was du bekommst", px: 64, liste: [["Call", "jede Woche, live", "Nur 1:1", "#1a8fb2"], ["Ernährung", "ohne Verbotsliste", "Dein System", "#35b57f"], ["Rückhalt", "zwischen den Calls", "Erreichbar", "#c98a3c"], ["Standard", "für volle Wochen", "Geht immer", "#7d86e0"]] },
  gross: { wert: "0 €", unter: "kostet dein Erstgespräch" },
  aussage: ["Stress kommt.", "~Dein Minimum bleibt."], aussagePx: 100,
  balken: [{ name: "Ohne Mindeststandard", dunkel: true, monate: [92, 84, 70, 12, 5, 60, 48, 9, 5, 5, 34, 5] }, { name: "Mit Mindeststandard", monate: [66, 72, 80, 46, 48, 84, 88, 50, 78, 92, 96, 62] }], fein: "Dranbleiben über zwölf Monate, schematisch",
  foto: "aaron-hero", fotoOrt: "50% 12%", schluss: ["Lösungen", "~statt Ausreden."], schlussPx: 128, cta: "Kostenloses Erstgespräch",
});
