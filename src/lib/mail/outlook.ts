import axios from 'axios';
import type {
  MailProvider, NormalizedEmail, NormalizedFolder,
  NormalizedAttachment, MessageListResult, NormalizedSender,
} from './types';
import connectDB from '@/lib/db';
import MailAccount from '@/models/MailAccount';
import { encrypt } from '@/lib/crypto';

const GRAPH_BASE = 'https://graph.microsoft.com/v1.0';

const OUTLOOK_SCOPES = [
  'openid', 'profile', 'email', 'offline_access',
  'https://graph.microsoft.com/Mail.ReadWrite',
].join(' ');

export function getOutlookAuthUrl(): string | null {
  const clientId    = process.env.MICROSOFT_CLIENT_ID;
  const redirectUri = process.env.MICROSOFT_REDIRECT_URI;
  if (!clientId || !redirectUri) return null;
  const params = new URLSearchParams({
    client_id:     clientId,
    response_type: 'code',
    redirect_uri:  redirectUri,
    scope:         OUTLOOK_SCOPES,
    response_mode: 'query',
    prompt:        'consent',
  });
  return `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?${params}`;
}

export async function exchangeOutlookCode(code: string) {
  const clientId     = process.env.MICROSOFT_CLIENT_ID;
  const clientSecret = process.env.MICROSOFT_CLIENT_SECRET;
  const redirectUri  = process.env.MICROSOFT_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) throw new Error('Outlook OAuth not configured');

  const body = new URLSearchParams({
    client_id:     clientId,
    client_secret: clientSecret,
    code,
    redirect_uri:  redirectUri,
    grant_type:    'authorization_code',
    scope:         OUTLOOK_SCOPES,
  });

  const res = await axios.post(
    'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    body.toString(),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
  );
  return res.data as {
    access_token:  string;
    refresh_token: string;
    expires_in:    number;
    scope:         string;
  };
}

async function refreshOutlookToken(refreshToken: string): Promise<string> {
  const clientId     = process.env.MICROSOFT_CLIENT_ID;
  const clientSecret = process.env.MICROSOFT_CLIENT_SECRET;
  const redirectUri  = process.env.MICROSOFT_REDIRECT_URI;
  const body = new URLSearchParams({
    client_id: clientId!, client_secret: clientSecret!,
    refresh_token: refreshToken, grant_type: 'refresh_token',
    redirect_uri: redirectUri!, scope: OUTLOOK_SCOPES,
  });
  const res = await axios.post(
    'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    body.toString(),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
  );
  return res.data.access_token;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function parseRecipients(list?: { emailAddress?: { name?: string; address?: string } }[]): NormalizedSender[] {
  if (!list) return [];
  return list.map(r => ({
    name:  r.emailAddress?.name || r.emailAddress?.address || '',
    email: r.emailAddress?.address || '',
  }));
}

function mapFolder(f: { id: string; displayName: string; unreadItemCount: number; totalItemCount: number }): NormalizedFolder {
  const d = f.displayName.toLowerCase();
  const typeMap: Record<string, NormalizedFolder['type']> = {
    inbox: 'inbox', 'sent items': 'sent', drafts: 'drafts',
    'deleted items': 'trash', 'junk email': 'spam', archive: 'archive',
  };
  return {
    id: f.id,
    name: f.id,
    displayName: f.displayName,
    type: typeMap[d] || 'custom',
    unreadCount: f.unreadItemCount || 0,
    totalCount: f.totalItemCount || 0,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapMessage(m: any, accountId: string): NormalizedEmail {
  const attachments: NormalizedAttachment[] = (m.attachments || []).map(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (a: any) => ({
      id: a.id,
      filename: a.name || 'attachment',
      mimeType: a.contentType || 'application/octet-stream',
      size: a.size || 0,
    })
  );

  return {
    id: m.id,
    conversationId: m.conversationId,
    provider: 'outlook',
    accountId,
    sender: {
      name:  m.from?.emailAddress?.name  || '',
      email: m.from?.emailAddress?.address || '',
    },
    recipients: parseRecipients(m.toRecipients),
    cc:          parseRecipients(m.ccRecipients),
    bcc:         parseRecipients(m.bccRecipients),
    subject:    m.subject || '(No Subject)',
    bodyText:   m.body?.contentType === 'text' ? m.body?.content : undefined,
    bodyHtml:   m.body?.contentType === 'html' ? m.body?.content : undefined,
    preview:    m.bodyPreview || '',
    receivedAt: m.receivedDateTime || new Date().toISOString(),
    isRead:     m.isRead || false,
    isStarred:  m.flag?.flagStatus === 'flagged',
    hasAttachments: m.hasAttachments || false,
    attachments,
    labels:     m.categories || [],
    importance: m.importance === 'high' ? 'high' : m.importance === 'low' ? 'low' : 'normal',
    folder:     'inbox',
  };
}

// ─── OutlookProvider ────────────────────────────────────────────────────────

export class OutlookProvider implements MailProvider {
  private token: string;
  private refreshToken?: string;
  private accountId: string;

  constructor(accessToken: string, refreshToken: string | undefined, accountId: string) {
    this.token = accessToken;
    this.refreshToken = refreshToken;
    this.accountId = accountId;
  }

  private async execute<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.status === 401 && this.refreshToken) {
        try {
          this.token = await refreshOutlookToken(this.refreshToken);
          await connectDB();
          await MailAccount.updateOne(
            { _id: this.accountId },
            {
              encryptedAccessToken: encrypt(this.token),
              lastSyncedAt: new Date(),
            }
          );
        } catch (refreshErr) {
          console.error('[Outlook] Token refresh or database write failed:', refreshErr);
        }
        return await fn();
      }
      throw err;
    }
  }

  private async get<T>(path: string, params?: Record<string, string>): Promise<T> {
    return this.execute(async () => {
      const res = await axios.get(`${GRAPH_BASE}${path}`, {
        headers: { Authorization: `Bearer ${this.token}` },
        params,
      });
      return res.data;
    });
  }

  private async patch(path: string, body: unknown): Promise<void> {
    return this.execute(async () => {
      await axios.patch(`${GRAPH_BASE}${path}`, body, {
        headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json' },
      });
    });
  }

  private async post(path: string, body?: unknown): Promise<void> {
    return this.execute(async () => {
      await axios.post(`${GRAPH_BASE}${path}`, body, {
        headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json' },
      });
    });
  }

  private async del(path: string): Promise<void> {
    return this.execute(async () => {
      await axios.delete(`${GRAPH_BASE}${path}`, {
        headers: { Authorization: `Bearer ${this.token}` },
      });
    });
  }

  async getFolders(): Promise<NormalizedFolder[]> {
    const data = await this.get<{ value: unknown[] }>('/me/mailFolders', { $top: '25' });
    return (data.value as Parameters<typeof mapFolder>[0][]).map(mapFolder);
  }

  async getMessages(params: {
    folder?: string;
    pageToken?: string;
    pageSize?: number;
    search?: string;
  }): Promise<MessageListResult> {
    const { folder = 'inbox', pageSize = 20, pageToken, search } = params;
    const qparams: Record<string, string> = {
      $top:     String(pageSize),
      $select:  'id,subject,from,toRecipients,ccRecipients,receivedDateTime,isRead,bodyPreview,hasAttachments,flag,importance,categories,conversationId',
      $orderby: 'receivedDateTime desc',
    };
    if (pageToken) qparams['$skip'] = pageToken;
    if (search)    qparams['$search'] = `"${search}"`;

    let path = `/me/mailFolders/${folder}/messages`;
    if (search) path = `/me/messages`;

    const data = await this.get<{ value: unknown[]; '@odata.nextLink'?: string }>(path, qparams);
    const messages = (data.value as Parameters<typeof mapMessage>[0][]).map(m => mapMessage(m, this.accountId));
    const nextLink = data['@odata.nextLink'];
    let nextToken: string | undefined;
    if (nextLink) {
      const u = new URL(nextLink);
      nextToken = u.searchParams.get('$skip') || undefined;
    }
    return { messages, nextPageToken: nextToken };
  }

  async getMessage(messageId: string): Promise<NormalizedEmail> {
    const msg = await this.get<unknown>(
      `/me/messages/${messageId}`,
      { $expand: 'attachments', $select: 'id,subject,from,toRecipients,ccRecipients,bccRecipients,receivedDateTime,isRead,body,hasAttachments,attachments,flag,importance,categories,conversationId' }
    );
    return mapMessage(msg, this.accountId);
  }

  async getAttachment(messageId: string, attachmentId: string) {
    const res = await this.get<{ name: string; contentType: string; contentBytes: string }>(
      `/me/messages/${messageId}/attachments/${attachmentId}`
    );
    return {
      data: Buffer.from(res.contentBytes, 'base64'),
      filename: res.name || 'attachment',
      mimeType: res.contentType || 'application/octet-stream',
    };
  }

  async markRead(messageId: string)   { await this.patch(`/me/messages/${messageId}`, { isRead: true  }); }
  async markUnread(messageId: string) { await this.patch(`/me/messages/${messageId}`, { isRead: false }); }
  async star(messageId: string)       { await this.patch(`/me/messages/${messageId}`, { flag: { flagStatus: 'flagged' } }); }
  async unstar(messageId: string)     { await this.patch(`/me/messages/${messageId}`, { flag: { flagStatus: 'notFlagged' } }); }

  async archive(messageId: string) {
    const folders = await this.getFolders();
    const archive = folders.find(f => f.type === 'archive');
    if (archive) {
      await this.post(`/me/messages/${messageId}/move`, { destinationId: archive.id });
    }
  }

  async deleteMessage(messageId: string) {
    await this.del(`/me/messages/${messageId}`);
  }
}
