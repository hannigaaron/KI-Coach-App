/**
 * Was der Betreiber einstellt. Alles andere im Buch bleibt fest.
 *
 * `coaching.url` ist der Link, der unter den Rezepten als Angebot steht. Bleibt
 * er leer, zeigt das Buch gar kein Angebot: ein Knopf ohne Ziel ist ein
 * kaputter Knopf. Hier darf nichts Geheimes stehen, die Datei geht ins Netz.
 */
export const KONFIG = {
  name: "Personal Coach Aaron",
  buch: "Familienbuch",
  coaching: {
    url: "",
    titel: "Deine Portion ist individuell",
    text: "Wie viel du isst, hängt von deinem Ziel ab. Im Coaching rechne ich das für dich aus.",
    knopf: "Gespräch anfragen",
  },
};
