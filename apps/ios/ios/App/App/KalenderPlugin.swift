import Foundation
import UIKit
import EventKit
import Capacitor
import BackgroundTasks
import UserNotifications

/// Liest den Kalender des iPhones über EventKit.
///
/// Darin stehen alle Kalender, die iOS kennt: iCloud, und Google oder
/// Outlook, sobald sie unter Einstellungen, Kalender, Accounts hinzugefügt
/// sind. Damit braucht es für den Apple Kalender keine Abo Adresse und
/// keinen Server.
///
/// Zurück gehen Titel, Ort, Beginn und Ende in Millisekunden, damit die App
/// dieselbe Form wie beim iCal Import hat.
///
/// Schreiben kann das Plugin auch: anlegen, verschieben, ändern, löschen. Was daevo
/// anlegt, trägt die Adresse `daevo://termin`. Daran erkennt die App ihre
/// eigenen Termine, und nur die verschiebt sie ohne Rückfrage. Ein fremder
/// Termin wird nur geändert, wenn die App ausdrücklich `bestaetigt` schickt,
/// nachdem der Nutzer Ja gesagt hat. Ein verschobener Kundentermin ist ein
/// Fehler bei einem echten Menschen.
///
/// iOS gleicht Änderungen selbst mit Google oder Outlook ab, wenn der
/// Kalender dort liegt. Eine eigene Anbindung je Anbieter braucht es nicht.
@objc(KalenderPlugin)
public class KalenderPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "KalenderPlugin"
    public let jsName = "Kalender"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "berechtigen", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "termine", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "anlegen", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "verschieben", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "loeschen", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "aendern", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "appOeffnen", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "konten", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "schreibKalender", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "wachePruefen", returnType: CAPPluginReturnPromise),
    ]

    static let markierung = URL(string: "daevo://termin")!

    private let speicher = EKEventStore()

    private func darfLesen() -> Bool {
        let stand = EKEventStore.authorizationStatus(for: .event)
        if #available(iOS 17.0, *) {
            return stand == .fullAccess
        }
        return stand == .authorized
    }

    /// Welche Konten iOS für Termine kennt, mit der Zahl ihrer Kalender.
    /// Damit sagt die App nach dem Ja zum Kalender, was sie gefunden hat, und
    /// wenn kein Google oder Outlook dabei ist, wie man es hinzufügt. Eine App
    /// darf in iOS keinen Account anlegen, das muss die Person selbst tun.
    ///
    /// Die Art kommt aus dem Typ der Quelle und ihrem Namen: Google läuft in
    /// iOS über CalDAV und heisst dort "Gmail" oder trägt die Adresse, Outlook
    /// über Exchange. Geburtstage sind keine Quelle, die jemand verbindet.
    /// Die Art einer Quelle: google, icloud, outlook, lokal, abo, andere.
    private func art(_ quelle: EKSource?) -> String {
        guard let quelle = quelle else { return "andere" }
        let klein = quelle.title.lowercased()
        switch quelle.sourceType {
        case .exchange: return "outlook"
        case .local: return "lokal"
        case .subscribed: return "abo"
        case .calDAV, .mobileMe:
            if klein.contains("gmail") || klein.contains("google") { return "google" }
            if klein.contains("icloud") || quelle.sourceType == .mobileMe { return "icloud" }
            if klein.contains("outlook") || klein.contains("hotmail") || klein.contains("live.") { return "outlook" }
            return "andere"
        default: return "andere"
        }
    }

    /// Wohin daevo schreibt. Eine eigene Wahl gilt immer. Ohne sie der
    /// Standardkalender von iOS, ausser der ist iCloud oder lokal und es gibt
    /// einen beschreibbaren Google oder Outlook Kalender: der Standard steht ab
    /// Werk auf iCloud, und wer Google als Account einträgt, plant meist dort.
    /// So stand ein Training im Apple Kalender, den der Betreiber nie ansieht,
    /// und im Google Kalender fehlte es. Bei Google zuerst der Hauptkalender,
    /// der heisst wie die Adresse.
    private func zielKalender(_ wunsch: String?) -> EKCalendar? {
        if let id = wunsch, !id.isEmpty, let k = speicher.calendar(withIdentifier: id), k.allowsContentModifications { return k }
        let standard = speicher.defaultCalendarForNewEvents
        if let s = standard, s.allowsContentModifications, ["google", "outlook"].contains(art(s.source)) { return s }
        let schreibbar = speicher.calendars(for: .event).filter { $0.allowsContentModifications }
        let google = schreibbar.filter { art($0.source) == "google" }
        if let haupt = google.first(where: { $0.title.contains("@") }) ?? google.first { return haupt }
        if let outlook = schreibbar.first(where: { art($0.source) == "outlook" }) { return outlook }
        if let s = standard, s.allowsContentModifications { return s }
        return schreibbar.first
    }

    /// Die Kalender, in die daevo schreiben darf, für die Wahl auf der Kalenderseite.
    @objc func schreibKalender(_ call: CAPPluginCall) {
        guard darfLesen() else { call.reject("Kein Zugriff auf den Kalender."); return }
        let ziel = zielKalender(call.getString("kalender"))
        let liste: [[String: Any]] = speicher.calendars(for: .event)
            .filter { $0.allowsContentModifications && $0.source?.sourceType != .birthdays }
            .map { k in
                ["id": k.calendarIdentifier, "titel": k.title, "quelle": k.source?.title ?? "",
                 "art": art(k.source), "ziel": k.calendarIdentifier == ziel?.calendarIdentifier]
            }
        call.resolve(["kalender": liste])
    }

    /// Sucht jetzt nach Überschneidungen und meldet sie. Die App ruft es nach
    /// jedem Eintragen und Abgleich: auf iOS weckt das System die Wache nur
    /// einige Male am Tag, und wer gerade ein Training in den Kalender
    /// schreibt, will eine Überschneidung sofort wissen.
    @objc func wachePruefen(_ call: CAPPluginCall) {
        // Welcher Kalender gilt, entscheidet die App (`kalenderWaehlen`). Die
        // Wache liest dieselbe Auswahl, sonst meldet sie Überschneidungen aus
        // einem alten iCloud Kalender, den daevo längst nicht mehr anzeigt.
        let defaults = UserDefaults.standard
        if call.hasOption("haupt") { defaults.set(call.getString("haupt") ?? "", forKey: KalenderWache.hauptSchluessel) }
        if call.hasOption("alle") { defaults.set(call.getBool("alle") ?? false, forKey: KalenderWache.alleSchluessel) }
        if call.hasOption("titel") { defaults.set(call.getBool("titel") ?? false, forKey: KalenderWache.titelSchluessel) }
        KalenderWache.shared.pruefen { call.resolve() }
    }

    @objc func konten(_ call: CAPPluginCall) {
        guard darfLesen() else { call.reject("Kein Zugriff auf den Kalender."); return }
        var zaehler: [String: (name: String, art: String, kalender: Int)] = [:]
        for kalender in speicher.calendars(for: .event) {
            guard let quelle = kalender.source, quelle.sourceType != .birthdays else { continue }
            let name = quelle.title
            let klein = name.lowercased()
            let art: String
            switch quelle.sourceType {
            case .exchange: art = "outlook"
            case .local: art = "lokal"
            case .subscribed: art = "abo"
            case .calDAV, .mobileMe:
                if klein.contains("gmail") || klein.contains("google") { art = "google" }
                else if klein.contains("icloud") || quelle.sourceType == .mobileMe { art = "icloud" }
                else if klein.contains("outlook") || klein.contains("hotmail") || klein.contains("live.") { art = "outlook" }
                else { art = "andere" }
            default: art = "andere"
            }
            let alt = zaehler[quelle.sourceIdentifier]
            zaehler[quelle.sourceIdentifier] = (name, art, (alt?.kalender ?? 0) + 1)
        }
        call.resolve(["konten": zaehler.values.map { ["name": $0.name, "art": $0.art, "kalender": $0.kalender] }])
    }

    @objc func berechtigen(_ call: CAPPluginCall) {
        if darfLesen() {
            call.resolve(["erlaubt": true])
            return
        }
        let fertig: (Bool, Error?) -> Void = { erlaubt, _ in
            call.resolve(["erlaubt": erlaubt])
        }
        if #available(iOS 17.0, *) {
            speicher.requestFullAccessToEvents(completion: fertig)
        } else {
            speicher.requestAccess(to: .event, completion: fertig)
        }
    }

    @objc func termine(_ call: CAPPluginCall) {
        guard darfLesen() else {
            call.reject("Kein Zugriff auf den Kalender.")
            return
        }
        let jetzt = Date().timeIntervalSince1970 * 1000
        let von = Date(timeIntervalSince1970: (call.getDouble("von") ?? jetzt - 14 * 86_400_000) / 1000)
        let bis = Date(timeIntervalSince1970: (call.getDouble("bis") ?? jetzt + 90 * 86_400_000) / 1000)
        // EventKit sucht höchstens vier Jahre am Stück, das Fenster der App
        // liegt mit 150 Tagen weit darunter.
        let suche = speicher.predicateForEvents(withStart: von, end: bis, calendars: nil)
        let liste: [[String: Any]] = speicher.events(matching: suche).filter { $0.status != .canceled }.map { e in
            [
                "uid": "\(e.calendarItemIdentifier)-\(Int(e.startDate.timeIntervalSince1970))",
                "titel": e.title ?? "Termin",
                "ort": e.location ?? "",
                "von": e.startDate.timeIntervalSince1970 * 1000,
                "bis": e.endDate.timeIntervalSince1970 * 1000,
                "ganztags": e.isAllDay,
                "kalender": e.calendar?.title ?? "",
                // Typ (3 abonniert, 4 Geburtstage) und Konto: daevo liest nur den
                // Kalender mit den meisten Terminen und erkennt Gedenktage daran.
                "kalenderTyp": e.calendar?.type.rawValue ?? 0,
                "kalenderQuelle": e.calendar?.source?.title ?? "",
                "eid": e.eventIdentifier ?? "",
                "daevo": e.url?.scheme == "daevo",
                "frei": e.availability == .free,
                "schreibbar": e.calendar?.allowsContentModifications ?? false,
            ]
        }
        call.resolve(["termine": liste])
    }

    /// Findet genau das Vorkommen, das gemeint ist. Bei einer Serie trägt
    /// jedes Vorkommen dieselbe Kennung, deshalb zählt auch der Beginn.
    private func vorkommen(_ eid: String, beginn: Double) -> EKEvent? {
        let start = Date(timeIntervalSince1970: beginn / 1000)
        let suche = speicher.predicateForEvents(
            withStart: start.addingTimeInterval(-60), end: start.addingTimeInterval(60), calendars: nil)
        return speicher.events(matching: suche).first { $0.eventIdentifier == eid }
            ?? speicher.event(withIdentifier: eid)
    }

    @objc func anlegen(_ call: CAPPluginCall) {
        guard darfLesen() else { call.reject("Kein Zugriff auf den Kalender."); return }
        guard let titel = call.getString("titel"), let von = call.getDouble("von"), let bis = call.getDouble("bis"), bis > von else {
            call.reject("Titel, Beginn und Ende fehlen."); return
        }
        guard let kalender = zielKalender(call.getString("kalender")) else {
            call.reject("Kein Kalender, in den daevo schreiben darf. Unter Einstellungen, Apps, Kalender, Accounts deinen Google Kalender hinzufügen."); return
        }
        let e = EKEvent(eventStore: speicher)
        e.calendar = kalender
        e.title = titel
        e.startDate = Date(timeIntervalSince1970: von / 1000)
        e.endDate = Date(timeIntervalSince1970: bis / 1000)
        // Ganze Tage: EventKit zählt den Tag mit, in dem das Ende liegt.
        // Mitternacht des Folgetags wäre ein Tag zu viel, deshalb eine Sekunde davor.
        if call.getBool("ganztags") == true {
            e.isAllDay = true
            e.endDate = Date(timeIntervalSince1970: bis / 1000 - 1)
        }
        e.notes = call.getString("notiz") ?? "Eingetragen von daevo."
        if let ort = call.getString("ort"), !ort.isEmpty { e.location = ort }
        e.url = KalenderPlugin.markierung
        do {
            try speicher.save(e, span: .thisEvent, commit: true)
            call.resolve(["eid": e.eventIdentifier ?? "", "kalender": kalender.title, "art": art(kalender.source)])
        } catch {
            call.reject("Speichern ging nicht: \(error.localizedDescription)")
        }
    }

    @objc func verschieben(_ call: CAPPluginCall) {
        guard darfLesen() else { call.reject("Kein Zugriff auf den Kalender."); return }
        guard let eid = call.getString("eid"), let alt = call.getDouble("alt"),
              let von = call.getDouble("von"), let bis = call.getDouble("bis"), bis > von else {
            call.reject("Termin, Beginn und Ende fehlen."); return
        }
        guard let e = vorkommen(eid, beginn: alt) else { call.reject("Den Termin gibt es nicht mehr."); return }
        if e.url?.scheme != "daevo" && call.getBool("bestaetigt") != true {
            call.reject("Fremder Termin, nur mit Bestätigung."); return
        }
        guard e.calendar?.allowsContentModifications == true else { call.reject("Dieser Kalender ist nur lesbar."); return }
        e.startDate = Date(timeIntervalSince1970: von / 1000)
        e.endDate = Date(timeIntervalSince1970: bis / 1000)
        do {
            try speicher.save(e, span: .thisEvent, commit: true)
            call.resolve(["eid": e.eventIdentifier ?? eid])
        } catch {
            call.reject("Verschieben ging nicht: \(error.localizedDescription)")
        }
    }

    /// Titel, Ort und Zeit eines Termins ändern, aus der Kalenderansicht der
    /// App. Dort hat der Nutzer den Termin selbst angetippt und geändert, das
    /// ist das Ja: `bestaetigt` gilt wie beim Verschieben. Nur dieses eine
    /// Vorkommen, auch bei einer Serie.
    @objc func aendern(_ call: CAPPluginCall) {
        guard darfLesen() else { call.reject("Kein Zugriff auf den Kalender."); return }
        guard let eid = call.getString("eid"), let alt = call.getDouble("alt") else {
            call.reject("Der Termin fehlt."); return
        }
        guard let e = vorkommen(eid, beginn: alt) else { call.reject("Den Termin gibt es nicht mehr."); return }
        if e.url?.scheme != "daevo" && call.getBool("bestaetigt") != true {
            call.reject("Fremder Termin, nur mit Bestätigung."); return
        }
        guard e.calendar?.allowsContentModifications == true else { call.reject("Dieser Kalender ist nur lesbar."); return }
        if let titel = call.getString("titel"), !titel.isEmpty { e.title = titel }
        if call.hasOption("ort") { e.location = call.getString("ort") ?? "" }
        if let von = call.getDouble("von"), let bis = call.getDouble("bis"), bis > von {
            e.startDate = Date(timeIntervalSince1970: von / 1000)
            e.endDate = Date(timeIntervalSince1970: bis / 1000)
        }
        do {
            try speicher.save(e, span: .thisEvent, commit: true)
            call.resolve(["eid": e.eventIdentifier ?? eid])
        } catch {
            call.reject("Ändern ging nicht: \(error.localizedDescription)")
        }
    }

    /// Öffnet eine andere App über ihre Adresse, etwa Todoist. Ist sie nicht
    /// installiert, geht es mit der Ersatzadresse im Browser weiter.
    @objc func appOeffnen(_ call: CAPPluginCall) {
        guard let text = call.getString("adresse"), let url = URL(string: text) else {
            call.reject("Adresse fehlt."); return
        }
        let ersatz = call.getString("ersatz").flatMap { URL(string: $0) }
        DispatchQueue.main.async {
            UIApplication.shared.open(url, options: [:]) { ok in
                if !ok, let e = ersatz { UIApplication.shared.open(e, options: [:], completionHandler: nil) }
                call.resolve(["ok": ok])
            }
        }
    }

    @objc func loeschen(_ call: CAPPluginCall) {
        guard darfLesen() else { call.reject("Kein Zugriff auf den Kalender."); return }
        guard let eid = call.getString("eid"), let alt = call.getDouble("alt"),
              let e = vorkommen(eid, beginn: alt) else { call.reject("Den Termin gibt es nicht mehr."); return }
        // Von sich aus löscht daevo nur eigene Termine. Einen fremden löscht es
        // nur, wenn der Nutzer ihn in der Kalenderansicht selbst entfernt und
        // die App `bestaetigt` schickt.
        guard e.url?.scheme == "daevo" || call.getBool("bestaetigt") == true else {
            call.reject("daevo löscht nur Termine, die es selbst angelegt hat."); return
        }
        guard e.calendar?.allowsContentModifications == true else { call.reject("Dieser Kalender ist nur lesbar."); return }
        do {
            try speicher.remove(e, span: .thisEvent, commit: true)
            call.resolve(["ok": true])
        } catch {
            call.reject("Löschen ging nicht: \(error.localizedDescription)")
        }
    }
}

/// Schaut im Hintergrund in den Kalender, auch wenn die App zu ist.
///
/// iOS lässt keine App dauerhaft laufen. Über BGAppRefreshTask weckt iOS
/// daevo selbst, wann und wie oft entscheidet das System nach der Nutzung,
/// meist einige Male am Tag, mit rund 30 Sekunden Zeit. Wird die App im
/// Umschalter weggewischt, weckt iOS sie nicht mehr, bis sie wieder geöffnet
/// wird. Eine Zusage über die Uhrzeit gibt es deshalb nicht.
///
/// Gesucht wird ein Training, das daevo eingetragen hat und das sich mit
/// einem anderen Termin überschneidet, in den nächsten drei Tagen. Dann
/// kommt eine Mitteilung mit "Umplanen" und "Lassen". Umplanen öffnet die
/// App, und dort rechnet `kalender-schreiben.js` den Platz. Der Platz wird
/// nicht hier gerechnet: eine zweite Fassung der Regeln in Swift läuft nach
/// drei Monaten anders als die im Kern, und dann legt der Hintergrund das
/// Training auf eine Zeit, die die App selbst nie wählen würde.
///
/// Fremde Termine fasst dieser Teil nie an, er liest nur.
final class KalenderWache {
    static let shared = KalenderWache()
    static let kennung = "de.daevo.app.kalenderwache"
    private static let gemeldetSchluessel = "daevo.kalender.gemeldet"
    static let hauptSchluessel = "daevo.wache.haupt"
    static let alleSchluessel = "daevo.wache.alle"
    /// Ob Termintitel in Mitteilungen stehen dürfen. Ab Werk nicht: der Sperrbildschirm ist für andere sichtbar.
    static let titelSchluessel = "daevo.wache.titel"
    /// Wiederkehrende Termine, bei denen der Nutzer "Passt so" gesagt hat.
    static let passtSchluessel = "daevo.kalender.passt"
    private let speicher = EKEventStore()

    /// Im AppDelegate vor dem Ende von didFinishLaunching, sonst lehnt iOS ab.
    func registrieren() {
        BGTaskScheduler.shared.register(forTaskWithIdentifier: Self.kennung, using: nil) { aufgabe in
            guard let aufgabe = aufgabe as? BGAppRefreshTask else { return }
            self.ausfuehren(aufgabe)
        }
    }

    /// Bittet iOS um den nächsten Lauf, frühestens in zwei Stunden.
    func planen() {
        let anfrage = BGAppRefreshTaskRequest(identifier: Self.kennung)
        anfrage.earliestBeginDate = Date(timeIntervalSinceNow: 2 * 3600)
        try? BGTaskScheduler.shared.submit(anfrage)
    }

    private func ausfuehren(_ aufgabe: BGAppRefreshTask) {
        planen()
        aufgabe.expirationHandler = { aufgabe.setTaskCompleted(success: false) }
        pruefen { aufgabe.setTaskCompleted(success: true) }
    }

    private func darfLesen() -> Bool {
        let stand = EKEventStore.authorizationStatus(for: .event)
        if #available(iOS 17.0, *) { return stand == .fullAccess }
        return stand == .authorized
    }

    /// Auch beim Wechsel in den Hintergrund aufgerufen: wer gerade einen
    /// Termin eingetragen hat und die App verlässt, erfährt es sofort.
    func pruefen(fertig: @escaping () -> Void = {}) {
        guard darfLesen() else { fertig(); return }
        speicher.refreshSourcesIfNecessary()
        let jetzt = Date()
        let praedikat = speicher.predicateForEvents(withStart: jetzt, end: jetzt.addingTimeInterval(3 * 86_400), calendars: nil)
        let defaults = UserDefaults.standard
        let haupt = defaults.string(forKey: Self.hauptSchluessel) ?? ""
        let alleKalender = defaults.bool(forKey: Self.alleSchluessel)
        let termine = speicher.events(matching: praedikat).filter { e in
            guard !e.isAllDay, e.availability != .free, zaehltAlsTermin(e) else { return false }
            // Nur der Kalender, den die App liest. Eigene Einträge von daevo immer.
            if alleKalender || haupt.isEmpty || e.url?.scheme == "daevo" { return true }
            return "\(e.calendar?.source?.title ?? "")|\(e.calendar?.title ?? "")" == haupt
        }
        // "Training verschieben" gibt es nur für Trainings von daevo. Andere
        // Überschneidungen bekommen weiter unten die Frage Passt so oder
        // Anpassen.
        let eigene = termine.filter { $0.url?.scheme == "daevo" && ($0.title ?? "").localizedCaseInsensitiveContains("training") }
        let andere = termine.filter { $0.url?.scheme != "daevo" }

        var gemeldet = defaults.dictionary(forKey: Self.gemeldetSchluessel) as? [String: Double] ?? [:]
        // Alte Meldungen vergessen, sonst wächst die Liste unbegrenzt.
        gemeldet = gemeldet.filter { $0.value > jetzt.timeIntervalSince1970 - 7 * 86_400 }

        var meldungen = 0
        // Nachts kommt keine Meldung. Der Schlaf hat Vorrang, und die Wache
        // kennt die Aufstehzeit nicht. Nichts wird dabei als gemeldet
        // vermerkt: der nächste Lauf am Tag holt es nach.
        let stunde = Calendar.current.component(.hour, from: jetzt)
        let darfMelden = stunde >= 7 && stunde < 22
        for e in eigene {
            // Was schon läuft, verschiebt niemand mehr.
            guard darfMelden, meldungen < 2, e.startDate > jetzt,
                  let stoerer = andere.first(where: { $0.startDate < e.endDate && $0.endDate > e.startDate }),
                  let eid = e.eventIdentifier else { continue }
            // Je Training, Beginn und Störer genau einmal. Wer "Lassen" sagt,
            // will dieselbe Meldung nicht alle zwei Stunden wieder sehen.
            let schluessel = "\(eid)|\(Int(e.startDate.timeIntervalSince1970))|\(stoerer.calendarItemIdentifier)"
            if gemeldet[schluessel] != nil { continue }
            gemeldet[schluessel] = jetzt.timeIntervalSince1970
            melden(training: e, stoerer: stoerer, eid: eid)
            meldungen += 1
        }
        // Zwei gewöhnliche Termine, die sich überschneiden. Das kann Absicht
        // sein (zwei Kalender, ein Termin zur Info), deshalb fragt daevo und
        // ändert nichts von selbst. Ein Training von daevo ist oben schon dran.
        let gewoehnlich = termine.filter { $0.url?.scheme != "daevo" }.sorted { $0.startDate < $1.startDate }
        let passt = defaults.dictionary(forKey: Self.passtSchluessel) as? [String: Double] ?? [:]
        outer: for (i, a) in gewoehnlich.enumerated() {
            for b in gewoehnlich[(i + 1)...] {
                if b.startDate >= a.endDate { break }
                guard darfMelden, meldungen < 2 else { break outer }
                guard let ida = a.eventIdentifier, let idb = b.eventIdentifier else { continue }
                // Derselbe Termin in zwei Kalendern (gleicher Titel, gleiche Zeit)
                // ist ein Duplikat und keine Überschneidung.
                if a.title == b.title && a.startDate == b.startDate && a.endDate == b.endDate { continue }
                // Haben beide schon begonnen, kommt die Frage zu spät.
                if b.startDate <= jetzt { continue }
                // Bei Serien gilt "Passt so" für die ganze Serie und nicht nur
                // für dieses eine Vorkommen, sonst fragt daevo jede Woche neu.
                var serie = ""
                if a.hasRecurrenceRules && b.hasRecurrenceRules {
                    let k = Calendar.current
                    serie = "\(a.title ?? "")|\(b.title ?? "")|\(k.component(.weekday, from: a.startDate))|\(k.component(.hour, from: a.startDate)):\(k.component(.minute, from: a.startDate))|\(k.component(.hour, from: b.startDate)):\(k.component(.minute, from: b.startDate))"
                    if passt[serie] != nil { continue }
                }
                let schluessel = "termine|\(ida)|\(idb)|\(Int(a.startDate.timeIntervalSince1970))"
                if gemeldet[schluessel] != nil { continue }
                gemeldet[schluessel] = jetzt.timeIntervalSince1970
                meldenTermine(a, b, ida: ida, idb: idb, schluessel: schluessel, serie: serie)
                meldungen += 1
            }
        }
        defaults.set(gemeldet, forKey: Self.gemeldetSchluessel)
        fertig()
    }

    /// Zählt der Eintrag als Termin, der sich überschneiden kann? Abgesagte und
    /// abgelehnte Einladungen belegen keine Zeit, und Geburtstage, Feiertage
    /// und Urlaub sind Einträge über den ganzen Tag, die als Termin getarnt
    /// sind. Dieselbe Regel wie `istGanztagsartig` im Kern.
    private func zaehltAlsTermin(_ e: EKEvent) -> Bool {
        if e.status == .canceled { return false }
        if e.calendar?.type == .birthday { return false }
        if e.attendees?.contains(where: { $0.isCurrentUser && $0.participantStatus == .declined }) == true { return false }
        let titel = (e.title ?? "").lowercased()
        if titel.contains("schlafenszeit") { return false }
        if titel.range(of: "\\bsleep\\b", options: .regularExpression) != nil { return false }
        let dauer = e.endDate.timeIntervalSince(e.startDate)
        let k = Calendar.current
        let mitternacht = k.component(.hour, from: e.startDate) == 0 && k.component(.minute, from: e.startDate) == 0
        // Gedenktage nur um 00:00 und als ganzes Wort, wie `gedenkArt` im Kern:
        // "Geburtstagsfeier bei Max" um 19:00 ist ein Termin.
        if mitternacht, titel.range(of: "\\b(geburtstag|feiertag|jahrestag|namenstag)\\b", options: .regularExpression) != nil { return false }
        // Ein Block über zwölf Stunden (Messe, Schicht, Urlaub) belegt keine
        // einzelne Zeit, sonst überschneidet er fast jeden Termin.
        if dauer >= 12 * 3600 { return false }
        if mitternacht && dauer == 0 { return false }
        return true
    }

    private func meldenTermine(_ a: EKEvent, _ b: EKEvent, ida: String, idb: String, schluessel: String, serie: String) {
        let tag = DateFormatter()
        tag.locale = Locale(identifier: "de_DE")
        tag.dateFormat = "EEE"
        let uhr = DateFormatter()
        uhr.locale = Locale(identifier: "de_DE")
        uhr.dateFormat = "HH:mm"
        let mitTitel = UserDefaults.standard.bool(forKey: Self.titelSchluessel)
        let na = mitTitel ? (a.title ?? "Termin") : "Termin"
        let nb = mitTitel ? (b.title ?? "Termin") : "Termin"
        let inhalt = UNMutableNotificationContent()
        inhalt.title = mitTitel ? "\u{201E}\(na)\u{201C} und \u{201E}\(nb)\u{201C} überschneiden sich" : "Zwei Termine überschneiden sich (\(tag.string(from: a.startDate)) \(uhr.string(from: a.startDate)))"
        inhalt.body = "\(tag.string(from: a.startDate)): \(uhr.string(from: a.startDate)) bis \(uhr.string(from: a.endDate)) und \(uhr.string(from: b.startDate)) bis \(uhr.string(from: b.endDate)). Ist das bewusst so gewollt? Oder soll ich das anpassen?"
        inhalt.sound = .default
        inhalt.categoryIdentifier = "termine"
        inhalt.userInfo = [
            "art": "termine", "eid": ida, "idb": idb, "serie": serie,
            "ta": na, "tb": nb,
            "von": a.startDate.timeIntervalSince1970 * 1000, "bis": a.endDate.timeIntervalSince1970 * 1000,
            "vonB": b.startDate.timeIntervalSince1970 * 1000, "bisB": b.endDate.timeIntervalSince1970 * 1000,
        ]
        // Die Kennung kommt aus dem Merkschlüssel und nicht aus dem
        // Prozess: zwei Überschneidungen im selben Lauf ersetzten sich sonst
        // gegenseitig, und die erste ging verloren.
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "daevo.\(schluessel)", content: inhalt, trigger: nil))
    }

    private func melden(training: EKEvent, stoerer: EKEvent, eid: String) {
        let zeit = DateFormatter()
        zeit.locale = Locale(identifier: "de_DE")
        zeit.dateFormat = "EEE HH:mm"
        let inhalt = UNMutableNotificationContent()
        let uhr = DateFormatter()
        uhr.locale = Locale(identifier: "de_DE")
        uhr.dateFormat = "HH:mm"
        let name = training.title ?? "Training"
        let anderer = UserDefaults.standard.bool(forKey: Self.titelSchluessel) ? (stoerer.title ?? "ein Termin") : "ein Termin"
        let mitTitel = UserDefaults.standard.bool(forKey: Self.titelSchluessel)
        let wen = mitTitel ? "\u{201E}\(anderer)\u{201C}" : "einem Termin"
        inhalt.title = "\(name) überschneidet sich mit \(wen)"
        inhalt.body = "\(zeit.string(from: training.startDate)) bis \(uhr.string(from: training.endDate)) trifft \(wen) von \(uhr.string(from: stoerer.startDate)) bis \(uhr.string(from: stoerer.endDate)). Soll ich das Training auf den nächsten freien Platz legen?"
        inhalt.sound = .default
        inhalt.categoryIdentifier = "kalender"
        // Welcher Kalender: Google, wenn das Training dort liegt. Danach öffnet
        // "Kalender öffnen" die passende App.
        let quelle = (training.calendar?.source?.title ?? "").lowercased()
        let google = quelle.contains("google") || quelle.contains("gmail")
        inhalt.userInfo = ["art": "kalender", "eid": eid, "von": training.startDate.timeIntervalSince1970 * 1000, "google": google]
        let anfrage = UNNotificationRequest(identifier: "daevo.kalender.\(eid.unicodeScalars.map { String($0.value, radix: 16) }.joined().suffix(40))", content: inhalt, trigger: nil)
        UNUserNotificationCenter.current().add(anfrage)
    }
}
