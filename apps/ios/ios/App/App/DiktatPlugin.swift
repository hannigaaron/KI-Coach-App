import Foundation
import Capacitor
import AVFoundation
import Speech

/// Die Spracherkennung der iPhone App, nativ statt über die Web Ansicht.
///
/// Die Web Ansicht bot nur `webkitSpeechRecognition`. Die kennt keine
/// Fachwörter, bricht nach Pausen ab und schrieb im Betrieb aus "zwei Sätze
/// breite Klimmzüge" ein "zwei Sitze breite Umzüge". Dieses Plugin nimmt zwei
/// Wege, den besseren zuerst:
///
/// - Ab iOS 26 `SpeechAnalyzer`, auf dem Gerät und ohne Zeitlimit, mit
///   `DictationTranscriber`. Nur dieses Modul nimmt laut Apple Fachwörter an
///   (`AnalysisContext.contextualStrings`). Bis Dezember 2026 lief hier
///   `SpeechTranscriber`, die Wortliste kam nie an, und aus "Fokus Brust,
///   Schulter, Bizeps" wurde "Fokusrust, Schulter, Beatarch". Er bleibt der
///   Ersatz, wenn es Deutsch nur dort gibt. Ob Deutsch dabei ist, fragt das Plugin bei
///   iOS selbst ab, und das Sprachpaket wird beim ersten Mal geladen.
/// - Davor oder ohne Deutsch `SFSpeechRecognizer`, mit Fachwörtern über
///   `contextualStrings`. Ein Abschnitt endet dort nach Stille oder rund einer
///   Minute, deshalb beginnt sofort ein neuer, solange aufgenommen wird.
///
/// Die Web App fragt den Stand alle paar hundert Millisekunden ab, statt auf
/// Ereignisse zu warten. Ereignisse bräuchten `@capacitor/core` im Browser,
/// und die Web App hat keinen Bundler und soll dafür keine Abhängigkeit
/// bekommen. Ein Abruf kostet weniger als ein Bild des Kreises.
///
/// Der Code für iOS 26 steht hinter `#if compiler(>=6.2)`: mit einem älteren
/// Xcode fehlt die Schnittstelle, und das Projekt soll trotzdem bauen.
@objc(DiktatPlugin)
public class DiktatPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "DiktatPlugin"
    public let jsName = "Diktat"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "verfuegbar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "berechtigen", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "starten", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stand", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stoppen", returnType: CAPPluginReturnPromise),
    ]

    private let zustand = DiktatZustand()
    private var motor: DiktatMotor?

    @objc func verfuegbar(_ call: CAPPluginCall) {
        Task {
            var neu = false
            #if compiler(>=6.2)
            if #available(iOS 26.0, *) { neu = await NeuMotor.deutsch() != nil }
            #endif
            let alt = SFSpeechRecognizer(locale: Locale(identifier: "de-DE"))?.isAvailable ?? false
            call.resolve(["verfuegbar": neu || alt, "motor": neu ? "speechanalyzer" : (alt ? "sfspeech" : "")])
        }
    }

    @objc func berechtigen(_ call: CAPPluginCall) {
        AVAudioSession.sharedInstance().requestRecordPermission { mikro in
            SFSpeechRecognizer.requestAuthorization { status in
                call.resolve(["mikrofon": mikro, "erkennung": status == .authorized])
            }
        }
    }

    @objc func starten(_ call: CAPPluginCall) {
        let woerter = (call.getArray("woerter", String.self) ?? []).prefix(100).map { $0 }
        Task {
            await motor?.stoppen()
            motor = nil
            zustand.zuruecksetzen()
            var fehler: Error?
            #if compiler(>=6.2)
            if #available(iOS 26.0, *), await NeuMotor.deutsch() != nil {
                let m = NeuMotor(zustand: zustand)
                do {
                    try await m.starten(woerter: woerter)
                    motor = m
                    call.resolve(["motor": m.name])
                    return
                } catch {
                    // Etwa wenn das Sprachpaket nicht geladen werden kann. Dann
                    // der alte Weg, statt gar keiner Erkennung.
                    await m.stoppen()
                    fehler = error
                }
            }
            #endif
            let alt = AltMotor(zustand: zustand)
            do {
                try await alt.starten(woerter: woerter)
                motor = alt
                call.resolve(["motor": alt.name, "hinweis": fehler?.localizedDescription ?? ""])
            } catch {
                call.reject("Die Spracherkennung liess sich nicht starten: \(error.localizedDescription)")
            }
        }
    }

    @objc func stand(_ call: CAPPluginCall) {
        call.resolve(zustand.schnappschuss())
    }

    @objc func stoppen(_ call: CAPPluginCall) {
        Task {
            await motor?.stoppen()
            motor = nil
            try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
            call.resolve(zustand.schnappschuss())
        }
    }
}

enum DiktatFehler: LocalizedError {
    case nichtVerfuegbar
    case keinDeutsch
    var errorDescription: String? {
        switch self {
        case .nichtVerfuegbar: return "Die Spracherkennung ist auf diesem Gerät gerade nicht verfügbar."
        case .keinDeutsch: return "Für Deutsch gibt es auf diesem Gerät keine Erkennung."
        }
    }
}

/// Was bisher verstanden wurde. Fest ist, was die Erkennung abgeschlossen hat,
/// laufend das Stück, das sich noch ändern kann.
final class DiktatZustand: @unchecked Sendable {
    private let sperre = NSLock()
    private var fest = ""
    private var laufend = ""
    private var fehler = ""
    /// Lautstärke des Mikrofons zwischen 0 und 1, für die Balken beim Diktieren.
    private var pegel: Double = 0

    func zuruecksetzen() { sperre.lock(); fest = ""; laufend = ""; fehler = ""; pegel = 0; sperre.unlock() }

    /// Aus einem Puffer des Mikrofons. Geglättet, sonst zittern die Balken.
    func pegelMessen(_ puffer: AVAudioPCMBuffer) {
        guard let kanal = puffer.floatChannelData?[0], puffer.frameLength > 0 else { return }
        let n = Int(puffer.frameLength)
        var summe: Float = 0
        for i in 0..<n { summe += kanal[i] * kanal[i] }
        let rms = Double(sqrt(summe / Float(n)))
        // Sprache liegt grob zwischen 0,01 und 0,2 RMS. Logarithmisch, weil
        // leises Sprechen sonst keinen Ausschlag gibt.
        let db = 20 * log10(max(rms, 0.000_01))
        let wert = min(1, max(0, (db + 55) / 40))
        sperre.lock(); pegel = pegel * 0.4 + wert * 0.6; sperre.unlock()
    }

    /// Ein abgeschlossenes Stück kommt hinten an, das laufende ist damit erledigt.
    func festhalten(_ text: String) {
        sperre.lock()
        let t = text.trimmingCharacters(in: .whitespaces)
        if !t.isEmpty { fest = fest.isEmpty ? t : "\(fest) \(t)" }
        laufend = ""
        sperre.unlock()
    }

    func laufendSetzen(_ text: String) { sperre.lock(); laufend = text; sperre.unlock() }

    /// Bricht ein Abschnitt ohne Abschluss ab, gilt das Laufende als gesagt.
    func laufendFesthalten() {
        sperre.lock()
        let t = laufend.trimmingCharacters(in: .whitespaces)
        if !t.isEmpty { fest = fest.isEmpty ? t : "\(fest) \(t)" }
        laufend = ""
        sperre.unlock()
    }

    func fehlerSetzen(_ text: String) { sperre.lock(); fehler = text; sperre.unlock() }

    func schnappschuss() -> [String: Any] {
        sperre.lock()
        defer { sperre.unlock() }
        let text = [fest, laufend].filter { !$0.isEmpty }.joined(separator: " ")
        return ["text": text, "fehler": fehler, "pegel": pegel]
    }
}

/// Von mehreren Fassungen die mit den meisten Fachwörtern, bei Gleichstand die
/// erste: Apple sortiert nach Wahrscheinlichkeit.
func besteFassung(_ fassungen: [String], woerter: [String]) -> String {
    guard fassungen.count > 1 else { return fassungen.first ?? "" }
    let gesucht = Set(woerter.flatMap { $0.lowercased().split(separator: " ").map(String.init) }.filter { $0.count >= 4 })
    var beste = fassungen[0]
    var wert = -1
    for f in fassungen {
        let n = f.lowercased().components(separatedBy: CharacterSet.letters.inverted).filter { gesucht.contains($0) }.count
        if n > wert { beste = f; wert = n }
    }
    return beste
}

protocol DiktatMotor: AnyObject {
    var name: String { get }
    func starten(woerter: [String]) async throws
    func stoppen() async
}

/// Aufnahme für beide Wege. Wiedergabe bleibt erlaubt, damit die Stimme von
/// daevo danach nicht stumm ist.
func diktatAudioSitzung() throws {
    let sitzung = AVAudioSession.sharedInstance()
    try sitzung.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .duckOthers])
    try sitzung.setActive(true, options: .notifyOthersOnDeactivation)
}

/// Der Weg bis iOS 25 und ohne deutsches Sprachpaket.
final class AltMotor: DiktatMotor {
    let name = "sfspeech"
    private let zustand: DiktatZustand
    private let erkenner = SFSpeechRecognizer(locale: Locale(identifier: "de-DE"))
    private let engine = AVAudioEngine()
    private var anfrage: SFSpeechAudioBufferRecognitionRequest?
    private var aufgabe: SFSpeechRecognitionTask?
    private var woerter: [String] = []
    private var aktiv = false
    /// Abschnitte hintereinander, die ohne ein einziges Wort endeten. Daran
    /// hängt nur der Abstand bis zum nächsten Abschnitt, nie ein Abbruch:
    /// Stille heisst beim Diktieren Nachdenken, und Schluss ist erst, wenn
    /// der Nutzer absendet oder auf Stopp tippt.
    private var leer = 0

    init(zustand: DiktatZustand) { self.zustand = zustand }

    func starten(woerter: [String]) async throws {
        guard let erkenner = erkenner, erkenner.isAvailable else { throw DiktatFehler.nichtVerfuegbar }
        self.woerter = woerter
        try diktatAudioSitzung()
        let eingang = engine.inputNode
        let format = eingang.outputFormat(forBus: 0)
        // Ist das Mikrofon belegt, etwa im Telefonat, meldet iOS 0 Hz, und `installTap` bricht die App ab.
        guard format.sampleRate > 0, format.channelCount > 0 else { throw DiktatFehler.nichtVerfuegbar }
        eingang.installTap(onBus: 0, bufferSize: 1024, format: format) { [weak self] puffer, _ in
            self?.anfrage?.append(puffer)
            self?.zustand.pegelMessen(puffer)
        }
        engine.prepare()
        try engine.start()
        aktiv = true
        neuerAbschnitt()
    }

    private func neuerAbschnitt() {
        guard aktiv, let erkenner = erkenner else { return }
        let a = SFSpeechAudioBufferRecognitionRequest()
        a.shouldReportPartialResults = true
        a.contextualStrings = woerter
        // Keine Zeichensetzung: bei jeder Denkpause kam ein Punkt, und aus einer
        // Aufzählung wurden Sätze. Auf dem Gerät erkennen ist schneller.
        if #available(iOS 16.0, *) { a.addsPunctuation = false }
        if erkenner.supportsOnDeviceRecognition { a.requiresOnDeviceRecognition = true }
        anfrage = a
        var etwas = false
        aufgabe = erkenner.recognitionTask(with: a) { [weak self] ergebnis, fehler in
            guard let self = self else { return }
            if let e = ergebnis {
                etwas = true
                let text = besteFassung(e.isFinal ? e.transcriptions.map { $0.formattedString } : [e.bestTranscription.formattedString], woerter: self.woerter)
                if e.isFinal { self.zustand.festhalten(text) } else { self.zustand.laufendSetzen(text) }
            }
            if (ergebnis?.isFinal ?? false) || fehler != nil {
                self.zustand.laufendFesthalten()
                self.leer = etwas ? 0 : self.leer + 1
                // Nach mehreren leeren Abschnitten in Folge kurz warten, damit
                // die Erkennung in langer Stille nicht im Kreis startet.
                let warte = self.leer >= 3 ? 0.8 : 0.0
                if self.aktiv { DispatchQueue.main.asyncAfter(deadline: .now() + warte) { self.neuerAbschnitt() } }
            }
        }
    }

    func stoppen() async {
        guard aktiv || aufgabe != nil else { return }
        aktiv = false
        engine.stop()
        engine.inputNode.removeTap(onBus: 0)
        anfrage?.endAudio()
        // Kurz warten, damit der letzte Abschnitt abgeschlossen ankommt.
        try? await Task.sleep(nanoseconds: 700_000_000)
        aufgabe?.cancel()
        aufgabe = nil
        anfrage = nil
        zustand.laufendFesthalten()
    }
}

#if compiler(>=6.2)
/// Der Weg ab iOS 26.
@available(iOS 26.0, *)
final class NeuMotor: DiktatMotor {
    let name = "speechanalyzer"
    private let zustand: DiktatZustand
    private let engine = AVAudioEngine()
    private var analyzer: SpeechAnalyzer?
    private var eingabe: AsyncStream<AnalyzerInput>.Continuation?
    private var ergebnisse: Task<Void, Never>?
    private var wandler: AVAudioConverter?
    private var zielFormat: AVAudioFormat?
    private var laeuft = false

    init(zustand: DiktatZustand) { self.zustand = zustand }

    /// Die deutsche Sprache, die iOS für die Erkennung anbietet, oder nil.
    static func deutsch() async -> Locale? {
        if let d = await DictationTranscriber.supportedLocale(equivalentTo: Locale(identifier: "de-DE")) { return d }
        return await SpeechTranscriber.supportedLocale(equivalentTo: Locale(identifier: "de-DE"))
    }

    func starten(woerter: [String]) async throws {
        let de = Locale(identifier: "de-DE")
        let zustand = self.zustand
        let modul: any SpeechModule
        let lesen: @Sendable () async throws -> Void
        if let sprache = await DictationTranscriber.supportedLocale(equivalentTo: de) {
            // Ohne Zeichensetzung, sonst steht bei jeder Denkpause ein Punkt.
            let d = DictationTranscriber(locale: sprache, contentHints: [], transcriptionOptions: [],
                                         reportingOptions: [.volatileResults, .alternativeTranscriptions], attributeOptions: [])
            modul = d
            lesen = {
                for try await e in d.results {
                    let fassungen = e.alternatives.map { String($0.characters) }
                    let text = besteFassung(fassungen.isEmpty ? [String(e.text.characters)] : fassungen, woerter: woerter)
                    if e.isFinal { zustand.festhalten(text) } else { zustand.laufendSetzen(text) }
                }
            }
        } else if let sprache = await SpeechTranscriber.supportedLocale(equivalentTo: de) {
            let s = SpeechTranscriber(locale: sprache, transcriptionOptions: [], reportingOptions: [.volatileResults], attributeOptions: [])
            modul = s
            lesen = {
                for try await e in s.results {
                    let text = String(e.text.characters)
                    if e.isFinal { zustand.festhalten(text) } else { zustand.laufendSetzen(text) }
                }
            }
        } else {
            throw DiktatFehler.keinDeutsch
        }
        // Beim ersten Mal lädt iOS das Sprachpaket. Danach liegt es auf dem Gerät.
        if let laden = try await AssetInventory.assetInstallationRequest(supporting: [modul]) {
            try await laden.downloadAndInstall()
        }
        let analyzer = SpeechAnalyzer(modules: [modul])
        self.analyzer = analyzer
        let kontext = AnalysisContext()
        kontext.contextualStrings[.general] = woerter
        // Ohne Fachwörter weiter statt gar nicht.
        try? await analyzer.setContext(kontext)
        zielFormat = await SpeechAnalyzer.bestAvailableAudioFormat(compatibleWith: [modul])

        let (strom, fortsetzung) = AsyncStream<AnalyzerInput>.makeStream()
        eingabe = fortsetzung
        ergebnisse = Task {
            do {
                try await lesen()
            } catch {
                zustand.fehlerSetzen(error.localizedDescription)
            }
        }
        try await analyzer.start(inputSequence: strom)

        try diktatAudioSitzung()
        let eingang = engine.inputNode
        let format = eingang.outputFormat(forBus: 0)
        // Ist das Mikrofon belegt, etwa im Telefonat, meldet iOS 0 Hz, und `installTap` bricht die App ab.
        guard format.sampleRate > 0, format.channelCount > 0 else { throw DiktatFehler.nichtVerfuegbar }
        if let ziel = zielFormat, ziel != format { wandler = AVAudioConverter(from: format, to: ziel) }
        eingang.installTap(onBus: 0, bufferSize: 4096, format: format) { [weak self] puffer, _ in
            self?.einspeisen(puffer)
            self?.zustand.pegelMessen(puffer)
        }
        engine.prepare()
        try engine.start()
        laeuft = true
    }

    /// Das Mikrofon liefert meist 48 kHz, die Erkennung will ihr eigenes Format.
    private func einspeisen(_ puffer: AVAudioPCMBuffer) {
        guard let eingabe = eingabe else { return }
        guard let wandler = wandler, let ziel = zielFormat else {
            eingabe.yield(AnalyzerInput(buffer: puffer))
            return
        }
        let faktor = ziel.sampleRate / puffer.format.sampleRate
        let kapazitaet = AVAudioFrameCount(Double(puffer.frameLength) * faktor) + 1
        guard let aus = AVAudioPCMBuffer(pcmFormat: ziel, frameCapacity: kapazitaet) else { return }
        var geliefert = false
        var fehler: NSError?
        wandler.convert(to: aus, error: &fehler) { _, status in
            if geliefert {
                status.pointee = .noDataNow
                return nil
            }
            geliefert = true
            status.pointee = .haveData
            return puffer
        }
        if fehler == nil && aus.frameLength > 0 { eingabe.yield(AnalyzerInput(buffer: aus)) }
    }

    func stoppen() async {
        if laeuft {
            engine.stop()
            engine.inputNode.removeTap(onBus: 0)
            laeuft = false
        }
        eingabe?.finish()
        eingabe = nil
        try? await analyzer?.finalizeAndFinishThroughEndOfInput()
        // Die letzten Ergebnisse abwarten, aber nicht ewig.
        if let ergebnisse = ergebnisse {
            let warten = Task { await ergebnisse.value }
            let frist = Task { try? await Task.sleep(nanoseconds: 1_500_000_000); ergebnisse.cancel() }
            _ = await warten.value
            frist.cancel()
        }
        ergebnisse = nil
        analyzer = nil
        zustand.laufendFesthalten()
    }
}
#endif
