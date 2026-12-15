import React, { useEffect, useRef, useState } from 'react';
import {
  Brain,
  Heart,
  Info,
  MessageSquareHeart,
  Send,
  ShieldAlert,
  Sparkles,
  Sun,
  Target,
  Trash2,
} from 'lucide-react';
import { api } from '../services/api';

const MODES = [
  {
    id: 'emotional_support',
    label: 'Emotional Support',
    desc: 'Listen without judgment and untangle heavy feelings gently.',
    icon: Heart,
    starters: [
      'I feel emotionally drained today and I am not sure why.',
      'I had an uncomfortable conversation and feel unsettled.',
      'I want to talk through what is weighing on my mind.',
    ],
  },
  {
    id: 'overthinking',
    label: 'Overthinking Assistant',
    desc: 'Separate observable facts from assumptions and worst-case fears.',
    icon: Brain,
    starters: [
      'My mind keeps replaying a message I sent earlier.',
      'Help me separate facts from assumptions about a stressful situation.',
      'I keep worrying about what could go wrong this week.',
    ],
  },
  {
    id: 'self_confidence',
    label: 'Self-Confidence Coach',
    desc: 'Build realistic self-trust and challenge harsh self-talk.',
    icon: Sparkles,
    starters: [
      'I keep doubting whether I am capable enough.',
      'Help me prepare calmly for something outside my comfort zone.',
      'How can I stop comparing my pace to other people?',
    ],
  },
  {
    id: 'daily_growth',
    label: 'Daily Growth Coach',
    desc: 'Design practical routines and small achievable daily tasks.',
    icon: Sun,
    starters: [
      'Help me build a gentle 15-minute morning routine.',
      'What is one small habit I can practice on low-energy days?',
      'I want more consistency without burning myself out.',
    ],
  },
  {
    id: 'reflection',
    label: 'Reflection Assistant',
    desc: 'Extract calm lessons and perspective from an experience.',
    icon: MessageSquareHeart,
    starters: [
      'Help me reflect on what I learned from a mistake this week.',
      'What boundary was trying to get my attention recently?',
      'Help me close today with a balanced reflection.',
    ],
  },
  {
    id: 'focus',
    label: 'Focus Coach',
    desc: 'Break overwhelming tasks into small, concrete next steps.',
    icon: Target,
    starters: [
      'I have a big task and keep procrastinating on starting.',
      'Help me plan one calm 10-minute focus block right now.',
      'Everything feels urgent — help me pick one priority.',
    ],
  },
];

export function AICompanion({ user }) {
  const [mode, setMode] = useState('emotional_support');
  const [messages, setMessages] = useState([]);
  const [aiStatus, setAiStatus] = useState(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  const activeMode = MODES.find((m) => m.id === mode) || MODES[0];

  async function loadConversation(targetMode) {
    setLoading(true);
    setError('');
    try {
      const res = await api.getCompanion(targetMode);
      setMessages(res.messages || []);
      setAiStatus(res.aiStatus);
    } catch (err) {
      setError(err.message || 'Failed to load conversation.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadConversation(mode);
  }, [mode]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  async function handleSend(textToSend) {
    const clean = (textToSend ?? input).trim();
    if (!clean || sending) return;
    setError('');
    setSending(true);
    if (textToSend === undefined) setInput('');

    try {
      const res = await api.sendCompanionMessage({ mode, message: clean });
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
      setAiStatus(res.aiStatus);
    } catch (err) {
      setError(err.message || 'Could not send message.');
    } finally {
      setSending(false);
    }
  }

  async function handleClear() {
    try {
      await api.clearCompanion(mode);
      setMessages([]);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      {/* Header & Mode Info */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.85rem' }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', marginBottom: '0.25rem' }}>AI Wellness Companion</h1>
          <p className="subtle" style={{ margin: 0 }}>
            Thoughtful reflection &amp; coaching — never a substitute for licensed therapy or medical care.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          {aiStatus && (
            <span className={`pill ${aiStatus.connected ? 'pill-teal' : 'pill-amber'}`}>
              {aiStatus.connected ? `Live AI (${aiStatus.provider})` : 'Clearly Labeled Demo Mode (No API Key Set)'}
            </span>
          )}
          {user?.aiMemoryEnabled && user?.goals?.length > 0 && (
            <span className="pill">Goal Memory Active</span>
          )}
        </div>
      </div>

      {/* Mode Selector */}
      <div className="grid-3" style={{ gap: '0.75rem' }}>
        {MODES.map((m) => {
          const Icon = m.icon;
          const isSelected = m.id === mode;
          return (
            <button
              key={m.id}
              type="button"
              className="card card-interactive"
              onClick={() => setMode(m.id)}
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                padding: '0.95rem 1.05rem',
                borderColor: isSelected ? 'var(--accent-violet)' : undefined,
                background: isSelected ? 'rgba(139, 111, 232, 0.16)' : undefined,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, fontSize: '0.95rem', marginBottom: '0.25rem' }}>
                <Icon size={16} color="var(--accent-lavender)" />
                {m.label}
              </div>
              <div className="subtle" style={{ fontSize: '0.8rem' }}>{m.desc}</div>
            </button>
          );
        })}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Conversation Area */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', minHeight: 420 }}>
        <div className="card-header" style={{ borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.85rem' }}>
          <div>
            <div style={{ fontWeight: 600 }}>{activeMode.label}</div>
            <div className="subtle" style={{ fontSize: '0.8rem' }}>
              <Info size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              AI companion cannot diagnose conditions, prescribe treatment, or replace human support.
            </div>
          </div>
          {messages.length > 0 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleClear}>
              <Trash2 size={14} /> Clear Thread
            </button>
          )}
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', maxHeight: 420, padding: '0.5rem 0', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {loading ? (
            <div className="subtle">Loading conversation...</div>
          ) : messages.length === 0 ? (
            <div style={{ padding: '1rem 0' }}>
              <p className="muted" style={{ marginBottom: '0.85rem' }}>
                Start wherever you are. Here are a few gentle conversation starters for <strong>{activeMode.label}</strong>:
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
                {activeMode.starters.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="chip-select"
                    onClick={() => handleSend(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  style={{
                    alignSelf: isUser ? 'flex-end' : 'flex-start',
                    maxWidth: '84%',
                    padding: '0.9rem 1.05rem',
                    borderRadius: 16,
                    background: msg.isSafetyAlert
                      ? 'rgba(234, 179, 108, 0.16)'
                      : isUser
                      ? 'var(--gradient-accent)'
                      : 'rgba(184, 165, 232, 0.09)',
                    border: msg.isSafetyAlert
                      ? '1px solid rgba(234, 179, 108, 0.45)'
                      : isUser
                      ? 'none'
                      : '1px solid var(--border-subtle)',
                    color: isUser ? '#fff' : 'var(--text-primary)',
                    whiteSpace: 'pre-wrap',
                    fontSize: '0.93rem',
                    lineHeight: 1.55,
                  }}
                >
                  {msg.isSafetyAlert && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, color: 'var(--accent-amber)', marginBottom: '0.4rem' }}>
                      <ShieldAlert size={16} /> Immediate Human Support Recommended
                    </div>
                  )}
                  {msg.content}
                </div>
              );
            })
          )}
          {sending && (
            <div className="subtle" style={{ padding: '0.5rem 0.75rem' }}>
              MindSpace Companion is reflecting...
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          style={{
            display: 'flex',
            gap: '0.65rem',
            paddingTop: '0.9rem',
            borderTop: '1px solid var(--border-subtle)',
            alignItems: 'flex-end',
          }}
        >
          <textarea
            className="textarea"
            rows={2}
            style={{ minHeight: 54 }}
            placeholder={`Share what's on your mind in ${activeMode.label}...`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
          <button type="submit" className="btn btn-primary" disabled={sending || !input.trim()}>
            <Send size={16} /> Send
          </button>
        </form>
      </div>
    </div>
  );
}
