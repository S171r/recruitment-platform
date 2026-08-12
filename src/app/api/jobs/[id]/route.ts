import { NextRequest } from 'next/server';
import connectDB from '@/lib/db';
import Job from '@/models/Job';
import Candidate from '@/models/Candidate';
import Email from '@/models/Email';
import AIAnalysis from '@/models/AIAnalysis';
import { analyzeCandidate, checkTechMatch } from '@/lib/ai-engine';
import { getUserFromRequest } from '@/lib/auth';
import { apiResponse, apiError } from '@/lib/api-helpers';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: RouteContext) {
  try {
    await connectDB();
    const { id } = await params;
    const job = await Job.findById(id).populate('hiringManager', 'name email').populate('recruiters', 'name email').lean();
    if (!job) return apiError('Job not found', 404);
    return apiResponse(job);
  } catch (err) {
    return apiError('Failed to fetch job', 500, err instanceof Error ? err.message : err);
  }
}

export async function PATCH(req: NextRequest, { params }: RouteContext) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);
  try {
    await connectDB();
    const { id } = await params;
    const body = await req.json();

    if (body.status === 'ACTIVE') {
      body.isActive = true;
    } else if (body.status === 'PAUSED' || body.status === 'CLOSED' || body.status === 'ARCHIVED') {
      body.isActive = false;
    }

    const job = await Job.findByIdAndUpdate(id, body, { new: true });
    if (!job) return apiError('Job not found', 404);

    // Re-evaluate candidates matching this job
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
          const latestEmail = await Email.findOne({ candidateId: candidate._id }).sort({ receivedAt: -1 }).lean();

          const aiResult = analyzeCandidate({
            resumeText: (candidate as any).resumeText || '',
            emailBody: latestEmail?.bodyText || (candidate as any).emailBody || '',
            emailSubject: latestEmail?.subject || (candidate as any).emailSubject || '',
            jobDescription: job.isActive ? [job.description, job.requirements].filter(Boolean).join(' ') : undefined,
            jobSkills: job.isActive ? (job.skills || []) : [],
            skills: candidate.skills || [],
            totalExperience: candidate.totalExperience || 0,
            primaryTechnology: candidate.primaryTechnology,
            currentCompany: candidate.currentCompany,
            experienceMin: job.experienceMin,
            experienceMax: job.experienceMax,
          });

          if (job.isActive) {
            applicantCount++;
            if (aiResult.recommendation === 'SHORTLIST') shortlistedCount++;
            if (aiResult.recommendation === 'REJECT') rejectedCount++;
          }

          await Candidate.findByIdAndUpdate(candidate._id, {
            jdMatchScore: aiResult.jdMatchScore,
            recommendation: aiResult.recommendation,
            appliedJob: job.isActive ? job._id : undefined,
          });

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

      await Job.findByIdAndUpdate(job._id, {
        applicantCount,
        shortlistedCount,
        rejectedCount,
      });
    } catch (evalErr) {
      console.error('[Job Update Candidate Evaluation Failed]:', evalErr);
    }

    return apiResponse(job);
  } catch (err) {
    return apiError('Failed to update job', 500, err instanceof Error ? err.message : err);
  }
}

export async function DELETE(req: NextRequest, { params }: RouteContext) {
  const user = getUserFromRequest(req);
  if (!user || !['ADMIN', 'HR_MANAGER'].includes(user.role)) return apiError('Forbidden', 403);
  try {
    await connectDB();
    const { id } = await params;
    await Job.findByIdAndUpdate(id, { isActive: false, status: 'ARCHIVED' });
    return apiResponse({ message: 'Job archived' });
  } catch (err) {
    return apiError('Failed to delete job', 500, err instanceof Error ? err.message : err);
  }
}
