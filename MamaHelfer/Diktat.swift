import Foundation
import Speech
import AVFoundation

/// Sprache zu Text (Deutsch), mit der eingebauten Spracherkennung vom iPhone. Kostenlos.
@MainActor
final class Diktat: ObservableObject {
    @Published var text = ""
    @Published private(set) var laeuft = false
    @Published var fehler: String?

    private let erkenner = SFSpeechRecognizer(locale: Locale(identifier: "de-DE"))
    private let engine = AVAudioEngine()
    private var anfrage: SFSpeechAudioBufferRecognitionRequest?
    private var aufgabe: SFSpeechRecognitionTask?

    func umschalten() {
        if laeuft { stopp() } else { Task { await start() } }
    }

    func start() async {
        fehler = nil
        let spracheOK = await Self.spracheErlauben()
        let micOK = await AVAudioApplication.requestRecordPermission()
        guard spracheOK, micOK else {
            fehler = "Bitte in den iPhone-Einstellungen Mikrofon und Spracherkennung für diese App erlauben."
            return
        }
        guard let erkenner, erkenner.isAvailable else {
            fehler = "Die Spracherkennung geht gerade nicht. Bitte später nochmal versuchen."
            return
        }

        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.record, mode: .measurement, options: .duckOthers)
            try session.setActive(true, options: .notifyOthersOnDeactivation)

            let neu = SFSpeechAudioBufferRecognitionRequest()
            neu.shouldReportPartialResults = true
            anfrage = neu

            let eingang = engine.inputNode
            eingang.removeTap(onBus: 0)
            eingang.installTap(onBus: 0, bufferSize: 1024, format: eingang.outputFormat(forBus: 0), block: Self.tap(fuer: neu))
            engine.prepare()
            try engine.start()

            text = ""
            laeuft = true
            aufgabe = erkenner.recognitionTask(with: neu, resultHandler: Self.ergebnisHandler { [weak self] text, fertig in
                guard let self else { return }
                if let text { self.text = text }
                if fertig { self.stopp() }
            })
        } catch {
            fehler = "Die Aufnahme konnte nicht starten."
            stopp()
        }
    }

    func stopp() {
        if engine.isRunning {
            engine.stop()
            engine.inputNode.removeTap(onBus: 0)
        }
        anfrage?.endAudio()
        aufgabe?.finish()
        anfrage = nil
        aufgabe = nil
        laeuft = false
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }

    // Diese Helfer laufen ausserhalb des Haupt-Threads (Audio-Thread), deshalb nonisolated.

    nonisolated private static func spracheErlauben() async -> Bool {
        await withCheckedContinuation { fortsetzung in
            SFSpeechRecognizer.requestAuthorization { status in
                fortsetzung.resume(returning: status == .authorized)
            }
        }
    }

    nonisolated private static func tap(fuer anfrage: SFSpeechAudioBufferRecognitionRequest) -> AVAudioNodeTapBlock {
        { puffer, _ in anfrage.append(puffer) }
    }

    nonisolated private static func ergebnisHandler(
        _ weiter: @escaping @MainActor (String?, Bool) -> Void
    ) -> (SFSpeechRecognitionResult?, Error?) -> Void {
        { ergebnis, fehler in
            let text = ergebnis?.bestTranscription.formattedString
            let fertig = (ergebnis?.isFinal ?? false) || fehler != nil
            Task { @MainActor in weiter(text, fertig) }
        }
    }
}
