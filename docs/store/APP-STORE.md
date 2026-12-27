# App Store Angaben für daevo

Entwurf zum Einfügen in App Store Connect. Zeichengrenzen sind nachgezählt.
Alles Fett Gedruckte entscheidest du, der Rest ist vorbereitet.

## Texte

- **Name** (30): daevo
- **Untertitel** (30): Evolve your daily life (22)
- **Werbetext** (170): Dein Coach für Essen, Training, Schlaf und Tag. Sag, was du gegessen hast, daevo rechnet. Plant mit deinem Kalender und erinnert zur richtigen Zeit. (148)
- **Schlüsselwörter** (100): Ernährung,Kalorien,Training,Coach,Schlaf,Protein,Makros,Fitness,Essen,Tracker,Kalender,Gewohnheiten (99)
- **Kategorie** primär: Gesundheit und Fitness, sekundär: Produktivität
- **Support Adresse und Datenschutz Adresse:** `https://daevo.pages.dev/rechtliches/datenschutz.html`, sobald die Fassung für Nutzer dort liegt. Marketing Adresse optional.

## Beschreibung

daevo ist dein digitaler Coach für Ernährung, Training, Schlaf und Tagesplanung. Er öffnet mit einem Gespräch, nicht mit Zahlen.

Sag, was du gegessen hast: per Text, Sprache oder Foto. daevo rechnet Kalorien und Makros aus einer Tabelle, nicht aus dem Gedächtnis eines Sprachmodells, und prüft jede Zahl gegen dein Tagesziel.

Was daevo für dich tut:

- Mahlzeiten erfassen per Sprache, Text, Foto oder Barcode
- Tagesziele aus deinen Daten rechnen und mit deinem Gewicht mitwachsen lassen
- Einen Trainingsplan rechnen, im Training Sätze abhaken, Fortschritt je Übung sehen
- Schlaf, HRV und Ruhepuls aus Apple Health einordnen, Schlafbedarf für heute Nacht nennen
- Deinen Kalender lesen und Mahlzeiten und Training in die freien Lücken legen
- Aufgaben sortieren, deinen Kopf leeren, jeden Abend den Blick auf morgen geben
- Auf der Apple Watch mitlaufen und als Widget zeigen, was noch offen ist

Ohne Internet funktionieren Erfassen, Rechnen und Planen weiter. Die KI ergänzt, wo Sprache gefragt ist.

Abo: Testphase mit drei Tagen, danach die Vollversion für 14,99 Euro im Monat oder 119,99 Euro im Jahr. Verwaltung und Kündigung in den Einstellungen deines Apple Kontos.

daevo ersetzt keine ärztliche Beratung und keine Diagnose. Bei Beschwerden, Verletzungen oder Vorerkrankungen sprich mit deiner Ärztin oder deinem Arzt.

## Altersfreigabe (Fragebogen von Apple)

Keine Gewalt, kein Glücksspiel, keine nutzergenerierten Inhalte für andere, keine Wettbewerbe. Medizinische oder Behandlungsinformationen: **selten oder gemässigt**, weil Gesundheitswerte eingeordnet werden. Zu erwarten ist 4+ oder 9+. Entscheide beim Ausfüllen selbst, Apple prüft es.

## App Privacy Angaben

Grundlage ist `docs/DATENSCHUTZ-ENTWURF.md` und die Datenschutzerklärung. Auf dem Server liegen nur Konto Kennung, Stufe und Verbrauch. Gespräche, Gesundheitswerte und Notizen bleiben auf dem Gerät und gehen nur bei einer Nachricht an das Sprachmodell, mit Einwilligung.

| Datentyp | Erhoben | Mit dir verknüpft | Tracking | Zweck |
| --- | --- | --- | --- | --- |
| Gesundheit und Fitness (Apple Health, Eingaben) | Ja, wird bei KI Nachrichten an den Server und Anthropic gesendet | Ja | Nein | App Funktionalität |
| Nutzerinhalte: Texte und Fotos an den Coach | Ja, wird bei KI Nachrichten an den Server und Anthropic gesendet | Ja | Nein | App Funktionalität |
| Käufe: Beleg des Abos | Ja | Ja | Nein | App Funktionalität |
| Kennungen: Konto Schlüssel | Ja | Ja | Nein | App Funktionalität |
| Nutzungsdaten: Anzahl Nachrichten und Kosten | Ja | Ja | Nein | App Funktionalität, Abrechnung |
| Fotos (Essen, nur bei Nachricht) | Ja | Ja | Nein | App Funktionalität |
| Standort, Kontakte, Browserverlauf, Käufe Dritter | Nein | | | |

**Tracking: Nein.** daevo hat keine Werbe Kennung und keine Weitergabe an Werbenetzwerke. Prüf die Tabelle gegen den Stand beim Einreichen.

## Hinweise für die App Prüfung

- Anmeldung ist freiwillig. Ein Testkonto ist nicht nötig: die App legt beim Start ein anonymes Konto an.
- Abo Produkte: `de.daevo.plus.monat`, `de.daevo.plus.jahr`, `de.daevo.pro.monat`, `de.daevo.pro.jahr`, siehe `docs/ABO-EINRICHTEN.md`. Kauf wiederherstellen und Konto löschen stehen in der App.
- Gesundheitsdaten: Lesen aus Apple Health nur mit Erlaubnis, Schreiben nur von Trainings. Nutzung steht in `NSHealthShareUsageDescription`.
- KI Hinweis: Nachrichten gehen mit ausdrücklicher Einwilligung an einen Dienst in den USA, die Einwilligung ist abwählbar, die App läuft dann im Regelweg weiter.
- Keine medizinischen Ratschläge: Schlaf, HRV, Bereitschaft und Zyklus sind als Ableitung gekennzeichnet.

## Screenshots

Pflicht: iPhone 6,9 Zoll (1320 x 2868) oder 6,7 Zoll (1290 x 2796). Reihenfolge:

1. Start mit dem d und dem Gespräch
2. Heute: Kalorienring, Makros, Bewegung
3. Essen per Sprache oder Foto
4. Trainingsmodus mit Foto der Übung
5. Schlafindex mit Phasen
6. Kalender mit Tagesplan
7. Briefing als Präsentation

Erzeugt werden sie mit `npm run build:demo && node tools/store/ansichten.mjs screenshots <Ordner>` (1320 x 2868, dunkel).
Vorschauvideo: **optional, deine Entscheidung.**
