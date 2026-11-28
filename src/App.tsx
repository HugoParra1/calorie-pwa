import { useState } from 'react';
import { AppProvider, useApp } from './contexts/AppContext';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { TodayScreen } from './screens/TodayScreen';
import { ScanScreen } from './screens/ScanScreen';
import { WeightScreen } from './screens/WeightScreen';
import { SettingsScreen } from './screens/SettingsScreen';

function TabBar({ activeTab, onTabChange }: { activeTab: number; onTabChange: (id: number) => void }) {
  const { profile } = useApp();

  const tabs = [
    { id: 0, label: 'Hoy', icon: '🏠' },
    { id: 1, label: 'Escanear', icon: '📷' },
    { id: 2, label: 'Peso', icon: '⚖️' },
    { id: 3, label: 'Ajustes', icon: '⚙️' },
  ];

  if (!profile) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/90 dark:bg-gray-950/90 backdrop-blur-sm border-t border-gray-200 dark:border-gray-800 safe-bottom">
      <div className="grid grid-cols-4">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex flex-col items-center py-2 px-1 transition-colors ${
              activeTab === tab.id
                ? 'text-primary-600 dark:text-primary-400'
                : 'text-gray-500 dark:text-gray-400'
            }`}
            aria-label={tab.label}
          >
            <span className="text-2xl">{tab.icon}</span>
            <span className="text-xs mt-0.5">{tab.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}

function AppContent() {
  const { profile, isLoading } = useApp();
  const [activeTab, setActiveTab] = useState(0);

  if (isLoading) {
    return (
      <div className="screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Cargando...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return <OnboardingScreen />;
  }

  const screens = [
    <TodayScreen key="today" />,
    <ScanScreen key="scan" />,
    <WeightScreen key="weight" />,
    <SettingsScreen key="settings" />,
  ];

  return (
    <>
      <div
        className="screen overflow-hidden"
        style={{
          paddingTop: 'env(safe-area-inset-top)',
          paddingBottom: 'calc(5rem + env(safe-area-inset-bottom))',
        }}
      >
        {screens[activeTab]}
      </div>
      <TabBar activeTab={activeTab} onTabChange={setActiveTab} />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
