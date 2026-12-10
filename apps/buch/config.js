/**
 * Was der Betreiber einstellt. Alles andere im Buch bleibt fest.
 *
 * `coaching.url` ist der Link, der unter den Rezepten als Angebot steht, hier
 * die Terminbuchung für das Erstgespräch von der Website. Bleibt er leer,
 * zeigt das Buch gar kein Angebot: ein Knopf ohne Ziel ist ein kaputter Knopf. Hier darf nichts Geheimes stehen, die Datei geht ins Netz.
 */
export const KONFIG = {
  name: "Personal Coach Aaron",
  buch: "Familienbuch",
  coaching: {
    url: "https://calendly.com/personalcoach-aaron/dein-kostenloses-erstgesprach",
    titel: "Deine Portion ist deine",
    text: "Wie viel du isst, hängt von deinem Ziel ab. Im kostenlosen Erstgespräch klären wir, was für dich passt.",
    knopf: "Kostenloses Erstgespräch",
  },
};
