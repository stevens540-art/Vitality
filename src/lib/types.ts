export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export interface MacroEstimate {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG?: number;
}

export interface FoodItem {
  id: string;
  name: string;
  portionLabel: string;
  confidence: number;
  macros: MacroEstimate;
}

export interface FoodEntry {
  id: string;
  createdAt: string;
  mealType: MealType;
  photoDataUrl?: string;
  items: FoodItem[];
  notes?: string;
  source: "ai" | "manual" | "sample";
  totals: MacroEstimate;
}

export interface WaterEntry {
  id: string;
  createdAt: string;
  ml: number;
}

export interface WeightEntry {
  id: string;
  createdAt: string;
  kg: number;
}

export interface ActivityEntry {
  id: string;
  createdAt: string;
  steps: number;
  activeMinutes: number;
  caloriesBurned: number;
}

export interface SleepEntry {
  id: string;
  date: string; // YYYY-MM-DD wake day
  hours: number;
  quality: 1 | 2 | 3 | 4 | 5;
}

export interface VitalsEntry {
  id: string;
  createdAt: string;
  restingHeartRate?: number;
  systolic?: number;
  diastolic?: number;
}

export interface DailyGoals {
  calories: number;
  proteinG: number;
  waterMl: number;
  steps: number;
  sleepHours: number;
}

export interface HealthState {
  food: FoodEntry[];
  water: WaterEntry[];
  weight: WeightEntry[];
  activity: ActivityEntry[];
  sleep: SleepEntry[];
  vitals: VitalsEntry[];
  goals: DailyGoals;
  appleHealth: {
    lastExportAt?: string;
    lastImportAt?: string;
    importedRecords: number;
  };
}

export const DEFAULT_GOALS: DailyGoals = {
  calories: 2200,
  proteinG: 140,
  waterMl: 2500,
  steps: 10000,
  sleepHours: 8,
};

export const EMPTY_STATE: HealthState = {
  food: [],
  water: [],
  weight: [],
  activity: [],
  sleep: [],
  vitals: [],
  goals: DEFAULT_GOALS,
  appleHealth: { importedRecords: 0 },
};
