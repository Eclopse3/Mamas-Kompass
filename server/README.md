# KI-Server für Mamas Kompass (kostenlos)

Die App fragt die KI nicht direkt, sondern über diesen kleinen Server. So bleibt der KI-Schlüssel geheim und steht nicht im öffentlichen Code.

Du brauchst zwei kostenlose Konten: **OpenRouter** (die KI) und **Cloudflare** (der Server). Dauert etwa 15 Minuten. Keine Kreditkarte nötig.

## 1. KI-Schlüssel bei OpenRouter holen
1. Auf https://openrouter.ai gehen und oben rechts **Sign in** (z.B. mit Google).
2. Oben rechts auf dein Profil → **Keys** → **Create Key**. Name: `Mamas Kompass`. Ein Limit brauchst du nicht.
3. Den Schlüssel (beginnt mit `sk-or-`) kopieren und kurz irgendwo sicher ablegen. Er wird nur einmal angezeigt.

Der Server nutzt `openrouter/free`: OpenRouter wählt automatisch ein kostenloses Modell, das gerade frei ist und das Fotos versteht, wenn eins mitgeschickt wird. Ist eins ausgelastet, versucht es der Server gleich nochmal. Kostenlose Modelle haben ein Tageslimit (laut OpenRouter niedriger als bei bezahlten Modellen). Für Mamas Fragen sollte das reichen.

**Optional, als Ersatz:** Einen kostenlosen Gemini-Schlüssel bei https://aistudio.google.com (Get API key) holen. Wenn OpenRouter gerade nicht kann, springt Gemini ein.

## 2. Server bei Cloudflare anlegen
1. Auf https://dash.cloudflare.com/sign-up kostenlos registrieren und E-Mail bestätigen.
2. Links **Compute (Workers)** → **Workers & Pages** → **Create** → **Start with Hello World!**
3. Name: `mamas-kompass` → **Deploy**.
4. **Edit code** klicken, den ganzen Beispielcode löschen und den Inhalt von [`worker.js`](worker.js) hineinkopieren → oben rechts **Deploy**.
5. Zurück zum Worker → **Settings** → **Variables and Secrets** → **Add**:
   - Type **Secret**, Name `OPENROUTER_API_KEY`, Value: dein Schlüssel von oben
   - Type **Text**, Name `ALLOWED_ORIGIN`, Value: `https://eclopse3.github.io`
   - optional Type **Secret**, Name `GEMINI_API_KEY`
   - **Deploy** klicken.
6. Oben steht die Adresse vom Server, z.B. `https://mamas-kompass.DEINNAME.workers.dev`. Wenn du sie im Browser öffnest, sollte `{"ok":true,...}` erscheinen.

## 3. App mit dem Server verbinden
In `docs/config.js` die Adresse eintragen:
```js
window.KOMPASS_SERVER = "https://mamas-kompass.DEINNAME.workers.dev";
```
Oder schick Claude einfach die Adresse, dann wird das eingetragen.

## Datenschutz
- Fragen und Fotos gehen über den Cloudflare-Server an einen KI-Anbieter. Bei kostenlosen Modellen können die Anbieter Eingaben auswerten. Deshalb in der App keine Kontonummern, PINs oder Passwörter eintippen oder fotografieren.
- Der Server speichert nichts.
