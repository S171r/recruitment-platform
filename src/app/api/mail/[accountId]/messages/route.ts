import { NextRequest } from 'next/server';
import connectDB from '@/lib/db';
import MailAccount from '@/models/MailAccount';
import { getMailProvider } from '@/lib/mail';
import { getUserFromRequest } from '@/lib/auth';
import { apiResponse, apiError } from '@/lib/api-helpers';
import mongoose from 'mongoose';

// GET /api/mail/[accountId]/messages
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ accountId: string }> }
) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);

  const { accountId } = await params;
  if (!mongoose.Types.ObjectId.isValid(accountId)) return apiError('Invalid account ID', 400);

  await connectDB();
  const account = await MailAccount.findOne({ _id: accountId, userId: user.userId, isActive: true });
  if (!account) return apiError('Mail account not found', 404);

  const { searchParams } = new URL(req.url);
  const folder    = searchParams.get('folder')    || 'INBOX';
  const pageToken = searchParams.get('pageToken') || undefined;
  const pageSize  = Math.min(parseInt(searchParams.get('pageSize') || '25'), 50);
  const search    = searchParams.get('search')    || undefined;

  try {
    const provider = getMailProvider(account);
    const result   = await provider.getMessages({ folder, pageToken, pageSize, search });

    // Update lastSyncedAt
    await MailAccount.updateOne({ _id: accountId }, { lastSyncedAt: new Date() });

    return apiResponse(result);
  } catch (err) {
    console.error('[Messages error]', err);
    return apiError('Failed to fetch messages', 502);
  }
}
