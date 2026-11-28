/** Meal-related components */

import { useState } from 'react';
import type { MealEntry, MealType, FoodItem } from '../types';
import { MEAL_TYPE_ORDER, MEAL_TYPE_LABELS } from '../types';

interface MealListProps {
  meals: MealEntry[];
  onEditFood: (meal: MealEntry, food: FoodItem) => void;
  onDeleteFood: (meal: MealEntry, foodId: string) => void;
  onAddMeal: () => void;
}

export function MealList({ meals, onEditFood, onDeleteFood, onAddMeal }: MealListProps) {
  const mealsByType = MEAL_TYPE_ORDER.reduce((acc, type) => {
    acc[type] = meals.filter(m => m.type === type);
    return acc;
  }, {} as Record<MealType, MealEntry[]>);

  const hasMeals = meals.length > 0;

  if (!hasMeals) {
    return (
      <div className="card text-center py-12">
        <svg className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
        <p className="text-gray-500 dark:text-gray-400 mb-4">No hay comidas registradas hoy</p>
        <button onClick={onAddMeal} className="btn-primary inline-flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Añadir comida
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {MEAL_TYPE_ORDER.map(type => {
        const typeMeals = mealsByType[type];
        if (typeMeals.length === 0) return null;

        const typeCalories = typeMeals.reduce((sum, m) => sum + m.foods.reduce((s, f) => s + f.calories, 0), 0);
        const typeProtein = typeMeals.reduce((sum, m) => sum + m.foods.reduce((s, f) => s + f.protein, 0), 0);
        const typeCarbs = typeMeals.reduce((sum, m) => sum + m.foods.reduce((s, f) => s + f.carbs, 0), 0);
        const typeFat = typeMeals.reduce((sum, m) => sum + m.foods.reduce((s, f) => s + f.fat, 0), 0);

        return (
          <div key={type} className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                <span className="text-lg">{getMealIcon(type)}</span>
                {MEAL_TYPE_LABELS[type]}
              </h3>
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                {typeCalories} kcal • P:{typeProtein.toFixed(1)}g C:{typeCarbs.toFixed(1)}g G:{typeFat.toFixed(1)}g
              </span>
            </div>

            <div className="space-y-2">
              {typeMeals.map(meal => (
                <MealCard
                  key={meal.id}
                  meal={meal}
                  onEditFood={onEditFood}
                  onDeleteFood={onDeleteFood}
                />
              ))}
            </div>
          </div>
        );
      })}

      <button onClick={onAddMeal} className="btn-secondary w-full mt-4">
        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
        Añadir comida
      </button>
    </div>
  );
}

function MealCard({ meal, onEditFood, onDeleteFood }: { meal: MealEntry; onEditFood: (meal: MealEntry, food: FoodItem) => void; onDeleteFood: (meal: MealEntry, foodId: string) => void }) {
  const mealCalories = meal.foods.reduce((s, f) => s + f.calories, 0);
  const mealTime = meal.time.slice(0, 5);

  return (
    <div className="card">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-medium text-gray-900 dark:text-gray-100">{mealTime}</span>
            <span className="text-sm font-semibold text-primary-600 dark:text-primary-400">{mealCalories} kcal</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {meal.foods.map(food => (
              <FoodChip
                key={food.id}
                food={food}
                onClick={() => onEditFood(meal, food)}
                onDelete={() => onDeleteFood(meal, food.id)}
              />
            ))}
          </div>
        </div>
        {meal.photoThumbnail && (
          <img
            src={meal.photoThumbnail}
            alt="Comida"
            className="w-16 h-16 rounded-xl object-cover flex-shrink-0"
          />
        )}
      </div>
    </div>
  );
}

function FoodChip({ food, onClick, onDelete }: { food: FoodItem; onClick: () => void; onDelete: () => void }) {
  const hasLowConfidence = food.confidence !== undefined && food.confidence < 0.6;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-sm transition-colors ${
        hasLowConfidence
          ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700'
          : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
      }`}
    >
      <span className="font-medium">{food.name}</span>
      <span className="text-gray-500 dark:text-gray-400">{food.grams}g</span>
      <span className="font-semibold">{Math.round(food.calories)} kcal</span>
      {hasLowConfidence && <span className="text-xs" title="Baja confianza">⚠️</span>}
      <button
        type="button"
        onClick={e => { e.stopPropagation(); onDelete(); }}
        className="ml-1 p-0.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
        aria-label="Eliminar"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
      </button>
    </button>
  );
}

function getMealIcon(type: MealType): string {
  const icons: Record<MealType, string> = {
    breakfast: '🍳',
    lunch: '🍽️',
    snack_morning: '🍎',
    dinner: '🍲',
    snack_evening: '🥜',
  };
  return icons[type];
}

/** Add Meal Modal */
interface AddMealModalProps {
  date: string;
  onClose: () => void;
  onSubmit: (meal: Omit<MealEntry, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onManualEntry: () => void;
}

export function AddMealModal({ date, onClose, onSubmit, onManualEntry }: AddMealModalProps) {
  const [type, setType] = useState<MealType>('lunch');
  const [time, setTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const [notes, setNotes] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({
      date,
      time,
      type,
      foods: [],
      notes: notes || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full bg-white dark:bg-gray-900 rounded-t-2xl p-6 safe-bottom animate-slide-up max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Nueva comida</h2>
          <button onClick={onClose} className="btn-ghost p-2">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="label">Tipo de comida</label>
            <div className="grid grid-cols-5 gap-2">
              {MEAL_TYPE_ORDER.map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    type === t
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
              <label htmlFor="time" className="label">Hora</label>
              <input
                id="time"
                type="time"
                value={time}
                onChange={e => setTime(e.target.value)}
                className="input"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="notes" className="label">Notas (opcional)</label>
            <textarea
              id="notes"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={2}
              className="input resize-none"
              placeholder="Ej: Restaurante, hecho en casa..."
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onManualEntry} className="btn-secondary flex-1">
              Entrada manual
            </button>
            <button type="button" onClick={onClose} className="btn-ghost flex-1">
              Cancelar
            </button>
            <button type="submit" className="btn-primary flex-1">
              Crear comida vacía
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** Edit Food Modal */
interface EditFoodModalProps {
  meal: MealEntry;
  food: FoodItem;
  onClose: () => void;
  onSave: (meal: MealEntry, food: FoodItem, updates: Partial<FoodItem>) => Promise<void>;
}

export function EditFoodModal({ meal, food, onClose, onSave }: EditFoodModalProps) {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(meal, food, { name, grams, calories, protein, carbs, fat });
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
            <label htmlFor="foodName" className="label">Nombre</label>
            <input
              id="foodName"
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              className="input"
              maxLength={100}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="grams" className="label">Gramos</label>
              <input
                id="grams"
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

          {food.confidence !== undefined && food.confidence < 0.6 && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-sm text-amber-800 dark:text-amber-200">
              ⚠️ La IA tuvo baja confianza ({Math.round(food.confidence * 100)}%) en este alimento. Verifica los valores.
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="btn-ghost flex-1">Cancelar</button>
            <button type="submit" className="btn-primary flex-1">Guardar</button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** Manual Food Entry */
interface ManualFoodEntryProps {
  date: string;
  onClose: () => void;
  onSubmit: (meal: Omit<MealEntry, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
}

export function ManualFoodEntry({ date, onClose, onSubmit }: ManualFoodEntryProps) {
  const [type, setType] = useState<MealType>('lunch');
  const [time, setTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const [foods, setFoods] = useState<Array<Omit<FoodItem, 'id'>>>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    grams: 100,
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
  });

  const addFood = () => {
    if (!formData.name.trim() || formData.grams <= 0) return;
    const newFood = { ...formData };
    if (editingIndex !== null) {
      setFoods(prev => prev.map((f, i) => i === editingIndex ? newFood : f));
      setEditingIndex(null);
    } else {
      setFoods(prev => [...prev, newFood]);
    }
    setFormData({ name: '', grams: 100, calories: 0, protein: 0, carbs: 0, fat: 0 });
  };

  const editFood = (index: number) => {
    setFormData(foods[index]);
    setEditingIndex(index);
  };

  const removeFood = (index: number) => {
    setFoods(prev => prev.filter((_, i) => i !== index));
    if (editingIndex === index) setEditingIndex(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (foods.length === 0) return;
    await onSubmit({
      date,
      time,
      type,
      foods: foods.map(f => ({ ...f, id: crypto.randomUUID() })),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full bg-white dark:bg-gray-900 rounded-t-2xl p-6 safe-bottom animate-slide-up max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Entrada manual</h2>
          <button onClick={onClose} className="btn-ghost p-2">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="label">Tipo de comida</label>
            <div className="grid grid-cols-5 gap-2">
              {MEAL_TYPE_ORDER.map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    type === t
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
              <label htmlFor="time" className="label">Hora</label>
              <input
                id="time"
                type="time"
                value={time}
                onChange={e => setTime(e.target.value)}
                className="input"
              />
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-medium">Alimentos ({foods.length})</h3>

            {foods.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-4">No hay alimentos añadidos</p>
            ) : (
              <ul className="space-y-2">
                {foods.map((f, i) => (
                  <li key={i} className="card flex items-center justify-between gap-3 p-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{f.name}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {f.grams}g • {Math.round(f.calories)} kcal • P:{f.protein}g C:{f.carbs}g G:{f.fat}g
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => editFood(i)} className="btn-ghost p-2" aria-label="Editar">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                      </button>
                      <button type="button" onClick={() => removeFood(i)} className="btn-ghost p-2 text-red-500" aria-label="Eliminar">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="card p-4 space-y-4">
              <h4 className="font-medium">{editingIndex !== null ? 'Editar alimento' : 'Añadir alimento'}</h4>
              <div className="space-y-3">
                <div className="space-y-2">
                  <label htmlFor="mName" className="label">Nombre</label>
                  <input
                    id="mName"
                    type="text"
                    value={formData.name}
                    onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="input"
                    placeholder="Ej: Pechuga de pollo"
                    maxLength={100}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <label htmlFor="mGrams" className="label">Gramos</label>
                    <input
                      id="mGrams"
                      type="number"
                      min="1"
                      max="5000"
                      value={formData.grams}
                      onChange={e => setFormData(prev => ({ ...prev, grams: Number(e.target.value) }))}
                      className="input"
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="mCalories" className="label">Calorías</label>
                    <input
                      id="mCalories"
                      type="number"
                      min="0"
                      max="10000"
                      value={formData.calories}
                      onChange={e => setFormData(prev => ({ ...prev, calories: Number(e.target.value) }))}
                      className="input"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-2">
                    <label htmlFor="mProtein" className="label">Proteína (g)</label>
                    <input
                      id="mProtein"
                      type="number"
                      min="0"
                      max="1000"
                      step="0.1"
                      value={formData.protein}
                      onChange={e => setFormData(prev => ({ ...prev, protein: Number(e.target.value) }))}
                      className="input"
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="mCarbs" className="label">Carbos (g)</label>
                    <input
                      id="mCarbs"
                      type="number"
                      min="0"
                      max="1000"
                      step="0.1"
                      value={formData.carbs}
                      onChange={e => setFormData(prev => ({ ...prev, carbs: Number(e.target.value) }))}
                      className="input"
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="mFat" className="label">Grasa (g)</label>
                    <input
                      id="mFat"
                      type="number"
                      min="0"
                      max="1000"
                      step="0.1"
                      value={formData.fat}
                      onChange={e => setFormData(prev => ({ ...prev, fat: Number(e.target.value) }))}
                      className="input"
                    />
                  </div>
                </div>

                <button type="button" onClick={addFood} className="btn-primary w-full">
                  {editingIndex !== null ? 'Actualizar' : 'Añadir'}
                </button>
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="btn-ghost flex-1">Cancelar</button>
            <button type="submit" disabled={foods.length === 0} className="btn-primary flex-1">
              Guardar comida
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}