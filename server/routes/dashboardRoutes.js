import { Router } from 'express';
import crypto from 'node:crypto';
import { getDb, safeJsonParse } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

/**
 * Helper to compute a YYYY-MM-DD date offset by N days from a base YYYY-MM-DD string.
 */
function shiftDate(dateStr, deltaDays) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

/**
 * Compute gentle consistency streak (consecutive days up to today or yesterday with any wellness activity).
 */
function computeConsistencyStreak(db, userId, todayStr) {
  const activeDates = new Set();
  const queries = [
    'SELECT DISTINCT date FROM moods WHERE user_id = ?',
    'SELECT DISTINCT date FROM tasks WHERE user_id = ? AND completed = 1',
    'SELECT DISTINCT date FROM journal_entries WHERE user_id = ?',
    'SELECT DISTINCT date FROM daily_reflections WHERE user_id = ? AND length(trim(content)) > 0',
  ];
  for (const sql of queries) {
    for (const row of db.prepare(sql).all(userId)) {
      if (row.date) activeDates.add(row.date);
    }
  }

  let streak = 0;
  let cursor = activeDates.has(todayStr) ? todayStr : shiftDate(todayStr, -1);
  while (activeDates.has(cursor)) {
    streak += 1;
    cursor = shiftDate(cursor, -1);
  }
  return { streak, activeDatesCount: activeDates.size, activeDates: Array.from(activeDates).sort() };
}

/**
 * GET /api/dashboard?date=YYYY-MM-DD
 * Returns all dashboard state for a selected date, weekly mood overview, active challenges, and gentle streak.
 */
router.get('/', (req, res) => {
  const db = getDb();
  const todayStr = new Date().toISOString().slice(0, 10);
  const selectedDate = /^\d{4}-\d{2}-\d{2}$/.test(req.query.date || '')
    ? req.query.date
    : todayStr;

  const userId = req.user.id;

  const moodsOnDate = db
    .prepare('SELECT * FROM moods WHERE user_id = ? AND date = ? ORDER BY created_at DESC')
    .all(userId, selectedDate)
    .map((m) => ({
      ...m,
      factors: safeJsonParse(m.factors, []),
      helpfulActivities: safeJsonParse(m.helpful_activities, []),
    }));

  const tasksOnDate = db
    .prepare('SELECT * FROM tasks WHERE user_id = ? AND date = ? ORDER BY created_at ASC')
    .all(userId, selectedDate)
    .map((t) => ({ ...t, completed: Boolean(t.completed) }));

  const completedTasksCount = tasksOnDate.filter((t) => t.completed).length;
  const taskCompletionPct =
    tasksOnDate.length > 0 ? Math.round((completedTasksCount / tasksOnDate.length) * 100) : 0;

  const activeChallenges = db
    .prepare('SELECT * FROM challenges WHERE user_id = ? AND status = ? ORDER BY started_at DESC')
    .all(userId, 'active')
    .map((c) => {
      const cTasks = db
        .prepare('SELECT * FROM challenge_tasks WHERE challenge_id = ? AND user_id = ? ORDER BY day_number ASC')
        .all(c.id, userId);
      const done = cTasks.filter((t) => t.status === 'completed').length;
      const nextTask = cTasks.find((t) => t.status === 'pending') || cTasks[cTasks.length - 1] || null;
      return {
        ...c,
        weeklyMilestones: safeJsonParse(c.weekly_milestones, []),
        totalDays: cTasks.length,
        completedDays: done,
        completionPct: cTasks.length > 0 ? Math.round((done / cTasks.length) * 100) : 0,
        nextTask,
      };
    });

  // Weekly mood overview (7 days ending on selectedDate)
  const weekStart = shiftDate(selectedDate, -6);
  const weeklyMoodRows = db
    .prepare('SELECT date, mood, intensity FROM moods WHERE user_id = ? AND date >= ? AND date <= ? ORDER BY created_at DESC')
    .all(userId, weekStart, selectedDate);

  const weeklyOverview = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = shiftDate(selectedDate, -i);
    const dayMoods = weeklyMoodRows.filter((r) => r.date === d);
    weeklyOverview.push({
      date: d,
      mood: dayMoods[0]?.mood || null,
      intensity: dayMoods[0]?.intensity || null,
      entriesCount: dayMoods.length,
    });
  }

  const reflectionRow = db
    .prepare('SELECT content, updated_at FROM daily_reflections WHERE user_id = ? AND date = ?')
    .get(userId, selectedDate);

  const completedActivitiesTotal =
    db.prepare('SELECT COUNT(*) AS cnt FROM tasks WHERE user_id = ? AND completed = 1').get(userId).cnt +
    db.prepare("SELECT COUNT(*) AS cnt FROM challenge_tasks WHERE user_id = ? AND status = 'completed'").get(userId).cnt;

  const journalCount = db.prepare('SELECT COUNT(*) AS cnt FROM journal_entries WHERE user_id = ?').get(userId).cnt;
  const discoveryCount = db.prepare('SELECT COUNT(*) AS cnt FROM self_discovery WHERE user_id = ?').get(userId).cnt;

  const { streak, activeDatesCount, activeDates } = computeConsistencyStreak(db, userId, todayStr);

  res.json({
    selectedDate,
    todayDate: todayStr,
    todayMood: moodsOnDate[0] || null,
    moodsOnDate,
    tasksOnDate,
    taskCompletionPct,
    activeChallenges,
    weeklyOverview,
    dailyReflection: reflectionRow?.content || '',
    streak,
    activeDatesCount,
    activeDates,
    completedActivitiesTotal,
    journalCount,
    discoveryCount,
  });
});

/**
 * PUT /api/dashboard/reflection
 * Save or update the user's daily reflection for a given date.
 */
router.put('/reflection', (req, res) => {
  const { date, content } = req.body || {};
  const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(date || '')
    ? date
    : new Date().toISOString().slice(0, 10);

  const cleanContent = String(content || '').slice(0, 4000);
  const now = new Date().toISOString();
  const db = getDb();

  db.prepare(`
    INSERT INTO daily_reflections (id, user_id, date, content, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id, date) DO UPDATE SET content = excluded.content, updated_at = excluded.updated_at
  `).run(crypto.randomUUID(), req.user.id, targetDate, cleanContent, now);

  res.json({ date: targetDate, content: cleanContent, updatedAt: now });
});

export default router;
