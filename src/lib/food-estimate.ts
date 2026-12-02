import type { FoodItem, MacroEstimate, MealType } from "./types";
import { uid } from "./id";

export interface AnalyzeFoodResult {
  items: FoodItem[];
  totals: MacroEstimate;
  mealType: MealType;
  source: "ai" | "sample";
  model?: string;
  note?: string;
}

const SAMPLE_MEALS: Array<Omit<FoodItem, "id">[]> = [
  [
    {
      name: "Grilled salmon",
      portionLabel: "150 g fillet",
      confidence: 0.86,
      macros: { calories: 280, proteinG: 34, carbsG: 0, fatG: 16, fiberG: 0 },
    },
    {
      name: "Quinoa bowl",
      portionLabel: "1 cup cooked",
      confidence: 0.8,
      macros: { calories: 220, proteinG: 8, carbsG: 39, fatG: 4, fiberG: 5 },
    },
    {
      name: "Roasted broccoli",
      portionLabel: "1 cup",
      confidence: 0.9,
      macros: { calories: 55, proteinG: 4, carbsG: 10, fatG: 1, fiberG: 4 },
    },
  ],
  [
    {
      name: "Avocado toast",
      portionLabel: "2 slices sourdough",
      confidence: 0.84,
      macros: { calories: 420, proteinG: 12, carbsG: 44, fatG: 22, fiberG: 10 },
    },
    {
      name: "Poached eggs",
      portionLabel: "2 large",
      confidence: 0.88,
      macros: { calories: 140, proteinG: 12, carbsG: 1, fatG: 10, fiberG: 0 },
    },
  ],
  [
    {
      name: "Chicken burrito bowl",
      portionLabel: "large bowl",
      confidence: 0.79,
      macros: { calories: 620, proteinG: 42, carbsG: 58, fatG: 22, fiberG: 11 },
    },
  ],
  [
    {
      name: "Greek yogurt parfait",
      portionLabel: "300 g cup",
      confidence: 0.87,
      macros: { calories: 310, proteinG: 24, carbsG: 36, fatG: 8, fiberG: 3 },
    },
    {
      name: "Blueberries",
      portionLabel: "1/2 cup",
      confidence: 0.92,
      macros: { calories: 40, proteinG: 1, carbsG: 10, fatG: 0, fiberG: 2 },
    },
  ],
];

function hashString(input: string) {
  let h = 0;
  for (let i = 0; i < Math.min(input.length, 4000); i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function sampleEstimateFromImage(dataUrl: string, mealHint?: MealType): AnalyzeFoodResult {
  const idx = hashString(dataUrl) % SAMPLE_MEALS.length;
  const items = SAMPLE_MEALS[idx].map((item) => ({ ...item, id: uid("item") }));
  const totals = items.reduce(
    (acc, item) => ({
      calories: acc.calories + item.macros.calories,
      proteinG: acc.proteinG + item.macros.proteinG,
      carbsG: acc.carbsG + item.macros.carbsG,
      fatG: acc.fatG + item.macros.fatG,
      fiberG: (acc.fiberG ?? 0) + (item.macros.fiberG ?? 0),
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0 },
  );

  const hour = new Date().getHours();
  const mealType: MealType =
    mealHint ?? (hour < 11 ? "breakfast" : hour < 15 ? "lunch" : hour < 20 ? "dinner" : "snack");

  return {
    items,
    totals,
    mealType,
    source: "sample",
    note: "Sample estimate — add OPENAI_API_KEY for live vision analysis.",
  };
}

export async function analyzeFoodWithOpenAI(
  dataUrl: string,
  apiKey: string,
  mealHint?: MealType,
): Promise<AnalyzeFoodResult> {
  const prompt = `You are a nutrition expert estimating food from a photo for a health tracker.
Return ONLY valid JSON with this shape:
{
  "mealType": "breakfast"|"lunch"|"dinner"|"snack",
  "items": [
    {
      "name": string,
      "portionLabel": string (e.g. "1 cup", "180 g"),
      "confidence": number 0-1,
      "macros": { "calories": number, "proteinG": number, "carbsG": number, "fatG": number, "fiberG": number }
    }
  ]
}
Estimate visible foods and realistic portions. Prefer slightly conservative calories. Meal hint: ${mealHint ?? "auto"}.`;

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OpenAI error ${res.status}: ${text.slice(0, 200)}`);
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = json.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty model response");

  const parsed = JSON.parse(content) as {
    mealType?: MealType;
    items?: Array<{
      name: string;
      portionLabel: string;
      confidence?: number;
      macros: MacroEstimate;
    }>;
  };

  const items: FoodItem[] = (parsed.items ?? []).map((item) => ({
    id: uid("item"),
    name: item.name,
    portionLabel: item.portionLabel,
    confidence: Math.max(0, Math.min(1, item.confidence ?? 0.7)),
    macros: {
      calories: Math.round(item.macros.calories),
      proteinG: Math.round(item.macros.proteinG),
      carbsG: Math.round(item.macros.carbsG),
      fatG: Math.round(item.macros.fatG),
      fiberG: Math.round(item.macros.fiberG ?? 0),
    },
  }));

  if (!items.length) throw new Error("No foods detected");

  const totals = items.reduce(
    (acc, item) => ({
      calories: acc.calories + item.macros.calories,
      proteinG: acc.proteinG + item.macros.proteinG,
      carbsG: acc.carbsG + item.macros.carbsG,
      fatG: acc.fatG + item.macros.fatG,
      fiberG: (acc.fiberG ?? 0) + (item.macros.fiberG ?? 0),
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0 },
  );

  return {
    items,
    totals,
    mealType: parsed.mealType ?? mealHint ?? "snack",
    source: "ai",
    model: "gpt-4o-mini",
  };
}
