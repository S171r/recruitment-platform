'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { Candidate } from '@/types';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { KPIGrid } from '@/components/dashboard/KPIGrid';
import { DashboardCharts } from '@/components/dashboard/DashboardCharts';
import { DynamicTechCandidateTable } from '@/components/dashboard/DynamicTechCandidateTable';
import { BottomMetricsGrid } from '@/components/dashboard/BottomMetricsGrid';

export default function DashboardPage() {
  const { token } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('ALL');

  /* Main aggregate dashboard data */
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const res = await fetch('/api/dashboard', { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      return json?.data ?? null;
    },
    enabled: !!token,
    refetchInterval: 10000,
  });

  /* Candidate data filtered by technology tab */
  const { data: filteredData, isLoading: filterLoading } = useQuery({
    queryKey: ['candidates-tab', activeTab],
    queryFn: async () => {
      const params = new URLSearchParams({ page: '1', limit: '8' });
      if (activeTab !== 'ALL') params.set('technology', activeTab);
      const res = await fetch(`/api/candidates?${params}`, { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      return json?.data ?? null;
    },
    enabled: !!token,
    refetchInterval: 10000,
  });

  const kpis = data?.kpis;
  const techDist: { name: string; value: number }[] = data?.charts?.techDistribution || [];
  const techTabs = ['ALL', ...techDist.map(t => t.name)];
  const tabCounts: Record<string, number> = { ALL: kpis?.totalCandidates || 0 };
  techDist.forEach(t => { tabCounts[t.name] = t.value; });

  const displayCandidates: Candidate[] =
    activeTab === 'ALL'
      ? (data?.recentCandidates || [])
      : (filteredData?.candidates || []);

  return (
    <div className="max-w-[1440px] space-y-7">
      <DashboardHeader onRefresh={() => refetch()} />

      <KPIGrid kpis={kpis} isLoading={isLoading} />

      <DashboardCharts
        monthlyTrend={data?.charts?.monthlyTrend}
        techDist={techDist}
      />

      <DynamicTechCandidateTable
        techTabs={techTabs}
        tabCounts={tabCounts}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        candidates={displayCandidates}
        techDist={techDist}
        isLoading={isLoading}
        filterLoading={filterLoading}
      />

      <BottomMetricsGrid
        funnelData={data?.charts?.hiringFunnel}
        recentEmails={data?.recentEmails || []}
      />
    </div>
  );
}
