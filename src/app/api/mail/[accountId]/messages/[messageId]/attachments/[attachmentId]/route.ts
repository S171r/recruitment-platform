import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import MailAccount from '@/models/MailAccount';
import { getMailProvider } from '@/lib/mail';
import { getUserFromRequest } from '@/lib/auth';
import { apiError } from '@/lib/api-helpers';
import mongoose from 'mongoose';
import path from 'path';

type Params = { params: Promise<{ accountId: string; messageId: string; attachmentId: string }> };

// GET /api/mail/[accountId]/messages/[messageId]/attachments/[attachmentId]
// Securely proxies attachment download — tokens NEVER exposed to frontend
export async function GET(req: NextRequest, { params }: Params) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);

  const { accountId, messageId, attachmentId } = await params;
  if (!mongoose.Types.ObjectId.isValid(accountId)) return apiError('Invalid account ID', 400);

  // Sanitize attachmentId — prevent path traversal
  const safeAttachmentId = attachmentId.replace(/[^a-zA-Z0-9_\-=]/g, '');
  if (!safeAttachmentId) return apiError('Invalid attachment ID', 400);

  await connectDB();
  const account = await MailAccount.findOne({ _id: accountId, userId: user.userId, isActive: true });
  if (!account) return apiError('Mail account not found', 404);

  try {
    const provider = getMailProvider(account);
    const { data, filename, mimeType } = await provider.getAttachment(messageId, safeAttachmentId);

    // Sanitize filename — prevent directory traversal
    const safeFilename = path.basename(filename).replace(/[<>:"/\\|?*]/g, '_');

    // Force download for non-previewable types
    const previewableMimeTypes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
      'application/pdf', 'text/plain',
    ];
    const disposition = previewableMimeTypes.includes(mimeType)
      ? `inline; filename="${safeFilename}"`
      : `attachment; filename="${safeFilename}"`;

    return new NextResponse(new Uint8Array(data), {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Content-Disposition': disposition,
        'Content-Length': String(data.length),
        'Cache-Control': 'private, max-age=300',
        // Security headers
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'",
      },
    });
  } catch (err) {
    console.error('[Attachment error]', err);
    return apiError('Failed to retrieve attachment', 502);
  }
}
