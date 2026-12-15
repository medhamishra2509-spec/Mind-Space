async function request(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const message = (data && data.error) || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  health: () => request('/api/health'),

  // Auth & Onboarding
  register: (payload) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  me: () => request('/api/auth/me'),
  completeOnboarding: (payload) =>
    request('/api/auth/onboarding', { method: 'POST', body: JSON.stringify(payload) }),

  // Dashboard
  getDashboard: (date) => request(`/api/dashboard${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  saveDailyReflection: (payload) =>
    request('/api/dashboard/reflection', { method: 'PUT', body: JSON.stringify(payload) }),

  // Moods
  getMoods: () => request('/api/moods'),
  createMood: (payload) => request('/api/moods', { method: 'POST', body: JSON.stringify(payload) }),
  deleteMood: (id) => request(`/api/moods/${id}`, { method: 'DELETE' }),

  // Tasks
  getTasks: (date) => request(`/api/tasks${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  createTask: (payload) => request('/api/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  updateTask: (id, payload) => request(`/api/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteTask: (id) => request(`/api/tasks/${id}`, { method: 'DELETE' }),

  // Challenges
  getChallenges: () => request('/api/challenges'),
  generateChallenge: (payload) =>
    request('/api/challenges/generate', { method: 'POST', body: JSON.stringify(payload) }),
  updateChallengeStatus: (id, status) =>
    request(`/api/challenges/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  updateChallengeTask: (challengeId, taskId, payload) =>
    request(`/api/challenges/${challengeId}/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteChallenge: (id) => request(`/api/challenges/${id}`, { method: 'DELETE' }),

  // Journal
  getJournal: () => request('/api/journal'),
  createJournal: (payload) => request('/api/journal', { method: 'POST', body: JSON.stringify(payload) }),
  analyzeJournal: (id) =>
    request(`/api/journal/${id}/analyze`, {
      method: 'POST',
      body: JSON.stringify({ explicitConsent: true }),
    }),
  deleteJournal: (id) => request(`/api/journal/${id}`, { method: 'DELETE' }),

  // AI Companion
  getCompanion: (mode) => request(`/api/companion?mode=${encodeURIComponent(mode)}`),
  sendCompanionMessage: (payload) =>
    request('/api/companion/message', { method: 'POST', body: JSON.stringify(payload) }),
  clearCompanion: (mode) =>
    request(`/api/companion${mode ? `?mode=${encodeURIComponent(mode)}` : ''}`, { method: 'DELETE' }),

  // Self-Discovery
  getDiscovery: () => request('/api/discovery'),
  saveDiscovery: (payload) => request('/api/discovery', { method: 'PUT', body: JSON.stringify(payload) }),

  // Analytics
  getAnalytics: () => request('/api/analytics'),

  // User Settings & Privacy
  updateSettings: (payload) =>
    request('/api/user/settings', { method: 'PATCH', body: JSON.stringify(payload) }),
  exportData: () => request('/api/user/export'),
  deleteAccount: () => request('/api/user/account', { method: 'DELETE' }),
};
