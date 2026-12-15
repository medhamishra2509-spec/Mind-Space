import { Router } from 'express';
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { requireAuth } from '../auth.js';
import { generateCompanionReply, getAiStatus } from '../aiService.js';
import { getCrisisResources } from '../safety.js';

const router = Router();
router.use(requireAuth);

const VALID_MODES = [
  'emotional_support',
  'overthinking',
  'self_confidence',
  'daily_growth',
  'reflection',
  'focus',
];

/**
 * GET /api/companion?mode=emotional_support
 * Retrieve conversation history for the selected companion mode plus AI status.
 */
router.get('/', (req, res) => {
  const mode = VALID_MODES.includes(req.query.mode) ? req.query.mode : 'emotional_support';
  const db = getDb();
  const messages = db
    .prepare(
      'SELECT id, mode, role, content, is_safety_alert, ai_mode, created_at FROM companion_messages WHERE user_id = ? AND mode = ? ORDER BY created_at ASC LIMIT 100'
    )
    .all(req.user.id, mode)
    .map((m) => ({
      ...m,
      isSafetyAlert: Boolean(m.is_safety_alert),
    }));

  res.json({
    mode,
    messages,
    aiStatus: getAiStatus(),
    crisisResources: getCrisisResources(req.user.country),
  });
});

/**
 * POST /api/companion/message
 * Send a message to the AI Wellness Companion and persist both user and assistant messages.
 */
router.post('/message', async (req, res) => {
  const { mode, message } = req.body || {};
  const cleanMode = VALID_MODES.includes(mode) ? mode : 'emotional_support';
  const cleanMessage = String(message || '').trim();

  if (!cleanMessage) {
    return res.status(400).json({ error: 'Please write a message first.' });
  }
  if (cleanMessage.length > 3000) {
    return res.status(400).json({ error: 'Message is too long (maximum 3000 characters).' });
  }

  const db = getDb();
  const history = db
    .prepare(
      'SELECT role, content FROM companion_messages WHERE user_id = ? AND mode = ? ORDER BY created_at ASC LIMIT 20'
    )
    .all(req.user.id, cleanMode);

  const userMsgId = crypto.randomUUID();
  const userTime = new Date().toISOString();
  db.prepare(`
    INSERT INTO companion_messages (id, user_id, mode, role, content, is_safety_alert, ai_mode, created_at)
    VALUES (?, ?, ?, 'user', ?, 0, ?, ?)
  `).run(userMsgId, req.user.id, cleanMode, cleanMessage, getAiStatus().mode, userTime);

  const result = await generateCompanionReply({
    user: req.user,
    mode: cleanMode,
    history,
    userMessage: cleanMessage,
  });

  const aiMsgId = crypto.randomUUID();
  const aiTime = new Date(Date.now() + 1).toISOString();
  db.prepare(`
    INSERT INTO companion_messages (id, user_id, mode, role, content, is_safety_alert, ai_mode, created_at)
    VALUES (?, ?, ?, 'assistant', ?, ?, ?, ?)
  `).run(
    aiMsgId,
    req.user.id,
    cleanMode,
    result.reply,
    result.isSafetyAlert ? 1 : 0,
    result.aiMode,
    aiTime
  );

  res.status(201).json({
    userMessage: {
      id: userMsgId,
      mode: cleanMode,
      role: 'user',
      content: cleanMessage,
      isSafetyAlert: false,
      created_at: userTime,
    },
    assistantMessage: {
      id: aiMsgId,
      mode: cleanMode,
      role: 'assistant',
      content: result.reply,
      isSafetyAlert: result.isSafetyAlert,
      ai_mode: result.aiMode,
      created_at: aiTime,
    },
    aiStatus: getAiStatus(),
  });
});

/**
 * DELETE /api/companion?mode=emotional_support
 * Clear conversation history for a mode.
 */
router.delete('/', (req, res) => {
  const mode = VALID_MODES.includes(req.query.mode) ? req.query.mode : null;
  const db = getDb();
  if (mode) {
    db.prepare('DELETE FROM companion_messages WHERE user_id = ? AND mode = ?').run(req.user.id, mode);
  } else {
    db.prepare('DELETE FROM companion_messages WHERE user_id = ?').run(req.user.id);
  }
  res.json({ ok: true });
});

export default router;
