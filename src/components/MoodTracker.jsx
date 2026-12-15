import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Plus, Smile, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { MoodTrendChart, getMoodColor } from './Charts';

const MOOD_OPTIONS = [
  'Happy',
  'Calm',
  'Motivated',
  'Neutral',
  'Sad',
  'Anxious',
  'Frustrated',
  'Overwhelmed',
  'Irritated',
];

const CONTRIBUTING_FACTORS = [
  'Sleep & Rest',
  'Work / Study',
  'Relationships',
  'Overthinking',
  'Physical Movement',
  'Social Media / News',
  'Alone Time',
  'Health & Energy',
];

const HELPFUL_ACTIVITIES = [
  'Deep Breathing',
  'Walking Outside',
  'Journaling',
  'Talking to Someone',
  'Screen Break',
  'Music / Quiet Time',
  'Completing a Small Task',
];

export function MoodTracker() {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(todayStr);
  const [mood, setMood] = useState('Calm');
  const [intensity, setIntensity] = useState(3);
  const [notes, setNotes] = useState('');
  const [factors, setFactors] = useState([]);
  const [helpfulActivities, setHelpfulActivities] = useState([]);
  const [entries, setEntries] = useState([]);
  const [patterns, setPatterns] = useState(null);
  const [chartRange, setChartRange] = useState('weekly');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function loadMoods() {
    setLoading(true);
    setError('');
    try {
      const res = await api.getMoods();
      setEntries(res.entries || []);
      setPatterns(res.patterns || null);
    } catch (err) {
      setError(err.message || 'Could not load mood entries.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMoods();
  }, []);

  function toggle(list, setList, val) {
    setList(list.includes(val) ? list.filter((i) => i !== val) : [...list, val]);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.createMood({
        date,
        mood,
        intensity,
        notes,
        factors,
        helpfulActivities,
      });
      setNotes('');
      setFactors([]);
      setHelpfulActivities([]);
      await loadMoods();
    } catch (err) {
      setError(err.message || 'Could not save mood.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteMood(id);
      await loadMoods();
    } catch (err) {
      setError(err.message);
    }
  }

  const chartPoints = useMemo(() => {
    const days = chartRange === 'weekly' ? 7 : 30;
    const base = new Date(`${todayStr}T00:00:00Z`);
    const pts = [];
    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date(base);
      d.setUTCDate(base.getUTCDate() - i);
      const dateKey = d.toISOString().slice(0, 10);
      const dayEntries = entries.filter((e) => e.date === dateKey);
      const avg =
        dayEntries.length > 0
          ? Number(
              (dayEntries.reduce((sum, e) => sum + (e.wellnessScore || 3), 0) / dayEntries.length).toFixed(2)
            )
          : null;
      pts.push({ date: dateKey, score: avg, mood: dayEntries[0]?.mood || null });
    }
    return pts;
  }, [entries, chartRange, todayStr]);

  const calendarDays = useMemo(() => {
    const base = new Date(`${todayStr}T00:00:00Z`);
    const days = [];
    for (let i = 27; i >= 0; i -= 1) {
      const d = new Date(base);
      d.setUTCDate(base.getUTCDate() - i);
      const dateKey = d.toISOString().slice(0, 10);
      const latest = entries.find((e) => e.date === dateKey);
      days.push({ date: dateKey, mood: latest?.mood || null });
    }
    return days;
  }, [entries, todayStr]);

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 style={{ fontSize: '1.45rem', marginBottom: '0.2rem' }}>Daily Mood Tracker</h1>
        <p className="subtle" style={{ margin: 0 }}>
          Observe emotional patterns gently over time. Mood trends are personal reflections, never medical diagnoses.
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Log Mood Form */}
        <form onSubmit={handleSubmit} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <h2 className="card-title">
              <Smile size={18} color="var(--accent-lavender)" /> Check In With Yourself
            </h2>
            <input
              type="date"
              className="input"
              style={{ width: 'auto', padding: '0.35rem 0.6rem', fontSize: '0.84rem' }}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div>
            <label className="field-label">How are you feeling?</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {MOOD_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`chip-select ${mood === opt ? 'active' : ''}`}
                  onClick={() => setMood(opt)}
                >
                  <span
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: '50%',
                      background: getMoodColor(opt),
                    }}
                  />
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="mood-intensity">
              Emotional Intensity: <strong>{intensity} / 5</strong>
            </label>
            <input
              id="mood-intensity"
              type="range"
              min={1}
              max={5}
              value={intensity}
              onChange={(e) => setIntensity(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--accent-violet)' }}
            />
          </div>

          <div>
            <label className="field-label">Possible Contributing Factors (optional)</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.42rem' }}>
              {CONTRIBUTING_FACTORS.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`chip-select ${factors.includes(f) ? 'active' : ''}`}
                  onClick={() => toggle(factors, setFactors, f)}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="field-label">What Helped You Feel Steadier? (optional)</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.42rem' }}>
              {HELPFUL_ACTIVITIES.map((h) => (
                <button
                  key={h}
                  type="button"
                  className={`chip-select ${helpfulActivities.includes(h) ? 'active' : ''}`}
                  onClick={() => toggle(helpfulActivities, setHelpfulActivities, h)}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="mood-notes">
              Optional Notes
            </label>
            <textarea
              id="mood-notes"
              className="textarea"
              rows={3}
              placeholder="Add any context you'd like to remember..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Plus size={16} /> {saving ? 'Saving...' : 'Save Mood Check-In'}
          </button>
        </form>

        {/* Charts & Patterns */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Mood Trend</h2>
              <div style={{ display: 'flex', gap: '0.35rem' }}>
                <button
                  type="button"
                  className={`chip-select ${chartRange === 'weekly' ? 'active' : ''}`}
                  onClick={() => setChartRange('weekly')}
                  style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem' }}
                >
                  Weekly
                </button>
                <button
                  type="button"
                  className={`chip-select ${chartRange === 'monthly' ? 'active' : ''}`}
                  onClick={() => setChartRange('monthly')}
                  style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem' }}
                >
                  Monthly
                </button>
              </div>
            </div>
            <MoodTrendChart points={chartPoints} />
          </div>

          {/* 28-day Mood Calendar */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Calendar size={17} color="var(--accent-lavender)" /> 28-Day Mood Calendar
              </h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '0.45rem' }}>
              {calendarDays.map((day) => (
                <div
                  key={day.date}
                  className="alert"
                  style={{ padding: '0.45rem 0.25rem', textAlign: 'center' }}
                  title={`${day.date}: ${day.mood || 'No check-in'}`}
                >
                  <div className="subtle" style={{ fontSize: '0.68rem' }}>{day.date.slice(8)}</div>
                  <div
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      margin: '4px auto 0',
                      background: day.mood ? getMoodColor(day.mood) : 'rgba(184,165,232,0.14)',
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Personal Mood Patterns */}
          {patterns && (
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: '0.6rem' }}>Personal Patterns (Non-Clinical)</h3>
              <div className="muted" style={{ fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <div>Total check-ins recorded: <strong>{patterns.totalCheckIns}</strong></div>
                <div>Most common mood logged: <strong>{patterns.mostFrequentMood || '—'}</strong></div>
                <div>
                  Frequent factors:{' '}
                  <strong>
                    {patterns.topContributingFactors?.length > 0
                      ? patterns.topContributingFactors.map((f) => `${f.name} (${f.count})`).join(', ')
                      : 'Add factors to uncover patterns'}
                  </strong>
                </div>
                <div>
                  Most helpful activities:{' '}
                  <strong>
                    {patterns.topHelpfulActivities?.length > 0
                      ? patterns.topHelpfulActivities.map((a) => `${a.name} (${a.count})`).join(', ')
                      : 'Track helpful activities to see what supports you'}
                  </strong>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Entries */}
      <div className="card">
        <h2 className="card-title" style={{ marginBottom: '0.85rem' }}>Recent Mood History</h2>
        {loading ? (
          <div className="subtle">Loading mood history...</div>
        ) : entries.length === 0 ? (
          <div className="subtle">No mood entries yet. Use the form above to record your first check-in.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {entries.slice(0, 12).map((entry) => (
              <div key={entry.id} className="alert" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, color: getMoodColor(entry.mood) }}>{entry.mood}</span>
                    <span className="pill" style={{ fontSize: '0.72rem' }}>Intensity {entry.intensity}/5</span>
                    <span className="subtle">{entry.date}</span>
                  </div>
                  {entry.notes && <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.88rem' }}>{entry.notes}</p>}
                  {(entry.factors?.length > 0 || entry.helpfulActivities?.length > 0) && (
                    <div className="subtle" style={{ marginTop: 4, fontSize: '0.8rem' }}>
                      {entry.factors?.length > 0 && `Factors: ${entry.factors.join(', ')}`}
                      {entry.factors?.length > 0 && entry.helpfulActivities?.length > 0 && ' • '}
                      {entry.helpfulActivities?.length > 0 && `Helped: ${entry.helpfulActivities.join(', ')}`}
                    </div>
                  )}
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleDelete(entry.id)} aria-label="Delete mood entry">
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
