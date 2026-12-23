# Apple Health täglich über einen Kurzbefehl

Eine Web App kommt nicht an HealthKit heran. Die Kurzbefehle App schon. Ein
Kurzbefehl liest deine Tageswerte und schickt sie an deinen Push Worker.
daevo holt sie beim nächsten Öffnen ab, der Worker löscht sie dabei.

Das ist kein Livestrom. Die Werte kommen zu den Uhrzeiten, die du in der
Automation festlegst. Live geht erst mit der nativen App, siehe
`docs/ROADMAP.md`.

## Was du brauchst

- Adresse und Anmeldewort des Push Workers im Profil von daevo
- iOS 17 oder neuer, damit die Automation ohne Nachfrage läuft
- Die Adresse aus daevo: Menü, Planung und Struktur, Kalender, Abschnitt
  "Health täglich über Kurzbefehl", Adresse kopieren

## Den Kurzbefehl bauen

Kurzbefehle öffnen, oben rechts das Plus, Name: daevo Health.

### 1. Schritte

1. Aktion "Health-Messungen suchen".
2. Auf "Typ" tippen und "Schritte" wählen.
3. Filter "Startdatum" auf "ist heute".
4. Aktion "Statistik berechnen" darunter, auf "Summe" stellen.
5. Aktion "Variable festlegen", Name: Schritte.

### 2. Aktive Kalorien

Wie bei Schritten, Typ "Aktive Energie", Statistik "Summe", Variable:
Kalorien.

### 3. Ruhepuls

Wie oben, Typ "Ruheherzfrequenz", Statistik "Durchschnitt", Variable:
Ruhepuls.

### 4. Herzfrequenzvariabilität

Typ "Herzfrequenzvariabilität", Statistik "Durchschnitt", Variable: HRV.

### 5. Gewicht

Typ "Gewicht", Statistik "Durchschnitt", Variable: Gewicht. Hast du dich
heute nicht gewogen, bleibt das Feld leer, und daevo lässt das Gewicht in
Ruhe.

### 6. Abschicken

1. Aktion "Inhalte von URL abrufen", die kopierte Adresse einsetzen.
2. "Mehr anzeigen" antippen.
3. Methode: POST.
4. Header hinzufügen: Schlüssel `x-daevo-wort`, Wert dein Anmeldewort.
5. Anfragetext: JSON.
6. Fünf Felder hinzufügen, jeweils Typ "Zahl", als Wert die Variable:

| Schlüssel | Variable |
| --- | --- |
| schritte | Schritte |
| aktivKcal | Kalorien |
| ruhepuls | Ruhepuls |
| hrv | HRV |
| gewicht | Gewicht |

7. Zum Testen: Aktion "Ergebnis anzeigen" ans Ende. Der Worker antwortet mit
   dem, was er übernommen hat, und nennt verworfene oder unbekannte Felder.
   Steht dort `"ok": true`, stimmt alles. Danach kann die Aktion wieder raus.

Einmal mit dem Play Knopf ausführen. Beim ersten Mal fragt iOS, ob der
Kurzbefehl Health lesen darf. Erlauben.

## Automatisch laufen lassen

Kurzbefehle, Reiter Automation, Plus, "Tageszeit".

- 08:30, täglich, "Sofort ausführen", Kurzbefehl daevo Health
- dieselbe Automation nochmal für 14:00 und 21:30

Der Lauf um 21:30 bringt die Schritte des ganzen Tages. Ein späterer Lauf
überschreibt die Werte eines früheren am selben Tag.

## Was mit den Werten passiert

- Angenommen werden nur Zahlen unter den fünf Namen oben, kein Text.
- Jedes Feld hat einen gültigen Bereich. Ein Ruhepuls von 0 heisst, dass noch
  keiner gemessen wurde, und wird verworfen statt eingetragen.
- Die Werte liegen höchstens drei Tage auf dem Worker und werden beim Abholen
  gelöscht.
- In daevo gelten dieselben Regeln wie beim Export: Schritte überschreiben,
  ein selbst eingetragenes Gewicht bleibt stehen.

## Schlaf, ungeprüft

Diese Anleitung ist nicht an einem echten Gerät getestet. Die Namen der
Aktionen und Werte in der Kurzbefehle App können abweichen. Teste sie mit dem
Play Knopf und vergleiche die Zahl mit der Schlafanzeige in Apple Health,
bevor du dich darauf verlässt.

Warum Schlaf eigene Schritte braucht: Die Schlafanalyse kommt als einzelne
Abschnitte mit einem Zustand, etwa "Im Bett", "Wach", "Kern", "Tief", "REM".
Ihre Summe ist nicht die Schlafdauer, denn "Im Bett" und "Wach" zählen nicht
als Schlaf. Gezählt werden darf nur, was wirklich geschlafen wurde.

### 7. Schlafdauer (vor dem Abschicken einbauen)

1. Aktion "Health-Messungen suchen", Typ "Schlafanalyse".
2. Filter "Enddatum" auf "ist heute". Nicht "Startdatum": Die Nacht beginnt
   gestern Abend, und sie gehört dem Tag, an dem du aufwachst.
3. Zweiter Filter "Wert" auf "ist nicht" "Im Bett". Dritter Filter "Wert"
   auf "ist nicht" "Wach". Übrig bleiben Kern, Tief, REM und "Schlafend".
4. Aktion "Statistik berechnen", Statistik "Summe", Eigenschaft "Dauer".
5. Aktion "Zahl berechnen": Summe durch 60, falls die Dauer in Sekunden
   kommt, und durch 1, falls sie schon in Minuten kommt. Prüfe das mit
   "Ergebnis anzeigen": Eine Nacht muss zwischen 300 und 600 Minuten liegen.
6. Aktion "Variable festlegen", Name: Schlaf.
7. Im Schritt "Abschicken" ein sechstes Feld: Schlüssel `schlafMinuten`, Typ
   "Zahl", Wert die Variable Schlaf.

Der Worker nimmt Werte von 0 bis 1440 Minuten an. Eine Nacht ohne Messung
liefert 0 und wird nicht als Schlaf gezählt.

### Die Amazfit

Ob die Zepp App Schlaf nach Apple Health schreibt, hängt von ihren
Einstellungen ab. Prüfe es in Apple Health unter Schlaf, Datenquellen: Steht
dort eine Nacht von Zepp, kann der Kurzbefehl sie lesen. Steht dort nichts,
liegt der Fehler vor daevo, in der Zepp App oder in der Freigabe in Health.

Mit zwei Quellen, etwa Amazfit und iPhone, zählt Health dieselbe Nacht
zweimal in die Summe, wenn beide Abschnitte schreiben. Lass nur eine Quelle
für Schlaf zu: Apple Health, Teilen, Datenquellen, Schlaf, die Reihenfolge
festlegen oder die andere Quelle abschalten.

Die Phasen der Amazfit (Tief, Leicht, REM) kommen je nach App Version als
"Kern", "Tief" und "REM" oder nur als "Schlafend" in Health an. Beides zählt
als Schlaf, die Filter oben schließen nur "Im Bett" und "Wach" aus.

## Noch nicht dabei

Die Phasen einzeln (Tiefschlaf, REM). `tiefschlafMinuten` und `remMinuten`
nimmt die App an, der Kurzbefehl schickt sie noch nicht.

Die genauen Namen der Aktionen und Typen können je nach iOS Version leicht
abweichen.
