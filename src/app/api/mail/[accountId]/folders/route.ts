import { NextRequest } from 'next/server';
import connectDB from '@/lib/db';
import MailAccount from '@/models/MailAccount';
import { getMailProvider } from '@/lib/mail';
import { getUserFromRequest } from '@/lib/auth';
import { apiResponse, apiError } from '@/lib/api-helpers';
import mongoose from 'mongoose';

// GET /api/mail/[accountId]/folders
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

  try {
    const provider = getMailProvider(account);
    const folders  = await provider.getFolders();
    return apiResponse(folders);
  } catch (err) {
    console.error('[Folders error]', err);
    return apiError('Failed to fetch folders', 502);
  }
}
