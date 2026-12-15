import React, { useEffect, useState } from 'react';
import { Award, BarChart3, BookOpen, CalendarDays, Flame, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { BarSeriesChart, MoodTrendChart, ProgressRing } from './Charts';

export function ProgressAnalytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await api.getAnalytics();
        setData(res);
      } catch (err) {
        setError(err.message || 'Failed to load analytics.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return <div className="card muted">Calculating your personal progress...</div>;
  }
  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }
  if (!data) return null;

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 style={{ fontSize: '1.45rem', marginBottom: '0.2rem' }}>Progress &amp; Analytics</h1>
        <p className="subtle" style={{ margin: 0 }}>
          Celebrating steady effort and personal awareness — never compared or ranked against anyone else.
        </p>
      </div>

      {/* Top Monthly Activity Summary */}
      <div className="grid-4">
        <div className="card">
          <div className="subtle">30-Day Mood Check-Ins</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 700, marginTop: 6 }}>
            {data.monthlyActivity.moodCheckIns}
          </div>
          <div className="subtle" style={{ fontSize: '0.78rem', marginTop: 4 }}>Moments of awareness</div>
        </div>
        <div className="card">
          <div className="subtle">30-Day Tasks Completed</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 700, marginTop: 6 }}>
            {data.monthlyActivity.tasksCompleted}
          </div>
          <div className="subtle" style={{ fontSize: '0.78rem', marginTop: 4 }}>Intentional actions</div>
        </div>
        <div className="card">
          <div className="subtle">Journaling Frequency</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 700, marginTop: 6 }}>
            {data.journalingFrequency.last30Days} <span className="subtle" style={{ fontSize: '0.85rem' }}>/ 30d</span>
          </div>
          <div className="subtle" style={{ fontSize: '0.78rem', marginTop: 4 }}>
            {data.journalingFrequency.totalEntries} total entries
          </div>
        </div>
        <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem' }}>
          <div>
            <div className="subtle">Challenge Completion</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: 4 }}>
              {data.challengeSummary.completedChallengeTasks} / {data.challengeSummary.totalChallengeTasks}
            </div>
            <div className="subtle" style={{ fontSize: '0.78rem' }}>
              {data.challengeSummary.completedChallenges} finished
            </div>
          </div>
          <ProgressRing value={data.challengeSummary.completionPct} size={64} stroke={6} />
        </div>
      </div>

      {/* Charts */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <BarChart3 size={18} color="var(--accent-lavender)" /> Daily Task Completion (14 Days)
            </h2>
          </div>
          <BarSeriesChart items={data.taskSeries} labelKey="date" valueKey="pct" height={165} />
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <CalendarDays size={18} color="var(--accent-teal)" /> Weekly Consistency (Last 4 Weeks)
            </h2>
          </div>
          <BarSeriesChart items={data.weeklyConsistency} labelKey="label" valueKey="pct" height={165} />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Sparkles size={18} color="var(--accent-lavender)" /> 30-Day Mood History
          </h2>
          <span className="subtle">Self-reported wellness rhythm (non-clinical)</span>
        </div>
        <MoodTrendChart points={data.moodHistory} height={190} />
      </div>

      {/* Personal Milestones */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Award size={18} color="var(--accent-amber)" /> Personal Milestones
          </h2>
          <span className="pill">
            <Flame size={13} /> Progress, not perfection
          </span>
        </div>
        <div className="grid-3">
          {data.milestones.map((ms) => (
            <div
              key={ms.id}
              className="alert"
              style={{
                borderColor: ms.achieved ? 'rgba(111, 209, 196, 0.45)' : undefined,
                background: ms.achieved ? 'rgba(111, 209, 196, 0.08)' : undefined,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <strong style={{ fontSize: '0.94rem' }}>{ms.title}</strong>
                <span className={`pill ${ms.achieved ? 'pill-teal' : ''}`} style={{ fontSize: '0.72rem' }}>
                  {ms.achieved ? 'Reached' : ms.progress}
                </span>
              </div>
              <p className="subtle" style={{ margin: 0, fontSize: '0.82rem' }}>{ms.description}</p>
            </div>
          ))}
        </div>
      </div>

      {Object.keys(data.journalingFrequency.byType || {}).length > 0 && (
        <div className="card">
          <h2 className="card-title" style={{ marginBottom: '0.75rem' }}>
            <BookOpen size={17} color="var(--accent-lavender)" /> Journal Modes Used (Last 30 Days)
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {Object.entries(data.journalingFrequency.byType).map(([type, count]) => (
              <span key={type} className="pill">
                {type.replaceAll('_', ' ')}: {count}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
