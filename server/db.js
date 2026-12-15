import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

let dbInstance = null;

/**
 * Initialize and return the singleton SQLite database connection.
 * Creates parent directories and applies schema migrations if needed.
 */
export function getDb() {
  if (dbInstance) return dbInstance;

  const dbPath = process.env.DB_PATH || path.join(process.cwd(), 'data', 'mindspace.db');
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  dbInstance = new DatabaseSync(dbPath);
  dbInstance.exec('PRAGMA foreign_keys = ON;');
  dbInstance.exec('PRAGMA journal_mode = WAL;');

  initSchema(dbInstance);
  return dbInstance;
}

/**
 * Reset database connection (primarily used in automated tests).
 */
export function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      preferred_name TEXT NOT NULL DEFAULT '',
      age_range TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT '',
      preferred_language TEXT NOT NULL DEFAULT 'en',
      goals TEXT NOT NULL DEFAULT '[]',
      challenges_faced TEXT NOT NULL DEFAULT '[]',
      daily_time_minutes INTEGER NOT NULL DEFAULT 15,
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      theme TEXT NOT NULL DEFAULT 'dark-plum',
      notifications_enabled INTEGER NOT NULL DEFAULT 1,
      ai_memory_enabled INTEGER NOT NULL DEFAULT 1,
      journal_ai_consent INTEGER NOT NULL DEFAULT 0,
      privacy_hide_sensitive_preview INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS moods (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      mood TEXT NOT NULL,
      intensity INTEGER NOT NULL DEFAULT 3,
      notes TEXT NOT NULL DEFAULT '',
      factors TEXT NOT NULL DEFAULT '[]',
      helpful_activities TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_moods_user_date ON moods(user_id, date);

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      title TEXT NOT NULL,
      explanation TEXT NOT NULL DEFAULT '',
      estimated_minutes INTEGER NOT NULL DEFAULT 10,
      completed INTEGER NOT NULL DEFAULT 0,
      reflection TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'user',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_tasks_user_date ON tasks(user_id, date);

    CREATE TABLE IF NOT EXISTS challenges (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      goal_category TEXT NOT NULL,
      duration_days INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      weekly_milestones TEXT NOT NULL DEFAULT '[]',
      is_ai_generated INTEGER NOT NULL DEFAULT 1,
      ai_mode TEXT NOT NULL DEFAULT 'demo',
      started_at TEXT NOT NULL,
      completed_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_challenges_user ON challenges(user_id, status);

    CREATE TABLE IF NOT EXISTS challenge_tasks (
      id TEXT PRIMARY KEY,
      challenge_id TEXT NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      day_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      explanation TEXT NOT NULL,
      estimated_minutes INTEGER NOT NULL DEFAULT 10,
      reflection_question TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      user_reflection TEXT NOT NULL DEFAULT '',
      completed_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_challenge_tasks_challenge ON challenge_tasks(challenge_id, day_number);

    CREATE TABLE IF NOT EXISTS journal_entries (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      entry_type TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      prompt_used TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL,
      ai_summary TEXT NOT NULL DEFAULT '',
      ai_themes TEXT NOT NULL DEFAULT '[]',
      ai_reflection_questions TEXT NOT NULL DEFAULT '[]',
      ai_analyzed_with_consent INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_journal_user_date ON journal_entries(user_id, date);

    CREATE TABLE IF NOT EXISTS companion_messages (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      mode TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      is_safety_alert INTEGER NOT NULL DEFAULT 0,
      ai_mode TEXT NOT NULL DEFAULT 'demo',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_companion_user_mode ON companion_messages(user_id, mode, created_at);

    CREATE TABLE IF NOT EXISTS self_discovery (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category TEXT NOT NULL,
      prompt TEXT NOT NULL,
      response TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_discovery_user_cat ON self_discovery(user_id, category);

    CREATE TABLE IF NOT EXISTS daily_reflections (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      content TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, date)
    );
  `);
}

/**
 * Safely parse a JSON string column with a fallback value.
 */
export function safeJsonParse(value, fallback) {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}
