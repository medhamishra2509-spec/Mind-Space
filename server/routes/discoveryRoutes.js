import { Router } from 'express';
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

const VALID_CATEGORIES = [
  'values',
  'strengths',
  'triggers',
  'boundaries',
  'habits',
  'goals',
  'communication',
  'achievements',
];

/**
 * GET /api/discovery
 */
router.get('/', (req, res) => {
  const db = getDb();
  const reflections = db
    .prepare('SELECT * FROM self_discovery WHERE user_id = ? ORDER BY updated_at DESC')
    .all(req.user.id);
  res.json({ reflections });
});

/**
 * PUT /api/discovery
 * Save or update a reflection response for a self-discovery exercise prompt.
 */
router.put('/', (req, res) => {
  const { category, prompt, response } = req.body || {};
  if (!VALID_CATEGORIES.includes(category)) {
    return res.status(400).json({ error: 'Invalid self-discovery category.' });
  }

  const cleanPrompt = String(prompt || '').trim().slice(0, 300);
  const cleanResponse = String(response || '').trim().slice(0, 4000);
  if (!cleanPrompt || !cleanResponse) {
    return res.status(400).json({ error: 'Please write a thoughtful reflection before saving.' });
  }

  const db = getDb();
  const existing = db
    .prepare('SELECT id FROM self_discovery WHERE user_id = ? AND category = ? AND prompt = ?')
    .get(req.user.id, category, cleanPrompt);

  const now = new Date().toISOString();
  if (existing) {
    db.prepare('UPDATE self_discovery SET response = ?, updated_at = ? WHERE id = ?').run(
      cleanResponse,
      now,
      existing.id
    );
    const updated = db.prepare('SELECT * FROM self_discovery WHERE id = ?').get(existing.id);
    return res.json({ reflection: updated });
  }

  const id = crypto.randomUUID();
  db.prepare(`
    INSERT INTO self_discovery (id, user_id, category, prompt, response, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, req.user.id, category, cleanPrompt, cleanResponse, now);

  const created = db.prepare('SELECT * FROM self_discovery WHERE id = ?').get(id);
  res.status(201).json({ reflection: created });
});

export default router;
