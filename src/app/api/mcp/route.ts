import { NextResponse } from "next/server";
import { coachBriefMarkdown } from "@/lib/coach-brief";
import { assertCoachAuth, loadCoachSync } from "@/lib/coach-store";

export const runtime = "nodejs";

type JsonRpcId = string | number | null;

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: JsonRpcId;
  method?: string;
  params?: {
    name?: string;
    arguments?: Record<string, unknown>;
  };
}

const TOOLS = [
  {
    name: "get_today_diet",
    description:
      "Get the user's food intake for today from Vitality: meals, portions, calories, and macros.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_week_diet",
    description:
      "Get the last 7 days of diet rollups from Vitality, plus frequent foods.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_coaching_hints",
    description:
      "Get calorie/protein trend hints and foods to watch or prefer based on Vitality logs.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_diet_briefing_markdown",
    description:
      "Get a full markdown diet briefing suitable for coaching what to eat and avoid.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
];

function ok(id: JsonRpcId, result: unknown) {
  return NextResponse.json({ jsonrpc: "2.0", id: id ?? null, result });
}

function fail(id: JsonRpcId, code: number, message: string) {
  return NextResponse.json({
    jsonrpc: "2.0",
    id: id ?? null,
    error: { code, message },
  });
}

async function callTool(name: string) {
  const store = await loadCoachSync();
  if (!store) {
    return {
      content: [
        {
          type: "text",
          text: "No Vitality diet sync yet. Ask the user to open Vitality → Coach → Sync to Coach.",
        },
      ],
      isError: true,
    };
  }

  const { payload, updatedAt } = store;

  if (name === "get_today_diet") {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ updatedAt, today: payload.today, goals: payload.goals }, null, 2),
        },
      ],
    };
  }

  if (name === "get_week_diet") {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              updatedAt,
              goals: payload.goals,
              last7Days: payload.last7Days,
              frequentFoods: payload.frequentFoods,
            },
            null,
            2,
          ),
        },
      ],
    };
  }

  if (name === "get_coaching_hints") {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              updatedAt,
              goals: payload.goals,
              coachingHints: payload.coachingHints,
            },
            null,
            2,
          ),
        },
      ],
    };
  }

  if (name === "get_diet_briefing_markdown") {
    return {
      content: [{ type: "text", text: coachBriefMarkdown(payload) }],
    };
  }

  return {
    content: [{ type: "text", text: `Unknown tool: ${name}` }],
    isError: true,
  };
}

export async function GET(req: Request) {
  if (process.env.COACH_TOKEN && !assertCoachAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({
    name: "vitality-diet",
    version: "1.0.0",
    description: "Vitality diet tools for Grok Bot Coach",
    tools: TOOLS.map((t) => t.name),
    endpoints: {
      mcp: "/api/mcp",
      brief: "/api/coach/brief",
      sync: "/api/coach/sync",
    },
  });
}

export async function POST(req: Request) {
  if (process.env.COACH_TOKEN && !assertCoachAuth(req)) {
    return fail(null, -32001, "Unauthorized");
  }

  let body: JsonRpcRequest;
  try {
    body = (await req.json()) as JsonRpcRequest;
  } catch {
    return fail(null, -32700, "Parse error");
  }

  const id = body.id ?? null;
  const method = body.method || "";

  if (method === "initialize") {
    return ok(id, {
      protocolVersion: "2024-11-05",
      capabilities: { tools: {} },
      serverInfo: { name: "vitality-diet", version: "1.0.0" },
    });
  }

  if (method === "notifications/initialized" || method === "ping") {
    return ok(id, {});
  }

  if (method === "tools/list") {
    return ok(id, { tools: TOOLS });
  }

  if (method === "tools/call") {
    const name = body.params?.name;
    if (!name) return fail(id, -32602, "Tool name required");
    const result = await callTool(name);
    return ok(id, result);
  }

  return fail(id, -32601, `Method not found: ${method}`);
}
