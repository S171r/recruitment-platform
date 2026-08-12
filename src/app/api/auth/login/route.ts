import { NextRequest } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import { comparePassword, signToken } from '@/lib/auth';
import { apiResponse, apiError } from '@/lib/api-helpers';

// POST /api/auth/login
export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const { email, password } = await req.json();

    if (!email || !password) return apiError('Email and password are required');

    const user = await User.findOne({ email: email.toLowerCase(), isActive: true }).select('+password');
    if (!user) return apiError('Invalid credentials', 401);

    const valid = await comparePassword(password, user.password);
    if (!valid) return apiError('Invalid credentials', 401);

    await User.findByIdAndUpdate(user._id, { lastLogin: new Date() });

    const token = signToken({ userId: user._id.toString(), email: user.email, role: user.role, name: user.name });

    const response = apiResponse({
      user: { _id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar, department: user.department },
      token,
    });

    response.cookies.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (err) {
    return apiError('Login failed', 500, err instanceof Error ? err.message : err);
  }
}
