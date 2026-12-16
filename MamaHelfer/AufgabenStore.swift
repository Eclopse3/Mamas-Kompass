import Foundation
import SwiftUI

/// Speichert alle Aufgaben als Datei auf dem iPhone (keine Cloud, kein Konto).
@MainActor
final class AufgabenStore: ObservableObject {
    @Published private(set) var aufgaben: [Aufgabe] = []

    private let datei = URL.documentsDirectory.appending(path: "aufgaben.json")

    init() {
        laden()
    }

    func laden() {
        if let daten = try? Data(contentsOf: datei),
           let geladen = try? JSONDecoder().decode([Aufgabe].self, from: daten) {
            aufgaben = geladen
            aufraeumen()
        } else if !UserDefaults.standard.bool(forKey: "beispieleAngelegt") {
            aufgaben = Aufgabe.beispiele
            UserDefaults.standard.set(true, forKey: "beispieleAngelegt")
            speichern()
        }
    }

    private func speichern() {
        if let daten = try? JSONEncoder().encode(aufgaben) {
            try? daten.write(to: datei, options: .atomic)
        }
        planen()
    }

    /// Plant alle Benachrichtigungen neu.
    func planen() {
        Erinnerungen.planen(aufgaben)
    }

    /// Aufgaben für einen Tag: offene zuerst (nach Uhrzeit), erledigte unten.
    func fuerTag(_ tag: Date) -> [Aufgabe] {
        aufgaben
            .filter { $0.istFaellig(an: tag) }
            .sorted { a, b in
                let ae = a.istErledigt(an: tag), be = b.istErledigt(an: tag)
                if ae != be { return !ae }
                let az = (a.stunde ?? 99) * 60 + (a.minute ?? 0)
                let bz = (b.stunde ?? 99) * 60 + (b.minute ?? 0)
                return az < bz
            }
    }

    func hinzufuegen(_ aufgabe: Aufgabe) {
        aufgaben.append(aufgabe)
        speichern()
    }

    func loeschen(_ ids: [UUID]) {
        aufgaben.removeAll { ids.contains($0.id) }
        speichern()
    }

    func umschalten(_ aufgabe: Aufgabe, tag: Date) {
        guard let i = aufgaben.firstIndex(where: { $0.id == aufgabe.id }) else { return }
        let k = Datum.key(tag)
        if aufgaben[i].erledigtAn.contains(k) {
            aufgaben[i].erledigtAn.remove(k)
        } else {
            aufgaben[i].erledigtAn.insert(k)
        }
        speichern()
    }

    /// Entfernt einmalige Aufgaben, die seit über 7 Tagen erledigt sind,
    /// und alte Abhak-Tage bei Routinen.
    private func aufraeumen() {
        let grenze = Datum.key(Calendar.current.date(byAdding: .day, value: -7, to: .now)!)
        var geaendert = false
        aufgaben.removeAll { a in
            if case .einmal = a.wiederholung, let letzter = a.erledigtAn.max(), letzter < grenze {
                geaendert = true
                return true
            }
            return false
        }
        for i in aufgaben.indices {
            if case .einmal = aufgaben[i].wiederholung { continue }
            let vorher = aufgaben[i].erledigtAn.count
            aufgaben[i].erledigtAn = aufgaben[i].erledigtAn.filter { $0 >= grenze }
            if aufgaben[i].erledigtAn.count != vorher { geaendert = true }
        }
        if geaendert { speichern() }
    }
}
