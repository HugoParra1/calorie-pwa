/** Onboarding screen for initial profile setup */

import { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import type { UserProfile, Sex, ActivityLevel, GoalType, GoalPace } from '../types';
import { calculateAge, calculateCalorieTargets } from '../lib/calculations';

const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: 'Sedentario (poco o ningún ejercicio)',
  light: 'Ligero (ejercicio ligero 1-3 días/semana)',
  moderate: 'Moderado (ejercicio moderado 3-5 días/semana)',
  active: 'Activo (ejercicio intenso 6-7 días/semana)',
  very_active: 'Muy activo (ejercicio muy intenso, trabajo físico)',
};

const GOAL_LABELS: Record<GoalType, string> = {
  lose: 'Perder peso',
  maintain: 'Mantener peso',
  gain: 'Ganar masa muscular',
};

const PACE_LABELS: Record<GoalPace, string> = {
  gentle: 'Suave (~0.25 kg/semana)',
  normal: 'Normal (~0.5 kg/semana)',
  fast: 'Rápido (~0.75 kg/semana)',
};

const SEX_OPTIONS: { value: Sex; label: string }[] = [
  { value: 'male', label: 'Hombre' },
  { value: 'female', label: 'Mujer' },
];

type OnboardingFormData = Omit<
  Partial<UserProfile>,
  'height' | 'currentWeight' | 'targetWeight'
> & {
  height: string;
  currentWeight: string;
  targetWeight: string;
};

export function OnboardingScreen() {
  const { saveProfile } = useApp();
  const [step, setStep] = useState(0);

  const [formData, setFormData] = useState<OnboardingFormData>({
    sex: 'male',
    birthDate: '',
    height: '',
    currentWeight: '',
    targetWeight: '',
    activityLevel: 'moderate',
    goalType: 'lose',
    goalPace: 'normal',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<{ calories: number; warnings: string[] } | null>(null);

  const validateStep = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (step === 0) {
      if (!formData.birthDate) newErrors.birthDate = 'Fecha de nacimiento requerida';
      else {
        const age = calculateAge(formData.birthDate);
        if (age < 13) newErrors.birthDate = 'Debes tener al menos 13 años';
        if (age > 120) newErrors.birthDate = 'Edad no válida';
      }
      if (!formData.height || Number(formData.height) < 100 || Number(formData.height) > 250) {
        newErrors.height = 'Altura entre 100-250 cm';
      }
      if (!formData.currentWeight || Number(formData.currentWeight) < 30 || Number(formData.currentWeight) > 300) {
        newErrors.currentWeight = 'Peso entre 30-300 kg';
      }
    } else if (step === 1) {
      if (!formData.targetWeight || Number(formData.targetWeight) < 30 || Number(formData.targetWeight) > 300) {
        newErrors.targetWeight = 'Peso objetivo entre 30-300 kg';
      }
      if (formData.targetWeight && formData.currentWeight) {
        const diff = Math.abs(Number(formData.targetWeight) - Number(formData.currentWeight));
        if (diff > 50) newErrors.targetWeight = 'Diferencia muy grande, considera un objetivo intermedio';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const updatePreview = () => {
    if (formData.sex && formData.birthDate && formData.height && formData.currentWeight &&
        formData.activityLevel && formData.goalType && formData.goalPace) {
      const profile: UserProfile = {
        sex: formData.sex,
        birthDate: formData.birthDate,
        height: Number(formData.height),
        currentWeight: Number(formData.currentWeight),
        targetWeight: Number(formData.targetWeight) || Number(formData.currentWeight),
        activityLevel: formData.activityLevel,
        goalType: formData.goalType,
        goalPace: formData.goalPace,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const targets = calculateCalorieTargets(profile);
      setPreview({ calories: targets.targetCalories, warnings: targets.warnings });
    }
  };

  const handleChange = (field: keyof OnboardingFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value as OnboardingFormData[keyof OnboardingFormData] }));
    setErrors(prev => ({ ...prev, [field]: '' }));
    setTimeout(updatePreview, 0);
  };

  const handleNext = () => {
    if (validateStep()) {
      if (step < 1) setStep(step + 1);
      else {
        const profile: UserProfile = {
          sex: formData.sex!,
          birthDate: formData.birthDate!,
          height: Number(formData.height!),
          currentWeight: Number(formData.currentWeight!),
          targetWeight: Number(formData.targetWeight!) || Number(formData.currentWeight!),
          activityLevel: formData.activityLevel!,
          goalType: formData.goalType!,
          goalPace: formData.goalPace!,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        saveProfile(profile);
      }
    }
  };

  const handleBack = () => setStep(Math.max(0, step - 1));

  const steps = [
    <Step1 formData={formData} errors={errors} onChange={handleChange} />,
    <Step2 formData={formData} errors={errors} onChange={handleChange} preview={preview} />,
  ];

  return (
    <div className="screen flex flex-col">
      <header className="screen-header">
        <h1 className="text-xl font-semibold">Configuración inicial</h1>
        <div className="w-8"></div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        <div className="flex gap-2 mb-4" role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={2}>
          {steps.map((_, i) => (
            <div
              key={i}
              className={`flex-1 h-2 rounded-full transition-colors ${
                i <= step ? 'bg-primary-500' : 'bg-gray-200 dark:bg-gray-700'
              }`}
            />
          ))}
        </div>

        <div className="min-h-[calc(100vh-200px)]">
          {steps[step]}
        </div>
      </div>

      <div className="p-4 border-t border-gray-200 dark:border-gray-800 flex gap-3">
        <button
          onClick={handleBack}
          disabled={step === 0}
          className="btn-secondary flex-1"
        >
          {step === 0 ? 'Cancelar' : 'Atrás'}
        </button>
        <button
          onClick={handleNext}
          className="btn-primary flex-1"
        >
          {step === 1 ? 'Comenzar' : 'Continuar'}
        </button>
      </div>
    </div>
  );
}

function Step1({ formData, errors, onChange }: { formData: OnboardingFormData; errors: Record<string, string>; onChange: (field: keyof OnboardingFormData, value: string) => void }) {
  return (
    <div className="space-y-6">
      <fieldset className="space-y-3">
        <legend className="text-lg font-medium">Sexo</legend>
        <div className="grid grid-cols-2 gap-3">
          {SEX_OPTIONS.map(opt => (
            <label
              key={opt.value}
              className={`relative cursor-pointer p-4 rounded-xl border-2 transition-colors ${
                formData.sex === opt.value
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
              }`}
            >
              <input
                type="radio"
                name="sex"
                value={opt.value}
                checked={formData.sex === opt.value}
                onChange={() => onChange('sex', opt.value)}
                className="sr-only"
              />
              <span className="font-medium">{opt.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="space-y-3">
        <label htmlFor="birthDate" className="label">Fecha de nacimiento</label>
        <input
          id="birthDate"
          type="date"
          max={new Date().toISOString().split('T')[0]}
          value={formData.birthDate || ''}
          onChange={e => onChange('birthDate', e.target.value)}
          className={`input ${errors.birthDate ? 'border-red-500' : ''}`}
        />
        {errors.birthDate && <p className="text-sm text-red-500">{errors.birthDate}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-3">
          <label htmlFor="height" className="label">Altura (cm)</label>
          <input
            id="height"
            type="number"
            min="100"
            max="250"
            value={formData.height || ''}
            onChange={e => onChange('height', e.target.value)}
            className={`input ${errors.height ? 'border-red-500' : ''}`}
            placeholder="175"
          />
          {errors.height && <p className="text-sm text-red-500">{errors.height}</p>}
        </div>

        <div className="space-y-3">
          <label htmlFor="currentWeight" className="label">Peso actual (kg)</label>
          <input
            id="currentWeight"
            type="number"
            min="30"
            max="300"
            step="0.1"
            value={formData.currentWeight || ''}
            onChange={e => onChange('currentWeight', e.target.value)}
            className={`input ${errors.currentWeight ? 'border-red-500' : ''}`}
            placeholder="75"
          />
          {errors.currentWeight && <p className="text-sm text-red-500">{errors.currentWeight}</p>}
        </div>
      </div>

      <div className="space-y-3">
        <label className="label">Nivel de actividad</label>
        <select
          value={formData.activityLevel || ''}
          onChange={e => onChange('activityLevel', e.target.value)}
          className="input"
        >
          {Object.entries(ACTIVITY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

function Step2({ formData, errors, onChange, preview }: { formData: OnboardingFormData; errors: Record<string, string>; onChange: (field: keyof OnboardingFormData, value: string) => void; preview: { calories: number; warnings: string[] } | null }) {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <label htmlFor="targetWeight" className="label">Peso objetivo (kg)</label>
        <input
          id="targetWeight"
          type="number"
          min="30"
          max="300"
          step="0.1"
          value={formData.targetWeight || ''}
          onChange={e => onChange('targetWeight', e.target.value)}
          className={`input ${errors.targetWeight ? 'border-red-500' : ''}`}
          placeholder={formData.currentWeight || '70'}
        />
        {errors.targetWeight && <p className="text-sm text-red-500">{errors.targetWeight}</p>}
      </div>

      <fieldset className="space-y-3">
        <legend className="label">Objetivo</legend>
        <div className="space-y-2">
          {Object.entries(GOAL_LABELS).map(([value, label]) => (
            <label
              key={value}
              className={`relative flex items-center p-4 rounded-xl border-2 cursor-pointer transition-colors ${
                formData.goalType === value
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
              }`}
            >
              <input
                type="radio"
                name="goalType"
                value={value}
                checked={formData.goalType === value}
                onChange={() => onChange('goalType', value)}
                className="sr-only"
              />
              <span className="font-medium">{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="space-y-3">
        <label className="label">Ritmo</label>
        <div className="grid grid-cols-3 gap-3">
          {Object.entries(PACE_LABELS).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => onChange('goalPace', value)}
              className={`p-3 rounded-xl text-sm font-medium text-center transition-colors ${
                formData.goalPace === value
                  ? 'bg-primary-500 text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {preview && (
        <div className="card bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-800">
          <h3 className="font-semibold text-primary-800 dark:text-primary-200 mb-2">Vista previa</h3>
          <div className="text-3xl font-bold text-primary-700 dark:text-primary-300">{preview.calories} kcal/día</div>
          {preview.warnings.length > 0 && (
            <ul className="mt-2 text-sm text-primary-700 dark:text-primary-300 space-y-1">
              {preview.warnings.map((w, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span>⚠️</span> {w}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="card bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-sm">
        <p className="font-medium text-amber-800 dark:text-amber-200 mb-1">⚠️ Aviso importante</p>
        <p className="text-amber-700 dark:text-amber-300">
          Las estimaciones calóricas son orientativas y no sustituyen el consejo de un médico o dietista.
          Consulta a un profesional de la salud antes de iniciar cambios significativos en tu dieta.
        </p>
      </div>
    </div>
  );
}