/**
 * Der feste Wortschatz der Autokorrektur, siehe autokorrektur.js.
 *
 * Hier steht nur, was daevo beim Diktieren erwartet und was die Tabellen nicht
 * schon wissen: Lebensmittel und Übungen kommen von dort. Schreibweise so, wie
 * das Wort im Text stehen soll. Nach einer Änderung an einer Liste
 * `scripts/autokorrektur-nachbarn.mjs` laufen lassen, sonst kann ein übliches
 * Wort, das ähnlich klingt, falsch korrigiert werden.
 */
const liste = (t) => t.trim().split(/\s+/);

/** Marken und Sorten, wie auf der Packung. */
export const MARKEN = liste(`Lindt Lotus Biscoff Milka Nutella Haribo Barebells Oatly Alpro Ehrmann Danone Actimel Corny Snickers Bounty Twix Balisto
  Hanuta Duplo Ferrero Rocher Raffaello Toblerone Merci Lorenz Pringles Chio Doritos Leibniz Oreo Bahlsen Prinzenrolle Manner Knoppers
  Müller Landliebe Weihenstephan Zott Bauer Exquisa Philadelphia Bresso Leerdammer Babybel Rügenwalder Gustavo Wagner Ristorante Iglo Knorr Maggi Barilla
  Kölln Seitenbacher Kellogg’s Nesquik Foodspring Myprotein Bodylab Weider Rossmann Nespresso Starbucks Monster Fanta Sprite Pepsi Mezzo Spezi
  Gerolsteiner Volvic Erdinger Paulaner Krombacher Kikkoman Heinz Hellmann’s Thomy Nestlé Ovomaltine Schwartau Zentis Rama Kerrygold`);

/** Einheiten, Zubereitung und Beiwerk beim Essen. */
export const BEIWERK = liste(`Rippchen Riegel Esslöffel Teelöffel Scheibe Scheiben Portion Portionen Handvoll Becher Packung Tafel Kugel Kugeln Gramm Milliliter
  gefroren gefrorene gefrorenen gebraten gebratene gekocht gekochte gegrillt gegrillte geräuchert geräucherte getrocknet getrocknete überbacken
  dunkle dunkler Vollmilch Zartbitter Kakao Creme Aufstrich Topping Streusel Proteinpulver Protein Whey Casein Kreatin Dressing Marinade
  vegan vegane vegetarisch laktosefrei zuckerfrei fettarm fettarme gegessen getrunken Frühstück Mittagessen Abendessen`);

/** Muskelgruppen, so wie man sie im Plan sagt. Sie gehen auch an die Erkennung selbst. */
export const MUSKELN = liste(`Brust Schulter Schultern Bizeps Trizeps Rücken Beine Beinbeuger Quadrizeps Waden Gesäß Bauch Core Nacken Unterarme Latissimus`);

export const TRAINING = liste(`Wiederholung Wiederholungen Sätze Aufwärmsatz Aufwärmsätze Arbeitssatz Arbeitssätze Dropsatz Dropset Supersatz Supersätze Satzpause
  Krafttraining Ausdauertraining Cardio Dehnen Mobility Regeneration Muskelkater Deload Steigerung Progression Trainingsplan Oberkörper Unterkörper Ganzkörper
  Kilogramm Kurzhantel Kurzhanteln Langhantel Kettlebell Hantelbank Schrägbank Flachbank Kabelzug Kabelturm Multipresse Widerstandsband Klimmzugstange Laufband Crosstrainer Rudergerät Beinbeuger Beinstrecker
  Bankdrücken Schrägbankdrücken Schulterdrücken Kreuzheben Kniebeuge Kniebeugen Klimmzüge Liegestütze Liegestützen Seitheben Frontheben Latzug Kabelrudern Langhantelrudern Kurzhantelrudern
  Beinpresse Wadenheben Ausfallschritte Bizeps Bizepscurls Hammercurls Trizeps Trizepsdrücken Butterfly Unterarmstütz Plank Dips Crunches Burpees Hüftheben Beinheben
  Brustmuskel Rückenstrecker Schultern Gesäß Oberschenkel Quadrizeps Beinbizeps Waden Bauchmuskeln Rumpf Trapezius Latissimus Nacken Unterarme
  Volleyball Fußball Basketball Badminton Schwimmen Joggen Radfahren Spinning Yoga Pilates Bouldern Klettern Wandern Spazieren Sprint Intervalle trainiert geschafft`);

export const ALLTAG = liste(`Termin Termine Besprechung Meeting Telefonat Videocall Rückruf Zahnarzt Zahnarzttermin Hausarzt Frauenarzt Augenarzt Hautarzt Orthopäde Orthopäden Kardiologe Physiotherapie Physiotherapeut Physio Therapie Psychotherapie Therapeut Impfung Rezept Apotheke Krankenhaus Krankenkasse Krankschreibung Überweisung Blutabnahme Friseur Friseurtermin
  Steuererklärung Steuerberater Finanzamt Rechnung Rechnungen Mahnung Buchhaltung Kontoauszug Dauerauftrag Lastschrift Kündigung Vertrag Verträge Versicherung Haftpflichtversicherung Bausparvertrag Gehaltsabrechnung Arbeitszeugnis Bewerbung Lebenslauf Vorstellungsgespräch Führerschein Personalausweis Reisepass Bürgeramt Gewerbeamt Anmeldung Formular Unterlagen Unterschrift Ablage
  Einkaufen Einkaufsliste Wocheneinkauf Supermarkt Drogerie Baumarkt Wäsche Wäschekorb Waschmaschine Trockner Geschirrspüler Spülmaschine Staubsaugen Staubsauger Aufräumen Badezimmer Küche Kühlschrank Bettwäsche Altpapier Altglas Pfandflaschen Mülltonne Blumen gießen Rasen mähen Keller Dachboden Garage Balkon Handwerker Hausverwaltung Vermieter Nebenkosten Mietvertrag Umzug
  Paket Päckchen Retoure Briefmarken Postfiliale Geburtstag Geburtstagsgeschenk Geschenk Geschenke Einladung Hochzeit Weihnachten Weihnachtsgeschenke Silvester Ostern Urlaub Urlaubsplanung Flughafen Hotel Reservierung Mietwagen Koffer Restaurant Kinokarten
  Werkstatt Reifenwechsel Inspektion Hauptuntersuchung Tankstelle Autowäsche Fahrkarte Deutschlandticket Parkplatz Fahrrad
  Präsentation Projekt Deadline Abgabe Konzept Angebot Newsletter Webseite Instagram Reel Reels Podcast Content Contentplan Kunde Kundin Kunden Kundengespräch Protokoll Feedback Workshop Fortbildung Schulung Seminar Vorlesung Hausarbeit Bachelorarbeit Masterarbeit Klausur Prüfung Nachhilfe Elternabend Kindergarten Grundschule Hausaufgaben Spielplatz
  Tierarzt Hundefutter Katzenstreu Spaziergang Meditation Tagebuch Abendroutine Morgenroutine Schlafenszeit Wecker Wasser trinken Supplemente Tabletten Magnesium Vitamine Medikament Medikamente
  Erinnerung Erinnerungen Aufgabe Aufgaben Priorität Kalender Wochenplan Wochenende Feierabend Montag Dienstag Mittwoch Donnerstag Freitag Samstag Sonntag
  Januar Februar September Oktober November Dezember vormittags nachmittags übermorgen erledigen erledigt verschieben verschoben abholen anrufen zurückrufen überweisen kündigen bestellen reservieren vorbereiten ausdrucken unterschreiben abschicken zurückschicken reparieren Todoist daevo`);
