import mongoose, { Document, Model, Schema } from 'mongoose';

export type CandidateStatus = 'NEW' | 'UNDER_REVIEW' | 'SHORTLISTED' | 'INTERVIEW_SCHEDULED' | 'INTERVIEWED' | 'OFFER_SENT' | 'HIRED' | 'REJECTED' | 'ON_HOLD';
export type AIRecommendation = 'SHORTLIST' | 'REVIEW_LATER' | 'REJECT' | 'PENDING';
export type ExperienceLevel = 'INTERN' | 'JUNIOR' | 'MID' | 'SENIOR' | 'LEAD' | 'PRINCIPAL' | 'DIRECTOR';

export interface ICandidate extends Document {
  _id: mongoose.Types.ObjectId;
  // Personal Info
  name: string;
  email: string;
  phone?: string;
  address?: string;
  currentLocation?: string;
  preferredLocation?: string;
  // Professional Links
  linkedin?: string;
  github?: string;
  portfolio?: string;
  // Employment
  currentCompany?: string;
  previousCompanies?: string[];
  totalExperience?: number; // in years (decimal)
  relevantExperience?: number;
  currentCTC?: string;
  expectedCTC?: string;
  noticePeriod?: string;
  // Education
  highestQualification?: string;
  university?: string;
  degree?: string;
  graduationYear?: number;
  // Skills & Classification
  skills?: string[];
  primaryTechnology?: string;
  secondaryTechnology?: string[];
  technologyCategory?: string;
  // Parsed Resume Data
  projects?: Array<{ name: string; description: string; technologies: string[] }>;
  certifications?: string[];
  languages?: string[];
  achievements?: string[];
  // Application
  appliedJob?: mongoose.Types.ObjectId;
  assignedRecruiter?: mongoose.Types.ObjectId;
  status: CandidateStatus;
  recommendation: AIRecommendation;
  jdMatchScore?: number; // 0-100
  aiConfidenceScore?: number;
  experienceLevel?: ExperienceLevel;
  // Source
  sourcePlatform?: string;
  sourceEmail?: string;
  // Files
  resumePath?: string;
  resumeOriginalName?: string;
  avatarColor?: string; // generated color for avatar initials
  // Meta
  isActive: boolean;
  isDuplicate: boolean;
  duplicateOf?: mongoose.Types.ObjectId;
  notes?: string;
  tags?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const CandidateSchema = new Schema<ICandidate>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String },
    address: { type: String },
    currentLocation: { type: String },
    preferredLocation: { type: String },
    linkedin: { type: String },
    github: { type: String },
    portfolio: { type: String },
    currentCompany: { type: String },
    previousCompanies: [{ type: String }],
    totalExperience: { type: Number, default: 0 },
    relevantExperience: { type: Number, default: 0 },
    currentCTC: { type: String },
    expectedCTC: { type: String },
    noticePeriod: { type: String },
    highestQualification: { type: String },
    university: { type: String },
    degree: { type: String },
    graduationYear: { type: Number },
    skills: [{ type: String }],
    primaryTechnology: { type: String },
    secondaryTechnology: [{ type: String }],
    technologyCategory: { type: String },
    projects: [
      {
        name: String,
        description: String,
        technologies: [String],
      },
    ],
    certifications: [{ type: String }],
    languages: [{ type: String }],
    achievements: [{ type: String }],
    appliedJob: { type: Schema.Types.ObjectId, ref: 'Job' },
    assignedRecruiter: { type: Schema.Types.ObjectId, ref: 'User' },
    status: {
      type: String,
      enum: ['NEW', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'INTERVIEWED', 'OFFER_SENT', 'HIRED', 'REJECTED', 'ON_HOLD'],
      default: 'NEW',
    },
    recommendation: {
      type: String,
      enum: ['SHORTLIST', 'REVIEW_LATER', 'REJECT', 'PENDING'],
      default: 'PENDING',
    },
    jdMatchScore: { type: Number, min: 0, max: 100 },
    aiConfidenceScore: { type: Number, min: 0, max: 100 },
    experienceLevel: {
      type: String,
      enum: ['INTERN', 'JUNIOR', 'MID', 'SENIOR', 'LEAD', 'PRINCIPAL', 'DIRECTOR'],
    },
    sourcePlatform: { type: String },
    sourceEmail: { type: String },
    resumePath: { type: String },
    resumeOriginalName: { type: String },
    avatarColor: { type: String, default: '#6366f1' },
    isActive: { type: Boolean, default: true },
    isDuplicate: { type: Boolean, default: false },
    duplicateOf: { type: Schema.Types.ObjectId, ref: 'Candidate' },
    notes: { type: String },
    tags: [{ type: String }],
  },
  { timestamps: true }
);

CandidateSchema.index({ email: 1 });
CandidateSchema.index({ status: 1 });
CandidateSchema.index({ primaryTechnology: 1 });
CandidateSchema.index({ technologyCategory: 1 });
CandidateSchema.index({ recommendation: 1 });
CandidateSchema.index({ jdMatchScore: -1 });
CandidateSchema.index({ createdAt: -1 });
CandidateSchema.index({ assignedRecruiter: 1 });
CandidateSchema.index({ name: 'text', email: 'text', skills: 'text', currentCompany: 'text' });

const Candidate: Model<ICandidate> = mongoose.models.Candidate || mongoose.model<ICandidate>('Candidate', CandidateSchema);
export default Candidate;
