'use client';

import { motion } from 'framer-motion';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: number | string;
  icon: LucideIcon;
  color: 'indigo' | 'emerald' | 'amber' | 'rose' | 'violet' | 'sky';
  trend?: number;
  subtitle?: string;
  delay?: number;
}

const colorMap = {
  indigo: { card: 'gradient-card-indigo', icon: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' },
  emerald: { card: 'gradient-card-emerald', icon: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
  amber: { card: 'gradient-card-amber', icon: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
  rose: { card: 'gradient-card-rose', icon: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/20' },
  violet: { card: 'gradient-card-violet', icon: 'text-violet-400', bg: 'bg-violet-500/10', border: 'border-violet-500/20' },
  sky: { card: 'gradient-card-sky', icon: 'text-sky-400', bg: 'bg-sky-500/10', border: 'border-sky-500/20' },
};

export default function KPICard({ title, value, icon: Icon, color, trend, subtitle, delay = 0 }: KPICardProps) {
  const colors = colorMap[color];
  const isPositive = trend !== undefined && trend >= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      whileHover={{ y: -2, transition: { duration: 0.15 } }}
      className={`${colors.card} rounded-2xl p-5 cursor-default`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl ${colors.bg} border ${colors.border} flex items-center justify-center`}>
          <Icon size={20} className={colors.icon} />
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-semibold ${isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
            {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>

      <div>
        <motion.p
          className="text-2xl font-bold text-white mb-1 tabular-nums"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: delay + 0.1 }}
        >
          {typeof value === 'number' ? value.toLocaleString() : value}
        </motion.p>
        <p className="text-xs font-medium text-zinc-400">{title}</p>
        {subtitle && <p className="text-xs text-zinc-600 mt-0.5">{subtitle}</p>}
      </div>
    </motion.div>
  );
}
