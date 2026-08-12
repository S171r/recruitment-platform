import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { NextRequest } from 'next/server';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-change-in-production';
const JWT_EXPIRES_IN = '7d';

export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
  name: string;
}

export function signToken(payload: JWTPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function getTokenFromRequest(req: NextRequest): string | null {
  const authHeader = req.headers.get('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  const cookie = req.cookies.get('auth_token');
  return cookie?.value || null;
}

export function getUserFromRequest(req: NextRequest): JWTPayload | null {
  const token = getTokenFromRequest(req);
  if (!token) return null;
  return verifyToken(token);
}

export const ROLE_PERMISSIONS: Record<string, string[]> = {
  ADMIN: ['*'],
  HR_MANAGER: ['read:*', 'write:*', 'delete:candidates', 'delete:jobs'],
  RECRUITER: ['read:*', 'write:candidates', 'write:emails', 'write:notes', 'write:interviews'],
  HIRING_MANAGER: ['read:*', 'write:interviews', 'write:feedback'],
  INTERVIEWER: ['read:candidates', 'read:interviews', 'write:feedback'],
  VIEWER: ['read:candidates', 'read:jobs', 'read:emails'],
};

export function hasPermission(role: string, permission: string): boolean {
  const perms = ROLE_PERMISSIONS[role] || [];
  return perms.includes('*') || perms.includes(permission) || perms.some(p => p.endsWith(':*') && permission.startsWith(p.replace(':*', ':')));
}
