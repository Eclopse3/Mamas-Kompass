// Mamas Kompass – kleiner Server für die KI-Hilfe (Cloudflare Worker, kostenlos).
// Der KI-Schlüssel liegt nur hier als Geheimnis, nie in der App.
//
// Einstellungen (Cloudflare → Worker → Settings → Variables and Secrets):
//   OPENROUTER_API_KEY  (Secret, Pflicht)   Schlüssel von openrouter.ai
//   ALLOWED_ORIGIN      (Text, empfohlen)   z.B. https://eclopse3.github.io
//   GEMINI_API_KEY      (Secret, optional)  Ersatz, wenn OpenRouter gerade nicht kann
//   GEMINI_MODEL        (Text, optional)    Standard: gemini-2.5-flash

const MODELLE = ["openrouter/free"]; // OpenRouter wählt automatisch ein freies Modell, das passt
const MAX_BILD = 3_000_000;          // ca. 3 MB als Text (Base64)

const ANLEITUNG = `Du bist "Kompass", ein geduldiger, warmherziger Helfer für eine ältere Frau in Deutschland, die mit Technik und Organisation Mühe hat.
Regeln:
- Sprich sie mit "du" an. Schreib einfaches Deutsch, kurze Sätze, keine Fachwörter, keine Listen-Zeichen, kein Markdown.
- Höchstens 5 kurze Sätze. Lieber konkret als vollständig.
- Wenn es um Geld, Verträge, Bankdaten, Behörden, rechtliche Fristen, Gesundheitsentscheidungen oder um etwas geht, das sie allein wahrscheinlich nicht schafft: sag freundlich, dass sie dafür eine der Vertrauenspersonen anrufen soll, und setze "helfer".
- Bei Verdacht auf Betrug (Zahlungsaufforderung per SMS/Mail, Links, "Enkeltrick", Gewinnversprechen): warne klar, nichts anklicken, nichts bezahlen, Vertrauensperson anrufen.
- Bei einem Notfall (Atemnot, Brustschmerz, Sturz, Feuer): sag zuerst "Ruf sofort 112 an." und setze "notfall": true.
- Erfinde nichts. Wenn du etwas auf einem Foto nicht lesen kannst, sag das.
Antworte NUR mit einem JSON-Objekt, ohne Text davor oder danach:
{"antwort": "...", "schritte": ["...", "..."], "helfer": "Name oder null", "frist": "JJJJ-MM-TT oder null", "frist_text": "kurz, was bis dahin zu tun ist, oder null", "notfall": false}`;

const MODUS = {
  frage: "Beantworte ihre Frage. 'schritte' nur, wenn eine Anleitung hilft (höchstens 6), sonst [].",
  foto: "Sie hat ein Foto gemacht, meist von einem Brief. Erkläre: Von wem ist es? Was wollen die? Muss sie etwas tun, und bis wann? Trage ein Datum, bis zu dem etwas zu erledigen ist, in 'frist' ein. In 'schritte' die nächsten kleinen Schritte (höchstens 5).",
  zerlegen: "Sie nennt eine Aufgabe, die ihr zu groß vorkommt. Zerlege sie in 3 bis 7 sehr kleine, konkrete Schritte, die jeweils nur ein paar Minuten dauern. Jeder Schritt höchstens 8 Wörter. 'antwort' ist ein kurzer, ermutigender Satz."
};

export default {
  async fetch(request, env) {
    const herkunft = request.headers.get("Origin") || "";
    const erlaubt = !env.ALLOWED_ORIGIN || env.ALLOWED_ORIGIN.split(",").map(s => s.trim()).includes(herkunft);
    const cors = {
      "Access-Control-Allow-Origin": erlaubt && herkunft ? herkunft : "null",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    };
    const json = (daten, status = 200) => new Response(JSON.stringify(daten), { status, headers: { ...cors, "Content-Type": "application/json; charset=utf-8" } });

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const pfad = new URL(request.url).pathname;
    if (request.method === "GET" && pfad === "/") return json({ ok: true, name: "Mamas Kompass Server" });
    if (!erlaubt) return json({ fehler: "Nicht erlaubt." }, 403);
    if (request.method !== "POST" || pfad !== "/ki") return json({ fehler: "Nicht gefunden." }, 404);
    if (!env.OPENROUTER_API_KEY && !env.GEMINI_API_KEY) return json({ fehler: "Auf dem Server ist noch kein KI-Schlüssel eingetragen." }, 500);

    let eingabe;
    try { eingabe = await request.json(); } catch { return json({ fehler: "Ungültige Anfrage." }, 400); }
    const modus = MODUS[eingabe.modus] ? eingabe.modus : "frage";
    const text = String(eingabe.text || "").slice(0, 2000);
    const bild = typeof eingabe.bild === "string" && eingabe.bild.startsWith("data:image/") && eingabe.bild.length < MAX_BILD ? eingabe.bild : null;
    const kontakte = (Array.isArray(eingabe.kontakte) ? eingabe.kontakte : []).map(k => String(k).slice(0, 40)).filter(Boolean).slice(0, 4);
    if (!text && !bild) return json({ fehler: "Bitte zuerst etwas sagen oder ein Foto machen." }, 400);

    const heute = new Date().toLocaleDateString("de-DE", { timeZone: "Europe/Berlin", weekday: "long", year: "numeric", month: "long", day: "numeric" });
    const system = `${ANLEITUNG}\n\nHeute ist ${heute}.\nVertrauenspersonen, die sie anrufen kann: ${kontakte.length ? kontakte.join(", ") : "keine eingetragen"}. Für "helfer" nur einen dieser Namen verwenden.\nAufgabe: ${MODUS[modus]}`;
    const nachrichten = [
      { role: "system", content: system },
      { role: "user", content: bild ? [{ type: "text", text: text || "Was ist das? Was muss ich tun?" }, { type: "image_url", image_url: { url: bild } }] : text }
    ];

    const fehler = [];
    if (env.OPENROUTER_API_KEY) {
      for (const modell of MODELLE) {
        for (let versuch = 0; versuch < 2; versuch++) {
          try {
            const roh = await openrouter(env.OPENROUTER_API_KEY, modell, nachrichten);
            return json(auswerten(roh, kontakte));
          } catch (e) { fehler.push(`${modell}: ${e.message}`); }
        }
      }
    }
    if (env.GEMINI_API_KEY) {
      try {
        const roh = await gemini(env.GEMINI_API_KEY, env.GEMINI_MODEL || "gemini-2.5-flash", system, text, bild);
        return json(auswerten(roh, kontakte));
      } catch (e) { fehler.push(`gemini: ${e.message}`); }
    }
    console.log("KI nicht erreichbar", fehler);
    return json({ fehler: "Die KI ist gerade nicht erreichbar. Bitte gleich nochmal versuchen." }, 503);
  }
};

async function openrouter(schluessel, modell, nachrichten) {
  const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { "Authorization": `Bearer ${schluessel}`, "Content-Type": "application/json", "X-Title": "Mamas Kompass" },
    body: JSON.stringify({ model: modell, messages: nachrichten, temperature: 0.3, max_tokens: 900 })
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const d = await r.json();
  const inhalt = d?.choices?.[0]?.message?.content;
  if (!inhalt) throw new Error(d?.error?.message || "leere Antwort");
  return inhalt;
}

async function gemini(schluessel, modell, system, text, bild) {
  const teile = [{ text: text || "Was ist das? Was muss ich tun?" }];
  if (bild) {
    const [kopf, daten] = bild.split(",");
    teile.push({ inline_data: { mime_type: kopf.slice(5, kopf.indexOf(";")), data: daten } });
  }
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modell)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": schluessel },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: teile }], generationConfig: { temperature: 0.3, maxOutputTokens: 900 } })
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const d = await r.json();
  const inhalt = d?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("");
  if (!inhalt) throw new Error("leere Antwort");
  return inhalt;
}

// Macht aus der KI-Antwort ein sauberes Objekt, auch wenn das Modell kein perfektes JSON liefert.
function auswerten(roh, kontakte) {
  let o = null;
  const start = roh.indexOf("{"), ende = roh.lastIndexOf("}");
  if (start >= 0 && ende > start) {
    try { o = JSON.parse(roh.slice(start, ende + 1)); } catch { o = null; }
  }
  if (!o || typeof o !== "object") o = { antwort: roh.replace(/[*#`_>]/g, "").trim() };
  const str = (x, n) => typeof x === "string" && x.trim() && x.trim().toLowerCase() !== "null" ? x.trim().slice(0, n) : null;
  const helfer = str(o.helfer, 40);
  const frist = str(o.frist, 10);
  return {
    antwort: str(o.antwort, 1500) || "Das habe ich leider nicht verstanden. Magst du es nochmal anders sagen?",
    schritte: Array.isArray(o.schritte) ? o.schritte.map(s => str(s, 200)).filter(Boolean).slice(0, 8) : [],
    helfer: helfer && kontakte.some(k => k.toLowerCase() === helfer.toLowerCase()) ? kontakte.find(k => k.toLowerCase() === helfer.toLowerCase()) : null,
    frist: frist && /^\d{4}-\d{2}-\d{2}$/.test(frist) ? frist : null,
    frist_text: str(o.frist_text, 200),
    notfall: o.notfall === true
  };
}
