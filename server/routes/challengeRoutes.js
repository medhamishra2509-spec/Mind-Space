import { Router } from 'express';
import crypto from 'node:crypto';
import { getDb, safeJsonParse } from '../db.js';
import { requireAuth } from '../auth.js';
import { generateChallengePlan, getAiStatus } from '../aiService.js';
import { isSafeChallengeText } from '../safety.js';

const router = Router();
router.use(requireAuth);

function formatChallengeWithTasks(db, challengeRow, userId) {
  const tasks = db
    .prepare('SELECT * FROM challenge_tasks WHERE challenge_id = ? AND user_id = ? ORDER BY day_number ASC')
    .all(challengeRow.id, userId);

  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const skippedCount = tasks.filter((t) => t.status === 'skipped').length;
  return {
    ...challengeRow,
    weeklyMilestones: safeJsonParse(challengeRow.weekly_milestones, []),
    isAiGenerated: Boolean(challengeRow.is_ai_generated),
    tasks,
    totalDays: tasks.length,
    completedDays: completedCount,
    skippedDays: skippedCount,
    completionPct: tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0,
  };
}

/**
 * GET /api/challenges
 * List all challenges (active, paused, completed) with their daily tasks.
 */
router.get('/', (req, res) => {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM challenges WHERE user_id = ? ORDER BY started_at DESC')
    .all(req.user.id);

  res.json({
    challenges: rows.map((row) => formatChallengeWithTasks(db, row, req.user.id)),
    aiStatus: getAiStatus(),
  });
});

/**
 * POST /api/challenges/generate
 * Generate and start a personalized multi-day challenge using AI (or labeled Demo Mode).
 */
router.post('/generate', async (req, res) => {
  const { goalCategory, durationDays, customFocus } = req.body || {};
  const cleanGoal = String(goalCategory || '').trim() || req.user.goals?.[0] || 'Emotional independence';
  const days = Math.max(3, Math.min(60, Number(durationDays) || 7));
  const cleanFocus = String(customFocus || '').trim().slice(0, 140);

  if (!isSafeChallengeText(cleanFocus)) {
    return res.status(400).json({
      error: 'MindSpace challenges only support healthy, balanced habits and exclude restrictive or harmful practices.',
    });
  }

  const plan = await generateChallengePlan({
    user: req.user,
    goalCategory: cleanGoal,
    durationDays: days,
    customFocus: cleanFocus,
  });

  const db = getDb();
  const challengeId = crypto.randomUUID();
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO challenges (id, user_id, title, description, goal_category, duration_days, status, weekly_milestones, is_ai_generated, ai_mode, started_at)
    VALUES (?, ?, ?, ?, ?, ?, 'active', ?, 1, ?, ?)
  `).run(
    challengeId,
    req.user.id,
    plan.title,
    plan.description,
    cleanGoal,
    days,
    JSON.stringify(plan.weeklyMilestones || []),
    plan.aiMode,
    now
  );

  const insertTask = db.prepare(`
    INSERT INTO challenge_tasks (id, challenge_id, user_id, day_number, title, explanation, estimated_minutes, reflection_question, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')
  `);

  for (const t of plan.tasks) {
    insertTask.run(
      crypto.randomUUID(),
      challengeId,
      req.user.id,
      t.dayNumber,
      t.title,
      t.explanation,
      t.estimatedMinutes,
      t.reflectionQuestion
    );
  }

  const created = db.prepare('SELECT * FROM challenges WHERE id = ?').get(challengeId);
  res.status(201).json({
    challenge: formatChallengeWithTasks(db, created, req.user.id),
  });
});

/**
 * PATCH /api/challenges/:id/status
 * Pause, resume, or mark a challenge as completed.
 */
router.patch('/:id/status', (req, res) => {
  const { status } = req.body || {};
  if (!['active', 'paused', 'completed'].includes(status)) {
    return res.status(400).json({ error: 'Invalid challenge status.' });
  }

  const db = getDb();
  const existing = db
    .prepare('SELECT * FROM challenges WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user.id);
  if (!existing) {
    return res.status(404).json({ error: 'Challenge not found.' });
  }

  const completedAt = status === 'completed' ? new Date().toISOString() : null;
  db.prepare('UPDATE challenges SET status = ?, completed_at = ? WHERE id = ? AND user_id = ?').run(
    status,
    completedAt,
    req.params.id,
    req.user.id
  );

  const updated = db.prepare('SELECT * FROM challenges WHERE id = ?').get(req.params.id);
  res.json({ challenge: formatChallengeWithTasks(db, updated, req.user.id) });
});

/**
 * PATCH /api/challenges/:challengeId/tasks/:taskId
 * Complete, skip, undo, or replace a daily task inside a challenge.
 */
router.patch('/:challengeId/tasks/:taskId', (req, res) => {
  const db = getDb();
  const task = db
    .prepare('SELECT * FROM challenge_tasks WHERE id = ? AND challenge_id = ? AND user_id = ?')
    .get(req.params.taskId, req.params.challengeId, req.user.id);

  if (!task) {
    return res.status(404).json({ error: 'Challenge task not found.' });
  }

  const { action, userReflection, replacementTitle, replacementExplanation } = req.body || {};

  if (action === 'replace') {
    const alternatives = [
      {
        title: '10-Minute Mindful Walk or Stretch',
        explanation: 'Step away from screens for 10 minutes and pay attention to steady breathing and movement.',
      },
      {
        title: 'Boundary & Priority Check-In',
        explanation: 'Write down one expectation you can let go of today so your energy goes toward what matters.',
      },
      {
        title: 'Self-Compassion Note',
        explanation: 'Write three kind, realistic sentences to yourself as if speaking to a close friend.',
      },
    ];
    const pick = alternatives[task.day_number % alternatives.length];
    const nextTitle = String(replacementTitle || pick.title).trim().slice(0, 120);
    const nextExp = String(replacementExplanation || pick.explanation).trim().slice(0, 400);

    if (!isSafeChallengeText(nextTitle) || !isSafeChallengeText(nextExp)) {
      return res.status(400).json({ error: 'Replacement task must remain safe and supportive.' });
    }

    db.prepare(`
      UPDATE challenge_tasks SET title = ?, explanation = ?, status = 'pending', completed_at = NULL
      WHERE id = ? AND user_id = ?
    `).run(nextTitle, nextExp, task.id, req.user.id);
  } else if (['completed', 'skipped', 'pending'].includes(action)) {
    const completedAt = action === 'completed' ? new Date().toISOString() : null;
    const reflection =
      userReflection !== undefined ? String(userReflection).trim().slice(0, 1000) : task.user_reflection;

    db.prepare(`
      UPDATE challenge_tasks SET status = ?, user_reflection = ?, completed_at = ?
      WHERE id = ? AND user_id = ?
    `).run(action, reflection, completedAt, task.id, req.user.id);

    // Auto-complete challenge if all tasks are completed or skipped (with at least 1 completed)
    const allTasks = db
      .prepare('SELECT status FROM challenge_tasks WHERE challenge_id = ?')
      .all(req.params.challengeId);
    const allResolved = allTasks.every((t) => t.status === 'completed' || t.status === 'skipped');
    if (allResolved && allTasks.some((t) => t.status === 'completed')) {
      db.prepare("UPDATE challenges SET status = 'completed', completed_at = ? WHERE id = ? AND user_id = ?").run(
        new Date().toISOString(),
        req.params.challengeId,
        req.user.id
      );
    }
  } else {
    return res.status(400).json({ error: 'Unsupported task action.' });
  }

  const updatedChallenge = db.prepare('SELECT * FROM challenges WHERE id = ?').get(req.params.challengeId);
  res.json({ challenge: formatChallengeWithTasks(db, updatedChallenge, req.user.id) });
});

/**
 * DELETE /api/challenges/:id
 */
router.delete('/:id', (req, res) => {
  const db = getDb();
  const info = db
    .prepare('DELETE FROM challenges WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.user.id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Challenge not found.' });
  }
  res.json({ ok: true });
});

export default router;
