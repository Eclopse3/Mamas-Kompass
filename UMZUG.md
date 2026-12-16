# Umzug auf einen anderen GitHub-Account

Alles Wichtige liegt in diesem Repo: die App in `docs/`, der KI-Server in `server/worker.js` mit Anleitung in `server/README.md`.

## 1. Repo übertragen
1. Repo → **Settings** → ganz unten „Danger Zone“ → **Transfer ownership** → neuen Account-Namen eintragen.
2. Im neuen Account die E-Mail von GitHub öffnen und die Übertragung **annehmen**.

## 2. Website wieder einschalten
Im neuen Account: Repo → **Settings** → **Pages** → Source „Deploy from a branch“ → Branch `main`, Ordner `/docs` → **Save**.
Neue Adresse: `https://NEUERNAME.github.io/mamas-kompass/`

## 3. Cloudflare anpassen
Cloudflare → Worker `mamas-kompass` → **Settings** → **Variables and Secrets** → `ALLOWED_ORIGIN` ändern auf `https://NEUERNAME.github.io` → **Deploy**.
Der Worker selbst und seine Adresse bleiben gleich, `docs/config.js` muss nicht geändert werden.

## 4. Mamas iPhone
Die neue Adresse in Safari öffnen → Teilen → **Zum Home-Bildschirm**. Das alte Symbol löschen.
Achtung: Aufgaben, Name und Telefonnummern von der alten Adresse ziehen nicht mit um. Unter **Übersicht** neu eintragen.

## 5. Claude
Den neuen GitHub-Account mit Claude verbinden und Claude den neuen Namen sagen, damit es weiter am Repo arbeiten kann.
