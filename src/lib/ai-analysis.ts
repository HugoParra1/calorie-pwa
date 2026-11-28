/** AI food analysis parsing and validation */

import { z } from 'zod';
import type { FoodItem } from '../types';

export const AIFoodItemSchema = z.object({
  name: z.string().min(1).max(100),
  grams: z.number().positive().max(5000),
  calories: z.number().nonnegative().max(10000),
  protein: z.number().nonnegative().max(1000),
  carbs: z.number().nonnegative().max(1000),
  fat: z.number().nonnegative().max(1000),
});

export const AIAnalysisSchema = z.object({
  foods: z.array(AIFoodItemSchema).min(1).max(20),
  confidence: z.number().min(0).max(1),
});

export type ValidatedAIAnalysis = z.infer<typeof AIAnalysisSchema>;

export const AI_ANALYSIS_PROMPT = `Eres un nutricionista experto. Analiza la foto de comida y devuelve SOLO un JSON válido con esta estructura exacta:

{
  "foods": [
    {
      "name": "nombre del alimento",
      "grams": gramos_estimados,
      "calories": kcal_totales,
      "protein": gramos_proteina,
      "carbs": gramos_carbohidratos,
      "fat": gramos_grasa
    }
  ],
  "confidence": 0.0-1.0
}

Reglas:
- Lista TODOS los alimentos visibles por separado
- Estima gramos por alimento (no por plato completo)
- Calcula kcal y macros totales para esa porción
- confidence: 0.9+ si muy claro, 0.5-0.8 si dudas, <0.5 si muy incierto
- NO incluyas texto adicional, SOLO el JSON`;

/**
 * Parse and validate AI response
 * @param response - Raw response text from AI
 * @returns Validated analysis or throws error
 */
export function parseAIAnalysis(response: string): ValidatedAIAnalysis {
  let jsonStr = response.trim();

  // Try to extract JSON from markdown code blocks
  const codeBlockMatch = jsonStr.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
  if (codeBlockMatch) {
    jsonStr = codeBlockMatch[1].trim();
  }

  // Try to find JSON object in text
  const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    jsonStr = jsonMatch[0];
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonStr);
  } catch {
    throw new Error('La respuesta de la IA no es JSON válido');
  }

  const result = AIAnalysisSchema.safeParse(parsed);
  if (!result.success) {
    const issues = result.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`JSON inválido: ${issues}`);
  }

  return result.data;
}

/**
 * Convert validated AI analysis to FoodItem array with IDs
 * @param analysis - Validated AI analysis
 * @returns Array of FoodItem ready for storage
 */
export function analysisToFoodItems(analysis: ValidatedAIAnalysis): FoodItem[] {
  return analysis.foods.map(f => ({
    id: crypto.randomUUID(),
    name: f.name,
    grams: f.grams,
    calories: f.calories,
    protein: f.protein,
    carbs: f.carbs,
    fat: f.fat,
    confidence: analysis.confidence,
  }));
}

/**
 * Retry wrapper for AI analysis with exponential backoff
 * @param fn - Async function to retry
 * @param maxRetries - Maximum retry attempts
 * @param baseDelay - Base delay in ms
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 2,
  baseDelay = 1000
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (attempt < maxRetries) {
        const delay = baseDelay * Math.pow(2, attempt);
        await new Promise(r => setTimeout(r, delay));
      }
    }
  }

  throw lastError;
}

export const AI_MODEL_OPTIONS = [
  { id: 'google/gemini-2.0-flash-exp:free', name: 'Gemini 2.0 Flash (gratis)', vision: true },
  { id: 'google/gemini-2.5-pro', name: 'Gemini 2.5 Pro', vision: true },
  { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini', vision: true },
  { id: 'openai/gpt-4o', name: 'GPT-4o', vision: true },
  { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', vision: true },
] as const;