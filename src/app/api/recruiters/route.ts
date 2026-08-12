import { NextRequest } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import { getUserFromRequest } from '@/lib/auth';
import { apiResponse, apiError } from '@/lib/api-helpers';

export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const role = searchParams.get('role');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const query: any = { isActive: true };
    if (role) query.role = role;
    const users = await User.find(query).select('-password').lean();
    return apiResponse(users);
  } catch (err) {
    return apiError('Failed to fetch users', 500, err instanceof Error ? err.message : err);
  }
}

export async function PATCH(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user || user.role !== 'ADMIN') return apiError('Forbidden', 403);
  try {
    await connectDB();
    const { id, ...updates } = await req.json();
    delete updates.password; // never update password via this endpoint
    const updated = await User.findByIdAndUpdate(id, updates, { new: true }).select('-password');
    return apiResponse(updated);
  } catch (err) {
    return apiError('Failed to update user', 500, err instanceof Error ? err.message : err);
  }
}
