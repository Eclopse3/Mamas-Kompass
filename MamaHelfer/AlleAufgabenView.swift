import SwiftUI

/// Liste aller Aufgaben und Routinen, zum Löschen.
struct AlleAufgabenView: View {
    @EnvironmentObject private var store: AufgabenStore
    @Environment(\.dismiss) private var schliessen

    var body: some View {
        NavigationStack {
            List {
                if store.aufgaben.isEmpty {
                    Text("Noch keine Aufgaben.").font(.title3)
                }
                ForEach(store.aufgaben) { a in
                    VStack(alignment: .leading, spacing: 4) {
                        Text(a.titel).font(.system(size: 22, weight: .semibold))
                        Text([a.wiederholungText, a.uhrzeitText].compactMap { $0 }.joined(separator: " · "))
                            .font(.title3)
                            .foregroundStyle(.secondary)
                    }
                    .padding(.vertical, 6)
                }
                .onDelete { stellen in
                    store.loeschen(stellen.map { store.aufgaben[$0].id })
                }
            }
            .navigationTitle("Alle Aufgaben")
            .toolbar {
                ToolbarItem(placement: .topBarLeading) { EditButton().font(.title3) }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Fertig") { schliessen() }.font(.title3.bold())
                }
            }
            .safeAreaInset(edge: .bottom) {
                Text("Zum Löschen nach links wischen.")
                    .font(.body)
                    .foregroundStyle(.secondary)
                    .padding()
            }
        }
    }
}
