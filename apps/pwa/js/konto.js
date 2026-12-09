/**
 * Das Konto auf dem eigenen Server.
 *
 * Läuft die App über `KONFIG.chatUrl`, holt sie sich beim ersten Start einen
 * Kontoschlüssel und schickt ihn bei jeder Modellanfrage mit. Der Server zählt
 * daran Nachrichten und Kosten je Person und setzt die Grenze der Abostufe.
 * Gespräche, Notizen und Zahlen bleiben auf dem Gerät, auf dem Server liegt
 * nur die Stufe und der Verbrauch des Monats.
 *
 * Der Schlüssel liegt in den Einstellungen und geht damit in die Sicherung.
 * Wer die App neu einrichtet und die Sicherung einspielt, hat sein Konto
 * wieder. Ohne Sicherung ist es weg, und das steht auch im Profil.
 *
 * Kein `document`, kein `window`: das Modul läuft auch in den Tests.
 */
import { nurPro } from "./abo-funktionen.js";
import { KONFIG } from "./konfig.js";
import { store } from "./storage.js";

const basis = () => (KONFIG.chatUrl || "").replace(/\/+$/, "");

/** Der Schlüssel für den Kopf der Modellanfrage, falls es einen gibt. */
export function kontoToken() {
  return store.getSettings().kontoToken || undefined;
}

let laufend = null;

/**
 * Sorgt dafür, dass ein Konto da ist. Scheitert das Netz, läuft die App ohne
 * Konto weiter und versucht es beim nächsten Start nochmal. Ein Fehler hier
 * darf nie den Start blockieren.
 */
export async function kontoSicherstellen(holen = fetch) {
  if (!basis()) return null;
  if (kontoToken()) return kontoToken();
  if (laufend) return laufend;
  laufend = (async () => {
    try {
      const antwort = await holen(`${basis()}/konto`, { method: "POST" });
      if (!antwort.ok) return null;
      const daten = await antwort.json();
      if (!daten?.token) return null;
      store.setSettings({ ...store.getSettings(), kontoToken: daten.token, kontoId: daten.id });
      return daten.token;
    } catch {
      return null;
    } finally {
      laufend = null;
    }
  })();
  return laufend;
}

/**
 * Liest Stufe und Verbrauch. Kennt der Server das Konto nicht mehr, wird der
 * Schlüssel verworfen und ein neues angelegt. Sonst schickte die App einen
 * Schlüssel mit, der nichts zählt, und das Profil zeigte für immer nichts.
 */
export async function kontoStand(holen = fetch) {
  if (!basis()) return null;
  const token = await kontoSicherstellen(holen);
  if (!token) return { fehler: "Der Server ist gerade nicht erreichbar." };
  try {
    const antwort = await holen(`${basis()}/konto`, { headers: { authorization: `Bearer ${token}` } });
    if (antwort.status === 404) {
      const { kontoToken: _t, kontoId: _i, ...rest } = store.getSettings();
      store.setSettings(rest);
      return kontoStand(holen);
    }
    if (!antwort.ok) return { fehler: `Der Server antwortet mit ${antwort.status}.` };
    const stand = await antwort.json();
    // Die Stufe bleibt auf dem Gerät, damit Grenzen ohne Netz gelten, etwa
    // die Zahl der eigenen Rezepte. Der Server bleibt die Quelle.
    // Auch das Ende, denn ohne Netz entscheidet die Sperre allein daran.
    if (stand?.stufe && (stand.stufe !== store.getSettings().kontoStufe || (stand.bis ?? null) !== (store.getSettings().kontoBis ?? null))) {
      store.setSettings({ ...store.getSettings(), kontoStufe: stand.stufe, kontoBis: stand.bis ?? null });
    }
    return stand;
  } catch {
    return { fehler: "Der Server ist gerade nicht erreichbar." };
  }
}

/** Ein Satz für das Profil. Zahlen kommen vom Server, nicht aus der App. */
export function kontoText(stand) {
  if (!stand) return "";
  if (stand.fehler) return stand.fehler;
  const n = stand.verbrauch?.nachrichten ?? 0;
  const g = stand.grenze?.nachrichten ?? 0;
  const anteil = stand.grenze?.budgetMikro ? Math.min(100, Math.round(((stand.verbrauch?.mikro ?? 0) / stand.grenze.budgetMikro) * 100)) : 0;
  const bis = stand.bis ? ` bis ${stand.bis.split("-").reverse().join(".")}` : "";
  // Die Kennung steht dabei, weil sie für jede Anfrage zum Konto gebraucht
  // wird: Abo freischalten, Auskunft, Löschen über die Adresse im Impressum.
  const kennung = stand.id ? ` Kontokennung ${stand.id}.` : "";
  return `Stufe ${stand.name}${bis}. Diesen Monat ${n} von ${g} Nachrichten an die KI, ${anteil} Prozent des Budgets.${kennung}`;
}

/* ---------- Die Sperre ---------- */

/**
 * Ist die App gesperrt? Ohne Testphase oder Abo ist sie es ganz: daevo ist ein
 * Abo und kein Gratisdienst mit bezahlter KI. Eine Entscheidung des Betreibers.
 *
 * Gesperrt wird nur über den eigenen Server. Ohne `chatUrl`, also in der
 * Entwicklerfassung mit eigenem Schlüssel und in der Demo ohne Konto, gibt es
 * kein Konto und damit nichts, was ablaufen könnte.
 *
 * Der Server entscheidet. Ohne Netz gilt der letzte bekannte Stand vom Gerät:
 * war er frei, bleibt es gesperrt, und eine Stufe mit Ende gilt einen Tag
 * darüber hinaus weiter, denn eine Verlängerung kommt manchmal Stunden später
 * an. Ein Gerät, das noch nie einen Stand hatte, wird nicht gesperrt: dort
 * gibt es noch nichts zu schützen, und das Konto entsteht ohnehin erst mit
 * Netz. `bis` ist ein Tag, der Vergleich läuft deshalb über Zeichenketten.
 */
export function sperreFuer(stand, einstellungen = {}, heute, chatUrl = KONFIG.chatUrl) {
  if (!chatUrl) return null;
  const online = Boolean(stand && !stand.fehler);
  const stufe = online ? stand.stufe : einstellungen.kontoStufe;
  const bis = online ? stand.bis : einstellungen.kontoBis;
  if (!stufe) return null;
  if (stufe === "frei") {
    // Wer noch nie ein Abo hatte und dessen Testphase mit dem Abo beginnt,
    // bekommt das Angebot und keine Mitteilung, sie sei vorbei.
    if (online && stand.testphaseMitAbo && !stand.quelle) return { grund: "start" };
    return { grund: online && stand.quelle ? "abgelaufen" : "frei" };
  }
  // Auf dem Server gilt eine abgelaufene Stufe schon als frei. Ohne Netz
  // rechnet das Gerät es nach, mit einem Tag Luft.
  if (bis && !online) {
    const gestern = new Date(`${heute}T12:00:00Z`);
    gestern.setUTCDate(gestern.getUTCDate() - 1);
    if (bis < gestern.toISOString().slice(0, 10)) return { grund: "abgelaufen" };
  }
  return null;
}

/* ---------- Abo anbieten ---------- */

/**
 * Was die Stufen kosten und was sie bringen. Die Grenzen selbst stehen auf
 * dem Server in `workers/push/src/konto.ts`, hier steht nur, was der Nutzer
 * liest. Ändert sich dort eine Zahl, ändert sie sich hier mit.
 *
 * Preise in Cent, damit die Ersparnis gerechnet und nicht abgeschrieben wird.
 * Pro kostet im Jahr acht Monate, Plus rund achteinhalb: wer jährlich zahlt,
 * bringt das Geld sofort und kündigt seltener. Plus liegt seit November 2026
 * bei 11,99 und 99,99 Euro statt 9,99 und 79,99. Gerechnet nach Umsatzsteuer,
 * Apple Provision und KI: beim Jahresabo zu 79,99 Euro blieben nach 15 Prozent
 * Apple 4,76 Euro im Monat, ein Nutzer an der Grenze kostete 6,30 Euro KI.
 */
export const ABO_STUFEN = [
  {
    id: "plus", name: "Plus", monatCent: 1199, jahrCent: 9999,
    punkte: [
      "Dein Coach, der mitdenkt, plant und mit dir redet",
      "Fotos von Teller, Etikett und Kühlschrank auswerten",
      "Rezepte aus deinem Vorrat, mit allen Makros",
      "Trainingspläne, Trainingsmodus und Apple Watch",
      "Bis zu fünf eigene Rezepte",
      "Bis zu 250 Nachrichten an die KI im Monat",
      "Essen per Text und Sprache eintragen zählt nicht mit",
    ],
  },
  {
    id: "pro", name: "Pro", monatCent: 1999, jahrCent: 15999,
    // Alles, was nur Pro hat, kommt aus der Tabelle in abo-funktionen.js.
    punkte: [
      "Alles aus Plus",
      "Bis zu 700 Nachrichten an die KI im Monat",
      ...nurPro().map((f) => f.werbung),
    ],
  },
];

/** Die beiden Zahlweisen. `jahr` steht vorn, weil es die bessere Wahl ist. */
export const ABO_TAKTE = ["jahr", "monat"];

/** 1999 wird "19,99 €". */
export function euro(cent) {
  return `${Math.floor(cent / 100)},${String(cent % 100).padStart(2, "0")} €`;
}

/** Wie viel Prozent das Jahr gegen zwölf Monate spart, abgerundet. */
export function ersparnisProzent(stufe) {
  return Math.floor((1 - stufe.jahrCent / (stufe.monatCent * 12)) * 100);
}

/**
 * Preis und Zeitraum für die Anzeige.
 *
 * Beim Jahr steht der Monatswert daneben, weil 99,99 neben 11,99 sonst teurer
 * aussieht. Abgerundet: aufgerundet stünde dort ein Cent mehr, als es kostet.
 */
export function aboPreis(stufe, takt = "monat") {
  if (takt === "jahr") {
    return {
      preis: euro(stufe.jahrCent),
      zeitraum: "im Jahr",
      zusatz: `${euro(Math.floor(stufe.jahrCent / 12))} im Monat`,
    };
  }
  return { preis: euro(stufe.monatCent), zeitraum: "im Monat", zusatz: "" };
}

const TAG_MS = 86400000;

/** Tage bis einschliesslich `bis`, von `heute` aus. Am letzten Tag ist es 1. */
export function tageUebrig(bis, heute) {
  if (!bis) return null;
  return Math.round((Date.parse(`${bis}T12:00:00Z`) - Date.parse(`${heute}T12:00:00Z`)) / TAG_MS) + 1;
}

/**
 * Ob beim Start ein Hinweis aufs Abo kommt, und welcher.
 *
 * Jede Bedingung hier verhindert eine Meldung. Ein Fenster, das bei jedem
 * Öffnen aufgeht, wird weggedrückt, ohne gelesen zu werden, und dann auch an
 * dem Tag, an dem es wirklich zählt. Deshalb: die letzten zwei Tage der
 * Testphase je einmal, das Ende einmal, und bei Plus einmal im Monat ab 80
 * Prozent. `merken` geht in `settings.aboHinweise`.
 */
export function aboAnlass(stand, gezeigt = {}, heute) {
  if (!stand || stand.fehler) return null;
  if (stand.stufe === "test") {
    const tage = tageUebrig(stand.bis, heute);
    if (tage === null || tage > 2 || gezeigt.tag === heute) return null;
    return {
      art: "testende",
      marke: tage <= 1 ? "Letzter Tag" : "Noch 2 Tage",
      titel: tage <= 1 ? "Heute endet deine Testphase" : "Behalt deinen Coach",
      text: "Danach ist daevo gesperrt, bis du Plus oder Pro hast. Deine Daten bleiben dir erhalten.",
      merken: { tag: heute },
    };
  }
  if (stand.stufe === "frei") {
    if (gezeigt.vorbei) return null;
    return {
      art: "vorbei",
      marke: "Testphase vorbei",
      titel: "Mach mit daevo weiter",
      text: "Deine Testphase ist zu Ende. Mit Plus oder Pro geht es genau dort weiter, wo du aufgehört hast. Deine Daten bleiben erhalten.",
      merken: { vorbei: true, tag: heute },
    };
  }
  if (stand.stufe === "plus") {
    const n = stand.verbrauch?.nachrichten ?? 0;
    const g = stand.grenze?.nachrichten ?? 0;
    if (!g || n < g * 0.8 || gezeigt.monat80 === stand.monat) return null;
    return {
      art: "knapp",
      marke: "80 Prozent verbraucht",
      titel: "Du nutzt daevo richtig viel",
      text: `${n} von ${g} Nachrichten sind diesen Monat verbraucht. Mit Pro hast du fast das Dreifache.`,
      merken: { monat80: stand.monat },
      empfohlen: "pro",
    };
  }
  return null;
}

/**
 * Der Hinweis, wenn eine Nachricht am leeren Kontingent scheitert.
 *
 * Nicht mitten in einem Gespräch über Scham oder Familie. Wer gerade so etwas
 * schreibt und ein Verkaufsfenster bekommt, macht die App nicht wieder auf.
 * Der Satz in der Antwort sagt dort trotzdem, was los ist. Und höchstens
 * einmal die Stunde, sonst kommt es nach jeder Nachricht.
 */
export function aboAnlassLeer(gezeigt = {}, jetzt = Date.now(), modus = "") {
  if (modus === "psyche") return null;
  if (gezeigt.leerUm && jetzt - gezeigt.leerUm < 3600000) return null;
  return {
    art: "leer",
    marke: "KI pausiert",
    titel: "Deinen Coach freischalten",
    text: "Dein Kontingent für diesen Monat ist aufgebraucht. Mit Pro hast du deutlich mehr, sonst geht es zum nächsten Monat weiter.",
    merken: { leerUm: jetzt },
  };
}

/**
 * Wohin der Knopf führt. Ein Zahlungslink des Betreibers, sonst eine Mail an
 * ihn mit der Kontokennung, damit er die Stufe von Hand setzen kann.
 *
 * Je Stufe und Zahlweise ein eigener Link: `plusUrl` und `plusJahrUrl`. Fehlt
 * der Link fürs Jahr, geht eine Mail raus, statt still den Monatslink zu
 * öffnen. Wer jährlich wählt und monatlich abgebucht wird, fühlt sich betrogen.
 *
 * In der iPhone App gibt es keinen Link: digitale Abos laufen dort über den
 * Kauf im App Store, und ein Weg daran vorbei kostet die Freigabe.
 */
export function aboLink(stufe, kontoId, konfig = KONFIG, nativ = false, takt = "monat") {
  if (nativ) return null;
  const s = ABO_STUFEN.find((x) => x.id === stufe);
  if (!s) return null;
  const url = konfig.abo?.[takt === "jahr" ? `${stufe}JahrUrl` : `${stufe}Url`];
  if (url) {
    const u = new URL(url);
    // Stripe ordnet die Zahlung darüber dem Konto zu.
    if (kontoId) u.searchParams.set("client_reference_id", kontoId);
    return u.toString();
  }
  const mail = konfig.angebot?.mail;
  if (!mail) return null;
  const { preis, zeitraum } = aboPreis(s, takt);
  const betreff = encodeURIComponent(`daevo ${s.name} ${takt === "jahr" ? "jährlich" : "monatlich"}`);
  const text = encodeURIComponent(`Hallo, ich möchte daevo ${s.name} für ${preis} ${zeitraum}.\n\nMeine Konto-ID: ${kontoId || "unbekannt"}`);
  return `mailto:${mail}?subject=${betreff}&body=${text}`;
}

/**
 * Die Zeile auf dem Startbildschirm. Sie steht dort, solange es etwas zu
 * sagen gibt, und verschwindet für alle, die Pro haben oder bei Plus noch
 * weit vom Ende entfernt sind: Werbung für etwas, das man schon hat, nervt.
 */
export function aboLeiste(stand, heute) {
  if (!stand || stand.fehler) return null;
  if (stand.stufe === "test") {
    const tage = tageUebrig(stand.bis, heute);
    if (tage === null) return null;
    return { text: tage <= 1 ? "Testphase endet heute." : `Testphase, noch ${tage} Tage.`, knopf: "Plus ansehen" };
  }
  if (stand.stufe === "frei") return { text: "daevo ist ohne Abo gesperrt.", knopf: "Plus ansehen" };
  if (stand.stufe === "plus") {
    const n = stand.verbrauch?.nachrichten ?? 0;
    const g = stand.grenze?.nachrichten ?? 0;
    if (!g || n < g * 0.8) return null;
    return { text: `${n} von ${g} Nachrichten verbraucht.`, knopf: "Pro ansehen", empfohlen: "pro" };
  }
  return null;
}

/**
 * Löscht das Konto auf dem Server. Ohne Server oder ohne Konto gibt es nichts
 * zu löschen, dann kommt null. Kennt der Server das Konto nicht mehr, ist es
 * schon weg, und das zählt als gelöscht.
 */
export async function kontoLoeschen(holen = fetch) {
  if (!basis() || !kontoToken()) return null;
  try {
    const antwort = await holen(`${basis()}/konto`, { method: "DELETE", headers: { authorization: `Bearer ${kontoToken()}` } });
    if (!antwort.ok && antwort.status !== 404) return { ok: false, fehler: `Der Server antwortet mit ${antwort.status}.` };
    const { kontoToken: _t, kontoId: _i, ...rest } = store.getSettings();
    store.setSettings(rest);
    return { ok: true };
  } catch {
    return { ok: false, fehler: "Der Server ist gerade nicht erreichbar." };
  }
}
