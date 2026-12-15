import { Router } from 'express';
import { getDb, safeJsonParse } from '../db.js';
import { clearSessionCookie, requireAuth, sanitizeUser } from '../auth.js';

const router = Router();
router.use(requireAuth);

/**
 * PATCH /api/user/settings
 * Update profile, language, theme, notification, and privacy preferences.
 */
router.patch('/settings', (req, res) => {
  const {
    preferredName,
    ageRange,
    country,
    preferredLanguage,
    goals,
    dailyTimeMinutes,
    theme,
    notificationsEnabled,
    aiMemoryEnabled,
    journalAiConsent,
    privacyHideSensitivePreview,
  } = req.body || {};

  const db = getDb();
  const current = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);

  const nextName =
    preferredName !== undefined && String(preferredName).trim()
      ? String(preferredName).trim().slice(0, 60)
      : current.preferred_name;
  const nextAge = ageRange !== undefined ? String(ageRange).slice(0, 20) : current.age_range;
  const nextCountry = country !== undefined ? String(country).trim().slice(0, 60) : current.country;
  const nextLang =
    preferredLanguage !== undefined ? String(preferredLanguage).slice(0, 10) : current.preferred_language;
  const nextGoals = Array.isArray(goals) ? JSON.stringify(goals.slice(0, 10)) : current.goals;
  const nextMinutes =
    dailyTimeMinutes !== undefined
      ? Math.max(5, Math.min(120, Number(dailyTimeMinutes) || 15))
      : current.daily_time_minutes;
  const nextTheme = ['dark-plum', 'deep-navy', 'lavender-light'].includes(theme) ? theme : current.theme;
  const nextNotif =
    typeof notificationsEnabled === 'boolean'
      ? notificationsEnabled ? 1 : 0
      : current.notifications_enabled;
  const nextMemory =
    typeof aiMemoryEnabled === 'boolean' ? (aiMemoryEnabled ? 1 : 0) : current.ai_memory_enabled;
  const nextConsent =
    typeof journalAiConsent === 'boolean' ? (journalAiConsent ? 1 : 0) : current.journal_ai_consent;
  const nextHide =
    typeof privacyHideSensitivePreview === 'boolean'
      ? privacyHideSensitivePreview ? 1 : 0
      : current.privacy_hide_sensitive_preview;

  db.prepare(`
    UPDATE users
    SET preferred_name = ?,
        age_range = ?,
        country = ?,
        preferred_language = ?,
        goals = ?,
        daily_time_minutes = ?,
        theme = ?,
        notifications_enabled = ?,
        ai_memory_enabled = ?,
        journal_ai_consent = ?,
        privacy_hide_sensitive_preview = ?
    WHERE id = ?
  `).run(
    nextName,
    nextAge,
    nextCountry,
    nextLang,
    nextGoals,
    nextMinutes,
    nextTheme,
    nextNotif,
    nextMemory,
    nextConsent,
    nextHide,
    req.user.id
  );

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: sanitizeUser(updated) });
});

/**
 * GET /api/user/export
 * Export all user-owned wellness data as a clean JSON bundle.
 */
router.get('/export', (req, res) => {
  const db = getDb();
  const userId = req.user.id;
  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);

  const bundle = {
    exportedAt: new Date().toISOString(),
    application: 'MindSpace',
    profile: sanitizeUser(userRow),
    moods: db.prepare('SELECT * FROM moods WHERE user_id = ? ORDER BY date DESC').all(userId).map((m) => ({
      ...m,
      factors: safeJsonParse(m.factors, []),
      helpfulActivities: safeJsonParse(m.helpful_activities, []),
    })),
    tasks: db.prepare('SELECT * FROM tasks WHERE user_id = ? ORDER BY date DESC').all(userId),
    challenges: db.prepare('SELECT * FROM challenges WHERE user_id = ?').all(userId),
    challengeTasks: db.prepare('SELECT * FROM challenge_tasks WHERE user_id = ?').all(userId),
    journalEntries: db.prepare('SELECT * FROM journal_entries WHERE user_id = ? ORDER BY date DESC').all(userId),
    dailyReflections: db.prepare('SELECT * FROM daily_reflections WHERE user_id = ? ORDER BY date DESC').all(userId),
    selfDiscovery: db.prepare('SELECT * FROM self_discovery WHERE user_id = ?').all(userId),
    companionMessages: db.prepare('SELECT * FROM companion_messages WHERE user_id = ? ORDER BY created_at ASC').all(userId),
  };

  res.setHeader('Content-Disposition', 'attachment; filename="mindspace-data-export.json"');
  res.json(bundle);
});

/**
 * DELETE /api/user/account
 * Permanently delete the authenticated user's account and all associated records.
 */
router.delete('/account', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM users WHERE id = ?').run(req.user.id);
  clearSessionCookie(res);
  res.json({ ok: true });
});

export default router;
