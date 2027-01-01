import type { ToolDefinition } from "./provider.js";

/**
 * Die Werkzeuge, die der Assistent im Gespräch benutzen darf.
 *
 * Sie sind bewusst eng geschnitten. Der Assistent soll Dinge tun können,
 * nicht über Dinge reden, die er tun könnte. Jede Beschreibung sagt auch,
 * wann das Werkzeug NICHT zu nehmen ist, weil Modelle sonst zu Werkzeugen
 * greifen, wo eine Antwort genügt.
 */
export const AGENT_TOOLS: ToolDefinition[] = [
  {
    name: "mahlzeit_erfassen",
    description:
      "Rechnet Kalorien und Makros einer gegessenen Mahlzeit aus und legt sie dem Nutzer als Karte zum Bestätigen vor. " +
      "Nehmen, wenn der Nutzer sagt, dass er etwas gegessen oder getrunken hat, das Kalorien liefert, " +
      "dass er es gerade isst (ich esse zum Mittag ..., gibt gerade ...), oder wenn er ausdrücklich sagt, trag ein. " +
      "Ein ausdrückliches trag ein gilt immer, ohne Rückfrage von dir, die stellt die App. " +
      "Nicht nehmen für Pläne für später oder Fragen wie was soll ich essen, nicht für Gedankenspiele (wenn ich eine Pizza esse) " +
      "und nicht für das Essen anderer (meine Schwester hat Pizza gegessen). " +
      "Nur das eintragen, was der Nutzer in DIESER Nachricht neu nennt. " +
      "Nennt er ein gespeichertes Rezept beim Namen (etwa Overnight Oats Classic), den Namen unverändert in die " +
      "Beschreibung schreiben. Keine Zutaten ergänzen, keine Mengen schätzen, nicht nach Zutaten fragen: die App " +
      "trägt die Mengen aus seinem Rezept selbst ein. " +
      "Hat er sein geplantes Essen gegessen (wie geplant, laut Plan, das aus dem Briefing), schreib die Mahlzeit und " +
      "\"wie geplant\" in die Beschreibung, dazu nur, was anders war. Die App kennt die Mengen, frag nicht danach. " +
      "Nie wiederholen, was heute schon eingetragen ist, auch nicht, wenn er nach dem Tagesstand fragt " +
      "oder seine Mahlzeit aufzählt. Doppelt Eingetragenes verfälscht seinen ganzen Tag.",
    input_schema: {
      type: "object",
      properties: {
        beschreibung: {
          type: "string",
          description: "Was gegessen wurde, so wörtlich wie möglich, inklusive Mengen und der Zeitangabe des Nutzers.",
        },
        tag: {
          type: "string",
          description: "Nur wenn der Nutzer einen früheren Tag nennt: das Datum JJJJ-MM-TT, höchstens vorgestern.",
        },
        uhrzeit: {
          type: "string",
          description: "Nur wenn der Nutzer sagt, wann er gegessen hat: HH:MM. Heute Morgen 08:00, mittags 12:30, nachmittags 15:30, abends 19:00, sonst die genannte Uhrzeit. Ohne Angabe weglassen, dann gilt jetzt.",
        },
      },
      required: ["beschreibung"],
    },
  },
  {
    name: "mahlzeit_korrigieren",
    description:
      "Ändert die Menge eines schon eingetragenen Postens und rechnet Kalorien und Makros mit. " +
      "IMMER nehmen, sobald ein Eintrag falsch ist oder unplausibel aussieht und die richtige Menge klar ist. " +
      "Einen falschen Eintrag nur zu beschreiben ist keine Antwort: die falschen Zahlen bleiben sonst im Tag stehen " +
      "und verfälschen jede weitere Rechnung. Du kannst das selbst beheben, also behebe es. " +
      "Nehmen statt eintrag_zuruecknehmen, wenn der Nutzer etwas gegessen hat, nur in anderer Menge.",
    input_schema: {
      type: "object",
      properties: {
        posten: {
          type: "string",
          description: "Teil des Namens, etwa Milka oder Reis. Ohne Angabe der zuletzt eingetragene Posten.",
        },
        neueMenge: {
          type: "number",
          description: "Die richtige Menge als Zahl, in der Einheit, die am Posten steht.",
        },
        mengeText: {
          type: "string",
          description: "Die Menge so, wie der Nutzer sie sagt, mit Einheit: \"1 Teelöffel\", \"150 g\", \"2 Stück\". "
            + "Immer mitgeben, wenn der Nutzer eine andere Einheit nennt als am Posten steht. Die App rechnet dann selbst um.",
        },
        tag: { type: "string", description: "Nur wenn er einen früheren Tag nennt: gestern, vorgestern oder JJJJ-MM-TT." },
      },
      required: ["neueMenge"],
    },
  },
  {
    name: "eintrag_zuruecknehmen",
    description:
      "Nimmt den letzten Eintrag zurück. Nehmen, wenn der Nutzer sagt, dass etwas falsch drinsteht, " +
      "dass er etwas doch nicht gegessen hat, oder dass etwas gelöscht werden soll. " +
      "Ohne Angabe wird die zuletzt eingetragene Mahlzeit entfernt. " +
      "Nicht nehmen, wenn nur die Menge falsch ist, dafür gibt es mahlzeit_korrigieren. " +
      "War nur der Tag falsch, hier zurücknehmen und mit dem richtigen Tag neu eintragen.",
    input_schema: {
      type: "object",
      properties: {
        art: {
          type: "string",
          enum: ["mahlzeit", "wasser", "training", "aufgabe"],
          description: "Was zurückgenommen werden soll. Ohne Angabe die letzte Mahlzeit.",
        },
        suche: {
          type: "string",
          description: "Teil des Namens, wenn der Nutzer einen bestimmten Eintrag nennt, etwa Magerquark.",
        },
        tag: {
          type: "string",
          description: "Tag des Eintrags, wenn nicht heute: gestern, vorgestern oder YYYY-MM-DD.",
        },
      },
    },
  },
  {
    name: "wasser_eintragen",
    description: "Trägt getrunkenes Wasser in Millilitern ein. Ein Glas sind 250 ml, eine Flasche 500 ml. " +
      "Nur was er schon getrunken hat, nicht was er noch trinken will.",
    input_schema: {
      type: "object",
      properties: {
        ml: { type: "number", description: "Menge in Millilitern, 1 bis 5000." },
        tag: { type: "string", description: "Nur wenn er einen früheren Tag nennt: gestern, vorgestern oder JJJJ-MM-TT." },
      },
      required: ["ml"],
    },
  },
  {
    name: "tagesstand_abrufen",
    description:
      "Liefert die Zahlen von heute: Kalorien, Makros, Wasser, Restbudget, Trainingseinheiten. " +
      "Vor jeder Aussage über Zahlen aufrufen. Nie Zahlen schätzen.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "mahlzeit_vorschlagen",
    description:
      "Baut aus dem hinterlegten Vorrat und dem Restbudget eine passende Mahlzeit. " +
      "Nehmen, wenn der Nutzer fragt, was er essen soll oder was noch reinpasst.",
    input_schema: {
      type: "object",
      properties: {
        wunsch: { type: "string", description: "Optionale Vorgabe, etwa schnell, warm, viel Protein." },
      },
    },
  },
  {
    name: "checkin_speichern",
    description:
      "Hält Befinden fest: Energie, Schlafqualität, Stimmung, freie Notiz. " +
      "Nehmen, wenn der Nutzer erzählt, wie es ihm geht oder wie er geschlafen hat.",
    input_schema: {
      type: "object",
      properties: {
        energie: { type: "number", description: "1 bis 10, weglassen wenn unbekannt." },
        schlaf: { type: "number", description: "1 bis 10, weglassen wenn unbekannt." },
        stimmung: { type: "number", description: "1 bis 10, weglassen wenn unbekannt." },
        notiz: { type: "string", description: "Was der Nutzer gesagt hat, kurz gefasst." },
        herausforderung: {
          type: "string",
          description:
            "Die grösste Herausforderung des Tages, wenn er sie nennt. Wird getrennt gespeichert, " +
            "damit die Frage am Nachmittag nicht noch einmal kommt. " +
            "Nennt er eine, gehst du danach darauf ein und schlägst genau eine Sache vor, die hilft.",
        },
      },
      required: ["notiz"],
    },
  },
  {
    name: "merken",
    description:
      "Legt etwas dauerhaft im Gedächtnis ab. Nehmen für alles, was auch in vier Wochen noch gilt: " +
      "Unverträglichkeiten, Vorlieben, Ziele, Verletzungen, Lebensumstände, wiederkehrende Muster. " +
      "Nicht nehmen für den heutigen Tagesablauf, dafür gibt es die anderen Werkzeuge.",
    input_schema: {
      type: "object",
      properties: {
        text: { type: "string", description: "Die Aussage in einem Satz, aus Sicht des Coaches formuliert." },
        art: {
          type: "string",
          enum: ["fakt", "praeferenz", "ziel", "ereignis", "reflexion", "hinweis"],
          description: "Kategorie der Notiz.",
        },
        wichtigkeit: { type: "number", description: "1 bis 5. 5 nur für Dinge, die immer mitgedacht werden müssen." },
        schlagworte: { type: "array", items: { type: "string" }, description: "Wenige Stichworte zum Wiederfinden." },
      },
      required: ["text", "art", "wichtigkeit"],
    },
  },
  {
    name: "foto_als_mahlzeit_erfassen",
    description:
      "Wertet das Bild aus, das der Nutzer gerade mitgeschickt hat, als Mahlzeit aus und trägt sie ein. " +
      "Schätzt Mengen anhand von Bezugsgrössen im Bild und rechnet die Nährwerte aus. " +
      "Nur nehmen, wenn wirklich ein Bild mitgeschickt wurde und darauf Essen zu sehen ist. " +
      "Nicht nehmen für einen Kühlschrank oder einen Einkauf, dafür gibt es foto_als_vorrat_lesen.",
    input_schema: {
      type: "object",
      properties: {
        hinweis: {
          type: "string",
          description:
            "Was der Nutzer selbst dazu gesagt hat, etwa eine Menge oder eine Zutat, die man nicht sieht. " +
            "Hilft beim Schätzen. Leer lassen, wenn er nichts gesagt hat.",
        },
      },
    },
  },
  {
    name: "foto_als_vorrat_lesen",
    description:
      "Liest aus dem mitgeschickten Bild eines Kühlschranks, Vorrats oder Einkaufs die Lebensmittel " +
      "und speichert sie als Vorrat. Danach kann mahlzeit_vorschlagen damit arbeiten. " +
      "Nur nehmen, wenn wirklich ein Bild mitgeschickt wurde.",
    input_schema: {
      type: "object",
      properties: {
        hinweis: { type: "string", description: "Was der Nutzer dazu gesagt hat. Leer lassen, wenn nichts." },
      },
    },
  },
  {
    name: "verlauf_abrufen",
    description:
      "Liefert den Verlauf über mehrere Wochen: Gewichtstrend in kg je Woche, durchschnittliche Aufnahme, " +
      "den daraus gemessenen tatsächlichen Kalorienverbrauch und ob das Tagesziel noch passt. " +
      "Nehmen, wenn der Nutzer fragt ob sein Ziel stimmt, wenn er sagt dass sich nichts tut, " +
      "wenn er über Fortschritt oder Stillstand redet, oder wenn du über mehr als den heutigen Tag sprichst. " +
      "Nicht nehmen für die Zahlen von heute, dafür gibt es tagesstand_abrufen.",
    input_schema: {
      type: "object",
      properties: {
        tage: { type: "number", description: "Zeitraum in Tagen, 7 bis 120. Ohne Angabe 28." },
      },
    },
  },
  {
    name: "kalender_abrufen",
    description:
      "Liefert die Termine aus dem Kalender des Nutzers für die nächsten Tage, mit Uhrzeiten, " +
      "verplanter Zeit je Tag, erkannten Trainings und den längsten freien Blöcken. " +
      "Nehmen, sobald es um Zeit geht: wann er was macht, ob etwas in die Woche passt, " +
      "wann er trainieren oder essen soll, warum er nichts geschafft hat, oder wenn er nach seinem Plan fragt. " +
      "Für die genaue Auswertung eines einzelnen Tages gibt es tagesablauf_planen. " +
      "Fragt er dagegen, ob sein Kalender überhaupt verbunden oder aktuell ist, oder warum " +
      "Termine fehlen, dann stand auf true setzen und keine Termine ausgeben.",
    input_schema: {
      type: "object",
      properties: {
        tage: { type: "number", description: "Wie viele Tage ab heute, 1 bis 14. Ohne Angabe 7." },
        tag: {
          type: "string",
          description:
            "Nur ein einzelner Tag: heute, morgen, uebermorgen, ein Wochentag oder JJJJ-MM-TT. Bei \"was steht morgen " +
            "im Kalender\" immer setzen, sonst kommen die nächsten sieben Tage. Hat Vorrang vor tage.",
        },
        stand: {
          type: "boolean",
          description:
            "Statt der Termine den Zustand der Verbindung melden: welche Quelle, wie viele Termine, " +
            "wann zuletzt eingelesen. Für Fragen nach Verbindung, Aktualität oder fehlenden Terminen.",
        },
      },
    },
  },
  {
    name: "tagesablauf_planen",
    description:
      "Wertet einen einzelnen Tag aus: Termine, verplante Minuten, freie Blöcke, Vorschlag für die Zeitpunkte " +
      "der Mahlzeiten mit Kalorien und Protein je Mahlzeit, und was am Tag auffällt, etwa ein Termin vor der " +
      "Aufstehzeit oder kein Platz für eine Mittagsmahlzeit. " +
      "Nehmen, wenn der Nutzer seinen Tag plant, fragt wann er essen soll, oder wenn du den Tag beurteilen willst. " +
      "Die Zeiten aus dieser Antwort übernimmst du, du denkst dir keine eigenen aus.",
    input_schema: {
      type: "object",
      properties: {
        tag: { type: "string", description: "heute, morgen, uebermorgen, ein Wochentag oder JJJJ-MM-TT. Ohne Angabe heute. Bei \"was soll ich morgen essen\" immer morgen." },
      },
    },
  },
  {
    name: "kopf_leeren",
    description:
      "Nimmt einen langen, ungeordneten Schwall von allem, was dem Nutzer im Kopf herumgeht, und macht " +
      "daraus Ordnung: was davon eine Aufgabe ist, was eine Entscheidung, was eine Sorge ohne Handlung, " +
      "was nicht an ihm hängt, und womit er in den nächsten zehn Minuten anfängt. " +
      "Die Aufgaben werden gleich angelegt. " +
      "Nehmen, wenn er viel auf einmal erzählt, wenn er sagt dass ihm der Kopf schwirrt, dass er nicht weiss " +
      "wo er anfangen soll, dass alles zu viel ist, oder wenn seine Nachricht mehrere Themen mischt. " +
      "Nicht nehmen für eine einzelne Aufgabe, dafür gibt es aufgabe_anlegen, und nicht für ein Gespräch " +
      "über ein einzelnes belastendes Thema.",
    input_schema: {
      type: "object",
      properties: {
        text: {
          type: "string",
          description:
            "Alles, was er gesagt hat, so wörtlich wie möglich. Kürz nichts weg und ordne nichts vor. " +
            "Das Ordnen passiert im Werkzeug.",
        },
      },
      required: ["text"],
    },
  },
  {
    name: "aufgabe_anlegen",
    description:
      "Legt eine Aufgabe an. Nehmen, sobald der Nutzer sagt, dass er etwas zu tun hat, etwas vergessen " +
      "könnte oder sich etwas vornimmt. Auch nebenbei genannt, etwa ich muss noch das Angebot schreiben. " +
      "Nicht nehmen für Dinge, die er gerade erledigt hat, und nicht für Termine mit Uhrzeit, " +
      "die gehören in den Kalender.",
    input_schema: {
      type: "object",
      properties: {
        text: { type: "string", description: "Was zu tun ist, in seinen Worten, als Handlung formuliert." },
        minuten: { type: "number", description: "Geschätzter Aufwand in Minuten, 5 bis 480. Ohne Angabe 30." },
        faellig: { type: "string", description: "Frist als JJJJ-MM-TT. Weglassen, wenn es keine gibt." },
        wichtigkeit: { type: "number", description: "1 nebensächlich, 2 normal, 3 wichtig. Ohne Angabe 2." },
      },
      required: ["text"],
    },
  },
  {
    name: "aufgabe_abhaken",
    description: "Hakt eine Aufgabe ab. Nehmen, wenn der Nutzer sagt, dass er etwas erledigt hat.",
    input_schema: {
      type: "object",
      properties: {
        text: { type: "string", description: "Die Aufgabe, so wie er sie nennt. Wird über Wortähnlichkeit gefunden." },
      },
      required: ["text"],
    },
  },
  {
    name: "aufgaben_priorisieren",
    description:
      "Sortiert die offenen Aufgaben nach Frist und Wichtigkeit, legt sie in die Zeit, die laut Kalender " +
      "heute noch frei ist, und sagt, was bis morgen warten kann. " +
      "Nehmen, wenn der Nutzer fragt, was er zuerst machen soll, wenn er sich überfordert fühlt, " +
      "wenn er nach seinem Rest des Tages fragt, und immer am Nachmittag. " +
      "Die Aufteilung aus dieser Antwort übernimmst du, du sortierst nicht selbst um. " +
      "Die App zeigt unter deiner Antwort die sortierte Übersicht (absolute Priorität, Priorität 2, dazwischen, kann warten), du musst sie nicht abschreiben.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "tagesplan_erstellen",
    description:
      "Plant nur den HEUTIGEN Tag mit Uhrzeiten (für morgen oder jeden anderen Tag briefing_erstellen mit tag): die offenen Aufgaben, eigene und die aus Todoist, in die freien " +
      "Blöcke des Kalenders, wichtigstes zuerst, mit Luft dazwischen. Training aus dem Profil und Essenszeiten " +
      "sind schon ausgespart. " +
      "Nehmen, wenn der Nutzer fragt, was er heute machen muss, nach einer Reihenfolge oder einer Tagesplanung, " +
      "und morgens. Die Uhrzeiten aus der Antwort übernimmst du unverändert, du verschiebst nichts selbst. " +
      "Danach darfst du coachen: was am Plan auffällt, wo es eng wird, was er streichen könnte. " +
      "Die App zeigt unter deiner Antwort die sortierte Übersicht, du musst sie nicht abschreiben.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "wochenplan_erstellen",
    description:
      "Verteilt die offenen Aufgaben, eigene und die aus Todoist, auf die nächsten sieben Tage, nach Frist, " +
      "Wichtigkeit und freier Zeit im Kalender. Sagt zuerst, was vor seiner Frist nicht mehr hineinpasst. " +
      "Nehmen, wenn der Nutzer seine Woche planen will oder fragt, ob seine Woche aufgeht. " +
      "Die Verteilung übernimmst du. Was nicht passt, besprichst du mit ihm: Frist verschieben, Termin " +
      "freiräumen oder etwas streichen.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "training_anpassen",
    description:
      "Passt das heutige Training aus dem Profil an Schlaf, Stress, Bereitschaft und freie Zeit im Kalender an: " +
      "Sätze, Wiederholungen in Reserve, Dauer, oder eine leichtere Alternative. Jede Anpassung nennt ihren " +
      "Grund und ihre Quelle. " +
      "Nehmen, wenn der Nutzer fragt, ob oder wie er heute trainieren soll, und immer, wenn er von schlechtem " +
      "Schlaf, viel Stress oder einem vollen Tag erzählt und heute ein Training ansteht. " +
      "Sagt er es nur im Gespräch, setzt du die passenden Felder auf true. Du erfindest dafür keine Zahl.",
    input_schema: {
      type: "object",
      properties: {
        schlecht_geschlafen: { type: "boolean", description: "Der Nutzer hat gesagt, dass er schlecht oder zu kurz geschlafen hat." },
        gestresst: { type: "boolean", description: "Der Nutzer hat gesagt, dass er gestresst ist." },
      },
    },
  },
  {
    name: "mittagscheck_speichern",
    description:
      "Hält den Mittags Check-in fest: Energie, Konzentration und Sättigung nach dem Essen, je 1 bis 10. " +
      "Liefert zurück, was die Zahlen im Zusammenhang mit der erfassten Mahlzeit bedeuten und was an der " +
      "nächsten Mahlzeit anders sein sollte, in Gramm. " +
      "Nehmen, sobald der Nutzer nach dem Mittag sagt, wie es ihm geht. " +
      "Sind die Werte schlecht, schlägst du danach mit mahlzeit_vorschlagen eine konkrete Alternative vor.",
    input_schema: {
      type: "object",
      properties: {
        energie: { type: "number", description: "1 bis 10." },
        konzentration: { type: "number", description: "1 bis 10." },
        saettigung: { type: "number", description: "1 hungrig, 5 angenehm, 10 übervoll." },
        notiz: { type: "string", description: "Was er sonst dazu gesagt hat." },
      },
      required: ["energie", "konzentration", "saettigung"],
    },
  },
  {
    name: "briefing_erstellen",
    description:
      "Der Tag des Nutzers auf einen Blick: Termine aus dem Kalender, Aufgaben, Training, Mahlzeiten mit Uhrzeit, " +
      "Fokus und was vorzubereiten ist. Gilt für jeden Tag, nicht nur für heute. " +
      "IMMER tag setzen, wenn der Nutzer einen Tag nennt: \"Briefing für morgen\", \"was steht morgen an\", " +
      "\"wie sieht morgen aus\", \"was muss ich morgen machen\", \"was ist am Freitag\" heissen tag morgen " +
      "beziehungsweise freitag. tag nimmt heute, morgen, uebermorgen, einen Wochentag oder JJJJ-MM-TT. " +
      "Ohne tag ist es das Briefing von heute. Der Text nennt Wochentag und Datum, prüfe, dass es der Tag ist, " +
      "nach dem gefragt wurde. art nur setzen, wenn der Nutzer abends den Tag abschliessen will, " +
      "sonst weglassen: art morgen heisst das Morgenbriefing VON HEUTE, nicht den Tag morgen.",
    input_schema: {
      type: "object",
      properties: {
        tag: { type: "string", description: "heute, morgen, uebermorgen, ein Wochentag oder JJJJ-MM-TT. Der Tag, nach dem gefragt ist." },
        art: { type: "string", enum: ["morgen", "abend"], description: "Nur ohne tag: morgen ist das Morgenbriefing von heute, abend der Blick auf morgen." },
      },
    },
  },
  {
    name: "zeit_eintragen",
    description:
      "Bucht Zeit auf einen Lebensbereich, wenn sie nicht im Kalender steht. " +
      "Nehmen, sobald der Nutzer erzählt, dass er etwas getan hat, das Zeit gekostet hat: " +
      "zwei Stunden bei der Familie, eine Stunde gelesen, Sauna, Content gedreht, Kunden trainiert. " +
      "Der Kalender enthält bei diesem Nutzer fast nur Kundentermine, deshalb bleibt das Balance Board " +
      "ohne diese Buchungen leer und behauptet, er hätte nichts getan. " +
      "Nicht nehmen für Vorhaben und nicht für Zeit, die er nur ungefähr schätzt, ohne sie erlebt zu haben.",
    input_schema: {
      type: "object",
      properties: {
        bereich: {
          type: "string",
          enum: ["karriere", "fitness", "wellbeing", "me_time", "beziehung"],
          description: "karriere für Arbeit und Aufbau, fitness für eigenes Training, wellbeing für Erholung " +
            "und Gesundheit, me_time für Zeit ohne Zweck, beziehung für Familie, Partnerschaft und Freunde.",
        },
        minuten: { type: "number", description: "Wie lange, 5 bis 720." },
        was: { type: "string", description: "Was es war, in drei bis fünf Worten." },
        tag: { type: "string", description: "Datum als JJJJ-MM-TT. Ohne Angabe heute." },
      },
      required: ["bereich", "minuten", "was"],
    },
  },
  {
    name: "erinnerung_anlegen",
    description:
      "Legt eine eigene Erinnerung an, die als Mitteilung auf dem iPhone kommt. Wiederkehrend für " +
      "Regelmässiges: Medikamente, Supplemente, Dehnen, Abendroutine. Entweder eine feste Uhrzeit oder " +
      "ein Bezug auf den eigenen Tag: 'eine Stunde vor dem Schlafen' ist bezug schlafen mit versatz -60, " +
      "'nach dem Aufstehen' bezug aufstehen mit versatz 0. Die Zeiten kommen dann aus dem Profil, je Tag. " +
      "Einmalig mit datum und fester uhrzeit: 'erinnere mich heute um 22:30 an die Wäsche', 'morgen um 8 " +
      "an den Zahnarzt', 'in 20 Minuten an den Ofen' (rechne die Uhrzeit aus der aktuellen Zeit). Eine " +
      "einmalige steht zusätzlich als kurzer Termin im Standardkalender des iPhones, sofern verbunden. " +
      "Fehlt die Uhrzeit, frag danach, statt eine zu raten. Sag nur 'angelegt', wenn die Antwort des " +
      "Werkzeugs mit 'Erinnerung angelegt' beginnt.",
    input_schema: {
      type: "object",
      properties: {
        text: { type: "string", description: "Was in der Mitteilung steht, kurz, etwa 'Abendliche Supplemente'." },
        uhrzeit: { type: "string", description: "HH:MM bei fester Uhrzeit." },
        bezug: { type: "string", enum: ["schlafen", "aufstehen"], description: "Statt fester Uhrzeit." },
        versatz: { type: "number", description: "Minuten zum Bezug, negativ heisst davor." },
        tage: {
          type: "array", items: { type: "number" },
          description: "Wochentage 1 Montag bis 7 Sonntag. Leer heisst täglich. Bei datum leer lassen.",
        },
        datum: { type: "string", description: "JJJJ-MM-TT, nur bei einer einmaligen Erinnerung." },
      },
      required: ["text", "tage"],
    },
  },
  {
    name: "kalender_termin",
    description:
      "Schreibt in den echten Kalender des Nutzers auf dem iPhone, also iCloud, Google oder Outlook. " +
      "Nehmen, wenn eine einzelne Einheit nicht klappt und verschoben werden soll ('ich schaff's morgen " +
      "nicht ins Training, plan um'), wenn ein Training eingetragen werden soll, oder um eine Änderung " +
      "zurückzunehmen. Den freien Platz rechnet die App aus Kalender, Wachzeit und Luft um Termine, " +
      "nenn nie selbst eine Uhrzeit als frei. Termine, die daevo selbst eingetragen hat, verschiebt " +
      "oder löscht die App ohne Rückfrage, frag dafür nie nach. aktion loeschen nimmt einen Termin aus dem " +
      "Kalender, einen fremden nur, wenn der Nutzer genau darum bittet (suche mit dem Namen, bestaetigt true). Fremde Termine (Kunden, Familie, Meetings) nur mit bestaetigt true. " +
      "Bittet der Nutzer selbst darum, einen bestimmten Termin zu verschieben ('verschieb den Termin mit " +
      "Kunde Müller auf Freitag 14 Uhr'), ist das sein Ja: bestaetigt true, zielTag und zielUhrzeit setzen, " +
      "nicht nachfragen. Liegt am Ziel ein Training, verlegt die App es selbst und sagt wohin. Nachfragen " +
      "nur, wenn du von dir aus einen fremden Termin bewegen willst. Ohne Uhrzeit beim Eintragen sucht die " +
      "App den nächsten freien Platz. Für dauerhaft andere Trainingstage gibt es trainingsplan_aendern. " +
      "Eintragen nur für: ein Training; einen Termin, um den der Nutzer in dieser Nachricht ausdrücklich bittet " +
      "(erbeten true), auch einen wiederkehrenden; eine einzelne dringende Aufgabe aus Todoist, heute fällig oder " +
      "überfällig und wichtig, mit aufgabeId, wenn sie in einen freien Platz passt. Nie eine Liste von Aufgaben, nie " +
      "einen Tagesplan, nie alles, was du empfiehlst: das steht unter Dein Tag, nicht im Kalender. Ein allgemeiner " +
      "Wunsch wie 'trag alles ein' ist keine Bitte um einen bestimmten Eintrag.",
    input_schema: {
      type: "object",
      properties: {
        aktion: {
          type: "string", enum: ["eintragen", "verschieben", "vorschlagen", "rueckgaengig", "loeschen"],
          description: "vorschlagen sucht nur einen Platz und schreibt nichts.",
        },
        suche: { type: "string", description: "Woran der bestehende Termin zu erkennen ist, etwa 'Training' oder 'Volleyball'." },
        titel: { type: "string", description: "Titel eines neuen Termins." },
        tag: { type: "string", description: "JJJJ-MM-TT. Beim Verschieben der Tag des alten Termins, beim Eintragen der neue." },
        uhrzeit: { type: "string", description: "HH:MM, nur wenn der Nutzer sie genannt hat." },
        minuten: { type: "number", description: "Dauer. Ohne Angabe die des alten Termins oder der Einheit im Profil." },
        zielTag: { type: "string", description: "JJJJ-MM-TT, wohin verschoben wird, wenn der Nutzer es nennt." },
        zielUhrzeit: { type: "string", description: "HH:MM, wohin verschoben wird, wenn der Nutzer es nennt." },
        ganztaegig: { type: "boolean", description: "true für einen Eintrag über den ganzen Tag, etwa Urlaub, Messe oder Geburtstag. Dann tag und bei mehreren Tagen bisTag, keine Uhrzeit." },
        bisTag: { type: "string", description: "JJJJ-MM-TT, der letzte Tag eines ganztägigen Eintrags." },
        bestaetigt: {
          type: "boolean",
          description: "true, wenn der Nutzer diesen fremden Termin selbst verschieben lassen will oder ja gesagt hat.",
        },
        erbeten: {
          type: "boolean",
          description: "true nur, wenn der Nutzer genau diesen neuen Eintrag in seiner Nachricht verlangt hat.",
        },
        aufgabeId: {
          type: "string",
          description: "Kennung einer dringenden Aufgabe aus Todoist, die als eigener Termin in einen freien Platz soll. Titel und Dauer nimmt die App aus der Aufgabe.",
        },
      },
      required: ["aktion"],
    },
  },
  {
    name: "trainingsplan_aendern",
    description:
      "Ändert die festen Trainingstage im Profil und speichert sie sofort. Nehmen, sobald der Nutzer "
      + "sagt, dass sich seine Trainingstage oder Zeiten dauerhaft ändern, etwa weil sein Arbeitsplan "
      + "anders ist: 'Volleyball ist jetzt donnerstags', 'ich trainiere ab jetzt Mo, Mi, Fr um 7', "
      + "'freitags fällt weg'. Nicht nach Erlaubnis fragen, speichern und sagen, was jetzt gilt. "
      + "Nicht nehmen für eine einzelne verschobene Einheit diese Woche, dafür gibt es kalender_termin. "
      + "Der bisherige Plan steht im Profil im Kontext. Was du nicht weisst, lässt du weg: fehlende "
      + "Uhrzeit oder Dauer nimmt die App aus der bisherigen Einheit derselben Art.",
    input_schema: {
      type: "object",
      properties: {
        modus: {
          type: "string", enum: ["ersetzen", "hinzufuegen", "entfernen"],
          description: "ersetzen: diese Einheiten sind der neue Plan, mit nurArt nur für diese Art. "
            + "hinzufuegen: kommen dazu. entfernen: an diesen Tagen fällt Training weg.",
        },
        nurArt: {
          type: "string", enum: ["strength", "team_sport", "cardio", "mobility"],
          description: "Nur Einheiten dieser Art betreffen. Wer nur seine Volleyballtage ändert, "
            + "darf sein Krafttraining nicht verlieren.",
        },
        einheiten: {
          type: "array",
          items: {
            type: "object",
            properties: {
              wochentag: { type: "number", description: "1 Montag bis 7 Sonntag." },
              uhrzeit: { type: "string", description: "HH:MM." },
              minuten: { type: "number" },
              art: { type: "string", enum: ["strength", "team_sport", "cardio", "mobility"] },
            },
            required: ["wochentag"],
          },
        },
      },
      required: ["modus", "einheiten"],
    },
  },
  {
    name: "tag_zu_ende_planen",
    description:
      "Teilt das offene Kalorien und Proteinbudget auf die Mahlzeiten auf, die heute noch kommen, "
      + "und schlägt für jede etwas Konkretes vor. "
      + "Nehmen bei \"was soll ich heute noch essen\", \"wie krieg ich mein Protein noch voll\", "
      + "\"was passt noch rein\". "
      + "Der Unterschied zu mahlzeit_vorschlagen: dort geht es um eine Mahlzeit, hier um den Rest des "
      + "Tages. Ein Vorschlag über das gesamte Restbudget ist unbrauchbar, wenn danach noch zweimal "
      + "gegessen wird.",
    input_schema: {
      type: "object",
      properties: {
        mahlzeiten: {
          type: "array",
          items: { type: "string", enum: ["fruehstueck", "mittagessen", "abendessen", "snack"] },
          description: "Welche Mahlzeiten heute noch kommen. Ohne Angabe wird nach der Uhrzeit entschieden.",
        },
      },
      required: [],
    },
  },
  {
    name: "gespraeche_durchsuchen",
    description:
      "Sucht in allen früheren Gesprächen. Nehmen, sobald er auf etwas Bezug nimmt, das nicht im "
      + "aktuellen Gespräch steht: \"was hatten wir da nochmal gesagt\", \"letzte Woche meintest du\", "
      + "\"wie hiess das Produkt\". Jedes Thema hat ein eigenes Gespräch, deshalb siehst du normalerweise "
      + "nur das gerade offene. Du erfindest keine Erinnerung an etwas, das du nicht gelesen hast.",
    input_schema: {
      type: "object",
      properties: {
        suche: { type: "string", description: "Die Stichworte, nach denen gesucht wird." },
      },
      required: ["suche"],
    },
  },
  {
    name: "gespraech_einordnen",
    description:
      "Verschiebt das aktuelle Gespräch in einen Ordner. Nur nehmen, wenn die automatische Zuordnung "
      + "erkennbar danebenliegt, etwa weil er über Trainingsangst redet und es unter Training landet. "
      + "Nicht bei jedem Gespräch aufrufen, die Sortierung läuft von allein.",
    input_schema: {
      type: "object",
      properties: {
        ordner: {
          type: "string",
          enum: ["ernaehrung", "training", "regeneration", "planung", "aengste", "sonstiges"],
          description: "Der passende Ordner.",
        },
        titel: { type: "string", description: "Ein besserer Titel, höchstens fünf Wörter. Optional." },
      },
      required: ["ordner"],
    },
  },
  {
    name: "tageszeiten_setzen",
    description:
      "Trägt für einen einzelnen Tag ein, wann der Nutzer aufsteht und schlafen geht. "
      + "Nehmen, sobald er eine Schicht, einen frühen Termin oder eine lange Nacht nennt: "
      + "\"morgen um 5 raus\", \"heute Spätschicht bis 22 Uhr\", \"gestern erst um 2 ins Bett\". "
      + "Seine Zeiten wechseln, deshalb ist der Wert im Profil nur ein Schnitt. "
      + "Der Erinnerungsplan, die freie Zeit und die Wachzeit im Balance Board hängen daran: "
      + "ein Plan, der um 07:30 startet, während er seit 04:30 wach ist, erreicht ihn nie. "
      + "Nicht nehmen, um den Standard zu ändern, dafür gibt es profil_aendern.",
    input_schema: {
      type: "object",
      properties: {
        tag: { type: "string", description: "Datum als JJJJ-MM-TT. Ohne Angabe heute." },
        aufstehen: { type: "string", description: "Uhrzeit als HH:MM." },
        schlafen: { type: "string", description: "Uhrzeit als HH:MM." },
      },
      required: [],
    },
  },
  {
    name: "produkt_nachschlagen",
    description:
      "Schlägt ein Markenprodukt in Open Food Facts nach und liefert die echten Nährwerte vom Etikett. "
      + "IMMER nehmen, sobald ein Hersteller oder eine Marke fällt: More Nutrition, ESN, Alpro, Müller, "
      + "Lidl, Rewe Bio, ein Riegel, ein Shake, ein Fertiggericht, ein Pudding. "
      + "Bei einem Markenprodukt raten heisst danebenliegen: die Werte stehen auf der Packung und sind "
      + "in der Datenbank hinterlegt, dein Gedächtnis kennt sie nicht. "
      + "Ein Barcode als Suche trifft genau, ein Name ist eine Suche und kann danebengehen. "
      + "Findet Open Food Facts nichts, sucht das Werkzeug selbst im Netz nach der Nährwerttabelle. "
      + "Nach Barcode oder Etikett fragst du nur, wenn das Werkzeug mit \"Noch nicht gespeichert\" antwortet. "
      + "Die Zahlen aus dem Ergebnis gelten, auch wenn du andere im Kopf hast: stell sie nicht in Frage und lass den Nutzer nicht auf seine Packung schauen. "
      + "Für Grundnahrungsmittel wie Reis, Hähnchen oder Haferflocken nicht nötig, dafür reicht essen_erfassen.",
    input_schema: {
      type: "object",
      properties: {
        suche: {
          type: "string",
          description: "Barcode als Ziffernfolge, sonst Marke und Produktname zusammen, etwa "
            + "\"More Nutrition Grießpudding\". Nur der Produktname ohne Marke findet meist das Falsche.",
        },
        gramm: {
          type: "number",
          description: "Wie viel Gramm er gegessen hat. Ohne Angabe wird die Portion des Herstellers genommen.",
        },
        erfassen: {
          type: "boolean",
          description: "Wahr, wenn er das Produkt gegessen hat und es in den Tag soll. "
            + "Falsch oder weglassen, wenn er nur nach den Nährwerten fragt.",
        },
      },
      required: ["suche"],
    },
  },
  {
    name: "balance_abrufen",
    description:
      "Liefert das Life Balance Board: wie viele Minuten in Karriere, Fitness, Wellbeing, Me Time und " +
      "Familie und Beziehung geflossen sind, gegen die Ziele des Nutzers, dazu die nicht zuordenbare Zeit. " +
      "Für einen einzelnen Tag kommt die Tagesnutzung mit dazu, ein Wert von 0 bis 100 aus Balance, " +
      "Aufgaben, Mindeststandards und Ernährung. " +
      "Nehmen, wenn es um Ausgleich, Ueberlastung, zu wenig Zeit für sich oder für andere geht, " +
      "wenn er fragt, wie seine Woche war, oder wenn du beurteilen willst, ob ein Tag rund lief. " +
      "Ein leerer Bereich heisst, dass dort nichts im Kalender stand, nicht dass nichts passiert ist. " +
      "Sag das dazu, statt ihm etwas vorzuwerfen.",
    input_schema: {
      type: "object",
      properties: {
        tage: { type: "number", description: "Zeitraum in Tagen, 1 bis 90. Ohne Angabe 7. Mit 1 kommt die Tagesnutzung dazu." },
      },
    },
  },
  {
    name: "muster_erkennen",
    description:
      "Sucht Zusammenhänge über mehrere Wochen: was hängt bei diesem Nutzer wirklich mit seiner Energie, " +
      "Konzentration und Stimmung zusammen. Rechnet Korrelationen über Schlaf, Kalorien, Protein, Wasser, " +
      "Training und die im Kalender verplante Zeit. " +
      "Nehmen, wenn er fragt, warum er ständig müde oder unkonzentriert ist, wenn er über ein Muster redet, " +
      "oder wenn du eine Vermutung über Wochen prüfen willst. " +
      "Die Antwort nennt Zusammenhänge, keine Ursachen. Genau so gibst du sie auch weiter.",
    input_schema: {
      type: "object",
      properties: {
        tage: { type: "number", description: "Zeitraum in Tagen, 14 bis 180. Ohne Angabe 60." },
      },
    },
  },
  {
    name: "bericht_erstellen",
    description:
      "Baut den Bericht über die letzte Woche oder den letzten Monat: Kalorien, Protein, Wasser, " +
      "Training, Schlaf, Energie und Gewicht, jeweils mit der Zahl der Tage, auf denen der Wert beruht, " +
      "und dem Vergleich zum Zeitraum davor. " +
      "Nehmen, wenn er nach seiner Woche oder seinem Monat fragt, nach Fortschritt, oder wenn er etwas " +
      "zum Weiterschicken will. " +
      "Ein Schnitt aus weniger als einem Drittel der Tage kommt nicht vor: der beschreibt nicht den " +
      "Zeitraum, sondern die Tage, an denen er Lust zum Eintragen hatte. Das steht dann auch so da.",
    input_schema: {
      type: "object",
      properties: {
        tage: { type: "number", description: "7 für die Woche, 28 für den Monat. Ohne Angabe 7." },
      },
    },
  },
  {
    name: "belastung_abrufen",
    description:
      "Rechnet die Trainingslast der letzten 7 Tage gegen den Schnitt der letzten 28, beide in Minuten. " +
      "Nehmen, wenn er fragt, ob er zu viel oder zu wenig trainiert, ob er übertreibt, " +
      "ob eine Pause dran ist, oder wenn du vor einem Trainingsplan wissen willst, wo er gerade steht. " +
      "Die Antwort sagt, wie seine Woche zu seinem eigenen Schnitt steht. Sie sagt nichts über " +
      "Verletzungsrisiko, und du behauptest das auch nicht: die Quelle dafür ist umstritten. " +
      "Unter vier Einheiten in 28 Tagen kommt keine Zahl, sondern der Hinweis darauf.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "bereitschaft_abrufen",
    description:
      "Fasst zusammen, wie belastbar der Nutzer heute ist: Schlafqualität und Energie aus seinem " +
      "Morgen Check-in, seine Trainingslast, sein Stress aus dem letzten Wochenbogen. " +
      "Nehmen, wenn er fragt, ob er heute hart trainieren kann, wie seine Tagesform ist, " +
      "oder bevor du ihm für heute etwas Anstrengendes vorschlägst. " +
      "Das ist ausdrücklich keine Messung, daevo hat keinen Sensor. Es ist zusammengefasst, was er " +
      "selbst angegeben hat. Gib es genau so weiter und tu nie so, als wäre es Physiologie. " +
      "Mit fokus nur ein Teil: schlaf für die letzte Nacht aus Apple Health, koerper für HRV, " +
      "Ruhepuls und die abgeleitete Lage, regeneration für die Erholung je Muskel aus dem Protokoll.",
    input_schema: {
      type: "object",
      properties: { fokus: { type: "string", enum: ["schlaf", "koerper", "regeneration"] } },
    },
  },
  {
    name: "widersprueche_pruefen",
    description:
      "Vergleicht, was sich der Nutzer vornimmt, mit dem, was seine Daten zeigen: Ziele gegen Durchschnitt, " +
      "Trainingsplan gegen eingetragene Einheiten, wichtige Aufgaben gegen ihr Alter, " +
      "Kundenarbeit gegen Zeit für den Aufbau. " +
      "Nehmen, wenn er über Fortschritt, Disziplin oder seine Ziele redet, wenn er sich fertigmacht, " +
      "oder wenn er wissen will, woran es liegt. " +
      "Jeder Punkt ist eine anstehende Entscheidung, kein Vorwurf. Manchmal ist die Antwort, das Ziel zu ändern.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "gewicht_eintragen",
    description:
      "Trägt eine Wiegung ein. Nehmen, sobald der Nutzer sein eigenes, gemessenes Gewicht nennt, auch nebenbei. " +
      "Nicht nehmen für ein Wunschgewicht und nicht für das Gewicht eines anderen. " +
      "Ohne regelmässige Wiegungen kann der Verlauf nichts messen und jede Zielkorrektur bleibt geraten.",
    input_schema: {
      type: "object",
      properties: {
        kg: { type: "number", description: "Gewicht in Kilogramm, 30 bis 300." },
        tag: { type: "string", description: "Nur wenn er einen früheren Tag nennt: gestern, vorgestern oder JJJJ-MM-TT." },
      },
      required: ["kg"],
    },
  },
  {
    name: "training_eintragen",
    description:
      "Hält eine absolvierte Trainingseinheit fest. Nehmen, wenn der Nutzer von einem Training erzählt, " +
      "das schon stattgefunden hat. Nennt er keine Dauer, fragst du danach, statt eine zu schätzen. " +
      "Nicht nehmen für geplante Einheiten, für ein Training, das ausgefallen ist, und nicht für das Training eines anderen.",
    input_schema: {
      type: "object",
      properties: {
        art: {
          type: "string",
          enum: ["strength", "team_sport", "cardio", "mobility"],
          description: "Art der Einheit.",
        },
        minuten: { type: "number", description: "Dauer in Minuten, 5 bis 480." },
        notiz: { type: "string", description: "Was gemacht wurde, wie es lief, kurz gefasst." },
        tag: { type: "string", description: "Nur wenn er einen früheren Tag nennt: gestern, vorgestern oder JJJJ-MM-TT." },
      },
      required: ["art", "minuten"],
    },
  },
  {
    name: "saetze_eintragen",
    description:
      "Schreibt gemachte Sätze mit Gewicht und Wiederholungen ins Trainingsprotokoll, dort lesen Kurve, Muskelkarte und " +
      "Steigerung. Nehmen, sobald der Nutzer Übungen nennt, die er gemacht hat: \"Bankdrücken 3x8 80 kg\", \"nur Bankdrücken " +
      "und Rudern aus dem Plan, dafür 2 Sätze Seitheben am Kabel\". plan nur: genau die genannten Übungen, der Rest gilt als " +
      "ausgelassen. plan ganz: die ganze Einheit bis auf weggelassen. Der Plan selbst bleibt unverändert. Zahlen, die er nicht " +
      "nennt, lässt du weg, die App fragt danach. Rate nie ein Gewicht. Das Training im Tag legt die App selbst an, " +
      "training_eintragen rufst du dafür nicht zusätzlich auf.",
    input_schema: {
      type: "object",
      properties: {
        uebungen: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string", description: "Name, wie der Nutzer ihn sagt." },
              anzahl: { type: "number", description: "Zahl der Sätze, wenn er keine Werte nennt." },
              saetze: { type: "array", description: "Je Satz ein Eintrag.", items: { type: "object", properties: { kg: { type: "number" }, wdh: { type: "number" }, sekunden: { type: "number" } } } },
              reserve: { type: "number", description: "Wiederholungen in Reserve, wenn genannt." },
            },
            required: ["name"],
          },
        },
        plan: { type: "string", enum: ["nur", "ganz"] },
        weggelassen: { type: "array", items: { type: "string" }, description: "Übungen aus dem Plan, die er nicht gemacht hat." },
        wieLetztesMal: { type: "boolean", description: "true, wenn er sagt, die Zahlen waren wie beim letzten Mal." },
        minuten: { type: "number", description: "Dauer, nur wenn er sie nennt." },
        tag: { type: "string", description: "JJJJ-MM-TT, nur für einen früheren Tag." },
      },
      required: ["uebungen"],
    },
  },
  {
    name: "profil_aendern",
    description:
      "Ändert dauerhafte Angaben im Profil. Nehmen, wenn sich etwas wirklich geändert hat: " +
      "neues Ziel, neue Schlafenszeit, andere Schrittzahl im Alltag, anderer Job, ein anderes Protein oder Kalorienziel. " +
      "Nicht nehmen für eine einzelne Wiegung, dafür gibt es gewicht_eintragen. " +
      "Nur die Felder mitgeben, die sich ändern.",
    input_schema: {
      type: "object",
      properties: {
        ziel: { type: "string", enum: ["fat_loss", "maintain", "lean_bulk"], description: "Neues Ziel." },
        gewichtKg: { type: "number", description: "Neues Ausgangsgewicht für die Rechnung." },
        schritte: { type: "number", description: "Durchschnittliche Schritte am Tag." },
        aufstehen: { type: "string", description: "Neue Aufstehzeit im Format HH:MM." },
        schlafen: { type: "string", description: "Neue Schlafenszeit im Format HH:MM." },
        proteinZielG: {
          type: "number",
          description:
            "Gewünschtes Proteinziel in Gramm am Tag, wenn der Nutzer sein Ziel ändern will, etwa weil es zu hoch ist. " +
            "Die App speichert es als Korrektur zum Vorschlag und hält 1,6 g je kg als Untergrenze.",
        },
        kcalZiel: {
          type: "number",
          description: "Gewünschtes Kalorienziel am Tag, wenn der Nutzer es ausdrücklich anders will. Höchstens 1000 kcal neben dem Vorschlag.",
        },
        verbrauch: {
          type: "number",
          description:
            "Der gemessene tatsächliche Kalorienverbrauch am Tag. Ersetzt die Schätzung aus der Formel. " +
            "Das Tagesziel rechnet die App daraus selbst, je nach Ziel des Nutzers. " +
            "Nur nach verlauf_abrufen setzen und nur mit dem Wert, der dort als gemessener Verbrauch steht.",
        },
      },
    },
  },
  {
    name: "einkaufsliste_erstellen",
    description:
      "Rechnet aus den Tageszielen eine Einkaufsliste und speichert sie. " +
      "Nehmen, wenn der Nutzer einkaufen geht, nach einer Liste fragt oder sagt, sein Kühlschrank sei leer. " +
      "Nicht nehmen, wenn er nur wissen will, was er jetzt essen soll, dafür gibt es mahlzeit_vorschlagen.",
    input_schema: {
      type: "object",
      properties: {
        tage: { type: "number", description: "Für wie viele Tage eingekauft wird, 1 bis 14. Ohne Angabe 7." },
        meiden: {
          type: "array",
          items: { type: "string" },
          description: "Lebensmittel, die nicht auf die Liste dürfen. Unverträglichkeiten aus dem Gedächtnis gehören hier rein.",
        },
      },
    },
  },
  {
    name: "einkaufsliste_abrufen",
    description:
      "Liest die gespeicherte Einkaufsliste mit dem Stand jedes Postens. " +
      "Nehmen, bevor du über die Liste sprichst, und wenn der Nutzer im Laden steht.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "einkaufsliste_abhaken",
    description:
      "Setzt den Stand eines Postens auf der Einkaufsliste. " +
      "gekauft, wenn er im Wagen liegt. zuhause, wenn der Nutzer sagt, dass er es noch hat. offen macht das rückgängig. " +
      "posten darf mehrere Namen tragen, durch Komma getrennt: dann in EINEM Aufruf, nicht je Posten einer. " +
      "Bei zuhause steht am Ende der Antwort die Frage nach Ideen für Mahlzeiten, die du unverändert übernimmst.",
    input_schema: {
      type: "object",
      properties: {
        posten: { type: "string", description: "Name des Postens oder mehrere, durch Komma getrennt." },
        stand: { type: "string", enum: ["gekauft", "zuhause", "offen"], description: "Neuer Stand." },
      },
      required: ["posten", "stand"],
    },
  },
  {
    name: "training_heute",
    description:
      "Rechnet eine Einheit für heute oder einen der nächsten Tage aus Partien und Minuten, mit Erfahrung, Ort, " +
      "Beschwerden und Fokus aus dem Trainingsplan, speichert sie und zeigt im Chat einen Knopf zum Starten. Nehmen, " +
      "sobald der Nutzer sagt, was er trainieren will, etwa \"heute Push, 60 Minuten\", \"morgen um 14 Uhr Pull\" " +
      "oder \"stell mir ein Beintraining zusammen\". Nur die Partien, die er für diesen Tag nennt: erwähnt er, was " +
      "er gestern trainiert hat, gehört das nicht in die Einheit. Nennt er einen anderen Tag, tag setzen, nennt er " +
      "eine Uhrzeit, uhrzeit setzen: dann trägt die App das Training auch in den Kalender ein. " +
      "Übungen, Sätze und Wiederholungen nie selbst schreiben, sie kommen aus diesem Werkzeug. Push ist Brust, " +
      "Schultern, Trizeps, Pull ist Rücken und Bizeps, Arme sind Bizeps und Trizeps. Das Werkzeug " +
      "nimmt selbst die Übungen aus den letzten Trainings des Nutzers. Woher sie stammen, steht im Ergebnis: sag nur das, und " +
      "nenn, was dort neu heisst, auch neu. neu nur, wenn der Nutzer " +
      "ausdrücklich neue Übungen will. Eine einzelne Übung ändern: weglassen oder tauschen mit ihrem Namen, ohne " +
      "gruppen. Das gilt auch, wenn du selbst siehst, dass eine Übung nicht passt, etwa ein Drücken an einem " +
      "Zugtag: dann änderst du sie mit diesem Werkzeug, statt dem Nutzer zu sagen, er soll sie weglassen. " +
      "Nennt der Nutzer selbst Übungen, Sätze, Wiederholungen oder einen Supersatz, baut uebungen genau diese Einheit, in " +
      "seiner Reihenfolge und mit seinen Zahlen, ohne Partien. Jede genannte Übung einzeln, auch Wiederholungen derselben " +
      "Übung nicht zusammenfassen, und nichts weglassen oder dazuerfinden. Sagt er nur, dass etwas dazukommt oder sich " +
      "eine Satzzahl ändert, hinzufuegen statt uebungen. Pausen zwischen den Sätzen setzt du mit pause an der Übung, in Sekunden, " +
      "auch bei hinzufuegen für eine Übung, die schon in der Einheit steht. Sag nie, dass du eine Pause nicht hinterlegen kannst. " +
      "Gilt eine Änderung dauerhaft für den Plan, nimmst du trainingsplan_uebung_aendern. " +
      "Ausdauer wie Fahrrad oder Laufband gehört in cardio und nie in uebungen.",
    input_schema: {
      type: "object",
      properties: {
        gruppen: {
          type: "array",
          items: { type: "string", enum: ["push", "pull", "beine", "po", "brust", "ruecken", "schultern", "bizeps", "trizeps", "rumpf"] },
          description: "Die Partien der Einheit. push und pull wie gesagt übergeben, die App löst sie auf.",
        },
        tag: { type: "string", description: "JJJJ-MM-TT, wenn die Einheit nicht für heute ist. Höchstens sieben Tage voraus." },
        uhrzeit: { type: "string", description: "HH:MM, nur wenn der Nutzer eine Uhrzeit genannt hat." },
        minuten: { type: "number", description: "Dauer in Minuten, 20 bis 120. Ohne Angabe 60." },
        neu: { type: "boolean", description: "true, wenn der Nutzer andere Übungen als letztes Mal will. Ohne Partien gilt die Einheit von heute." },
        weglassen: { type: "array", items: { type: "string" }, description: "Namen von Übungen, die aus der Einheit für diesen Tag fallen." },
        tauschen: { type: "array", items: { type: "string" }, description: "Namen von Übungen, die gegen eine andere derselben Bewegung getauscht werden." },
        uebungen: {
          type: "array",
          description: "Die ganze Einheit, wie der Nutzer sie gesagt hat. Ersetzt die Einheit des Tages.",
          items: {
            type: "object",
            properties: {
              name: { type: "string", description: "Name der Übung, so wie gesagt, etwa \"Seitheben am Kabelzug\"." },
              saetze: { type: "number", description: "Sätze, nur wenn genannt." },
              wdh: { type: "string", description: "Wiederholungen, \"8\" oder \"8-12\", nur wenn genannt." },
              reserve: { type: "number", description: "Wiederholungen in Reserve, nur wenn genannt." },
              pause: { type: "number", description: "Pause zwischen den Sätzen in Sekunden, 15 bis 600, nur wenn genannt: \"90 Sekunden\" ist 90, \"2 Minuten\" ist 120." },
              masse: { type: "object", description: "Was die Spalten bedeuten, wenn nicht Kilo und Wiederholungen. last: kg, ohne, stufe (Intensität), kmh, km oder watt. menge: wdh, sek, min oder m. Beispiele: Plank 60 Sekunden ist last ohne, menge sek und wdh \"60\". Ergometer 20 Minuten auf Stufe 12 ist last stufe, menge min und wdh \"20\". Nur setzen, wenn der Nutzer Zeit, Dauer oder Intensität statt Kilo und Wiederholungen meint.", properties: { last: { type: "string", enum: ["kg", "ohne", "stufe", "kmh", "km", "watt"] }, menge: { type: "string", enum: ["wdh", "sek", "min", "m"] } } },
              superset: { type: "string", description: "Name der Partnerübung, wenn beide im Supersatz laufen. An beiden Übungen setzen." },
            },
            required: ["name"],
          },
        },
        hinzufuegen: {
          type: "array",
          description: "Übungen, die zur Einheit des Tages dazukommen oder deren Sätze sich ändern. Gleiche Felder wie uebungen.",
          items: {
            type: "object",
            properties: {
              name: { type: "string" }, saetze: { type: "number" }, wdh: { type: "string" }, reserve: { type: "number" }, pause: { type: "number", description: "Pause zwischen den Sätzen in Sekunden, 15 bis 600, nur wenn genannt: \"90 Sekunden\" ist 90, \"2 Minuten\" ist 120." },
              masse: { type: "object", description: "Was die Spalten bedeuten, wenn nicht Kilo und Wiederholungen. last: kg, ohne, stufe (Intensität), kmh, km oder watt. menge: wdh, sek, min oder m. Beispiele: Plank 60 Sekunden ist last ohne, menge sek und wdh \"60\". Ergometer 20 Minuten auf Stufe 12 ist last stufe, menge min und wdh \"20\". Nur setzen, wenn der Nutzer Zeit, Dauer oder Intensität statt Kilo und Wiederholungen meint.", properties: { last: { type: "string", enum: ["kg", "ohne", "stufe", "kmh", "km", "watt"] }, menge: { type: "string", enum: ["wdh", "sek", "min", "m"] } } }, superset: { type: "string" },
            },
            required: ["name"],
          },
        },
        cardio: {
          type: "array",
          description: "Ausdauer in der Einheit, etwa Fahrrad 30 Minuten 15 km.",
          items: {
            type: "object",
            properties: { art: { type: "string" }, minuten: { type: "number" }, km: { type: "number" } },
            required: ["art"],
          },
        },
      },
      required: [],
    },
  },
  {
    name: "anderes_gym",
    description:
      "Merkt, dass der Nutzer in einem anderen Gym trainiert als sonst. Jedes Gym hat andere Maschinen, deshalb zählen die Gewichte " +
      "dieses Tages nicht für Verlauf, Bestwert und Steigerung. Nehmen, sobald er sagt, dass er heute woanders trainiert oder dass ein " +
      "früheres Training in einem anderen Gym war, dann mit tag. an false, wenn es doch sein normales Gym ist. Will er zugleich ein " +
      "Training, danach training_heute aufrufen.",
    input_schema: {
      type: "object",
      properties: {
        an: { type: "boolean", description: "true: anderes Gym. false: wieder das normale." },
        tag: { type: "string", description: "JJJJ-MM-TT, nur wenn es nicht um heute geht." },
      },
      required: ["an"],
    },
  },
  {
    name: "taeglich_eintragen",
    description:
      "Lebensmittel und Mahlzeiten, die der Nutzer regelmässig gleich zu sich nimmt, trägt daevo damit selbst ein, ohne dass er sie wieder erfasst. " +
      "Nutze es, sobald jemand etwas jeden Tag, automatisch oder an festen Wochentagen eingetragen haben will: 'trag jeden Tag 10 ml Omega-3-Öl ein'. " +
      "Sag nie, das gehe nicht, und biete dafür keine Erinnerung an. anlegen: beschreibung mit Menge, ohne sie gilt die zuletzt erfasste Mahlzeit. " +
      "anzeigen: die Liste. aendern: beschreibung nennt den Eintrag, neu das neue Essen, dazu uhrzeit oder wochentage. pausieren, fortsetzen, loeschen: beschreibung nennt den Eintrag. " +
      "Nur auf ausdrücklichen Wunsch: 'ich esse jeden Morgen Haferflocken' ist eine Angabe und kein Auftrag. Eine einzelne Mahlzeit von heute gehört zu mahlzeit_erfassen.",
    input_schema: {
      type: "object",
      properties: {
        aktion: { type: "string", enum: ["anlegen", "anzeigen", "aendern", "pausieren", "fortsetzen", "loeschen"] },
        beschreibung: { type: "string", description: "Das Essen mit Menge, so wie gesagt: \"10 ml Omega-3-Öl\". Bei bestehenden der Name." },
        neu: { type: "string", description: "Nur bei aendern: das neue Essen mit Menge." },
        uhrzeit: { type: "string", description: "HH:MM. Ohne Angabe die Uhrzeit von jetzt." },
        wochentage: { type: "array", items: { type: "number" }, description: "1 Montag bis 7 Sonntag. Leer heisst jeden Tag." },
      },
      required: ["aktion"],
    },
  },
  {
    name: "supplements_verwalten",
    description:
      "Zeigt oder ändert die Supplements des Nutzers: was er nimmt, wie viel und um wie viel Uhr, und ob daevo daran erinnert. " +
      "anzeigen: die Liste nennen. hinzufuegen: ein neues eintragen, zum Beispiel 'Magnesium 200 mg um 21:30'. " +
      "aendern: Dosis, Uhrzeit oder Erinnerung eines bestehenden ändern, name nennt es. entfernen: von der Liste nehmen. " +
      "Nicht nach Erlaubnis fragen, speichern und sagen, was jetzt gilt. Dosierungen aus eigenem Wissen schlägst du nie vor: " +
      "für Empfehlungen gibt es schlaf_analysieren, dessen Tabelle hat Quelle und Grenze. Nennt der Nutzer selbst eine Dosis, trägst du sie ein.",
    input_schema: {
      type: "object",
      properties: {
        aktion: { type: "string", enum: ["anzeigen", "hinzufuegen", "aendern", "entfernen"] },
        name: { type: "string", description: "Name des Supplements, so wie gesagt." },
        dosis: { type: "string", description: "Wie viel, als Text: \"200 mg\", \"3 g\", \"2 Kapseln\". Nur wenn genannt." },
        uhrzeit: { type: "string", description: "HH:MM. Ohne Angabe bei hinzufuegen 21:30." },
        erinnern: { type: "boolean", description: "true, wenn daevo erinnern soll, false, wenn nicht. Ohne Angabe bei hinzufuegen true." },
      },
      required: ["aktion"],
    },
  },
  {
    name: "schlaf_analysieren",
    description:
      "Sucht in den Daten des Nutzers, woran schlechte Nächte liegen könnten: spätes Einschlafen, spätes Essen, spätes Training. " +
      "Liefert dazu Änderungen für Abendroutine, Essen und Tagesplanung und, als Orientierung mit Quelle, Dosis und Uhrzeit " +
      "passender Supplements. Nehmen, wenn der Nutzer fragt, warum er schlecht schläft, was er für besseren Schlaf tun oder nehmen soll, " +
      "oder wenn er von schlechten Nächten erzählt. Es braucht zehn Nächte mit Schlafdaten und zwei schlechte in Folge, sonst sagt das " +
      "Werkzeug das. Zahlen, Dosen und Uhrzeiten nennst du nur aus dem Ergebnis, nie aus dem Gedächtnis. Was das Werkzeug als Frage stellt, " +
      "stellst du dem Nutzer, statt zu raten. Übernimmt er einen Vorschlag, trägst du ihn mit supplements_verwalten ein.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "trainingsplan_uebung_aendern",
    description:
      "Ändert dauerhaft Pause, Sätze, Wiederholungen oder Reserve einer Übung im gespeicherten Trainingsplan und " +
      "speichert sofort. Nehmen, sobald der Nutzer sagt, dass sich etwas an einer Übung im Plan ändern soll: " +
      "\"bei den Klimmzügen 2 Minuten Pause\", \"Rudern nur 90 Sekunden\", \"mach überall 3 Sätze\". " +
      "uebung ist der Name, wie der Nutzer ihn sagt, oder \"alle\" für jede Übung. einheit nur, wenn die Änderung nur in " +
      "einer Einheit gelten soll. Nicht nach Erlaubnis fragen, speichern und sagen, was jetzt gilt. Für die Einheit " +
      "von heute allein gibt es training_heute mit pause an der Übung. Sag nie, dass du eine Pause nicht hinterlegen kannst. " +
      "Mit aktion tauscht (neu), entfernt oder ergänzt es eine Übung im Plan, mit nurHeute nur in der Einheit von heute.",
    input_schema: {
      type: "object",
      properties: {
        uebung: { type: "string", description: "Name der Übung oder \"alle\"." },
        aktion: { type: "string", enum: ["werte", "tauschen", "entfernen", "hinzufuegen"], description: "Ohne Angabe werte." },
        neu: { type: "string", description: "Beim Tauschen die neue Übung." },
        nurHeute: { type: "boolean", description: "true, wenn es nur heute gilt." },
        einheit: { type: "string", description: "Titel der Einheit, etwa \"Oberkörper 1\". Ohne Angabe in allen Einheiten." },
        pause: { type: "number", description: "Pause in Sekunden, 15 bis 600." },
        saetze: { type: "number", description: "Sätze, 1 bis 10." },
        wdh: { type: "string", description: "Wiederholungen, \"8\" oder \"8-12\"." },
        reserve: { type: "number", description: "Wiederholungen in Reserve, 0 bis 5." },
        masse: { type: "object", description: "Was die Spalten bedeuten, wenn nicht Kilo und Wiederholungen. last: kg, ohne, stufe (Intensität), kmh, km oder watt. menge: wdh, sek, min oder m. Beispiele: Plank 60 Sekunden ist last ohne, menge sek und wdh \"60\". Ergometer 20 Minuten auf Stufe 12 ist last stufe, menge min und wdh \"20\". Nur setzen, wenn der Nutzer Zeit, Dauer oder Intensität statt Kilo und Wiederholungen meint.", properties: { last: { type: "string", enum: ["kg", "ohne", "stufe", "kmh", "km", "watt"] }, menge: { type: "string", enum: ["wdh", "sek", "min", "m"] } } },
      },
      required: ["uebung"],
    },
  },
  {
    name: "trainingsplan_abrufen",
    description:
      "Liefert das Training eines Tages: Termin aus dem Wochenplan und die Einheit aus dem gespeicherten " +
      "Trainingsplan mit Übungen, Sätzen und Wiederholungen. Nehmen bei \"was trainiere ich heute\" oder " +
      "\"welche Übungen morgen\". Übungen nie aus dem Gedächtnis nennen, sie stehen im Plan. " +
      "Je Übung steht, was heute dran ist, gerechnet aus dem Protokoll. Gewichte nur von dort nennen, nie schätzen.",
    input_schema: {
      type: "object",
      properties: {
        inTagen: { type: "number", description: "0 heute, 1 morgen, bis 6." },
      },
    },
  },
  {
    name: "essensplan_abrufen",
    description:
      "Liefert, was an einem Tag gegessen werden soll, genau wie im Briefing und Kalender: selbst gewählte Mahlzeiten " +
      "und Gerichte mit Zutaten, Mengen, Kalorien und Protein, und was doppelt gekocht wird oder vom Vortag ist. Nehmen bei " +
      "\"was esse ich heute laut Plan\" oder \"was koche ich morgen\". Gerichte und Mengen nie selbst erfinden, " +
      "sie stehen im Plan und sind auf das Tagesziel gerechnet. Nicht nehmen, wenn der Nutzer einen Plan aus seinem " +
      "Kühlschrank oder Vorrat will: dafür vorratsplan_erstellen.",
    input_schema: {
      type: "object",
      properties: {
        inTagen: { type: "number", description: "0 heute, 1 morgen, bis 6." },
      },
    },
  },
  {
    name: "mein_essensplan",
    description:
      "Der eigene Wochenplan fürs Essen, gebaut aus dem, was der Nutzer normalerweise isst. aktion interview: er will so " +
      "einen Plan erstellen, einsprechen oder neu machen. Die App zeigt dann einen Knopf zum Interview, frag die Mahlzeiten nicht " +
      "selbst im Chat ab. aktion lesen: der Plan mit Tagen, Mengen, Kalorien und Protein, nimm das auch, bevor du Verbesserungen " +
      "nennst. aktion aendern: eine Mahlzeit im Plan dauerhaft ersetzen oder streichen, etwa \"im Wochenplan freitags abends " +
      "Pizza\". Nicht für eine Mahlzeit nur heute und nicht für Trainingspläne.",
    input_schema: {
      type: "object",
      properties: {
        aktion: { type: "string", enum: ["interview", "lesen", "aendern"] },
        mahlzeit: { type: "string", enum: ["fruehstueck", "mittagessen", "abendessen", "snack"] },
        tage: { type: "array", items: { type: "number" }, description: "Wochentage, 0 Sonntag bis 6 Samstag. Leer heisst jeden Tag." },
        essen: { type: "string", description: "Was es stattdessen gibt, mit Mengen, wie der Nutzer es gesagt hat." },
        streichen: { type: "boolean", description: "Die Mahlzeit an diesen Tagen herausnehmen." },
      },
      required: ["aktion"],
    },
  },
  {
    name: "kalender_training_merken",
    description:
      "Merkt, was ein Termin mit allgemeinem Titel wie \"Training\" im Kalender des Nutzers wirklich ist, etwa Volleyball, " +
      "Krafttraining oder Yoga. Danach rechnet die App jeden Termin mit diesem Titel richtig. Nehmen, wenn der Nutzer sagt, was " +
      "sein Kalendertermin ist (\"Training im Kalender ist Volleyball\") oder auf die Frage danach antwortet. Nie raten.",
    input_schema: {
      type: "object",
      properties: {
        titel: { type: "string", description: "Der Titel des Termins im Kalender, etwa Training." },
        antwort: { type: "string", description: "Was für ein Training es ist, in den Worten des Nutzers, etwa Volleyball." },
      },
      required: ["titel", "antwort"],
    },
  },
  {
    name: "vorratsplan_erstellen",
    description:
      "Baut einen Essensplan oder eine Mahlzeit NUR aus dem, was der Nutzer zu Hause hat, mit Mengen gegen sein " +
      "Tagesziel. Ein Foto vom Kühlschrank in dieser Nachricht liest das Werkzeug selbst. Nennt er, was er hat, gilt " +
      "genau das und nicht der alte Vorrat. Nehmen bei \"mach mir einen Plan aus meinem Kühlschrank\", \"was kann ich die " +
      "nächsten Tage aus dem machen, was ich habe\" oder \"Essensplan aus meinem Vorrat\". Die App wählt die Gerichte " +
      "nach festen Regeln: Frühstück ohne Reis und Kartoffeln, nie dieselbe Eiweißquelle zweimal am Tag. Den Plan " +
      "unverändert wiedergeben, samt der Frage und den [[Knöpfen]] am Ende. Nie Gerichte, Zutaten oder Mengen ändern " +
      "oder dazuerfinden. Was fehlt, fragt der Plan selbst.",
    input_schema: {
      type: "object",
      properties: {
        tage: { type: "number", description: "Wie viele Tage, 1 bis 7. Fehlt es, bis Sonntag, mindestens drei." },
        arten: { type: "array", items: { type: "string", enum: ["fruehstueck", "mittagessen", "abendessen"] }, description: "Nur wenn er bestimmte Mahlzeiten will, etwa nur das Abendessen." },
        heute: { type: "boolean", description: "Der Plan soll heute beginnen, auch wenn es schon Nachmittag ist." },
        zutaten: { type: "array", items: { type: "string" }, description: "Was er in seinen Nachrichten als vorhanden genannt hat, wörtlich. Nichts ergänzen." },
        dazu: { type: "array", items: { type: "string" }, description: "Was er nach dem letzten Plan noch hat oder besorgt. Der Plan wird damit neu gebaut." },
      },
    },
  },
  {
    name: "wochenrueckblick",
    description:
      "Der Wochenrückblick wie ein Abschlussgespräch: Zahlen zu Protein, Kalorien, Wasser, Training, Gewicht und " +
      "Schlaf aus allem, was eingetragen ist, was gut lief, was besser geht, zwei bis drei konkrete Tipps und der " +
      "Fokus. Mittwochs Zwischenstand seit Montag, sonst die Woche. Nehmen bei \"wie lief meine Woche\", " +
      "\"Wochenrückblick\" oder \"Zwischenstand\". Tage ohne Eintrag sind Lücken und kein Tag ohne Essen, das " +
      "rechnet die App schon so. Zahlen nie selbst ergänzen, du darfst den Text in deinen Worten zusammenfassen.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "essensverlauf_abrufen",
    description:
      "Liest, was an einem früheren Tag gegessen wurde, mit Uhrzeit, Posten und Summen, oder den Schnitt einer Woche: " +
      "Kalorien, Protein, Fett, Kohlenhydrate gegen das Ziel, Verbrauch und Defizit oder Überschuss. Nehmen bei " +
      "\"was hab ich gestern gegessen\", \"wie viel hatte ich am Montag\", \"mein Wochenschnitt\", \"wie groß ist mein " +
      "Defizit\". Für heute gibt es tagesstand_abrufen. Tage ohne Eintrag und Tage unter der Hälfte des Ziels zählen " +
      "nicht in den Schnitt, das rechnet die App schon so. Zahlen nie selbst ergänzen.",
    input_schema: {
      type: "object",
      properties: {
        tag: { type: "string", description: "JJJJ-MM-TT, nicht in der Zukunft. Bei woche die Woche, in der der Tag liegt." },
        tageZurueck: { type: "number", description: "Statt tag: 1 gestern, 2 vorgestern. Ohne Angabe gestern." },
        woche: { type: "boolean", description: "true für den Wochenschnitt Montag bis Sonntag statt eines Tages." },
        wochenZurueck: { type: "number", description: "Mit woche: 0 diese Woche, 1 letzte Woche." },
      },
    },
  },
  {
    name: "einkaufsliste_ergaenzen",
    description:
      "Setzt Posten auf die Einkaufsliste, die der Nutzer selbst nennt: \"setz Reis und Brokkoli auf die Liste\". " +
      "Legt die Liste an, wenn es noch keine gibt. Ein Posten, der schon draufsteht, wird wieder offen. " +
      "Nicht nehmen, um eine Liste aus den Zielen zu rechnen, dafür gibt es einkaufsliste_erstellen.",
    input_schema: {
      type: "object",
      properties: {
        posten: {
          type: "array",
          items: { type: "string" },
          description: "Je Posten ein Eintrag, so wie der Nutzer ihn nennt, gern mit Menge: \"Hähnchenbrust 500 g\".",
        },
      },
      required: ["posten"],
    },
  },
  {
    name: "standards_abrufen",
    description:
      "Liefert die vereinbarten Mindeststandards und wie gut sie zuletzt gehalten wurden. " +
      "Vor jeder Aussage über Standards aufrufen. Nehmen, wenn der Nutzer unzufrieden mit sich ist, " +
      "wenn er eine schlechte Woche hatte oder wenn er fragt, wie er dasteht.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "standard_setzen",
    description:
      "Legt einen neuen Mindeststandard an, ändert einen bestehenden oder nimmt ihn heraus, und speichert sofort. " +
      "Ein Mindeststandard ist die Untergrenze, nicht das Ziel. Er muss auch in einer schlechten Woche zu halten sein. " +
      "Nehmen, wenn der Nutzer sich auf etwas festlegt, das ab jetzt immer gelten soll, oder sagt, dass ein " +
      "Standard so nicht zu halten ist und angepasst werden soll: 'Handy nur noch dreimal die Woche vor 23 Uhr " +
      "weg' ist art handy_aus, kadenz woechentlich, ziel 3, uhrzeit 23:00. Nicht nach Erlaubnis fragen. " +
      "Gibt es schon einen Standard derselben Art, wird er geändert und kein zweiter angelegt.",
    input_schema: {
      type: "object",
      properties: {
        text: { type: "string", description: "Der Standard als ein Satz aus Sicht des Nutzers, beginnend mit Ich." },
        kadenz: { type: "string", enum: ["taeglich", "woechentlich"], description: "Gilt er je Tag oder je Woche." },
        art: {
          type: "string",
          enum: ["protein", "wasser", "training", "schritte", "erfassen", "schlafenszeit", "handy_aus", "frei"],
          description: "Woran der Standard gemessen wird. frei, wenn die App ihn nicht selbst messen kann.",
        },
        ziel: { type: "number", description: "Der Mindestwert. Bei frei die Anzahl der Tage oder Male." },
        id: { type: "string", description: "Kennung eines bestehenden Standards, wenn bekannt." },
        uhrzeit: { type: "string", description: "HH:MM bei schlafenszeit und handy_aus: bis wann." },
        entfernen: { type: "boolean", description: "Wahr, wenn der Standard ganz wegfallen soll." },
      },
      required: ["text", "kadenz", "art", "ziel"],
    },
  },
  {
    name: "standard_bestaetigen",
    description:
      "Hält fest, dass ein Standard heute gehalten wurde, den die App nicht selbst messen kann, " +
      "etwa Schlafenszeit oder Handy weglegen. Nehmen, wenn der Nutzer das von sich aus sagt oder auf Nachfrage bejaht.",
    input_schema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Kennung des Standards aus standards_abrufen." },
        gehalten: { type: "boolean", description: "true wenn gehalten, false wenn nicht." },
      },
      required: ["id", "gehalten"],
    },
  },
  {
    name: "gedaechtnis_durchsuchen",
    description:
      "Sucht in frühreren Notizen. Nehmen, wenn der Nutzer sich auf etwas Früheres bezieht " +
      "oder wenn eine Antwort von seiner Vorgeschichte abhängt.",
    input_schema: {
      type: "object",
      properties: { frage: { type: "string", description: "Wonach gesucht wird." } },
      required: ["frage"],
    },
  },
  {
    name: "zyklus",
    description:
      "Menstruationszyklus der Nutzerin: abrufen, Beginn oder Ende der Periode eintragen, Beschwerden des Tages " +
      "eintragen. Zyklustag, Phase, Vorhersage und die Trainingsempfehlung rechnet die App, nenn sie nur von hier. " +
      "Nach Phase zu trainieren ist nicht belegt: passe das Training an die " +
      "Beschwerden an, nicht an die Phase. Die Vorhersage ist keine Messung und nicht zur Verhütung geeignet.",
    input_schema: {
      type: "object",
      properties: {
        aktion: { type: "string", enum: ["abrufen", "periode_beginn", "periode_ende", "symptome"] },
        tag: { type: "string", description: "Datum als JJJJ-MM-TT, ohne Angabe heute." },
        symptome: {
          type: "array",
          items: { type: "string", enum: ["kraempfe", "muede", "kopfschmerz", "stimmung", "blaehbauch", "brust", "schlaf"] },
        },
      },
      required: ["aktion"],
    },
  },
  {
    name: "lebensmittel_anlegen",
    description:
      "Speichert ein eigenes Lebensmittel mit Werten je 100 g, damit daevo es beim Erfassen, im Editor und beim " +
      "Nachschlagen kennt. Nehmen, wenn der Nutzer Werte von einer Packung nennt oder ein Produkt anlegen will, das " +
      "keine Datenbank findet, etwa nach \"Noch nicht gespeichert\" von produkt_nachschlagen. Nur Werte, die der " +
      "Nutzer genannt hat oder die auf einem Foto des Etiketts stehen, nie geschätzte. Gleicher Name ersetzt.",
    input_schema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Name, wie der Nutzer es nennt, etwa \"Omas Kuchen\"." },
        kcal: { type: "number", description: "kcal je 100 g" },
        proteinG: { type: "number", description: "Eiweiß je 100 g" },
        fatG: { type: "number", description: "Fett je 100 g" },
        carbsG: { type: "number", description: "Kohlenhydrate je 100 g" },
        portionG: { type: "number", description: "Übliche Portion in Gramm, wenn genannt." },
      },
      required: ["name", "kcal"],
    },
  },
  {
    name: "plan_uebernehmen",
    description:
      "Übernimmt einen Trainingsplan, den der Nutzer als Foto, Screenshot, PDF oder Text schickt, als seinen Plan in daevo. " +
      "Lies jede Einheit und jede Übung genau so ab, wie sie dasteht: Name, Sätze, Wiederholungen, Reserve oder RIR, " +
      "Pause, Supersatz. Nichts ergänzen, nichts weglassen, keine eigenen Übungen dazuschreiben. daevo ordnet die " +
      "Namen der eigenen Datenbank zu, was es nicht kennt, bleibt unter dem abgelesenen Namen. Danach sagst du, welche " +
      "Übungen nicht zugeordnet werden konnten. Erst aufrufen, wenn der Nutzer will, dass der Plan übernommen wird.",
    input_schema: {
      type: "object",
      properties: {
        einheiten: {
          type: "array",
          description: "Je Trainingstag eine Einheit, in der Reihenfolge des Plans.",
          items: {
            type: "object",
            properties: {
              titel: { type: "string", description: "Name der Einheit, etwa \"Push\", \"Tag A\", \"Oberkörper 1\"." },
              uebungen: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    name: { type: "string" },
                    saetze: { type: "number" },
                    wdh: { type: "string", description: "Wiederholungen oder Bereich, etwa \"8-12\"." },
                    reserve: { type: "number", description: "RIR, wenn angegeben." },
                    pauseSek: { type: "number" },
                    superset: { type: "string", description: "Buchstabe oder Name des Partners, wenn Supersatz." },
                  },
                  required: ["name"],
                },
              },
            },
            required: ["titel", "uebungen"],
          },
        },
      },
      required: ["einheiten"],
    },
  },
  {
    name: "ernaehrungsplan_uebernehmen",
    description:
      "Übernimmt einen Ernährungsplan aus Foto, PDF oder Text: jede Mahlzeit wird ein eigenes Rezept in daevo, die " +
      "Nährwerte rechnet daevo selbst aus den Zutaten. Danach vergleicht daevo den Tag mit dem Ziel des Nutzers und " +
      "nennt, wie die Mengen angepasst werden. Zutaten mit Menge ablesen, wie sie dastehen, nichts erfinden. Steht " +
      "keine Menge da, die Zutat ohne Menge nennen. Erst aufrufen, wenn der Nutzer die Übernahme will.",
    input_schema: {
      type: "object",
      properties: {
        mahlzeiten: {
          type: "array",
          items: {
            type: "object",
            properties: {
              art: { type: "string", enum: ["fruehstueck", "mittagessen", "snack", "abendessen"] },
              name: { type: "string", description: "Name der Mahlzeit, wie im Plan, sonst kurz beschrieben." },
              zutaten: { type: "string", description: "Zutaten mit Mengen als ein Satz, etwa \"80 g Haferflocken, 250 ml Milch, 30 g Whey\"." },
            },
            required: ["art", "name", "zutaten"],
          },
        },
      },
      required: ["mahlzeiten"],
    },
  },
  {
    name: "uebungen_suchen",
    description:
      "Sucht in der Übungsdatenbank von daevo nach Name, Muskel, Gerät oder Suchwort, etwa \"Übungen an der " +
      "Multipresse\", \"was gibt es für den Trizeps am Kabel\". Mit ersatzFuer kommen Übungen für dieselbe Bewegung, " +
      "nach Ort, Niveau und Beschwerden gefiltert, etwa wenn die Bank besetzt ist. Übungen nur von hier nennen, " +
      "nie aus dem Gedächtnis: nur was in der Datenbank steht, hat Foto, Schritte und Video in der App.",
    input_schema: {
      type: "object",
      properties: {
        suche: { type: "string", description: "Suchwörter, etwa \"Multipresse\", \"Trizeps Kabel\", \"hintere Schulter\"." },
        ersatzFuer: { type: "string", description: "Name der Übung, für die ein Ersatz gesucht wird, etwa \"Bankdrücken\"." },
      },
    },
  },
];
