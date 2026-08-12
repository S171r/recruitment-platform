'use client';

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Users, UserCheck, Clock, Send, Award, XCircle, Calendar, Zap
} from 'lucide-react';
import Link from 'next/link';
import { DashboardKPIs } from '@/types';

function useCounter(end: number, ms = 800) {
  const [val, setVal] = useState(0);
  const ref = useRef<number>(0);
  useEffect(() => {
    if (!end) { setVal(0); return; }
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / ms, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(ease * end));
      if (t < 1) ref.current = requestAnimationFrame(tick);
    };
    ref.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(ref.current);
  }, [end, ms]);
  return val;
}

function KPICard({
  label, value, icon: Icon, kpiClass, accentColor, subtext, href, delay = 0,
}: {
  label: string; value: number; icon: React.ElementType;
  kpiClass: string; accentColor: string; subtext: string; href: string; delay?: number;
}) {
  const count = useCounter(value);
  return (
    <Link href={href} className="block cursor-pointer group">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay, duration: 0.35 }}
        className={`kpi-card ${kpiClass} transition-all duration-200 hover:shadow-md`}
      >
        <div className="flex items-start justify-between mb-3">
          <p className="text-[12px] font-extrabold uppercase tracking-wider text-stone-600 transition-colors group-hover:text-stone-900">
            {label}
          </p>
          <div
            className="w-8.5 h-8.5 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform duration-200 group-hover:scale-105"
            style={{ background: `${accentColor}18`, border: `1px solid ${accentColor}35` }}
          >
            <Icon size={16} style={{ color: accentColor }} />
          </div>
        </div>
        <p className="text-[32px] font-black text-stone-900 leading-none tracking-tight">
          {count.toLocaleString()}
        </p>
        <p className="text-[12px] font-semibold text-stone-500 mt-2.5 transition-colors group-hover:text-stone-700">{subtext}</p>
      </motion.div>
    </Link>
  );
}

interface KPIGridProps {
  kpis?: DashboardKPIs;
  isLoading: boolean;
}

export function KPIGrid({ kpis, isLoading }: KPIGridProps) {
  const [todayStr, setTodayStr] = useState('');

  useEffect(() => {
    // Generate ISO date string (YYYY-MM-DD) in local browser time zone
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    setTodayStr(`${year}-${month}-${day}`);
  }, []);

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="kpi-card kpi-slate space-y-3">
            <div className="skeleton h-3.5 w-28 rounded" />
            <div className="skeleton h-9 w-20 rounded" />
            <div className="skeleton h-3 w-32 rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <KPICard 
        label="Total Candidates" 
        value={kpis?.totalCandidates || 0} 
        icon={Users} 
        kpiClass="kpi-sapphire" 
        accentColor="#1E40AF" 
        subtext="All time pipeline" 
        href="/candidates"
        delay={0} 
      />
      <KPICard 
        label="Today Received" 
        value={kpis?.todayApplications || 0} 
        icon={Zap} 
        kpiClass="kpi-sapphire" 
        accentColor="#0EA5E9" 
        subtext="Parsed by n8n today" 
        href={`/candidates?dateFrom=${todayStr}`}
        delay={0.05} 
      />
      <KPICard 
        label="Shortlisted" 
        value={kpis?.shortlisted || 0} 
        icon={UserCheck} 
        kpiClass="kpi-emerald" 
        accentColor="#047857" 
        subtext="Qualified leads" 
        href="/candidates?status=SHORTLISTED"
        delay={0.1} 
      />
      <KPICard 
        label="Pending Review" 
        value={kpis?.pendingReviews || 0} 
        icon={Clock} 
        kpiClass="kpi-amber" 
        accentColor="#B45309" 
        subtext="Action required" 
        href="/candidates?status=UNDER_REVIEW"
        delay={0.15} 
      />
      <KPICard 
        label="Interviews" 
        value={kpis?.interviewScheduled || 0} 
        icon={Calendar} 
        kpiClass="kpi-violet" 
        accentColor="#6D28D9" 
        subtext="Scheduled rounds" 
        href="/interviews"
        delay={0.2} 
      />
      <KPICard 
        label="Offers Sent" 
        value={kpis?.offerSent || 0} 
        icon={Send} 
        kpiClass="kpi-orange" 
        accentColor="#C2410C" 
        subtext="Under negotiation" 
        href="/candidates?status=OFFER_SENT"
        delay={0.25} 
      />
      <KPICard 
        label="Hired" 
        value={kpis?.hired || 0} 
        icon={Award} 
        kpiClass="kpi-rose" 
        accentColor="#BE123C" 
        subtext="Successfully placed" 
        href="/candidates?status=HIRED"
        delay={0.3} 
      />
      <KPICard 
        label="Rejected" 
        value={kpis?.rejected || 0} 
        icon={XCircle} 
        kpiClass="kpi-slate" 
        accentColor="#475569" 
        subtext="Filtered out" 
        href="/candidates?status=REJECTED"
        delay={0.35} 
      />
    </div>
  );
}
