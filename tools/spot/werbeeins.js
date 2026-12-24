/* daevo, Anzeige 1: "Du redest. daevo plant." Die Zahlen kommen aus der Demo der App. */
const D_ = `<svg viewBox="-4 -92 74 104" width="27" height="36">${(window.WORTMARKE || "").match(/<g[\s\S]*?<\/g>/)?.[0] ?? ""}</svg>`, DU = "#0e1a22";
format({
  verlauf: "#1b6f96,#2f9cc6 45%,#5fc4e6", grund: "radial-gradient(90% 60% at 50% 38%,#fbfdfe,#e9f0f4)", wasch: ["#a9e3fa", "#c9b6f5", "#a7efd0"], glut: "rgba(52,140,180,.55)", punkt2: "#1e7fa8", schirm: "linear-gradient(180deg,#0f2433,#1e6486 55%,#8fd0ea)",
  einstieg: ["Du redest.", "~daevo plant."], einstiegPx: 150,
  sperre: { tag: "Dienstag, 5. Januar", von: 420, bis: 21 * 60 + 15, meldungen: [["Guten Morgen", "Wie hast du geschlafen? Vier Fragen.", "07:00"], ["Dein Tag", "Zuerst: Trainingsplan schreiben", "07:15"], ["Wo hast du Muskelkater?", "Tipp die Muskeln an.", "09:30"], ["Training um 17:30", "Krafttraining, 75 Minuten", "16:30"], ["Noch 41 g Protein", "Tipp: Skyr mit Beeren", "19:00"], ["Dein Abend", "Um 21:45 Handy weg", "21:15"]].map((m) => [...m, DU, D_]) },
  schlaege: [[["Essen", "erfasst."], "481 kcal, 43 g Protein"], [["Training", "geplant."], "Heute um 17:30"], [["Jeden", "~Tag."], "Montag bis Sonntag"]],
  eingabe: "Zwei Eier, zwei Scheiben Vollkornbrot und 200 g Skyr", knopf: "Eintragen",
  kacheln: { titel: "daevo übernimmt", liste: [["Essen", "gerechnet", "481 kcal", "#f093b2"], ["Training", "eingeplant", "17:30", "#35d07f"], ["Schlaf", "ins Bett um", "22:45", "#7d86e0"], ["Rezepte", "zur Auswahl", "77", "#cf9c5a"]] },
  gross: { wert: "1 App", unter: "statt fünf", px: 330 },
  aussage: ["Du siehst sofort,", "~was noch fehlt."],
  balken: [{ name: "Protein", bis: 75, text: (k, z) => `${z(126 * k)} von 167 g` }, { name: "Wasser", bis: 65, dunkel: true, text: (k, z) => `${z(1.9 * k, "komma")} von 2,9 l` }],
  schluss: ["Dein Coach", "~in der Tasche."], logo: "daevo", claim: "Evolve your daily life", cta: "Jetzt ausprobieren", ctaFarbe: "linear-gradient(100deg,#66c2e4,#96d8f0 55%,#d4f1fb)", adresse: "daevo.de",
});
