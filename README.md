# MamaHelfer – kostenlos aufs iPhone bringen

Stufe 1: Heute-Liste, Routinen (z.B. Tabletten, Müll), Erinnerungen die nachhaken bis abgehakt, Diktieren, Termine aus dem iPhone-Kalender.
Alles bleibt auf dem iPhone. Kein Konto, keine Kosten.

## Was du brauchst
- Deinen Mac mit **Xcode** (kostenlos im Mac App Store)
- Deine normale **Apple-ID** (kein bezahltes Entwicklerkonto nötig)
- Mamas iPhone mit **iOS 17 oder neuer** und ein Kabel

## 1. Projekt anlegen (einmalig, ca. 5 Minuten)
1. Xcode öffnen → **Create New Project…** → **iOS** → **App** → Weiter.
2. Ausfüllen:
   - Product Name: `MamaHelfer`
   - Team: **Add Account…** und mit deiner Apple-ID anmelden, dann „(Dein Name) (Personal Team)“ wählen
   - Organization Identifier: z.B. `de.deinname` (egal, muss nur eindeutig sein)
   - Interface: **SwiftUI**, Language: **Swift**, Storage: **None**, Tests aus
3. Speicherort wählen → Create.
4. Im Finder den neuen Ordner `MamaHelfer/MamaHelfer` öffnen (da liegen `ContentView.swift` und `MamaHelferApp.swift`).
   - **Diese beiden Dateien löschen.**
   - Alle `.swift`-Dateien aus diesem Paket (Ordner `MamaHelfer`) dort hineinkopieren. `Assets.xcassets` bleibt.
   - Xcode übernimmt die Dateien automatisch. Falls nicht: Dateien in die linke Seitenleiste in den Ordner `MamaHelfer` ziehen, „Copy items if needed“ an.

## 2. Berechtigungen eintragen
In Xcode links ganz oben auf das blaue Projekt **MamaHelfer** klicken → unter TARGETS **MamaHelfer** → Reiter **Info**.
Bei „Custom iOS Target Properties“ mit dem **+** diese drei Zeilen hinzufügen (Name auswählen, rechts den Text eintragen):

| Key | Text |
|---|---|
| Privacy - Microphone Usage Description | Damit du Aufgaben einsprechen kannst. |
| Privacy - Speech Recognition Usage Description | Damit deine Sprache in Text umgewandelt wird. |
| Privacy - Calendars Full Access Usage Description | Damit deine Termine von heute angezeigt werden. |

Dann im Reiter **General** bei **Minimum Deployments** iOS **17.0** einstellen.

## 3. Aufs iPhone installieren
1. Mamas iPhone per Kabel an den Mac, entsperren, „Diesem Computer vertrauen“.
2. Am iPhone: **Einstellungen → Datenschutz & Sicherheit → Entwicklermodus** einschalten (iPhone startet neu).
3. In Xcode oben in der Mitte das iPhone als Ziel auswählen und auf **▶︎ (Play)** klicken.
4. Beim ersten Mal: Am iPhone **Einstellungen → Allgemein → VPN & Geräteverwaltung** → deine Apple-ID → **Vertrauen**. Dann nochmal ▶︎.
5. Beim ersten Öffnen nach Mitteilungen, Kalender, Mikrofon fragen lassen und jeweils **Erlauben**.

## Wichtig: alle 7 Tage neu installieren
Mit kostenloser Apple-ID läuft die App nach **7 Tagen** ab (sie öffnet dann nicht mehr). Einfach iPhone anstecken und in Xcode nochmal ▶︎ drücken. **Mamas Aufgaben bleiben dabei erhalten.**
Tipp: In Xcode unter **Window → Devices and Simulators** beim iPhone „Connect via network“ anhaken, dann klappt das auch ohne Kabel, wenn beide im selben WLAN sind.

## So funktioniert die App
- **Heute**: Datum groß oben, Termine aus dem Kalender, darunter die Aufgaben. Antippen = abgehakt (nochmal tippen = rückgängig).
- **Sprechen** (orange): Aufgabe einsprechen, „Wann?“ wählen, Speichern.
- **Neu** (blau): dasselbe zum Tippen.
- **Jeden Tag / Bestimmte Tage**: für Routinen wie Tabletten oder Müll.
- **Nachhaken**: Erinnerung zur Uhrzeit und danach alle 30 Minuten (bis zu 4-mal), bis abgehakt.
- Einmalige Aufgaben, die nicht erledigt wurden, bleiben am nächsten Tag stehen („Noch von vorher“).
- Oben rechts (Listen-Symbol): alle Aufgaben sehen und löschen (nach links wischen).
- Zum Start sind zwei Beispiele drin (Tabletten 8 Uhr, Müll dienstags 18 Uhr). Einfach löschen oder anpassen.

## Nächste Stufen
2. KI-Hilfe per Sprache mit großem Anruf-Knopf (Lia / Bruder), Briefe fotografieren und erklären lassen, große Aufgaben in Schritte zerlegen
3. Nachricht an Lia/Bruder, wenn Wichtiges liegen bleibt, Einkaufsliste, Morgen-Überblick, Erfolgsmeldung am Abend
