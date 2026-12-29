import Foundation
import Capacitor
import UserNotifications
import UIKit
import WebKit

/// Nimmt Antworten aus Mitteilungen entgegen, auch wenn die App gar nicht läuft.
///
/// Ein Tipp auf "Keine Zeit" startet die App im Hintergrund, ohne Fenster und
/// ohne Web Ansicht. Die Antwort muss deshalb hier landen und nicht im Plugin:
/// das Plugin gibt es erst, wenn die Web Ansicht steht. Gesetzt wird der
/// Empfänger im AppDelegate, bevor iOS die Antwort zustellt.
final class MitteilungenZentrale: NSObject, UNUserNotificationCenterDelegate {
    static let shared = MitteilungenZentrale()
    static let antwortenSchluessel = "daevo.mitteilungen.antworten"
    static let geoeffnetSchluessel = "daevo.mitteilungen.geoeffnet"
    /// Das Plugin der laufenden Web Ansicht, schwach wie bei der Uhr. Fehlt
    /// es, war die App beendet, und die Antwort wartet bis zum Öffnen.
    weak var plugin: MitteilungenPlugin?

    func einrichten() {
        let center = UNUserNotificationCenter.current()
        center.delegate = self
        // Dieselben drei Gründe wie im Web, LUECKEN_ANTWORTEN in packages/core.
        // Ohne die Option "foreground" bleibt die App zu, genau das ist der Zweck.
        let aktionen = [
            UNNotificationAction(identifier: "keine_zeit", title: "Keine Zeit", options: []),
            UNNotificationAction(identifier: "platt", title: "Zu platt", options: []),
            UNNotificationAction(identifier: "krank", title: "Krank oder verletzt", options: []),
        ]
        let luecke = UNNotificationCategory(identifier: "luecke", actions: aktionen, intentIdentifiers: [], options: [])
        // Drei Wege, ohne die App zu öffnen: so belassen, verschieben, den
        // Kalender ansehen. Verschieben rechnet die Web Ansicht, wenn sie noch
        // im Speicher liegt, und meldet das Ergebnis als Mitteilung. War die App
        // beendet, wartet es bis zum Öffnen, und eine Mitteilung sagt das.
        // Kalender öffnen ist ein Tipp mit "foreground": nur so darf die App
        // danach Google Kalender oder den Apple Kalender aufmachen.
        let kalender = UNNotificationCategory(identifier: "kalender", actions: [
            UNNotificationAction(identifier: "lassen", title: "So belassen", options: []),
            UNNotificationAction(identifier: "umplanen", title: "Training verschieben", options: []),
            UNNotificationAction(identifier: "kalender_oeffnen", title: "Kalender öffnen", options: [.foreground]),
        ], intentIdentifiers: [], options: [])
        // Zwei gewöhnliche Termine überschneiden sich: bewusst oder nicht?
        // "Passt so" tut nichts, "Anpassen" öffnet daevo mit der Frage, was
        // wohin soll.
        let termine = UNNotificationCategory(identifier: "termine", actions: [
            UNNotificationAction(identifier: "passt", title: "Passt so", options: []),
            UNNotificationAction(identifier: "anpassen", title: "Anpassen", options: [.foreground]),
        ], intentIdentifiers: [], options: [])
        // Trinken ohne die App: ein Tipp, und das Wasser steht im Tag. Auf der
        // Uhr zeigt watchOS dieselben Knöpfe.
        let trinken = UNNotificationCategory(identifier: "trinken", actions: [
            UNNotificationAction(identifier: "wasser_250", title: "+ 0,25 l", options: []),
            UNNotificationAction(identifier: "wasser_500", title: "+ 0,5 l", options: []),
            UNNotificationAction(identifier: "wasser_1000", title: "+ 1 l", options: []),
        ], intentIdentifiers: [], options: [])
        // Essen ohne die App: "Jetzt eintippen" öffnet das Textfeld, auf der
        // Uhr Diktat und Kritzeln, und der Satz geht wie im Chat an daevo.
        let essen = UNNotificationCategory(identifier: "essen", actions: [
            UNTextInputNotificationAction(identifier: "eintippen", title: "Jetzt eintippen", options: [],
                                          textInputButtonTitle: "Eintragen", textInputPlaceholder: "Was hast du gegessen?"),
        ], intentIdentifiers: [], options: [])
        // Eine Frage wie "Wie ist dein Energielevel?" bekommt ein Textfeld.
        // Auf der Apple Watch zeigt watchOS dafür Diktat, Kritzeln und
        // Tastatur, am iPhone die Tastatur, beides ohne die App zu öffnen.
        let frage = UNNotificationCategory(identifier: "frage", actions: [
            UNTextInputNotificationAction(identifier: "antworten", title: "Antworten", options: [],
                                          textInputButtonTitle: "Senden", textInputPlaceholder: "Deine Antwort"),
        ], intentIdentifiers: [], options: [])
        center.setNotificationCategories([luecke, kalender, termine, frage, trinken, essen])
    }

    // Auch bei offener App zeigen. Sonst geht die Erinnerung ans Runterfahren
    // genau dann verloren, wenn jemand gerade auf das Handy schaut.
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        // Das Ende der Satzpause meldet bei offener App die Seite selbst.
        // Beides zusammen wären zwei Meldungen für denselben Moment.
        if notification.request.identifier == MitteilungenPlugin.pauseKennung {
            completionHandler([])
            return
        }
        completionHandler([.banner, .list, .sound])
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse,
                                withCompletionHandler completionHandler: @escaping () -> Void) {
        let info = response.notification.request.content.userInfo
        let art = info["art"] as? String ?? ""
        let defaults = UserDefaults.standard
        switch response.actionIdentifier {
        case UNNotificationDefaultActionIdentifier:
            defaults.set(["art": art, "at": Date().timeIntervalSince1970 * 1000], forKey: Self.geoeffnetSchluessel)
            // Läuft daevo schon, sagt es der App sofort. iOS meldet den Tipp
            // oft erst, nachdem die App wieder vorn ist und schon nachgesehen
            // hat, und dann blieb die Startseite stehen statt der Seite der
            // Mitteilung. Beim Kaltstart holt die App es beim Start ab.
            // Mehrmals, solange der Tipp nicht abgeholt ist: wurde die App erst
            // durch den Tipp gestartet, ist die Seite im ersten Moment noch
            // nicht geladen, und ein einzelner Aufruf liefe ins Leere.
            for wartezeit in [0.0, 0.6, 1.5, 3.0, 6.0] {
                DispatchQueue.main.asyncAfter(deadline: .now() + wartezeit) {
                    guard UserDefaults.standard.dictionary(forKey: Self.geoeffnetSchluessel) != nil else { return }
                    self.plugin?.geoeffnetMelden()
                }
            }
        case UNNotificationDismissActionIdentifier:
            break
        case "passt":
            // "Passt so" bei einer Serie gilt für die ganze Serie. Sonst fragt
            // daevo bei jedem Vorkommen neu, ob die Überschneidung Absicht ist.
            if let serie = info["serie"] as? String, !serie.isEmpty {
                var gemerkt = defaults.dictionary(forKey: KalenderWache.passtSchluessel) as? [String: Double] ?? [:]
                gemerkt[serie] = Date().timeIntervalSince1970
                defaults.set(gemerkt, forKey: KalenderWache.passtSchluessel)
            }
        case "kalender_oeffnen":
            // Dorthin, wo der Nutzer seinen Tag liest: Google Kalender, sonst
            // der Apple Kalender, jeweils beim Tag des Trainings.
            let von = (info["von"] as? Double ?? 0) / 1000
            let google = info["google"] as? Bool ?? false
            // Ein wenig warten: wurde die App erst durch den Tipp gestartet, ist
            // sie im ersten Moment noch nicht aktiv, und iOS lehnt das Öffnen ab.
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) {
                let apple = URL(string: "calshow:\(von - 978_307_200)")
                if google, let g = URL(string: "googlecalendar://") {
                    UIApplication.shared.open(g, options: [:]) { ok in
                        if !ok, let a = apple { UIApplication.shared.open(a) }
                    }
                } else if let a = apple {
                    UIApplication.shared.open(a)
                }
            }
        default:
            var eintrag: [String: Any] = [
                "aktion": response.actionIdentifier,
                "art": art,
                "frage": response.notification.request.content.title,
                "frageText": response.notification.request.content.body,
                "at": Date().timeIntervalSince1970 * 1000,
                // Beim Kalender: welches Training gemeint ist.
                "eid": info["eid"] as? String ?? "",
                "von": info["von"] as? Double ?? 0,
                // Bei zwei Terminen: der zweite, Titel und Zeiten beider.
                "idb": info["idb"] as? String ?? "",
                "ta": info["ta"] as? String ?? "",
                "tb": info["tb"] as? String ?? "",
                "bis": info["bis"] as? Double ?? 0,
                "vonB": info["vonB"] as? Double ?? 0,
                "bisB": info["bisB"] as? Double ?? 0,
            ]
            if let text = (response as? UNTextInputNotificationResponse)?.userText.trimmingCharacters(in: .whitespacesAndNewlines) {
                eintrag["text"] = String(text.prefix(1000))
            }
            var liste = defaults.array(forKey: Self.antwortenSchluessel) as? [[String: Any]] ?? []
            liste.append(eintrag)
            defaults.set(liste, forKey: Self.antwortenSchluessel)
            // Eine getippte Antwort soll eine Antwort bekommen, nicht erst
            // beim nächsten Öffnen. Liegt daevo noch im Speicher, läuft sie
            // jetzt durch die App, und die Antwort kommt als Mitteilung
            // zurück, auf der Uhr wie am iPhone. War die App beendet, gibt
            // es keine Web Ansicht, dann wartet sie bis zum Öffnen.
            // Auch Knöpfe ohne Text (Wasser, Verschieben) laufen sofort durch
            // die App, wenn sie noch im Speicher liegt.
            // "Anpassen" öffnet die App. Liegt sie noch im Speicher, soll die
            // Frage sofort im Gespräch stehen und nicht erst nach dem nächsten
            // Wechsel in den Hintergrund. Gibt es die Web Ansicht noch nicht,
            // holt der Start die Antwort ab.
            if response.actionIdentifier == "anpassen" {
                DispatchQueue.main.async {
                    guard let plugin = self.plugin else { completionHandler(); return }
                    plugin.antwortenJetzt { completionHandler() }
                }
                return
            }
            if eintrag["text"] != nil || response.actionIdentifier.hasPrefix("wasser_") || response.actionIdentifier == "umplanen" {
                DispatchQueue.main.async {
                    guard let plugin = self.plugin else {
                        // War daevo beendet, gibt es keine Web Ansicht. Die Eingabe
                        // wartet bis zum Öffnen, und eine Mitteilung sagt das.
                        let n = UNMutableNotificationContent()
                        n.title = "daevo"
                        n.body = "Notiert. Ich erledige das, sobald du daevo öffnest."
                        center.add(UNNotificationRequest(identifier: "daevo.notiert.\(Int(Date().timeIntervalSince1970))", content: n, trigger: nil))
                        completionHandler()
                        return
                    }
                    plugin.antwortenJetzt { completionHandler() }
                }
                return
            }
        }
        completionHandler()
    }
}

/// Der Stand aus der Web Ansicht, abgelegt von `MitteilungenPlugin.stand`.
struct AppStand {
    static let schluessel = "daevo.app.stand"
    private let roh = UserDefaults.standard.dictionary(forKey: AppStand.schluessel) ?? [:]

    private func vonHeute(_ jetzt: Date) -> Bool {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd"
        return roh["tag"] as? String == f.string(from: jetzt)
    }

    /// Beginn des Trainings, das gerade in daevo läuft. Nach sechs Stunden ist
    /// es vergessen worden und läuft nicht mehr.
    private func laeuftSeit(_ jetzt: Date) -> Date? {
        let ms = roh["laeuftSeit"] as? Double ?? 0
        let seit = Date(timeIntervalSince1970: ms / 1000)
        return ms > 0 && seit <= jetzt && jetzt.timeIntervalSince(seit) < 6 * 3600 ? seit : nil
    }

    /// Ist das dasselbe Training wie eines in daevo? Dann deckt sich
    /// mindestens die Hälfte des kürzeren. Zwei Einheiten direkt nacheinander,
    /// Kraft und dann Volleyball, sind damit weiter zwei.
    func kennt(_ von: Date, _ bis: Date, jetzt: Date) -> Bool {
        var fenster = (roh["fenster"] as? [[Double]] ?? []).filter { $0.count == 2 }
            .map { (Date(timeIntervalSince1970: $0[0] / 1000), Date(timeIntervalSince1970: $0[1] / 1000)) }
        if let seit = laeuftSeit(jetzt) { fenster.append((seit, jetzt)) }
        return fenster.contains { f in
            let gemeinsam = min(f.1, bis).timeIntervalSince(max(f.0, von))
            let kuerzer = min(f.1.timeIntervalSince(f.0), bis.timeIntervalSince(von))
            return gemeinsam > 0 && gemeinsam >= kuerzer * 0.5
        }
    }

    /// Stehen die Sätze von heute schon da, oder werden sie gerade eingetragen?
    func saetzeDa(_ jetzt: Date) -> Bool {
        laeuftSeit(jetzt) != nil || (vonHeute(jetzt) && roh["saetze"] as? Bool == true)
    }

    /// Hat daevo die Nacht von heute schon gelesen?
    func nachtDa(_ jetzt: Date) -> Bool { vonHeute(jetzt) && roh["nacht"] as? Bool == true }
}

/// Plant Mitteilungen bei iOS ein. Was geplant wird, entscheidet die App,
/// `apps/pwa/js/mitteilungen.js`. Hier steht nur die Zustellung.
@objc(MitteilungenPlugin)
public class MitteilungenPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "MitteilungenPlugin"
    public let jsName = "Mitteilungen"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "berechtigen", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "planen", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stand", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "abholen", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pauseStellen", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pauseAbbrechen", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "sofort", returnType: CAPPluginReturnPromise),
    ]

    override public func load() {
        MitteilungenZentrale.shared.plugin = self
        // Capacitor setzt beim Start des Bridge seinen eigenen Empfänger für
        // Mitteilungen und überschreibt den aus dem AppDelegate. Dann kam kein
        // Tipp bei daevo an, und die Startseite blieb stehen. Die Konfiguration
        // schaltet das ab, dies hier holt den Empfänger zurück, falls doch.
        UNUserNotificationCenter.current().delegate = MitteilungenZentrale.shared
    }

    /// Lässt die Web App die abgelegten Antworten jetzt verarbeiten,
    /// `daevoMitteilungAntworten` in `app.js`. Im Hintergrund gibt iOS dafür
    /// rund 30 Sekunden, deshalb läuft es in einer Hintergrundaufgabe und
    /// endet spätestens nach 25. Ungeprüft: ob WebKit das Skript im
    /// Hintergrund ausführt, zeigt erst das Gerät. Klappt es nicht, bleibt
    /// die Antwort liegen und kommt beim Öffnen dran.
    func antwortenJetzt(fertig: @escaping () -> Void) {
        guard let webView = bridge?.webView else { fertig(); return }
        var aufgabe: UIBackgroundTaskIdentifier = .invalid
        var beendet = false
        let ende = {
            guard !beendet else { return }
            beendet = true
            if aufgabe != .invalid { UIApplication.shared.endBackgroundTask(aufgabe) }
            fertig()
        }
        aufgabe = UIApplication.shared.beginBackgroundTask(withName: "daevo.antwort") { ende() }
        DispatchQueue.main.asyncAfter(deadline: .now() + 25) { ende() }
        webView.callAsyncJavaScript(
            "if (typeof window.daevoMitteilungAntworten === 'function') { await window.daevoMitteilungAntworten(); } return 1;",
            arguments: [:], in: nil, in: .page
        ) { _ in DispatchQueue.main.async { ende() } }
    }

    /// Lässt die Web App die angetippte Mitteilung öffnen,
    /// `daevoMitteilungGeoeffnet` in `app.js`.
    func geoeffnetMelden() {
        bridge?.webView?.evaluateJavaScript("window.daevoMitteilungGeoeffnet && window.daevoMitteilungGeoeffnet()")
    }

    /// Eine Mitteilung sofort, für die Antwort auf eine Antwort aus einer
    /// Mitteilung. Sie landet auch auf der Uhr, wenn das iPhone gesperrt ist.
    @objc func sofort(_ call: CAPPluginCall) {
        let inhalt = UNMutableNotificationContent()
        inhalt.title = call.getString("titel") ?? "daevo"
        inhalt.body = String((call.getString("text") ?? "").prefix(1500))
        inhalt.sound = .default
        inhalt.userInfo = ["art": "antwort"]
        // Wer auf die Antwort wieder etwas sagen will, kann das direkt tun.
        inhalt.categoryIdentifier = "frage"
        let anfrage = UNNotificationRequest(identifier: "antwort.\(UUID().uuidString)", content: inhalt, trigger: nil)
        UNUserNotificationCenter.current().add(anfrage) { _ in call.resolve() }
    }

    private static let praefix = "daevo-"
    /// Ohne das Präfix oben, sonst löschte jedes neue Planen die laufende Pause.
    static let pauseKennung = "pause.daevo"

    /// Eine Mitteilung zum Ende der Satzpause. Es gibt immer nur eine, eine
    /// neue Pause ersetzt die alte.
    @objc func pauseStellen(_ call: CAPPluginCall) {
        let sekunden = max(5, min(900, call.getDouble("sekunden") ?? 90))
        let uebung = call.getString("uebung") ?? ""
        let inhalt = UNMutableNotificationContent()
        inhalt.title = "Pause vorbei"
        inhalt.body = uebung.isEmpty ? "Nächster Satz." : "Nächster Satz: \(uebung)."
        inhalt.sound = .default
        inhalt.userInfo = ["art": "satzpause"]
        let ausloeser = UNTimeIntervalNotificationTrigger(timeInterval: sekunden, repeats: false)
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [Self.pauseKennung])
        center.add(UNNotificationRequest(identifier: Self.pauseKennung, content: inhalt, trigger: ausloeser))
        call.resolve()
    }

    @objc func pauseAbbrechen(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [Self.pauseKennung])
        call.resolve()
    }

    @objc func berechtigen(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { erlaubt, _ in
            call.resolve(["erlaubt": erlaubt])
        }
    }

    /// Was daevo über Training und Nacht schon weiss, für die Wachen, die ohne
    /// Web Ansicht laufen. Gerechnet wird in `training-stand.js`.
    @objc func stand(_ call: CAPPluginCall) {
        let fenster = (call.getArray("fenster", JSObject.self) ?? []).compactMap { e -> [Double]? in
            guard let von = e["von"] as? Double, let bis = e["bis"] as? Double else { return nil }
            return [von, bis]
        }
        UserDefaults.standard.set([
            "tag": call.getString("tag") ?? "",
            "laeuftSeit": call.getDouble("laeuftSeit") ?? 0,
            "fenster": fenster,
            "saetze": call.getBool("saetze") ?? false,
            "nacht": call.getBool("nacht") ?? false,
        ] as [String: Any], forKey: AppStand.schluessel)
        call.resolve()
    }

    /// Ersetzt alle eigenen ausstehenden Mitteilungen durch die neue Liste.
    /// Fremde gibt es in dieser App nicht, das Präfix schützt trotzdem davor,
    /// später etwas mitzulöschen, das ein anderes Modul geplant hat.
    @objc func planen(_ call: CAPPluginCall) {
        let eintraege = call.getArray("eintraege", JSObject.self) ?? []
        let center = UNUserNotificationCenter.current()
        center.getPendingNotificationRequests { offen in
            let alte = offen.map(\.identifier).filter { $0.hasPrefix(Self.praefix) }
            center.removePendingNotificationRequests(withIdentifiers: alte)

            var geplant = 0
            for e in eintraege.prefix(60) {
                guard let id = e["id"] as? String, let tag = e["tag"] as? String, let uhrzeit = e["uhrzeit"] as? String,
                      let titel = e["titel"] as? String, let text = e["text"] as? String else { continue }
                let teile = tag.split(separator: "-").compactMap { Int($0) }
                let zeit = uhrzeit.split(separator: ":").compactMap { Int($0) }
                guard teile.count == 3, zeit.count == 2 else { continue }

                let inhalt = UNMutableNotificationContent()
                inhalt.title = titel
                inhalt.body = text
                inhalt.sound = .default
                inhalt.userInfo = ["art": e["art"] as? String ?? ""]
                // Jede Mitteilung lässt sich direkt beantworten, wie bei WhatsApp:
                // lang drücken, tippen oder diktieren. Nur Timer und feste
                // Auswahl haben eigene Knöpfe oder gar keine.
                if let kategorie = e["kategorie"] as? String { inhalt.categoryIdentifier = kategorie }
                else if (e["art"] as? String ?? "") != "satzpause" { inhalt.categoryIdentifier = "frage" }

                var wann = DateComponents()
                wann.year = teile[0]; wann.month = teile[1]; wann.day = teile[2]
                wann.hour = zeit[0]; wann.minute = zeit[1]
                let ausloeser = UNCalendarNotificationTrigger(dateMatching: wann, repeats: false)
                center.add(UNNotificationRequest(identifier: Self.praefix + id, content: inhalt, trigger: ausloeser))
                geplant += 1
            }
            call.resolve(["geplant": geplant])
        }
    }

    /// Gibt Antworten und den letzten Tipp heraus und löscht sie dabei.
    /// Gelesen und gelöscht in einem Schritt, wie im Web: eine Antwort, die
    /// liegen bleibt, stünde beim nächsten Öffnen zweimal im Gedächtnis.
    @objc func abholen(_ call: CAPPluginCall) {
        let defaults = UserDefaults.standard
        let antworten = defaults.array(forKey: MitteilungenZentrale.antwortenSchluessel) ?? []
        let geoeffnet = defaults.dictionary(forKey: MitteilungenZentrale.geoeffnetSchluessel)
        defaults.removeObject(forKey: MitteilungenZentrale.antwortenSchluessel)
        defaults.removeObject(forKey: MitteilungenZentrale.geoeffnetSchluessel)
        call.resolve(["antworten": antworten, "geoeffnet": geoeffnet ?? NSNull()])
    }
}
