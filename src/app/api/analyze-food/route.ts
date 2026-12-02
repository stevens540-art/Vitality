import { NextResponse } from "next/server";
import { analyzeFoodWithOpenAI, sampleEstimateFromImage } from "@/lib/food-estimate";
import type { MealType } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      imageDataUrl?: string;
      mealType?: MealType;
    };

    const imageDataUrl = body.imageDataUrl;
    if (!imageDataUrl || !imageDataUrl.startsWith("data:image/")) {
      return NextResponse.json({ error: "imageDataUrl required" }, { status: 400 });
    }

    // Cap payload size (~4MB base64)
    if (imageDataUrl.length > 5_500_000) {
      return NextResponse.json({ error: "Image too large" }, { status: 413 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      const sample = sampleEstimateFromImage(imageDataUrl, body.mealType);
      return NextResponse.json(sample);
    }

    try {
      const result = await analyzeFoodWithOpenAI(imageDataUrl, apiKey, body.mealType);
      return NextResponse.json(result);
    } catch (err) {
      const sample = sampleEstimateFromImage(imageDataUrl, body.mealType);
      return NextResponse.json({
        ...sample,
        note: `Live AI unavailable (${err instanceof Error ? err.message : "error"}); showing sample estimate.`,
      });
    }
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
