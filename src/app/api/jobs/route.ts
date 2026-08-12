import { NextRequest } from 'next/server';
import connectDB from '@/lib/db';
import Job from '@/models/Job';
import Candidate from '@/models/Candidate';
import Email from '@/models/Email';
import AIAnalysis from '@/models/AIAnalysis';
import { analyzeCandidate, checkTechMatch } from '@/lib/ai-engine';
import { getUserFromRequest } from '@/lib/auth';
import { apiResponse, apiError, parseQueryParams } from '@/lib/api-helpers';

export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);
  try {
    await connectDB();
    const { page, limit, search, status, technology, sortBy, sortOrder } = parseQueryParams(req.url);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const query: any = {};
    if (status === 'INACTIVE' || status === 'PAUSED') {
      query.$or = [{ status: 'PAUSED' }, { status: 'CLOSED' }, { status: 'ARCHIVED' }, { isActive: false }];
    } else if (status && status !== 'ALL') {
      query.status = status;
    } else {
      query.status = { $ne: 'ARCHIVED' };
    }
    if (search) query.$or = [{ title: { $regex: search, $options: 'i' } }, { department: { $regex: search, $options: 'i' } }];
    if (technology) query.technologyCategory = technology;

    const total = await Job.countDocuments(query);
    const jobs = await Job.find(query)
      .populate('hiringManager', 'name email')
      .populate('recruiters', 'name email')
      .sort({ [sortBy]: String(sortOrder) === 'desc' ? -1 : 1 } as Record<string, 1 | -1>)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return apiResponse({ jobs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    return apiError('Failed to fetch jobs', 500, err instanceof Error ? err.message : err);
  }
}

export async function POST(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);
  if (!['ADMIN', 'HR_MANAGER', 'RECRUITER'].includes(user.role)) return apiError('Forbidden', 403);
  try {
    await connectDB();
    const body = await req.json();
    const job = await Job.create({ ...body, createdBy: user.userId });

    // Validate and score active candidates based on Job Description and Sender Email Body Text
    try {
      const activeCandidates = await Candidate.find({ isActive: { $ne: false }, isDuplicate: { $ne: true } });
      let applicantCount = 0;
      let shortlistedCount = 0;
      let rejectedCount = 0;

      for (const candidate of activeCandidates) {
        const candidateTech = candidate.primaryTechnology || candidate.technologyCategory || '';
        const jobTech = job.technologyCategory || '';
        const isTechMatch = !jobTech || checkTechMatch(candidateTech, jobTech, job.title || '');

        if (isTechMatch) {
          // Fetch candidate's latest email for sender email body text & subject
          const latestEmail = await Email.findOne({ candidateId: candidate._id }).sort({ receivedAt: -1 }).lean();

          const aiResult = analyzeCandidate({
            resumeText: (candidate as any).resumeText || '',
            emailBody: latestEmail?.bodyText || (candidate as any).emailBody || '',
            emailSubject: latestEmail?.subject || (candidate as any).emailSubject || '',
            jobDescription: [job.description, job.requirements].filter(Boolean).join(' '),
            jobSkills: job.skills || [],
            skills: candidate.skills || [],
            totalExperience: candidate.totalExperience || 0,
            primaryTechnology: candidate.primaryTechnology,
            currentCompany: candidate.currentCompany,
            experienceMin: job.experienceMin,
            experienceMax: job.experienceMax,
          });

          applicantCount++;
          if (aiResult.recommendation === 'SHORTLIST') shortlistedCount++;
          if (aiResult.recommendation === 'REJECT') rejectedCount++;

          // Update candidate record with calculated JD Match Score and applied job ID
          await Candidate.findByIdAndUpdate(candidate._id, {
            jdMatchScore: aiResult.jdMatchScore,
            recommendation: aiResult.recommendation,
            appliedJob: job._id,
          });

          // Upsert AI Analysis record
          await AIAnalysis.findOneAndUpdate(
            { candidateId: candidate._id },
            {
              candidateId: candidate._id,
              ...aiResult,
              analysisDate: new Date(),
            },
            { upsert: true, new: true }
          );
        }
      }

      // Update job statistics
      await Job.findByIdAndUpdate(job._id, {
        applicantCount,
        shortlistedCount,
        rejectedCount,
      });
    } catch (evalErr) {
      console.error('[Job Post Candidate Evaluation Failed]:', evalErr);
    }

    return apiResponse(job, 201);
  } catch (err) {
    return apiError('Failed to create job', 500, err instanceof Error ? err.message : err);
  }
}
