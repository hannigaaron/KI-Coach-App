# Geschäftsmodell

Dieses Dokument enthält keine Marktzahlen und keine Prognosen. Es enthält die
Rechnung, die du selbst ausfüllen musst, und die Annahmen, die zu prüfen sind.

## Die einzige Rechnung, die zählt

```
Monatsumsatz = zahlende Nutzer mal Preis
Deckungsbeitrag = Preis minus Modellkosten je Nutzer minus App Store Anteil
```

Der App Store behält bei Abos 30 Prozent im ersten Jahr und 15 Prozent ab dem
zweiten Jahr. Für Entwickler mit weniger als einer Million US Dollar Umsatz pro
Jahr gilt über das Small Business Program durchgängig 15 Prozent. Die
Bedingungen ändern sich, prüfe sie vor der Preisfestlegung bei Apple direkt.

Bei einem Preis von 15 Euro im Monat und 15 Prozent Plattformanteil bleiben
12,75 Euro. Davon gehen Modellkosten und Serverkosten ab. Wie hoch die
Modellkosten je Nutzer liegen, weißt du erst nach der Messung aus Milestone 3.

Für 5.000 Euro Monatsumsatz brauchst du bei 15 Euro Preis 334 zahlende Nutzer.
Für 10.000 Euro brauchst du 667. Das ist die ganze Rechnung.

## Was den Unterschied macht

Der Markt für Kalorienzähler ist besetzt. Eine weitere Erfassungsapp hat keinen
Grund zu existieren. Dein Vorteil liegt woanders:

1. Du hast echte Coachingkunden. Die sind dein erster Testmarkt und deine
   Fallstudien. Kein Wettbewerber startet mit dieser Basis.
2. Du weißt aus der Praxis, woran Kunden scheitern. Das gehört in die
   Erinnerungslogik, nicht in eine Funktionsliste.
3. Der Coachingteil lässt sich koppeln: App allein günstig, App plus
   monatlicher Videocall teurer. Das zweite ist der Umsatztreiber, das erste
   die Kundengewinnung.

## Vorgeschlagene Stufen

Stand Dezember 2026, eine Tabelle im Code, `ABO_FUNKTIONEN` in
`apps/pwa/js/abo-funktionen.js`. Es gibt keine Gratisstufe: sieben Tage
Testphase mit allem, danach ist die App gesperrt.

- Vollversion, 14,99 Euro im Monat oder 119,99 im Jahr (jedes Jahr, nicht nur im
  ersten): alles, was die App kann, mit bis zu 250 Nachrichten an die KI im Monat
  und höchstens 5 US Dollar Modellkosten je Kunde. Plus und Pro gibt es nicht mehr.

  Gerechnet nach 19 Prozent Umsatzsteuer und 15 Prozent Apple: 10,71 Euro im Monat
  beim Monatsabo, 7,14 Euro beim Jahresabo. Das Budget liegt bei rund 4,50 Euro
  (1 Dollar zu 0,90 Euro), also bleibt auch im ungünstigsten Fall etwas übrig:
  6,21 Euro beziehungsweise 2,64 Euro. Die 2 Cent je Nachricht sind am 21. Oktober
  gemessen, nicht neu. Ohne das Small Business Program bei Apple (30 Prozent)
  bleiben beim Jahresabo nur noch rund 5 Euro.
- Coaching mit Betreuung durch dich bleibt ein eigenes Angebot ausserhalb der App.

Die Preisspanne ist eine Setzung, kein Ergebnis einer Marktanalyse. Teste sie an
zwanzig deiner Kunden, bevor du dich festlegst.

## Der ehrliche Teil

Passives Einkommen entsteht hier nicht in den ersten zwei Jahren. Eine App mit
Abo braucht laufende Pflege: Betriebssystem Updates, Datenbankpflege,
Kundenanfragen, Kündigungen. Rechne mit fünf bis zehn Stunden pro Woche im
Betrieb, dauerhaft.

Der wahrscheinlichste Weg zum Ertrag ist nicht die App allein, sondern die App
als Werkzeug in deinem bestehenden Coaching. Damit betreust du mehr Kunden in
gleicher Zeit. Das erhöht deinen Stundensatz sofort und hängt nicht davon ab,
ob du je 667 Abonnenten findest.
