import SwiftUI

@main
struct MamaHelferApp: App {
    @StateObject private var store = AufgabenStore()
    @StateObject private var kalender = Kalender()

    var body: some Scene {
        WindowGroup {
            HeuteView()
                .environmentObject(store)
                .environmentObject(kalender)
                // Schrift bleibt gross, auch wenn am iPhone kleine Schrift eingestellt ist
                .dynamicTypeSize(.large ... .accessibility3)
        }
    }
}
