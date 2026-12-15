import React, { useEffect, useState } from 'react';
import { api } from './services/api';
import { getTranslator } from './i18n/translations';
import { LandingPage } from './components/LandingPage';
import { AuthModal } from './components/AuthModal';
import { Onboarding } from './components/Onboarding';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { SafetyBanner } from './components/SafetyBanner';
import { Dashboard } from './components/Dashboard';
import { AICompanion } from './components/AICompanion';
import { ChallengeTracker } from './components/ChallengeTracker';
import { MoodTracker } from './components/MoodTracker';
import { Journal } from './components/Journal';
import { TaskManager } from './components/TaskManager';
import { SelfDiscovery } from './components/SelfDiscovery';
import { ProgressAnalytics } from './components/ProgressAnalytics';
import { Settings } from './components/Settings';

export default function App() {
  const [user, setUser] = useState(null);
  const [aiStatus, setAiStatus] = useState(null);
  const [booting, setBooting] = useState(true);
  const [authModal, setAuthModal] = useState(null); // 'register' | 'login' | null
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    async function boot() {
      try {
        const health = await api.health();
        setAiStatus(health.ai);
      } catch {
        // ignore health error on boot
      }
      try {
        const me = await api.me();
        setUser(me.user);
      } catch {
        setUser(null);
      } finally {
        setBooting(false);
      }
    }
    boot();
  }, []);

  useEffect(() => {
    const theme = user?.theme || 'dark-plum';
    document.documentElement.setAttribute('data-theme', theme);
  }, [user?.theme]);

  async function handleLogout() {
    try {
      await api.logout();
    } finally {
      setUser(null);
      setActiveTab('dashboard');
    }
  }

  if (booting) {
    return (
      <div className="app-shell" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div className="card">Preparing your MindSpace...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LandingPage
          onGetStarted={() => setAuthModal('register')}
          onSignIn={() => setAuthModal('login')}
        />
        {authModal && (
          <AuthModal
            initialMode={authModal}
            onClose={() => setAuthModal(null)}
            onSuccess={(loggedInUser) => {
              setUser(loggedInUser);
              setAuthModal(null);
            }}
          />
        )}
      </>
    );
  }

  if (!user.onboardingCompleted) {
    return (
      <Onboarding
        user={user}
        onComplete={(updatedUser) => {
          setUser(updatedUser);
          setActiveTab('dashboard');
        }}
      />
    );
  }

  const t = getTranslator(user.preferredLanguage);

  return (
    <div className="app-shell">
      <Navbar
        user={user}
        aiStatus={aiStatus}
        onToggleMenu={() => setSidebarOpen((o) => !o)}
        onLogout={handleLogout}
        t={t}
      />

      <div className="app-body">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          t={t}
        />

        <main className="app-main">
          <SafetyBanner message={t.safetyBanner} />

          {activeTab === 'dashboard' && <Dashboard user={user} onNavigate={setActiveTab} t={t} />}
          {activeTab === 'companion' && <AICompanion user={user} />}
          {activeTab === 'challenges' && <ChallengeTracker user={user} />}
          {activeTab === 'mood' && <MoodTracker />}
          {activeTab === 'journal' && <Journal />}
          {activeTab === 'tasks' && <TaskManager />}
          {activeTab === 'discovery' && <SelfDiscovery />}
          {activeTab === 'analytics' && <ProgressAnalytics />}
          {activeTab === 'settings' && (
            <Settings
              user={user}
              onUserUpdate={setUser}
              onDeleted={() => {
                setUser(null);
                setActiveTab('dashboard');
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
