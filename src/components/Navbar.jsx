import React from 'react';
import { LogOut, Menu, Sparkles, UserCheck } from 'lucide-react';

export function Navbar({ user, aiStatus, onToggleMenu, onLogout, t }) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm mobile-menu-btn"
            onClick={onToggleMenu}
            aria-label="Toggle navigation menu"
          >
            <Menu size={20} />
          </button>
          <div className="brand-mark">
            <span className="brand-orb">
              <Sparkles size={16} />
            </span>
            <span>{t.brand}</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {aiStatus && (
            <span className={`pill ${aiStatus.connected ? 'pill-teal' : 'pill-amber'}`} title={aiStatus.model}>
              {aiStatus.connected ? 'Live AI Connected' : 'Demo AI Mode'}
            </span>
          )}
          {user && (
            <span className="pill">
              <UserCheck size={13} />
              {user.preferredName || user.email}
            </span>
          )}
          {user && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onLogout}>
              <LogOut size={15} />
              <span className="hide-mobile">{t.nav.signOut}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
