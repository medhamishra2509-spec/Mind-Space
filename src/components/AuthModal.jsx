import React, { useState } from 'react';
import { Lock, Mail, Sparkles, User, X } from 'lucide-react';
import { api } from '../services/api';

export function AuthModal({ initialMode = 'register', onClose, onSuccess }) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [preferredName, setPreferredName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    try {
      const data =
        mode === 'register'
          ? await api.register({ email: email.trim(), password, preferredName: preferredName.trim() })
          : await api.login({ email: email.trim(), password });
      onSuccess(data.user);
    } catch (err) {
      setError(err.message || 'Unable to authenticate. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal-card fade-in" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <div className="brand-mark">
            <span className="brand-orb">
              <Sparkles size={16} />
            </span>
            <span>{mode === 'register' ? 'Create Your MindSpace' : 'Welcome Back'}</span>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <p className="muted" style={{ fontSize: '0.9rem', marginBottom: '1.1rem' }}>
          {mode === 'register'
            ? 'Start a calm, private personal growth space. No medical disclosures required.'
            : 'Sign in to continue your mood check-ins, challenges, and private journal.'}
        </p>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {mode === 'register' && (
            <div>
              <label className="field-label" htmlFor="auth-name">
                Preferred Name (optional)
              </label>
              <div style={{ position: 'relative' }}>
                <User size={16} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--text-muted)' }} />
                <input
                  id="auth-name"
                  className="input"
                  style={{ paddingLeft: 38 }}
                  type="text"
                  placeholder="How should we greet you?"
                  value={preferredName}
                  onChange={(e) => setPreferredName(e.target.value)}
                />
              </div>
            </div>
          )}

          <div>
            <label className="field-label" htmlFor="auth-email">
              Email Address
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--text-muted)' }} />
              <input
                id="auth-email"
                className="input"
                style={{ paddingLeft: 38 }}
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="auth-password">
              Password (min. 8 characters)
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--text-muted)' }} />
              <input
                id="auth-password"
                className="input"
                style={{ paddingLeft: 38 }}
                type="password"
                required
                minLength={8}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading} style={{ marginTop: '0.3rem' }}>
            {loading ? 'Please wait...' : mode === 'register' ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: '1.1rem', textAlign: 'center', fontSize: '0.88rem' }} className="muted">
          {mode === 'register' ? (
            <>
              Already have an account?{' '}
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ color: 'var(--accent-lavender)', padding: '0 4px' }}
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
              >
                Sign in
              </button>
            </>
          ) : (
            <>
              New to MindSpace?{' '}
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ color: 'var(--accent-lavender)', padding: '0 4px' }}
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
              >
                Create an account
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
