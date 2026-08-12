import { NextRequest, NextResponse } from 'next/server';
import { getOutlookAuthUrl } from '@/lib/mail/outlook';
import { getUserFromRequest, getTokenFromRequest } from '@/lib/auth';
import { apiError } from '@/lib/api-helpers';

// // GET /api/mail/accounts/outlook/connect
// Redirects to Microsoft OAuth consent screen
export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);

  const baseUrl = getOutlookAuthUrl();
  if (!baseUrl) {
    return apiError(
      'Outlook OAuth is not configured. Please set MICROSOFT_CLIENT_ID, MICROSOFT_CLIENT_SECRET, and MICROSOFT_REDIRECT_URI.',
      503
    );
  }

  const token = getTokenFromRequest(req);
  const state = Buffer.from(JSON.stringify({ token })).toString('base64');
  const authUrl = new URL(baseUrl);
  authUrl.searchParams.set('state', state);

  return NextResponse.redirect(authUrl.toString());
}
