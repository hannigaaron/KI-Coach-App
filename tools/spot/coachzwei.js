/* Coaching, Anzeige 2: "Schon wieder von vorn?" Die Nachrichten sind Beispiele für die Betreuung. */
format({ ...COACH,
  einstieg: ["Schon wieder", "~von vorn?"], einstiegPx: 150,
  sperre: { tag: "Donnerstag, 8. Januar", von: 7 * 60 + 5, bis: 20 * 60 + 15, meldungen: [["Wie war deine Woche?", "07:05"], ["Unser Call: heute um 18 Uhr", "09:00"], ["Kundenessen? Schick mir die Karte.", "11:40"], ["Nimm den Fisch und trink Wasser dazu.", "11:52"], ["Voller Tag? Dann zählt dein Minimum.", "15:10"], ["Zehn Minuten reichen heute.", "15:11"], ["Stark. Kette hält.", "20:15"]].map(([t, z]) => ["Aaron, dein Coach", t, z, "#fff", PC]) },
  schlaege: [[["Ein", "Coach."], "1:1, nur für dich"], [["Ein", "Plan."], "Für deine echte Woche"], [["Jede", "~Woche."], "Fester Live-Call"]],
  eingabe: "Bin heute mit Kunden essen. Was bestelle ich?", knopf: "Aaron fragen",
  kacheln: { titel: "Dein Weg", px: 170, liste: [["Klarheit", "Phase", "1", "#1a8fb2"], ["Basis", "Phase", "2", "#35b57f"], ["Aufbau", "Phase", "3", "#c98a3c"], ["Selbstläufer", "Phase", "4", "#7d86e0"]] },
  gross: { wert: "5,0", unter: "von 5 auf Google" },
  aussage: ["Das Ziel: Du brauchst", "~mich nicht mehr."], aussagePx: 96,
  balken: [{ name: "Deine Routinen", von: 6, bis: 100, text: (k) => ["Klarheit", "Basis", "Aufbau", "Selbstläufer"][Math.min(3, Math.floor(k * 4))] }, { name: "Meine Hilfe", dunkel: true, von: 100, bis: 8, text: (k) => k > .8 ? "kaum noch nötig" : "jede Woche" }],
  foto: "aaron-portrait", fotoOrt: "50% 40%", schluss: ["Lass uns", "~was verändern."], schlussPx: 128, cta: "Kostenloses Erstgespräch",
});
