'use client';

import { motion } from 'framer-motion';
import { Target, ChevronRight, Mail } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { Email } from '@/types';

interface BottomMetricsGridProps {
  funnelData: any[];
  recentEmails: Email[];
}

export function BottomMetricsGrid({ funnelData = [], recentEmails = [] }: BottomMetricsGridProps) {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Hiring Funnel */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="card flex flex-col justify-between"
        style={{ padding: '28px 32px' }}
      >
        <div className="flex items-center justify-between mb-6 pb-3 border-b border-stone-200">
          <div>
            <h3 className="text-[17px] font-bold text-stone-900 font-serif">Hiring Funnel</h3>
            <p className="text-[12.5px] font-semibold text-stone-500 mt-1">Pipeline conversion stages</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-sky-100/70 border border-sky-300 flex items-center justify-center">
            <Target size={18} className="text-sky-800" />
          </div>
        </div>

        <div className="space-y-5 flex-1 flex flex-col justify-center py-2">
          {funnelData.map((f: any, i: number) => {
            const max = funnelData[0]?.count || 1;
            const pct = Math.round((f.count / max) * 100);
            const colors = ['#0EA5E9','#1E40AF','#047857','#6D28D9','#C2410C','#BE123C'];
            const c = colors[i % colors.length];
            return (
              <div key={f.stage} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[13.5px] font-bold text-stone-800">{f.stage}</span>
                  <span className="text-[13px] font-mono font-black text-stone-900 px-2.5 py-0.5 rounded bg-stone-100 border border-stone-200">
                    {f.count}
                  </span>
                </div>
                <div className="rounded-full overflow-hidden w-full bg-stone-200/70 p-0.5" style={{ height: 10 }}>
                  <motion.div
                    className="h-full rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.9, delay: 0.4 + i * 0.08 }}
                    style={{ background: c }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Recent Candidate Emails */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="card overflow-hidden xl:col-span-2 flex flex-col justify-between"
        style={{ padding: 0 }}
      >
        <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50/50" style={{ padding: '28px 32px' }}>
          <div>
            <h3 className="text-[17px] font-bold text-stone-900 font-serif">Parsed Candidate Ingestion Stream</h3>
            <p className="text-[13px] font-semibold text-stone-500 mt-1">Automated n8n email parser queue</p>
          </div>
          <Link href="/emails" className="flex-shrink-0">
            <button className="btn btn-ghost text-sky-800 hover:bg-sky-100/60 font-bold px-4 py-2">
              Open Inbox <ChevronRight size={15} />
            </button>
          </Link>
        </div>

        <div className="divide-y divide-stone-100 flex-1" style={{ padding: '20px 24px' }}>
          {recentEmails.slice(0, 5).map((email: Email) => (
            <Link key={email._id} href="/emails">
              <div className="table-row flex items-center gap-4 px-6 py-4 rounded-xl my-1">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-[13px] font-extrabold flex-shrink-0 text-sky-900 shadow-sm"
                  style={{ background: '#F0F9FF', border: '1.5px solid #0EA5E9' }}
                >
                  {(email.fromName || email.fromEmail)?.[0]?.toUpperCase() || '?'}
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-[14px] font-bold text-stone-900 truncate">
                      {email.fromName || email.fromEmail}
                    </p>
                    {email.toEmails && email.toEmails.length > 0 && (
                      <span className="text-[11px] font-semibold text-stone-500 bg-stone-100 border border-stone-200 rounded-md px-1.5 py-0.5 max-w-[200px] truncate" title={email.toEmails.join(', ')}>
                        to: {email.toEmails.join(', ')}
                      </span>
                    )}
                  </div>
                  <p className="text-[12.5px] font-semibold text-stone-500 truncate">{email.subject}</p>
                  
                  {((email.ccEmails && email.ccEmails.length > 0) || (email.bccEmails && email.bccEmails.length > 0)) && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      {email.ccEmails && email.ccEmails.length > 0 && (
                        <span className="text-[10px] font-semibold text-amber-700 bg-amber-50/50 border border-amber-200/60 rounded px-1.5 py-0.5">
                          cc: {email.ccEmails.join(', ')}
                        </span>
                      )}
                      {email.bccEmails && email.bccEmails.length > 0 && (
                        <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50/50 border border-emerald-200/60 rounded px-1.5 py-0.5">
                          bcc: {email.bccEmails.join(', ')}
                        </span>
                      )}
                    </div>
                  )}
                </div>
                {email.hasResume && (
                  <span className="badge shadow-sm"
                    style={{ background: '#ECFDF5', borderColor: '#6EE7B7', color: '#047857', fontWeight: 700, padding: '5px 14px' }}>
                    Resume Attached
                  </span>
                )}
                <span className="text-[12px] font-mono font-bold text-stone-500 flex-shrink-0">
                  {email.receivedAt ? format(new Date(email.receivedAt), "MMM d, yyyy 'at' h:mm a") : '—'}
                </span>
              </div>
            </Link>
          ))}
          {(!recentEmails.length) && (
            <div
              className="my-4 rounded-2xl bg-stone-50/80 border-2 border-dashed border-stone-200 flex flex-col items-center justify-center text-center space-y-3"
              style={{ padding: '48px 32px' }}
            >
              <div className="w-12 h-12 rounded-2xl bg-sky-100/80 border border-sky-300 flex items-center justify-center shadow-sm">
                <Mail size={22} className="text-sky-800" />
              </div>
              <h3 className="text-[15px] font-bold text-stone-900 font-serif">No candidate emails ingested yet</h3>
              <p className="text-[12.5px] font-semibold text-stone-500 max-w-sm leading-relaxed">
                Incoming candidate emails parsed via n8n will stream here automatically in real-time.
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
