import { NextRequest } from 'next/server';
import connectDB from '@/lib/db';
import Email from '@/models/Email';
import Attachment from '@/models/Attachment';
import { getUserFromRequest } from '@/lib/auth';
import { apiResponse, apiError } from '@/lib/api-helpers';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: RouteContext) {
  try {
    await connectDB();
    const { id } = await params;
    const [email, attachments] = await Promise.all([
      Email.findById(id).populate('candidateId', 'name primaryTechnology status avatarColor jdMatchScore').lean(),
      Attachment.find({ emailId: id }).lean(),
    ]);
    if (!email) return apiError('Email not found', 404);
    // Mark as read
    await Email.findByIdAndUpdate(id, { isRead: true });
    return apiResponse({ email, attachments });
  } catch (err) {
    return apiError('Failed to fetch email', 500, err instanceof Error ? err.message : err);
  }
}
