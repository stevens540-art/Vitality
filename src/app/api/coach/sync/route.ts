import { NextResponse } from "next/server";
import { assertCoachAuth, saveCoachSync } from "@/lib/coach-store";
import type { HealthState } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (process.env.COACH_TOKEN && !assertCoachAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { state?: HealthState };
    if (!body.state) {
      return NextResponse.json({ error: "state required" }, { status: 400 });
    }
    const saved = await saveCoachSync(body.state);
    return NextResponse.json({
      ok: true,
      updatedAt: saved.updatedAt,
      todayCalories: saved.payload.today.calories,
      mealCount: saved.payload.today.meals.length,
    });
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
}
