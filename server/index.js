import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { getDb } from './db.js';
import { getAiStatus } from './aiService.js';
import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import moodRoutes from './routes/moodRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import challengeRoutes from './routes/challengeRoutes.js';
import journalRoutes from './routes/journalRoutes.js';
import companionRoutes from './routes/companionRoutes.js';
import discoveryRoutes from './routes/discoveryRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import userRoutes from './routes/userRoutes.js';

// Load simple .env file if present without needing external dotenv dependency
function loadEnvFile() {
  const envPath = path.join(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile();

/**
 * Build and configure the Express application (exported for testing and server startup).
 */
export function createApp() {
  getDb();
  const app = express();

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, ai: getAiStatus() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/moods', moodRoutes);
  app.use('/api/tasks', taskRoutes);
  app.use('/api/challenges', challengeRoutes);
  app.use('/api/journal', journalRoutes);
  app.use('/api/companion', companionRoutes);
  app.use('/api/discovery', discoveryRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/user', userRoutes);

  // Serve built frontend assets in production or whenever dist/ exists
  const distPath = path.join(process.cwd(), 'dist');
  if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'An unexpected server error occurred. Please try again.' });
  });

  return app;
}

// Start server only when executed directly
const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isDirectRun) {
  const port = Number(process.env.PORT) || 3001;
  const app = createApp();
  app.listen(port, () => {
    const ai = getAiStatus();
    console.log(`MindSpace server running on http://localhost:${port} (AI mode: ${ai.mode})`);
  });
}
