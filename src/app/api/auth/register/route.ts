import { NextRequest } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import { hashPassword, comparePassword, signToken } from '@/lib/auth';
import { apiResponse, apiError } from '@/lib/api-helpers';

// POST /api/auth/register
export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const { name, email, password, role } = body;

    if (!name || !email || !password) {
      return apiError('Name, email, and password are required');
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return apiError('Email already registered', 409);

    const hashed = await hashPassword(password);
    const user = await User.create({ name, email: email.toLowerCase(), password: hashed, role: role || 'RECRUITER' });

    const token = signToken({ userId: user._id.toString(), email: user.email, role: user.role, name: user.name });
    const { password: _pw, ...userObj } = user.toObject();
    void _pw;

    return apiResponse({ user: userObj, token }, 201);
  } catch (err) {
    return apiError('Registration failed', 500, err instanceof Error ? err.message : err);
  }
}
