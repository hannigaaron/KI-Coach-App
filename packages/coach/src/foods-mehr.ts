import type { FoodRef } from "./foods.js";

/**
 * Weitere Lebensmittel der Tabelle, die im Alltag fehlten.
 *
 * Gemessen mit 108 typischen Sätzen, `tools/messung/`: ein Drittel kam im
 * Regelweg nicht ganz durch, weil Mango, Walnüsse, Bier, Tomatensauce oder
 * Kürbissuppe fehlten, und weil Posten ohne Menge ("Kaffee mit Milch") offen
 * blieben. Die Werte sind gerundete Richtwerte je 100 g oder 100 ml aus
 * gängigen Nährwerttabellen (BLS, USDA) für die übliche Zubereitung, nicht
 * Zeile für Zeile gegen den BLS geprüft. Wer ein Produkt mit Etikett isst,
 * scannt es: das Etikett schlägt jede Zeile hier. Die Stückgewichte und
 * Portionen sind eine Annahme der App und stehen in der Antwort.
 *
 * Bei Getränken mit Alkohol steht `alkoholG`: Alkohol liefert 7 kcal je Gramm
 * und fehlt sonst in der Makrorechnung.
 */
export const MEHR_FOODS: FoodRef[] = [
  { key: "xylit", label: "Xylit", aliases: ["xylit", "birkenzucker", "xucker"], per100: { kcal: 240, proteinG: 0, fatG: 0, carbsG: 60 }, pieceG: 5 }, // Zuckeralkohol, 2,4 kcal je g. Als 60 g Kohlenhydrate geführt, damit die Rechnung aufgeht.
  { key: "erythrit", label: "Erythrit", aliases: ["erythrit"], per100: { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0 }, pieceG: 5 },
  { key: "suessstoff", label: "Süßstoff", aliases: ["süßstoff", "süssstoff"], per100: { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0 }, pieceG: 1 },
  { key: "caesar_salad", label: "Caesar Salad", aliases: ["caesar salad", "cäsar salat", "cesar salat"], per100: { kcal: 160, proteinG: 8, fatG: 11.5, carbsG: 6 }, pieceG: 300 },
  { key: "kartoffelgratin", label: "Kartoffelgratin", aliases: ["kartoffelauflauf", "kartoffelgratin", "gratin"], per100: { kcal: 140, proteinG: 4, fatG: 8, carbsG: 13 }, pieceG: 300 },
  { key: "kraeuterbutter", label: "Kräuterbutter", aliases: ["kräuterbutter", "knoblauchbutter"], per100: { kcal: 640, proteinG: 1, fatG: 70, carbsG: 1.5 }, pieceG: 10 },
  // Obst
  { key: "mango", label: "Mango", aliases: ["mango", "mangos"], per100: { kcal: 60, proteinG: 0.8, fatG: 0.4, carbsG: 13.4 }, pieceG: 200 },
  { key: "ananas", label: "Ananas", aliases: ["ananas"], per100: { kcal: 55, proteinG: 0.5, fatG: 0.1, carbsG: 12 }, pieceG: 150 },
  { key: "wassermelone", label: "Wassermelone", aliases: ["wassermelone", "melone"], per100: { kcal: 30, proteinG: 0.6, fatG: 0.2, carbsG: 7.5 }, pieceG: 300 },
  { key: "honigmelone", label: "Honigmelone", aliases: ["honigmelone", "zuckermelone", "cantaloupe"], per100: { kcal: 36, proteinG: 0.5, fatG: 0.1, carbsG: 8.4 }, pieceG: 200 },
  { key: "pfirsich", label: "Pfirsich", aliases: ["pfirsich", "pfirsiche"], per100: { kcal: 40, proteinG: 0.9, fatG: 0.1, carbsG: 8.9 }, pieceG: 150 },
  { key: "nektarine", label: "Nektarine", aliases: ["nektarine", "nektarinen"], per100: { kcal: 44, proteinG: 1.1, fatG: 0.3, carbsG: 9.5 }, pieceG: 140 },
  { key: "aprikose", label: "Aprikose", aliases: ["aprikose", "aprikosen"], per100: { kcal: 43, proteinG: 0.9, fatG: 0.1, carbsG: 9 }, pieceG: 45 },
  { key: "pflaume", label: "Pflaume", aliases: ["pflaume", "pflaumen", "zwetschge", "zwetschgen"], per100: { kcal: 46, proteinG: 0.7, fatG: 0.2, carbsG: 10 }, pieceG: 40 },
  { key: "kirschen", label: "Kirschen", aliases: ["kirschen", "kirsche"], per100: { kcal: 63, proteinG: 1.1, fatG: 0.2, carbsG: 13.5 }, pieceG: 100 },
  { key: "erdbeeren", label: "Erdbeeren", aliases: ["erdbeeren", "erdbeere"], per100: { kcal: 32, proteinG: 0.7, fatG: 0.3, carbsG: 5.5 }, pieceG: 150 },
  { key: "himbeeren", label: "Himbeeren", aliases: ["himbeeren", "himbeere"], per100: { kcal: 43, proteinG: 1.2, fatG: 0.5, carbsG: 5 }, pieceG: 125 },
  { key: "blaubeeren", label: "Blaubeeren", aliases: ["blaubeeren", "blaubeere", "heidelbeeren", "heidelbeere"], per100: { kcal: 45, proteinG: 0.7, fatG: 0.4, carbsG: 9.4 }, pieceG: 100 },
  { key: "grapefruit", label: "Grapefruit", aliases: ["grapefruit", "pampelmuse"], per100: { kcal: 42, proteinG: 0.8, fatG: 0.1, carbsG: 9 }, pieceG: 250 },
  { key: "feigen", label: "Feigen", aliases: ["feige", "feigen"], per100: { kcal: 74, proteinG: 0.8, fatG: 0.3, carbsG: 16 }, pieceG: 50 },
  { key: "datteln", label: "Datteln", aliases: ["dattel", "datteln", "medjool"], per100: { kcal: 282, proteinG: 2.5, fatG: 0.4, carbsG: 65 }, pieceG: 24 },
  { key: "rosinen", label: "Rosinen", aliases: ["rosinen", "trockenfrüchte", "trockenobst", "cranberries getrocknet"], per100: { kcal: 299, proteinG: 3.1, fatG: 0.5, carbsG: 69 }, pieceG: 30, handvollG: 30 },

  // Nüsse und Samen
  { key: "walnuesse", label: "Walnüsse", aliases: ["walnuss", "walnüsse", "walnusskerne"], per100: { kcal: 654, proteinG: 15.2, fatG: 65, carbsG: 6.7 }, pieceG: 30, handvollG: 30 },
  { key: "cashews", label: "Cashewnüsse", aliases: ["cashew", "cashews", "cashewnüsse", "cashewkerne"], per100: { kcal: 553, proteinG: 18, fatG: 44, carbsG: 30 }, pieceG: 30, handvollG: 30 },
  { key: "haselnuesse", label: "Haselnüsse", aliases: ["haselnuss", "haselnüsse", "haselnusskerne"], per100: { kcal: 628, proteinG: 15, fatG: 61, carbsG: 17 }, pieceG: 30, handvollG: 30 },
  { key: "erdnuesse", label: "Erdnüsse", aliases: ["erdnuss", "erdnüsse", "erdnusskerne"], per100: { kcal: 567, proteinG: 26, fatG: 49, carbsG: 16 }, pieceG: 30, handvollG: 30 },
  { key: "pistazien", label: "Pistazien", aliases: ["pistazie", "pistazien"], per100: { kcal: 562, proteinG: 20, fatG: 45, carbsG: 27 }, pieceG: 30, handvollG: 30 },
  { key: "sonnenblumenkerne", label: "Sonnenblumenkerne", aliases: ["sonnenblumenkerne"], per100: { kcal: 584, proteinG: 21, fatG: 51.5, carbsG: 20 }, pieceG: 20, handvollG: 30 },
  { key: "kuerbiskerne", label: "Kürbiskerne", aliases: ["kürbiskerne", "kürbiskern"], per100: { kcal: 559, proteinG: 30, fatG: 49, carbsG: 11 }, pieceG: 20, handvollG: 30 },
  { key: "chiasamen", label: "Chiasamen", aliases: ["chiasamen", "chia", "chia samen"], per100: { kcal: 486, proteinG: 16.5, fatG: 31, carbsG: 42 }, pieceG: 15 },
  { key: "leinsamen", label: "Leinsamen", aliases: ["leinsamen", "leinsaat", "flohsamen"], per100: { kcal: 534, proteinG: 18, fatG: 42, carbsG: 29 }, pieceG: 15 },

  // Milchprodukte
  { key: "fruchtjoghurt", label: "Fruchtjoghurt", aliases: ["fruchtjoghurt", "fruchtjogurt"], per100: { kcal: 95, proteinG: 3.5, fatG: 2.8, carbsG: 14 }, pieceG: 150 },
  { key: "kefir", label: "Kefir", aliases: ["kefir"], per100: { kcal: 48, proteinG: 3.3, fatG: 1.5, carbsG: 4 }, pieceG: 250, fluessig: true },
  { key: "buttermilch", label: "Buttermilch", aliases: ["buttermilch"], per100: { kcal: 37, proteinG: 3.4, fatG: 0.5, carbsG: 4 }, pieceG: 250, fluessig: true },
  { key: "emmentaler", label: "Emmentaler", aliases: ["emmentaler", "bergkäse", "gruyère", "gruyere", "allgäuer"], per100: { kcal: 382, proteinG: 28.5, fatG: 29, carbsG: 0 }, pieceG: 25 },
  { key: "camembert", label: "Camembert", aliases: ["camembert", "brie"], per100: { kcal: 300, proteinG: 19.8, fatG: 24, carbsG: 0.5 }, pieceG: 30 },
  { key: "edamer", label: "Edamer", aliases: ["edamer", "tilsiter", "butterkäse", "maasdamer"], per100: { kcal: 330, proteinG: 25, fatG: 25, carbsG: 0 }, pieceG: 25 },
  { key: "halloumi", label: "Halloumi", aliases: ["halloumi", "grillkäse"], per100: { kcal: 321, proteinG: 21, fatG: 25, carbsG: 2 }, pieceG: 50 },
  { key: "ricotta", label: "Ricotta", aliases: ["ricotta"], per100: { kcal: 174, proteinG: 11.3, fatG: 13, carbsG: 3 }, pieceG: 50 },
  { key: "milchreis", label: "Milchreis", aliases: ["milchreis", "reisbrei"], per100: { kcal: 120, proteinG: 3.3, fatG: 3.2, carbsG: 19.5 }, pieceG: 200, state: "zubereitet" },

  // Fleisch, Fisch, Aufschnitt
  { key: "putenaufschnitt", label: "Putenaufschnitt", aliases: ["putenaufschnitt", "putenbrust aufschnitt", "putenbrustaufschnitt", "hähnchenaufschnitt", "geflügelaufschnitt", "putenschinken"], per100: { kcal: 95, proteinG: 17.5, fatG: 1.8, carbsG: 1.5 }, pieceG: 15 },
  { key: "lyoner", label: "Fleischwurst", aliases: ["lyoner", "fleischwurst", "jagdwurst", "mortadella", "bierschinken"], per100: { kcal: 280, proteinG: 11, fatG: 25, carbsG: 1 }, pieceG: 20 },
  { key: "leberwurst", label: "Leberwurst", aliases: ["leberwurst", "streichwurst", "teewurst"], per100: { kcal: 326, proteinG: 12, fatG: 30, carbsG: 1 }, pieceG: 25 },
  { key: "kabeljau", label: "Kabeljau", aliases: ["kabeljau", "dorsch", "pangasius", "zander", "weißfisch"], per100: { kcal: 82, proteinG: 17.8, fatG: 0.7, carbsG: 0 }, pieceG: 150, state: "roh" },
  { key: "seelachs", label: "Seelachs", aliases: ["seelachs", "köhler", "alaska seelachs"], per100: { kcal: 81, proteinG: 18.3, fatG: 0.9, carbsG: 0 }, pieceG: 150, state: "roh" },
  { key: "forelle", label: "Forelle", aliases: ["forelle", "lachsforelle", "dorade", "wolfsbarsch"], per100: { kcal: 119, proteinG: 19.5, fatG: 4.3, carbsG: 0 }, pieceG: 150, state: "roh" },
  { key: "raeucherlachs", label: "Räucherlachs", aliases: ["räucherlachs", "lachs geräuchert", "graved lachs"], per100: { kcal: 190, proteinG: 21, fatG: 12, carbsG: 0.3 }, pieceG: 50 },
  { key: "ravioli", label: "Ravioli", aliases: ["ravioli", "dosenravioli", "tortellini"], per100: { kcal: 90, proteinG: 3.5, fatG: 2, carbsG: 14 }, pieceG: 400, state: "zubereitet" },

  // Gemüse, Saucen, Suppen
  { key: "tomatensauce", label: "Tomatensauce", aliases: ["tomatensauce", "tomatensoße", "tomatensosse", "pastasauce", "pastasoße", "sugo", "passierte tomaten"], per100: { kcal: 50, proteinG: 1.5, fatG: 1.5, carbsG: 7 }, pieceG: 120 },
  { key: "pesto", label: "Pesto", aliases: ["pesto"], per100: { kcal: 450, proteinG: 5, fatG: 45, carbsG: 3 }, pieceG: 20 },
  { key: "gemuese", label: "Gemüse", aliases: ["gemüse", "mischgemüse", "tk gemüse", "gemüsepfanne", "wokgemüse", "gemüsemix", "ofengemüse"], per100: { kcal: 40, proteinG: 2.5, fatG: 0.4, carbsG: 6 }, pieceG: 150 },
  { key: "blumenkohl", label: "Blumenkohl", aliases: ["blumenkohl", "romanesco"], per100: { kcal: 25, proteinG: 2.5, fatG: 0.3, carbsG: 2.3 }, pieceG: 150 },
  { key: "kohlrabi", label: "Kohlrabi", aliases: ["kohlrabi"], per100: { kcal: 27, proteinG: 1.7, fatG: 0.1, carbsG: 4.8 }, pieceG: 150 },
  { key: "aubergine", label: "Aubergine", aliases: ["aubergine", "auberginen"], per100: { kcal: 24, proteinG: 1, fatG: 0.2, carbsG: 3 }, pieceG: 200 },
  { key: "kuerbis", label: "Kürbis", aliases: ["kürbis", "hokkaido", "butternut"], per100: { kcal: 28, proteinG: 1.1, fatG: 0.1, carbsG: 5.5 }, pieceG: 200 },
  { key: "erbsen", label: "Erbsen", aliases: ["erbsen", "erbse"], per100: { kcal: 81, proteinG: 5.4, fatG: 0.4, carbsG: 12.5 }, pieceG: 100 },
  { key: "gruene_bohnen", label: "Grüne Bohnen", aliases: ["grüne bohnen", "buschbohnen", "brechbohnen"], per100: { kcal: 31, proteinG: 1.8, fatG: 0.2, carbsG: 5 }, pieceG: 150 },
  { key: "spargel", label: "Spargel", aliases: ["spargel"], per100: { kcal: 20, proteinG: 2.2, fatG: 0.1, carbsG: 2 }, pieceG: 250 },
  { key: "lauch", label: "Lauch", aliases: ["lauch", "porree"], per100: { kcal: 30, proteinG: 2.1, fatG: 0.3, carbsG: 3.2 }, pieceG: 100 },
  { key: "rote_bete", label: "Rote Bete", aliases: ["rote bete", "rote beete"], per100: { kcal: 43, proteinG: 1.6, fatG: 0.2, carbsG: 8.8 }, pieceG: 100 },
  { key: "radieschen", label: "Radieschen", aliases: ["radieschen", "rettich"], per100: { kcal: 15, proteinG: 1, fatG: 0.1, carbsG: 2 }, pieceG: 50 },
  { key: "rotkohl", label: "Rotkohl", aliases: ["rotkohl", "blaukraut", "weißkohl", "weisskohl", "wirsing", "kraut"], per100: { kcal: 27, proteinG: 1.5, fatG: 0.2, carbsG: 4 }, pieceG: 150 },
  { key: "oliven", label: "Oliven", aliases: ["oliven", "olive"], per100: { kcal: 145, proteinG: 1, fatG: 15, carbsG: 1 }, pieceG: 4 },
  { key: "kuerbissuppe", label: "Kürbissuppe", aliases: ["kürbissuppe", "kürbiscremesuppe"], per100: { kcal: 55, proteinG: 1.2, fatG: 3, carbsG: 5.5 }, pieceG: 300, fluessig: true, state: "zubereitet" },
  { key: "gemuesesuppe", label: "Gemüsesuppe", aliases: ["gemüsesuppe", "gemüsecremesuppe", "minestrone", "suppe"], per100: { kcal: 35, proteinG: 1, fatG: 1, carbsG: 5 }, pieceG: 300, fluessig: true, state: "zubereitet" },
  { key: "tomatensuppe", label: "Tomatensuppe", aliases: ["tomatensuppe", "tomatencremesuppe"], per100: { kcal: 45, proteinG: 1.3, fatG: 2, carbsG: 5.5 }, pieceG: 300, fluessig: true, state: "zubereitet" },
  { key: "huehnersuppe", label: "Hühnersuppe", aliases: ["hühnersuppe", "hühnerbrühe", "nudelsuppe", "brühe"], per100: { kcal: 40, proteinG: 3, fatG: 1.5, carbsG: 3.5 }, pieceG: 300, fluessig: true, state: "zubereitet" },

  // Brot, Getreide, Frühstück
  { key: "dinkelbrot", label: "Dinkelbrot", aliases: ["dinkelbrot", "dinkelvollkornbrot", "körnerbrot", "mehrkornbrot"], per100: { kcal: 225, proteinG: 8, fatG: 1.8, carbsG: 41 }, pieceG: 45 },
  { key: "baguette", label: "Baguette", aliases: ["baguette", "weißbrot", "weissbrot"], per100: { kcal: 265, proteinG: 9, fatG: 1.5, carbsG: 53 }, pieceG: 30 },
  { key: "ciabatta", label: "Ciabatta", aliases: ["ciabatta", "fladenbrot", "pita", "naan"], per100: { kcal: 270, proteinG: 9, fatG: 3, carbsG: 50 }, pieceG: 80 },
  { key: "laugenbroetchen", label: "Laugenbrötchen", aliases: ["laugenbrötchen", "laugenstange", "laugenweckle", "laugenstangen"], per100: { kcal: 295, proteinG: 9, fatG: 5, carbsG: 52 }, pieceG: 70 },
  { key: "porridge", label: "Porridge", aliases: ["porridge", "haferbrei"], per100: { kcal: 90, proteinG: 3.8, fatG: 3, carbsG: 12.5 }, pieceG: 300, state: "zubereitet" },
  { key: "overnight_oats", label: "Overnight Oats", aliases: ["overnight oats", "overnight oat", "oats"], per100: { kcal: 130, proteinG: 5.5, fatG: 4.5, carbsG: 17 }, pieceG: 300, state: "zubereitet" },
  { key: "granola", label: "Granola", aliases: ["granola", "knuspermüsli", "crunchy müsli"], per100: { kcal: 450, proteinG: 10, fatG: 18, carbsG: 60 }, pieceG: 40 },
  { key: "couscous", label: "Couscous", aliases: ["couscous", "bulgur"], per100: { kcal: 112, proteinG: 3.8, fatG: 0.2, carbsG: 23 }, pieceG: 200, state: "gekocht" },
  { key: "quinoa", label: "Quinoa", aliases: ["quinoa"], per100: { kcal: 120, proteinG: 4.4, fatG: 1.9, carbsG: 21 }, pieceG: 150, state: "gekocht" },

  // Süßes und Snacks
  { key: "snickers", label: "Snickers", aliases: ["snickers"], per100: { kcal: 488, proteinG: 9, fatG: 24, carbsG: 60 }, pieceG: 50 },
  { key: "mars", label: "Mars", aliases: ["mars", "mars riegel"], per100: { kcal: 449, proteinG: 4, fatG: 17, carbsG: 70 }, pieceG: 51 },
  { key: "twix", label: "Twix", aliases: ["twix"], per100: { kcal: 495, proteinG: 5, fatG: 24, carbsG: 64 }, pieceG: 50 },
  { key: "bueno", label: "Kinder Bueno", aliases: ["kinder bueno", "bueno"], per100: { kcal: 572, proteinG: 9, fatG: 36, carbsG: 52 }, pieceG: 43 },
  { key: "schokoriegel", label: "Schokoriegel", aliases: ["schokoriegel", "schoko riegel"], per100: { kcal: 480, proteinG: 6, fatG: 22, carbsG: 64 }, pieceG: 45 },
  { key: "kuchen", label: "Kuchen", aliases: ["kuchen", "torte", "tortenstück", "kuchenstück"], per100: { kcal: 340, proteinG: 4.5, fatG: 15, carbsG: 46 }, pieceG: 100, state: "zubereitet" },
  { key: "kekse", label: "Kekse", aliases: ["keks", "kekse", "plätzchen", "cookie", "cookies"], per100: { kcal: 450, proteinG: 6, fatG: 18, carbsG: 66 }, pieceG: 12 },
  { key: "popcorn", label: "Popcorn", aliases: ["popcorn"], per100: { kcal: 450, proteinG: 9, fatG: 22, carbsG: 52 }, pieceG: 50 },
  { key: "salzstangen", label: "Salzstangen", aliases: ["salzstangen", "salzstange", "salzgebäck", "salzbrezeln"], per100: { kcal: 380, proteinG: 10, fatG: 3, carbsG: 76 }, pieceG: 30 },
  { key: "erdnussflips", label: "Erdnussflips", aliases: ["erdnussflips", "flips"], per100: { kcal: 490, proteinG: 13, fatG: 25, carbsG: 55 }, pieceG: 30 },

  // Getränke
  { key: "bier", label: "Bier", aliases: ["bier", "pils", "weizen", "weizenbier", "helles", "export", "lager"], per100: { kcal: 43, proteinG: 0.4, fatG: 0, carbsG: 3.1 }, alkoholG: 3.8, pieceG: 500, fluessig: true },
  { key: "radler", label: "Radler", aliases: ["radler", "alster", "shandy"], per100: { kcal: 40, proteinG: 0.2, fatG: 0, carbsG: 7.2 }, alkoholG: 2, pieceG: 500, fluessig: true },
  { key: "bier_alkoholfrei", label: "Alkoholfreies Bier", aliases: ["alkoholfreies bier", "alkoholfreies weizen", "bier alkoholfrei"], per100: { kcal: 25, proteinG: 0.4, fatG: 0, carbsG: 5.3 }, pieceG: 500, fluessig: true },
  { key: "rotwein", label: "Rotwein", aliases: ["rotwein", "rotwein trocken"], per100: { kcal: 82, proteinG: 0.1, fatG: 0, carbsG: 2.6 }, alkoholG: 8.5, pieceG: 150, glasG: 150, fluessig: true },
  { key: "weisswein", label: "Weißwein", aliases: ["weißwein", "weisswein", "wein", "rosé", "rose wein", "sekt", "prosecco"], per100: { kcal: 75, proteinG: 0.1, fatG: 0, carbsG: 2.5 }, alkoholG: 8.2, pieceG: 150, glasG: 150, fluessig: true },
  { key: "spirituose", label: "Spirituose", aliases: ["spirituose", "spirituosen", "wodka", "vodka", "whisky", "whiskey", "gin", "rum", "schnaps", "korn", "tequila", "kurzer"], per100: { kcal: 230, proteinG: 0, fatG: 0, carbsG: 0 }, alkoholG: 31.6, pieceG: 40, fluessig: true },
  { key: "sojadrink", label: "Sojadrink", aliases: ["sojadrink", "sojamilch", "soja drink"], per100: { kcal: 38, proteinG: 3.3, fatG: 1.8, carbsG: 0.5 }, pieceG: 250, fluessig: true },
  { key: "mandeldrink", label: "Mandeldrink", aliases: ["mandeldrink", "mandelmilch", "reisdrink", "kokosdrink"], per100: { kcal: 24, proteinG: 0.5, fatG: 1.1, carbsG: 3 }, pieceG: 250, fluessig: true },
  { key: "limonade", label: "Limonade", aliases: ["limo", "limonade", "fanta", "sprite", "spezi", "brause", "7up"], per100: { kcal: 42, proteinG: 0, fatG: 0, carbsG: 10.5 }, pieceG: 330, fluessig: true },
  { key: "eistee", label: "Eistee", aliases: ["eistee", "ice tea", "icetea", "lipton"], per100: { kcal: 30, proteinG: 0, fatG: 0, carbsG: 7.5 }, pieceG: 330, fluessig: true },
  { key: "energydrink", label: "Energydrink", aliases: ["energydrink", "energy drink", "red bull", "redbull"], per100: { kcal: 45, proteinG: 0.2, fatG: 0, carbsG: 11 }, pieceG: 250, fluessig: true },
  { key: "weihnachtsplaetzchen", label: "Weihnachtsplätzchen", aliases: ["weihnachtsplätzchen", "vanillekipferl", "zimtstern", "zimtsterne", "spritzgebäck", "weihnachtskekse"], per100: { kcal: 480, proteinG: 7, fatG: 26, carbsG: 54 }, pieceG: 12 },
  { key: "lebkuchen", label: "Lebkuchen", aliases: ["lebkuchen", "elisenlebkuchen"], per100: { kcal: 400, proteinG: 6, fatG: 11, carbsG: 68 }, pieceG: 40 },
  { key: "stollen", label: "Christstollen", aliases: ["stollen", "christstollen", "butterstollen"], per100: { kcal: 400, proteinG: 6, fatG: 18, carbsG: 53 }, pieceG: 60 },
  { key: "bolognesesosse", label: "Bolognesesoße", aliases: ["bolognesesoße", "bolognesesauce", "bolognese soße", "bolognese sauce", "hackfleischsoße"], per100: { kcal: 110, proteinG: 7, fatG: 7, carbsG: 5 }, pieceG: 180 },
  { key: "smoothie", label: "Smoothie", aliases: ["smoothie"], per100: { kcal: 60, proteinG: 0.8, fatG: 0.3, carbsG: 13 }, pieceG: 250, fluessig: true },
];

/**
 * Zusätzliche Suchwörter für Einträge, die es schon gibt. Eigene Datei statt
 * Änderung der Zeilen oben: so bleibt jede Zeile, die jemand gegen den BLS
 * geprüft hat, wie sie ist.
 */
export const ALIAS_ZUSATZ: Record<string, string[]> = {
  haehnchenbrust: ["hühnchen", "hühnerfleisch", "hähnchenschnitzel", "hähnchenfilet", "chicken breast", "hähnchenschenkel"],
  putenbrust: ["putenschnitzel", "putenfilet", "putensteak"],
  lachs: ["lachsfilet"],
  pizza: ["pizzen"],
  bier: ["biere"],
  mischbrot: ["roggenbrot", "roggenmischbrot", "bauernbrot"],
  nudeln_gekocht: ["vollkornnudeln", "vollkornspaghetti", "reisnudeln", "tagliatelle", "fusilli", "makkaroni", "rigatoni", "farfalle", "bandnudeln", "linguine"],
  reis_gekocht: ["vollkornreis", "jasminreis", "basmatireis", "naturreis", "langkornreis"],
  kartoffeln: ["pellkartoffeln", "ofenkartoffeln", "backkartoffeln"],
  haferflocken: ["haferflocken zart", "kernige haferflocken"],
  magerquark: ["speisequark", "quark mager"],
  linseneintopf: ["linsensuppe"],
  kaffee: ["tee", "kräutertee", "grüner tee", "schwarzer tee"],
};

/**
 * Die übliche Portion für Posten ohne Menge: "Kaffee mit Milch", "Reis mit
 * Hähnchen und Gemüse". Vorher blieben sie offen, und der Nutzer sollte jede
 * Menge nachliefern, die er beim Essen nicht gewogen hat. Die Antwort nennt
 * die angenommene Menge, und eine genannte Menge schlägt sie immer.
 */
export const PORTIONEN: Record<string, number> = {
  haehnchenbrust: 150, putenbrust: 150, rinderhack: 150, putenhack: 150, lachs: 150, thunfisch: 140,
  magerquark: 250, skyr: 150, huettenkaese: 200, griechischer_joghurt: 150, naturjoghurt: 150,
  honig: 10, milch: 50, haferdrink: 250, haferflocken: 50, express_reis: 125, reis_gekocht: 180,
  nudeln_gekocht: 200, kartoffeln: 250, suesskartoffel: 200, beeren: 100, brokkoli: 150, gurke: 150,
  olivenoel: 10, mandeln: 30, erdnussbutter: 20, linsen: 150, kichererbsen: 100, tofu: 125,
  spaetzle: 200, bratkartoffeln: 250, kartoffelpueree: 200, gnocchi: 200, gulasch: 300,
  schweinebraten: 200, chili_con_carne: 400, hummus: 40, gummibaerchen: 30, chips: 30, muesli: 60,
  cornflakes: 40, frischkaese: 20, feta: 50, parmesan: 10, sahne: 50, speck: 20, rindersteak: 200,
  schweinefilet: 150, garnelen: 150, weintrauben: 100, blattsalat: 80, champignons: 100,
  zucchini: 200, spinat: 150, mais: 100,
};

/**
 * Ein einzelnes Stück, wenn gezählt wird: "5 Kartoffeln", "10 Mandeln". Vorher
 * galt je Stück eine ganze Portion, fünf Kartoffeln waren 1250 g. Mandel,
 * Traube und Champignon nach USDA FoodData Central, der Rest sind Annahmen der App.
 */
export const STUECK_G: Record<string, number> = {
  kartoffeln: 90, salzkartoffeln: 90, mandeln: 1.2, walnuesse: 5, cashews: 1.6, weintrauben: 5, champignons: 18,
  erdbeeren: 14, garnelen: 12, gummibaerchen: 2.3, chips: 2, gnocchi: 8,
};

/** Posten, die Flüssigkeit sind, auch wenn die Zeile es nicht sagt. */
export const FLUESSIG_ZUSATZ = ["milch", "haferdrink", "sahne"];

/**
 * Milch ohne Menge hängt am Satz: auf Müsli oder Haferflocken sind es rund
 * 200 ml, im Kaffee ein Schuss. Das gilt nur, wenn der Posten davor eines der
 * Getreide war.
 */
const BROT = ["vollkornbrot", "brot", "dinkelbrot", "eiweissbrot_pur", "toastbrot", "toast", "broetchen", "brot_toast_voll", "roggenbrot", "sauerteigbrot", "bagel", "knaeckebrot"];
export const KONTEXT_PORTION: Record<string, { nach: string[]; g: number }> = {
  // Auf dem Brot liegt eine Scheibe und keine ganze Putenbrust.
  haehnchenbrust: { nach: BROT, g: 40 }, putenbrust: { nach: BROT, g: 40 }, lachs: { nach: BROT, g: 50 }, thunfisch: { nach: BROT, g: 60 },
  milch: { nach: ["haferflocken", "muesli", "cornflakes", "granola", "porridge", "overnight_oats"], g: 200 },
  haferdrink: { nach: ["haferflocken", "muesli", "cornflakes", "granola", "porridge", "overnight_oats"], g: 200 },
};
