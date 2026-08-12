import { NextRequest } from 'next/server';
import connectDB from '@/lib/db';
import Candidate from '@/models/Candidate';
import Email from '@/models/Email';
import Interview from '@/models/Interview';
import ActivityLog from '@/models/ActivityLog';
import Job from '@/models/Job';
import User from '@/models/User';
import { getUserFromRequest } from '@/lib/auth';
import { apiResponse, apiError } from '@/lib/api-helpers';

// GET /api/dashboard — aggregate KPIs and chart data
export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);

  try {
    await connectDB();
    
    // Prevent Webpack tree-shaking of models needed for populate
    const _jobModel = Job;
    const _userModel = User;

    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [
      totalCandidates,
      todayApplications,
      pendingReviews,
      shortlisted,
      rejected,
      interviewScheduled,
      offerSent,
      hired,
      recentCandidates,
      recentEmails,
      upcomingInterviews,
      recentActivities,
      techDistribution,
      monthlyTrend,
      statusDistribution,
    ] = await Promise.all([
      Candidate.countDocuments({ isActive: { $ne: false }, isDuplicate: { $ne: true } }),
      Candidate.countDocuments({ isActive: { $ne: false }, isDuplicate: { $ne: true }, $or: [ { createdAt: { $gte: startOfDay } }, { createdAt: { $gte: startOfDay.toISOString() } }, { receivedAt: { $gte: startOfDay } }, { receivedAt: { $gte: startOfDay.toISOString() } } ] }),
      // ── KPI counts: use AI recommendation OR manual status (whichever is set) ──
      // Under Review = manual status UNDER_REVIEW OR AI recommendation REVIEW_LATER
      Candidate.countDocuments({ isActive: { $ne: false }, isDuplicate: { $ne: true }, $or: [{ status: 'UNDER_REVIEW' }, { recommendation: 'REVIEW_LATER' }] }),
      // Shortlisted = manual status SHORTLISTED OR AI recommendation SHORTLIST
      Candidate.countDocuments({ isActive: { $ne: false }, isDuplicate: { $ne: true }, $or: [{ status: 'SHORTLISTED' }, { recommendation: 'SHORTLIST' }] }),
      // Rejected = manual status REJECTED OR AI recommendation REJECT
      Candidate.countDocuments({ isActive: { $ne: false }, isDuplicate: { $ne: true }, $or: [{ status: 'REJECTED' }, { recommendation: 'REJECT' }] }),
      // Interviews/Offers/Hired remain manual workflow stages
      Candidate.countDocuments({ isActive: { $ne: false }, isDuplicate: { $ne: true }, status: 'INTERVIEW_SCHEDULED' }),
      Candidate.countDocuments({ isActive: { $ne: false }, isDuplicate: { $ne: true }, status: 'OFFER_SENT' }),
      Candidate.countDocuments({ isActive: { $ne: false }, isDuplicate: { $ne: true }, status: 'HIRED' }),
      // Recent candidates with their AI scores
      Candidate.find({ isActive: { $ne: false }, isDuplicate: { $ne: true } })
        .sort({ _id: -1 })
        .limit(10)
        .populate('assignedRecruiter', 'name')
        .populate('appliedJob', 'title')
        .lean(),
      // Recent emails
      Email.find().sort({ receivedAt: -1 }).limit(8).lean(),
      // Upcoming interviews
      Interview.find({ scheduledAt: { $gte: now }, status: { $in: ['SCHEDULED', 'CONFIRMED'] } })
        .populate('candidateId', 'name primaryTechnology avatarColor')
        .sort({ scheduledAt: 1 })
        .limit(5)
        .lean(),
      // Recent activity feed
      ActivityLog.find().sort({ createdAt: -1 }).limit(15).lean(),
      // Technology distribution (donut chart)
      Candidate.aggregate([
        { $match: { isActive: { $ne: false }, isDuplicate: { $ne: true } } },
        {
          $group: {
            _id: { $ifNull: ['$technologyCategory', { $ifNull: ['$category', 'Other'] }] },
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      // Monthly trend (last 6 months)
      Candidate.aggregate([
        {
          $project: {
            isActive: 1,
            isDuplicate: 1,
            status: 1,
            date: { $toDate: { $ifNull: ['$createdAt', { $ifNull: ['$receivedAt', '$_id'] }] } }
          }
        },
        { $match: { isActive: { $ne: false }, isDuplicate: { $ne: true }, $or: [ { date: { $gte: sixMonthsAgo } }, { date: { $gte: sixMonthsAgo.toISOString() } } ] } },
        {
          $group: {
            _id: { year: { $year: '$date' }, month: { $month: '$date' } },
            total: { $sum: 1 },
            shortlisted: { $sum: { $cond: [{ $or: [{ $in: ['$status', ['SHORTLISTED', 'Shortlisted']] }, { $eq: ['$recommendation', 'SHORTLIST'] }] }, 1, 0] } },
            hired: { $sum: { $cond: [{ $in: ['$status', ['HIRED', 'Hired']] }, 1, 0] } },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      // Status distribution (funnel)
      Candidate.aggregate([
        { $match: { isActive: { $ne: false }, isDuplicate: { $ne: true } } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    // Recent applications this month for growth %
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthCandidates = await Candidate.countDocuments({
      isActive: true,
      $or: [
        { createdAt: { $gte: lastMonthStart, $lt: startOfMonth } },
        { createdAt: { $gte: lastMonthStart.toISOString(), $lt: startOfMonth.toISOString() } },
        { receivedAt: { $gte: lastMonthStart, $lt: startOfMonth } },
        { receivedAt: { $gte: lastMonthStart.toISOString(), $lt: startOfMonth.toISOString() } }
      ]
    });
    const monthlyGrowth = lastMonthCandidates
      ? Math.round(((totalCandidates - lastMonthCandidates) / lastMonthCandidates) * 100)
      : 0;

    return apiResponse({
      kpis: {
        totalCandidates,
        todayApplications,
        pendingReviews,
        shortlisted,
        rejected,
        interviewScheduled,
        offerSent,
        hired,
        monthlyGrowth,
      },
      charts: {
        techDistribution: techDistribution.map(t => ({ name: t._id, value: t.count })),
        monthlyTrend: monthlyTrend.map(m => ({
          month: `${m._id.year}-${String(m._id.month).padStart(2, '0')}`,
          total: m.total,
          shortlisted: m.shortlisted,
          hired: m.hired,
        })),
        statusDistribution: statusDistribution.map(s => ({ name: s._id, value: s.count })),
        hiringFunnel: [
          { stage: 'Applications', count: totalCandidates },
          { stage: 'Under Review', count: pendingReviews },
          { stage: 'Shortlisted', count: shortlisted },
          { stage: 'Interviews', count: interviewScheduled },
          { stage: 'Offers', count: offerSent },
          { stage: 'Hired', count: hired },
        ],
      },
      recentCandidates: recentCandidates.map(c => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const raw = c as any;
        const score = raw.jdMatchScore !== undefined ? raw.jdMatchScore : (raw.categoryScores?.[raw.category] || 0);
        return {
          ...c,
          name: raw.name || raw.candidateName || 'Unknown',
          primaryTechnology: raw.primaryTechnology || raw.category || 'Other',
          technologyCategory: raw.technologyCategory || raw.category || 'Other',
          skills: raw.skills?.length ? raw.skills : (raw.matchedSkills || []),
          status: raw.status ? raw.status.toUpperCase() : 'NEW',
          jdMatchScore: score,
        };
      }),
      recentEmails,
      upcomingInterviews,
      recentActivities,
    });
  } catch (err) {
    return apiError('Dashboard data fetch failed', 500, err instanceof Error ? err.message : err);
  }
}
