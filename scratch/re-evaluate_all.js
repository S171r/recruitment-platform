const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

// ─── Technology Lookup Tables ─────────────────────────────────────────────────

const TECHNOLOGY_RULES = {
  Java: ['java', 'spring', 'spring boot', 'hibernate', 'jpa', 'maven', 'gradle', 'j2ee', 'tomcat', 'microservices'],
  Pega: ['pega', 'prpc', 'pegasystems', 'pega bpm', 'pega platform', 'lsa', 'csa', 'cssa', 'clsa'],
  React: ['react', 'reactjs', 'redux', 'next.js', 'nextjs', 'typescript', 'javascript', 'html', 'css'],
  Angular: ['angular', 'angularjs', 'rxjs', 'ngrx'],
  'Node.js': ['node', 'nodejs', 'express', 'nestjs', 'fastify'],
  Python: ['python', 'django', 'flask', 'fastapi', 'pandas', 'numpy'],
  '.NET': ['dotnet', '.net', 'c#', 'asp.net'],
  Salesforce: ['salesforce', 'sfdc', 'apex', 'visualforce', 'lwc'],
  DevOps: ['devops', 'ci/cd', 'jenkins', 'docker', 'kubernetes', 'terraform'],
  AI: ['machine learning', 'deep learning', 'neural network', 'llm', 'nlp', 'pytorch', 'tensorflow', 'keras', 'hugging face', 'data science'],
};

const TECH_ALIASES = {
  AI: ['ai', 'ml', 'machine learning', 'deep learning', 'nlp', 'artificial intelligence', 'data science', 'llm', 'pytorch', 'tensorflow', 'hugging face', 'data scientist'],
  Java: ['java', 'spring', 'spring boot', 'springboot', 'hibernate', 'j2ee', 'jpa'],
  React: ['react', 'reactjs', 'react.js', 'next.js', 'nextjs', 'frontend', 'javascript', 'typescript'],
  Pega: ['pega', 'prpc', 'pegasystems', 'pega bpm', 'lsa', 'csa', 'cssa', 'clsa'],
};

const EDUCATION_TIERS = {
  phd: 100, doctorate: 100, master: 85, mtech: 85, msc: 85, mba: 82, mca: 75,
  btech: 70, 'b.tech': 70, be: 70, 'b.e': 70, bsc: 65, bca: 60, diploma: 40,
};

const PREMIUM_INSTITUTIONS = ['iit', 'iim', 'nit', 'bits pilani', 'iiit', 'vit', 'mit', 'stanford', 'harvard'];

const STOP_WORDS = new Set([
  'with', 'have', 'from', 'this', 'that', 'they', 'will', 'would', 'should',
  'about', 'there', 'their', 'which', 'where', 'when', 'what', 'who', 'how',
  'team', 'work', 'role', 'year', 'years', 'experience', 'building', 'scalable',
  'using', 'details', 'apply', 'position', 'please', 'regards', 'candidate',
  'developer', 'required', 'requirements', 'looking', 'seeking', 'strong',
  'excellent', 'good', 'great', 'must', 'well', 'also', 'need', 'best',
]);

// ─── Helper Functions ─────────────────────────────────────────────────────────

function lower(t) { return (t || '').toLowerCase(); }

function escapeRegex(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function checkTechMatch(candidateTech, jobCategory, jobTitle) {
  const ct = lower(candidateTech).trim();
  const jc = lower(jobCategory).trim();
  const jt = lower(jobTitle).trim();
  if (!ct) return false;
  if (ct === jc || jc.includes(ct) || ct.includes(jc) || jt.includes(ct)) return true;
  for (const [key, aliases] of Object.entries(TECH_ALIASES)) {
    const cMatch = ct === key.toLowerCase() || aliases.some(a => ct.includes(a));
    const jMatch = jc === key.toLowerCase() || aliases.some(a => jc.includes(a)) || aliases.some(a => jt.includes(a));
    if (cMatch && jMatch) return true;
  }
  return false;
}

function scoreEducation(degree, university) {
  let score = 50;
  const d = lower(degree);
  for (const [key, val] of Object.entries(EDUCATION_TIERS)) {
    if (d.includes(key)) { score = val; break; }
  }
  const u = lower(university);
  if (PREMIUM_INSTITUTIONS.some(i => u.includes(i))) score = Math.min(100, score + 15);
  return score;
}

function scoreResume(combinedText, hasActualResume) {
  let score = hasActualResume ? 55 : 45;
  const t = lower(combinedText);
  const wc = combinedText.split(/\s+/).filter(Boolean).length;
  if (wc < 50)       score -= 25;
  else if (wc < 120) score -= 10;
  else if (wc > 200) score += 10;
  else if (wc > 400) score += 18;
  if (t.includes('project'))                                score += 8;
  if (t.includes('achievement') || t.includes('delivered')) score += 7;
  if (/\d+\s*%|\d+\s*years?|₹\s*\d+|\$\s*\d+/.test(t))    score += 6;
  if (t.includes('linkedin') || t.includes('github'))       score += 5;
  if (t.includes('certified') || t.includes('certification')) score += 5;
  if (t.includes('award') || t.includes('recognition'))     score += 4;
  if (t.includes('master') || t.includes('btech') || t.includes('bachelor')) score += 5;
  return Math.min(100, Math.max(0, score));
}

function scoreCommunication(text) {
  let score = 60;
  const t = lower(text);
  const verbs = ['led','built','designed','developed','architected','managed','delivered','improved','reduced','increased','launched','implemented'];
  score += verbs.filter(v => t.includes(v)).length * 3;
  const q = (t.match(/\d+%|\d+x|\d+ million|\d+ billion/g) || []).length;
  score += q * 4;
  return Math.min(100, Math.max(0, score));
}

function scoreProjects(text) {
  let score = 40;
  const t = lower(text);
  if (t.includes('project')) score += 15;
  const pc = (t.match(/project\s*\d+|project:/gi) || []).length;
  score += Math.min(pc * 8, 30);
  if (t.includes('github') || t.includes('gitlab')) score += 10;
  if (/deployed|production|live|hosting/.test(t)) score += 10;
  return Math.min(100, Math.max(0, score));
}

function scoreStability(text, exp) {
  let score = 70;
  const t = lower(text);
  const months = (t.match(/\d+\s*months?/gi) || []).length;
  if (months > 3) score -= 10;
  const years = (t.match(/\d+\s*years?/gi) || []).map(m => parseInt(m));
  const maxTenure = years.length ? Math.max(...years) : 0;
  if (maxTenure >= 3) score += 15;
  if (maxTenure >= 5) score += 10;
  if (exp && exp > 0) score += Math.min(exp * 2, 20);
  return Math.min(100, Math.max(0, score));
}

function getExperienceLevel(years) {
  if (years < 1)  return { level: 'INTERN', seniority: 'Intern' };
  if (years < 3)  return { level: 'JUNIOR', seniority: 'Junior' };
  if (years < 5)  return { level: 'MID', seniority: 'Mid-Level' };
  if (years < 8)  return { level: 'SENIOR', seniority: 'Senior' };
  if (years < 12) return { level: 'LEAD', seniority: 'Lead / Staff' };
  if (years < 18) return { level: 'PRINCIPAL', seniority: 'Principal / Architect' };
  return { level: 'DIRECTOR', seniority: 'Director / VP' };
}

function extractTopSkills(text, skills) {
  const t = lower(text);
  const allKw = Object.values(TECHNOLOGY_RULES).flat();
  const detected = allKw.filter(kw => new RegExp(`\\b${escapeRegex(kw)}\\b`, 'i').test(t));
  return [...new Set([...(skills || []), ...detected])].slice(0, 10);
}

function computeJDMatch(signals, jobDescription, jobSkills, expMin, expMax) {
  if (!jobDescription && (!jobSkills || !jobSkills.length)) return 0;

  const resumeRaw = (signals.resumeText || '').trim();
  const emailRaw  = (signals.emailBody  || '').trim();
  const isResumeEmpty = !resumeRaw || resumeRaw.toLowerCase().includes('could not find') || resumeRaw.length < 30;

  const effectiveText = [
    isResumeEmpty ? emailRaw : resumeRaw,
    emailRaw,
    signals.emailSubject || '',
    (signals.skills || []).join(' '),
    signals.primaryTechnology || '',
    signals.currentCompany || '',
  ].join(' ').toLowerCase();

  const jdText = [(jobDescription || ''), (jobSkills || []).join(' ')].join(' ').toLowerCase();

  // Token overlap
  const jdTokens = [...new Set(jdText.split(/\W+/).filter(w => w.length > 2 && !STOP_WORDS.has(w)))];
  let tokenMatches = 0;
  for (const token of jdTokens) {
    if (new RegExp(`\\b${escapeRegex(token)}\\b`).test(effectiveText)) tokenMatches++;
  }
  const tokenScore = jdTokens.length > 0 ? Math.round((tokenMatches / jdTokens.length) * 100) : 50;

  // Skill list match
  let skillScore = 0;
  if (jobSkills && jobSkills.length > 0) {
    const matched = jobSkills.filter(s =>
      new RegExp(`\\b${escapeRegex(s.toLowerCase())}\\b`).test(effectiveText)
    );
    skillScore = Math.round((matched.length / jobSkills.length) * 100);
  }

  // Direct candidate skills intersection
  let candidateSkillBonus = 0;
  if (jobSkills && jobSkills.length > 0 && signals.skills && signals.skills.length > 0) {
    const csl = signals.skills.map(s => s.toLowerCase());
    const directMatches = jobSkills.filter(s =>
      csl.some(cs => cs.includes(s.toLowerCase()) || s.toLowerCase().includes(cs))
    );
    candidateSkillBonus = Math.round((directMatches.length / jobSkills.length) * 20);
  }

  let baseScore;
  if (jobSkills && jobSkills.length > 0) {
    baseScore = Math.round(tokenScore * 0.35 + skillScore * 0.50 + candidateSkillBonus * (100 / 20) * 0.15);
  } else {
    baseScore = tokenScore;
  }

  // Experience alignment
  const exp = signals.totalExperience || 0;
  if (expMin !== undefined && exp < expMin) {
    const gap = expMin - exp;
    baseScore = Math.max(10, baseScore - Math.min(gap * 8, 30));
  } else if (expMax !== undefined && exp > expMax + 5) {
    baseScore = Math.max(20, baseScore - 5);
  } else if (expMin !== undefined && exp >= expMin) {
    baseScore = Math.min(100, baseScore + 8);
  }

  return Math.min(98, Math.max(0, Math.round(baseScore)));
}

function detectTechnologies(text) {
  const t = lower(text);
  const scores = {};
  for (const [tech, keywords] of Object.entries(TECHNOLOGY_RULES)) {
    let score = 0;
    for (const kw of keywords) {
      const matches = t.match(new RegExp(`\\b${escapeRegex(kw)}\\b`, 'gi'));
      if (matches) score += matches.length * (kw.length > 6 ? 2 : 1);
    }
    if (score > 0) scores[tech] = score;
  }
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  return { primary: sorted[0]?.[0] || 'Other', secondary: sorted.slice(1, 4).map(e => e[0]), scores };
}

function analyzeCandidate(input) {
  const {
    resumeText, jobDescription, jobSkills, emailBody, emailSubject,
    totalExperience = 0, education, skills, primaryTechnology: overrideTech,
    currentCompany, experienceMin, experienceMax,
  } = input;

  const combinedText = [resumeText || '', emailBody || '', emailSubject || ''].join(' ');
  const { primary: detectedPrimary, secondary, scores: techScores } = detectTechnologies(combinedText);

  let primary = overrideTech || (detectedPrimary !== 'Other' ? detectedPrimary : 'Other');
  const pl = primary.toLowerCase();
  if (pl.includes('ai') || pl.includes('ml') || pl.includes('machine learning') || pl.includes('data science')) primary = 'AI';
  else if (pl.includes('java')) primary = 'Java';
  else if (pl.includes('react')) primary = 'React';
  else if (pl.includes('pega')) primary = 'Pega';

  const resumeRaw = (resumeText || '').trim();
  const hasActualResume = resumeRaw.length > 50 &&
    !resumeRaw.toLowerCase().includes('could not find') &&
    !resumeRaw.toLowerCase().includes('no resume text');

  const effectiveCombined = [
    hasActualResume ? resumeRaw : (emailBody || ''),
    emailBody || '',
    emailSubject || '',
  ].join(' ');

  const educationScore     = scoreEducation(education?.degree, education?.university);
  const resumeScore        = scoreResume(effectiveCombined, hasActualResume);
  const communicationScore = scoreCommunication(effectiveCombined);
  const projectScore       = scoreProjects(effectiveCombined);
  const stabilityScore     = scoreStability(effectiveCombined, totalExperience);
  const experiencePoints   = Math.min(35, Math.round(totalExperience * 5));

  const overallScore = Math.round(
    educationScore     * 0.12 +
    resumeScore        * 0.18 +
    communicationScore * 0.15 +
    projectScore       * 0.18 +
    stabilityScore     * 0.12 +
    experiencePoints   * 0.25
  );

  const jdMatch = computeJDMatch(
    { resumeText: hasActualResume ? resumeRaw : '', emailBody, emailSubject, skills, primaryTechnology: primary, currentCompany, totalExperience },
    jobDescription, jobSkills, experienceMin, experienceMax
  );

  const topTechScore    = Object.values(techScores)[0] || 0;
  const confidenceScore = Math.min(95, Math.round(40 + topTechScore * 3));
  const { level: experienceLevel, seniority } = getExperienceLevel(totalExperience);
  const topSkills = extractTopSkills(effectiveCombined, skills);

  // Missing skills
  const missingSkills = [];
  if (jobSkills && jobSkills.length > 0) {
    const el = effectiveCombined.toLowerCase();
    for (const skill of jobSkills) {
      if (!new RegExp(`\\b${escapeRegex(skill.toLowerCase())}\\b`).test(el) && !missingSkills.includes(skill)) {
        missingSkills.push(skill);
        if (missingSkills.length >= 6) break;
      }
    }
  }

  // Strengths & Weaknesses
  const strengths = [];
  const weaknesses = [];
  if (educationScore >= 80)    strengths.push('Strong academic credentials');
  if (resumeScore >= 70)       strengths.push('Well-structured application with clear achievements');
  if (communicationScore >= 75) strengths.push('Excellent written communication');
  if (projectScore >= 70)      strengths.push('Strong project portfolio');
  if (stabilityScore >= 80)    strengths.push('Excellent employment stability');
  if (totalExperience >= 5)    strengths.push(`${totalExperience}+ years in ${primary}`);
  if (strengths.length === 0)  strengths.push('Candidate shows foundational technical skills');
  if (resumeScore < 50)        weaknesses.push('Application lacks quantified achievements');
  if (projectScore < 40)       weaknesses.push('Limited project portfolio evidence');
  if (stabilityScore < 50)     weaknesses.push('Potential job-hopping pattern');
  if (totalExperience < 1)     weaknesses.push('Limited professional experience');
  if (weaknesses.length === 0) weaknesses.push('No major concerns identified');

  // ── Recommendation: driven PURELY by JD match score ─────────────────────────
  const hasJD = !!(jobDescription || (jobSkills && jobSkills.length > 0));
  let recommendation, recommendationReason;

  if (!hasJD) {
    recommendation = 'PENDING';
    recommendationReason = 'No active Job Post available to score candidate against.';
  } else if (jdMatch >= 70) {
    recommendation = 'SHORTLIST';
    recommendationReason = `Strong JD match of ${jdMatch}% with ${totalExperience} yrs experience in ${primary}. Recommended for interview.`;
  } else if (jdMatch >= 45) {
    recommendation = 'REVIEW_LATER';
    recommendationReason = `Moderate JD match of ${jdMatch}% in ${primary}. Review profile before deciding.`;
  } else {
    recommendation = 'REJECT';
    recommendationReason = `Low JD match of ${jdMatch}% in ${primary}. Does not adequately meet the job requirements.`;
  }

  return {
    primaryTechnology: primary, secondaryTechnologies: secondary, technologyCategory: primary,
    inferredJobRole: `${primary} Engineer`, confidenceScore, experienceLevel, seniority,
    communicationQuality: communicationScore, resumeQuality: resumeScore, projectQuality: projectScore,
    employmentStability: stabilityScore, educationQuality: educationScore, overallScore, jdMatchScore: jdMatch,
    topSkills, missingSkills, strengths, weaknesses, recommendation, recommendationReason,
  };
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function run() {
  await mongoose.connect(MONGODB_URI);
  console.log('\n✅ Connected to MongoDB\n');

  const Candidate = mongoose.model('Candidate', new mongoose.Schema({}, { strict: false }), 'candidates');
  const AIAnalysis = mongoose.model('AIAnalysis', new mongoose.Schema({}, { strict: false }), 'aianalyses');
  const Job        = mongoose.model('Job',       new mongoose.Schema({}, { strict: false }), 'jobs');
  const Email      = mongoose.model('Email',     new mongoose.Schema({}, { strict: false }), 'emails');

  const activeCandidates = await Candidate.find({ isActive: { $ne: false }, isDuplicate: { $ne: true } });
  const activeJobs       = await Job.find({ isActive: true, status: 'ACTIVE' }).lean();

  console.log(`Found ${activeCandidates.length} active candidates and ${activeJobs.length} active jobs.\n`);
  console.log('─'.repeat(100));

  const jobCounters = {};
  for (const job of activeJobs) {
    jobCounters[String(job._id)] = { applicant: 0, shortlisted: 0, rejected: 0 };
  }

  for (const candidate of activeCandidates) {
    const candidateTech = candidate.primaryTechnology || candidate.technologyCategory || '';

    // Find best matching job via smart alias matching
    let matchingJob = null;
    if (candidateTech) {
      matchingJob = activeJobs.find(j => checkTechMatch(candidateTech, j.technologyCategory || '', j.title || '')) || null;
    }
    if (!matchingJob && activeJobs.length > 0) matchingJob = activeJobs[0];

    const latestEmail = await Email.findOne({ candidateId: candidate._id }).sort({ receivedAt: -1 }).lean();

    const aiResult = analyzeCandidate({
      resumeText:      candidate.resumeText || '',
      emailBody:       latestEmail?.bodyText || candidate.emailBody || '',
      emailSubject:    latestEmail?.subject  || candidate.emailSubject || '',
      jobDescription:  matchingJob ? [matchingJob.description, matchingJob.requirements].filter(Boolean).join(' ') : undefined,
      jobSkills:       matchingJob?.skills || [],
      skills:          candidate.skills || [],
      totalExperience: candidate.totalExperience || 0,
      primaryTechnology: candidate.primaryTechnology,
      currentCompany:  candidate.currentCompany,
      experienceMin:   matchingJob?.experienceMin,
      experienceMax:   matchingJob?.experienceMax,
    });

    const icon = aiResult.recommendation === 'SHORTLIST' ? '🟢' : aiResult.recommendation === 'REJECT' ? '🔴' : '🟡';
    console.log(`${icon}  ${String(candidate.name).padEnd(22)} | Tech: ${String(candidateTech).padEnd(10)} | Job: ${String(matchingJob?.title || 'None').padEnd(38)} | JD: ${String(aiResult.jdMatchScore + '%').padEnd(5)} | ${aiResult.recommendation}`);

    // Update candidate record
    await Candidate.findByIdAndUpdate(candidate._id, {
      jdMatchScore:  aiResult.jdMatchScore,
      recommendation: aiResult.recommendation,
      appliedJob:    matchingJob ? matchingJob._id : undefined,
    });

    // Update AIAnalysis record (upsert)
    await AIAnalysis.findOneAndUpdate(
      { candidateId: candidate._id },
      { candidateId: candidate._id, ...aiResult, analysisDate: new Date() },
      { upsert: true }
    );

    // Update job counters
    if (matchingJob) {
      const k = String(matchingJob._id);
      if (jobCounters[k]) {
        jobCounters[k].applicant++;
        if (aiResult.recommendation === 'SHORTLIST') jobCounters[k].shortlisted++;
        if (aiResult.recommendation === 'REJECT')    jobCounters[k].rejected++;
      }
    }
  }

  console.log('\n' + '─'.repeat(100));
  console.log('\n📊 Job Summary:\n');

  for (const job of activeJobs) {
    const k = String(job._id);
    const c = jobCounters[k] || { applicant: 0, shortlisted: 0, rejected: 0 };
    await Job.findByIdAndUpdate(job._id, {
      applicantCount:   c.applicant,
      shortlistedCount: c.shortlisted,
      rejectedCount:    c.rejected,
    });
    console.log(`  📌 ${String(job.title).padEnd(42)} | Applicants: ${c.applicant} | Shortlisted: ${c.shortlisted} | Rejected: ${c.rejected}`);
  }

  console.log('\n✅ All candidates and jobs updated successfully!\n');
  await mongoose.disconnect();
}

run().catch(console.error);
