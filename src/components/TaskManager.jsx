import React, { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { BarSeriesChart, ProgressRing } from './Charts';

export function TaskManager() {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [tasks, setTasks] = useState([]);
  const [completionPct, setCompletionPct] = useState(0);
  const [weeklyOverview, setWeeklyOverview] = useState([]);
  const [title, setTitle] = useState('');
  const [explanation, setExplanation] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState(10);
  const [reflectionDrafts, setReflectionDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function loadTasks(targetDate) {
    setLoading(true);
    setError('');
    try {
      const res = await api.getTasks(targetDate);
      setTasks(res.tasks || []);
      setCompletionPct(res.completionPct || 0);
      setWeeklyOverview(res.weeklyOverview || []);
    } catch (err) {
      setError(err.message || 'Could not load tasks.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTasks(selectedDate);
  }, [selectedDate]);

  async function handleCreate(e) {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a task title.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.createTask({
        date: selectedDate,
        title: title.trim(),
        explanation: explanation.trim(),
        estimatedMinutes,
      });
      setTitle('');
      setExplanation('');
      setEstimatedMinutes(10);
      await loadTasks(selectedDate);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(task) {
    try {
      await api.updateTask(task.id, {
        completed: !task.completed,
        reflection: reflectionDrafts[task.id],
      });
      await loadTasks(selectedDate);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSaveReflection(task) {
    try {
      await api.updateTask(task.id, { reflection: reflectionDrafts[task.id] ?? task.reflection });
      await loadTasks(selectedDate);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteTask(id);
      await loadTasks(selectedDate);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', marginBottom: '0.2rem' }}>Daily Task Manager</h1>
          <p className="subtle" style={{ margin: 0 }}>
            Small, realistic steps with space to reflect on how each activity felt.
          </p>
        </div>
        <input
          type="date"
          className="input"
          style={{ width: 'auto' }}
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
        />
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Add Task Form */}
        <form onSubmit={handleCreate} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <h2 className="card-title">Add Daily Task</h2>
          <div>
            <label className="field-label" htmlFor="tm-title">
              Task Title
            </label>
            <input
              id="tm-title"
              className="input"
              type="text"
              placeholder="e.g., 10-minute screen-free walk"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="tm-exp">
              Short Explanation (optional)
            </label>
            <input
              id="tm-exp"
              className="input"
              type="text"
              placeholder="Why this helps or how to keep it simple..."
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="tm-mins">
              Estimated Time (minutes)
            </label>
            <input
              id="tm-mins"
              className="input"
              type="number"
              min={1}
              max={240}
              value={estimatedMinutes}
              onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Plus size={16} /> {saving ? 'Adding...' : 'Add Task'}
          </button>
        </form>

        {/* Daily Completion & Weekly Overview */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Completion Overview</h2>
              <div className="subtle">7-day steady pace</div>
            </div>
            <ProgressRing value={completionPct} size={74} stroke={7} label={selectedDate.slice(5)} />
          </div>
          <BarSeriesChart items={weeklyOverview} labelKey="date" valueKey="pct" height={150} />
        </div>
      </div>

      {/* Task List */}
      <div className="card">
        <h2 className="card-title" style={{ marginBottom: '0.9rem' }}>
          Tasks for {selectedDate} ({tasks.filter((t) => t.completed).length}/{tasks.length} completed)
        </h2>
        {loading ? (
          <div className="subtle">Loading tasks...</div>
        ) : tasks.length === 0 ? (
          <div className="subtle">No tasks for {selectedDate} yet. Add a small task above whenever you&apos;re ready.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {tasks.map((task) => (
              <div key={task.id} className="alert">
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem' }}>
                  <div
                    style={{ display: 'flex', alignItems: 'flex-start', gap: '0.7rem', cursor: 'pointer', flex: 1 }}
                    onClick={() => handleToggle(task)}
                  >
                    {task.completed ? (
                      <CheckCircle2 size={20} color="var(--accent-teal)" style={{ marginTop: 2, flexShrink: 0 }} />
                    ) : (
                      <Circle size={20} color="var(--text-muted)" style={{ marginTop: 2, flexShrink: 0 }} />
                    )}
                    <div>
                      <div style={{ fontWeight: 600, textDecoration: task.completed ? 'line-through' : 'none' }}>
                        {task.title}
                      </div>
                      {task.explanation && (
                        <div className="muted" style={{ fontSize: '0.86rem', marginTop: 2 }}>
                          {task.explanation}
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span className="pill">{task.estimated_minutes}m</span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDelete(task.id)}
                      aria-label="Delete task"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.65rem' }}>
                  <input
                    className="input"
                    style={{ fontSize: '0.84rem', padding: '0.45rem 0.7rem' }}
                    type="text"
                    placeholder="Optional reflection: How did this feel?"
                    value={reflectionDrafts[task.id] ?? task.reflection ?? ''}
                    onChange={(e) =>
                      setReflectionDrafts((prev) => ({ ...prev, [task.id]: e.target.value }))
                    }
                  />
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleSaveReflection(task)}>
                    Save Note
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
