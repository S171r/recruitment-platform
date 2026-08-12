import { NextRequest } from 'next/server';
import connectDB from '@/lib/db';
import Candidate from '@/models/Candidate';
import Email from '@/models/Email';
import Attachment from '@/models/Attachment';
import AIAnalysis from '@/models/AIAnalysis';
import Job from '@/models/Job';
import ActivityLog, { Notification } from '@/models/ActivityLog';
import { analyzeCandidate, checkTechMatch } from '@/lib/ai-engine';
import { detectSourcePlatform, generateAvatarColor, isLikelyResume, isLikelyCoverLetter } from '@/lib/email-parser';
import { apiResponse, apiError } from '@/lib/api-helpers';

const WEBHOOK_SECRET = process.env.N8N_WEBHOOK_SECRET || '';

// POST /api/n8n/webhook — main ingestion point from n8n workflow
export async function POST(req: NextRequest) {
  // Verify webhook secret
  const secret = req.headers.get('x-webhook-secret');
  if (WEBHOOK_SECRET && secret !== WEBHOOK_SECRET) {
    return apiError('Invalid webhook secret', 403);
  }

  try {
    await connectDB();
    const payload = await req.json();

    const {
      // Email data
      messageId, threadId, inReplyTo, references,
      fromName, fromEmail, replyTo, toEmails, ccEmails, bccEmails,
      subject, bodyHtml, bodyText, priority, labels,
      sentAt, receivedAt,
      // Attachments
      attachments = [],
      // Candidate data (pre-extracted by n8n)
      candidateData = {},
    } = payload;

    if (!messageId || !fromEmail) {
      return apiError('messageId and fromEmail are required');
    }

    // ─── Duplicate email check ───────────────────────────────────────────────
    const existingEmail = await Email.findOne({ messageId });
    if (existingEmail) {
      return apiResponse({ message: 'Duplicate email — already processed', emailId: existingEmail._id }, 200);
    }

    // ─── Platform detection ──────────────────────────────────────────────────
    const { platform: sourcePlatform, confidence } = detectSourcePlatform(
      fromEmail, subject, bodyText || bodyHtml || ''
    );

    // ─── Duplicate candidate check ───────────────────────────────────────────
    const candidateEmail = (candidateData.email || fromEmail).toLowerCase();
    let candidate = await Candidate.findOne({ email: candidateEmail, isActive: true });
    const isDuplicate = !!candidate;

    // ─── AI Analysis & Job Description Match ─────────────────────────────────
    const resumeText = candidateData.resumeText || bodyText || '';

    // Find active Job Post matching candidate technology or recent active jobs
    const detectedTech = candidateData.primarySkill || candidateData.technologyCategory || '';
    const activeJobs = await Job.find({ isActive: true, status: 'ACTIVE' }).lean();
    let matchingJob = null;

    if (detectedTech) {
      matchingJob = activeJobs.find(job => checkTechMatch(detectedTech, job.technologyCategory || '', job.title || '')) || null;
    }

    if (!matchingJob && activeJobs.length > 0) {
      // Fallback to the first active job
      matchingJob = activeJobs[0];
    }

    const aiResult = analyzeCandidate({
      resumeText,
      emailBody: bodyText,
      emailSubject: subject,
      jobDescription: matchingJob ? [matchingJob.description, matchingJob.requirements].filter(Boolean).join(' ') : undefined,
      jobSkills: matchingJob?.skills || [],
      candidateName: candidateData.name || fromName,
      totalExperience: parseFloat(candidateData.totalExperience) || 0,
      education: { degree: candidateData.degree, university: candidateData.university },
      skills: candidateData.skills || [],
      primaryTechnology: candidateData.primarySkill,
      currentCompany: candidateData.currentCompany,
      experienceMin: matchingJob?.experienceMin,
      experienceMax: matchingJob?.experienceMax,
    });

    // ─── Upsert Candidate ────────────────────────────────────────────────────
    const candidatePayload = {
      name: candidateData.name || fromName || candidateEmail,
      email: candidateEmail,
      phone: candidateData.phone,
      currentLocation: candidateData.location,
      currentCompany: candidateData.currentCompany,
      previousCompanies: candidateData.previousCompanies || [],
      totalExperience: parseFloat(candidateData.totalExperience) || 0,
      relevantExperience: parseFloat(candidateData.relevantExperience) || 0,
      noticePeriod: candidateData.noticePeriod,
      currentCTC: candidateData.currentCTC,
      expectedCTC: candidateData.expectedCTC,
      highestQualification: candidateData.highestQualification,
      university: candidateData.university,
      degree: candidateData.degree,
      skills: candidateData.skills || aiResult.topSkills,
      certifications: candidateData.certifications || [],
      primaryTechnology: aiResult.primaryTechnology,
      secondaryTechnology: aiResult.secondaryTechnologies,
      technologyCategory: aiResult.technologyCategory,
      linkedin: candidateData.linkedin,
      github: candidateData.github,
      portfolio: candidateData.portfolio,
      status: 'NEW' as const,
      recommendation: aiResult.recommendation,
      jdMatchScore: aiResult.jdMatchScore,
      aiConfidenceScore: aiResult.confidenceScore,
      experienceLevel: (['INTERN', 'JUNIOR', 'MID', 'SENIOR', 'LEAD', 'PRINCIPAL', 'DIRECTOR'].includes(aiResult.experienceLevel) ? aiResult.experienceLevel : 'MID') as any,
      sourcePlatform,
      sourceEmail: fromEmail,
      isDuplicate,
      avatarColor: generateAvatarColor(candidateEmail),
      appliedJob: matchingJob?._id || undefined,
    };

    if (!isDuplicate) {
      candidate = await Candidate.create(candidatePayload);
    } else {
      // Update analysis scores on duplicate
      await Candidate.findByIdAndUpdate(candidate!._id, {
        jdMatchScore: aiResult.jdMatchScore,
        recommendation: aiResult.recommendation,
      });
    }

    // ─── Create Email record ─────────────────────────────────────────────────
    const hasResume = attachments.some((a: { filename: string; mimeType: string }) => isLikelyResume(a.filename, a.mimeType));
    const hasCoverLetter = attachments.some((a: { filename: string }) => isLikelyCoverLetter(a.filename));

    const emailDoc = await Email.create({
      messageId, threadId, inReplyTo, references,
      fromName, fromEmail: fromEmail.toLowerCase(), replyTo,
      toEmails: Array.isArray(toEmails) ? toEmails : [toEmails].filter(Boolean),
      ccEmails: ccEmails || [], bccEmails: bccEmails || [],
      subject, bodyHtml, bodyText, priority, labels,
      snippet: bodyText?.slice(0, 200),
      sourcePlatform, platformDetectionConfidence: confidence,
      sentAt: sentAt ? new Date(sentAt) : undefined,
      receivedAt: receivedAt ? new Date(receivedAt) : new Date(),
      hasResume, hasCoverLetter,
      attachmentCount: attachments.length,
      hasOtherAttachments: attachments.length > (hasResume ? 1 : 0) + (hasCoverLetter ? 1 : 0),
      candidateId: candidate!._id,
      processingStatus: 'DONE',
    });

    // ─── Create Attachment records ───────────────────────────────────────────
    const attachmentDocs = [];
    for (const att of attachments) {
      const ext = att.filename.split('.').pop()?.toLowerCase() || '';
      const attachmentDoc = await Attachment.create({
        emailId: emailDoc._id,
        candidateId: candidate!._id,
        originalName: att.filename,
        fileName: att.storedName || att.filename,
        mimeType: att.mimeType || 'application/octet-stream',
        size: att.size || 0,
        extension: ext,
        storagePath: att.storagePath || `/uploads/${att.filename}`,
        isResume: isLikelyResume(att.filename, att.mimeType || ''),
        isCoverLetter: isLikelyCoverLetter(att.filename),
        ocrUsed: att.ocrUsed || false,
        extractedText: att.extractedText,
      });
      attachmentDocs.push(attachmentDoc);

      // Store resume path on candidate
      if (isLikelyResume(att.filename, att.mimeType || '') && !isDuplicate) {
        await Candidate.findByIdAndUpdate(candidate!._id, {
          resumePath: att.storagePath || `/uploads/${att.filename}`,
          resumeOriginalName: att.filename,
        });
      }
    }

    // ─── Store AI Analysis ───────────────────────────────────────────────────
    const aiDoc = await AIAnalysis.create({
      candidateId: candidate!._id,
      ...aiResult,
      resumeTextUsed: resumeText.slice(0, 500),
      engineVersion: '1.0.0',
      analysisDate: new Date(),
    });

    // ─── Activity Log ────────────────────────────────────────────────────────
    await ActivityLog.create({
      entityType: 'CANDIDATE',
      entityId: candidate!._id,
      action: isDuplicate ? 'REAPPLIED' : 'APPLIED',
      description: isDuplicate
        ? `${candidate!.name} re-applied via ${sourcePlatform}`
        : `New application from ${candidate!.name} via ${sourcePlatform}`,
      performedByName: 'n8n Automation',
      metadata: { emailId: emailDoc._id, aiScore: aiResult.overallScore },
    });

    // ─── In-app Notification ─────────────────────────────────────────────────
    // Notify all ADMIN and HR_MANAGER users
    await Notification.create({
      userId: '000000000000000000000000', // broadcast - will be filtered by role on frontend
      type: 'NEW_APPLICATION',
      title: 'New Application',
      message: `${candidate!.name} applied for ${aiResult.primaryTechnology} role via ${sourcePlatform}`,
      entityId: candidate!._id,
      entityType: 'CANDIDATE',
      link: `/candidates/${candidate!._id}`,
    });

    return apiResponse({
      success: true,
      candidateId: candidate!._id,
      emailId: emailDoc._id,
      aiAnalysisId: (aiDoc as any)._id,
      attachments: attachmentDocs.length,
      isDuplicate,
      recommendation: aiResult.recommendation,
      overallScore: aiResult.overallScore,
    }, 201);

  } catch (err) {
    console.error('[n8n webhook error]', err);
    return apiError('Webhook processing failed', 500, err instanceof Error ? err.message : err);
  }
}

// POST /api/n8n/check-duplicate — called by n8n before full processing
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const email = searchParams.get('email');
  const messageId = searchParams.get('messageId');

  try {
    await connectDB();
    const [emailExists, candidateExists] = await Promise.all([
      messageId ? Email.findOne({ messageId }) : null,
      email ? Candidate.findOne({ email: email.toLowerCase(), isActive: true }) : null,
    ]);

    return apiResponse({
      emailDuplicate: !!emailExists,
      candidateDuplicate: !!candidateExists,
      candidateId: candidateExists?._id || null,
    });
  } catch (err) {
    return apiError('Duplicate check failed', 500, err instanceof Error ? err.message : err);
  }
}
