/** IndexedDB database layer using Dexie */

import Dexie, { type Table } from 'dexie';
import type {
  UserProfile,
  MealEntry,
  WeightEntry,
  WaterEntry,
  AppSettings,
  ExportData,
} from '../types';

class CalorieDB extends Dexie {
  profile!: Table<UserProfile>;
  meals!: Table<MealEntry>;
  weights!: Table<WeightEntry>;
  water!: Table<WaterEntry>;
  settings!: Table<AppSettings>;

  constructor() {
    super('CalorieTrackerDB');
    this.version(1).stores({
      profile: 'id',
      meals: 'id, date, type, createdAt',
      weights: 'id, date, createdAt',
      water: 'id, date, createdAt',
      settings: 'id',
    });
  }
}

export const db = new CalorieDB();

// Profile operations
export async function getProfile(): Promise<UserProfile | null> {
  const profile = await db.profile.get('user-profile');
  return profile || null;
}

export async function saveProfile(profile: UserProfile): Promise<void> {
  const existing = await getProfile();
  const now = new Date().toISOString();
  const data = existing
    ? { ...profile, updatedAt: now }
    : { ...profile, id: 'user-profile', createdAt: now, updatedAt: now };
  await db.profile.put(data);
}

export async function deleteProfile(): Promise<void> {
  await db.profile.delete('user-profile');
}

// Meal operations
export async function getMealsByDate(date: string): Promise<MealEntry[]> {
  return db.meals.where('date').equals(date).sortBy('time');
}

export async function getMealsByDateRange(startDate: string, endDate: string): Promise<MealEntry[]> {
  return db.meals.where('date').between(startDate, endDate, true, true).toArray();
}

export async function getAllMeals(): Promise<MealEntry[]> {
  return db.meals.orderBy('createdAt').reverse().toArray();
}

export async function saveMeal(meal: Omit<MealEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string; createdAt?: string }): Promise<string> {
  const now = new Date().toISOString();
  const id = meal.id || crypto.randomUUID();
  const data: MealEntry = {
    ...meal,
    id,
    createdAt: meal.createdAt || now,
    updatedAt: now,
  };
  await db.meals.put(data);
  return id;
}

export async function updateMeal(id: string, updates: Partial<MealEntry>): Promise<void> {
  await db.meals.update(id, { ...updates, updatedAt: new Date().toISOString() });
}

export async function deleteMeal(id: string): Promise<void> {
  await db.meals.delete(id);
}

export async function deleteMealsByDate(date: string): Promise<void> {
  const meals = await getMealsByDate(date);
  await db.meals.bulkDelete(meals.map(m => m.id));
}

// Weight operations
export async function getWeights(): Promise<WeightEntry[]> {
  return db.weights.orderBy('date').toArray();
}

export async function getWeightsByDateRange(startDate: string, endDate: string): Promise<WeightEntry[]> {
  return db.weights.where('date').between(startDate, endDate, true, true).toArray();
}

export async function saveWeight(weight: Omit<WeightEntry, 'id' | 'createdAt'> & { id?: string; createdAt?: string }): Promise<string> {
  const id = weight.id || crypto.randomUUID();
  const data: WeightEntry = {
    ...weight,
    id,
    createdAt: weight.createdAt || new Date().toISOString(),
  };
  await db.weights.put(data);
  return id;
}

export async function deleteWeight(id: string): Promise<void> {
  await db.weights.delete(id);
}

export async function getLatestWeight(): Promise<WeightEntry | null> {
  const weights = await db.weights.orderBy('date').reverse().limit(1).toArray();
  return weights[0] || null;
}

// Water operations
export async function getWaterByDate(date: string): Promise<number> {
  const entries = await db.water.where('date').equals(date).toArray();
  return entries.reduce((sum, e) => sum + e.amount, 0);
}

export async function saveWaterEntry(entry: Omit<WaterEntry, 'id' | 'createdAt'> & { id?: string; createdAt?: string }): Promise<string> {
  const id = entry.id || crypto.randomUUID();
  const data: WaterEntry = {
    ...entry,
    id,
    createdAt: entry.createdAt || new Date().toISOString(),
  };
  await db.water.put(data);
  return id;
}

export async function deleteWaterEntry(id: string): Promise<void> {
  await db.water.delete(id);
}

// Settings operations
export async function getSettings(): Promise<AppSettings> {
  const settings = await db.settings.get('app-settings');
  return settings || {
    theme: 'system',
    notificationsEnabled: false,
    language: 'es',
    units: 'metric',
  };
}

export async function saveSettings(settings: Partial<AppSettings>): Promise<void> {
  const existing = await getSettings();
  await db.settings.put({ ...existing, ...settings, id: 'app-settings' } as AppSettings);
}

// Export/Import
export async function exportAllData(): Promise<ExportData> {
  const [profile, meals, weights, water, settings] = await Promise.all([
    getProfile(),
    getAllMeals(),
    getWeights(),
    db.water.toArray(),
    getSettings(),
  ]);

  return {
    version: 1,
    profile,
    meals,
    weights,
    water,
    settings,
    exportedAt: new Date().toISOString(),
  };
}

export async function importAllData(data: ExportData): Promise<void> {
  await db.transaction('rw', db.profile, db.meals, db.weights, db.water, db.settings, async () => {
    if (data.profile) await saveProfile(data.profile);
    if (data.meals.length) await db.meals.bulkPut(data.meals);
    if (data.weights.length) await db.weights.bulkPut(data.weights);
    if (data.water.length) await db.water.bulkPut(data.water);
    if (data.settings) await saveSettings(data.settings);
  });
}

export async function clearAllData(): Promise<void> {
  await db.transaction('rw', db.profile, db.meals, db.weights, db.water, db.settings, async () => {
    await Promise.all([
      db.profile.clear(),
      db.meals.clear(),
      db.weights.clear(),
      db.water.clear(),
      db.settings.clear(),
    ]);
  });
}

// Daily summary helper
export async function getDailySummary(date: string): Promise<{
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  meals: MealEntry[];
  weight?: number;
  water?: number;
}> {
  const [meals, weightEntries, water] = await Promise.all([
    getMealsByDate(date),
    db.weights.where('date').equals(date).limit(1).toArray(),
    getWaterByDate(date),
  ]);

  const totals = meals.flatMap(m => m.foods).reduce(
    (acc, f) => ({
      calories: acc.calories + f.calories,
      protein: acc.protein + f.protein,
      carbs: acc.carbs + f.carbs,
      fat: acc.fat + f.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  return {
    date,
    ...totals,
    meals,
    weight: weightEntries[0]?.weight,
    water,
  };
}