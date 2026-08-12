'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, Users, Crown } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { Candidate } from '@/types';

const TECH_PALETTE = [
  { color: '#0EA5E9', bg: '#F0F9FF', border: '#0EA5E9' },
  { color: '#1E40AF', bg: '#EFF6FF', border: '#93C5FD' },
  { color: '#047857', bg: '#ECFDF5', border: '#6EE7B7' },
  { color: '#B45309', bg: '#FFFBEB', border: '#FCD34D' },
  { color: '#6D28D9', bg: '#F5F3FF', border: '#C4B5FD' },
  { color: '#C2410C', bg: '#FFF7ED', border: '#FDBA74' },
  { color: '#BE123C', bg: '#FFF1F2', border: '#FDA4AF' },
];

function getTechColor(idx: number) { return TECH_PALETTE[idx % TECH_PALETTE.length]; }

const STATUS_BADGE_STYLE: Record<string, { bg: string; border: string; color: string }> = {
  NEW:                 { bg: '#EFF6FF', border: '#93C5FD', color: '#1D4ED8' },
  UNDER_REVIEW:        { bg: '#FFFBEB', border: '#FCD34D', color: '#B45309' },
  SHORTLISTED:         { bg: '#ECFDF5', border: '#6EE7B7', color: '#047857' },
  INTERVIEW_SCHEDULED: { bg: '#F5F3FF', border: '#C4B5FD', color: '#6D28D9' },
  INTERVIEWED:         { bg: '#EEF2FF', border: '#A5B4FC', color: '#4338CA' },
  OFFER_SENT:          { bg: '#FFF7ED', border: '#FDBA74', color: '#C2410C' },
  HIRED:               { bg: '#F0FDF4', border: '#86EFAC', color: '#15803D' },
  REJECTED:            { bg: '#FFF1F2', border: '#FDA4AF', color: '#BE123C' },
  ON_HOLD:             { bg: '#F8FAFC', border: '#CBD5E1', color: '#475569' },
};

interface DynamicTechCandidateTableProps {
  techTabs: string[];
  tabCounts: Record<string, number>;
  activeTab: string;
  onSelectTab: (tab: string) => void;
  candidates: Candidate[];
  techDist: { name: string; value: number }[];
  isLoading: boolean;
  filterLoading: boolean;
}

export function DynamicTechCandidateTable({
  techTabs, tabCounts, activeTab, onSelectTab, candidates, techDist, isLoading, filterLoading,
}: DynamicTechCandidateTableProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="card overflow-hidden"
      style={{ padding: 0 }}
    >
      {/* Header & Tabs */}
      <div className="border-b border-stone-200 bg-stone-50/50 space-y-6" style={{ padding: '28px 32px' }}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-[20px] font-bold text-stone-900 font-serif tracking-tight">
              Candidate Pipeline by Technology Category
            </h2>
            <p className="text-[14px] font-semibold text-stone-600 mt-2 leading-relaxed">
              Dynamically filter MongoDB records parsed from candidate emails (Pega, Java, React, AI & ML, etc.)
            </p>
          </div>
          <Link href="/candidates" className="flex-shrink-0">
            <button className="btn btn-primary px-5 py-2.5">
              View All Candidates <ChevronRight size={15} />
            </button>
          </Link>
        </div>

        {/* DYNAMIC GOLD PILL TABS */}
        <div className="tech-tabs-container pt-1">
          {isLoading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton h-9 w-28 rounded-full" />
            ))
          ) : (
            techTabs.map((tab) => {
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  onClick={() => onSelectTab(tab)}
                  className={`tech-pill-tab px-5 py-2 text-[13px] ${isActive ? 'active' : ''}`}
                >
                  {tab === 'ALL' ? (
                    <span className="flex items-center gap-2">
                      <Crown size={14} className={isActive ? 'text-white' : 'text-sky-500'} />
                      All Technologies
                    </span>
                  ) : (
                    tab
                  )}
                  <span className="tech-pill-count ml-1">
                    {tabCounts[tab] ?? 0}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* CANDIDATES DATA TABLE */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
          style={{ padding: '24px 32px' }}
        >
          {filterLoading || (activeTab === 'ALL' && isLoading) ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-6 py-5 border-b border-stone-100">
                <div className="skeleton w-11 h-11 rounded-full flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-4 w-44 rounded" />
                  <div className="skeleton h-3 w-32 rounded" />
                </div>
                <div className="skeleton h-6 w-28 rounded-full" />
                <div className="skeleton h-4 w-20 rounded" />
              </div>
            ))
          ) : candidates.length === 0 ? (
            <div
              className="my-4 rounded-2xl bg-stone-50/80 border-2 border-dashed border-stone-200 flex flex-col items-center justify-center text-center space-y-3"
              style={{ padding: '48px 32px' }}
            >
              <div className="w-14 h-14 rounded-2xl bg-sky-100/80 border border-sky-300 flex items-center justify-center shadow-sm">
                <Users size={24} className="text-sky-800" />
              </div>
              <h3 className="text-[16px] font-bold text-stone-900 font-serif">No candidates found for &ldquo;{activeTab}&rdquo;</h3>
              <p className="text-[13px] font-semibold text-stone-500 max-w-md leading-relaxed">
                Candidate applications processed via n8n email parser will automatically categorize and display here in real-time.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {candidates.map((c: Candidate, i: number) => {
                const tech = (c as any).primaryTechnology || (c as any).technologyCategory || 'Other';
                const techIdx = techDist.findIndex(t => t.name === tech);
                const techStyle = techIdx >= 0 ? getTechColor(techIdx) : TECH_PALETTE[0];
                const score = (c as any).jdMatchScore || 0;
                const scoreColor =
                  score >= 75 ? '#047857' : score >= 50 ? '#B45309' : score >= 25 ? '#C2410C' : '#BE123C';
                const statusCfg = STATUS_BADGE_STYLE[(c.status || 'NEW').toUpperCase()] || STATUS_BADGE_STYLE.NEW;

                return (
                  <motion.div
                    key={c._id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                  >
                    <Link href={`/candidates/${c._id}`} className="block w-full">
                      <div className="table-row flex items-center gap-5 px-6 py-4.5 rounded-xl my-1">
                        {/* Candidate Avatar */}
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center text-[13.5px] font-extrabold text-stone-900 flex-shrink-0 shadow-sm"
                          style={{
                            background: techStyle.bg,
                            border: `1.5px solid ${techStyle.border}`,
                            color: techStyle.color,
                          }}
                        >
                          {c.name?.split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase()}
                        </div>

                        {/* Candidate Details */}
                        <div className="flex-1 min-w-0 space-y-1">
                          <p className="text-[14.5px] font-bold text-stone-900 truncate">{c.name}</p>
                          <p className="text-[12.5px] font-semibold text-stone-500 truncate">
                            {(c as any).currentCompany ? `${(c as any).currentCompany} · ` : ''}{c.email}
                          </p>
                        </div>

                        {/* Technology Badge */}
                        <span
                          className="badge hidden md:inline-flex shadow-sm"
                          style={{
                            background: techStyle.bg,
                            borderColor: techStyle.border,
                            color: techStyle.color,
                            fontSize: '12px',
                            padding: '5px 14px',
                            fontWeight: 700,
                          }}
                        >
                          {tech}
                        </span>

                        {/* Match Score Bar */}
                        {score > 0 ? (
                          <div className="hidden lg:flex items-center gap-3" style={{ width: 120 }}>
                            <div className="score-track">
                              <motion.div
                                className="score-fill"
                                initial={{ width: 0 }}
                                animate={{ width: `${score}%` }}
                                transition={{ duration: 0.8, delay: 0.1 * i }}
                                style={{ background: scoreColor }}
                              />
                            </div>
                            <span className="text-[12px] font-mono font-bold flex-shrink-0"
                              style={{ color: scoreColor, minWidth: 32 }}>
                              {score}%
                            </span>
                          </div>
                        ) : (
                          <span className="hidden lg:inline-flex px-3 py-1 bg-stone-100 border border-stone-200 text-stone-600 font-extrabold text-[11px] rounded-full flex-shrink-0">
                            No Job Post
                          </span>
                        )}

                        {/* Status Badge */}
                        <span
                          className="badge flex-shrink-0 shadow-sm"
                          style={{
                            background: statusCfg.bg,
                            borderColor: statusCfg.border,
                            color: statusCfg.color,
                            fontSize: '12px',
                            padding: '5px 14px',
                            fontWeight: 700,
                          }}
                        >
                          <span className="badge-dot" style={{ background: statusCfg.color }} />
                          {(c.status || 'NEW').replace(/_/g, ' ')}
                        </span>

                        {/* Created Date */}
                        <span className="hidden xl:block text-[12px] font-mono font-bold text-stone-500 flex-shrink-0">
                          {c.createdAt ? format(new Date(c.createdAt), "MMM d, yyyy 'at' h:mm a") : '—'}
                        </span>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
