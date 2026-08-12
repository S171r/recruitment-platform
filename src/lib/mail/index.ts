import { decrypt } from '@/lib/crypto';
import type { IMailAccount } from '@/models/MailAccount';
import { GmailProvider } from './gmail';
import { OutlookProvider } from './outlook';
import type { MailProvider } from './types';

export * from './types';
export { getGmailAuthUrl, exchangeGmailCode } from './gmail';
export { getOutlookAuthUrl, exchangeOutlookCode } from './outlook';

/**
 * Factory — returns the appropriate MailProvider for a stored account.
 * Decrypts tokens before passing them to the provider.
 */
export function getMailProvider(account: IMailAccount): MailProvider {
  const accessToken  = decrypt(account.encryptedAccessToken);
  const refreshToken = account.encryptedRefreshToken
    ? decrypt(account.encryptedRefreshToken)
    : undefined;
  const accountId = (account._id as { toString(): string }).toString();

  if (account.provider === 'gmail') {
    return new GmailProvider(accessToken, refreshToken, accountId);
  }
  if (account.provider === 'outlook') {
    return new OutlookProvider(accessToken, refreshToken, accountId);
  }
  throw new Error(`Unknown provider: ${account.provider}`);
}
