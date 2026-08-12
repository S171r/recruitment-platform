'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { motion } from 'framer-motion';
import { Bell, CheckCheck, Briefcase, Calendar, UserCheck, XCircle, Send, Award, Zap, ArrowRight, Filter } from 'lucide-react';
import { format, isValid } from 'date-fns';
import { Notification } from '@/types';
import Link from 'next/link';
import { LoadingSpinner } from '@/components/shared/Badges';

function formatDateSafe(dateVal: any, fmt: string = 'MMM d, h:mm a'): string {
  if (!dateVal) return 'Recently';
  const d = new Date(dateVal);
  if (!isValid(d)) return 'Recently';
  return format(d, fmt);
}

// ...
const TYPE_CONFIG: Record<string, { icon: typeof Bell; color: string; bg: string; border: string; label: string }> = {
  NEW_APPLICATION: { icon: Briefcase, color: 'text-sky-850', bg: 'bg-sky-50', border: 'border-sky-200', label: 'New Application' },
  SHORTLISTED: { icon: UserCheck, color: 'text-emerald-850', bg: 'bg-emerald-50', border: 'border-emerald-200', label: 'Shortlisted' },
  REJECTED: { icon: XCircle, color: 'text-rose-850', bg: 'bg-rose-50', border: 'border-rose-200', label: 'Rejected' },
  INTERVIEW_SCHEDULED: { icon: Calendar, color: 'text-purple-850', bg: 'bg-purple-50', border: 'border-purple-200', label: 'Interview Scheduled' },
  OFFER_SENT: { icon: Send, color: 'text-sky-850', bg: 'bg-sky-50', border: 'border-sky-200', label: 'Offer Sent' },
  HIRED: { icon: Award, color: 'text-sky-850', bg: 'bg-sky-50', border: 'border-sky-200', label: 'Hired' },
  SYSTEM: { icon: Zap, color: 'text-slate-800', bg: 'bg-slate-50', border: 'border-slate-200', label: 'System Alert' },
};

export default function NotificationsPage() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await fetch('/api/notifications', { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      return json?.data ?? null;
    },
    enabled: !!token,
    refetchInterval: 10000,
  });

  const markAllMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ markAll: true }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-count'] });
    },
  });

  const markOneMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-count'] });
    },
  });

  const allNotifications: Notification[] = data?.notifications || [];
  const unreadCount = allNotifications.filter(n => !n.isRead).length;

  const notifications = filter === 'UNREAD'
    ? allNotifications.filter(n => !n.isRead)
    : allNotifications;

  return (
    <div className="space-y-6 max-w-4xl pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-black text-slate-900 tracking-tight font-sans">
            Notifications & Alerts
          </h1>
          <p className="text-[13.5px] font-bold text-slate-500 mt-1">
            Real-time candidate applications, interview schedules, and platform activity
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={() => markAllMutation.mutate()}
            disabled={markAllMutation.isPending}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 font-extrabold text-xs shadow-sm hover:bg-slate-50 active:scale-95 transition-all cursor-pointer flex-shrink-0"
          >
            <CheckCheck size={16} className="text-emerald-600" />
            {markAllMutation.isPending ? 'Marking read...' : 'Mark All as Read'}
          </button>
        )}
      </div>

      {/* Filter Tabs Bar */}
      <div className="flex items-center justify-between gap-4 bg-white p-3 rounded-2xl border border-slate-250/80 shadow-xs">
        <div className="flex items-center gap-1.5">
          {[
            { key: 'ALL', label: 'All Notifications', count: allNotifications.length },
            { key: 'UNREAD', label: 'Unread Only', count: unreadCount, badgeColor: 'bg-sky-650 text-white' },
          ].map(tab => {
            const isActive = filter === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key as any)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-2 cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {tab.label}
                <span
                  className={`px-2 py-0.5 rounded-full text-[10.5px] font-black ${
                    isActive
                      ? 'bg-slate-800 text-white'
                      : tab.badgeColor || 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="text-xs font-bold text-slate-600 pr-2">
          {unreadCount} unread alert{unreadCount !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Notification Cards List */}
      {isLoading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-xs">
          <LoadingSpinner size={32} />
          <p className="text-slate-600 font-bold text-sm mt-3">Loading notifications...</p>
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-white rounded-2xl text-center py-16 border border-slate-200 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-650 mx-auto mb-3">
            <Bell size={24} />
          </div>
          <h3 className="text-[17px] font-black text-slate-950 font-sans">No notifications found</h3>
          <p className="text-slate-500 font-bold text-xs mt-1.5 max-w-sm mx-auto leading-relaxed">
            {filter === 'UNREAD' ? 'You have read all your notifications!' : 'New applicant and system alerts will appear here in real-time.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {notifications.map((notif, idx) => {
            const cfg = TYPE_CONFIG[notif.type] || TYPE_CONFIG.SYSTEM;
            const Icon = cfg.icon;
            const isUnread = !notif.isRead;

            return (
              <motion.div
                key={notif._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
                onClick={() => { if (isUnread) markOneMutation.mutate(notif._id); }}
                className={`bg-white border shadow-sm rounded-2xl p-5 transition-all flex items-start gap-4 cursor-pointer hover:shadow-md hover:border-slate-300 ${
                  isUnread ? 'border-l-4 border-l-sky-500 border-slate-200 bg-sky-50/10' : 'border-slate-200'
                }`}
              >
                {/* Icon Container */}
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 border ${cfg.bg} ${cfg.border} ${cfg.color}`}
                >
                  <Icon size={20} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <div className="flex items-center gap-2">
                      <h4 className={`text-[15px] font-black font-sans ${isUnread ? 'text-slate-950' : 'text-slate-800'}`}>
                        {notif.title}
                      </h4>
                      {isUnread && (
                        <span className="w-2.5 h-2.5 rounded-full bg-sky-500 ring-4 ring-sky-100 flex-shrink-0" />
                      )}
                    </div>

                    <span className="text-[11.5px] font-extrabold text-slate-400 flex-shrink-0">
                      {formatDateSafe(notif.createdAt, 'MMM d, h:mm a')}
                    </span>
                  </div>

                  <p className="text-[14px] font-semibold text-slate-750 leading-relaxed mb-3">
                    {notif.message}
                  </p>

                  <div className="flex items-center justify-between">
                    <span className={`inline-block px-2.5 py-0.5 rounded-md text-[10.5px] font-extrabold uppercase border ${cfg.bg} ${cfg.border} ${cfg.color}`}>
                      {cfg.label}
                    </span>

                    {notif.link && (
                      <Link href={notif.link} onClick={e => e.stopPropagation()}>
                        <button className="px-3.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100/80 border border-sky-200 text-sky-850 text-xs font-black flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer">
                          View Details <ArrowRight size={13} />
                        </button>
                      </Link>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
