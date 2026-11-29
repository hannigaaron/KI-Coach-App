import type { DurableObjectState, KVNamespace } from "./umgebung.js";

/**
 * Der Verbrauch eines Kontos in einem Monat, in einem Durable Object.
 *
 * Vorher las `verbrauchBuchen` den Stand aus dem Schlüsselspeicher und
 * schrieb ihn zurück. Zwei gleichzeitige Nachrichten desselben Kontos
 * konnten sich dabei eine Buchung wegnehmen, und KV ist ausserdem nur
 * schliesslich konsistent. Ein Durable Object arbeitet Anfragen nacheinander
 * ab, deshalb gehen Buchungen nicht mehr verloren. Je Konto und Monat ein
 * Objekt, der Name ist `<konto>.<monat>`.
 *
 * Beim ersten Zugriff übernimmt es den Stand, der bisher im Schlüsselspeicher
 * lag, damit niemand mitten im Monat bei null anfängt. Danach schreibt es den
 * Stand zurück in den Schlüsselspeicher, wo ihn der Rest des Workers weiter
 * lesen kann, falls das Objekt einmal nicht erreichbar ist.
 */
export class VerbrauchZaehler {
  constructor(private state: DurableObjectState, private env: { ABOS: KVNamespace }) {}

  async fetch(anfrage: Request): Promise<Response> {
    const url = new URL(anfrage.url);
    const [id, monat] = decodeURIComponent(url.searchParams.get("name") || "").split("|");
    if (anfrage.method === "DELETE") {
      await this.state.storage.delete("stand");
      return Response.json({ geloescht: true });
    }
    let stand = await this.state.storage.get<{ nachrichten: number; mikro: number }>("stand");
    if (!stand) {
      stand = { nachrichten: 0, mikro: 0 };
      try {
        const roh = await this.env.ABOS.get(`verbrauch.${id}.${monat}`);
        if (roh) {
          const v = JSON.parse(roh) as Partial<typeof stand>;
          stand = { nachrichten: Number(v.nachrichten) || 0, mikro: Number(v.mikro) || 0 };
        }
      } catch { /* ohne alten Stand bei null */ }
    }
    if (anfrage.method === "POST") {
      const plus = (await anfrage.json().catch(() => ({}))) as { nachrichten?: number; mikro?: number };
      stand = { nachrichten: stand.nachrichten + (Number(plus.nachrichten) || 0), mikro: stand.mikro + Math.round(Number(plus.mikro) || 0) };
      await this.state.storage.put("stand", stand);
      await this.env.ABOS.put(`verbrauch.${id}.${monat}`, JSON.stringify(stand), { expirationTtl: 60 * 60 * 24 * 40 }).catch(() => undefined);
    } else if (!(await this.state.storage.get("stand"))) {
      await this.state.storage.put("stand", stand);
    }
    return Response.json(stand);
  }
}
