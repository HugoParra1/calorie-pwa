/** Core domain types for the calorie tracking PWA */

export type Sex = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type GoalType = 'lose' | 'maintain' | 'gain';
export type GoalPace = 'gentle' | 'normal' | 'fast';
export type MealType = 'breakfast' | 'lunch' | 'snack_morning' | 'dinner' | 'snack_evening';

export interface UserProfile {
  sex: Sex;
  birthDate: string; // ISO date string YYYY-MM-DD
  height: number; // cm
  currentWeight: number; // kg
  targetWeight: number; // kg
  activityLevel: ActivityLevel;
  goalType: GoalType;
  goalPace: GoalPace;
  createdAt: string; // ISO datetime
  updatedAt: string; // ISO datetime
}

export interface MacroTargets {
  protein: number; // grams
  carbs: number; // grams
  fat: number; // grams
}

export interface CalorieTargets {
  bmr: number; // kcal/day
  tdee: number; // kcal/day
  targetCalories: number; // kcal/day
  macros: MacroTargets;
  warnings: string[];
}

export interface FoodItem {
  id: string;
  name: string;
  grams: number;
  calories: number;
  protein: number; // g
  carbs: number; // g
  fat: number; // g
  confidence?: number; // 0-1
}

export interface MealEntry {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  type: MealType;
  foods: FoodItem[];
  photoThumbnail?: string; // base64 or blob URL
  notes?: string;
  createdAt: string; // ISO datetime
  updatedAt: string; // ISO datetime
}

export interface WeightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weight: number; // kg
  notes?: string;
  createdAt: string; // ISO datetime
}

export interface WaterEntry {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number; // ml
  createdAt: string; // ISO datetime
}

export interface DailySummary {
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  meals: MealEntry[];
  weight?: number;
  water?: number;
}

export interface AIFoodAnalysis {
  foods: Array<{
    name: string;
    grams: number;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }>;
  confidence: number; // 0-1
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  notificationsEnabled: boolean;
  language: 'es';
  units: 'metric';
}

export interface ExportData {
  version: number;
  profile: UserProfile | null;
  meals: MealEntry[];
  weights: WeightEntry[];
  water: WaterEntry[];
  settings: AppSettings;
  exportedAt: string;
}

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export const GOAL_PACE_ADJUSTMENTS: Record<GoalType, Record<GoalPace, number>> = {
  lose: { gentle: -250, normal: -500, fast: -750 },
  maintain: { gentle: 0, normal: 0, fast: 0 },
  gain: { gentle: 200, normal: 300, fast: 500 },
};

export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: 'Desayuno',
  lunch: 'Comida',
  snack_morning: 'Media mañana',
  dinner: 'Cena',
  snack_evening: 'Merienda',
};

export const MEAL_TYPE_ORDER: MealType[] = [
  'breakfast',
  'snack_morning',
  'lunch',
  'snack_evening',
  'dinner',
];

export const BMI_CATEGORIES = [
  { max: 18.5, label: 'Bajo peso', color: 'text-blue-600' },
  { max: 25, label: 'Normal', color: 'text-green-600' },
  { max: 30, label: 'Sobrepeso', color: 'text-yellow-600' },
  { max: 35, label: 'Obesidad I', color: 'text-orange-600' },
  { max: 40, label: 'Obesidad II', color: 'text-red-600' },
  { max: Infinity, label: 'Obesidad III', color: 'text-red-800' },
] as const;