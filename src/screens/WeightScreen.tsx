/** Weight screen - weight tracking, BMI, and progress charts */

import { useState, useMemo } from 'react';
import { useApp } from '../contexts/AppContext';
import type { WeightEntry } from '../types';
import {
  calculateBMI,
  getBMICategory,
  movingAverage7,
  estimateTargetDate,
} from '../lib/calculations';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
} from 'recharts';
import { format, parseISO, subDays, startOfWeek, startOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';

interface ChartDataPoint {
  date: string;
  weight: number;
  bmi: number;
  ma7: number;
  targetWeight?: number;
}

export function WeightScreen() {
  const { weights, addWeight, removeWeight, profile, recalcTargets } = useApp();
  const [showAddWeight, setShowAddWeight] = useState(false);
  const [newWeight, setNewWeight] = useState('');
  const [newDate, setNewDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [newNotes, setNewNotes] = useState('');
  const [viewMode, setViewMode] = useState<'all' | 'week' | 'month'>('all');

  const sortedWeights = useMemo(() => [...weights].sort((a, b) => a.date.localeCompare(b.date)), [weights]);

  const chartData = useMemo((): ChartDataPoint[] => {
    if (!profile || sortedWeights.length === 0) return [];

    const weightValues = sortedWeights.map(w => w.weight);
    const ma7 = movingAverage7(weightValues);

    return sortedWeights.map((w, i) => ({
      date: w.date,
      weight: w.weight,
      bmi: calculateBMI(w.weight, profile.height),
      ma7: ma7[i],
      targetWeight: profile.targetWeight,
    }));
  }, [sortedWeights, profile]);

  const filteredData = useMemo(() => {
    const now = new Date();
    let startDate: Date;

    switch (viewMode) {
      case 'week':
        startDate = startOfWeek(subDays(now, 7));
        break;
      case 'month':
        startDate = startOfMonth(subDays(now, 30));
        break;
      default:
        return chartData;
    }

    return chartData.filter(d => parseISO(d.date) >= startDate);
  }, [chartData, viewMode]);

  const latestWeight = sortedWeights[sortedWeights.length - 1];
  const currentBMI = latestWeight ? calculateBMI(latestWeight.weight, profile?.height || 170) : 0;
  const bmiCategory = getBMICategory(currentBMI);

  const weightChange = sortedWeights.length >= 2
    ? Number((latestWeight!.weight - sortedWeights[0].weight).toFixed(1))
    : 0;

  const weeklyRate = sortedWeights.length >= 2 ? calculateWeeklyRate(sortedWeights) : 0;
  const estimatedDate = profile && latestWeight && weeklyRate !== 0
    ? estimateTargetDate(latestWeight.weight, profile.targetWeight, weeklyRate)
    : null;

  const handleAddWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const weight = parseFloat(newWeight);
    if (isNaN(weight) || weight < 30 || weight > 300) return;

    await addWeight({
      date: newDate,
      weight,
      notes: newNotes || undefined,
    });

    setNewWeight('');
    setNewDate(new Date().toISOString().split('T')[0]);
    setNewNotes('');
    setShowAddWeight(false);

    // Check if recalculation suggested
    if (profile && Math.abs(weight - profile.currentWeight) >= 1) {
      setTimeout(() => {
        if (confirm('Tu peso ha cambiado significativamente. ¿Recalcular objetivo calórico?')) {
          recalcTargets();
        }
      }, 500);
    }
  };

  const handleDeleteWeight = async (id: string) => {
    if (confirm('¿Eliminar este registro de peso?')) {
      await removeWeight(id);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <header className="screen-header">
        <h1 className="text-xl font-semibold">Peso e IMC</h1>
        <button onClick={() => setShowAddWeight(true)} className="btn-ghost p-2" aria-label="Añadir peso">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 pb-24">
        {/* Current Stats */}
        <div className="grid grid-cols-2 gap-4">
          <StatCard
            label="Peso actual"
            value={latestWeight ? `${latestWeight.weight.toFixed(1)} kg` : '—'}
            subtitle={latestWeight ? `Registrado ${format(parseISO(latestWeight.date), 'd MMM', { locale: es })}` : 'Sin registros'}
            icon="⚖️"
            trend={weightChange !== 0 ? (weightChange > 0 ? `+${weightChange} kg` : `${weightChange} kg`) : undefined}
            trendColor={weightChange > 0 ? 'red' : weightChange < 0 ? 'green' : 'gray'}
          />
          <StatCard
            label="IMC"
            value={currentBMI > 0 ? currentBMI.toFixed(1) : '—'}
            subtitle={bmiCategory.label}
            icon="📊"
            iconBg={`bg-${bmiCategory.color.replace('text-', '').replace('-600', '-100').replace('-800', '-100')} dark:bg-${bmiCategory.color.replace('text-', '').replace('-600', '-900/30')}`}
            textColor={bmiCategory.color}
          />
        </div>

        {/* Progress to goal */}
        {profile && latestWeight && (
          <ProgressToGoal
            currentWeight={latestWeight.weight}
            targetWeight={profile.targetWeight}
            startWeight={sortedWeights[0]?.weight}
            estimatedDate={estimatedDate}
            weeklyRate={weeklyRate}
          />
        )}

        {/* Chart View Selector */}
        <div className="flex gap-2">
          {(['all', 'week', 'month'] as const).map(mode => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors ${
                viewMode === mode
                  ? 'bg-primary-500 text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
              }`}
            >
              {mode === 'all' ? 'Todo' : mode === 'week' ? 'Semana' : 'Mes'}
            </button>
          ))}
        </div>

        {/* Weight Chart */}
        <div className="card" style={{ height: 300 }}>
          <h3 className="font-medium mb-4">Evolución del peso</h3>
          {filteredData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={filteredData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="weightGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={date => format(parseISO(date), 'd/MM', { locale: es })}
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                  labelFormatter={date => format(parseISO(date as string), 'd MMM yyyy', { locale: es })}
                  formatter={(value: unknown, name: unknown) => {
                    const labels: Record<string, string> = {
                      weight: 'Peso',
                      ma7: 'Media 7 días',
                      targetWeight: 'Objetivo',
                    };
                    const v = typeof value === 'number' ? value : Number(String(value || 0));
                    const n = typeof name === 'string' ? name : String(name || '');
                    return `${v.toFixed(1)} kg - ${labels[n] || n}`;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="weight"
                  stroke="#22c55e"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#weightGradient)"
                  dot={false}
                  activeDot={{ r: 6, strokeWidth: 2, stroke: '#22c55e', fill: '#fff' }}
                />
                <Line
                  type="monotone"
                  dataKey="ma7"
                  stroke="#16a34a"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                />
                {profile && (
                  <Line
                    type="monotone"
                    dataKey="targetWeight"
                    stroke="#ef4444"
                    strokeWidth={1}
                    strokeDasharray="3 3"
                    dot={false}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-500 dark:text-gray-400">
              No hay datos de peso para mostrar
            </div>
          )}
        </div>

        {/* BMI Chart */}
        {filteredData.length > 0 && (
          <div className="card" style={{ height: 200 }}>
            <h3 className="font-medium mb-4">Evolución del IMC</h3>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={filteredData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={date => format(parseISO(date), 'd/MM', { locale: es })}
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  axisLine={false}
                  tickLine={false}
                  domain={[15, 45]}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                  labelFormatter={date => format(parseISO(date as string), 'd MMM yyyy', { locale: es })}
                  formatter={(value: unknown) => {
                    const v = typeof value === 'number' ? value : Number(String(value || 0));
                    return `${v.toFixed(1)} - IMC`;
                  }}
                />
                {/* BMI Zones */}
                <defs>
                  <linearGradient id="bmiGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.1} />
                    <stop offset="30%" stopColor="#22c55e" stopOpacity={0.1} />
                    <stop offset="60%" stopColor="#f59e0b" stopOpacity={0.1} />
                    <stop offset="100%" stopColor="#ef4444" stopOpacity={0.1} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="bmi"
                  stroke="#6366f1"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#bmiGradient)"
                  dot={false}
                  activeDot={{ r: 6, strokeWidth: 2, stroke: '#6366f1', fill: '#fff' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Weight History */}
        <div className="card">
          <h3 className="font-medium mb-4">Historial de peso</h3>
          {sortedWeights.length === 0 ? (
            <p className="text-center text-gray-500 dark:text-gray-400 py-8">No hay registros de peso</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {[...sortedWeights].reverse().map((w, i) => {
                const prev = sortedWeights[sortedWeights.length - 2 - i];
                const diff = prev ? Number((w.weight - prev.weight).toFixed(1)) : 0;
                return (
                  <div key={w.id} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50">
                    <div>
                      <p className="font-medium">{format(parseISO(w.date), 'EEEE d MMMM', { locale: es })}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {w.weight.toFixed(1)} kg • IMC {calculateBMI(w.weight, profile?.height || 170).toFixed(1)}
                        {w.notes && ` • ${w.notes}`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`font-semibold ${diff > 0 ? 'text-red-500' : diff < 0 ? 'text-green-500' : 'text-gray-700 dark:text-gray-300'}`}>
                        {diff > 0 ? '+' : ''}{diff.toFixed(1)} kg
                      </p>
                      <button
                        onClick={() => handleDeleteWeight(w.id)}
                        className="text-xs text-red-500 hover:underline"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* BMI Categories Reference */}
        <div className="card">
          <h3 className="font-medium mb-3">Categorías IMC</h3>
          <div className="space-y-2">
            <BmiCategoryRow range="< 18.5" label="Bajo peso" color="blue" />
            <BmiCategoryRow range="18.5 – 24.9" label="Normal" color="green" />
            <BmiCategoryRow range="25 – 29.9" label="Sobrepeso" color="yellow" />
            <BmiCategoryRow range="30 – 34.9" label="Obesidad I" color="orange" />
            <BmiCategoryRow range="35 – 39.9" label="Obesidad II" color="red" />
            <BmiCategoryRow range="≥ 40" label="Obesidad III" color="red-800" />
          </div>
        </div>

        {/* Medical Disclaimer */}
        <div className="card bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-sm">
          <p className="font-medium text-amber-800 dark:text-amber-200 mb-1">⚠️ Aviso importante</p>
          <p className="text-amber-700 dark:text-amber-300">
            El IMC es un indicador orientativo y no distingue entre masa muscular y grasa.
            Consulta a un profesional de la salud para una evaluación completa.
          </p>
        </div>
      </div>

      {/* Add Weight Modal */}
      {showAddWeight && (
        <AddWeightModal
          onClose={() => setShowAddWeight(false)}
          onSubmit={handleAddWeight}
          weight={newWeight}
          setWeight={setNewWeight}
          date={newDate}
          setDate={setNewDate}
          notes={newNotes}
          setNotes={setNewNotes}
        />
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  subtitle,
  icon,
  iconBg = 'bg-gray-100 dark:bg-gray-800',
  trend,
  trendColor = 'gray',
  textColor = 'text-gray-900 dark:text-gray-100',
}: {
  label: string;
  value: string;
  subtitle: string;
  icon: string;
  iconBg?: string;
  trend?: string;
  trendColor?: string;
  textColor?: string;
}) {
  const trendColors: Record<string, string> = {
    green: 'text-green-600 dark:text-green-400',
    red: 'text-red-600 dark:text-red-400',
    gray: 'text-gray-500 dark:text-gray-400',
  };

  return (
    <div className="card">
      <div className="flex items-start gap-3">
        <div className={`w-12 h-12 rounded-xl ${iconBg} flex items-center justify-center text-2xl`}>
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
          <p className={`text-2xl font-bold ${textColor}`}>{value}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
          {trend && (
            <p className={`text-sm font-medium ${trendColors[trendColor]}`}>{trend}</p>
          )}
        </div>
      </div>
    </div>
  );
}

function ProgressToGoal({
  currentWeight,
  targetWeight,
  startWeight,
  estimatedDate,
  weeklyRate,
}: {
  currentWeight: number;
  targetWeight: number;
  startWeight?: number;
  estimatedDate?: string | null;
  weeklyRate: number;
}) {
  const totalDiff = targetWeight - startWeight!;
  const currentDiff = targetWeight - currentWeight;
  const progress = startWeight && totalDiff !== 0
    ? Math.max(0, Math.min(100, ((startWeight - currentWeight) / totalDiff) * 100))
    : 0;

  const isLosing = targetWeight < currentWeight;
  const kgRemaining = Math.abs(currentDiff);
  const kgLost = startWeight ? Math.abs(startWeight - currentWeight) : 0;

  return (
    <div className="card">
      <h3 className="font-medium mb-4">Progreso hacia el objetivo</h3>
      <div className="space-y-4">
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-gray-500 dark:text-gray-400">{isLosing ? 'Perder' : 'Ganar'} {Math.abs(totalDiff).toFixed(1)} kg</span>
            <span className="font-medium">{progress.toFixed(0)}%</span>
          </div>
          <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 bg-primary-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{kgLost.toFixed(1)} kg</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{isLosing ? 'Perdidos' : 'Ganados'}</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">{kgRemaining.toFixed(1)} kg</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Restantes</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {estimatedDate ? format(parseISO(estimatedDate), 'd MMM', { locale: es }) : '—'}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Estimado</p>
          </div>
        </div>

        {weeklyRate !== 0 && (
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
            Ritmo actual: {weeklyRate > 0 ? '+' : ''}{weeklyRate.toFixed(2)} kg/semana
            {estimatedDate && ` • Objetivo estimado: ${format(parseISO(estimatedDate), 'd MMM yyyy', { locale: es })}`}
          </p>
        )}
      </div>
    </div>
  );
}

function BmiCategoryRow({ range, label, color }: { range: string; label: string; color: string }) {
  const colorMap: Record<string, { bg: string; text: string; dot: string }> = {
    blue: { bg: 'bg-blue-100 dark:bg-blue-900/30', text: 'text-blue-700 dark:text-blue-300', dot: 'bg-blue-500' },
    green: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-300', dot: 'bg-green-500' },
    yellow: { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-700 dark:text-yellow-300', dot: 'bg-yellow-500' },
    orange: { bg: 'bg-orange-100 dark:bg-orange-900/30', text: 'text-orange-700 dark:text-orange-300', dot: 'bg-orange-500' },
    red: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-300', dot: 'bg-red-500' },
    'red-800': { bg: 'bg-red-200 dark:bg-red-900/30', text: 'text-red-800 dark:text-red-200', dot: 'bg-red-700' },
  };
  const c = colorMap[color] || colorMap.blue;

  return (
    <div className="flex items-center gap-3">
      <div className={`w-8 h-8 rounded-full ${c.bg} flex items-center justify-center`}>
        <div className={`w-3 h-3 rounded-full ${c.dot}`} />
      </div>
      <div className="flex-1">
        <p className="font-medium text-gray-900 dark:text-gray-100">{label}</p>
        <p className="text-sm text-gray-500 dark:text-gray-400">IMC {range}</p>
      </div>
    </div>
  );
}

function AddWeightModal({
  onClose,
  onSubmit,
  weight,
  setWeight,
  date,
  setDate,
  notes,
  setNotes,
}: {
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  weight: string;
  setWeight: (v: string) => void;
  date: string;
  setDate: (v: string) => void;
  notes: string;
  setNotes: (v: string) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full bg-white dark:bg-gray-900 rounded-t-2xl p-6 safe-bottom animate-slide-up">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Registrar peso</h2>
          <button onClick={onClose} className="btn-ghost p-2">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="weight" className="label">Peso (kg)</label>
            <input
              id="weight"
              type="number"
              min="30"
              max="300"
              step="0.1"
              value={weight}
              onChange={e => setWeight(e.target.value)}
              className="input text-2xl font-bold text-center"
              placeholder="75.0"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="date" className="label">Fecha</label>
              <input
                id="date"
                type="date"
                max={new Date().toISOString().split('T')[0]}
                value={date}
                onChange={e => setDate(e.target.value)}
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
              placeholder="Ej: Después de entrenar, en ayunas..."
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="btn-ghost flex-1">Cancelar</button>
            <button type="submit" disabled={!weight || parseFloat(weight) < 30} className="btn-primary flex-1">
              Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function calculateWeeklyRate(weights: WeightEntry[]): number {
  if (weights.length < 2) return 0;
  const first = weights[0];
  const last = weights[weights.length - 1];
  const daysDiff = (new Date(last.date).getTime() - new Date(first.date).getTime()) / (1000 * 60 * 60 * 24);
  if (daysDiff < 7) return 0;
  return Number(((last.weight - first.weight) / (daysDiff / 7)).toFixed(2));
}