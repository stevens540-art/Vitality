"use client";

import { EMPTY_STATE, type HealthState } from "./types";

export { uid } from "./id";

const STORAGE_KEY = "vitality-health-v1";

export function loadState(): HealthState {
  if (typeof window === "undefined") return structuredClone(EMPTY_STATE);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(EMPTY_STATE);
    const parsed = JSON.parse(raw) as Partial<HealthState>;
    return {
      ...structuredClone(EMPTY_STATE),
      ...parsed,
      goals: { ...EMPTY_STATE.goals, ...parsed.goals },
      appleHealth: { ...EMPTY_STATE.appleHealth, ...parsed.appleHealth },
    };
  } catch {
    return structuredClone(EMPTY_STATE);
  }
}

export function saveState(state: HealthState) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function todayKey(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

export function isSameDay(iso: string, day = todayKey()) {
  return iso.slice(0, 10) === day;
}

export function sumMacros(items: { calories: number; proteinG: number; carbsG: number; fatG: number; fiberG?: number }[]) {
  return items.reduce(
    (acc, m) => ({
      calories: acc.calories + m.calories,
      proteinG: acc.proteinG + m.proteinG,
      carbsG: acc.carbsG + m.carbsG,
      fatG: acc.fatG + m.fatG,
      fiberG: (acc.fiberG ?? 0) + (m.fiberG ?? 0),
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0 },
  );
}
