const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

const JobSchema = new mongoose.Schema({}, { strict: false });
const UserSchema = new mongoose.Schema({}, { strict: false });
const CandidateSchema = new mongoose.Schema({}, { strict: false });
const EmailSchema = new mongoose.Schema({}, { strict: false });

const Job = mongoose.models.Job || mongoose.model('Job', JobSchema, 'jobs');
const User = mongoose.models.User || mongoose.model('User', UserSchema, 'users');
const Candidate = mongoose.models.Candidate || mongoose.model('Candidate', CandidateSchema, 'candidates');
const Email = mongoose.models.Email || mongoose.model('Email', EmailSchema, 'emails');

function computeJDMatchFromText(candidateSignals, jobDescription, jobSkills) {
  if (!jobDescription && (!jobSkills || !jobSkills.length)) return 65;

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

  if (uniqueJdTokens.length === 0) return 65;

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

  return Math.min(98, Math.max(25, baseScore));
}

async function run() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  const admin = await User.findOne({ role: 'ADMIN' }).lean();
  const createdBy = admin ? admin._id : new mongoose.Types.ObjectId();

  const initialJobs = [
    {
      title: 'Senior Java Developer',
      department: 'Engineering',
      location: 'Bangalore / Remote',
      workMode: 'HYBRID',
      jobType: 'FULL_TIME',
      status: 'ACTIVE',
      technologyCategory: 'Java',
      experienceMin: 4,
      experienceMax: 8,
      openings: 3,
      skills: ['Java', 'Spring Boot', 'Microservices', 'REST API', 'SQL', 'Hibernate'],
      description: 'We are seeking a Senior Java Developer with extensive experience building scalable microservices and backend systems using Java, Spring Boot, REST APIs, and SQL databases.',
      requirements: 'Strong proficiency in Java 11+, Spring Boot, Microservices architecture, RESTful web services, and relational databases. Experience with Docker/Kubernetes is a plus.',
      createdBy,
      isActive: true,
    },
    {
      title: 'Pega Lead Developer',
      department: 'Enterprise Solutions',
      location: 'Hyderabad',
      workMode: 'HYBRID',
      jobType: 'FULL_TIME',
      status: 'ACTIVE',
      technologyCategory: 'Pega',
      experienceMin: 3,
      experienceMax: 7,
      openings: 2,
      skills: ['Pega', 'PRPC', 'Case Management', 'Data Pages', 'Flows', 'REST Integrations'],
      description: 'Looking for an experienced Pega Lead Developer to design, implement, and optimize Pega BPM applications, Case Management, Data Transforms, Activities, and Queue Processors.',
      requirements: 'Certified Pega System Architect (CSA/CSSA) with hands-on experience in Pega 8.x, Case Management, REST Integrations, and Data Pages.',
      createdBy,
      isActive: true,
    },
    {
      title: 'React Frontend Engineer',
      department: 'Frontend Engineering',
      location: 'Mumbai / Remote',
      workMode: 'REMOTE',
      jobType: 'FULL_TIME',
      status: 'ACTIVE',
      technologyCategory: 'React',
      experienceMin: 2,
      experienceMax: 6,
      openings: 4,
      skills: ['React', 'JavaScript', 'TypeScript', 'Next.js', 'Redux', 'HTML5', 'CSS3'],
      description: 'We are looking for a creative React Frontend Engineer to build modern, responsive, and performance-optimized user interfaces using React, Next.js, and TypeScript.',
      requirements: 'Solid understanding of React hooks, state management (Redux/Zustand), TypeScript, CSS/Tailwind, and modern frontend build tools.',
      createdBy,
      isActive: true,
    },
    {
      title: 'AI & Machine Learning Engineer',
      department: 'Data & AI',
      location: 'Bangalore',
      workMode: 'HYBRID',
      jobType: 'FULL_TIME',
      status: 'ACTIVE',
      technologyCategory: 'AI',
      experienceMin: 3,
      experienceMax: 8,
      openings: 2,
      skills: ['Python', 'Machine Learning', 'TensorFlow', 'PyTorch', 'Data Science', 'NLP'],
      description: 'Seeking an AI & ML Engineer to design, train, and deploy predictive models, natural language processing algorithms, and deep learning pipelines.',
      requirements: 'Master or Bachelor degree in Computer Science/Data Science. Hands-on experience with Python, Scikit-Learn, PyTorch/TensorFlow, and ML model deployment.',
      createdBy,
      isActive: true,
    }
  ];

  for (const jobData of initialJobs) {
    const existing = await Job.findOne({ title: jobData.title, isActive: true });
    if (!existing) {
      await Job.create(jobData);
      console.log(`Created Job Posting: "${jobData.title}" (${jobData.technologyCategory})`);
    } else {
      console.log(`Job Posting already exists: "${jobData.title}"`);
    }
  }

  // Now re-evaluate all candidates against these jobs using Email Body Text + Resume Text!
  const candidates = await Candidate.find({ isActive: { $ne: false }, isDuplicate: { $ne: true } }).lean();
  const activeJobs = await Job.find({ isActive: true }).lean();

  console.log(`\nRe-scoring ${candidates.length} active candidates against Job Descriptions + Sender Email Body Text...`);

  for (const c of candidates) {
    const latestEmail = await Email.findOne({ candidateId: c._id }).sort({ receivedAt: -1 }).lean();
    const tech = c.primaryTechnology || c.technologyCategory || 'Java';

    let matchingJob = activeJobs.find(j => 
      (j.technologyCategory && j.technologyCategory.toLowerCase().includes(tech.toLowerCase())) ||
      (j.title && j.title.toLowerCase().includes(tech.toLowerCase()))
    ) || activeJobs[0];

    const score = computeJDMatchFromText(
      {
        resumeText: c.resumeText,
        emailBody: latestEmail?.bodyText || c.emailBody,
        emailSubject: latestEmail?.subject || c.emailSubject,
        skills: c.skills,
        primaryTechnology: c.primaryTechnology,
        currentCompany: c.currentCompany,
      },
      matchingJob ? [matchingJob.description, matchingJob.requirements].filter(Boolean).join(' ') : '',
      matchingJob ? (matchingJob.skills || []) : []
    );

    const recommendation = score >= 70 ? 'SHORTLIST' : score >= 45 ? 'REVIEW_LATER' : 'REJECT';

    await Candidate.findByIdAndUpdate(c._id, {
      jdMatchScore: score,
      recommendation: recommendation,
      appliedJob: matchingJob?._id || undefined,
    });

    console.log(`- Candidate "${c.name || 'Candidate'}" (${tech}) matched with "${matchingJob?.title}": Score = ${score}%, Recommendation = ${recommendation}`);
  }

  await mongoose.disconnect();
  console.log('\nDisconnected');
}

run().catch(console.error);
