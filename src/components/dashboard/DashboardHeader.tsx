'use client';

import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { RefreshCw } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';

interface DashboardHeaderProps {
  onRefresh: () => void;
}

export function DashboardHeader({ onRefresh }: DashboardHeaderProps) {
  const { token } = useAuth();
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  // Fetch dynamic n8n status
  const { data: n8nData } = useQuery({
    queryKey: ['n8n-status'],
    queryFn: async () => {
      try {
        const res = await fetch('/api/n8n/status', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) throw new Error();
        const json = await res.json();
        return json.data;
      } catch (e) {
        return { status: 'OFFLINE' };
      }
    },
    enabled: !!token,
    refetchInterval: 15000, // verify status every 15 seconds
  });

  const n8nStatus = n8nData?.status || 'OFFLINE';

  const getStatusBadge = () => {
    switch (n8nStatus) {
      case 'ACTIVE':
        return (
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[12px] font-bold shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            n8n Automation Active
          </div>
        );
      case 'INACTIVE':
        return (
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[12px] font-bold shadow-sm">
            <span className="w-2 h-2 rounded-full bg-amber-600" />
            n8n Workflow Inactive
          </div>
        );
      case 'CONNECTED':
        return (
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-[12px] font-bold shadow-sm">
            <span className="w-2 h-2 rounded-full bg-sky-600 animate-pulse" />
            n8n Connected
          </div>
        );
      case 'OFFLINE':
      default:
        return (
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-stone-100 border border-stone-200 text-stone-600 text-[12px] font-bold shadow-sm">
            <span className="w-2 h-2 rounded-full bg-stone-400" />
            n8n Offline
          </div>
        );
    }
  };

  return (
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-[26px] font-black text-stone-900 tracking-tight font-serif flex items-center gap-3">
          Dashboard Overview
          <span className="text-[12px] font-bold px-3 py-1 rounded-full bg-sky-100/80 border border-sky-300 text-sky-900">
            Sky Edition Live
          </span>
        </h1>
        <p className="text-[13.5px] font-bold text-stone-500 mt-1">
          {mounted ? format(new Date(), "EEEE, MMMM d, yyyy") : 'Real-time overview'} · Automated Recruitment Intelligence
        </p>
      </div>

      <div className="flex items-center gap-3">
        {getStatusBadge()}
        <button
          onClick={onRefresh}
          className="btn btn-ghost hover:bg-sky-100/60 text-stone-700 font-bold"
          title="Refresh Data"
        >
          <RefreshCw size={15} />
        </button>
      </div>
    </div>
  );
}
