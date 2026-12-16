import AppIntents
import SwiftUI
import WidgetKit

/// Das iPhone Widget mit wählbarem Inhalt: bis zu drei Bausteine aus Kalorien,
/// Eiweiß, Wasser, Schlaf, Termine, To-dos und Training. Auf dem Sperrbildschirm
/// stehen sie kompakt, rund der erste, rechteckig bis zu drei Zeilen.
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
        // Was die Web App zusätzlich schreibt. Optional, damit ein älterer Stand
        // ohne diese Felder weiter gelesen wird.
        var termine: [Termin]?
        var todos: [String]?
        var training: TrainingHeute?
    }

    struct Termin: Codable {
        var uhrzeit: String
        var titel: String
    }

    struct TrainingHeute: Codable {
        var titel: String
        var uhrzeit: String?
        var erledigt: Bool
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

/// Was im Widget stehen kann. Jede Auswahl ist ein Baustein, der Nutzer
/// wählt beim Anlegen des Widgets bis zu drei.
enum Inhalt: String, AppEnum {
    case kalorien, protein, wasser, schlaf, termine, todos, training, nichts

    static var typeDisplayRepresentation: TypeDisplayRepresentation { "Inhalt" }
    static var caseDisplayRepresentations: [Inhalt: DisplayRepresentation] {
        [
            .kalorien: "Kalorien",
            .protein: "Eiweiß",
            .wasser: "Wasser",
            .schlaf: "Schlaf",
            .termine: "Termine",
            .todos: "To-dos",
            .training: "Training",
            .nichts: "Nichts",
        ]
    }
}

/// Die Auswahl beim Anlegen des Widgets: drei Bausteine und ob die Knöpfe
/// im mittleren Widget stehen. Ab iOS 17, vorher gibt es keine Auswahl.
struct DaevoKonfiguration: WidgetConfigurationIntent {
    static var title: LocalizedStringResource { "Inhalt" }
    static var description: IntentDescription { IntentDescription("Wähle, was im Widget stehen soll.") }

    @Parameter(title: "Erstes", default: .kalorien) var erstes: Inhalt
    @Parameter(title: "Zweites", default: .termine) var zweites: Inhalt
    @Parameter(title: "Drittes", default: .todos) var drittes: Inhalt
    @Parameter(title: "Knöpfe im mittleren Widget", default: false) var knoepfe: Bool

    var gewaehlt: [Inhalt] { [erstes, zweites, drittes].filter { $0 != .nichts } }
}

struct WidgetEintrag: TimelineEntry {
    let date: Date
    let stand: WidgetStand.Gespeichert?
    let konfiguration: DaevoKonfiguration

    var offen: Int? { stand.map { max(0, $0.kcalZiel - $0.kcal) } }
    var anteil: Double {
        guard let s = stand, s.kcalZiel > 0 else { return 0 }
        return min(1, Double(s.kcal) / Double(s.kcalZiel))
    }
}

struct WidgetLieferant: AppIntentTimelineProvider {
    typealias Entry = WidgetEintrag
    typealias Intent = DaevoKonfiguration

    func placeholder(in context: Context) -> WidgetEintrag {
        WidgetEintrag(
            date: Date(),
            stand: WidgetStand.Gespeichert(
                tag: tagText(Date()), kcal: 1460, kcalZiel: 2900, protein: 96, proteinZiel: 170, wasserMl: 1500, wasserZiel: 3000, schlaf: 82,
                termine: [WidgetStand.Termin(uhrzeit: "14:00", titel: "Kundentermin")], todos: ["Angebot schreiben", "Rechnung verschicken"],
                training: WidgetStand.TrainingHeute(titel: "Oberkörper 1", uhrzeit: "17:30", erledigt: false)
            ),
            konfiguration: DaevoKonfiguration()
        )
    }

    func snapshot(for configuration: DaevoKonfiguration, in context: Context) async -> WidgetEintrag {
        context.isPreview ? placeholder(in: context) : eintrag(Date(), configuration)
    }

    func timeline(for configuration: DaevoKonfiguration, in context: Context) async -> Timeline<WidgetEintrag> {
        let jetzt = Date()
        let mitternacht = Calendar.current.date(byAdding: .day, value: 1, to: Calendar.current.startOfDay(for: jetzt)) ?? jetzt.addingTimeInterval(86_400)
        // Alle 15 Minuten neu, damit ein vergangener Termin aus der Liste fällt.
        // Gerechnet wird nichts, die Liste filtert nur nach der Uhrzeit.
        let naechste = min(mitternacht, jetzt.addingTimeInterval(900))
        return Timeline(
            entries: [eintrag(jetzt, configuration), WidgetEintrag(date: mitternacht, stand: nil, konfiguration: configuration)],
            policy: .after(naechste)
        )
    }

    private func eintrag(_ datum: Date, _ konfiguration: DaevoKonfiguration) -> WidgetEintrag {
        let s = WidgetStand.lesen()
        return WidgetEintrag(date: datum, stand: s?.tag == tagText(datum) ? s : nil, konfiguration: konfiguration)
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

/// Ein Termin, der schon vorbei ist, steht nicht mehr da. Verglichen wird nur
/// die Uhrzeit mit der Uhrzeit des Eintrags, heute.
private func nochOffen(_ uhrzeit: String, ab datum: Date) -> Bool {
    let teile = uhrzeit.split(separator: ":").compactMap { Int($0) }
    guard teile.count == 2 else { return true }
    let jetzt = Calendar.current.dateComponents([.hour, .minute], from: datum)
    return teile[0] * 60 + teile[1] >= (jetzt.hour ?? 0) * 60 + (jetzt.minute ?? 0) - 15
}

struct WidgetAnsicht: View {
    @Environment(\.widgetFamily) var familie
    let eintrag: WidgetEintrag

    var inhalte: [Inhalt] { eintrag.konfiguration.gewaehlt }
    var zahl: String { eintrag.offen.map { "\($0)" } ?? "–" }

    var body: some View {
        switch familie {
        case .accessoryCircular: rund
        case .accessoryRectangular: rechteckig
        case .systemSmall: klein
        default: mittel
        }
    }

    // Sperrbildschirm rund: der erste Baustein. Kalorien, Eiweiß und Wasser als
    // Ring, alles andere als Zeichen mit Zahl.
    private var rund: some View {
        let erst = inhalte.first ?? .kalorien
        return ZStack {
            switch erst {
            case .kalorien, .protein, .wasser, .schlaf:
                Ring(anteil: anteil(erst), breite: 5)
                VStack(spacing: 0) {
                    Text(kurzwert(erst)).font(.system(size: 17, weight: .semibold)).minimumScaleFactor(0.6)
                    Text(einheit(erst)).font(.system(size: 8))
                }
            default:
                VStack(spacing: 0) {
                    Image(systemName: symbol(erst)).font(.system(size: 14))
                    Text(kurzwert(erst)).font(.system(size: 17, weight: .semibold)).minimumScaleFactor(0.6)
                }
            }
        }
        .padding(3)
    }

    // Sperrbildschirm rechteckig: bis zu drei Zeilen, je Baustein eine.
    private var rechteckig: some View {
        VStack(alignment: .leading, spacing: 1) {
            Text("daevo").font(.caption2).opacity(0.7)
            ForEach(Array(inhalte.prefix(3)), id: \.self) { i in
                Text(zeile(i)).font(i == inhalte.first ? .headline : .caption).lineLimit(1).minimumScaleFactor(0.8)
            }
            if inhalte.isEmpty { Text("Wähle Inhalte im Widget.").font(.caption) }
        }
    }

    private var klein: some View {
        VStack(alignment: .leading, spacing: 8) {
            if eintrag.stand == nil { leer } else {
                ForEach(Array(inhalte.prefix(2)), id: \.self) { i in baustein(i, gross: i == inhalte.first) }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var mittel: some View {
        HStack(alignment: .top, spacing: 14) {
            if eintrag.stand == nil { leer } else {
                VStack(alignment: .leading, spacing: 8) {
                    ForEach(Array(inhalte.prefix(eintrag.konfiguration.knoepfe ? 2 : 3)), id: \.self) { i in baustein(i, gross: i == inhalte.first) }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            if eintrag.konfiguration.knoepfe { knoepfe }
        }
    }

    private var leer: some View {
        Text("Öffne daevo, um den Tag zu laden.").font(.caption).opacity(0.7)
    }

    // Ein Baustein im Homebildschirm: Kalorien mit Ring, Listen mit ihren Zeilen, der Rest als Zahl.
    @ViewBuilder
    private func baustein(_ i: Inhalt, gross: Bool) -> some View {
        switch i {
        case .kalorien where gross:
            HStack(spacing: 10) {
                ZStack {
                    Ring(anteil: eintrag.anteil, breite: 8)
                    VStack(spacing: 0) {
                        Text(zahl).font(.system(size: 22, weight: .semibold)).minimumScaleFactor(0.6)
                        Text("kcal offen").font(.system(size: 9)).opacity(0.7)
                    }
                }
                .frame(width: 84, height: 84)
            }
        case .termine:
            liste("Termine", (eintrag.stand?.termine ?? []).filter { nochOffen($0.uhrzeit, ab: eintrag.date) }.prefix(gross ? 4 : 2).map { "\($0.uhrzeit)  \($0.titel)" }, leer: "Heute nichts mehr")
        case .todos:
            liste("To-dos", Array((eintrag.stand?.todos ?? []).prefix(gross ? 4 : 2)), leer: "Nichts offen")
        case .training:
            VStack(alignment: .leading, spacing: 0) {
                Text("Training").font(.system(size: 10)).opacity(0.6)
                Text(trainingText).font(.system(size: 14, weight: .semibold)).lineLimit(2)
            }
        default:
            VStack(alignment: .leading, spacing: 0) {
                Text(titel(i)).font(.system(size: 10)).opacity(0.6)
                Text(zeile(i, mitName: false)).font(.system(size: 14, weight: .semibold))
            }
        }
    }

    private func liste(_ titel: String, _ zeilen: [String], leer: String) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(titel).font(.system(size: 10)).opacity(0.6)
            if zeilen.isEmpty { Text(leer).font(.system(size: 12)).opacity(0.7) }
            ForEach(zeilen, id: \.self) { z in Text(z).font(.system(size: 12, weight: .semibold)).lineLimit(1) }
        }
    }

    private var trainingText: String {
        guard let t = eintrag.stand?.training else { return "Heute keins" }
        if t.erledigt { return "\(t.titel), gemacht" }
        return t.uhrzeit.map { "\(t.titel), \($0)" } ?? t.titel
    }

    private func titel(_ i: Inhalt) -> String {
        switch i {
        case .kalorien: return "Kalorien"
        case .protein: return "Eiweiß"
        case .wasser: return "Wasser"
        case .schlaf: return "Schlaf"
        case .termine: return "Termine"
        case .todos: return "To-dos"
        case .training: return "Training"
        case .nichts: return ""
        }
    }

    private func symbol(_ i: Inhalt) -> String {
        switch i {
        case .termine: return "calendar"
        case .todos: return "checklist"
        case .training: return "figure.strengthtraining.traditional"
        case .schlaf: return "moon.fill"
        case .wasser: return "drop.fill"
        default: return "flame.fill"
        }
    }

    // Eine Zeile für den Sperrbildschirm.
    private func zeile(_ i: Inhalt, mitName: Bool = true) -> String {
        guard let s = eintrag.stand else { return mitName ? "\(titel(i)) –" : "–" }
        let wert: String
        switch i {
        case .kalorien: wert = "\(zahl) kcal offen"
        case .protein: wert = "\(s.protein) von \(s.proteinZiel) g"
        case .wasser: wert = String(format: "%.1f von %.1f l", Double(s.wasserMl) / 1000, Double(s.wasserZiel) / 1000)
        case .schlaf: wert = s.schlaf.map { "Index \($0)" } ?? "–"
        case .termine:
            let offen = (s.termine ?? []).filter { nochOffen($0.uhrzeit, ab: eintrag.date) }
            wert = offen.first.map { "\($0.uhrzeit) \($0.titel)" } ?? "heute nichts mehr"
        case .todos: wert = s.todos?.first ?? "nichts offen"
        case .training: wert = trainingText
        case .nichts: wert = ""
        }
        return (mitName && i != .kalorien) ? "\(titel(i)): \(wert)" : wert
    }

    private func kurzwert(_ i: Inhalt) -> String {
        guard let s = eintrag.stand else { return "–" }
        switch i {
        case .kalorien: return zahl
        case .protein: return "\(s.protein)"
        case .wasser: return String(format: "%.1f", Double(s.wasserMl) / 1000)
        case .schlaf: return s.schlaf.map { "\($0)" } ?? "–"
        case .termine: return "\((s.termine ?? []).filter { nochOffen($0.uhrzeit, ab: eintrag.date) }.count)"
        case .todos: return "\((s.todos ?? []).count)"
        case .training: return s.training == nil ? "–" : (s.training!.erledigt ? "✓" : "1")
        case .nichts: return ""
        }
    }

    private func einheit(_ i: Inhalt) -> String {
        switch i {
        case .kalorien: return "kcal"
        case .protein: return "g"
        case .wasser: return "l"
        case .schlaf: return "Index"
        default: return ""
        }
    }

    private func anteil(_ i: Inhalt) -> Double {
        guard let s = eintrag.stand else { return 0 }
        func teil(_ a: Int, _ b: Int) -> Double { b > 0 ? min(1, Double(a) / Double(b)) : 0 }
        switch i {
        case .kalorien: return eintrag.anteil
        case .protein: return teil(s.protein, s.proteinZiel)
        case .wasser: return teil(s.wasserMl, s.wasserZiel)
        case .schlaf: return Double(s.schlaf ?? 0) / 100
        default: return 0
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
}

struct DaevoHeuteWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: WidgetStand.art, intent: DaevoKonfiguration.self, provider: WidgetLieferant()) { eintrag in
            WidgetAnsicht(eintrag: eintrag)
                .containerBackground(Color(red: 0.055, green: 0.067, blue: 0.086), for: .widget)
                .foregroundStyle(.white)
                .widgetURL(URL(string: "daevo://essen"))
        }
        .configurationDisplayName("daevo")
        .description("Wähle bis zu drei Bausteine: Kalorien, Eiweiß, Wasser, Schlaf, Termine, To-dos oder das Training. Auf dem Sperrbildschirm erscheinen sie kompakt.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular])
    }
}

@main
struct DaevoWidgetBundle: WidgetBundle {
    var body: some Widget { DaevoHeuteWidget() }
}
