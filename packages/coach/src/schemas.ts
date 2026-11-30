export const MEAL_SCHEMA = {
  type: "object",
  properties: {
    entries: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string", description: "Lebensmittel auf Deutsch" },
          quantity: { type: "string", description: "Menge inklusive Einheit, zum Beispiel 200 g" },
          kcal: { type: "number" },
          proteinG: { type: "number" },
          fatG: { type: "number" },
          carbsG: { type: "number" },
          faserG: { type: "number", description: "Ballaststoffe in g für diese Menge, nur wenn du sie halbwegs kennst. Sonst weglassen." },
          zuckerG: { type: "number", description: "Zucker in g für diese Menge, nur wenn du ihn halbwegs kennst. Sonst weglassen." },
          salzG: { type: "number", description: "Salz in g für diese Menge (Natrium mal 2,5), nur wenn du es halbwegs kennst. Sonst weglassen." },
        },
        required: ["name", "quantity", "kcal", "proteinG", "fatG", "carbsG"],
      },
    },
    assumption: { type: "string", description: "Welche Mengen wurden geschätzt. Leer lassen, wenn nichts geschätzt wurde." },
    followUpQuestion: { type: "string", description: "Rückfrage an den Nutzer oder leer." },
  },
  required: ["entries", "assumption", "followUpQuestion"],
} as const;

export const SUGGESTION_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    feasible: { type: "boolean", description: "Falsch, wenn Zutaten oder Budget nicht reichen." },
    reason: { type: "string", description: "Begründung, falls feasible falsch ist." },
    ingredients: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          quantity: { type: "string" },
          kcal: { type: "number" },
          proteinG: { type: "number" },
          fatG: { type: "number" },
          carbsG: { type: "number" },
        },
        required: ["name", "quantity", "kcal", "proteinG", "fatG", "carbsG"],
      },
    },
    steps: { type: "array", items: { type: "string" } },
    prepMinutes: { type: "number" },
  },
  required: ["title", "feasible", "reason", "ingredients", "steps", "prepMinutes"],
} as const;

export const MESSAGE_SCHEMA = {
  type: "object",
  properties: {
    message: { type: "string" },
  },
  required: ["message"],
} as const;
