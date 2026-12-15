import { Router } from 'express';
import { getDb } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

const MOOD_SCORES = {
  Happy: 5,
  Motivated: 5,
  Calm: 4,
  Neutral: 3,
  Sad: 2,
  Anxious: 2,
  Frustrated: 2,
  Irritated: 2,
  Overwhelmed: 1,
};

function shiftDate(dateStr, deltaDays) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

/**
 * GET /api/analytics
 * Compute non-comparative, encouraging personal analytics from real stored user data.
 */
router.get('/', (req, res) => {
  const db = getDb();
  const userId = req.user.id;
  const todayStr = new Date().toISOString().slice(0, 10);

  // 1. Daily task completion across last 14 days
  const taskSeries = [];
  for (let i = 13; i >= 0; i -= 1) {
    const dateKey = shiftDate(todayStr, -i);
    const rows = db.prepare('SELECT completed FROM tasks WHERE user_id = ? AND date = ?').all(userId, dateKey);
    const total = rows.length;
    const completed = rows.filter((r) => r.completed === 1).length;
    taskSeries.push({
      date: dateKey,
      total,
      completed,
      pct: total > 0 ? Math.round((completed / total) * 100) : 0,
    });
  }

  // 2. Weekly consistency (last 4 weeks)
  const weeklyConsistency = [];
  for (let w = 3; w >= 0; w -= 1) {
    const end = shiftDate(todayStr, -w * 7);
    const start = shiftDate(end, -6);
    const activeSet = new Set();
    for (const r of db.prepare('SELECT DISTINCT date FROM moods WHERE user_id = ? AND date >= ? AND date <= ?').all(userId, start, end)) {
      activeSet.add(r.date);
    }
    for (const r of db.prepare('SELECT DISTINCT date FROM tasks WHERE user_id = ? AND completed = 1 AND date >= ? AND date <= ?').all(userId, start, end)) {
      activeSet.add(r.date);
    }
    for (const r of db.prepare('SELECT DISTINCT date FROM journal_entries WHERE user_id = ? AND date >= ? AND date <= ?').all(userId, start, end)) {
      activeSet.add(r.date);
    }
    weeklyConsistency.push({
      label: `Week ${4 - w}`,
      startDate: start,
      endDate: end,
      activeDays: activeSet.size,
      pct: Math.round((activeSet.size / 7) * 100),
    });
  }

  // 3. Monthly activity (last 30 days)
  const monthStart = shiftDate(todayStr, -29);
  const monthlyMoods = db
    .prepare('SELECT date, mood, intensity FROM moods WHERE user_id = ? AND date >= ? ORDER BY date ASC, created_at ASC')
    .all(userId, monthStart);
  const monthlyTasksDone = db
    .prepare('SELECT COUNT(*) AS cnt FROM tasks WHERE user_id = ? AND completed = 1 AND date >= ?')
    .get(userId, monthStart).cnt;
  const monthlyJournals = db
    .prepare('SELECT date, entry_type FROM journal_entries WHERE user_id = ? AND date >= ? ORDER BY date ASC')
    .all(userId, monthStart);

  // Mood history series (30 days)
  const moodHistory = [];
  for (let i = 29; i >= 0; i -= 1) {
    const d = shiftDate(todayStr, -i);
    const dayEntries = monthlyMoods.filter((m) => m.date === d);
    const avgScore =
      dayEntries.length > 0
        ? Number((dayEntries.reduce((s, m) => s + (MOOD_SCORES[m.mood] || 3), 0) / dayEntries.length).toFixed(2))
        : null;
    moodHistory.push({
      date: d,
      score: avgScore,
      mood: dayEntries[dayEntries.length - 1]?.mood || null,
      count: dayEntries.length,
    });
  }

  // Challenge summary
  const challenges = db.prepare('SELECT id, title, status, duration_days FROM challenges WHERE user_id = ?').all(userId);
  const totalChallengeTasks = db.prepare('SELECT COUNT(*) AS cnt FROM challenge_tasks WHERE user_id = ?').get(userId).cnt;
  const completedChallengeTasks = db
    .prepare("SELECT COUNT(*) AS cnt FROM challenge_tasks WHERE user_id = ? AND status = 'completed'")
    .get(userId).cnt;

  // Overall totals for milestones
  const totalTasksDone = db.prepare('SELECT COUNT(*) AS cnt FROM tasks WHERE user_id = ? AND completed = 1').get(userId).cnt;
  const totalMoods = db.prepare('SELECT COUNT(*) AS cnt FROM moods WHERE user_id = ?').get(userId).cnt;
  const totalJournals = db.prepare('SELECT COUNT(*) AS cnt FROM journal_entries WHERE user_id = ?').get(userId).cnt;
  const totalDiscovery = db.prepare('SELECT COUNT(*) AS cnt FROM self_discovery WHERE user_id = ?').get(userId).cnt;
  const completedChallengesCount = challenges.filter((c) => c.status === 'completed').length;

  const milestones = [
    {
      id: 'first-mood',
      title: 'First Emotional Check-In',
      description: 'Checked in with how you feel at least once.',
      achieved: totalMoods >= 1,
      progress: `${Math.min(totalMoods, 1)} / 1`,
    },
    {
      id: 'five-tasks',
      title: 'Steady Momentum',
      description: 'Completed 5 intentional daily tasks.',
      achieved: totalTasksDone >= 5,
      progress: `${Math.min(totalTasksDone, 5)} / 5`,
    },
    {
      id: 'three-journals',
      title: 'Reflective Voice',
      description: 'Saved 3 private journal reflections.',
      achieved: totalJournals >= 3,
      progress: `${Math.min(totalJournals, 3)} / 3`,
    },
    {
      id: 'self-explorer',
      title: 'Self-Discovery Explorer',
      description: 'Completed 3 self-discovery prompts.',
      achieved: totalDiscovery >= 3,
      progress: `${Math.min(totalDiscovery, 3)} / 3`,
    },
    {
      id: 'challenge-finisher',
      title: 'Challenge Finisher',
      description: 'Completed a full multi-day personal growth challenge.',
      achieved: completedChallengesCount >= 1,
      progress: `${Math.min(completedChallengesCount, 1)} / 1`,
    },
  ];

  res.json({
    taskSeries,
    weeklyConsistency,
    moodHistory,
    monthlyActivity: {
      moodCheckIns: monthlyMoods.length,
      tasksCompleted: monthlyTasksDone,
      journalEntries: monthlyJournals.length,
    },
    challengeSummary: {
      totalChallenges: challenges.length,
      activeChallenges: challenges.filter((c) => c.status === 'active').length,
      completedChallenges: completedChallengesCount,
      totalChallengeTasks,
      completedChallengeTasks,
      completionPct:
        totalChallengeTasks > 0 ? Math.round((completedChallengeTasks / totalChallengeTasks) * 100) : 0,
    },
    journalingFrequency: {
      totalEntries: totalJournals,
      last30Days: monthlyJournals.length,
      byType: monthlyJournals.reduce((acc, j) => {
        acc[j.entry_type] = (acc[j.entry_type] || 0) + 1;
        return acc;
      }, {}),
    },
    milestones,
  });
});

export default router;
