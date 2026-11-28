/** App context for global state management */

import { createContext, useContext, useReducer, useEffect } from 'react';
import type { ReactNode, Dispatch } from 'react';
import type {
  UserProfile,
  MealEntry,
  WeightEntry,
  CalorieTargets,
  DailySummary,
  AppSettings,
} from '../types';
import {
  getProfile,
  saveProfile as dbSaveProfile,
  deleteProfile as dbDeleteProfile,
  getMealsByDate,
  saveMeal as dbSaveMeal,
  updateMeal as dbUpdateMeal,
  deleteMeal as dbDeleteMeal,
  getWeights,
  saveWeight as dbSaveWeight,
  deleteWeight as dbDeleteWeight,
  saveWaterEntry as dbSaveWaterEntry,
  getSettings,
  saveSettings as dbSaveSettings,
  getDailySummary,
  clearAllData,
  exportAllData,
  importAllData,
} from '../db';
import { calculateCalorieTargets } from '../lib/calculations';

interface AppState {
  profile: UserProfile | null;
  targets: CalorieTargets | null;
  todaySummary: DailySummary | null;
  weights: WeightEntry[];
  settings: AppSettings;
  isLoading: boolean;
  error: string | null;
}

type AppAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_PROFILE'; payload: UserProfile | null }
  | { type: 'SET_TARGETS'; payload: CalorieTargets | null }
  | { type: 'SET_TODAY_SUMMARY'; payload: DailySummary | null }
  | { type: 'SET_WEIGHTS'; payload: WeightEntry[] }
  | { type: 'SET_SETTINGS'; payload: AppSettings }
  | { type: 'ADD_MEAL'; payload: MealEntry }
  | { type: 'UPDATE_MEAL'; payload: MealEntry }
  | { type: 'REMOVE_MEAL'; payload: string }
  | { type: 'ADD_WEIGHT'; payload: WeightEntry }
  | { type: 'REMOVE_WEIGHT'; payload: string }
  | { type: 'RESET_ALL' };

function reducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'SET_PROFILE':
      return { ...state, profile: action.payload };
    case 'SET_TARGETS':
      return { ...state, targets: action.payload };
    case 'SET_TODAY_SUMMARY':
      return { ...state, todaySummary: action.payload };
    case 'SET_WEIGHTS':
      return { ...state, weights: action.payload };
    case 'SET_SETTINGS':
      return { ...state, settings: action.payload };
    case 'ADD_MEAL':
      if (!state.todaySummary || state.todaySummary.date !== action.payload.date) {
        return state;
      }
      return {
        ...state,
        todaySummary: {
          ...state.todaySummary,
          meals: [...state.todaySummary.meals, action.payload].sort((a, b) => a.time.localeCompare(b.time)),
          calories: state.todaySummary.calories + action.payload.foods.reduce((s, f) => s + f.calories, 0),
          protein: state.todaySummary.protein + action.payload.foods.reduce((s, f) => s + f.protein, 0),
          carbs: state.todaySummary.carbs + action.payload.foods.reduce((s, f) => s + f.carbs, 0),
          fat: state.todaySummary.fat + action.payload.foods.reduce((s, f) => s + f.fat, 0),
        },
      };
    case 'UPDATE_MEAL':
      if (!state.todaySummary || state.todaySummary.date !== action.payload.date) {
        return state;
      }
      return {
        ...state,
        todaySummary: {
          ...state.todaySummary,
          meals: state.todaySummary.meals.map(m => (m.id === action.payload.id ? action.payload : m)),
        },
      };
    case 'REMOVE_MEAL':
      if (!state.todaySummary) return state;
      const removed = state.todaySummary.meals.find(m => m.id === action.payload);
      if (!removed) return state;
      return {
        ...state,
        todaySummary: {
          ...state.todaySummary,
          date: state.todaySummary.date,
          meals: state.todaySummary.meals.filter(m => m.id !== action.payload),
          calories: state.todaySummary.calories - removed.foods.reduce((s, f) => s + f.calories, 0),
          protein: state.todaySummary.protein - removed.foods.reduce((s, f) => s + f.protein, 0),
          carbs: state.todaySummary.carbs - removed.foods.reduce((s, f) => s + f.carbs, 0),
          fat: state.todaySummary.fat - removed.foods.reduce((s, f) => s + f.fat, 0),
        },
      };
    case 'ADD_WEIGHT':
      return {
        ...state,
        weights: [...state.weights, action.payload].sort((a, b) => a.date.localeCompare(b.date)),
      };
    case 'REMOVE_WEIGHT':
      return {
        ...state,
        weights: state.weights.filter(w => w.id !== action.payload),
      };
    case 'RESET_ALL':
      return initialState;
    default:
      return state;
  }
}

const initialState: AppState = {
  profile: null,
  targets: null,
  todaySummary: null,
  weights: [],
  settings: {
    theme: 'system',
    notificationsEnabled: false,
    language: 'es',
    units: 'metric',
  },
  isLoading: true,
  error: null,
};

interface AppContextValue extends AppState {
  dispatch: Dispatch<AppAction>;
  loadData: (date?: string) => Promise<void>;
  saveProfile: (profile: UserProfile) => Promise<void>;
  deleteProfile: () => Promise<void>;
  addMeal: (meal: Omit<MealEntry, 'id' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateMeal: (id: string, updates: Partial<MealEntry>) => Promise<void>;
  removeMeal: (id: string, date: string) => Promise<void>;
  addWeight: (weight: Omit<WeightEntry, 'id' | 'createdAt'>) => Promise<string>;
  removeWeight: (id: string) => Promise<void>;
  saveSettings: (settings: Partial<AppSettings>) => Promise<void>;
  addWater: (amount: number, date?: string) => Promise<void>;
  exportData: () => Promise<string>;
  importData: (json: string) => Promise<void>;
  clearData: () => Promise<void>;
  recalcTargets: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const loadData = async (date?: string) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_ERROR', payload: null });
    try {
      const targetDate = date || new Date().toISOString().split('T')[0];
      const [profile, settings, weights, todaySummary] = await Promise.all([
        getProfile(),
        getSettings(),
        getWeights(),
        getDailySummary(targetDate),
      ]);
      dispatch({ type: 'SET_PROFILE', payload: profile });
      dispatch({ type: 'SET_SETTINGS', payload: settings });
      dispatch({ type: 'SET_WEIGHTS', payload: weights });
      dispatch({ type: 'SET_TODAY_SUMMARY', payload: todaySummary });

      if (profile) {
        const targets = calculateCalorieTargets(profile);
        dispatch({ type: 'SET_TARGETS', payload: targets });
      }
    } catch (e) {
      dispatch({ type: 'SET_ERROR', payload: e instanceof Error ? e.message : 'Error al cargar datos' });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const saveProfile = async (profile: UserProfile) => {
    await dbSaveProfile(profile);
    const targets = calculateCalorieTargets(profile);
    dispatch({ type: 'SET_PROFILE', payload: profile });
    dispatch({ type: 'SET_TARGETS', payload: targets });
  };

  const deleteProfile = async () => {
    await dbDeleteProfile();
    dispatch({ type: 'SET_PROFILE', payload: null });
    dispatch({ type: 'SET_TARGETS', payload: null });
  };

  const addMeal = async (meal: Omit<MealEntry, 'id' | 'createdAt' | 'updatedAt'> & { createdAt?: string }) => {
    const id = await dbSaveMeal(meal);
    const newMeal = { ...meal, id, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    dispatch({ type: 'ADD_MEAL', payload: newMeal });
    return id;
  };

  const updateMeal = async (id: string, updates: Partial<MealEntry>) => {
    await dbUpdateMeal(id, updates);
    const today = new Date().toISOString().split('T')[0];
    const meals = await getMealsByDate(today);
    const meal = meals.find(m => m.id === id);
    if (meal) dispatch({ type: 'UPDATE_MEAL', payload: meal });
  };

  const removeMeal = async (id: string, _date: string) => {
    await dbDeleteMeal(id);
    dispatch({ type: 'REMOVE_MEAL', payload: id });
  };

  const addWeight = async (weight: Omit<WeightEntry, 'id' | 'createdAt'> & { createdAt?: string }) => {
    const id = await dbSaveWeight(weight);
    const newWeight = { ...weight, id, createdAt: new Date().toISOString() };
    dispatch({ type: 'ADD_WEIGHT', payload: newWeight });

    // Recalculate targets if weight changed significantly
    if (state.profile) {
      const latestWeight = newWeight.weight;
      const weightDiff = Math.abs(latestWeight - state.profile.currentWeight);
      if (weightDiff >= 1) {
        const updatedProfile = { ...state.profile, currentWeight: latestWeight, updatedAt: new Date().toISOString() };
        await saveProfile(updatedProfile);
      }
    }
    return id;
  };

  const removeWeight = async (id: string) => {
    await dbDeleteWeight(id);
    dispatch({ type: 'REMOVE_WEIGHT', payload: id });
  };

  const saveSettings = async (settings: Partial<AppSettings>) => {
    await dbSaveSettings(settings);
    const newSettings = { ...state.settings, ...settings };
    dispatch({ type: 'SET_SETTINGS', payload: newSettings });
  };

  const addWater = async (amount: number, date?: string) => {
    const targetDate = date || new Date().toISOString().split('T')[0];
    await dbSaveWaterEntry({ date: targetDate, amount, createdAt: new Date().toISOString() });
    const today = new Date().toISOString().split('T')[0];
    if (targetDate === today && state.todaySummary) {
      dispatch({
        type: 'SET_TODAY_SUMMARY',
        payload: { ...state.todaySummary, water: (state.todaySummary.water || 0) + amount },
      });
    }
  };

  const exportData = async () => {
    const data = await exportAllData();
    return JSON.stringify(data, null, 2);
  };

  const importData = async (json: string) => {
    const data = JSON.parse(json);
    await importAllData(data);
    await loadData();
  };

  const clearData = async () => {
    await clearAllData();
    dispatch({ type: 'RESET_ALL' });
  };

  const recalcTargets = () => {
    if (state.profile) {
      const targets = calculateCalorieTargets(state.profile);
      dispatch({ type: 'SET_TARGETS', payload: targets });
    }
  };

  // Initialize on mount
  useEffect(() => {
    loadData();
  }, []);

  // Apply theme
  useEffect(() => {
    const { theme } = state.settings;
    const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', isDark);
  }, [state.settings.theme]);

  const value: AppContextValue = {
    ...state,
    dispatch,
    loadData,
    saveProfile,
    deleteProfile,
    addMeal,
    updateMeal,
    removeMeal,
    addWeight,
    removeWeight,
    saveSettings,
    addWater,
    exportData,
    importData,
    clearData,
    recalcTargets,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}