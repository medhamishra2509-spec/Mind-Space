import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookLock,
  CheckCircle2,
  Compass,
  Flame,
  HeartHandshake,
  Lock,
  MessageSquareHeart,
  ShieldCheck,
  Smile,
  Sparkles,
  X,
} from 'lucide-react';
import { ProgressRing } from './Charts';

const SAMPLE_TESTIMONIALS = [
  {
    name: 'Maya R. (Sample Demo Profile)',
    focus: 'Overthinking & Daily Routines',
    quote:
      'Separating facts from assumptions in the AI companion helped me pause before spiraling after work.',
  },
  {
    name: 'Daniel K. (Sample Demo Profile)',
    focus: 'Concentration & Self-Trust',
    quote:
      'The 7-day focus challenge kept things small enough that I actually finished every single day without burnout.',
  },
  {
    name: 'Priya S. (Sample Demo Profile)',
    focus: 'Emotional Independence',
    quote:
      'Seeing my weekly mood patterns alongside my journal reflections gave me clarity without feeling judged.',
  },
];

const POLICY_DOCS = {
  privacy: {
    title: 'Privacy & Data Ownership',
    body: [
      'Your journal entries, mood logs, and personal goals belong strictly to you and are isolated to your account.',
      'Private journal entries are never automatically transmitted to an AI service unless you explicitly request an AI summary.',
      'You can export your full wellness history as JSON or permanently delete your account at any time from Settings.',
    ],
  },
  safety: {
    title: 'Safety & Responsible AI Policy',
    body: [
      'MindSpace is a personal mental wellness and self-growth companion, NOT a replacement for licensed therapy, counseling, or medical care.',
      'MindSpace AI never diagnoses mental disorders, prescribes medication, or claims to be a human clinician.',
      'If you express immediate danger or thoughts of self-harm, MindSpace directs you to verified human crisis hotlines and local emergency services.',
    ],
  },
  terms: {
    title: 'Terms of Supportive Use',
    body: [
      'MindSpace offers reflective tools, habit builders, and non-clinical self-growth prompts at your own pace.',
      'If you are under 18, MindSpace applies stricter privacy defaults and encourages involving a trusted adult when facing difficult situations.',
    ],
  },
};

export function LandingPage({ onGetStarted, onSignIn }) {
  const [activePolicy, setActivePolicy] = useState(null);
  const [previewMood, setPreviewMood] = useState('Calm');

  function scrollToFeatures() {
    document.getElementById('features-section')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div className="app-shell">
      {/* Top Landing Header */}
      <header className="navbar">
        <div className="navbar-inner">
          <div className="brand-mark">
            <span className="brand-orb">
              <Sparkles size={16} />
            </span>
            <span>MindSpace</span>
          </div>
          <nav style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={scrollToFeatures}>
              Explore Features
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onSignIn}>
              Sign In
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={onGetStarted}>
              Get Started
            </button>
          </nav>
        </div>
      </header>

      <main style={{ maxWidth: 1200, width: '100%', margin: '0 auto', padding: '3rem 1.5rem 4rem' }}>
        {/* Hero Section */}
        <section className="grid-2" style={{ alignItems: 'center', gap: '2.5rem', marginBottom: '4.5rem' }}>
          <div className="fade-in">
            <span className="pill" style={{ marginBottom: '1rem' }}>
              <Sparkles size={13} /> Personal Mental Wellness &amp; Self-Growth
            </span>
            <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3.15rem)', lineHeight: 1.12, marginBottom: '1.1rem' }}>
              Become a healthier version of yourself, one day at a time.
            </h1>
            <p className="muted" style={{ fontSize: '1.1rem', maxWidth: 540, marginBottom: '1.8rem' }}>
              Understand your emotions. Build better habits. Discover your strengths. Make progress at your own pace.
            </p>
            <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={onGetStarted}>
                Get Started <ArrowRight size={17} />
              </button>
              <button type="button" className="btn btn-secondary" onClick={scrollToFeatures}>
                Explore Features
              </button>
            </div>
            <p className="subtle" style={{ marginTop: '1rem' }}>
              Non-clinical self-growth space &bull; Private by default &bull; Supportive, never guilt-driven
            </p>
          </div>

          {/* Animated Dashboard Preview */}
          <div className="card fade-in" style={{ padding: '1.5rem', position: 'relative' }}>
            <div className="card-header">
              <div>
                <div className="subtle">Live Interactive Preview</div>
                <div style={{ fontWeight: 600, fontSize: '1.05rem' }}>Good morning, Alex. Let&apos;s make today a little better.</div>
              </div>
              <ProgressRing value={72} size={64} stroke={6} label="Today" />
            </div>

            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
              {['Happy', 'Calm', 'Motivated', 'Neutral', 'Overwhelmed'].map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`chip-select ${previewMood === m ? 'active' : ''}`}
                  onClick={() => setPreviewMood(m)}
                  style={{ padding: '0.32rem 0.72rem', fontSize: '0.78rem' }}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="grid-2" style={{ gap: '0.85rem' }}>
              <div className="alert">
                <div className="subtle">Today&apos;s Mood</div>
                <div style={{ fontWeight: 600, marginTop: 2 }}>{previewMood}</div>
                <div className="subtle" style={{ fontSize: '0.78rem', marginTop: 4 }}>
                  Pattern noted calmly — never diagnosed.
                </div>
              </div>
              <div className="alert">
                <div className="subtle">7-Day Challenge</div>
                <div style={{ fontWeight: 600, marginTop: 2 }}>Overthinking Reset</div>
                <div className="progress-track" style={{ marginTop: 8 }}>
                  <div className="progress-fill" style={{ width: '57%' }} />
                </div>
              </div>
            </div>

            <div className="alert" style={{ marginTop: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <CheckCircle2 size={16} color="var(--accent-teal)" />
              <span style={{ fontSize: '0.86rem' }}>
                Daily Task: Separate one assumption from observable facts (8 mins)
              </span>
            </div>
          </div>
        </section>

        {/* Feature Previews */}
        <section id="features-section" style={{ marginBottom: '4.5rem' }}>
          <div style={{ textAlign: 'center', maxWidth: 650, margin: '0 auto 2.25rem' }}>
            <h2 style={{ fontSize: '1.9rem', marginBottom: '0.6rem' }}>Designed for quiet clarity every day</h2>
            <p className="muted">
              Every tool in MindSpace works together to support emotional awareness, realistic habits, and steady self-trust.
            </p>
          </div>

          <div className="grid-3">
            <div className="card card-interactive">
              <div className="pill" style={{ marginBottom: '0.85rem' }}>
                <MessageSquareHeart size={14} /> AI Wellness Companion
              </div>
              <h3 style={{ fontSize: '1.12rem', marginBottom: '0.5rem' }}>Six thoughtful coaching modes</h3>
              <p className="muted" style={{ fontSize: '0.92rem', margin: 0 }}>
                Switch between Emotional Support, Overthinking Assistant, Self-Confidence Coach, Daily Growth, Reflection,
                and Focus Coach — grounded, empathetic, and never clinical.
              </p>
            </div>

            <div className="card card-interactive">
              <div className="pill pill-teal" style={{ marginBottom: '0.85rem' }}>
                <Smile size={14} /> Daily Mood Tracker
              </div>
              <h3 style={{ fontSize: '1.12rem', marginBottom: '0.5rem' }}>Spot patterns without labels</h3>
              <p className="muted" style={{ fontSize: '0.92rem', margin: 0 }}>
                Record moods, contributing factors, and activities that helped. Explore weekly charts, monthly trends,
                and a calm mood calendar.
              </p>
            </div>

            <div className="card card-interactive">
              <div className="pill" style={{ marginBottom: '0.85rem' }}>
                <Flame size={14} /> Personalized Challenges
              </div>
              <h3 style={{ fontSize: '1.12rem', marginBottom: '0.5rem' }}>7 to 30-day growth journeys</h3>
              <p className="muted" style={{ fontSize: '0.92rem', margin: 0 }}>
                Generate safe, bite-sized daily practices for emotional independence, concentration, or confidence. Pause,
                skip, or replace tasks anytime.
              </p>
            </div>

            <div className="card card-interactive">
              <div className="pill" style={{ marginBottom: '0.85rem' }}>
                <BookLock size={14} /> Private Journal
              </div>
              <h3 style={{ fontSize: '1.12rem', marginBottom: '0.5rem' }}>Consent-first reflection</h3>
              <p className="muted" style={{ fontSize: '0.92rem', margin: 0 }}>
                Write freely or use gratitude, achievement, and self-discovery prompts. AI reflection summaries run only
                when you explicitly consent.
              </p>
            </div>

            <div className="card card-interactive">
              <div className="pill" style={{ marginBottom: '0.85rem' }}>
                <Compass size={14} /> Self-Discovery Exercises
              </div>
              <h3 style={{ fontSize: '1.12rem', marginBottom: '0.5rem' }}>Values, boundaries &amp; strengths</h3>
              <p className="muted" style={{ fontSize: '0.92rem', margin: 0 }}>
                Explore your emotional triggers, communication patterns, and core values through thoughtful, non-diagnostic
                prompts.
              </p>
            </div>

            <div className="card card-interactive">
              <div className="pill pill-teal" style={{ marginBottom: '0.85rem' }}>
                <BarChart3 size={14} /> Progress Analytics
              </div>
              <h3 style={{ fontSize: '1.12rem', marginBottom: '0.5rem' }}>Progress, not perfection</h3>
              <p className="muted" style={{ fontSize: '0.92rem', margin: 0 }}>
                Celebrate milestones and weekly consistency with encouraging visuals — no rankings, no comparisons, and no
                guilt for missed days.
              </p>
            </div>
          </div>
        </section>

        {/* Sample Testimonials (Clearly Labeled Demo Content) */}
        <section style={{ marginBottom: '4.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1.65rem', margin: 0 }}>How people use MindSpace</h2>
            <span className="pill pill-amber">Illustrative Sample / Demo Testimonials</span>
          </div>
          <div className="grid-3">
            {SAMPLE_TESTIMONIALS.map((item) => (
              <div key={item.name} className="card">
                <p style={{ fontSize: '0.95rem', marginBottom: '1rem' }}>&ldquo;{item.quote}&rdquo;</p>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.name}</div>
                <div className="subtle">{item.focus}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Privacy & Safety Section */}
        <section className="card" style={{ marginBottom: '3.5rem', padding: '2rem' }}>
          <div className="grid-2" style={{ gap: '2rem', alignItems: 'center' }}>
            <div>
              <span className="pill pill-teal" style={{ marginBottom: '0.8rem' }}>
                <ShieldCheck size={14} /> Privacy &amp; Responsible AI
              </span>
              <h2 style={{ fontSize: '1.6rem', marginBottom: '0.6rem' }}>Clear boundaries and real human safety</h2>
              <p className="muted" style={{ marginBottom: '1rem' }}>
                MindSpace is built for personal reflection and habit growth — never as a substitute for licensed therapy,
                medical diagnosis, or emergency intervention.
              </p>
              <ul className="muted" style={{ paddingLeft: '1.15rem', margin: 0, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                <li>No medical disclosures required during onboarding.</li>
                <li>Journal entries stay private unless you explicitly request AI assistance.</li>
                <li>Automatic crisis detection directs you to verified local hotlines and human professionals.</li>
                <li>One-click JSON data export and permanent account deletion.</li>
              </ul>
            </div>
            <div className="alert alert-safety" style={{ padding: '1.35rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                <HeartHandshake size={18} color="var(--accent-amber)" /> Important Wellness Notice
              </div>
              <p style={{ fontSize: '0.9rem', margin: 0 }} className="muted">
                If you are ever experiencing severe distress, thoughts of self-harm, or an emergency, please contact your
                local emergency services (911 / 112 / 999), call 988 (US/Canada), or visit{' '}
                <a href="https://findahelpline.com" target="_blank" rel="noreferrer" style={{ textDecoration: 'underline', color: 'var(--accent-lavender)' }}>
                  findahelpline.com
                </a>
                .
              </p>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer
          style={{
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: '1.75rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }} className="subtle">
            <Lock size={14} /> MindSpace &bull; Personal Mental Wellness &amp; Self-Growth
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActivePolicy('privacy')}>
              Privacy Policy
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActivePolicy('safety')}>
              Safety &amp; AI Ethics
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActivePolicy('terms')}>
              Terms of Use
            </button>
          </div>
        </footer>
      </main>

      {activePolicy && (
        <div className="modal-backdrop" onClick={() => setActivePolicy(null)}>
          <div className="card modal-card fade-in" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3 className="card-title">{POLICY_DOCS[activePolicy].title}</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActivePolicy(null)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {POLICY_DOCS[activePolicy].body.map((para) => (
                <p key={para} className="muted" style={{ margin: 0, fontSize: '0.92rem' }}>
                  {para}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
