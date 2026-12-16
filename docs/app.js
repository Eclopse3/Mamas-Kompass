{
  // ---------- Speichern (nur auf diesem Handy) ----------
  const SCHLUESSEL = "meintag.v1"; // nicht ändern, sonst sind gespeicherte Aufgaben weg
  const leer = () => ({ name: "", aufgaben: [], kontakte: [{ name: "Emilia", nummer: "" }, { name: "David", nummer: "" }], wecker: {} });

  let daten = laden();

  function laden() {
    try {
      const roh = localStorage.getItem(SCHLUESSEL);
      if (roh) {
        const d = Object.assign(leer(), JSON.parse(roh));
        // Alte Standardnamen umstellen (Lia -> Emilia, leerer zweiter Kontakt -> David)
        if (d.kontakte[0] && d.kontakte[0].name === "Lia") d.kontakte[0].name = "Emilia";
        if (d.kontakte[1] && !d.kontakte[1].name.trim()) d.kontakte[1].name = "David";
        return d;
      }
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
  const uhr = z => z ? `${+z.slice(0, 2)}:${z.slice(3)} Uhr` : "";

  function gruss() {
    const h = new Date().getHours();
    const g = h < 11 ? "Guten Morgen" : h < 18 ? "Hallo" : "Guten Abend";
    return daten.name.trim() ? `${g}, ${daten.name.trim()}` : g;
  }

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

  const LOB = ["Super gemacht!", "Prima, eins weniger!", "Klasse!", "Toll gemacht!", "Sehr gut!"];

  function umschalten(id, tag, still) {
    const a = daten.aufgaben.find(x => x.id === id);
    if (!a) return;
    const k = key(tag);
    const warFertig = a.erledigt.includes(k);
    a.erledigt = warFertig ? a.erledigt.filter(x => x !== k) : [...a.erledigt, k];
    speichern();
    zeichneHeute(warFertig ? null : id);
    if (still) return;
    if (warFertig) { toast("Wieder offen."); return; }
    const offen = daten.aufgaben.filter(x => faellig(x, tag) && !erledigt(x, tag)).length;
    toast(offen ? LOB[Math.floor(Math.random() * LOB.length)] : "Alles geschafft für heute!", "Rückgängig", () => umschalten(id, tag, true));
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
  const icon = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;

  // Kurze Meldung unten, optional mit Knopf (z.B. Rückgängig)
  let toastUhr = null;
  function toast(text, knopf, aktion) {
    const t = $("#toast"), b = $("#toast-knopf");
    $("#toast-text").textContent = text;
    b.hidden = !knopf;
    b.textContent = knopf || "";
    b.onclick = () => { t.hidden = true; if (aktion) aktion(); };
    t.hidden = false;
    t.style.animation = "none"; void t.offsetWidth; t.style.animation = "";
    clearTimeout(toastUhr);
    toastUhr = setTimeout(() => { t.hidden = true; }, knopf ? 6000 : 3000);
  }

  // ---------- Ansichten ----------
  const ANSICHTEN = ["heute", "fragen", "hilfe", "alle", "schritt"];
  let heute = new Date();

  function zeige(v) {
    if (!ANSICHTEN.includes(v)) v = "heute";
    $("#toast").hidden = true;
    for (const s of document.querySelectorAll(".ansicht")) s.hidden = s.id !== "v-" + v;
    for (const a of document.querySelectorAll("#leiste a")) {
      const an = a.dataset.v === (v === "schritt" ? "hilfe" : v);
      a.classList.toggle("an", an);
      if (an) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    }
    $("#aktion").hidden = v !== "heute";
    document.body.classList.toggle("mitaktion", v === "heute");
    heute = new Date();
    $("#titel").textContent = { heute: gruss(), fragen: "Frag mich", alle: "Übersicht" }[v] || "Hilfe";
    $("#datum").textContent = { heute: datumText(heute), fragen: "Ich helfe dir gern.", alle: "Alle Aufgaben und Einstellungen" }[v] || "Schritt für Schritt erklärt";
    if (v === "heute") zeichneHeute();
    if (v === "hilfe") zeichneHilfe();
    if (v === "fragen") zeichneFragen();
    if (v === "alle") zeichneAlle();
    window.scrollTo(0, 0);
  }
  const route = () => zeige(location.hash.slice(1) || "heute");
  window.addEventListener("hashchange", route);

  // Heute
  function zeile(a, f, naechste, frischId) {
    const unter = spaet(a, heute) && !f ? `<span class="spaet">Noch von vorher</span>` : a.zeit ? `<span>${esc(uhr(a.zeit))}</span>` : "";
    return `<button type="button" class="aufgabe${f ? " fertig" : ""}${naechste ? " naechste" : ""}${a.id === frischId ? " pop" : ""}" data-id="${esc(a.id)}" aria-pressed="${f}">
      <i class="haken" aria-hidden="true"></i><div>${naechste ? `<span class="marke">Als Nächstes</span>` : ""}<b>${esc(a.titel)}</b>${unter}</div></button>`;
  }
  function zeichneHeute(frischId) {
    const alle = daten.aufgaben.filter(a => faellig(a, heute));
    const offen = alle.filter(a => !erledigt(a, heute)).sort((a, b) => minuten(a) - minuten(b));
    const fertig = alle.filter(a => erledigt(a, heute));
    const n = alle.length, g = fertig.length;

    $("#fortschritt").innerHTML = !n
      ? `<div class="fortschritt alles"><b>Heute ist nichts geplant.</b>Genieß den Tag! Mit „Neu“ kannst du etwas dazuschreiben.</div>`
      : !offen.length ? `<div class="fortschritt alles"><b>Alles geschafft!</b>Super gemacht. Du kannst stolz auf dich sein.</div>`
      : `<div class="fortschritt"><p>${g ? `${g} von ${n} geschafft` : `Heute ${n === 1 ? "steht 1 Sache" : `stehen ${n} Sachen`} an`}</p>
         <div class="balken"><i style="width:${Math.round(g / n * 100)}%"></i></div>
         <p class="leise" style="margin:10px 0 0;font-size:18px">Zum Abhaken einfach antippen.</p></div>`;
    $("#liste").innerHTML = offen.map((a, i) => zeile(a, false, i === 0, frischId)).join("");
    $("#geschafft").innerHTML = fertig.length
      ? `<h2>Schon geschafft</h2>` + fertig.map(a => zeile(a, true, false, frischId)).join("") : "";
  }
  document.querySelector("main").addEventListener("click", e => {
    const b = e.target.closest(".aufgabe");
    if (b) umschalten(b.dataset.id, heute);
  });

  // Anruf-Knöpfe
  function anrufKnoepfe() {
    const k = daten.kontakte.filter(x => x.nummer.trim());
    if (!k.length) return `<div class="karte">Noch keine Telefonnummer eingetragen. Unten auf <b>Übersicht</b> tippen und eintragen.</div>`;
    return k.map(x => `<a class="gross gruen" href="tel:${esc(x.nummer.replace(/[^\d+]/g, ""))}">${icon("tel")}${esc(x.name || "Hilfe")} anrufen</a>`).join("");
  }

  // Hilfe
  function zeichneHilfe() {
    $("#anrufen").innerHTML = anrufKnoepfe();
    $("#anleitungen").innerHTML = window.ANLEITUNGEN.map((g, i) =>
      `<button type="button" class="gross anleitung" data-i="${i}"><span>${esc(g.titel)}</span>${icon("pfeil")}</button>`).join("");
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
    $("#s-punkte").innerHTML = anl.schritte.map((_, i) => `<i class="${i <= schritt ? "an" : ""}"></i>`).join("");
    $("#s-zaehler").textContent = `Schritt ${schritt + 1} von ${n}`;
    $("#s-text").innerHTML = anl.schritte[schritt]; // eigene, feste Texte aus hilfe.js
    $("#s-zurueck").textContent = schritt === 0 ? "Übersicht" : "Zurück";
    $("#s-weiter").textContent = schritt === n - 2 ? "Letzter Schritt" : "Weiter";
    $("#s-weiter").hidden = letzter;
    $("#s-ende").hidden = !letzter;
    $("#s-anrufen").innerHTML = anrufKnoepfe();
    window.scrollTo(0, 0);
  }
  $("#s-weiter").onclick = () => { schritt++; zeichneSchritt(); };
  $("#s-zurueck").onclick = () => { if (schritt === 0) zeige("hilfe"); else { schritt--; zeichneSchritt(); } };
  $("#s-ja").onclick = () => { zeige("hilfe"); toast("Wunderbar, gut gemacht!"); };

  // Übersicht
  function zeichneAlle() {
    const liste = [...daten.aufgaben].sort((a, b) => minuten(a) - minuten(b));
    $("#alle").innerHTML = liste.length ? liste.map(a => `<div class="zeile"><div><b>${esc(a.titel)}</b>
      <span class="leise">${esc([wdhText(a), uhr(a.zeit)].filter(Boolean).join(" · "))}</span></div>
      <button type="button" data-weg="${esc(a.id)}">Löschen</button></div>`).join("")
      : `<div class="karte">Noch keine Aufgaben.</div>`;
    $("#einstellungen").innerHTML = `
      <label for="e-name">Wie heißt du?</label>
      <input id="e-name" data-feld="name" placeholder="Dein Vorname" value="${esc(daten.name)}">
      <p class="leise">Für die Begrüßung oben.</p>
      <label>Telefonnummern für die Anruf-Knöpfe</label>` +
      daten.kontakte.map((k, i) => `
      <input aria-label="Name ${i + 1}" placeholder="Name, z.B. Emilia" data-k="${i}" data-f="name" value="${esc(k.name)}">
      <input aria-label="Telefonnummer ${i + 1}" placeholder="Telefonnummer" type="tel" data-k="${i}" data-f="nummer" value="${esc(k.nummer)}">`).join("") +
      `<p class="leise">Alles wird nur auf diesem Handy gespeichert.</p>`;
  }
  let wegId = null;
  $("#alle").addEventListener("click", e => {
    const b = e.target.closest("[data-weg]");
    if (!b) return;
    if (wegId !== b.dataset.weg) { // zweimal tippen zum Löschen, statt Bestätigungsfenster
      for (const x of document.querySelectorAll(".zeile button.sicher")) { x.classList.remove("sicher"); x.textContent = "Löschen"; }
      wegId = b.dataset.weg;
      b.classList.add("sicher");
      b.textContent = "Wirklich?";
      return;
    }
    const weg = daten.aufgaben.find(a => a.id === wegId);
    const stelle = daten.aufgaben.indexOf(weg);
    daten.aufgaben = daten.aufgaben.filter(a => a.id !== wegId);
    wegId = null;
    speichern();
    zeichneAlle();
    toast("Gelöscht.", "Rückgängig", () => { daten.aufgaben.splice(stelle, 0, weg); speichern(); zeichneAlle(); });
  });
  $("#einstellungen").addEventListener("input", e => {
    const f = e.target;
    if (f.dataset.feld === "name") daten.name = f.value;
    else if (f.dataset.k != null) daten.kontakte[+f.dataset.k][f.dataset.f] = f.value;
    speichern();
  });
  $("#einstellungen").addEventListener("submit", e => e.preventDefault());

  // ---------- Neue Aufgabe ----------
  const dNeu = $("#d-neu");
  let wann = "heute", tage = new Set(), zeit = "";
  $("#n-tage").innerHTML = WT.map(([n, t]) => `<button type="button" data-t="${n}">${t}</button>`).join("");

  function oeffneNeu(sprechen) {
    $("#n-titel").value = "";
    wann = "heute"; tage = new Set(); zeit = "";
    $("#n-nerven").checked = true;
    $("#n-zeit").value = "09:00";
    $("#n-info").textContent = "";
    zeichneWahl();
    dNeu.showModal();
    dNeu.scrollTop = 0;
    ziel = { feld: "#n-titel", knopf: "#n-mic", info: "#n-info" };
    if (sprechen) diktat(); else $("#n-titel").focus();
  }
  function zeichneWahl() {
    for (const b of document.querySelectorAll("#n-wann button")) b.classList.toggle("an", b.dataset.w === wann);
    for (const b of document.querySelectorAll("#n-tage button")) b.classList.toggle("an", tage.has(+b.dataset.t));
    for (const b of document.querySelectorAll("#n-uhr button")) b.classList.toggle("an", b.dataset.z === zeit);
    $("#n-tage").hidden = wann !== "tage";
    $("#n-zeit").hidden = zeit !== "eigen";
    $("#n-nervbox").hidden = zeit === "";
  }
  $("#n-wann").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { wann = b.dataset.w; zeichneWahl(); } });
  $("#n-tage").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const n = +b.dataset.t; tage.has(n) ? tage.delete(n) : tage.add(n); zeichneWahl();
  });
  $("#n-uhr").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { zeit = b.dataset.z; zeichneWahl(); } });
  $("#n-zu").onclick = () => dNeu.close();
  $("#b-neu").onclick = () => { ton(true); oeffneNeu(false); };
  $("#b-sprechen").onclick = () => { ton(true); oeffneNeu(true); };
  dNeu.addEventListener("close", stoppeDiktat);

  $("#n-speichern").onclick = () => {
    const titel = $("#n-titel").value.trim();
    const info = $("#n-info");
    if (!titel) { info.textContent = "Sag oder schreib oben zuerst, was du nicht vergessen möchtest."; $("#n-titel").focus(); return; }
    if (wann === "tage" && !tage.size) { info.textContent = "Tipp bitte mindestens einen Tag an."; return; }
    const z = zeit === "eigen" ? $("#n-zeit").value : zeit;
    const wdh = wann === "heute" ? { art: "einmal", tag: key(new Date()) }
      : wann === "morgen" ? { art: "einmal", tag: key(plusTage(new Date(), 1)) }
      : wann === "taeglich" ? { art: "taeglich" } : { art: "tage", tage: [...tage] };
    daten.aufgaben.push({ id: neueId(), titel, zeit: z || null, wdh, nerven: !!z && $("#n-nerven").checked, erledigt: [] });
    speichern();
    dNeu.close();
    zeige(location.hash.slice(1) || "heute");
    const wannText = { heute: "für heute", morgen: "für morgen", taeglich: "für jeden Tag", tage: "für die gewählten Tage" }[wann];
    toast(z ? `Gespeichert. Ich erinnere dich um ${uhr(z)}.` : `Gespeichert ${wannText}.`);
  };

  // ---------- Diktieren ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let erkennung = null;
  let ziel = { feld: "#n-titel", knopf: "#n-mic", info: "#n-info" };
  function micKnopf(an) {
    const k = $(ziel.knopf);
    k.className = an ? "gross haupt" : "gross gelb";
    k.querySelector("span").textContent = an ? "Fertig gesprochen" : "Sprechen";
  }
  function diktat() {
    const info = $(ziel.info), feld = $(ziel.feld);
    if (erkennung) { stoppeDiktat(); return; }
    if (!SR) {
      info.textContent = "Tipp ins Feld oben und dann unten auf der Tastatur auf das Mikrofon.";
      feld.focus();
      return;
    }
    try {
      erkennung = new SR();
      erkennung.lang = "de-DE";
      erkennung.interimResults = true;
      erkennung.continuous = false;
      erkennung.onresult = e => { feld.value = Array.from(e.results).map(r => r[0].transcript).join(" "); };
      erkennung.onerror = () => { info.textContent = "Das hat nicht geklappt. Tipp ins Feld und nutze das Mikrofon auf der Tastatur."; };
      erkennung.onend = () => {
        erkennung = null; micKnopf(false);
        if (info.textContent === "Ich höre zu …") info.textContent = feld.value ? (ziel.feld === "#n-titel" ? "Passt das so? Dann unten auf Speichern." : "Passt das so? Dann auf „Frage stellen“ tippen.") : "";
      };
      erkennung.start();
      micKnopf(true);
      info.textContent = "Ich höre zu …";
    } catch (e) {
      erkennung = null;
      info.textContent = "Tipp ins Feld oben und dann unten auf der Tastatur auf das Mikrofon.";
    }
  }
  function stoppeDiktat() { if (erkennung) try { erkennung.stop(); } catch (e) { erkennung = null; micKnopf(false); } }
  const diktatFuer = (f, k, i) => () => { if (erkennung && ziel.knopf !== k) stoppeDiktat(); ziel = { feld: f, knopf: k, info: i }; diktat(); };
  $("#n-mic").onclick = diktatFuer("#n-titel", "#n-mic", "#n-info");
  $("#f-mic").onclick = diktatFuer("#f-text", "#f-mic", "#f-info");


  // ---------- Frag mich (KI) ----------
  const SERVER = (window.KOMPASS_SERVER || "").replace(/\/$/, "");
  let letzteFrage = null;

  function zeichneFragen() {
    $("#f-info").textContent = SERVER ? "" : "Die KI ist noch nicht eingerichtet. Emilia kümmert sich darum.";
  }

  function kontaktNamen() { return daten.kontakte.filter(k => k.name.trim() && k.nummer.trim()).map(k => k.name.trim()); }

  async function fragen(modus, text, bild) {
    const info = $("#f-info");
    if (!SERVER) { info.textContent = "Die KI ist noch nicht eingerichtet. Emilia kümmert sich darum."; return; }
    if (!text && !bild) { info.textContent = "Sag oder schreib oben zuerst deine Frage."; $("#f-text").focus(); return; }
    stoppeDiktat();
    info.textContent = "";
    letzteFrage = { modus, text, bild };
    $("#f-antwort").innerHTML = "";
    $("#f-eingabe").hidden = true;
    $("#f-warten").hidden = false;
    window.scrollTo(0, 0);
    let ergebnis;
    try {
      const steuer = new AbortController();
      const uhr = setTimeout(() => steuer.abort(), 60000);
      const r = await fetch(SERVER + "/ki", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: steuer.signal,
        body: JSON.stringify({ modus, text, bild, kontakte: kontaktNamen() })
      });
      clearTimeout(uhr);
      ergebnis = await r.json().catch(() => ({ fehler: "Die Antwort war unlesbar." }));
      if (!r.ok && !ergebnis.fehler) ergebnis = { fehler: "Das hat gerade nicht geklappt." };
    } catch (e) {
      ergebnis = { fehler: navigator.onLine === false ? "Du bist gerade nicht mit dem Internet verbunden." : "Das hat gerade zu lange gedauert." };
    }
    $("#f-warten").hidden = true;
    zeigeAntwort(ergebnis);
  }

  function zeigeAntwort(e) {
    const f = letzteFrage || {};
    const fragezeile = f.bild ? `<img class="foto" src="${f.bild}" alt="Dein Foto">` : f.text ? `<p class="frage">„${esc(f.text)}“</p>` : "";
    if (e.fehler) {
      $("#f-antwort").innerHTML = `<div class="antwort">${fragezeile}<b>${esc(e.fehler)}</b></div>
        <div class="antwort-knoepfe"><button type="button" class="gross haupt" data-ki="nochmal">Nochmal versuchen</button>
        <button type="button" class="gross hell" data-ki="neu">Neue Frage</button>${anrufKnoepfe()}</div>`;
      return;
    }
    const k = e.helfer ? daten.kontakte.find(x => x.name.trim().toLowerCase() === e.helfer.toLowerCase() && x.nummer.trim()) : null;
    const nr = k ? k.nummer.replace(/[^\d+]/g, "") : "";
    const fristDatum = e.frist ? new Date(e.frist + "T12:00:00") : null;
    $("#f-antwort").innerHTML = `
      <div class="antwort${e.notfall ? " notfall" : ""}">${fragezeile}
        <div>${esc(e.antwort).replace(/\n/g, "<br>")}</div>
        ${e.schritte.length ? `<ol>${e.schritte.map(s => `<li>${esc(s)}</li>`).join("")}</ol>` : ""}
      </div>
      <div class="antwort-knoepfe">
        ${e.notfall ? `<a class="gross rot" href="tel:112">${icon("tel")}112 anrufen</a>` : ""}
        ${k ? `<p class="hinweis-lia">Dabei hilft dir am besten ${esc(k.name)}.</p><a class="gross gruen" href="tel:${esc(nr)}">${icon("tel")}${esc(k.name)} anrufen</a>` : ""}
        ${fristDatum ? `<button type="button" class="gross haupt" data-ki="frist">Erinnerung am ${esc(fristDatum.toLocaleDateString("de-DE", { day: "numeric", month: "long" }))} anlegen</button>` : ""}
        ${e.schritte.length && (f.modus === "zerlegen" || f.modus === "foto") ? `<button type="button" class="gross haupt" data-ki="schritte">Schritte als Aufgaben für heute</button>` : ""}
        <button type="button" class="gross hell" data-ki="neu">Neue Frage</button>
      </div>`;
    $("#f-antwort").dataset.antwort = JSON.stringify(e);
  }

  $("#f-antwort").addEventListener("click", ev => {
    const b = ev.target.closest("[data-ki]");
    if (!b) return;
    const was = b.dataset.ki;
    const e = JSON.parse($("#f-antwort").dataset.antwort || "{}");
    if (was === "neu") { $("#f-antwort").innerHTML = ""; $("#f-eingabe").hidden = false; $("#f-text").value = ""; $("#f-foto").value = ""; window.scrollTo(0, 0); return; }
    if (was === "nochmal" && letzteFrage) { fragen(letzteFrage.modus, letzteFrage.text, letzteFrage.bild); return; }
    if (was === "frist" && e.frist) {
      const titel = e.frist_text || "Frist aus dem Brief";
      daten.aufgaben.push({ id: neueId(), titel, zeit: "09:00", wdh: { art: "einmal", tag: e.frist }, nerven: true, erledigt: [] });
      // Schon 3 Tage vorher daran denken, wenn möglich
      const vorher = plusTage(new Date(e.frist + "T12:00:00"), -3);
      if (key(vorher) > key(new Date())) daten.aufgaben.push({ id: neueId(), titel: "Bald fällig: " + titel, zeit: "10:00", wdh: { art: "einmal", tag: key(vorher) }, nerven: false, erledigt: [] });
      speichern();
      b.disabled = true; b.textContent = "Erinnerung ist eingetragen";
      toast("Gemacht. Ich erinnere dich rechtzeitig.");
    }
    if (was === "schritte" && e.schritte) {
      for (const s of e.schritte) daten.aufgaben.push({ id: neueId(), titel: s, zeit: null, wdh: { art: "einmal", tag: key(new Date()) }, nerven: false, erledigt: [] });
      speichern();
      b.disabled = true; b.textContent = "Steht jetzt bei Heute";
      toast(`${e.schritte.length} kleine Schritte stehen jetzt bei Heute.`);
    }
  });

  $("#f-senden").onclick = () => fragen("frage", $("#f-text").value.trim());
  $("#f-zerlegen").onclick = () => {
    const t = $("#f-text").value.trim();
    if (!t) { $("#f-info").textContent = "Sag oder schreib oben zuerst, was du vorhast, z.B. „Wohnzimmer aufräumen“."; $("#f-text").focus(); return; }
    fragen("zerlegen", t);
  };
  $("#f-foto").addEventListener("change", async e => {
    const datei = e.target.files && e.target.files[0];
    if (!datei) return;
    try { fragen("foto", $("#f-text").value.trim(), await verkleinern(datei)); }
    catch { $("#f-info").textContent = "Das Foto konnte ich nicht öffnen. Versuch es bitte nochmal."; }
  });

  // Foto kleiner machen, damit es schnell verschickt ist
  function verkleinern(datei) {
    return new Promise((ok, nein) => {
      const url = URL.createObjectURL(datei), img = new Image();
      img.onload = () => {
        const max = 1400, f = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * f); c.height = Math.round(img.height * f);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        ok(c.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => { URL.revokeObjectURL(url); nein(new Error("Bild")); };
      img.src = url;
    });
  }

  // ---------- Erinnerungen (solange die App offen ist) ----------
  const dErin = $("#d-erinnerung");
  let aktuell = null;
  const HALBE_STUNDE = 30 * 60 * 1000;

  function pruefe() {
    if (document.hidden || dErin.open || dNeu.open) return;
    const jetzt = new Date(), k = key(jetzt);
    if (key(heute) !== k) route(); // neuer Tag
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
  $("#e-fertig").onclick = () => { dErin.close(); if (aktuell) umschalten(aktuell.id, new Date()); };
  $("#e-spaeter").onclick = () => {
    if (aktuell) { daten.wecker[`${aktuell.id}|${key(new Date())}`] = Date.now() + HALBE_STUNDE; speichern(); }
    dErin.close();
    toast("Okay, ich erinnere dich in 30 Minuten nochmal.");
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
