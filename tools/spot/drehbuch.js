/*
 * Die zwanzig epischen Reels: je Film Tempo, Farbe, Musikstil und Szenen in
 * Schlägen. Gelesen von episch.js (Bild) und stuecke5.mjs (Ton), deshalb steht
 * hier nur, was beide brauchen. Texte aus Antworten sind Wort für Wort aus der
 * App, Zahlen ebenso.
 *
 * Szenen: [art, schläge, angaben]
 *   wort   ein Wort je Schlag bildfüllend, grund: nacht, blau, weiss
 *   satz   Zeilen, die Wort für Wort aufsteigen
 *   nah    Nahaufnahmen aus der App, harte Schnitte
 *   tel    Telefon im Raum mit Überschrift, von/bis: [Mitte y in App Punkten, Vergrößerung]
 *   flug   Bilder fliegen auf die Kamera zu
 *   wand   schräge Wand aus Bildschirmen
 *   zahl   Zähler
 *   schluss Wortmarke
 */
const F = { blau: "150,216,240", gruen: "46,195,121", rosa: "230,148,173", lila: "182,160,233", gold: "240,190,110", tuerkis: "76,185,213" };
const DREHBUCH = {
  epischa: { bpm: 128, ton: F.gold, stil: "hart", grund: 38, szenen: [
    ["wort", 4, { w: ["Steuer.", "Wäsche.", "Mama.", "Einkauf."], grund: ["nacht", "weiss", "nacht", "blau"] }], ["wort", 2, { w: ["Training.", "Reels.", "Termine.", "ALLES."], je: .5, grund: ["nacht", "weiss", "blau", "weiss"] }],
    ["satz", 4, { z: ["Dein Kopf ist", "*kein _Notizblock._*"], px: 118 }], ["tel", 8, { n: "chat-aufgaben", z: ["Einmal *sagen.*"], von: [420, 1], bis: [610, 1.28] }], ["wort", 3, { w: ["Drei", "Aufgaben.", "Fertig."], grund: ["nacht", "nacht", "blau"] }]] },
  epischb: { bpm: 120, ton: F.blau, stil: "tief", grund: 36, szenen: [
    ["satz", 4, { z: ["Du sagst *einen*", "_*Satz.*_"], px: 150 }], ["wort", 4, { w: ["„Morgen", "17 Uhr", "Zahnarzt.“", ""], grund: ["weiss", "weiss", "weiss", "nacht"] }],
    ["tel", 8, { n: "chat-termin", z: ["Er *steht.*"], von: [330, 1], bis: [390, 1.35] }], ["nah", 4, { m: ["ring", "band", "netz", "ring3"], je: 1 }], ["satz", 4, { z: ["Dein Kalender,", "der *_zuhört._*"], px: 126 }]] },
  epischc: { bpm: 108, ton: F.gold, stil: "dunkel", grund: 41, szenen: [
    ["satz", 4, { z: ["Dein letzter", "*Kaffee* heute?"], px: 138 }], ["zahl", 4, { von: 8, bis: 13.75, art: "uhr", unter: "Uhr" }], ["tel", 8, { n: "chat-kaffee", z: ["Danach kostet er", "dich *Schlaf.*"], von: [330, 1], bis: [420, 1.3] }],
    ["satz", 4, { z: ["Gerechnet aus", "_*deiner*_ Bettzeit."], px: 118 }]] },
  epischd: { bpm: 100, ton: F.lila, stil: "dunkel", grund: 38, szenen: [
    ["wort", 4, { w: ["20:00", "Volleyball.", "22:30", "Schluss."], grund: ["nacht", "nacht", "nacht", "nacht"] }], ["satz", 4, { z: ["Und *wann*", "ins Bett?"], px: 150 }],
    ["tel", 8, { n: "chat-schlaf", z: ["daevo kennt", "deinen *Abend.*"], von: [380, 1], bis: [500, 1.3] }], ["nah", 4, { m: ["mond", "schlaf", "phasen", "schlaf2"], je: 1 }]] },
  epische: { bpm: 124, ton: F.gruen, stil: "hart", grund: 40, szenen: [
    ["wort", 4, { w: ["Schulter", "zwickt.", "Training", "absagen?"], grund: ["nacht", "nacht", "weiss", "weiss"] }], ["wort", 2, { w: ["Nein."], je: 2, grund: ["blau"] }], ["satz", 4, { z: ["Trainier, was", "*_nicht_ wehtut.*"], px: 126 }],
    ["tel", 8, { n: "chat-schulter", z: ["Er plant *um.*"], von: [330, 1], bis: [440, 1.28] }], ["nah", 4, { m: ["beine", "brust", "beine2", "brust2"], je: 1 }]] },
  epischf: { bpm: 116, ton: F.rosa, stil: "tief", grund: 43, szenen: [
    ["wort", 4, { w: ["Bauch weg", "in 7", "Tagen?", ""], grund: ["weiss", "weiss", "weiss", "nacht"] }], ["wort", 2, { w: ["Gelogen."], je: 2, grund: ["nacht"] }], ["tel", 9, { n: "chat-bauch", z: ["Die *ehrliche*", "Antwort."], von: [330, 1], bis: [450, 1.28] }],
    ["satz", 4, { z: ["Kein Märchen.", "Ein *_Coach._*"], px: 130 }]] },
  epischg: { bpm: 126, ton: F.tuerkis, stil: "hart", grund: 38, szenen: [
    ["satz", 3, { z: ["Frag *zehn* Leute", "nach *Kreatin.*"], px: 112 }], ["wort", 3, { w: ["Vorher!", "Nachher!", "Laden!", "Nie!", "Haare!", "Niere!"], je: .5, grund: ["weiss", "nacht", "blau", "nacht", "weiss", "nacht"] }],
    ["wort", 2, { w: ["Ruhe."], je: 2, grund: ["nacht"] }], ["tel", 9, { n: "chat-kreatin", z: ["Eine Antwort.", "*Mit Quelle.*"], von: [380, 1], bis: [620, 1.28] }]] },
  epischh: { bpm: 132, ton: F.blau, stil: "hart", grund: 41, szenen: [
    ["wort", 6, { w: ["3 Eier.", "60 min", "Training.", "Einkaufen.", "Ein", "Satz."], grund: ["nacht", "nacht", "nacht", "nacht", "blau", "blau"] }], ["tel", 9, { n: "chat-gemischt", z: ["*Alles* einsortiert."], von: [420, 1], bis: [560, 1.25] }], ["satz", 4, { z: ["Essen. Training.", "Aufgabe. *_Drin._*"], px: 118 }]] },
  epischi: { bpm: 92, ton: F.gold, stil: "weit", grund: 38, szenen: [
    ["satz", 4, { z: ["Heute ist", "*Feiertag.*"], px: 160 }], ["satz", 4, { z: ["Deine Liste", "weiß das *nicht.*"], px: 122 }], ["tel", 8, { n: "feiertag", z: ["daevo *schon.*"], von: [420, 1], bis: [450, 1.3] }], ["satz", 4, { z: ["Nur das Nötigste.", "Der Rest *_wartet._*"], px: 112 }]] },
  epischj: { bpm: 122, ton: F.rosa, stil: "tief", grund: 36, szenen: [
    ["wort", 4, { w: ["Eiweiß.", "Sofort.", "Nach dem", "Training?"], grund: ["nacht", "weiss", "nacht", "nacht"] }], ["satz", 3, { z: ["Der _*Tag*_ zählt."], px: 134 }], ["tel", 8, { n: "chat-eiweiss", z: ["Mit *deinen* Zahlen."], von: [330, 1], bis: [400, 1.32] }], ["flug", 5, { b: "rezepte" }]] },
  epischk: { bpm: 118, ton: F.tuerkis, stil: "weit", grund: 40, szenen: [
    ["satz", 4, { z: ["Die Woche ist", "*voll.*"], px: 150 }], ["tel", 5, { n: "woche-vor", z: ["Und das *Training?*"], von: [420, 1], bis: [480, 1.1] }], ["tel", 6, { n: "woche-nach", z: ["Passt *trotzdem.*"], von: [480, 1.1], bis: [500, 1.3] }], ["satz", 4, { z: ["Es legt sich in", "deine *_Lücken._*"], px: 122 }]] },
  epischl: { bpm: 130, ton: F.rosa, stil: "hart", grund: 43, szenen: [
    ["satz", 3, { z: ["Kalorien *tippen?*"], px: 122 }], ["wort", 2, { w: ["Nö."], je: 2, grund: ["blau"] }], ["tel", 5, { n: ["tippen-2", "tippen-4", "tippen-6", "tippen-7", "tippen-8"], z: ["Schreib, was es", "*gab.*"], von: [600, 1.1], bis: [640, 1.3] }], ["tel", 6, { n: "antwort", z: ["Der Rest ist", "*gerechnet.*"], von: [420, 1], bis: [500, 1.25] }], ["flug", 4, { b: "rezepte" }]] },
  epischm: { bpm: 112, ton: F.gruen, stil: "dunkel", grund: 38, szenen: [
    ["satz", 4, { z: ["Wo tut es", "*weh?*"], px: 170 }], ["nah", 6, { m: ["brust", "beine", "brust2", "beine2", "brust", "beine"], je: 1 }], ["tel", 8, { n: ["kater-0", "kater-1", "kater-2", "kater-3"], hoehe: 1500, z: ["Tipp drauf.", "Er *plant drumrum.*"], von: [420, 1], bis: [560, 1.15] }], ["satz", 3, { z: ["Muskel für", "*_Muskel._*"], px: 150 }]] },
  epischn: { bpm: 84, ton: F.lila, stil: "weit", grund: 36, szenen: [
    ["satz", 4, { z: ["Du schläfst.", "daevo *rechnet.*"], px: 126 }], ["nah", 5, { m: ["mond", "schlaf", "phasen", "schlaf2", "schlaf"], je: 1 }], ["tel", 6, { n: "lang-schlafseite", hoehe: 1900, z: ["Jede Nacht *lesbar.*"], von: [330, 1], bis: [900, 1.1] }], ["satz", 3, { z: ["Morgens weißt", "du, _*warum.*_"], px: 128 }]] },
  epischo: { bpm: 110, ton: F.blau, stil: "tief", grund: 41, szenen: [
    ["zahl", 4, { von: 0, bis: 24, unter: "Stunden" }], ["satz", 3, { z: ["Wohin gehen", "_*deine?*_"], px: 150 }], ["nah", 4, { m: ["ring", "ring2", "ring3", "band"], je: 1 }], ["tel", 8, { n: "neu-ring", hoehe: 1400, z: ["Dein Tag", "auf *einen Blick.*"], von: [430, 1], bis: [470, 1.25] }]] },
  epischp: { bpm: 104, ton: F.gruen, stil: "weit", grund: 38, szenen: [
    ["wort", 5, { w: ["Arbeit.", "Arbeit.", "Arbeit.", "Arbeit.", "Du?"], grund: ["nacht", "nacht", "nacht", "nacht", "blau"] }], ["satz", 4, { z: ["Was kommt", "*zu _kurz?_*"], px: 160 }], ["tel", 8, { n: "balance", z: ["daevo *sieht* es."], von: [420, 1], bis: [400, 1.3] }], ["satz", 3, { z: ["Und sagt es dir", "*ehrlich.*"], px: 124 }]] },
  epischq: { bpm: 126, ton: F.rosa, stil: "hart", grund: 40, szenen: [
    ["satz", 3, { z: ["Was koch ich", "*heute?*"], px: 150 }], ["flug", 6, { b: "rezepte" }], ["zahl", 4, { von: 0, bis: 77, unter: "Rezepte" }], ["tel", 8, { n: "neu-rezepte", hoehe: 1400, z: ["Passend zu dem,", "was noch *offen* ist."], von: [430, 1], bis: [520, 1.25] }]] },
  epischr: { bpm: 134, ton: F.gruen, stil: "hart", grund: 38, szenen: [
    ["wort", 4, { w: ["Drücken.", "Ziehen.", "Beugen.", "Heben."], grund: ["nacht", "weiss", "nacht", "blau"] }], ["flug", 6, { b: "uebungen" }], ["zahl", 4, { von: 0, bis: 165, unter: "Übungen" }], ["tel", 8, { n: "uebungen", z: ["Jede mit *Bild.*"], von: [420, 1], bis: [470, 1.25] }], ["satz", 3, { z: ["Und *dein* Plan", "_*draus.*_"], px: 134 }]] },
  epischs: { bpm: 96, ton: F.gold, stil: "weit", grund: 43, szenen: [
    ["zahl", 4, { von: 5, bis: 6.6667, art: "uhr", unter: "Uhr" }], ["nah", 3, { m: ["sonne", "sonne", "sonne2"], je: 1 }], ["tel", 8, { n: ["neu-morgen-1", "neu-morgen-2", "neu-morgen-3"], z: ["Dein Tag *steht*", "schon."], von: [420, 1], bis: [420, 1.15] }], ["satz", 4, { z: ["Du musst nur", "noch _*aufstehen.*_"], px: 124 }]] },
  epischt: { bpm: 128, ton: F.blau, stil: "hart", grund: 36, szenen: [
    ["wort", 5, { w: ["Planen.", "Essen.", "Trainieren.", "Schlafen.", "Leben."], grund: ["nacht", "weiss", "nacht", "weiss", "blau"] }], ["wand", 8, { n: ["neu-ring", "balance", "antwort", "lang-schlafseite", "neu-morgen-1", "uebungen", "kater-3", "neu-rezepte", "chat-kreatin", "woche-nach", "neu-abend-1", "chat-aufgaben"] }],
    ["nah", 4, { m: ["ring", "netz", "schlaf", "beine", "mond", "band", "sonne", "ring3"], je: .5 }], ["satz", 4, { z: ["Fünf Apps?", "*_Eine._*"], px: 170 }]] },
};
const SCHLUSS = 11; // Schläge für Sog, Marke und Knopf
for (const f of Object.values(DREHBUCH)) { let b = 0; for (const s of f.szenen) { s.ab = b; b += s[1]; } f.marke = b + 3; f.dauer = b + SCHLUSS; }
