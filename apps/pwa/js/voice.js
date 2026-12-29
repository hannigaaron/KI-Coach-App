import { chatSprechbar } from "./chat-format.js";
/**
 * Sprache: zuhören, antworten, Pegel messen.
 *
 * Drei Dinge, die unabhängig voneinander ausfallen können:
 * 1. Spracherkennung. In Safari und Chrome vorhanden, in Firefox nicht.
 * 2. Sprachausgabe. Fast überall vorhanden, die Stimmen unterscheiden sich.
 * 3. Mikrofonpegel über die Web Audio API, nur für die Animation.
 *
 * Punkt 3 läuft parallel zu Punkt 1 auf dieselbe Aufnahme. Manche Browser
 * lassen das nicht zu. Deshalb fällt der Pegel bei einem Fehler auf eine
 * erzeugte Welle zurück, damit der Kreis trotzdem lebt.
 *
 * Warum das Zuhören so gebaut ist, wie es gebaut ist
 *
 * Die Spracherkennung des Browsers ist nicht dafür gemacht, minutenlang zu
 * laufen. Sie beendet sich selbst: nach einer Sprechpause, nach einer
 * Zeitspanne ohne Ton, bei einem Wechsel der Netzverbindung, und in Safari
 * regelmässig ohne erkennbaren Grund. Wer sie einfach laufen lässt, verliert
 * mitten im Satz die Aufnahme.
 *
 * Deshalb gilt hier: der Nutzer bestimmt, wann Schluss ist, nicht die
 * Erkennung. Beendet sich die Erkennung von selbst, wird sie sofort neu
 * gestartet und der bisherige Text bleibt erhalten.
 *
 * Beim Diktieren (`bisStopp`) gibt es gar kein Ende durch Stille. Jede
 * Grenze aus Sekunden war im Betrieb zu kurz: wer aufzählt, was er gegessen
 * hat, überlegt, schluckt, atmet durch, und die Aufnahme brach mitten im
 * Gedanken ab. Schluss ist erst, wenn der Nutzer absendet oder auf Stopp
 * tippt. Nur Freihand und Weckwort, wo niemand tippen kann, enden nach einer
 * Sprechpause von PAUSE_MS.
 */

import { istNativ } from "./konfig.js";
import { nativAufruf } from "./nativ.js";
import { besteFassung, diktatKorrektur, diktatWoerter } from "./diktat.js";

const Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;

/**
 * Sprechpause, nach der ein Satz als beendet gilt.
 *
 * 2,2 Sekunden waren zu knapp. Wer eine Mahlzeit mit sechs Posten diktiert,
 * überlegt zwischen zwei Posten, und die Erkennung schickte dann mitten in
 * der Aufzählung ab. Der Rest kam als zweite Nachricht oder gar nicht an.
 * Auch 3,2 Sekunden schnitten im ersten Test auf dem iPhone mitten im
 * Gedanken ab. Wer schneller fertig ist, tippt auf Fertig.
 */
const PAUSE_MS = 5000;
/**
 * Längere Pause, wenn der Satz erkennbar noch nicht fertig ist: er endet auf
 * "und", "mit", eine Zahl oder eine Einheit. "80 Gramm Milchreis und" ist
 * kein Satzende, sondern ein Nachdenken über den nächsten Posten.
 */
const PAUSE_OFFEN_MS = 8000;
const OFFENES_ENDE = /(?:^|[\s,])(und|mit|oder|noch|dazu|plus|sowie|ein|eine|einen|einem|der|die|das|den|dem|von|vom|zum|zur|auf|aus|in|im|also|dann|aber|weil|dass|gramm|g|milliliter|ml|liter|l|löffel|teelöffel|esslöffel|gehäuft|gehäuften|gehäufter)\s*$|[\d,]\s*$/i;

/** Die Pause, die zu diesem Stand des Satzes passt. */
export function pauseFuer(text, grundMs = PAUSE_MS) {
  return OFFENES_ENDE.test(String(text ?? "").trim()) ? Math.max(grundMs, PAUSE_OFFEN_MS) : grundMs;
}
/** Wartezeit, bevor aufgegeben wird, wenn noch gar nichts gesagt wurde. */
const STILLE_MS = 9000;
/** Obergrenze für eine einzelne Aufnahme. Schützt vor einem offenen Mikrofon. */
const MAX_MS = 120000;
/**
 * Obergrenze beim Diktieren bis zum Stopp. Lang genug für jeden Gedanken,
 * kurz genug, dass ein vergessenes Mikrofon nicht den Akku leert.
 */
const MAX_DIKTAT_MS = 15 * 60000;
/** Pause vor einem Neustart. Ohne die lehnt Safari den Start ab. */
const NEUSTART_MS = 220;
/** So lange darf der Start brauchen, bis onstart kommt. Danach gilt er als tot. */
const START_WACHHUND_MS = 1800;

/**
 * Läuft das hier auf einem iPhone oder iPad.
 *
 * Geprüft wird über die Zeigereingabe und die Plattform, nicht über den
 * Browsernamen: auf iOS ist jeder Browser Safari unter der Haube, und der
 * Browsername sagt deshalb nichts über die Einschränkung aus.
 */
const IST_IOS = /iPad|iPhone|iPod/.test(globalThis.navigator?.userAgent || "")
  || (globalThis.navigator?.platform === "MacIntel" && (globalThis.navigator?.maxTouchPoints || 0) > 1);

/** Jede offene Aufnahme. Höchstens eine, siehe `start`. */
const laufende = new Set();
/** Hört gerade irgendein Feld zu? Dann liest daevo nichts vor, sonst hört es sich selbst. */
export const mikrofonOffen = () => laufende.size > 0;
/** Hält jede Aufnahme an, ausser `ausser`. Der Text bleibt im Feld. */
export function aufnahmenAnhalten(ausser) {
  for (const l of [...laufende]) if (l !== ausser) l.beenden();
}

/** So oft fragt die Web App in der iPhone App den Stand der Erkennung ab. */
const ABFRAGE_MS = 70;

export const voiceSupport = {
  // In der iPhone App erkennt `DiktatPlugin.swift`, auch wenn die Web
  // Ansicht keine eigene Erkennung hat. Als Getter, weil Capacitor die
  // Brücke erst beim Laden der Seite einhängt.
  get erkennung() { return Boolean(Recognition) || istNativ(); },
  ausgabe: typeof globalThis.speechSynthesis !== "undefined",
};

export class Listener {
  /**
   * `pauseMs` und `maxMs` lassen sich überschreiben.
   *
   * Der Grund ist der Schwall: wer alles rausredet, was ihm im Kopf herumgeht,
   * denkt zwischendurch nach. Zwei Sekunden Stille sind dann kein Satzende,
   * sondern eine Denkpause. Wird dort abgeschickt, zerfällt ein Gedanke in
   * fünf Nachrichten, und genau das soll die Funktion ja verhindern.
   */
  constructor({ onPartial, onFinal, onState, onLevel, pauseMs, maxMs, stilleMs, bisStopp }) {
    this.onPartial = onPartial ?? (() => {});
    this.onFinal = onFinal ?? (() => {});
    this.onState = onState ?? (() => {});
    this.onLevel = onLevel ?? (() => {});
    this.recognition = null;
    this.stream = null;
    this.audio = null;
    this.raf = 0;
    /** Der Nutzer will zuhören lassen. Unabhängig davon, ob die Erkennung gerade läuft. */
    this.active = false;
    this.handsFree = false;
    /** Text aus abgeschlossenen Teilstücken, überlebt jeden Neustart. */
    this.gesammelt = "";
    /** Das laufende, noch nicht abgeschlossene Teilstück. */
    this.letzterInterim = "";
    this.pauseTimer = 0;
    this.maxTimer = 0;
    this.neustarts = 0;
    /** Wie oft der Start stumm gescheitert ist, ohne Fehler zu melden. */
    this.fehlstarts = 0;
    this.messerAus = false;
    /** Die native Erkennung ist gescheitert, ab dann bleibt die der Web Ansicht. */
    this.nativAus = false;
    this.nativLaeuft = false;
    this.abfrage = 0;
    this.pauseMs = pauseMs ?? PAUSE_MS;
    this.maxMs = maxMs ?? MAX_MS;
    this.stilleMs = stilleMs ?? STILLE_MS;
    /** Kein Ende durch Stille, nur durch `stop()` oder `beenden()`. */
    this.bisStopp = Boolean(bisStopp);
    /** Weckwort: hört auch nach langer Stille weiter, die Frist setzt die App. */
    this.dauerhaft = false;
    this.stilleRunden = 0;
    /** Zählt Starts. Ein Start, der auf die Erlaubnis wartet, merkt so, dass er überholt ist. */
    this.lauf = 0;
    /** Das Ende der nativen Aufnahme. Ein neuer Start wartet darauf, sonst räumt das alte Ende ihn ab. */
    this.stoppt = null;
  }

  get supported() {
    return voiceSupport.erkennung;
  }

  /** Diktieren bis zum Stopp. Freihand und Weckwort brauchen das Ende durch Stille. */
  get ohneStille() {
    return this.bisStopp && !this.handsFree;
  }

  /** Alles, was bisher verstanden wurde, inklusive des laufenden Teilstücks. */
  text(interim = "") {
    return diktatKorrektur(`${this.gesammelt} ${interim}`.replace(/\s+/g, " ").trim());
  }

  async start() {
    if (!this.supported || this.active) return false;
    // Es gibt ein Mikrofon. Wer hier anfängt, hält jede andere Aufnahme an,
    // deren Text steht schon in ihrem Feld.
    for (const anderer of [...laufende]) if (anderer !== this) anderer.beenden();
    const lauf = ++this.lauf;
    laufende.add(this);
    clearTimeout(this.pauseTimer);
    clearTimeout(this.maxTimer);
    this.netzfehler = 0;
    this.active = true;
    this.gesammelt = "";
    this.letzterInterim = "";
    this.neustarts = 0;
    this.fehlstarts = 0;
    // Nativ dauert der Start, beim ersten Mal lädt iOS das Sprachpaket. Was in
    // dieser Zeit gesagt wird, ist weg, deshalb sagt die Anzeige es.
    const nativ = istNativ() && !this.nativAus;
    this.onState("listening", nativ ? "startet" : undefined);
    if (this.stoppt) await this.stoppt;
    if (this.active && lauf === this.lauf) await this.startMeter();
    if (!this.active || lauf !== this.lauf) {
      // Während der Frage nach der Erlaubnis abgebrochen: das Mikrofon, das
      // danach noch aufging, wieder schliessen.
      if (!this.active) this.stopMeter();
      return false;
    }

    this.maxTimer = setTimeout(() => this.fertig("zeit"), this.ohneStille ? Math.max(this.maxMs, MAX_DIKTAT_MS) : this.maxMs);
    this.planePause(this.stilleMs);
    if (nativ) this.starteNativ();
    else this.starteErkennung();
    return true;
  }

  /**
   * Die Erkennung von Apple über `DiktatPlugin.swift`. Sie kennt die
   * Fachwörter aus `diktat.js` und hört ohne Neustarts der Web Ansicht. Der
   * Stand wird abgefragt statt gemeldet, siehe dort. Scheitert der Start,
   * bleibt die Erkennung der Web Ansicht, wenn es sie gibt.
   */
  async starteNativ() {
    try {
      const recht = await nativAufruf("Diktat", "berechtigen");
      if (!recht?.mikrofon || !recht?.erkennung) {
        this.onState("error", "Zugriff auf Mikrofon oder Spracherkennung verweigert. Erlaube beides in den Einstellungen unter daevo.");
        this.abbrechen();
        return;
      }
      await nativAufruf("Diktat", "starten", { woerter: diktatWoerter() });
    } catch (e) {
      if (!this.active) return;
      this.nativAus = true;
      if (Recognition) { this.starteErkennung(); return; }
      this.onState("error", e?.message || "Die Spracherkennung liess sich nicht starten.");
      this.abbrechen();
      return;
    }
    if (!this.active) { nativAufruf("Diktat", "stoppen").catch(() => {}); return; }
    this.nativLaeuft = true;
    this.onState("listening");
    // Ab hier liefert das Plugin den echten Pegel, die erzeugte Welle stört nur.
    cancelAnimationFrame(this.raf);
    let zuletzt = "";
    this.abfrage = setInterval(async () => {
      if (!this.nativLaeuft) return;
      let stand;
      try { stand = await nativAufruf("Diktat", "stand"); } catch { return; }
      if (!this.nativLaeuft) return;
      // Der echte Pegel aus dem Mikrofon, für die Balken beim Diktieren.
      if (typeof stand?.pegel === "number") this.onLevel(Math.min(1, Math.max(0, stand.pegel)));
      if (stand?.fehler) {
        this.onState("error", stand.fehler);
        this.fertig("fehler");
        return;
      }
      const roh = String(stand?.text ?? "");
      if (roh === zuletzt) return;
      zuletzt = roh;
      this.letzterInterim = roh;
      this.onPartial(this.text(roh));
      this.planePause(pauseFuer(this.text(roh), this.pauseMs));
    }, ABFRAGE_MS);
  }

  /** Hält die native Erkennung an und liefert ihren letzten Stand. */
  async stoppeNativ() {
    clearInterval(this.abfrage);
    if (!this.nativLaeuft) return null;
    this.nativLaeuft = false;
    const ende = nativAufruf("Diktat", "stoppen").then((r) => String(r?.text ?? ""), () => null);
    this.stoppt = ende;
    const text = await ende;
    if (this.stoppt === ende) this.stoppt = null;
    return text;
  }

  /**
   * Startet die Erkennung. Wird nach jedem selbstständigen Ende erneut
   * aufgerufen, solange der Nutzer nicht auf Fertig getippt hat.
   */
  starteErkennung() {
    if (!this.active) return;
    const recognition = new Recognition();
    recognition.lang = "de-DE";
    recognition.interimResults = true;
    // continuous hält die Erkennung über kurze Pausen hinweg offen. Safari
    // ignoriert das teilweise, der Neustart unten fängt das auf.
    recognition.continuous = true;
    // Oft steht das richtige Wort in der zweiten Fassung, `besteFassung` wählt.
    recognition.maxAlternatives = 4;

    const gestartet = Date.now();
    let hatEtwasGehoert = false;
    let letztesFinal = "";

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          const neu = besteFassung(Array.from({ length: result.length || 1 }, (_, k) => result[k]?.transcript?.trim()));
          // Android schickt dasselbe Stück mehrmals fertig, jedes Mal etwas
          // länger: "ich", "ich hatte", "ich hatte zwei Eier". Das längere
          // ersetzt das kürzere, sonst steht alles dreimal da.
          if (letztesFinal && neu.toLowerCase().startsWith(letztesFinal.toLowerCase()) && this.gesammelt.endsWith(letztesFinal)) {
            this.gesammelt = this.gesammelt.slice(0, -letztesFinal.length);
          }
          this.gesammelt = `${this.gesammelt} ${neu}`.trim();
          letztesFinal = neu;
        }
        else interim += result[0].transcript;
      }
      hatEtwasGehoert = true;
      this.netzfehler = 0;
      this.stilleRunden = 0;
      this.letzterInterim = interim;
      this.onPartial(this.text(interim));
      // Jedes gehörte Wort schiebt das Ende nach hinten. Wer weiterredet,
      // wird nicht unterbrochen, und wer mitten in einer Aufzählung
      // nachdenkt, auch nicht.
      this.planePause(pauseFuer(this.text(interim), this.pauseMs));
    };

    recognition.onspeechstart = () => {
      hatEtwasGehoert = true;
      this.planePause(this.pauseMs);
    };

    recognition.onerror = (event) => {
      const fehler = event.error;
      // no-speech und aborted sind der Normalfall beim Warten und beim
      // Neustart. network und audio-capture treten auf Mobilgeräten sporadisch
      // auf. Alle vier sind kein Grund, die Aufnahme wegzuwerfen.
      if (fehler === "not-allowed" || fehler === "service-not-allowed") {
        this.onState("error", "Zugriff auf das Mikrofon verweigert");
        this.abbrechen();
        return;
      }
      // Ohne Netz oder ohne Mikrofon kommt derselbe Fehler nach jedem
      // Neustart wieder, und "Ich höre zu" stand für immer da.
      if ((fehler === "network" || fehler === "audio-capture") && ++this.netzfehler >= 4) {
        this.onState("error", fehler === "network" ? "Ohne Netz geht das Diktieren hier nicht." : "Ich bekomme keinen Ton vom Mikrofon.");
        this.fertig("fehler");
        return;
      }
      if (fehler !== "no-speech" && fehler !== "aborted" && fehler !== "network" && fehler !== "audio-capture") {
        this.onState("error", fehler);
      }
    };

    recognition.onend = () => {
      if (!this.active) return;
      // Die Erkennung hat sich selbst beendet, der Nutzer nicht. Also weiter.
      // Was noch vorläufig war, gehört dazu: der Neustart fängt leer an, und
      // aus "200 Gramm Magerquark und eine Banane" blieb nur die Banane.
      this.gesammelt = `${this.gesammelt} ${this.letzterInterim}`.trim();
      this.letzterInterim = "";
      this.neustarts++;

      // Bricht sie sofort wieder ab, ohne je etwas gehört zu haben, liegt das
      // meistens am parallel laufenden Pegelmesser. Der wird dann geopfert,
      // der Kreis pulsiert danach erzeugt statt nach echtem Pegel.
      if (!hatEtwasGehoert && Date.now() - gestartet < 500 && this.audio && this.neustarts >= 2) {
        this.messerAus = true;
        this.stopMeter();
        this.startMeter();
      }

      if (this.neustarts > 40 && !this.ohneStille) {
        this.fertig("zu viele Neustarts");
        return;
      }
      // Beim Diktieren hört die Erkennung nie auf. Endet sie wieder und
      // wieder ohne ein Wort, etwa in langer Stille, mit etwas Abstand, damit
      // sie nicht im Kreis startet.
      const warte = this.ohneStille && !hatEtwasGehoert && this.neustarts > 3 ? 900 : NEUSTART_MS;
      setTimeout(() => this.starteErkennung(), warte);
    };

    /**
     * Wachhund gegen den stummen Fehlstart.
     *
     * `start()` wirft nicht immer, wenn es nicht klappt. Auf iOS kommt es vor,
     * dass der Aufruf durchgeht und danach schlicht nichts passiert: kein
     * onstart, kein onerror, kein onend. Für den Nutzer ist das ein Knopf, der
     * nichts tut, und das ist genau das Bild, das die App kaputt aussehen
     * lässt. Kommt kein onstart, wird die Instanz weggeworfen und eine neue
     * aufgesetzt.
     */
    let gestartetGemeldet = false;
    recognition.onstart = () => {
      gestartetGemeldet = true;
      // Ein geglückter Start löscht die Bilanz. Sonst summieren sich über
      // eine lange Freihandsitzung vier einzelne Ausrutscher zu einem Abbruch.
      this.fehlstarts = 0;
    };

    this.recognition = recognition;
    try {
      recognition.start();
      setTimeout(() => {
        if (gestartetGemeldet || !this.active || this.recognition !== recognition) return;
        this.fehlstarts++;
        if (this.fehlstarts > 3) {
          // Dreimal stumm hintereinander ist kein Zufall mehr. Dann bekommt
          // der Nutzer eine Meldung statt eines toten Knopfes.
          this.onState("error", "Das Mikrofon antwortet nicht. Schliess die App einmal ganz und öffne sie neu.");
          this.abbrechen();
          return;
        }
        this.loeseErkennung();
        this.starteErkennung();
      }, START_WACHHUND_MS);
    } catch {
      // Kommt vor, wenn die alte Instanz noch nicht ganz zu ist. Später nochmal.
      setTimeout(() => this.starteErkennung(), NEUSTART_MS * 2);
    }
  }

  /** Setzt die Uhr neu, nach deren Ablauf die Eingabe als beendet gilt. */
  planePause(ms) {
    clearTimeout(this.pauseTimer);
    if (this.ohneStille) return;
    this.pauseTimer = setTimeout(() => this.fertig("pause"), ms);
  }

  /** Der Nutzer tippt auf Fertig. Der Text geht raus, auch mitten im Satz. */
  stop() {
    this.handsFree = false;
    this.fertig("nutzer");
  }

  /**
   * Hält an und gibt den Text zurück, ohne ihn abzuschicken. Für den Stopp
   * beim Diktieren: der Text steht danach im Feld und lässt sich korrigieren,
   * bevor er rausgeht.
   */
  async beenden() {
    if (!this.active) return "";
    let text = "";
    const alt = this.onFinal;
    this.onFinal = (t) => { text = t; };
    this.handsFree = false;
    try { await this.fertig("bearbeiten"); } finally { this.onFinal = alt; }
    return text;
  }

  /**
   * Beendet die Aufnahme und schickt ab, was verstanden wurde.
   * Ohne Text wird nichts geschickt, im Freihandmodus wird neu gehört.
   */
  async fertig(grund = "nutzer") {
    if (!this.active) return;
    this.active = false;
    this.lauf++;
    laufende.delete(this);
    clearTimeout(this.pauseTimer);
    clearTimeout(this.maxTimer);
    this.loeseErkennung();
    this.stopMeter();
    this.onState("idle");
    // Beim Anhalten schliesst die native Erkennung das letzte Stück ab, das
    // kann noch ein Wort mehr sein als beim letzten Abruf.
    const nativ = await this.stoppeNativ();
    if (nativ) this.letzterInterim = nativ;

    const text = this.text(this.letzterInterim || "");
    this.gesammelt = "";
    this.letzterInterim = "";
    if (text) { this.stilleRunden = 0; this.onFinal(text, grund); return; }
    // Freihand hört nach Stille von vorn zu, aber nicht für immer: nach drei
    // leeren Runden ist niemand mehr da, und das Mikrofon geht aus.
    if (this.handsFree && (this.dauerhaft || ++this.stilleRunden < 3)) setTimeout(() => { if (this.handsFree) this.start(); }, 400);
    else this.stilleRunden = 0;
  }

  /** Bricht ab und wirft weg. Nur bei verweigertem Mikrofon. */
  abbrechen() {
    this.active = false;
    this.lauf++;
    laufende.delete(this);
    this.handsFree = false;
    this.stoppeNativ();
    clearTimeout(this.pauseTimer);
    clearTimeout(this.maxTimer);
    this.loeseErkennung();
    this.stopMeter();
    this.gesammelt = "";
    this.letzterInterim = "";
    this.onState("idle");
  }

  loeseErkennung() {
    const recognition = this.recognition;
    this.recognition = null;
    if (!recognition) return;
    recognition.onend = null;
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.onstart = null;
    try { recognition.stop(); } catch { /* schon beendet */ }
    try { recognition.abort(); } catch { /* kennt nicht jeder Browser */ }
  }

  async startMeter() {
    // Auf iOS teilen sich Spracherkennung und getUserMedia dasselbe Mikrofon,
    // und die Erkennung verliert. Symptom: beim ersten Mal geht es, danach
    // startet die Erkennung stumm nicht mehr. Der Pegelmesser ist nur für die
    // Animation des Kreises da. Ein pulsierender Kreis ist keinen kaputten
    // Knopf wert, deshalb läuft dort von vornherein die erzeugte Welle.
    if (IST_IOS || this.audio || this.messerAus) return this.startErsatzMeter();
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const context = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
      const source = context.createMediaStreamSource(this.stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.75;
      source.connect(analyser);
      this.audio = { context, analyser, data: new Uint8Array(analyser.frequencyBinCount) };
      const tick = () => {
        if (!this.audio) return;
        this.audio.analyser.getByteTimeDomainData(this.audio.data);
        let sum = 0;
        for (const value of this.audio.data) {
          const centered = (value - 128) / 128;
          sum += centered * centered;
        }
        const rms = Math.sqrt(sum / this.audio.data.length);
        this.onLevel(Math.min(1, rms * 4));
        this.raf = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // Kein Mikrofonzugriff für die Messung. Der Kreis pulsiert dann erzeugt.
      this.audio = null;
      this.startErsatzMeter();
    }
  }

  /** Erzeugte Welle, damit der Kreis auch ohne echten Pegel lebt. */
  startErsatzMeter() {
    cancelAnimationFrame(this.raf);
    let phase = 0;
    const tick = () => {
      if (!this.active) return;
      phase += 0.09;
      this.onLevel(0.32 + Math.sin(phase) * 0.22 + Math.sin(phase * 2.3) * 0.1);
      this.raf = requestAnimationFrame(tick);
    };
    tick();
  }

  stopMeter() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.onLevel(0);
    if (this.stream) {
      for (const track of this.stream.getTracks()) track.stop();
      this.stream = null;
    }
    if (this.audio) {
      this.audio.context.close().catch(() => {});
      this.audio = null;
    }
  }
}

/**
 * Deutsche Stimmen, die das Gerät anbietet, sortiert nach Eignung.
 *
 * Vorher nahm die App die erste deutsche Stimme aus der Liste. Auf einem iPhone
 * ist das die weibliche Standardstimme in Basisqualität, und die klingt genau
 * so abgehackt, wie ein Sprachassistent klingen kann.
 *
 * Sortiert wird nach drei Kriterien, in dieser Reihenfolge:
 *
 * 1. Qualität. Apple und Google liefern zu vielen Stimmen eine bessere Variante
 *    nach, erkennbar an "Enhanced", "Premium" oder "Neural" im Namen. Der
 *    Unterschied zwischen Basis und Premium ist grösser als der zwischen zwei
 *    verschiedenen Stimmen.
 * 2. Geschlecht. Männliche Stimmen zuerst, weil der Nutzer das so will. Die
 *    Namensliste deckt die gängigen deutschen Systemstimmen ab. Welche davon
 *    installiert sind, unterscheidet sich je Gerät, deshalb ist die Liste eine
 *    Reihenfolge und keine Bedingung.
 * 3. Lokal vor Netz. Eine lokale Stimme fängt sofort an, eine Netzstimme
 *    stockt beim ersten Satz.
 */
const MAENNLICHE_STIMMEN = [
  "markus", "yannick", "jannik", "martin", "viktor", "conrad", "daniel",
  "stefan", "hans", "klaus",
];

/**
 * Spassstimmen von iOS, die unter Deutsch mitlaufen.
 *
 * Apple liefert unter jeder Sprache einen Satz Novelty- und
 * Eloquence-Stimmen mit: Eddy, Flo, Reed, Rocko, Sandy, Shelley, Grandma,
 * Grandpa, Zarvox und so weiter. Sie tragen ein deutsches Sprachkuerzel und
 * blaehen die Liste auf zwanzig Eintraege auf, von denen keiner brauchbar
 * ist. Ein Coach, der wie Zarvox klingt, wird nicht ernst genommen.
 *
 * Geprueft wird auf Wortgrenzen: "flo" steckt in "Florian".
 */
const SPASSSTIMMEN = [
  "eddy", "flo", "reed", "rocko", "sandy", "shelley", "grandma", "grandpa",
  "bahh", "bells", "boing", "bubbles", "cellos", "jester", "organ",
  "superstar", "trinoids", "whisper", "wobble", "zarvox", "albert", "fred",
  "junior", "kathy", "ralph", "bruce", "hysterical", "deranged",
];

/** Eine Spass- oder Eloquence-Stimme, die niemand als Coach hoeren will. */
export function istSpassstimme(v) {
  const name = (v?.name || "").toLowerCase();
  if (/eloquence/.test(name)) return true;
  return SPASSSTIMMEN.some((s) => new RegExp(`\\b${s}\\b`).test(name));
}

/**
 * Die Stimmen der iPhone App, aus AVSpeechSynthesizer.
 *
 * Die Web Ansicht meldet auf dem iPhone nur Basisstimmen, auf deutsch genau
 * Anna. Die native Sprachausgabe sieht dagegen jede Stimme, die unter
 * Bedienungshilfen, Gesprochene Inhalte geladen ist, in Erweitert und
 * Premium, und damit auch Männerstimmen. In der App läuft deshalb beides,
 * Liste und Ausgabe, über `SprachePlugin.swift`. Fehlt das Plugin in einer
 * älteren Fassung der App, bleibt die Liste leer und alles läuft wie im
 * Browser.
 */
let nativeStimmen = [];

async function nativeStimmenLaden() {
  if (!istNativ()) return [];
  try {
    const { stimmen } = await nativAufruf("Sprache", "stimmen");
    nativeStimmen = (stimmen || []).map((v) => ({
      name: v.name,
      lang: v.lang,
      voiceURI: v.id,
      localService: true,
      qualitaet: Number(v.qualitaet) || 1,
      geschlecht: v.geschlecht || "",
      nativ: true,
    }));
  } catch {
    nativeStimmen = [];
  }
  return nativeStimmen;
}

const nativGeladen = nativeStimmenLaden();

// Wer in den Einstellungen eine Stimme lädt und zurückkommt, soll sie ohne
// Neustart der App in der Liste finden.
if (istNativ()) {
  globalThis.document?.addEventListener("visibilitychange", () => {
    if (globalThis.document.visibilityState !== "visible") return;
    nativeStimmenLaden().then(() => globalThis.dispatchEvent?.(new Event("daevo-stimmen")));
  });
}

function nativAusgabe() {
  return istNativ() && nativeStimmen.length > 0;
}

/** Qualitätsstufe einer Stimme: 3 Premium, 2 Erweitert, 1 Basis. */
export function stimmQualitaet(v) {
  if (v?.qualitaet) return v.qualitaet;
  const name = (v?.name || "").toLowerCase();
  if (/premium|neural|natural/.test(name)) return 3;
  if (/enhanced|erweitert/.test(name)) return 2;
  return 1;
}

/** Ob die Stimme männlich ist. Nativ meldet iOS das, im Browser bleibt die Namensliste. */
export function istMaennlich(v) {
  if (v?.geschlecht) return v.geschlecht === "m";
  const name = (v?.name || "").toLowerCase();
  return MAENNLICHE_STIMMEN.some((m) => name.includes(m));
}

/** Der Schlüssel, unter dem die Wahl gespeichert wird. Namen sind nativ nicht eindeutig. */
export function stimmSchluessel(v) {
  return v?.voiceURI || v?.name || "";
}

/**
 * Alle Stimmen des Geraets, die brauchbaren zuerst.
 *
 * Frueher stand hier ein Filter auf lang beginnt mit "de", und alles andere
 * fiel raus. Das war falsch. Welches Sprachkuerzel eine nachgeladene Stimme
 * traegt, entscheidet das Betriebssystem, nicht der Nutzer, und wer sich auf
 * dem iPhone eine Stimme herunterlaedt, will sie auch benutzen koennen. Eine
 * Auswahl, die eine installierte Stimme verschweigt, ist ein Fehler und keine
 * Hilfe.
 *
 * Deutsche Stimmen stehen oben, der Rest darunter. Ausgeblendet wird nichts.
 */
export function alleStimmen() {
  let alle;
  if (nativAusgabe()) alle = nativeStimmen;
  else if (voiceSupport.ausgabe) alle = globalThis.speechSynthesis.getVoices() || [];
  else return [];
  return [...alle]
    .map((v) => ({ stimme: v, punkte: stimmPunkte(v) }))
    .sort((a, b) => b.punkte - a.punkte)
    .map((x) => x.stimme);
}

/** Traegt die Stimme ein deutsches Sprachkuerzel. */
export function istDeutsch(v) {
  return Boolean(v?.lang) && v.lang.toLowerCase().replace("_", "-").startsWith("de");
}

/** Nur die deutschen. Fuer die Vorauswahl, wenn der Nutzer nichts gewaehlt hat. */
export function deutscheStimmen() {
  return alleStimmen().filter(istDeutsch);
}

/**
 * Die Stimmen, die zur Wahl stehen: deutsch und ernst gemeint.
 *
 * Kurz stand hier jede Stimme des Geraets, deutsche zuerst. Das war die
 * Ueberkorrektur auf einen vorherigen Fehler und im Betrieb schlimmer als
 * das Problem: dreissig Eintraege in fremden Sprachen, dazwischen die drei,
 * die jemand wirklich will. Eine Auswahl, die man durchsuchen muss, ist
 * keine Auswahl.
 *
 * Meldet das Geraet keine einzige deutsche Stimme, gibt es die ganze Liste
 * zurueck. Gar keine Wahl waere schlechter als eine unsortierte.
 */
export function waehlbareStimmen() {
  const deutsch = alleStimmen().filter(istDeutsch).filter((v) => !istSpassstimme(v));
  if (deutsch.length) return deutsch;
  const ohneSpass = alleStimmen().filter((v) => !istSpassstimme(v));
  return ohneSpass.length ? ohneSpass : alleStimmen();
}

/**
 * Wartet, bis das Geraet seine Stimmen gemeldet hat.
 *
 * getVoices gibt beim ersten Aufruf oft eine leere Liste zurueck und fuellt
 * sie erst danach. Safari meldet das ueber voiceschanged, aber nicht immer und
 * nicht immer nur einmal. Ohne dieses Warten stand im Profil "keine deutsche
 * Stimme gefunden", obwohl welche installiert waren: die Liste war zum
 * Zeitpunkt des Zeichnens schlicht noch leer.
 *
 * Deshalb beides: auf das Ereignis hoeren und zusaetzlich nachsehen. Nach
 * `maxMs` wird zurueckgegeben, was da ist, auch wenn es nichts ist.
 */
export async function stimmenBereit(maxMs = 3000) {
  if (istNativ()) {
    await nativeStimmenLaden();
    if (nativeStimmen.length) return alleStimmen();
  }
  return new Promise((fertig) => {
    if (!voiceSupport.ausgabe) return fertig([]);
    if (alleStimmen().length) return fertig(alleStimmen());

    const synth = globalThis.speechSynthesis;
    let erledigt = false;
    const schliessen = () => {
      if (erledigt) return;
      erledigt = true;
      clearInterval(tick);
      clearTimeout(schluss);
      synth.removeEventListener?.("voiceschanged", pruefen);
      fertig(alleStimmen());
    };
    const pruefen = () => {
      if (alleStimmen().length) schliessen();
    };

    synth.addEventListener?.("voiceschanged", pruefen);
    const tick = setInterval(pruefen, 150);
    const schluss = setTimeout(schliessen, maxMs);
  });
}

function stimmPunkte(v) {
  const name = (v.name || "").toLowerCase();
  let punkte = 0;
  // Qualität wiegt am schwersten. Premium gegen Basis ist ein grösserer
  // Unterschied als jede andere Wahl, auch als das Geschlecht.
  const q = stimmQualitaet(v);
  if (q === 3) punkte += 120;
  else if (q === 2) punkte += 100;
  if (istMaennlich(v)) punkte += 40;
  if (v.localService) punkte += 10;
  // Eine "Eloquence" Stimme auf iOS ist die alte Roboterstimme aus den
  // Neunzigern. Die will niemand hören.
  if (/eloquence|compact/.test(name)) punkte -= 60;
  return punkte;
}

/**
 * Die Stimme, die gesprochen wird.
 *
 * Erst die gewaehlte, egal welche Sprache sie traegt: wer sie ausgewaehlt hat,
 * will sie hoeren. Ohne Wahl die beste deutsche, und wenn es keine gibt, die
 * beste ueberhaupt. Gar nicht zu sprechen waere die schlechteste Antwort.
 */
export function gewaehlteStimme(name) {
  const alle = alleStimmen();
  if (name) {
    const treffer = alle.find((v) => v.voiceURI === name) || alle.find((v) => v.name === name);
    if (treffer) return treffer;
  }
  return waehlbareStimmen()[0] || alle.find(istDeutsch) || alle[0] || null;
}

/**
 * Liest eine Antwort vor. Bricht eine laufende Ausgabe vorher ab.
 *
 * Tempo und Tonhöhe leicht unter dem Standard. Die Voreinstellung klingt
 * gehetzt, und gehetzt klingt maschinell. 0,96 ist knapp unter Normaltempo,
 * hörbar ruhiger, ohne schleppend zu wirken.
 */
let sprechLauf = 0;
export async function speak(text, { onStart, onEnd, enabled = true, stimme, tempo } = {}) {
  if (!enabled || !text) {
    onEnd?.();
    return;
  }
  // Wer unterbricht, will nicht, dass danach das Ende der alten Ausgabe läuft:
  // es öffnete oder schloss das Mikrofon, das er gerade angetippt hatte.
  const lauf = ++sprechLauf;
  const fertig = onEnd;
  onEnd = () => { if (lauf === sprechLauf) fertig?.(); };
  // Der erste Satz kann kommen, bevor die Liste aus der App da ist.
  if (istNativ()) await nativGeladen;
  if (lauf !== sprechLauf) return;
  if (nativAusgabe()) {
    const gewaehlt = gewaehlteStimme(stimme);
    onStart?.();
    nativAufruf("Sprache", "sprechen", {
      text: stripForSpeech(text),
      stimme: gewaehlt?.voiceURI,
      tempo: Number.isFinite(tempo) ? Math.max(0.7, Math.min(1.3, tempo)) : 0.96,
      tonhoehe: 0.95,
    }).then(() => onEnd?.(), () => onEnd?.());
    return;
  }
  if (!voiceSupport.ausgabe) {
    onEnd?.();
    return;
  }
  const synth = globalThis.speechSynthesis;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(stripForSpeech(text));
  const gewaehlt = gewaehlteStimme(stimme);
  // Das Sprachkuerzel folgt der Stimme, nicht umgekehrt. Steht hier fest
  // de-DE, waehrend die gewaehlte Stimme ein anderes Kuerzel traegt, sucht
  // sich manche Engine eine passende andere Stimme und ignoriert die Wahl.
  utterance.lang = gewaehlt?.lang || "de-DE";
  utterance.rate = Number.isFinite(tempo) ? Math.max(0.7, Math.min(1.3, tempo)) : 0.96;
  utterance.pitch = 0.95;
  if (gewaehlt) utterance.voice = gewaehlt;
  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  synth.speak(utterance);
}

export function stopSpeaking() {
  sprechLauf++;
  if (nativAusgabe()) nativAufruf("Sprache", "stoppen").catch(() => {});
  if (voiceSupport.ausgabe) globalThis.speechSynthesis.cancel();
}

/**
 * Text für die Sprachausgabe aufbereiten.
 *
 * Der grösste Teil des Roboterklangs kommt nicht von der Stimme, sondern vom
 * Text. Eine Aufzählung mit Bindestrichen liest die Engine als eine einzige
 * atemlose Kette, Abkürzungen buchstabiert sie, und Uhrzeiten mit Doppelpunkt
 * werden zu "sieben Doppelpunkt drei null".
 *
 * Ein Punkt am Ende einer Aufzählungszeile erzeugt eine echte Sprechpause. Das
 * ist der billigste und wirksamste Hebel, den es hier gibt.
 */
export function stripForSpeech(text) {
  return chatSprechbar(text)
    // Aufzählungszeichen am Zeilenanfang raus, dafür eine Pause dahinter.
    .replace(/^\s*[-*•]\s*/gm, "")
    // Zeilen ohne Satzzeichen am Ende bekommen einen Punkt, sonst hetzt die
    // Engine ohne Luft in die nächste Zeile.
    .replace(/([^.!?:,])\n/g, "$1.\n")
    // Auszeichnung, Bilder und Adressen liest niemand vor.
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/https?:\/\/(?:www\.)?([^\s/]+)\S*/g, "$1")
    .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "")
    .replace(/\s*→\s*/g, ", ")
    // Dauer vor Uhrzeit: "1:24 h" sind 1 Stunde 24, nicht 1 Uhr 24.
    .replace(/\b(\d{1,2}):(\d{2})\s*(?:h|Std\.?|Stunden)(?![\p{L}])/gu, (_, h, m) => `${Number(h)} ${Number(h) === 1 ? "Stunde" : "Stunden"}${Number(m) ? ` ${Number(m)} ${Number(m) === 1 ? "Minute" : "Minuten"}` : ""}`)
    // Bereiche: "6-10" und "18:00-19:30". Ein Datum wie 2026-12-22 bleibt.
    .replace(/(?<![\d-])(\d{1,2}:\d{2}|\d{1,4}(?:,\d+)?)\s*[-–]\s*(\d{1,2}:\d{2}|\d{1,4}(?:,\d+)?)(?![\d-])/g, "$1 bis $2")
    .replace(/(\d)\s*[x×]\s*(?=\d)/g, "$1 mal ")
    .replace(/(\d)\s*[x×](?![\p{L}\d])/gu, "$1 mal")
    .replace(/\bg\s*\/\s*kg\b/g, "Gramm je Kilo").replace(/(\d)g\s*\/\s*kg\b/g, "$1 Gramm je Kilo")
    .replace(/(?<![\p{L}])kcal\s*\/\s*(?:Tag|d)\b/giu, "Kilokalorien am Tag")
    .replace(/(?<![\p{L}])kcal(?![\p{L}])/giu, " Kilokalorien")
    .replace(/(\d)\s*g\b/g, "$1 Gramm")
    .replace(/(\d)\s*mg\b/g, "$1 Milligramm")
    .replace(/(\d)\s*ml\b/g, "$1 Milliliter")
    .replace(/(\d)\s*l\b/g, "$1 Liter")
    .replace(/(\d)\s*EL\b/g, "$1 Esslöffel")
    .replace(/(\d)\s*TL\b/g, "$1 Teelöffel")
    .replace(/(\d)\s*kg\b/g, "$1 Kilo")
    .replace(/(\d)\s*km\b/g, "$1 Kilometer")
    .replace(/(\d)\s*ms\b/g, "$1 Millisekunden")
    .replace(/(\d)\s*bpm\b/g, "$1 Schläge pro Minute")
    .replace(/(\d)\s*°\s*C\b/g, "$1 Grad")
    .replace(/(\d)\s*min\b\.?(?=\s|[,.;:!?)]|$)/gi, "$1 Minuten")
    .replace(/(\d)\s*h\b/g, "$1 Stunden")
    .replace(/(?<![\d.,])1 (Minute|Stunde)n\b/g, "1 $1")
    // Uhrzeiten: "14:30" wird sonst als Doppelpunkt gelesen, "07" als Null Sieben.
    // Steht "Uhr" schon dahinter, fällt es weg, sonst heisst es "14 Uhr 30 Uhr".
    .replace(/\b(\d{1,2}):(\d{2})\s*Uhr\b/g, "$1:$2")
    .replace(/\b(\d{1,2}):(\d{2})\b/g, (_, h, m) => `${Number(h)} Uhr${Number(m) ? ` ${Number(m)}` : ""}`)
    .replace(/\bmind\./gi, "mindestens").replace(/\bmax\./gi, "höchstens").replace(/\binkl\./gi, "inklusive")
    .replace(/\bevtl\./gi, "eventuell").replace(/\bd\.\s?h\./gi, "das heißt")
    .replace(/\bz\.\s?B\./gi, "zum Beispiel")
    .replace(/\bca\./gi, "circa")
    .replace(/\busw\./gi, "und so weiter")
    .replace(/\bbzw\./gi, "beziehungsweise")
    .replace(/\bEUR\b|€/g, "Euro")
    .replace(/\bTDEE\b/g, "Tagesbedarf")
    .replace(/\bPT\b/g, "Personal Training")
    // Mehrfache Leerzeichen und Zeilen zusammenfassen, Absätze werden zu Pausen.
    .replace(/\n{2,}/g, ". ")
    .replace(/\n/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\.\s*\./g, ".")
    .trim();
}
