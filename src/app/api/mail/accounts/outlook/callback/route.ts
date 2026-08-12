import { NextRequest, NextResponse } from 'next/server';
import { exchangeOutlookCode } from '@/lib/mail/outlook';
import { encrypt } from '@/lib/crypto';
import { verifyToken, getUserFromRequest } from '@/lib/auth';
import connectDB from '@/lib/db';
import MailAccount from '@/models/MailAccount';
import axios from 'axios';

// GET /api/mail/accounts/outlook/callback
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code  = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  if (error) return NextResponse.redirect(`${appUrl}/mail?error=${encodeURIComponent(error)}`);
  if (!code)  return NextResponse.redirect(`${appUrl}/mail?error=no_code`);

  let jwtPayload;
  try {
    const stateData = JSON.parse(Buffer.from(state || '', 'base64').toString());
    jwtPayload = stateData.token ? verifyToken(stateData.token) : null;
  } catch {
    jwtPayload = null;
  }

  if (!jwtPayload) {
    jwtPayload = getUserFromRequest(req);
  }

  if (!jwtPayload) return NextResponse.redirect(`${appUrl}/mail?error=auth_failed`);

  try {
    const tokens = await exchangeOutlookCode(code);

    // Get Microsoft profile
    const profileRes = await axios.get('https://graph.microsoft.com/v1.0/me', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const emailAddress = profileRes.data.mail || profileRes.data.userPrincipalName || '';
    const displayName  = profileRes.data.displayName || '';

    await connectDB();
    const updateData: any = {
      emailAddress,
      displayName,
      encryptedAccessToken:  encrypt(tokens.access_token),
      tokenExpiresAt: new Date(Date.now() + (tokens.expires_in || 3600) * 1000),
      isActive: true,
      lastSyncedAt: new Date(),
    };

    if (tokens.refresh_token) {
      updateData.encryptedRefreshToken = encrypt(tokens.refresh_token);
    }
    if (tokens.scope) {
      updateData.scope = tokens.scope;
    }

    await MailAccount.findOneAndUpdate(
      { userId: jwtPayload.userId, provider: 'outlook' },
      updateData,
      { upsert: true, new: true }
    );

    return NextResponse.redirect(`${appUrl}/mail?connected=outlook`);
  } catch (err) {
    console.error('[Outlook callback error]', err);
    return NextResponse.redirect(`${appUrl}/mail?error=outlook_exchange_failed`);
  }
}
