import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IEmail extends Document {
  _id: mongoose.Types.ObjectId;
  // RFC Headers
  messageId: string;
  threadId?: string;
  inReplyTo?: string;
  references?: string[];
  // Parties
  fromName?: string;
  fromEmail: string;
  replyTo?: string;
  toEmails: string[];
  ccEmails?: string[];
  bccEmails?: string[];
  // Content
  subject: string;
  bodyHtml?: string;
  bodyText?: string;
  snippet?: string;
  // Metadata
  priority?: string;
  labels?: string[];
  isRead: boolean;
  isStarred: boolean;
  // Source
  sourcePlatform?: string;
  platformDetectionConfidence?: number;
  // Timestamps
  sentAt?: Date;
  receivedAt: Date;
  // Flags
  hasResume: boolean;
  hasCoverLetter: boolean;
  hasPortfolio: boolean;
  hasOtherAttachments: boolean;
  attachmentCount: number;
  // Relations
  candidateId?: mongoose.Types.ObjectId;
  processedBy?: string; // n8n workflow run ID
  processingStatus: 'PENDING' | 'PROCESSING' | 'DONE' | 'FAILED';
  processingError?: string;
  createdAt: Date;
  updatedAt: Date;
}

const EmailSchema = new Schema<IEmail>(
  {
    messageId: { type: String, required: true, unique: true },
    threadId: { type: String },
    inReplyTo: { type: String },
    references: [{ type: String }],
    fromName: { type: String },
    fromEmail: { type: String, required: true, lowercase: true },
    replyTo: { type: String },
    toEmails: [{ type: String }],
    ccEmails: [{ type: String }],
    bccEmails: [{ type: String }],
    subject: { type: String, required: true },
    bodyHtml: { type: String },
    bodyText: { type: String },
    snippet: { type: String },
    priority: { type: String },
    labels: [{ type: String }],
    isRead: { type: Boolean, default: false },
    isStarred: { type: Boolean, default: false },
    sourcePlatform: { type: String },
    platformDetectionConfidence: { type: Number },
    sentAt: { type: Date },
    receivedAt: { type: Date, required: true },
    hasResume: { type: Boolean, default: false },
    hasCoverLetter: { type: Boolean, default: false },
    hasPortfolio: { type: Boolean, default: false },
    hasOtherAttachments: { type: Boolean, default: false },
    attachmentCount: { type: Number, default: 0 },
    candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate' },
    processedBy: { type: String },
    processingStatus: {
      type: String,
      enum: ['PENDING', 'PROCESSING', 'DONE', 'FAILED'],
      default: 'PENDING',
    },
    processingError: { type: String },
  },
  { timestamps: true }
);

EmailSchema.index({ messageId: 1 }, { unique: true });
EmailSchema.index({ fromEmail: 1 });
EmailSchema.index({ receivedAt: -1 });
EmailSchema.index({ candidateId: 1 });
EmailSchema.index({ processingStatus: 1 });
EmailSchema.index({ sourcePlatform: 1 });

const Email: Model<IEmail> = mongoose.models.Email || mongoose.model<IEmail>('Email', EmailSchema);
export default Email;
