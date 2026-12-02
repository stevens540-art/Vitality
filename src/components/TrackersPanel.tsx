"use client";

import { useState } from "react";
import { useHealth } from "@/lib/health-context";
import { todayKey } from "@/lib/storage";

export function TrackersPanel() {
  const {
    ready,
    state,
    todayWaterMl,
    todaySteps,
    addWater,
    addWeight,
    upsertActivity,
    addSleep,
    addVitals,
    updateGoals,
  } = useHealth();

  const [waterMl, setWaterMl] = useState(250);
  const [weightKg, setWeightKg] = useState(74);
  const [steps, setSteps] = useState(3000);
  const [activeMinutes, setActiveMinutes] = useState(30);
  const [burn, setBurn] = useState(150);
  const [sleepHours, setSleepHours] = useState(7.5);
  const [sleepQuality, setSleepQuality] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [hr, setHr] = useState(58);
  const [sys, setSys] = useState(118);
  const [dia, setDia] = useState(76);

  if (!ready) return <div className="py-16 text-center text-[var(--ink-soft)]">Loading trackers…</div>;

  return (
    <div className="space-y-8">
      <section className="max-w-2xl animate-rise">
        <h1 className="brand-font text-5xl text-[var(--leaf-deep)]">Trackers</h1>
        <p className="mt-3 text-[var(--ink-soft)]">
          Water, weight, steps, sleep, and vitals — the signals that pair with your food log.
        </p>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="glass-panel animate-rise-delay-1 rounded-[1.8rem] p-6">
          <h2 className="brand-font text-2xl">Water</h2>
          <p className="mt-1 text-sm text-[var(--ink-soft)]">
            Today: {todayWaterMl} ml / {state.goals.waterMl} ml
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {[250, 350, 500].map((ml) => (
              <button key={ml} type="button" className="btn-secondary" onClick={() => addWater(ml)}>
                +{ml} ml
              </button>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <input
              className="input-field"
              type="number"
              value={waterMl}
              onChange={(e) => setWaterMl(Number(e.target.value))}
            />
            <button type="button" className="btn-primary" onClick={() => addWater(waterMl)}>
              Add
            </button>
          </div>
        </div>

        <div className="glass-panel animate-rise-delay-1 rounded-[1.8rem] p-6">
          <h2 className="brand-font text-2xl">Weight</h2>
          <p className="mt-1 text-sm text-[var(--ink-soft)]">Log in kilograms</p>
          <div className="mt-4 flex gap-2">
            <input
              className="input-field"
              type="number"
              step="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
            />
            <button type="button" className="btn-primary" onClick={() => addWeight(weightKg)}>
              Save
            </button>
          </div>
          <ul className="mt-4 max-h-36 space-y-2 overflow-auto text-sm">
            {state.weight.slice(0, 6).map((w) => (
              <li key={w.id} className="flex justify-between text-[var(--ink-soft)]">
                <span>{new Date(w.createdAt).toLocaleString()}</span>
                <span className="font-medium text-[var(--ink)]">{w.kg} kg</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="glass-panel animate-rise-delay-2 rounded-[1.8rem] p-6">
          <h2 className="brand-font text-2xl">Activity</h2>
          <p className="mt-1 text-sm text-[var(--ink-soft)]">Steps today: {todaySteps.toLocaleString()}</p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <label className="text-xs text-[var(--ink-soft)]">
              Steps
              <input className="input-field mt-1" type="number" value={steps} onChange={(e) => setSteps(Number(e.target.value))} />
            </label>
            <label className="text-xs text-[var(--ink-soft)]">
              Active min
              <input className="input-field mt-1" type="number" value={activeMinutes} onChange={(e) => setActiveMinutes(Number(e.target.value))} />
            </label>
            <label className="text-xs text-[var(--ink-soft)]">
              Burn kcal
              <input className="input-field mt-1" type="number" value={burn} onChange={(e) => setBurn(Number(e.target.value))} />
            </label>
          </div>
          <button
            type="button"
            className="btn-primary mt-4"
            onClick={() =>
              upsertActivity({
                createdAt: new Date().toISOString(),
                steps,
                activeMinutes,
                caloriesBurned: burn,
              })
            }
          >
            Update today
          </button>
        </div>

        <div className="glass-panel animate-rise-delay-2 rounded-[1.8rem] p-6">
          <h2 className="brand-font text-2xl">Sleep</h2>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <label className="text-xs text-[var(--ink-soft)]">
              Hours
              <input
                className="input-field mt-1"
                type="number"
                step="0.1"
                value={sleepHours}
                onChange={(e) => setSleepHours(Number(e.target.value))}
              />
            </label>
            <label className="text-xs text-[var(--ink-soft)]">
              Quality (1–5)
              <input
                className="input-field mt-1"
                type="number"
                min={1}
                max={5}
                value={sleepQuality}
                onChange={(e) => setSleepQuality(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
              />
            </label>
          </div>
          <button
            type="button"
            className="btn-primary mt-4"
            onClick={() =>
              addSleep({
                date: todayKey(),
                hours: sleepHours,
                quality: sleepQuality,
              })
            }
          >
            Save sleep
          </button>
        </div>

        <div className="glass-panel animate-rise-delay-3 rounded-[1.8rem] p-6 lg:col-span-2">
          <h2 className="brand-font text-2xl">Vitals</h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <label className="text-xs text-[var(--ink-soft)]">
              Resting HR
              <input className="input-field mt-1" type="number" value={hr} onChange={(e) => setHr(Number(e.target.value))} />
            </label>
            <label className="text-xs text-[var(--ink-soft)]">
              Systolic
              <input className="input-field mt-1" type="number" value={sys} onChange={(e) => setSys(Number(e.target.value))} />
            </label>
            <label className="text-xs text-[var(--ink-soft)]">
              Diastolic
              <input className="input-field mt-1" type="number" value={dia} onChange={(e) => setDia(Number(e.target.value))} />
            </label>
          </div>
          <button
            type="button"
            className="btn-primary mt-4"
            onClick={() =>
              addVitals({
                createdAt: new Date().toISOString(),
                restingHeartRate: hr,
                systolic: sys,
                diastolic: dia,
              })
            }
          >
            Save vitals
          </button>
        </div>

        <div className="glass-panel rounded-[1.8rem] p-6 lg:col-span-2">
          <h2 className="brand-font text-2xl">Daily goals</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-5">
            {(
              [
                ["calories", state.goals.calories],
                ["proteinG", state.goals.proteinG],
                ["waterMl", state.goals.waterMl],
                ["steps", state.goals.steps],
                ["sleepHours", state.goals.sleepHours],
              ] as const
            ).map(([key, value]) => (
              <label key={key} className="text-xs text-[var(--ink-soft)]">
                {key}
                <input
                  className="input-field mt-1"
                  type="number"
                  value={value}
                  onChange={(e) => updateGoals({ [key]: Number(e.target.value) })}
                />
              </label>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
