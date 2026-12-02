"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { exportAppleHealthXml, importAppleHealthXml } from "./apple-health";
import { isSameDay, loadState, saveState, sumMacros, todayKey, uid } from "./storage";
import type {
  ActivityEntry,
  FoodEntry,
  HealthState,
  MealType,
  SleepEntry,
  VitalsEntry,
  WeightEntry,
} from "./types";

interface HealthContextValue {
  ready: boolean;
  state: HealthState;
  todayFood: FoodEntry[];
  todayCalories: number;
  todayProtein: number;
  todayWaterMl: number;
  todaySteps: number;
  latestWeight?: WeightEntry;
  latestSleep?: SleepEntry;
  addFoodEntry: (entry: Omit<FoodEntry, "id">) => void;
  removeFoodEntry: (id: string) => void;
  addWater: (ml: number) => void;
  addWeight: (kg: number) => void;
  upsertActivity: (partial: Omit<ActivityEntry, "id">) => void;
  addSleep: (entry: Omit<SleepEntry, "id">) => void;
  addVitals: (entry: Omit<VitalsEntry, "id">) => void;
  updateGoals: (goals: Partial<HealthState["goals"]>) => void;
  seedDemoDay: () => void;
  exportHealthXml: () => string;
  importHealthXml: (xml: string) => number;
  resetAll: () => void;
}

const HealthContext = createContext<HealthContextValue | null>(null);

export function HealthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<HealthState | null>(null);

  useEffect(() => {
    setState(loadState());
  }, []);

  useEffect(() => {
    if (state) saveState(state);
  }, [state]);

  const mutate = useCallback((fn: (prev: HealthState) => HealthState) => {
    setState((prev) => (prev ? fn(prev) : prev));
  }, []);

  const today = todayKey();
  const todayFood = useMemo(
    () => (state?.food ?? []).filter((f) => isSameDay(f.createdAt, today)),
    [state?.food, today],
  );
  const todayCalories = useMemo(() => sumMacros(todayFood.map((f) => f.totals)).calories, [todayFood]);
  const todayProtein = useMemo(() => sumMacros(todayFood.map((f) => f.totals)).proteinG, [todayFood]);
  const todayWaterMl = useMemo(
    () =>
      (state?.water ?? [])
        .filter((w) => isSameDay(w.createdAt, today))
        .reduce((s, w) => s + w.ml, 0),
    [state?.water, today],
  );
  const todaySteps = useMemo(
    () =>
      (state?.activity ?? [])
        .filter((a) => isSameDay(a.createdAt, today))
        .reduce((s, a) => s + a.steps, 0),
    [state?.activity, today],
  );
  const latestWeight = state?.weight.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const latestSleep = state?.sleep.slice().sort((a, b) => b.date.localeCompare(a.date))[0];

  const value: HealthContextValue = {
    ready: !!state,
    state: state ?? loadState(),
    todayFood,
    todayCalories,
    todayProtein,
    todayWaterMl,
    todaySteps,
    latestWeight,
    latestSleep,
    addFoodEntry: (entry) =>
      mutate((prev) => ({ ...prev, food: [{ ...entry, id: uid("food") }, ...prev.food] })),
    removeFoodEntry: (id) => mutate((prev) => ({ ...prev, food: prev.food.filter((f) => f.id !== id) })),
    addWater: (ml) =>
      mutate((prev) => ({
        ...prev,
        water: [{ id: uid("h2o"), createdAt: new Date().toISOString(), ml }, ...prev.water],
      })),
    addWeight: (kg) =>
      mutate((prev) => ({
        ...prev,
        weight: [{ id: uid("wt"), createdAt: new Date().toISOString(), kg }, ...prev.weight],
      })),
    upsertActivity: (partial) =>
      mutate((prev) => {
        const existingIdx = prev.activity.findIndex((a) => isSameDay(a.createdAt, today));
        if (existingIdx >= 0) {
          const activity = [...prev.activity];
          activity[existingIdx] = { ...activity[existingIdx], ...partial };
          return { ...prev, activity };
        }
        return {
          ...prev,
          activity: [{ id: uid("act"), ...partial }, ...prev.activity],
        };
      }),
    addSleep: (entry) =>
      mutate((prev) => ({
        ...prev,
        sleep: [{ id: uid("slp"), ...entry }, ...prev.sleep.filter((s) => s.date !== entry.date)],
      })),
    addVitals: (entry) =>
      mutate((prev) => ({
        ...prev,
        vitals: [{ id: uid("vit"), ...entry }, ...prev.vitals],
      })),
    updateGoals: (goals) => mutate((prev) => ({ ...prev, goals: { ...prev.goals, ...goals } })),
    seedDemoDay: () =>
      mutate((prev) => {
        const now = new Date().toISOString();
        const meal = (mealType: MealType, name: string, calories: number, proteinG: number, carbsG: number, fatG: number): FoodEntry => ({
          id: uid("food"),
          createdAt: now,
          mealType,
          source: "sample",
          items: [
            {
              id: uid("item"),
              name,
              portionLabel: "1 serving",
              confidence: 0.9,
              macros: { calories, proteinG, carbsG, fatG },
            },
          ],
          totals: { calories, proteinG, carbsG, fatG },
        });
        return {
          ...prev,
          food: [
            meal("breakfast", "Oats with berries", 380, 14, 58, 10),
            meal("lunch", "Chicken grain bowl", 540, 38, 48, 18),
            ...prev.food.filter((f) => !isSameDay(f.createdAt, today)),
          ],
          water: [
            { id: uid("h2o"), createdAt: now, ml: 500 },
            { id: uid("h2o"), createdAt: now, ml: 350 },
            ...prev.water.filter((w) => !isSameDay(w.createdAt, today)),
          ],
          activity: [
            {
              id: uid("act"),
              createdAt: now,
              steps: 6420,
              activeMinutes: 42,
              caloriesBurned: 280,
            },
            ...prev.activity.filter((a) => !isSameDay(a.createdAt, today)),
          ],
          weight: prev.weight.length
            ? prev.weight
            : [{ id: uid("wt"), createdAt: now, kg: 74.2 }],
          sleep: prev.sleep.some((s) => s.date === today)
            ? prev.sleep
            : [{ id: uid("slp"), date: today, hours: 7.4, quality: 4 }, ...prev.sleep],
        };
      }),
    exportHealthXml: () => {
      if (!state) return "";
      const xml = exportAppleHealthXml(state);
      mutate((prev) => ({
        ...prev,
        appleHealth: { ...prev.appleHealth, lastExportAt: new Date().toISOString() },
      }));
      return xml;
    },
    importHealthXml: (xml) => {
      let imported = 0;
      mutate((prev) => {
        const result = importAppleHealthXml(xml, prev);
        imported = result.imported;
        return result.state;
      });
      return imported;
    },
    resetAll: () => {
      localStorage.removeItem("vitality-health-v1");
      const empty = loadState();
      setState({
        food: [],
        water: [],
        weight: [],
        activity: [],
        sleep: [],
        vitals: [],
        goals: empty.goals,
        appleHealth: { importedRecords: 0 },
      });
    },
  };

  return <HealthContext.Provider value={value}>{children}</HealthContext.Provider>;
}

export function useHealth() {
  const ctx = useContext(HealthContext);
  if (!ctx) throw new Error("useHealth must be used within HealthProvider");
  return ctx;
}

export function useOptionalHealth() {
  return useContext(HealthContext);
}
