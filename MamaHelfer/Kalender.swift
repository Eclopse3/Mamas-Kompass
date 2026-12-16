import Foundation
import EventKit

struct Termin: Identifiable {
    let id = UUID()
    let titel: String
    let start: Date
    let ende: Date
    let ganztags: Bool

    var zeitText: String {
        if ganztags { return "Ganztags" }
        return start.formatted(.dateTime.hour().minute().locale(Locale(identifier: "de_DE"))) + " Uhr"
    }
}

/// Liest die Termine von heute aus dem iPhone-Kalender (nur lesen, nichts wird geändert).
@MainActor
final class Kalender: ObservableObject {
    @Published private(set) var termine: [Termin] = []
    @Published private(set) var erlaubt = false

    private let speicher = EKEventStore()

    func laden(fuer tag: Date = .now) async {
        do {
            erlaubt = try await speicher.requestFullAccessToEvents()
        } catch {
            erlaubt = false
        }
        guard erlaubt else {
            termine = []
            return
        }
        let start = Calendar.current.startOfDay(for: tag)
        guard let ende = Calendar.current.date(byAdding: .day, value: 1, to: start) else { return }
        let suche = speicher.predicateForEvents(withStart: start, end: ende, calendars: nil)
        termine = speicher.events(matching: suche)
            .sorted { $0.startDate < $1.startDate }
            .map { Termin(titel: $0.title ?? "Termin", start: $0.startDate, ende: $0.endDate, ganztags: $0.isAllDay) }
    }
}
