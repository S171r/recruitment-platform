'use client';

import { use, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { LoadingSpinner } from '@/components/shared/Badges';
import { Mail, MessageSquare, Clock, FileText, Brain } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { Candidate, AIAnalysis, Email, RecruiterNote, ActivityLog } from '@/types';
import { CandidateHeader } from '@/components/candidates/detail/CandidateHeader';
import { CandidateProfileCard } from '@/components/candidates/detail/CandidateProfileCard';
import { CandidateOverviewTab } from '@/components/candidates/detail/CandidateOverviewTab';

interface Props { params: Promise<{ id: string }> }

export default function CandidateDetailPage({ params }: Props) {
  const { id } = use(params);
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'overview' | 'email' | 'ai' | 'timeline' | 'notes'>('overview');
  const [newNote, setNewNote] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['candidate', id],
    queryFn: async () => {
      const res = await fetch(`/api/candidates/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      return json?.data ?? null;
    },
    enabled: !!token && !!id,
  });

  const updateMutation = useMutation({
    mutationFn: async (updates: Partial<Candidate>) => {
      const res = await fetch(`/api/candidates/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(updates),
      });
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['candidate', id] }),
  });

  const addNoteMutation = useMutation({
    mutationFn: async (content: string) => {
      const res = await fetch(`/api/candidates/${id}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content }),
      });
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['candidate', id] }); setNewNote(''); },
  });

  if (isLoading) return <LoadingSpinner />;

  const candidate: Candidate = data?.candidate;
  const aiAnalysis: AIAnalysis = data?.aiAnalysis;
  const emails: Email[] = data?.emails || [];
  const notes: RecruiterNote[] = data?.notes || [];
  const activities: ActivityLog[] = data?.activities || [];

  if (!candidate) {
    return (
      <div className="text-center py-16">
        <p className="text-stone-600 font-bold">Candidate not found</p>
        <Link href="/candidates"><button className="mt-4 btn btn-primary text-sm">Back to Candidates</button></Link>
      </div>
    );
  }

  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'email', label: `Emails (${emails.length})` },
    { key: 'ai', label: 'AI Analysis' },
    { key: 'timeline', label: 'Timeline' },
    { key: 'notes', label: `Notes (${notes.length})` },
  ] as const;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <CandidateHeader
        candidate={candidate}
        onStatusChange={(status) => updateMutation.mutate({ status })}
      />

      <CandidateProfileCard
        candidate={candidate}
        aiAnalysis={aiAnalysis}
      />

      {/* Tab Controls */}
      <div className="tech-tabs-container">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`tech-pill-tab ${activeTab === tab.key ? 'active' : ''}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      {activeTab === 'overview' && (
        <CandidateOverviewTab candidate={candidate} email={emails[0]} />
      )}

      {activeTab === 'email' && (
        <div className="card p-6 space-y-4">
          <h3 className="text-base font-bold text-stone-900 font-serif flex items-center gap-2">
            <Mail size={18} className="text-amber-700" /> Candidate Email Thread ({emails.length})
          </h3>
          {emails.map(email => (
            <div key={email._id} className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-stone-700">
                <span>From: {email.fromName || email.fromEmail}</span>
                <span className="font-mono text-stone-500">{email.receivedAt ? format(new Date(email.receivedAt), 'MMM d, yyyy') : '—'}</span>
              </div>
              <p className="text-xs font-bold text-stone-900">{email.subject}</p>
              <p className="text-xs text-stone-600 whitespace-pre-wrap">{email.bodyText}</p>
            </div>
          ))}
          {emails.length === 0 && (
            <p className="text-xs text-stone-500 font-semibold italic">No emails associated with candidate.</p>
          )}
        </div>
      )}

      {activeTab === 'ai' && (
        <div className="card p-6 space-y-4">
          <h3 className="text-base font-bold text-stone-900 font-serif flex items-center gap-2">
            <Brain size={18} className="text-amber-700" /> AI JD Match Breakdown
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-center">
              <p className="text-lg font-bold text-amber-900">{(aiAnalysis as any)?.technicalSkillMatch || candidate.jdMatchScore || 0}%</p>
              <p className="text-xs font-semibold text-stone-500">Tech Match</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
              <p className="text-lg font-bold text-emerald-900">{(aiAnalysis as any)?.experienceMatch || 85}%</p>
              <p className="text-xs font-semibold text-stone-500">Experience Match</p>
            </div>
          </div>
          {(aiAnalysis as any)?.summary && (
            <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-700 font-medium">
              {(aiAnalysis as any).summary}
            </div>
          )}
        </div>
      )}

      {activeTab === 'timeline' && (
        <div className="card p-6 space-y-3">
          <h3 className="text-base font-bold text-stone-900 font-serif flex items-center gap-2">
            <Clock size={18} className="text-amber-700" /> Candidate Activity History
          </h3>
          {activities.map(act => (
            <div key={act._id} className="flex items-center gap-3 py-2 border-b border-stone-100 text-xs">
              <span className="font-mono text-stone-400">{format(new Date(act.createdAt), 'MMM d, HH:mm')}</span>
              <span className="font-bold text-stone-800">{act.action}</span>
              <span className="text-stone-500">{(act as any).details || act.description}</span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'notes' && (
        <div className="card p-6 space-y-4">
          <h3 className="text-base font-bold text-stone-900 font-serif flex items-center gap-2">
            <MessageSquare size={18} className="text-amber-700" /> Recruiter Notes
          </h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={newNote}
              onChange={e => setNewNote(e.target.value)}
              placeholder="Add a recruiter note..."
              className="input flex-1"
            />
            <button
              onClick={() => newNote.trim() && addNoteMutation.mutate(newNote)}
              className="btn btn-primary text-xs"
            >
              Add Note
            </button>
          </div>
          <div className="space-y-3">
            {notes.map(note => (
              <div key={note._id} className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs space-y-1">
                <p className="font-bold text-stone-900">{note.content}</p>
                <p className="font-mono text-[11px] text-stone-400">{format(new Date(note.createdAt), 'MMM d, yyyy HH:mm')}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
