import { NextRequest } from 'next/server';
import connectDB from '@/lib/db';
import Candidate from '@/models/Candidate';
import Email from '@/models/Email';
import Attachment from '@/models/Attachment';
import { getUserFromRequest } from '@/lib/auth';
import { apiResponse, apiError, parseQueryParams } from '@/lib/api-helpers';
import mongoose from 'mongoose';

// GET /api/candidates — paginated list with filters
export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);

  try {
    await connectDB();

    // Auto-heal/Deduplicate: Find if there are multiple active candidates with the same email
    try {
      const duplicateGroups = await Candidate.aggregate([
        { $match: { isActive: { $ne: false }, isDuplicate: { $ne: true } } },
        { $group: { _id: "$email", count: { $sum: 1 }, ids: { $push: "$_id" } } },
        { $match: { count: { $gt: 1 } } }
      ]);
      
      if (duplicateGroups.length > 0) {
        for (const group of duplicateGroups) {
          if (!group._id) continue;
          // Find all these candidates sorted by createdAt ascending
          const dupCandidates = await Candidate.find({ _id: { $in: group.ids } })
            .sort({ createdAt: 1 })
            .lean();
          
          if (dupCandidates.length > 1) {
            const primary = dupCandidates[0];
            const primaryName = (primary.name || '').trim().toLowerCase();
            const secondaryDuplicates = dupCandidates.slice(1).filter(c => {
              const cName = (c.name || '').trim().toLowerCase();
              return cName === primaryName || !cName || !primaryName;
            });

            if (secondaryDuplicates.length > 0) {
              const secondaryIds = secondaryDuplicates.map(c => c._id);
              
              // Mark secondary candidates as duplicates
              await Candidate.updateMany(
                { _id: { $in: secondaryIds } },
                { $set: { isDuplicate: true, duplicateOf: primary._id } }
              );
              
              // Move/link their emails and attachments to the primary candidate!
              await Promise.all([
                Email.updateMany(
                  { candidateId: { $in: secondaryIds } },
                  { $set: { candidateId: primary._id } }
                ),
                Attachment.updateMany(
                  { candidateId: { $in: secondaryIds } },
                  { $set: { candidateId: primary._id } }
                )
              ]);
              
              console.log(`[Deduplication] Merged ${secondaryIds.length} duplicates into primary candidate ${primary.name} (${group._id})`);
            }
          }
        }
      }
    } catch (e) {
      console.error('[Candidates GET Auto-Deduplication] Failed:', e);
    }

    const params = parseQueryParams(req.url);
    const { page, limit, search, status, technology, recommendation, recruiter, sortBy, sortOrder, dateFrom, dateTo } = params;

    // Build query
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const query: any = { isActive: { $ne: false }, isDuplicate: { $ne: true } };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { currentCompany: { $regex: search, $options: 'i' } },
        { primaryTechnology: { $regex: search, $options: 'i' } },
        { skills: { $in: [new RegExp(search, 'i')] } },
      ];
    }
    if (status) query.status = status;
    if (technology) {
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { technologyCategory: technology },
          { category: technology }
        ]
      });
    }
    if (recommendation) query.recommendation = recommendation;
    if (recruiter) query.assignedRecruiter = new mongoose.Types.ObjectId(recruiter);
    if (dateFrom || dateTo) {
      const dateFilters: any[] = [];
      if (dateFrom) {
        const df = new Date(dateFrom);
        dateFilters.push({ createdAt: { $gte: df } });
        dateFilters.push({ createdAt: { $gte: df.toISOString() } });
        dateFilters.push({ receivedAt: { $gte: df } });
        dateFilters.push({ receivedAt: { $gte: df.toISOString() } });
      }
      if (dateTo) {
        const dt = new Date(dateTo);
        dateFilters.push({ createdAt: { $lte: dt } });
        dateFilters.push({ createdAt: { $lte: dt.toISOString() } });
        dateFilters.push({ receivedAt: { $lte: dt } });
        dateFilters.push({ receivedAt: { $lte: dt.toISOString() } });
      }
      if (dateFilters.length > 0) {
        query.$and = query.$and || [];
        query.$and.push({ $or: dateFilters });
      }
    }

    const total = await Candidate.countDocuments(query);
    const candidates = await Candidate.find(query)
      .populate('assignedRecruiter', 'name email avatar')
      .populate('appliedJob', 'title department')
      .sort({ [sortBy]: String(sortOrder) === 'desc' ? -1 : 1 } as Record<string, 1 | -1>)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    const normalizedCandidates = candidates.map(c => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const raw = c as any;
      const primaryTech = raw.primaryTechnology || raw.category || 'Other';
      const score = raw.jdMatchScore !== undefined ? raw.jdMatchScore : (raw.categoryScores?.[raw.category] || 0);
      const rec = raw.recommendation || (score >= 70 ? 'SHORTLIST' : score >= 40 ? 'REVIEW_LATER' : 'REJECT');
      return {
        ...c,
        name: raw.name || raw.candidateName || 'Unknown',
        primaryTechnology: primaryTech,
        technologyCategory: raw.technologyCategory || raw.category || 'Other',
        skills: raw.skills?.length ? raw.skills : (raw.matchedSkills || []),
        status: (raw.status ? raw.status.toUpperCase() : 'NEW') as any,
        recommendation: (rec || 'PENDING') as any,
        jdMatchScore: score,
        createdAt: raw.createdAt || raw.receivedAt || new Date().toISOString(),
      };
    });

    return apiResponse({
      candidates: normalizedCandidates,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return apiError('Failed to fetch candidates', 500, err instanceof Error ? err.message : err);
  }
}

// POST /api/candidates — create candidate (used by n8n webhook internally)
export async function POST(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);

  try {
    await connectDB();
    const body = await req.json();
    const candidate = await Candidate.create(body);
    return apiResponse(candidate, 201);
  } catch (err) {
    return apiError('Failed to create candidate', 500, err instanceof Error ? err.message : err);
  }
}
