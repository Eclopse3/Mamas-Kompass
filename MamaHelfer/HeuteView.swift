import SwiftUI

/// Der Hauptbildschirm: Was steht heute an?
struct HeuteView: View {
    @EnvironmentObject private var store: AufgabenStore
    @EnvironmentObject private var kalender: Kalender
    @Environment(\.scenePhase) private var phase

    @State private var heute = Date()
    @State private var neu: NeuModus?
    @State private var zeigEinstellungen = false

    var body: some View {
        let liste = store.fuerTag(heute)
        let offen = liste.filter { !$0.istErledigt(an: heute) }.count

        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    Text(Datum.ueberschrift(heute))
                        .font(.system(size: 34, weight: .bold))
                        .padding(.bottom, 4)

                    if !kalender.termine.isEmpty {
                        Text("Termine").font(.title2.bold())
                        ForEach(kalender.termine) { TerminZeile(termin: $0) }
                    }

                    Text("Zu tun").font(.title2.bold()).padding(.top, 8)

                    if liste.isEmpty {
                        Hinweis(symbol: "sun.max.fill", farbe: .orange,
                                text: "Heute ist nichts geplant.")
                    } else if offen == 0 {
                        Hinweis(symbol: "star.fill", farbe: .green,
                                text: "Alles erledigt! Super gemacht.")
                    }

                    ForEach(liste) { aufgabe in
                        AufgabeZeile(aufgabe: aufgabe, tag: heute) {
                            withAnimation { store.umschalten(aufgabe, tag: heute) }
                        }
                    }
                }
                .padding()
                .padding(.bottom, 20)
            }
            .safeAreaInset(edge: .bottom) {
                HStack(spacing: 12) {
                    GrosserKnopf(titel: "Sprechen", symbol: "mic.fill", farbe: .orange) {
                        neu = .sprechen
                    }
                    GrosserKnopf(titel: "Neu", symbol: "plus", farbe: .blue) {
                        neu = .tippen
                    }
                }
                .padding(.horizontal)
                .padding(.vertical, 10)
                .background(.bar)
            }
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        zeigEinstellungen = true
                    } label: {
                        Image(systemName: "list.bullet")
                            .font(.title2)
                            .accessibilityLabel("Alle Aufgaben")
                    }
                }
            }
            .sheet(item: $neu) { modus in
                NeueAufgabeView(startMitSprache: modus == .sprechen)
            }
            .sheet(isPresented: $zeigEinstellungen) {
                AlleAufgabenView()
            }
        }
        .task {
            Erinnerungen.erlaubnisAnfragen()
            store.planen()
            await kalender.laden()
        }
        .onChange(of: phase) { _, neuePhase in
            if neuePhase == .active {
                heute = Date()
                store.planen()
                Task { await kalender.laden() }
            }
        }
    }
}

enum NeuModus: Identifiable {
    case tippen, sprechen
    var id: Self { self }
}

struct AufgabeZeile: View {
    let aufgabe: Aufgabe
    let tag: Date
    let aktion: () -> Void

    var body: some View {
        let erledigt = aufgabe.istErledigt(an: tag)
        Button(action: aktion) {
            HStack(spacing: 16) {
                Image(systemName: erledigt ? "checkmark.circle.fill" : "circle")
                    .font(.system(size: 44))
                    .foregroundStyle(erledigt ? Color.green : Color.secondary)
                VStack(alignment: .leading, spacing: 4) {
                    Text(aufgabe.titel)
                        .font(.system(size: 24, weight: .semibold))
                        .strikethrough(erledigt)
                        .foregroundStyle(erledigt ? .secondary : .primary)
                        .multilineTextAlignment(.leading)
                    if aufgabe.istUeberfaellig(an: tag) && !erledigt {
                        Text("Noch von vorher").font(.title3).foregroundStyle(.red)
                    } else if let zeit = aufgabe.uhrzeitText {
                        Text(zeit).font(.title3).foregroundStyle(.secondary)
                    }
                }
                Spacer(minLength: 0)
            }
            .padding()
            .frame(maxWidth: .infinity, minHeight: 80, alignment: .leading)
            .background(RoundedRectangle(cornerRadius: 18).fill(erledigt ? Color.green.opacity(0.12) : Color(.secondarySystemBackground)))
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .sensoryFeedback(.success, trigger: erledigt) { _, neu in neu }
        .accessibilityLabel("\(aufgabe.titel), \(erledigt ? "erledigt" : "offen")")
    }
}

struct TerminZeile: View {
    let termin: Termin

    var body: some View {
        HStack(spacing: 16) {
            Image(systemName: "calendar")
                .font(.system(size: 32))
                .foregroundStyle(.purple)
                .frame(width: 44)
            VStack(alignment: .leading, spacing: 4) {
                Text(termin.titel).font(.system(size: 22, weight: .semibold))
                Text(termin.zeitText).font(.title3).foregroundStyle(.secondary)
            }
            Spacer(minLength: 0)
        }
        .padding()
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(RoundedRectangle(cornerRadius: 18).fill(Color.purple.opacity(0.1)))
    }
}

struct Hinweis: View {
    let symbol: String
    let farbe: Color
    let text: String

    var body: some View {
        HStack(spacing: 14) {
            Image(systemName: symbol).font(.system(size: 34)).foregroundStyle(farbe)
            Text(text).font(.system(size: 22, weight: .medium))
        }
        .padding()
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(RoundedRectangle(cornerRadius: 18).fill(farbe.opacity(0.12)))
    }
}

struct GrosserKnopf: View {
    let titel: String
    let symbol: String
    let farbe: Color
    let aktion: () -> Void

    var body: some View {
        Button(action: aktion) {
            Label(titel, systemImage: symbol)
                .font(.system(size: 24, weight: .bold))
                .frame(maxWidth: .infinity, minHeight: 64)
                .foregroundStyle(.white)
                .background(RoundedRectangle(cornerRadius: 18).fill(farbe))
        }
        .buttonStyle(.plain)
    }
}
