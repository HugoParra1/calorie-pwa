/** Unit tests for calculation functions */

import { describe, it, expect } from 'vitest';
import {
  calculateBMR,
  calculateTDEE,
  calculateAge,
  calculateDefaultMacros,
  getSafeMinimumCalories,
  getMaxWeeklyLoss,
  calculateCalorieTargets,
  calculateBMI,
  getBMICategory,
  movingAverage7,
  estimateTargetDate,
  scaleFoodItem,
  sumMacros,
} from '../src/lib/calculations';
import type { UserProfile, ActivityLevel } from '../src/types';

describe('calculateBMR', () => {
  it('calculates BMR for male correctly', () => {
    // Male, 80kg, 180cm, 30 years
    // 10*80 + 6.25*180 - 5*30 + 5 = 800 + 1125 - 150 + 5 = 1780
    expect(calculateBMR('male', 80, 180, 30)).toBe(1780);
  });

  it('calculates BMR for female correctly', () => {
    // Female, 65kg, 165cm, 25 years
    // 10*65 + 6.25*165 - 5*25 - 161 = 650 + 1031.25 - 125 - 161 = 1395.25
    expect(calculateBMR('female', 65, 165, 25)).toBeCloseTo(1395.25, 1);
  });

  it('handles edge case: very low weight', () => {
    expect(calculateBMR('female', 40, 150, 20)).toBeGreaterThan(0);
  });

  it('handles edge case: elderly person', () => {
    expect(calculateBMR('male', 70, 170, 80)).toBeGreaterThan(0);
  });
});

describe('calculateTDEE', () => {
  it('applies sedentary factor correctly', () => {
    expect(calculateTDEE(1500, 'sedentary')).toBe(1800); // 1500 * 1.2
  });

  it('applies very_active factor correctly', () => {
    expect(calculateTDEE(1500, 'very_active')).toBe(2850); // 1500 * 1.9
  });

  it('handles all activity levels', () => {
    const levels: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'active', 'very_active'];
    levels.forEach(level => {
      expect(calculateTDEE(2000, level)).toBeGreaterThan(2000);
    });
  });
});

describe('calculateAge', () => {
  const expectedAge = (birthDate: string): number => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  it('calculates age correctly for past birthday this year', () => {
    expect(calculateAge('1990-01-01')).toBe(expectedAge('1990-01-01'));
  });

  it('calculates age correctly for future birthday this year', () => {
    expect(calculateAge('1990-12-31')).toBe(expectedAge('1990-12-31'));
  });

  it('handles leap year birth date', () => {
    expect(calculateAge('2000-02-29')).toBeGreaterThanOrEqual(0);
  });
});

describe('calculateDefaultMacros', () => {
  it('returns correct macros for lose goal (2000 kcal)', () => {
    const macros = calculateDefaultMacros(2000, 'lose');
    // 35% protein = 700 kcal = 175g
    // 25% fat = 500 kcal = 55.5g
    // 40% carbs = 800 kcal = 200g
    expect(macros.protein).toBe(175);
    expect(macros.fat).toBe(56); // rounded
    expect(macros.carbs).toBe(200);
  });

  it('returns correct macros for gain goal (2500 kcal)', () => {
    const macros = calculateDefaultMacros(2500, 'gain');
    // 25% protein = 625 kcal = 156g
    // 25% fat = 625 kcal = 69g
    // 50% carbs = 1250 kcal = 312g
    expect(macros.protein).toBe(156);
    expect(macros.fat).toBe(69);
    expect(macros.carbs).toBe(313);
  });

  it('returns correct macros for maintain goal (2200 kcal)', () => {
    const macros = calculateDefaultMacros(2200, 'maintain');
    // 30% protein = 660 kcal = 165g
    // 30% fat = 660 kcal = 73g
    // 40% carbs = 880 kcal = 220g
    expect(macros.protein).toBe(165);
    expect(macros.fat).toBe(73);
    expect(macros.carbs).toBe(220);
  });
});

describe('getSafeMinimumCalories', () => {
  it('returns 1500 for male', () => {
    expect(getSafeMinimumCalories('male')).toBe(1500);
  });

  it('returns 1200 for female', () => {
    expect(getSafeMinimumCalories('female')).toBe(1200);
  });
});

describe('getMaxWeeklyLoss', () => {
  it('returns 1% of body weight', () => {
    expect(getMaxWeeklyLoss(80)).toBe(0.8);
    expect(getMaxWeeklyLoss(60)).toBe(0.6);
    expect(getMaxWeeklyLoss(100)).toBe(1.0);
  });
});

describe('calculateCalorieTargets', () => {
  const baseProfile: UserProfile = {
    sex: 'male',
    birthDate: '1990-01-01',
    height: 180,
    currentWeight: 80,
    targetWeight: 75,
    activityLevel: 'moderate',
    goalType: 'lose',
    goalPace: 'normal',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
  };

  it('calculates targets for male losing weight normal pace', () => {
    const result = calculateCalorieTargets(baseProfile);
    const age = calculateAge(baseProfile.birthDate);
    const expectedBMR = Math.round(10 * 80 + 6.25 * 180 - 5 * age + 5);
    const expectedTDEE = Math.round(expectedBMR * 1.55);
    expect(result.bmr).toBe(expectedBMR);
    expect(result.tdee).toBe(expectedTDEE);
    expect(result.targetCalories).toBe(expectedTDEE - 500);
    expect(result.macros.protein).toBeGreaterThan(0);
    expect(result.macros.carbs).toBeGreaterThan(0);
    expect(result.macros.fat).toBeGreaterThan(0);
  });

  it('applies safety floor for female with very low target', () => {
    const profile: UserProfile = {
      ...baseProfile,
      sex: 'female',
      currentWeight: 50,
      height: 155,
      birthDate: '2000-01-01',
      activityLevel: 'sedentary',
      goalType: 'lose',
      goalPace: 'fast',
    };
    const result = calculateCalorieTargets(profile);
    expect(result.targetCalories).toBe(1200);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it('applies safety floor for male with very low target', () => {
    const profile: UserProfile = {
      ...baseProfile,
      sex: 'male',
      currentWeight: 55,
      height: 165,
      birthDate: '2000-01-01',
      activityLevel: 'sedentary',
      goalType: 'lose',
      goalPace: 'fast',
    };
    const result = calculateCalorieTargets(profile);
    expect(result.targetCalories).toBe(1500);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it('limits weight loss to 1% body weight per week', () => {
    const profile: UserProfile = {
      ...baseProfile,
      currentWeight: 60,
      height: 250,
      targetWeight: 55,
      birthDate: '2006-01-01',
      activityLevel: 'sedentary',
      goalType: 'lose',
      goalPace: 'fast',
    };
    const result = calculateCalorieTargets(profile);
    expect(result.targetCalories).toBeGreaterThanOrEqual(1500);
    expect(result.warnings.some(w => w.includes('1%'))).toBe(true);
  });

  it('returns no warnings for maintain goal', () => {
    const profile: UserProfile = { ...baseProfile, goalType: 'maintain', goalPace: 'normal' };
    const result = calculateCalorieTargets(profile);
    expect(result.targetCalories).toBe(result.tdee);
    expect(result.warnings.length).toBe(0);
  });

  it('adds warning for very long timeline', () => {
    const profile: UserProfile = {
      ...baseProfile,
      currentWeight: 120,
      targetWeight: 50,
      goalType: 'lose',
      goalPace: 'gentle',
    };
    const result = calculateCalorieTargets(profile);
    expect(result.warnings.some(w => w.includes('año'))).toBe(true);
  });
});

describe('calculateBMI', () => {
  it('calculates BMI correctly', () => {
    // 70kg, 175cm -> 70 / (1.75^2) = 22.86
    expect(calculateBMI(70, 175)).toBe(22.9);
  });

  it('handles edge cases', () => {
    expect(calculateBMI(50, 180)).toBe(15.4);
    expect(calculateBMI(120, 160)).toBe(46.9);
  });
});

describe('getBMICategory', () => {
  it('returns correct categories', () => {
    expect(getBMICategory(17).label).toBe('Bajo peso');
    expect(getBMICategory(22).label).toBe('Normal');
    expect(getBMICategory(27).label).toBe('Sobrepeso');
    expect(getBMICategory(32).label).toBe('Obesidad I');
    expect(getBMICategory(37).label).toBe('Obesidad II');
    expect(getBMICategory(42).label).toBe('Obesidad III');
  });
});

describe('movingAverage7', () => {
  it('calculates moving average correctly', () => {
    const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const result = movingAverage7(values);
    expect(result[0]).toBe(1);
    expect(result[6]).toBe(4); // average of 1-7
    expect(result[9]).toBe(7); // average of 4-10
  });

  it('handles empty array', () => {
    expect(movingAverage7([])).toEqual([]);
  });

  it('handles single element', () => {
    expect(movingAverage7([5])).toEqual([5]);
  });
});

describe('estimateTargetDate', () => {
  it('returns date for weight loss trend', () => {
    const date = estimateTargetDate(80, 70, -0.5); // losing 0.5 kg/week
    expect(date).not.toBeNull();
    const targetDate = new Date(date!);
    const now = new Date();
    const diffWeeks = (targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 7);
    expect(diffWeeks).toBeCloseTo(20, 0); // 10kg / 0.5 = 20 weeks
  });

  it('returns date for weight gain trend', () => {
    const date = estimateTargetDate(70, 80, 0.3); // gaining 0.3 kg/week
    expect(date).not.toBeNull();
  });

  it('returns null for zero trend', () => {
    expect(estimateTargetDate(70, 80, 0)).toBeNull();
  });

  it('returns null for opposite trend direction', () => {
    expect(estimateTargetDate(80, 70, 0.5)).toBeNull(); // wants to lose but gaining
    expect(estimateTargetDate(70, 80, -0.5)).toBeNull(); // wants to gain but losing
  });
});

describe('scaleFoodItem', () => {
  it('scales macros proportionally to grams', () => {
    const base = { calories: 200, protein: 20, carbs: 30, fat: 5 }; // per 100g
    const scaled = scaleFoodItem(base, 50); // 50g
    expect(scaled.calories).toBe(100);
    expect(scaled.protein).toBe(10);
    expect(scaled.carbs).toBe(15);
    expect(scaled.fat).toBe(2.5);
  });

  it('handles 100g (no scaling)', () => {
    const base = { calories: 200, protein: 20, carbs: 30, fat: 5 };
    const scaled = scaleFoodItem(base, 100);
    expect(scaled).toEqual(base);
  });
});

describe('sumMacros', () => {
  it('sums multiple food items correctly', () => {
    const foods = [
      { calories: 100, protein: 10, carbs: 15, fat: 3 },
      { calories: 200, protein: 20, carbs: 25, fat: 8 },
      { calories: 50, protein: 5, carbs: 10, fat: 1 },
    ];
    const result = sumMacros(foods);
    expect(result.calories).toBe(350);
    expect(result.protein).toBe(35);
    expect(result.carbs).toBe(50);
    expect(result.fat).toBe(12);
  });

  it('handles empty array', () => {
    expect(sumMacros([])).toEqual({ calories: 0, protein: 0, carbs: 0, fat: 0 });
  });
});