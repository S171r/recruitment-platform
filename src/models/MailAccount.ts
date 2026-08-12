import mongoose, { Document, Model, Schema } from 'mongoose';

export type MailProviderType = 'gmail' | 'outlook';

export interface IMailAccount extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  provider: MailProviderType;
  emailAddress: string;
  displayName?: string;
  // AES-256-GCM encrypted tokens stored as JSON string
  encryptedAccessToken: string;
  encryptedRefreshToken?: string;
  tokenExpiresAt?: Date;
  scope?: string;
  isActive: boolean;
  lastSyncedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const MailAccountSchema = new Schema<IMailAccount>(
  {
    userId:                { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    provider:              { type: String, enum: ['gmail', 'outlook'], required: true },
    emailAddress:          { type: String, required: true, lowercase: true, trim: true },
    displayName:           { type: String },
    encryptedAccessToken:  { type: String, required: true },
    encryptedRefreshToken: { type: String },
    tokenExpiresAt:        { type: Date },
    scope:                 { type: String },
    isActive:              { type: Boolean, default: true },
    lastSyncedAt:          { type: Date },
  },
  { timestamps: true }
);

// Each user can have at most one account per provider
MailAccountSchema.index({ userId: 1, provider: 1 }, { unique: true });

const MailAccount: Model<IMailAccount> =
  mongoose.models.MailAccount ||
  mongoose.model<IMailAccount>('MailAccount', MailAccountSchema);

export default MailAccount;
