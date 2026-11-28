/** Core calculation functions for nutrition and weight tracking */

import type {
  UserProfile,
  CalorieTargets,
  MacroTargets,
  ActivityLevel,
  GoalType,
  Sex,
} from '../types';

import {
  ACTIVITY_FACTORS,
  GOAL_PACE_ADJUSTMENTS,
} from '../types';

/**
 * Calculate Basal Metabolic Rate using Mifflin-St Jeor equation
 * @param sex - 'male' or 'female'
 * @param weight - weight in kg
 * @param height - height in cm
 * @param age - age in years
 * @returns BMR in kcal/day
 */
export function calculateBMR(sex: Sex, weight: number, height: number, age: number): number {
  if (sex === 'male') {
    return 10 * weight + 6.25 * height - 5 * age + 5;
  }
  return 10 * weight + 6.25 * height - 5 * age - 161;
}

/**
 * Calculate Total Daily Energy Expenditure
 * @param bmr - Basal Metabolic Rate in kcal/day
 * @param activityLevel - Activity level factor
 * @returns TDEE in kcal/day
 */
export function calculateTDEE(bmr: number, activityLevel: ActivityLevel): number {
  return Math.round(bmr * ACTIVITY_FACTORS[activityLevel]);
}

/**
 * Calculate age from birth date
 * @param birthDate - ISO date string YYYY-MM-DD
 * @returns age in years
 */
export function calculateAge(birthDate: string): number {
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

/**
 * Calculate default macro distribution based on goal type
 * @param targetCalories - Target daily calories
 * @param goalType - Type of goal
 * @returns Macro targets in grams
 */
export function calculateDefaultMacros(targetCalories: number, goalType: GoalType): MacroTargets {
  let proteinPct: number, carbsPct: number, fatPct: number;

  switch (goalType) {
    case 'lose':
      proteinPct = 0.35; // Higher protein for muscle preservation
      fatPct = 0.25;
      carbsPct = 0.40;
      break;
    case 'gain':
      proteinPct = 0.25;
      fatPct = 0.25;
      carbsPct = 0.50; // Higher carbs for muscle building
      break;
    case 'maintain':
    default:
      proteinPct = 0.30;
      fatPct = 0.30;
      carbsPct = 0.40;
      break;
  }

  return {
    protein: Math.round((targetCalories * proteinPct) / 4), // 4 kcal/g
    carbs: Math.round((targetCalories * carbsPct) / 4), // 4 kcal/g
    fat: Math.round((targetCalories * fatPct) / 9), // 9 kcal/g
  };
}

/**
 * Calculate safe minimum calories based on sex
 * @param sex - 'male' or 'female'
 * @returns Minimum safe calories per day
 */
export function getSafeMinimumCalories(sex: Sex): number {
  return sex === 'male' ? 1500 : 1200;
}

/**
 * Calculate maximum safe weekly weight loss (1% of body weight)
 * @param weight - Current weight in kg
 * @returns Maximum kg per week
 */
export function getMaxWeeklyLoss(weight: number): number {
  return weight * 0.01;
}

/**
 * Calculate calorie targets with safety checks
 * @param profile - User profile
 * @returns Calorie targets with macros and warnings
 */
export function calculateCalorieTargets(profile: UserProfile): CalorieTargets {
  const age = calculateAge(profile.birthDate);
  const bmr = Math.round(calculateBMR(profile.sex, profile.currentWeight, profile.height, age));
  const tdee = calculateTDEE(bmr, profile.activityLevel);

  const adjustment = GOAL_PACE_ADJUSTMENTS[profile.goalType][profile.goalPace];
  let targetCalories = Math.round(tdee + adjustment);

  const warnings: string[] = [];
  const safeMin = getSafeMinimumCalories(profile.sex);

  // Safety floor
  if (targetCalories < safeMin) {
    targetCalories = safeMin;
    warnings.push(
      `Objetivo ajustado a ${safeMin} kcal/día (mínimo seguro para ${profile.sex === 'male' ? 'hombres' : 'mujeres'})`
    );
  }

  // Maximum weight loss rate check (1% body weight per week)
  if (profile.goalType === 'lose') {
    const maxWeeklyLossKg = getMaxWeeklyLoss(profile.currentWeight);
    const deficitPerKg = 7700; // kcal per kg of fat
    const maxDailyDeficit = (maxWeeklyLossKg * deficitPerKg) / 7;
    const maxSafeTarget = tdee - maxDailyDeficit;

    if (targetCalories < maxSafeTarget) {
      targetCalories = Math.round(maxSafeTarget);
      warnings.push(
        `Objetivo ajustado para limitar la pérdida a ≤1% del peso corporal por semana (máx. ${maxWeeklyLossKg.toFixed(2)} kg/semana)`
      );
    }
  }

  // Check if target weight is reachable safely
  const weightDiff = Math.abs(profile.targetWeight - profile.currentWeight);
  if (weightDiff > 0) {
    const weeksNeeded = weightDiff / getMaxWeeklyLoss(profile.currentWeight);
    if (weeksNeeded > 52) {
      warnings.push(
        `El objetivo de peso puede tardar más de un año a ritmo seguro. Considera un objetivo intermedio.`
      );
    }
  }

  const macros = calculateDefaultMacros(targetCalories, profile.goalType);

  return {
    bmr,
    tdee,
    targetCalories,
    macros,
    warnings,
  };
}

/**
 * Calculate BMI
 * @param weight - Weight in kg
 * @param height - Height in cm
 * @returns BMI value
 */
export function calculateBMI(weight: number, height: number): number {
  const heightM = height / 100;
  return Number((weight / (heightM * heightM)).toFixed(1));
}

/**
 * Get BMI category
 * @param bmi - BMI value
 * @returns Category label
 */
export function getBMICategory(bmi: number): { label: string; color: string } {
  const categories = [
    { max: 18.5, label: 'Bajo peso', color: 'text-blue-600' },
    { max: 25, label: 'Normal', color: 'text-green-600' },
    { max: 30, label: 'Sobrepeso', color: 'text-yellow-600' },
    { max: 35, label: 'Obesidad I', color: 'text-orange-600' },
    { max: 40, label: 'Obesidad II', color: 'text-red-600' },
    { max: Infinity, label: 'Obesidad III', color: 'text-red-800' },
  ];
  return categories.find(c => bmi < c.max) || categories[categories.length - 1];
}

/**
 * Calculate 7-day moving average
 * @param values - Array of numbers
 * @returns Array of moving averages (same length, first 6 are partial)
 */
export function movingAverage7(values: number[]): number[] {
  return values.map((_, i, arr) => {
    const start = Math.max(0, i - 6);
    const slice = arr.slice(start, i + 1);
    return Number((slice.reduce((a, b) => a + b, 0) / slice.length).toFixed(2));
  });
}

/**
 * Estimate date to reach target weight based on recent trend
 * @param currentWeight - Current weight in kg
 * @param targetWeight - Target weight in kg
 * @param weeklyLossRate - Recent weekly weight change (kg/week, negative for loss)
 * @returns Estimated date string or null if not calculable
 */
export function estimateTargetDate(
  currentWeight: number,
  targetWeight: number,
  weeklyLossRate: number
): string | null {
  if (weeklyLossRate === 0) return null;
  const weightDiff = targetWeight - currentWeight;
  // If losing weight, weeklyLossRate should be negative
  // If gaining, weeklyLossRate should be positive
  const directionMatches = (weightDiff < 0 && weeklyLossRate < 0) || (weightDiff > 0 && weeklyLossRate > 0);
  if (!directionMatches) return null;

  const weeksNeeded = Math.abs(weightDiff / weeklyLossRate);
  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + Math.round(weeksNeeded * 7));
  return targetDate.toISOString().split('T')[0];
}

/**
 * Calculate macros for a food item based on grams
 * @param base - Base food item (per 100g or per serving)
 * @param grams - Actual grams
 * @returns Adjusted food item
 */
export function scaleFoodItem(
  base: { calories: number; protein: number; carbs: number; fat: number },
  grams: number
): { calories: number; protein: number; carbs: number; fat: number } {
  const factor = grams / 100; // Assuming base is per 100g
  return {
    calories: Number((base.calories * factor).toFixed(1)),
    protein: Number((base.protein * factor).toFixed(1)),
    carbs: Number((base.carbs * factor).toFixed(1)),
    fat: Number((base.fat * factor).toFixed(1)),
  };
}

/**
 * Sum macros from multiple food items
 * @param foods - Array of food items
 * @returns Total macros
 */
export function sumMacros(foods: Array<{ calories: number; protein: number; carbs: number; fat: number }>): {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
} {
  return foods.reduce(
    (acc, f) => ({
      calories: Number((acc.calories + f.calories).toFixed(1)),
      protein: Number((acc.protein + f.protein).toFixed(1)),
      carbs: Number((acc.carbs + f.carbs).toFixed(1)),
      fat: Number((acc.fat + f.fat).toFixed(1)),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );
}