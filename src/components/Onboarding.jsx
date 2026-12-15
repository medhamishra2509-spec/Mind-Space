import React, { useState } from 'react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { LANGUAGE_OPTIONS } from '../i18n/translations';

export const PERSONAL_GROWTH_GOALS = [
  'Emotional independence',
  'Overthinking management',
  'Building self-confidence',
  'Emotional regulation',
  'Improving concentration',
  'Better daily routines',
  'Self-awareness',
  'Building discipline',
  'Positive self-talk',
  'Improving relationships and communication',
];

const COMMON_CHALLENGES = [
  'Feeling overwhelmed by decisions',
  'Mental fatigue or burnout',
  'Comparing myself to others',
  'Difficulty staying consistent',
  'Trouble saying no / setting boundaries',
  'Procrastination or scattered focus',
  'Ruminating on conversations',
];

const AGE_RANGES = ['13-17', '18-24', '25-34', '35-44', '45-54', '55+'];
const COUNTRIES = [
  'United States',
  'Canada',
  'United Kingdom',
  'India',
  'Australia',
  'Germany',
  'France',
  'Other',
];

export function Onboarding({ user, onComplete }) {
  const [preferredName, setPreferredName] = useState(user?.preferredName || '');
  const [ageRange, setAgeRange] = useState(user?.ageRange || '25-34');
  const [country, setCountry] = useState(user?.country || 'United States');
  const [preferredLanguage, setPreferredLanguage] = useState(user?.preferredLanguage || 'en');
  const [goals, setGoals] = useState(
    user?.goals?.length ? user.goals : ['Overthinking management', 'Better daily routines']
  );
  const [challengesFaced, setChallengesFaced] = useState([]);
  const [customChallenge, setCustomChallenge] = useState('');
  const [dailyTimeMinutes, setDailyTimeMinutes] = useState(15);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function toggleItem(list, setList, value) {
    setList(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!preferredName.trim()) {
      setError('Please enter your preferred name.');
      return;
    }
    if (goals.length === 0) {
      setError('Please choose at least one personal growth goal.');
      return;
    }

    const allChallenges = [...challengesFaced];
    if (customChallenge.trim()) {
      allChallenges.push(customChallenge.trim());
    }

    setLoading(true);
    try {
      const res = await api.completeOnboarding({
        preferredName: preferredName.trim(),
        ageRange,
        country,
        preferredLanguage,
        goals,
        challengesFaced: allChallenges,
        dailyTimeMinutes,
      });
      onComplete(res.user);
    } catch (err) {
      setError(err.message || 'Could not save onboarding preferences.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-shell" style={{ padding: '2rem 1rem 4rem' }}>
      <div className="card fade-in" style={{ maxWidth: 780, width: '100%', margin: '0 auto', padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
          <span className="pill">
            <Sparkles size={13} /> Personalize Your Space
          </span>
        </div>
        <h1 style={{ fontSize: '1.8rem', marginBottom: '0.4rem' }}>Welcome to MindSpace</h1>
        <p className="muted" style={{ marginBottom: '1.5rem' }}>
          Tell us a little about what you want to grow toward. We never ask for sensitive medical information.
        </p>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: '1.25rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem' }}>
          <div className="grid-2">
            <div>
              <label className="field-label" htmlFor="ob-name">
                Preferred Name
              </label>
              <input
                id="ob-name"
                className="input"
                type="text"
                required
                placeholder="e.g., Alex"
                value={preferredName}
                onChange={(e) => setPreferredName(e.target.value)}
              />
            </div>

            <div>
              <label className="field-label" htmlFor="ob-age">
                Age Range
              </label>
              <select id="ob-age" className="select" value={ageRange} onChange={(e) => setAgeRange(e.target.value)}>
                {AGE_RANGES.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="ob-country">
                Country (for localized support resources)
              </label>
              <select id="ob-country" className="select" value={country} onChange={(e) => setCountry(e.target.value)}>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="ob-lang">
                Preferred Language
              </label>
              <select
                id="ob-lang"
                className="select"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
              >
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {ageRange === '13-17' && (
            <div className="alert alert-safety">
              Extra privacy protections are automatically enabled for younger users. MindSpace uses clear, supportive
              language and encourages involving a trusted adult or school counselor for difficult moments.
            </div>
          )}

          <div>
            <label className="field-label">Personal Growth Goals (select all that fit)</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
              {PERSONAL_GROWTH_GOALS.map((g) => {
                const active = goals.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    className={`chip-select ${active ? 'active' : ''}`}
                    onClick={() => toggleItem(goals, setGoals, g)}
                  >
                    {active && <Check size={14} />}
                    {g}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="field-label">Current Everyday Challenges (optional)</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.65rem' }}>
              {COMMON_CHALLENGES.map((c) => {
                const active = challengesFaced.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    className={`chip-select ${active ? 'active' : ''}`}
                    onClick={() => toggleItem(challengesFaced, setChallengesFaced, c)}
                  >
                    {active && <Check size={14} />}
                    {c}
                  </button>
                );
              })}
            </div>
            <input
              className="input"
              type="text"
              placeholder="Or add another focus area in your own words..."
              value={customChallenge}
              onChange={(e) => setCustomChallenge(e.target.value)}
            />
          </div>

          <div>
            <label className="field-label" htmlFor="ob-time">
              Daily Time You Can Dedicate: <strong>{dailyTimeMinutes} minutes/day</strong>
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {[5, 10, 15, 20, 30, 45].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  className={`chip-select ${dailyTimeMinutes === mins ? 'active' : ''}`}
                  onClick={() => setDailyTimeMinutes(mins)}
                >
                  {mins} min
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Personalizing...' : 'Enter My Dashboard'} <ArrowRight size={17} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
