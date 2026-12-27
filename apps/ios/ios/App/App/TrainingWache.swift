import Foundation
import HealthKit
import UserNotifications

/// Meldet ein Training von der Apple Watch, auch wenn daevo zu ist.
///
/// iOS weckt die App über einen `HKObserverQuery` mit Hintergrundlieferung,
/// sobald ein neues Training in Apple Health steht. Dann kommt eine
/// Mitteilung, und beim nächsten Öffnen trägt die App das Training ein,
/// schreibt es in den Kalender und fragt nach einem noch geplanten Training,
/// siehe `training-erkannt.js`. Die Regeln stehen dort und nicht hier: eine
/// zweite Fassung in Swift liefe nach drei Monaten anders.
///
/// Trainings, die die daevo Uhr App selbst aufzeichnet, meldet sie nicht:
/// die kommen schon über die Uhr in den Tag.
///
/// Braucht das Recht `com.apple.developer.healthkit.background-delivery` in
/// App.entitlements. Ungeprüft: hier ist nichts kompiliert.
final class TrainingWache {
    static let shared = TrainingWache()
    private let store = HKHealthStore()
    private let gemeldetSchluessel = "daevo.training.gemeldet"
    private var laeuft = false

    func starten() {
        guard HKHealthStore.isHealthDataAvailable(), !laeuft else { return }
        laeuft = true
        let typ = HKObjectType.workoutType()
        let abfrage = HKObserverQuery(sampleType: typ, predicate: nil) { [weak self] _, fertig, fehler in
            guard let self else { fertig(); return }
            // Vor der Erlaubnis für Apple Health scheitert die Abfrage. Dann darf
            // `starten` noch einmal, sonst meldete sich die App erst nach einem Neustart.
            guard fehler == nil else {
                DispatchQueue.main.async { self.laeuft = false }
                fertig()
                return
            }
            self.pruefen(fertig)
        }
        store.execute(abfrage)
        store.enableBackgroundDelivery(for: typ, frequency: .immediate) { _, _ in }
    }

    private func pruefen(_ fertig: @escaping () -> Void) {
        // Nur die letzten drei Stunden. Ein Training von gestern, das beim
        // ersten Start auftaucht, ist keine Nachricht wert.
        let seit = Date().addingTimeInterval(-3 * 3600)
        let filter = HKQuery.predicateForSamples(withStart: seit, end: Date())
        let sortierung = [NSSortDescriptor(key: HKSampleSortIdentifierEndDate, ascending: false)]
        let abfrage = HKSampleQuery(sampleType: HKObjectType.workoutType(), predicate: filter, limit: 10, sortDescriptors: sortierung) { [weak self] _, proben, _ in
            guard let self else { fertig(); return }
            let defaults = UserDefaults.standard
            var gemeldet = defaults.stringArray(forKey: self.gemeldetSchluessel) ?? []
            let eigene = Bundle.main.bundleIdentifier ?? "de.daevo"
            for w in (proben as? [HKWorkout]) ?? [] {
                let id = w.uuid.uuidString
                // Unter 15 Minuten ist es ein Spaziergang und kein Training, auf das
                // "Mega stark" passt. Eingetragen wird es beim Öffnen trotzdem.
                if gemeldet.contains(id) || w.duration < 900 { continue }
                if w.sourceRevision.source.bundleIdentifier.hasPrefix(eigene) { gemeldet.append(id); continue }
                gemeldet.append(id)
                let minuten = Int((w.duration / 60).rounded())
                let inhalt = UNMutableNotificationContent()
                inhalt.title = "Mega stark"
                // Der Name aus Apple Fitness, etwa Tennis, und nicht die grobe Art:
                // im Betrieb kam "Mannschaftstraining" für ein Tennistraining.
                // Eintragen kann daevo erst, wenn die App offen ist: die Daten
                // liegen in der Web Ansicht. Die Mitteilung verspricht es nicht,
                // sie fragt nach dem, was nur der Nutzer weiss.
                let name = GesundheitPlugin.name(w.workoutActivityType)
                inhalt.body = w.workoutActivityType == .traditionalStrengthTraining || w.workoutActivityType == .functionalStrengthTraining
                    ? "\(minuten) Minuten \(name). Willst du deine Übungen und Gewichte eintragen?"
                    : "\(minuten) Minuten \(name). Tipp hier, dann siehst du es in daevo."
                inhalt.sound = .default
                inhalt.userInfo = ["art": "training"]
                let anfrage = UNNotificationRequest(identifier: "daevo.training.\(id)", content: inhalt, trigger: nil)
                UNUserNotificationCenter.current().add(anfrage)
                // Wer heute trainiert hat, bekommt um 18 Uhr nicht die Frage nach
                // der Trainingslücke. Die geplante Mitteilung von heute wird
                // zurückgenommen, die App plant beim Öffnen ohnehin neu.
                UNUserNotificationCenter.current().getPendingNotificationRequests { offen in
                    let heute = Calendar.current
                    let ids = offen.filter { r in
                        guard (r.content.userInfo["art"] as? String) == "luecke",
                              let wann = (r.trigger as? UNCalendarNotificationTrigger)?.nextTriggerDate() else { return false }
                        return heute.isDateInToday(wann)
                    }.map(\.identifier)
                    if !ids.isEmpty { UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: ids) }
                }
            }
            defaults.set(Array(gemeldet.suffix(50)), forKey: self.gemeldetSchluessel)
            fertig()
        }
        store.execute(abfrage)
    }

    static func name(_ art: String) -> String {
        switch art {
        case "strength": return "Krafttraining"
        case "team_sport": return "Mannschaftstraining"
        case "mobility": return "Mobility"
        default: return "Ausdauertraining"
        }
    }
}
