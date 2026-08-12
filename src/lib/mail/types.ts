// ─── Normalized Mail Types ─────────────────────────────────────────────────
// Provider-agnostic models used throughout the application.
// Gmail and Outlook responses are mapped INTO these types by their providers.

export type MailProviderType = 'gmail' | 'outlook';

export interface NormalizedSender {
  name: string;
  email: string;
}

export interface NormalizedAttachment {
  id: string;
  filename: string;
  mimeType: string;
  size: number; // bytes
}

export interface NormalizedEmail {
  id: string;
  threadId?: string;
  conversationId?: string;
  provider: MailProviderType;
  accountId: string;
  sender: NormalizedSender;
  recipients: NormalizedSender[];
  cc: NormalizedSender[];
  bcc: NormalizedSender[];
  subject: string;
  bodyText?: string;
  bodyHtml?: string;
  preview: string;
  receivedAt: string; // ISO 8601
  isRead: boolean;
  isStarred: boolean;
  hasAttachments: boolean;
  attachments: NormalizedAttachment[];
  labels: string[];
  importance?: 'low' | 'normal' | 'high';
  folder: string;
}

export interface NormalizedFolder {
  id: string;
  name: string;
  displayName: string;
  type: 'inbox' | 'sent' | 'drafts' | 'trash' | 'archive' | 'starred' | 'spam' | 'custom';
  unreadCount: number;
  totalCount: number;
}

export interface MessageListResult {
  messages: NormalizedEmail[];
  nextPageToken?: string;
  totalCount?: number;
}

// ─── Provider Interface ────────────────────────────────────────────────────

export interface MailProvider {
  /** Returns the folder/label list */
  getFolders(): Promise<NormalizedFolder[]>;

  /** Lists messages in a folder */
  getMessages(params: {
    folder?: string;
    pageToken?: string;
    pageSize?: number;
    search?: string;
  }): Promise<MessageListResult>;

  /** Gets a single message with full body */
  getMessage(messageId: string): Promise<NormalizedEmail>;

  /** Returns raw attachment data as Buffer */
  getAttachment(messageId: string, attachmentId: string): Promise<{
    data: Buffer;
    filename: string;
    mimeType: string;
  }>;

  markRead(messageId: string): Promise<void>;
  markUnread(messageId: string): Promise<void>;
  star(messageId: string): Promise<void>;
  unstar(messageId: string): Promise<void>;
  archive(messageId: string): Promise<void>;
  deleteMessage(messageId: string): Promise<void>;
}
