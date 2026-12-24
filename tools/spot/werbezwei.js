/* daevo, Anzeige 2: "Keine Zeit?" Der volle Tag ist ein Beispiel. */
const K = (t) => ["Kalender", t[1], t[0], "#fff", `<span style="color:#d8475c;font-size:19px">6</span>`];
format({
  verlauf: "#1b6f96,#2f9cc6 45%,#5fc4e6", grund: "radial-gradient(90% 60% at 50% 38%,#fbfdfe,#e9f0f4)", wasch: ["#a7efd0", "#a9e3fa", "#f7c4d6"], glut: "rgba(40,150,120,.5)", punkt2: "#1e7fa8", schirm: "linear-gradient(180deg,#101b2c,#23406b 55%,#d58a6a)",
  einstieg: ["Keine Zeit", "~für Training?"], einstiegPx: 146,
  sperre: { tag: "Dienstag, 6. Januar", von: 8 * 60, bis: 17 * 60 + 5, meldungen: [["08:30", "Projektarbeit im Büro"], ["10:00", "Teammeeting"], ["11:15", "Kundencall"], ["12:30", "Call mit dem Team"], ["13:00", "Meeting verschoben auf 14:00"], ["14:00", "Meeting"], ["15:00", "Beratung Neukunde"], ["16:10", "Paket abholen"], ["16:45", "Einkaufen nicht vergessen"]].map(K) },
  schlaege: [[["Voller", "Tag."], "9 Termine"], [["Wieder", "nichts."], "Kennst du?"], [["Es gibt", "~eine Lücke."], "17:30 bis 18:45"]],
  eingabe: "Wann passt heute ein Training rein?", knopf: "In den Kalender",
  kacheln: { titel: "Dein Tag, sortiert", px: 92, liste: [["Schlaf", "bis zum Wecker", "7 h 45", "#7d86e0"], ["Arbeit", "bleibt, wo sie ist", "8 h", "#3f8db5"], ["Training", "fest eingeplant", "1 h 15", "#35d07f"], ["Für dich", "am Abend", "1 h 30", "#c79cf0"]] },
  gross: { wert: "75", unter: "Minuten nur für dich", px: 520 },
  aussage: ["Dein Tag.", "~Mit dir drin."], aussagePx: 122,
  balken: [{ name: "Vorher", wert: "ohne Training", teile: [["#7d86e0", 0, 6.5], ["#3f8db5", 8.5, 17], ["#7d86e0", 22.75, 24]] }, { name: "Mit daevo", wert: "alles drin", teile: [["#7d86e0", 0, 6.5], ["#3f8db5", 8.5, 17], ["#35d07f", 17.5, 18.75], ["#f093b2", 19.2, 20], ["#c79cf0", 20.4, 21.9], ["#7d86e0", 22.75, 24]] }], fein: "Beispiel für einen Arbeitstag",
  schluss: ["Plan dich", "~zuerst ein."], schlussPx: 140, logo: "daevo", claim: "Evolve your daily life", cta: "Lücke finden", ctaFarbe: "linear-gradient(100deg,#66c2e4,#96d8f0 55%,#d4f1fb)", adresse: "daevo.de",
});
