/**
 * Die Kalenderansicht: Tag, Woche, Monat und die Liste, dazu das Blatt zum
 * Anlegen und Ändern eines Termins und das Ziehen mit dem Finger.
 *
 * Gezeichnet wird in `kalender-raster.js`, geschrieben in
 * `kalender-bearbeiten.js`. Diese Datei verbindet beides mit der Seite.
 *
 * Bedienung wie in einem Kalender: antippen auf eine freie Stelle legt dort
 * einen Termin an, antippen auf einen Termin öffnet ihn, lang halten und
 * ziehen verschiebt ihn auf die Viertelstunde genau, in der Woche auch auf
 * einen anderen Tag, am unteren Rand ziehen ändert die Länge. Ein Termin,
 * den die App nicht ändern darf, lässt sich antippen und ansehen, aber nicht
 * ziehen, und das Blatt sagt, warum.
 */
import { store } from "./storage.js";
import {
  RASTER_MIN, STUNDE_PX, minutenAusPixel, minutenImTag, monatHtml, montagVon, plus, rasterHtml, tagVon, titelFuer, uhr, weiter, zeitpunkt,
} from "./kalender-raster.js";
import { bearbeitbar, terminAendern, terminAnlegen, terminLoeschen, terminHerkunft, todoistOeffnen, zielText } from "./kalender-bearbeiten.js";
import { istNativ } from "./konfig.js";

const MODI = ["liste", "tag", "woche", "monat"];
const minutenAusFeld = (wert) => { const [h, m] = String(wert || "").split(":").map(Number); return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : NaN; };

export function kalenderUiStarten({ heute, toast, toastAktion, spueren, nachAenderung }) {
  const el = (id) => document.getElementById(id);
  const gespeichert = store.getSettings().kalModus;
  // Die Übersicht mit dem Ring kam später dazu. Wer schon eine Ansicht gewählt
  // hatte, sieht sie einmal als erste, danach gilt wieder die eigene Wahl.
  const neu = !store.getSettings().kalRing;
  let modus = !neu && MODI.includes(gespeichert) ? gespeichert : "liste";
  let tag = heute();
  let aktivesZiehen = false;
  // Wo der Nutzer das Raster hingescrollt hat. Beim Neuzeichnen nach einer Änderung bleibt es dort, sonst springt die Ansicht.
  let scrollMerk = null;

  const alle = () => store.getKalender().termine || [];
  const kennung = (t) => String(t.uid ?? `${t.titel}-${t.von}`);
  const finden = (id) => alle().find((t) => kennung(t) === id);
  // Bei einer Serie teilen sich in manchen Kalendern alle Termine eine Kennung, erst der Beginn macht es eindeutig.
  const findenUm = (id, von) => alle().find((t) => kennung(t) === id && t.von === von) ?? finden(id);

  function hinweisText() {
    const s = store.getSettings();
    if (istNativ() && s.appleKalender) return "Was du hier änderst, landet in deinem Kalender auf dem iPhone und gleicht sich mit Google und Outlook ab.";
    if (istNativ()) return "Verbinde unten deinen Kalender, dann landen neue Termine im echten Kalender. Bis dahin bleiben sie in daevo.";
    return "Termine, die du hier anlegst, bleiben in daevo. In der iPhone App gehen sie in deinen Kalender.";
  }

  function startHoehe(tage) {
    const jetzt = new Date();
    const min = tage.includes(heute()) ? Math.max(0, minutenImTag(jetzt.getTime()) - 90) : 7 * 60;
    return (min / 60) * STUNDE_PX;
  }

  function zeichnen({ behalten = false } = {}) {
    if (aktivesZiehen) return;
    const liste = modus === "liste";
    document.querySelectorAll("[data-kal-liste]").forEach((n) => { n.hidden = !liste; });
    el("kalRaster").hidden = liste;
    document.querySelector(".kr-nav").hidden = liste;
    el("krHeute").hidden = liste;
    el("krHinweis").textContent = hinweisText();
    document.querySelectorAll("[data-kr-modus]").forEach((b) => {
      const an = b.dataset.krModus === modus;
      b.classList.toggle("is-on", an);
      b.setAttribute("aria-selected", String(an));
    });
    if (liste) return;
    el("krTitel").textContent = titelFuer(modus, tag);
    if (!behalten) scrollMerk = null;
    if (modus === "monat") {
      el("kalRaster").innerHTML = monatHtml(tag, alle(), { heute: heute(), gewaehlt: tag });
      return;
    }
    const tage = modus === "woche" ? Array.from({ length: 7 }, (_, i) => plus(montagVon(tag), i)) : [tag];
    el("kalRaster").innerHTML = rasterHtml(tage, alle(), { heute: heute(), gewaehlt: tag });
    const sc = el("krScroll");
    if (sc) sc.scrollTop = scrollMerk ?? startHoehe(tage);
  }

  function modusSetzen(neu) {
    modus = neu;
    store.setSettings({ ...store.getSettings(), kalModus: neu, kalRing: true });
    zeichnen();
  }

  /* ---------- Blatt ---------- */
  let blatt = null;
  const mehrtaegig = (t) => tagVon(new Date(t.von)) !== tagVon(new Date(t.bis - 1));

  function blattOeffnen({ t = null, tag: tg = tag, minuten = 9 * 60 } = {}) {
    blatt = { t };
    const neu = !t;
    const frei = neu ? { ja: true } : bearbeitbar(t);
    const von = t ? t.von : zeitpunkt(tg, minuten);
    const bis = t ? t.bis : zeitpunkt(tg, minuten + 60);
    el("tbTitel").textContent = neu ? "Neuer Termin" : "Termin";
    el("tbName").value = t?.titel ?? "";
    el("tbTag").value = tagVon(new Date(von));
    el("tbVon").value = uhr(von);
    el("tbBis").value = uhr(bis);
    el("tbOrt").value = t?.ort ?? "";
    const zeit = !neu && mehrtaegig(t);
    for (const id of ["tbName", "tbOrt"]) el(id).disabled = !frei.ja;
    for (const id of ["tbTag", "tbVon", "tbBis"]) el(id).disabled = !frei.ja || zeit;
    el("tbInfo").textContent = !frei.ja ? frei.grund
      : zeit ? "Dieser Termin geht über Mitternacht. Titel und Ort kannst du ändern, die Zeit ändert sich im Kalender selbst."
      : neu ? zielText()
      : terminHerkunft(t) === "lokal" ? "Dieser Termin liegt nur in daevo."
      : "Bei einer Serie ändert sich nur dieser eine Termin.";
    el("tbSpeichern").hidden = !frei.ja;
    el("tbLoeschen").hidden = neu || !frei.ja;
    el("terminBlatt").hidden = false;
    if (neu) setTimeout(() => el("tbName").focus(), 60);
  }

  function blattSchliessen() {
    el("terminBlatt").hidden = true;
    blatt = null;
  }

  function mitRueckgaengig(r) {
    if (!r.ok) { toast(r.text, 4200); return; }
    if (r.undo) toastAktion(r.text, "Rückgängig", async () => { await r.undo(); nachAenderung(); });
    else toast(r.text);
  }

  async function blattSpeichern() {
    if (!blatt) return;
    const knopf = el("tbSpeichern");
    const t = blatt.t;
    const titel = el("tbName").value;
    const ort = el("tbOrt").value.trim();
    const tg = el("tbTag").value;
    const minVon = minutenAusFeld(el("tbVon").value);
    const minBis = minutenAusFeld(el("tbBis").value);
    const zeitFelder = !t || !mehrtaegig(t);
    if (zeitFelder && (!tg || Number.isNaN(minVon) || Number.isNaN(minBis))) { el("tbInfo").textContent = "Tag, Beginn und Ende fehlen."; return; }
    const von = zeitFelder ? zeitpunkt(tg, minVon) : t.von;
    const bis = zeitFelder ? zeitpunkt(tg, minBis) : t.bis;
    knopf.disabled = true;
    try {
      const r = t ? await terminAendern(t, mehrtaegig(t) ? { titel, ort } : { titel, ort, von, bis }) : await terminAnlegen({ titel, von, bis, ort });
      if (!r.ok) { el("tbInfo").textContent = r.text; return; }
      blattSchliessen();
      if (!t) tag = tagVon(new Date(von));
      spueren("erfolg");
      nachAenderung();
      mitRueckgaengig(r);
    } finally {
      knopf.disabled = false;
    }
  }

  async function blattLoeschen() {
    if (!blatt?.t) return;
    const knopf = el("tbLoeschen");
    knopf.disabled = true;
    try {
      const r = await terminLoeschen(blatt.t);
      if (!r.ok) { el("tbInfo").textContent = r.text; return; }
      blattSchliessen();
      spueren("leicht");
      nachAenderung();
      mitRueckgaengig(r);
    } finally {
      knopf.disabled = false;
    }
  }

  /* ---------- Ziehen ---------- */
  function ziehenEinrichten(wurzel) {
    let z = null;
    let nachZiehen = false;

    const beschriften = (g, von, dauer) => {
      const klein = g.ev.querySelector("small");
      if (klein) klein.textContent = `${uhr(zeitpunkt(g.neuTag, von))}${g.ev.classList.contains("woche") ? "" : ` bis ${uhr(zeitpunkt(g.neuTag, von + dauer))}`}`;
    };

    const ende = async (uebernehmen) => {
      if (!z) return;
      clearTimeout(z.timer);
      const g = z;
      z = null;
      if (!g.aktiv) return;
      aktivesZiehen = false;
      g.ev.classList.remove("zieht");
      wurzel.classList.remove("zieht-an");
      nachZiehen = true;
      setTimeout(() => { nachZiehen = false; }, 400);
      const von = zeitpunkt(g.neuTag, g.neuVon);
      const bis = zeitpunkt(g.neuTag, g.neuVon + g.neuDauer);
      if (!uebernehmen || (von === g.t.von && bis === g.t.bis)) { zeichnen({ behalten: true }); return; }
      const r = await terminAendern(g.t, { von, bis });
      nachAenderung();
      zeichnen({ behalten: true });
      mitRueckgaengig(r);
    };

    wurzel.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const ev = e.target.closest(".kr-ev");
      if (!ev) return;
      const t = finden(ev.dataset.krEv);
      if (!t || !bearbeitbar(t).ja || mehrtaegig(t)) return;
      const griff = Boolean(e.target.closest("[data-kr-griff]"));
      const spalte = ev.closest(".kr-spalte");
      const dauer = Math.round((t.bis - t.von) / 60000);
      z = {
        ev, t, griff, aktiv: false, id: e.pointerId, x0: e.clientX, y0: e.clientY,
        spalten: [...wurzel.querySelectorAll(".kr-spalte")], spalte0: spalte,
        von0: minutenImTag(t.von), dauer, neuTag: spalte.dataset.krSpalte, neuVon: minutenImTag(t.von), neuDauer: dauer,
      };
      z.timer = setTimeout(() => {
        if (!z) return;
        z.aktiv = true;
        aktivesZiehen = true;
        ev.classList.add("zieht");
        wurzel.classList.add("zieht-an");
        try { ev.setPointerCapture(z.id); } catch { /* ohne Fang läuft es über die Spalte weiter */ }
        spueren("leicht");
      }, griff ? 220 : 400);
    });

    wurzel.addEventListener("pointermove", (e) => {
      if (!z || e.pointerId !== z.id) return;
      const dy = e.clientY - z.y0;
      const dx = e.clientX - z.x0;
      if (!z.aktiv) {
        if (Math.abs(dy) > 8 || Math.abs(dx) > 8) { clearTimeout(z.timer); z = null; }
        return;
      }
      const delta = Math.round(((dy / STUNDE_PX) * 60) / RASTER_MIN) * RASTER_MIN;
      if (z.griff) {
        z.neuDauer = Math.max(RASTER_MIN, Math.min(1440 - z.von0, z.dauer + delta));
        z.ev.style.height = `${Math.max((z.neuDauer / 60) * STUNDE_PX, 18)}px`;
      } else {
        z.neuVon = Math.max(0, Math.min(1440 - z.dauer, z.von0 + delta));
        z.ev.style.top = `${(z.neuVon / 60) * STUNDE_PX}px`;
        if (z.spalten.length > 1) {
          const ziel = z.spalten.find((s) => { const r = s.getBoundingClientRect(); return e.clientX >= r.left && e.clientX < r.right; }) ?? z.spalte0;
          z.neuTag = ziel.dataset.krSpalte;
          z.ev.style.transform = `translateX(${ziel.getBoundingClientRect().left - z.spalte0.getBoundingClientRect().left}px)`;
        }
      }
      beschriften(z, z.griff ? z.von0 : z.neuVon, z.griff ? z.neuDauer : z.dauer);
    });

    // Während des Ziehens darf die Seite nicht scrollen, auf iOS nur über touchmove mit passive false.
    wurzel.addEventListener("touchmove", (e) => { if (z?.aktiv) e.preventDefault(); }, { passive: false });
    wurzel.addEventListener("pointerup", () => ende(true));
    wurzel.addEventListener("pointercancel", () => ende(false));
    wurzel.addEventListener("contextmenu", (e) => { if (e.target.closest(".kr-ev")) e.preventDefault(); });
    wurzel.addEventListener("click", (e) => { if (nachZiehen) { e.stopPropagation(); e.preventDefault(); } }, true);
  }

  /* ---------- Verdrahtung ---------- */
  const raster = el("kalRaster");
  ziehenEinrichten(raster);
  // scroll steigt nicht auf, deshalb in der Fangphase.
  raster.addEventListener("scroll", (e) => { if (e.target.id === "krScroll") scrollMerk = e.target.scrollTop; }, true);

  raster.addEventListener("click", (e) => {
    if (e.target.closest("[data-kr-tagoeffnen]")) { modusSetzen("tag"); return; }
    const zelle = e.target.closest("[data-kr-tag]");
    if (zelle) {
      tag = zelle.dataset.krTag;
      spueren("leicht");
      // Im Monat wird der Tag nur gewählt, die Termine stehen darunter. In der
      // Woche öffnet der Tipp auf den Tag wie bisher die Tagesansicht.
      if (modus === "monat") zeichnen(); else modusSetzen("tag");
      return;
    }
    const ev = e.target.closest(".kr-ev, .kr-agenda-ev");
    if (ev) {
      const t = finden(ev.dataset.krEv);
      if (t) blattOeffnen({ t });
      return;
    }
    const spalte = e.target.closest(".kr-spalte");
    if (spalte) {
      const y = e.clientY - spalte.getBoundingClientRect().top;
      blattOeffnen({ tag: spalte.dataset.krSpalte, minuten: Math.min(minutenAusPixel(y, STUNDE_PX, 30), 23 * 60) });
    }
  });
  raster.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const ev = e.target.closest(".kr-ev, .kr-agenda-ev");
    if (!ev) return;
    e.preventDefault();
    const t = finden(ev.dataset.krEv);
    if (t) blattOeffnen({ t });
  });

  el("krModus").addEventListener("click", (e) => {
    const b = e.target.closest("[data-kr-modus]");
    if (b) modusSetzen(b.dataset.krModus);
  });
  el("krZurueck").addEventListener("click", () => { tag = weiter(modus, tag, -1); zeichnen(); });
  el("krVor").addEventListener("click", () => { tag = weiter(modus, tag, 1); zeichnen(); });
  el("krHeute").addEventListener("click", () => { tag = heute(); zeichnen(); });
  el("krNeu").addEventListener("click", () => {
    const jetzt = new Date();
    const heuteTag = heute();
    const ziel = modus === "liste" ? heuteTag : tag;
    const naechste = Math.ceil((jetzt.getHours() * 60 + jetzt.getMinutes() + 1) / 30) * 30;
    blattOeffnen({ tag: ziel, minuten: ziel === heuteTag ? Math.min(naechste, 22 * 60) : 9 * 60 });
  });
  el("krBriefing").addEventListener("click", () => { el("kalShowHaupt").click(); });
  el("krTodoist").addEventListener("click", () => { todoistOeffnen(); });
  el("tbSchliessen").addEventListener("click", blattSchliessen);
  el("terminBlatt").addEventListener("click", (e) => { if (e.target === el("terminBlatt")) blattSchliessen(); });
  el("tbSpeichern").addEventListener("click", blattSpeichern);
  el("tbLoeschen").addEventListener("click", blattLoeschen);
  el("terminBlatt").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); blattSpeichern(); }
    if (e.key === "Escape") blattSchliessen();
  });

  /** Aus der Zeitleiste: das Blatt mit dem Feld, um das es geht. */
  function terminOeffnen(uid, von, feld) {
    const t = findenUm(uid, von);
    if (!t) { toast("Den Termin gibt es im Kalender nicht mehr."); return; }
    blattOeffnen({ t });
    const ziel = el(feld === "titel" ? "tbName" : "tbVon");
    if (ziel.disabled) return;
    setTimeout(() => { ziel.focus(); if (feld === "titel") ziel.select(); }, 60);
  }

  async function terminEntfernen(uid, von) {
    const t = findenUm(uid, von);
    if (!t) { toast("Den Termin gibt es im Kalender nicht mehr."); return; }
    const r = await terminLoeschen(t);
    if (r.ok) { spueren("leicht"); nachAenderung(); }
    mitRueckgaengig(r);
  }

  /** Ob Rückgängig beim Löschen etwas verliert: Notizen und Teilnehmer eines echten Kalendertermins. */
  function loeschenEndgueltig(uid, von) {
    const t = findenUm(uid, von);
    return Boolean(t && bearbeitbar(t).ja && terminHerkunft(t) !== "lokal");
  }

  zeichnen();
  return { zeichnen, modus: () => modus, terminOeffnen, terminEntfernen, loeschenEndgueltig };
}
