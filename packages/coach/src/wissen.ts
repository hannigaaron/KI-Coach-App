import { foldUmlauts } from "@daevo/core";

/**
 * Antworten auf die typischen Fragen zu Essen, Training, Schlaf und
 * Supplements, ohne Sprachmodell.
 *
 * Vorher endeten 85 von 99 solchen Fragen auf "Dafür brauche ich die KI". Die
 * meisten haben aber eine feste, belegte Antwort, und die braucht kein Modell.
 *
 * Regeln: höchstens drei kurze Sätze, erst die Antwort, dann das Warum. Zahlen
 * über den Nutzer kommen aus dem `WissenKontext`, also aus dem Rechenkern und
 * dem Kalender. `quelle` steht nicht in der Antwort, sondern kommt auf die
 * Frage "Woher weisst du das". Wo die Studienlage dünn ist, steht das da.
 */

export interface WissenKontext {
  gewichtKg?: number;
  ziel?: "fat_loss" | "maintain" | "lean_bulk";
  kcal?: number;
  proteinG?: number;
  fettG?: number;
  kohlenhydrateG?: number;
  wasserMl?: number;
  /** Bettzeit heute, schon mit dem Kalender abgeglichen. */
  schlafenszeit?: string;
  wecker?: string;
  schlafDauer?: string;
  /** Der letzte Termin heute Abend, wenn er die Bettzeit bestimmt. */
  spaet?: string;
  /** Training heute, aus Kalender oder Plan. */
  training?: { titel: string; von: string; bis: string };
  jetzt?: string;
}

interface Eintrag { muster: RegExp; ausser?: RegExp; antwort: string | ((k: WissenKontext) => string); quelle: string }

const rund = (n: number, auf = 5): number => Math.round(n / auf) * auf;
const min = (u: string): number => Number(u.slice(0, 2)) * 60 + Number(u.slice(3, 5));
const hhmm = (m: number): string => `${String(Math.floor(((m + 1440) % 1440) / 60)).padStart(2, "0")}:${String((m + 1440) % 60).padStart(2, "0")}`;
const komma = (n: number): string => String(n).replace(".", ",");

/** Die Reihenfolge zählt: das Speziellere steht oben. */
const WISSEN: Eintrag[] = [
  // Supplements
  { muster: /\bkreatin\b.*\b(haar\w*|glatze)\b/, quelle: "Antonio et al. 2021, J Int Soc Sports Nutr",
    antwort: "Dafür gibt es keinen Beleg. Die Sorge geht auf eine einzelne kleine Studie zu einem Hormonwert zurück, Haarausfall hat sie nicht gemessen." },
  { muster: /\bkreatin\b.*\b(niere\w*|schaedlich|gefaehrlich|gesund|nebenwirkung\w*|sicher)\b/, quelle: "Kreider et al. 2017, J Int Soc Sports Nutr",
    antwort: "Für Gesunde gilt es in üblicher Dosis als sicher. Es kann den Kreatininwert im Blut erhöhen, sag das bei einer Blutabnahme dazu. Mit einer Nierenerkrankung klärst du es vorher mit dem Arzt." },
  { muster: /\bkreatin\b.*\b(lad\w*|aufladen|ladephase)\b/, quelle: "Kreider et al. 2017, J Int Soc Sports Nutr",
    antwort: "Musst du nicht. Mit 3 bis 5 g am Tag sind die Speicher nach rund vier Wochen auch voll. Laden geht schneller, macht aber öfter Magenprobleme." },
  { muster: /\b(wann|vor oder nach|morgens|abends|uhrzeit)\b.*\bkreatin\b|\bkreatin\b.*\b(wann|vor oder nach)\b/, quelle: "Kreider et al. 2017, J Int Soc Sports Nutr",
    antwort: "Die Uhrzeit ist fast egal, jeden Tag zählt. Nimm es zu einer festen Mahlzeit, dann vergisst du es nicht." },
  { muster: /\bkreatin\b/, ausser: /\b(genommen|hab|habe|trag\w*|erinner\w*)\b/, quelle: "Kreider et al. 2017, J Int Soc Sports Nutr",
    antwort: "3 bis 5 g Kreatin Monohydrat am Tag, auch an Ruhetagen, und das lohnt sich. Es ist das am besten belegte Supplement für Kraft und Muskelaufbau. Ein bis zwei Kilo mehr auf der Waage am Anfang sind Wasser." },
  { muster: /\bmagnesium\b.*\b(krampf|kraempf\w*)\b|\bkraempf\w*\b.*\bmagnesium\b/, quelle: "Garrison et al. 2020, Cochrane Database Syst Rev",
    antwort: "Meist nicht. In Studien half es gegen Wadenkrämpfe kaum besser als ein Scheinmittel. Dehnen vor dem Schlafen ist den Versuch wert." },
  { muster: /\bmagnesium\b/, ausser: /\b(genommen|hab|habe|trag\w*|erinner\w*)\b/, quelle: "DGE Referenzwerte, BfR Höchstmenge für Supplements 250 mg am Tag",
    antwort: "Hilft vor allem, wenn dir welches fehlt. Für besseren Schlaf ist die Studienlage dünn. Nüsse, Haferflocken und Vollkorn liefern viel, aus Kapseln reichen höchstens 250 mg am Tag." },
  { muster: /\bvitamin ?d3?\b/, ausser: /\b(genommen|hab|trag\w*|erinner\w*)\b/, quelle: "DGE Referenzwert 20 µg, BfR Höchstmenge für Supplements 20 µg am Tag",
    antwort: "Von Oktober bis März sind 20 µg am Tag üblich, das sind 800 IE. Mehr nur nach einem Blutwert. Im Sommer reicht meist die Sonne auf Armen und Gesicht." },
  { muster: /\b(bcaa\w*|eaa\w*|aminosaeure\w*)\b/, quelle: "Wolfe 2017, J Int Soc Sports Nutr",
    antwort: (k) => `Spar dir das Geld. In deinem Protein stecken sie schon drin${k.proteinG ? `, und mit ${Math.round(k.proteinG)} g am Tag hast du genug` : ""}.` },
  { muster: /\bomega ?-?3\b|\bfischoel\b/, quelle: "EFSA 2010, 250 mg EPA und DHA am Tag, DGE ein bis zwei Portionen Fisch pro Woche",
    antwort: "Isst du ein bis zwei Mal pro Woche fetten Fisch, brauchst du es nicht. Sonst reichen 250 mg EPA und DHA am Tag, auch aus Algenöl." },
  { muster: /\bashwagandha\b/, quelle: "BfR 2024, Stellungnahme zu Ashwagandha",
    antwort: "Kleine Studien zeigen etwas weniger Stress und besseren Schlaf. Das BfR rät trotzdem zur Vorsicht, weil Leberschäden berichtet wurden. Ich würde erst Schlaf und Pausen ordnen." },
  { muster: /\bmelatonin\b/, quelle: "EU Verordnung 432/2012, 1 mg kurz vor dem Schlafen",
    antwort: "Es verkürzt das Einschlafen um ein paar Minuten, am ehesten bei Jetlag oder Schichtwechsel. 1 mg reicht. Als Dauerlösung besprich es mit dem Arzt." },
  { muster: /\b(testosteron\w*)\b/, quelle: "Leproult und Van Cauter 2011, JAMA, BfR zu Zink höchstens 6,5 mg am Tag aus Supplements",
    antwort: "Schlaf, Krafttraining, genug Fett und kein zu großes Defizit machen den Unterschied. Zink hilft nur bei einem Mangel, Booster aus dem Regal kaum. Bist du dauernd müde oder lustlos, lass den Wert morgens beim Arzt messen." },
  { muster: /\bzink\b/, ausser: /\b(genommen|hab|erinner\w*)\b/, quelle: "BfR Höchstmenge 6,5 mg am Tag aus Supplements",
    antwort: "Nur bei einem Mangel. Fleisch, Käse und Haferflocken decken es meist ab. Aus Supplements höchstens 6,5 mg am Tag." },
  { muster: /\b(multivitamin\w*|vitamintablette\w*)\b/, quelle: "DGE, bedarfsdeckende Ernährung",
    antwort: "Bei normalem Essen brauchst du es nicht. Sinnvoll sind gezielte Dinge: Vitamin D im Winter, B12 bei veganer Ernährung." },
  { muster: /\b(booster|pre ?-?workout)\b/, quelle: "Guest et al. 2021, J Int Soc Sports Nutr",
    antwort: (k) => `Was darin wirkt, ist fast nur das Koffein. Ein Kaffee eine Stunde vorher tut dasselbe.${k.training && min(k.training.von) >= 17 * 60 ? ` Dein Training beginnt heute um ${k.training.von}, so spät kostet Koffein dich Schlaf.` : ""}` },
  { muster: /\b(welche|was fuer|brauch\w*|sinnvoll\w*|beste\w*|gute\w*|nehmen)\b.*\b(supplement\w*|nahrungsergaenzung\w*)\b|\bsupplement\w*\b.*\b(sinnvoll|brauch\w*|noetig|wichtig)\b/, quelle: "Kreider et al. 2017, DGE Referenzwerte",
    antwort: "Drei haben einen klaren Nutzen: Kreatin 3 bis 5 g am Tag, Vitamin D 20 µg im Winter und Proteinpulver, wenn du dein Protein sonst nicht schaffst. Den Rest kannst du dir sparen." },
  { muster: /\b(proteinshake\w*|eiweissshake\w*|proteinpulver|whey|eiweisspulver)\b/, ausser: /\b(gegessen|getrunken|hatte|kcal|wie ?viel (hat|haben|kcal|kalorien|protein hat)|g|ml|gramm)\b/, quelle: "Jäger et al. 2017, J Int Soc Sports Nutr",
    antwort: (k) => `Nur wenn es praktisch ist. Der Shake ist Essen in Pulverform, nicht mehr.${k.proteinG ? ` Schaffst du ${Math.round(k.proteinG)} g Protein aus Quark, Fleisch, Eiern und Hülsenfrüchten, brauchst du keinen.` : ""}` },
  // Koffein
  { muster: /\bwie ?viel\w* koffein\b.*\b(hat|haben|ist in|steckt|enthaelt)\b/, quelle: "EFSA 2015, Scientific Opinion on the safety of caffeine",
    antwort: "Ein Espresso hat rund 80 mg, eine Tasse Filterkaffee 90 mg, eine Tasse schwarzer Tee 50 mg und eine Dose Energydrink mit 250 ml 80 mg. Bis 400 mg am Tag gelten als unbedenklich." },
  { muster: /\b(bis wann|wie spaet|wann.*letzte\w*|abends|noch)\b.*\b(kaffee|koffein|espresso|energy)\b/, ausser: /\b(getrunken|gegessen|wasser)\b/, quelle: "Drake et al. 2013, J Clin Sleep Med, Gardiner et al. 2023, Sleep Med Rev",
    antwort: (k) => k.schlafenszeit
      ? `Bis etwa ${hhmm(min(k.schlafenszeit) - 9 * 60)}. Du willst heute um ${k.schlafenszeit} schlafen, und Koffein wirkt noch viele Stunden nach.${k.jetzt && min(k.jetzt) > min(k.schlafenszeit) - 9 * 60 && min(k.schlafenszeit) > 12 * 60 ? " Jetzt lieber entkoffeiniert." : ""}`
      : "Etwa neun Stunden vor dem Schlafen ist Schluss. Koffein wirkt noch viele Stunden nach." },
  { muster: /\b(koffein|kaffee|energy ?drink\w*)\b.*\b(okay|ok|erlaubt|schaedlich|gesund|zu viel|am tag|taeglich|maximal|hoechstens)\b|\bwie ?viel\w* (koffein|kaffee|energy)\b/, ausser: /\b(getrunken|wasser)\b/, quelle: "EFSA 2015, Scientific Opinion on the safety of caffeine",
    antwort: "Bis 400 mg Koffein am Tag gelten für gesunde Erwachsene als unbedenklich, das sind etwa vier Tassen Filterkaffee. Auf einmal höchstens 200 mg." },
  { muster: /\b(zaehlt|zaehlen|entwaesser\w*|dehydrier\w*)\b.*\b(kaffee|tee|wasser)\b|\bkaffee\b.*\b(als wasser|entwaesser\w*)\b/, quelle: "Killer et al. 2014, PLoS One",
    antwort: "Kaffee und Tee zählen mit. In üblichen Mengen entwässert Kaffee nicht." },

  // Protein und Makros
  { muster: /\b(protein|eiweiss)\b.*\b(pro mahlzeit|auf einmal|je mahlzeit)\b|\bpro mahlzeit\b.*\b(protein|eiweiss)\b/, quelle: "Schoenfeld und Aragon 2018, J Int Soc Sports Nutr",
    antwort: (k) => `${k.gewichtKg ? `Rund ${rund(k.gewichtKg * 0.4)} g` : "Rund 0,4 g je kg Körpergewicht"}, auf mindestens vier Mahlzeiten verteilt. Mehr auf einmal ist nicht verloren, der Tag zählt.` },
  { muster: /\b(nach dem training|sofort|direkt)\b.*\b(protein|eiweiss|shake)\b|\b(protein|eiweiss|shake)\b.*\b(sofort|direkt nach|nach dem training)\b|\banaboles? fenster\b/, ausser: /\b(getrunken|gegessen|hatte)\b/, quelle: "Schoenfeld et al. 2013, J Int Soc Sports Nutr",
    antwort: "Sofort muss nichts sein. Entscheidend ist dein Protein über den ganzen Tag. Eine normale Mahlzeit in den nächsten zwei Stunden reicht." },
  { muster: /\b(lebensmittel|was|welche\w*)\b.*\b(viel|meiste\w*|reich\w*|gute\w*)\b.*\b(protein|eiweiss)\b|\b(protein|eiweiss)(quelle\w*|reich\w*)\b/, ausser: /\b(fehlt|noch|heute|kochen|rezept\w*)\b/, quelle: "Bundeslebensmittelschlüssel, gerundet",
    antwort: "Je 100 g: Hähnchenbrust 23 g, Thunfisch 24 g, Linsen trocken 24 g, Hüttenkäse 12 g, Magerquark 12 g, Tofu 13 g, Eier 13 g. Quark und Hülsenfrüchte sind am günstigsten." },
  { muster: /\b(wie ?viel\w*|genug|zu viel)\b.*\b(protein|eiweiss)\b/, ausser: /\b(fehlt|fehlen|noch|heute|hat|haben|hab|steckt|drin|in|gegessen|kcal|\d+ ?g)\b/, quelle: "Morton et al. 2018, Br J Sports Med",
    antwort: (k) => k.proteinG ? `Dein Ziel sind ${Math.round(k.proteinG)} g am Tag${k.gewichtKg ? `, das sind ${komma(Math.round(k.proteinG / k.gewichtKg * 10) / 10)} g je kg` : ""}. Mehr bringt beim Aufbau kaum noch etwas, nur im Defizit darf es höher liegen.` : "1,6 g je kg Körpergewicht reichen für Muskelaufbau, im Defizit bis 2,2 g." },
  { muster: /\bwie ?viel\w*\b.*\b(kohlenhydrate|carbs|kh)\b/, ausser: /\b(fehl\w*|noch|heute|hat|haben|hab|in|gegessen|\d+ ?g)\b/, quelle: "Rechenkern von daevo: Kalorienziel minus Protein und Fett",
    antwort: (k) => k.kohlenhydrateG ? `Dein Ziel sind ${Math.round(k.kohlenhydrateG)} g am Tag. Das ist, was nach Protein und Fett von deinen Kalorien übrig bleibt. An Trainingstagen legst du den größeren Teil rund um die Einheit.` : "Was nach Protein und Fett von deinen Kalorien übrig bleibt." },
  { muster: /\bwie ?viel\w*\b.*\bfett\b/, ausser: /\b(fehl\w*|noch|heute|hat|haben|hab|in|gegessen|verlier\w*|abnehm\w*|\d+ ?g)\b/, quelle: "DGE Referenzwert 30 Prozent der Energie",
    antwort: (k) => k.fettG ? `Dein Ziel sind ${Math.round(k.fettG)} g am Tag. Geh nicht dauerhaft unter 0,6 g je kg, Hormone brauchen Fett. Am besten aus Nüssen, Olivenöl, Fisch und Eiern.` : "Etwa 0,8 bis 1 g je kg Körpergewicht am Tag, vor allem aus Nüssen, Ölen und Fisch." },
  { muster: /\bwas (sind|bedeuten|heisst) (die )?(makros?|makronaehrstoffe)\b/, quelle: "4 kcal je g Protein und Kohlenhydrate, 9 kcal je g Fett",
    antwort: "Protein, Kohlenhydrate und Fett. Aus ihnen kommen deine Kalorien: 4 je Gramm Protein, 4 je Gramm Kohlenhydrate, 9 je Gramm Fett." },

  // Kalorien und Gewicht
  { muster: /\b(kalorienziel|tagesziel|kalorienbedarf)\b.*\b(richtig|stimmt|passt|korrekt)\b|\b(stimmt|passt)\b.*\b(kalorienziel|tagesziel|kalorienbedarf)\b/, quelle: "Mifflin et al. 1990, Am J Clin Nutr, danach dein eigener Gewichtsverlauf",
    antwort: (k) => `${k.kcal ? `Dein Ziel heute sind ${Math.round(k.kcal)} kcal. ` : ""}Eine Formel liegt oft um 200 bis 300 kcal daneben. Wieg dich zwei Wochen lang drei bis vier Mal und trag dein Essen ein, dann misst daevo den echten Verbrauch.` },
  { muster: /\bwie\b.*\b(berechnest|rechnest|berechnet|ermittelst|kommst du auf)\b.*\b(kalorien|bedarf|ziel|kcal)\b/, quelle: "Mifflin et al. 1990, Am J Clin Nutr",
    antwort: "Aus Größe, Gewicht, Alter, Schritten und deinem Training. Wiegst du dich regelmäßig und trägst dein Essen ein, misst daevo nach zwei Wochen deinen echten Verbrauch und rechnet damit weiter." },
  { muster: /\b(warum|wieso|weshalb)\b.*\bnicht ab\b|\bnehme nicht (mehr )?ab\b|\bnehm nicht (mehr )?ab\b|\babnehmen\b.*\b(klappt|funktioniert) nicht\b/, quelle: "Hall et al. 2012, Am J Clin Nutr",
    antwort: "Meist ist mehr gegessen als eingetragen: Öl, Soßen, Getränke, Snacks. Wieg zwei Wochen lang alles ab und vergleich den Wochenschnitt, nicht einzelne Tage. Steht er dann noch, geh 150 bis 200 kcal runter." },
  { muster: /\b(gewicht|waage)\b.*\b(schwank\w*|hoch und runter|unterschiedlich)\b|\b(schwank\w*)\b.*\bgewicht\b|\bueber nacht\b.*\b(kilo|kg|zugenommen)\b/, quelle: "Bhutani et al. 2017, Physiol Behav",
    antwort: "Das ist fast immer Wasser: Salz, Kohlenhydrate, Training und Verdauung machen ein bis zwei Kilo aus. Schau auf den Schnitt der Woche." },
  { muster: /\b(wann|wie oft)\b.*\b(wiegen|waage|wiege)\b/, quelle: "Zheng et al. 2015, Obesity",
    antwort: "Morgens nach dem Klo, vor dem Essen, drei bis vier Mal pro Woche. Dann zählt der Schnitt und nicht der einzelne Tag." },
  { muster: /\b(gleichzeitig|parallel|zusammen)\b.*\b(fett|abnehmen)\b.*\b(muskel\w*|aufbau\w*)\b|\b(fett|abnehmen)\b.*\b(gleichzeitig|und)\b.*\bmuskel\w*\b.*\b(aufbau\w*)\b|\brecomp\w*\b/, quelle: "Barakat et al. 2020, Strength Cond J",
    antwort: "Ja, am besten als Anfänger, nach einer Pause oder mit mehr Körperfett. Dafür brauchst du viel Protein, Krafttraining und ein kleines Defizit. Mit viel Erfahrung geht es langsamer." },
  { muster: /\b(am |vom )?(bauch\w*|hueft\w*|oberschenkel)\b.*\b(abnehmen|fett|weg|verlieren|loswerden)\b|\babnehmen\b.*\bbauch\b|\bam bauch ab\b|\bsixpack\b/, quelle: "Vispute et al. 2011, J Strength Cond Res",
    antwort: "Gezielt am Bauch geht nicht, der Körper bestimmt die Reihenfolge. Ein Defizit von 300 bis 500 kcal, viel Protein und Krafttraining holen das Fett runter. Bauchübungen bauen nur den Muskel darunter auf." },
  { muster: /\b(schnell|tempo|viel)\b.*\b(abnehmen|verlieren)\b|\babnehmen\b.*\b(schnell|pro woche|im monat)\b/, quelle: "Garthe et al. 2011, Int J Sport Nutr Exerc Metab",
    antwort: (k) => `${k.gewichtKg ? `Rund ${komma(Math.round(k.gewichtKg * 0.005 * 10) / 10)} bis ${komma(Math.round(k.gewichtKg * 0.01 * 10) / 10)} kg pro Woche` : "0,5 bis 1 Prozent deines Gewichts pro Woche"}. Schneller kostet meist Muskeln und Kraft.` },
  { muster: /\b(kalorien|kcal|ueberschuss)\b.*\b(muskelaufbau|zunehmen|aufbau\w*|masse)\b|\b(muskelaufbau|zunehmen)\b.*\b(kalorien|kcal|ueberschuss)\b/, quelle: "Iraki et al. 2019, Sports",
    antwort: (k) => `200 bis 300 kcal über deinem Verbrauch reichen. Mehr wird vor allem Fett.${k.ziel === "lean_bulk" && k.kcal ? ` Dein Ziel von ${Math.round(k.kcal)} kcal rechnet das schon ein.` : ""}` },
  { muster: /\b(cardio|ausdauer|laufen)\b.*\b(oder|vs)\b.*\b(kraft\w*)\b.*|\b(kraft\w*) (oder|vs) (cardio|ausdauer)\b/, ausser: /\b(vor|nach|zuerst|erst)\b/, quelle: "Willis et al. 2012, J Appl Physiol",
    antwort: "Beides, mit Kraft als Basis. Das Defizit kommt aus dem Essen, Krafttraining hält die Muskeln, Cardio und Schritte verbrauchen zusätzlich." },
  { muster: /\b(intervallfasten|16 ?[:\/] ?8|fasten)\b/, ausser: /\b(ich faste|hab|habe|heute|angefangen)\b/, quelle: "Liu et al. 2022, N Engl J Med",
    antwort: "Es hilft, wenn du damit leichter weniger isst. Bei gleichen Kalorien nimmst du damit nicht mehr ab als ohne. Pass auf, dass du dein Protein trotzdem schaffst." },
  { muster: /\b(kohlenhydrate|carbs|brot|nudeln|reis)\b.*\b(abend\w*|nachts|spaet)\b.*|\babends\b.*\b(kohlenhydrate|carbs)\b/, ausser: /\b(gegessen|hatte|\d+ ?g|rezept|kochen|hab|esse ich)\b/, quelle: "Hall et al. 2012, Am J Clin Nutr",
    antwort: (k) => `Die Uhrzeit ist egal. Es zählt, was über den Tag zusammenkommt.${k.training && min(k.training.von) >= 17 * 60 ? ` Heute trainierst du um ${k.training.von}, da tun Kohlenhydrate danach sogar gut.` : ""}` },
  { muster: /\b(abends|spaet|nach (18|19|20|21|22) uhr|vor dem (schlafen|bett)|nachts)\b.*\bessen\b/, ausser: /\b(gegessen|was (soll|kann|esse)|hab|rezept|heute abend|hatte)\b/, quelle: "Hall et al. 2012, Am J Clin Nutr",
    antwort: (k) => `Die Uhrzeit ist egal, dick macht nur, was über deinen Kalorien liegt.${k.schlafenszeit ? ` Für ruhigen Schlaf liegt die letzte große Mahlzeit zwei bis drei Stunden vor dem Bett, heute also bis etwa ${hhmm(min(k.schlafenszeit) - 150)}.` : " Für ruhigen Schlaf liegt die letzte große Mahlzeit zwei bis drei Stunden vor dem Bett."}` },
  { muster: /\b(fruehstueck\w*)\b.*\b(wichtig|noetig|muss|brauch\w*|auslassen|weglassen|skippen)\b|\bmuss ich fruehstuecken\b/, quelle: "Sievert et al. 2019, BMJ",
    antwort: "Kein Muss. Zum Abnehmen macht es keinen Unterschied. Hast du morgens Hunger oder trainierst früh, iss etwas mit Protein." },

  // Lebensmittel
  { muster: /\bwie ?viel\w* (wasser|trinken|liter)\b|\bwie ?viel\w* (soll|muss|sollte) ich (\w+ )?trinken\b/, ausser: /\b(noch|fehlt|hab|getrunken)\b/, quelle: "EFSA 2010, Referenzwerte für Wasser",
    antwort: (k) => k.wasserMl ? `Dein Ziel heute sind ${komma(Math.round(k.wasserMl / 100) / 10)} Liter, dein Training ist schon drin. Hellgelber Urin heißt, es passt.` : "Etwa 1,5 bis 2 Liter am Tag, beim Sport mehr. Hellgelber Urin heißt, es passt." },
  { muster: /\b(wie ?viel\w*|zu viele?|jeden tag|darf)\b.*\b(eier|ei)\b.*\b(tag|taeglich|gesund|darf|woche|okay)\b|\beier\b.*\b(cholesterin|gesund|ungesund|schaedlich)\b/, quelle: "Drouin-Chartier et al. 2020, BMJ",
    antwort: "Ein Ei am Tag ist für Gesunde unbedenklich. Zwei bis drei sind meist auch kein Problem, dazu gibt es aber weniger Daten. Bei Diabetes oder hohem Cholesterin frag deinen Arzt." },
  { muster: /\bzucker\b.*\b(schlecht|schaedlich|ungesund|erlaubt|okay|am tag|darf)\b|\bwie ?viel\w* zucker\b.*\b(tag|darf|okay)\b|\bist zucker\b/, quelle: "WHO 2015, Guideline: Sugars intake",
    antwort: (k) => `Kleine Mengen sind kein Problem. Die WHO rät zu höchstens zehn Prozent der Kalorien${k.kcal ? `, bei dir rund ${rund(k.kcal * 0.1 / 4)} g am Tag` : ""}. Am meisten bringt es, süße Getränke wegzulassen.` },
  { muster: /\b(suessstoff\w*|aspartam|cola zero|cola light|zero getraenk\w*|light getraenk\w*)\b/, ausser: /\b(getrunken|hatte|\d+ ?ml|dose|glas)\b/, quelle: "EFSA 2013 zu Aspartam, WHO/JECFA 2023",
    antwort: "In üblichen Mengen gelten sie als sicher. Eine Cola Zero statt einer normalen spart rund 140 kcal je Dose. Wasser bleibt die beste Wahl." },
  { muster: /\b(alkohol|bier|wein)\b.*\b(schlecht|muskel\w*|schaedlich|training|abnehmen|okay|schlaf\w*|auswirk\w*)\b/, ausser: /\b(getrunken|hatte|gestern|\d+ ?ml)\b/, quelle: "Parr et al. 2014, PLoS One, DGE 2024",
    antwort: "Viel Alkohol nach dem Training bremst den Muskelaufbau, dazu wird der Schlaf schlechter. Ein Bier wirft dich nicht zurück. Ganz ohne Risiko ist laut DGE keine Menge." },
  { muster: /\bwie ?viel\w*\b.*\b(obst|gemuese|fruechte)\b|\b(obst|gemuese)\b.*\bam tag\b/, quelle: "DGE, 5 am Tag",
    antwort: "Fünf Portionen am Tag: drei Gemüse, zwei Obst. Eine Portion ist eine Handvoll. Fang mit einer Portion zu jeder Hauptmahlzeit an." },
  { muster: /\bballaststoff\w*\b/, ausser: /\b(heute|noch|fehl\w*|gegessen)\b/, quelle: "DGE Richtwert 30 g am Tag",
    antwort: "Mindestens 30 g am Tag. Haferflocken, Vollkornbrot, Linsen, Beeren und Gemüse bringen dich hin. Steiger langsam und trink genug, sonst bläht es." },
  { muster: /\bwie ?viel\w* salz\b|\bsalz\b.*\b(schlecht|ungesund|am tag|schaedlich)\b/, quelle: "DGE Orientierungswert 6 g am Tag",
    antwort: "Bis 6 g am Tag, das ist ein Teelöffel. Schwitzt du viel, darf es mehr sein. Das meiste steckt in Brot, Wurst, Käse und Fertigessen." },
  { muster: /\bmilch\b.*\b(gesund|ungesund|schlecht|schaedlich)\b|\bist milch\b/, quelle: "DGE 2024, zwei Portionen Milch oder Milchprodukte am Tag",
    antwort: "Milch ist in Ordnung, wenn du sie verträgst. Sie liefert Protein und Kalzium. Zwei Portionen Milch, Joghurt oder Quark am Tag reichen." },
  { muster: /\b(oel|fett)\b.*\b(braten|kochen|erhitzen)\b/, quelle: "BfR und DGE, Rapsöl als Standardöl",
    antwort: "Raffiniertes Rapsöl zum Braten, Olivenöl bei mittlerer Hitze und für Salat. Miss es ab: ein Esslöffel hat rund 110 kcal." },
  { muster: /\b(kartoffeln?|salat|obst|kaese|fleisch|fisch|brot|reis|nudeln|haferflocken|nuesse|banane\w*|avocado)\b.*\b(gesund|ungesund|dick|schlecht)\b/, ausser: /\b(gegessen|hatte)\b/, quelle: "Hall et al. 2012, Am J Clin Nutr",
    antwort: "Passt gut in deinen Plan. Kein einzelnes Lebensmittel macht dick, die Menge über den Tag zählt. Trag es ein, dann siehst du, was es ausmacht." },
  { muster: /\bvor (dem|einem|meinem) (training|sport|gym|volleyball|krafttraining)\b.*\bessen\b|\bessen\b.*\bvor (dem|meinem) (training|sport|gym)\b|\bpre ?-?workout meal\b/, ausser: /\b(gegessen|hab|hatte)\b/, quelle: "Kerksick et al. 2017, J Int Soc Sports Nutr",
    antwort: (k) => {
      const zeit = k.training && k.jetzt && min(k.training.von) > min(k.jetzt) ? k.training : null;
      const rest = zeit ? min(zeit.von) - min(k.jetzt!) : 999;
      if (zeit && rest <= 75) return `Dein Training beginnt um ${zeit.von}, nimm jetzt nur noch etwas Kleines: eine Banane oder ein Brot mit Honig.`;
      return `Zwei bis drei Stunden vorher eine normale Mahlzeit mit Kohlenhydraten und Protein, etwa Reis mit Hähnchen.${zeit ? ` Du trainierst heute um ${zeit.von}, also iss bis etwa ${hhmm(min(zeit.von) - 120)}.` : ""} Kurz davor reicht eine Banane.`;
    } },
  { muster: /\bnach (dem|einem|meinem) (training|sport|gym|volleyball|krafttraining)\b.*\bessen\b|\bessen\b.*\bnach (dem|meinem) (training|sport|gym)\b/, ausser: /\b(gegessen|hab|hatte|muss ich)\b/, quelle: "Kerksick et al. 2017, J Int Soc Sports Nutr",
    antwort: (k) => `Eine normale Mahlzeit mit ${k.gewichtKg ? `rund ${rund(k.gewichtKg * 0.4)} g` : "30 bis 40 g"} Protein und Kohlenhydraten, etwa Quark mit Haferflocken und Beeren.${k.training && min(k.training.bis) >= 20 * 60 + 30 ? ` Heute bist du erst um ${k.training.bis} fertig, dann lieber leicht und klein.` : " Zwei Stunden Zeit hast du."}` },
  { muster: /\b(wie lange|wann)\b.*\b(nach dem essen|nach dem fruehstueck|nach einer mahlzeit)\b.*\b(training|trainier\w*|sport|warten)\b|\bwie lange\b.*\bwarten\b.*\btraining\b/, quelle: "Kerksick et al. 2017, J Int Soc Sports Nutr",
    antwort: "Nach einer großen Mahlzeit zwei bis drei Stunden, nach etwas Kleinem reicht eine halbe bis ganze Stunde. Viel Fett und Ballaststoffe brauchen länger." },
  { muster: /\b(heisshunger|suessigkeiten|lust auf suesses|naschen|snacken)\b/, ausser: /\b(gegessen|hatte|attacke\w*)\b/, quelle: "Leidy et al. 2015, Am J Clin Nutr",
    antwort: "Meist fehlt vorher etwas: iss mehr Protein und Ballaststoffe, lass keine Mahlzeit aus und schlaf genug. Akut hilft ein Glas Wasser, zehn Minuten warten, dann Obst mit Quark. Plan Süßes fest ein, statt es zu verbieten." },
  { muster: /\b(restaurant|auswaerts|essen gehen)\b/, ausser: /\b(gegessen|war|hatte|termin|um \d)\b/, quelle: "Praxisregel, keine Studie",
    antwort: "Such zuerst das Protein aus: Steak, Fisch, Hähnchen. Dazu Gemüse und eine Beilage, Soße extra. Schreib mir danach grob, was es war, das reicht." },
  { muster: /\b(\w*blaeh\w*|verdauung|voellegefuehl|blaehbauch)\b/, ausser: /\b(periode|zyklus)\b/, quelle: "Praxisregel, bei Dauer ärztlich klären",
    antwort: "Iss langsamer, steiger Ballaststoffe nur Schritt für Schritt und lass testweise Kohlensäure und Süßstoffe weg. Ein Spaziergang nach dem Essen hilft. Bleibt es über Wochen, geh zum Arzt." },

  // Training
  { muster: /\b(cardio|laufen|ausdauer|joggen)\b.*\b(vor|nach|zuerst|erst)\b.*\b(kraft\w*|gewichte|gym|training)\b|\b(zuerst|erst)\b.*\b(cardio|kraft\w*)\b/, ausser: /\b(gemacht|war|hab|gelaufen)\b/, quelle: "Eddens et al. 2018, Sports Med",
    antwort: "Kraft zuerst, wenn dir Kraft und Muskeln wichtiger sind. Noch besser legst du das Cardio auf einen anderen Tag oder sechs Stunden auseinander." },
  { muster: /\b(cardio|laufen|joggen|ausdauer)\b.*\b(muskel\w*|gains|kaputt)\b/, ausser: /\b(gemacht|war|hab)\b/, quelle: "Schumann et al. 2022, Sports Med",
    antwort: "Keine Sorge. Zwei bis drei Einheiten pro Woche bremsen den Muskelaufbau nicht messbar. Iss genug und leg harte Läufe nicht direkt vor das Beintraining." },
  { muster: /\b(dehnen|stretching)\b.*\b(vor|nach|sinnvoll|bringt|soll\w*|muss)\b|\b(vor|nach)\b.*\b(dehnen|stretching)\b/, ausser: /\b(gemacht|war|hab|minuten)\b/, quelle: "Behm et al. 2016, Appl Physiol Nutr Metab",
    antwort: "Vor schweren Sätzen lieber dynamisch: Beinschwünge, Armkreisen, leichte Sätze. Langes statisches Dehnen über eine Minute je Muskel kostet kurz Kraft, das machst du danach oder an einem anderen Tag." },
  { muster: /\b(aufwaerm\w*|warm ?up|waerme? ich mich)\b/, ausser: /\b(gemacht|essen|minuten aufgewaermt)\b/, quelle: "Fradkin et al. 2010, J Strength Cond Res",
    antwort: "Fünf Minuten locker auf dem Rad oder Rudergerät, dann zwei bis drei leichtere Sätze der ersten Übung: 50, 70 und 85 Prozent vom Arbeitsgewicht. Das reicht." },
  { muster: /\b(pause\w*)\b.*\b(zwischen|saetze\w*|satz\w*)\b|\bsatzpause\w*\b/, ausser: /\b(gemacht|hab)\b/, quelle: "Schoenfeld et al. 2016, J Strength Cond Res",
    antwort: "Zwei bis drei Minuten bei schweren Grundübungen, ein bis zwei bei kleinen Übungen. Kürzer kostet dich Wiederholungen im nächsten Satz." },
  { muster: /\b(muskelversagen|bis zum versagen|bis zum ende|bis nichts mehr geht)\b/, quelle: "Refalo et al. 2023, Sports Med",
    antwort: "Musst du nicht. Hör ein bis drei Wiederholungen davor auf, das bringt fast genauso viel und kostet weniger Erholung. Beim letzten Satz kleiner Übungen darfst du ans Limit." },
  { muster: /\b(rir|rpe|reserve)\b/, ausser: /\b(kcal|\d+ ?kg)\b/, quelle: "Zourdos et al. 2016, J Strength Cond Res",
    antwort: "Wiederholungen in Reserve: wie viele du noch sauber geschafft hättest. 2 in Reserve heißt, du hörst auf, wenn noch zwei gegangen wären." },
  { muster: /\bwie ?viele?\b.*\bwiederholung\w*\b|\bwiederholung\w*\b.*\b(muskelaufbau|kraft|sinnvoll|besser)\b/, quelle: "Schoenfeld et al. 2017, J Strength Cond Res",
    antwort: "Für Muskeln geht alles zwischen 5 und 30, wenn du nah ans Limit kommst. Praktisch sind 6 bis 12 bei Grundübungen und 10 bis 20 bei kleinen Übungen. Für reine Kraft 3 bis 6." },
  { muster: /\bwie ?viele?\b.*\b(saetze|satz|volumen)\b/, quelle: "Schoenfeld et al. 2017, J Sports Sci",
    antwort: "Etwa 10 bis 20 harte Sätze pro Muskel und Woche, auf zwei Tage verteilt. Fang unten an und geh erst hoch, wenn du nicht mehr besser wirst." },
  { muster: /\bwie oft\b.*\b(trainier\w*|training|gym|sport|pro woche)\b/, ausser: /\b(hab|habe|war|letzte\w*|diese woche|wiegen|waage)\b/, quelle: "Schoenfeld et al. 2016, Sports Med",
    antwort: "Jeden Muskel zwei Mal pro Woche. Das schaffst du mit drei bis vier Einheiten Krafttraining gut. Wichtiger als mehr Tage ist, dass du sie jede Woche hältst." },
  { muster: /\b(ganzkoerper|split|push pull|oberkoerper unterkoerper)\b.*\b(oder|besser|welche\w*|vs)\b|\bwelcher split\b/, ausser: /\b(heute|morgen)\b/, quelle: "Ramos-Campo et al. 2024, J Strength Cond Res",
    antwort: "Bei gleich vielen Sätzen nehmen sich beide nichts. Bis drei Tage pro Woche passt Ganzkörper, ab vier Tagen ein Split aus Ober- und Unterkörper." },
  { muster: /\bdeload\w*\b|\bentlastungswoche\b/, ausser: /\b(mach\w*|plan\w*|starte)\b/, quelle: "Bell et al. 2023, Sports Med Open",
    antwort: "Nach vier bis acht harten Wochen oder wenn die Kraft zwei Einheiten nacheinander fällt. Eine Woche halb so viele Sätze bei gleichem Gewicht reicht." },
  { muster: /\b(stagnier\w*|plateau|komme nicht weiter|nicht staerker|keine fortschritte|kein fortschritt|kraft\w* stagn\w*)\b|\bsteiger\w*\b.*\b(bank\w*|kniebeuge\w*|kreuzheben|kraft|gewicht|training)\b|\bwerde ich staerker\b/, ausser: /\b(gewicht verlier\w*|abnehm\w*|waage)\b/, quelle: "Plotkin et al. 2022, PeerJ",
    antwort: "Erst eine Wiederholung mehr, dann das kleinste Gewicht drauf: zum Beispiel 3 x 6 bis 3 x 10, dann 2,5 kg mehr und wieder bei 6 anfangen. Hängst du länger fest, prüf Schlaf, Protein und ob eine leichte Woche fällig ist." },
  { muster: /\b(hintereinander|jeden tag|taeglich)\b.*\b(trainier\w*|training|gym|sport)\b|\b(trainier\w*|training)\b.*\b(hintereinander|jeden tag|taeglich)\b/, ausser: /\b(ab jetzt|hab|habe|um \d)\b/, quelle: "Schoenfeld et al. 2016, Sports Med",
    antwort: "Geht, wenn du die Muskeln wechselst. Derselbe Muskel braucht nach harten Sätzen etwa zwei Tage. Plan mindestens einen lockeren Tag pro Woche." },
  { muster: /\b(was|hilft|gegen|tun)\b.*\bmuskelkater\b/, ausser: /\b(trainieren|training)\b/, quelle: "Dupuy et al. 2018, Front Physiol, Herbert et al. 2011, Cochrane",
    antwort: "Lockere Bewegung, Schlaf und Zeit, nach zwei bis drei Tagen ist er weg. Massage lindert etwas, Dehnen kaum. Steiger neue Übungen langsamer, dann kommt er seltener." },
  { muster: /\b(wie lange|wann|dauert)\b.*\b(muskelaufbau|muskeln|ergebnisse?|erfolge?|resultate?)\b/, quelle: "Damas et al. 2018, Eur J Appl Physiol",
    antwort: "Stärker wirst du nach zwei bis vier Wochen, sichtbar wird es nach etwa zwei bis drei Monaten. Als Anfänger sind 0,5 bis 1 kg Muskeln im Monat viel, später deutlich weniger." },
  { muster: /\bwie ?viele? schritte\b.*\b(tag|gut|gesund|sinnvoll|soll\w*|brauch\w*)\b|\b10\.?000 schritte\b.*\b(sinnvoll|noetig|muss)\b/, ausser: /\b(heute|hab|gemacht|noch)\b/, quelle: "Paluch et al. 2022, Lancet Public Health",
    antwort: "8.000 bis 10.000 am Tag sind ein gutes Ziel. Danach steigt der Nutzen für die Gesundheit kaum noch. Beim Abnehmen hilft jeder Schritt mehr." },
  { muster: /\b(eisbad\w*|eisbaden|kaelte\w*|kalt duschen)\b/, ausser: /\b(gemacht|war|hab)\b/, quelle: "Roberts et al. 2015, J Physiol",
    antwort: "Es lindert Muskelkater. Direkt nach dem Krafttraining bremst es aber den Muskelaufbau. Nimm es an Ruhetagen oder nach Volleyball und Ausdauer." },
  { muster: /\bsauna\b/, ausser: /\b(gemacht|war|hab|um \d|morgen|uhr)\b/, quelle: "Laukkanen et al. 2018, Mayo Clin Proc",
    antwort: "Sauna entspannt und tut Herz und Kreislauf gut. Trink vorher und nachher einen halben Liter und warte nach hartem Training ein paar Minuten." },
  { muster: /\bmotiviert?\b|\bmotivation\b.*\b(finde|behalt\w*|halten|bekomm\w*)\b|\bdranbleiben\b.*\bwie\b|\bwie\b.*\bdranbleib\w*\b/, quelle: "Lally et al. 2010, Eur J Soc Psychol",
    antwort: "Bau auf feste Termine statt auf Lust: gleicher Tag, gleiche Uhrzeit, im Kalender. An schlechten Tagen reicht die kleine Fassung, zehn Minuten zählen. Eine Gewohnheit braucht im Schnitt rund zwei Monate." },
  { muster: /\brueckenschmerz\w*\b.*\b(was|tun|hilft|uebung\w*)\b|\b(was|hilft|tun)\b.*\brueckenschmerz\w*\b/, quelle: "Nationale VersorgungsLeitlinie Nicht-spezifischer Kreuzschmerz",
    antwort: "Bleib in Bewegung, Schonen macht es meist schlimmer. Spazieren, lockeres Rudern und leichte Übungen für Bauch und Rücken helfen. Zieht es ins Bein, wird etwas taub oder dauert es über sechs Wochen, geh zum Arzt." },

  // Schlaf und Stress
  { muster: /\b(wann|um wie ?viel uhr)\b.*\b(ins bett|schlafen( gehen)?|hinlegen)\b/, ausser: /\b(gestern|war|bin ich)\b/, quelle: "Dein Wecker, dein Kalender und mindestens sieben Stunden Schlaf",
    antwort: (k) => k.schlafenszeit ? `Um ${k.schlafenszeit}.${k.wecker ? ` Dein Wecker geht um ${k.wecker}${k.schlafDauer ? `, das sind ${k.schlafDauer} Schlaf` : ""}.` : ""}${k.spaet ? ` Später als sonst wegen „${k.spaet}“.` : ""}` : "Rechne vom Wecker acht Stunden zurück, dann hast du mit dem Einschlafen über sieben Stunden Schlaf." },
  { muster: /\b(spaet\w*|abends|abend)\b.*\b(training|trainier\w*|sport)\b.*\bschlaf\w*\b|\bschlaf\w*\b.*\b(nach|trotz)\b.*\b(training|sport)\b|\btraining\b.*\bspaet\b.*\bschlaf\w*\b/, ausser: /\b(schlecht|wenig|kaum) geschlafen\b/, quelle: "Stutz et al. 2019, Sports Med",
    antwort: (k) => `Abends trainieren stört den Schlaf meist nicht, solange zwischen harter Einheit und Bett mindestens eine Stunde liegt. Danach lauwarm duschen, leicht essen, Licht runter.${k.training && min(k.training.bis) >= 20 * 60 && k.schlafenszeit ? ` Heute bist du um ${k.training.bis} fertig, plan das Bett für ${k.schlafenszeit}.` : ""}` },
  { muster: /\b(mittagsschlaf|powernap|power nap|nickerchen)\b/, ausser: /\b(gemacht|hab|um \d)\b/, quelle: "Lastella et al. 2021, Nat Sci Sleep",
    antwort: "Gut sind 20 bis 30 Minuten vor 15 Uhr. Länger oder später nimmt dir abends den Schlafdruck." },
  { muster: /\b(schlaf\w*)\b.*\b(nachhol\w*|aufhol\w*|vorschlaf\w*)\b|\bausschlafen\b.*\b(wochenende|schlecht|gut)\b/, quelle: "Depner et al. 2019, Curr Biol",
    antwort: "Nur zum Teil. Eine Stunde länger am Wochenende hilft gegen Müdigkeit, drei Stunden verschieben deinen Rhythmus. Besser unter der Woche jeden Abend 20 Minuten früher." },
  { muster: /\b(temperatur|grad|kalt|warm)\b.*\b(schlaf\w*)\b/, quelle: "Praxiswert aus der Schlafmedizin, 16 bis 19 Grad",
    antwort: "Kühl, etwa 16 bis 19 Grad, dunkel und leise. Lüften kurz vor dem Schlafen reicht oft schon." },
  { muster: /\b(handy|bildschirm|blaulicht|smartphone|scrollen)\b.*\b(schlaf\w*|bett|abends)\b/, ausser: /\bhab\b/, quelle: "Chang et al. 2015, Proc Natl Acad Sci",
    antwort: (k) => `Es kostet dich Schlaf, weniger durch das Licht als durch das Weiterscrollen. Leg es eine Stunde vorher weg${k.schlafenszeit ? `, heute also um ${hhmm(min(k.schlafenszeit) - 60)}` : ""}, am besten in einen anderen Raum.` },
  { muster: /\b(reichen|genug|reicht)\b.*\b(stunden|std)\b.*\bschlaf\w*\b|\b(reichen|genug)\b.*\bschlaf\b|\bwie ?viel\w* (stunden )?schlaf\w*\b|\bwie lange (soll\w*|muss) ich schlafen\b/, ausser: /\b(hab|hatte|geschlafen|letzte)\b/, quelle: "Watson et al. 2015, Sleep, Konsens der AASM und SRS",
    antwort: (k) => `Sieben Stunden sind das Minimum, sieben bis neun sind für die meisten richtig. Mit sechs fehlt auf Dauer Kraft, Laune und Regeneration.${k.schlafenszeit && k.wecker ? ` Heute heißt das: Bett um ${k.schlafenszeit}, Wecker um ${k.wecker}.` : ""}` },
  { muster: /\b(nachts?)\b.*\b(auf|wach|aufwach\w*)\b/, ausser: /\b(hund|kind|arbeit\w*)\b/, quelle: "Leitlinie Insomnie der DGSM 2023, Stimuluskontrolle",
    antwort: "Bleib nicht lange wach liegen. Nach etwa 20 Minuten steh auf, lies bei wenig Licht und geh erst müde zurück. Kein Blick auf die Uhr, kein Handy. Passiert es drei Mal die Woche über Monate, geh zum Arzt." },
  { muster: /\b(einschlafen|nicht schlafen|einzuschlafen)\b/, ausser: /\b(magnesium|melatonin|kind|baby)\b/, quelle: "Leitlinie Insomnie der DGSM 2023",
    antwort: (k) => `Steh jeden Tag zur gleichen Zeit auf, das wirkt am stärksten. Letzte Stunde ohne Handy, Raum kühl und dunkel, Gedanken vorher aufschreiben${k.schlafenszeit ? `, heute ab ${hhmm(min(k.schlafenszeit) - 60)}` : ""}. Liegst du 20 Minuten wach, steh kurz auf.` },
  { muster: /\b(besser|gut|tiefer|tiefschlaf)\b.*\bschlaf\w*\b|\bschlaf\w*\b.*\b(verbesser\w*|besser)\b/, ausser: /\b(hab|geschlafen|warum|wieso|analys\w*)\b/, quelle: "Leitlinie Insomnie der DGSM 2023",
    antwort: (k) => `Fang mit drei Dingen an: jeden Tag gleiche Aufstehzeit, kein Koffein ab dem frühen Nachmittag, letzte Stunde ohne Handy.${k.schlafenszeit ? ` Für heute heißt das: Handy weg um ${hhmm(min(k.schlafenszeit) - 60)}, Bett um ${k.schlafenszeit}.` : ""}` },
  { muster: /\b(nachmittag\w*|mittagstief|nach dem essen|mittags)\b.*\b(muede|muedigkeit|tief|schlapp)\b|\b(muede|muedigkeit)\b.*\b(nachmittag\w*|nach dem essen|mittags)\b/, quelle: "Monk 2005, Clin Sports Med",
    antwort: "Ein Tief zwischen 13 und 15 Uhr ist normal. Zehn Minuten raus ins Licht, ein Glas Wasser und mittags mehr Protein und Gemüse helfen. Ist es jeden Tag stark, fehlt meist Schlaf." },
  { muster: /\b(mehr energie|wacher werden|fitter fuehlen|gegen muedigkeit)\b/, quelle: "Watson et al. 2015, Sleep",
    antwort: "Der Reihe nach: sieben Stunden Schlaf mit fester Aufstehzeit, morgens zehn Minuten Tageslicht, genug essen, täglich gehen. Bist du trotz allem seit Wochen müde, lass beim Arzt Eisen, Schilddrüse und Vitamin D prüfen." },
  { muster: /\b(gegen|bei|weniger|abbauen|reduzier\w*)\b.*\bstress\w*\b|\bstress\b.*\b(abbauen|reduzier\w*|loswerden|weniger)\b|\bentspannen\b/, ausser: /\b(hab|bin)\b/, quelle: "Balban et al. 2023, Cell Rep Med",
    antwort: "Sofort: fünf Minuten langsam atmen, das Ausatmen doppelt so lang wie das Einatmen. Danach zehn Minuten ohne Handy raus. Schwirrt dir viel im Kopf, sag „Kopf leeren“ und erzähl mir alles, ich sortiere es." },
];

const FRAGE = /\?|^(ist|sind|was|wie|wann|warum|wieso|weshalb|welche\w*|wieviel|wo|bis wann|soll|sollte|kann|darf|muss|brauch\w*|hilft|helfen|bringt|bringen|macht|machen|zaehlt|zaehlen|reicht|reichen|lohnt|ab wann|um wie|cardio|ganzkoerper|kraft|schlafen nach|gibt es)\b|\b(was tun|was hilft|was kann ich (tun|machen))\b/;
/** Probleme ohne Fragewort, die trotzdem eine Antwort wollen. */
const PROBLEM = /^(ich )?(mein bauch ist .*blaeh\w*|kann (einfach |abends |nachts )?nicht (ein)?schlafen|komm\w* nicht weiter|stagnier\w*|nehm\w* nicht (mehr )?ab|(hab|habe|bin|mein bauch ist) .*blaeh\w*|wach\w* (nachts |staendig |immer )+auf)\b/;

/** Der Eintrag zur Frage, oder null. Nur Fragen: "Kreatin genommen" ist keine. */
function findeWissen(nachricht: string): Eintrag | null {
  const text = foldUmlauts(String(nachricht ?? "").toLowerCase()).replace(/[.!]+$/, "").trim();
  if (!text || text.split(/\s+/).length > 22) return null;
  if (!FRAGE.test(text) && !PROBLEM.test(text)) return null;
  return WISSEN.find((e) => e.muster.test(text) && !e.ausser?.test(text)) ?? null;
}

export function hatWissen(nachricht: string): boolean {
  return findeWissen(nachricht) !== null;
}

export function wissenAntwort(nachricht: string, kontext: WissenKontext = {}): string | null {
  const e = findeWissen(nachricht);
  if (!e) return null;
  return typeof e.antwort === "string" ? e.antwort : e.antwort(kontext);
}

/** Woher die Antwort stammt, für "Woher weisst du das". */
export function wissenQuelle(nachricht: string): string | null {
  return findeWissen(nachricht)?.quelle ?? null;
}
