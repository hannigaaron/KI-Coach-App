import { artErlaubt, berlinZeit, faelligerImpuls, impulseFuerTag, type Impuls, type ImpulsArt } from "@daevo/core";
import { sendeWebPush, vapidPruefen } from "@daevo/push";
import {
  aboId,
  aboLoeschen,
  aboLoeschenNachId,
  aboNachId,
  aboSpeichern,
  alleAbos,
  endpunktErlaubt,
  sperren,
  type Abo,
} from "./abos.js";
import { auftragAblegen, auftragsMitteilung, faelligeAuftraege } from "./auftrag.js";
import { chatWeiterreichen, geraeteKennung, zaehlen } from "./chat.js";
import {
  geltendeStufe,
  hash,
  kontoAnlegen,
  kontoAusAnfrage,
  kontoLoeschen,
  monatVon,
  NEUE_KONTEN_JE_TAG,
  STUFEN,
  stufeSetzen,
  verbrauchLesen,
} from "./konto.js";
import { gesundheitAbholen, gesundheitAblegen, tagPruefen, werteLesen } from "./gesundheit.js";
import { anmeldungVerknuepfen, googleCodeTauschen, idTokenPruefen, pruefungFuer, type Anbieter } from "./anmeldung.js";
import { appleJwsAnwenden, appleMeldung, stripeEreignis, stripeSignaturPruefen } from "./abo-kauf.js";
import { kalenderHolen } from "./kalender.js";
import { produktSuchen } from "./produkt.js";
import { postAblegen, postAbholen, postMitteilung } from "./postfach.js";
import type { Env, ScheduledEvent } from "./umgebung.js";

/**
 * Der Versand der Tagesimpulse.
 *
 * Warum ein Worker und nicht GitHub Actions: dort startet ein Cron mit fünf
 * bis dreissig Minuten Verzug, gelegentlich mit mehr, und die Abos müssten von
 * Hand in ein Secret geschrieben werden. Hier stimmt die Uhrzeit, und die App
 * meldet sich selbst an.
 *
 * Der Cron läuft alle fünfzehn Minuten und rechnet die Berliner Zeit selbst
 * aus, siehe packages/core/src/zeitzone.ts. Cloudflare kennt nur UTC, und eine
 * feste UTC Zeit ginge im Winter eine Stunde falsch.
 *
 * Rechenzeit ist die knappe Grösse: der Gratis Tarif gibt 10 ms je Lauf.
 * Warten auf das Netz zählt nicht mit, Verschlüsseln und Signieren laufen
 * nativ und liegen weit darunter.
 */

export { VerbrauchZaehler } from "./verbrauch-zaehler.js";

export default {
  async scheduled(_event: ScheduledEvent, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }): Promise<void> {
    ctx.waitUntil(Promise.all([versendeFaellige(env), versendeAuftraege(env)]).then(() => undefined));
  },

  async fetch(anfrage: Request, env: Env, ctx?: { waitUntil(p: Promise<unknown>): void }): Promise<Response> {
    const url = new URL(anfrage.url);
    const kopf = corsKopf(env, anfrage);

    if (anfrage.method === "OPTIONS") return new Response(null, { status: 204, headers: kopf });

    try {
      if (url.pathname === "/schluessel" && anfrage.method === "GET") {
        // Der öffentliche Schlüssel ist nicht geheim. Der Browser braucht ihn
        // beim Anlegen des Abos, und ihn hier zu holen erspart dem Nutzer,
        // ihn von Hand abzutippen.
        return antwort({ oeffentlich: env.VAPID_PUBLIC }, 200, kopf);
      }

      if (url.pathname === "/abo" && anfrage.method === "POST") {
        return await anmelden(anfrage, env, kopf);
      }

      if (url.pathname === "/abo" && anfrage.method === "DELETE") {
        const { endpoint } = (await anfrage.json()) as { endpoint?: string };
        if (!endpoint) return antwort({ fehler: "Ohne endpoint geht nichts." }, 400, kopf);
        await aboLoeschen(env.ABOS, endpoint);
        return antwort({ ok: true }, 200, kopf);
      }

      if (url.pathname === "/probe" && anfrage.method === "POST") {
        return await probe(anfrage, env, kopf);
      }

      if (url.pathname === "/auftrag" && anfrage.method === "POST") {
        return await auftragAnnehmen(anfrage, env, kopf);
      }

      if (url.pathname === "/postfach" && anfrage.method === "POST") {
        return await postEinwerfen(anfrage, env, kopf);
      }

      if (url.pathname === "/postfach" && anfrage.method === "GET") {
        if (!wortStimmt(anfrage, env)) return antwort({ fehler: "Dafür braucht es das Anmeldewort." }, 401, kopf);
        const posten = await postAbholen(env.ABOS);
        return antwort({ ok: true, posten }, 200, kopf);
      }

      if (url.pathname === "/gesundheit" && anfrage.method === "POST") {
        return await gesundheitEinwerfen(anfrage, env, kopf);
      }

      if (url.pathname === "/gesundheit" && anfrage.method === "GET") {
        if (!wortStimmt(anfrage, env)) return antwort({ fehler: "Dafür braucht es das Anmeldewort." }, 401, kopf);
        const tage = await gesundheitAbholen(env.ABOS);
        return antwort({ ok: true, tage }, 200, kopf);
      }

      if (url.pathname === "/chat" && anfrage.method === "POST") {
        // Der Schlüssel liegt hier, nicht im Browser. Warum das der einzige
        // Weg für eine öffentliche App ist, steht in chat.ts.
        const weiter = await chatWeiterreichen(anfrage, env, fetch, ctx ? (p) => ctx.waitUntil(p) : undefined);
        for (const [k, v] of Object.entries(kopf)) weiter.headers.set(k, v);
        return weiter;
      }

      if (url.pathname === "/konto" && anfrage.method === "POST") {
        // Ohne Anmeldung, deshalb je Adresse und Tag begrenzt. Wer ein
        // kostenloses Konto nach dem anderen anlegt, läuft hier auf.
        const neu = await zaehlen(env.ABOS, `konto.neu.${new Date().toISOString().slice(0, 10)}.${await hash(geraeteKennung(anfrage))}`, NEUE_KONTEN_JE_TAG, 60 * 60 * 26);
        if (!neu.erlaubt) return antwort({ fehler: "Von dieser Adresse wurden heute schon genug Konten angelegt." }, 429, kopf);
        const { token, konto } = await kontoAnlegen(env.ABOS, new Date(), { testphase: env.TESTPHASE !== "abo" });
        return antwort({ ok: true, token, id: konto.id, stufe: konto.stufe }, 200, kopf);
      }

      if (url.pathname === "/konto" && anfrage.method === "GET") {
        const gefunden = await kontoAusAnfrage(env.ABOS, anfrage);
        if (!gefunden) return antwort({ fehler: "Dieses Konto kennt der Server nicht." }, 404, kopf);
        const stufe = geltendeStufe(gefunden.konto);
        const s = STUFEN[stufe]!;
        const monat = monatVon();
        return antwort(
          {
            ok: true,
            id: gefunden.konto.id,
            stufe,
            // Die App sperrt sich daran. Eine Stufe ohne Kontingent ist keine
            // Stufe mit weniger, sondern ohne Abo.
            gesperrt: stufe === "frei",
            name: s.name,
            bis: gefunden.konto.bis ?? null,
            login: gefunden.konto.login ?? null,
            quelle: gefunden.konto.quelle ?? null,
            testphaseMitAbo: env.TESTPHASE === "abo",
            monat,
            verbrauch: await verbrauchLesen(env.ABOS, gefunden.konto.id, monat, env.VERBRAUCH),
            grenze: { nachrichten: s.nachrichten, budgetMikro: s.budgetMikro },
          },
          200,
          kopf,
        );
      }

      if (url.pathname === "/konto" && anfrage.method === "DELETE") {
        // Nur mit dem eigenen Schlüssel. Wer ihn hat, hat auch das Gerät.
        const gefunden = await kontoAusAnfrage(env.ABOS, anfrage);
        if (!gefunden) return antwort({ fehler: "Dieses Konto kennt der Server nicht." }, 404, kopf);
        await kontoLoeschen(env.ABOS, gefunden.h, gefunden.konto, new Date(), env.VERBRAUCH);
        return antwort({ ok: true, geloescht: gefunden.konto.id }, 200, kopf);
      }

      if (url.pathname === "/anmeldung" && anfrage.method === "POST") {
        const daten = (await anfrage.json()) as { anbieter?: string; idToken?: string; code?: string; verifier?: string; redirect?: string; nonce?: string };
        const anbieter = daten.anbieter as Anbieter;
        const pruefung = pruefungFuer(anbieter, env);
        if (!pruefung) return antwort({ fehler: "Diese Anmeldung ist auf dem Server nicht eingerichtet." }, 400, kopf);
        let idToken = daten.idToken || "";
        if (!idToken && anbieter === "google" && daten.code && daten.verifier && daten.redirect && env.GOOGLE_IOS_CLIENT_ID) {
          const t = await googleCodeTauschen({ code: daten.code, verifier: daten.verifier, redirect: daten.redirect, clientId: env.GOOGLE_IOS_CLIENT_ID });
          if ("fehler" in t) return antwort({ fehler: t.fehler }, 401, kopf);
          idToken = t.idToken;
        }
        const geprueft = await idTokenPruefen(idToken, pruefung, daten.nonce ? { nonce: daten.nonce } : {});
        if ("fehler" in geprueft) return antwort({ fehler: geprueft.fehler }, 401, kopf);
        const aktuell = await kontoAusAnfrage(env.ABOS, anfrage);
        const r = await anmeldungVerknuepfen(env.ABOS, anbieter, geprueft.sub, aktuell, new Date(), { testphase: env.TESTPHASE !== "abo" });
        return antwort({ ok: true, token: r.token, id: r.konto.id, login: anbieter, neu: r.neu, uebernommen: r.uebernommen }, 200, kopf);
      }

      if (url.pathname === "/appstore" && anfrage.method === "POST") {
        // Die App schickt nach jedem Kauf und beim Start die Transaktion,
        // die StoreKit ihr gegeben hat. Geprüft wird die Signatur von Apple.
        const gefunden = await kontoAusAnfrage(env.ABOS, anfrage);
        if (!gefunden) return antwort({ fehler: "Dafür braucht es ein Konto." }, 401, kopf);
        const { jws } = (await anfrage.json()) as { jws?: string };
        const r = await appleJwsAnwenden(env.ABOS, String(jws || ""), {
          kontoId: gefunden.konto.id,
          bundleId: env.APPLE_AUD || "de.daevo.app",
          produkte: env.APPSTORE_PRODUKTE || "",
        });
        if (r.fehler) return antwort({ fehler: r.fehler }, r.status, kopf);
        return antwort({ ok: true, stufe: r.konto?.stufe, bis: r.konto?.bis ?? null }, 200, kopf);
      }

      if (url.pathname === "/appstore/meldung" && anfrage.method === "POST") {
        const { signedPayload } = (await anfrage.json()) as { signedPayload?: string };
        const r = await appleMeldung(env.ABOS, String(signedPayload || ""), {
          bundleId: env.APPLE_AUD || "de.daevo.app",
          produkte: env.APPSTORE_PRODUKTE || "",
        });
        return antwort(r.fehler ? { fehler: r.fehler } : { ok: true }, r.status, kopf);
      }

      if (url.pathname === "/stripe" && anfrage.method === "POST") {
        const roh = await anfrage.text();
        if (!(await stripeSignaturPruefen(roh, anfrage.headers.get("stripe-signature") || "", env.STRIPE_WEBHOOK_SECRET || ""))) {
          return antwort({ fehler: "Signatur ungültig." }, 400, kopf);
        }
        await stripeEreignis(env.ABOS, JSON.parse(roh), env.STRIPE_PREISE || "");
        return antwort({ ok: true }, 200, kopf);
      }

      if (url.pathname === "/produkt" && anfrage.method === "GET") {
        const r = await produktSuchen(url.searchParams.get("q"));
        return new Response(r.text, { status: r.status, headers: { ...kopf, "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=3600" } });
      }

      if (url.pathname === "/kalender" && anfrage.method === "POST") {
        // Nur mit Konto: sonst ruft jeder über diesen Worker fremde Kalender ab.
        if (!(await kontoAusAnfrage(env.ABOS, anfrage))) return antwort({ fehler: "Dafür braucht es ein Konto." }, 401, kopf);
        const { url: adresse } = (await anfrage.json()) as { url?: string };
        const r = await kalenderHolen(String(adresse || ""));
        if (r.status !== 200) return antwort({ fehler: r.fehler }, r.status, kopf);
        return new Response(r.text, { status: 200, headers: { ...kopf, "content-type": "text/calendar; charset=utf-8", "cache-control": "no-store" } });
      }

      if (url.pathname === "/konto/stufe" && anfrage.method === "POST") {
        // Von Hand durch den Betreiber, bis ein Kauf im App Store das übernimmt.
        if (!wortStimmt(anfrage, env)) return antwort({ fehler: "Dafür braucht es das Anmeldewort." }, 401, kopf);
        const { konto, stufe, bis } = (await anfrage.json()) as { konto?: string; stufe?: string; bis?: string };
        if (!konto || !stufe) return antwort({ fehler: "Es braucht konto und stufe." }, 400, kopf);
        const neu = await stufeSetzen(env.ABOS, konto, stufe, bis);
        if (!neu) return antwort({ fehler: "Konto unbekannt oder Stufe oder Datum ungültig." }, 400, kopf);
        return antwort({ ok: true, konto: neu }, 200, kopf);
      }

      if (url.pathname === "/stand" && anfrage.method === "GET") {
        const abos = await alleAbos(env.ABOS);
        const { tag, zeit, versatz } = berlinZeit();
        return antwort(
          { geraete: abos.length, tag, zeit, versatz, impulse: impulseFuerTag(tag).map((i) => `${i.at} ${i.art}`) },
          200,
          kopf,
        );
      }

      return antwort({ fehler: "Diesen Weg gibt es nicht." }, 404, kopf);
    } catch (fehler) {
      return antwort({ fehler: fehler instanceof Error ? fehler.message : String(fehler) }, 500, kopf);
    }
  },
};

/* ---------- Versand ---------- */

/**
 * Die Aufträge, die an Zahlen des Nutzers hängen.
 *
 * Getrennt vom Impulsversand, weil hier je Gerät ein anderer Text rausgeht.
 * Die Impulse sind für alle gleich, ein Auftrag gilt genau einem Gerät.
 */
export async function versendeAuftraege(env: Env, jetzt: number = Date.now()): Promise<number> {
  const schluessel = { oeffentlich: env.VAPID_PUBLIC, privat: env.VAPID_PRIVATE };
  let zugestellt = 0;
  for (const auftrag of await faelligeAuftraege(env.ABOS, jetzt)) {
    const abo = await aboNachId(env.ABOS, auftrag.aboId);
    // Das Gerät hat sich abgemeldet, seit der Auftrag abgelegt wurde. Der
    // Auftrag ist damit erledigt, nicht gescheitert.
    if (!abo) continue;
    const ergebnis = await sendeWebPush({
      abo,
      inhalt: auftragsMitteilung(auftrag),
      schluessel,
      kontakt: env.PUSH_KONTAKT,
    });
    if (ergebnis.ok) zugestellt++;
    else if (ergebnis.abgelaufen) await aboLoeschenNachId(env.ABOS, auftrag.aboId);
    else console.error(`[auftrag] ${auftrag.art} status=${ergebnis.status} ${ergebnis.fehler ?? ""}`);
  }
  return zugestellt;
}

export async function versendeFaellige(env: Env, jetzt: Date = new Date()): Promise<void> {
  const { tag, zeit } = berlinZeit(jetzt);
  const impuls = faelligerImpuls(tag, zeit);
  if (!impuls) return;

  // Der Impuls gilt nur zu seiner Minute. Der Cron läuft öfter, damit ein
  // ausgefallener Lauf nicht den ganzen Tag verschiebt, aber eine Nachricht
  // eine Viertelstunde zu spät ist keine Nachricht mehr zur richtigen Zeit.
  if (impuls.at !== zeit) return;
  if (!(await sperren(env.ABOS, tag, impuls.art))) return;

  await verschicke(env, impuls, tag);
}

async function verschicke(env: Env, impuls: Impuls, tag?: string): Promise<{ zugestellt: number; geraete: number }> {
  const schluessel = { oeffentlich: env.VAPID_PUBLIC, privat: env.VAPID_PRIVATE };
  const abos = await alleAbos(env.ABOS);
  const inhalt = {
    titel: impuls.titel,
    text: impuls.text,
    // Die Marke ist die Art, nicht die Uhrzeit. Läuft der Versand doppelt,
    // ersetzt die zweite Nachricht die erste, statt sich darunter zu stapeln.
    marke: `impuls-${impuls.art}`,
    ziel: impuls.frage ? `./?impuls=${impuls.art}` : "./",
    daten: { art: impuls.art, frage: impuls.frage, at: impuls.at },
  };

  let zugestellt = 0;
  for (const { id, abo } of abos) {
    // Wer im Fragebogen Bereiche gewählt hat, bekommt nur Impulse dazu.
    if (!artErlaubt(abo.bereiche, impuls.art)) continue;
    // Was heute schon eingetragen oder beantwortet ist, kommt nicht mehr.
    if (tag && abo.erledigt?.tag === tag && abo.erledigt.arten.includes(impuls.art as ImpulsArt)) continue;
    const ergebnis = await sendeWebPush({ abo, inhalt, schluessel, kontakt: env.PUSH_KONTAKT });
    if (ergebnis.ok) zugestellt++;
    // 404 und 410 heissen, dass der Browser das Abo aufgegeben hat. Es weiter
    // mitzuschleppen kostet bei jedem Versand eine Anfrage, die nie ankommt.
    else if (ergebnis.abgelaufen) await aboLoeschenNachId(env.ABOS, id);
    else console.error(`[push] ${impuls.art} status=${ergebnis.status} ${ergebnis.fehler ?? ""}`);
  }
  return { zugestellt, geraete: abos.length };
}

/* ---------- Wege ---------- */

async function anmelden(anfrage: Request, env: Env, kopf: Record<string, string>): Promise<Response> {
  if (env.ANMELDE_WORT && anfrage.headers.get("x-daevo-wort") !== env.ANMELDE_WORT) {
    return antwort({ fehler: "Das Anmeldewort stimmt nicht." }, 401, kopf);
  }
  const abo = (await anfrage.json()) as Abo;
  if (!abo?.endpoint || !abo.keys?.p256dh || !abo.keys?.auth) {
    return antwort({ fehler: "Das ist kein vollständiges Abo." }, 400, kopf);
  }
  if (!endpunktErlaubt(abo.endpoint)) {
    return antwort({ fehler: "Dieser Endpunkt gehört zu keinem bekannten Push Dienst." }, 400, kopf);
  }
  try {
    const { neu, id } = await aboSpeichern(env.ABOS, abo);
    return antwort({ ok: true, neu, id }, 200, kopf);
  } catch (fehler) {
    return antwort({ fehler: fehler instanceof Error ? fehler.message : String(fehler) }, 409, kopf);
  }
}

/**
 * Eine Nachricht sofort schicken, zum Prüfen der Einrichtung.
 *
 * Braucht das Anmeldewort, auch wenn die Anmeldung selbst offen ist. Sonst
 * könnte jeder, der die Adresse kennt, dem Nutzer den ganzen Tag Nachrichten
 * schicken.
 */
async function probe(anfrage: Request, env: Env, kopf: Record<string, string>): Promise<Response> {
  if (!env.ANMELDE_WORT || anfrage.headers.get("x-daevo-wort") !== env.ANMELDE_WORT) {
    return antwort({ fehler: "Dafür braucht es das Anmeldewort." }, 401, kopf);
  }
  await vapidPruefen({ oeffentlich: env.VAPID_PUBLIC, privat: env.VAPID_PRIVATE });

  const { tag, zeit } = berlinZeit();
  const { art } = (await anfrage.json().catch(() => ({}))) as { art?: string };
  const impuls = art
    ? impulseFuerTag(tag).find((i) => i.art === art)
    : (faelligerImpuls(tag, zeit) ?? impulseFuerTag(tag)[0]);
  if (!impuls) {
    return antwort({ fehler: `Unbekannte Art: ${art}` }, 400, kopf);
  }

  const ergebnis = await verschicke(env, impuls);
  return antwort({ ok: true, art: impuls.art, ...ergebnis }, 200, kopf);
}

/**
 * Ein Auftrag von der App.
 *
 * Ohne Anmeldewort, und das ist Absicht: die Fassung für Nutzer kennt keines.
 * Die Absicherung liegt woanders. Der Auftrag trägt keinen Text, sondern nur
 * eine Art und eine Zahl, und er geht nur an ein Gerät, das schon angemeldet
 * ist. Wer einen fremden Endpunkt kennt, kann damit also höchstens eine
 * Trainingsfrage auslösen, keinen eigenen Text auf einen Sperrbildschirm
 * legen. Warum das so gebaut ist, steht in auftrag.ts.
 */
async function auftragAnnehmen(anfrage: Request, env: Env, kopf: Record<string, string>): Promise<Response> {
  const daten = (await anfrage.json().catch(() => ({}))) as {
    endpoint?: string;
    art?: string;
    at?: number;
    tageOhne?: unknown;
    geplanteEinheiten?: unknown;
    bereich?: unknown;
    gegenBereich?: unknown;
    prozent?: unknown;
    minutenOffen?: unknown;
  };
  if (!daten.endpoint) return antwort({ fehler: "Ohne endpoint geht nichts." }, 400, kopf);
  if (!endpunktErlaubt(daten.endpoint)) {
    return antwort({ fehler: "Dieser Endpunkt gehört zu keinem bekannten Push Dienst." }, 400, kopf);
  }

  const id = await aboId(daten.endpoint);
  if (!(await aboNachId(env.ABOS, id))) {
    return antwort({ fehler: "Dieses Gerät ist nicht angemeldet." }, 404, kopf);
  }

  try {
    const auftrag = await auftragAblegen(env.ABOS, id, {
      art: String(daten.art ?? ""),
      at: Number(daten.at),
      tageOhne: daten.tageOhne,
      geplanteEinheiten: daten.geplanteEinheiten,
      bereich: daten.bereich,
      gegenBereich: daten.gegenBereich,
      prozent: daten.prozent,
      minutenOffen: daten.minutenOffen,
    });
    return antwort({ ok: true, art: auftrag.art, at: auftrag.at }, 200, kopf);
  } catch (fehler) {
    return antwort({ fehler: fehler instanceof Error ? fehler.message : String(fehler) }, 400, kopf);
  }
}

/**
 * Ein Satz aus dem Siri Kurzbefehl.
 *
 * Braucht das Anmeldewort. Ohne es könnte jeder, der die Adresse kennt, dem
 * Nutzer Sätze unterschieben, und die App würde sie als seine eigenen
 * verarbeiten. Das ist der einzige Weg in diesem Worker, über den fremder
 * Text in die App des Nutzers gelangt, also hängt hier das Wort und nicht
 * nur die Herkunftsprüfung.
 *
 * Der Kurzbefehl kommt nicht aus einem Browser, deshalb schickt er keine
 * Herkunft mit, und CORS greift hier nicht. Das Wort ist die Absicherung.
 */
async function postEinwerfen(anfrage: Request, env: Env, kopf: Record<string, string>): Promise<Response> {
  if (!wortStimmt(anfrage, env)) {
    return antwort({ fehler: "Dafür braucht es das Anmeldewort." }, 401, kopf);
  }

  // Der Kurzbefehl schickt am einfachsten reinen Text. JSON geht auch, damit
  // die App denselben Weg benutzen kann.
  const typ = anfrage.headers.get("content-type") || "";
  let text = "";
  if (typ.includes("application/json")) {
    const daten = (await anfrage.json().catch(() => ({}))) as { text?: string };
    text = String(daten.text ?? "");
  } else {
    text = await anfrage.text();
  }

  let posten;
  try {
    posten = await postAblegen(env.ABOS, text);
  } catch (fehler) {
    return antwort({ fehler: fehler instanceof Error ? fehler.message : String(fehler) }, 400, kopf);
  }

  // Die Mitteilung ist der eigentliche Weg zurück. Ohne sie müsste der Nutzer
  // von sich aus die App öffnen, und dann hätte er auch gleich tippen können.
  const schluessel = { oeffentlich: env.VAPID_PUBLIC, privat: env.VAPID_PRIVATE };
  const inhalt = { ...postMitteilung(posten.text), daten: { postfach: true } };
  const abos = await alleAbos(env.ABOS);
  let zugestellt = 0;
  for (const { id, abo } of abos) {
    const ergebnis = await sendeWebPush({ abo, inhalt, schluessel, kontakt: env.PUSH_KONTAKT });
    if (ergebnis.ok) zugestellt++;
    else if (ergebnis.abgelaufen) await aboLoeschenNachId(env.ABOS, id);
  }

  // Der Satz liegt auch dann im Postfach, wenn keine Mitteilung ankommt. Die
  // App holt ihn beim nächsten Öffnen. Deshalb ist das kein Fehler, sondern
  // eine Zahl in der Antwort.
  return antwort({ ok: true, zugestellt, geraete: abos.length }, 200, kopf);
}

/**
 * Nimmt die Health Werte aus dem Kurzbefehl an.
 *
 * Das Anmeldewort ist Pflicht, wie beim Postfach: was hier liegt, schreibt
 * die App ohne Rückfrage in die Tage. Die Antwort nennt, was übernommen und
 * was verworfen wurde. Der Kurzbefehl zeigt sie an, und ein Tippfehler in
 * einem Schlüssel fällt damit beim ersten Lauf auf und nicht erst nach einer
 * Woche ohne Schritte.
 */
async function gesundheitEinwerfen(anfrage: Request, env: Env, kopf: Record<string, string>): Promise<Response> {
  if (!wortStimmt(anfrage, env)) {
    return antwort({ fehler: "Dafür braucht es das Anmeldewort." }, 401, kopf);
  }
  const roh = (await anfrage.json().catch(() => null)) as Record<string, unknown> | null;
  if (!roh || typeof roh !== "object") {
    return antwort({ fehler: "Erwartet wird JSON, im Kurzbefehl Anfragetext auf JSON stellen." }, 400, kopf);
  }
  const tag = tagPruefen(roh.tag, berlinZeit().tag);
  if (!tag) {
    return antwort({ fehler: "Der Tag muss JJJJ-MM-TT sein und darf höchstens zwei Tage zurückliegen." }, 400, kopf);
  }
  const { werte, verworfen, unbekannt } = werteLesen(roh);
  if (Object.keys(werte).length === 0) {
    return antwort({ fehler: "Kein einziger Wert war lesbar.", verworfen, unbekannt }, 400, kopf);
  }
  await gesundheitAblegen(env.ABOS, tag, werte);
  return antwort({ ok: true, tag, uebernommen: werte, verworfen, unbekannt }, 200, kopf);
}

function wortStimmt(anfrage: Request, env: Env): boolean {
  if (!env.ANMELDE_WORT) return false;
  return anfrage.headers.get("x-daevo-wort") === env.ANMELDE_WORT;
}

/* ---------- Kleinkram ---------- */

function antwort(koerper: unknown, status: number, kopf: Record<string, string>): Response {
  return new Response(JSON.stringify(koerper), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...kopf },
  });
}

/**
 * Nur die eigene App darf den Worker aufrufen.
 *
 * Ohne diese Begrenzung kann jede fremde Seite im Browser eines Besuchers
 * Abos anlegen und löschen. Mehrere Adressen gehen durch Komma getrennt, weil
 * die App auf GitHub Pages und beim Entwickeln unter localhost läuft.
 */
function corsKopf(env: Env, anfrage: Request): Record<string, string> {
  const erlaubt = (env.HERKUNFT || "").split(",").map((h) => h.trim()).filter(Boolean);
  const herkunft = anfrage.headers.get("Origin") || "";
  const treffer = erlaubt.includes(herkunft) ? herkunft : (erlaubt[0] ?? "");
  return {
    "Access-Control-Allow-Origin": treffer,
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, x-daevo-wort, x-daevo-folge, authorization",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}
