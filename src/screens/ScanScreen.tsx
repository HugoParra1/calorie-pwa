/** Scan screen - photo food analysis */

import { useState, useRef, useCallback } from 'react';
import { useApp } from '../contexts/AppContext';
import type { FoodItem, MealEntry } from '../types';
import { MEAL_TYPE_ORDER, MEAL_TYPE_LABELS } from '../types';
import {
  parseAIAnalysis,
  analysisToFoodItems,
  AI_ANALYSIS_PROMPT,
  AI_MODEL_OPTIONS,
  withRetry,
} from '../lib/ai-analysis';
import { compressImage, fileToBase64 } from '../utils/image';

interface ScanResult {
  foods: FoodItem[];
  confidence: number;
  thumbnail: string;
}

export function ScanScreen() {
  const { addMeal } = useApp();
  const [step, setStep] = useState<'camera' | 'result' | 'confirm'>('camera');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState<string>(AI_MODEL_OPTIONS[0].id);
  const [confirmData, setConfirmData] = useState<Partial<MealEntry>>({
    type: 'lunch',
    time: new Date().toTimeString().slice(0, 5),
    notes: '',
  });
  const [editingFood, setEditingFood] = useState<{ food: FoodItem; index: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback(async (file: File) => {
    setError(null);
    setImageFile(file);
    const compressed = await compressImage(file, 1024, 0.8);
    const base64 = await fileToBase64(compressed);
    setStep('result');
    await analyzeImage(base64);
  }, []);

  const analyzeImage = async (base64: string) => {
    setIsAnalyzing(true);
    setError(null);

    try {
      const data = await withRetry(
        async () => {
          const response = await fetch('/api/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              image: base64,
              model: selectedModel,
              prompt: AI_ANALYSIS_PROMPT,
            }),
          });

          if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            throw new Error(err.error || `Error ${response.status}: ${response.statusText}`);
          }

          return response.json();
        },
        2,
        1000
      );

      const analysis = parseAIAnalysis(data.text || data.response || JSON.stringify(data));
      const foods = analysisToFoodItems(analysis);
      const thumbnail = base64; // Use compressed image as thumbnail

      setResult({ foods, confidence: analysis.confidence, thumbnail });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al analizar la imagen');
      setResult(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRetake = () => {
    setImageFile(null);
    setResult(null);
    setError(null);
    setStep('camera');
  };

  const handleRetry = async () => {
    if (!imageFile) return;
    const compressed = await compressImage(imageFile, 1024, 0.8);
    const base64 = await fileToBase64(compressed);
    await analyzeImage(base64);
  };

  const handleConfirm = async () => {
    if (!result || !confirmData.type) return;

    await addMeal({
      date: new Date().toISOString().split('T')[0],
      time: confirmData.time || new Date().toTimeString().slice(0, 5),
      type: confirmData.type,
      foods: result.foods,
      photoThumbnail: result.thumbnail,
      notes: confirmData.notes,
    });

    // Reset
    setImageFile(null);
    setResult(null);
    setConfirmData({ type: 'lunch', time: new Date().toTimeString().slice(0, 5), notes: '' });
    setStep('camera');
  };

  const handleEditFood = (food: FoodItem, index: number) => {
    setEditingFood({ food, index });
  };

  const handleSaveEditedFood = async (updates: Partial<FoodItem>) => {
    if (!editingFood) return;
    const { food, index } = editingFood;
    const updated = { ...food, ...updates };
    const newFoods = [...result!.foods];
    newFoods[index] = updated;
    setResult(prev => (prev ? { ...prev, foods: newFoods } : null));
    setEditingFood(null);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <header className="screen-header">
        <h1 className="text-xl font-semibold">Escanear comida</h1>
        <div className="w-8"></div>
      </header>

      <div className="flex-1 overflow-y-auto p-4">
        {step === 'camera' && <CameraView onFileSelect={handleFileSelect} fileInputRef={fileInputRef} />}
        {step === 'result' && result && (
          <ResultView
            result={result}
            isAnalyzing={isAnalyzing}
            error={error}
            selectedModel={selectedModel}
            onModelChange={setSelectedModel}
            onRetake={handleRetake}
            onConfirm={() => setStep('confirm')}
            onEditFood={handleEditFood}
          />
        )}
        {editingFood && result && (
          <EditScanFoodModal
            food={editingFood.food}
            onClose={() => setEditingFood(null)}
            onSave={handleSaveEditedFood}
          />
        )}
        {step === 'result' && !result && !isAnalyzing && error && (
          <ErrorView error={error} onRetry={handleRetry} onBack={handleRetake} />
        )}
        {step === 'confirm' && result && (
          <ConfirmView
            result={result}
            confirmData={confirmData}
            setConfirmData={setConfirmData}
            onBack={() => setStep('result')}
            onConfirm={handleConfirm}
          />
        )}
      </div>
    </div>
  );
}

function CameraView({ onFileSelect, fileInputRef }: { onFileSelect: (file: File) => void; fileInputRef: React.RefObject<HTMLInputElement | null> }) {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[calc(100vh-200px)] text-center">
      <label htmlFor="camera-input" className="cursor-pointer">
        <div className="w-48 h-48 rounded-2xl border-4 border-dashed border-gray-300 dark:border-gray-600 flex flex-col items-center justify-center gap-4 bg-gray-50 dark:bg-gray-900/50 transition-colors hover:border-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/10">
          <svg className="w-16 h-16 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <div>
            <p className="text-lg font-medium text-gray-700 dark:text-gray-300">Tocar para escanear</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">Abre la cámara o elige de la galería</p>
          </div>
        </div>
        <input
          id="camera-input"
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={e => e.target.files?.[0] && onFileSelect(e.target.files[0])}
          className="sr-only"
        />
      </label>

      <div className="mt-8 space-y-3 text-sm text-gray-500 dark:text-gray-400 max-w-xs">
        <p>📸 La foto se comprime automáticamente (máx. 1024px)</p>
        <p>🔐 La API key nunca sale de tu dispositivo</p>
        <p>⚠️ Las estimaciones son orientativas</p>
      </div>
    </div>
  );
}

function ResultView({
  result,
  isAnalyzing,
  error,
  selectedModel,
  onModelChange,
  onRetake,
  onConfirm,
  onEditFood,
}: {
  result: ScanResult;
  isAnalyzing: boolean;
  error: string | null;
  selectedModel: string;
  onModelChange: (model: string) => void;
  onRetake: () => void;
  onConfirm: () => void;
  onEditFood: (food: FoodItem, index: number) => void;
}) {
  const totalCalories = result.foods.reduce((s, f) => s + f.calories, 0);
  const totalProtein = result.foods.reduce((s, f) => s + f.protein, 0);
  const totalCarbs = result.foods.reduce((s, f) => s + f.carbs, 0);
  const totalFat = result.foods.reduce((s, f) => s + f.fat, 0);

  return (
    <div className="space-y-4">
      {result.thumbnail && (
        <div className="relative aspect-[4/3] rounded-2xl overflow-hidden">
          <img src={result.thumbnail} alt="Comida escaneada" className="w-full h-full object-cover" />
          <div className="absolute top-3 right-3 flex gap-2">
            <button onClick={onRetake} className="btn-ghost p-2 rounded-full bg-white/90 dark:bg-gray-900/90" aria-label="Repetir foto">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            </button>
          </div>
        </div>
      )}

      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">Resultado del análisis</h3>
          <div className="flex items-center gap-2">
            <span className="text-xs px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-800">
              {Math.round(result.confidence * 100)}% confianza
            </span>
            <select
              value={selectedModel}
              onChange={e => onModelChange(e.target.value)}
              className="text-xs px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800"
            >
              {AI_MODEL_OPTIONS.map(m => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
        </div>

        {isAnalyzing && (
          <div className="flex items-center justify-center py-8">
            <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}

        {!isAnalyzing && result.foods.length > 0 && (
          <div className="space-y-3">
            {result.foods.map((food, index) => (
              <div
                key={food.id}
                className="card p-3 flex items-center justify-between gap-3"
                style={{ backgroundColor: food.confidence !== undefined && food.confidence < 0.6 ? '#fef3c7' : undefined }}
              >
                <div className="flex-1 min-w-0" onClick={() => onEditFood(food, index)}>
                  <p className="font-medium truncate">{food.name}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {food.grams}g • {Math.round(food.calories)} kcal • P:{food.protein.toFixed(1)}g C:{food.carbs.toFixed(1)}g G:{food.fat.toFixed(1)}g
                  </p>
                  {food.confidence !== undefined && food.confidence < 0.6 && (
                    <span className="text-xs text-amber-600 dark:text-amber-400">⚠️ Baja confianza ({Math.round(food.confidence * 100)}%)</span>
                  )}
                </div>
                <button
                  onClick={() => onEditFood(food, index)}
                  className="btn-ghost p-2"
                  aria-label="Editar"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                </button>
              </div>
            ))}

            <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="col-span-1 font-medium text-gray-500 dark:text-gray-400">Total</div>
                <div className="font-bold text-gray-900 dark:text-gray-100">{Math.round(totalCalories)} kcal</div>
                <div className="font-bold text-blue-600 dark:text-blue-400">{totalProtein.toFixed(1)}g P</div>
                <div className="font-bold text-orange-600 dark:text-orange-400">{totalCarbs.toFixed(1)}g C</div>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center mt-1 text-sm">
                <div className="col-span-1"></div>
                <div className="text-gray-500 dark:text-gray-400"></div>
                <div className="text-gray-500 dark:text-gray-400">{totalFat.toFixed(1)}g G</div>
                <div className="text-gray-500 dark:text-gray-400"></div>
              </div>
            </div>
          </div>
        )}

        {!isAnalyzing && result.foods.length === 0 && !error && (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            No se detectaron alimentos. Intenta con otra foto.
          </div>
        )}
      </div>

      {error && (
        <div className="card bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 p-4">
          <p className="text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}

      <div className="flex gap-3">
        <button onClick={onRetake} className="btn-secondary flex-1">
          Repetir foto
        </button>
        {!isAnalyzing && result.foods.length > 0 && (
          <button onClick={onConfirm} className="btn-primary flex-1">
            Confirmar y guardar
          </button>
        )}
      </div>

      <p className="text-xs text-center text-gray-500 dark:text-gray-400 mt-4">
        ⚠️ Estimaciones orientativas. No sustituyen consejo médico/nutricional.
      </p>
    </div>
  );
}

function ErrorView({ error, onRetry, onBack }: { error: string; onRetry: () => void; onBack: () => void }) {
  return (
    <div className="space-y-4 text-center">
      <div className="w-16 h-16 mx-auto rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
        <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
      </div>
      <h3 className="text-lg font-medium">Error al analizar</h3>
      <p className="text-gray-500 dark:text-gray-400">{error}</p>
      <div className="flex gap-3">
        <button onClick={onBack} className="btn-secondary flex-1">Volver</button>
        <button onClick={onRetry} className="btn-primary flex-1">Reintentar</button>
      </div>
    </div>
  );
}

function ConfirmView({
  result,
  confirmData,
  setConfirmData,
  onBack,
  onConfirm,
}: {
  result: ScanResult;
  confirmData: Partial<MealEntry>;
  setConfirmData: React.Dispatch<React.SetStateAction<Partial<MealEntry>>>;
  onBack: () => void;
  onConfirm: () => void;
}) {
  const totalCalories = result.foods.reduce((s, f) => s + f.calories, 0);

  return (
    <div className="space-y-4">
      <div className="card">
        <h3 className="font-semibold mb-3">Confirmar comida</h3>
        <div className="space-y-4">
          <div>
            <label className="label">Tipo de comida</label>
            <div className="grid grid-cols-5 gap-2">
              {MEAL_TYPE_ORDER.map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setConfirmData(prev => ({ ...prev, type: t }))}
                  className={`py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    confirmData.type === t
                      ? 'bg-primary-500 text-white'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {MEAL_TYPE_LABELS[t]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="confirmTime" className="label">Hora</label>
              <input
                id="confirmTime"
                type="time"
                value={confirmData.time || ''}
                onChange={e => setConfirmData(prev => ({ ...prev, time: e.target.value }))}
                className="input"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="confirmNotes" className="label">Notas (opcional)</label>
            <textarea
              id="confirmNotes"
              value={confirmData.notes || ''}
              onChange={e => setConfirmData(prev => ({ ...prev, notes: e.target.value }))}
              rows={2}
              className="input resize-none"
              placeholder="Ej: Comida en restaurante"
            />
          </div>
        </div>

        <div className="mt-4 p-3 rounded-xl bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800">
          <div className="flex justify-between">
            <span>Total estimado</span>
            <span className="font-bold text-primary-700 dark:text-primary-300">{Math.round(totalCalories)} kcal</span>
          </div>
        </div>
      </div>

      <div className="flex gap-3">
        <button onClick={onBack} className="btn-secondary flex-1">Atrás</button>
        <button onClick={onConfirm} className="btn-primary flex-1">Guardar en el diario</button>
      </div>
    </div>
  );
}

/** Edit scanned food item in memory before saving */
function EditScanFoodModal({
  food,
  onClose,
  onSave,
}: {
  food: FoodItem;
  onClose: () => void;
  onSave: (updates: Partial<FoodItem>) => void;
}) {
  const [name, setName] = useState(food.name);
  const [grams, setGrams] = useState(food.grams);
  const [calories, setCalories] = useState(food.calories);
  const [protein, setProtein] = useState(food.protein);
  const [carbs, setCarbs] = useState(food.carbs);
  const [fat, setFat] = useState(food.fat);

  const handleGramsChange = (newGrams: number) => {
    setGrams(newGrams);
    const f = food.grams / newGrams;
    setCalories(Math.round(food.calories / f * 10) / 10);
    setProtein(Math.round(food.protein / f * 10) / 10);
    setCarbs(Math.round(food.carbs / f * 10) / 10);
    setFat(Math.round(food.fat / f * 10) / 10);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ name, grams, calories, protein, carbs, fat });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full bg-white dark:bg-gray-900 rounded-t-2xl p-6 safe-bottom animate-slide-up max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Editar alimento</h2>
          <button onClick={onClose} className="btn-ghost p-2">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="scanFoodName" className="label">Nombre</label>
            <input
              id="scanFoodName"
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              className="input"
              maxLength={100}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="scanGrams" className="label">Gramos</label>
              <input
                id="scanGrams"
                type="number"
                min="1"
                max="5000"
                step="1"
                value={grams}
                onChange={e => handleGramsChange(Number(e.target.value))}
                className="input"
              />
            </div>
            <div className="space-y-2">
              <label className="label">Calorías (kcal)</label>
              <input
                type="number"
                min="0"
                max="10000"
                step="1"
                value={calories}
                onChange={e => setCalories(Number(e.target.value))}
                className="input"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <label className="label">Proteína (g)</label>
              <input
                type="number"
                min="0"
                max="1000"
                step="0.1"
                value={protein}
                onChange={e => setProtein(Number(e.target.value))}
                className="input"
              />
            </div>
            <div className="space-y-2">
              <label className="label">Carbos (g)</label>
              <input
                type="number"
                min="0"
                max="1000"
                step="0.1"
                value={carbs}
                onChange={e => setCarbs(Number(e.target.value))}
                className="input"
              />
            </div>
            <div className="space-y-2">
              <label className="label">Grasa (g)</label>
              <input
                type="number"
                min="0"
                max="1000"
                step="0.1"
                value={fat}
                onChange={e => setFat(Number(e.target.value))}
                className="input"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="btn-ghost flex-1">Cancelar</button>
            <button type="submit" className="btn-primary flex-1">Guardar</button>
          </div>
        </form>
      </div>
    </div>
  );
}