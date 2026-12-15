import React, { useState, useEffect } from 'react';
import { BookLock, Lock, Sparkles, Trash2, X } from 'lucide-react';
import { api } from '../services/api';

const JOURNAL_TYPES = [
  { id: 'free', label: 'Free Writing', prompt: 'Write whatever is on your mind today without filtering.' },
  { id: 'gratitude', label: 'Daily Gratitude', prompt: 'List 3 quiet moments, people, or things you appreciated today.' },
  { id: 'emotional_reflection', label: 'Emotional Reflection', prompt: 'What emotion stood out most today, and what might it be telling you?' },
  { id: 'self_discovery', label: 'Self-Discovery', prompt: 'When did you feel most authentic or at ease with yourself this week?' },
  { id: 'achievement', label: 'Achievement Journal', prompt: 'What small or meaningful step did you handle with effort or courage?' },
  { id: 'lessons_learned', label: 'Lessons Learned', prompt: 'What did a recent challenge teach you about your boundaries or priorities?' },
];

export function Journal() {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [entryType, setEntryType] = useState('free');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [consentTarget, setConsentTarget] = useState(null);
  const [analyzingId, setAnalyzingId] = useState(null);
  const [safetyAlertMsg, setSafetyAlertMsg] = useState('');
  const [error, setError] = useState('');

  const activeType = JOURNAL_TYPES.find((t) => t.id === entryType) || JOURNAL_TYPES[0];

  async function loadEntries() {
    setLoading(true);
    setError('');
    try {
      const res = await api.getJournal();
      setEntries(res.entries || []);
    } catch (err) {
      setError(err.message || 'Could not load journal entries.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEntries();
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    if (!content.trim()) {
      setError('Please write something in your journal before saving.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await api.createJournal({
        date: todayStr,
        entryType,
        title: title.trim(),
        promptUsed: activeType.prompt,
        content: content.trim(),
      });
      setEntries((prev) => [res.entry, ...prev]);
      setTitle('');
      setContent('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmedAnalyze() {
    if (!consentTarget) return;
    const id = consentTarget.id;
    setConsentTarget(null);
    setAnalyzingId(id);
    setError('');
    setSafetyAlertMsg('');

    try {
      const res = await api.analyzeJournal(id);
      setEntries((prev) => prev.map((e) => (e.id === id ? res.entry : e)));
      if (res.isSafetyAlert && res.crisisMessage) {
        setSafetyAlertMsg(res.crisisMessage);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzingId(null);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteJournal(id);
      setEntries((prev) => prev.filter((e) => e.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', marginBottom: '0.2rem' }}>Private Journal</h1>
          <p className="subtle" style={{ margin: 0 }}>
            Your entries stay private in your account. Nothing is shared with AI unless you explicitly click &amp; consent.
          </p>
        </div>
        <span className="pill pill-teal">
          <Lock size={13} /> Consent-First Privacy
        </span>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {safetyAlertMsg && (
        <div className="alert alert-safety" style={{ whiteSpace: 'pre-wrap' }}>
          {safetyAlertMsg}
        </div>
      )}

      {/* Composer */}
      <form onSubmit={handleSave} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
          {JOURNAL_TYPES.map((jt) => (
            <button
              key={jt.id}
              type="button"
              className={`chip-select ${entryType === jt.id ? 'active' : ''}`}
              onClick={() => setEntryType(jt.id)}
            >
              {jt.label}
            </button>
          ))}
        </div>

        <div className="alert" style={{ padding: '0.75rem 1rem', fontSize: '0.88rem' }}>
          <strong>Prompt:</strong> <span className="muted">{activeType.prompt}</span>
        </div>

        <div>
          <label className="field-label" htmlFor="j-title">
            Title (optional)
          </label>
          <input
            id="j-title"
            className="input"
            type="text"
            placeholder="Give this reflection a short title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="j-content">
            Your Reflection
          </label>
          <textarea
            id="j-content"
            className="textarea"
            rows={6}
            placeholder="Write freely at your own pace..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <span className="subtle">
            <BookLock size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            Stored privately without AI access by default
          </span>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving Entry...' : 'Save Private Entry'}
          </button>
        </div>
      </form>

      {/* Saved Entries */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <h2 style={{ fontSize: '1.15rem', margin: 0 }}>Saved Entries ({entries.length})</h2>
        {loading ? (
          <div className="card muted">Loading your journal...</div>
        ) : entries.length === 0 ? (
          <div className="card muted">Your journal is empty. Write your first reflection above whenever you&apos;re ready.</div>
        ) : (
          entries.map((entry) => {
            const typeLabel = JOURNAL_TYPES.find((t) => t.id === entry.entry_type)?.label || entry.entry_type;
            return (
              <div key={entry.id} className="card">
                <div className="card-header">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span className="pill">{typeLabel}</span>
                      <span className="subtle">{entry.date}</span>
                    </div>
                    <h3 style={{ margin: '0.45rem 0 0', fontSize: '1.05rem' }}>
                      {entry.title || 'Untitled Reflection'}
                    </h3>
                  </div>
                  <div style={{ display: 'flex', gap: '0.45rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={analyzingId === entry.id}
                      onClick={() => setConsentTarget(entry)}
                    >
                      <Sparkles size={14} />
                      {analyzingId === entry.id ? 'Reflecting...' : 'Optional AI Reflection'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDelete(entry.id)}
                      aria-label="Delete journal entry"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <p style={{ whiteSpace: 'pre-wrap', margin: '0.4rem 0 0', fontSize: '0.93rem' }} className="muted">
                  {entry.content}
                </p>

                {entry.aiAnalyzedWithConsent && entry.ai_summary && (
                  <div className="alert" style={{ marginTop: '1rem' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem', marginBottom: '0.35rem', color: 'var(--accent-lavender)' }}>
                      AI Reflection Summary (Generated with your consent)
                    </div>
                    <p style={{ margin: '0 0 0.5rem', fontSize: '0.88rem' }}>{entry.ai_summary}</p>
                    {entry.aiThemes?.length > 0 && (
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                        {entry.aiThemes.map((th) => (
                          <span key={th} className="pill pill-teal" style={{ fontSize: '0.74rem' }}>
                            {th}
                          </span>
                        ))}
                      </div>
                    )}
                    {entry.aiReflectionQuestions?.length > 0 && (
                      <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.85rem' }} className="muted">
                        {entry.aiReflectionQuestions.map((q) => (
                          <li key={q}>{q}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Explicit Consent Modal */}
      {consentTarget && (
        <div className="modal-backdrop" onClick={() => setConsentTarget(null)}>
          <div className="card modal-card fade-in" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3 className="card-title">
                <Lock size={17} color="var(--accent-lavender)" /> Consent Required for AI Reflection
              </h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConsentTarget(null)}>
                <X size={16} />
              </button>
            </div>
            <p className="muted" style={{ fontSize: '0.92rem' }}>
              MindSpace keeps your private journal isolated by default. Would you like to send this single entry
              (&ldquo;{consentTarget.title || 'Untitled Reflection'}&rdquo;) to the AI reflection service to summarize
              themes and suggest gentle reflection questions?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConsentTarget(null)}>
                Keep Completely Private
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleConfirmedAnalyze}>
                I Consent — Generate Summary
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
