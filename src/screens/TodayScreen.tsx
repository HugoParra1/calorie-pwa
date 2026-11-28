/** Today screen - daily dashboard with calorie progress and meals */

import { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import type { MealEntry, FoodItem } from '../types';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  MealList,
  AddMealModal,
  EditFoodModal,
  ManualFoodEntry,
} from '../components/MealComponents';

export function TodayScreen() {
  const { todaySummary, targets, loadData, addMeal, updateMeal, removeMeal, addWater } = useApp();
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [showAddMeal, setShowAddMeal] = useState(false);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [editingFood, setEditingFood] = useState<{ meal: MealEntry; food: FoodItem } | null>(null);
  const [showWaterModal, setShowWaterModal] = useState(false);

  const dateLabel = format(parseISO(selectedDate), "EEEE d 'de' MMMM", { locale: es });
  const isToday = selectedDate === new Date().toISOString().split('T')[0];

  const caloriesConsumed = todaySummary?.calories || 0;
  const targetCalories = targets?.targetCalories || 0;
  const progress = targetCalories > 0 ? Math.min(caloriesConsumed / targetCalories, 1.5) : 0;
  const remaining = Math.max(0, targetCalories - caloriesConsumed);

  const handleDateChange = async (newDate: string) => {
    setSelectedDate(newDate);
    await loadData(newDate);
  };

  const handleAddMeal = async (mealData: Omit<MealEntry, 'id' | 'createdAt' | 'updatedAt'>) => {
    await addMeal(mealData);
    setShowAddMeal(false);
    setShowManualEntry(false);
  };

  const handleEditFood = async (meal: MealEntry, food: FoodItem, updates: Partial<FoodItem>) => {
    const updatedFoods = meal.foods.map(f => (f.id === food.id ? { ...f, ...updates } : f));
    await updateMeal(meal.id, { foods: updatedFoods });
    setEditingFood(null);
  };

  const handleDeleteFood = async (meal: MealEntry, foodId: string) => {
    const updatedFoods = meal.foods.filter(f => f.id !== foodId);
    if (updatedFoods.length === 0) {
      await removeMeal(meal.id, meal.date);
    } else {
      await updateMeal(meal.id, { foods: updatedFoods });
    }
  };

  const handleAddWater = async (amount: number) => {
    await addWater(amount, selectedDate);
    setShowWaterModal(false);
  };

  return (
    <div className="flex flex-col">
      <header className="screen-header">
        <button
          onClick={() => handleDateChange(
            format(new Date(new Date(selectedDate).getTime() - 86400000), 'yyyy-MM-dd')
          )}
          className="btn-ghost p-2"
          aria-label="Día anterior"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        </button>
        <h1 className="text-xl font-semibold text-center flex-1">{dateLabel}</h1>
        <button
          onClick={() => handleDateChange(new Date().toISOString().split('T')[0])}
          className={`btn-ghost p-2 ${isToday ? 'invisible' : 'visible'}`}
          aria-label="Hoy"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 pb-24">
        {/* Calorie Ring */}
        <div className="flex flex-col items-center space-y-4">
          <div className="relative w-48 h-48">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="96"
                cy="96"
                r="90"
                fill="none"
                stroke="currentColor"
                strokeWidth="12"
                className="text-gray-200 dark:text-gray-700"
              />
              <circle
                cx="96"
                cy="96"
                r="90"
                fill="none"
                stroke="url(#progress-gradient)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={565.5}
                strokeDashoffset={565.5 * (1 - Math.min(progress, 1))}
                className="transition-all duration-500"
              />
              <defs>
                <linearGradient id="progress-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#22c55e" />
                  <stop offset="100%" stopColor="#16a34a" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-bold text-gray-900 dark:text-gray-100">{caloriesConsumed}</span>
              <span className="text-sm text-gray-500 dark:text-gray-400">de {targetCalories} kcal</span>
            </div>
          </div>

          <div className="flex gap-4 text-center">
            <div className="flex-1">
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{remaining}</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Restantes</div>
            </div>
            <div className="flex-1">
              <div className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                {Math.round(progress * 100)}%
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Completado</div>
            </div>
          </div>
        </div>

        {/* Macros */}
        {targets && (
          <div className="grid grid-cols-3 gap-3">
            <MacroCard
              label="Proteína"
              value={todaySummary?.protein || 0}
              target={targets.macros.protein}
              unit="g"
              color="blue"
            />
            <MacroCard
              label="Carbos"
              value={todaySummary?.carbs || 0}
              target={targets.macros.carbs}
              unit="g"
              color="orange"
            />
            <MacroCard
              label="Grasa"
              value={todaySummary?.fat || 0}
              target={targets.macros.fat}
              unit="g"
              color="amber"
            />
          </div>
        )}

        {/* Water */}
        <button
          onClick={() => setShowWaterModal(true)}
          className="card flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="font-medium">Agua</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {(todaySummary?.water || 0)} ml de 2000 ml
              </p>
            </div>
          </div>
          <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
        </button>

        {/* Meals */}
        <MealList
          meals={todaySummary?.meals || []}
          onEditFood={(meal, food) => setEditingFood({ meal, food })}
          onDeleteFood={handleDeleteFood}
          onAddMeal={() => { setShowManualEntry(false); setShowAddMeal(true); }}
        />

        {targets?.warnings.length && (
          <div className="card bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-sm">
            <p className="font-medium text-amber-800 dark:text-amber-200 mb-1">⚠️ Avisos</p>
            <ul className="space-y-1 text-amber-700 dark:text-amber-300">
              {targets.warnings.map((w, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span>•</span> {w}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Modals */}
      {showAddMeal && (
        <AddMealModal
          date={selectedDate}
          onClose={() => setShowAddMeal(false)}
          onSubmit={handleAddMeal}
          onManualEntry={() => { setShowAddMeal(false); setShowManualEntry(true); }}
        />
      )}

      {showManualEntry && (
        <ManualFoodEntry
          date={selectedDate}
          onClose={() => setShowManualEntry(false)}
          onSubmit={handleAddMeal}
        />
      )}

      {editingFood && (
        <EditFoodModal
          meal={editingFood.meal}
          food={editingFood.food}
          onClose={() => setEditingFood(null)}
          onSave={handleEditFood}
        />
      )}

      {showWaterModal && (
        <WaterModal onClose={() => setShowWaterModal(false)} onAdd={handleAddWater} />
      )}
    </div>
  );
}

function MacroCard({ label, value, target, unit, color }: { label: string; value: number; target: number; unit: string; color: string }) {
  const pct = target > 0 ? Math.min(value / target, 1.5) : 0;
  const colorClasses: Record<string, { bg: string; text: string; border: string }> = {
    blue: { bg: 'bg-blue-100 dark:bg-blue-900/30', text: 'text-blue-600 dark:text-blue-400', border: 'border-blue-200 dark:border-blue-800' },
    orange: { bg: 'bg-orange-100 dark:bg-orange-900/30', text: 'text-orange-600 dark:text-orange-400', border: 'border-orange-200 dark:border-orange-800' },
    amber: { bg: 'bg-amber-100 dark:bg-amber-900/30', text: 'text-amber-600 dark:text-amber-400', border: 'border-amber-200 dark:border-amber-800' },
  };
  const c = colorClasses[color] || colorClasses.blue;

  return (
    <div className={`card ${c.border} relative overflow-hidden`}>
      <div className="absolute top-0 right-0 w-16 h-16 opacity-10" style={{ background: `linear-gradient(135deg, ${c.text.replace('text-', '').replace('dark:text-', '')} 0%, transparent 70%)` }} />
      <div className="relative">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{label}</p>
        <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{value.toFixed(1)} {unit}</p>
        <p className="text-xs text-gray-400 dark:text-gray-500">/ {target} {unit}</p>
        <div className="mt-2 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${Math.min(pct * 100, 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function WaterModal({ onClose, onAdd }: { onClose: () => void; onAdd: (amount: number) => void }) {
  const [amount, setAmount] = useState(250);

  return (
    <div className="fixed inset-0 z-50 flex items-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full bg-white dark:bg-gray-900 rounded-t-2xl p-6 safe-bottom animate-slide-up">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Añadir agua</h2>
          <button onClick={onClose} className="btn-ghost p-2">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={() => setAmount(Math.max(50, amount - 50))}
              className="btn-secondary w-12 h-12"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" /></svg>
            </button>
            <span className="text-3xl font-bold text-gray-900 dark:text-gray-100 w-24 text-center">{amount} ml</span>
            <button
              onClick={() => setAmount(amount + 50)}
              className="btn-secondary w-12 h-12"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {[100, 200, 250, 500].map(vol => (
              <button
                key={vol}
                onClick={() => setAmount(vol)}
                className={`py-2 rounded-xl text-sm font-medium ${
                  amount === vol
                    ? 'bg-primary-500 text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                }`}
              >
                {vol} ml
              </button>
            ))}
          </div>

          <button onClick={() => { onAdd(amount); }} className="btn-primary w-full">
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
}