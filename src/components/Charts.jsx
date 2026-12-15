import React from 'react';

const MOOD_COLORS = {
  Happy: '#6fd1c4',
  Motivated: '#8b6fe8',
  Calm: '#9ec0f5',
  Neutral: '#b9b1d4',
  Sad: '#7c8eb8',
  Anxious: '#eab36c',
  Frustrated: '#e3967b',
  Irritated: '#df8594',
  Overwhelmed: '#e37b94',
};

export function getMoodColor(mood) {
  return MOOD_COLORS[mood] || '#b8a5e8';
}

/**
 * Circular SVG progress indicator used across Dashboard and Analytics.
 */
export function ProgressRing({ value = 0, size = 84, stroke = 8, label = '' }) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div style={{ position: 'relative', width: size, height: size, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(184, 165, 232, 0.14)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#mindspaceRingGrad)"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
        <defs>
          <linearGradient id="mindspaceRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#b8a5e8" />
            <stop offset="100%" stopColor="#6fd1c4" />
          </linearGradient>
        </defs>
      </svg>
      <div style={{ position: 'absolute', textAlign: 'center' }}>
        <div style={{ fontWeight: 700, fontSize: size > 75 ? '1.05rem' : '0.85rem' }}>{clamped}%</div>
        {label && <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{label}</div>}
      </div>
    </div>
  );
}

/**
 * Smooth SVG line/area chart for mood history (1-5 wellness index, strictly non-clinical).
 */
export function MoodTrendChart({ points = [], height = 180 }) {
  const width = 620;
  const padX = 28;
  const padY = 20;
  const validPoints = points
    .map((p, idx) => ({ ...p, idx }))
    .filter((p) => p.score !== null && p.score !== undefined);

  if (validPoints.length === 0) {
    return (
      <div className="subtle" style={{ padding: '2rem 1rem', textAlign: 'center' }}>
        Log mood check-ins to visualize your emotional rhythm over time.
      </div>
    );
  }

  const maxIdx = Math.max(1, points.length - 1);
  const getX = (idx) => padX + (idx / maxIdx) * (width - padX * 2);
  const getY = (score) => height - padY - ((score - 1) / 4) * (height - padY * 2);

  const pathD = validPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(p.idx).toFixed(1)} ${getY(p.score).toFixed(1)}`)
    .join(' ');

  const areaD =
    validPoints.length > 1
      ? `${pathD} L ${getX(validPoints[validPoints.length - 1].idx).toFixed(1)} ${height - padY} L ${getX(
          validPoints[0].idx
        ).toFixed(1)} ${height - padY} Z`
      : '';

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', minWidth: 320, height: 'auto' }}>
        <defs>
          <linearGradient id="moodAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(139, 111, 232, 0.35)" />
            <stop offset="100%" stopColor="rgba(139, 111, 232, 0.0)" />
          </linearGradient>
        </defs>
        {[1, 2, 3, 4, 5].map((level) => {
          const y = getY(level);
          return (
            <g key={level}>
              <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="rgba(184,165,232,0.1)" strokeDasharray="3 4" />
              <text x={8} y={y + 4} fill="var(--text-muted)" fontSize="10">
                {level}
              </text>
            </g>
          );
        })}
        {areaD && <path d={areaD} fill="url(#moodAreaGrad)" />}
        {validPoints.length > 1 && (
          <path d={pathD} fill="none" stroke="#b8a5e8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        )}
        {validPoints.map((p) => (
          <g key={p.date}>
            <circle cx={getX(p.idx)} cy={getY(p.score)} r="4.5" fill={getMoodColor(p.mood)} stroke="var(--bg-base)" strokeWidth="1.5">
              <title>{`${p.date}: ${p.mood || 'Check-in'} (${p.score}/5)`}</title>
            </circle>
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * Responsive bar chart for daily task completion or weekly consistency.
 */
export function BarSeriesChart({ items = [], labelKey = 'date', valueKey = 'pct', height = 150 }) {
  if (!items || items.length === 0) {
    return <div className="subtle">No activity recorded yet.</div>;
  }

  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.45rem', height, paddingTop: '1.2rem' }}>
      {items.map((item) => {
        const val = Math.max(0, Math.min(100, Number(item[valueKey]) || 0));
        const shortLabel = String(item[labelKey]).length === 10 ? String(item[labelKey]).slice(5) : item[labelKey];
        return (
          <div
            key={item[labelKey]}
            style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', minWidth: 0 }}
            title={`${item[labelKey]}: ${val}%`}
          >
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginBottom: 4 }}>
              {val > 0 ? `${val}%` : ''}
            </span>
            <div
              style={{
                width: '100%',
                maxWidth: 32,
                height: `${Math.max(val, 4)}%`,
                borderRadius: '8px 8px 4px 4px',
                background: val > 0 ? 'var(--gradient-accent)' : 'rgba(184, 165, 232, 0.12)',
                transition: 'height 0.4s ease',
              }}
            />
            <span
              style={{
                fontSize: '0.68rem',
                color: 'var(--text-muted)',
                marginTop: 6,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: '100%',
              }}
            >
              {shortLabel}
            </span>
          </div>
        );
      })}
    </div>
  );
}
