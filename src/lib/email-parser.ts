/**
 * Email source platform detector
 * Identifies whether an email came from LinkedIn, Indeed, Naukri, etc.
 */

export const PLATFORM_PATTERNS: Record<string, RegExp[]> = {
  LinkedIn: [
    /linkedin\.com/i,
    /jobs-noreply@linkedin\.com/i,
    /talent@linkedin\.com/i,
    /inmail/i,
  ],
  Indeed: [
    /indeed\.com/i,
    /indeed\.co\./i,
    /indeed-jobs/i,
    /noreply@indeed\.com/i,
  ],
  Naukri: [
    /naukri\.com/i,
    /naukri-mail\.com/i,
    /infoedge\.com/i,
  ],
  Monster: [
    /monster\.com/i,
    /monster\.co\./i,
    /jobalert@monster/i,
  ],
  Foundit: [
    /foundit\.in/i,
    /shine\.com/i,
    /monsterindia\.com/i,
  ],
  Glassdoor: [
    /glassdoor\.com/i,
    /noreply@glassdoor/i,
  ],
  AngelList: [
    /angellist\.com/i,
    /wellfound\.com/i,
  ],
  'Company Careers': [
    /careers@/i,
    /recruitment@/i,
    /hr@/i,
    /jobs@/i,
    /hiring@/i,
  ],
  'Employee Referral': [
    /referral/i,
    /referred by/i,
    /employee reference/i,
  ],
};

export function detectSourcePlatform(fromEmail: string, subject: string, body: string): { platform: string; confidence: number } {
  const fullText = `${fromEmail} ${subject} ${body}`.toLowerCase();

  for (const [platform, patterns] of Object.entries(PLATFORM_PATTERNS)) {
    let matches = 0;
    for (const pattern of patterns) {
      if (pattern.test(fullText)) matches++;
    }
    if (matches > 0) {
      const confidence = Math.min(95, 60 + matches * 15);
      return { platform, confidence };
    }
  }

  return { platform: 'Direct Application', confidence: 50 };
}

/**
 * Extract name from email address or display name
 */
export function extractNameFromEmail(displayName: string, email: string): string {
  if (displayName && displayName.trim().length > 1) {
    return displayName.trim().replace(/"/g, '');
  }
  // Extract from email local part
  const localPart = email.split('@')[0];
  return localPart
    .replace(/[._\-+]/g, ' ')
    .replace(/\d+/g, '')
    .trim()
    .split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * Generate a consistent avatar color from a string
 */
export function generateAvatarColor(str: string): string {
  const colors = [
    '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316',
    '#eab308', '#22c55e', '#10b981', '#06b6d4', '#3b82f6',
    '#a855f7', '#14b8a6', '#f59e0b', '#ef4444', '#84cc16',
  ];
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

/**
 * Check if attachment is likely a resume
 */
export function isLikelyResume(filename: string, mimeType: string): boolean {
  const resumeNamePatterns = /resume|cv|curriculum|profile|bio/i;
  const resumeMimeTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'application/rtf',
  ];
  return resumeNamePatterns.test(filename) || resumeMimeTypes.includes(mimeType);
}

/**
 * Check if attachment is likely a cover letter
 */
export function isLikelyCoverLetter(filename: string): boolean {
  return /cover.?letter|covering|cl_|_cl\./i.test(filename);
}

/**
 * Format file size to human-readable
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}
