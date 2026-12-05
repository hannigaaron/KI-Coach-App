/**
 * Das Blatt `#frageBlatt`: die Antwort auf eine Frage aus einer Mitteilung.
 *
 * Energie um 14 Uhr, Stress um 18 Uhr, die fünf Minuten um 21 Uhr. Ein Tipp
 * auf die Mitteilung öffnete vorher den Chat, und dort musste man erst
 * eine Nachricht tippen. Jetzt steht die Frage allein da, mit zehn Zahlen
 * oder Ja und Nein zum Antippen, und danach der Satz von daevo. Kein Modell,
 * kein Schlüssel: die Bewertung der Energie rechnet der Kern.
 *
 * Bis `frageStarten` fasst das Modul weder `document` noch `window` an.
 */
import { impulseFuerTag } from "@daevo/core";

const esc = (text) => String(text ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Welche Fragen dieses Blatt beantwortet, und wie. */
export const FRAGE_ARTEN = {
  energie: { titel: "Energie", enden: ["leer", "voller Energie"], skala: true },
  stress: { titel: "Stresslevel", enden: ["ruhig", "extrem angespannt"], skala: true },
  pause: { titel: "Fünf Minuten", skala: false },
};

/** Satz zum Stress. Nur die Zahl und was sie heisst, nichts Geratenes. */
export function stressAntwort(zahl) {
  if (zahl >= 8) return `Stress ${zahl} von 10 ist hoch. Nimm dir heute noch fünf Minuten ohne Handy und ohne To-do.`;
  if (zahl >= 5) return `Stress ${zahl} von 10 gespeichert. Das ist mittel. Plane heute Abend eine ruhige Stunde ein.`;
  return `Stress ${zahl} von 10 gespeichert. Das ist niedrig.`;
}

/** Die Analyse als Text für den Chat: Zahl, Ursachen mit Schritt, Muster. */
export function analyseText(a) {
  const zeilen = [`Energie ${a.energie} von 10.`];
  if (a.ursachen.length) {
    zeilen.push("Das spricht dafür:");
    for (const u of a.ursachen) zeilen.push(`- ${u.titel}: ${u.zahl} ${u.tipp}`);
    if (a.weitere) zeilen.push(`Dazu kommen ${a.weitere} weitere Punkte.`);
  } else {
    zeilen.push("In deinen Zahlen finde ich keine Ursache. Häufig ist es dann Stress oder zu wenig Pause.");
  }
  if (a.muster) zeilen.push(a.muster.satz);
  zeilen.push("Was war heute sonst los? Dann kann ich genauer werden.");
  return zeilen.join("\n");
}

export function frageStarten({ store, heute, energieCheck, gespeichert = () => {}, imChat = () => {} }) {
  const blatt = document.getElementById("frageBlatt");
  const inhalt = document.getElementById("frageInhalt");
  const titel = document.getElementById("frageTitel");
  let art = null;

  const schliessen = () => { blatt.hidden = true; document.body.classList.remove("blatt-offen"); art = null; };

  const merken = () => {
    const s = store.getSettings();
    store.setSettings({ ...s, impulsBeantwortet: { ...(s.impulsBeantwortet || {}), [art]: heute() } });
  };

  /** Energie als Ergebnis: die Zahl, bis zu drei Ursachen mit je einem Schritt, das Muster. */
  const energieErgebnis = (ergebnis) => {
    const a = ergebnis.analyse;
    if (!a) { antwort(ergebnis.text); return; }
    const ursachen = a.ursachen.map((u) => `
      <li class="fr-ursache">
        <b>${esc(u.titel)}</b>
        <span class="fr-zahl">${esc(u.zahl)}</span>
        <span class="fr-tipp">${esc(u.tipp)}</span>
      </li>`).join("");
    const kopf = `<div class="fr-wert"><b>${a.energie}</b><span>von 10</span></div>`;
    let rumpf;
    if (!a.niedrig) {
      rumpf = `<p class="fr-ergebnis">Das passt. Merk dir, was du heute anders gemacht hast.</p>`;
    } else if (a.ursachen.length) {
      rumpf = `<h3 class="fr-kopf">Das spricht dafür</h3><ul class="fr-liste">${ursachen}</ul>${
        a.weitere ? `<p class="fr-klein">Dazu kommen ${a.weitere} weitere. Besprich sie mit daevo.</p>` : ""}`;
    } else {
      rumpf = `<p class="fr-ergebnis">In deinen Zahlen finde ich keine Ursache. Häufig ist es dann Stress oder zu wenig Pause.</p>`;
    }
    const muster = a.muster ? `<div class="fr-muster"><b>Muster der letzten Wochen</b><span>${esc(a.muster.satz)}</span></div>` : "";
    inhalt.innerHTML = `${kopf}${rumpf}${muster}<p class="fr-klein">Die Grenzen sind Regeln der App und keine Messung.</p><div class="fr-knoepfe">${a.niedrig ? `<button type="button" class="ghost" id="frageChat">Mit daevo besprechen</button>` : ""}<button type="button" class="tr-weiter" id="frageFertig">Fertig</button></div>`;
    document.getElementById("frageFertig").addEventListener("click", schliessen);
    document.getElementById("frageChat")?.addEventListener("click", () => {
      schliessen();
      imChat(analyseText(a));
    });
  };

  const antwort = (text) => {
    inhalt.innerHTML = `<p class="fr-ergebnis">${esc(text)}</p><button type="button" class="tr-weiter" id="frageFertig">Fertig</button>`;
    document.getElementById("frageFertig").addEventListener("click", schliessen);
  };

  function zeichnen() {
    const def = FRAGE_ARTEN[art];
    const impuls = impulseFuerTag(heute()).find((i) => i.art === art);
    titel.textContent = def.titel;
    const frage = `<p class="fr-frage">${esc(impuls?.text || def.titel)}</p>`;
    if (def.skala) {
      inhalt.innerHTML = `${frage}<div class="fr-skala" role="radiogroup" aria-label="${esc(def.titel)}">${
        Array.from({ length: 10 }, (_, i) => i + 1).map((v) => `<button type="button" class="mg-punkt" role="radio" aria-checked="false" data-fr="${v}">${v}</button>`).join("")
      }</div><div class="mg-enden"><span>1 ${esc(def.enden[0])}</span><span>10 ${esc(def.enden[1])}</span></div>`;
    } else {
      inhalt.innerHTML = `${frage}<div class="fr-janein"><button type="button" class="tr-weiter" data-fr="ja">Ja</button><button type="button" class="tr-weiter zweit" data-fr="nein">Nein</button></div>`;
    }
  }

  inhalt.addEventListener("click", (event) => {
    const knopf = event.target.closest("[data-fr]");
    if (!knopf || !art) return;
    const wert = knopf.dataset.fr;
    merken();
    if (art === "energie") {
      energieErgebnis(energieCheck(Number(wert)));
    } else if (art === "stress") {
      const zahl = Number(wert);
      store.addCheckin(heute(), { kind: "stress", at: new Date().toTimeString().slice(0, 5), note: "", energy: null, concentration: null, satiety: null, sleepQuality: null, mood: null, stress: zahl });
      antwort(stressAntwort(zahl));
    } else {
      const ja = wert === "ja";
      store.addCheckin(heute(), { kind: "pause", at: new Date().toTimeString().slice(0, 5), note: ja ? "Fünf Minuten für mich gehabt" : "Keine fünf Minuten für mich gehabt", energy: null, concentration: null, satiety: null, sleepQuality: null, mood: null });
      antwort(ja ? "Gut. Das zählt. Gespeichert." : "Gespeichert. Dann nimm dir jetzt fünf Minuten ohne Handy, bevor du schlafen gehst.");
    }
    gespeichert();
  });

  document.getElementById("frageZu").addEventListener("click", schliessen);
  blatt.addEventListener("click", (event) => { if (event.target === blatt) schliessen(); });

  return {
    /** Öffnet die Frage zu `neu`. Gibt false zurück, wenn dieses Blatt sie nicht kennt. */
    oeffnen(neu) {
      if (!FRAGE_ARTEN[neu]) return false;
      art = neu;
      zeichnen();
      blatt.hidden = false;
      document.body.classList.add("blatt-offen");
      return true;
    },
    schliessen,
  };
}
