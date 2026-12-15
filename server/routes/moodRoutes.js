import { Router } from 'express';
import crypto from 'node:crypto';
import { getDb, safeJsonParse } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

export const ALLOWED_MOODS = [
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

/**
 * GET /api/moods
 * List mood entries and compute non-clinical pattern observations.
 */
router.get('/', (req, res) => {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM moods WHERE user_id = ? ORDER BY date DESC, created_at DESC LIMIT 180')
    .all(req.user.id)
    .map((m) => ({
      ...m,
      factors: safeJsonParse(m.factors, []),
      helpfulActivities: safeJsonParse(m.helpful_activities, []),
      wellnessScore: MOOD_SCORES[m.mood] || 3,
    }));

  // Compute gentle pattern summaries (non-diagnostic)
  const moodCounts = {};
  const factorCounts = {};
  const helpfulCounts = {};
  for (const row of rows) {
    moodCounts[row.mood] = (moodCounts[row.mood] || 0) + 1;
    for (const f of row.factors) {
      factorCounts[f] = (factorCounts[f] || 0) + 1;
    }
    for (const h of row.helpfulActivities) {
      helpfulCounts[h] = (helpfulCounts[h] || 0) + 1;
    }
  }

  const topMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const topFactors = Object.entries(factorCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, count]) => ({ name, count }));
  const topHelpful = Object.entries(helpfulCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, count]) => ({ name, count }));

  res.json({
    entries: rows,
    patterns: {
      totalCheckIns: rows.length,
      mostFrequentMood: topMood,
      moodDistribution: moodCounts,
      topContributingFactors: topFactors,
      topHelpfulActivities: topHelpful,
    },
  });
});

/**
 * POST /api/moods
 * Record a mood check-in for today or a selected date.
 */
router.post('/', (req, res) => {
  const { date, mood, intensity, notes, factors, helpfulActivities } = req.body || {};

  if (!ALLOWED_MOODS.includes(mood)) {
    return res.status(400).json({ error: 'Please select a valid mood option.' });
  }

  const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(date || '')
    ? date
    : new Date().toISOString().slice(0, 10);
  const safeIntensity = Math.max(1, Math.min(5, Number(intensity) || 3));
  const safeNotes = String(notes || '').trim().slice(0, 1500);
  const safeFactors = Array.isArray(factors)
    ? factors.map((f) => String(f).trim().slice(0, 50)).filter(Boolean).slice(0, 8)
    : [];
  const safeHelpful = Array.isArray(helpfulActivities)
    ? helpfulActivities.map((a) => String(a).trim().slice(0, 50)).filter(Boolean).slice(0, 8)
    : [];

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const db = getDb();

  db.prepare(`
    INSERT INTO moods (id, user_id, date, mood, intensity, notes, factors, helpful_activities, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    req.user.id,
    targetDate,
    mood,
    safeIntensity,
    safeNotes,
    JSON.stringify(safeFactors),
    JSON.stringify(safeHelpful),
    now
  );

  res.status(201).json({
    entry: {
      id,
      user_id: req.user.id,
      date: targetDate,
      mood,
      intensity: safeIntensity,
      notes: safeNotes,
      factors: safeFactors,
      helpfulActivities: safeHelpful,
      wellnessScore: MOOD_SCORES[mood] || 3,
      created_at: now,
    },
  });
});

/**
 * DELETE /api/moods/:id
 */
router.delete('/:id', (req, res) => {
  const db = getDb();
  const info = db
    .prepare('DELETE FROM moods WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.user.id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Mood entry not found.' });
  }
  res.json({ ok: true });
});

export default router;
