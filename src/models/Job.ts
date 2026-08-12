import mongoose, { Document, Model, Schema } from 'mongoose';

export type JobStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'CLOSED' | 'ARCHIVED';
export type JobType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP' | 'FREELANCE';
export type WorkMode = 'ONSITE' | 'REMOTE' | 'HYBRID';

export interface IJob extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  department: string;
  location: string;
  workMode: WorkMode;
  jobType: JobType;
  status: JobStatus;
  description: string;
  requirements: string;
  responsibilities: string;
  skills: string[];
  technologyCategory: string;
  experienceMin: number;
  experienceMax: number;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  openings: number;
  closingDate?: Date;
  hiringManager?: mongoose.Types.ObjectId;
  recruiters?: mongoose.Types.ObjectId[];
  sourcePlatforms?: string[];
  applicantCount: number;
  shortlistedCount: number;
  rejectedCount: number;
  hiredCount: number;
  isActive: boolean;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const JobSchema = new Schema<IJob>(
  {
    title: { type: String, required: true, trim: true },
    department: { type: String, required: true },
    location: { type: String, required: true },
    workMode: { type: String, enum: ['ONSITE', 'REMOTE', 'HYBRID'], default: 'HYBRID' },
    jobType: { type: String, enum: ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'FREELANCE'], default: 'FULL_TIME' },
    status: { type: String, enum: ['DRAFT', 'ACTIVE', 'PAUSED', 'CLOSED', 'ARCHIVED'], default: 'ACTIVE' },
    description: { type: String, required: true },
    requirements: { type: String },
    responsibilities: { type: String },
    skills: [{ type: String }],
    technologyCategory: { type: String },
    experienceMin: { type: Number, default: 0 },
    experienceMax: { type: Number, default: 10 },
    salaryMin: { type: Number },
    salaryMax: { type: Number },
    salaryCurrency: { type: String, default: 'INR' },
    openings: { type: Number, default: 1 },
    closingDate: { type: Date },
    hiringManager: { type: Schema.Types.ObjectId, ref: 'User' },
    recruiters: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    sourcePlatforms: [{ type: String }],
    applicantCount: { type: Number, default: 0 },
    shortlistedCount: { type: Number, default: 0 },
    rejectedCount: { type: Number, default: 0 },
    hiredCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

JobSchema.index({ status: 1 });
JobSchema.index({ technologyCategory: 1 });
JobSchema.index({ createdAt: -1 });
JobSchema.index({ title: 'text', description: 'text', skills: 'text' });

const Job: Model<IJob> = mongoose.models.Job || mongoose.model<IJob>('Job', JobSchema);
export default Job;
