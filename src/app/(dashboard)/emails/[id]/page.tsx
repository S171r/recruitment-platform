'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { motion } from 'framer-motion';
import { ArrowLeft, Download, Paperclip, ExternalLink, User } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { Email, Attachment, Candidate } from '@/types';
import { LoadingSpinner, StatusBadge } from '@/components/shared/Badges';

interface Props { params: Promise<{ id: string }> }

export default function EmailDetailPage({ params }: Props) {
  const { id } = use(params);
  const { token } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['email', id],
    queryFn: async () => {
      const res = await fetch(`/api/emails/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      return json?.data ?? null;
    },
    enabled: !!token && !!id,
  });

  if (isLoading) return <LoadingSpinner />;

  const email: Email = data?.email;
  const attachments: Attachment[] = data?.attachments || [];
  const candidate = email?.candidateId as unknown as Candidate;

  if (!email) return (
    <div className="text-center py-16">
      <p className="text-stone-500 font-semibold">Email not found</p>
      <Link href="/emails"><button className="btn btn-primary mt-4 px-5 py-2 text-sm rounded-xl font-bold">Back</button></Link>
    </div>
  );

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <Link href="/emails">
          <button className="flex items-center gap-2 text-stone-500 hover:text-stone-800 text-sm font-semibold transition-colors">
            <ArrowLeft size={16} /> Back to Emails
          </button>
        </Link>
        {candidate && (
          <Link href={`/candidates/${typeof candidate === 'object' ? candidate._id : candidate}`}>
            <button className="btn btn-ghost flex items-center gap-2 px-4 py-2 rounded-xl text-sm">
              <User size={14} /> View Candidate Profile
            </button>
          </Link>
        )}
      </div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl overflow-hidden">
        {/* Email Header */}
        <div className="p-6" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <h1 className="text-xl font-black text-stone-900 font-serif mb-4">{email.subject}</h1>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
            <div className="flex gap-3">
              <span className="text-xs text-zinc-600 w-20 flex-shrink-0 pt-0.5">From:</span>
              <span className="text-sm text-zinc-300">{email.fromName} &lt;{email.fromEmail}&gt;</span>
            </div>
            <div className="flex gap-3">
              <span className="text-xs text-zinc-600 w-20 flex-shrink-0 pt-0.5">To:</span>
              <span className="text-sm text-zinc-400 break-all">{email.toEmails?.join(', ')}</span>
            </div>
            {email.ccEmails?.length ? (
              <div className="flex gap-3">
                <span className="text-xs text-zinc-600 w-20 flex-shrink-0 pt-0.5">CC:</span>
                <span className="text-sm text-zinc-400">{email.ccEmails.join(', ')}</span>
              </div>
            ) : null}
            {email.bccEmails?.length ? (
              <div className="flex gap-3">
                <span className="text-xs text-zinc-600 w-20 flex-shrink-0 pt-0.5">BCC:</span>
                <span className="text-sm text-zinc-400">{email.bccEmails.join(', ')}</span>
              </div>
            ) : null}
            {email.replyTo && (
              <div className="flex gap-3">
                <span className="text-xs text-zinc-600 w-20 flex-shrink-0 pt-0.5">Reply-To:</span>
                <span className="text-sm text-zinc-400">{email.replyTo}</span>
              </div>
            )}
            <div className="flex gap-3">
              <span className="text-xs text-zinc-600 w-20 flex-shrink-0 pt-0.5">Date:</span>
              <span className="text-sm text-zinc-400">{format(new Date(email.receivedAt), 'PPpp')}</span>
            </div>
            {email.sourcePlatform && (
              <div className="flex gap-3">
                <span className="text-xs text-zinc-600 w-20 flex-shrink-0 pt-0.5">Source:</span>
                <span className="px-2 py-0.5 rounded-lg text-xs font-medium"
                  style={{ background: 'rgba(139,92,246,0.1)', color: '#c4b5fd', border: '1px solid rgba(139,92,246,0.2)' }}>
                  {email.sourcePlatform}
                </span>
              </div>
            )}
            <div className="flex gap-3 col-span-full">
              <span className="text-xs text-zinc-600 w-20 flex-shrink-0 pt-0.5">Message-ID:</span>
              <span className="font-mono-sm break-all">{email.messageId}</span>
            </div>
          </div>

          {/* Candidate link */}
          {candidate && typeof candidate === 'object' && (
            <div className="mt-4 flex items-center gap-3 px-4 py-3 rounded-xl" style={{ background: 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.15)' }}>
              <User size={14} className="text-indigo-400" />
              <span className="text-xs text-zinc-400">Linked to candidate:</span>
              <Link href={`/candidates/${candidate._id}`}>
                <span className="text-xs font-semibold text-indigo-300 hover:text-indigo-200 transition-colors">{candidate.name}</span>
              </Link>
              {candidate.status && <StatusBadge status={candidate.status} />}
            </div>
          )}
        </div>

        {/* Attachments */}
        {attachments.length > 0 && (
          <div className="px-6 py-4 flex flex-wrap gap-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.01)' }}>
            <span className="flex items-center gap-1.5 text-xs text-zinc-500"><Paperclip size={13} /> {attachments.length} attachment{attachments.length > 1 ? 's' : ''}:</span>
            {attachments.map(att => (
              <a key={att._id} href={att.storagePath} download={att.originalName}>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-white/5 transition-colors cursor-pointer"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <span className="text-xs font-bold text-indigo-300">{att.extension.toUpperCase()}</span>
                  <span className="text-xs text-zinc-400">{att.originalName}</span>
                  <span className="text-xs text-zinc-600">{(att.size / 1024).toFixed(0)}KB</span>
                  <Download size={11} className="text-zinc-600" />
                </div>
              </a>
            ))}
          </div>
        )}

        {/* Email Body */}
        <div className="p-6">
          {email.bodyHtml ? (
            <iframe
              srcDoc={`<html><head><style>body{background:#0a0a0a;color:#d4d4d8;font-family:system-ui,sans-serif;font-size:14px;padding:0;line-height:1.7}a{color:#818cf8}img{max-width:100%}</style></head><body>${email.bodyHtml}</body></html>`}
              className="w-full rounded-xl"
              style={{ minHeight: 400, border: '1px solid rgba(255,255,255,0.06)' }}
              sandbox="allow-same-origin"
              onLoad={e => {
                const iframe = e.currentTarget;
                if (iframe.contentDocument) {
                  iframe.style.height = `${iframe.contentDocument.body.scrollHeight + 32}px`;
                }
              }}
            />
          ) : (
            <pre className="text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed font-mono">{email.bodyText}</pre>
          )}
        </div>
      </motion.div>
    </div>
  );
}
