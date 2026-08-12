'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { motion } from 'framer-motion';
import { Calendar, Clock, Video, Phone, Users, MapPin, Plus, Filter, ChevronLeft, ChevronRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isBefore, isValid } from 'date-fns';
import { Interview } from '@/types';
import { LoadingSpinner, Avatar } from '@/components/shared/Badges';

function formatDateSafe(dateVal: any, fmt: string = 'MMM d, yyyy'): string {
  if (!dateVal) return 'Recently';
  const d = new Date(dateVal);
  if (!isValid(d)) return 'Recently';
  return format(d, fmt);
}

const TYPE_CONFIG: Record<string, { label: string; color: string; bg: string; border: string; icon: typeof Video }> = {
  PHONE_SCREEN: { label: 'Phone Screen', color: 'text-sky-850', bg: 'bg-sky-50', border: 'border-sky-200', icon: Phone },
  VIDEO: { label: 'Video Call', color: 'text-sky-850', bg: 'bg-sky-50 border-sky-100', border: 'border-sky-200', icon: Video },
  TECHNICAL: { label: 'Technical Round', color: 'text-purple-850', bg: 'bg-purple-50', border: 'border-purple-200', icon: Users },
  SYSTEM_DESIGN: { label: 'System Design', color: 'text-rose-855', bg: 'bg-rose-50', border: 'border-rose-200', icon: Users },
  HR: { label: 'HR Round', color: 'text-emerald-850', bg: 'bg-emerald-50', border: 'border-emerald-200', icon: Users },
  FINAL: { label: 'Final Round', color: 'text-sky-900', bg: 'bg-sky-100', border: 'border-sky-300', icon: Users },
  IN_PERSON: { label: 'In Person', color: 'text-teal-850', bg: 'bg-teal-50', border: 'border-teal-200', icon: MapPin },
};

export default function InterviewsPage() {
  const { token } = useAuth();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [view, setView] = useState<'list' | 'calendar'>('list');

  const { data: allInterviews, isLoading } = useQuery({
    queryKey: ['interviews'],
    queryFn: async () => {
      const res = await fetch('/api/interviews', { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      return (json?.data ?? null) as Interview[];
    },
    enabled: !!token,
    refetchInterval: 10000,
  });

  const { data: upcoming } = useQuery({
    queryKey: ['interviews-upcoming'],
    queryFn: async () => {
      const res = await fetch('/api/interviews?upcoming=true', { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      return (json?.data ?? null) as Interview[];
    },
    enabled: !!token,
    refetchInterval: 10000,
  });

  const interviews = allInterviews || [];
  const upcomingList = upcoming || [];

  const monthDays = eachDayOfInterval({ start: startOfMonth(currentMonth), end: endOfMonth(currentMonth) });

  const getInterviewsForDay = (day: Date) =>
    interviews.filter(i => isSameDay(new Date(i.scheduledAt), day));

  const pastInterviews = interviews.filter(i => isBefore(new Date(i.scheduledAt), new Date()));

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-black text-slate-900 tracking-tight font-sans">Interviews & Schedules</h1>
          <p className="text-[13.5px] font-bold text-slate-500 mt-1">
            Track upcoming video calls, technical rounds & interview calendar
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* View Toggle */}
          <div className="flex p-1 rounded-xl bg-slate-100 border border-slate-200 shadow-2xs">
            {(['list', 'calendar'] as const).map(v => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`px-4 py-1.5 rounded-lg text-xs font-black capitalize transition-all cursor-pointer ${
                  view === v
                    ? 'bg-white text-slate-900 shadow-2xs border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {v} View
              </button>
            ))}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-xs">
          <LoadingSpinner size={32} />
          <p className="text-slate-600 font-bold text-sm mt-3">Loading interviews schedule...</p>
        </div>
      ) : (
        <>
          {view === 'list' ? (
            <div className="space-y-6">
              {/* Upcoming Interviews Section */}
              <div className="bg-white border border-slate-200 shadow-xs rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Calendar size={18} className="text-sky-600" />
                    <h2 className="text-[18px] font-black text-slate-900 font-sans">Upcoming Interviews</h2>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-900 text-xs font-extrabold">
                    {upcomingList.length} Scheduled
                  </span>
                </div>

                <div className="space-y-3.5">
                  {upcomingList.map((interview, idx) => {
                    const candidate = interview.candidateId as unknown as { name: string; primaryTechnology: string; avatarColor?: string };
                    const typeCfg = TYPE_CONFIG[interview.type] || TYPE_CONFIG.VIDEO;
                    const TypeIcon = typeCfg.icon;

                    return (
                      <motion.div
                        key={interview._id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.04 }}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-all hover:border-slate-300"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          {/* Avatar */}
                          <div
                            className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-sky-700 text-white flex items-center justify-center font-extrabold text-[15px] font-sans shadow-xs flex-shrink-0"
                          >
                            {(typeof candidate === 'object' ? candidate.name : 'Candidate')
                              .split(' ')
                              .map(w => w[0])
                              .slice(0, 2)
                              .join('')
                              .toUpperCase()}
                          </div>

                          {/* Info */}
                          <div className="min-w-0">
                            <h3 className="text-[15px] font-black text-slate-900 font-sans truncate">
                              {typeof candidate === 'object' ? candidate.name : 'Candidate'}
                            </h3>
                            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-extrabold bg-sky-50 border border-sky-200 text-sky-850">
                                {typeof candidate === 'object' ? candidate.primaryTechnology : 'Developer'}
                              </span>
                              <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-extrabold border ${typeCfg.bg} ${typeCfg.border} ${typeCfg.color} flex items-center gap-1`}>
                                <TypeIcon size={12} />
                                {typeCfg.label} · Round {interview.round || 1}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Date Time & Join */}
                        <div className="flex items-center gap-4 self-end sm:self-center">
                          <div className="text-right">
                            <p className="text-sm font-black text-slate-900">
                              {formatDateSafe(interview.scheduledAt, 'MMM d, yyyy')}
                            </p>
                            <p className="text-xs font-extrabold text-slate-400">
                              {formatDateSafe(interview.scheduledAt, 'h:mm a')} ({interview.durationMinutes || 45} mins)
                            </p>
                          </div>

                          {interview.meetingLink ? (
                            <a href={interview.meetingLink} target="_blank" rel="noreferrer">
                              <button className="px-4 py-2 text-xs rounded-xl font-extrabold text-white bg-sky-600 hover:bg-sky-700 transition-all active:scale-95 shadow-sm cursor-pointer flex items-center gap-1.5">
                                <Video size={14} /> Join Call
                              </button>
                            </a>
                          ) : (
                            <span className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-600 font-bold text-xs">
                              Link Pending
                            </span>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}

                  {upcomingList.length === 0 && (
                    <div className="text-center py-12">
                      <Calendar size={36} className="text-slate-400 mx-auto mb-3" />
                      <p className="text-slate-800 font-extrabold text-sm">No upcoming interviews scheduled</p>
                      <p className="text-slate-500 font-semibold text-xs mt-1.5">Interviews scheduled for candidates will appear here.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Past / Completed Interviews */}
              {pastInterviews.length > 0 && (
                <div className="bg-white border border-slate-200 shadow-xs rounded-2xl p-6 space-y-4">
                  <h3 className="text-[17px] font-black text-slate-900 font-sans border-b border-slate-100 pb-3">
                    Past Interviews Archive
                  </h3>
                  <div className="space-y-2.5">
                    {pastInterviews.slice(0, 8).map(interview => {
                      const candidate = interview.candidateId as unknown as { name: string; avatarColor?: string };
                      const typeCfg = TYPE_CONFIG[interview.type] || TYPE_CONFIG.VIDEO;

                      return (
                        <div
                          key={interview._id}
                          className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50/30"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 flex items-center justify-center font-bold text-xs">
                              {(typeof candidate === 'object' ? candidate.name : 'C').slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <p className="text-xs font-extrabold text-slate-900">
                                {typeof candidate === 'object' ? candidate.name : 'Candidate'}
                              </p>
                              <p className="text-[11px] font-bold text-slate-500">
                                {typeCfg.label} · {formatDateSafe(interview.scheduledAt, 'MMM d, yyyy')}
                              </p>
                            </div>
                          </div>

                          <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-extrabold text-[11px]">
                            {interview.status || 'COMPLETED'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Calendar View */
            <div className="bg-white border border-slate-200 shadow-xs rounded-2xl p-6">
              <div className="flex items-center justify-between mb-6 border-b border-slate-100 pb-4">
                <button
                  onClick={() => setCurrentMonth(m => new Date(m.getFullYear(), m.getMonth() - 1))}
                  className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold transition-all cursor-pointer"
                >
                  <ChevronLeft size={18} />
                </button>
                <h2 className="text-[18px] font-black text-slate-900 font-sans">
                  {format(currentMonth, 'MMMM yyyy')}
                </h2>
                <button
                  onClick={() => setCurrentMonth(m => new Date(m.getFullYear(), m.getMonth() + 1))}
                  className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold transition-all cursor-pointer"
                >
                  <ChevronRight size={18} />
                </button>
              </div>

              {/* Day Labels */}
              <div className="grid grid-cols-7 gap-2 mb-2 text-center text-xs font-black uppercase text-slate-500 tracking-wider">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                  <div key={d} className="py-1">{d}</div>
                ))}
              </div>

              {/* Days Grid */}
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: monthDays[0].getDay() }).map((_, i) => (
                  <div key={`empty-${i}`} className="min-h-24 bg-slate-50/30 rounded-xl border border-dashed border-slate-100" />
                ))}

                {monthDays.map(day => {
                  const dayInterviews = getInterviewsForDay(day);
                  const isTodayDay = isToday(day);

                  return (
                    <div
                      key={day.toISOString()}
                      className={`min-h-24 p-2 rounded-xl border transition-all flex flex-col justify-between ${
                        isTodayDay
                          ? 'border-2 border-sky-500 bg-sky-50/30 shadow-xs'
                          : 'border-slate-200 bg-white hover:bg-slate-50/80'
                      }`}
                    >
                      <span
                        className={`text-xs font-extrabold ${
                          isTodayDay
                            ? 'w-6 h-6 rounded-full bg-sky-600 text-white flex items-center justify-center'
                            : 'text-slate-750'
                        }`}
                      >
                        {format(day, 'd')}
                      </span>

                      <div className="space-y-1 mt-1">
                        {dayInterviews.slice(0, 2).map(i => (
                          <div
                            key={i._id}
                            className="text-[10.5px] px-2 py-1 rounded-md bg-sky-100 border border-sky-300 text-sky-950 font-extrabold truncate"
                            title={formatDateSafe(i.scheduledAt, 'h:mm a')}
                          >
                            {formatDateSafe(i.scheduledAt, 'h:mm a')}
                          </div>
                        ))}
                        {dayInterviews.length > 2 && (
                          <p className="text-[10px] font-black text-slate-500 text-center">
                            +{dayInterviews.length - 2} more
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
