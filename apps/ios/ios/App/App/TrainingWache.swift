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
/// Was in daevo schon geführt oder eingetragen ist, meldet sie auch nicht,
/// `AppStand`. Im Betrieb lief ein Krafttraining in daevo und auf der Uhr, beide
/// wurden gespeichert, und danach kam die Frage nach den Gewichten.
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
            let stand = AppStand()
            let jetzt = Date()
            for w in (proben as? [HKWorkout]) ?? [] {
                let id = w.uuid.uuidString
                // Unter 15 Minuten ist es ein Spaziergang und kein Training, auf das
                // "Mega stark" passt. Eingetragen wird es beim Öffnen trotzdem.
                if gemeldet.contains(id) || w.duration < 900 { continue }
                if w.sourceRevision.source.bundleIdentifier.hasPrefix(eigene) { gemeldet.append(id); continue }
                gemeldet.append(id)
                self.fragenZuruecknehmen()
                if stand.kennt(w.startDate, w.endDate, jetzt: jetzt) { continue }
                let kraft = w.workoutActivityType == .traditionalStrengthTraining || w.workoutActivityType == .functionalStrengthTraining
                // Die Sätze stehen schon da oder werden gerade eingetippt, etwa
                // als Nachtrag gleich nach dem Training: keine Meldung.
                if kraft && stand.saetzeDa(jetzt) { continue }
                let minuten = Int((w.duration / 60).rounded())
                let inhalt = UNMutableNotificationContent()
                inhalt.title = "Mega stark"
                // Der Name aus Apple Fitness, etwa Tennis, und nicht die grobe Art:
                // im Betrieb kam "Mannschaftstraining" für ein Tennistraining.
                // Eintragen kann daevo erst, wenn die App offen ist: die Daten
                // liegen in der Web Ansicht. Die Mitteilung verspricht es nicht,
                // sie fragt nach dem, was nur der Nutzer weiss.
                let name = GesundheitPlugin.name(w.workoutActivityType)
                inhalt.body = kraft
                    ? "\(minuten) Minuten \(name). Willst du deine Übungen und Gewichte eintragen?"
                    : "\(minuten) Minuten \(name). Tipp hier, dann siehst du es in daevo."
                inhalt.sound = .default
                inhalt.userInfo = ["art": "training"]
                let anfrage = UNNotificationRequest(identifier: "daevo.training.\(id)", content: inhalt, trigger: nil)
                UNUserNotificationCenter.current().add(anfrage)
            }
            defaults.set(Array(gemeldet.suffix(50)), forKey: self.gemeldetSchluessel)
            self.doppelteEntfernen(fertig)
        }
        store.execute(abfrage)
    }

    /// Wer heute trainiert hat, bekommt weder die Frage nach der Trainingslücke
    /// noch den Anstoß zum Ziel noch die Nachfrage, ob heute Training dran ist.
    /// Die geplanten von heute werden zurückgenommen, die App plant beim Öffnen
    /// ohnehin neu.
    private func fragenZuruecknehmen() {
        let center = UNUserNotificationCenter.current()
        center.getPendingNotificationRequests { offen in
            let ids = offen.filter { r in
                guard let art = r.content.userInfo["art"] as? String, ["luecke", "ziel", "nachfrage"].contains(art),
                      let wann = (r.trigger as? UNCalendarNotificationTrigger)?.nextTriggerDate() else { return false }
                return Calendar.current.isDateInToday(wann)
            }.map(\.identifier)
            if !ids.isEmpty { center.removePendingNotificationRequests(withIdentifiers: ids) }
        }
    }

    /// Arten, unter denen jemand ein Krafttraining auf der Uhr startet. Ein
    /// Spaziergang, der nebenher läuft, ersetzt keins.
    private static let kraftArten: Set<HKWorkoutActivityType> = [
        .traditionalStrengthTraining, .functionalStrengthTraining, .coreTraining,
        .crossTraining, .highIntensityIntervalTraining, .other,
    ]

    /// Zeigt die Aufzeichnung `w` dasselbe Krafttraining wie das von `von` bis
    /// `bis` in daevo? Nur, wenn sie von woanders kommt und mindestens die
    /// Hälfte davon abdeckt. Zehn Minuten von der Uhr ersetzen keine Stunde.
    static func ersetzt(_ w: HKWorkout, von: Date, bis: Date) -> Bool {
        guard w.sourceRevision.source.bundleIdentifier != HKSource.default().bundleIdentifier,
              kraftArten.contains(w.workoutActivityType) else { return false }
        return Zeitraum.anteil(von, bis, w.startDate, w.endDate) >= 0.5
    }

    /// Nimmt ein Krafttraining, das daevo nach Apple Health geschrieben hat,
    /// wieder heraus, sobald dort dasselbe von der Uhr liegt. Sonst stand es in
    /// Apple Fitness zweimal. Die Uhr gewinnt, sie hat Puls und Kalorien. Die
    /// Sätze stehen in daevo und bleiben.
    ///
    /// Gelöscht wird nur, was daevo selbst geschrieben hat, erkennbar an der
    /// Quelle und an "daevoTitel". Fremde Einträge zu löschen erlaubt iOS nicht.
    func doppelteEntfernen(_ fertig: @escaping () -> Void = {}) {
        guard HKHealthStore.isHealthDataAvailable(),
              store.authorizationStatus(for: HKObjectType.workoutType()) == .sharingAuthorized else { fertig(); return }
        let jetzt = Date()
        // Zwei Wochen zurück, damit auch die schon doppelten verschwinden.
        let filter = HKQuery.predicateForSamples(withStart: jetzt.addingTimeInterval(-14 * 86_400), end: jetzt)
        let abfrage = HKSampleQuery(sampleType: HKObjectType.workoutType(), predicate: filter, limit: HKObjectQueryNoLimit, sortDescriptors: nil) { [weak self] _, proben, _ in
            guard let self, let alle = proben as? [HKWorkout] else { fertig(); return }
            let eigene = HKSource.default().bundleIdentifier
            let doppelt = alle.filter { e in
                e.sourceRevision.source.bundleIdentifier == eigene && e.metadata?["daevoTitel"] != nil
                    && alle.contains { TrainingWache.ersetzt($0, von: e.startDate, bis: e.endDate) }
            }
            guard !doppelt.isEmpty else { fertig(); return }
            self.store.delete(doppelt) { _, _ in fertig() }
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

/// Wie viel vom ersten Zeitraum im zweiten liegt, von 0 bis 1.
enum Zeitraum {
    static func anteil(_ von: Date, _ bis: Date, _ von2: Date, _ bis2: Date) -> Double {
        let laenge = bis.timeIntervalSince(von)
        guard laenge > 0 else { return 0 }
        return max(0, min(bis, bis2).timeIntervalSince(max(von, von2))) / laenge
    }
}
