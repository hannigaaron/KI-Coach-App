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
    private let analyseSchluessel = "daevo.schlaf.analyse"
    private var laeuft = false

    func starten() {
        guard HKHealthStore.isHealthDataAvailable(), !laeuft,
              let typ = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) else { return }
        laeuft = true
        let abfrage = HKObserverQuery(sampleType: typ, predicate: nil) { [weak self] _, fertig, fehler in
            guard let self else { fertig(); return }
            // Vor der Erlaubnis für Apple Health scheitert die Abfrage. Dann darf
            // `starten` noch einmal, sonst meldete sich die App erst nach einem Neustart.
            guard fehler == nil else {
                DispatchQueue.main.async { self.laeuft = false }
                fertig()
                return
            }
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
        // Wer daevo heute schon offen hatte, hat die Nacht gesehen.
        if AppStand().nachtDa(jetzt) { fertig(); return }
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
                // Zwei schlechte Nächte in Folge: statt "Deine Nacht ist da" die Mitteilung,
                // dass daevo den Schlaf angesehen hat. Eine Mitteilung am Morgen, nie zwei.
                self.zweiSchlechte(typ) { schlecht in
                    // Höchstens einmal in sieben Tagen. In einer schlechten Woche
                    // kam sonst jeden Morgen derselbe Satz.
                    let zuletzt = defaults.object(forKey: self.analyseSchluessel) as? Date ?? .distantPast
                    if schlecht && jetzt.timeIntervalSince(zuletzt) > 6.5 * 86_400 {
                        defaults.set(jetzt, forKey: self.analyseSchluessel)
                        self.analyseMelden(heute)
                    } else {
                        self.melden(heute)
                    }
                    fertig()
                }
            }
        }
        store.execute(abfrage)
    }

    /// Der Schlaf der letzten Tage in Minuten je Nacht, nach dem Tag des Aufwachens.
    /// Gleich gerechnet wie `GesundheitPlugin`: nur Proben, die Schlaf sind
    /// (`schlafWerte`, auch auf iOS 15), überlappende Zeiten verschiedener Quellen
    /// zu einer Zeit vereinigt, damit Watch und Oura dieselbe Nacht nicht doppelt
    /// zählen. Die Nacht gehört zu dem Tag, an dem ihr Ende plus zwölf Stunden
    /// liegt: ein Wachliegen um 23:50 trennt sie nicht in zwei Tage.
    private func naechte(_ typ: HKCategoryType, _ antwort: @escaping ([(tag: String, minuten: Double)]) -> Void) {
        let ende = Date()
        let tagesanfang = Calendar.current.startOfDay(for: ende)
        let anfang = Calendar.current.date(byAdding: .day, value: -15, to: tagesanfang) ?? ende
        let filter = HKQuery.predicateForSamples(withStart: anfang, end: ende)
        let abfrage = HKSampleQuery(sampleType: typ, predicate: filter, limit: HKObjectQueryNoLimit, sortDescriptors: nil) { [weak self] _, proben, _ in
            guard let self, let proben = proben as? [HKCategorySample] else { antwort([]); return }
            let werte = GesundheitPlugin.schlafWerte()
            let sortiert = proben.filter { werte.contains($0.value) }.sorted { $0.startDate < $1.startDate }
            var zusammen: [(Date, Date)] = []
            for p in sortiert {
                if let letzter = zusammen.last, p.startDate <= letzter.1 {
                    zusammen[zusammen.count - 1].1 = max(letzter.1, p.endDate)
                } else {
                    zusammen.append((p.startDate, p.endDate))
                }
            }
            var jeTag: [String: Double] = [:]
            for (von, bis) in zusammen {
                jeTag[self.tagText(bis.addingTimeInterval(12 * 3600)), default: 0] += bis.timeIntervalSince(von) / 60
            }
            antwort(jeTag.map { (tag: $0.key, minuten: $0.value) }.sorted { $0.tag < $1.tag })
        }
        store.execute(abfrage)
    }

    /// Waren die letzten zwei Nächte beide deutlich schlechter als die bis zu zehn davor?
    /// Dieselbe Regel wie `schlechteNacht` im Kern: 45 Minuten oder 10 Prozent darunter,
    /// mindestens sieben Nächte als Maßstab. Hier wird nur entschieden, OB die Mitteilung
    /// kommt. Die Ursache sucht die Web Ansicht beim Tipp: Essen und Training dieser Abende
    /// liegen nur dort. Zwei Fassungen derselben Schwelle können sich trennen, deshalb
    /// antwortet die App auf den Tipp auch dann, wenn sie anders rechnet.
    private func zweiSchlechte(_ typ: HKCategoryType, _ antwort: @escaping (Bool) -> Void) {
        naechte(typ) { liste in
            guard liste.count >= 9 else { antwort(false); return }
            let letzte = Array(liste.suffix(2))
            let davor = Array(liste.dropLast(2).suffix(10))
            guard davor.count >= 7, letzte.allSatisfy({ $0.minuten > 0 }) else { antwort(false); return }
            let schnitt = davor.reduce(0) { $0 + $1.minuten } / Double(davor.count)
            let schwelle = max(45, schnitt * 0.1)
            antwort(letzte.allSatisfy { schnitt - $0.minuten >= schwelle })
        }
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

    private func analyseMelden(_ heute: String) {
        let inhalt = UNMutableNotificationContent()
        inhalt.title = "Ich habe deinen Schlaf analysiert"
        inhalt.body = "Zwei Nächte in Folge schlechter als sonst. Tipp hier, dann sage ich dir, woran es liegen könnte und was du probieren kannst."
        inhalt.sound = .default
        inhalt.userInfo = ["art": "schlafanalyse"]
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "daevo.schlafanalyse.\(heute)", content: inhalt, trigger: nil))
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
