import Foundation
import UserNotifications

/// Benachrichtigungen: zur Uhrzeit, und danach alle 30 Minuten nochmal, bis abgehakt.
enum Erinnerungen {
    static let nachfassenMinuten = 30
    static let nachfassenAnzahl = 4
    /// iOS erlaubt höchstens 64 geplante Benachrichtigungen.
    static let maximum = 60

    static func erlaubnisAnfragen() {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { _, _ in }
    }

    static func planen(_ aufgaben: [Aufgabe]) {
        let center = UNUserNotificationCenter.current()
        center.removeAllPendingNotificationRequests()

        let jetzt = Date()
        var anfragen: [UNNotificationRequest] = []

        // Heute, morgen, übermorgen. Wird bei jedem Öffnen der App neu geplant.
        for offset in 0...2 {
            guard let tag = Calendar.current.date(byAdding: .day, value: offset, to: jetzt) else { continue }
            for a in aufgaben where a.hatUhrzeit && a.istFaellig(an: tag) && !a.istErledigt(an: tag) {
                guard let basis = a.zeitpunkt(an: tag) else { continue }
                let runden = a.nerven ? nachfassenAnzahl : 0
                for n in 0...runden {
                    let zeit = basis.addingTimeInterval(TimeInterval(n * nachfassenMinuten * 60))
                    guard zeit > jetzt else { continue }

                    let inhalt = UNMutableNotificationContent()
                    inhalt.title = n == 0 ? a.titel : "Noch nicht erledigt"
                    inhalt.body = n == 0 ? "Jetzt ist Zeit dafür." : "\(a.titel) – schon gemacht? Dann in der App abhaken."
                    inhalt.sound = .default

                    let komponenten = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: zeit)
                    let ausloeser = UNCalendarNotificationTrigger(dateMatching: komponenten, repeats: false)
                    let id = "\(a.id.uuidString)-\(Datum.key(tag))-\(n)"
                    anfragen.append(UNNotificationRequest(identifier: id, content: inhalt, trigger: ausloeser))
                }
            }
        }

        // Die nächsten zuerst, falls das Limit erreicht wird
        let sortiert = anfragen.sorted { naechsterZeitpunkt($0) < naechsterZeitpunkt($1) }
        for anfrage in sortiert.prefix(maximum) {
            center.add(anfrage)
        }
    }

    private static func naechsterZeitpunkt(_ anfrage: UNNotificationRequest) -> Date {
        (anfrage.trigger as? UNCalendarNotificationTrigger)?.nextTriggerDate() ?? .distantFuture
    }
}
