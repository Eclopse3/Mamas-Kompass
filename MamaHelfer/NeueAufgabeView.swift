import SwiftUI

/// Neue Aufgabe anlegen: sprechen oder tippen, dann "Wann?" wählen, fertig.
struct NeueAufgabeView: View {
    let startMitSprache: Bool

    @EnvironmentObject private var store: AufgabenStore
    @Environment(\.dismiss) private var schliessen
    @StateObject private var diktat = Diktat()

    @State private var titel = ""
    @State private var wann: Wann = .heute
    @State private var tage: Set<Int> = []
    @State private var mitUhrzeit = false
    @State private var uhrzeit = Calendar.current.date(bySettingHour: 9, minute: 0, second: 0, of: .now) ?? .now
    @State private var nerven = true

    enum Wann: String, CaseIterable, Identifiable {
        case heute = "Heute"
        case morgen = "Morgen"
        case taeglich = "Jeden Tag"
        case tage = "Bestimmte Tage"
        var id: Self { self }
    }

    private var kannSpeichern: Bool {
        !titel.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && (wann != .tage || !tage.isEmpty)
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 22) {
                    // Was?
                    VStack(alignment: .leading, spacing: 10) {
                        Text("Was möchtest du machen?").font(.title2.bold())
                        TextField("z.B. Oma anrufen", text: $titel, axis: .vertical)
                            .font(.system(size: 26))
                            .lineLimit(1...4)
                            .padding()
                            .background(RoundedRectangle(cornerRadius: 16).fill(Color(.secondarySystemBackground)))

                        GrosserKnopf(titel: diktat.laeuft ? "Fertig gesprochen" : "Sprechen",
                                     symbol: diktat.laeuft ? "stop.fill" : "mic.fill",
                                     farbe: diktat.laeuft ? .red : .orange) {
                            diktat.umschalten()
                        }
                        if diktat.laeuft {
                            Text("Ich höre zu …").font(.title3).foregroundStyle(.secondary)
                        }
                        if let fehler = diktat.fehler {
                            Text(fehler).font(.title3).foregroundStyle(.red)
                        }
                    }

                    // Wann?
                    VStack(alignment: .leading, spacing: 10) {
                        Text("Wann?").font(.title2.bold())
                        LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 10) {
                            ForEach(Wann.allCases) { option in
                                AuswahlKnopf(titel: option.rawValue, gewaehlt: wann == option) {
                                    wann = option
                                }
                            }
                        }
                        if wann == .tage {
                            HStack(spacing: 6) {
                                ForEach(Datum.wochentagNamen, id: \.nummer) { t in
                                    AuswahlKnopf(titel: t.kurz, gewaehlt: tage.contains(t.nummer), klein: true) {
                                        if tage.contains(t.nummer) { tage.remove(t.nummer) } else { tage.insert(t.nummer) }
                                    }
                                }
                            }
                        }
                    }

                    // Uhrzeit
                    VStack(alignment: .leading, spacing: 10) {
                        Toggle(isOn: $mitUhrzeit) {
                            Text("Mit Uhrzeit erinnern").font(.title2.bold())
                        }
                        if mitUhrzeit {
                            DatePicker("Uhrzeit", selection: $uhrzeit, displayedComponents: .hourAndMinute)
                                .datePickerStyle(.wheel)
                                .labelsHidden()
                                .environment(\.locale, Locale(identifier: "de_DE"))
                                .frame(maxWidth: .infinity)
                            Toggle(isOn: $nerven) {
                                VStack(alignment: .leading) {
                                    Text("Nachhaken").font(.title3.bold())
                                    Text("Alle 30 Minuten nochmal erinnern, bis es abgehakt ist")
                                        .font(.body).foregroundStyle(.secondary)
                                }
                            }
                        }
                    }

                    GrosserKnopf(titel: "Speichern", symbol: "checkmark", farbe: kannSpeichern ? .green : .gray) {
                        speichern()
                    }
                    .disabled(!kannSpeichern)
                    .padding(.top, 6)
                }
                .padding()
            }
            .navigationTitle("Neue Aufgabe")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Abbrechen") { schliessen() }.font(.title3)
                }
            }
        }
        .onChange(of: diktat.text) { _, neu in
            if !neu.isEmpty { titel = neu }
        }
        .task {
            if startMitSprache { await diktat.start() }
        }
        .onDisappear { diktat.stopp() }
    }

    private func speichern() {
        diktat.stopp()
        let wiederholung: Wiederholung
        switch wann {
        case .heute: wiederholung = .einmal(tag: Datum.key(.now))
        case .morgen: wiederholung = .einmal(tag: Datum.key(Datum.morgen))
        case .taeglich: wiederholung = .taeglich
        case .tage: wiederholung = .wochentage(tage.sorted())
        }
        let teile = Calendar.current.dateComponents([.hour, .minute], from: uhrzeit)
        let aufgabe = Aufgabe(
            titel: titel.trimmingCharacters(in: .whitespacesAndNewlines),
            stunde: mitUhrzeit ? teile.hour : nil,
            minute: mitUhrzeit ? teile.minute : nil,
            wiederholung: wiederholung,
            nerven: mitUhrzeit && nerven
        )
        store.hinzufuegen(aufgabe)
        schliessen()
    }
}

struct AuswahlKnopf: View {
    let titel: String
    let gewaehlt: Bool
    var klein = false
    let aktion: () -> Void

    var body: some View {
        Button(action: aktion) {
            Text(titel)
                .font(.system(size: klein ? 18 : 22, weight: .semibold))
                .minimumScaleFactor(0.7)
                .lineLimit(1)
                .frame(maxWidth: .infinity, minHeight: klein ? 48 : 60)
                .foregroundStyle(gewaehlt ? .white : .primary)
                .background(RoundedRectangle(cornerRadius: 14).fill(gewaehlt ? Color.blue : Color(.secondarySystemBackground)))
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(gewaehlt ? .isSelected : [])
    }
}
