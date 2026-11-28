/** Settings screen - profile, export/import, theme, data management */

import { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import type { UserProfile, Sex, ActivityLevel, GoalType, GoalPace } from '../types';
import { calculateAge } from '../lib/calculations';

const SEX_OPTIONS: { value: Sex; label: string }[] = [
  { value: 'male', label: 'Hombre' },
  { value: 'female', label: 'Mujer' },
];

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

export function SettingsScreen() {
  const { profile, targets, settings, saveProfile, saveSettings, exportData, importData, clearData, loadData } = useApp();
  const [activeSection, setActiveSection] = useState<'profile' | 'appearance' | 'data' | 'about'>('profile');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [importJson, setImportJson] = useState('');
  const [showImportModal, setShowImportModal] = useState(false);
  const [exportJson, setExportJson] = useState('');
  const [showExportModal, setShowExportModal] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [formData, setFormData] = useState<Partial<UserProfile>>({});

  const handleProfileEdit = () => {
    if (profile) {
      setFormData({ ...profile });
      setEditingProfile(true);
    }
  };

  const handleProfileSave = async () => {
    if (!profile) return;
    const updated: UserProfile = {
      ...profile,
      ...formData,
      height: Number(formData.height),
      currentWeight: Number(formData.currentWeight),
      targetWeight: Number(formData.targetWeight),
      updatedAt: new Date().toISOString(),
    };
    await saveProfile(updated);
    setEditingProfile(false);
  };

  const handleExport = async () => {
    const json = await exportData();
    setExportJson(json);
    setShowExportModal(true);
  };

  const handleImport = async () => {
    try {
      await importData(importJson);
      setImportJson('');
      setShowImportModal(false);
      await loadData();
    } catch (e) {
      alert('Error al importar: ' + (e instanceof Error ? e.message : 'JSON inválido'));
    }
  };

  const handleClearData = async () => {
    if (confirm('¿Estás seguro? Esto borrará TODOS tus datos permanentemente.')) {
      await clearData();
      setShowDeleteConfirm(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Copiado al portapapeles');
  };

  const downloadExport = () => {
    const blob = new Blob([exportJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `calorie-tracker-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <header className="screen-header">
        <h1 className="text-xl font-semibold">Ajustes</h1>
        <div className="w-8"></div>
      </header>

      <nav className="flex gap-1 px-4 pb-4 border-b border-gray-200 dark:border-gray-800 sticky top-16 z-10 bg-white/90 dark:bg-gray-950/90 backdrop-blur-sm">
        {([
          { id: 'profile', label: 'Perfil', icon: '👤' },
          { id: 'appearance', label: 'Apariencia', icon: '🎨' },
          { id: 'data', label: 'Datos', icon: '💾' },
          { id: 'about', label: 'Info', icon: 'ℹ️' },
        ] as const).map(section => (
          <button
            key={section.id}
            onClick={() => setActiveSection(section.id)}
            className={`flex-1 flex flex-col items-center gap-1 py-2 px-2 text-sm transition-colors ${
              activeSection === section.id
                ? 'text-primary-600 dark:text-primary-400'
                : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            <span className="text-xl">{section.icon}</span>
            <span>{section.label}</span>
          </button>
        ))}
      </nav>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {activeSection === 'profile' && <ProfileSection profile={profile} targets={targets} editing={editingProfile} formData={formData} setFormData={setFormData} onEdit={handleProfileEdit} onSave={handleProfileSave} onCancel={() => setEditingProfile(false)} />}
        {activeSection === 'appearance' && <AppearanceSection settings={settings} onChange={saveSettings} />}
        {activeSection === 'data' && <DataSection onExport={handleExport} onImportClick={() => setShowImportModal(true)} onClear={handleClearData} />}
        {activeSection === 'about' && <AboutSection />}
      </div>

      {/* Import Modal */}
      {showImportModal && (
        <ImportModal json={importJson} setJson={setImportJson} onClose={() => setShowImportModal(false)} onImport={handleImport} />
      )}

      {/* Export Modal */}
      {showExportModal && (
        <ExportModal json={exportJson} onClose={() => setShowExportModal(false)} onCopy={() => copyToClipboard(exportJson)} onDownload={downloadExport} />
      )}

      {/* Delete Confirm */}
      {showDeleteConfirm && (
        <DeleteConfirmModal onClose={() => setShowDeleteConfirm(false)} onConfirm={handleClearData} />
      )}
    </div>
  );
}

function ProfileSection({
  profile,
  targets,
  editing,
  formData,
  setFormData,
  onEdit,
  onSave,
  onCancel,
}: {
  profile: UserProfile | null;
  targets: ReturnType<typeof import('../lib/calculations').calculateCalorieTargets> | null;
  editing: boolean;
  formData: Partial<UserProfile>;
  setFormData: React.Dispatch<React.SetStateAction<Partial<UserProfile>>>;
  onEdit: () => void;
  onSave: () => Promise<void>;
  onCancel: () => void;
}) {
  if (!profile) return <div className="text-center py-8 text-gray-500">Perfil no cargado</div>;

  const age = calculateAge(profile.birthDate);

  if (editing) {
    return (
      <div className="space-y-6">
        <div className="card">
          <h3 className="font-medium mb-4">Editar perfil</h3>
          <div className="space-y-4">
            <div>
              <label className="label">Sexo</label>
              <div className="grid grid-cols-2 gap-3">
                {SEX_OPTIONS.map(opt => (
                  <label
                    key={opt.value}
                    className={`p-3 rounded-xl border-2 cursor-pointer text-center ${
                      formData.sex === opt.value
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-gray-200 dark:border-gray-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="sex"
                      value={opt.value}
                      checked={formData.sex === opt.value}
                      onChange={() => setFormData(prev => ({ ...prev, sex: opt.value }))}
                      className="sr-only"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="birthDate" className="label">Fecha nacimiento</label>
                <input
                  id="birthDate"
                  type="date"
                  max={new Date().toISOString().split('T')[0]}
                  value={formData.birthDate || ''}
                  onChange={e => setFormData(prev => ({ ...prev, birthDate: e.target.value }))}
                  className="input"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="height" className="label">Altura (cm)</label>
                <input
                  id="height"
                  type="number"
                  min="100"
                  max="250"
                  value={formData.height || ''}
                  onChange={e => setFormData(prev => ({ ...prev, height: Number(e.target.value) }))}
                  className="input"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="currentWeight" className="label">Peso actual (kg)</label>
                <input
                  id="currentWeight"
                  type="number"
                  min="30"
                  max="300"
                  step="0.1"
                  value={formData.currentWeight || ''}
                  onChange={e => setFormData(prev => ({ ...prev, currentWeight: Number(e.target.value) }))}
                  className="input"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="targetWeight" className="label">Peso objetivo (kg)</label>
                <input
                  id="targetWeight"
                  type="number"
                  min="30"
                  max="300"
                  step="0.1"
                  value={formData.targetWeight || ''}
                  onChange={e => setFormData(prev => ({ ...prev, targetWeight: Number(e.target.value) }))}
                  className="input"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="label">Nivel actividad</label>
              <select
                value={formData.activityLevel || ''}
                onChange={e => setFormData(prev => ({ ...prev, activityLevel: e.target.value as any }))}
                className="input"
              >
                {Object.entries(ACTIVITY_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>

            <div className="space-y-2">
              <label className="label">Objetivo</label>
              <div className="space-y-2">
                {Object.entries(GOAL_LABELS).map(([v, l]) => (
                  <label
                    key={v}
                    className={`flex items-center p-3 rounded-xl border-2 cursor-pointer ${
                      formData.goalType === v
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-gray-200 dark:border-gray-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="goalType"
                      value={v}
                      checked={formData.goalType === v}
                      onChange={() => setFormData(prev => ({ ...prev, goalType: v as any }))}
                      className="sr-only"
                    />
                    {l}
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="label">Ritmo</label>
              <div className="grid grid-cols-3 gap-3">
                {Object.entries(PACE_LABELS).map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, goalPace: v as any }))}
                    className={`p-3 rounded-xl text-sm font-medium text-center ${
                      formData.goalPace === v
                        ? 'bg-primary-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <button onClick={onCancel} className="btn-ghost flex-1">Cancelar</button>
              <button onClick={onSave} className="btn-primary flex-1">Guardar</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-medium">Perfil</h3>
          <button onClick={onEdit} className="btn-ghost p-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          </button>
        </div>
        <div className="space-y-3">
          <ProfileRow label="Sexo" value={profile.sex === 'male' ? 'Hombre' : 'Mujer'} />
          <ProfileRow label="Edad" value={`${age} años`} />
          <ProfileRow label="Altura" value={`${profile.height} cm`} />
          <ProfileRow label="Peso actual" value={`${profile.currentWeight.toFixed(1)} kg`} />
          <ProfileRow label="Peso objetivo" value={`${profile.targetWeight.toFixed(1)} kg`} />
          <ProfileRow label="Nivel actividad" value={ACTIVITY_LABELS[profile.activityLevel]} />
          <ProfileRow label="Objetivo" value={GOAL_LABELS[profile.goalType]} />
          <ProfileRow label="Ritmo" value={PACE_LABELS[profile.goalPace]} />
        </div>
      </div>

      {targets && (
        <div className="card">
          <h3 className="font-medium mb-4">Objetivos calóricos</h3>
          <div className="space-y-3">
            <TargetRow label="Metabolismo basal (BMR)" value={`${targets.bmr} kcal/día`} />
            <TargetRow label="Gasto total (TDEE)" value={`${targets.tdee} kcal/día`} />
            <TargetRow label="Objetivo diario" value={`${targets.targetCalories} kcal/día`} highlight />
            <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
              <h4 className="font-medium mb-2">Macros (por defecto)</h4>
              <div className="grid grid-cols-3 gap-3">
                <MacroStat label="Proteína" value={`${targets.macros.protein} g`} color="blue" />
                <MacroStat label="Carbos" value={`${targets.macros.carbs} g`} color="orange" />
                <MacroStat label="Grasa" value={`${targets.macros.fat} g`} color="amber" />
              </div>
            </div>
            {targets.warnings.length > 0 && (
              <div className="mt-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-sm text-amber-800 dark:text-amber-200 space-y-1">
                {targets.warnings.map((w, i) => (
                  <div key={i} className="flex items-start gap-2">⚠️ {w}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-2 border-b border-gray-100 dark:border-gray-800 last:border-0">
      <span className="text-gray-500 dark:text-gray-400">{label}</span>
      <span className="font-medium text-gray-900 dark:text-gray-100">{value}</span>
    </div>
  );
}

function TargetRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`flex justify-between py-2 ${highlight ? 'text-lg font-semibold text-primary-600 dark:text-primary-400' : 'border-b border-gray-100 dark:border-gray-700'}`}>
      <span className="text-gray-500 dark:text-gray-400">{label}</span>
      <span>{value}</span>
    </div>
  );
}

function MacroStat({ label, value, color }: { label: string; value: string; color: string }) {
  const colors: Record<string, string> = {
    blue: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
    orange: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300',
    amber: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
  };
  return (
    <div className={`p-3 rounded-xl text-center ${colors[color]}`}>
      <p className="text-xs font-medium">{label}</p>
      <p className="text-lg font-bold">{value}</p>
    </div>
  );
}

function AppearanceSection({ settings, onChange }: { settings: import('../types').AppSettings; onChange: (s: Partial<import('../types').AppSettings>) => Promise<void> }) {
  return (
    <div className="space-y-6">
      <div className="card">
        <h3 className="font-medium mb-4">Tema</h3>
        <div className="grid grid-cols-3 gap-3">
          {(['light', 'dark', 'system'] as const).map(theme => (
            <button
              key={theme}
              onClick={() => onChange({ theme })}
              className={`p-4 rounded-xl text-center transition-colors ${
                settings.theme === theme
                  ? 'bg-primary-500 text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
              }`}
            >
              <div className="text-2xl mb-1">{theme === 'light' ? '☀️' : theme === 'dark' ? '🌙' : '💻'}</div>
              <div className="font-medium capitalize">{theme}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function DataSection({ onExport, onImportClick, onClear }: { onExport: () => void; onImportClick: () => void; onClear: () => void }) {
  return (
    <div className="space-y-6">
      <div className="card">
        <h3 className="font-medium mb-4">Exportar datos</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          Descarga una copia de seguridad completa (perfil, comidas, peso, agua, ajustes).
        </p>
        <button onClick={onExport} className="btn-primary w-full">Exportar JSON</button>
      </div>

      <div className="card">
        <h3 className="font-medium mb-4">Importar datos</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          Restaura una copia de seguridad anterior. Sobrescribirá los datos actuales.
        </p>
        <button onClick={onImportClick} className="btn-secondary w-full">Importar JSON</button>
      </div>

      <div className="card border-red-200 dark:border-red-800">
        <h3 className="font-medium text-red-600 dark:text-red-400 mb-4">Zona de peligro</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          Eliminar todos los datos permanentemente. Esta acción no se puede deshacer.
        </p>
        <button onClick={onClear} className="btn-danger w-full">Borrar todo</button>
      </div>
    </div>
  );
}

function AboutSection() {
  return (
    <div className="space-y-6">
      <div className="card text-center">
        <h3 className="text-xl font-semibold mb-2">Calorie Tracker PWA</h3>
        <p className="text-gray-500 dark:text-gray-400 mb-4">Versión 1.0.0</p>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Aplicación web instalable para iPhone para seguimiento de calorías, peso e IMC.
        </p>
      </div>

      <div className="card">
        <h3 className="font-medium mb-3">Tecnologías</h3>
        <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
          <li>React 19 + TypeScript + Vite</li>
          <li>Tailwind CSS</li>
          <li>Dexie (IndexedDB)</li>
          <li>Recharts (gráficos)</li>
          <li>OpenRouter (visión IA)</li>
        </ul>
      </div>

      <div className="card bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800">
        <h3 className="font-medium text-amber-800 dark:text-amber-200 mb-2">⚠️ Descargo de responsabilidad</h3>
        <p className="text-sm text-amber-700 dark:text-amber-300">
          Esta aplicación proporciona estimaciones orientativas basadas en fórmulas estándar y análisis de IA.
          Los resultados no son precisos y no sustituyen el consejo de un médico, dietista o nutricionista.
          Consulta a un profesional de la salud antes de tomar decisiones basadas en esta app.
        </p>
      </div>

      <div className="card">
        <h3 className="font-medium mb-3">Privacidad</h3>
        <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
          <li>✅ Todos los datos se guardan localmente en tu dispositivo (IndexedDB)</li>
          <li>✅ No hay cuentas de usuario ni servidores de base de datos</li>
          <li>✅ La API key de IA nunca sale de tu dispositivo (usa backend serverless)</li>
          <li>✅ Funciona offline (excepto escaneo de fotos)</li>
        </ul>
      </div>
    </div>
  );
}

function ImportModal({ json, setJson, onClose, onImport }: { json: string; setJson: (v: string) => void; onClose: () => void; onImport: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl p-6">
        <h2 className="text-xl font-semibold mb-4">Importar datos</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          Pega el JSON exportado anteriormente. Se sobrescribirán todos los datos actuales.
        </p>
        <textarea
          value={json}
          onChange={e => setJson(e.target.value)}
          rows={10}
          className="input font-mono text-sm resize-y"
          placeholder='{"version":1,"profile":{...},"meals":[],"weights":[],"water":[],"settings":{...},"exportedAt":"..."}'
        />
        <div className="flex gap-3 mt-4">
          <button onClick={onClose} className="btn-ghost flex-1">Cancelar</button>
          <button onClick={onImport} disabled={!json.trim()} className="btn-primary flex-1">Importar</button>
        </div>
      </div>
    </div>
  );
}

function ExportModal({ json, onClose, onCopy, onDownload }: { json: string; onClose: () => void; onCopy: () => void; onDownload: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl p-6">
        <h2 className="text-xl font-semibold mb-4">Exportar datos</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          Tus datos en formato JSON. Puedes copiarlo o descargarlo como archivo.
        </p>
        <textarea
          value={json}
          readOnly
          rows={10}
          className="input font-mono text-sm resize-y"
        />
        <div className="flex gap-3 mt-4">
          <button onClick={onClose} className="btn-ghost flex-1">Cerrar</button>
          <button onClick={onCopy} className="btn-secondary flex-1">Copiar</button>
          <button onClick={onDownload} className="btn-primary flex-1">Descargar</button>
        </div>
      </div>
    </div>
  );
}

function DeleteConfirmModal({ onClose, onConfirm }: { onClose: () => void; onConfirm: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl p-6">
        <div className="w-16 h-16 mx-auto rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
        </div>
        <h2 className="text-xl font-semibold text-center mb-2">¿Borrar todos los datos?</h2>
        <p className="text-gray-500 dark:text-gray-400 text-center mb-6">
          Se eliminarán permanentemente: perfil, comidas, registros de peso, agua y ajustes.
          Esta acción no se puede deshacer.
        </p>
        <div className="flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
          <button onClick={onConfirm} className="btn-danger flex-1">Borrar todo</button>
        </div>
      </div>
    </div>
  );
}