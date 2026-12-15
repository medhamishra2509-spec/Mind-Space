import { Router } from 'express';
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

/**
 * GET /api/tasks?date=YYYY-MM-DD
 * Return tasks for a date plus 7-day completion overview.
 */
router.get('/', (req, res) => {
  const db = getDb();
  const todayStr = new Date().toISOString().slice(0, 10);
  const selectedDate = /^\d{4}-\d{2}-\d{2}$/.test(req.query.date || '')
    ? req.query.date
    : todayStr;

  const tasks = db
    .prepare('SELECT * FROM tasks WHERE user_id = ? AND date = ? ORDER BY created_at ASC')
    .all(req.user.id, selectedDate)
    .map((t) => ({ ...t, completed: Boolean(t.completed) }));

  // 7-day completion overview ending on selectedDate
  const base = new Date(`${selectedDate}T00:00:00Z`);
  const weeklyOverview = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(base);
    d.setUTCDate(base.getUTCDate() - i);
    const dateKey = d.toISOString().slice(0, 10);
    const dayRows = db
      .prepare('SELECT completed FROM tasks WHERE user_id = ? AND date = ?')
      .all(req.user.id, dateKey);
    const total = dayRows.length;
    const completed = dayRows.filter((r) => r.completed === 1).length;
    weeklyOverview.push({
      date: dateKey,
      total,
      completed,
      pct: total > 0 ? Math.round((completed / total) * 100) : 0,
    });
  }

  const completedCount = tasks.filter((t) => t.completed).length;
  const completionPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  res.json({
    selectedDate,
    tasks,
    completionPct,
    weeklyOverview,
  });
});

/**
 * POST /api/tasks
 */
router.post('/', (req, res) => {
  const { date, title, explanation, estimatedMinutes } = req.body || {};
  const cleanTitle = String(title || '').trim().slice(0, 140);
  if (!cleanTitle) {
    return res.status(400).json({ error: 'Task title is required.' });
  }

  const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(date || '')
    ? date
    : new Date().toISOString().slice(0, 10);
  const cleanExplanation = String(explanation || '').trim().slice(0, 500);
  const minutes = Math.max(1, Math.min(240, Number(estimatedMinutes) || 10));
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const db = getDb();
  db.prepare(`
    INSERT INTO tasks (id, user_id, date, title, explanation, estimated_minutes, completed, source, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, 'user', ?)
  `).run(id, req.user.id, targetDate, cleanTitle, cleanExplanation, minutes, now);

  res.status(201).json({
    task: {
      id,
      user_id: req.user.id,
      date: targetDate,
      title: cleanTitle,
      explanation: cleanExplanation,
      estimated_minutes: minutes,
      completed: false,
      reflection: '',
      source: 'user',
      created_at: now,
    },
  });
});

/**
 * PATCH /api/tasks/:id
 * Toggle completion or update title/explanation/reflection.
 */
router.patch('/:id', (req, res) => {
  const db = getDb();
  const existing = db
    .prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user.id);
  if (!existing) {
    return res.status(404).json({ error: 'Task not found.' });
  }

  const { completed, reflection, title, explanation, estimatedMinutes } = req.body || {};
  const nextCompleted = typeof completed === 'boolean' ? (completed ? 1 : 0) : existing.completed;
  const nextReflection =
    reflection !== undefined ? String(reflection).trim().slice(0, 1000) : existing.reflection;
  const nextTitle =
    title !== undefined && String(title).trim()
      ? String(title).trim().slice(0, 140)
      : existing.title;
  const nextExplanation =
    explanation !== undefined ? String(explanation).trim().slice(0, 500) : existing.explanation;
  const nextMinutes =
    estimatedMinutes !== undefined
      ? Math.max(1, Math.min(240, Number(estimatedMinutes) || existing.estimated_minutes))
      : existing.estimated_minutes;

  db.prepare(`
    UPDATE tasks
    SET completed = ?, reflection = ?, title = ?, explanation = ?, estimated_minutes = ?
    WHERE id = ? AND user_id = ?
  `).run(nextCompleted, nextReflection, nextTitle, nextExplanation, nextMinutes, req.params.id, req.user.id);

  const updated = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  res.json({ task: { ...updated, completed: Boolean(updated.completed) } });
});

/**
 * DELETE /api/tasks/:id
 */
router.delete('/:id', (req, res) => {
  const db = getDb();
  const info = db
    .prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.user.id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Task not found.' });
  }
  res.json({ ok: true });
});

export default router;
