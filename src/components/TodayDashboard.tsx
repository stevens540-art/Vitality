"use client";

import Link from "next/link";
import { ProgressRing } from "./ProgressRing";
import { useHealth } from "@/lib/health-context";

export function TodayDashboard() {
  const {
    ready,
    state,
    todayCalories,
    todayProtein,
    todayWaterMl,
    todaySteps,
    todayFood,
    latestWeight,
    latestSleep,
    seedDemoDay,
  } = useHealth();

  if (!ready) {
    return <div className="py-24 text-center text-[var(--ink-soft)]">Loading your day…</div>;
  }

  const goals = state.goals;

  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-[2.2rem] border border-[var(--line)]">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(120deg, rgba(15,61,44,0.92), rgba(31,106,74,0.72)), url('https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=1600&q=80')",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="relative grid min-h-[70vh] content-end gap-8 p-6 text-white sm:p-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <div className="animate-rise max-w-xl">
            <p className="brand-font text-6xl leading-none sm:text-7xl">Vitality</p>
            <h1 className="mt-5 text-2xl font-medium leading-snug sm:text-3xl">
              Eat with clarity. Track what moves the needle.
            </h1>
            <p className="mt-3 max-w-md text-sm text-white/80">
              Photograph meals for portion and calorie estimates, then keep water, weight, movement,
              sleep, and Apple Health in one place.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/food" className="btn-primary bg-white text-[var(--leaf-deep)] hover:bg-[var(--mist)]">
                Log food with camera
              </Link>
              <button type="button" className="btn-secondary border-white/25 bg-white/10 text-white" onClick={seedDemoDay}>
                Load sample day
              </button>
            </div>
          </div>

          <div className="animate-rise-delay-1 grid grid-cols-2 gap-3 sm:gap-4">
            <div className="rounded-3xl bg-white/12 p-4 backdrop-blur">
              <p className="text-xs uppercase tracking-wider text-white/70">Calories</p>
              <p className="brand-font mt-2 text-4xl">{todayCalories}</p>
              <p className="text-xs text-white/70">of {goals.calories} goal</p>
            </div>
            <div className="rounded-3xl bg-white/12 p-4 backdrop-blur">
              <p className="text-xs uppercase tracking-wider text-white/70">Protein</p>
              <p className="brand-font mt-2 text-4xl">{todayProtein}g</p>
              <p className="text-xs text-white/70">of {goals.proteinG}g</p>
            </div>
            <div className="rounded-3xl bg-white/12 p-4 backdrop-blur">
              <p className="text-xs uppercase tracking-wider text-white/70">Water</p>
              <p className="brand-font mt-2 text-4xl">{(todayWaterMl / 1000).toFixed(1)}L</p>
              <p className="text-xs text-white/70">of {(goals.waterMl / 1000).toFixed(1)}L</p>
            </div>
            <div className="rounded-3xl bg-white/12 p-4 backdrop-blur">
              <p className="text-xs uppercase tracking-wider text-white/70">Steps</p>
              <p className="brand-font mt-2 text-4xl">{todaySteps.toLocaleString()}</p>
              <p className="text-xs text-white/70">of {goals.steps.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="animate-rise-delay-2 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="glass-panel rounded-[2rem] p-6">
          <h2 className="brand-font text-3xl text-[var(--ink)]">Today&apos;s rings</h2>
          <p className="mt-1 text-sm text-[var(--ink-soft)]">One glance at intake and movement.</p>
          <div className="mt-6 flex flex-wrap justify-around gap-4">
            <ProgressRing value={todayCalories} max={goals.calories} label="kcal" sublabel={`/${goals.calories}`} />
            <ProgressRing
              value={todayWaterMl}
              max={goals.waterMl}
              label="ml water"
              color="var(--sun)"
              sublabel={`/${goals.waterMl}`}
            />
            <ProgressRing
              value={todaySteps}
              max={goals.steps}
              label="steps"
              color="var(--clay)"
              sublabel={`/${goals.steps}`}
            />
          </div>
        </div>

        <div className="glass-panel rounded-[2rem] p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="brand-font text-3xl text-[var(--ink)]">Meal log</h2>
              <p className="mt-1 text-sm text-[var(--ink-soft)]">Latest foods from camera or import.</p>
            </div>
            <Link href="/food" className="btn-secondary text-sm">
              Open food
            </Link>
          </div>
          <ul className="mt-5 space-y-3">
            {todayFood.length === 0 ? (
              <li className="rounded-2xl border border-dashed border-[var(--line)] px-4 py-8 text-center text-sm text-[var(--ink-soft)]">
                No meals yet — snap your first plate.
              </li>
            ) : (
              todayFood.slice(0, 5).map((meal) => (
                <li key={meal.id} className="flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-white/65 px-3 py-3">
                  {meal.photoDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={meal.photoDataUrl} alt="" className="h-14 w-14 rounded-xl object-cover" />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[var(--mist)] text-xs text-[var(--ink-soft)]">
                      Meal
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium capitalize text-[var(--ink)]">
                      {meal.mealType} · {meal.items.map((i) => i.name).join(", ")}
                    </p>
                    <p className="text-sm text-[var(--ink-soft)]">
                      {meal.totals.calories} kcal · {meal.source === "ai" ? "AI" : meal.source}
                    </p>
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      </section>

      <section className="animate-rise-delay-3 grid gap-4 sm:grid-cols-3">
        <Link href="/trackers" className="glass-panel rounded-[1.6rem] p-5 transition hover:bg-white/80">
          <p className="text-xs uppercase tracking-wider text-[var(--ink-soft)]">Weight</p>
          <p className="brand-font mt-2 text-3xl">
            {latestWeight ? `${latestWeight.kg} kg` : "—"}
          </p>
        </Link>
        <Link href="/trackers" className="glass-panel rounded-[1.6rem] p-5 transition hover:bg-white/80">
          <p className="text-xs uppercase tracking-wider text-[var(--ink-soft)]">Last sleep</p>
          <p className="brand-font mt-2 text-3xl">
            {latestSleep ? `${latestSleep.hours} h` : "—"}
          </p>
        </Link>
        <Link href="/apple-health" className="glass-panel rounded-[1.6rem] p-5 transition hover:bg-white/80">
          <p className="text-xs uppercase tracking-wider text-[var(--ink-soft)]">Apple Health</p>
          <p className="brand-font mt-2 text-3xl">
            {state.appleHealth.importedRecords || "Sync"}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-soft)]">Import export.xml or download your data</p>
        </Link>
      </section>
    </div>
  );
}
