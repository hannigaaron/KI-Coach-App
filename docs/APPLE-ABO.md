# Das Abo in App Store Connect eintragen

Stand: 20. Dezember 2026. Eine Stufe, alles andere im Code ist fertig. Die
Felder unten trägst du ab, in dieser Reihenfolge. Was du nicht aus dem Code
ablesen kannst, steht fett.

## Vorher, einmalig

1. In App Store Connect unter **Verträge, Steuern und Bankverbindung** den
   Vertrag für kostenpflichtige Apps unterschreiben und Bank und Steuerdaten
   eintragen. Ohne ihn lassen sich Abos nicht freigeben.
2. Das **Small Business Program** beantragen (Apple Developer, Programme).
   Es senkt die Provision von 30 auf 15 Prozent. Die Rechnung in
   `docs/GESCHAEFTSMODELL.md` rechnet damit.
3. Die App `de.daevo.app` muss angelegt sein (siehe `docs/TESTFLIGHT.md`).

## Abonnementgruppe

- **Name der Gruppe (Referenzname):** daevo
- **Name in der App (Anzeigename der Gruppe), Deutsch:** daevo

## Abo 1, monatlich

| Feld | Wert |
|---|---|
| Referenzname | daevo Vollversion monatlich |
| Produkt ID | `de.daevo.voll.monat` |
| Dauer | 1 Monat |
| Preis | 14,99 Euro (Deutschland als Basisland, die übrigen Länder rechnet Apple um) |
| Anzeigename, Deutsch | daevo Vollversion |
| Beschreibung, Deutsch | Alle Funktionen, 250 KI Nachrichten im Monat |
| Einführungsangebot | Kostenlos, 1 Woche, für neue Abonnenten, alle Länder |

## Abo 2, jährlich

| Feld | Wert |
|---|---|
| Referenzname | daevo Vollversion jährlich |
| Produkt ID | `de.daevo.voll.jahr` |
| Dauer | 1 Jahr |
| Preis | 119,99 Euro, jedes Jahr |
| Anzeigename, Deutsch | daevo Vollversion, jährlich |
| Beschreibung, Deutsch | Alle Funktionen, ein Drittel günstiger |
| Einführungsangebot | Kostenlos, 1 Woche, für neue Abonnenten, alle Länder |

Anzeigename höchstens 30 Zeichen, Beschreibung höchstens 45 (aus dem Gedächtnis, App Store
Connect zeigt die geltende Grenze an). Die Texte oben sind nachgezählt. Alle Felder zum
Kopieren gibt es auch als Seite mit Kopieren Knöpfen.

Beide Abos gehören in dieselbe Gruppe. Das Jahr ist die höhere Stufe der
Gruppe (Rang 1), das Monatsabo Rang 2. So wechselt ein Nutzer vom Monat ins
Jahr sofort und umgekehrt zum nächsten Zeitraum.

## Pro Abo noch auszufüllen

- **Screenshot für die Prüfung:** ein Bild des Abo Fensters aus der App.
- **Hinweise zur Überprüfung:** "Die App gibt es mit sieben Tagen Testphase.
  Danach ist sie ohne Abo gesperrt. Das Abo wird im Abo Fenster beim Start
  angeboten, gekauft über den App Store. Ein Testkonto ist nicht nötig, jedes
  Gerät legt beim ersten Start ein Konto an."

## App Store Server Benachrichtigungen

Unter App Informationen, App Store Server Notifications, Fassung 2, für
Produktion und Sandbox:

`https://daevo-push.ittaste.workers.dev/appstore/meldung`

## Datenschutz und Nutzungsbedingungen

In den App Informationen die Adresse der Datenschutzerklärung
(`https://daevo.pages.dev/rechtliches/datenschutz`) und bei der Beschreibung
den Link zu den Nutzungsbedingungen (`.../rechtliches/nutzungsbedingungen`)
eintragen. Apple verlangt beides bei Abos.

## Worker

Der Worker kennt die Stufe `voll`. Danach einmal ausrollen:

```bash
cd workers/push && npx wrangler deploy
```

Ohne diesen Schritt kennt der Server die neue Kennung nicht, und ein Kauf
bliebe ohne Wirkung. `TESTPHASE = "abo"` in `wrangler.toml` erst setzen, wenn
beide Abos in App Store Connect auf "Bereit zum Absenden" stehen.

## Testen in TestFlight

Käufe in TestFlight sind Sandbox Käufe: sie kosten nichts, ein Monat läuft in
wenigen Minuten ab, und das Abo erneuert sich höchstens sechs Mal. Teste dort:
Testphase starten, Kauf bestätigen, App neu starten (das Abo muss bleiben),
"Kauf wiederherstellen" im Abo Fenster, Kündigen in den Einstellungen der Apple ID.

## Was die Zahlen im Code sind

- Preise: `ABO_STUFEN` in `apps/pwa/js/konto.js` (1499 und 11999 Cent). Der Preis,
  den der Nutzer bezahlt, steht in App Store Connect, nicht im Code. Beide müssen
  übereinstimmen, sonst zeigt die App einen anderen Preis als Apple.
- Kontingent und Budget: `STUFEN.voll` in `workers/push/src/konto.ts`, 250
  Nachrichten und 5 US Dollar. Änderbar ohne neue App Fassung, nur mit `wrangler deploy`.
