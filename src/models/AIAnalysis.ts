import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IAIAnalysis extends Document {
  _id: mongoose.Types.ObjectId;
  candidateId: mongoose.Types.ObjectId;
  jobId?: mongoose.Types.ObjectId;
  // Classification
  primaryTechnology: string;
  secondaryTechnologies: string[];
  technologyCategory: string;
  inferredJobRole: string;
  confidenceScore: number; // 0-100
  // Level
  experienceLevel: string;
  seniority: string;
  // Quality Scores (all 0-100)
  communicationQuality: number;
  resumeQuality: number;
  projectQuality: number;
  employmentStability: number;
  educationQuality: number;
  overallScore: number;
  jdMatchScore: number;
  // Skills
  topSkills: string[];
  missingSkills: string[];
  // Narrative
  strengths: string[];
  weaknesses: string[];
  // Recommendation
  recommendation: 'SHORTLIST' | 'REVIEW_LATER' | 'REJECT' | 'PENDING';
  recommendationReason: string;
  // Raw resume text used for analysis
  resumeTextUsed?: string;
  // Engine info
  engineVersion: string;
  analysisDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AIAnalysisSchema = new Schema<IAIAnalysis>(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate', required: true },
    jobId: { type: Schema.Types.ObjectId, ref: 'Job' },
    primaryTechnology: { type: String, required: true },
    secondaryTechnologies: [{ type: String }],
    technologyCategory: { type: String, required: true },
    inferredJobRole: { type: String },
    confidenceScore: { type: Number, default: 0, min: 0, max: 100 },
    experienceLevel: { type: String },
    seniority: { type: String },
    communicationQuality: { type: Number, default: 0, min: 0, max: 100 },
    resumeQuality: { type: Number, default: 0, min: 0, max: 100 },
    projectQuality: { type: Number, default: 0, min: 0, max: 100 },
    employmentStability: { type: Number, default: 0, min: 0, max: 100 },
    educationQuality: { type: Number, default: 0, min: 0, max: 100 },
    overallScore: { type: Number, default: 0, min: 0, max: 100 },
    jdMatchScore: { type: Number, default: 0, min: 0, max: 100 },
    topSkills: [{ type: String }],
    missingSkills: [{ type: String }],
    strengths: [{ type: String }],
    weaknesses: [{ type: String }],
    recommendation: { type: String, enum: ['SHORTLIST', 'REVIEW_LATER', 'REJECT', 'PENDING'], required: true },
    recommendationReason: { type: String },
    resumeTextUsed: { type: String },
    engineVersion: { type: String, default: '1.0.0' },
    analysisDate: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

AIAnalysisSchema.index({ candidateId: 1 });
AIAnalysisSchema.index({ recommendation: 1 });
AIAnalysisSchema.index({ overallScore: -1 });
AIAnalysisSchema.index({ technologyCategory: 1 });

const AIAnalysis: Model<IAIAnalysis> =
  mongoose.models.AIAnalysis || mongoose.model<IAIAnalysis>('AIAnalysis', AIAnalysisSchema);
export default AIAnalysis;
