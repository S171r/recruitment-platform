import { NextRequest } from 'next/server';
import connectDB from '@/lib/db';
import MailAccount from '@/models/MailAccount';
import { getUserFromRequest } from '@/lib/auth';
import { apiResponse, apiError } from '@/lib/api-helpers';
import mongoose from 'mongoose';

// DELETE /api/mail/accounts/[accountId]/disconnect
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ accountId: string }> }
) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);

  const { accountId } = await params;
  if (!mongoose.Types.ObjectId.isValid(accountId)) return apiError('Invalid account ID', 400);

  await connectDB();
  const account = await MailAccount.findOne({ _id: accountId, userId: user.userId });
  if (!account) return apiError('Account not found', 404);

  await MailAccount.deleteOne({ _id: accountId });
  return apiResponse({ disconnected: true });
}
