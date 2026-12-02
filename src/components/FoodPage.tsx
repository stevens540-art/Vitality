"use client";

import { FoodCapture } from "./FoodCapture";
import { useHealth } from "@/lib/health-context";

export function FoodPage() {
  const { ready, todayFood, removeFoodEntry } = useHealth();

  return (
    <div className="space-y-10">
      <section className="max-w-2xl animate-rise">
        <h1 className="brand-font text-5xl text-[var(--leaf-deep)]">Food camera</h1>
        <p className="mt-3 text-[var(--ink-soft)]">
          Snap a plate — Vitality estimates what&apos;s there, how much, and the calorie impact.
        </p>
      </section>

      <div className="animate-rise-delay-1">
        <FoodCapture />
      </div>

      <section className="animate-rise-delay-2">
        <h2 className="brand-font text-3xl">Today&apos;s diary</h2>
        {!ready ? (
          <p className="mt-3 text-[var(--ink-soft)]">Loading…</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {todayFood.length === 0 ? (
              <li className="rounded-2xl border border-dashed border-[var(--line)] px-4 py-10 text-center text-sm text-[var(--ink-soft)]">
                Nothing logged yet.
              </li>
            ) : (
              todayFood.map((meal) => (
                <li
                  key={meal.id}
                  className="flex flex-col gap-3 rounded-[1.5rem] border border-[var(--line)] bg-white/65 p-4 sm:flex-row sm:items-center"
                >
                  {meal.photoDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={meal.photoDataUrl} alt="" className="h-24 w-full rounded-xl object-cover sm:h-20 sm:w-28" />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium capitalize text-[var(--ink)]">{meal.mealType}</p>
                    <p className="text-sm text-[var(--ink-soft)]">
                      {meal.items.map((i) => `${i.name} (${i.portionLabel})`).join(" · ")}
                    </p>
                    <p className="mt-1 text-sm">
                      {meal.totals.calories} kcal · P {meal.totals.proteinG}g · C {meal.totals.carbsG}g · F{" "}
                      {meal.totals.fatG}g
                    </p>
                  </div>
                  <button type="button" className="btn-secondary" onClick={() => removeFoodEntry(meal.id)}>
                    Remove
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </section>
    </div>
  );
}
