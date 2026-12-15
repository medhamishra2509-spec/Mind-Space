import { Router } from 'express';
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import {
  clearSessionCookie,
  hashPassword,
  requireAuth,
  sanitizeUser,
  setSessionCookie,
  verifyPassword,
} from '../auth.js';

const router = Router();

const VALID_GOALS = [
  'Emotional independence',
  'Overthinking management',
  'Building self-confidence',
  'Emotional regulation',
  'Improving concentration',
  'Better daily routines',
  'Self-awareness',
  'Building discipline',
  'Positive self-talk',
  'Improving relationships and communication',
];

/**
 * POST /api/auth/register
 * Create a new user account with hashed password and signed session cookie.
 */
router.post('/register', (req, res) => {
  const { email, password, preferredName } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (cleanPassword.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const userId = crypto.randomUUID();
  const passwordHash = hashPassword(cleanPassword);
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO users (id, email, password_hash, preferred_name, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(userId, cleanEmail, passwordHash, String(preferredName || '').trim().slice(0, 60), now);

  const created = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  setSessionCookie(res, userId);
  res.status(201).json({ user: sanitizeUser(created) });
});

/**
 * POST /api/auth/login
 * Authenticate an existing user and issue an HttpOnly session cookie.
 */
router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');

  if (!cleanEmail || !cleanPassword) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const db = getDb();
  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
  if (!userRow || !verifyPassword(cleanPassword, userRow.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  setSessionCookie(res, userRow.id);
  res.json({ user: sanitizeUser(userRow) });
});

/**
 * POST /api/auth/logout
 */
router.post('/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

/**
 * GET /api/auth/me
 */
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

/**
 * POST /api/auth/onboarding
 * Save onboarding preferences and generate starter tasks aligned with chosen goals.
 */
router.post('/onboarding', requireAuth, (req, res) => {
  const {
    preferredName,
    ageRange,
    country,
    preferredLanguage,
    goals,
    challengesFaced,
    dailyTimeMinutes,
  } = req.body || {};

  const name = String(preferredName || '').trim().slice(0, 60);
  if (!name) {
    return res.status(400).json({ error: 'Please share your preferred name.' });
  }

  const selectedGoals = Array.isArray(goals)
    ? goals.filter((g) => VALID_GOALS.includes(g))
    : [];
  if (selectedGoals.length === 0) {
    return res.status(400).json({ error: 'Please select at least one personal growth goal.' });
  }

  const safeMinutes = Math.max(5, Math.min(120, Number(dailyTimeMinutes) || 15));
  const safeChallenges = Array.isArray(challengesFaced)
    ? challengesFaced.map((c) => String(c).trim().slice(0, 120)).filter(Boolean).slice(0, 10)
    : [];

  const isMinor = String(ageRange || '') === '13-17';
  const db = getDb();

  db.prepare(`
    UPDATE users
    SET preferred_name = ?,
        age_range = ?,
        country = ?,
        preferred_language = ?,
        goals = ?,
        challenges_faced = ?,
        daily_time_minutes = ?,
        onboarding_completed = 1,
        privacy_hide_sensitive_preview = CASE WHEN ? = 1 THEN 1 ELSE privacy_hide_sensitive_preview END
    WHERE id = ?
  `).run(
    name,
    String(ageRange || '').slice(0, 20),
    String(country || '').trim().slice(0, 60),
    String(preferredLanguage || 'en').slice(0, 10),
    JSON.stringify(selectedGoals),
    JSON.stringify(safeChallenges),
    safeMinutes,
    isMinor ? 1 : 0,
    req.user.id
  );

  // Seed 3 gentle starter tasks for today if the user has no tasks yet
  const existingTasks = db.prepare('SELECT COUNT(*) AS cnt FROM tasks WHERE user_id = ?').get(req.user.id);
  if (existingTasks.cnt === 0) {
    const today = new Date().toISOString().slice(0, 10);
    const now = new Date().toISOString();
    const starterTasks = buildStarterTasks(selectedGoals, safeMinutes);
    const insertTask = db.prepare(`
      INSERT INTO tasks (id, user_id, date, title, explanation, estimated_minutes, completed, source, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 0, 'onboarding', ?)
    `);
    for (const t of starterTasks) {
      insertTask.run(crypto.randomUUID(), req.user.id, today, t.title, t.explanation, t.minutes, now);
    }
  }

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: sanitizeUser(updated) });
});

function buildStarterTasks(goals, dailyMinutes) {
  const perTask = Math.max(5, Math.min(15, Math.round(dailyMinutes / 3)));
  const tasks = [
    {
      title: '2-Minute Emotional Check-In',
      explanation: 'Pause and notice what you feel right now without judging or trying to change it immediately.',
      minutes: 5,
    },
  ];
  if (goals.includes('Overthinking management')) {
    tasks.push({
      title: 'Facts vs. Assumptions Note',
      explanation: 'Write down one worry from today and list two observable facts that ground you.',
      minutes: perTask,
    });
  } else if (goals.includes('Improving concentration') || goals.includes('Building discipline')) {
    tasks.push({
      title: 'One Distraction-Free Block',
      explanation: 'Pick one meaningful priority and focus on it calmly for 10 minutes with notifications muted.',
      minutes: perTask,
    });
  } else {
    tasks.push({
      title: 'Personal Boundary & Self-Trust Step',
      explanation: 'Make one small decision today based on what genuinely supports your own well-being.',
      minutes: perTask,
    });
  }
  tasks.push({
    title: 'Evening Gratitude or Win Note',
    explanation: 'Record one small thing you appreciated or handled with patience today.',
    minutes: 5,
  });
  return tasks;
}

export default router;
