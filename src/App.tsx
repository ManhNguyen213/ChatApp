import { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Sidebar from './components/Sidebar';
import ChatCanvas from './components/ChatCanvas';
import ModelManager from './components/ModelManager';
import CharacterManager from './components/CharacterManager';
import SettingsPanel from './components/SettingsPanel';

type ActiveView = 'chat' | 'models' | 'characters' | 'settings';

function AppInner() {
  const { state } = useApp();
  const [activeView, setActiveView] = useState<ActiveView>('chat');

  const handleNavigate = (view: ActiveView) => {
    setActiveView(view);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-dark-900">
      {/* Sidebar */}
      <Sidebar onNavigate={handleNavigate} />

      {/* Main content area */}
      <main className="flex-1 flex overflow-hidden">
        {/* Chat canvas — always mounted, shown/hidden */}
        <div className={`flex flex-col flex-1 overflow-hidden transition-all duration-300 ${activeView === 'chat' ? 'block' : 'hidden'}`}>
          <ChatCanvas />
        </div>

        {/* Secondary panels */}
        {activeView === 'models' && (
          <div className="flex-1 bg-dark-900 animate-fade-in overflow-hidden">
            <ModelManager />
          </div>
        )}
        {activeView === 'characters' && (
          <div className="flex-1 bg-dark-900 animate-fade-in overflow-hidden">
            <CharacterManager />
          </div>
        )}
        {activeView === 'settings' && (
          <div className="flex-1 bg-dark-900 animate-fade-in overflow-hidden">
            <SettingsPanel />
          </div>
        )}
      </main>

      {/* Mobile sidebar overlay backdrop */}
      {state.sidebarOpen && (
        <div className="md:hidden fixed inset-0 bg-dark-900/80 z-10" />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppInner />
    </AppProvider>
  );
}
