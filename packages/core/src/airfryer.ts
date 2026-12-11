/**
 * Airfryer Fassungen für Rezepte aus dem Familienbuch.
 *
 * Ausgewählt sind Rezepte, bei denen der Teil, der sonst in Pfanne oder Ofen
 * liegt, im Airfryer gelingt: Fleisch, Fisch, Garnelen, Tofu, Kartoffeln und
 * Gemüse. Nicht dabei sind Suppen, Saucen, Eintöpfe und alles, was Flüssigkeit
 * braucht. Teile, die weiter in Topf oder Pfanne laufen (Reis, Nudeln, Sauce),
 * stehen im Rezept unverändert.
 *
 * Die Werte sind Richtwerte aus der üblichen Praxis für einen Korb mit rund 4
 * bis 5 Litern, keine Messung und keine Herstellerangabe. Geräte unterscheiden
 * sich in Leistung und Luftführung, deshalb steht der Hinweis dabei, früher
 * nachzusehen. Die Mengen im Rezept sind für alle am Tisch gerechnet: was nicht
 * in einer Lage in den Korb passt, wird in zwei Durchgängen gegart.
 *
 * Geflügel: Kerntemperatur mindestens 74 °C (USDA, 165 °F). Das ist die
 * strengere der gängigen Angaben, und sie gilt hier für alle Fassungen.
 */

export type AirfryerModus = "Air Fry" | "Backen";

export interface AirfryerStufe {
  /** Was in den Korb kommt, kurz. */
  was: string;
  grad: number;
  /** Dauer als Text, damit Spannen wie "8 bis 10" stehen bleiben. */
  min: string;
  modus: AirfryerModus;
}

export interface AirfryerAnleitung {
  stufen: AirfryerStufe[];
  /** Die ganze Anleitung für diese Fassung, auch die Teile ausserhalb des Airfryers. */
  schritte: string[];
  tipp?: string;
}

export const AIRFRYER_HINWEIS =
  "Richtwerte für einen Korb mit 4 bis 5 Litern. Geräte unterscheiden sich, sieh deshalb ein bis zwei Minuten früher nach. Der Korb darf nicht überladen sein, sonst wird nichts knusprig. Air Fry ist der Heißluft Modus, Backen die sanftere Stufe für Teig und Käse. Hat dein Gerät keine Modi, nimm Temperatur und Zeit.";

export const GEFLUEGEL_HINWEIS = "Geflügel muss innen durch sein, Kerntemperatur mindestens 74 °C. Ohne Thermometer: Das Fleisch ist innen nicht mehr rosa, und der Saft läuft klar.";

const VORHEIZEN = "Airfryer 3 Minuten vorheizen.";

export const AIRFRYER: Record<string, AirfryerAnleitung> = {
  "lachs-kartoffeln": {
    stufen: [
      { was: "Kartoffeln, halbiert", grad: 200, min: "15", modus: "Air Fry" },
      { was: "Lachs dazu, Haut unten", grad: 200, min: "8 bis 10", modus: "Air Fry" },
    ],
    schritte: [
      `${VORHEIZEN} Kartoffeln halbieren und mit Öl und Salz mischen.`,
      "Kartoffeln mit der Schnittfläche nach unten in den Korb legen und bei 200 Grad 15 Minuten garen.",
      "Lachs mit der Haut nach unten dazulegen und weitere 8 bis 10 Minuten garen, bis er sich mit der Gabel teilen lässt.",
      "Spinat in einer Pfanne zusammenfallen lassen und dazu servieren.",
    ],
  },
  "suesskartoffel-bowl": {
    stufen: [
      { was: "Süßkartoffelwürfel, 2 cm", grad: 200, min: "18 bis 20", modus: "Air Fry" },
      { was: "Hähnchenwürfel, ab Minute 10", grad: 200, min: "8 bis 10", modus: "Air Fry" },
    ],
    schritte: [
      `${VORHEIZEN} Süßkartoffel in 2 cm Würfel schneiden, mit Öl und Salz mischen und bei 200 Grad garen. Nach der Hälfte schütteln.`,
      "Hähnchen in 2 cm Würfel schneiden, würzen und nach 10 Minuten zu den Süßkartoffeln in den Korb geben. 8 bis 10 Minuten mitgaren.",
      "Brokkoli dämpfen oder die letzten 6 Minuten im Korb mitgaren.",
      "In einer Schale mit Avocado anrichten.",
    ],
    tipp: GEFLUEGEL_HINWEIS,
  },
  "airfryer-haehnchen": {
    stufen: [
      { was: "Kartoffelspalten", grad: 200, min: "15", modus: "Air Fry" },
      { was: "Hähnchenbrust dazu", grad: 200, min: "15", modus: "Air Fry" },
    ],
    schritte: [
      `${VORHEIZEN} Kartoffeln in Spalten schneiden, mit der Hälfte des Öls und Salz mischen und bei 200 Grad 15 Minuten garen.`,
      "Hähnchen würzen, mit dem restlichen Öl einreiben, dazulegen und 15 Minuten mitgaren. Nach der Hälfte wenden.",
      "Gurke hobeln und mit Joghurt, Salz und Dill mischen.",
    ],
    tipp: GEFLUEGEL_HINWEIS,
  },
  "haehnchen-mozzarella-airfryer": {
    stufen: [{ was: "Gefüllte Hähnchenbrust", grad: 190, min: "18", modus: "Air Fry" }],
    schritte: [
      `${VORHEIZEN} Hähnchenbrust der Länge nach einschneiden, salzen und pfeffern.`,
      "Tomatenscheiben und Mozzarella in die Tasche legen, bei Bedarf mit einem Zahnstocher schliessen.",
      "Bei 190 Grad etwa 18 Minuten garen, nach der Hälfte wenden, bis das Fleisch innen durch ist.",
      "Mit dem Salat servieren.",
    ],
    tipp: GEFLUEGEL_HINWEIS,
  },
  "suesskartoffel-pommes-dip": {
    stufen: [{ was: "Süßkartoffel Stifte", grad: 200, min: "18 bis 22", modus: "Air Fry" }],
    schritte: [
      `${VORHEIZEN} Süßkartoffeln schälen und in Stifte schneiden.`,
      "Mit Öl, Paprika und Salz mischen und in einer Lage in den Korb geben.",
      "Bei 200 Grad 18 bis 22 Minuten garen, nach der Hälfte schütteln. Bei grösseren Mengen in zwei Durchgängen.",
      "Quark mit Knoblauch, Salz, Pfeffer und Schnittlauch verrühren und dazu servieren.",
    ],
    tipp: "Dünne Stifte werden knuspriger als dicke. Vorher kurz mit Küchenpapier trocken tupfen.",
  },
  "kabeljau-ofenkartoffeln": {
    stufen: [
      { was: "Kartoffelwürfel, 2 cm", grad: 200, min: "15", modus: "Air Fry" },
      { was: "Kabeljau und Tomaten dazu", grad: 180, min: "10 bis 12", modus: "Air Fry" },
    ],
    schritte: [
      `${VORHEIZEN} Kartoffeln würfeln, mit Öl und Rosmarin mischen und bei 200 Grad 15 Minuten garen. Einmal schütteln.`,
      "Fisch mit Zitronensaft, Salz und Pfeffer würzen.",
      "Temperatur auf 180 Grad senken. Fisch und halbierte Tomaten zu den Kartoffeln legen und 10 bis 12 Minuten garen, bis der Fisch sich teilen lässt.",
    ],
  },
  "haehnchen-reis-brokkoli": {
    stufen: [
      { was: "Hähnchenstreifen", grad: 190, min: "8 bis 10", modus: "Air Fry" },
      { was: "Brokkoliröschen, ab Minute 3", grad: 190, min: "6 bis 7", modus: "Air Fry" },
    ],
    schritte: [
      `${VORHEIZEN} Reis nach Packung kochen.`,
      "Hähnchen in Streifen schneiden, mit Öl mischen und bei 190 Grad 8 bis 10 Minuten garen. Nach der Hälfte schütteln.",
      "Brokkoliröschen mit etwas Öl mischen und nach 3 Minuten dazugeben.",
      "Mit Sojasauce beträufeln und mit dem Reis servieren.",
    ],
    tipp: GEFLUEGEL_HINWEIS,
  },
  "puten-wrap": {
    stufen: [{ was: "Putenstreifen", grad: 190, min: "8 bis 10", modus: "Air Fry" }],
    schritte: [
      `${VORHEIZEN} Pute in Streifen schneiden, mit Öl, Salz und Pfeffer mischen und bei 190 Grad 8 bis 10 Minuten garen. Nach der Hälfte schütteln.`,
      "Joghurt mit Salz, Pfeffer und etwas Knoblauch verrühren.",
      "Wraps mit Salat, Tomate, Pute und Sauce füllen und einrollen.",
    ],
    tipp: GEFLUEGEL_HINWEIS,
  },
  "tomaten-pasta-haehnchen": {
    stufen: [{ was: "Hähnchenwürfel", grad: 190, min: "8 bis 10", modus: "Air Fry" }],
    schritte: [
      `${VORHEIZEN} Nudeln kochen.`,
      "Hähnchen würfeln, mit Öl, Salz und Pfeffer mischen und bei 190 Grad 8 bis 10 Minuten garen. Nach der Hälfte schütteln.",
      "Die Zwiebel in Öl andünsten, Passata dazu, würzen und zehn Minuten köcheln.",
      "Hähnchen und Nudeln unterheben und Parmesan darüber reiben.",
    ],
    tipp: GEFLUEGEL_HINWEIS,
  },
  "haehnchen-curry-reis": {
    stufen: [{ was: "Hähnchenwürfel, mit Curry", grad: 190, min: "10", modus: "Air Fry" }],
    schritte: [
      `${VORHEIZEN} Reis kochen.`,
      "Hähnchen würfeln und mit Öl und einem Teelöffel Currypulver mischen. Bei 190 Grad 10 Minuten garen, nach der Hälfte schütteln.",
      "Zwiebel und Paprika in der Pfanne in Öl anbraten, Kochsahne und einen Schluck Wasser dazu.",
      "Hähnchen unterrühren, fünf Minuten köcheln und mit dem Reis servieren.",
    ],
    tipp: GEFLUEGEL_HINWEIS,
  },
  "mexikanische-haehnchen-bowl": {
    stufen: [{ was: "Hähnchenwürfel, gewürzt", grad: 190, min: "8 bis 10", modus: "Air Fry" }],
    schritte: [
      `${VORHEIZEN} Reis kochen.`,
      "Hähnchen würfeln, mit Öl, Paprika, Kreuzkümmel und Chili mischen und bei 190 Grad 8 bis 10 Minuten garen. Nach der Hälfte schütteln.",
      "Bohnen und Mais in einem kleinen Topf kurz erwärmen.",
      "Alles in eine Schale, mit Paprika, Tomaten und etwas Limette toppen.",
    ],
    tipp: GEFLUEGEL_HINWEIS,
  },
  "couscous-haehnchen-salat": {
    stufen: [{ was: "Hähnchenstreifen", grad: 190, min: "8 bis 10", modus: "Air Fry" }],
    schritte: [
      `${VORHEIZEN} Couscous mit der gleichen Menge kochendem Wasser übergiessen und fünf Minuten quellen lassen.`,
      "Hähnchen in Streifen schneiden, mit Öl, Salz und Pfeffer mischen und bei 190 Grad 8 bis 10 Minuten garen. Nach der Hälfte schütteln.",
      "Gurke und Tomate würfeln, alles mit Feta, Öl und Zitrone mischen.",
    ],
    tipp: GEFLUEGEL_HINWEIS,
  },
  "pute-mediterran-reis": {
    stufen: [{ was: "Putenstreifen und Gemüse", grad: 180, min: "12 bis 15", modus: "Air Fry" }],
    schritte: [
      `${VORHEIZEN} Reis nach Packung kochen.`,
      "Pute in Streifen schneiden und würzen. Gemüse in mundgerechte Stücke schneiden. Beides mit Öl mischen.",
      "Bei 180 Grad 12 bis 15 Minuten garen, dabei zwei bis dreimal schütteln, bis das Gemüse weich ist.",
      "Alles zusammen mit dem Reis anrichten.",
    ],
    tipp: GEFLUEGEL_HINWEIS,
  },
  "tofu-pfanne": {
    stufen: [
      { was: "Tofuwürfel", grad: 200, min: "8", modus: "Air Fry" },
      { was: "Gemüse dazu", grad: 200, min: "6", modus: "Air Fry" },
    ],
    schritte: [
      `${VORHEIZEN} Reis nach Packung kochen.`,
      "Tofu gut ausdrücken, in 2 cm Würfel schneiden und mit Öl mischen. Bei 200 Grad 8 Minuten garen, einmal schütteln.",
      "Gemüse mit etwas Öl mischen, zum Tofu geben und 6 Minuten mitgaren.",
      "Mit Sojasauce beträufeln und mit dem Reis servieren.",
    ],
    tipp: "Je trockener der Tofu, desto knuspriger. Zehn Minuten mit einem Gewicht beschwert abtropfen lassen.",
  },
  "garnelen-nudeln": {
    stufen: [
      { was: "Zucchinischeiben", grad: 190, min: "8 bis 10", modus: "Air Fry" },
      { was: "Garnelen und Tomaten dazu", grad: 190, min: "4 bis 5", modus: "Air Fry" },
    ],
    schritte: [
      `${VORHEIZEN} Nudeln kochen.`,
      "Zucchini in Scheiben schneiden, mit Öl mischen und bei 190 Grad 8 bis 10 Minuten garen.",
      "Halbierte Tomaten und Garnelen dazugeben und 4 bis 5 Minuten garen, bis die Garnelen rosa sind.",
      "Mit den Nudeln mischen, salzen und pfeffern.",
    ],
  },
  "garnelen-reispfanne": {
    stufen: [
      { was: "Paprikastreifen", grad: 190, min: "6 bis 8", modus: "Air Fry" },
      { was: "Garnelen dazu", grad: 190, min: "4 bis 5", modus: "Air Fry" },
    ],
    schritte: [
      `${VORHEIZEN} Reis kochen, gern vom Vortag.`,
      "Paprika in Streifen mit Öl mischen und bei 190 Grad 6 bis 8 Minuten garen.",
      "Garnelen dazugeben und 4 bis 5 Minuten garen, bis sie rosa sind.",
      "Reis und Mais in einer Schüssel unterheben und mit Sojasauce ablöschen.",
    ],
  },
  "lachs-reis-bowl": {
    stufen: [{ was: "Lachsfilet, Haut unten", grad: 180, min: "8 bis 10", modus: "Air Fry" }],
    schritte: [
      `${VORHEIZEN} Reis kochen.`,
      "Lachs mit Salz und Pfeffer würzen, mit der Haut nach unten in den Korb legen und bei 180 Grad 8 bis 10 Minuten garen.",
      "Gurke und Avocado in Scheiben schneiden.",
      "Alles auf dem Reis anrichten und mit Sojasauce beträufeln.",
    ],
  },
  "hack-kartoffel-pfanne": {
    stufen: [{ was: "Kartoffelwürfel, 1,5 cm", grad: 200, min: "15 bis 18", modus: "Air Fry" }],
    schritte: [
      `${VORHEIZEN} Kartoffeln in 1,5 cm Würfel schneiden, mit Öl und Salz mischen und bei 200 Grad 15 bis 18 Minuten garen. Zweimal schütteln.`,
      "Währenddessen Zwiebel und Paprika in der Pfanne in Öl anbraten.",
      "Hack dazugeben und braten, bis es durch ist, kräftig würzen.",
      "Die Kartoffeln unterheben und sofort servieren.",
    ],
    tipp: "Das Hack bleibt in der Pfanne. Im Korb würde das Fett die Kartoffeln weich machen.",
  },
  "bauernfruehstueck": {
    stufen: [{ was: "Kartoffelscheiben, 3 mm", grad: 200, min: "12 bis 14", modus: "Air Fry" }],
    schritte: [
      `${VORHEIZEN} Kartoffeln in dünne Scheiben schneiden, mit Öl und Salz mischen und bei 200 Grad 12 bis 14 Minuten garen. Nach der Hälfte schütteln.`,
      "Zwiebel in der Pfanne in Öl anbraten, Spinat unterheben.",
      "Kartoffeln dazugeben, verquirlte Eier darüber, stocken lassen, salzen und pfeffern.",
    ],
  },
  "kartoffeln-quark-lachs": {
    stufen: [{ was: "Kartoffeln, ganz, mittelgroß", grad: 200, min: "35 bis 40", modus: "Air Fry" }],
    schritte: [
      `${VORHEIZEN} Kartoffeln waschen, mehrfach mit der Gabel einstechen, mit Öl und Salz einreiben.`,
      "Bei 200 Grad 35 bis 40 Minuten garen, nach der Hälfte wenden. Sie sind fertig, wenn ein Messer ohne Widerstand hineingleitet.",
      "Quark mit Dill, fein gewürfelter Gurke, Salz, Pfeffer und Zitrone verrühren.",
      "Kartoffeln aufschneiden, Quark darauf, Lachs dazu legen.",
    ],
    tipp: "Aus Pellkartoffeln werden hier Ofenkartoffeln mit knuspriger Schale. Das dauert länger als Kochen, ist aber ohne Aufsicht.",
  },
  "couscous-mediterran": {
    stufen: [
      { was: "Zucchini und Paprika, gewürfelt", grad: 190, min: "8 bis 10", modus: "Air Fry" },
      { was: "Kichererbsen dazu", grad: 190, min: "5", modus: "Air Fry" },
    ],
    schritte: [
      `${VORHEIZEN} Couscous mit der gleichen Menge kochendem Wasser übergiessen und fünf Minuten quellen lassen.`,
      "Zucchini und Paprika würfeln, mit Öl mischen und bei 190 Grad 8 bis 10 Minuten garen.",
      "Kichererbsen abspülen, trocken tupfen, dazugeben und 5 Minuten mitgaren.",
      "Mit dem Couscous mischen und den Feta darüber bröseln.",
    ],
  },
  "ofen-feta-pasta": {
    stufen: [{ was: "Feta und Tomaten in kleiner Form", grad: 180, min: "12 bis 15", modus: "Backen" }],
    schritte: [
      `${VORHEIZEN} Tomaten und Feta in eine kleine hitzefeste Form geben, die in den Korb passt. Mit Öl, Salz und Pfeffer würzen.`,
      "Bei 180 Grad 12 bis 15 Minuten garen, bis die Tomaten platzen und der Feta weich ist.",
      "Währenddessen Nudeln kochen und das Hähnchen in Streifen in der Pfanne anbraten.",
      "Feta und Tomaten zerdrücken, mit Nudeln und Hähnchen mischen.",
    ],
    tipp: `Passt die Form nicht in den Korb, nimm eine kleinere und gare in zwei Durchgängen. Eine zu grosse Form lässt die Luft nicht zirkulieren. ${GEFLUEGEL_HINWEIS}`,
  },
  "auberginen-pizza": {
    stufen: [
      { was: "Auberginenscheiben, 1 cm", grad: 200, min: "8 bis 10", modus: "Air Fry" },
      { was: "Belegt, Käse schmelzen", grad: 190, min: "4 bis 6", modus: "Backen" },
    ],
    schritte: [
      `${VORHEIZEN} Aubergine in zentimeterdicke Scheiben schneiden, salzen, fünf Minuten ziehen lassen und abtupfen.`,
      "Scheiben in einer Lage in den Korb legen und bei 200 Grad 8 bis 10 Minuten vorgaren. Bei grösseren Mengen in zwei Durchgängen.",
      "Passata mit Knoblauch daraufstreichen, Schinken und Mozzarella darüber.",
      "Bei 190 Grad weitere 4 bis 6 Minuten garen, bis der Käse Farbe hat.",
    ],
  },
  "high-protein-pizza": {
    stufen: [{ was: "Dünne Pizzafladen, belegt", grad: 190, min: "8 bis 10", modus: "Backen" }],
    schritte: [
      `${VORHEIZEN} Mehl, Eier, einen Schuss Wasser und Salz zu einem Teig kneten.`,
      "Den Teig in so viele Stücke teilen, dass ein Fladen flach in den Korb passt, und dünn ausrollen.",
      "Mit Passata, Tomatenstücken, Knoblauch und Öl belegen, Mozzarella darauf.",
      "Auf einem Stück Backpapier bei 190 Grad 8 bis 10 Minuten garen. Fladen für Fladen.",
    ],
    tipp: "Das Backpapier muss beschwert sein, sonst fliegt es nach oben an die Heizung. Entweder legst du den Belag sofort darauf oder du nimmst fertiges Airfryer Papier.",
  },
  "putengeschnetzeltes-suesskartoffel": {
    stufen: [{ was: "Süßkartoffelwürfel, 2 cm", grad: 200, min: "18 bis 20", modus: "Air Fry" }],
    schritte: [
      `${VORHEIZEN} Süßkartoffeln würfeln, mit Öl, Salz und Paprika mischen und bei 200 Grad 18 bis 20 Minuten garen. Nach der Hälfte schütteln.`,
      "Pute in Streifen in der Pfanne scharf anbraten und herausnehmen.",
      "Zwiebel und Champignons andünsten, mit Gemüsebrühe ablöschen.",
      "Pute zurück in die Pfanne, kurz ziehen lassen und mit den Süßkartoffeln anrichten.",
    ],
    tipp: GEFLUEGEL_HINWEIS,
  },
};

/** Kurze Zeile für die Karte: "200 °C, 15 + 15 Min". */
export function airfryerKurz(a: AirfryerAnleitung): string {
  const grade = [...new Set(a.stufen.map((s) => s.grad))];
  return `${grade.join("/")} °C, ${a.stufen.map((s) => s.min).join(" + ")} Min`;
}
