import { LINK_MAX_TOKEN, MAX_LINKS } from "./links.js";
import { MODELLE, aktuellesModell, modellInfo } from "./modelle.js";
import {
  ProviderUnavailableError,
  type CoachProvider,
  type ContentBlock,
  type ConverseRequest,
  type ConverseResponse,
  anhangBlock,
  ohneKaputteDenkbloecke,
  type JsonRequest,
  type SystemBlockParam,
  type Verbrauch,
} from "./provider.js";

const API_URL = "https://api.anthropic.com/v1/messages";
const API_VERSION = "2023-06-01";

export interface AnthropicOptions {
  apiKey: string | undefined;
  model: string;
  /**
   * Eine eigene Adresse statt api.anthropic.com, für den Weg über einen
   * eigenen Server.
   *
   * Das ist die Voraussetzung dafür, dass die App ohne Schlüssel im Browser
   * läuft. Eine statische Web App liefert ihren gesamten Code an jeden
   * Besucher aus: ein eingebauter Schlüssel steht damit im Klartext im Netz,
   * und Anthropic sperrt ihn, sobald er in einer öffentlichen Quelle auftaucht.
   * Liegt er stattdessen als Geheimnis auf dem Server, sieht der Browser ihn
   * nie.
   *
   * Ist die Adresse gesetzt, geht kein `x-api-key` mehr raus. Der Server setzt
   * ihn. Ein Schlüssel, der trotzdem mitginge, wäre wieder im Browser, und
   * genau das soll der Weg verhindern.
   */
  baseUrl?: string;
  /**
   * Der Kontoschlüssel für den eigenen Server. Geht als Bearer mit, damit der
   * Server je Konto zählt und begrenzt. Als Funktion, weil die App das Konto
   * erst nach dem ersten Start bekommt und der Anbieter dann schon besteht.
   * Auf dem direkten Weg zu Anthropic geht er nie mit.
   */
  kontoToken?: () => string | undefined;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  /**
   * Setzt den Header anthropic-dangerous-direct-browser-access.
   * Nur für Aufrufe direkt aus dem Browser nötig. Der Schlüssel liegt dann
   * im Gerät des Nutzers und ist dort einsehbar. Das ist für eigene Tests
   * vertretbar, für eine öffentliche App nicht.
   */
  browserAccess?: boolean;
  /**
   * Wird nach jedem Aufruf mit dem Verbrauch gerufen. Die App zählt damit
   * mit, was ein Tag gekostet hat. Ohne diese Meldung wüsste niemand, ob das
   * Zwischenspeichern überhaupt greift.
   */
  onVerbrauch?: (verbrauch: Verbrauch) => void;
  /**
   * Keine dieser Anfragen zählt als Nachricht, nur gegen das Budget. Für das
   * Eintragen von Essen: das läuft auf Haiku und kostet Zehntelcent, und wer
   * zehnmal am Tag isst, soll dafür nicht sein Kontingent an Gesprächen
   * aufbrauchen.
   */
  ohneZaehlung?: boolean;
}

/**
 * Anbindung an die Anthropic Messages API.
 *
 * Strukturierte Antworten werden über einen erzwungenen Tool Call geholt.
 * Das ist zuverlässiger als freies JSON im Text, weil das Modell das
 * Eingabeschema des Tools einhalten muss.
 * Doku: https://docs.anthropic.com/en/api/messages
 */
export class AnthropicProvider implements CoachProvider {
  readonly name = "anthropic";
  private readonly fetchImpl: typeof fetch;
  /**
   * Das Rückfallmodell unter seiner aktuellen Kennung. In den Einstellungen
   * steht bei vielen noch `claude-opus-5`, und das soll nach dem Update auf
   * den Nachfolger gehen und nicht auf ein Modell, das abgelöst ist.
   */
  private readonly standardModell: string;
  /** Ob über diese Instanz schon eine Anfrage an den eigenen Server ging. */
  private angefragt = false;
  // Hat der eigene Server einmal 402 gesagt, ist das Kontingent für diese
  // Nachricht leer. Die nächste Anfrage derselben Nachricht, etwa das
  // Auslesen der Mahlzeit nach dem gescheiterten Gespräch, geht dann nicht
  // mehr raus. Auf dem iPhone kam sie als "Load failed" zurück, und die
  // Antwort sagte "Ich komme nicht ins Netz", obwohl das Kontingent der Grund
  // war.
  private gesperrt: Error | null = null;

  private apiFehler(status: number, text: string): Error {
    const fehler = new Error(`Anthropic API ${status}: ${text.slice(0, 500)}`);
    if (status === 402) this.gesperrt = fehler;
    return fehler;
  }

  constructor(private readonly options: AnthropicOptions) {
    this.standardModell = aktuellesModell(options.model);
    // fetch muss an globalThis gebunden bleiben. Speichert man die blanke
    // Funktion in einem Feld und ruft sie als this.fetchImpl auf, ist this
    // die Instanz und nicht window. Browser werfen dann "Illegal invocation",
    // und der Aufruf scheitert, bevor eine einzige Anfrage rausgeht.
    this.fetchImpl = options.fetchImpl ?? ((...args) => fetch(...args));
  }

  get available(): boolean {
    return Boolean(this.options.apiKey || this.options.baseUrl);
  }

  /** Wohin die Anfrage geht. Der eigene Server schlägt Anthropic direkt. */
  private ziel(): string {
    return this.options.baseUrl ? `${this.options.baseUrl.replace(/\/+$/, "")}/chat` : API_URL;
  }

  private headers(): Record<string, string> {
    // Über den eigenen Server geht kein Schlüssel und kein Browserzugriff
    // raus. Beides gehört dorthin, wo der Schlüssel liegt.
    if (this.options.baseUrl) {
      const token = this.options.kontoToken?.();
      // Eine Nachricht des Nutzers sind mehrere Anfragen: das Gespräch, das
      // Auslesen einer Mahlzeit, die Antwort nach dem Werkzeug. Gezählt wird
      // davon nur die erste, alle weiteren tragen x-daevo-folge. Ohne das
      // kostete eine eingetragene Mahlzeit drei Nachrichten, und aus 800
      // versprochenen wurden rund 270. Die App legt je Nachricht einen
      // eigenen Anbieter an, deshalb reicht ein Merker an der Instanz.
      const folge = this.angefragt || this.options.ohneZaehlung === true;
      this.angefragt = true;
      return {
        "content-type": "application/json",
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(folge ? { "x-daevo-folge": "1" } : {}),
      };
    }
    return {
      "content-type": "application/json",
      "x-api-key": this.options.apiKey as string,
      "anthropic-version": API_VERSION,
      ...(this.options.browserAccess ? { "anthropic-dangerous-direct-browser-access": "true" } : {}),
    };
  }

  /**
   * Baut den Systemprompt für die API.
   *
   * Eine Zeichenkette bleibt eine Zeichenkette. Blöcke werden zu Textblöcken,
   * und der als `cache` markierte bekommt die Marke fürs Zwischenspeichern.
   * Die API rendert in der Reihenfolge tools, system, messages. Eine Marke im
   * System deckt deshalb auch alle Werkzeugbeschreibungen mit ab.
   */
  private systemFeld(system: string | SystemBlockParam[]): unknown {
    if (typeof system === "string") return system;
    return system.map((block) => ({
      type: "text",
      text: block.text,
      // Fünf Minuten, nicht eine Stunde. Wer innerhalb eines Gesprächs
      // antwortet, liegt fast immer unter fünf Minuten, und die Stunde kostet
      // beim Schreiben das Doppelte statt das 1,25 fache.
      ...(block.cache ? { cache_control: { type: "ephemeral" } } : {}),
    }));
  }

  /** Liest den Verbrauch aus einer Antwort und meldet ihn. */
  private meldeVerbrauch(payload: unknown, modell = this.standardModell): Verbrauch | undefined {
    const usage = (payload as { usage?: Record<string, unknown> })?.usage;
    if (!usage) return undefined;
    const zahl = (wert: unknown) => (Number.isFinite(Number(wert)) ? Number(wert) : 0);
    const verbrauch: Verbrauch = {
      inputTokens: zahl(usage.input_tokens),
      outputTokens: zahl(usage.output_tokens),
      cacheReadTokens: zahl(usage.cache_read_input_tokens),
      cacheWriteTokens: zahl(usage.cache_creation_input_tokens),
      modell,
    };
    const suchen = zahl((usage.server_tool_use as { web_search_requests?: unknown } | undefined)?.web_search_requests);
    if (suchen) verbrauch.websuchen = suchen;
    this.options.onVerbrauch?.(verbrauch);
    return verbrauch;
  }

  private async post(body: unknown, timeoutMs: number): Promise<unknown> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      // Erst in eine lokale Konstante, dann aufrufen. Ruft man
      // this.fetchImpl(...) direkt auf, ist this die Instanz und nicht
      // globalThis. Browser werfen dann "Illegal invocation", und es geht
      // keine einzige Anfrage raus.
      if (this.gesperrt) throw this.gesperrt;
      const holen = this.fetchImpl;
      const response = await holen(this.ziel(), {
        method: "POST",
        headers: this.headers(),
        signal: controller.signal,
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        const text = await response.text();
        throw this.apiFehler(response.status, text);
      }
      return await response.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Gespräch mit Werkzeugen.
   *
   * Kein festes Denkbudget. Auf den aktuellen Modellen läuft adaptives Denken
   * von selbst, gesteuert wird die Tiefe über effort. Die Stufe kommt vom
   * Agenten und hängt an der Nachricht: eine Mahlzeit einzutragen braucht
   * kein Nachdenken, "warum ist mein Testosteron niedrig" schon.
   *
   * medium ist die Grundstufe, nicht low. Ein Coach, der nur schnell ist,
   * ist kein Coach.
   */
  async converse(request: ConverseRequest): Promise<ConverseResponse> {
    if (!this.available) throw new ProviderUnavailableError("ANTHROPIC_API_KEY fehlt");
    const modell = aktuellesModell(request.modell ?? this.standardModell);
    const linkLesen = Math.max(0, Math.min(MAX_LINKS, Math.floor(request.linkLesen ?? 0)));
    const koerper = {
      model: modell,
      max_tokens: request.maxTokens ?? 2048,
      system: this.systemFeld(request.system),
      messages: request.messages,
      tools: linkLesen
        ? [...request.tools, { type: "web_fetch_20260318", name: "web_fetch", max_uses: linkLesen, max_content_tokens: LINK_MAX_TOKEN }]
        : request.tools,
      // Nicht jedes Modell nimmt eine Angabe zur Denktiefe entgegen.
      // Haiku 4.5 lehnt sie mit einem Fehler ab, deshalb bleibt das Feld
      // dort ganz weg statt auf einen Standardwert zu fallen.
      ...(request.ohneEffort ? {} : { output_config: { effort: request.effort ?? "medium" } }),
    };

    if (request.onText) {
      return this.stream(koerper, request.onText, modell);
    }

    const payload = (await this.post(
      koerper,
      this.options.timeoutMs ?? 90000,
    )) as { content?: ContentBlock[]; stop_reason?: string };
    return {
      content: ohneKaputteDenkbloecke(payload.content ?? []),
      stopReason: payload.stop_reason ?? "end_turn",
      verbrauch: this.meldeVerbrauch(payload, modell),
    };
  }

  /**
   * Dasselbe Gespräch, aber als Datenstrom.
   *
   * Die API schickt Server Sent Events: erst message_start mit dem Verbrauch
   * der Eingabe, dann je Block ein content_block_start, beliebig viele
   * content_block_delta und ein content_block_stop, am Ende message_delta mit
   * dem Grund fürs Aufhören und den Ausgabetoken.
   *
   * Die Blöcke werden hier wieder zusammengesetzt, weil der Agent danach
   * dieselbe Antwortform braucht wie ohne Strom. Werkzeugaufrufe kommen als
   * JSON in Stücken und werden erst am Blockende geparst. Bricht das Parsen,
   * bleibt das Werkzeug mit leerer Eingabe stehen statt den ganzen Aufruf zu
   * kippen: eine fehlende Zahl ist besser als eine verlorene Antwort.
   */
  private async stream(
    koerper: Record<string, unknown>,
    onText: (stueck: string) => void,
    modell: string,
  ): Promise<ConverseResponse> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.options.timeoutMs ?? 90000);
    try {
      if (this.gesperrt) throw this.gesperrt;
      const holen = this.fetchImpl;
      const response = await holen(this.ziel(), {
        method: "POST",
        headers: this.headers(),
        signal: controller.signal,
        body: JSON.stringify({ ...koerper, stream: true }),
      });
      if (!response.ok || !response.body) {
        const text = response.body ? await response.text() : "";
        throw this.apiFehler(response.status, text);
      }

      const blöcke: ContentBlock[] = [];
      const roheEingaben: string[] = [];
      let stopReason = "end_turn";
      let verbrauch: Verbrauch | undefined;
      let eingabe: Record<string, unknown> | undefined;

      for await (const ereignis of leseEvents(response.body)) {
        const typ = ereignis.type as string;
        if (typ === "message_start") {
          eingabe = (ereignis.message as { usage?: Record<string, unknown> })?.usage;
        } else if (typ === "content_block_start") {
          const index = Number(ereignis.index);
          const block = ereignis.content_block as Record<string, unknown>;
          roheEingaben[index] = "";
          if (block?.type === "text") {
            blöcke[index] = { type: "text", text: String(block.text ?? "") };
          } else if (block?.type === "tool_use") {
            blöcke[index] = {
              type: "tool_use",
              id: String(block.id ?? ""),
              name: String(block.name ?? ""),
              input: {},
            };
          } else {
            // Denkblöcke und alles Künftige gehen unverändert durch.
            blöcke[index] = block as unknown as ContentBlock;
          }
        } else if (typ === "content_block_delta") {
          const index = Number(ereignis.index);
          const delta = ereignis.delta as Record<string, unknown>;
          if (delta?.type === "text_delta") {
            const stueck = String(delta.text ?? "");
            const vorhanden = blöcke[index];
            if (vorhanden && vorhanden.type === "text") vorhanden.text += stueck;
            onText(stueck);
          } else if (delta?.type === "input_json_delta") {
            roheEingaben[index] = (roheEingaben[index] ?? "") + String(delta.partial_json ?? "");
          } else if (delta?.type === "thinking_delta") {
            // Der Denktext kommt in Stücken, genau wie der Antworttext. Ohne
            // diesen Zweig blieb der Block leer, und die API lehnte ihn beim
            // nächsten Aufruf ab: "each thinking block must contain thinking".
            const vorhanden = blöcke[index];
            if (vorhanden && vorhanden.type === "thinking") {
              vorhanden.thinking += String(delta.thinking ?? "");
            }
          } else if (delta?.type === "signature_delta") {
            // Die Signatur kommt am Ende und in einem Stück. Sie belegt, dass
            // der Denktext unverändert ist. Ohne sie ist der Block wertlos.
            const vorhanden = blöcke[index];
            if (vorhanden && vorhanden.type === "thinking") {
              vorhanden.signature = String(delta.signature ?? "");
            }
          }
        } else if (typ === "content_block_stop") {
          const index = Number(ereignis.index);
          const block = blöcke[index];
          const roh = roheEingaben[index];
          if (block && (block.type === "tool_use" || block.type === "server_tool_use") && roh) {
            try {
              block.input = JSON.parse(roh) as Record<string, unknown>;
            } catch {
              block.input = {};
            }
          }
        } else if (typ === "message_delta") {
          const delta = ereignis.delta as Record<string, unknown>;
          if (delta?.stop_reason) stopReason = String(delta.stop_reason);
          const aus = ereignis.usage as Record<string, unknown> | undefined;
          verbrauch = this.meldeVerbrauch({ usage: { ...(eingabe ?? {}), ...(aus ?? {}) } }, modell);
        }
      }

      // Zweiter Riegel hinter dem Strömen. Reisst die Verbindung mitten im
      // Denkblock ab, bleibt er unvollständig, und ein unvollständiger Block
      // vergiftet den ganzen weiteren Verlauf.
      return { content: ohneKaputteDenkbloecke(blöcke.filter(Boolean)), stopReason, verbrauch };
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Prüft den Schlüssel und meldet, was wirklich schiefgeht.
   *
   * Ohne diese Prüfung fällt jeder Fehler still auf den Regelweg zurück, und
   * der Nutzer sieht eine Antwort, die aussieht wie eine Antwort. Genau das
   * ist der schlimmste Fall: die App wirkt kaputt, ohne es zu sagen.
   *
   * Zwei Schritte, weil zwei verschiedene Dinge schiefgehen können. Die Liste
   * der Modelle kostet nichts und zeigt, ob der Schlüssel überhaupt gilt. Eine
   * winzige Nachricht danach zeigt, ob Guthaben da ist. Ein gültiger Schlüssel
   * ohne Guthaben ist der häufigste Fall und sieht sonst aus wie ein falscher
   * Schlüssel.
   */
  /**
   * Laenge und Anfang des Schluessels, ohne ihn preiszugeben.
   *
   * Ein unvollstaendig kopierter Schluessel sieht im Passwortfeld genauso aus
   * wie ein vollstaendiger, nur die Zahl der Punkte unterscheidet sich, und die
   * zaehlt niemand.
   */
  private schluesselBild(): string {
    const k = this.options.apiKey ?? "";
    if (!k) return "";
    return `Eingetragen sind ${k.length} Zeichen, beginnend mit ${k.slice(0, 7)}.`;
  }

  async pruefe(): Promise<{ ok: boolean; schluessel: boolean; guthaben: boolean; meldung: string }> {
    if (!this.available) {
      return { ok: false, schluessel: false, guthaben: false, meldung: "Kein Schlüssel eingetragen." };
    }

    const holen = this.fetchImpl;
    try {
      const liste = await holen("https://api.anthropic.com/v1/models?limit=1", {
        method: "GET",
        headers: this.headers(),
      });
      if (!liste.ok) {
        const text = await liste.text();
        return {
          ok: false, schluessel: false, guthaben: false,
          // Bei 401 nennt die API im Text den Grund. Ohne den raet der Nutzer,
          // ob der Schluessel falsch, geloescht oder aus einer anderen
          // Organisation ist. Dazu Laenge und Anfang, damit ein abgeschnittener
          // Schluessel sofort auffaellt, ohne ihn ganz anzuzeigen.
          meldung: liste.status === 401
            ? `Der Schlüssel wird abgelehnt. ${this.schluesselBild()} `
              + `Die API sagt: ${kurz(text)} `
              + "Häufigste Ursache: beim Kopieren fehlt der Anfang oder das Ende, "
              + "oder der Schlüssel wurde in der Console gelöscht."
            : `Der Schlüssel wurde abgelehnt, Status ${liste.status}. ${kurz(text)}`,
        };
      }
    } catch (error) {
      return {
        ok: false, schluessel: false, guthaben: false,
        meldung: `Keine Verbindung zur API: ${(error as Error).message}`,
      };
    }

    try {
      const antwort = await holen(this.ziel(), {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify({
          model: this.standardModell,
          max_tokens: 1,
          messages: [{ role: "user", content: "ok" }],
        }),
      });
      if (antwort.ok) {
        // Der Chat benutzt drei Modelle, nicht eines. Eine Prüfung, die nur
        // das Standardmodell anfragt, meldet "alles gut", während das Modell
        // fürs Erfassen mit einem Fehler abgewiesen wird, und der Nutzer
        // sucht den Grund dann überall ausser hier.
        const kaputt = await this.modelleDurchgehen();
        if (kaputt.length > 0) {
          return {
            ok: false, schluessel: true, guthaben: true,
            meldung:
              `Schlüssel und Guthaben sind in Ordnung, aber ${kaputt.length} von drei Modellen antworten nicht: `
              + `${kaputt.join(" ")} `
              + "Stell im Profil unter Modell ein Modell fest ein, das durchkommt.",
          };
        }
        return { ok: true, schluessel: true, guthaben: true, meldung: "Schlüssel gültig, Guthaben vorhanden. Alle drei Modelle antworten." };
      }
      const text = await antwort.text();
      const fehlend = antwort.status === 400 && /credit|balance|guthaben/i.test(text);
      return {
        ok: false, schluessel: true, guthaben: false,
        meldung: fehlend
          ? "Der Schlüssel gilt, aber das Konto hat kein Guthaben. Lade in der Anthropic Console unter Billing auf."
          : `Der Schlüssel gilt, die Anfrage scheitert trotzdem, Status ${antwort.status}. ${kurz(text)}`,
      };
    } catch (error) {
      return {
        ok: false, schluessel: true, guthaben: false,
        meldung: `Der Schlüssel gilt, die Anfrage kam nicht durch: ${(error as Error).message}`,
      };
    }
  }

  /**
   * Fragt jedes Modell einmal an, das die App wirklich benutzt.
   *
   * Eine Antwort je Modell mit max_tokens 1 kostet den Bruchteil eines Cents
   * und beantwortet die Frage, die sonst offen bleibt: nicht "gilt der
   * Schlüssel", sondern "kommt jede Nachricht durch".
   *
   * Zurück kommen nur die Modelle, die nicht antworten, je mit Grund.
   */
  private async modelleDurchgehen(): Promise<string[]> {
    const kaputt: string[] = [];
    for (const wahl of Object.values(MODELLE)) {
      try {
        const antwort = await this.fetchImpl(this.ziel(), {
          method: "POST",
          headers: this.headers(),
          body: JSON.stringify({
            model: wahl.id,
            max_tokens: 1,
            messages: [{ role: "user", content: "ok" }],
            // Genau die Angabe, die den Unterschied macht: Haiku 4.5 lehnt
            // sie ab. Wird sie hier weggelassen, prüft der Test nicht das,
            // was der Chat später schickt.
            ...(wahl.kannEffort ? { output_config: { effort: "low" } } : {}),
          }),
        });
        if (!antwort.ok) kaputt.push(`${wahl.name} ${antwort.status}: ${kurz(await antwort.text())}`);
      } catch (error) {
        kaputt.push(`${wahl.name}: ${(error as Error).message}`);
      }
    }
    return kaputt;
  }

  async generateJson<T>(request: JsonRequest): Promise<T> {
    if (!this.available) throw new ProviderUnavailableError("ANTHROPIC_API_KEY fehlt");

    const modell = aktuellesModell(request.modell ?? this.standardModell);
    const erzwingen = modellInfo(modell)?.kannErzwingen ?? false;
    const controller = new AbortController();
    // Mit Denken dauert ein Foto länger als vorher. 30 Sekunden reichten für
    // ein Modell ohne Denken und brachen jetzt mitten in der Auswertung ab.
    const timeout = setTimeout(() => controller.abort(), this.options.timeoutMs ?? 60000);
    try {
      if (this.gesperrt) throw this.gesperrt;
      const holen = this.fetchImpl;
      const websuche = Math.max(0, Math.min(5, request.websuche ?? 0));
      // Mit Websuche ist die Pflicht nie erzwungen: ein erzwungenes Werkzeug
      // käme sofort, vor der ersten Suche.
      const erzwingenHier = erzwingen && !websuche;
      const nachrichten: Array<{ role: string; content: unknown }> = [{
        role: "user",
        // Anhänge stehen vor dem Text. Das Modell sieht sonst die Frage,
        // bevor es das Bild kennt, und beginnt zu raten.
        content: request.anhaenge?.length
          ? [...request.anhaenge.map(anhangBlock), { type: "text", text: request.user }]
          : request.user,
      }];
      const werkzeuge: unknown[] = [
        {
          name: request.schemaName,
          description: "Gib das Ergebnis ausschließlich über dieses Tool zurück.",
          input_schema: request.schema,
        },
        ...(websuche ? [{ type: "web_search_20260209", name: "web_search", max_uses: websuche }] : []),
      ];

      type Antwort = { content?: Array<{ type: string; name?: string; input?: unknown }>; stop_reason?: string };
      let payload: Antwort = {};
      // Die Websuche läuft auf dem Server in einer Schleife. Erreicht sie ihre
      // Grenze, kommt pause_turn, und dieselbe Anfrage mit der bisherigen
      // Antwort setzt fort. Zweimal reicht für drei Suchen.
      for (let runde = 0; runde < 3; runde++) {
        const response = await holen(this.ziel(), {
          method: "POST",
          // Dieselben Köpfe wie im Gespräch. Hier stand vorher ein eigener
          // Satz mit `x-api-key` und ohne Kontoschlüssel: über den Worker kam
          // jede Mahlzeit mit 401 zurück und fiel still auf die Tabelle.
          headers: this.headers(),
          signal: controller.signal,
          body: JSON.stringify({
            model: modell,
            // Die aktuellen Modelle denken immer, auch hier. Das Denken zählt
            // gegen max_tokens, und ein Teller mit fünf Posten braucht mehr
            // als ein Satz. Abgeschnitten käme kein Werkzeugaufruf zurück.
            max_tokens: request.maxTokens ?? 4096,
            output_config: { effort: request.effort ?? "medium" },
            // Auch hier cachen. Der Prompt fuers Auswerten eines Tellers ist
            // lang und bei jedem Foto derselbe.
            system: [{ type: "text", text: erzwingenHier ? request.system : `${request.system}\n\n${pflichtSatz(request.schemaName)}`, cache_control: { type: "ephemeral" } }],
            messages: nachrichten,
            tools: werkzeuge,
            // Opus 5.5 und Sonnet 5.5 lehnen ein erzwungenes Werkzeug mit 400
            // ab. Dort steht die Pflicht im Prompt, und unten wird geprüft,
            // ob der Aufruf wirklich kam.
            tool_choice: erzwingenHier ? { type: "tool", name: request.schemaName } : { type: "auto" },
          }),
        });

        if (!response.ok) {
          const body = await response.text();
          throw this.apiFehler(response.status, body);
        }

        payload = (await response.json()) as Antwort;
        this.meldeVerbrauch(payload, modell);
        if (payload.stop_reason !== "pause_turn") break;
        nachrichten.push({ role: "assistant", content: payload.content ?? [] });
      }
      const toolUse = payload.content?.find((block) => block.type === "tool_use" && block.name === request.schemaName);
      if (payload.stop_reason === "refusal") throw new Error("Anthropic API refusal: Das Modell hat die Anfrage abgelehnt.");
      if (!toolUse?.input) throw new Error("Antwort enthält keinen Tool Call");
      return toolUse.input as T;
    } finally {
      clearTimeout(timeout);
    }
  }
}

/**
 * Zerlegt einen Datenstrom in die JSON Objekte der Server Sent Events.
 *
 * Ein Ereignis endet an einer Leerzeile. Die Datenzeilen davor werden
 * aneinandergehängt. Alles andere, etwa die event Zeile, braucht hier
 * niemand: der Typ steht auch im JSON.
 */
async function* leseEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<Record<string, unknown>> {
  const leser = body.getReader();
  const decoder = new TextDecoder();
  let puffer = "";
  while (true) {
    const { done, value } = await leser.read();
    if (done) break;
    puffer += decoder.decode(value, { stream: true });
    let grenze = puffer.indexOf("\n\n");
    while (grenze !== -1) {
      const roh = puffer.slice(0, grenze);
      puffer = puffer.slice(grenze + 2);
      const daten = roh
        .split("\n")
        .filter((zeile) => zeile.startsWith("data:"))
        .map((zeile) => zeile.slice(5).trim())
        .join("");
      if (daten && daten !== "[DONE]") {
        try {
          yield JSON.parse(daten) as Record<string, unknown>;
        } catch {
          // Ein kaputtes Ereignis darf den Rest der Antwort nicht kippen.
        }
      }
      grenze = puffer.indexOf("\n\n");
    }
  }
}


/** Fehlertexte der API sind lang und enthalten JSON. Für die Anzeige kürzen. */
function kurz(text: string): string {
  try {
    const daten = JSON.parse(text) as { error?: { message?: string } };
    const meldung = daten.error?.message;
    if (meldung) return meldung.slice(0, 200);
  } catch {
    // Kein JSON. Dann eben der rohe Anfang.
  }
  return text.replace(/\s+/g, " ").slice(0, 200);
}

/**
 * Die Pflicht zum Werkzeug, wo sie sich nicht erzwingen lässt.
 *
 * Ein fester Satz je Schema und nicht je Aufruf: er steht im gecachten
 * Systemblock, und ein wechselnder Text verwürfe den Speicher bei jedem Foto.
 */
function pflichtSatz(schemaName: string): string {
  return `Antworte ausschließlich, indem du das Werkzeug ${schemaName} genau einmal aufrufst. Schreib keinen Text davor oder danach.`;
}
