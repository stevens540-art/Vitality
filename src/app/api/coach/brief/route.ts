import { NextResponse } from "next/server";
import { coachBriefMarkdown } from "@/lib/coach-brief";
import { assertCoachAuth, loadCoachSync } from "@/lib/coach-store";

export const runtime = "nodejs";

export async function GET(req: Request) {
  if (process.env.COACH_TOKEN && !assertCoachAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const store = await loadCoachSync();
  if (!store) {
    return NextResponse.json(
      {
        error: "No diet sync yet",
        hint: "Open Vitality → Coach → Sync to Coach, then retry.",
      },
      { status: 404 },
    );
  }

  const url = new URL(req.url);
  const format = url.searchParams.get("format") || "json";

  if (format === "markdown" || format === "md") {
    return new NextResponse(coachBriefMarkdown(store.payload), {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": 'inline; filename="vitality-coach-brief.md"',
      },
    });
  }

  return NextResponse.json({
    updatedAt: store.updatedAt,
    payload: store.payload,
    markdown: coachBriefMarkdown(store.payload),
  });
}
