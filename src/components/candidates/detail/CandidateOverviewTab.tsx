import { Briefcase, GraduationCap, FileText, Download, Mail, Award, Users } from 'lucide-react';
import { Candidate, Email } from '@/types';

interface CandidateOverviewTabProps {
  candidate: Candidate;
  email?: Email;
}

export function CandidateOverviewTab({ candidate, email }: CandidateOverviewTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
      {/* Left Column: Email Body & Resume Text */}
      <div className="lg:col-span-2 space-y-6">
        {/* Application Email Section */}
        <div className="card p-6 border-l-4 border-amber-600 shadow-sm bg-gradient-to-br from-white to-amber-50/10">
          <h3 className="text-base font-bold text-stone-900 font-serif flex items-center gap-2 mb-4 border-b border-stone-200 pb-2">
            <Mail size={18} className="text-amber-700" /> Application Email Body
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
            {candidate.emailSubject && (
              <div className="px-3 py-2 rounded-lg bg-stone-100/50 border border-stone-200 col-span-full">
                <span className="text-[10px] font-bold text-stone-500 uppercase block">Subject</span>
                <span className="text-xs font-bold text-stone-800">{candidate.emailSubject}</span>
              </div>
            )}
            {email?.ccEmails && email.ccEmails.length > 0 && (
              <div className="px-3 py-2 rounded-lg bg-stone-100/50 border border-stone-200">
                <span className="text-[10px] font-bold text-stone-500 uppercase block">CC</span>
                <span className="text-xs font-semibold text-stone-700 break-all">{email.ccEmails.join(', ')}</span>
              </div>
            )}
            {email?.bccEmails && email.bccEmails.length > 0 && (
              <div className="px-3 py-2 rounded-lg bg-stone-100/50 border border-stone-200">
                <span className="text-[10px] font-bold text-stone-500 uppercase block">BCC</span>
                <span className="text-xs font-semibold text-stone-700 break-all">{email.bccEmails.join(', ')}</span>
              </div>
            )}
          </div>

          {candidate.emailBody ? (
            <div className="bg-stone-50/70 p-4 rounded-xl border border-stone-200/80 text-xs text-stone-700 whitespace-pre-wrap leading-relaxed max-h-[350px] overflow-y-auto font-sans">
              {candidate.emailBody}
            </div>
          ) : (
            <p className="text-xs text-stone-500 font-semibold italic">No email body text stored.</p>
          )}
        </div>

        {/* Resume Section */}
        <div className="card p-6 border-l-4 border-stone-500 shadow-sm">
          <div className="flex items-center justify-between mb-4 border-b border-stone-200 pb-2">
            <h3 className="text-base font-bold text-stone-900 font-serif flex items-center gap-2">
              <FileText size={18} className="text-stone-700" /> Resume Document
            </h3>
            {candidate.resumeUrl && (
              <a
                href={candidate.resumeUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost text-xs font-bold text-amber-800 flex items-center gap-1.5 hover:bg-amber-50 rounded-lg px-2.5 py-1"
              >
                <Download size={13} /> Download Resume
              </a>
            )}
          </div>
          {candidate.resumeText && candidate.resumeText !== 'No resume text extracted yet.' ? (
            <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 text-xs font-mono text-stone-700 whitespace-pre-wrap max-h-96 overflow-y-auto leading-relaxed">
              {candidate.resumeText}
            </div>
          ) : (
            <p className="text-xs text-stone-500 font-semibold italic">No raw resume text stored.</p>
          )}
        </div>
      </div>

      {/* Right Column: Skills, Experience, Education */}
      <div className="space-y-6">
        {/* Skills & Qualifications */}
        <div className="card p-6 shadow-sm bg-gradient-to-br from-white to-stone-50/30">
          <h3 className="text-base font-bold text-stone-900 font-serif mb-4 border-b border-stone-200 pb-2">
            Skills & Key Competencies
          </h3>
          <div className="flex flex-wrap gap-2">
            {candidate.skills?.map((skill: string) => (
              <span
                key={skill}
                className="badge bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 font-bold px-3 py-1 text-xs rounded-full transition-colors duration-150 cursor-default"
              >
                {skill
              }</span>
            ))}
            {(!candidate.skills || candidate.skills.length === 0) && (
              <p className="text-xs text-stone-500 italic font-semibold">No skills extracted yet.</p>
            )}
          </div>
        </div>

        {/* Certifications */}
        <div className="card p-6 shadow-sm bg-gradient-to-br from-white to-stone-50/30">
          <h3 className="text-base font-bold text-stone-900 font-serif mb-4 border-b border-stone-200 pb-2 flex items-center gap-2">
            <Award size={18} className="text-emerald-600" /> Professional Certifications
          </h3>
          <div className="flex flex-wrap gap-2">
            {candidate.certifications?.map((cert: string) => (
              <span
                key={cert}
                className="badge bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-900 font-bold px-3 py-1.5 text-[11px] rounded-full transition-colors duration-150 cursor-default"
              >
                {cert}
              </span>
            ))}
            {(!candidate.certifications || candidate.certifications.length === 0) && (
              <p className="text-xs text-stone-500 italic font-semibold">No certifications parsed from resume.</p>
            )}
          </div>
        </div>

        {/* Experience & Education */}
        <div className="card p-6 shadow-sm space-y-5 bg-gradient-to-br from-white to-stone-50/30">
          <div>
            <h4 className="text-sm font-bold text-stone-900 font-serif mb-3 flex items-center gap-2 border-b border-stone-200 pb-1.5">
              <Briefcase size={16} className="text-amber-700" /> Professional Experience
            </h4>
            <div className="p-3 rounded-lg bg-stone-50 border border-stone-200">
              <p className="text-xs font-bold text-stone-800">
                {candidate.totalExperience} Years Total Experience
              </p>
              <p className="text-[11px] font-semibold text-stone-500 mt-1">
                Primary Technology: {candidate.primaryTechnology || 'Java'}
              </p>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-stone-900 font-serif mb-3 flex items-center gap-2 border-b border-stone-200 pb-1.5">
              <GraduationCap size={16} className="text-amber-700" /> Education & Qualifications
            </h4>
            <div className="p-3 rounded-lg bg-stone-50 border border-stone-200">
              <p className="text-xs font-bold text-stone-800">
                {candidate.highestQualification || 'Bachelor of Technology'}
              </p>
              <p className="text-[11px] font-semibold text-stone-500 mt-1">
                Field of Study: Computer Science / Engineering
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
