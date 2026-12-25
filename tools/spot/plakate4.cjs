/*
 * Die Plakate mit echten 3D Geräten. Eine Liste für beide: `geraet.py` rechnet
 * daraus die Geräte, `bilder4.html` setzt Hintergrund, Partikel und Text.
 *
 * Bildmaß 1080 x 1350, bei Kameraabstand 48 sind 53 Punkte ein Zentimeter.
 * Geräte: [Aufnahme, x, y, z, neigen, drehen, rollen, größe, abstand oben im Bild]
 *
 * Nichts mit kostenlosen Tagen und keine Werte, die nicht auf dem Bildschirm
 * stehen: siehe docs/CLAUDE-DETAILS.md, Der Werbefilm.
 */
const FAECHER = (a, b, c, y = -.95, g = .67) => [[a, -5.5, y - .35, -2, 0, 20, 5, g], [c, 5.5, y - .35, -2, 0, -20, -5, g], [b, 0, y, 1.5, 0, 0, 0, g * 1.04]];
const GROSS = (a, b, c) => [[a, -6.3, -4.9, -3, 0, 24, 6, 1], [c, 6.3, -4.9, -3, 0, -24, -6, 1], [b, 0, -4.1, 2, 0, 0, 0, 1]];
const RECHTS = (a) => [[a, 4.75, -2.5, 0, -3, -27, -7, 1.16]];
const PAAR = (a, b) => [[a, -4.1, -4.9, -2.5, 0, 20, 7, 1.04], [b, 3.7, -4.3, 1.5, 0, -17, -5, 1.04]];
const EINS = (a, dreh = -16) => [[a, 0, -4.9, 0, -3, dreh, dreh / 5, 1.2]];

const PLAKATE = [
  { name: "ganzer-tag", art: "mitte", ton: "tuerkis", h: ["Kennt dein Coach", "deinen *ganzen Tag?*"], u: "Training, Essen, Schlaf und Termine in einer App.",
    g: [["heute-30", -7.1, -1.35, -3.2, 0, 22, 6, .66], ["neu-rezepte", -3.35, -1.1, -.8, 0, 12, 3, .68], ["lang-schlafseite", 6.7, -1.3, -3.2, 0, -22, -6, .66], ["neu-ring", 1.75, -.95, 1.6, 0, -4, 0, .7]], i: ["training", "essen", "schlaf", "kalender", "kopf", "balance"], cta: "Bald verfügbar" },
  { name: "life-coach", art: "links", ton: "hell", h: ["Dein digitaler", "*Life Coach.*"], u: "Ein System. Ein Coach.\nDein ganzes Leben.", g: RECHTS("neu-ring"), i: ["training", "essen", "kalender", "schlaf", "kopf", "balance"], cta: "Bald verfügbar" },
  { name: "sag-es-einfach", art: "gross", ton: "blau", h: ["Sag es einfach.", "*daevo trägt es ein.*"], u: "Kalorien und Protein stehen sofort da.", g: PAAR("antwort", "heute-30"), cta: "Jetzt folgen" },
  { name: "fuenf-apps", art: "mitte", ton: "hell", h: ["Fünf Apps?", "*Eine.*"], u: "Alles, was dein Tag braucht, an einem Ort.", g: FAECHER("woche-nach", "neu-ring", "neu-rezepte"), i: ["training", "essen", "schlaf", "kalender", "kopf", "balance"], cta: "Bald verfügbar" },
  { name: "schlaf-verstehen", art: "links", ton: "lila", h: ["Schlaf, den du", "*verstehst.*"], u: "Morgens weißt du,\nwie die Nacht war.", g: RECHTS("lang-schlafseite"), i: ["schlaf:Schlafindex", "phasen:Schlafphasen", "uhr:Bettzeit", "kalender:Nach deinem Kalender"], cta: "Jetzt folgen" },
  { name: "was-koch-ich", art: "gross", ton: "hell", h: ["Was koch ich", "*heute?*"], u: "77 Rezepte, passend zu dem, was noch offen ist.", g: PAAR("lang-rezepte", "neu-rezepte"), cta: "Jetzt folgen" },
  { name: "bereit-oder-pause", art: "gross", ton: "gruen", h: ["Trainieren", "oder *Pause?*"], u: "Rot ist erschöpft, grün ist wieder frisch.", g: PAAR("kater-0", "kater-3").map((x) => [...x, 780]), cta: "Jetzt folgen" },
  { name: "woche-voll", art: "links", ton: "hell", h: ["Volle Woche?", "*Passt trotzdem.*"], u: "daevo legt dein Training\nin freie Lücken.", g: RECHTS("woche-nach"), i: ["kalender:Liest deinen Kalender", "training:Findet freie Zeit", "uhr:Termine gehen vor"], cta: "Jetzt folgen" },
  { name: "guten-morgen", art: "gross", ton: "gold", h: ["Aufwachen.", "*Dein Tag steht.*"], u: "Fokus, Termine und Aufgaben in einer Minute.", g: GROSS("neu-morgen-2", "neu-morgen-1", "neu-morgen-3"), cta: "Jetzt folgen" },
  { name: "vollgas-oder-pause", art: "gross", ton: "blau", h: ["Vollgas", "oder *Pause?*"], u: "Schlaf, Energie und Belastung in einer Zahl.", g: EINS("bereitschaft", -16), cta: "Jetzt folgen" },
  { name: "165-uebungen", art: "mitte", ton: "hell", h: ["165 Übungen.", "*Dein Plan.*"], u: "Jede mit Bild und Anleitung.", g: FAECHER("kater-3", "uebungen", "bereitschaft"), i: ["training:12 Wochen Plan", "koerper:Muskelkarte", "blitz:Steigerung", "tausch:Übung tauschen", "uhr:Pausen", "haken:Protokoll"], cta: "Bald verfügbar" },
  { name: "zu-kurz", art: "gross", ton: "tuerkis", h: ["Was kommt bei dir", "*zu kurz?*"], u: "Karriere, Fitness, Familie, Wellbeing und Me Time.", g: EINS("balance", -14), cta: "Jetzt folgen" },
  { name: "drei-in-einem", art: "links", ton: "hell", h: ["Ein Satz.", "*Drei Einträge.*"], u: "„3 Eier, 60 Minuten trainiert\nund ich muss einkaufen.“", g: RECHTS("chat-gemischt"), i: ["essen:Essen steht drin", "training:Training steht drin", "haken:Aufgabe steht drin"], cta: "Jetzt folgen" },
  { name: "wann-ins-bett", art: "links", ton: "lila", h: ["Volleyball", "bis *halb elf.*"], u: "Und wann ins Bett?\ndaevo rechnet mit.", g: RECHTS("chat-schlaf"), i: ["kalender:Kennt deinen Abend", "uhr:Kennt deinen Wecker", "schlaf:Nennt dir die Bettzeit"], cta: "Jetzt folgen" },
  { name: "mit-quelle", art: "links", ton: "hell", h: ["Kreatin,", "*ja oder nein?*"], u: "Eine klare Antwort.\nMit Quelle.", g: RECHTS("chat-kreatin"), i: ["frage:Frag, was du willst", "buch:Mit Studie belegt", "haken:Kurz und klar"], cta: "Jetzt folgen" },
  { name: "feiertag", art: "links", ton: "gold", h: ["Heute ist", "*Feiertag.*"], u: "Ein Tipp,\nund der Rest wartet.", g: RECHTS("feiertag"), i: ["haken:Nur das Nötigste", "kalender:Rest auf freie Tage", "herz:Zeit für dich"], cta: "Jetzt folgen" },
  { name: "alles-drin", art: "wand", ton: "blau", h: ["Dein ganzer Tag.", "*Auf einen Blick.*"], u: "Training, Essen, Schlaf, Termine und Aufgaben.", kamera: { ort: [-17, -30, 40], ziel: [.5, -1.5, 0] },
    g: ["kater-3", "neu-morgen-1", "neu-rezepte", "bereitschaft", "uebungen", "heute-30", "neu-ring", "balance", "lang-schlafseite", "chat-kreatin", "woche-nach", "neu-abend-1"].map((n, k) => {
      const s = k % 4, z = k / 4 | 0, r = 16 * Math.PI / 180, x = (s - 1.5) * 8.1, y = (1 - z) * 15.9 + (s % 2 ? 3.4 : -3.4);
      return [n, x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r), 0, 0, 0, 16, 1];
    }), cta: "Bald verfügbar" },
  { name: "abends", art: "gross", ton: "lila", h: ["Gut schlafen beginnt", "*am Abend.*"], u: "Tag abschließen, morgen kennen, Handy weg.", g: GROSS("neu-abend-1", "neu-abend", "neu-abend-3"), cta: "Jetzt folgen" },
  { name: "kopf-voll", art: "gross", ton: "hell", h: ["Kopf voll?", "*Sag es daevo.*"], u: "Aus einem Satz werden Aufgaben mit Frist.", g: PAAR("chat-aufgaben", "tag"), cta: "Jetzt folgen" },
  { name: "evolve", art: "mitte", ton: "blau", h: ["Evolve your", "*daily life.*"], u: "Dein Coach für Training, Essen, Schlaf und Alltag.", g: FAECHER("antwort", "heute-30", "neu-morgen-1"), i: ["training", "essen", "schlaf", "kalender", "kopf", "balance"], cta: "Bald verfügbar" },
];
const TOENE = { tuerkis: [.2, .85, .85], blau: [.35, .75, 1], lila: [.55, .5, 1], gruen: [.25, .85, .55], gold: [1, .68, .36], hell: [1, 1, 1] };
if (typeof module !== "undefined") {
  const szenen = PLAKATE.map((p) => ({ name: p.name, hell: p.ton === "hell", ton: TOENE[p.ton], ...(p.art === "links" && p.ton === "hell" ? { boden: -11.75 } : {}),
    kamera: p.kamera ?? { ort: [0, 0, 48] }, geraete: p.g.map(([bild, x, y, z, nx, ny, nz, gross = 1, ab = 0]) => ({ bild, ort: [x, y, z], dreh: [nx, ny, nz], gross, ab })) }));
  if (require.main === module) console.log(JSON.stringify(szenen));
  module.exports = { PLAKATE, szenen };
}
