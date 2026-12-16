# Mamas Kompass – Organizer für Mama

Eine einfache Website mit großen Knöpfen, die man auf dem iPhone wie eine App auf den Homescreen legt. Kostenlos über GitHub Pages, nichts muss neu installiert werden: Änderungen im Repo sind automatisch beim nächsten Öffnen da.

## Was drin ist (Stufe 1)
- **Heute**: Aufgaben für heute, antippen zum Abhaken. Unerledigtes bleibt am nächsten Tag stehen („Noch von vorher“).
- **Sprechen / Neu**: Aufgabe einsprechen oder tippen, dann „Heute“, „Morgen“, „Jeden Tag“ oder „Bestimmte Tage“ wählen.
- **Routinen** wie Tabletten (jeden Tag) oder Müll (dienstags).
- **Erinnerungen** mit Gong, solange die App offen ist. Mit „Nachhaken“ alle 30 Minuten wieder, bis erledigt.
- **Hilfe**: Anruf-Knöpfe (Lia, Bruder) und Schritt-für-Schritt-Anleitungen (WLAN, Internet geht nicht, Neustart, Schrift größer, Akku, Foto schicken, Ton, Fernseher).
- **Übersicht**: alle Aufgaben löschen, Telefonnummern eintragen.

Die Daten liegen nur auf Mamas iPhone (im Browser-Speicher). Kein Konto, keine Cloud.

## Einmalig einrichten
1. **GitHub Pages einschalten**: Repo → Settings → Pages → Source „Deploy from a branch“ → Branch `main`, Ordner `/docs` → Save. Nach 1–2 Minuten steht oben die Adresse, z.B. `https://eclopse3.github.io/mamas-kompass/`.
2. **Auf Mamas iPhone**: Die Adresse in **Safari** öffnen → unten das Teilen-Zeichen (Kästchen mit Pfeil) → **Zum Home-Bildschirm** → Hinzufügen. Ab jetzt immer über das Symbol „Mamas Kompass“ öffnen.
3. In der App unten auf **Übersicht** tippen und die Telefonnummern eintragen.
4. Beim ersten „Sprechen“ fragt das iPhone nach dem Mikrofon: Erlauben. Falls Sprechen nicht geht, einfach ins Textfeld tippen und das Mikrofon auf der Tastatur nutzen.

## Grenzen von Stufe 1
- Erinnerungen kommen nur, wenn die App offen ist. Echte Push-Mitteilungen bei geschlossener App brauchen einen kleinen kostenlosen Server (geplant, siehe unten).
- Der iPhone-Kalender kann von einer Website nicht direkt gelesen werden. Lösung ebenfalls über den kleinen Server (siehe unten).

## Anpassen
- Eigene Anleitungen: in `docs/hilfe.js` einen Block `{ titel: "...", schritte: ["...", "..."] }` ergänzen.
- Nach Änderungen in `docs/sw.js` die `VERSION` hochzählen, damit das iPhone sicher die neue Version lädt.

## Nächste Stufen
2. Kleiner kostenloser Server (z.B. Cloudflare Workers): Push-Mitteilungen, iCloud-Kalender, KI-Hilfe mit kostenlosen Modellen und automatischem Wechsel, Anruf-Knopf wenn die KI sagt „frag Lia“, Briefe fotografieren und erklären, große Aufgaben in Schritte zerlegen.
3. Nachricht an Lia/Bruder, wenn Wichtiges liegen bleibt, Einkaufsliste, Morgen-Überblick, Erfolgsmeldung am Abend.
