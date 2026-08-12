import { NextRequest } from 'next/server';
import connectDB from '@/lib/db';
import MailAccount from '@/models/MailAccount';
import { getUserFromRequest } from '@/lib/auth';
import { apiResponse, apiError } from '@/lib/api-helpers';

// GET /api/mail/accounts — list connected mail accounts for current user
export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);

  await connectDB();
  const accounts = await MailAccount.find({ userId: user.userId, isActive: true }).lean();

  return apiResponse(
    accounts.map(a => ({
      id:           a._id.toString(),
      provider:     a.provider,
      emailAddress: a.emailAddress,
      displayName:  a.displayName,
      lastSyncedAt: a.lastSyncedAt,
      createdAt:    a.createdAt,
    }))
  );
}
