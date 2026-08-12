import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Candidate from '@/models/Candidate';
import AIAnalysis from '@/models/AIAnalysis';
import Email from '@/models/Email';
import Attachment from '@/models/Attachment';
import Interview from '@/models/Interview';
import ActivityLog, { RecruiterNote } from '@/models/ActivityLog';
import { getUserFromRequest } from '@/lib/auth';
import { apiResponse, apiError } from '@/lib/api-helpers';

type RouteContext = { params: Promise<{ id: string }> };

// GET /api/candidates/[id] — full profile with all relations
export async function GET(req: NextRequest, { params }: RouteContext) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);

  try {
    await connectDB();
    const { id } = await params;
    const candidateObjectId = new mongoose.Types.ObjectId(id);

    const candidate = await Candidate.findById(id)
      .populate('assignedRecruiter', 'name email avatar role')
      .populate('appliedJob', 'title department location')
      .lean();

    if (!candidate) return apiError('Candidate not found', 404);

    const [aiAnalysis, emails, interviews, notes, activities] = await Promise.all([
      AIAnalysis.findOne({ candidateId: candidateObjectId }).lean(),
      Email.find({
        $or: [
          { candidateId: candidateObjectId },
          { candidateId: id },
          { 
            fromEmail: candidate.email,
            fromName: { $regex: new RegExp(candidate.name.split(' ')[0], 'i') }
          }
        ]
      }).sort({ receivedAt: -1 }).limit(20).lean(),
      Interview.find({ candidateId: candidateObjectId })
        .populate('interviewers', 'name email')
        .populate('scheduledBy', 'name')
        .sort({ scheduledAt: -1 })
        .lean(),
      RecruiterNote.find({ candidateId: candidateObjectId })
        .populate('authorId', 'name avatar')
        .sort({ createdAt: -1 })
        .lean(),
      ActivityLog.find({ entityType: 'CANDIDATE', entityId: id })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
    ]);

    // Auto-heal emails: if candidateId is null/missing, link it to the candidate in MongoDB
    const unlinkedEmails = emails.filter((e: any) => !e.candidateId);
    if (unlinkedEmails.length > 0) {
      try {
        await Email.updateMany(
          { _id: { $in: unlinkedEmails.map((e: any) => e._id) } },
          { candidateId: candidateObjectId }
        );
      } catch (e) {
        console.error('[Candidate GET Email Auto-Healing] Failed:', e);
      }
    }

    const emailIds = emails.map((e: any) => e._id);
    
    // Query attachments by candidateId OR by emailId to handle cases where n8n saved candidateId as null
    let attachments = await Attachment.find({
      $or: [
        { candidateId: candidateObjectId },
        { emailId: { $in: emailIds } }
      ]
    }).lean();

    // Auto-heal attachments: if candidateId is null/missing, link it to the candidate in MongoDB
    const unlinkedAttachments = attachments.filter(a => !a.candidateId);
    if (unlinkedAttachments.length > 0) {
      try {
        await Attachment.updateMany(
          { _id: { $in: unlinkedAttachments.map(a => a._id) } },
          { candidateId: candidateObjectId }
        );
        // Update in-memory objects
        attachments = attachments.map((a: any) => {
          if (!a.candidateId) return { ...a, candidateId: candidateObjectId };
          return a;
        }) as any;
      } catch (e) {
        console.error('[Candidate GET Attachment Auto-Healing] Failed:', e);
      }
    }

    const raw = candidate as any;
    let resumeAttachment = attachments.find(
      (a: any) => a.isResume || a.extension === 'pdf' || a.extension === 'docx' || a.originalName.toLowerCase().includes('resume')
    );

    let resumeText = raw.resumeText || resumeAttachment?.extractedText || 'No resume text extracted yet.';
    let skills = raw.skills?.length ? raw.skills : (raw.matchedSkills || []);
    let certifications = raw.certifications || [];
    let technologyCategory = raw.technologyCategory || raw.category || 'Other';
    let primaryTechnology = raw.primaryTechnology || raw.category || 'Other';

    // Self-healing: If DOCX text extraction failed previously or is empty, and we have the base64 file data, extract it on the fly!
    if (
      resumeAttachment &&
      resumeAttachment.extension === 'docx' &&
      resumeAttachment.fileData &&
      resumeAttachment.fileData !== 'filesystem-v2' &&
      (!resumeText || resumeText === 'No resume text extracted yet.' || resumeText.toLowerCase().includes('failed') || resumeText.toLowerCase().includes('error') || resumeText.toLowerCase().includes('not defined') || resumeText.toLowerCase().trim() === String(raw.emailBody || '').toLowerCase().trim())
    ) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const mammoth = require('mammoth');
        const buffer = Buffer.from(resumeAttachment.fileData, 'base64');
        const result = await mammoth.extractRawText({ buffer });
        const extracted = result.value || '';
        if (extracted.trim()) {
          resumeText = extracted.trim();
          
          // Run skill matching
          const lowerText = resumeText.toLowerCase();
          const CATEGORIES = {
            'Pega': ['pega', 'pegasystems', 'pega prpc', 'pega rules', 'pega ldb', 'pega diagnostic cloud', 'pega infinity', 'case management framework', 'cssa', 'csa'],
            'Java': ['java', 'j2ee', 'spring boot', 'spring framework', 'hibernate', 'java8', 'java 8', 'java 11', 'java 17', 'microservices', 'maven'],
            'React': ['react', 'reactjs', 'react.js', 'redux', 'next.js', 'jsx', 'react native', 'typescript', 'javascript', 'tailwind'],
            'AI & ML': ['machine learning', 'artificial intelligence', 'ai/ml', 'tensorflow', 'pytorch', 'nlp', 'deep learning', 'data science', 'llm', 'generative ai', 'python']
          };

          const matchedSkills: string[] = [];
          const scores: Record<string, number> = {};
          
          for (const [cat, keywords] of Object.entries(CATEGORIES)) {
            let count = 0;
            const hits: string[] = [];
            for (const kw of keywords) {
              const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
              const re = new RegExp('\\b' + escaped + '\\b', 'gi');
              const found = lowerText.match(re);
              if (found) {
                count += found.length;
                if (!hits.includes(kw)) hits.push(kw);
              }
            }
            scores[cat] = count;
            if (count > 0) {
              hits.forEach(h => {
                if (!matchedSkills.includes(h)) matchedSkills.push(h);
              });
            }
          }

          let bestCategory = technologyCategory;
          let bestScore = 0;
          for (const [cat, scoreVal] of Object.entries(scores)) {
            if (scoreVal > bestScore) {
              bestScore = scoreVal;
              bestCategory = cat;
            }
          }

          if (matchedSkills.length > 0) {
            skills = matchedSkills;
            technologyCategory = bestCategory;
            primaryTechnology = bestCategory;
          }

          // Run certifications matching
          const certificationsList: string[] = [];
          const CERT_KEYWORDS = [
            "AWS Certified", "Azure Certified", "Google Cloud Certified", "Pega Certified", "PMP", "Scrum Master", 
            "CSM", "CISSP", "Oracle Certified", "Java Certified", "Salesforce Certified", "Certified Kubernetes", 
            "CKA", "CKAD", "CCNA", "CCNP", "ITIL", "Six Sigma", "TOGAF", "Pega System Architect", 
            "Pega Senior System Architect", "CSSA", "CSA", "CLSA", "Pega Lead System Architect", "Microsoft Certified"
          ];
          
          for (const cert of CERT_KEYWORDS) {
            if (lowerText.includes(cert.toLowerCase())) {
              certificationsList.push(cert);
            }
          }
          
          const certSectionMatch = resumeText.match(/(?:Certifications|Licenses\s*&\s*Certifications|Accreditations):\s*([\s\S]*?)(?:\n\n|\n[A-Z][a-z]+:|\n[A-Z]{3,})/i);
          if (certSectionMatch && certSectionMatch[1]) {
            const lines = certSectionMatch[1].split('\n')
              .map((l: string) => l.replace(/^[-*•\d.\s]+/, '').trim())
              .filter((l: string) => l.length > 3 && l.length < 100 && !l.includes(':'));
            for (const line of lines) {
              if (!certificationsList.includes(line)) {
                certificationsList.push(line);
              }
            }
          }
          certifications = certificationsList;

          // Update MONGODB with the healed values
          await Promise.all([
            Candidate.findByIdAndUpdate(id, {
              resumeText,
              skills,
              certifications,
              technologyCategory,
              primaryTechnology
            }),
            Attachment.findByIdAndUpdate(resumeAttachment._id, {
              extractedText: resumeText
            })
          ]);
        }
      } catch (e) {
        console.error('[Candidate GET Self-Healing] Failed:', e);
      }
    }

    const score = raw.jdMatchScore !== undefined ? raw.jdMatchScore : (raw.categoryScores?.[raw.category] || 0);
    const rec = raw.recommendation || (score >= 70 ? 'SHORTLIST' : score >= 40 ? 'REVIEW_LATER' : 'REJECT');
    const resumeUrl = resumeAttachment ? `/api/attachments/${resumeAttachment._id}` : undefined;

    const normalizedCandidate = {
      ...candidate,
      name: raw.name || raw.candidateName || 'Unknown',
      primaryTechnology: primaryTechnology,
      technologyCategory: technologyCategory,
      skills: skills,
      certifications: certifications,
      status: (raw.status ? raw.status.toUpperCase() : 'NEW') as any,
      recommendation: (rec || 'PENDING') as any,
      jdMatchScore: score,
      createdAt: raw.createdAt || raw.receivedAt || new Date().toISOString(),
      resumeUrl,
      resumeText,
      emailSubject: raw.emailSubject || '',
      emailBody: raw.emailBody || '',
    };

    const normalizedAiAnalysis = aiAnalysis || {
      candidateId: id,
      primaryTechnology: normalizedCandidate.primaryTechnology,
      secondaryTechnologies: [],
      technologyCategory: normalizedCandidate.technologyCategory,
      inferredJobRole: `${normalizedCandidate.primaryTechnology} Developer`,
      confidenceScore: 90,
      experienceLevel: raw.experienceLevel || 'MID',
      overallScore: normalizedCandidate.jdMatchScore,
      jdMatchScore: normalizedCandidate.jdMatchScore,
      topSkills: normalizedCandidate.skills,
      missingSkills: [],
      strengths: [`Strong matches for ${normalizedCandidate.primaryTechnology}`],
      weaknesses: [],
      recommendation: normalizedCandidate.recommendation === 'SHORTLIST' ? 'SHORTLIST' : 'REVIEW_LATER',
      recommendationReason: `Automatic match score is ${normalizedCandidate.jdMatchScore}%`,
      analysisDate: normalizedCandidate.createdAt,
    };

    return apiResponse({ candidate: normalizedCandidate, aiAnalysis: normalizedAiAnalysis, emails, attachments, interviews, notes, activities });
  } catch (err) {
    return apiError('Failed to fetch candidate', 500, err instanceof Error ? err.message : err);
  }
}

// PATCH /api/candidates/[id] — update status, recruiter, notes
export async function PATCH(req: NextRequest, { params }: RouteContext) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);

  try {
    await connectDB();
    const { id } = await params;
    const body = await req.json();
    const allowed = ['status', 'recommendation', 'assignedRecruiter', 'appliedJob', 'notes', 'tags'];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updates: any = {};
    for (const key of allowed) if (body[key] !== undefined) updates[key] = body[key];

    const candidate = await Candidate.findByIdAndUpdate(id, updates, { new: true })
      .populate('assignedRecruiter', 'name email')
      .populate('appliedJob', 'title department');

    if (!candidate) return apiError('Candidate not found', 404);

    // Log activity
    await ActivityLog.create({
      entityType: 'CANDIDATE',
      entityId: id,
      action: 'UPDATED',
      description: `Candidate updated by ${user.name}`,
      performedBy: user.userId,
      performedByName: user.name,
      metadata: updates,
    });

    return apiResponse(candidate);
  } catch (err) {
    return apiError('Failed to update candidate', 500, err instanceof Error ? err.message : err);
  }
}

// DELETE /api/candidates/[id] — soft delete
export async function DELETE(req: NextRequest, { params }: RouteContext) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);
  if (!['ADMIN', 'HR_MANAGER'].includes(user.role)) return apiError('Forbidden', 403);

  try {
    await connectDB();
    const { id } = await params;
    await Candidate.findByIdAndUpdate(id, { isActive: false });
    return apiResponse({ message: 'Candidate deleted' });
  } catch (err) {
    return apiError('Failed to delete candidate', 500, err instanceof Error ? err.message : err);
  }
}
