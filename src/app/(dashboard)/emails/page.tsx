'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail, Search, RefreshCw, Star, Paperclip, ChevronRight,
  X, Download, ExternalLink, ArrowLeft, User, Clock, Tag, FileText
} from 'lucide-react';
import { format } from 'date-fns';
import { Email } from '@/types';
import { EmptyState, StatusBadge } from '@/components/shared/Badges';

export default function EmailsPage() {
  const { token } = useAuth();
  const [search, setSearch] = useState('');
  const [hasResume, setHasResume] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['emails', search, hasResume, page],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: '30' });
      if (search) params.set('search', search);
      if (hasResume) params.set('hasResume', 'true');
      const res = await fetch(`/api/emails?${params}`, { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      return json?.data ?? null;
    },
    enabled: !!token,
    refetchInterval: 10000,
  });

  const emails: Email[] = data?.emails || [];

  return (
    <div className="h-[calc(100vh-88px)] flex gap-5 max-w-[1400px]">
      {/* Left Panel — Email List */}
      <div
        className={`${selectedEmail ? 'hidden md:flex' : 'flex'} flex-col rounded-2xl overflow-hidden transition-all`}
        style={{
          background: '#FFFFFF',
          border: '1px solid var(--border)',
          width: selectedEmail ? '360px' : '100%',
          minWidth: selectedEmail ? '320px' : undefined,
          maxWidth: selectedEmail ? '360px' : undefined,
          flexShrink: 0,
          boxShadow: '0 4px 20px rgba(14, 165, 233, 0.06)',
        }}
      >
        {/* Header */}
        <div
          className="border-b border-sky-100 flex-shrink-0 bg-sky-50/30"
          style={{ padding: '24px 28px' }}
        >
          <div className="flex items-center justify-between mb-3.5">
            <div>
              <h1 className="text-[17px] font-bold text-slate-900">Candidate Inbox</h1>
              <p className="text-[11.5px] font-semibold text-slate-500 mt-0.5">
                {data?.pagination?.total || 0} applications received
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setHasResume(r => !r)}
                className={`btn btn-sm gap-1.5 ${hasResume ? 'btn-primary' : 'btn-ghost'}`}
                style={{ fontSize: '11px', padding: '5px 10px' }}
              >
                <FileText size={11} />
                Resume
              </button>
              <button onClick={() => refetch()} className="btn btn-ghost btn-icon w-8 h-8 flex items-center justify-center">
                <RefreshCw size={13} className="text-slate-600" />
              </button>
            </div>
          </div>

          {/* Search */}
          <div
            className="flex items-center gap-2 rounded-xl bg-white"
            style={{ border: '1px solid var(--border)', padding: '10px 14px', marginTop: '14px' }}
          >
            <Search size={13} className="text-slate-400 flex-shrink-0" />
            <input
              type="text"
              placeholder="Search sender, subject…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="bg-transparent text-[12.5px] text-slate-900 outline-none flex-1 font-medium placeholder-slate-400"
              style={{ caretColor: 'var(--gold-primary)' }}
            />
            {search && (
              <button onClick={() => setSearch('')} className="text-slate-400 hover:text-slate-600">
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Email list */}
        <div
          className="flex-1 overflow-y-auto bg-sky-50/10"
          style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}
        >
          {isLoading ? (
            Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="flex gap-3 bg-white border border-sky-100/70 rounded-xl shadow-xs"
                style={{ padding: '16px 20px' }}
              >
                <div className="skeleton w-9.5 h-9.5 rounded-full flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-3.5 rounded w-3/4" />
                  <div className="skeleton h-3 rounded w-full" />
                  <div className="skeleton h-2.5 rounded w-1/2" />
                </div>
              </div>
            ))
          ) : emails.length === 0 ? (
            <div className="py-16 px-6 flex flex-col items-center justify-center text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-sky-100/60 border border-sky-300 flex items-center justify-center mb-1">
                <Mail size={22} className="text-sky-800" />
              </div>
              <p className="text-[14px] font-bold text-slate-900">No candidate emails</p>
              <p className="text-[12px] text-slate-500 max-w-[220px]">
                {search ? 'Try a different search term.' : 'Candidate emails will stream here in real-time.'}
              </p>
            </div>
          ) : (
            emails.map((email, i) => {
              const isSelected = selectedEmail?._id === email._id;
              return (
                <motion.div
                  key={email._id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.02 }}
                  onClick={() => setSelectedEmail(isSelected ? null : email)}
                  className="cursor-pointer rounded-xl border transition-all"
                  style={{
                    display: 'flex',
                    gap: '14px',
                    padding: '16px 20px',
                    background: isSelected ? 'var(--gold-light)' : '#FFFFFF',
                    borderColor: isSelected ? 'var(--gold-primary)' : 'rgba(14, 165, 233, 0.2)',
                    borderLeft: isSelected ? '4px solid var(--gold-primary)' : '1px solid rgba(14, 165, 233, 0.2)',
                    boxShadow: isSelected ? 'none' : '0 1px 2px rgba(14, 165, 233, 0.06)',
                  }}
                  onMouseEnter={e => {
                    if (!isSelected) {
                      (e.currentTarget as HTMLDivElement).style.background = 'var(--bg-elevated)';
                      (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--border-strong)';
                    }
                  }}
                  onMouseLeave={e => {
                    if (!isSelected) {
                      (e.currentTarget as HTMLDivElement).style.background = '#FFFFFF';
                      (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(14, 165, 233, 0.2)';
                    }
                  }}
                >
                  {/* Avatar */}
                  <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[12px] font-extrabold flex-shrink-0 text-sky-900 shadow-sm"
                    style={{ background: 'var(--gold-light)', border: '1px solid var(--gold-primary)' }}
                  >
                    {(email.fromName || email.fromEmail)?.[0]?.toUpperCase() || '?'}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <p
                        className={`text-[13px] truncate ${email.isRead ? 'font-semibold text-slate-600' : 'font-black text-slate-900'}`}
                      >
                        {email.fromName || email.fromEmail}
                      </p>
                      <span className="text-[10px] font-mono font-bold text-slate-400 flex-shrink-0 ml-2">
                        {email.receivedAt ? format(new Date(email.receivedAt), 'MMM d') : ''}
                      </span>
                    </div>
                    <p className={`text-[12.5px] truncate mb-1 ${email.isRead ? 'text-slate-500' : 'font-bold text-slate-800'}`}>
                      {email.subject}
                    </p>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {!email.isRead && (
                        <span className="w-1.5 h-1.5 rounded-full flex-shrink-0 bg-sky-500" />
                      )}
                      {email.hasResume && (
                        <span
                          className="badge"
                          style={{ background: '#ECFDF5', borderColor: '#6EE7B7', color: '#047857', fontSize: '10px', padding: '1px 8px', fontWeight: 700 }}
                        >
                          <Paperclip size={8} className="mr-0.5" /> Resume
                        </span>
                      )}
                      {email.snippet && (
                        <p className="text-[11px] font-semibold text-slate-400 truncate flex-1">
                          {email.snippet}
                        </p>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </div>

      {/* Right Panel — Email Detail */}
      <AnimatePresence>
        {selectedEmail && (
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 16 }}
            transition={{ duration: 0.22 }}
            className="flex-1 flex flex-col rounded-2xl overflow-hidden"
            style={{
              background: '#FFFFFF',
              border: '1px solid var(--border)',
              boxShadow: '0 4px 20px rgba(15, 23, 42, 0.03)',
            }}
          >
            {/* Email Header */}
            <div
              className="border-b border-sky-100 bg-sky-50/30 flex-shrink-0"
              style={{ padding: '20px 24px' }}
            >
              <div className="flex items-start gap-4 mb-4">
                <button
                  onClick={() => setSelectedEmail(null)}
                  className="btn btn-ghost btn-icon md:hidden"
                >
                  <ArrowLeft size={15} />
                </button>
                <div className="flex-1">
                  <h2 className="text-[18px] font-bold text-slate-900 leading-snug">{selectedEmail.subject}</h2>
                </div>
                <div className="flex items-center gap-2">
                  {selectedEmail.isStarred && <Star size={16} fill="#0EA5E9" className="text-sky-500" />}
                  <button className="btn btn-ghost btn-icon w-8 h-8 flex items-center justify-center">
                    <Download size={14} className="text-slate-600" />
                  </button>
                </div>
              </div>

              {/* Meta details list */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-3 text-[12.5px]">
                  <div className="flex items-center gap-2 font-bold text-slate-500" style={{ minWidth: 64 }}>
                    <User size={12} className="text-slate-400" /> From:
                  </div>
                  <span className="text-slate-900 font-bold">{selectedEmail.fromName || selectedEmail.fromEmail}</span>
                  <span className="text-slate-400 font-mono">&lt;{selectedEmail.fromEmail}&gt;</span>
                </div>
                {selectedEmail.toEmails?.length > 0 && (
                  <div className="flex items-start gap-3 text-[12.5px]">
                    <div className="flex items-center gap-2 font-bold text-slate-500 flex-shrink-0" style={{ minWidth: 64 }}>
                      <Mail size={12} className="text-slate-400" /> To:
                    </div>
                    <span className="text-slate-600 font-medium">{selectedEmail.toEmails.join(', ')}</span>
                  </div>
                )}
                {selectedEmail.ccEmails && selectedEmail.ccEmails.length > 0 && (
                  <div className="flex items-start gap-3 text-[12.5px]">
                    <div className="flex items-center gap-2 font-bold text-slate-500 flex-shrink-0" style={{ minWidth: 64 }}>
                      <Tag size={12} className="text-slate-400" /> CC:
                    </div>
                    <span className="text-slate-600 font-medium">{selectedEmail.ccEmails.join(', ')}</span>
                  </div>
                )}
                {selectedEmail.bccEmails && selectedEmail.bccEmails.length > 0 && (
                  <div className="flex items-start gap-3 text-[12.5px]">
                    <div className="flex items-center gap-2 font-bold text-slate-500 flex-shrink-0" style={{ minWidth: 64 }}>
                      <Tag size={12} className="text-slate-400" /> BCC:
                    </div>
                    <span className="text-slate-600 font-medium">{selectedEmail.bccEmails.join(', ')}</span>
                  </div>
                )}
                <div className="flex items-center gap-3 text-[12.5px]">
                  <div className="flex items-center gap-2 font-bold text-slate-500" style={{ minWidth: 64 }}>
                    <Clock size={12} className="text-slate-400" /> Date:
                  </div>
                  <span className="text-slate-600 font-medium">
                    {selectedEmail.receivedAt
                      ? format(new Date(selectedEmail.receivedAt), "MMMM d, yyyy 'at' h:mm a")
                      : '—'}
                  </span>
                </div>
              </div>

              {/* Badges */}
              <div className="flex items-center gap-2 mt-4 flex-wrap">
                {selectedEmail.hasResume && (
                  <span className="badge" style={{ background: '#ECFDF5', borderColor: '#6EE7B7', color: '#047857', fontWeight: 700 }}>
                    <Paperclip size={10} className="mr-0.5" /> Resume attached
                  </span>
                )}
                {selectedEmail.sourcePlatform && (
                  <span className="badge" style={{ background: '#EFF6FF', borderColor: '#93C5FD', color: '#1D4ED8', fontWeight: 700 }}>
                    {selectedEmail.sourcePlatform}
                  </span>
                )}
                <span
                  className="badge"
                  style={{
                    background: selectedEmail.isRead ? '#F1F5F9' : '#E0F2FE',
                    borderColor: selectedEmail.isRead ? '#CBD5E1' : '#7DD3FC',
                    color: selectedEmail.isRead ? '#475569' : '#0369A1',
                    fontWeight: 700
                  }}
                >
                  {selectedEmail.isRead ? 'Read' : 'Unread'}
                </span>
                {selectedEmail.candidateId && (
                  <span className="badge" style={{ background: '#EFF6FF', borderColor: '#93C5FD', color: '#1D4ED8', fontWeight: 700 }}>
                    Candidate linked
                  </span>
                )}
              </div>
            </div>

            {/* Email Body */}
            <div
              className="flex-1 overflow-y-auto bg-sky-50/10"
              style={{ padding: '24px' }}
            >
              {selectedEmail.bodyHtml ? (
                <div
                  className="prose prose-sm max-w-none text-[13.5px] leading-relaxed rounded-2xl bg-white border border-sky-100 text-slate-800 shadow-sm"
                  style={{ padding: '24px' }}
                  dangerouslySetInnerHTML={{ __html: selectedEmail.bodyHtml }}
                />
              ) : selectedEmail.bodyText ? (
                <pre
                  className="text-[13.5px] leading-relaxed whitespace-pre-wrap rounded-2xl bg-white border border-sky-100 text-slate-800 shadow-sm"
                  style={{ padding: '24px' }}
                >
                  {selectedEmail.bodyText}
                </pre>
              ) : (
                <div style={{ padding: '80px 0', textAlign: 'center' }} className="text-stone-400">
                  <Mail size={32} className="mx-auto mb-3 opacity-30 text-sky-500" />
                  <p className="text-[13px] font-bold">No email body content available</p>
                </div>
              )}
            </div>

            {/* Candidate Link Footer */}
            {selectedEmail.candidateId && typeof selectedEmail.candidateId === 'object' && (
              <div
                className="border-t border-sky-100 bg-sky-50/20 flex-shrink-0"
                style={{ padding: '18px 24px' }}
              >
                <div
                  className="flex items-center justify-between rounded-xl bg-white border border-sky-200 shadow-sm"
                  style={{ padding: '16px' }}
                >
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-sky-700">
                      Linked Profile
                    </p>
                    <p className="text-[14px] font-black text-slate-900">
                      {(selectedEmail.candidateId as any).name}
                    </p>
                    <p className="text-[12px] font-semibold text-slate-500">
                      {(selectedEmail.candidateId as any).email}
                    </p>
                  </div>
                  <a
                    href={`/candidates/${(selectedEmail.candidateId as any)._id}`}
                    className="btn btn-ghost hover:bg-sky-100/60 font-bold btn-sm gap-1.5 px-4 py-2"
                  >
                    View Candidate Profile <ExternalLink size={13} />
                  </a>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
