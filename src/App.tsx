import React from 'react';
import { DashboardView } from './components/DashboardView';
import { EnergyView } from './components/EnergyView';
import { Layout } from './components/Layout';
import { LoginScreen } from './components/LoginScreen';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { SavingsView } from './components/SavingsView';
import { SmartHomeProvider, useSmartHome } from './context/SmartHomeContext';

const NestoraRouter: React.FC = () => {
  const { isAuthenticated, activeTab } = useSmartHome();

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  return (
    <Layout>
      {activeTab === 'dashboard' && <DashboardView />}
      {activeTab === 'energy' && <EnergyView />}
      {activeTab === 'savings' && <SavingsView />}
      {activeTab === 'profile' && <ProfileSettingsView />}
    </Layout>
  );
};

export default function App() {
  return (
    <SmartHomeProvider>
      <NestoraRouter />
    </SmartHomeProvider>
  );
}
