import React, { useState } from 'react';
import { HeartHandshake, ShieldAlert, X } from 'lucide-react';

export function SafetyBanner({ message }) {
  const [openCrisis, setOpenCrisis] = useState(false);

  return (
    <>
      <div
        className="alert"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          flexWrap: 'wrap',
          marginBottom: '1.25rem',
          padding: '0.65rem 1rem',
          fontSize: '0.84rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', color: 'var(--text-secondary)' }}>
          <ShieldAlert size={16} color="var(--accent-lavender)" />
          <span>{message}</span>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpenCrisis(true)}>
          <HeartHandshake size={14} /> Need Immediate Support?
        </button>
      </div>

      {openCrisis && (
        <div className="modal-backdrop" onClick={() => setOpenCrisis(false)}>
          <div className="card modal-card fade-in" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3 className="card-title">
                <HeartHandshake size={18} color="var(--accent-amber)" /> Immediate Human Support
              </h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpenCrisis(false)}>
                <X size={16} />
              </button>
            </div>
            <p className="muted" style={{ fontSize: '0.92rem' }}>
              If you are in immediate danger, feeling overwhelmed to the point of self-harm, or concerned about someone
              else&apos;s safety, please connect with a real person or emergency service right away. MindSpace is an AI
              wellness tool and cannot handle emergencies.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '1rem' }}>
              <div className="alert alert-safety">
                <strong>United States &amp; Canada:</strong> Call or text <strong>988</strong> (24/7, free, confidential) or call <strong>911</strong>.
              </div>
              <div className="alert">
                <strong>United Kingdom:</strong> Call Samaritans at <strong>116 123</strong>, NHS at <strong>111</strong>, or <strong>999</strong>.
              </div>
              <div className="alert">
                <strong>India:</strong> Call Tele-MANAS at <strong>14416</strong> or <strong>1800-891-4416</strong>, or <strong>112</strong>.
              </div>
              <div className="alert">
                <strong>Australia:</strong> Call Lifeline at <strong>13 11 14</strong> or <strong>000</strong>.
              </div>
              <div className="alert">
                <strong>Europe &amp; Worldwide:</strong> Call <strong>112</strong> (EU emergency) or visit{' '}
                <a
                  href="https://findahelpline.com"
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: 'var(--accent-lavender)', textDecoration: 'underline' }}
                >
                  findahelpline.com
                </a>{' '}
                for free local crisis support in your country.
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
