# Offen für Aaron

Alles, was nur du tun kannst. Wird laufend ergänzt. Die dringendsten Punkte stehen oben.

## Blockiert den Launch

1. **Auf dem iPhone bauen und durchgehen.** Der ganze Swift Teil ist nie kompiliert und nie auf einem Gerät gelaufen: Plugins, Mitteilungen, Uhr, Kalender Wache, Training Wache, Widget. Hier gibt es kein Xcode. Ablauf in `docs/IOS.md`. Beim ersten Bauen melden sich Fehler, die ich nicht sehen kann. Schick sie mir, dann behebe ich sie.
2. **Zwei Stellen in den Rechtstexten prüfen.** Das Impressum steht vollständig da. Gelb markiert sind nur noch zwei Dinge, die ich nicht beurteilen kann: in `datenschutz.html` ob der Auftragsverarbeitungsvertrag mit Anthropic in der Console bestätigt ist und ob Anthropic am EU-US Data Privacy Framework teilnimmt, und in `nutzungsbedingungen.html` die Widerrufsbelehrung samt Kündigungsknopf, falls du über Stripe ausserhalb des App Stores verkaufst. Im App Store läuft der Kauf über Apple, dort entfällt der zweite Punkt. Bei Unsicherheit eine kurze Rechtsberatung, ich bin kein Anwalt.
3. **App Store Connect und Abo einrichten.** Abo Produkte anlegen, Small Business Program beantragen (sonst nimmt Apple im ersten Jahr 30 Prozent), Stripe Payment Links. Schritte in `docs/ABO-EINRICHTEN.md`.
4. **Worker neu ausrollen, mit Durable Object.** Der Verbrauch läuft jetzt über `VerbrauchZaehler` (wrangler.toml, Migration v1). Das braucht den bezahlten Workers Tarif (5 Dollar im Monat). Ohne ihn die Abschnitte `durable_objects` und `migrations` aus der wrangler.toml löschen, dann gilt der alte Weg. Neue Routen und Änderungen am Verbrauch brauchen ein Deployment mit deinem Cloudflare Konto. Ablauf in `docs/PUSH-EINRICHTEN.md` und `docs/LAUNCH.md`.

## Kann ich nicht ohne dich

- **Garmin, Oura, Whoop direkt anbinden.** Alle drei verlangen eine Registrierung als Entwickler beim Anbieter und OAuth Schlüssel. Bis dahin laufen ihre Daten über Apple Health, aber ohne ihre eigenen Scores.
- **Live Daten im Hintergrund.** iOS erlaubt das nur für Trainings und für wenige Ereignisse. Whoop und Oura haben dafür eigene Hardware und Berechtigungen, die eine Drittanbieter App nicht bekommt.
- **Gemessener Stress.** Apple Health speichert keinen Stresswert, und die drei Anbieter geben ihren nicht weiter. daevo rechnet deshalb eine Lage aus HRV, Ruhepuls, Atmung und Temperatur.
- **Konkurrenz Apps ansehen.** Ich habe Whoop, Oura, Hume und Apple Health nicht geöffnet. Mein Vergleich beruht auf meinem Wissen bis Juni 2026.
- **App Store Texte, Icon Prüfung, Vorschauvideo.** Screenshots erzeuge ich (siehe unten), die Texte und ein Video im Store brauchen deine Entscheidung.

## Bewusst nicht gebaut, deine Entscheidung

- **Ein einziges Kernbild je Tag wie bei Whoop und Oura (Tageswert als Held).** Heute hatte früher eine abgeleitete Punktzahl über die halbe Höhe, und ihr hast du den Kalorienring vorgezogen: eine grosse Zahl verspricht, das Wichtigste zu sein. Ein Tageswert aus Schlaf, HRV und Belastung wäre die Bereitschaft, die es schon gibt (Bereitschaft, Erholung, Schlafindex). Wenn du ihn trotzdem oben auf Heute willst, sag es: dann kommt er als kleine Zeile über dem Ring, nicht als Ersatz.
- **Swift prüfen.** Hier läuft kein Swift Compiler. Neue Dateien (SchlafWache, Widget, widgetStand) sind nur auf ausgeglichene Klammern geprüft. Der erste Build in Xcode zeigt Fehler, schick sie mir.
- **Garmin, Oura, Whoop, Waagen direkt anbinden und gemessener Stress:** siehe oben, brauchen Registrierung beim Anbieter.

## Von mir erledigt, bitte prüfen

- Essenserkennung ohne KI: 97 Prozent von 108 Alltagssätzen (vorher 69). Stichprobe in der App machen, vor allem Marken.
- Schlafbedarf und Schlafenszeit unter dem Morgen Check-in: die Zuschläge sind Regeln der App, sag mir, wenn dir die Zahlen zu hoch oder niedrig vorkommen.
- VO2max, Körperfett, Ruhepuls mit Normbereich auf Heute.
- App Store Texte, Schlüsselwörter und Datenschutz Angaben als Entwurf in `docs/store/APP-STORE.md`, Screenshots mit `tools/store/ansichten.mjs`. Du entscheidest Wortlaut, Altersfreigabe und ob ein Vorschauvideo kommt.
- Alle 16 Ansichten bei 320 bis 768 Pixeln ohne seitlichen Überlauf geprüft.
- Ballaststoffe, Zucker, Salz auf Heute als Mindestwert: aus der Tabelle, aus Open Food Facts, vom Sprachmodell und vom Foto (PR 110 und 111). Modellwerte sind Schätzungen, unmögliche fallen weg. Prüf in der App, ob sie bei Foto und Diktat plausibel aussehen.
- Design Schliff im Hellen: Profilzeichen lesbar, Abstand im Bericht (PR 112). Die Schlafanalyse in der Erholung ist unverändert, wie du es wolltest.
- Mitteilung "Deine Nacht ist da" (SchlafWache) und Widget: Swift nicht kompiliert, nur auf ausgeglichene Klammern geprüft, weil hier kein Swift Compiler läuft.
- Lebensmitteltabelle jetzt über 500 Einträge. Die Werte sind gerundete Richtwerte, nicht Zeile für Zeile gegen den BLS geprüft. Stichprobe in der App: suche 20 Lebensmittel, die du oft isst, und sag mir, wo Werte oder Namen nicht stimmen.
- iPhone Widget: Quelle fertig, aber das Ziel musst du in Xcode anlegen (docs/IOS.md, Abschnitt Widget).
