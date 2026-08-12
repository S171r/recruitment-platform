import { NextRequest } from 'next/server';
import connectDB from '@/lib/db';
import Email from '@/models/Email';
import { getUserFromRequest } from '@/lib/auth';
import { apiResponse, apiError, parseQueryParams } from '@/lib/api-helpers';

export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);
  try {
    await connectDB();
    const { page, limit, search, sortOrder } = parseQueryParams(req.url);
    const { searchParams } = new URL(req.url);
    const platform = searchParams.get('platform') || '';
    const hasResume = searchParams.get('hasResume');

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const query: any = {};
    if (search) query.$or = [
      { subject: { $regex: search, $options: 'i' } },
      { fromEmail: { $regex: search, $options: 'i' } },
      { fromName: { $regex: search, $options: 'i' } },
    ];
    if (platform) query.sourcePlatform = platform;
    if (hasResume === 'true') query.hasResume = true;

    const total = await Email.countDocuments(query);
    const emails = await Email.find(query)
      .populate('candidateId', 'name primaryTechnology status avatarColor')
      .sort({ receivedAt: -1 } as Record<string, 1 | -1>)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return apiResponse({ emails, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    return apiError('Failed to fetch emails', 500, err instanceof Error ? err.message : err);
  }
}
