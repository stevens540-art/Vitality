"use client";

import { useRef, useState, startTransition } from "react";
import type { AnalyzeFoodResult } from "@/lib/food-estimate";
import { useHealth } from "@/lib/health-context";
import type { MealType } from "@/lib/types";

const MEALS: MealType[] = ["breakfast", "lunch", "dinner", "snack"];

async function fileToDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const max = 1280;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unsupported");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

export function FoodCapture() {
  const { addFoodEntry, state } = useHealth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [mealType, setMealType] = useState<MealType>("lunch");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeFoodResult | null>(null);
  const [flash, setFlash] = useState(false);

  async function onPick(file: File | null) {
    if (!file) return;
    setError(null);
    setResult(null);
    setFlash(true);
    setTimeout(() => setFlash(false), 450);
    try {
      const dataUrl = await fileToDataUrl(file);
      setPreview(dataUrl);
      setBusy(true);
      const res = await fetch("/api/analyze-food", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageDataUrl: dataUrl, mealType }),
      });
      const json = (await res.json()) as AnalyzeFoodResult & { error?: string };
      if (!res.ok) throw new Error(json.error || "Analysis failed");
      startTransition(() => {
        setResult(json);
        setMealType(json.mealType);
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not analyze photo");
    } finally {
      setBusy(false);
    }
  }

  function saveEntry() {
    if (!result || !preview) return;
    const entry = {
      createdAt: new Date().toISOString(),
      mealType,
      photoDataUrl: preview,
      items: result.items,
      totals: result.totals,
      source: (result.source === "ai" ? "ai" : "sample") as "ai" | "sample",
      notes: result.note,
    };
    addFoodEntry(entry);
    // Best-effort sync so Coach MCP stays current (photos stripped server-side)
    void fetch("/api/coach/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        state: {
          ...state,
          food: [{ ...entry, id: "pending" }, ...state.food],
        },
      }),
    }).catch(() => undefined);
    setPreview(null);
    setResult(null);
  }

  return (
    <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="relative overflow-hidden rounded-[2rem] border border-[var(--line)] bg-[var(--leaf-deep)] text-white">
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, rgba(201,217,106,0.35), transparent 40%), radial-gradient(circle at 80% 80%, rgba(226,162,42,0.25), transparent 35%)",
          }}
        />
        <div className={`relative min-h-[420px] p-6 sm:p-8 ${flash ? "shutter-flash" : ""}`}>
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt="Food preview"
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="relative z-10 flex h-full min-h-[380px] flex-col justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.2em] text-white/70">Snap a meal</p>
                <h2 className="brand-font mt-3 max-w-md text-4xl leading-tight sm:text-5xl">
                  Point your camera. We estimate portions and calories.
                </h2>
                <p className="mt-4 max-w-sm text-sm text-white/75">
                  AI reads the plate, suggests serving sizes, and logs macros into your day.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  className="pulse-ring relative btn-primary bg-white text-[var(--leaf-deep)] hover:bg-[var(--mist)]"
                  onClick={() => inputRef.current?.click()}
                >
                  Take or upload photo
                </button>
                <p className="text-xs text-white/65">Works with camera or gallery</p>
              </div>
            </div>
          )}

          {preview ? (
            <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/70 to-transparent p-5">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-secondary border-white/20 bg-white/15 text-white"
                  onClick={() => inputRef.current?.click()}
                  disabled={busy}
                >
                  Retake
                </button>
                {result ? (
                  <button type="button" className="btn-primary bg-white text-[var(--leaf-deep)]" onClick={saveEntry}>
                    Save to diary
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => onPick(e.target.files?.[0] ?? null)}
        />
      </div>

      <div className="glass-panel rounded-[2rem] p-6">
        <div className="mb-4 flex flex-wrap gap-2">
          {MEALS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMealType(m)}
              className={`rounded-xl px-3 py-1.5 text-sm capitalize transition ${
                mealType === m
                  ? "bg-[var(--leaf-deep)] text-white"
                  : "bg-white/70 text-[var(--ink-soft)]"
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {busy ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3 text-[var(--ink-soft)]">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--leaf)] border-t-transparent" />
            <p>Estimating portions…</p>
          </div>
        ) : null}

        {error ? <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

        {!busy && result ? (
          <div className="animate-rise space-y-4">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[var(--ink-soft)]">
                {result.source === "ai" ? "AI estimate" : "Sample estimate"}
              </p>
              <h3 className="brand-font mt-1 text-3xl text-[var(--ink)]">
                {result.totals.calories} kcal
              </h3>
              <p className="text-sm text-[var(--ink-soft)]">
                P {result.totals.proteinG}g · C {result.totals.carbsG}g · F {result.totals.fatG}g
              </p>
              {result.note ? <p className="mt-2 text-xs text-[var(--clay)]">{result.note}</p> : null}
            </div>
            <ul className="space-y-3">
              {result.items.map((item) => (
                <li key={item.id} className="rounded-2xl border border-[var(--line)] bg-white/70 px-4 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-[var(--ink)]">{item.name}</p>
                      <p className="text-sm text-[var(--ink-soft)]">{item.portionLabel}</p>
                    </div>
                    <div className="text-right text-sm">
                      <p className="font-medium">{item.macros.calories} kcal</p>
                      <p className="text-[var(--ink-soft)]">{Math.round(item.confidence * 100)}%</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {!busy && !result && !error ? (
          <div className="flex h-64 flex-col justify-center text-[var(--ink-soft)]">
            <p className="brand-font text-2xl text-[var(--ink)]">Your estimate appears here</p>
            <p className="mt-2 max-w-sm text-sm">
              After you snap a meal, Vitality breaks down likely foods, portions, and macros.
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
