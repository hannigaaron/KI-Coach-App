/*
 * Was in den Filmen aus echten Bildern wann passiert, in Sekunden. Die Musik des
 * Launch Trailers laeuft ab 12 s in Zweierschritten, geschnitten wird auf diese Schlaege.
 * clip, von (Sekunde in der Szene), tempo, zoom, wucht (Stoss beim Schnitt).
 */
const KINO = {
  /* Der Tag, an dem daevo im App Store steht. Erst posten, wenn es stimmt. */
  launch: {
    dauer: 40, auf: .8,
    szenen: [
      { ab: 0, bis: 2.6, clip: "c-sofa", von: .2, tempo: .9, zoom: [1.02, 1.08] },
      { ab: 2.6, bis: 5.2, clip: "c-kueche", von: .6, tempo: .9, zoom: [1.02, 1.08] },
      { ab: 5.2, bis: 8, clip: "c-bahn", von: 0, tempo: .8, zoom: [1, 1.05] },
      { ab: 8, bis: 10.3, clip: "c-bahn", von: 2.5, tempo: .6, zoom: [1.3, 1.5], fy: .12 },
      { ab: 10.55, bis: 12, clip: "c-schuh", von: 0, tempo: .95, zoom: [1.05, 1.18], fy: .8 },
      { ab: 12, bis: 13, clip: "c-schuh", von: 2.6, tempo: 1.15, wucht: 1.6 },
      { ab: 13, bis: 14, clip: "c-lauf2", von: .3, wucht: 1 },
      { ab: 14, bis: 15, clip: "c-hantel", von: .3, wucht: 1.2, zoom: [1.05, 1.15], fy: .2 },
      { ab: 15, bis: 16, clip: "c-volley", von: .1, tempo: .9 },
      { ab: 16, bis: 17, clip: "c-pfanne", von: .95, wucht: 1.2 },
      { ab: 17, bis: 18, clip: "c-pfanne", von: 1.6 },
      { ab: 18, bis: 19, clip: "c-wach", von: .4, wucht: .8 },
      { ab: 19, bis: 20, clip: "c-wach", von: 1.8 },
      { ab: 20, bis: 21, clip: "c-park", von: .3, wucht: 1 },
      { ab: 21, bis: 22, clip: "c-park", von: 1.8 },
      { ab: 22, bis: 24, clip: "c-lauf2", von: 1.4, tempo: .8 },
      { ab: 24, bis: 24.5, clip: "c-lauf2", von: 2.6, wucht: .35 }, { ab: 24.5, bis: 25, clip: "c-volley", von: 1, wucht: .35 },
      { ab: 25, bis: 25.5, clip: "c-pfanne", von: 2.4, wucht: .35 }, { ab: 25.5, bis: 26, clip: "c-hantel", von: 1.2, wucht: .35 },
      { ab: 26, bis: 26.5, clip: "c-hantel", von: 1.75, wucht: .8 }, { ab: 26.5, bis: 27, clip: "c-park", von: 2.9, wucht: .35 },
      { ab: 27, bis: 27.5, clip: "c-volley", von: 3.2, wucht: .35 }, { ab: 27.5, bis: 28, clip: "c-hantel", von: 3.2, wucht: .35, zoom: [1.1, 1.3], fy: .2 },
      { ab: 28, bis: 31.2, clip: "c-gruppe", von: .4, wucht: 1.4, zoom: [1, 1.08] },
    ],
    worte: [
      { ab: 1, bis: 2.5, text: ["„Morgen.“"], art: "leise", y: .72 },
      { ab: 3.4, bis: 5.1, text: ["„Nächste Woche.“"], art: "leise", y: .72 },
      { ab: 6, bis: 7.8, text: ["„Wenn es", "ruhiger wird.“"], art: "leise", y: .72 },
      { ab: 8.1, bis: 10.25, text: ["Und wieder", "ist ein *Jahr* vorbei."], art: "leise", px: 92, y: .7 },
      { ab: 12, bis: 13.9, text: ["DIESMAL", "NICHT."], px: 220, y: .5, hart: true },
      { ab: 14, bis: 15, text: ["TRAINING."], px: 186, y: .74, hart: true }, { ab: 15, bis: 15.95, text: ["TRAINING."], px: 150, y: .165, hart: true },
      { ab: 16, bis: 17, text: ["ESSEN."], px: 250, y: .8, hart: true }, { ab: 17, bis: 17.95, text: ["ESSEN."], px: 150, y: .165, hart: true },
      { ab: 18, bis: 19, text: ["SCHLAF."], px: 226, y: .78, hart: true }, { ab: 19, bis: 19.95, text: ["SCHLAF."], px: 150, y: .165, hart: true },
      { ab: 20, bis: 21, text: ["DEIN TAG."], px: 188, y: .78, hart: true }, { ab: 21, bis: 21.95, text: ["DEIN TAG."], px: 150, y: .165, hart: true },
      { ab: 22, bis: 23.95, text: ["EINE APP,", "DIE _MITDENKT._"], px: 122, y: .165, hart: true },
      { ab: 24.1, bis: 25.95, text: ["Die einen reden", "noch darüber."], art: "leise", px: 104, y: .5 },
      { ab: 26, bis: 27.95, text: ["DIE ANDEREN", "HABEN SCHON", "ANGEFANGEN."], px: 136, y: .5, hart: true },
      { ab: 29.2, bis: 31.2, text: ["UND DU?"], px: 220, y: .145, frei: true },
    ],
    telefone: [
      { ab: 15, bis: 16, bild: "lang-uebungen", lang: 1900, von: 0, nach: 420, seite: 1, gross: 1.85, y: .69 },
      { ab: 17, bis: 18, bild: "lang-rezepte", lang: 1900, von: 60, nach: 130, seite: -1, gross: 1.85, y: .69 },
      { ab: 19, bis: 20, bild: "lang-schlafseite", lang: 1900, von: 40, nach: 90, seite: 1, gross: 1.85, y: .69 },
      { ab: 21, bis: 22, bild: "tag", seite: -1, gross: 1.85, y: .69 },
      { ab: 22, bis: 24, bild: "chat-ben", gross: 1.85, seite: 1, y: .7 },
    ],
    stoesse: [[0, .3], [8, .8], [12, 2], [14, 1], [16, 1.2], [18, .8], [20, 1.2], [22, .8], [24, 1], [26, 1.6], [28, 1.6]],
    blitze: [[12, .9], [14, .35], [16, .5], [20, .5], [24, .5], [26, .5], [28, .9], [32, 1]],
    schwarz: [[10.3, 10.55], [31.2, 31.3]],
    ende: { ab: 32.6, vor: 1.3, ruf: "OUT NOW", rufAb: 34, knopf: "3 Tage kostenlos testen", unter: "Jetzt im App Store" },
  },

  /* Vier Ausreden, vier Antworten. Hip-Hop, 92 Schlaege, geschnitten auf 2,61 s. */
  ausreden: {
    dauer: 36.5, auf: .15,
    szenen: [
      { ab: 0, bis: 2.62, clip: "c-buero", von: .2 }, { ab: 2.62, bis: 5.25, clip: "c-kuehlschrank", von: .3 },
      { ab: 5.25, bis: 7.85, clip: "c-sofa", von: 1.3 }, { ab: 7.85, bis: 9.1, clip: "c-bahn", von: 2.2, zoom: [1.15, 1.25], fy: .1 },
      { ab: 10.45, bis: 13.08, clip: "c-kettle", von: .2, wucht: 1.4 }, { ab: 13.08, bis: 15.68, clip: "c-kettle", von: 1.6 },
      { ab: 15.68, bis: 18.28, clip: "c-pfanne", von: .1, wucht: 1.2 }, { ab: 18.28, bis: 20.9, clip: "c-pfanne", von: 1.8, tempo: .8 },
      { ab: 20.9, bis: 23.5, clip: "c-wach", von: .3, wucht: 1 }, { ab: 23.5, bis: 26.1, clip: "c-liege", von: .3 },
      { ab: 26.1, bis: 27.42, clip: "c-schuh", von: 2.4, wucht: 1.2 }, { ab: 27.42, bis: 28.73, clip: "c-lauf2", von: .6, wucht: 1 },
      { ab: 28.73, bis: 29.4, clip: "c-hantel", von: 1.5, wucht: 1.2 }, { ab: 29.4, bis: 30.05, clip: "c-volley", von: .9, wucht: .8 }, { ab: 30.05, bis: 30.7, clip: "c-feldweg", von: 2.7, wucht: .8 }, { ab: 30.7, bis: 31.33, clip: "c-gruppe", von: 3.6, wucht: .8 },
    ],
    worte: [
      { ab: .7, bis: 2.55, text: ["„Keine Zeit.“"], px: 150, y: .76 }, { ab: 3.1, bis: 5.18, text: ["„Ist nichts da.“"], px: 130, y: .76 },
      { ab: 5.7, bis: 7.78, text: ["„Zu müde.“"], px: 160, y: .76 }, { ab: 7.95, bis: 9.1, text: ["„Ab Montag.“"], px: 146, y: .76 },
      { ab: 9.15, bis: 10.4, text: ["ALLES", "SCHON GEHÖRT."], px: 122, y: .5, hart: true },
      { ab: 10.45, bis: 13.05, text: ["KEINE ZEIT?"], px: 164, y: .77, hart: true }, { ab: 13.08, bis: 15.65, text: ["daevo findet", "die *Lücke.*"], art: "leise", px: 104, y: .165 },
      { ab: 15.68, bis: 18.25, text: ["NICHTS DA?"], px: 168, y: .77, hart: true }, { ab: 18.28, bis: 20.85, text: ["Foto rein,", "*Essen steht.*"], art: "leise", px: 104, y: .165 },
      { ab: 20.9, bis: 23.45, text: ["ZU MÜDE?"], px: 196, y: .77, hart: true }, { ab: 23.5, bis: 26.05, text: ["Dann wird es", "heute *leichter.*"], art: "leise", px: 104, y: .165 },
      { ab: 26.1, bis: 27.4, text: ["AB MONTAG?"], px: 158, y: .5, hart: true }, { ab: 27.42, bis: 28.7, text: ["AB _JETZT._"], px: 200, y: .5, hart: true },
    ],
    telefone: [
      { ab: 13.08, bis: 15.68, bild: "kalender-nach", seite: 1, gross: 1.85, y: .7 }, { ab: 18.28, bis: 20.9, bild: "lang-rezepte", lang: 1900, von: 50, nach: 210, seite: -1, gross: 1.85, y: .7 }, { ab: 23.5, bis: 26.1, bild: "bereitschaft", seite: 1, gross: 1.85, y: .7 },
    ],
    stoesse: [[10.45, 1.6], [13.08, .5], [15.68, 1], [18.28, .5], [20.9, 1], [23.5, .5], [26.1, 1], [27.42, 1.2], [28.73, 1], [31.33, 1.4]],
    blitze: [[10.45, .8], [15.68, .3], [20.9, .3], [26.1, .4], [28.73, .4], [31.33, .8]], schwarz: [],
    ende: { ab: 32, vor: .9, knopf: "3 Tage kostenlos testen", unter: "Jetzt im App Store" },
  },

  /* Ein Tag, fuenf Menschen, ein Coach. 110 Schlaege, Einsatz bei 13,09 s. */
  tag: {
    dauer: 35.5, auf: .9,
    szenen: [
      { ab: 0, bis: 4.36, clip: "c-wach", von: 0, tempo: .85 }, { ab: 4.36, bis: 8.73, clip: "c-buero", von: 0, tempo: .85 },
      { ab: 8.73, bis: 13.09, clip: "c-gehweg", von: 0, tempo: .9 },
      { ab: 13.09, bis: 15.27, clip: "c-pfanne", von: .1, wucht: 1 }, { ab: 15.27, bis: 17.45, clip: "c-pfanne", von: 2 },
      { ab: 17.45, bis: 19.63, clip: "c-kettle", von: .2, wucht: 1 }, { ab: 19.63, bis: 21.82, clip: "c-kettle", von: 1.9 },
      { ab: 21.82, bis: 24, clip: "c-bett", von: .2, wucht: .5 }, { ab: 24, bis: 26.18, clip: "c-bett", von: 2 },
      { ab: 26.18, bis: 26.73, clip: "c-lauf2", von: 1, wucht: .8 }, { ab: 26.73, bis: 27.27, clip: "c-feldweg", von: 2.8, wucht: .6 }, { ab: 27.27, bis: 27.82, clip: "c-volley", von: .8, wucht: .6 }, { ab: 27.82, bis: 28.36, clip: "c-park", von: 2.4, wucht: .6 },
      { ab: 28.36, bis: 30.2, clip: "c-gruppe", von: 1.7, wucht: .8 },
    ],
    worte: [
      { ab: 0.5, bis: 2.18, text: ["06:40"], px: 210, y: .79 }, { ab: 2.18, bis: 4.3, text: ["06:40"], px: 170, y: .165, hart: true },
      { ab: 4.36, bis: 6.55, text: ["07:30"], px: 210, y: .79, hart: true }, { ab: 6.55, bis: 8.68, text: ["07:30"], px: 170, y: .165, hart: true },
      { ab: 8.73, bis: 10.91, text: ["08:10"], px: 210, y: .79, hart: true }, { ab: 10.91, bis: 13.05, text: ["08:10"], px: 170, y: .165, hart: true },
      { ab: 13.09, bis: 15.27, text: ["12:20"], px: 210, y: .79, hart: true }, { ab: 15.27, bis: 17.4, text: ["12:20"], px: 170, y: .165, hart: true },
      { ab: 17.45, bis: 19.63, text: ["18:00"], px: 210, y: .79, hart: true }, { ab: 19.63, bis: 21.78, text: ["18:00"], px: 170, y: .165, hart: true },
      { ab: 21.82, bis: 24, text: ["21:30"], px: 210, y: .79, hart: true }, { ab: 24, bis: 26.15, text: ["21:30"], px: 170, y: .165, hart: true },
      { ab: 28.4, bis: 30.2, text: ["EIN COACH.", "DEN GANZEN TAG."], px: 108, y: .16, frei: true },
    ],
    telefone: [
      { ab: 2.18, bis: 4.36, bild: "lang-schlafseite", lang: 1900, von: 30, nach: 80, seite: 1, gross: 1.85, y: .7, uhr: "06:40" }, { ab: 6.55, bis: 8.73, bild: "neu-morgen-2", seite: -1, gross: 1.85, y: .7, uhr: "07:30" },
      { ab: 10.91, bis: 13.09, bild: "chat-ben", seite: 1, gross: 1.85, y: .7, uhr: "08:10" }, { ab: 15.27, bis: 17.45, bild: "lang-rezepte", lang: 1900, von: 40, nach: 190, seite: -1, gross: 1.85, y: .7, uhr: "12:20" },
      { ab: 19.63, bis: 21.82, bild: "lang-uebungen", lang: 1900, von: 0, nach: 380, seite: 1, gross: 1.85, y: .7, uhr: "18:00" }, { ab: 24, bis: 26.18, bild: "neu-abend-1", seite: -1, gross: 1.85, y: .7, uhr: "21:30" },
    ],
    stoesse: [[4.36, .3], [8.73, .3], [13.09, 1], [17.45, .8], [21.82, .5], [26.18, 1], [28.36, 1], [30.5, .8]], blitze: [[13.09, .5], [26.18, .5], [30.55, .6]], schwarz: [],
    ende: { ab: 31.2, vor: 1, knopf: "3 Tage kostenlos testen", unter: "Jetzt im App Store" },
  },

  /* Sie denkt an alles. Klavier, drei Sekunden je Takt. */
  mama: {
    dauer: 38, auf: 1.2,
    szenen: [
      { ab: 0, bis: 6.9, clip: "c-kueche", von: 0, tempo: .5, zoom: [1, 1.07] }, { ab: 6.9, bis: 9.3, clip: "c-kueche", von: 2.9, tempo: .45, zoom: [1.35, 1.5], fy: .18, blende: .6 },
      { ab: 9.3, bis: 15, clip: "c-gehweg", von: 0, tempo: .62, blende: .8, zoom: [1, 1.05] }, { ab: 15, bis: 19.2, clip: "c-gehweg", von: 2.6, tempo: .3, zoom: [1.1, 1.14] },
      { ab: 19.2, bis: 24, clip: "c-park", von: 0, tempo: .8, blende: .7 }, { ab: 24, bis: 30.4, clip: "c-bett", von: 0, tempo: .6, blende: .9, zoom: [1, 1.06] },
    ],
    worte: [
      { ab: 1, bis: 2.8, text: ["Sie denkt", "an *alles.*"], art: "leise", px: 112, y: .74 },
      { ab: 3, bis: 6.8, text: ["Zahnarzt.", "Steuerberater.", "Einkauf."], art: "leise", px: 96, y: .74 },
      { ab: 7.1, bis: 9.2, text: ["Nur an sich", "denkt sie *zuletzt.*"], art: "leise", px: 96, y: .76 },
      { ab: 10.2, bis: 13.2, text: ["Bis sie es einfach", "*ausspricht.*"], art: "leise", px: 100, y: .8 },
      { ab: 15.2, bis: 19.1, text: ["Ein Satz.", "Und ihr Kopf ist _*frei.*_"], art: "leise", px: 88, y: .165 },
      { ab: 20.6, bis: 23.6, text: ["Frei für *das hier.*"], art: "leise", px: 108, y: .86 },
      { ab: 25.8, bis: 29, text: ["Und für *das.*"], art: "leise", px: 112, y: .14 },
    ],
    telefone: [{ ab: 15, bis: 19.2, bild: "chat-ben", seite: 1, gross: 1.85, y: .7, uhr: "08:10", sanft: true }],
    stoesse: [], blitze: [], schwarz: [],
    ende: { ab: 32, vor: 1.5, knopf: "3 Tage kostenlos testen", unter: "Jetzt im App Store" },
  },

  /* Eine Rede. Keiner von ihnen war bereit. 120 Schlaege, alle vier Sekunden mehr. */
  anfang: {
    dauer: 40, auf: 1,
    szenen: [
      { ab: 0, bis: 4, clip: "c-liege", von: 0, tempo: .9 }, { ab: 4, bis: 6, clip: "c-liege", von: 2, tempo: .8, zoom: [1.3, 1.4], fy: .3 },
      { ab: 6, bis: 7.6, clip: "c-feldweg", von: 0, tempo: .6 }, { ab: 7.6, bis: 10, clip: "c-feldweg", von: 2.5, tempo: .6, zoom: [1.3, 1.38], fy: .12 }, { ab: 10, bis: 14, clip: "c-nachtschicht", von: 0, tempo: .9 },
      { ab: 14, bis: 16, clip: "c-schuh", von: .1, zoom: [1.05, 1.15], fy: .8 }, { ab: 16, bis: 17, clip: "c-schuh", von: 2.6, wucht: 1 }, { ab: 17, bis: 18, clip: "c-lauf2", von: .2, wucht: .6 },
      { ab: 18, bis: 19, clip: "c-hantel", von: .3, wucht: .8, zoom: [1.05, 1.12], fy: .2 }, { ab: 19, bis: 20, clip: "c-kettle", von: .6, wucht: .6 },
      { ab: 20, bis: 22, clip: "c-lauf2", von: 1.6, wucht: 1, zoom: [1.1, 1.2], fy: .1 }, { ab: 22, bis: 24, clip: "c-feldweg", von: 2.7, tempo: .6, zoom: [1.3, 1.4], fy: .1 },
      { ab: 24, bis: 24.5, clip: "c-hantel", von: 1.7, wucht: 1.3 }, { ab: 24.5, bis: 25, clip: "c-volley", von: .9, wucht: .7 }, { ab: 25, bis: 25.5, clip: "c-liege", von: 2.8, wucht: .7 }, { ab: 25.5, bis: 26, clip: "c-kettle", von: 2, wucht: .7 },
      { ab: 26, bis: 26.5, clip: "c-lauf2", von: 3, wucht: .7 }, { ab: 26.5, bis: 27, clip: "c-nachtschicht", von: 3, wucht: .7 }, { ab: 27, bis: 27.5, clip: "c-volley", von: 3, wucht: .7 }, { ab: 27.5, bis: 28, clip: "c-hantel", von: 3.2, wucht: 1, fy: .2, zoom: [1.1, 1.3] },
      { ab: 28, bis: 31.8, clip: "c-gruppe", von: .5, tempo: .82, wucht: 1.2 },
    ],
    worte: [
      { ab: .6, bis: 3.9, text: ["05:15"], px: 190, y: .165 }, { ab: 4.1, bis: 5.95, text: ["Kein *Applaus.*"], art: "leise", px: 112, y: .8 },
      { ab: 6.4, bis: 9.9, text: ["Nicht schnell.", "Aber sie *läuft.*"], art: "leise", px: 108, y: .84 },
      { ab: 10.4, bis: 13.9, text: ["Nachtschicht.", "Er geht *trotzdem.*"], art: "leise", px: 104, y: .84 },
      { ab: 14.2, bis: 15.95, text: ["Keiner war *bereit.*"], art: "leise", px: 104, y: .2 },
      { ab: 16, bis: 19.95, text: ["SIE HABEN", "ANGEFANGEN."], px: 138, y: .5, hart: true },
      { ab: 20.1, bis: 23.9, text: ["In einem Jahr", "wünschst du dir,", "du hättest *heute* begonnen."], art: "leise", px: 64, y: .8 },
      { ab: 28.3, bis: 31.8, text: ["FANG AN."], px: 200, y: .155, frei: true },
    ],
    telefone: [], stoesse: [[16, 1.4], [20, 1], [24, 1.3], [28, 1.3], [32, 1.3]], blitze: [[16, .6], [20, .3], [24, .6], [28, .6], [32, .9]], schwarz: [[31.8, 31.9]],
    ende: { ab: 33, vor: 1.1, knopf: "3 Tage kostenlos testen", unter: "Jetzt im App Store" },
  },
};
