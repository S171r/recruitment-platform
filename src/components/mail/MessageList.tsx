'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Paperclip, Star, RefreshCw, Loader2, Inbox } from 'lucide-react';
import { format, isToday, isYesterday } from 'date-fns';
import type { NormalizedEmail } from '@/lib/mail/types';

interface Props {
  messages: NormalizedEmail[];
  selectedId?: string;
  onSelect: (msg: NormalizedEmail) => void;
  isLoading: boolean;
  isRefreshing: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  onRefresh: () => void;
  searchQuery: string;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (isToday(d))     return format(d, 'h:mm a');
  if (isYesterday(d)) return 'Yesterday';
  return format(d, 'MMM d');
}

function initials(name: string): string {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?';
}

const AVATAR_COLORS = [
  '#0EA5E9','#6366F1','#10B981','#F59E0B','#EF4444','#8B5CF6','#EC4899','#14B8A6',
];

function avatarColor(email: string): string {
  let h = 0;
  for (let i = 0; i < email.length; i++) h = email.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

export default function MessageList({
  messages, selectedId, onSelect, isLoading, isRefreshing,
  hasMore, onLoadMore, onRefresh, searchQuery,
}: Props) {

  return (
    <div
      className="w-full flex flex-col h-full border-r bg-white"
      style={{ borderColor: 'var(--border)' }}
    >
      {/* List Header */}
      <div
        className="flex items-center justify-between px-4 py-3 border-b flex-shrink-0"
        style={{ borderColor: 'var(--border)', background: 'var(--bg-card)' }}
      >
        <span className="text-[13px] font-black text-slate-700">
          {searchQuery ? `Results for "${searchQuery}"` : 'Messages'}
        </span>
        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 transition-colors"
        >
          {isRefreshing
            ? <Loader2 size={13} className="animate-spin" />
            : <RefreshCw size={13} />}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Skeleton Loading */}
        {isLoading && messages.length === 0 && (
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {[...Array(8)].map((_, i) => (
              <div key={i} className="flex items-start gap-3 px-4 py-3.5 animate-pulse">
                <div className="w-9 h-9 rounded-full bg-slate-200 flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-slate-200 rounded w-3/4" />
                  <div className="h-2.5 bg-slate-100 rounded w-full" />
                  <div className="h-2 bg-slate-100 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full py-16 px-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center mb-4">
              <Inbox size={24} className="text-sky-400" />
            </div>
            <p className="text-[14px] font-bold text-slate-700">
              {searchQuery ? 'No emails found' : "You're all caught up"}
            </p>
            <p className="text-[12.5px] font-semibold text-slate-400 mt-1.5 max-w-[200px] leading-relaxed">
              {searchQuery ? 'Try a different search term.' : 'No emails in this folder.'}
            </p>
          </div>
        )}

        {/* Message Rows */}
        <AnimatePresence>
          {messages.map((msg, idx) => (
            <MessageRow
              key={msg.id}
              msg={msg}
              isSelected={selectedId === msg.id}
              onSelect={() => onSelect(msg)}
              delay={idx * 0.02}
            />
          ))}
        </AnimatePresence>

        {/* Load More */}
        {hasMore && !isLoading && messages.length > 0 && (
          <button
            onClick={onLoadMore}
            className="w-full py-3.5 text-[12.5px] font-bold text-sky-600 hover:bg-sky-50 transition-colors border-t"
            style={{ borderColor: 'var(--border)' }}
          >
            Load more messages
          </button>
        )}
      </div>
    </div>
  );
}

function MessageRow({ msg, isSelected, onSelect, delay }: {
  msg: NormalizedEmail;
  isSelected: boolean;
  onSelect: () => void;
  delay: number;
}) {
  const color = avatarColor(msg.sender.email);
  return (
    <motion.button
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay, duration: 0.15 }}
      onClick={onSelect}
      className="w-full flex items-start gap-3 px-4 py-3.5 text-left transition-all border-b"
      style={{
        borderColor: 'var(--border)',
        background: isSelected
          ? 'var(--gold-light)'
          : msg.isRead ? 'transparent' : 'rgba(14,165,233,0.04)',
        borderLeft: isSelected ? '2px solid var(--gold-primary)' : '2px solid transparent',
      }}
    >
      {/* Avatar */}
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-extrabold text-white flex-shrink-0 shadow-sm"
        style={{ background: color }}
      >
        {initials(msg.sender.name || msg.sender.email)}
      </div>

      <div className="flex-1 min-w-0">
        {/* Sender + Date row */}
        <div className="flex items-center justify-between gap-1 mb-0.5">
          <span className={`text-[12.5px] truncate ${msg.isRead ? 'font-semibold text-slate-600' : 'font-extrabold text-slate-900'}`}>
            {msg.sender.name || msg.sender.email}
          </span>
          <span className="text-[10.5px] font-semibold text-slate-400 flex-shrink-0 ml-1">
            {formatDate(msg.receivedAt)}
          </span>
        </div>

        {/* Subject */}
        <p className={`text-[12px] truncate ${msg.isRead ? 'font-medium text-slate-500' : 'font-bold text-slate-800'}`}>
          {msg.subject}
        </p>

        {/* Preview + icons */}
        <div className="flex items-center gap-1.5 mt-0.5">
          <p className="text-[11px] text-slate-400 font-medium truncate flex-1">
            {msg.preview}
          </p>
          <div className="flex items-center gap-1 flex-shrink-0">
            {msg.isStarred && <Star size={10} className="text-yellow-500 fill-yellow-500" />}
            {msg.hasAttachments && <Paperclip size={10} className="text-slate-400" />}
            {!msg.isRead && <span className="w-2 h-2 rounded-full bg-sky-500 flex-shrink-0" />}
          </div>
        </div>
      </div>
    </motion.button>
  );
}
