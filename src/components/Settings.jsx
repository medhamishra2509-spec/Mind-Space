import React, { useState } from 'react';
import { Check, Download, Shield, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import { PERSONAL_GROWTH_GOALS } from './Onboarding';

export function Settings({ user, onUserUpdate, onDeleted }) {
  const [preferredName, setPreferredName] = useState(user.preferredName || '');
  const [ageRange, setAgeRange] = useState(user.ageRange || '25-34');
  const [country, setCountry] = useState(user.country || 'United States');
  const [preferredLanguage, setPreferredLanguage] = useState(user.preferredLanguage || 'en');
  const [goals, setGoals] = useState(user.goals || []);
  const [dailyTimeMinutes, setDailyTimeMinutes] = useState(user.dailyTimeMinutes || 15);
  const [theme, setTheme] = useState(user.theme || 'dark-plum');
  const [notificationsEnabled, setNotificationsEnabled] = useState(Boolean(user.notificationsEnabled));
  const [aiMemoryEnabled, setAiMemoryEnabled] = useState(Boolean(user.aiMemoryEnabled));
  const [privacyHideSensitivePreview, setPrivacyHideSensitivePreview] = useState(
    Boolean(user.privacyHideSensitivePreview)
  );

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  function toggleGoal(g) {
    setGoals((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSavedMsg('');
    try {
      const res = await api.updateSettings({
        preferredName: preferredName.trim(),
        ageRange,
        country,
        preferredLanguage,
        goals,
        dailyTimeMinutes,
        theme,
        notificationsEnabled,
        aiMemoryEnabled,
        privacyHideSensitivePreview,
      });
      onUserUpdate(res.user);
      setSavedMsg('Preferences saved');
    } catch (err) {
      setError(err.message || 'Could not update settings.');
    } finally {
      setSaving(false);
    }
  }

  async function handleExport() {
    try {
      const bundle = await api.exportData();
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mindspace-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || 'Could not export data.');
    }
  }

  async function handleDeleteAccount() {
    try {
      await api.deleteAccount();
      onDeleted();
    } catch (err) {
      setError(err.message || 'Could not delete account.');
    }
  }

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 style={{ fontSize: '1.45rem', marginBottom: '0.2rem' }}>Settings &amp; Privacy</h1>
        <p className="subtle" style={{ margin: 0 }}>
          Manage your profile, language, visual theme, AI personalization, and personal data ownership.
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {savedMsg && <div className="pill pill-teal" style={{ alignSelf: 'flex-start' }}>{savedMsg}</div>}

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h2 className="card-title">Profile &amp; Localization</h2>
          <div className="grid-2">
            <div>
              <label className="field-label" htmlFor="set-name">Preferred Name</label>
              <input
                id="set-name"
                className="input"
                type="text"
                value={preferredName}
                onChange={(e) => setPreferredName(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="set-lang">Preferred Language</label>
              <select
                id="set-lang"
                className="select"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
              >
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l.code} value={l.code}>{l.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="set-country">Country (Crisis Directory Localization)</label>
              <input
                id="set-country"
                className="input"
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="set-age">Age Range</label>
              <select id="set-age" className="select" value={ageRange} onChange={(e) => setAgeRange(e.target.value)}>
                {['13-17', '18-24', '25-34', '35-44', '45-54', '55+'].map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="field-label">Personal Growth Goals</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {PERSONAL_GROWTH_GOALS.map((g) => {
                const active = goals.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    className={`chip-select ${active ? 'active' : ''}`}
                    onClick={() => toggleGoal(g)}
                  >
                    {active && <Check size={14} />}
                    {g}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="set-time">Daily Time Budget (minutes)</label>
            <input
              id="set-time"
              className="input"
              style={{ maxWidth: 160 }}
              type="number"
              min={5}
              max={120}
              value={dailyTimeMinutes}
              onChange={(e) => setDailyTimeMinutes(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h2 className="card-title">Theme, Notifications &amp; Privacy</h2>

          <div>
            <label className="field-label">Theme Selection</label>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              {[
                { id: 'dark-plum', label: 'Dark Plum (Default)' },
                { id: 'deep-navy', label: 'Deep Navy' },
                { id: 'lavender-light', label: 'Soft Lavender Light' },
              ].map((th) => (
                <button
                  key={th.id}
                  type="button"
                  className={`chip-select ${theme === th.id ? 'active' : ''}`}
                  onClick={() => setTheme(th.id)}
                >
                  {th.label}
                </button>
              ))}
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={(e) => setNotificationsEnabled(e.target.checked)}
            />
            <span>Enable gentle daily check-in reminders</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={aiMemoryEnabled}
              onChange={(e) => setAiMemoryEnabled(e.target.checked)}
            />
            <span>Allow AI Wellness Companion to reference my selected personal growth goals</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={privacyHideSensitivePreview}
              onChange={(e) => setPrivacyHideSensitivePreview(e.target.checked)}
            />
            <span>Extra privacy protection mode</span>
          </label>

          <div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save All Settings'}
            </button>
          </div>
        </div>
      </form>

      {/* Data Ownership */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <h2 className="card-title">
          <Shield size={18} color="var(--accent-teal)" /> Data Export &amp; Account Deletion
        </h2>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={handleExport}>
            <Download size={16} /> Export My Data (JSON)
          </button>
          {!confirmDelete ? (
            <button type="button" className="btn btn-danger" onClick={() => setConfirmDelete(true)}>
              <Trash2 size={16} /> Delete Account
            </button>
          ) : (
            <div className="alert alert-error" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <span>This permanently deletes all your moods, journals, challenges, and tasks.</span>
              <button type="button" className="btn btn-danger btn-sm" onClick={handleDeleteAccount}>
                Yes, Permanently Delete
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirmDelete(false)}>
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
