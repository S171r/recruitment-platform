'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Star, StarOff, Archive, Trash2, MailOpen, Mail as MailIcon,
  Loader2, Paperclip, ChevronDown, ChevronUp, Reply, MoreHorizontal
} from 'lucide-react';
import { format } from 'date-fns';
import DOMPurify from 'isomorphic-dompurify';
import type { NormalizedEmail } from '@/lib/mail/types';
import AttachmentCard from './AttachmentCard';

interface Props {
  message: NormalizedEmail | null;
  isLoading: boolean;
  onAction: (action: string) => Promise<void>;
  accountId: string;
  authToken: string;
}

export default function MessageDetail({ message, isLoading, onAction, accountId, authToken }: Props) {
  const [actioning, setActioning] = useState<string | null>(null);
  const [showHeaders, setShowHeaders] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [sanitizedHtml, setSanitizedHtml] = useState('');

  // Sanitize HTML body when message changes
  useEffect(() => {
    if (!message?.bodyHtml) {
      setSanitizedHtml('');
      return;
    }
    // DOMPurify — strips XSS, malicious scripts, data: URIs, on* handlers
    const clean = DOMPurify.sanitize(message.bodyHtml, {
      ALLOWED_TAGS: [
        'p','br','div','span','h1','h2','h3','h4','h5','h6',
        'strong','b','em','i','u','s','ul','ol','li','blockquote',
        'a','img','table','thead','tbody','tr','th','td','hr',
        'font','pre','code',
      ],
      ALLOWED_ATTR: ['href','src','alt','style','class','width','height','color','align','colspan','rowspan'],
      FORBID_ATTR: ['onerror','onclick','onload','onmouseover','onmouseout','onfocus','onblur'],
      ALLOW_DATA_ATTR: false,
      ADD_ATTR: ['target'],
      FORCE_BODY: true,
      // Force all links to open in new tab
      RETURN_DOM: false,
    });
    // Force links to open in new tab (security)
    setSanitizedHtml(clean.replace(/<a /g, '<a target="_blank" rel="noopener noreferrer" '));
  }, [message?.bodyHtml]);

  const handleAction = async (action: string) => {
    if (actioning) return;
    setActioning(action);
    try {
      await onAction(action);
    } finally {
      setActioning(null);
      setConfirmDelete(false);
    }
  };

  // Empty / Loading state
  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 size={28} className="animate-spin text-sky-400" />
      </div>
    );
  }

  if (!message) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-20 px-8 text-center">
        <div className="w-14 h-14 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center mb-4">
          <MailIcon size={24} className="text-sky-300" />
        </div>
        <p className="text-[14px] font-bold text-slate-500">Select an email to read</p>
        <p className="text-[12px] font-semibold text-slate-400 mt-1">Click any message on the left to open it here</p>
      </div>
    );
  }

  const receivedDate = format(new Date(message.receivedAt), 'MMM d, yyyy \'at\' h:mm a');

  return (
    <motion.div
      key={message.id}
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.18 }}
      className="flex-1 flex flex-col overflow-hidden"
    >
      {/* Toolbar */}
      <div
        className="flex items-center gap-2 px-6 py-3 border-b flex-shrink-0"
        style={{ borderColor: 'var(--border)', background: 'var(--bg-card)' }}
      >
        {/* Read/Unread */}
        <ActionBtn
          icon={message.isRead ? MailIcon : MailOpen}
          label={message.isRead ? 'Mark unread' : 'Mark read'}
          loading={actioning === (message.isRead ? 'markUnread' : 'markRead')}
          onClick={() => handleAction(message.isRead ? 'markUnread' : 'markRead')}
        />
        {/* Star */}
        <ActionBtn
          icon={message.isStarred ? Star : StarOff}
          label={message.isStarred ? 'Unstar' : 'Star'}
          loading={actioning === (message.isStarred ? 'unstar' : 'star')}
          onClick={() => handleAction(message.isStarred ? 'unstar' : 'star')}
          activeColor={message.isStarred ? '#F59E0B' : undefined}
        />
        {/* Archive */}
        <ActionBtn
          icon={Archive}
          label="Archive"
          loading={actioning === 'archive'}
          onClick={() => handleAction('archive')}
        />
        {/* Delete */}
        {!confirmDelete ? (
          <ActionBtn
            icon={Trash2}
            label="Delete"
            loading={actioning === 'delete'}
            onClick={() => setConfirmDelete(true)}
            dangerColor
          />
        ) : (
          <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 rounded-lg px-3 py-1.5">
            <span className="text-[11.5px] font-bold text-rose-700">Move to trash?</span>
            <button onClick={() => handleAction('delete')}
              className="text-[11.5px] font-extrabold text-white bg-rose-500 px-2 py-0.5 rounded-md hover:bg-rose-600 transition-colors">
              {actioning === 'delete' ? <Loader2 size={10} className="animate-spin" /> : 'Delete'}
            </button>
            <button onClick={() => setConfirmDelete(false)}
              className="text-[11.5px] font-bold text-rose-500 hover:text-rose-700">Cancel</button>
          </div>
        )}

        <div className="flex-1" />
        <button className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 transition-colors">
          <Reply size={14} />
        </button>
        <button className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 transition-colors">
          <MoreHorizontal size={14} />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-6 py-6">
          {/* Subject */}
          <h2 className="text-[20px] font-black text-slate-900 leading-snug mb-4">{message.subject}</h2>

          {/* Sender / Recipients */}
          <div
            className="rounded-xl p-4 mb-6 border"
            style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <p className="text-[13.5px] font-bold text-slate-900">
                  {message.sender.name}
                  {message.sender.email && (
                    <span className="font-semibold text-slate-400 ml-2 text-[12px]">
                      &lt;{message.sender.email}&gt;
                    </span>
                  )}
                </p>
                <p className="text-[12px] font-semibold text-slate-500 mt-1">
                  {receivedDate}
                </p>
              </div>

              <button
                onClick={() => setShowHeaders(h => !h)}
                className="flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-sky-600 transition-colors"
              >
                Details
                {showHeaders ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </button>
            </div>

            {showHeaders && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                className="overflow-hidden"
              >
                <div className="mt-3 pt-3 border-t space-y-1.5" style={{ borderColor: 'var(--border)' }}>
                  {message.recipients.length > 0 && (
                    <HeaderRow label="To" value={message.recipients.map(r => r.name || r.email).join(', ')} />
                  )}
                  {message.cc.length > 0 && (
                    <HeaderRow label="Cc" value={message.cc.map(r => r.name || r.email).join(', ')} />
                  )}
                  {message.labels.length > 0 && (
                    <HeaderRow label="Labels" value={message.labels.join(', ')} />
                  )}
                </div>
              </motion.div>
            )}
          </div>

          {/* Email Body */}
          <div className="border rounded-xl overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            {message.bodyHtml && sanitizedHtml ? (
              <iframe
                title="Email body"
                srcDoc={`<!DOCTYPE html><html><head><meta charset="utf-8"><style>
                  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:14px;line-height:1.6;color:#1e293b;padding:24px;margin:0;word-wrap:break-word;}
                  img{max-width:100%;height:auto;}
                  a{color:#0EA5E9;}
                  table{border-collapse:collapse;width:100%;}
                  td,th{padding:8px;border:1px solid #e2e8f0;}
                </style></head><body>${sanitizedHtml}</body></html>`}
                className="w-full"
                style={{ border: 'none', minHeight: '300px' }}
                sandbox="allow-same-origin allow-popups"
                onLoad={(e) => {
                  const iframe = e.currentTarget;
                  const doc = iframe.contentDocument;
                  if (doc) {
                    iframe.style.height = doc.documentElement.scrollHeight + 'px';
                  }
                }}
              />
            ) : (
              <div className="p-6 text-[13.5px] leading-relaxed text-slate-700 whitespace-pre-wrap">
                {message.bodyText || message.preview || '(No content)'}
              </div>
            )}
          </div>

          {/* Attachments */}
          {message.hasAttachments && message.attachments.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-3">
                <Paperclip size={14} className="text-slate-500" />
                <span className="text-[13px] font-bold text-slate-700">
                  Attachments ({message.attachments.length})
                </span>
              </div>
              <div className="space-y-2">
                {message.attachments.map(att => (
                  <AttachmentCard
                    key={att.id}
                    attachment={att}
                    accountId={accountId}
                    messageId={message.id}
                    authToken={authToken}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function HeaderRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2 text-[11.5px]">
      <span className="font-black text-slate-400 w-12 flex-shrink-0">{label}:</span>
      <span className="font-semibold text-slate-600 break-all">{value}</span>
    </div>
  );
}

function ActionBtn({ icon: Icon, label, loading, onClick, activeColor, dangerColor }: {
  icon: React.ElementType;
  label: string;
  loading: boolean;
  onClick: () => void;
  activeColor?: string;
  dangerColor?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      title={label}
      className={`p-2 rounded-lg transition-all ${
        dangerColor
          ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
          : 'text-slate-400 hover:text-sky-600 hover:bg-sky-50'
      }`}
      style={activeColor ? { color: activeColor } : undefined}
    >
      {loading
        ? <Loader2 size={14} className="animate-spin" />
        : <Icon size={14} />
      }
    </button>
  );
}
