'use client';

import { motion } from 'framer-motion';
import { Mail, Phone, MapPin, Building2, Clock, Calendar, CheckSquare } from 'lucide-react';
import { format } from 'date-fns';
import { Avatar, StatusBadge, RecommendationBadge } from '@/components/shared/Badges';
import { Candidate, AIAnalysis } from '@/types';

interface CandidateProfileCardProps {
  candidate: Candidate;
  aiAnalysis?: AIAnalysis;
}

export function CandidateProfileCard({ candidate, aiAnalysis }: CandidateProfileCardProps) {
  // Safe date helper
  const getAppliedDate = () => {
    try {
      const dateVal = candidate.createdAt || candidate.updatedAt || new Date();
      return format(new Date(dateVal), 'MMM d, yyyy');
    } catch (e) {
      return format(new Date(), 'MMM d, yyyy');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="card p-6 shadow-sm border border-stone-200 bg-white"
    >
      <div className="flex flex-col xl:flex-row gap-6 items-start xl:items-center">
        {/* Left Side: Avatar + Main Meta Info */}
        <div className="flex flex-col sm:flex-row items-start gap-5 w-full xl:w-auto">
          <Avatar name={candidate.name} color={candidate.avatarColor} size="xl" />
          
          <div className="space-y-2 flex-1">
            {/* Name and badges */}
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-bold text-stone-900 font-serif leading-tight">{candidate.name}</h2>
              <div className="flex items-center gap-1.5 flex-wrap">
                <StatusBadge status={candidate.status} />
                <RecommendationBadge recommendation={candidate.recommendation} />
              </div>
            </div>

            {/* Tech track & experience level */}
            <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200/50 px-2.5 py-0.5 rounded-lg inline-block">
              {candidate.primaryTechnology} {candidate.experienceLevel ? `· ${candidate.experienceLevel}` : 'Developer'}
            </p>

            {/* Contact details list */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-stone-600 mt-1">
              {candidate.email && (
                <a href={`mailto:${candidate.email}`} className="flex items-center gap-1.5 hover:text-amber-800 transition-colors">
                  <Mail size={13} className="text-stone-400" /> {candidate.email}
                </a>
              )}
              {candidate.phone && (
                <a href={`tel:${candidate.phone}`} className="flex items-center gap-1.5 hover:text-amber-800 transition-colors">
                  <Phone size={13} className="text-stone-400" /> {candidate.phone}
                </a>
              )}
              {candidate.currentLocation && (
                <span className="flex items-center gap-1.5 text-stone-500">
                  <MapPin size={13} className="text-stone-400" /> {candidate.currentLocation}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Quick Stats Blocks */}
        <div className="w-full xl:w-auto xl:ml-auto grid grid-cols-3 gap-3 self-stretch xl:self-auto min-w-[280px] sm:min-w-[340px]">
          <div className="px-4 py-3 rounded-xl text-center bg-stone-50 border border-stone-200 flex flex-col justify-center">
            <p className="text-lg font-bold text-stone-800 leading-none">{candidate.totalExperience}y</p>
            <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wider mt-1.5">Experience</p>
          </div>
          <div className="px-4 py-3 rounded-xl text-center bg-emerald-50 border border-emerald-200/60 flex flex-col justify-center">
            <p className="text-lg font-bold text-emerald-700 leading-none">{candidate.jdMatchScore || 0}%</p>
            <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-wider mt-1.5">JD Match</p>
          </div>
          <div className="px-4 py-3 rounded-xl text-center bg-amber-50 border border-amber-200/60 flex flex-col justify-center">
            <p className="text-lg font-bold text-amber-800 leading-none">{aiAnalysis?.overallScore || 0}</p>
            <p className="text-[10px] font-bold text-amber-500 uppercase tracking-wider mt-1.5">AI Score</p>
          </div>
        </div>
      </div>

      {/* Footer Info Row: Split into a nice, spaced grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-5 border-t border-stone-200/80">
        <div className="space-y-1">
          <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Current Company</span>
          <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
            <Building2 size={13} className="text-stone-400" /> {candidate.currentCompany || 'Not Provided'}
          </span>
        </div>

        <div className="space-y-1">
          <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Notice Period</span>
          <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
            <Clock size={13} className="text-stone-400" /> {candidate.noticePeriod || 'Immediate'}
          </span>
        </div>

        <div className="space-y-1">
          <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Expected Salary</span>
          <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
            <CheckSquare size={13} className="text-stone-400" /> {candidate.expectedCTC || 'As Per Norms'}
          </span>
        </div>

        <div className="space-y-1">
          <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Application Date</span>
          <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
            <Calendar size={13} className="text-stone-400" /> {getAppliedDate()}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
