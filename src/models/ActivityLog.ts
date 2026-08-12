import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IActivityLog extends Document {
  _id: mongoose.Types.ObjectId;
  entityType: 'CANDIDATE' | 'JOB' | 'EMAIL' | 'INTERVIEW' | 'USER' | 'SYSTEM';
  entityId?: mongoose.Types.ObjectId;
  action: string;
  description: string;
  performedBy?: mongoose.Types.ObjectId;
  performedByName?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  createdAt: Date;
}

const ActivityLogSchema = new Schema<IActivityLog>(
  {
    entityType: {
      type: String,
      enum: ['CANDIDATE', 'JOB', 'EMAIL', 'INTERVIEW', 'USER', 'SYSTEM'],
      required: true,
    },
    entityId: { type: Schema.Types.ObjectId },
    action: { type: String, required: true },
    description: { type: String, required: true },
    performedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    performedByName: { type: String },
    metadata: { type: Schema.Types.Mixed },
    ipAddress: { type: String },
  },
  { timestamps: true }
);

ActivityLogSchema.index({ entityType: 1, entityId: 1 });
ActivityLogSchema.index({ createdAt: -1 });
ActivityLogSchema.index({ performedBy: 1 });

const ActivityLog: Model<IActivityLog> =
  mongoose.models.ActivityLog || mongoose.model<IActivityLog>('ActivityLog', ActivityLogSchema);
export default ActivityLog;


// ─────────────────────────────────────────────────
// Notification Model
// ─────────────────────────────────────────────────
export interface INotification extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  type: 'NEW_APPLICATION' | 'SHORTLISTED' | 'REJECTED' | 'INTERVIEW_SCHEDULED' | 'OFFER_SENT' | 'HIRED' | 'SYSTEM';
  title: string;
  message: string;
  entityId?: mongoose.Types.ObjectId;
  entityType?: string;
  isRead: boolean;
  link?: string;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['NEW_APPLICATION', 'SHORTLISTED', 'REJECTED', 'INTERVIEW_SCHEDULED', 'OFFER_SENT', 'HIRED', 'SYSTEM'],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    entityId: { type: Schema.Types.ObjectId },
    entityType: { type: String },
    isRead: { type: Boolean, default: false },
    link: { type: String },
  },
  { timestamps: true }
);

NotificationSchema.index({ userId: 1, isRead: 1 });
NotificationSchema.index({ createdAt: -1 });

export const Notification: Model<INotification> =
  mongoose.models.Notification || mongoose.model<INotification>('Notification', NotificationSchema);


// ─────────────────────────────────────────────────
// RecruiterNote Model
// ─────────────────────────────────────────────────
export interface IRecruiterNote extends Document {
  _id: mongoose.Types.ObjectId;
  candidateId: mongoose.Types.ObjectId;
  authorId: mongoose.Types.ObjectId;
  authorName: string;
  content: string;
  isPrivate: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const RecruiterNoteSchema = new Schema<IRecruiterNote>(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate', required: true },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, required: true },
    content: { type: String, required: true },
    isPrivate: { type: Boolean, default: false },
  },
  { timestamps: true }
);

RecruiterNoteSchema.index({ candidateId: 1 });

export const RecruiterNote: Model<IRecruiterNote> =
  mongoose.models.RecruiterNote || mongoose.model<IRecruiterNote>('RecruiterNote', RecruiterNoteSchema);
