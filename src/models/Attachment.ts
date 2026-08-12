import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IAttachment extends Document {
  _id: mongoose.Types.ObjectId;
  emailId: mongoose.Types.ObjectId;
  candidateId?: mongoose.Types.ObjectId;
  originalName: string;
  fileName: string; // stored name
  mimeType: string;
  size: number; // bytes
  extension: string;
  storagePath: string; // relative to uploads dir
  publicUrl?: string;
  isResume: boolean;
  isCoverLetter: boolean;
  isPortfolio: boolean;
  extractedText?: string; // OCR / parsed text
  ocrUsed: boolean;
  fileData?: string; // Base64 binary file data
  createdAt: Date;
  updatedAt: Date;
}

const AttachmentSchema = new Schema<IAttachment>(
  {
    emailId: { type: Schema.Types.ObjectId, ref: 'Email', required: true },
    candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate' },
    originalName: { type: String, required: true },
    fileName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    extension: { type: String, required: true },
    storagePath: { type: String, required: true },
    publicUrl: { type: String },
    isResume: { type: Boolean, default: false },
    isCoverLetter: { type: Boolean, default: false },
    isPortfolio: { type: Boolean, default: false },
    extractedText: { type: String },
    ocrUsed: { type: Boolean, default: false },
    fileData: { type: String }, // Base64 binary file data
  },
  { timestamps: true }
);

AttachmentSchema.index({ emailId: 1 });
AttachmentSchema.index({ candidateId: 1 });

const Attachment: Model<IAttachment> =
  mongoose.models.Attachment || mongoose.model<IAttachment>('Attachment', AttachmentSchema);
export default Attachment;
