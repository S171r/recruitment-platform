'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { motion } from 'framer-motion';
import { BarChart3, Download, TrendingUp, Users, UserCheck } from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend
} from 'recharts';

const COLORS = ['#4f46e5', '#8b5cf6', '#ec4899', '#10b981', '#f59e0b', '#06b6d4'];
const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function ReportsPage() {
  const { token } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const res = await fetch('/api/dashboard', { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      return json?.data ?? null;
    },
    enabled: !!token,
  });

  const monthlyData = (data?.charts?.monthlyTrend || []).map((m: { month: string; total: number; shortlisted: number; hired: number }) => ({
    ...m,
    label: MONTH_NAMES[parseInt(m.month.split('-')[1]) - 1],
  }));

  const exportReport = (type: 'csv' | 'json') => {
    const content = type === 'csv'
      ? ['Month,Total,Shortlisted,Hired', ...monthlyData.map((m: { label: string; total: number; shortlisted: number; hired: number }) => `${m.label},${m.total},${m.shortlisted},${m.hired}`)].join('\n')
      : JSON.stringify(data?.charts, null, 2);
    const blob = new Blob([content], { type: type === 'csv' ? 'text/csv' : 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `recruitment-report.${type}`; a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[26px] font-black text-stone-900 tracking-tight font-serif">Reports</h1>
          <p className="text-[13.5px] font-bold text-stone-500 mt-1">Recruitment analytics and insights</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => exportReport('csv')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all shadow-sm"
            style={{
              background: '#FFFFFF',
              border: '1px solid var(--border-strong)',
              color: 'var(--text-primary)',
              cursor: 'pointer'
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--gold-primary)';
              (e.currentTarget as HTMLButtonElement).style.background = 'var(--gold-light)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border-strong)';
              (e.currentTarget as HTMLButtonElement).style.background = '#FFFFFF';
            }}
          >
            <Download size={14} className="text-indigo-600" /> Export CSV
          </button>
          <button
            onClick={() => exportReport('json')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all shadow-sm"
            style={{
              background: '#FFFFFF',
              border: '1px solid var(--border-strong)',
              color: 'var(--text-primary)',
              cursor: 'pointer'
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--gold-primary)';
              (e.currentTarget as HTMLButtonElement).style.background = 'var(--gold-light)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border-strong)';
              (e.currentTarget as HTMLButtonElement).style.background = '#FFFFFF';
            }}
          >
            <Download size={14} className="text-violet-600" /> Export JSON
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-64 rounded-2xl" />)}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Monthly Trend */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="bg-white border border-stone-200 shadow-sm rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-6">
              <TrendingUp size={18} className="text-indigo-600" />
              <h3 className="text-[15px] font-bold text-stone-900 leading-snug">Monthly Hiring Trend</h3>
            </div>
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="label" tick={{ fill: '#4b5563', fontSize: 11, fontWeight: '600' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#4b5563', fontSize: 11, fontWeight: '600' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', color: '#1f2937' }} />
                <Legend wrapperStyle={{ fontSize: 12, color: '#374151', fontWeight: '500' }} />
                <Area type="monotone" dataKey="total" stroke="#4f46e5" fill="url(#g1)" strokeWidth={2.5} name="Total Applications" />
                <Area type="monotone" dataKey="shortlisted" stroke="#10b981" fill="url(#g2)" strokeWidth={2.5} name="Shortlisted" />
                <Area type="monotone" dataKey="hired" stroke="#f59e0b" fill="none" strokeWidth={2.5} strokeDasharray="4 2" name="Hired" />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Technology Report */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white border border-stone-200 shadow-sm rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-6">
                <BarChart3 size={18} className="text-violet-600" />
                <h3 className="text-[15px] font-bold text-stone-900 leading-snug">Applications by Technology</h3>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={data?.charts?.techDistribution?.slice(0, 8) || []} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                  <XAxis type="number" tick={{ fill: '#4b5563', fontSize: 11, fontWeight: '600' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" tick={{ fill: '#4b5563', fontSize: 10, fontWeight: '600' }} axisLine={false} tickLine={false} width={80} />
                  <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', color: '#1f2937' }} />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]} name="Candidates">
                    {(data?.charts?.techDistribution || []).map((_: unknown, idx: number) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </motion.div>

            {/* Status Distribution */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="bg-white border border-stone-200 shadow-sm rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-6">
                <Users size={18} className="text-emerald-600" />
                <h3 className="text-[15px] font-bold text-stone-900 leading-snug">Candidate Status Distribution</h3>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={data?.charts?.statusDistribution || []} cx="50%" cy="50%" outerRadius={80} paddingAngle={3} dataKey="value" nameKey="name">
                    {(data?.charts?.statusDistribution || []).map((_: unknown, idx: number) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', color: '#1f2937' }} />
                  <Legend wrapperStyle={{ fontSize: 11, color: '#374151', fontWeight: '500' }} />
                </PieChart>
              </ResponsiveContainer>
            </motion.div>
          </div>

          {/* Hiring Funnel Table */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white border border-stone-200 shadow-sm rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-6">
              <UserCheck size={18} className="text-amber-600" />
              <h3 className="text-[15px] font-bold text-stone-900 leading-snug">Hiring Funnel</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-strong)' }}>
                    {['Stage', 'Count', 'Conversion Rate'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-bold text-stone-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(data?.charts?.hiringFunnel || []).map((stage: { stage: string; count: number }, idx: number, arr: { count: number }[]) => (
                    <tr key={stage.stage} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td className="px-4 py-3 text-stone-800 font-bold">{stage.stage}</td>
                      <td className="px-4 py-3 text-stone-600 font-semibold tabular-nums">{stage.count.toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-2 rounded-full bg-stone-100 max-w-24 overflow-hidden">
                            <div className="h-full rounded-full bg-indigo-600" style={{ width: `${arr[0].count ? (stage.count / arr[0].count) * 100 : 0}%` }} />
                          </div>
                          <span className="text-xs text-stone-500 font-bold tabular-nums">
                            {arr[0].count ? Math.round((stage.count / arr[0].count) * 100) : 0}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
