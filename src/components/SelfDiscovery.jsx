import React, { useEffect, useState } from 'react';
import { Check, Compass } from 'lucide-react';
import { api } from '../services/api';

const DISCOVERY_MODULES = [
  {
    id: 'values',
    title: 'Personal Values',
    prompts: [
      'Which 3 values feel non-negotiable in how you want to live and treat others?',
      'When did you recently feel proud because your actions matched your values?',
    ],
  },
  {
    id: 'strengths',
    title: 'Strengths',
    prompts: [
      'What qualities do people close to you rely on you for?',
      'What difficult moment did you navigate better than you give yourself credit for?',
    ],
  },
  {
    id: 'triggers',
    title: 'Emotional Triggers',
    prompts: [
      'What kinds of situations tend to drain your calm quickly?',
      'When you feel triggered, what protective need (safety, respect, clarity, rest) is asking for care?',
    ],
  },
  {
    id: 'boundaries',
    title: 'Personal Boundaries',
    prompts: [
      'Where in your daily life do you feel stretched too thin?',
      'What is one polite, clear boundary you want to practice expressing this month?',
    ],
  },
  {
    id: 'habits',
    title: 'Habits',
    prompts: [
      'Which daily habit reliably leaves you feeling steadier afterwards?',
      'Which routine feels heavy right now because you set the bar too high?',
    ],
  },
  {
    id: 'goals',
    title: 'Goals',
    prompts: [
      'What personal growth area matters most to you over the next 90 days — and why?',
      'How would you recognize quiet progress without waiting for perfection?',
    ],
  },
  {
    id: 'communication',
    title: 'Communication Patterns',
    prompts: [
      'When conflict or discomfort appears, do you tend to withdraw, over-explain, or rush to fix?',
      'How can you express an honest feeling using calm "I" statements?',
    ],
  },
  {
    id: 'achievements',
    title: 'Personal Achievements',
    prompts: [
      'List 3 meaningful steps you have taken in the past year that took real effort.',
      'What skill or mindset did you build through those moments?',
    ],
  },
];

export function SelfDiscovery() {
  const [selectedCat, setSelectedCat] = useState('values');
  const [savedMap, setSavedMap] = useState({});
  const [drafts, setDrafts] = useState({});
  const [savedBanner, setSavedBanner] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await api.getDiscovery();
        const map = {};
        for (const r of res.reflections || []) {
          map[`${r.category}::${r.prompt}`] = r.response;
        }
        setSavedMap(map);
        setDrafts(map);
      } catch (err) {
        setError(err.message || 'Could not load self-discovery reflections.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleSave(category, prompt) {
    const key = `${category}::${prompt}`;
    const response = (drafts[key] || '').trim();
    if (!response) {
      setError('Please write a reflection before saving.');
      return;
    }
    setError('');
    setSavedBanner('');
    try {
      await api.saveDiscovery({ category, prompt, response });
      setSavedMap((prev) => ({ ...prev, [key]: response }));
      setSavedBanner('Reflection saved');
    } catch (err) {
      setError(err.message);
    }
  }

  const activeModule = DISCOVERY_MODULES.find((m) => m.id === selectedCat) || DISCOVERY_MODULES[0];

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 style={{ fontSize: '1.45rem', marginBottom: '0.2rem' }}>Self-Discovery Space</h1>
        <p className="subtle" style={{ margin: 0 }}>
          Explore your values, boundaries, and strengths through thoughtful prompts — never used to label or diagnose you.
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {savedBanner && <div className="pill pill-teal" style={{ alignSelf: 'flex-start' }}>{savedBanner}</div>}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        {DISCOVERY_MODULES.map((mod) => {
          const completedCount = mod.prompts.filter((p) => Boolean(savedMap[`${mod.id}::${p}`])).length;
          return (
            <button
              key={mod.id}
              type="button"
              className={`chip-select ${selectedCat === mod.id ? 'active' : ''}`}
              onClick={() => {
                setSelectedCat(mod.id);
                setSavedBanner('');
              }}
            >
              <Compass size={14} />
              {mod.title} ({completedCount}/{mod.prompts.length})
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="card muted">Loading prompts...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {activeModule.prompts.map((prompt) => {
            const key = `${activeModule.id}::${prompt}`;
            const isSaved = Boolean(savedMap[key]);
            return (
              <div key={key} className="card">
                <div className="card-header">
                  <h2 className="card-title" style={{ fontSize: '1.02rem' }}>{prompt}</h2>
                  {isSaved && (
                    <span className="pill pill-teal">
                      <Check size={13} /> Saved
                    </span>
                  )}
                </div>
                <textarea
                  className="textarea"
                  rows={4}
                  placeholder="Write honestly for yourself..."
                  value={drafts[key] || ''}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [key]: e.target.value }))}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleSave(activeModule.id, prompt)}
                  >
                    Save Reflection
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
