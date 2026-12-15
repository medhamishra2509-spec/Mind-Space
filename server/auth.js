import crypto from 'node:crypto';
import { getDb, safeJsonParse } from './db.js';

const COOKIE_NAME = 'mindspace_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

function getSessionSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  // Ephemeral fallback secret per process when SESSION_SECRET is unset in dev
  if (!globalThis.__mindspaceEphemeralSecret) {
    globalThis.__mindspaceEphemeralSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalThis.__mindspaceEphemeralSecret;
}

/**
 * Hash a plaintext password using scrypt with a unique random 16-byte salt.
 */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

/**
 * Verify a plaintext password against a stored salt:hash string in constant time.
 */
export function verifyPassword(password, storedHash) {
  const parts = String(storedHash || '').split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

/**
 * Create an HMAC-SHA256 signed session token containing userId and expiration.
 */
export function createSessionToken(userId) {
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp })).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

/**
 * Verify a signed session token and return its payload if valid and unexpired.
 */
export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed.uid || !parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Parse cookies from an incoming HTTP request header.
 */
export function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    cookies[key] = val;
  }
  return cookies;
}

/**
 * Set the HttpOnly session cookie on the Express response.
 */
export function setSessionCookie(res, userId) {
  const token = createSessionToken(userId);
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: SESSION_TTL_MS,
    path: '/',
  });
}

/**
 * Clear the session cookie on logout or account deletion.
 */
export function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

/**
 * Format a database user row into a safe client-facing profile object (no password_hash).
 */
export function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    preferredName: row.preferred_name,
    ageRange: row.age_range,
    country: row.country,
    preferredLanguage: row.preferred_language,
    goals: safeJsonParse(row.goals, []),
    challengesFaced: safeJsonParse(row.challenges_faced, []),
    dailyTimeMinutes: row.daily_time_minutes,
    onboardingCompleted: Boolean(row.onboarding_completed),
    theme: row.theme,
    notificationsEnabled: Boolean(row.notifications_enabled),
    aiMemoryEnabled: Boolean(row.ai_memory_enabled),
    journalAiConsent: Boolean(row.journal_ai_consent),
    privacyHideSensitivePreview: Boolean(row.privacy_hide_sensitive_preview),
    isMinor: row.age_range === '13-17',
    createdAt: row.created_at,
  };
}

/**
 * Express middleware that authenticates the request via the signed session cookie.
 */
export function requireAuth(req, res, next) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[COOKIE_NAME];
  const session = verifySessionToken(token);
  if (!session) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  const db = getDb();
  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(session.uid);
  if (!userRow) {
    clearSessionCookie(res);
    return res.status(401).json({ error: 'Session expired or user no longer exists.' });
  }

  req.user = sanitizeUser(userRow);
  next();
}
