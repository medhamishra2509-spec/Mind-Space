import React from 'react';
import {
  BarChart3,
  BookLock,
  CheckSquare,
  Compass,
  Flame,
  LayoutDashboard,
  MessageSquareHeart,
  Settings as SettingsIcon,
  Smile,
} from 'lucide-react';

export function Sidebar({ activeTab, onSelectTab, isOpen, onClose, t }) {
  const navItems = [
    { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { id: 'companion', label: t.nav.companion, icon: MessageSquareHeart },
    { id: 'challenges', label: t.nav.challenges, icon: Flame },
    { id: 'mood', label: t.nav.mood, icon: Smile },
    { id: 'journal', label: t.nav.journal, icon: BookLock },
    { id: 'tasks', label: t.nav.tasks, icon: CheckSquare },
    { id: 'discovery', label: t.nav.discovery, icon: Compass },
    { id: 'analytics', label: t.nav.analytics, icon: BarChart3 },
    { id: 'settings', label: t.nav.settings, icon: SettingsIcon },
  ];

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            className={`sidebar-link ${activeTab === item.id ? 'active' : ''}`}
            onClick={() => {
              onSelectTab(item.id);
              onClose();
            }}
          >
            <Icon size={18} />
            <span>{item.label}</span>
          </button>
        );
      })}
    </aside>
  );
}
