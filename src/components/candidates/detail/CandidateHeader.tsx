'use client';

import { ArrowLeft, Calendar } from 'lucide-react';
import Link from 'next/link';
import { Candidate } from '@/types';

interface CandidateHeaderProps {
  candidate: Candidate;
  onStatusChange: (status: Candidate['status']) => void;
}

export function CandidateHeader({ candidate, onStatusChange }: CandidateHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
      <Link href="/candidates">
        <span className="inline-flex items-center gap-2 text-stone-600 hover:text-stone-900 font-bold text-sm transition-colors cursor-pointer">
          <ArrowLeft size={16} /> Back to Candidates
        </span>
      </Link>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">Status:</span>
          <select
            value={candidate.status}
            onChange={e => onStatusChange(e.target.value as Candidate['status'])}
            className="select text-xs font-bold cursor-pointer bg-white border border-stone-200 rounded-lg px-3 py-2 text-stone-700 hover:border-stone-300 transition-colors focus:outline-none"
          >
            {['NEW','UNDER_REVIEW','SHORTLISTED','INTERVIEW_SCHEDULED','INTERVIEWED','OFFER_SENT','HIRED','REJECTED','ON_HOLD'].map(s => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <Link href={`/interviews?candidateId=${candidate._id}`}>
          <span className="btn btn-primary text-xs font-bold px-4 py-2 flex items-center gap-2 rounded-lg cursor-pointer bg-amber-800 text-white hover:bg-amber-900 transition-colors">
            <Calendar size={14} /> Schedule Interview
          </span>
        </Link>
      </div>
    </div>
  );
}
