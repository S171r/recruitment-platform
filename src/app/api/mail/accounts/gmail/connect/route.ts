import { NextRequest, NextResponse } from 'next/server';
import { getGmailAuthUrl } from '@/lib/mail/gmail';
import { getUserFromRequest, getTokenFromRequest } from '@/lib/auth';
import { apiError } from '@/lib/api-helpers';

// GET /api/mail/accounts/gmail/connect
// Redirects to Google OAuth consent screen
export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);

  const url = getGmailAuthUrl();
  if (!url) {
    return apiError(
      'Gmail OAuth is not configured. Please set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI.',
      503
    );
  }

  // Embed the app JWT in the OAuth state so we can re-auth the user in the callback
  const token = getTokenFromRequest(req);
  const state = Buffer.from(JSON.stringify({ token })).toString('base64');
  const authUrl = new URL(url);
  authUrl.searchParams.set('state', state);

  return NextResponse.redirect(authUrl.toString());
}
