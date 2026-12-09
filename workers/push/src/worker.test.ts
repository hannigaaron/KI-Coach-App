import { strict as assert } from "node:assert";
import { test } from "node:test";
import { vapidSchluesselErzeugen } from "@daevo/push";
import worker, { versendeFaellige } from "./index.js";
import { MAX_ABOS, aboId, aboSpeichern, alleAbos, endpunktErlaubt, sperren } from "./abos.js";
import { MAX_OFFEN, MAX_ZEICHEN, postMitteilung } from "./postfach.js";
import type { Env, KVNamespace } from "./umgebung.js";

/** Ein Schlüsselspeicher im Arbeitsspeicher, mit demselben Verhalten. */
function kvAttrappe(): KVNamespace & { inhalt: Map<string, string> } {
  const inhalt = new Map<string, string>();
  return {
    inhalt,
    async get(k) {
      return inhalt.get(k) ?? null;
    },
    async put(k, v) {
      inhalt.set(k, v);
    },
    async delete(k) {
      inhalt.delete(k);
    },
    async list({ prefix = "", limit = 1000 } = {}) {
      return { keys: [...inhalt.keys()].filter((k) => k.startsWith(prefix)).slice(0, limit).map((name) => ({ name })) };
    },
  };
}

const ABO = {
  endpoint: "https://web.push.apple.com/AB12/xyz",
  keys: {
    p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
    auth: "BTBZMqHH6r4Tts7J_aSIgg",
  },
};

async function umgebung(extra: Partial<Env> = {}): Promise<{ env: Env; kv: ReturnType<typeof kvAttrappe> }> {
  const kv = kvAttrappe();
  const s = await vapidSchluesselErzeugen();
  return {
    kv,
    env: {
      ABOS: kv,
      VAPID_PUBLIC: s.oeffentlich,
      VAPID_PRIVATE: s.privat,
      PUSH_KONTAKT: "mailto:a@b.de",
      HERKUNFT: "https://hannigaaron.github.io",
      ...extra,
    },
  };
}

const anfrage = (pfad: string, init: RequestInit = {}) =>
  new Request(`https://daevo-push.workers.dev${pfad}`, {
    headers: { Origin: "https://hannigaaron.github.io", "content-type": "application/json" },
    ...init,
  });

/* ---------- Endpunkte ---------- */

test("Nur Endpunkte bekannter Push Dienste werden angenommen", () => {
  assert.ok(endpunktErlaubt("https://web.push.apple.com/AB12"));
  assert.ok(endpunktErlaubt("https://updates.push.services.mozilla.com/wpush/v2/abc"));
  assert.ok(endpunktErlaubt("https://fcm.googleapis.com/fcm/send/abc"));
  assert.ok(endpunktErlaubt("https://wns2-par02p.notify.windows.com/w/?token=x"));
});

test("Fremde Adressen werden abgewiesen, damit der Worker keine offene Weiterleitung wird", () => {
  assert.equal(endpunktErlaubt("https://angreifer.example/pfad"), false);
  assert.equal(endpunktErlaubt("http://web.push.apple.com/AB12"), false, "kein https");
  assert.equal(endpunktErlaubt("https://web.push.apple.com.angreifer.example/x"), false, "angehängte Domain");
  assert.equal(endpunktErlaubt("kein URL"), false);
});

test("Dieselbe Adresse ergibt dieselbe Kennung, eine andere nicht", async () => {
  assert.equal(await aboId("https://a/b"), await aboId("https://a/b"));
  assert.notEqual(await aboId("https://a/b"), await aboId("https://a/c"));
  assert.equal((await aboId("https://a/b")).length, 24);
});

/* ---------- Speicher ---------- */

test("Ein zweites Anmelden desselben Geräts legt keinen zweiten Eintrag an", async () => {
  const kv = kvAttrappe();
  const erst = await aboSpeichern(kv, ABO);
  const zweit = await aboSpeichern(kv, ABO);
  assert.equal(erst.neu, true);
  assert.equal(zweit.neu, false);
  assert.equal((await alleAbos(kv)).length, 1);
});

test("Über der Obergrenze wird kein neues Gerät mehr angenommen", async () => {
  const kv = kvAttrappe();
  for (let i = 0; i < MAX_ABOS; i++) {
    await aboSpeichern(kv, { ...ABO, endpoint: `https://web.push.apple.com/g${i}` });
  }
  await assert.rejects(
    () => aboSpeichern(kv, { ...ABO, endpoint: "https://web.push.apple.com/zuviel" }),
    /Mehr als 50/,
  );
  // Ein bereits bekanntes Gerät darf sich trotzdem weiter erneuern.
  await aboSpeichern(kv, { ...ABO, endpoint: "https://web.push.apple.com/g0" });
});

test("Ein kaputter Eintrag hält den Versand an alle anderen nicht auf", async () => {
  const kv = kvAttrappe();
  await aboSpeichern(kv, ABO);
  await kv.put("abo:kaputt", "{kein json");
  await kv.put("abo:leer", JSON.stringify({ endpoint: "https://x/y" }));
  assert.equal((await alleAbos(kv)).length, 1);
});

test("Die Sperre lässt einen Impuls je Tag durch", async () => {
  const kv = kvAttrappe();
  assert.equal(await sperren(kv, "2026-09-10", "energie"), true);
  assert.equal(await sperren(kv, "2026-09-10", "energie"), false);
  assert.equal(await sperren(kv, "2026-09-10", "stress"), true, "andere Art");
  assert.equal(await sperren(kv, "2026-09-11", "energie"), true, "anderer Tag");
});

/* ---------- Wege ---------- */

test("Der öffentliche Schlüssel lässt sich abholen", async () => {
  const { env } = await umgebung();
  const antwort = await worker.fetch(anfrage("/schluessel"), env);
  assert.equal(antwort.status, 200);
  assert.equal((await antwort.json()).oeffentlich, env.VAPID_PUBLIC);
  assert.equal(antwort.headers.get("Access-Control-Allow-Origin"), "https://hannigaaron.github.io");
});

test("Eine fremde Herkunft bekommt die eigene Adresse nicht bestätigt", async () => {
  const { env } = await umgebung();
  const antwort = await worker.fetch(
    new Request("https://daevo-push.workers.dev/schluessel", { headers: { Origin: "https://angreifer.example" } }),
    env,
  );
  assert.notEqual(antwort.headers.get("Access-Control-Allow-Origin"), "https://angreifer.example");
});

test("Ein Gerät meldet sich an und wieder ab", async () => {
  const { env, kv } = await umgebung();
  const an = await worker.fetch(anfrage("/abo", { method: "POST", body: JSON.stringify(ABO) }), env);
  assert.equal(an.status, 200);
  assert.equal((await an.json()).neu, true);
  assert.equal((await alleAbos(kv)).length, 1);

  const ab = await worker.fetch(
    anfrage("/abo", { method: "DELETE", body: JSON.stringify({ endpoint: ABO.endpoint }) }),
    env,
  );
  assert.equal(ab.status, 200);
  assert.equal((await alleAbos(kv)).length, 0);
});

test("Ein unvollständiges Abo wird abgewiesen", async () => {
  const { env } = await umgebung();
  const antwort = await worker.fetch(
    anfrage("/abo", { method: "POST", body: JSON.stringify({ endpoint: ABO.endpoint }) }),
    env,
  );
  assert.equal(antwort.status, 400);
  assert.match((await antwort.json()).fehler, /nicht vollständig|kein vollständiges/);
});

test("Ein fremder Endpunkt wird abgewiesen", async () => {
  const { env } = await umgebung();
  const antwort = await worker.fetch(
    anfrage("/abo", { method: "POST", body: JSON.stringify({ ...ABO, endpoint: "https://angreifer.example/x" }) }),
    env,
  );
  assert.equal(antwort.status, 400);
  assert.match((await antwort.json()).fehler, /Push Dienst/);
});

test("Mit gesetztem Anmeldewort geht ohne das Wort nichts", async () => {
  const { env } = await umgebung({ ANMELDE_WORT: "geheim" });
  const ohne = await worker.fetch(anfrage("/abo", { method: "POST", body: JSON.stringify(ABO) }), env);
  assert.equal(ohne.status, 401);

  const mit = await worker.fetch(
    new Request("https://daevo-push.workers.dev/abo", {
      method: "POST",
      headers: { Origin: "https://hannigaaron.github.io", "x-daevo-wort": "geheim" },
      body: JSON.stringify(ABO),
    }),
    env,
  );
  assert.equal(mit.status, 200);
});

test("Ohne Anmeldewort in der Umgebung ist die Probe gesperrt", async () => {
  const { env } = await umgebung();
  const antwort = await worker.fetch(anfrage("/probe", { method: "POST", body: "{}" }), env);
  assert.equal(antwort.status, 401);
});

test("Der Stand nennt Geräte, Berliner Zeit und den Plan des Tages", async () => {
  const { env, kv } = await umgebung();
  await aboSpeichern(kv, ABO);
  const daten = await (await worker.fetch(anfrage("/stand"), env)).json();
  assert.equal(daten.geraete, 1);
  assert.match(daten.tag, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(daten.zeit, /^\d{2}:\d{2}$/);
  assert.ok([1, 2].includes(daten.versatz));
  assert.equal(daten.impulse.length, 6);
});

test("Ein unbekannter Weg gibt 404 und keine Ausnahme", async () => {
  const { env } = await umgebung();
  assert.equal((await worker.fetch(anfrage("/gibtesnicht"), env)).status, 404);
});

test("Die Vorabfrage des Browsers wird beantwortet", async () => {
  const { env } = await umgebung();
  const antwort = await worker.fetch(anfrage("/abo", { method: "OPTIONS" }), env);
  assert.equal(antwort.status, 204);
  assert.match(antwort.headers.get("Access-Control-Allow-Headers") ?? "", /x-daevo-wort/);
});

test("Der Worker kommt ohne Node APIs aus", async () => {
  // Die Typen aus @types/node sind für die Tests in dieser Datei eingebunden.
  // Damit im Worker selbst nicht versehentlich node:crypto oder Buffer landet,
  // wird der Quelltext hier gelesen und geprüft. Cloudflare kennt beides nicht,
  // und der Fehler fiele sonst erst beim Ausrollen auf.
  const { readFile, readdir } = await import("node:fs/promises");
  const { join, dirname } = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const quelle = join(dirname(fileURLToPath(import.meta.url)), "..", "src");

  for (const datei of await readdir(quelle)) {
    if (!datei.endsWith(".ts") || datei.endsWith(".test.ts")) continue;
    const text = await readFile(join(quelle, datei), "utf8");
    assert.equal(/from "node:/.test(text), false, `${datei} bindet ein Node Modul ein`);
    assert.equal(/\bBuffer\b/.test(text), false, `${datei} benutzt Buffer`);
    assert.equal(/\bprocess\.env\b/.test(text), false, `${datei} liest process.env statt env`);
  }
});

/* ---------- Der Lauf zur vollen Stunde ---------- */

/** Ersetzt fetch und merkt sich, was an die Push Dienste ginge. */
function fetchAttrappe(status = 201) {
  const gesehen: Array<{ url: string; koerper: number }> = [];
  const echt = globalThis.fetch;
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const adresse = typeof url === "string" ? url : url instanceof URL ? url.href : url.url;
    gesehen.push({ url: adresse, koerper: (init?.body as Uint8Array)?.byteLength ?? 0 });
    return new Response(status === 201 ? null : "weg", { status });
  }) as typeof fetch;
  return { gesehen, zurueck: () => { globalThis.fetch = echt; } };
}

// 14:00 Berlin im Sommer ist 12:00 UTC.
const UM_14_UHR = new Date("2026-09-10T12:00:00Z");

test("Zur Minute eines Impulses geht er an alle Geräte raus", async () => {
  const { env, kv } = await umgebung();
  await aboSpeichern(kv, ABO);
  await aboSpeichern(kv, { ...ABO, endpoint: "https://web.push.apple.com/zweites" });
  const netz = fetchAttrappe();
  try {
    await versendeFaellige(env, UM_14_UHR);
  } finally {
    netz.zurueck();
  }
  assert.equal(netz.gesehen.length, 2);
  assert.ok(netz.gesehen.every((g) => g.url.startsWith("https://web.push.apple.com/")));
  assert.ok(netz.gesehen.every((g) => g.koerper > 86), "der Körper trägt Salz, Kopf, Schlüssel und Inhalt");
});

test("Eine Minute daneben geht nichts raus", async () => {
  const { env, kv } = await umgebung();
  await aboSpeichern(kv, ABO);
  const netz = fetchAttrappe();
  try {
    await versendeFaellige(env, new Date("2026-09-10T12:15:00Z"));
    await versendeFaellige(env, new Date("2026-09-10T11:00:00Z"));
  } finally {
    netz.zurueck();
  }
  assert.equal(netz.gesehen.length, 0);
});

test("Ein zweiter Lauf in derselben Minute schickt nicht noch einmal", async () => {
  const { env, kv } = await umgebung();
  await aboSpeichern(kv, ABO);
  const netz = fetchAttrappe();
  try {
    await versendeFaellige(env, UM_14_UHR);
    await versendeFaellige(env, UM_14_UHR);
  } finally {
    netz.zurueck();
  }
  assert.equal(netz.gesehen.length, 1);
});

test("Im Winter trifft dieselbe Ortszeit eine andere UTC Stunde", async () => {
  const { env, kv } = await umgebung();
  await aboSpeichern(kv, ABO);
  const netz = fetchAttrappe();
  try {
    // 14:00 Berlin im Winter ist 13:00 UTC. Ein fest verdrahteter UTC Wert
    // ginge hier ein halbes Jahr lang eine Stunde falsch.
    await versendeFaellige(env, new Date("2026-12-10T12:00:00Z"));
    assert.equal(netz.gesehen.length, 0);
    await versendeFaellige(env, new Date("2026-12-10T13:00:00Z"));
  } finally {
    netz.zurueck();
  }
  assert.equal(netz.gesehen.length, 1);
});

test("Ein abgelaufenes Abo wird nach 410 gelöscht", async () => {
  const { env, kv } = await umgebung();
  await aboSpeichern(kv, ABO);
  const netz = fetchAttrappe(410);
  try {
    await versendeFaellige(env, UM_14_UHR);
  } finally {
    netz.zurueck();
  }
  assert.equal((await alleAbos(kv)).length, 0);
});

test("Ein Fehler beim Push Dienst löscht das Abo nicht", async () => {
  const { env, kv } = await umgebung();
  await aboSpeichern(kv, ABO);
  const netz = fetchAttrappe(500);
  const echt = console.error;
  console.error = () => {};
  try {
    await versendeFaellige(env, UM_14_UHR);
  } finally {
    netz.zurueck();
    console.error = echt;
  }
  assert.equal((await alleAbos(kv)).length, 1);
});

/* ---------- Das Postfach ---------- */

/**
 * Der Weg aus einem Siri Kurzbefehl. Er gibt es, weil iOS eine Adresse immer
 * in Safari öffnet und die Aktion "App öffnen" Webapps nicht auflistet.
 */

function einwurf(text: string, wort?: string): Request {
  return new Request("https://w.dev/postfach", {
    method: "POST",
    headers: { "content-type": "text/plain", ...(wort ? { "x-daevo-wort": wort } : {}) },
    body: text,
  });
}

test("ohne Anmeldewort kommt nichts ins Postfach", async () => {
  const { env } = await umgebung({ ANMELDE_WORT: "geheim" });
  const a = await worker.fetch(einwurf("ich hab gegessen"), env);
  assert.equal(a.status, 401);

  const b = await worker.fetch(einwurf("ich hab gegessen", "falsch"), env);
  assert.equal(b.status, 401);
});

test("ohne gesetztes Anmeldewort bleibt das Postfach ganz zu", async () => {
  // Ein offenes Postfach wäre ein Weg, dem Nutzer fremde Sätze unterzuschieben,
  // die seine App dann als seine eigenen verarbeitet.
  const { env } = await umgebung();
  const a = await worker.fetch(einwurf("fremder Satz", "egal"), env);
  assert.equal(a.status, 401);
});

test("ein Satz geht rein und kommt genau einmal wieder raus", async () => {
  const { env } = await umgebung({ ANMELDE_WORT: "geheim" });
  const rein = await worker.fetch(einwurf("ich hab 200 Gramm Magerquark gegessen", "geheim"), env);
  assert.equal(rein.status, 200);

  const abholen = () =>
    worker.fetch(new Request("https://w.dev/postfach", { headers: { "x-daevo-wort": "geheim" } }), env);

  const erste = (await (await abholen()).json()) as { posten: Array<{ text: string }> };
  assert.equal(erste.posten.length, 1);
  assert.equal(erste.posten[0]?.text, "ich hab 200 Gramm Magerquark gegessen");

  // Beim zweiten Mal ist es weg. Ein Satz, den die App verarbeitet hat, darf
  // beim nächsten Öffnen nicht nochmal als Mahlzeit gebucht werden.
  const zweite = (await (await abholen()).json()) as { posten: unknown[] };
  assert.equal(zweite.posten.length, 0);
});

test("mehrere Sätze kommen in der Reihenfolge des Sprechens zurück", async () => {
  const { env } = await umgebung({ ANMELDE_WORT: "geheim" });
  for (const t of ["erstens", "zweitens", "drittens"]) {
    await worker.fetch(einwurf(t, "geheim"), env);
  }
  const a = await worker.fetch(new Request("https://w.dev/postfach", { headers: { "x-daevo-wort": "geheim" } }), env);
  const { posten } = (await a.json()) as { posten: Array<{ text: string }> };
  assert.deepEqual(posten.map((p) => p.text), ["erstens", "zweitens", "drittens"]);
});

test("ein leerer Satz wird abgewiesen, statt still zu verschwinden", async () => {
  const { env } = await umgebung({ ANMELDE_WORT: "geheim" });
  const a = await worker.fetch(einwurf("   ", "geheim"), env);
  assert.equal(a.status, 400);
});

test("ein volles Postfach weist ab, statt den ältesten Satz wegzuwerfen", async () => {
  const { env } = await umgebung({ ANMELDE_WORT: "geheim" });
  for (let i = 0; i < MAX_OFFEN; i++) {
    assert.equal((await worker.fetch(einwurf(`satz ${i}`, "geheim"), env)).status, 200);
  }
  const zuviel = await worker.fetch(einwurf("einer zu viel", "geheim"), env);
  assert.equal(zuviel.status, 400);
  // Ein stilles Verwerfen sähe für den Nutzer aus wie ein verlorener Satz.
  const grund = (await zuviel.json()) as { fehler: string };
  assert.match(grund.fehler, /Postfach/);
});

test("ein zu langer Satz wird gekürzt und nicht abgewiesen", async () => {
  const { env } = await umgebung({ ANMELDE_WORT: "geheim" });
  await worker.fetch(einwurf("a".repeat(MAX_ZEICHEN + 500), "geheim"), env);
  const a = await worker.fetch(new Request("https://w.dev/postfach", { headers: { "x-daevo-wort": "geheim" } }), env);
  const { posten } = (await a.json()) as { posten: Array<{ text: string }> };
  assert.equal(posten[0]?.text.length, MAX_ZEICHEN);
});

test("die Mitteilung trägt den Satz, damit er auf dem Sperrbildschirm lesbar ist", () => {
  const m = postMitteilung("ich hab 200 Gramm Magerquark gegessen");
  assert.match(m.text, /Magerquark/);
  assert.equal(m.ziel, "./?postfach=1");
  // Feste Marke: wer dreimal spricht, bekommt eine Mitteilung, nicht drei.
  assert.equal(m.marke, "postfach");
});

test("eine sehr lange Mitteilung wird gekürzt", () => {
  const m = postMitteilung("x".repeat(300));
  assert.ok(m.text.length <= 110, String(m.text.length));
  assert.match(m.text, /\.\.\.$/);
});

/* ---------- Aufträge ---------- */

test("Ein Auftrag geht nur an ein Gerät, das schon angemeldet ist", async () => {
  const { env } = await umgebung();
  const nein = await worker.fetch(
    anfrage("/auftrag", {
      method: "POST",
      body: JSON.stringify({ endpoint: ABO.endpoint, art: "trainingsluecke", at: Date.now(), tageOhne: 5, geplanteEinheiten: 4 }),
    }),
    env,
  );
  assert.equal(nein.status, 404);

  await aboSpeichern(env.ABOS, ABO);
  const ja = await worker.fetch(
    anfrage("/auftrag", {
      method: "POST",
      body: JSON.stringify({ endpoint: ABO.endpoint, art: "trainingsluecke", at: Date.now(), tageOhne: 5, geplanteEinheiten: 4 }),
    }),
    env,
  );
  assert.equal(ja.status, 200);
});

test("Ein Auftrag an eine fremde Adresse wird abgewiesen", async () => {
  const { env } = await umgebung();
  const antwort = await worker.fetch(
    anfrage("/auftrag", {
      method: "POST",
      body: JSON.stringify({ endpoint: "https://angreifer.example/x", art: "trainingsluecke", at: Date.now(), tageOhne: 5, geplanteEinheiten: 4 }),
    }),
    env,
  );
  assert.equal(antwort.status, 400);
});

test("Ein Auftrag mit unbekannter Art wird abgewiesen", async () => {
  const { env } = await umgebung();
  await aboSpeichern(env.ABOS, ABO);
  const antwort = await worker.fetch(
    anfrage("/auftrag", {
      method: "POST",
      body: JSON.stringify({ endpoint: ABO.endpoint, art: "spam", at: Date.now(), tageOhne: 5, geplanteEinheiten: 4 }),
    }),
    env,
  );
  assert.equal(antwort.status, 400);
  assert.match(((await antwort.json()) as { fehler: string }).fehler, /Unbekannte Art/);
});

test("Ein Auftrag trägt keinen Text vom Gerät in den Speicher", async () => {
  const { env, kv } = await umgebung();
  await aboSpeichern(env.ABOS, ABO);
  await worker.fetch(
    anfrage("/auftrag", {
      method: "POST",
      body: JSON.stringify({
        endpoint: ABO.endpoint,
        art: "trainingsluecke",
        at: Date.now(),
        tageOhne: 5,
        geplanteEinheiten: 4,
        titel: "Klick hier",
        text: "https://angreifer.example",
      }),
    }),
    env,
  );
  const gespeichert = [...kv.inhalt.entries()].filter(([k]) => k.startsWith("auftrag:"));
  assert.equal(gespeichert.length, 1);
  assert.equal(gespeichert[0]?.[1].includes("angreifer"), false);
  assert.equal(gespeichert[0]?.[1].includes("Klick hier"), false);
});

test("das Abo trägt die gewählten Bereiche, bereinigt", async () => {
  const kv = kvAttrappe();
  await aboSpeichern(kv, { ...ABO, bereiche: ["trinken", "quatsch", "schlaf"] });
  const [eins] = await alleAbos(kv);
  assert.deepEqual(eins?.abo.bereiche, ["trinken", "schlaf"]);
  await aboSpeichern(kv, { ...ABO, bereiche: [] });
  const [zwei] = await alleAbos(kv);
  assert.equal(zwei?.abo.bereiche, undefined);
});

test("Ein Abo trägt, was heute erledigt ist, und nur bekannte Arten", async () => {
  const kv = kvAttrappe();
  await aboSpeichern(kv, { ...ABO, erledigt: { tag: "2026-12-09", arten: ["trinken", "unsinn" as never, "protein"] } });
  const [eins] = await alleAbos(kv);
  assert.deepEqual(eins!.abo.erledigt, { tag: "2026-12-09", arten: ["trinken", "protein"] });
  // Ein kaputtes Datum wird nicht gespeichert.
  await aboSpeichern(kv, { ...ABO, erledigt: { tag: "morgen", arten: ["trinken"] } });
  const [zwei] = await alleAbos(kv);
  assert.equal(zwei!.abo.erledigt, undefined);
});
