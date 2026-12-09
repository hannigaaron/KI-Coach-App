import Foundation
import HealthKit
import UserNotifications

/// Meldet am Morgen, dass die Nacht in Apple Health steht, auch wenn daevo zu ist.
///
/// iOS weckt die App über einen `HKObserverQuery` mit Hintergrundlieferung,
/// sobald neuer Schlaf in Apple Health liegt, etwa von der Apple Watch, Oura,
/// Garmin oder Whoop. Dann kommt höchstens eine Mitteilung je Tag, nicht vor
/// 4 Uhr und nicht nach 13 Uhr. Sie trägt keine Zahl: gerechnet wird beim
/// Öffnen in der Web Ansicht, `schlafwert.ts`, und eine zweite Fassung in
/// Swift liefe nach drei Monaten anders. Ein Tipp öffnet die Erholung, siehe
/// `MITTEILUNG_ZIEL` in `mitteilungen.js`.
///
/// Braucht `com.apple.developer.healthkit.background-delivery` in
/// App.entitlements, wie die `TrainingWache`. iOS entscheidet, wann es die App
/// weckt, sofort ist nicht zugesagt. Ungeprüft: hier ist nichts kompiliert.
final class SchlafWache {
    static let shared = SchlafWache()
    private let store = HKHealthStore()
    private let schluessel = "daevo.schlaf.gemeldet"
    private var laeuft = false

    func starten() {
        guard HKHealthStore.isHealthDataAvailable(), !laeuft,
              let typ = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) else { return }
        laeuft = true
        let abfrage = HKObserverQuery(sampleType: typ, predicate: nil) { [weak self] _, fertig, fehler in
            guard fehler == nil, let self else { fertig(); return }
            self.pruefen(typ, fertig)
        }
        store.execute(abfrage)
        store.enableBackgroundDelivery(for: typ, frequency: .immediate) { _, _ in }
    }

    private func tagText(_ datum: Date) -> String {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd"
        return f.string(from: datum)
    }

    private func pruefen(_ typ: HKCategoryType, _ fertig: @escaping () -> Void) {
        let jetzt = Date()
        let stunde = Calendar.current.component(.hour, from: jetzt)
        let heute = tagText(jetzt)
        let defaults = UserDefaults.standard
        guard (4..<13).contains(stunde), defaults.string(forKey: schluessel) != heute else { fertig(); return }
        // Nur Schlaf, der heute zu Ende ging. Ein Eintrag von gestern, der
        // nachträglich auftaucht, ist keine Nachricht wert.
        let heuteBeginn = Calendar.current.startOfDay(for: jetzt)
        let filter = HKQuery.predicateForSamples(withStart: heuteBeginn, end: jetzt)
        let abfrage = HKSampleQuery(sampleType: typ, predicate: filter, limit: 1, sortDescriptors: nil) { [weak self] _, proben, _ in
            guard let self, let proben, !proben.isEmpty else { fertig(); return }
            // Kommt gerade der Guten Morgen Check-in, wäre "Deine Nacht ist da"
            // die zweite Mitteilung zum Aufwachen innerhalb weniger Minuten.
            // Dann bleibt sie weg, die Nacht steht im Check-in und in der Erholung.
            self.morgenNah(jetzt) { nah in
                if nah { fertig(); return }
                defaults.set(heute, forKey: self.schluessel)
                self.melden(heute)
                fertig()
            }
        }
        store.execute(abfrage)
    }

    /// Ob eine Mitteilung der Art `morgen` in den letzten oder nächsten zwei Stunden liegt.
    private func morgenNah(_ jetzt: Date, _ antwort: @escaping (Bool) -> Void) {
        let zentrum = UNUserNotificationCenter.current()
        let fenster: TimeInterval = 2 * 3600
        zentrum.getDeliveredNotifications { geliefert in
            let schonDa = geliefert.contains { n in
                (n.request.content.userInfo["art"] as? String) == "morgen" && abs(n.date.timeIntervalSince(jetzt)) < fenster
            }
            if schonDa { antwort(true); return }
            zentrum.getPendingNotificationRequests { offen in
                let gleich = offen.contains { r in
                    guard (r.content.userInfo["art"] as? String) == "morgen",
                          let t = r.trigger as? UNCalendarNotificationTrigger,
                          let ziel = t.nextTriggerDate() else { return false }
                    return abs(ziel.timeIntervalSince(jetzt)) < fenster
                }
                antwort(gleich)
            }
        }
    }

    private func melden(_ heute: String) {
        let inhalt = UNMutableNotificationContent()
        inhalt.title = "Deine Nacht ist da"
        inhalt.body = "Dein Schlafindex für heute Nacht steht bereit. Tipp hier, dann siehst du ihn."
        inhalt.sound = .default
        inhalt.userInfo = ["art": "schlaf"]
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "daevo.schlaf.\(heute)", content: inhalt, trigger: nil))
    }
}
