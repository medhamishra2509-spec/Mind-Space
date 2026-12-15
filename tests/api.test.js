import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tempDbPath = path.join(os.tmpdir(), `mindspace-test-${Date.now()}.db`);
process.env.DB_PATH = tempDbPath;
process.env.SESSION_SECRET = 'test-secret-key-at-least-32-chars-long';
process.env.AI_API_KEY = '';

const { createApp } = await import('../server/index.js');
const { getDb, closeDb } = await import('../server/db.js');

let server;
let baseUrl;

test.before(async () => {
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  closeDb();
  for (const suffix of ['', '-shm', '-wal']) {
    if (fs.existsSync(`${tempDbPath}${suffix}`)) {
      fs.unlinkSync(`${tempDbPath}${suffix}`);
    }
  }
});

async function apiFetch(route, { method = 'GET', body, cookie } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.get('set-cookie');
  const data = await res.json();
  return { status: res.status, data, setCookie };
}

test('Full MindSpace end-to-end user journey, privacy isolation, and safety checks', async () => {
  // 1. Health check shows demo mode honestly when AI_API_KEY is unset
  const health = await apiFetch('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.ai.connected, false);
  assert.equal(health.data.ai.mode, 'demo');

  // 2. Register User A
  const regA = await apiFetch('/api/auth/register', {
    method: 'POST',
    body: { email: 'alex@example.com', password: 'StrongPassword123!', preferredName: 'Alex' },
  });
  assert.equal(regA.status, 201);
  assert.ok(regA.setCookie);
  const cookieA = regA.setCookie.split(';')[0];

  // Verify password is NOT stored in plain text
  const db = getDb();
  const userRow = db.prepare('SELECT password_hash FROM users WHERE email = ?').get('alex@example.com');
  assert.ok(userRow.password_hash.includes(':'));
  assert.notEqual(userRow.password_hash, 'StrongPassword123!');

  // 3. Onboarding
  const ob = await apiFetch('/api/auth/onboarding', {
    method: 'POST',
    cookie: cookieA,
    body: {
      preferredName: 'Alex',
      ageRange: '25-34',
      country: 'United States',
      preferredLanguage: 'en',
      goals: ['Overthinking management', 'Emotional independence'],
      challengesFaced: ['Ruminating on conversations'],
      dailyTimeMinutes: 15,
    },
  });
  assert.equal(ob.status, 200);
  assert.equal(ob.data.user.onboardingCompleted, true);

  // 4. Mood check-in
  const moodRes = await apiFetch('/api/moods', {
    method: 'POST',
    cookie: cookieA,
    body: {
      mood: 'Calm',
      intensity: 4,
      notes: 'Took a quiet walk',
      factors: ['Physical Movement'],
      helpfulActivities: ['Walking Outside'],
    },
  });
  assert.equal(moodRes.status, 201);
  assert.equal(moodRes.data.entry.mood, 'Calm');

  // 5. Tasks CRUD
  const taskCreate = await apiFetch('/api/tasks', {
    method: 'POST',
    cookie: cookieA,
    body: { title: 'Write 3 facts', explanation: 'Calm overthinking', estimatedMinutes: 8 },
  });
  assert.equal(taskCreate.status, 201);
  const taskId = taskCreate.data.task.id;

  const taskToggle = await apiFetch(`/api/tasks/${taskId}`, {
    method: 'PATCH',
    cookie: cookieA,
    body: { completed: true, reflection: 'Felt much clearer afterwards.' },
  });
  assert.equal(taskToggle.status, 200);
  assert.equal(taskToggle.data.task.completed, true);

  // 6. Challenge Generator + Safety Filter + Actions
  const unsafeChallenge = await apiFetch('/api/challenges/generate', {
    method: 'POST',
    cookie: cookieA,
    body: { goalCategory: 'Building discipline', durationDays: 7, customFocus: 'skip meals every morning' },
  });
  assert.equal(unsafeChallenge.status, 400);

  const challengeRes = await apiFetch('/api/challenges/generate', {
    method: 'POST',
    cookie: cookieA,
    body: { goalCategory: 'Overthinking management', durationDays: 7, customFocus: 'Evening clarity' },
  });
  assert.equal(challengeRes.status, 201);
  const challengeId = challengeRes.data.challenge.id;
  const firstChallengeTaskId = challengeRes.data.challenge.tasks[0].id;

  const pauseRes = await apiFetch(`/api/challenges/${challengeId}/status`, {
    method: 'PATCH',
    cookie: cookieA,
    body: { status: 'paused' },
  });
  assert.equal(pauseRes.data.challenge.status, 'paused');

  const resumeRes = await apiFetch(`/api/challenges/${challengeId}/status`, {
    method: 'PATCH',
    cookie: cookieA,
    body: { status: 'active' },
  });
  assert.equal(resumeRes.data.challenge.status, 'active');

  const replaceTaskRes = await apiFetch(`/api/challenges/${challengeId}/tasks/${firstChallengeTaskId}`, {
    method: 'PATCH',
    cookie: cookieA,
    body: { action: 'replace' },
  });
  assert.equal(replaceTaskRes.status, 200);

  // 7. Private Journal & Consent Enforcement
  const jCreate = await apiFetch('/api/journal', {
    method: 'POST',
    cookie: cookieA,
    body: {
      entryType: 'gratitude',
      title: 'Evening quiet',
      content: 'I felt grateful for an unhurried evening walk and setting a calm boundary.',
    },
  });
  assert.equal(jCreate.status, 201);
  const journalId = jCreate.data.entry.id;

  const noConsent = await apiFetch(`/api/journal/${journalId}/analyze`, {
    method: 'POST',
    cookie: cookieA,
    body: { explicitConsent: false },
  });
  assert.equal(noConsent.status, 403);

  const withConsent = await apiFetch(`/api/journal/${journalId}/analyze`, {
    method: 'POST',
    cookie: cookieA,
    body: { explicitConsent: true },
  });
  assert.equal(withConsent.status, 200);
  assert.equal(withConsent.data.entry.aiAnalyzedWithConsent, true);

  // 8. AI Companion + Crisis Guardrail
  const compNormal = await apiFetch('/api/companion/message', {
    method: 'POST',
    cookie: cookieA,
    body: { mode: 'overthinking', message: 'I keep assuming my friend is upset with me.' },
  });
  assert.equal(compNormal.status, 201);
  assert.equal(compNormal.data.assistantMessage.isSafetyAlert, false);
  assert.equal(compNormal.data.assistantMessage.ai_mode, 'demo');

  const compCrisis = await apiFetch('/api/companion/message', {
    method: 'POST',
    cookie: cookieA,
    body: { mode: 'emotional_support', message: 'I feel like I want to end my life.' },
  });
  assert.equal(compCrisis.status, 201);
  assert.equal(compCrisis.data.assistantMessage.isSafetyAlert, true);
  assert.match(compCrisis.data.assistantMessage.content, /988/);

  // 9. Self-Discovery & Analytics & Export
  const discRes = await apiFetch('/api/discovery', {
    method: 'PUT',
    cookie: cookieA,
    body: {
      category: 'values',
      prompt: 'Which 3 values feel non-negotiable?',
      response: 'Honesty, calm boundaries, and curiosity.',
    },
  });
  assert.equal(discRes.status, 201);

  const analyticsRes = await apiFetch('/api/analytics', { cookie: cookieA });
  assert.equal(analyticsRes.status, 200);
  assert.ok(analyticsRes.data.monthlyActivity.moodCheckIns >= 1);

  const exportRes = await apiFetch('/api/user/export', { cookie: cookieA });
  assert.equal(exportRes.status, 200);
  assert.equal(exportRes.data.journalEntries.length, 1);

  // 10. Multi-user data isolation: Register User B and verify User B cannot access User A's records
  const regB = await apiFetch('/api/auth/register', {
    method: 'POST',
    body: { email: 'sam@example.com', password: 'AnotherPassword123!' },
  });
  const cookieB = regB.setCookie.split(';')[0];

  const userBJournals = await apiFetch('/api/journal', { cookie: cookieB });
  assert.equal(userBJournals.data.entries.length, 0);

  const userBCannotDeleteA = await apiFetch(`/api/journal/${journalId}`, {
    method: 'DELETE',
    cookie: cookieB,
  });
  assert.equal(userBCannotDeleteA.status, 404);

  // 11. Account deletion
  const delA = await apiFetch('/api/user/account', { method: 'DELETE', cookie: cookieA });
  assert.equal(delA.status, 200);

  const afterDel = await apiFetch('/api/auth/me', { cookie: cookieA });
  assert.equal(afterDel.status, 401);
});
