/**
 * Anstöße: daevo meldet sich von selbst, ohne dass eine Zahl des Nutzers es
 * auslöst. Zwei Arten, beide selten.
 *
 * `erfassen`: an drei Abenden der Woche die Frage, ob alles eingetragen ist,
 * was gegessen wurde. Wer nichts einträgt, bekommt sonst nie ein Bild seines
 * Tages. Die Frage sagt nicht, dass etwas fehlt: ein Tag ohne Eintrag ist kein
 * Tag ohne Essen.
 *
 * `ziel`: höchstens einmal in sieben Tagen, wenn drei Tage lang kein Training
 * zu sehen war. Der Text nennt weder die Zahl der Tage noch macht er einen
 * Vorwurf, denn bis zur Zustellung kann sich der Stand geändert haben. Wo der
 * Nutzer im Bogen aufgeschrieben hat, warum ihm das Ziel wichtig ist, steht
 * dieser Satz darin, in seinen Worten.
 */

/** Abends, nach dem Abendessen der meisten. */
export const ERFASSEN_UHRZEIT = "20:00";
/** Dienstag, Donnerstag, Samstag, wie `Date.getDay()`. */
export const ERFASSEN_WOCHENTAGE = [2, 4, 6];
/** Vor dem Abend, wenn der Tag noch Raum für eine kurze Einheit lässt. */
export const ZIEL_UHRZEIT = "18:45";
/** So viele Tage in Folge ohne Training, bevor der Anstoß kommt. */
export const ZIEL_TAGE_OHNE = 3;
/** Zwischen zwei Anstößen liegen mindestens so viele Tage. */
export const ZIEL_ABSTAND_TAGE = 7;

const ERFASSEN_TEXTE = [
  "Ist alles eingetragen, was du heute gegessen hast? Sag es kurz, ich rechne es ein.",
  "Kurz den Tag abschließen: Was hast du heute gegessen? Sprechen reicht.",
  "Ein Satz genügt: Was gab es heute zu essen? Ich trage es für dich ein.",
];

/** Der Text der Erinnerung ans Eintragen. Über das Datum gewählt, damit derselbe Tag denselben Text ergibt. */
export function erfassenAnstoss(tagIso: string): { titel: string; text: string } {
  const n = Number(tagIso.replace(/-/g, "")) || 0;
  return { titel: "Essen eintragen?", text: ERFASSEN_TEXTE[n % ERFASSEN_TEXTE.length]! };
}

/** Kommt an diesem Wochentag die Erinnerung ans Eintragen? */
export function erfassenAmWochentag(wochentag: number | null): boolean {
  return wochentag !== null && ERFASSEN_WOCHENTAGE.includes(wochentag);
}

function kuerzen(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim().replace(/[.!?]+$/, "");
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
}

/** Der Anstoß zum Ziel. `warum` ist der Satz des Nutzers aus dem Bogen, falls es ihn gibt. */
export function zielAnstoss(warum?: string | null): { titel: string; text: string } {
  const eigener = warum ? kuerzen(warum, 110) : "";
  if (eigener) {
    return {
      titel: "Du hast Ziele",
      text: `Kurz erinnert, ohne Druck. Du hast mir gesagt, warum es dir wichtig ist: „${eigener}“. Auch eine kurze Einheit bringt dich zurück.`,
    };
  }
  return {
    titel: "Du hast Ziele",
    text: "Kurz erinnert, ohne Druck: Du hast Ziele. Vergiss nicht, warum du angefangen hast. Auch eine kurze Einheit zählt.",
  };
}

/** Der Satz zum Warum aus den Notizen, `Das Ziel ist wichtig, weil: ...`. */
export function warumAusNotizen(notizen: Array<{ text?: unknown }>): string | null {
  for (const n of notizen) {
    const m = /^Das Ziel ist wichtig, weil:\s*(.+)$/s.exec(String(n?.text ?? "").trim());
    if (m) return m[1]!.trim() || null;
  }
  return null;
}
