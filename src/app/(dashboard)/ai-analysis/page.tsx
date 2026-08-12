'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, TrendingUp, Star, BarChart3, RefreshCw, Sparkles, CheckCircle2, AlertTriangle, XCircle, ChevronRight, X, User, Briefcase, Award, Zap } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { LoadingSpinner, Avatar } from '@/components/shared/Badges';

const BAR_COLORS = ['#4f46e5', '#7c3aed', '#db2777', '#e11d48', '#d97706', '#ca8a04', '#16a34a', '#059669', '#0891b2', '#2563eb'];

export default function AIAnalysisPage() {
  const { token } = useAuth();
  const [selectedCandidate, setSelectedCandidate] = useState<any>(null);

  const { data: dashData, isLoading: isDashLoading, refetch: refetchDash } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const res = await fetch('/api/dashboard', { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      return json?.data ?? null;
    },
    enabled: !!token,
    refetchInterval: 10000,
  });

  const { data: candidatesData, isLoading: isCandLoading, refetch: refetchCandidates } = useQuery({
    queryKey: ['candidates-ai'],
    queryFn: async () => {
      const res = await fetch('/api/candidates?limit=100&sortBy=jdMatchScore&sortOrder=desc', { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      return json?.data ?? null;
    },
    enabled: !!token,
    refetchInterval: 10000,
  });

  const handleRefresh = () => {
    refetchDash();
    refetchCandidates();
  };

  const techDist = dashData?.charts?.techDistribution || [];
  const candidatesList = candidatesData?.candidates || [];
  const topCandidates = candidatesList
    .filter((c: any) => c.isActive !== false && !c.isDuplicate)
    .sort((a: any, b: any) => (b.jdMatchScore || 0) - (a.jdMatchScore || 0));

  const totalAnalyzed = topCandidates.length;
  const shortlistedCount = topCandidates.filter((c: any) => c.recommendation === 'SHORTLIST').length;
  const reviewLaterCount = topCandidates.filter((c: any) => c.recommendation === 'REVIEW_LATER').length;
  const rejectCount = topCandidates.filter((c: any) => c.recommendation === 'REJECT').length;
  const pendingCount = totalAnalyzed - shortlistedCount - reviewLaterCount - rejectCount;

  const scoredCandidates = topCandidates.filter((c: any) => c.recommendation && c.recommendation !== 'PENDING' && (c.jdMatchScore || 0) > 0);
  const avgMatchScore = scoredCandidates.length > 0
    ? Math.round(scoredCandidates.reduce((acc: number, c: any) => acc + (c.jdMatchScore || 0), 0) / scoredCandidates.length)
    : 0;

  const shortlistRate = totalAnalyzed > 0 ? Math.round((shortlistedCount / totalAnalyzed) * 100) : 0;
  const topTech = techDist[0]?.name || 'Java';

  const recommendationData = [
    { name: 'Shortlist', value: shortlistedCount, color: '#10b981', textColor: 'text-emerald-700', bg: 'bg-emerald-100', border: 'border-emerald-300' },
    { name: 'Review Later', value: reviewLaterCount, color: '#0ea5e9', textColor: 'text-sky-700', bg: 'bg-sky-100', border: 'border-sky-300' },
    { name: 'Reject', value: rejectCount, color: '#ef4444', textColor: 'text-rose-700', bg: 'bg-rose-100', border: 'border-rose-300' },
    { name: 'Pending', value: pendingCount > 0 ? pendingCount : 0, color: '#6b7280', textColor: 'text-slate-700', bg: 'bg-slate-100', border: 'border-slate-300' },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-black text-slate-900 tracking-tight">
            AI Candidate Analysis & Matching
          </h1>
          <p className="text-[13.5px] font-bold text-slate-500 mt-1">
            Real-time JD keyword validation, experience scoring & recommendations
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-50 border border-indigo-200 shadow-sm">
            <Brain size={16} className="text-indigo-600 flex-shrink-0" />
            <span className="text-xs font-black text-indigo-900 uppercase tracking-wider">
              AI Match Engine v2.0
            </span>
          </div>
          <button
            onClick={handleRefresh}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-sky-200 hover:bg-sky-50 shadow-sm text-slate-800 font-extrabold text-xs transition-all active:scale-95"
          >
            <RefreshCw size={14} className="text-slate-600" />
            Refresh Scores
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-stone-200 shadow-sm rounded-2xl p-5 hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-black uppercase tracking-wider text-stone-500">Evaluated Candidates</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <User size={16} />
            </div>
          </div>
          <p className="text-3xl font-black text-stone-900 tracking-tight">{totalAnalyzed}</p>
          <p className="text-xs font-bold text-stone-600 mt-1">Active profiles scored in DB</p>
        </div>

        <div className="bg-white border border-stone-200 shadow-sm rounded-2xl p-5 hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-black uppercase tracking-wider text-stone-500">Shortlist Rate</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
              <CheckCircle2 size={16} />
            </div>
          </div>
          <p className="text-3xl font-black text-emerald-700 tracking-tight">{shortlistRate}%</p>
          <p className="text-xs font-bold text-stone-600 mt-1">{shortlistedCount} candidates met hiring criteria</p>
        </div>

        <div className="bg-white border border-stone-200 shadow-sm rounded-2xl p-5 hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-black uppercase tracking-wider text-stone-500">Avg JD Match Score</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
              <Zap size={16} />
            </div>
          </div>
          <p className="text-3xl font-black text-amber-700 tracking-tight">{avgMatchScore}%</p>
          <p className="text-xs font-bold text-stone-600 mt-1">Across all Job Descriptions</p>
        </div>

        <div className="bg-white border border-stone-200 shadow-sm rounded-2xl p-5 hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-black uppercase tracking-wider text-stone-500">Top Technology</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600">
              <Briefcase size={16} />
            </div>
          </div>
          <p className="text-2xl font-black text-stone-900 tracking-tight truncate">{topTech}</p>
          <p className="text-xs font-bold text-stone-600 mt-1">Highest candidate volume</p>
        </div>
      </div>

      {isDashLoading || isCandLoading ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center shadow-sm">
          <LoadingSpinner size={32} />
          <p className="text-stone-600 font-bold text-sm mt-3">Evaluating candidate match scores...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* AI Recommendation Breakdown */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white border border-stone-200 shadow-sm rounded-2xl p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-[17px] font-extrabold text-stone-900 font-serif">
                    AI Recommendation Breakdown
                  </h3>
                  <p className="text-xs font-bold text-stone-500 mt-0.5">Distribution of candidate hiring recommendations</p>
                </div>
                <Sparkles size={18} className="text-indigo-600" />
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-8">
                <ResponsiveContainer width={180} height={180}>
                  <PieChart>
                    <Pie
                      data={recommendationData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {recommendationData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} stroke="#ffffff" strokeWidth={2} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: '#ffffff',
                        border: '1px solid #e5e7eb',
                        borderRadius: 12,
                        fontSize: 13,
                        fontWeight: 'bold',
                        color: '#111827',
                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="flex-1 w-full space-y-3">
                  {recommendationData.map(r => {
                    const totalVal = totalAnalyzed || 1;
                    const pct = Math.round((r.value / totalVal) * 100);
                    return (
                      <div key={r.name} className="space-y-1">
                        <div className="flex justify-between items-center text-xs">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ background: r.color }} />
                            <span className="font-extrabold text-stone-800">{r.name}</span>
                          </div>
                          <span className="font-black text-stone-900">
                            {r.value} <span className="text-stone-600 font-bold">({pct}%)</span>
                          </span>
                        </div>
                        {/* High Contrast Custom Progress Bar */}
                        <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden border border-stone-200/60">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${pct}%`, background: r.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>

            {/* Technology Distribution Chart */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white border border-stone-200 shadow-sm rounded-2xl p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-[17px] font-extrabold text-stone-900 font-serif">
                    Technology Distribution
                  </h3>
                  <p className="text-xs font-bold text-stone-500 mt-0.5">Candidate counts by technology category</p>
                </div>
                <BarChart3 size={18} className="text-indigo-600" />
              </div>

              <ResponsiveContainer width="100%" height={210}>
                <BarChart data={techDist.slice(0, 8)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#374151', fontSize: 11, fontWeight: 700 }}
                    axisLine={{ stroke: '#e5e7eb' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#374151', fontSize: 11, fontWeight: 700 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#ffffff',
                      border: '1px solid #e5e7eb',
                      borderRadius: 12,
                      fontSize: 13,
                      fontWeight: 'bold',
                      color: '#111827',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    }}
                  />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]} name="Candidates">
                    {techDist.map((_: any, idx: number) => (
                      <Cell key={idx} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </motion.div>
          </div>

          {/* Top Candidates by AI Score Table / Cards */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white border border-stone-200 shadow-sm rounded-2xl p-6"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-600">
                  <Star size={16} fill="#f59e0b" />
                </div>
                <div>
                  <h3 className="text-[17px] font-extrabold text-stone-900 font-serif">
                    Top Candidates by JD Match & AI Score
                  </h3>
                  <p className="text-xs font-bold text-stone-500 mt-0.5">
                    Ranked candidates based on JD requirement validation & email text matching
                  </p>
                </div>
              </div>
              <span className="text-xs font-black text-stone-500 uppercase tracking-wider">
                {topCandidates.length} Active Profiles
              </span>
            </div>

            {topCandidates.length > 0 ? (
              <div className="space-y-3">
                {topCandidates.map((c: any, idx: number) => {
                  const score = c.jdMatchScore || 0;
                  const rec = c.recommendation || 'REVIEW_LATER';

                  const badgeStyle =
                    rec === 'SHORTLIST'
                      ? 'bg-emerald-100 border border-emerald-300 text-emerald-950 font-extrabold'
                      : rec === 'REJECT'
                      ? 'bg-rose-100 border border-rose-300 text-rose-950 font-extrabold'
                      : 'bg-amber-100 border border-amber-300 text-amber-950 font-extrabold';

                  const recIcon =
                    rec === 'SHORTLIST' ? <CheckCircle2 size={13} className="text-emerald-700 flex-shrink-0" /> :
                    rec === 'REJECT' ? <XCircle size={13} className="text-rose-700 flex-shrink-0" /> :
                    <AlertTriangle size={13} className="text-amber-700 flex-shrink-0" />;

                  return (
                    <div
                      key={c._id}
                      onClick={() => setSelectedCandidate(c)}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-stone-50/80 hover:bg-stone-100/90 border border-stone-200/80 transition-all cursor-pointer group"
                    >
                      {/* Left: Rank & Avatar & Info */}
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <span
                          className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black flex-shrink-0 ${
                            idx < 3
                              ? 'bg-amber-100 border border-amber-300 text-amber-900 shadow-xs'
                              : 'bg-stone-200 border border-stone-300 text-stone-800'
                          }`}
                        >
                          {idx + 1}
                        </span>

                        <Avatar name={c.name} color={c.avatarColor} size="md" />

                        <div className="min-w-0 flex-1">
                          <p className="text-[14.5px] font-extrabold text-stone-900 group-hover:text-indigo-600 transition-colors truncate">
                            {c.name}
                          </p>
                          <p className="text-[12px] font-bold text-stone-600 truncate mt-0.5">
                            {c.primaryTechnology || 'Developer'} · {c.totalExperience ? `${c.totalExperience}y experience` : 'Experience unspecified'} · {c.currentLocation || 'Location unspecified'}
                          </p>
                        </div>
                      </div>

                      {/* Right: Score Progress Bar & Recommendation Badge */}
                      <div className="flex items-center gap-5 justify-between sm:justify-end">
                        {/* Score Progress Bar */}
                        <div className="w-36 sm:w-44 flex flex-col gap-1">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-extrabold text-stone-600">JD Match</span>
                            <span className="font-black text-stone-900">{score}%</span>
                          </div>
                          <div className="w-full h-2.5 bg-stone-200/80 rounded-full overflow-hidden border border-stone-300/50">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${score}%`,
                                background: score >= 70 ? '#10b981' : score >= 45 ? '#f59e0b' : '#ef4444',
                              }}
                            />
                          </div>
                        </div>

                        {/* Recommendation Badge */}
                        <span className={`px-3 py-1.5 rounded-full text-xs flex items-center gap-1.5 flex-shrink-0 ${badgeStyle}`}>
                          {recIcon}
                          {rec.replace('_', ' ')}
                        </span>

                        <ChevronRight size={16} className="text-stone-400 group-hover:text-indigo-600 transition-colors hidden sm:block" />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12 bg-stone-50 border border-stone-200 rounded-xl">
                <Brain size={36} className="text-stone-400 mx-auto mb-2" />
                <p className="text-stone-700 font-extrabold text-sm">No AI-evaluated candidates available</p>
                <p className="text-stone-500 font-semibold text-xs mt-1">Import candidate applications to generate AI match scores.</p>
              </div>
            )}
          </motion.div>
        </div>
      )}

      {/* Candidate AI Analysis Modal */}
      <AnimatePresence>
        {selectedCandidate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-sm"
            onClick={e => { if (e.target === e.currentTarget) setSelectedCandidate(null); }}
          >
            <motion.div
              initial={{ scale: 0.95, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95 }}
              className="bg-white border border-stone-200 shadow-2xl rounded-2xl w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden"
            >
              {/* Modal Header */}
              <div
                className="flex items-center justify-between border-b border-stone-100 flex-shrink-0"
                style={{ padding: '20px 24px' }}
              >
                <div className="flex items-center gap-3">
                  <Avatar name={selectedCandidate.name} color={selectedCandidate.avatarColor} size="md" />
                  <div>
                    <h2 className="text-[18px] font-black text-stone-900 tracking-tight font-serif">
                      {selectedCandidate.name}
                    </h2>
                    <p className="text-xs font-bold text-stone-500">
                      {selectedCandidate.primaryTechnology} · {selectedCandidate.email}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedCandidate(null)}
                  className="p-2 rounded-xl text-stone-400 hover:text-stone-900 hover:bg-stone-100 transition-all"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto space-y-6" style={{ padding: '24px' }}>
                {/* Score Card Banner */}
                <div className="p-5 rounded-2xl bg-indigo-50/70 border border-indigo-100 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-black uppercase tracking-wider text-indigo-900">
                      Evaluated JD Match Score
                    </span>
                    <p className="text-3xl font-black text-indigo-950 mt-0.5">
                      {selectedCandidate.jdMatchScore || 0}%
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-black uppercase tracking-wider text-stone-500 block mb-1">
                      AI Recommendation
                    </span>
                    <span
                      className={`px-3 py-1.5 rounded-full text-xs font-black ${
                        selectedCandidate.recommendation === 'SHORTLIST'
                          ? 'bg-emerald-100 text-emerald-950 border border-emerald-300'
                          : selectedCandidate.recommendation === 'REJECT'
                          ? 'bg-rose-100 text-rose-950 border border-rose-300'
                          : 'bg-amber-100 text-amber-950 border border-amber-300'
                      }`}
                    >
                      {selectedCandidate.recommendation || 'REVIEW_LATER'}
                    </span>
                  </div>
                </div>

                {/* Score Breakdown Bars */}
                <div className="space-y-4 bg-stone-50/80 p-4 rounded-xl border border-stone-200/80">
                  <h4 className="text-xs font-black uppercase tracking-wider text-stone-700">
                    Evaluation Signals Breakdown
                  </h4>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-stone-800">
                      <span>Job Description Match</span>
                      <span className="font-black">{selectedCandidate.jdMatchScore || 0}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-stone-200 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${selectedCandidate.jdMatchScore || 0}%` }} />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-stone-800">
                      <span>Relevant Experience Signal</span>
                      <span className="font-black">{Math.min(100, (selectedCandidate.totalExperience || 0) * 15)}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-stone-200 rounded-full overflow-hidden">
                      <div className="h-full bg-purple-600 rounded-full" style={{ width: `${Math.min(100, (selectedCandidate.totalExperience || 0) * 15)}%` }} />
                    </div>
                  </div>
                </div>

                {/* Skills & Experience details */}
                <div className="space-y-2">
                  <h4 className="text-xs font-black uppercase tracking-wider text-stone-500">Candidate Skills</h4>
                  <div className="flex flex-wrap gap-2">
                    {(selectedCandidate.skills || [selectedCandidate.primaryTechnology]).map((skill: string) => (
                      <span key={skill} className="px-3 py-1 bg-white border border-stone-200 rounded-lg text-xs font-bold text-stone-800 shadow-2xs">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Sender Email Body Snippet */}
                {selectedCandidate.emailBody && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-black uppercase tracking-wider text-stone-500">Sender Email Body Text</h4>
                    <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-800 font-mono leading-relaxed max-h-36 overflow-y-auto whitespace-pre-wrap">
                      {selectedCandidate.emailBody}
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div
                className="flex justify-end gap-3 border-t border-stone-100 bg-stone-50/50 flex-shrink-0"
                style={{ padding: '16px 24px' }}
              >
                <button
                  onClick={() => setSelectedCandidate(null)}
                  className="btn btn-ghost text-stone-700 font-bold text-xs px-5 py-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-100"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
