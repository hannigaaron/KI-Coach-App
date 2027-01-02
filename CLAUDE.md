# daevo

Diese Datei wird von Claude Code in jeder Sitzung in diesem Repository
automatisch gelesen. Was hier steht, gilt.

## Marke, gilt in jeder Sitzung

Der Name der App lautet **daevo**, immer klein geschrieben, auch am Satzanfang.
Der Claim lautet **Evolve your daily life** und steht unter der Wortmarke.

Die Wortmarke ist zweigeteilt: `dae` in Poppins SemiBold 600, `vo` in
Poppins Light 300. Der Gewichtssprung ist das Erkennungsmerkmal und darf nie
wegfallen.

Das d ist kein Schriftzeichen, sondern gebaut. Die Bowl ist ein Aktivitätsring
wie bei der Apple Watch: Start oben, 280 Grad im Uhrzeigersinn, runde Enden,
die restlichen 80 Grad bleiben offen. Der Stamm hat oben ein rundes Ende und
läuft unten in den Ring hinein: seine Mittellinie trifft die des Rings auf
drei Uhr, dort endet er. Stamm und Bogen sind ein Zug, kein Balken neben
einem Kreis. Für kleine Grössen gibt es die
Varianten mit gefüllter Spur, sonst fällt der Buchstabe auseinander. Der
Bauplan steht in `docs/BRAND.md`, der Generator in `tools/brand/`.

Farben:

- Logoblau `#96D8F0`, aus dem Logo von Personal Coach Aaron übernommen.
  Nur auf dunklem Grund für Text und Bedienelemente einsetzen, Kontrast dort
  12.05 zu 1. Auf Weiß liegt es bei 1.57 zu 1 und ist für Text unbrauchbar.
- Blau dunkel `#1E7FA8` für alles Lesbare auf hellem Grund, Kontrast 4.51 zu 1.
- Schwarz `#0B0D10`, Grundton dunkel `#0E1116`, Weiß `#FFFFFF`.

Die Logodateien liegen in `apps/pwa/brand/` und tragen die Schrift als Pfade.
Nie durch neu gesetzten Text ersetzen. Vollständige Richtlinie in
`docs/BRAND.md`.

## PDFs nie direkt lesen

Der Nutzer will Token sparen. Ein PDF, das er schickt, wird zuerst mit
`scripts/pdf-zu-md.py` in Markdown umgewandelt, und gelesen wird nur das
Markdown. Ein PDF als Datei zu öffnen schickt jede Seite als Bild mit und
kostet ein Vielfaches. Nur Seiten, die als Text leer herauskommen, werden
einzeln angesehen, und nur wenn es für die Aufgabe nötig ist.

## Was das Projekt ist

Ein digitaler Ernährungs- und Fitnesscoach. Er erfasst Mahlzeiten per Sprache
oder Text, rechnet sie gegen die Tagesziele, erinnert zur richtigen Zeit und
baut aus dem Kühlschrankinhalt eine passende Mahlzeit.

```
packages/core     Rechenkern und Gedächtnis, ohne Abhängigkeiten
packages/coach    Assistent mit Werkzeugen, Sprachmodell, Regelpfad
packages/push     Web Push, RFC 8188, 8291, 8292, ohne Abhängigkeiten
apps/pwa          Installierbare Web App, läuft ohne Server
apps/api          HTTP API, SQLite, Scheduler
workers/push      Cloudflare Worker, verschickt die Tagesimpulse
scripts           Build der Web App, lokaler Vorschauserver
tools/brand       Generator für die Logodateien
docs              Architektur, Marke, Roadmap, Geschäftsmodell
```

## Die App öffnet mit dem Assistenten

Nicht mit Zahlen. Der Kreis aus dem Logo ist die Oberfläche, darunter das
Gespräch, unten die Eingabe.

Der Kreis liegt in `apps/pwa/js/orb.js` und läuft auf Canvas. Er besteht aus
rund 4400 Partikeln auf 30 Fäden um einen gedachten Schlauch, im Bogen wie im
Stamm. Die Geometrie ist dieselbe wie im Logo: Bogen über 280 Grad, der Stamm
endet auf Höhe der Ringmitte im Ring und hat nur oben ein rundes Ende. Weniger
Punkte als vorher, weil Bogen und Stamm kürzer sind, die Dichte je Fläche ist
gleich geblieben. Wo Stamm und Ring übereinanderliegen, zeichnet nur der
Stamm, mit weicher Grenze: beide zusammen ergaben dort die doppelte Dichte,
und die Naht stand als dunkler Fleck im Buchstaben. Der Stamm wogt mit der
Welle des Rings, als liefe der Bogen von drei Uhr geradeaus weiter, und beide
teilen sich je Faden Radius und Phase. Die Ringenden laufen in Halbkreise aus
wie im Logo. Canvas statt SVG, weil ein paar tausend Punkte pro
Bild in SVG nicht flüssig laufen. Gemessen: 60 Bilder pro Sekunde bei
dreifacher Pixeldichte. Alles andere liegt im Menue. Wer das ändert,
ändert den Kern des Produkts.

Der Assistent hat siebenundsechzig Werkzeuge und verändert die App wirklich. Zahlen
über den Nutzer kommen immer aus Werkzeugen, nie aus dem Modell. Allgemeines
Wissen darf und soll er benutzen, dafür braucht er kein Werkzeug. Jede
Fähigkeit hat einen Regelpfad in `packages/coach/src/agent.ts`, damit die App
ohne Schlüssel benutzbar bleibt.

Der Systemprompt kommt in zwei Blöcken aus `systemBloecke()`. Der erste ist
byteweise immer gleich und trägt die Marke fürs Zwischenspeichern, der zweite
wechselt bei jeder Nachricht. Zusammen mit den Werkzeugbeschreibungen, die
davor gerendert werden, spart das rund 5000 Token je Nachricht. Wer etwas am
vorderen Teil ändert, verwirft den Speicher, und das merkt niemand ausser an
der Rechnung. Die Quote steht im Profil unter Kosten.

Wer daevo ist, steht in `packages/coach/src/persona.ts`, nicht im Agenten.
Das ist der wertvollste Teil der App: Rechenkern und Werkzeuge lassen sich
nachbauen, die Haltung nicht. Aufbau: eine Grundhaltung und ein Schreibstil,
die immer gelten, dazu fünf Modi. Der Modus hängt an der Nachricht und wird in
`denktiefe()` erkannt: erfassen, coaching, psyche, planung, standard.

Eine Mahlzeit einzutragen und ein Gespräch über Schuldgefühle sind nicht
dieselbe Aufgabe. Alle Anweisungen in einen Prompt zu packen macht ihn nicht
besser: ein Modell, das gleichzeitig "halte es kurz" und "geh in die Tiefe"
liest, tut weder das eine noch das andere richtig. Deshalb kommt nur der Block
des erkannten Modus in den Prompt.

Der Modus wählt auch das Modell, siehe `packages/coach/src/modelle.ts`.
Erfassen und kurze Aufträge laufen auf Haiku 5.5, Fachfragen auf Sonnet 5.5, persönliche
Gespräche und Planung auf Opus 5.5, Bilder immer auf Opus 5.5. Das Auslesen
einer Mahlzeit aus Text läuft fest auf Haiku 5.5: gemessen an sechs echten
Sätzen fand es jeden Posten in 2 bis 5 Sekunden für zusammen 0,2 Cent, Opus
5.5 brauchte 7 bis 14 Sekunden für 12 Cent und fand nicht mehr.

Opus 5.5 und Sonnet 5.5 lehnen ein erzwungenes Werkzeug ab, `tool_choice`
mit `tool` gibt 400. Haiku 5.5 nimmt es an. Die Tabelle führt deshalb
`kannErzwingen`, und `generateJson` schreibt die Pflicht sonst in den Prompt
und prüft, ob der Aufruf kam. Alle drei denken immer, ausschalten geht nicht,
und das Denken zählt gegen `max_tokens`. Grenzen unter 1024 sind deshalb
weg. Gespeicherte Kennungen der Generation davor, etwa `claude-opus-5`,
gehen über `aktuellesModell` auf den Nachfolger. Ein Denkblock kommt mit
leerem Text und Signatur und geht so zurück, unbrauchbar ist er erst ohne
Signatur. Eine Ablehnung kommt als Status 200 mit `stop_reason` refusal und
bekommt einen Satz statt einer leeren Blase.

Der Modus steuert ausserdem, wie viel Kontext mitgeht. Erfassen bekommt ein
kurzes Profil, die Zahlen des Tages, drei Notizen und sechs Nachrichten
Verlauf. Alles andere bekommt weiterhin alles. An der Antwortqualität wird
nicht gespart, nur an dem, was beim Eintragen einer Mahlzeit niemand liest.

Denktiefe: in der Voreinstellung höchstens `medium`, kurzes hin und her auf
`low`. Vorher liefen psyche und planung auf `high` und Planung auf Opus, und
bei einer Vorführung dauerte eine Antwort 45 Sekunden bis zum ersten Wort:
das Denken kommt vor dem Text, und jede Runde mit einem Werkzeug denkt neu.
Jetzt läuft Planung auf Sonnet, Psyche bleibt auf Opus mit voller Länge.
"Immer gründlich" im Profil hebt alles auf `high` und Planung zurück auf
Opus, `tiefeAnheben` und `modellFuerTempo` in `agent.ts`. `maxTokens` ist eine Notbremse gegen abgeschnittene
Antworten, kein Sparhebel: bezahlt wird nur, was geschrieben wird.

Die Antwort läuft als Datenstrom in die Blase, sobald das erste Wort da ist.
Der Parser für die Server Sent Events steht in `packages/coach/src/anthropic.ts`,
die Anzeige in `apps/pwa/js/app.js`. Kosten ändert das nicht, nur die gefühlte
Wartezeit.

Der Nutzer kann eigene Anweisungen hinterlegen. Sie stehen im Prompt ganz
unten und gehen allem vor, ausser den Grenzen und der Regel, keine Zahlen zu
erfinden. Gespeichert unter `settings.anweisungen`, Obergrenze 4000 Zeichen,
weil jede Nachricht sie mitschickt.

Der Kalorienbedarf kommt aus der Formel, solange nichts Besseres da ist. Ab
vier Wiegungen über 14 Tage und zehn Tagen mit Essenseintrag misst
`packages/core/src/trend.ts` den tatsächlichen Verbrauch aus dem
Gewichtsverlauf. Die Messung schlägt dann die Schätzung.

Das Gedächtnis liegt in `packages/core/src/memory.ts`. Suche über
Wortüberlappung mit inverser Dokumenthäufigkeit, keine Einbettungen. Es ist
für den Nutzer einsehbar und löschbar.

## Regeln für den Code

- Keine Laufzeitabhängigkeiten. Der Server nutzt `node:http` und `node:sqlite`,
  die Web App läuft ohne Bundler über eine Import Map. Neue Abhängigkeiten
  brauchen eine Begründung.
- Kalorien und Makros kommen aus `packages/core`, nie aus dem Sprachmodell.
  Jede Modellantwort wird in `packages/coach/src/validate.ts` gegen
  `kcal = Protein*4 + Fett*9 + Kohlenhydrate*4` geprueft.
- Jede Fähigkeit im Coach Layer braucht einen Offline Pfad. Die App muss ohne
  API Schlüssel bedienbar bleiben.
- Kommentare erklären das Warum, nicht das Was. Quellen für Formeln gehören
  in den Code.
- Deutsche Texte in der Oberfläche, in Kommentaren und in der Dokumentation.
  Echte Umlaute schreiben: ä, ö, ü, ß. Keine Umschreibungen wie ae oder ue.
- ASCII bleibt nur dort, wo Werte gespeichert oder verglichen werden:
  Bezeichner im Code, Enum Werte wie `praeferenz`, Werkzeugnamen, Dateinamen.
  Wo Text gegen Listen oder Muster geprüft wird, laufen beide Seiten durch
  `foldUmlauts`. Dadurch bricht eine spätere Textkorrektur die Erkennung nicht.
- Vor jedem Commit `npm run pruefen`: Tests, `build:pwa`, `build:demo` und `build:buch` in einem Aufruf, je Schritt eine Zeile, bei einem Fehler nur dessen Ende. Alles muss grün sein. Einzelne Schritte: `npm run pruefen -- test pwa`.
- Grosse Dateien nie ganz lesen. Erst `npm run gliederung -- <Datei> [Suchwort]` (Köpfe mit Zeilennummer), dann nur den Bereich. `app.js` hat über 9000 Zeilen. Unabhängige Befehle in einem Aufruf bündeln.
- `build:pwa` prüft ausserdem, dass jedes `$("...")` eine Kennung anspricht,
  die im HTML steht. Ein Knopf, der aus der Oberfläche verschwindet und dessen
  Listener stehen bleibt, macht die App schwarz, und der Syntaxtest sieht das
  nicht.
- `build:pwa` prüft jede Datei in `apps/pwa/js` mit `node --check`, bevor
  irgendetwas nach dist-pages geht. Ein Tippfehler kam sonst grün durch und
  machte die App beim Öffnen weiss: das Modul lädt nicht, `#app` bleibt
  versteckt, und der Nutzer sieht den Anamnesebogen statt seiner Daten. Genau
  das ist passiert.
- `build:pwa` sucht ausserdem mit TypeScript nach Namen, die es nicht gibt. Ein
  vergessener Import ist gültige Syntax und fällt sonst erst beim Antippen auf.
- `apps/pwa/js/assistant.test.js` läuft bei `npm test` mit. Die Schicht, die
  Essen, Gewicht, Training und Zeit in die Daten schreibt, war vorher
  ungetestet, und jeder Fehler des ersten Betriebswochenendes lag genau dort.
  Getestet wird ohne Browser: `storage.js` und `assistant.js` fassen weder
  `document` noch `window` an, ein Ersatz für `localStorage` reicht. Wer dort
  etwas anfasst, das den Browser braucht, nimmt sich diese Tests weg.

## Befehle

```bash
npm install
npm test           # 2160 Tests
npm run serve:pwa  # Web App auf http://localhost:8080
npm run dev        # API auf http://localhost:8787
npm run build:pwa  # statische Ausgabe nach dist-pages
npm run build:demo # Fassung für Nutzer nach dist-demo
npm run build:buch # Familienbuch als eigene App nach dist-buch
```

## Veröffentlichung

Jeder Push auf `main` baut und veröffentlicht die Web App über GitHub Pages.
Der Ablauf steht in `.github/workflows/pages.yml`. Ist ein Test rot, wird nichts
veröffentlicht. Adresse: https://hannigaaron.github.io/KI-Coach-App/

Das Familienbuch für Coaching Kunden liegt im selben Lauf als Unterordner:
https://hannigaaron.github.io/KI-Coach-App/buch/ (`build:buch`, dann `dist-buch`
nach `dist-pages/buch`). Es teilt damit die Adresse, und damit den Speicher des
Browsers, mit der Entwicklerfassung von daevo. Das Buch liest und schreibt nur
den Schlüssel `familienbuch.stand`. Für einen eigenen Speicher und eine eigene
Adresse gibt es `npm run deploy:buch` (Cloudflare Pages). Der Service Worker des
Buchs hat den Bereich `/buch/` und ist damit enger als der von daevo.

## Einzelheiten stehen in docs/CLAUDE-DETAILS.md

Diese Datei wird in jeder Sitzung ganz geladen und kostet jedes Mal Token, deshalb
steht hier nur, was immer gilt. Die Regeln der einzelnen Bereiche (Übungen und
Bildaufträge, Trainingspläne, Kalender, Briefing, Diktat, Abo, Uhr und so weiter)
stehen unverändert in `docs/CLAUDE-DETAILS.md`. **Wer an einem Bereich arbeitet,
liest zuerst dessen Abschnitt dort, bevor er etwas ändert.** Die Regeln des Nutzers
darin gelten genauso wie die hier. Finden: `grep -n "^## " docs/CLAUDE-DETAILS.md`,
dann nur den Abschnitt lesen.

Abschnitte dort:

- Termine, Aufgaben und Fachfragen ohne KI
- Sätze, Übungen und ganze Tage im Chat
- Der Kalender bestimmt den Abend
- Am Feiertag nur das Nötigste
- Wie gut der Regelweg Essen erkennt
- Die Eingabe
- Übungen
- Vier Seiten nach den Entwürfen
- Schneller antworten, Check-in als Karte
- Der Kalender als Raster
- Das Familienbuch
- Breiten und Store Bilder
- Kalender
- Der Blick auf morgen
- Der gefragte Tag gilt
- Regeneration je Muskel
- Schmerz in der Übungsnotiz
- Schlaf mit Phasen
- Körpersignale und Erholung
- Essenszeiten und Mahlzeiten im Kalender
- Pläne aus Foto oder PDF
- Das Tagesbriefing
- Mahlzeiten nach dem Kalender
- Jeder Start ist ein leeres Gespräch
- Gespräche statt eines Verlaufs
- Der Anamnesebogen
- Erinnerungen nur zu den gewählten Bereichen
- Bereit für TestFlight
- Die Einführung
- Der Zyklus
- Die Nacht meldet sich selbst
- Die Abendroutine und der Schlaf der Woche
- Der Guten Morgen Check-in
- Zahlen von 1 bis 10 werden angetippt
- Die zwei Check-ins der Woche
- Sprachausgabe
- Das Weckwort
- Der Weg aus einem Siri Kurzbefehl
- Essen ist erst ein Vorschlag
- Essen sprechen: Fertig hält an, Weiter zeigt den Vorschlag
- Was offen bleibt, wird nachgeschlagen
- Kein Posten mit 0 kcal
- Diktieren bis zum Stopp
- Punkte, Selbstkorrektur und Tempo beim Diktieren
- Das Mikrofon, das nur einmal ging
- Die Spracherkennung in der iPhone App
- Tagesränder
- Der Rhythmus des Tages
- Der Tag mit Uhrzeiten, die Woche mit Fristen
- Aufgaben verschieben
- Todoist
- Training nach Tagesform
- Kopf leeren
- Das Life Balance Board
- Den Rest des Tages aufteilen
- Ein Weg ins Erfassen statt vier
- Kennungen, die es nicht mehr gibt
- Die Bibliothek im Mahlzeit Editor
- Eigene Lebensmittel
- Der Verlauf der Ernährung
- Menge löschen und neu tippen
- Eine Mahlzeit nachträglich ändern
- Der Wochenrückblick
- Ein Vorhaben ist kein Eintrag
- Passiert oder nicht, und worauf sich ein Satz bezieht
- Wenn das Netz während einer Antwort abreisst
- Was der Coach zurückfragt, wenn nichts aufging
- Sechs Posten gesagt, zwei eingetragen
- Doppelt eingetragenes Essen
- Der unmögliche Tag
- Erkennen ohne Beheben ist gar nichts
- Das Gewicht gehört ins Profil
- Der Regelweg ist die kostenlose Stufe
- Rezepte
- Der Essensplan für die Woche
- Der eigene Wochenplan aus dem Interview
- Der Tipp für den Rest steht auf dem ersten Bildschirm
- Abendessen ist nie vorbei, solange nichts eingetragen ist
- Widget mit Knöpfen und Verknüpfungen am Laptop
- Weniger Text auf jeder Seite
- Die Tabelle schlägt die Schätzung
- Protein nie unter 1,6 g je kg
- Nährwerte von Markenprodukten
- Benachrichtigungen
- Jeden Tag dabei
- Was nicht eingetragen ist, ist vergessen
- Die Trainingslücke
- Der Bericht
- Apple Health, über die Exportdatei
- Apple Health, täglich über einen Kurzbefehl
- Belastung und Bereitschaft
- Das Foto, bevor es rausgeht
- Wann gegessen wurde, steht im Satz
- Nachtragen aus der Mediathek
- Links im Chat lesen
- Woher kommt das
- Die Gewichtskurve
- Denkblöcke im Verlauf
- Der Kalender antwortet, statt Zahlen auszugeben
- Wenn der Modellaufruf scheitert
- Sicherung
- Das Menü
- Zwei Fassungen aus einer Quelle
- Konten und Kontingente
- Was Pro ist, steht gesperrt in der App
- Die iPhone App
- Die Apple Watch
- Die Uhr bleibt aktuell
- Ein Training zwischen iPhone und Uhr
- Trainings in Kalender und Apple Health
- Die Uhr ohne iPhone
- Ein Training von der Uhr
- Zugriffe beim ersten Start
- Eine Mitteilung öffnet ihre Seite
- Jede Frage hat ein Antwortfeld
- Eigene Erinnerungen
- Was sich dauerhaft ändert, wird gespeichert
- Rechtstexte, Einwilligung und Konto löschen
- Das Coaching Angebot
- Das Design System
- Das Netz aus Soll und Ist
- Text bleibt im Knopf
- Satoshi mit Serife als Akzent
- Bewegung
- Der Wechsel zwischen Ansichten
- Der Erfassen Knopf war ein Chip
- Der Stamm des d ist jetzt derselbe Schlauch wie der Bogen
- Der Stamm steht 60 Einheiten höher als die Schrift
- Eine Seite hat einen Helden oder keinen
- Ein Ring ist die falsche Form für einen kleinen Anteil
- Zwei Handlungen, ein Bild
- Sechs Bedienelemente gehen nicht in eine Zeile
- Der Stamm des d hatte zu wenig Punkte
- Die Makrobalken
- Die Demo startet gefüllt
- Die fünf Bereiche haben eine Farbfamilie
- Der Startbildschirm
- Wie gründlich, und damit wie schnell
- Der Chat
- Muster und Widersprüche
- Aktueller Stand
- Freie Workouts im Streifen, Einheiten verschieben und duplizieren
- Übungen im Gespräch suchen
- Einheiten im Mahlzeit Editor
- Alltagsgerichte in der Tabelle
- Was im Chat eingetragen wird, steht sofort da
- Die Website daevo.de
- Der Werbefilm (auch: Filme aus echten Bildern)
