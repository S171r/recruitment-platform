/**
 * JavaScript Rule-Based AI Engine
 * Premium version with enhanced scoring logic and dynamic parameter detection.
 */

// ─── Technology Classification & Rules ────────────────────────────────────────

export const TECHNOLOGY_RULES: Record<string, string[]> = {
  Java: ['java', 'spring', 'spring boot', 'spring boot', 'hibernate', 'jpa', 'maven', 'gradle', 'j2ee', 'tomcat', 'microservices'],
  Pega: ['pega', 'prpc', 'pegasystems', 'pega bpm', 'pega platform', 'lsa', 'csa', 'cssa', 'clsa'],
  React: ['react', 'reactjs', 'redux', 'next.js', 'nextjs', 'typescript', 'javascript', 'html', 'css', 'tailwind'],
  Angular: ['angular', 'angularjs', 'rxjs', 'ngrx'],
  'Node.js': ['node', 'nodejs', 'express', 'nestjs', 'fastify'],
  Python: ['python', 'django', 'flask', 'fastapi', 'pandas', 'numpy'],
  '.NET': ['dotnet', '.net', 'c#', 'asp.net', 'entity framework'],
  Salesforce: ['salesforce', 'sfdc', 'apex', 'visualforce', 'lwc'],
  DevOps: ['devops', 'ci/cd', 'jenkins', 'gitlab', 'docker', 'kubernetes', 'terraform', 'ansible'],
  Cloud: ['aws', 'azure', 'gcp', 'google cloud'],
  AI: ['artificial intelligence', 'machine learning', 'deep learning', 'neural network', 'llm', 'gpt', 'nlp', 'computer vision', 'pytorch', 'tensorflow', 'keras', 'hugging face', 'data science'],
};

// Aliases for matching candidate categories with jobs dynamically
export const TECH_ALIASES: Record<string, string[]> = {
  AI: ['ai', 'ml', 'machine learning', 'deep learning', 'nlp', 'artificial intelligence', 'data science', 'llm', 'pytorch', 'tensorflow', 'hugging face', 'data scientist'],
  Java: ['java', 'spring', 'spring boot', 'springboot', 'hibernate', 'j2ee', 'jpa'],
  React: ['react', 'reactjs', 'react.js', 'next.js', 'nextjs', 'frontend', 'javascript', 'typescript', 'ui developer'],
  Pega: ['pega', 'prpc', 'pegasystems', 'pega bpm', 'lsa', 'csa', 'cssa', 'clsa', 'pega architect'],
};

export const EDUCATION_TIERS: Record<string, number> = {
  phd: 100, doctorate: 100,
  'master': 85, mtech: 85, 'msc': 85, mba: 82, 'me': 85, 'm.tech': 85, 'm.sc': 85,
  btech: 70, 'b.tech': 70, be: 70, 'b.e': 70, bsc: 65, 'b.sc': 65, bca: 60, mca: 75,
  diploma: 40, 'high school': 20,
};

const PREMIUM_INSTITUTIONS = ['iit', 'iim', 'nit', 'bits pilani', 'iiit', 'vit', 'mit', 'stanford', 'harvard', 'cambridge'];

// ─── Verification Helper ──────────────────────────────────────────────────────

/**
 * Checks if a candidate technology matches a job technology category or title dynamically.
 */
export function checkTechMatch(candidateTech: string, jobCategory: string, jobTitle: string): boolean {
  const cTech = (candidateTech || '').trim().toLowerCase();
  const jCat = (jobCategory || '').trim().toLowerCase();
  const jTitle = (jobTitle || '').trim().toLowerCase();

  if (!cTech) return false;

  // Direct check
  if (cTech === jCat || jCat.includes(cTech) || cTech.includes(jCat)) return true;
  if (jTitle.includes(cTech)) return true;

  // Alias checks
  for (const [key, aliases] of Object.entries(TECH_ALIASES)) {
    const candidateBelongs = cTech === key.toLowerCase() || aliases.some(alias => cTech.includes(alias));
    const jobBelongs = jCat === key.toLowerCase() || aliases.some(alias => jCat.includes(alias)) || aliases.some(alias => jTitle.includes(alias));

    if (candidateBelongs && jobBelongs) {
      return true;
    }
  }

  return false;
}

// ─── Input & Result Interfaces ───────────────────────────────────────────────

export interface AnalysisInput {
  resumeText: string;
  candidateName?: string;
  jobDescription?: string;
  jobSkills?: string[];
  emailBody?: string;
  emailSubject?: string;
  totalExperience?: number;
  education?: { degree?: string; university?: string };
  skills?: string[];
  primaryTechnology?: string;
  currentCompany?: string;
  experienceMin?: number;
  experienceMax?: number;
}

export interface AnalysisResult {
  primaryTechnology: string;
  secondaryTechnologies: string[];
  technologyCategory: string;
  inferredJobRole: string;
  confidenceScore: number;
  experienceLevel: string;
  seniority: string;
  communicationQuality: number;
  resumeQuality: number;
  projectQuality: number;
  employmentStability: number;
  educationQuality: number;
  overallScore: number;
  jdMatchScore: number;
  topSkills: string[];
  missingSkills: string[];
  strengths: string[];
  weaknesses: string[];
  recommendation: 'SHORTLIST' | 'REVIEW_LATER' | 'REJECT' | 'PENDING';
  recommendationReason: string;
}

// ─── Parameter Scoring Scripts ────────────────────────────────────────────────

function lowerText(t?: string): string {
  return (t || '').toLowerCase();
}

function scoreEducation(degree?: string, university?: string): number {
  let score = 50;
  const degLower = lowerText(degree);
  for (const [key, val] of Object.entries(EDUCATION_TIERS)) {
    if (degLower.includes(key)) { score = val; break; }
  }
  const uniLower = lowerText(university);
  if (PREMIUM_INSTITUTIONS.some(inst => uniLower.includes(inst))) score = Math.min(100, score + 15);
  return score;
}

/**
 * Score resume/communication quality.
 * Accepts the COMBINED text (resume + email body + subject) so that
 * candidates whose DOCX failed to parse still score reasonably based
 * on their detailed application email.
 */
function scoreResume(combinedText: string, hasActualResume: boolean): number {
  let score = hasActualResume ? 55 : 45; // baseline — email-only is still useful
  const lower = lowerText(combinedText);
  const wordCount = combinedText.split(/\s+/).filter(Boolean).length;

  // Penalise very thin content only when it is truly thin
  if (wordCount < 50) score -= 25;
  else if (wordCount < 120) score -= 10;
  else if (wordCount > 200) score += 10;
  else if (wordCount > 400) score += 18;

  // Quality signals
  if (lower.includes('project')) score += 8;
  if (lower.includes('achievement') || lower.includes('accomplishment') || lower.includes('delivered')) score += 7;
  if (/\d+\s*%|\d+\s*years?|₹\s*\d+|\$\s*\d+/.test(lower)) score += 6;
  if (lower.includes('linkedin') || lower.includes('github') || lower.includes('portfolio')) score += 5;
  if (lower.includes('certified') || lower.includes('certification')) score += 5;
  if (lower.includes('award') || lower.includes('recognition')) score += 4;
  if (lower.includes('master') || lower.includes('bachelor') || lower.includes('btech') || lower.includes('b.tech')) score += 5;

  return Math.min(100, Math.max(0, score));
}

function scoreCommunication(text: string): number {
  let score = 60;
  const lower = lowerText(text);
  const actionVerbs = ['led', 'built', 'designed', 'developed', 'architected', 'managed', 'delivered', 'improved', 'reduced', 'increased', 'launched', 'implemented'];
  const verbMatches = actionVerbs.filter(v => lower.includes(v)).length;
  score += verbMatches * 3;
  if (lower.match(/\b(\w+)\s+\1\b/)) score -= 5;
  const quantified = (lower.match(/\d+%|\d+x|\d+ million|\d+ billion/g) || []).length;
  score += quantified * 4;
  return Math.min(100, Math.max(0, score));
}

function scoreProjects(text: string): number {
  let score = 40;
  const lower = lowerText(text);
  const projectSection = lower.includes('project');
  if (projectSection) score += 15;
  const projectCount = (lower.match(/project\s*\d+|project:/gi) || []).length;
  score += Math.min(projectCount * 8, 30);
  if (lower.includes('github') || lower.includes('gitlab')) score += 10;
  if (lower.match(/deployed|production|live|hosting/)) score += 10;
  return Math.min(100, Math.max(0, score));
}

function scoreEmploymentStability(text: string, experience?: number): number {
  let score = 70;
  const lower = lowerText(text);
  const months = (lower.match(/\d+\s*months?/gi) || []).length;
  if (months > 3) score -= 10;
  const years = (lower.match(/\d+\s*years?/gi) || []).map(m => parseInt(m));
  const maxTenure = years.length ? Math.max(...years) : 0;
  if (maxTenure >= 3) score += 15;
  if (maxTenure >= 5) score += 10;
  if (experience && experience > 0) score += Math.min(experience * 2, 20);
  return Math.min(100, Math.max(0, score));
}

function getExperienceLevel(years: number): { level: string; seniority: string } {
  if (years < 1) return { level: 'INTERN', seniority: 'Intern' };
  if (years < 3) return { level: 'JUNIOR', seniority: 'Junior' };
  if (years < 5) return { level: 'MID', seniority: 'Mid-Level' };
  if (years < 8) return { level: 'SENIOR', seniority: 'Senior' };
  if (years < 12) return { level: 'LEAD', seniority: 'Lead / Staff' };
  if (years < 18) return { level: 'PRINCIPAL', seniority: 'Principal / Architect' };
  return { level: 'DIRECTOR', seniority: 'Director / VP' };
}

function extractTopSkills(text: string, skills?: string[]): string[] {
  const lower = lowerText(text);
  const allSkillKeywords = Object.values(TECHNOLOGY_RULES).flat();
  const detected = allSkillKeywords.filter(kw => {
    const rx = new RegExp(`\\b${kw.replace(/\./g, '\\.')}\\b`, 'i');
    return rx.test(lower);
  });
  const fromProfile = skills || [];
  const combined = [...new Set([...fromProfile, ...detected])];
  return combined.slice(0, 10);
}

function buildStrengths(scores: { education: number; resume: number; communication: number; projects: number; stability: number }, experience: number, primary: string): string[] {
  const strengths: string[] = [];
  if (scores.education >= 80) strengths.push('Strong academic credentials from a premier institution');
  if (scores.resume >= 75) strengths.push('Well-structured, detailed resume with quantified achievements');
  if (scores.communication >= 80) strengths.push('Excellent written communication and articulation');
  if (scores.projects >= 70) strengths.push('Solid project portfolio with real-world implementations');
  if (scores.stability >= 80) strengths.push('Strong employment stability with long tenures');
  if (experience >= 5) strengths.push(`${experience}+ years of hands-on experience in ${primary}`);
  if (strengths.length === 0) strengths.push('Candidate shows foundational technical skills');
  return strengths;
}

function buildWeaknesses(scores: { education: number; resume: number; communication: number; projects: number; stability: number }, experience: number): string[] {
  const weaknesses: string[] = [];
  if (scores.education < 50) weaknesses.push('Educational background may not meet standard requirements');
  if (scores.resume < 50) weaknesses.push('Resume lacks quantified achievements and project details');
  if (scores.communication < 50) weaknesses.push('Resume communication quality could be improved');
  if (scores.projects < 40) weaknesses.push('Limited evidence of project work or portfolio');
  if (scores.stability < 50) weaknesses.push('Potential job-hopping pattern detected');
  if (experience < 1) weaknesses.push('Limited professional experience — may need mentoring');
  if (weaknesses.length === 0) weaknesses.push('No major concerns identified');
  return weaknesses;
}

export function computeJDMatchFromText(
  candidateSignals: {
    resumeText?: string;
    emailBody?: string;
    emailSubject?: string;
    skills?: string[];
    primaryTechnology?: string;
    currentCompany?: string;
    totalExperience?: number;
  },
  jobDescription?: string,
  jobSkills?: string[],
  experienceMin?: number,
  experienceMax?: number
): number {
  if (!jobDescription && (!jobSkills || !jobSkills.length)) return 0;

  // Build a rich candidate signal — use BOTH resume AND email (email often has
  // more structured info when the DOCX parse fails).
  const resumeRaw = (candidateSignals.resumeText || '').trim();
  const emailRaw  = (candidateSignals.emailBody  || '').trim();
  const isResumeEmpty =
    !resumeRaw ||
    resumeRaw.toLowerCase().includes('could not find') ||
    resumeRaw.toLowerCase().includes('no resume text') ||
    resumeRaw.length < 30;

  // When DOCX parse fails, the email body carries the real data.
  const effectiveText = [
    isResumeEmpty ? emailRaw : resumeRaw,
    emailRaw,
    candidateSignals.emailSubject || '',
    (candidateSignals.skills || []).join(' '),
    candidateSignals.primaryTechnology || '',
    candidateSignals.currentCompany || '',
  ].join(' ').toLowerCase();

  const jdText = [
    jobDescription || '',
    (jobSkills || []).join(' '),
  ].join(' ').toLowerCase();

  // ── Token overlap score ────────────────────────────────────────────────────
  const STOP_WORDS = new Set([
    'with', 'have', 'from', 'this', 'that', 'they', 'will', 'would', 'should',
    'about', 'there', 'their', 'which', 'where', 'when', 'what', 'who', 'how',
    'team', 'work', 'role', 'year', 'years', 'experience', 'building', 'scalable',
    'using', 'details', 'apply', 'position', 'please', 'regards', 'candidate',
    'developer', 'required', 'requirements', 'looking', 'seeking', 'strong',
    'excellent', 'good', 'great', 'must', 'well', 'also', 'need', 'best',
  ]);

  const jdTokens = [...new Set(
    jdText.split(/\W+/).filter(w => w.length > 2 && !STOP_WORDS.has(w))
  )];

  let tokenMatches = 0;
  for (const token of jdTokens) {
    if (new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(effectiveText)) {
      tokenMatches++;
    }
  }
  const tokenScore = jdTokens.length > 0
    ? Math.round((tokenMatches / jdTokens.length) * 100)
    : 50;

  // ── Skill-list score (most reliable signal) ────────────────────────────────
  let skillScore = 0;
  if (jobSkills && jobSkills.length > 0) {
    const matched = jobSkills.filter(skill => {
      const rx = new RegExp(
        `\\b${skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`
      );
      return rx.test(effectiveText);
    });
    skillScore = Math.round((matched.length / jobSkills.length) * 100);
  }

  // ── Candidate skill-array direct intersection ──────────────────────────────
  let candidateSkillBonus = 0;
  if (jobSkills && jobSkills.length > 0 && candidateSignals.skills?.length) {
    const candidateSkillsLower = candidateSignals.skills.map(s => s.toLowerCase());
    const directMatches = jobSkills.filter(s =>
      candidateSkillsLower.some(cs => cs.includes(s.toLowerCase()) || s.toLowerCase().includes(cs))
    );
    candidateSkillBonus = Math.round((directMatches.length / jobSkills.length) * 20);
  }

  // ── Combine: if skills list available, weight it heavily ──────────────────
  let baseScore: number;
  if (jobSkills && jobSkills.length > 0) {
    // 35% token overlap + 50% skill match + 15% direct candidate skills
    baseScore = Math.round(tokenScore * 0.35 + skillScore * 0.50 + candidateSkillBonus * 0.15 * 100 / 20);
  } else {
    baseScore = tokenScore;
  }

  // ── Experience alignment bonus / penalty ──────────────────────────────────
  const exp = candidateSignals.totalExperience || 0;
  if (experienceMin !== undefined && exp < experienceMin) {
    const gap = experienceMin - exp;
    // Penalise proportionally — capped so the score never falls below 10
    baseScore = Math.max(10, baseScore - Math.min(gap * 8, 30));
  } else if (experienceMax !== undefined && exp > experienceMax + 5) {
    baseScore = Math.max(20, baseScore - 5); // minor overqualification penalty
  } else if (experienceMin !== undefined && exp >= experienceMin) {
    baseScore = Math.min(100, baseScore + 8); // experience-fit bonus
  }

  return Math.min(98, Math.max(0, Math.round(baseScore)));
}

export function detectTechnologies(text: string): { primary: string; secondary: string[]; scores: Record<string, number> } {
  const lower = lowerText(text);
  const scores: Record<string, number> = {};

  for (const [tech, keywords] of Object.entries(TECHNOLOGY_RULES)) {
    let score = 0;
    for (const kw of keywords) {
      const regex = new RegExp(`\\b${kw.replace(/\./g, '\\.')}\\b`, 'gi');
      const matches = lower.match(regex);
      if (matches) {
        score += matches.length * (kw.length > 6 ? 2 : 1);
      }
    }
    if (score > 0) scores[tech] = score;
  }

  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  let primary = sorted[0]?.[0] || 'Other';
  
  // Normalize "Spring Boot" -> "Java"
  if (primary === 'Spring Boot') primary = 'Java';

  const secondary = sorted.slice(1, 4).map(e => e[0]);

  return { primary, secondary, scores };
}

// ─── Main Analysis Entry Point ───────────────────────────────────────────────

export function analyzeCandidate(input: AnalysisInput): AnalysisResult {
  const {
    resumeText,
    jobDescription,
    jobSkills,
    emailBody,
    emailSubject,
    totalExperience = 0,
    education,
    skills,
    primaryTechnology: overrideTech,
    currentCompany,
    experienceMin,
    experienceMax
  } = input;

  const combinedText = [
    resumeText || '',
    emailBody || '',
    emailSubject || ''
  ].join(' ');

  // Technology classification
  const { primary: detectedPrimary, secondary, scores: techScores } = detectTechnologies(combinedText);
  let primary = overrideTech || (detectedPrimary !== 'Other' ? detectedPrimary : 'Other');
  
  // Custom normalization (e.g. "AI & ML" or "Machine Learning" -> "AI")
  const primaryLower = primary.toLowerCase();
  if (primaryLower.includes('ai') || primaryLower.includes('ml') || primaryLower.includes('machine learning') || primaryLower.includes('data science')) {
    primary = 'AI';
  } else if (primaryLower.includes('java')) {
    primary = 'Java';
  } else if (primaryLower.includes('react')) {
    primary = 'React';
  } else if (primaryLower.includes('pega')) {
    primary = 'Pega';
  }

  const technologyCategory = primary;
  const inferredJobRole = `${primary} Engineer`;

  // ── Check if resume text is genuinely available ────────────────────────────
  const resumeRaw = (resumeText || '').trim();
  const hasActualResume =
    resumeRaw.length > 50 &&
    !resumeRaw.toLowerCase().includes('could not find') &&
    !resumeRaw.toLowerCase().includes('no resume text');

  // When DOCX fails, fall back to email body for all scoring
  const effectiveCombinedText = [
    hasActualResume ? resumeRaw : (emailBody || ''),
    emailBody || '',
    emailSubject || '',
  ].join(' ');

  // ── Dynamic parameter metrics ─────────────────────────────────────────────
  const educationScore    = scoreEducation(education?.degree, education?.university);
  const resumeScore       = scoreResume(effectiveCombinedText, hasActualResume);
  const communicationScore = scoreCommunication(effectiveCombinedText);
  const projectScore      = scoreProjects(effectiveCombinedText);
  const stabilityScore    = scoreEmploymentStability(effectiveCombinedText, totalExperience);

  // Experience contribution: up to 35 pts for 7+ years
  const experiencePoints = Math.min(35, Math.round(totalExperience * 5));

  // Overall score: weighted blend across all soft/hard dimensions
  const overallScore = Math.round(
    educationScore     * 0.12 +
    resumeScore        * 0.18 +
    communicationScore * 0.15 +
    projectScore       * 0.18 +
    stabilityScore     * 0.12 +
    experiencePoints   * 0.25
  );

  const jdMatch = computeJDMatchFromText(
    { resumeText: hasActualResume ? resumeRaw : '', emailBody, emailSubject, skills, primaryTechnology: primary, currentCompany, totalExperience },
    jobDescription,
    jobSkills,
    experienceMin,
    experienceMax
  );

  const topTechScore = Object.values(techScores)[0] || 0;
  const confidenceScore = Math.min(95, Math.round(40 + topTechScore * 3));

  const { level: experienceLevel, seniority } = getExperienceLevel(totalExperience);
  const topSkills = extractTopSkills(effectiveCombinedText, skills);

  // ── Missing skills — compare against effective combined text ──────────────
  const missingSkills: string[] = [];
  if (jobSkills && jobSkills.length > 0) {
    const effectiveLower = effectiveCombinedText.toLowerCase();
    for (const skill of jobSkills) {
      const rx = new RegExp(`\\b${skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
      if (!rx.test(effectiveLower) && !missingSkills.includes(skill)) {
        missingSkills.push(skill);
        if (missingSkills.length >= 6) break;
      }
    }
  } else if (jobDescription) {
    const jdWords = [...new Set(jobDescription.toLowerCase().split(/\W+/).filter(w => w.length > 4))];
    const effectiveLower = effectiveCombinedText.toLowerCase();
    for (const word of jdWords) {
      if (!effectiveLower.includes(word) && !missingSkills.includes(word)) {
        missingSkills.push(word);
        if (missingSkills.length >= 5) break;
      }
    }
  }

  const scoreSet = { education: educationScore, resume: resumeScore, communication: communicationScore, projects: projectScore, stability: stabilityScore };
  const strengths = buildStrengths(scoreSet, totalExperience, primary);
  const weaknesses = buildWeaknesses(scoreSet, totalExperience);

  const hasJD = !!(jobDescription || (jobSkills && jobSkills.length > 0));

  // ── Recommendation — driven PURELY by JD match score ─────────────────────
  // overallScore is a supporting metric shown in the UI; the recommendation
  // decision is based on the JD-match percentage alone so that rich matches
  // are never down-graded due to resume parse failures.
  let recommendation: 'SHORTLIST' | 'REVIEW_LATER' | 'REJECT' | 'PENDING';
  let recommendationReason: string;

  if (!hasJD) {
    recommendation = 'PENDING';
    recommendationReason = 'No active Job Post available to score candidate against.';
  } else if (jdMatch >= 70) {
    // Strong match — shortlist regardless of resume quality
    recommendation = 'SHORTLIST';
    recommendationReason = `Strong JD match of ${jdMatch}% with ${totalExperience} yrs experience in ${primary}. Recommended for interview.`;
  } else if (jdMatch >= 45) {
    // Partial match — human review
    recommendation = 'REVIEW_LATER';
    recommendationReason = `Moderate JD match of ${jdMatch}% in ${primary}. Review profile before deciding.`;
  } else {
    // Weak match — reject
    recommendation = 'REJECT';
    recommendationReason = `Low JD match of ${jdMatch}% in ${primary}. Does not adequately meet the job requirements.`;
  }

  return {
    primaryTechnology: primary,
    secondaryTechnologies: secondary,
    technologyCategory,
    inferredJobRole,
    confidenceScore,
    experienceLevel,
    seniority,
    communicationQuality: communicationScore,
    resumeQuality: resumeScore,
    projectQuality: projectScore,
    employmentStability: stabilityScore,
    educationQuality: educationScore,
    overallScore,
    jdMatchScore: jdMatch,
    topSkills,
    missingSkills,
    strengths,
    weaknesses,
    recommendation,
    recommendationReason,
  };
}
