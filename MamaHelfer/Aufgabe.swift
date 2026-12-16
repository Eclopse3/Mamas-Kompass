import Foundation

/// Wie oft eine Aufgabe dran ist.
enum Wiederholung: Codable, Hashable {
    /// Nur einmal, an diesem Tag ("yyyy-MM-dd"). Bleibt sichtbar, bis sie erledigt ist.
    case einmal(tag: String)
    /// Jeden Tag (z.B. Tabletten).
    case taeglich
    /// An bestimmten Wochentagen. 1 = Sonntag, 2 = Montag ... 7 = Samstag (wie Calendar.weekday).
    case wochentage([Int])
}

struct Aufgabe: Identifiable, Codable, Hashable {
    var id = UUID()
    var titel: String
    var stunde: Int?
    var minute: Int?
    var wiederholung: Wiederholung
    /// Erinnert alle 30 Minuten nochmal, bis abgehakt.
    var nerven: Bool = true
    /// Tage ("yyyy-MM-dd"), an denen die Aufgabe abgehakt wurde.
    var erledigtAn: Set<String> = []

    var hatUhrzeit: Bool { stunde != nil }

    func istFaellig(an tag: Date) -> Bool {
        let k = Datum.key(tag)
        switch wiederholung {
        case .einmal(let t):
            if t == k { return true }
            // Überfällig: bleibt stehen, bis erledigt (und am Erledigt-Tag noch sichtbar)
            if t < k { return erledigtAn.isEmpty || erledigtAn.contains(k) }
            return false
        case .taeglich:
            return true
        case .wochentage(let w):
            return w.contains(Calendar.current.component(.weekday, from: tag))
        }
    }

    func istErledigt(an tag: Date) -> Bool {
        erledigtAn.contains(Datum.key(tag))
    }

    func istUeberfaellig(an tag: Date) -> Bool {
        if case .einmal(let t) = wiederholung { return t < Datum.key(tag) }
        return false
    }

    func zeitpunkt(an tag: Date) -> Date? {
        guard let stunde else { return nil }
        return Calendar.current.date(bySettingHour: stunde, minute: minute ?? 0, second: 0, of: tag)
    }

    var uhrzeitText: String? {
        guard let stunde else { return nil }
        return String(format: "%d:%02d Uhr", stunde, minute ?? 0)
    }

    var wiederholungText: String {
        switch wiederholung {
        case .einmal(let t):
            if t == Datum.key(.now) { return "Heute" }
            if t == Datum.key(Datum.morgen) { return "Morgen" }
            return "Einmalig"
        case .taeglich:
            return "Jeden Tag"
        case .wochentage(let w):
            return Datum.wochentagNamen.filter { w.contains($0.nummer) }.map(\.kurz).joined(separator: ", ")
        }
    }

    static let beispiele: [Aufgabe] = [
        Aufgabe(titel: "Tabletten nehmen", stunde: 8, minute: 0, wiederholung: .taeglich),
        Aufgabe(titel: "Müll rausbringen", stunde: 18, minute: 0, wiederholung: .wochentage([3]))
    ]
}

enum Datum {
    nonisolated(unsafe) private static let formatter: DateFormatter = {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "en_US_POSIX")
        f.timeZone = .current
        f.dateFormat = "yyyy-MM-dd"
        return f
    }()

    static func key(_ datum: Date) -> String { formatter.string(from: datum) }

    static var morgen: Date { Calendar.current.date(byAdding: .day, value: 1, to: .now)! }

    /// Reihenfolge Montag bis Sonntag
    static let wochentagNamen: [(nummer: Int, kurz: String)] = [
        (2, "Mo"), (3, "Di"), (4, "Mi"), (5, "Do"), (6, "Fr"), (7, "Sa"), (1, "So")
    ]

    static func ueberschrift(_ datum: Date) -> String {
        datum.formatted(.dateTime.weekday(.wide).day().month(.wide).locale(Locale(identifier: "de_DE")))
    }
}
