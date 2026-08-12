import { NextRequest } from 'next/server';
import connectDB from '@/lib/db';
import Interview from '@/models/Interview';
import { getUserFromRequest } from '@/lib/auth';
import { apiResponse, apiError } from '@/lib/api-helpers';

export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const candidateId = searchParams.get('candidateId');
    const status = searchParams.get('status');
    const upcoming = searchParams.get('upcoming') === 'true';
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const query: any = {};
    if (candidateId) query.candidateId = candidateId;
    if (status) query.status = status;
    if (upcoming) query.scheduledAt = { $gte: new Date() };

    const interviews = await Interview.find(query)
      .populate('candidateId', 'name primaryTechnology avatarColor')
      .populate('interviewers', 'name email avatar')
      .populate('scheduledBy', 'name')
      .sort({ scheduledAt: 1 })
      .lean();

    return apiResponse(interviews);
  } catch (err) {
    return apiError('Failed to fetch interviews', 500, err instanceof Error ? err.message : err);
  }
}

export async function POST(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);
  try {
    await connectDB();
    const body = await req.json();
    const interview = await Interview.create({ ...body, scheduledBy: user.userId });
    // Update candidate status
    const CandidateModel = (await import('@/models/Candidate')).default;
    await CandidateModel.findByIdAndUpdate(body.candidateId, { status: 'INTERVIEW_SCHEDULED' });
    return apiResponse(interview, 201);
  } catch (err) {
    return apiError('Failed to create interview', 500, err instanceof Error ? err.message : err);
  }
}
