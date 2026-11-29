# Offen für Aaron

Alles, was nur du tun kannst. Wird laufend ergänzt. Die dringendsten Punkte stehen oben.

## Blockiert den Launch

1. **Auf dem iPhone bauen und durchgehen.** Der ganze Swift Teil ist nie kompiliert und nie auf einem Gerät gelaufen: Plugins, Mitteilungen, Uhr, Kalender Wache, Training Wache, Widget. Hier gibt es kein Xcode. Ablauf in `docs/IOS.md`. Beim ersten Bauen melden sich Fehler, die ich nicht sehen kann. Schick sie mir, dann behebe ich sie.
2. **Rechtstexte ausfüllen.** In `apps/pwa/rechtliches/` stehen gelb markierte offene Stellen (Name, Anschrift, E-Mail des Verantwortlichen). Das kann nur der Betreiber eintragen. Ohne diese Angaben lehnt Apple die App ab.
3. **App Store Connect und Abo einrichten.** Abo Produkte anlegen, Small Business Program beantragen (sonst nimmt Apple im ersten Jahr 30 Prozent), Stripe Payment Links. Schritte in `docs/ABO-EINRICHTEN.md`.
4. **Worker neu ausrollen, mit Durable Object.** Der Verbrauch läuft jetzt über `VerbrauchZaehler` (wrangler.toml, Migration v1). Das braucht den bezahlten Workers Tarif (5 Dollar im Monat). Ohne ihn die Abschnitte `durable_objects` und `migrations` aus der wrangler.toml löschen, dann gilt der alte Weg. Neue Routen und Änderungen am Verbrauch brauchen ein Deployment mit deinem Cloudflare Konto. Ablauf in `docs/PUSH-EINRICHTEN.md` und `docs/LAUNCH.md`.

## Kann ich nicht ohne dich

- **Garmin, Oura, Whoop direkt anbinden.** Alle drei verlangen eine Registrierung als Entwickler beim Anbieter und OAuth Schlüssel. Bis dahin laufen ihre Daten über Apple Health, aber ohne ihre eigenen Scores.
- **Live Daten im Hintergrund.** iOS erlaubt das nur für Trainings und für wenige Ereignisse. Whoop und Oura haben dafür eigene Hardware und Berechtigungen, die eine Drittanbieter App nicht bekommt.
- **Gemessener Stress.** Apple Health speichert keinen Stresswert, und die drei Anbieter geben ihren nicht weiter. daevo rechnet deshalb eine Lage aus HRV, Ruhepuls, Atmung und Temperatur.
- **Konkurrenz Apps ansehen.** Ich habe Whoop, Oura, Hume und Apple Health nicht geöffnet. Mein Vergleich beruht auf meinem Wissen bis Juni 2026.
- **App Store Texte, Icon Prüfung, Vorschauvideo.** Screenshots erzeuge ich (siehe unten), die Texte und ein Video im Store brauchen deine Entscheidung.

## Von mir erledigt, bitte prüfen

- Essenserkennung ohne KI: 97 Prozent von 108 Alltagssätzen (vorher 69). Stichprobe in der App machen, vor allem Marken.
- Schlafbedarf und Schlafenszeit unter dem Morgen Check-in: die Zuschläge sind Regeln der App, sag mir, wenn dir die Zahlen zu hoch oder niedrig vorkommen.
- VO2max, Körperfett, Ruhepuls mit Normbereich auf Heute.
- iPhone Widget: Quelle fertig, aber das Ziel musst du in Xcode anlegen (docs/IOS.md, Abschnitt Widget).
