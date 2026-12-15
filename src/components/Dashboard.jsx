import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  Flame,
  MessageSquareHeart,
  PenLine,
  Smile,
  Sparkles,
  Target,
} from 'lucide-react';
import { api } from '../services/api';
import { ProgressRing, getMoodColor } from './Charts';

function getGreeting(t) {
  const hour = new Date().getHours();
  if (hour < 12) return t.greetings.morning;
  if (hour < 18) return t.greetings.afternoon;
  return t.greetings.evening;
}

function buildMonthGrid(yearMonth) {
  const [y, m] = yearMonth.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const startWeekday = first.getUTCDay();
  const cells = [];
  for (let i = 0; i < startWeekday; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    const mm = String(m).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    cells.push(`${y}-${mm}-${dd}`);
  }
  return cells;
}

export function Dashboard({ user, onNavigate, t }) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [calendarMonth, setCalendarMonth] = useState(todayStr.slice(0, 7));
  const [data, setData] = useState(null);
  const [reflectionText, setReflectionText] = useState('');
  const [savingReflection, setSavingReflection] = useState(false);
  const [reflectionSavedMsg, setReflectionSavedMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadDashboard(targetDate) {
    setLoading(true);
    setError('');
    try {
      const res = await api.getDashboard(targetDate);
      setData(res);
      setReflectionText(res.dailyReflection || '');
    } catch (err) {
      setError(err.message || 'Could not load dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard(selectedDate);
  }, [selectedDate]);

  async function handleToggleTask(task) {
    try {
      await api.updateTask(task.id, { completed: !task.completed });
      await loadDashboard(selectedDate);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCompleteChallengeTask(challengeId, taskId) {
    try {
      await api.updateChallengeTask(challengeId, taskId, { action: 'completed' });
      await loadDashboard(selectedDate);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSaveReflection(e) {
    e.preventDefault();
    setSavingReflection(true);
    setReflectionSavedMsg('');
    try {
      await api.saveDailyReflection({ date: selectedDate, content: reflectionText });
      setReflectionSavedMsg('Saved');
      await loadDashboard(selectedDate);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingReflection(false);
    }
  }

  function shiftMonth(delta) {
    const [y, m] = calendarMonth.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    setCalendarMonth(d.toISOString().slice(0, 7));
  }

  const greetingName = user?.preferredName || 'friend';
  const monthCells = buildMonthGrid(calendarMonth);
  const activeDatesSet = new Set(data?.activeDates || []);
  const primaryChallenge = data?.activeChallenges?.[0] || null;

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Welcome Banner */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <span className="pill" style={{ marginBottom: '0.5rem' }}>
            <Sparkles size={13} /> {selectedDate === todayStr ? 'Today' : `Viewing ${selectedDate}`}
          </span>
          <h1 style={{ fontSize: 'clamp(1.35rem, 2.5vw, 1.85rem)', marginBottom: '0.25rem' }}>
            {getGreeting(t)}, {greetingName}. {t.greetings.subtext}
          </h1>
          <p className="subtle" style={{ margin: 0 }}>
            {user?.goals?.length > 0
              ? `Current focus: ${user.goals.slice(0, 3).join(' • ')}`
              : 'Every calm check-in counts — missed days never erase your progress.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('companion')}>
            <MessageSquareHeart size={16} /> Talk to AI Companion
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('mood')}>
            <Smile size={16} /> Log Mood
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading && !data ? (
        <div className="card muted">Loading your personal wellness overview...</div>
      ) : (
        <>
          {/* Top Metrics */}
          <div className="grid-4">
            <div className="card">
              <div className="subtle">Mood ({selectedDate === todayStr ? 'Today' : selectedDate})</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 700, marginTop: 6, color: data?.todayMood ? getMoodColor(data.todayMood.mood) : 'var(--text-primary)' }}>
                {data?.todayMood ? data.todayMood.mood : 'Not logged yet'}
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ paddingLeft: 0, marginTop: 6, color: 'var(--accent-lavender)' }}
                onClick={() => onNavigate('mood')}
              >
                {data?.todayMood ? 'Add another check-in' : 'Record how you feel'}
              </button>
            </div>

            <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
              <div>
                <div className="subtle">Daily Tasks</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 700, marginTop: 6 }}>
                  {data?.tasksOnDate?.filter((x) => x.completed).length || 0} / {data?.tasksOnDate?.length || 0}
                </div>
                <div className="subtle" style={{ fontSize: '0.78rem', marginTop: 4 }}>Gentle daily steps</div>
              </div>
              <ProgressRing value={data?.taskCompletionPct || 0} size={66} stroke={6} />
            </div>

            <div className="card">
              <div className="subtle">Consistency Rhythm</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 700, marginTop: 6, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Flame size={20} color="var(--accent-amber)" />
                {data?.streak || 0} {data?.streak === 1 ? 'day' : 'days'}
              </div>
              <div className="subtle" style={{ fontSize: '0.78rem', marginTop: 4 }}>
                {data?.activeDatesCount || 0} total check-in days — no pressure on rest days
              </div>
            </div>

            <div className="card">
              <div className="subtle">Completed Activities</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 700, marginTop: 6 }}>
                {data?.completedActivitiesTotal || 0}
              </div>
              <div className="subtle" style={{ fontSize: '0.78rem', marginTop: 4 }}>
                {data?.journalCount || 0} journals &bull; {data?.discoveryCount || 0} insights
              </div>
            </div>
          </div>

          <div className="grid-2">
            {/* Today's Tasks */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <Target size={18} color="var(--accent-lavender)" /> Tasks for {selectedDate}
                </h2>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('tasks')}>
                  Manage Tasks
                </button>
              </div>
              {data?.tasksOnDate?.length === 0 ? (
                <div className="alert">
                  <p className="muted" style={{ margin: '0 0 0.6rem' }}>
                    No tasks scheduled for {selectedDate}. Rest or add a small intentional step.
                  </p>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('tasks')}>
                    Add a Task
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {data.tasksOnDate.map((task) => (
                    <div
                      key={task.id}
                      className="alert"
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '0.7rem',
                        cursor: 'pointer',
                        opacity: task.completed ? 0.72 : 1,
                      }}
                      onClick={() => handleToggleTask(task)}
                    >
                      {task.completed ? (
                        <CheckCircle2 size={18} color="var(--accent-teal)" style={{ marginTop: 2, flexShrink: 0 }} />
                      ) : (
                        <Circle size={18} color="var(--text-muted)" style={{ marginTop: 2, flexShrink: 0 }} />
                      )}
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 500, textDecoration: task.completed ? 'line-through' : 'none' }}>
                          {task.title}
                        </div>
                        {task.explanation && <div className="subtle" style={{ fontSize: '0.82rem' }}>{task.explanation}</div>}
                      </div>
                      <span className="pill" style={{ fontSize: '0.72rem' }}>{task.estimated_minutes}m</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Active Challenge Preview */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <Flame size={18} color="var(--accent-amber)" /> Daily Challenge
                </h2>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('challenges')}>
                  All Challenges
                </button>
              </div>
              {primaryChallenge ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{primaryChallenge.title}</div>
                      <div className="subtle">{primaryChallenge.goal_category}</div>
                    </div>
                    <span className="pill pill-teal">{primaryChallenge.completionPct}%</span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${primaryChallenge.completionPct}%` }} />
                  </div>
                  {primaryChallenge.nextTask && (
                    <div className="alert">
                      <div className="subtle" style={{ fontSize: '0.78rem' }}>
                        Day {primaryChallenge.nextTask.day_number} of {primaryChallenge.totalDays} &bull; {primaryChallenge.nextTask.estimated_minutes} mins
                      </div>
                      <div style={{ fontWeight: 600, margin: '0.25rem 0' }}>{primaryChallenge.nextTask.title}</div>
                      <p className="muted" style={{ fontSize: '0.86rem', margin: '0 0 0.75rem' }}>
                        {primaryChallenge.nextTask.explanation}
                      </p>
                      {primaryChallenge.nextTask.status === 'pending' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleCompleteChallengeTask(primaryChallenge.id, primaryChallenge.nextTask.id)}
                        >
                          Mark Challenge Step Complete
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="alert">
                  <p className="muted" style={{ margin: '0 0 0.7rem' }}>
                    You don&apos;t have an active challenge right now. Generate a tailored 7-day or 14-day journey whenever you feel ready.
                  </p>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('challenges')}>
                    Create AI Challenge
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid-2">
            {/* Weekly Mood Overview & Calendar Navigator */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <Calendar size={18} color="var(--accent-lavender)" /> History Calendar &amp; Weekly Mood
                </h2>
                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => shiftMonth(-1)}>
                    &lsaquo;
                  </button>
                  <span className="subtle" style={{ alignSelf: 'center', fontWeight: 600 }}>{calendarMonth}</span>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => shiftMonth(1)}>
                    &rsaquo;
                  </button>
                </div>
              </div>

              {/* Weekly Mood Strip */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '0.4rem', marginBottom: '1rem' }}>
                {(data?.weeklyOverview || []).map((day) => (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => setSelectedDate(day.date)}
                    className="alert"
                    style={{
                      padding: '0.5rem 0.25rem',
                      textAlign: 'center',
                      cursor: 'pointer',
                      borderColor: day.date === selectedDate ? 'var(--accent-violet)' : undefined,
                    }}
                  >
                    <div className="subtle" style={{ fontSize: '0.7rem' }}>{day.date.slice(5)}</div>
                    <div
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        margin: '6px auto 4px',
                        background: day.mood ? getMoodColor(day.mood) : 'rgba(184,165,232,0.16)',
                      }}
                    />
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {day.mood || '—'}
                    </div>
                  </button>
                ))}
              </div>

              {/* Month Calendar to navigate previous days */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '0.3rem', textAlign: 'center' }}>
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((wd, idx) => (
                  <div key={`${wd}-${idx}`} className="subtle" style={{ fontSize: '0.72rem', paddingBottom: 4 }}>
                    {wd}
                  </div>
                ))}
                {monthCells.map((cellDate, idx) => {
                  if (!cellDate) return <div key={`empty-${idx}`} />;
                  const isSelected = cellDate === selectedDate;
                  const hasActivity = activeDatesSet.has(cellDate);
                  return (
                    <button
                      key={cellDate}
                      type="button"
                      onClick={() => setSelectedDate(cellDate)}
                      style={{
                        padding: '0.4rem 0',
                        borderRadius: 10,
                        border: isSelected ? '1px solid var(--accent-violet)' : '1px solid transparent',
                        background: isSelected
                          ? 'rgba(139, 111, 232, 0.28)'
                          : hasActivity
                          ? 'rgba(111, 209, 196, 0.14)'
                          : 'transparent',
                        cursor: 'pointer',
                        fontSize: '0.8rem',
                        color: cellDate === todayStr ? 'var(--accent-lavender)' : 'var(--text-primary)',
                        fontWeight: cellDate === todayStr || isSelected ? 700 : 400,
                      }}
                    >
                      {Number(cellDate.slice(-2))}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Daily Reflection */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <PenLine size={18} color="var(--accent-lavender)" /> Daily Reflection ({selectedDate})
                </h2>
                {reflectionSavedMsg && <span className="pill pill-teal">{reflectionSavedMsg}</span>}
              </div>
              <form onSubmit={handleSaveReflection} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <textarea
                  className="textarea"
                  rows={6}
                  placeholder="What stayed on your mind today? What felt supportive or worth remembering?"
                  value={reflectionText}
                  onChange={(e) => setReflectionText(e.target.value)}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span className="subtle">Private to your account</span>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={savingReflection}>
                    {savingReflection ? 'Saving...' : 'Save Reflection'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
