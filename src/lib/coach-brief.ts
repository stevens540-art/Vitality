import type { FoodEntry, HealthState, MacroEstimate } from "./types";
import { isSameDay, todayKey } from "./dates";

export interface DayDietRollup {
  date: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  meals: Array<{
    mealType: string;
    time: string;
    foods: string[];
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  }>;
}

export interface CoachDietPayload {
  generatedAt: string;
  timezoneHint: string;
  goals: HealthState["goals"];
  today: DayDietRollup;
  last7Days: DayDietRollup[];
  frequentFoods: Array<{ name: string; count: number; avgCalories: number }>;
  coachingHints: {
    calorieTrend: string;
    proteinGap: string;
    foodsToWatch: string[];
    foodsToPrefer: string[];
  };
  rawRecentMeals: FoodEntry[];
}

function dayRollup(food: FoodEntry[], date: string): DayDietRollup {
  const meals = food
    .filter((f) => isSameDay(f.createdAt, date))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((f) => ({
      mealType: f.mealType,
      time: f.createdAt,
      foods: f.items.map((i) => `${i.name} (${i.portionLabel})`),
      calories: f.totals.calories,
      proteinG: f.totals.proteinG,
      carbsG: f.totals.carbsG,
      fatG: f.totals.fatG,
    }));

  const totals = meals.reduce<MacroEstimate>(
    (acc, m) => ({
      calories: acc.calories + m.calories,
      proteinG: acc.proteinG + m.proteinG,
      carbsG: acc.carbsG + m.carbsG,
      fatG: acc.fatG + m.fatG,
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 },
  );

  return { date, ...totals, meals };
}

function lastNDates(n: number): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    out.push(todayKey(d));
  }
  return out;
}

export function buildCoachDietPayload(state: HealthState): CoachDietPayload {
  const dates = lastNDates(7);
  const last7Days = dates.map((d) => dayRollup(state.food, d));
  const today = last7Days[0];

  const counts = new Map<string, { count: number; calories: number }>();
  for (const entry of state.food) {
    for (const item of entry.items) {
      const key = item.name.toLowerCase();
      const cur = counts.get(key) ?? { count: 0, calories: 0 };
      cur.count += 1;
      cur.calories += item.macros.calories;
      counts.set(key, cur);
    }
  }

  const frequentFoods = [...counts.entries()]
    .map(([name, v]) => ({
      name,
      count: v.count,
      avgCalories: Math.round(v.calories / Math.max(v.count, 1)),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  const avgCalories =
    last7Days.reduce((s, d) => s + d.calories, 0) / Math.max(last7Days.filter((d) => d.meals.length).length, 1);
  const avgProtein =
    last7Days.reduce((s, d) => s + d.proteinG, 0) / Math.max(last7Days.filter((d) => d.meals.length).length, 1);

  const calorieTrend =
    avgCalories > state.goals.calories * 1.1
      ? `Averaging ~${Math.round(avgCalories)} kcal/day vs ${state.goals.calories} goal — often over.`
      : avgCalories < state.goals.calories * 0.85
        ? `Averaging ~${Math.round(avgCalories)} kcal/day vs ${state.goals.calories} goal — often under.`
        : `Averaging ~${Math.round(avgCalories)} kcal/day, near the ${state.goals.calories} goal.`;

  const proteinGap =
    avgProtein < state.goals.proteinG * 0.85
      ? `Protein averaging ~${Math.round(avgProtein)}g vs ${state.goals.proteinG}g goal — prioritize lean protein.`
      : `Protein averaging ~${Math.round(avgProtein)}g, close to the ${state.goals.proteinG}g goal.`;

  const foodsToWatch = frequentFoods
    .filter((f) => f.avgCalories >= 350)
    .slice(0, 5)
    .map((f) => `${f.name} (~${f.avgCalories} kcal avg, logged ${f.count}×)`);

  const foodsToPrefer = frequentFoods
    .filter((f) => f.avgCalories > 0 && f.avgCalories < 250)
    .slice(0, 5)
    .map((f) => `${f.name} (~${f.avgCalories} kcal avg)`);

  return {
    generatedAt: new Date().toISOString(),
    timezoneHint: Intl.DateTimeFormat().resolvedOptions().timeZone || "local",
    goals: state.goals,
    today,
    last7Days,
    frequentFoods,
    coachingHints: {
      calorieTrend,
      proteinGap,
      foodsToWatch,
      foodsToPrefer,
    },
    rawRecentMeals: state.food.slice(0, 40),
  };
}

export function coachBriefMarkdown(payload: CoachDietPayload): string {
  const lines: string[] = [
    `# Vitality diet briefing for Coach`,
    ``,
    `Generated: ${payload.generatedAt} (${payload.timezoneHint})`,
    ``,
    `## Goals`,
    `- Calories: ${payload.goals.calories} kcal`,
    `- Protein: ${payload.goals.proteinG} g`,
    `- Water: ${payload.goals.waterMl} ml`,
    `- Steps: ${payload.goals.steps}`,
    `- Sleep: ${payload.goals.sleepHours} h`,
    ``,
    `## Today (${payload.today.date})`,
    `- Totals: ${payload.today.calories} kcal · P ${payload.today.proteinG}g · C ${payload.today.carbsG}g · F ${payload.today.fatG}g`,
  ];

  for (const meal of payload.today.meals) {
    lines.push(
      `- ${meal.mealType}: ${meal.foods.join(", ") || "—"} — ${meal.calories} kcal (P ${meal.proteinG}g)`,
    );
  }

  lines.push(``, `## Last 7 days`);
  for (const day of payload.last7Days) {
    lines.push(
      `- ${day.date}: ${day.calories} kcal · P ${day.proteinG}g · ${day.meals.length} meals`,
    );
  }

  lines.push(``, `## Coaching signals`);
  lines.push(`- ${payload.coachingHints.calorieTrend}`);
  lines.push(`- ${payload.coachingHints.proteinGap}`);
  lines.push(`- Foods to watch: ${payload.coachingHints.foodsToWatch.join("; ") || "none flagged"}`);
  lines.push(`- Lower-cal staples: ${payload.coachingHints.foodsToPrefer.join("; ") || "n/a"}`);

  lines.push(``, `## Frequent foods`);
  for (const f of payload.frequentFoods) {
    lines.push(`- ${f.name}: ${f.count}×, ~${f.avgCalories} kcal avg`);
  }

  lines.push(
    ``,
    `## Instructions for Coach`,
    `Use this briefing to coach what to eat and what to avoid.`,
    `Prefer specific swaps based on logged foods, hit protein first, and keep advice realistic to recent patterns.`,
    `When asking about “today”, use the Today section. Re-read updated briefings when the user syncs again.`,
  );

  return lines.join("\n");
}

export const COACH_SYSTEM_SNIPPET = `You are Coach, connected to Vitality (the user's food & health tracker).

When advising diet:
1. Prefer the latest Vitality diet briefing / MCP diet tools over guesswork.
2. Tell the user what to eat more of and what to avoid or swap, using their actual logged meals.
3. Anchor advice to their calorie and protein goals.
4. Call out repeated high-calorie foods and protein gaps.
5. Keep recommendations specific and doable for the next 1–2 meals, then zoom out to the week.

If Vitality MCP is connected, use get_today_diet, get_week_diet, and get_coaching_hints before advising.
If only a briefing file is attached, treat it as source of truth until a newer one arrives.`;
