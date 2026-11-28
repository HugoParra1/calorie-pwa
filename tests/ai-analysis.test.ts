/** Unit tests for AI analysis parsing and validation */

import { describe, it, expect } from 'vitest';
import {
  parseAIAnalysis,
  analysisToFoodItems,
  AIAnalysisSchema,
} from '../src/lib/ai-analysis';
import type { ValidatedAIAnalysis } from '../src/lib/ai-analysis';

describe('AIAnalysisSchema', () => {
  it('validates correct analysis', () => {
    const valid = {
      foods: [
        { name: 'Pollo a la plancha', grams: 150, calories: 250, protein: 40, carbs: 0, fat: 10 },
        { name: 'Arroz blanco', grams: 100, calories: 130, protein: 2.5, carbs: 28, fat: 0.3 },
      ],
      confidence: 0.85,
    };
    const result = AIAnalysisSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it('rejects empty foods array', () => {
    const invalid = { foods: [], confidence: 0.8 };
    const result = AIAnalysisSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('rejects negative grams', () => {
    const invalid = { foods: [{ name: 'Test', grams: -10, calories: 100, protein: 10, carbs: 10, fat: 5 }], confidence: 0.8 };
    const result = AIAnalysisSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('rejects confidence > 1', () => {
    const invalid = { foods: [{ name: 'Test', grams: 100, calories: 100, protein: 10, carbs: 10, fat: 5 }], confidence: 1.5 };
    const result = AIAnalysisSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('rejects missing required fields', () => {
    const invalid = { foods: [{ name: 'Test', grams: 100 }], confidence: 0.8 };
    const result = AIAnalysisSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('rejects too many foods', () => {
    const foods = Array(21).fill({ name: 'Test', grams: 100, calories: 100, protein: 10, carbs: 10, fat: 5 });
    const invalid = { foods, confidence: 0.8 };
    const result = AIAnalysisSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });
});

describe('parseAIAnalysis', () => {
  it('parses clean JSON', () => {
    const json = `{
      "foods": [{"name": "Manzana", "grams": 180, "calories": 95, "protein": 0.5, "carbs": 25, "fat": 0.3}],
      "confidence": 0.9
    }`;
    const result = parseAIAnalysis(json);
    expect(result.foods).toHaveLength(1);
    expect(result.foods[0].name).toBe('Manzana');
    expect(result.confidence).toBe(0.9);
  });

  it('parses JSON from markdown code block', () => {
    const markdown = `\`\`\`json
{
  "foods": [{"name": "Plátano", "grams": 120, "calories": 105, "protein": 1.3, "carbs": 27, "fat": 0.4}],
  "confidence": 0.8
}
\`\`\``;
    const result = parseAIAnalysis(markdown);
    expect(result.foods[0].name).toBe('Plátano');
  });

  it('parses JSON embedded in text', () => {
    const text = `Aquí está el análisis:
{
  "foods": [{"name": "Pan", "grams": 50, "calories": 130, "protein": 4, "carbs": 25, "fat": 1}],
  "confidence": 0.75
}
Espero que sirva.`;
    const result = parseAIAnalysis(text);
    expect(result.foods[0].name).toBe('Pan');
  });

  it('throws on invalid JSON', () => {
    expect(() => parseAIAnalysis('no es json')).toThrow('no es JSON válido');
  });

  it('throws on schema validation failure', () => {
    const json = `{"foods": [{"name": "", "grams": 100, "calories": 100, "protein": 10, "carbs": 10, "fat": 5}], "confidence": 0.8}`;
    expect(() => parseAIAnalysis(json)).toThrow('JSON inválido');
  });

  it('throws on missing foods array', () => {
    const json = `{"confidence": 0.8}`;
    expect(() => parseAIAnalysis(json)).toThrow('JSON inválido');
  });
});

describe('analysisToFoodItems', () => {
  it('converts analysis to food items with IDs', () => {
    const analysis: ValidatedAIAnalysis = {
      foods: [
        { name: 'Huevo', grams: 60, calories: 90, protein: 7.5, carbs: 0.6, fat: 6 },
        { name: 'Tostada', grams: 40, calories: 100, protein: 3, carbs: 18, fat: 2 },
      ],
      confidence: 0.88,
    };
    const items = analysisToFoodItems(analysis);
    expect(items).toHaveLength(2);
    expect(items[0].id).toBeDefined();
    expect(items[0].confidence).toBe(0.88);
    expect(items[1].confidence).toBe(0.88);
  });

  it('generates unique IDs', () => {
    const analysis: ValidatedAIAnalysis = {
      foods: [
        { name: 'A', grams: 100, calories: 100, protein: 10, carbs: 10, fat: 5 },
        { name: 'B', grams: 100, calories: 100, protein: 10, carbs: 10, fat: 5 },
      ],
      confidence: 0.8,
    };
    const items = analysisToFoodItems(analysis);
    expect(items[0].id).not.toBe(items[1].id);
  });
});