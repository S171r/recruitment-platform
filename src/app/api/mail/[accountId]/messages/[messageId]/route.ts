import { NextRequest } from 'next/server';
import connectDB from '@/lib/db';
import MailAccount from '@/models/MailAccount';
import { getMailProvider } from '@/lib/mail';
import { getUserFromRequest } from '@/lib/auth';
import { apiResponse, apiError } from '@/lib/api-helpers';
import mongoose from 'mongoose';

type Params = { params: Promise<{ accountId: string; messageId: string }> };

// GET /api/mail/[accountId]/messages/[messageId]
// Returns full message with body and attachments list
export async function GET(req: NextRequest, { params }: Params) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);

  const { accountId, messageId } = await params;
  if (!mongoose.Types.ObjectId.isValid(accountId)) return apiError('Invalid account ID', 400);

  await connectDB();
  const account = await MailAccount.findOne({ _id: accountId, userId: user.userId, isActive: true });
  if (!account) return apiError('Mail account not found', 404);

  try {
    const provider = getMailProvider(account);
    const message  = await provider.getMessage(messageId);
    return apiResponse(message);
  } catch (err) {
    console.error('[Message detail error]', err);
    return apiError('Failed to fetch message', 502);
  }
}

// POST /api/mail/[accountId]/messages/[messageId]
// Body: { action: 'markRead'|'markUnread'|'star'|'unstar'|'archive'|'delete' }
export async function POST(req: NextRequest, { params }: Params) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);

  const { accountId, messageId } = await params;
  if (!mongoose.Types.ObjectId.isValid(accountId)) return apiError('Invalid account ID', 400);

  await connectDB();
  const account = await MailAccount.findOne({ _id: accountId, userId: user.userId, isActive: true });
  if (!account) return apiError('Mail account not found', 404);

  const body = await req.json().catch(() => ({}));
  const action = body?.action as string;

  try {
    const provider = getMailProvider(account);
    switch (action) {
      case 'markRead':   await provider.markRead(messageId);   break;
      case 'markUnread': await provider.markUnread(messageId); break;
      case 'star':       await provider.star(messageId);       break;
      case 'unstar':     await provider.unstar(messageId);     break;
      case 'archive':    await provider.archive(messageId);    break;
      case 'delete':     await provider.deleteMessage(messageId); break;
      default:           return apiError('Unknown action', 400);
    }
    return apiResponse({ success: true, action });
  } catch (err) {
    console.error('[Message action error]', err);
    return apiError('Action failed', 502);
  }
}
