/**
 * Familienbuch von Personal Coach Aaron, die eigene App für Coaching Kunden.
 *
 * Kein Server, kein Konto, keine Anmeldung. Alles, was ein Kunde einstellt,
 * bleibt im Speicher seines Geräts. Die Ansicht liegt in `js/familienbuch.js`
 * und ist dieselbe wie in daevo.
 */
import { KONFIG } from "./config.js";
import { familienbuchStarten } from "./js/familienbuch.js";

const SCHLUESSEL = "familienbuch.stand";

function lesen() {
  try { return JSON.parse(localStorage.getItem(SCHLUESSEL) || "null"); } catch { return null; }
}
function schreiben(stand) {
  // Ohne Speicher (privates Fenster) läuft das Buch weiter, nur ohne Gedächtnis.
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(stand)); } catch { /* ignoriert */ }
}

let toastTimer = 0;
function toast(text) {
  const el = document.getElementById("toast");
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const kopf = `<div class="marke"><img src="./brand/logo-mark.png" alt="" width="64" height="40">
  <div><b>${esc(KONFIG.name)}</b><small>${esc(KONFIG.buch)}</small></div></div>`;

const wurzel = document.createElement("div");
wurzel.className = "fb-auto";
document.getElementById("buch").appendChild(wurzel);

const buch = familienbuchStarten({
  wurzel, lesen, schreiben, toast, kopf,
  bild: (id) => `./img/rezepte/${id}.jpg`,
  coaching: KONFIG.coaching?.url ? KONFIG.coaching : null,
});

// Zurück-Geste: ein offenes Blatt schliessen, bevor die Seite verlassen wird.
history.replaceState({ buch: 0 }, "");
addEventListener("popstate", () => { buch.zurueck(); });

/*
 * Installhinweis. Safari auf dem iPhone kennt keine Installationsfrage, der
 * Weg über Teilen ist der einzige. Einmal zeigen, danach nie wieder: wer ihn
 * wegtippt, hat ihn gelesen oder will ihn nicht.
 */
function installHinweis() {
  const laeuftAlsApp = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  let gesehen = false;
  try { gesehen = localStorage.getItem("familienbuch.install") === "1"; } catch { /* ignoriert */ }
  if (laeuftAlsApp || gesehen) return;
  const el = document.getElementById("installhinweis");
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  el.innerHTML = `<div class="karte"><p><b>Leg dir das Buch aufs Handy.</b> ${ios
    ? "Tippe unten auf das Teilen-Symbol und wähle „Zum Home-Bildschirm“."
    : "Öffne das Browser-Menü und wähle „App installieren“ oder „Zum Startbildschirm“."}</p>
    <button type="button" aria-label="Hinweis schließen">×</button></div>`;
  el.hidden = false;
  el.querySelector("button").addEventListener("click", () => {
    el.hidden = true;
    try { localStorage.setItem("familienbuch.install", "1"); } catch { /* ignoriert */ }
  });
}
installHinweis();

if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
