import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from './auth';

export type ApiHandler = (req: NextRequest, context: { params: Record<string, string> }) => Promise<NextResponse>;

export function apiResponse<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ success: true, data }, { status });
}

export function apiError(message: string, status = 400, details?: unknown): NextResponse {
  return NextResponse.json({ success: false, error: message, details }, { status });
}

export function paginate<T>(items: T[], page: number, limit: number): {
  data: T[];
  pagination: { page: number; limit: number; total: number; pages: number };
} {
  const total = items.length;
  const pages = Math.ceil(total / limit);
  const data = items.slice((page - 1) * limit, page * limit);
  return { data, pagination: { page, limit, total, pages } };
}

export function parseQueryParams(url: string) {
  const { searchParams } = new URL(url);
  return {
    page: parseInt(searchParams.get('page') || '1'),
    limit: Math.min(parseInt(searchParams.get('limit') || '20'), 100),
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    technology: searchParams.get('technology') || '',
    recommendation: searchParams.get('recommendation') || '',
    recruiter: searchParams.get('recruiter') || '',
    sortBy: searchParams.get('sortBy') || 'createdAt',
    sortOrder: searchParams.get('sortOrder') === 'asc' ? 1 : -1,
    dateFrom: searchParams.get('dateFrom') || '',
    dateTo: searchParams.get('dateTo') || '',
  };
}

export function withAuth(handler: ApiHandler, requiredRole?: string[]): ApiHandler {
  return async (req: NextRequest, context) => {
    const user = getUserFromRequest(req);
    if (!user) return apiError('Unauthorized', 401);
    if (requiredRole && !requiredRole.includes(user.role)) {
      return apiError('Forbidden', 403);
    }
    return handler(req, context);
  };
}
