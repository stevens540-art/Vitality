"use client";

import { useMemo, useState } from "react";
import {
  COACH_SYSTEM_SNIPPET,
  buildCoachDietPayload,
  coachBriefMarkdown,
} from "@/lib/coach-brief";
import { useHealth } from "@/lib/health-context";

export function CoachPanel() {
  const { ready, state } = useHealth();
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const payload = useMemo(() => (ready ? buildCoachDietPayload(state) : null), [ready, state]);
  const markdown = useMemo(() => (payload ? coachBriefMarkdown(payload) : ""), [payload]);

  async function syncToServer() {
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/coach/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; updatedAt?: string };
      if (!res.ok) throw new Error(json.error || "Sync failed");
      setStatus(`Synced for Coach at ${json.updatedAt}. Coach can now read your diet via MCP/API.`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setBusy(false);
    }
  }

  function downloadBrief() {
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vitality-coach-brief-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function copyBrief() {
    await navigator.clipboard.writeText(markdown);
    setStatus("Copied diet briefing — paste it into Coach or attach the downloaded .md file.");
  }

  async function copyCoachInstructions() {
    await navigator.clipboard.writeText(COACH_SYSTEM_SNIPPET);
    setStatus("Copied Coach instructions. Paste into Coach’s custom instructions / memory.");
  }

  if (!ready || !payload) {
    return <div className="py-16 text-center text-[var(--ink-soft)]">Loading diet for Coach…</div>;
  }

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[2.2rem] border border-[var(--line)]">
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(135deg, #0f3d2c 0%, #245c43 50%, #e2a22a 160%)",
          }}
        />
        <div className="relative grid min-h-[42vh] content-end gap-6 p-6 text-white sm:p-10 lg:grid-cols-2">
          <div className="animate-rise max-w-xl">
            <p className="text-xs uppercase tracking-[0.22em] text-white/70">Grok Bot</p>
            <h1 className="brand-font mt-3 text-5xl sm:text-6xl">Feed Coach your diet</h1>
            <p className="mt-4 text-sm text-white/80">
              Sync meals from Vitality so Coach can coach what to eat and what to avoid — based on
              your real logs, not guesses.
            </p>
          </div>
          <div className="animate-rise-delay-1 rounded-3xl bg-white/12 p-5 backdrop-blur">
            <p className="text-xs uppercase tracking-wider text-white/70">Today</p>
            <p className="brand-font mt-2 text-4xl">{payload.today.calories} kcal</p>
            <p className="text-sm text-white/75">
              P {payload.today.proteinG}g · {payload.today.meals.length} meals · goal{" "}
              {payload.goals.calories} kcal
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-3">
        <div className="glass-panel rounded-[1.8rem] p-6 lg:col-span-2">
          <h2 className="brand-font text-3xl">1. Sync live data</h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">
            Pushes your latest food log to Vitality’s Coach API / MCP tools (no meal photos).
          </p>
          <button type="button" className="btn-primary mt-5" disabled={busy} onClick={syncToServer}>
            {busy ? "Syncing…" : "Sync to Coach"}
          </button>
        </div>
        <div className="glass-panel rounded-[1.8rem] p-6">
          <h2 className="brand-font text-2xl">Or attach a file</h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">
            Download or copy a markdown briefing and drop it into Coach’s chat.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" onClick={downloadBrief}>
              Download .md
            </button>
            <button type="button" className="btn-secondary" onClick={copyBrief}>
              Copy briefing
            </button>
          </div>
        </div>
      </section>

      <section className="glass-panel rounded-[1.8rem] p-6">
        <h2 className="brand-font text-3xl">2. Connect Coach (Grok Bot)</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-[var(--ink-soft)]">
          <li>Open your Grok Bot named <strong className="text-[var(--ink)]">Coach</strong>.</li>
          <li>
            Say:{" "}
            <code className="rounded bg-[var(--mist)] px-1">
              Add a custom MCP server called Vitality Diet at {"<your-vitality-url>"}/api/mcp
            </code>
          </li>
          <li>
            Or attach the downloaded briefing and say:{" "}
            <code className="rounded bg-[var(--mist)] px-1">
              Use this Vitality diet briefing to coach what I should eat and avoid.
            </code>
          </li>
          <li>
            Paste Coach instructions (button below) into Coach’s standing instructions / memory.
          </li>
        </ol>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={copyCoachInstructions}>
            Copy Coach instructions
          </button>
        </div>
        <pre className="mt-4 overflow-auto rounded-2xl bg-[var(--leaf-deep)]/95 p-4 text-xs text-white/90 whitespace-pre-wrap">
          {COACH_SYSTEM_SNIPPET}
        </pre>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="glass-panel rounded-[1.8rem] p-6">
          <h2 className="brand-font text-2xl">Coaching signals</h2>
          <ul className="mt-3 space-y-2 text-sm text-[var(--ink-soft)]">
            <li>{payload.coachingHints.calorieTrend}</li>
            <li>{payload.coachingHints.proteinGap}</li>
            <li>
              Watch:{" "}
              {payload.coachingHints.foodsToWatch.join("; ") || "nothing flagged yet"}
            </li>
            <li>
              Prefer:{" "}
              {payload.coachingHints.foodsToPrefer.join("; ") || "log more meals to learn staples"}
            </li>
          </ul>
        </div>
        <div className="glass-panel rounded-[1.8rem] p-6">
          <h2 className="brand-font text-2xl">MCP tools Coach gets</h2>
          <ul className="mt-3 space-y-1 text-sm text-[var(--ink-soft)]">
            <li>
              <code className="rounded bg-[var(--mist)] px-1">get_today_diet</code>
            </li>
            <li>
              <code className="rounded bg-[var(--mist)] px-1">get_week_diet</code>
            </li>
            <li>
              <code className="rounded bg-[var(--mist)] px-1">get_coaching_hints</code>
            </li>
            <li>
              <code className="rounded bg-[var(--mist)] px-1">get_diet_briefing_markdown</code>
            </li>
          </ul>
          <p className="mt-3 text-xs text-[var(--ink-soft)]">
            Optional: set <code className="rounded bg-[var(--mist)] px-1">COACH_TOKEN</code> on the
            server and send it as{" "}
            <code className="rounded bg-[var(--mist)] px-1">Authorization: Bearer …</code>.
          </p>
        </div>
      </section>

      {status ? (
        <p className="rounded-2xl border border-[var(--line)] bg-white/70 px-4 py-3 text-sm">{status}</p>
      ) : null}

      <section className="glass-panel rounded-[1.8rem] p-6">
        <h2 className="brand-font text-2xl">Briefing preview</h2>
        <pre className="mt-3 max-h-96 overflow-auto rounded-2xl bg-white/70 p-4 text-xs text-[var(--ink)] whitespace-pre-wrap">
          {markdown}
        </pre>
      </section>
    </div>
  );
}
