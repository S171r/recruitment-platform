import { NextRequest, NextResponse } from 'next/server';
import { exchangeGmailCode, buildGmailOAuthClient } from '@/lib/mail/gmail';
import { encrypt } from '@/lib/crypto';
import { verifyToken, getUserFromRequest } from '@/lib/auth';
import connectDB from '@/lib/db';
import MailAccount from '@/models/MailAccount';
import { google } from 'googleapis';

// GET /api/mail/accounts/gmail/callback
// Handles Google OAuth callback, exchanges code for tokens, stores securely
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code  = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  if (error) {
    return NextResponse.redirect(`${appUrl}/mail?error=${encodeURIComponent(error)}`);
  }
  if (!code) {
    return NextResponse.redirect(`${appUrl}/mail?error=no_code`);
  }

  // Recover JWT from state, fallback to request cookie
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

  if (!jwtPayload) {
    return NextResponse.redirect(`${appUrl}/mail?error=auth_failed`);
  }

  try {
    const tokens = await exchangeGmailCode(code);

    // Get user's email from Google
    const client = buildGmailOAuthClient()!;
    client.setCredentials(tokens);
    const oauth2 = google.oauth2({ version: 'v2', auth: client });
    const userInfo = await oauth2.userinfo.get();
    const emailAddress = userInfo.data.email || '';
    const displayName  = userInfo.data.name  || '';

    await connectDB();

    // Upsert — one Gmail account per user
    const updateData: any = {
      emailAddress,
      displayName,
      encryptedAccessToken:  encrypt(tokens.access_token!),
      isActive: true,
      lastSyncedAt: new Date(),
    };

    if (tokens.refresh_token) {
      updateData.encryptedRefreshToken = encrypt(tokens.refresh_token);
    }
    if (tokens.expiry_date) {
      updateData.tokenExpiresAt = new Date(tokens.expiry_date);
    }
    if (tokens.scope) {
      updateData.scope = tokens.scope;
    }

    await MailAccount.findOneAndUpdate(
      { userId: jwtPayload.userId, provider: 'gmail' },
      updateData,
      { upsert: true, new: true }
    );

    return NextResponse.redirect(`${appUrl}/mail?connected=gmail`);
  } catch (err) {
    console.error('[Gmail callback error]', err);
    return NextResponse.redirect(`${appUrl}/mail?error=gmail_exchange_failed`);
  }
}
