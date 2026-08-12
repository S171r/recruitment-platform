import { NextRequest } from 'next/server';
import connectDB from '@/lib/db';
import { Notification } from '@/models/ActivityLog';
import Candidate from '@/models/Candidate';
import Email from '@/models/Email';
import { getUserFromRequest } from '@/lib/auth';
import { apiResponse, apiError } from '@/lib/api-helpers';

export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);
  try {
    await connectDB();

    // 1. Scan for candidates that lack a "NEW_APPLICATION" notification
    const recentCandidates = await Candidate.find({
      isActive: { $ne: false },
      isDuplicate: { $ne: true }
    }).sort({ createdAt: -1 }).limit(10).lean();

    for (const cand of recentCandidates) {
      const exists = await Notification.findOne({ entityId: cand._id, type: 'NEW_APPLICATION' });
      if (!exists) {
        try {
          await Notification.create({
            userId: '000000000000000000000000',
            type: 'NEW_APPLICATION',
            title: 'New Candidate Application',
            message: `${cand.name} has applied for the ${cand.primaryTechnology || 'Developer'} position.`,
            entityId: cand._id,
            entityType: 'CANDIDATE',
            isRead: false,
            link: `/candidates/${cand._id}`,
            createdAt: cand.createdAt || new Date()
          });
        } catch (e) {
          console.error('[Notification Generator] Failed for candidate:', cand._id, e);
        }
      }
    }

    // 2. Scan for recent emails that lack a notification
    const recentEmails = await Email.find({
      processingStatus: 'DONE'
    }).sort({ receivedAt: -1 }).limit(10).lean();

    for (const email of recentEmails) {
      const exists = await Notification.findOne({ entityId: email._id });
      if (!exists) {
        try {
          // Find candidate info
          let candName = email.fromName || 'Candidate';
          if (email.candidateId) {
            const cand = await Candidate.findById(email.candidateId).lean();
            if (cand) candName = cand.name;
          }
          await Notification.create({
            userId: '000000000000000000000000',
            type: 'SYSTEM',
            title: `New Email from ${candName}`,
            message: email.subject || 'No Subject',
            entityId: email._id,
            entityType: 'EMAIL',
            isRead: false,
            link: email.candidateId ? `/candidates/${email.candidateId}` : '/emails',
            createdAt: email.receivedAt || new Date()
          });
        } catch (e) {
          console.error('[Notification Generator] Failed for email:', email._id, e);
        }
      }
    }

    const notifications = await Notification.find({
      $or: [{ userId: user.userId }, { userId: '000000000000000000000000' }],
    }).sort({ createdAt: -1 }).limit(50).lean();
    const unreadCount = notifications.filter(n => !n.isRead).length;
    return apiResponse({ notifications, unreadCount });
  } catch (err) {
    return apiError('Failed to fetch notifications', 500, err instanceof Error ? err.message : err);
  }
}

export async function PATCH(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);
  try {
    await connectDB();
    let body: any = {};
    try {
      body = await req.json();
    } catch (e) { }
    const { id, markAll } = body;
    if (markAll) {
      await Notification.updateMany({
        $or: [
          { userId: user.userId },
          { userId: '000000000000000000000000' }
        ],
        isRead: false
      }, { isRead: true });
    } else if (id) {
      await Notification.findByIdAndUpdate(id, { isRead: true });
    }
    return apiResponse({ message: 'Updated' });
  } catch (err) {
    return apiError('Failed to update notifications', 500, err instanceof Error ? err.message : err);
  }
}
