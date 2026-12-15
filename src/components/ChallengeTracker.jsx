import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Pause,
  Play,
  RefreshCw,
  SkipForward,
  Trash2,
  Trophy,
} from 'lucide-react';
import { api } from '../services/api';
import { ChallengeGenerator } from './ChallengeGenerator';

export function ChallengeTracker({ user }) {
  const [challenges, setChallenges] = useState([]);
  const [aiStatus, setAiStatus] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [reflectionDrafts, setReflectionDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadChallenges() {
    setLoading(true);
    setError('');
    try {
      const res = await api.getChallenges();
      setChallenges(res.challenges || []);
      setAiStatus(res.aiStatus);
      if (!selectedId && res.challenges?.length > 0) {
        setSelectedId(res.challenges[0].id);
      }
    } catch (err) {
      setError(err.message || 'Could not load challenges.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadChallenges();
  }, []);

  function updateLocalChallenge(updated) {
    setChallenges((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  }

  async function handleStatusChange(id, status) {
    try {
      const res = await api.updateChallengeStatus(id, status);
      updateLocalChallenge(res.challenge);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleTaskAction(challengeId, taskId, action) {
    try {
      const res = await api.updateChallengeTask(challengeId, taskId, {
        action,
        userReflection: reflectionDrafts[taskId],
      });
      updateLocalChallenge(res.challenge);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteChallenge(id);
      const remaining = challenges.filter((c) => c.id !== id);
      setChallenges(remaining);
      if (selectedId === id) {
        setSelectedId(remaining[0]?.id || null);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  const filtered =
    filterStatus === 'all' ? challenges : challenges.filter((c) => c.status === filterStatus);
  const activeDetail = challenges.find((c) => c.id === selectedId) || filtered[0] || null;

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', marginBottom: '0.2rem' }}>Personalized Challenges</h1>
          <p className="subtle" style={{ margin: 0 }}>
            Build lasting habits through small, supportive daily practices — pause or adjust anytime.
          </p>
        </div>
        {aiStatus && (
          <span className={`pill ${aiStatus.connected ? 'pill-teal' : 'pill-amber'}`}>
            {aiStatus.connected ? 'Live AI Generator' : 'Demo Challenge Engine'}
          </span>
        )}
      </div>

      <ChallengeGenerator
        user={user}
        onCreated={(created) => {
          setChallenges((prev) => [created, ...prev]);
          setSelectedId(created.id);
        }}
      />

      {error && <div className="alert alert-error">{error}</div>}

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        {['all', 'active', 'paused', 'completed'].map((st) => (
          <button
            key={st}
            type="button"
            className={`chip-select ${filterStatus === st ? 'active' : ''}`}
            onClick={() => setFilterStatus(st)}
          >
            {st.charAt(0).toUpperCase() + st.slice(1)} (
            {st === 'all' ? challenges.length : challenges.filter((c) => c.status === st).length})
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card muted">Loading challenges...</div>
      ) : filtered.length === 0 ? (
        <div className="card muted">
          No challenges in this view yet. Use the generator above to start a personalized 7, 14, 21, or 30-day journey.
        </div>
      ) : (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          {/* Challenge List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {filtered.map((ch) => (
              <div
                key={ch.id}
                className="card card-interactive"
                style={{
                  cursor: 'pointer',
                  borderColor: activeDetail?.id === ch.id ? 'var(--accent-violet)' : undefined,
                }}
                onClick={() => setSelectedId(ch.id)}
              >
                <div className="card-header" style={{ marginBottom: '0.5rem' }}>
                  <span className={`pill ${ch.status === 'completed' ? 'pill-teal' : ch.status === 'paused' ? 'pill-amber' : ''}`}>
                    {ch.status === 'completed' && <Trophy size={12} />}
                    {ch.status.toUpperCase()}
                  </span>
                  <span className="subtle">{ch.duration_days} days</span>
                </div>
                <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{ch.title}</div>
                <div className="subtle" style={{ marginBottom: '0.75rem' }}>{ch.goal_category}</div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${ch.completionPct}%` }} />
                </div>
                <div className="subtle" style={{ marginTop: 6, fontSize: '0.8rem' }}>
                  {ch.completedDays} of {ch.totalDays} tasks completed ({ch.completionPct}%)
                </div>
              </div>
            ))}
          </div>

          {/* Challenge Detail & Daily Tasks */}
          {activeDetail && (
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 style={{ margin: '0 0 0.2rem' }}>{activeDetail.title}</h3>
                  <div className="subtle">{activeDetail.description}</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                {activeDetail.status === 'active' && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleStatusChange(activeDetail.id, 'paused')}
                  >
                    <Pause size={14} /> Pause
                  </button>
                )}
                {activeDetail.status === 'paused' && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleStatusChange(activeDetail.id, 'active')}
                  >
                    <Play size={14} /> Resume
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => handleDelete(activeDetail.id)}
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>

              {activeDetail.weeklyMilestones?.length > 0 && (
                <div className="alert" style={{ marginBottom: '1rem' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.86rem', marginBottom: '0.35rem' }}>
                    Weekly Milestones
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.84rem' }} className="muted">
                    {activeDetail.weeklyMilestones.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: 520, overflowY: 'auto' }}>
                {activeDetail.tasks.map((task) => (
                  <div key={task.id} className="alert">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: 4 }}>
                      <strong>
                        Day {task.day_number}: {task.title}
                      </strong>
                      <span className={`pill ${task.status === 'completed' ? 'pill-teal' : task.status === 'skipped' ? 'pill-amber' : ''}`}>
                        {task.status} &bull; {task.estimated_minutes}m
                      </span>
                    </div>
                    <p className="muted" style={{ fontSize: '0.86rem', margin: '0.3rem 0 0.5rem' }}>
                      {task.explanation}
                    </p>
                    <div className="subtle" style={{ fontSize: '0.82rem', fontStyle: 'italic', marginBottom: '0.6rem' }}>
                      Reflection prompt: {task.reflection_question}
                    </div>
                    <input
                      className="input"
                      style={{ marginBottom: '0.6rem', fontSize: '0.84rem', padding: '0.5rem 0.75rem' }}
                      type="text"
                      placeholder="Optional reflection note..."
                      value={reflectionDrafts[task.id] ?? task.user_reflection ?? ''}
                      onChange={(e) =>
                        setReflectionDrafts((prev) => ({ ...prev, [task.id]: e.target.value }))
                      }
                    />
                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                      {task.status !== 'completed' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleTaskAction(activeDetail.id, task.id, 'completed')}
                        >
                          <CheckCircle2 size={14} /> Complete
                        </button>
                      )}
                      {task.status === 'pending' && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleTaskAction(activeDetail.id, task.id, 'skipped')}
                        >
                          <SkipForward size={14} /> Skip
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleTaskAction(activeDetail.id, task.id, 'replace')}
                      >
                        <RefreshCw size={14} /> Replace Task
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
