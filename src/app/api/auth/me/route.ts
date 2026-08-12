import { NextRequest } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import { getUserFromRequest } from '@/lib/auth';
import { apiResponse, apiError } from '@/lib/api-helpers';

// GET /api/auth/me
export async function GET(req: NextRequest) {
  const jwtUser = getUserFromRequest(req);
  if (!jwtUser) return apiError('Unauthorized', 401);

  try {
    await connectDB();
    const user = await User.findById(jwtUser.userId).select('-password');
    if (!user || !user.isActive) return apiError('User not found', 404);
    return apiResponse(user);
  } catch {
    return apiError('Failed to fetch user', 500);
  }
}

// POST /api/auth/logout
export async function POST() {
  const res = apiResponse({ message: 'Logged out' });
  res.cookies.set('auth_token', '', { maxAge: 0 });
  return res;
}
