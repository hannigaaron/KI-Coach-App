# daevo als iPhone App

`apps/ios` ist eine native Hülle um die Web App, gebaut mit Capacitor 8. Die
App lädt dieselben Dateien wie die Web App, nur aus dem App Bundle statt aus
dem Netz. Fotos, Rezepte, Übungen und Schrift liegen damit auf dem Gerät und
laufen ohne Netz.

## Aktualisieren, kurz

Im Ordner `KI-Coach-App` auf dem Mac:

```bash
git pull origin main
npm run ios
```

Das baut die Web App, kopiert sie ins Xcode Projekt, kopiert die Dateien der
Uhr in ihre Ordner, wenn die Uhr in Xcode eingerichtet ist, und öffnet Xcode.
Dort oben das Schema **App** und dein iPhone wählen, dann Play. Die Uhr App
kommt mit.

Steht in der Ausgabe eine Zeile "neu, in Xcode über Add Files hinzufügen",
liegt die Datei schon im Ordner, Xcode baut sie aber erst mit, wenn du sie
dort über Rechtsklick, Add Files, mit dem genannten Ziel hinzufügst.

Meldet `git pull` einen Konflikt in `project.pbxproj`, hat Xcode beim
Einrichten der Uhr deine Fassung geändert. Dann `git stash`, `git pull`,
`git stash pop`, und bei einem Konflikt deine Fassung behalten.

## Was du brauchst

- Einen Mac mit Xcode 26 oder neuer. Capacitor 8 verlangt mindestens Xcode 26.
- Node 22 oder neuer, wie für den Rest des Projekts.
- Eine Apple ID. Für dein eigenes iPhone reicht die kostenlose. Die App läuft
  dann 7 Tage und wird danach aus Xcode neu installiert. Für TestFlight und
  den App Store brauchst du das Apple Developer Program, 99 US Dollar im Jahr.

CocoaPods brauchst du nicht. Das Projekt nutzt den Swift Package Manager, den
Xcode selbst mitbringt.

## Erster Start

Im Ordner `KI-Coach-App` auf dem Mac:

```bash
git pull
npm run ios
```

Das installiert die Hülle, baut die Web App, kopiert sie ins Xcode Projekt und
öffnet Xcode. Danach in Xcode:

1. Links oben auf "App" klicken, dann den Reiter "Signing & Capabilities".
2. Bei "Team" deine Apple ID wählen. Fehlt sie, über "Add an Account" anmelden.
3. Steht dort ein Fehler zum Bundle Identifier, `de.daevo.app` auf etwas
   Eigenes ändern, zum Beispiel `de.deinname.daevo`. Eine Kennung kann nur
   ein Konto weltweit belegen.
4. iPhone per Kabel anschliessen, oben in der Leiste als Ziel wählen, dann
   auf das Dreieck zum Starten.
5. Beim ersten Mal blockt das iPhone die App. Auf dem iPhone unter
   Einstellungen, Allgemein, VPN und Geräteverwaltung deinem Entwicklerprofil
   vertrauen. Ab iOS 16 muss ausserdem der Entwicklermodus an sein:
   Einstellungen, Datenschutz und Sicherheit, Entwicklermodus.

## Nach jeder Änderung an der Web App

```bash
git pull
npm --prefix apps/ios run sync
```

Danach in Xcode erneut starten. `sync` baut die Web App und kopiert sie neu
hinein. Ohne diesen Schritt läuft im iPhone die alte Fassung.

## Deine Daten umziehen

Die iPhone App hat einen eigenen Speicher, getrennt von der Web App auf dem
Homebildschirm und von Safari. Sie startet leer.

1. In der bisherigen Web App: Profil, Sicherung, Exportieren. Den Text an dich
   selbst schicken, etwa per Notiz oder Nachricht.
2. In der iPhone App: auf der ersten Seite "Ich habe eine Sicherung", Text
   einfügen, "Einspielen und loslegen".

## Welche Fassung drin ist

Standard ist die Fassung für Nutzer aus `dist-demo`, ohne die Beispieldaten
der Demo. Sie spricht über den Worker, zeigt keine Felder für Schlüssel,
Worker oder Angebot und sieht so aus, wie ein Kunde sie sieht. Mit

```bash
npm --prefix apps/ios run web -- --entwickler && npx --prefix apps/ios cap sync ios
```

kommt die Entwicklerfassung aus `dist-pages` hinein, mit eigenem Schlüssel.

## Was in der Hülle anders ist

- **Push:** Web Push gibt es in einer nativen App nicht. Die App sagt das im
  Profil. Mitteilungen kommen mit Apple Push, also mit einem Plugin und einem
  Umbau am Worker. Bis dahin laufen sie über die Web App vom Homebildschirm.
- **Spracherkennung:** Ob die Spracherkennung des Browsers in der Hülle
  verfügbar ist, ist am Gerät noch nicht geprüft. Fehlt sie, sagt die App das,
  und die Diktiertaste der Tastatur bleibt als Weg. Der nächste Schritt ist
  die Spracherkennung von iOS über ein Plugin.
- **Worker:** Die iPhone App meldet sich mit der Herkunft `capacitor://localhost`.
  Die steht in `workers/push/wrangler.toml` unter `HERKUNFT`. Damit sie gilt,
  einmal den Worker neu ausrollen: `cd workers/push && npx wrangler deploy`.

## Was als Nächstes kommt

Die Gründe für eine native App, in der Reihenfolge des Nutzens:

1. Spracherkennung von iOS, falls die des Browsers fehlt.
2. Apple Push für Tagesimpulse und Trainingslücke.
3. HealthKit live statt Export und Kurzbefehl.
4. EventKit für den Kalender statt Datei.
5. Weckwort im Hintergrund.

## Aufbau

```
apps/ios/package.json          Capacitor, eigene Abhängigkeiten
apps/ios/capacitor.config.json Name, Kennung, Hintergrund
apps/ios/vorbereiten.mjs       baut die Web App und kopiert sie nach www
apps/ios/ios/App               das Xcode Projekt
```

Capacitor steht bewusst nicht in der Wurzel. Die Web App bleibt ohne
Laufzeitabhängigkeit, die Hülle bringt ihre eigenen mit. `www` und die Kopie
im Xcode Projekt sind nicht im Repository, sie entstehen bei `sync`.

Die Begründungen im `Info.plist` für Mikrofon, Spracherkennung, Kamera und
Mediathek sind Pflicht. Fehlt eine, beendet iOS die App beim ersten Zugriff
ohne Meldung.

## Apple Health, Mitteilungen und der zweite Speicher

Seit dieser Fassung trägt die App drei eigene Plugins: Speicher, Gesundheit
und Mitteilungen. Beim ersten Start nach dem Fragebogen fragt iOS zweimal:
einmal nach Apple Health, einmal nach Mitteilungen. Beides erlauben.

In Xcode muss unter "Signing & Capabilities" die Fähigkeit HealthKit
stehen. Sie kommt aus `App/App.entitlements`. Fehlt sie oder meldet Xcode
beim Signieren einen Fehler dazu, dort auf "+ Capability" und HealthKit
wählen.

Was du beim ersten Test prüfst:

1. Profil öffnen und nachsehen, ob Schritte und Schlaf von gestern da sind.
2. Auf Heute die Kalorien ansehen. Ab vier Tagen mit Schritten rechnet das
   Ziel mit deinen echten Schritten.
3. In den Einstellungen des iPhones unter Mitteilungen, daevo, sehen, ob
   Mitteilungen erlaubt sind. Die erste kommt zur nächsten vollen Impulszeit.
4. App schliessen, wieder öffnen: die Daten müssen alle noch da sein.

Geht etwas nicht, in Xcode unten die Konsole kopieren und schicken. Die
Meldungen der Plugins stehen dort im Klartext.

## Widget auf dem Homebildschirm und Sperrbildschirm

Quelle: `apps/ios/widget/daevo Widget/DaevoWidget.swift`. Der Nutzer wählt
lange auf das Widget, "Widget bearbeiten", und legt bis zu drei Bausteine fest:
Kalorien, Eiweiß, Wasser, Schlaf, Termine von heute, To-dos in der Reihenfolge
von daevo, Training von heute. Voreinstellung: Kalorien, Termine, To-dos. Auf
dem Sperrbildschirm steht kompakt der erste Baustein (rund) oder bis zu drei
Zeilen (rechteckig). Die App schreibt den Stand über `UhrPlugin.widgetStand`
(`widgetInhalt` in `assistant.js`) in die App Group `group.de.daevo.app`, das
Widget liest ihn und rechnet nichts. Auswahl per AppIntents, deshalb iOS 17.

Das Ziel ist im Xcode Projekt angelegt. `ruby apps/ios/widget-anlegen.rb`
(Gem `xcodeproj`) trägt es idempotent in `project.pbxproj` ein, samt Entitlements
und Einbettung in die App. Zwei Schritte bleiben dem Betreiber:

1. In Xcode bei App und Widget unter Signing & Capabilities das Team wählen.
2. Die App Group `group.de.daevo.app` im Entwicklerkonto anlegen lassen
   (automatisches Signing erledigt das, dieselbe wie bei der Uhr).

Ungeprüft: hier gibt es kein Xcode. Weder Projektdatei noch Swift Code sind
kompiliert, auf einem Gerät lief nichts. Ob das Layout im kleinen und mittleren
Widget passt, ist nicht gesehen.


## Widget mit Knöpfen

`DaevoWidget.swift`. Das mittlere Widget trägt vier Wege und Wasser: Coach fragen
öffnet daevo über `daevo://frage` direkt im Diktat, Essen eintragen
(`daevo://essen`) das Blatt "Essen erfassen", Gedanken sortieren (`daevo://gedanken`) startet Kopf leeren, Tagesplan
sehen (`daevo://plan`) zeigt das Briefing. `+ 250 ml` ist ein App Intent (`WasserIntent`, ab iOS 17) und läuft,
ohne die App zu öffnen. Ein Widget hat kein Textfeld, Tippen oder Diktieren im
Widget selbst gibt es auf iOS nicht. Das kleine Widget und der Sperrbildschirm
öffnen mit einem Tipp das Diktat.

Aktion und Wasser liegen in der App Group `group.de.daevo.app`, die Web App
holt sie über `Uhr.widgetAbholen` beim Start, beim Sichtbarwerden und nach einem
Tipp. `SceneDelegate` nimmt die Adresse an. Das Ziel braucht `AppIntents`, sonst
nichts Neues. Ungeprüft: nicht kompiliert, nicht auf einem Gerät gelaufen.

Laptop: die installierte Web App trägt Verknüpfungen (`shortcuts` im Manifest),
im Dock oder in der Taskleiste per Rechtsklick: Coach fragen, Essen eintragen,
Gedanken sortieren, Tagesplan sehen. Sie öffnen `?aktion=`.
