# daevo in TestFlight

Stand: 20. Dezember 2026. Reihenfolge von oben nach unten. Was Claude schon
erledigt hat, steht in Teil 1. Alles ab Teil 2 geht nur mit deinem Apple
Konto oder deinem Mac.

## Teil 1: Schon im Code vorbereitet

- `PrivacyInfo.xcprivacy` im App Ziel, eingetragen im Xcode Projekt. Apple
  lehnt Uploads ohne dieses Manifest ab, sobald eine App UserDefaults
  nutzt, und daevo nutzt sie für die App Group von Widget und Uhr. Es
  deckt sich mit den Angaben in `docs/store/APP-STORE.md`: kein Tracking,
  Gesundheit, Fitness, E-Mail Hash, Konto Schlüssel, Fotos und
  Nutzungsdaten nur für die App Funktion.
- `ITSAppUsesNonEncryptionExports` steht auf `false` im `Info.plist`.
  daevo nutzt nur HTTPS, das ist ausgenommen. Ohne den Eintrag fragt App
  Store Connect bei jedem Upload nach der Verschlüsselung.
- Alle Begründungen für Kamera, Mikrofon, Spracherkennung, Kalender,
  Mediathek und Health stehen im `Info.plist`, das App Icon liegt in 1024 mal
  1024 ohne Transparenz vor.
- Tests und beide Builds sind grün. Nicht geprüft werden konnte alles, was
  einen Mac verlangt: kein Swift wurde hier kompiliert, nichts lief auf
  einem Gerät.

- `App.entitlements` trägt jetzt auch Sign in with Apple. Vorher hing es nur an
  der Fähigkeit, die du in Xcode hinzufügst. `npm run pruefen -- ios` prüft
  ohne Mac die Verdrahtung: jede Swift Datei steht im Projekt, jedes Plugin ist
  angemeldet, jeder Aufruf aus dem Web trifft eine Methode, die es gibt, die
  Info.plist begründet jeden Zugriff, Version und Build sind bei allen Zielen
  gleich. Das ersetzt keinen Build in Xcode.
- Die Uhr (Ordner `apps/ios/watch`) steht im Xcode Projekt dieses Repositorys
  nicht als Ziel. Hast du sie auf deinem Mac selbst eingerichtet, steht sie nur
  dort, nicht im Repository. Für den ersten TestFlight Upload brauchst du sie
  nicht: App und Widget reichen. Hast du keine eingerichtet, lass sie weg und
  richte sie erst nach dem ersten Upload ein.
- Das Widget ist als Ziel `daevo Widget` im Xcode Projekt angelegt (Skript
  `apps/ios/widget-anlegen.rb`), mit App Group, Einbettung in die App und
  eigenem Privacy Manifest. Version 1.0 und Build 1 stehen wie bei der App.
  Es braucht iOS 17 auf dem Gerät, die App selbst läuft ab iOS 15. Nur das
  Team musst du in Xcode wählen. Weder Projekt noch Widget wurden kompiliert.

Geprüft am 20. Dezember, ohne Mac und ohne Konto:

- `npm run pruefen` grün: Tests, drei Builds, `ios` (Verdrahtung des Projekts).
- Die Fassung für Nutzer enthält keinen Schlüssel, nur die Adresse des Workers
  (`dist-demo/js/konfig.js`), und `capacitor.config.json` hat keine Entwicklungsadresse.
- Datenschutz und Impressum auf `daevo.pages.dev` antworten mit 200, ohne offene Platzhalter im Impressum.
- Der Worker antwortet. Ob die zuletzt geänderte Fassung ausgerollt ist, ließ sich
  von hier aus nicht sehen: im Zweifel Teil 2, Punkt 4 noch einmal.
- Die öffentliche Seite `daevo.pages.dev` ist ein älterer Stand als `main`, bis du
  `npm run deploy:demo` ausführst. Für TestFlight nicht nötig, die App liegt im Bundle.

## Teil 2: Konten, einmalig

1. **Apple Developer Program**: bei dir schon gebucht und freigegeben,
   dieser Schritt entfällt.
2. In **App Store Connect** (appstoreconnect.apple.com) unter Apps das Plus,
   Neue App: Plattform iOS, Name `daevo`, Sprache Deutsch, Bundle ID
   `de.daevo.app`, SKU `daevo`. Fehlt die Bundle ID in der Liste, erst
   unter developer.apple.com, Identifiers, anlegen.
3. Für die Fassung für Nutzer muss die Adresse der Datenschutzerklärung
   erreichbar sein, sonst verlangt TestFlight sie vergeblich:
   `npm run deploy:demo`, danach öffnen:
   `https://daevo.pages.dev/rechtliches/datenschutz.html`.
4. Worker ausrollen, wenn noch nicht geschehen:
   `cd workers/push && npx wrangler deploy`.

## Teil 3: Xcode, einmalig

Im Ordner `KI-Coach-App`: `git pull origin main`, dann `npm run ios`.

Ziel **App**, Reiter Signing & Capabilities, Team wählen, Automatically
manage signing an. Folgende Fähigkeiten müssen dastehen:

- HealthKit, darin Background Delivery
- Sign in with Apple
- In-App Purchase
- App Groups, `group.de.daevo.app`

Falls du die Uhr eingerichtet hast: beim Ziel der Uhr und der Komplikation jeweils App Groups mit derselben
Gruppe, bei der Uhr zusätzlich HealthKit. Das Widget hat die Gruppe schon,
sein Team wählst du wie bei der App.

Reiter General, bei jedem der Ziele (App, Uhr, Komplikation, Widget):

- Version `1.0`. Sie muss bei allen Zielen gleich sein, sonst lehnt App
  Store Connect den Upload ab.
- Build `1`. Bei jedem weiteren Upload um eins erhöhen, bei allen Zielen
  gleich. Apple nimmt keine Nummer zweimal.

Die Entwicklerfassung ist nicht für TestFlight gedacht. `npm run ios`
nimmt standardmässig die Fassung für Nutzer, das ist richtig.

## Teil 4: Archivieren und hochladen

1. Oben als Ziel **Any iOS Device (arm64)** wählen, nicht dein iPhone.
2. Menü Product, Archive. Das dauert einige Minuten.
3. Im Fenster "Organizer" das neue Archiv wählen, Distribute App, **TestFlight
   & App Store**, Distribute. Alles auf der Voreinstellung lassen.
4. In App Store Connect unter der App, Reiter TestFlight, erscheint der Build
   nach 5 bis 30 Minuten mit "Wird verarbeitet". Danach ist er bereit.

Meldet Xcode beim Archivieren einen Fehler zu einem Ziel, die Meldung
kopieren und an Claude schicken. Häufig ist es eine fehlende Fähigkeit oder
eine Version, die nicht bei allen Zielen gleich ist.

## Teil 5: Abos für die Tester

TestFlight Käufe laufen über die Sandbox, es wird nichts abgebucht.

1. In App Store Connect die vier Abos anlegen, Schritt für Schritt in
   `docs/ABO-EINRICHTEN.md`, Abschnitt 2. Zum Testen reicht, dass sie
   existieren und "Bereit zum Einreichen" zeigen.
2. Zum ersten Test lässt du `TESTPHASE` im Worker **aus**. Jeder Tester
   bekommt dann sieben Tage KI ohne Abo. Wer länger testen soll, setzt du
   auf Pro, wie in `docs/LAUNCH.md`, Teil 1, Punkt 6. Erst wenn die Abos in
   App Store Connect stehen, `TESTPHASE = "abo"` einschalten.

## Teil 6: Tester einladen

**Intern**, bis 100 Personen, ohne Prüfung durch Apple, sofort nach der
Verarbeitung: Nutzer und Zugriff, Personen als Nutzer einladen, Rolle
"Marketing" oder "App Store Connect", die Person nimmt die Einladung an und
wird unter TestFlight, Interne Tests, einer Gruppe zugewiesen. Das ist der
schnellste Weg für dich und enge Kontakte.

**Extern**, bis 10.000 Personen, mit einem öffentlichen Link: Gruppe
anlegen, Build zuweisen, Apple prüft den Build einmal, meist ein bis zwei
Tage. Dafür verlangt App Store Connect unter TestFlight, Testinformationen:

- Feedback E-Mail: deine Adresse für Rückmeldungen
- Datenschutzrichtlinie: `https://daevo.pages.dev/rechtliches/datenschutz.html`
- Beschreibung, Vorschlag: "daevo ist dein Coach für Essen, Training, Schlaf
  und Tag. Du sagst, was du gegessen hast, daevo rechnet und plant mit
  deinem Kalender."
- Was soll getestet werden, Vorschlag: "Mahlzeit per Sprache und Foto
  eintragen, Trainingsplan und Trainingsmodus, Morgen Check-in, Kalender
  verbinden, Erinnerungen. Fehler bitte mit Screenshot und Uhrzeit melden."
- Hinweise für die Prüfung: "Eine Anmeldung ist nicht nötig, die App legt ein
  anonymes Konto an. Apple Health, Kalender und Mitteilungen werden beim ersten
  Start abgefragt und sind freiwillig. Nachrichten gehen nur mit
  ausdrücklicher Einwilligung an ein Sprachmodell. Die App ersetzt keine
  ärztliche Beratung."

## Teil 7: Was Tester zuerst prüfen sollen

1. Fragebogen bis zum Ende, der Plan steht danach.
2. Zugriffe: Kalender, Health, Mitteilungen, Mikrofon erlauben.
3. Eine Mahlzeit sprechen, eine fotografieren.
4. Ein Training starten und beenden.
5. Eine Mitteilung antippen: das richtige Fenster muss aufgehen.
6. App wegwischen und neu öffnen: die Daten sind noch da.
7. Profil, Sicherung erstellen.

## Was später fehlt, nicht für TestFlight

- Datenschutz Angaben in App Store Connect ausfüllen, Vorlage in
  `docs/store/APP-STORE.md`.
- Gelbe Stellen in Datenschutzerklärung (Anthropic Vertrag) und
  Nutzungsbedingungen (nur für Verkauf ausserhalb des App Stores) klären,
  siehe `docs/LAUNCH.md`, Teil 2.
- Screenshots und Texte für den Store, ebenfalls `docs/store/APP-STORE.md`.
- iPad: das Projekt ist als iPhone und iPad eingestellt. Für den App Store
  verlangt Apple dann auch iPad Screenshots. Wer nur iPhone will, stellt
  unter General, Supported Destinations, nur iPhone ein.
