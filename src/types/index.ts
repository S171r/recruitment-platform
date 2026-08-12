// Global TypeScript types for the frontend

export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'HR_MANAGER' | 'RECRUITER' | 'HIRING_MANAGER' | 'INTERVIEWER' | 'VIEWER';
  avatar?: string;
  department?: string;
  phone?: string;
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
}

export interface Candidate {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  currentLocation?: string;
  preferredLocation?: string;
  linkedin?: string;
  github?: string;
  portfolio?: string;
  currentCompany?: string;
  previousCompanies?: string[];
  totalExperience: number;
  relevantExperience?: number;
  currentCTC?: string;
  expectedCTC?: string;
  noticePeriod?: string;
  highestQualification?: string;
  university?: string;
  degree?: string;
  graduationYear?: number | string;
  skills: string[];
  primaryTechnology?: string;
  secondaryTechnology?: string[];
  technologyCategory?: string;
  certifications?: string[];
  languages?: string[];
  projects?: Array<{ name: string; description: string; technologies: string[] }>;
  appliedJob?: { _id: string; title: string; department: string };
  assignedRecruiter?: { _id: string; name: string; email: string; avatar?: string };
  status: CandidateStatus;
  recommendation: AIRecommendation;
  jdMatchScore?: number;
  aiConfidenceScore?: number;
  experienceLevel?: string;
  sourcePlatform?: string;
  resumePath?: string;
  resumeOriginalName?: string;
  avatarColor?: string;
  isActive: boolean;
  isDuplicate: boolean;
  tags?: string[];
  resumeText?: string;
  resumeUrl?: string;
  emailSubject?: string;
  emailBody?: string;
  createdAt: string;
  updatedAt: string;
}

export type CandidateStatus = 'NEW' | 'UNDER_REVIEW' | 'SHORTLISTED' | 'INTERVIEW_SCHEDULED' | 'INTERVIEWED' | 'OFFER_SENT' | 'HIRED' | 'REJECTED' | 'ON_HOLD';
export type AIRecommendation = 'SHORTLIST' | 'REVIEW_LATER' | 'REJECT' | 'PENDING';

export interface Email {
  _id: string;
  messageId: string;
  threadId?: string;
  fromName?: string;
  fromEmail: string;
  replyTo?: string;
  toEmails: string[];
  ccEmails?: string[];
  bccEmails?: string[];
  subject: string;
  bodyHtml?: string;
  bodyText?: string;
  snippet?: string;
  priority?: string;
  labels?: string[];
  isRead: boolean;
  isStarred: boolean;
  sourcePlatform?: string;
  sentAt?: string;
  receivedAt: string;
  hasResume: boolean;
  hasCoverLetter: boolean;
  attachmentCount: number;
  candidateId?: Candidate;
  processingStatus: string;
  createdAt: string;
}

export interface Attachment {
  _id: string;
  emailId: string;
  candidateId?: string;
  originalName: string;
  fileName: string;
  mimeType: string;
  size: number;
  extension: string;
  storagePath: string;
  isResume: boolean;
  isCoverLetter: boolean;
  isPortfolio: boolean;
  ocrUsed: boolean;
  createdAt: string;
}

export interface Job {
  _id: string;
  title: string;
  department: string;
  location: string;
  workMode: 'ONSITE' | 'REMOTE' | 'HYBRID';
  jobType: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP' | 'FREELANCE';
  status: 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'CLOSED' | 'ARCHIVED';
  description: string;
  requirements?: string;
  skills: string[];
  technologyCategory?: string;
  experienceMin: number;
  experienceMax: number;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  openings: number;
  closingDate?: string;
  hiringManager?: User;
  recruiters?: User[];
  applicantCount: number;
  shortlistedCount: number;
  hiredCount: number;
  createdAt: string;
}

export interface AIAnalysis {
  _id: string;
  candidateId: string;
  primaryTechnology: string;
  secondaryTechnologies: string[];
  technologyCategory: string;
  inferredJobRole: string;
  confidenceScore: number;
  experienceLevel: string;
  seniority: string;
  communicationQuality: number;
  resumeQuality: number;
  projectQuality: number;
  employmentStability: number;
  educationQuality: number;
  overallScore: number;
  jdMatchScore: number;
  topSkills: string[];
  missingSkills: string[];
  strengths: string[];
  weaknesses: string[];
  recommendation: 'SHORTLIST' | 'REVIEW_LATER' | 'REJECT';
  recommendationReason: string;
  analysisDate: string;
}

export interface Interview {
  _id: string;
  candidateId: Candidate | string;
  jobId?: string;
  interviewers: User[];
  scheduledBy: User;
  type: 'PHONE_SCREEN' | 'VIDEO' | 'TECHNICAL' | 'SYSTEM_DESIGN' | 'HR' | 'FINAL' | 'IN_PERSON';
  status: 'SCHEDULED' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED' | 'NO_SHOW';
  scheduledAt: string;
  durationMinutes: number;
  meetingLink?: string;
  notes?: string;
  feedback?: string;
  rating?: number;
  recommendation?: 'PROCEED' | 'REJECT' | 'HOLD';
  round: number;
  createdAt: string;
}

export interface Notification {
  _id: string;
  type: string;
  title: string;
  message: string;
  entityId?: string;
  entityType?: string;
  isRead: boolean;
  link?: string;
  createdAt: string;
}

export interface ActivityLog {
  _id: string;
  entityType: string;
  entityId?: string;
  action: string;
  description: string;
  performedByName?: string;
  createdAt: string;
}

export interface RecruiterNote {
  _id: string;
  candidateId: string;
  authorId: User;
  authorName: string;
  content: string;
  isPrivate: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
}

export interface DashboardKPIs {
  totalCandidates: number;
  todayApplications: number;
  pendingReviews: number;
  shortlisted: number;
  rejected: number;
  interviewScheduled: number;
  offerSent: number;
  hired: number;
  monthlyGrowth: number;
}

export const TECHNOLOGY_CATEGORIES = [
  'Java', 'Spring Boot', 'Pega', 'React', 'Angular', 'Vue.js', 'Node.js',
  'Python', 'Django', 'Flask', '.NET', 'Salesforce', 'SAP', 'QA',
  'Automation Testing', 'DevOps', 'Cloud', 'AWS', 'Azure', 'GCP',
  'Cyber Security', 'AI', 'Machine Learning', 'Flutter', 'Android', 'iOS',
  'Data Engineering', 'Data Science', 'Power BI', 'Tableau',
  'Business Analyst', 'Product Manager', 'Scrum Master', 'UI/UX', 'Other',
] as const;

export const STATUS_LABELS: Record<CandidateStatus, string> = {
  NEW: 'New',
  UNDER_REVIEW: 'Under Review',
  SHORTLISTED: 'Shortlisted',
  INTERVIEW_SCHEDULED: 'Interview Scheduled',
  INTERVIEWED: 'Interviewed',
  OFFER_SENT: 'Offer Sent',
  HIRED: 'Hired',
  REJECTED: 'Rejected',
  ON_HOLD: 'On Hold',
};

export const RECOMMENDATION_CONFIG = {
  SHORTLIST: { label: 'Shortlist', color: 'text-emerald-400', bg: 'bg-emerald-500/20 border-emerald-500/30' },
  REVIEW_LATER: { label: 'Review Later', color: 'text-sky-600', bg: 'bg-sky-500/20 border-sky-500/30' },
  REJECT: { label: 'Reject', color: 'text-red-400', bg: 'bg-red-500/20 border-red-500/30' },
  PENDING: { label: 'Pending', color: 'text-slate-400', bg: 'bg-slate-500/20 border-slate-500/30' },
} as const;
