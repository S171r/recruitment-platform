'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Avatar, StatusBadge, RecommendationBadge, ScoreBar,
  TechBadge, SkeletonRow, EmptyState
} from '@/components/shared/Badges';
import {
  Search, Filter, Download, Eye, Mail, UserCheck, XCircle, Calendar,
  ChevronLeft, ChevronRight, SlidersHorizontal, Users, CheckSquare,
  Square, RefreshCw, X, Trash2, Send, CheckCheck
} from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { Candidate, CandidateStatus, AIRecommendation, TECHNOLOGY_CATEGORIES } from '@/types';
import { useRouter, useSearchParams } from 'next/navigation';

const STATUS_OPTIONS: CandidateStatus[] = [
  'NEW', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'INTERVIEWED',
  'OFFER_SENT', 'HIRED', 'REJECTED', 'ON_HOLD'
];

export default function CandidatesPage() {
  const { token } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [filterOpen, setFilterOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  
  // Initialize state from search parameters
  const [filters, setFilters] = useState({
    status: searchParams.get('status') || '',
    technology: searchParams.get('technology') || '',
    recommendation: searchParams.get('recommendation') || '',
    dateFrom: searchParams.get('dateFrom') || '',
    dateTo: searchParams.get('dateTo') || '',
  });

  // Sync state with search parameters when they change
  useEffect(() => {
    setFilters({
      status: searchParams.get('status') || '',
      technology: searchParams.get('technology') || '',
      recommendation: searchParams.get('recommendation') || '',
      dateFrom: searchParams.get('dateFrom') || '',
      dateTo: searchParams.get('dateTo') || '',
    });
    setSearch(searchParams.get('search') || '');
    setPage(Number(searchParams.get('page')) || 1);
  }, [searchParams]);

  const buildQuery = useCallback(() => {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', '20');
    if (search) params.set('search', search);
    Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v); });
    return params.toString();
  }, [page, search, filters]);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['candidates', page, search, filters],
    queryFn: async () => {
      const res = await fetch(`/api/candidates?${buildQuery()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      return json?.data ?? null;
    },
    enabled: !!token,
    refetchInterval: 10000,
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Candidate> }) => {
      const res = await fetch(`/api/candidates/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(updates),
      });
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['candidates'] }),
  });

  const candidates: Candidate[] = data?.candidates || [];
  const pagination = data?.pagination;

  const toggleSelect = (id: string) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };
  const selectAll = () => setSelected(candidates.map(c => c._id));
  const clearSelect = () => setSelected([]);
  const allSelected = candidates.length > 0 && selected.length === candidates.length;

  const exportCSV = () => {
    const rows = candidates
      .filter(c => !selected.length || selected.includes(c._id))
      .map(c => [c.name, c.email, c.phone, c.primaryTechnology, c.totalExperience, c.currentCompany, c.status, c.recommendation, c.jdMatchScore].join(','));
    const csv = ['Name,Email,Phone,Technology,Experience,Company,Status,Recommendation,JD Match%', ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'candidates.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const activeFiltersCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="space-y-6 max-w-[1400px]">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-[22px] font-bold text-stone-900 tracking-tight font-serif">Candidates</h1>
          <p className="text-[13px] mt-0.5 text-stone-500 font-semibold">
            {pagination?.total ? `${pagination.total.toLocaleString()} total candidates` : 'Candidate pipeline'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => refetch()} className="btn btn-ghost btn-icon">
            <RefreshCw size={15} />
          </button>
          <button onClick={exportCSV} className="btn btn-ghost btn-sm gap-2">
            <Download size={14} /> Export
          </button>
        </div>
      </div>

      {/* Search + Filters */}
      <div className="flex gap-3 flex-wrap">
        <div
          className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl flex-1 min-w-60 bg-white"
          style={{ border: '1px solid var(--border)' }}
        >
          <Search size={14} className="text-stone-500 flex-shrink-0" />
          <input
            type="text"
            placeholder="Search by name, email, skill, company…"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            className="bg-transparent text-[13px] text-stone-900 outline-none flex-1 font-semibold placeholder-stone-400"
            style={{ caretColor: 'var(--gold-primary)' }}
          />
          {search && (
            <button onClick={() => setSearch('')} className="text-stone-500">
              <X size={13} />
            </button>
          )}
        </div>

        <button
          onClick={() => setFilterOpen(o => !o)}
          className={`btn btn-ghost btn-sm gap-2 ${filterOpen ? 'border-indigo-500/40 text-indigo-400' : ''}`}
        >
          <SlidersHorizontal size={14} />
          Filters
          {activeFiltersCount > 0 && (
            <span
              className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white"
              style={{ background: '#6366F1' }}
            >
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>

      {/* Filter Drawer */}
      <AnimatePresence>
        {filterOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div
              className="p-4 rounded-2xl grid grid-cols-2 md:grid-cols-4 gap-3"
              style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}
            >
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: '#52525E' }}>Status</label>
                <select
                  value={filters.status}
                  onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
                  className="select w-full text-[12px]"
                >
                  <option value="">All statuses</option>
                  {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: '#52525E' }}>Technology</label>
                <select
                  value={filters.technology}
                  onChange={e => setFilters(f => ({ ...f, technology: e.target.value }))}
                  className="select w-full text-[12px]"
                >
                  <option value="">All technologies</option>
                  {TECHNOLOGY_CATEGORIES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: '#52525E' }}>AI Recommendation</label>
                <select
                  value={filters.recommendation}
                  onChange={e => setFilters(f => ({ ...f, recommendation: e.target.value }))}
                  className="select w-full text-[12px]"
                >
                  <option value="">All</option>
                  <option value="SHORTLIST">Shortlist</option>
                  <option value="REVIEW_LATER">Review Later</option>
                  <option value="REJECT">Reject</option>
                </select>
              </div>
              <div className="flex items-end">
                <button
                  onClick={() => { setFilters({ status: '', technology: '', recommendation: '', dateFrom: '', dateTo: '' }); }}
                  className="btn btn-ghost btn-sm w-full"
                >
                  Clear all filters
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bulk Action Bar */}
      <AnimatePresence>
        {selected.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.18 }}
            className="flex items-center gap-3 px-4 py-3 rounded-xl"
            style={{
              background: 'rgba(99,102,241,0.1)',
              border: '1px solid rgba(99,102,241,0.25)',
            }}
          >
            <div className="flex items-center gap-2 text-[13px] font-semibold text-indigo-300">
              <CheckCheck size={15} />
              {selected.length} selected
            </div>
            <div className="h-4 w-px bg-white/10" />
            <button
              onClick={() => selected.forEach(id => updateMutation.mutate({ id, updates: { status: 'SHORTLISTED' } }))}
              className="btn btn-success btn-sm"
            >
              <UserCheck size={13} /> Shortlist
            </button>
            <button
              onClick={() => selected.forEach(id => updateMutation.mutate({ id, updates: { status: 'REJECTED' } }))}
              className="btn btn-danger btn-sm"
            >
              <XCircle size={13} /> Reject
            </button>
            <button onClick={exportCSV} className="btn btn-ghost btn-sm">
              <Download size={13} /> Export
            </button>
            <button onClick={clearSelect} className="btn btn-ghost btn-icon ml-auto">
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Table */}
      <div className="card rounded-2xl overflow-hidden">
        {/* Table Head */}
        <div
          className="flex items-center gap-4 px-5 py-3 text-[11px] font-semibold uppercase tracking-wider border-b"
          style={{ color: '#52525E', borderColor: 'rgba(255,255,255,0.05)', background: 'rgba(255,255,255,0.02)' }}
        >
          <button
            onClick={allSelected ? clearSelect : selectAll}
            className="flex-shrink-0 transition-opacity"
            style={{ opacity: candidates.length ? 1 : 0.3 }}
          >
            {allSelected ? (
              <CheckSquare size={15} style={{ color: '#6366F1' }} />
            ) : (
              <Square size={15} />
            )}
          </button>
          <span className="flex-1 min-w-0">Candidate</span>
          <span className="w-28 hidden md:block">Technology</span>
          <span className="w-20 hidden lg:block">JD Match</span>
          <span className="w-28 hidden lg:block">Status</span>
          <span className="w-32 hidden xl:block">AI Rec.</span>
          <span className="w-24 hidden xl:block">Applied</span>
          <span className="w-28 text-right">Actions</span>
        </div>

        {/* Rows */}
        {isLoading ? (
          Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)
        ) : candidates.length === 0 ? (
          <EmptyState
            icon={<Users size={28} />}
            title="No candidates found"
            description={search || activeFiltersCount > 0 ? 'Try adjusting your search or filters.' : 'Candidates will appear here when emails arrive.'}
          />
        ) : (
          candidates.map((c, i) => (
            <motion.div
              key={c._id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03, duration: 0.25 }}
              className="table-row flex items-center gap-4 px-5 py-3.5"
              onClick={() => router.push(`/candidates/${c._id}`)}
            >
              {/* Checkbox */}
              <button
                className="flex-shrink-0"
                onClick={e => { e.stopPropagation(); toggleSelect(c._id); }}
              >
                {selected.includes(c._id) ? (
                  <CheckSquare size={15} style={{ color: '#6366F1' }} />
                ) : (
                  <Square size={15} style={{ color: '#3A3A46' }} />
                )}
              </button>

              {/* Avatar + Name */}
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <Avatar name={c.name} color={c.avatarColor} size="sm" />
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-stone-900 truncate">{c.name}</p>
                  <p className="text-[11px] truncate text-stone-500 font-semibold">
                    {c.currentCompany ? `${c.currentCompany} · ` : ''}{c.totalExperience}y exp
                  </p>
                </div>
              </div>

              {/* Tech */}
              <div className="w-28 hidden md:block">
                {c.primaryTechnology ? <TechBadge tech={c.primaryTechnology} /> : (
                  <span className="text-[11px]" style={{ color: '#3A3A46' }}>—</span>
                )}
              </div>

              {/* JD Match */}
              <div className="w-20 hidden lg:block">
                <ScoreBar score={c.jdMatchScore || 0} showLabel />
              </div>

              {/* Status */}
              <div className="w-28 hidden lg:block">
                <StatusBadge status={c.status} />
              </div>

              {/* AI Rec */}
              <div className="w-32 hidden xl:block">
                <RecommendationBadge recommendation={c.recommendation} />
              </div>

              {/* Date */}
              <div className="w-36 hidden xl:block text-[11px] font-mono" style={{ color: '#3A3A46' }}>
                {c.createdAt ? format(new Date(c.createdAt), "MMM d, yy 'at' h:mm a") : '—'}
              </div>

              {/* Quick Actions */}
              <div
                className="w-28 flex items-center justify-end gap-1"
                onClick={e => e.stopPropagation()}
              >
                <Link href={`/candidates/${c._id}`}>
                  <button
                    className="p-1.5 rounded-lg transition-all"
                    title="View Profile"
                    style={{ color: '#52525E' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = '#6366F1'; (e.currentTarget as HTMLButtonElement).style.background = 'rgba(99,102,241,0.1)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = '#52525E'; (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
                  >
                    <Eye size={14} />
                  </button>
                </Link>
                <button
                  onClick={() => updateMutation.mutate({ id: c._id, updates: { status: 'SHORTLISTED' } })}
                  title="Shortlist"
                  className="p-1.5 rounded-lg transition-all"
                  style={{ color: '#52525E' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = '#10B981'; (e.currentTarget as HTMLButtonElement).style.background = 'rgba(16,185,129,0.1)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = '#52525E'; (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
                >
                  <UserCheck size={14} />
                </button>
                <button
                  onClick={() => updateMutation.mutate({ id: c._id, updates: { status: 'INTERVIEW_SCHEDULED' } })}
                  title="Schedule Interview"
                  className="p-1.5 rounded-lg transition-all"
                  style={{ color: '#52525E' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = '#A855F7'; (e.currentTarget as HTMLButtonElement).style.background = 'rgba(168,85,247,0.1)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = '#52525E'; (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
                >
                  <Calendar size={14} />
                </button>
                <button
                  onClick={() => updateMutation.mutate({ id: c._id, updates: { status: 'REJECTED' } })}
                  title="Reject"
                  className="p-1.5 rounded-lg transition-all"
                  style={{ color: '#52525E' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = '#F43F5E'; (e.currentTarget as HTMLButtonElement).style.background = 'rgba(244,63,94,0.08)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = '#52525E'; (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
                >
                  <XCircle size={14} />
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Pagination */}
      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-between py-2">
          <p className="text-[12px]" style={{ color: '#52525E' }}>
            Page {pagination.page} of {pagination.pages} · {pagination.total} total
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(p => p - 1)}
              disabled={page === 1}
              className="btn btn-ghost btn-icon"
            >
              <ChevronLeft size={15} />
            </button>
            {Array.from({ length: Math.min(pagination.pages, 7) }, (_, i) => {
              const p = i + 1;
              return (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className="w-8 h-8 rounded-lg text-[12px] font-medium transition-all"
                  style={{
                    background: page === p ? '#6366F1' : 'transparent',
                    color: page === p ? '#fff' : '#52525E',
                  }}
                >
                  {p}
                </button>
              );
            })}
            <button
              onClick={() => setPage(p => p + 1)}
              disabled={page === pagination.pages}
              className="btn btn-ghost btn-icon"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
