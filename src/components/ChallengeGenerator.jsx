import React, { useState } from 'react';
import { Flame, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { PERSONAL_GROWTH_GOALS } from './Onboarding';

export function ChallengeGenerator({ user, onCreated }) {
  const [goalCategory, setGoalCategory] = useState(user?.goals?.[0] || PERSONAL_GROWTH_GOALS[0]);
  const [durationPreset, setDurationPreset] = useState('7');
  const [customDays, setCustomDays] = useState('10');
  const [customFocus, setCustomFocus] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleGenerate(e) {
    e.preventDefault();
    setError('');
    const days = durationPreset === 'custom' ? Number(customDays) : Number(durationPreset);
    if (!Number.isFinite(days) || days < 3 || days > 60) {
      setError('Please choose a challenge duration between 3 and 60 days.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.generateChallenge({
        goalCategory,
        durationDays: days,
        customFocus: customFocus.trim(),
      });
      setCustomFocus('');
      onCreated(res.challenge);
    } catch (err) {
      setError(err.message || 'Could not generate challenge.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">
          <Sparkles size={18} color="var(--accent-lavender)" /> AI-Personalized Challenge Generator
        </h2>
        <span className="pill">Safe &amp; Achievable</span>
      </div>
      <p className="muted" style={{ fontSize: '0.9rem', marginBottom: '1rem' }}>
        Create a structured personal growth challenge tailored to your goals. Challenges avoid extreme habits and adapt to your pace.
      </p>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleGenerate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div className="grid-2">
          <div>
            <label className="field-label" htmlFor="cg-goal">
              Personal Growth Goal
            </label>
            <select
              id="cg-goal"
              className="select"
              value={goalCategory}
              onChange={(e) => setGoalCategory(e.target.value)}
            >
              {PERSONAL_GROWTH_GOALS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="field-label">Duration</label>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              {['7', '14', '21', '30', 'custom'].map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`chip-select ${durationPreset === d ? 'active' : ''}`}
                  onClick={() => setDurationPreset(d)}
                >
                  {d === 'custom' ? 'Custom' : `${d} days`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {durationPreset === 'custom' && (
          <div style={{ maxWidth: 220 }}>
            <label className="field-label" htmlFor="cg-custom-days">
              Custom Days (3–60)
            </label>
            <input
              id="cg-custom-days"
              className="input"
              type="number"
              min={3}
              max={60}
              value={customDays}
              onChange={(e) => setCustomDays(e.target.value)}
            />
          </div>
        )}

        <div>
          <label className="field-label" htmlFor="cg-focus">
            Optional Specific Focus (e.g., &ldquo;Enjoying quiet evenings alone&rdquo; or &ldquo;Studying without phone distractions&rdquo;)
          </label>
          <input
            id="cg-focus"
            className="input"
            type="text"
            placeholder="Describe what you'd like to practice..."
            value={customFocus}
            onChange={(e) => setCustomFocus(e.target.value)}
          />
        </div>

        <div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            <Flame size={16} />
            {loading ? 'Creating Personalized Plan...' : 'Generate & Start Challenge'}
          </button>
        </div>
      </form>
    </div>
  );
}
