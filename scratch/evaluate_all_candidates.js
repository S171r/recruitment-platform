const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

const CandidateSchema = new mongoose.Schema({}, { strict: false });
const EmailSchema = new mongoose.Schema({}, { strict: false });
const JobSchema = new mongoose.Schema({}, { strict: false });

const Candidate = mongoose.models.Candidate || mongoose.model('Candidate', CandidateSchema, 'candidates');
const Email = mongoose.models.Email || mongoose.model('Email', EmailSchema, 'emails');
const Job = mongoose.models.Job || mongoose.model('Job', JobSchema, 'jobs');

function computeJDMatchFromText(candidateSignals, jobDescription, jobSkills) {
  if (!jobDescription && (!jobSkills || !jobSkills.length)) return 0;

  const candidateText = [
    candidateSignals.resumeText || '',
    candidateSignals.emailBody || '',
    candidateSignals.emailSubject || '',
    (candidateSignals.skills || []).join(' '),
    candidateSignals.primaryTechnology || '',
    candidateSignals.currentCompany || ''
  ].join(' ').toLowerCase();

  const jdText = [
    jobDescription || '',
    (jobSkills || []).join(' ')
  ].join(' ').toLowerCase();

  const stopWords = new Set(['with', 'have', 'from', 'this', 'that', 'they', 'will', 'would', 'should', 'about', 'there', 'their', 'which', 'where', 'when', 'what', 'who', 'how', 'team', 'work', 'role', 'year', 'years', 'experience', 'building', 'scalable', 'using', 'details', 'apply', 'position', 'please', 'regards', 'candidate', 'developer']);
  const jdTokens = jdText.split(/\W+/).filter(w => w.length > 2 && !stopWords.has(w));
  const uniqueJdTokens = [...new Set(jdTokens)];

  if (uniqueJdTokens.length === 0) return 0;

  let matchCount = 0;
  for (const token of uniqueJdTokens) {
    if (candidateText.includes(token)) {
      matchCount++;
    }
  }

  let baseScore = Math.round((matchCount / uniqueJdTokens.length) * 100);

  if (jobSkills && jobSkills.length > 0) {
    const matchedSkills = jobSkills.filter(skill => candidateText.includes(skill.toLowerCase()));
    const skillRatio = matchedSkills.length / jobSkills.length;
    baseScore = Math.round(baseScore * 0.4 + skillRatio * 60);
  }

  return Math.min(98, Math.max(15, baseScore));
}

async function run() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  const candidates = await Candidate.find({ isActive: { $ne: false }, isDuplicate: { $ne: true } }).lean();
  const jobs = await Job.find({ isActive: true }).lean();
  console.log(`Found ${jobs.length} active Job Postings.`);

  for (const c of candidates) {
    const latestEmail = await Email.findOne({ candidateId: c._id }).sort({ receivedAt: -1 }).lean();
    const tech = c.primaryTechnology || c.technologyCategory || '';

    // Strictly match active Job Post for this technology category ONLY
    const matchingJob = jobs.find(j => 
      tech && (
        (j.technologyCategory && j.technologyCategory.toLowerCase() === tech.toLowerCase()) ||
        (j.title && j.title.toLowerCase().includes(tech.toLowerCase()))
      )
    );

    let score = 0;
    let recommendation = 'PENDING';

    if (matchingJob) {
      const jobDescription = [matchingJob.description, matchingJob.requirements].filter(Boolean).join(' ');
      const jobSkills = matchingJob.skills || [];

      score = computeJDMatchFromText(
        {
          resumeText: c.resumeText,
          emailBody: latestEmail?.bodyText || c.emailBody,
          emailSubject: latestEmail?.subject || c.emailSubject,
          skills: c.skills,
          primaryTechnology: c.primaryTechnology,
          currentCompany: c.currentCompany,
        },
        jobDescription,
        jobSkills
      );

      recommendation = score >= 70 ? 'SHORTLIST' : score >= 40 ? 'REVIEW_LATER' : 'REJECT';
      console.log(`- Candidate "${c.name || 'Candidate'}" (${tech}) matched with Job "${matchingJob.title}": Score = ${score}%, Recommendation = ${recommendation}`);
    } else {
      console.log(`- Candidate "${c.name || 'Candidate'}" (${tech}): NO Job Post found. Score = 0%, Recommendation = PENDING`);
    }

    await Candidate.findByIdAndUpdate(c._id, {
      jdMatchScore: score,
      recommendation: recommendation,
      appliedJob: matchingJob?._id || undefined,
    });
  }

  await mongoose.disconnect();
  console.log('\nDisconnected');
}

run().catch(console.error);
