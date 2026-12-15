import { Router } from 'express';
import crypto from 'node:crypto';
import { getDb, safeJsonParse } from '../db.js';
import { requireAuth } from '../auth.js';
import { analyzeJournalEntry, getAiStatus } from '../aiService.js';

const router = Router();
router.use(requireAuth);

const VALID_TYPES = [
  'free',
  'gratitude',
  'emotional_reflection',
  'self_discovery',
  'achievement',
  'lessons_learned',
];

function formatEntry(row) {
  return {
    ...row,
    aiThemes: safeJsonParse(row.ai_themes, []),
    aiReflectionQuestions: safeJsonParse(row.ai_reflection_questions, []),
    aiAnalyzedWithConsent: Boolean(row.ai_analyzed_with_consent),
  };
}

/**
 * GET /api/journal
 */
router.get('/', (req, res) => {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM journal_entries WHERE user_id = ? ORDER BY date DESC, created_at DESC')
    .all(req.user.id);
  res.json({
    entries: rows.map(formatEntry),
    aiStatus: getAiStatus(),
  });
});

/**
 * POST /api/journal
 * Create a private journal entry. Never automatically sent to AI.
 */
router.post('/', (req, res) => {
  const { date, entryType, title, promptUsed, content } = req.body || {};
  const cleanContent = String(content || '').trim();
  if (!cleanContent) {
    return res.status(400).json({ error: 'Journal entry content cannot be empty.' });
  }

  const safeType = VALID_TYPES.includes(entryType) ? entryType : 'free';
  const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(date || '')
    ? date
    : new Date().toISOString().slice(0, 10);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const db = getDb();
  db.prepare(`
    INSERT INTO journal_entries (id, user_id, date, entry_type, title, prompt_used, content, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    req.user.id,
    targetDate,
    safeType,
    String(title || '').trim().slice(0, 120),
    String(promptUsed || '').trim().slice(0, 300),
    cleanContent.slice(0, 12000),
    now,
    now
  );

  const created = db.prepare('SELECT * FROM journal_entries WHERE id = ?').get(id);
  res.status(201).json({ entry: formatEntry(created) });
});

/**
 * POST /api/journal/:id/analyze
 * Summarize and extract reflection themes ONLY after explicit user consent.
 */
router.post('/:id/analyze', async (req, res) => {
  const { explicitConsent } = req.body || {};
  if (explicitConsent !== true) {
    return res.status(403).json({
      error: 'Explicit consent is required before sharing any private journal entry with AI assistance.',
    });
  }

  const db = getDb();
  const entry = db
    .prepare('SELECT * FROM journal_entries WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user.id);

  if (!entry) {
    return res.status(404).json({ error: 'Journal entry not found.' });
  }

  const analysis = await analyzeJournalEntry({ entry, user: req.user });
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE journal_entries
    SET ai_summary = ?, ai_themes = ?, ai_reflection_questions = ?, ai_analyzed_with_consent = 1, updated_at = ?
    WHERE id = ? AND user_id = ?
  `).run(
    analysis.summary,
    JSON.stringify(analysis.themes || []),
    JSON.stringify(analysis.reflectionQuestions || []),
    now,
    entry.id,
    req.user.id
  );

  const updated = db.prepare('SELECT * FROM journal_entries WHERE id = ?').get(entry.id);
  res.json({
    entry: formatEntry(updated),
    isSafetyAlert: Boolean(analysis.isSafetyAlert),
    crisisMessage: analysis.crisisMessage || null,
    aiMode: analysis.aiMode,
  });
});

/**
 * DELETE /api/journal/:id
 */
router.delete('/:id', (req, res) => {
  const db = getDb();
  const info = db
    .prepare('DELETE FROM journal_entries WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.user.id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Journal entry not found.' });
  }
  res.json({ ok: true });
});

export default router;
