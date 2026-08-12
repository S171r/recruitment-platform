'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { motion } from 'framer-motion';
import { UserCheck, Search, Users, Mail, Calendar, UserPlus, Phone, ShieldCheck, Briefcase, Sparkles } from 'lucide-react';
import { Avatar } from '@/components/shared/Badges';
import { User } from '@/types';
import { format, isValid } from 'date-fns';

function formatDateSafe(dateVal: any, fmt: string = 'MMM d, yyyy'): string {
  if (!dateVal) return 'Recently';
  const d = new Date(dateVal);
  if (!isValid(d)) return 'Recently';
  return format(d, fmt);
}

const ROLE_BADGE_STYLE: Record<string, { bg: string; border: string; color: string; label: string }> = {
  ADMIN: { bg: 'bg-rose-50', border: 'border-rose-200', color: 'text-rose-800', label: 'Administrator' },
  HR_MANAGER: { bg: 'bg-purple-50', border: 'border-purple-200', color: 'text-purple-800', label: 'HR Manager' },
  RECRUITER: { bg: 'bg-sky-50 border-sky-100', border: 'border-sky-200', color: 'text-sky-850', label: 'Talent Recruiter' },
  HIRING_MANAGER: { bg: 'bg-emerald-50', border: 'border-emerald-200', color: 'text-emerald-800', label: 'Hiring Manager' },
  INTERVIEWER: { bg: 'bg-sky-50', border: 'border-sky-200', color: 'text-sky-800', label: 'Technical Interviewer' },
  VIEWER: { bg: 'bg-slate-100', border: 'border-slate-200', color: 'text-slate-700', label: 'Viewer' },
};

export default function RecruitersPage() {
  const { token } = useAuth();
  const [search, setSearch] = useState('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['recruiters'],
    queryFn: async () => {
      const res = await fetch('/api/recruiters', { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      return (json?.data ?? null) as User[];
    },
    enabled: !!token,
  });

  const users = (data || []).filter((u: User) =>
    !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase())
  );

  const activeCount = users.filter(u => u.isActive).length;
  const hrManagerCount = users.filter(u => ['ADMIN', 'HR_MANAGER'].includes(u.role)).length;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-black text-slate-900 tracking-tight font-sans">Recruiters & Hiring Team</h1>
          <p className="text-[13.5px] font-bold text-slate-500 mt-1">
            Manage recruiter profiles, roles, departments, and active recruitment activity
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-black text-slate-800 shadow-2xs">
            <Users size={15} className="text-sky-600" />
            <span>{users.length} Team Members</span>
          </div>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 flex-shrink-0">
            <Users size={22} />
          </div>
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Total Team Size</p>
            <p className="text-[24px] font-black text-slate-900 font-sans mt-0.5">{users.length}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 flex-shrink-0">
            <UserCheck size={22} />
          </div>
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Active Members</p>
            <p className="text-[24px] font-black text-slate-900 font-sans mt-0.5">{activeCount}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 flex-shrink-0">
            <ShieldCheck size={22} />
          </div>
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">HR & Admins</p>
            <p className="text-[24px] font-black text-slate-900 font-sans mt-0.5">{hrManagerCount}</p>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-white border border-slate-200 shadow-xs max-w-md">
        <Search size={16} className="text-slate-400 flex-shrink-0" />
        <input
          type="text"
          placeholder="Search team members by name or email..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="bg-transparent text-[13.5px] text-slate-900 outline-none w-full font-bold placeholder-slate-400"
        />
      </div>

      {/* Recruiter Profile Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4 animate-pulse">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-slate-100" />
                <div className="space-y-2 flex-1">
                  <div className="h-5 bg-slate-150 rounded w-32" />
                  <div className="h-3 bg-slate-100 rounded w-20" />
                </div>
              </div>
              <div className="h-12 bg-slate-50 rounded-xl" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {users.map((user, idx) => {
            const roleCfg = ROLE_BADGE_STYLE[user.role] || ROLE_BADGE_STYLE.RECRUITER;

            return (
              <motion.div
                key={user._id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 hover:shadow-md hover:border-slate-350 transition-all flex flex-col justify-between group"
              >
                <div>
                  {/* Avatar & Role Header */}
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className="w-13 h-13 rounded-2xl bg-gradient-to-br from-sky-500 to-sky-700 text-white flex items-center justify-center font-extrabold text-[17px] font-sans shadow-xs flex-shrink-0"
                      >
                        {user.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[16px] font-black text-slate-900 font-sans truncate group-hover:text-sky-600 transition-colors">
                          {user.name}
                        </h3>
                        <p className="text-xs font-bold text-slate-500 truncate mt-0.5">
                          {user.department || 'Recruitment Department'}
                        </p>
                      </div>
                    </div>

                    {/* Active Indicator Dot */}
                    <span
                      className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                        user.isActive ? 'bg-emerald-500 ring-4 ring-emerald-100' : 'bg-slate-300'
                      }`}
                      title={user.isActive ? 'Active Team Member' : 'Inactive'}
                    />
                  </div>

                  {/* Role Badge */}
                  <div className="mb-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-extrabold border ${roleCfg.bg} ${roleCfg.border} ${roleCfg.color}`}
                    >
                      <Briefcase size={13} />
                      {roleCfg.label}
                    </span>
                  </div>

                  {/* Details List */}
                  <div className="space-y-2 py-3 border-t border-slate-100 text-xs font-bold text-slate-600">
                    <div className="flex items-center gap-2.5 truncate">
                      <Mail size={14} className="text-slate-400 flex-shrink-0" />
                      <span className="truncate text-slate-800">{user.email}</span>
                    </div>

                    {user.phone && (
                      <div className="flex items-center gap-2.5">
                        <Phone size={14} className="text-slate-400 flex-shrink-0" />
                        <span className="text-slate-800">{user.phone}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2.5">
                      <Calendar size={14} className="text-slate-400 flex-shrink-0" />
                      <span className="text-slate-700">Last active {formatDateSafe(user.lastLogin || user.createdAt, 'MMM d, yyyy')}</span>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11.5px] font-extrabold text-slate-500">
                    Status: <span className={user.isActive ? 'text-emerald-700' : 'text-slate-500'}>{user.isActive ? 'Active' : 'Inactive'}</span>
                  </span>
                  <span className="text-[11.5px] font-mono text-slate-400">ID: {user._id.slice(-6)}</span>
                </div>
              </motion.div>
            );
          })}

          {users.length === 0 && (
            <div className="col-span-full text-center py-16 bg-white border border-slate-200 rounded-2xl shadow-sm">
              <Users size={40} className="text-slate-400 mx-auto mb-3" />
              <p className="text-slate-800 font-extrabold text-[15px]">No team members found</p>
              <p className="text-slate-500 font-semibold text-xs mt-1">Try adjusting your search query.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
