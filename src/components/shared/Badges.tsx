'use client';

import { CandidateStatus, AIRecommendation, RECOMMENDATION_CONFIG } from '@/types';
import { motion } from 'framer-motion';

/* ================================================================
   STATUS BADGE
   ================================================================ */
const STATUS_CONFIG: Record<CandidateStatus, { label: string; color: string; bg: string; dot: string }> = {
  NEW:                  { label: 'New',        color: '#38BDF8', bg: 'rgba(14,165,233,0.12)',  dot: '#38BDF8' },
  UNDER_REVIEW:         { label: 'Reviewing',  color: '#FCD34D', bg: 'rgba(245,158,11,0.12)', dot: '#F59E0B' },
  SHORTLISTED:          { label: 'Shortlisted',color: '#34D399', bg: 'rgba(16,185,129,0.12)', dot: '#10B981' },
  INTERVIEW_SCHEDULED:  { label: 'Interview',  color: '#A78BFA', bg: 'rgba(139,92,246,0.12)', dot: '#8B5CF6' },
  INTERVIEWED:          { label: 'Interviewed',color: '#818CF8', bg: 'rgba(99,102,241,0.12)', dot: '#6366F1' },
  OFFER_SENT:           { label: 'Offer Sent', color: '#C084FC', bg: 'rgba(168,85,247,0.12)', dot: '#A855F7' },
  HIRED:                { label: 'Hired ✓',    color: '#6EE7B7', bg: 'rgba(16,185,129,0.15)', dot: '#10B981' },
  REJECTED:             { label: 'Rejected',   color: '#FDA4AF', bg: 'rgba(244,63,94,0.12)',  dot: '#F43F5E' },
  ON_HOLD:              { label: 'On Hold',    color: '#9CA3AF', bg: 'rgba(107,114,128,0.12)',dot: '#6B7280' },
};

export function StatusBadge({ status }: { status: CandidateStatus }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.NEW;
  return (
    <span
      className="badge"
      style={{
        background: cfg.bg,
        border: `1px solid ${cfg.dot}30`,
        color: cfg.color,
      }}
    >
      <span className="badge-dot" style={{ background: cfg.dot }} />
      {cfg.label}
    </span>
  );
}

/* ================================================================
   RECOMMENDATION BADGE
   ================================================================ */
const REC_CFG = {
  SHORTLIST:    { label: 'AI: Shortlist',    color: '#34D399', bg: 'rgba(16,185,129,0.1)',  dot: '#10B981' },
  REVIEW_LATER: { label: 'AI: Review Later', color: '#FCD34D', bg: 'rgba(245,158,11,0.1)', dot: '#F59E0B' },
  REJECT:       { label: 'AI: Reject',       color: '#FDA4AF', bg: 'rgba(244,63,94,0.1)',  dot: '#F43F5E' },
  PENDING:      { label: 'AI: Pending',      color: '#9CA3AF', bg: 'rgba(107,114,128,0.1)',dot: '#6B7280' },
};

export function RecommendationBadge({ recommendation }: { recommendation: AIRecommendation }) {
  const cfg = REC_CFG[recommendation] || REC_CFG.PENDING;
  return (
    <span
      className="badge"
      style={{
        background: cfg.bg,
        border: `1px solid ${cfg.dot}25`,
        color: cfg.color,
      }}
    >
      <span className="badge-dot" style={{ background: cfg.dot }} />
      {cfg.label}
    </span>
  );
}

/* ================================================================
   SCORE BAR
   ================================================================ */
interface ScoreBarProps {
  score: number;
  showLabel?: boolean;
  size?: 'sm' | 'md';
}

export function ScoreBar({ score, showLabel = true, size = 'sm' }: ScoreBarProps) {
  const pct = Math.min(100, Math.max(0, score));
  const color =
    pct >= 75 ? '#10B981' :
    pct >= 50 ? '#F59E0B' :
    pct >= 25 ? '#F97316' :
    '#F43F5E';
  const h = size === 'md' ? 6 : 4;

  return (
    <div className="flex items-center gap-2.5">
      <div
        className="flex-1 overflow-hidden rounded-full"
        style={{ height: h, background: 'rgba(255,255,255,0.06)' }}
      >
        <motion.div
          className="h-full rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.1 }}
          style={{ background: color }}
        />
      </div>
      {showLabel && (
        <span
          className="text-[11px] font-bold tabular-nums"
          style={{ color, minWidth: 30, textAlign: 'right' }}
        >
          {pct}%
        </span>
      )}
    </div>
  );
}

/* ================================================================
   AVATAR
   ================================================================ */
const AVATAR_COLORS = [
  '#6366F1', '#8B5CF6', '#06B6D4', '#10B981',
  '#F59E0B', '#F43F5E', '#A855F7', '#0EA5E9',
];

function hashColor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

const SZ = {
  xs:  'w-6  h-6  text-[9px]',
  sm:  'w-8  h-8  text-[11px]',
  md:  'w-10 h-10 text-[13px]',
  lg:  'w-12 h-12 text-[15px]',
  xl:  'w-16 h-16 text-[18px]',
};

interface AvatarProps {
  name: string;
  color?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  src?: string;
}

export function Avatar({ name, color, size = 'md', src }: AvatarProps) {
  const c = color || hashColor(name);
  const initials = name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

  if (src) return <img src={src} alt={name} className={`${SZ[size]} rounded-full object-cover`} />;

  return (
    <div
      className={`${SZ[size]} rounded-full flex items-center justify-center font-bold flex-shrink-0`}
      style={{
        background: `${c}20`,
        border: `1.5px solid ${c}40`,
        color: c,
      }}
    >
      {initials}
    </div>
  );
}

/* ================================================================
   TECH BADGE
   ================================================================ */
const TECH_COLORS: Record<string, { color: string; bg: string }> = {
  'Java':         { color: '#FCD34D', bg: 'rgba(245,158,11,0.12)' },
  'Spring Boot':  { color: '#86EFAC', bg: 'rgba(34,197,94,0.12)'  },
  'Pega':         { color: '#C084FC', bg: 'rgba(168,85,247,0.12)' },
  'React':        { color: '#67E8F9', bg: 'rgba(6,182,212,0.12)'  },
  'Angular':      { color: '#FCA5A5', bg: 'rgba(239,68,68,0.12)'  },
  'Vue.js':       { color: '#86EFAC', bg: 'rgba(16,185,129,0.12)' },
  'Node.js':      { color: '#6EE7B7', bg: 'rgba(16,185,129,0.1)'  },
  'Python':       { color: '#93C5FD', bg: 'rgba(59,130,246,0.12)' },
  'AI':           { color: '#F9A8D4', bg: 'rgba(236,72,153,0.12)' },
  'Machine Learning': { color: '#F9A8D4', bg: 'rgba(236,72,153,0.12)' },
  'DevOps':       { color: '#6EE7B7', bg: 'rgba(16,185,129,0.12)' },
  'Cloud':        { color: '#7DD3FC', bg: 'rgba(14,165,233,0.12)' },
  'AWS':          { color: '#FCD34D', bg: 'rgba(245,158,11,0.1)'  },
  'Azure':        { color: '#93C5FD', bg: 'rgba(59,130,246,0.12)' },
  'Flutter':      { color: '#7DD3FC', bg: 'rgba(14,165,233,0.12)' },
  'QA':           { color: '#A5B4FC', bg: 'rgba(99,102,241,0.12)' },
};

function defaultTech() { return { color: '#A5B4FC', bg: 'rgba(99,102,241,0.1)' }; }

export function TechBadge({ tech }: { tech: string }) {
  const cfg = TECH_COLORS[tech] || defaultTech();
  return (
    <span
      className="badge"
      style={{ background: cfg.bg, border: `1px solid ${cfg.color}25`, color: cfg.color }}
    >
      {tech}
    </span>
  );
}

/* ================================================================
   SKELETON CARD
   ================================================================ */
export function SkeletonCard() {
  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-center gap-3">
        <div className="skeleton w-10 h-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-3.5 rounded w-2/3" />
          <div className="skeleton h-3 rounded w-1/3" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="skeleton h-3 rounded" />
        <div className="skeleton h-3 rounded w-4/5" />
        <div className="skeleton h-3 rounded w-3/5" />
      </div>
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 py-4 px-5 border-b border-white/[0.04]">
      <div className="skeleton w-9 h-9 rounded-full" />
      <div className="flex-1 space-y-2">
        <div className="skeleton h-3.5 rounded w-36" />
        <div className="skeleton h-3 rounded w-24" />
      </div>
      <div className="skeleton h-5 rounded-full w-20" />
      <div className="skeleton h-3 rounded w-16" />
    </div>
  );
}

export function SkeletonKPI() {
  return (
    <div className="card p-5 space-y-3 rounded-2xl">
      <div className="flex items-center justify-between">
        <div className="skeleton h-3 rounded w-24" />
        <div className="skeleton h-8 w-8 rounded-xl" />
      </div>
      <div className="skeleton h-8 rounded w-20" />
      <div className="skeleton h-3 rounded w-32" />
    </div>
  );
}

/* ================================================================
   LOADING SPINNER
   ================================================================ */
export function LoadingSpinner({ size = 24 }: { size?: number }) {
  return (
    <div className="flex items-center justify-center p-10">
      <div className="spinner" style={{ width: size, height: size }} />
    </div>
  );
}

/* ================================================================
   EMPTY STATE
   ================================================================ */
interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center justify-center py-20 text-center"
    >
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
      >
        <div style={{ color: '#52525E', opacity: 0.6 }}>{icon}</div>
      </div>
      <h3 className="text-[15px] font-semibold text-white mb-2">{title}</h3>
      {description && (
        <p className="text-[13px] max-w-xs" style={{ color: '#52525E' }}>{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  );
}
