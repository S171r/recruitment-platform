import { NextRequest } from 'next/server';
import connectDB from '@/lib/db';
import { RecruiterNote } from '@/models/ActivityLog';
import ActivityLog from '@/models/ActivityLog';
import { getUserFromRequest } from '@/lib/auth';
import { apiResponse, apiError } from '@/lib/api-helpers';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: RouteContext) {
  try {
    await connectDB();
    const { id } = await params;
    const notes = await RecruiterNote.find({ candidateId: id }).sort({ createdAt: -1 }).lean();
    return apiResponse(notes);
  } catch (err) {
    return apiError('Failed to fetch notes', 500, err instanceof Error ? err.message : err);
  }
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);
  try {
    await connectDB();
    const { id } = await params;
    const { content, isPrivate } = await req.json();
    if (!content?.trim()) return apiError('Content is required');

    const note = await RecruiterNote.create({
      candidateId: id,
      authorId: user.userId,
      authorName: user.name,
      content: content.trim(),
      isPrivate: isPrivate || false,
    });

    await ActivityLog.create({
      entityType: 'CANDIDATE',
      entityId: id,
      action: 'NOTE_ADDED',
      description: `Note added by ${user.name}`,
      performedBy: user.userId,
      performedByName: user.name,
    });

    return apiResponse(note, 201);
  } catch (err) {
    return apiError('Failed to create note', 500, err instanceof Error ? err.message : err);
  }
}
