{
  // ---------- Speichern (nur auf diesem Handy) ----------
  const SCHLUESSEL = "meintag.v1";
  const leer = () => ({ aufgaben: [], kontakte: [{ name: "Lia", nummer: "" }, { name: "", nummer: "" }], wecker: {} });

  let daten = laden();

  function laden() {
    try {
      const roh = localStorage.getItem(SCHLUESSEL);
      if (roh) return Object.assign(leer(), JSON.parse(roh));
    } catch (e) { /* weiter mit Beispielen */ }
    const d = leer();
    d.aufgaben = [
      { id: neueId(), titel: "Tabletten nehmen", zeit: "08:00", wdh: { art: "taeglich" }, nerven: true, erledigt: [] },
      { id: neueId(), titel: "Müll rausbringen", zeit: "18:00", wdh: { art: "tage", tage: [2] }, nerven: true, erledigt: [] }
    ];
    return d;
  }
  function speichern() {
    try { localStorage.setItem(SCHLUESSEL, JSON.stringify(daten)); } catch (e) { /* Speicher voll oder gesperrt */ }
  }
  function neueId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  // ---------- Datum ----------
  const zwei = n => String(n).padStart(2, "0");
  const key = d => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
  const plusTage = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const WT = [[1, "Mo"], [2, "Di"], [3, "Mi"], [4, "Do"], [5, "Fr"], [6, "Sa"], [0, "So"]];
  const datumText = d => d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });

  // ---------- Regeln ----------
  function faellig(a, tag) {
    const k = key(tag);
    if (a.wdh.art === "einmal") {
      if (a.wdh.tag === k) return true;
      if (a.wdh.tag < k) return a.erledigt.length === 0 || a.erledigt.includes(k); // bleibt stehen bis erledigt
      return false;
    }
    if (a.wdh.art === "taeglich") return true;
    return a.wdh.tage.includes(tag.getDay());
  }
  const erledigt = (a, tag) => a.erledigt.includes(key(tag));
  const spaet = (a, tag) => a.wdh.art === "einmal" && a.wdh.tag < key(tag);
  const minuten = a => a.zeit ? +a.zeit.slice(0, 2) * 60 + +a.zeit.slice(3) : 9999;

  function wdhText(a) {
    const h = key(new Date());
    if (a.wdh.art === "einmal") return a.wdh.tag === h ? "Heute" : a.wdh.tag === key(plusTage(new Date(), 1)) ? "Morgen" : a.wdh.tag < h ? "Noch offen" : "Einmalig";
    if (a.wdh.art === "taeglich") return "Jeden Tag";
    return WT.filter(([n]) => a.wdh.tage.includes(n)).map(([, t]) => t).join(", ");
  }

  function umschalten(id, tag) {
    const a = daten.aufgaben.find(x => x.id === id);
    if (!a) return;
    const k = key(tag);
    a.erledigt = a.erledigt.includes(k) ? a.erledigt.filter(x => x !== k) : [...a.erledigt, k];
    speichern();
    zeichneHeute();
  }

  function aufraeumen() {
    const grenze = key(plusTage(new Date(), -7));
    daten.aufgaben = daten.aufgaben.filter(a => !(a.wdh.art === "einmal" && a.erledigt.length && a.erledigt.every(k => k < grenze)));
    for (const a of daten.aufgaben) if (a.wdh.art !== "einmal") a.erledigt = a.erledigt.filter(k => k >= grenze);
    for (const k of Object.keys(daten.wecker)) if (k.split("|")[1] < grenze) delete daten.wecker[k];
    speichern();
  }

  // ---------- Hilfsfunktionen ----------
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- Ansichten ----------
  const TITEL = { heute: "Heute", hilfe: "Hilfe", alle: "Übersicht", schritt: "Hilfe" };
  let heute = new Date();

  function zeige(v) {
    if (!TITEL[v]) v = "heute";
    for (const s of document.querySelectorAll(".ansicht")) s.hidden = s.id !== "v-" + v;
    for (const a of document.querySelectorAll("#leiste a")) a.classList.toggle("an", a.dataset.v === (v === "schritt" ? "hilfe" : v));
    $("#titel").textContent = TITEL[v];
    heute = new Date();
    $("#datum").textContent = datumText(heute);
    if (v === "heute") zeichneHeute();
    if (v === "hilfe") zeichneHilfe();
    if (v === "alle") zeichneAlle();
    window.scrollTo(0, 0);
  }
  const route = () => zeige(location.hash.slice(1) || "heute");
  window.addEventListener("hashchange", route);

  // Heute
  function zeichneHeute() {
    const liste = daten.aufgaben.filter(a => faellig(a, heute)).sort((a, b) => {
      const ea = erledigt(a, heute), eb = erledigt(b, heute);
      return ea !== eb ? (ea ? 1 : -1) : minuten(a) - minuten(b);
    });
    const offen = liste.filter(a => !erledigt(a, heute)).length;
    $("#hinweis").innerHTML = !liste.length
      ? `<div class="karte">Heute ist nichts geplant.</div>`
      : !offen ? `<div class="karte gut">Alles erledigt. Super gemacht!</div>`
      : `<p class="leise">Noch ${offen} ${offen === 1 ? "Sache" : "Sachen"} zu tun. Zum Abhaken antippen.</p>`;
    $("#liste").innerHTML = liste.map(a => {
      const f = erledigt(a, heute);
      const unter = spaet(a, heute) && !f ? `<span class="spaet">Noch von vorher</span>` : a.zeit ? `<span>${esc(a.zeit)} Uhr</span>` : "";
      return `<button type="button" class="aufgabe${f ? " fertig" : ""}" data-id="${esc(a.id)}" aria-pressed="${f}">
        <i class="haken" aria-hidden="true"></i><div><b>${esc(a.titel)}</b>${unter}</div></button>`;
    }).join("");
  }
  $("#liste").addEventListener("click", e => {
    const b = e.target.closest(".aufgabe");
    if (b) umschalten(b.dataset.id, heute);
  });

  // Anruf-Knöpfe
  function anrufKnoepfe() {
    const k = daten.kontakte.filter(x => x.nummer.trim());
    if (!k.length) return `<div class="karte">Noch keine Telefonnummer eingetragen. Unten auf <b>Alle</b> tippen und eintragen.</div>`;
    return k.map(x => `<a class="gross gruen" href="tel:${esc(x.nummer.replace(/[^\d+]/g, ""))}">${esc(x.name || "Hilfe")} anrufen</a>`).join("");
  }

  // Hilfe
  function zeichneHilfe() {
    $("#anrufen").innerHTML = anrufKnoepfe();
    $("#anleitungen").innerHTML = window.ANLEITUNGEN.map((g, i) =>
      `<button type="button" class="gross anleitung" data-i="${i}" style="margin-bottom:10px">${esc(g.titel)}</button>`).join("");
  }
  $("#anleitungen").addEventListener("click", e => {
    const b = e.target.closest("[data-i]");
    if (b) starteAnleitung(+b.dataset.i);
  });

  // Schritt für Schritt
  let anl = null, schritt = 0;
  function starteAnleitung(i) { anl = window.ANLEITUNGEN[i]; schritt = 0; zeige("schritt"); zeichneSchritt(); }
  function zeichneSchritt() {
    const n = anl.schritte.length, letzter = schritt === n - 1;
    $("#s-titel").textContent = anl.titel;
    $("#s-zaehler").textContent = `Schritt ${schritt + 1} von ${n}`;
    $("#s-text").innerHTML = anl.schritte[schritt]; // eigene, feste Texte aus hilfe.js
    $("#s-zurueck").textContent = schritt === 0 ? "Übersicht" : "Zurück";
    $("#s-weiter").hidden = letzter;
    $("#s-ende").hidden = !letzter;
    $("#s-anrufen").innerHTML = `<p class="leise" style="margin-top:12px">Nicht geklappt? Ruf an:</p>` + anrufKnoepfe();
    window.scrollTo(0, 0);
  }
  $("#s-weiter").onclick = () => { schritt++; zeichneSchritt(); };
  $("#s-zurueck").onclick = () => { if (schritt === 0) zeige("hilfe"); else { schritt--; zeichneSchritt(); } };
  $("#s-ja").onclick = () => zeige("hilfe");

  // Alle
  function zeichneAlle() {
    const liste = [...daten.aufgaben].sort((a, b) => minuten(a) - minuten(b));
    $("#alle").innerHTML = liste.length ? liste.map(a => `<div class="zeile"><div><b>${esc(a.titel)}</b>
      <span class="leise">${esc([wdhText(a), a.zeit && a.zeit + " Uhr"].filter(Boolean).join(" · "))}</span></div>
      <button type="button" data-weg="${esc(a.id)}">Löschen</button></div>`).join("")
      : `<div class="karte">Noch keine Aufgaben.</div>`;
    $("#kontakte").innerHTML = daten.kontakte.map((k, i) => `
      <input aria-label="Name ${i + 1}" placeholder="Name, z.B. Lia" data-k="${i}" data-f="name" value="${esc(k.name)}">
      <input aria-label="Telefonnummer ${i + 1}" placeholder="Telefonnummer" type="tel" data-k="${i}" data-f="nummer" value="${esc(k.nummer)}">`).join("");
  }
  let wegId = null;
  $("#alle").addEventListener("click", e => {
    const b = e.target.closest("[data-weg]");
    if (!b) return;
    if (wegId !== b.dataset.weg) { // zweimal tippen zum Löschen, statt Bestätigungsfenster
      wegId = b.dataset.weg;
      b.textContent = "Sicher?";
      return;
    }
    daten.aufgaben = daten.aufgaben.filter(a => a.id !== wegId);
    wegId = null;
    speichern();
    zeichneAlle();
  });
  $("#kontakte").addEventListener("input", e => {
    const f = e.target;
    if (f.dataset.k == null) return;
    daten.kontakte[+f.dataset.k][f.dataset.f] = f.value;
    speichern();
  });
  $("#kontakte").addEventListener("submit", e => e.preventDefault());

  // ---------- Neue Aufgabe ----------
  const dNeu = $("#d-neu");
  let wann = "heute", tage = new Set();
  $("#n-tage").innerHTML = WT.map(([n, t]) => `<button type="button" data-t="${n}">${t}</button>`).join("");

  function oeffneNeu(sprechen) {
    $("#n-titel").value = "";
    wann = "heute"; tage = new Set();
    $("#n-mitzeit").checked = false;
    $("#n-zeitbox").hidden = true;
    $("#n-nerven").checked = true;
    $("#n-zeit").value = "09:00";
    $("#n-mic-info").textContent = "";
    zeichneWahl();
    dNeu.showModal();
    if (sprechen) diktat(); else $("#n-titel").focus();
  }
  function zeichneWahl() {
    for (const b of document.querySelectorAll("#n-wann button")) b.classList.toggle("an", b.dataset.w === wann);
    for (const b of document.querySelectorAll("#n-tage button")) b.classList.toggle("an", tage.has(+b.dataset.t));
    $("#n-tage").hidden = wann !== "tage";
  }
  $("#n-wann").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { wann = b.dataset.w; zeichneWahl(); } });
  $("#n-tage").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const n = +b.dataset.t; tage.has(n) ? tage.delete(n) : tage.add(n); zeichneWahl();
  });
  $("#n-mitzeit").onchange = e => { $("#n-zeitbox").hidden = !e.target.checked; };
  $("#b-neu").onclick = () => { ton(true); oeffneNeu(false); };
  $("#b-sprechen").onclick = () => { ton(true); oeffneNeu(true); };
  dNeu.addEventListener("close", stoppeDiktat);

  $("#n-speichern").onclick = () => {
    const titel = $("#n-titel").value.trim();
    if (!titel) { $("#n-mic-info").textContent = "Bitte zuerst sagen oder schreiben, was zu tun ist."; return; }
    if (wann === "tage" && !tage.size) { $("#n-mic-info").textContent = "Bitte mindestens einen Tag antippen."; return; }
    const mitZeit = $("#n-mitzeit").checked && $("#n-zeit").value;
    const wdh = wann === "heute" ? { art: "einmal", tag: key(new Date()) }
      : wann === "morgen" ? { art: "einmal", tag: key(plusTage(new Date(), 1)) }
      : wann === "taeglich" ? { art: "taeglich" } : { art: "tage", tage: [...tage] };
    daten.aufgaben.push({ id: neueId(), titel, zeit: mitZeit ? $("#n-zeit").value : null, wdh, nerven: !!mitZeit && $("#n-nerven").checked, erledigt: [] });
    speichern();
    dNeu.close();
    zeige(location.hash.slice(1) || "heute");
  };

  // ---------- Diktieren ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let erkennung = null;
  function diktat() {
    const info = $("#n-mic-info"), knopf = $("#n-mic");
    if (erkennung) { stoppeDiktat(); return; }
    if (!SR) {
      info.textContent = "Tippe ins Feld oben und dann unten auf der Tastatur auf das Mikrofon.";
      $("#n-titel").focus();
      return;
    }
    try {
      erkennung = new SR();
      erkennung.lang = "de-DE";
      erkennung.interimResults = true;
      erkennung.continuous = false;
      erkennung.onresult = e => { $("#n-titel").value = Array.from(e.results).map(r => r[0].transcript).join(" "); };
      erkennung.onerror = () => { info.textContent = "Hat nicht geklappt. Tippe ins Feld und nutze das Mikrofon auf der Tastatur."; };
      erkennung.onend = () => { erkennung = null; knopf.textContent = "Sprechen"; knopf.className = "gross orange"; if (info.textContent === "Ich höre zu …") info.textContent = ""; };
      erkennung.start();
      knopf.textContent = "Fertig gesprochen";
      knopf.className = "gross rot";
      info.textContent = "Ich höre zu …";
    } catch (e) {
      erkennung = null;
      info.textContent = "Tippe ins Feld oben und dann unten auf der Tastatur auf das Mikrofon.";
    }
  }
  function stoppeDiktat() { if (erkennung) try { erkennung.stop(); } catch (e) { erkennung = null; } }
  $("#n-mic").onclick = diktat;

  // ---------- Erinnerungen (solange die App offen ist) ----------
  const dErin = $("#d-erinnerung");
  let aktuell = null;
  const HALBE_STUNDE = 30 * 60 * 1000;

  function pruefe() {
    if (document.hidden || dErin.open || dNeu.open) return;
    const jetzt = new Date(), k = key(jetzt);
    if (key(heute) !== k) zeige(location.hash.slice(1) || "heute"); // neuer Tag
    const kandidaten = daten.aufgaben.filter(a => a.zeit && faellig(a, jetzt) && !erledigt(a, jetzt))
      .sort((a, b) => minuten(a) - minuten(b));
    for (const a of kandidaten) {
      const w = `${a.id}|${k}`;
      const basis = new Date(`${k}T${a.zeit}:00`).getTime();
      const naechste = daten.wecker[w] ?? basis;
      if (naechste === -1 || jetzt.getTime() < naechste) continue;
      aktuell = a;
      daten.wecker[w] = a.nerven ? jetzt.getTime() + HALBE_STUNDE : -1;
      speichern();
      $("#e-titel").textContent = a.titel;
      dErin.showModal();
      ton();
      return;
    }
  }
  $("#e-fertig").onclick = () => { if (aktuell) umschalten(aktuell.id, new Date()); dErin.close(); };
  $("#e-spaeter").onclick = () => {
    if (aktuell) { daten.wecker[`${aktuell.id}|${key(new Date())}`] = Date.now() + HALBE_STUNDE; speichern(); }
    dErin.close();
  };

  // Kleiner Gong. iPhone erlaubt Ton erst, nachdem einmal etwas angetippt wurde.
  let audio = null;
  function ton(nurVorbereiten) {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume();
      if (nurVorbereiten) return;
      [0, 0.35].forEach((t, i) => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.frequency.value = i ? 660 : 880;
        g.gain.setValueAtTime(0.0001, audio.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.4, audio.currentTime + t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + t + 0.6);
        o.connect(g).connect(audio.destination);
        o.start(audio.currentTime + t);
        o.stop(audio.currentTime + t + 0.65);
      });
    } catch (e) { /* kein Ton möglich */ }
  }
  document.addEventListener("click", () => ton(true), { once: true });

  // ---------- Start ----------
  aufraeumen();
  route();
  setInterval(pruefe, 20000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { route(); pruefe(); } });
  setTimeout(pruefe, 1500);

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
