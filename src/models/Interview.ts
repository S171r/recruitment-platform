import mongoose, { Document, Model, Schema } from 'mongoose';

export type InterviewType = 'PHONE_SCREEN' | 'VIDEO' | 'TECHNICAL' | 'SYSTEM_DESIGN' | 'HR' | 'FINAL' | 'IN_PERSON';
export type InterviewStatus = 'SCHEDULED' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED' | 'NO_SHOW';

export interface IInterview extends Document {
  _id: mongoose.Types.ObjectId;
  candidateId: mongoose.Types.ObjectId;
  jobId?: mongoose.Types.ObjectId;
  interviewers: mongoose.Types.ObjectId[];
  scheduledBy: mongoose.Types.ObjectId;
  type: InterviewType;
  status: InterviewStatus;
  scheduledAt: Date;
  durationMinutes: number;
  meetingLink?: string;
  location?: string;
  notes?: string;
  feedback?: string;
  rating?: number; // 1-5
  recommendation?: 'PROCEED' | 'REJECT' | 'HOLD';
  round: number;
  createdAt: Date;
  updatedAt: Date;
}

const InterviewSchema = new Schema<IInterview>(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate', required: true },
    jobId: { type: Schema.Types.ObjectId, ref: 'Job' },
    interviewers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    scheduledBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['PHONE_SCREEN', 'VIDEO', 'TECHNICAL', 'SYSTEM_DESIGN', 'HR', 'FINAL', 'IN_PERSON'],
      required: true,
    },
    status: {
      type: String,
      enum: ['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'RESCHEDULED', 'NO_SHOW'],
      default: 'SCHEDULED',
    },
    scheduledAt: { type: Date, required: true },
    durationMinutes: { type: Number, default: 60 },
    meetingLink: { type: String },
    location: { type: String },
    notes: { type: String },
    feedback: { type: String },
    rating: { type: Number, min: 1, max: 5 },
    recommendation: { type: String, enum: ['PROCEED', 'REJECT', 'HOLD'] },
    round: { type: Number, default: 1 },
  },
  { timestamps: true }
);

InterviewSchema.index({ candidateId: 1 });
InterviewSchema.index({ scheduledAt: 1 });
InterviewSchema.index({ status: 1 });

const Interview: Model<IInterview> =
  mongoose.models.Interview || mongoose.model<IInterview>('Interview', InterviewSchema);
export default Interview;
