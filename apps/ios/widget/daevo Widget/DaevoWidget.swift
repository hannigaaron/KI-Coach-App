import AppIntents
import SwiftUI
import WidgetKit

/// Das iPhone Widget: offene Kalorien als Ring, Eiweiss und Wasser darunter,
/// auf dem Sperrbildschirm der Ring allein.
///
/// Widget und App sind zwei Programme. Sie teilen nur, was in der App Group
/// liegt: der Stand des Tages als JSON. Die App schreibt ihn über
/// `UhrPlugin.widgetStand`, sobald sich im Tag etwas ändert, das Widget liest
/// ihn. Rechnen tut keines von beiden. Ein Stand gilt nur für seinen Tag, ab
/// Mitternacht steht ein Strich da: eine falsche Zahl auf dem Sperrbildschirm
/// ist schlimmer als keine.
///
/// Ungeprüft: nicht kompiliert und nicht auf einem Gerät gelaufen. Ziel
/// anlegen nach docs/IOS.md, Abschnitt Widget.
enum WidgetStand {
    static let gruppe = "group.de.daevo.app"
    static let schluessel = "daevo.widget.stand"
    static let art = "DaevoHeute"

    struct Gespeichert: Codable {
        var tag: String
        var kcal: Int
        var kcalZiel: Int
        var protein: Int
        var proteinZiel: Int
        var wasserMl: Int
        var wasserZiel: Int
        var schlaf: Int?
    }

    static func lesen() -> Gespeichert? {
        guard let daten = UserDefaults(suiteName: gruppe)?.data(forKey: schluessel) else { return nil }
        return try? JSONDecoder().decode(Gespeichert.self, from: daten)
    }
}


/// Der Wasser Knopf im Widget. Ein Tipp läuft ohne die App zu öffnen: der Intent
/// legt die Menge in der App Group ab und zählt sie im Stand des Widgets sofort
/// mit. Die App trägt sie beim nächsten Öffnen in den Tag ein, `widgetAbholen`
/// im UhrPlugin. Eine Menge wird nie doppelt gezählt, weil die App den Eingang
/// beim Abholen leert.
struct WasserIntent: AppIntent {
    static var title: LocalizedStringResource = "250 ml Wasser"
    static var openAppWhenRun = false

    func perform() async throws -> some IntentResult {
        guard let speicher = UserDefaults(suiteName: WidgetStand.gruppe) else { return .result() }
        let heute = tagText(Date())
        var offen = 0
        if let d = speicher.data(forKey: "daevo.widget.wasserOffen"),
           let alt = try? JSONDecoder().decode([String: Int].self, from: d), let ml = alt[heute] { offen = ml }
        let neu = [heute: offen + 250]
        speicher.set(try? JSONEncoder().encode(neu), forKey: "daevo.widget.wasserOffen")
        if var stand = WidgetStand.lesen(), stand.tag == heute {
            stand.wasserMl += 250
            speicher.set(try? JSONEncoder().encode(stand), forKey: WidgetStand.schluessel)
        }
        WidgetCenter.shared.reloadTimelines(ofKind: WidgetStand.art)
        return .result()
    }
}

private func tagText(_ datum: Date) -> String {
    let f = DateFormatter()
    f.calendar = Calendar(identifier: .gregorian)
    f.locale = Locale(identifier: "en_US_POSIX")
    f.dateFormat = "yyyy-MM-dd"
    return f.string(from: datum)
}

struct WidgetEintrag: TimelineEntry {
    let date: Date
    let stand: WidgetStand.Gespeichert?

    var offen: Int? { stand.map { max(0, $0.kcalZiel - $0.kcal) } }
    var anteil: Double {
        guard let s = stand, s.kcalZiel > 0 else { return 0 }
        return min(1, Double(s.kcal) / Double(s.kcalZiel))
    }
}

struct WidgetLieferant: TimelineProvider {
    func placeholder(in context: Context) -> WidgetEintrag {
        WidgetEintrag(date: Date(), stand: .init(tag: tagText(Date()), kcal: 1460, kcalZiel: 2900, protein: 96, proteinZiel: 170, wasserMl: 1500, wasserZiel: 3000, schlaf: 82))
    }

    func getSnapshot(in context: Context, completion: @escaping (WidgetEintrag) -> Void) {
        completion(context.isPreview ? placeholder(in: context) : eintrag(Date()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<WidgetEintrag>) -> Void) {
        let jetzt = Date()
        let mitternacht = Calendar.current.startOfDay(for: jetzt).addingTimeInterval(86_400)
        completion(Timeline(entries: [eintrag(jetzt), WidgetEintrag(date: mitternacht, stand: nil)], policy: .after(mitternacht)))
    }

    private func eintrag(_ datum: Date) -> WidgetEintrag {
        let s = WidgetStand.lesen()
        return WidgetEintrag(date: datum, stand: s?.tag == tagText(datum) ? s : nil)
    }
}

private let blau = Color(red: 0.588, green: 0.847, blue: 0.941)

struct Ring: View {
    let anteil: Double
    let breite: CGFloat
    var body: some View {
        ZStack {
            Circle().stroke(blau.opacity(0.18), lineWidth: breite)
            Circle().trim(from: 0, to: max(0.001, anteil))
                .stroke(blau, style: StrokeStyle(lineWidth: breite, lineCap: .round))
                .rotationEffect(.degrees(-90))
        }
    }
}

struct WidgetAnsicht: View {
    @Environment(\.widgetFamily) var familie
    let eintrag: WidgetEintrag

    var zahl: String { eintrag.offen.map { "\($0)" } ?? "–" }

    var body: some View {
        switch familie {
        case .accessoryCircular:
            ZStack {
                Ring(anteil: eintrag.anteil, breite: 5)
                VStack(spacing: 0) {
                    Text(zahl).font(.system(size: 17, weight: .semibold)).minimumScaleFactor(0.6)
                    Text("kcal").font(.system(size: 8))
                }
            }
            .padding(3)
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 2) {
                Text("daevo").font(.caption2).opacity(0.7)
                Text("\(zahl) kcal offen").font(.headline)
                if let s = eintrag.stand { Text("Eiweiss \(s.protein) von \(s.proteinZiel) g").font(.caption) }
            }
        default:
            HStack(spacing: 16) {
                ZStack {
                    Ring(anteil: eintrag.anteil, breite: 9)
                    VStack(spacing: 0) {
                        Text(zahl).font(.system(size: 26, weight: .semibold)).minimumScaleFactor(0.6)
                        Text("kcal offen").font(.system(size: 10)).opacity(0.7)
                    }
                }
                .frame(width: 96, height: 96)
                if let s = eintrag.stand {
                    VStack(alignment: .leading, spacing: 8) {
                        zeile("Eiweiss", "\(s.protein) / \(s.proteinZiel) g")
                        zeile("Wasser", String(format: "%.1f / %.1f l", Double(s.wasserMl) / 1000, Double(s.wasserZiel) / 1000))
                        if let schlaf = s.schlaf { zeile("Schlaf", "Index \(schlaf)") }
                    }
                } else {
                    Text("Öffne daevo, um den Tag zu laden.").font(.caption).opacity(0.7)
                }
                if familie == .systemMedium { knoepfe }
            }
        }
    }

    /// Vier Wege ohne Menü, dazu Wasser. Fragen und Essen öffnen daevo direkt
    /// im Diktat, denn in einem Widget gibt es kein Textfeld. Essen eintragen
    /// öffnet das Blatt "Essen erfassen".
    private var knoepfe: some View {
        VStack(spacing: 4) {
            Link(destination: URL(string: "daevo://frage")!) { knopf("Coach fragen", "bubble.left.fill") }
            Link(destination: URL(string: "daevo://essen")!) { knopf("Essen eintragen", "fork.knife") }
            Link(destination: URL(string: "daevo://gedanken")!) { knopf("Gedanken sortieren", "tray.full.fill") }
            Link(destination: URL(string: "daevo://plan")!) { knopf("Tagesplan sehen", "calendar") }
            Button(intent: WasserIntent()) { knopf("+ 250 ml", "drop.fill") }.buttonStyle(.plain)
        }
        .frame(width: 140)
    }

    private func knopf(_ text: String, _ symbol: String) -> some View {
        HStack(spacing: 6) {
            Image(systemName: symbol).font(.system(size: 11))
            Text(text).font(.system(size: 12, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.8)
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 10).padding(.vertical, 5)
        .background(blau.opacity(0.16), in: Capsule())
        .foregroundStyle(blau)
    }

    private func zeile(_ name: String, _ wert: String) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(name).font(.system(size: 10)).opacity(0.6)
            Text(wert).font(.system(size: 14, weight: .semibold))
        }
    }
}

struct DaevoHeuteWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: WidgetStand.art, provider: WidgetLieferant()) { eintrag in
            WidgetAnsicht(eintrag: eintrag)
                .containerBackground(Color(red: 0.055, green: 0.067, blue: 0.086), for: .widget)
                .foregroundStyle(.white)
                .widgetURL(URL(string: "daevo://essen"))
        }
        .configurationDisplayName("Heute")
        .description("Offene Kalorien, Eiweiss und Wasser. Ein Tipp öffnet daevo im Diktat, Wasser trägst du direkt ein.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular])
    }
}

@main
struct DaevoWidgetBundle: WidgetBundle {
    var body: some Widget { DaevoHeuteWidget() }
}
