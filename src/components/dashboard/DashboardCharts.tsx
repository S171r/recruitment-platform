'use client';

import { motion } from 'framer-motion';
import { TrendingUp, BarChart3, Crown } from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const PIE_COLORS = ['#0EA5E9', '#1E40AF', '#047857', '#B45309', '#6D28D9', '#C2410C', '#BE123C'];

const CTip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded-xl px-3.5 py-2.5 text-[12.5px] shadow-xl"
      style={{ background: '#FFFFFF', border: '1px solid #D5CBBA', color: '#1C1917' }}
    >
      <p className="font-bold text-stone-900 mb-1.5">{label}</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} className="font-semibold" style={{ color: p.color }}>
          {p.name}: <strong className="text-stone-900 ml-1">{p.value}</strong>
        </p>
      ))}
    </div>
  );
};

interface DashboardChartsProps {
  monthlyTrend?: any[];
  techDist?: { name: string; value: number }[];
}

export function DashboardCharts({ monthlyTrend = [], techDist = [] }: DashboardChartsProps) {
  const monthly = monthlyTrend.map((m: any) => ({
    label: MONTH_NAMES[parseInt(m.month.split('-')[1]) - 1],
    total: m.total,
    shortlisted: m.shortlisted,
  }));

  const pieData = techDist.slice(0, 7);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Application Velocity Chart */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="card xl:col-span-2"
        style={{ padding: '28px 32px' }}
      >
        <div className="flex items-center justify-between mb-6 pb-3 border-b border-sky-100">
          <div>
            <h3 className="text-[17px] font-bold text-slate-900">Application Velocity</h3>
            <p className="text-[13px] font-semibold text-slate-500 mt-1">Monthly pipeline performance & shortlists</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-sky-100/70 border border-sky-300 flex items-center justify-center">
            <TrendingUp size={18} className="text-sky-800" />
          </div>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={monthly} margin={{ top: 5, right: 10, bottom: 0, left: -20 }}>
            <defs>
              <linearGradient id="g-total" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   stopColor="#0EA5E9" stopOpacity={0.4} />
                <stop offset="100%" stopColor="#0EA5E9" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="g-short" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   stopColor="#047857" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#047857" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#475569' }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#475569' }} />
            <Tooltip content={<CTip />} />
            <Area type="monotone" dataKey="total"      name="Total Candidates" stroke="#0EA5E9" strokeWidth={2.5} fill="url(#g-total)" />
            <Area type="monotone" dataKey="shortlisted" name="Shortlisted"       stroke="#047857" strokeWidth={2.5} fill="url(#g-short)" />
          </AreaChart>
        </ResponsiveContainer>
      </motion.div>

      {/* Technology Mix Donut */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="card flex flex-col justify-between"
        style={{ padding: '28px 32px' }}
      >
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-sky-100">
          <div>
            <h3 className="text-[17px] font-bold text-slate-900">Technology Stack</h3>
            <p className="text-[13px] font-semibold text-slate-500 mt-1">Parsed from candidate resumes</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-sky-100/70 border border-sky-300 flex items-center justify-center">
            <BarChart3 size={18} className="text-sky-800" />
          </div>
        </div>

        {pieData.length > 0 ? (
          <>
            <ResponsiveContainer width="100%" height={150}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={42} outerRadius={66}
                  paddingAngle={3} dataKey="value" startAngle={90} endAngle={-270}>
                  {pieData.map((_: any, i: number) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CTip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2.5 mt-3 pt-3 border-t border-sky-100">
              {pieData.slice(0, 5).map((t: any, i: number) => (
                <div key={t.name} className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                  <span className="text-[13.5px] font-bold text-slate-800 flex-1 truncate">{t.name}</span>
                  <span className="text-[12.5px] font-mono font-black text-slate-900 px-2 py-0.5 rounded bg-sky-50 border border-sky-200">{t.value}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div
            className="my-2 rounded-2xl bg-sky-50/60 border-2 border-dashed border-sky-200 flex flex-col items-center justify-center text-center space-y-2"
            style={{ padding: '36px 24px' }}
          >
            <div className="w-12 h-12 rounded-2xl bg-sky-100/80 border border-sky-300 flex items-center justify-center shadow-sm">
              <Crown size={22} className="text-sky-800" />
            </div>
            <h3 className="text-[15px] font-bold text-slate-900">No candidate technology data yet</h3>
            <p className="text-[12.5px] font-semibold text-slate-500 max-w-xs leading-relaxed">
              Parsed technology stacks will display here automatically.
            </p>
          </div>
        )}
      </motion.div>
    </div>
  );
}
