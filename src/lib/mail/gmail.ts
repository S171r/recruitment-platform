import { google, gmail_v1 } from 'googleapis';
import type {
  MailProvider, NormalizedEmail, NormalizedFolder,
  NormalizedAttachment, MessageListResult, NormalizedSender,
} from './types';
import connectDB from '@/lib/db';
import MailAccount from '@/models/MailAccount';
import { encrypt } from '@/lib/crypto';

const GMAIL_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.modify',
  'openid',
  'email',
  'profile',
];

/** Build Gmail OAuth2 client from env */
export function buildGmailOAuthClient() {
  const clientId     = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri  = process.env.GOOGLE_REDIRECT_URI;
  if (!clientId || !clientSecret) return null;
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

/** Generate Google OAuth consent URL */
export function getGmailAuthUrl(): string | null {
  const client = buildGmailOAuthClient();
  if (!client) return null;
  return client.generateAuthUrl({
    access_type: 'offline',
    scope: GMAIL_SCOPES,
    prompt: 'consent',
  });
}

/** Exchange authorization code for tokens */
export async function exchangeGmailCode(code: string) {
  const client = buildGmailOAuthClient();
  if (!client) throw new Error('Gmail OAuth not configured');
  const { tokens } = await client.getToken(code);
  return tokens;
}

// ─── Parse email header helper ─────────────────────────────────────────────

function parseSender(raw?: string | null): NormalizedSender {
  if (!raw) return { name: 'Unknown', email: '' };
  const match = raw.match(/^(.*?)\s*<(.+?)>$/);
  if (match) return { name: match[1].trim().replace(/^"|"$/g, ''), email: match[2].trim() };
  return { name: raw, email: raw };
}

function parseEmailList(raw?: string | null): NormalizedSender[] {
  if (!raw) return [];
  return raw.split(',').map(s => parseSender(s.trim())).filter(s => s.email);
}

function getHeader(headers: gmail_v1.Schema$MessagePartHeader[], name: string): string {
  return headers.find(h => h.name?.toLowerCase() === name.toLowerCase())?.value || '';
}

function extractBody(part: gmail_v1.Schema$MessagePart): { text?: string; html?: string } {
  let text: string | undefined;
  let html: string | undefined;

  function walk(p: gmail_v1.Schema$MessagePart) {
    if (p.mimeType === 'text/plain' && p.body?.data) {
      text = Buffer.from(p.body.data, 'base64url').toString('utf8');
    } else if (p.mimeType === 'text/html' && p.body?.data) {
      html = Buffer.from(p.body.data, 'base64url').toString('utf8');
    }
    if (p.parts) p.parts.forEach(walk);
  }
  walk(part);
  return { text, html };
}

function extractAttachments(part: gmail_v1.Schema$MessagePart): NormalizedAttachment[] {
  const attachments: NormalizedAttachment[] = [];
  function walk(p: gmail_v1.Schema$MessagePart) {
    if (p.filename && p.body?.attachmentId) {
      attachments.push({
        id: p.body.attachmentId,
        filename: p.filename,
        mimeType: p.mimeType || 'application/octet-stream',
        size: p.body.size || 0,
      });
    }
    if (p.parts) p.parts.forEach(walk);
  }
  walk(part);
  return attachments;
}

function mapGmailLabel(labelId: string): string {
  const map: Record<string, string> = {
    INBOX: 'inbox', SENT: 'sent', DRAFT: 'drafts', TRASH: 'trash',
    SPAM: 'spam', STARRED: 'starred', IMPORTANT: 'important',
    CATEGORY_PROMOTIONS: 'Promotions', CATEGORY_SOCIAL: 'Social',
    CATEGORY_UPDATES: 'Updates', CATEGORY_FORUMS: 'Forums',
  };
  return map[labelId] || labelId;
}

function gmailMsgToNormalized(
  msg: gmail_v1.Schema$Message,
  accountId: string
): NormalizedEmail {
  const headers = msg.payload?.headers || [];
  const subject = getHeader(headers, 'Subject') || '(No Subject)';
  const from    = getHeader(headers, 'From');
  const to      = getHeader(headers, 'To');
  const cc      = getHeader(headers, 'Cc');
  const bcc     = getHeader(headers, 'Bcc');
  const date    = getHeader(headers, 'Date');
  const labels  = msg.labelIds || [];

  const { text, html } = msg.payload ? extractBody(msg.payload) : {};
  const attachments = msg.payload ? extractAttachments(msg.payload) : [];

  const preview = msg.snippet || text?.slice(0, 200) || '';

  return {
    id: msg.id!,
    threadId: msg.threadId || undefined,
    provider: 'gmail',
    accountId,
    sender:     parseSender(from),
    recipients: parseEmailList(to),
    cc:         parseEmailList(cc),
    bcc:        parseEmailList(bcc),
    subject,
    bodyText:   text,
    bodyHtml:   html,
    preview:    preview.replace(/\n/g, ' ').slice(0, 200),
    receivedAt: date ? new Date(date).toISOString() : new Date(Number(msg.internalDate)).toISOString(),
    isRead:     !labels.includes('UNREAD'),
    isStarred:  labels.includes('STARRED'),
    hasAttachments: attachments.length > 0,
    attachments,
    labels:     labels.map(mapGmailLabel),
    folder:     labels.includes('INBOX') ? 'inbox' : labels.map(mapGmailLabel)[0] || 'inbox',
  };
}

// ─── GmailProvider ─────────────────────────────────────────────────────────

export class GmailProvider implements MailProvider {
  private gmail: gmail_v1.Gmail;
  private accountId: string;

  constructor(accessToken: string, refreshToken: string | undefined, accountId: string) {
    this.accountId = accountId;
    const client = buildGmailOAuthClient();
    if (!client) throw new Error('Gmail OAuth not configured');
    client.setCredentials({
      access_token:  accessToken,
      refresh_token: refreshToken,
    });
    
    // Auto-save refreshed tokens to the database
    client.on('tokens', async (tokens) => {
      if (tokens.access_token) {
        try {
          await connectDB();
          const updateData: any = {
            encryptedAccessToken: encrypt(tokens.access_token),
            lastSyncedAt: new Date(),
          };
          if (tokens.refresh_token) {
            updateData.encryptedRefreshToken = encrypt(tokens.refresh_token);
          }
          if (tokens.expiry_date) {
            updateData.tokenExpiresAt = new Date(tokens.expiry_date);
          }
          await MailAccount.updateOne({ _id: this.accountId }, updateData);
        } catch (dbErr) {
          console.error('[Gmail] Failed to auto-save refreshed tokens to DB:', dbErr);
        }
      }
    });

    this.gmail = google.gmail({ version: 'v1', auth: client });
  }

  async getFolders(): Promise<NormalizedFolder[]> {
    const res = await this.gmail.users.labels.list({ userId: 'me' });
    const labels = res.data.labels || [];
    const MAIN_LABELS = ['INBOX', 'SENT', 'DRAFT', 'TRASH', 'SPAM', 'STARRED', 'IMPORTANT'];
    const mainLabels = labels.filter(l => MAIN_LABELS.includes(l.id || ''));
    const customLabels = labels.filter(l => l.type === 'user');

    const toFolder = (l: gmail_v1.Schema$Label): NormalizedFolder => {
      const typeMap: Record<string, NormalizedFolder['type']> = {
        INBOX: 'inbox', SENT: 'sent', DRAFT: 'drafts', TRASH: 'trash',
        SPAM: 'spam', STARRED: 'starred', IMPORTANT: 'custom',
      };
      return {
        id: l.id!,
        name: l.id!,
        displayName: l.name || l.id!,
        type: typeMap[l.id!] || 'custom',
        unreadCount: l.messagesUnread || 0,
        totalCount: l.messagesTotal || 0,
      };
    };

    return [...mainLabels, ...customLabels].map(toFolder);
  }

  async getMessages(params: {
    folder?: string;
    pageToken?: string;
    pageSize?: number;
    search?: string;
  }): Promise<MessageListResult> {
    const { folder = 'INBOX', pageToken, pageSize = 20, search } = params;
    let q = search || '';
    if (!search && folder) q = `label:${folder}`;

    const listRes = await this.gmail.users.messages.list({
      userId: 'me',
      maxResults: pageSize,
      pageToken: pageToken || undefined,
      q,
    });

    const ids = (listRes.data.messages || []).map(m => m.id!).filter(Boolean);
    const messages = await Promise.all(
      ids.map(id =>
        this.gmail.users.messages.get({ userId: 'me', id, format: 'metadata',
          metadataHeaders: ['From', 'To', 'Subject', 'Date', 'Cc', 'Bcc'] })
          .then(r => gmailMsgToNormalized(r.data, this.accountId))
      )
    );

    return {
      messages,
      nextPageToken: listRes.data.nextPageToken || undefined,
    };
  }

  async getMessage(messageId: string): Promise<NormalizedEmail> {
    const res = await this.gmail.users.messages.get({
      userId: 'me',
      id: messageId,
      format: 'full',
    });
    return gmailMsgToNormalized(res.data, this.accountId);
  }

  async getAttachment(messageId: string, attachmentId: string) {
    const res = await this.gmail.users.messages.attachments.get({
      userId: 'me',
      messageId,
      id: attachmentId,
    });
    const data = Buffer.from(res.data.data || '', 'base64url');
    // Get filename from message
    const msg = await this.gmail.users.messages.get({ userId: 'me', id: messageId, format: 'full' });
    const attachments = msg.data.payload ? extractAttachments(msg.data.payload) : [];
    const att = attachments.find(a => a.id === attachmentId);
    return {
      data,
      filename: att?.filename || 'attachment',
      mimeType: att?.mimeType || 'application/octet-stream',
    };
  }

  async markRead(messageId: string) {
    await this.gmail.users.messages.modify({
      userId: 'me', id: messageId,
      requestBody: { removeLabelIds: ['UNREAD'] },
    });
  }

  async markUnread(messageId: string) {
    await this.gmail.users.messages.modify({
      userId: 'me', id: messageId,
      requestBody: { addLabelIds: ['UNREAD'] },
    });
  }

  async star(messageId: string) {
    await this.gmail.users.messages.modify({
      userId: 'me', id: messageId,
      requestBody: { addLabelIds: ['STARRED'] },
    });
  }

  async unstar(messageId: string) {
    await this.gmail.users.messages.modify({
      userId: 'me', id: messageId,
      requestBody: { removeLabelIds: ['STARRED'] },
    });
  }

  async archive(messageId: string) {
    await this.gmail.users.messages.modify({
      userId: 'me', id: messageId,
      requestBody: { removeLabelIds: ['INBOX'] },
    });
  }

  async deleteMessage(messageId: string) {
    await this.gmail.users.messages.trash({ userId: 'me', id: messageId });
  }
}
