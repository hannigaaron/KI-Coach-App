/**
 * Die Ansicht "To-dos": ein Schritt zur Zeit.
 *
 * Gerechnet wird nichts hier. Die Reihenfolge kommt aus `aufgabenPlan()` und
 * damit aus dem Rechenkern, dieselbe wie im Briefing und auf Dein Tag. Diese
 * Datei wählt nur aus, was gross steht: die erste Aufgabe von heute. Die
 * nächsten zwei stehen blass darunter, der Rest ist eine Zahl. Wird die
 * Aufgabe abgehakt, rückt die nächste nach, ohne dass jemand eine Liste lesen
 * muss. Die Idee, nur den nächsten Schritt zu zeigen, ist die der Website
 * ("daevo sortiert"), die Umsetzung ist eigen.
 *
 * Ohne `document`, damit `todos.test.js` ohne Browser läuft.
 */
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const DANACH_SICHTBAR = 2;

/**
 * Was die Ansicht zeigt.
 * @param {{heute?: Array, morgen?: Array, spaeter?: Array}} plan aus `aufgabenPlan()`
 */
export function fokusModell(plan) {
  const heute = plan?.heute ?? [];
  const spaeter = [...(plan?.morgen ?? []), ...(plan?.spaeter ?? [])];
  const jetzt = heute[0] ?? null;
  const danach = heute.slice(1, 1 + DANACH_SICHTBAR);
  const rest = heute.slice(1 + DANACH_SICHTBAR);
  // Ist heute alles getan, steht die erste Aufgabe von morgen als Ausblick da,
  // nie als Auftrag: sie wurde nicht für heute gewählt.
  const ausblick = !jetzt ? (spaeter[0] ?? null) : null;
  return {
    jetzt,
    danach,
    rest,
    warten: spaeter,
    ausblick,
    leer: !jetzt && !ausblick,
    heuteMinuten: heute.reduce((n, a) => n + (Number(a.minuten) || 0), 0),
    heuteAnzahl: heute.length,
  };
}

/** Frist, Dauer und Verschiebung in einer Zeile, nur was beim Entscheiden hilft. */
export function metaZeile(a, { heuteIso, tagGesagt }) {
  const frist = !a.faellig ? ""
    : a.faellig < heuteIso ? `überfällig seit ${tagGesagt(a.faellig)}`
    : a.faellig === heuteIso ? "heute fällig" : `fällig ${tagGesagt(a.faellig)}`;
  const dauer = a.dauerAngenommen || !a.minuten ? "" : `${a.minuten} min`;
  return [frist, dauer].filter(Boolean).join(" · ");
}

const HAKEN = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

/**
 * @param {ReturnType<typeof fokusModell>} m
 * @param {{heuteIso: string, tagGesagt: (iso: string) => string, minutenKurz: (n: number) => string, offen?: boolean}} ctx
 */
export function todosHtml(m, ctx) {
  if (m.leer) {
    return `<p class="td-etikett"><i></i>Fokus</p>
      <div class="td-leer"><b>Nichts offen.</b><span>Sag daevo, was ansteht, oder schreib es unten hin. Danach steht der nächste Schritt hier.</span></div>`;
  }
  if (!m.jetzt) {
    const a = m.ausblick;
    return `<p class="td-etikett"><i></i>Für heute erledigt</p>
      <div class="td-fertig"><b>Das war alles für heute.</b>
        <span>Morgen steht als Erstes an: ${esc(a.text)}</span>
      </div>
      ${wartenHtml(m, ctx)}`;
  }
  const a = m.jetzt;
  const eigen = a.quelle !== "todoist";
  const meta = metaZeile(a, ctx);
  const summe = m.heuteAnzahl > 1 ? `${m.heuteAnzahl} für heute, ${ctx.minutenKurz(m.heuteMinuten)}` : "";
  return `<p class="td-etikett"><i></i>Nächster Schritt${summe ? ` <span>${esc(summe)}</span>` : ""}</p>
    <article class="td-karte" data-todo="${esc(a.id)}">
      <h2>${esc(a.text)}</h2>
      ${meta ? `<p class="td-meta">${esc(meta)}</p>` : ""}
      ${a.warum ? `<p class="td-warum">${esc(a.warum)}</p>` : ""}
      <div class="td-aktionen">
        <button type="button" class="td-knopf voll" data-todo-erledigt="${esc(a.id)}">${HAKEN}<span>Erledigt</span></button>
        ${eigen ? `<button type="button" class="td-knopf leise" data-todo-morgen="${esc(a.id)}">Auf morgen</button>` : ""}
      </div>
      ${eigen ? `<button type="button" class="td-streichen" data-todo-streichen="${esc(a.id)}">Streichen</button>` : ""}
    </article>
    ${m.danach.length ? `<p class="td-etikett klein">Danach</p>
      <ol class="td-danach">${m.danach.map((x) => `<li><span>${esc(x.text)}</span>${metaZeile(x, ctx) ? `<small>${esc(metaZeile(x, ctx))}</small>` : ""}</li>`).join("")}</ol>` : ""}
    ${m.rest.length ? `<p class="td-rest">und ${m.rest.length} weitere für heute</p>` : ""}
    ${wartenHtml(m, ctx)}
    <p class="td-fuss"><i></i>Ein Schritt. Der Rest wartet.</p>`;
}

function wartenHtml(m, ctx) {
  const w = m.warten.slice(m.jetzt ? 0 : 1);
  if (!w.length) return "";
  return `<details class="td-warten"><summary>Kann warten, ${w.length}</summary>
    <ul>${w.map((x) => `<li><span>${esc(x.text)}</span>${metaZeile(x, ctx) ? `<small>${esc(metaZeile(x, ctx))}</small>` : ""}</li>`).join("")}</ul></details>`;
}
