const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

async function run() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  const Candidate = mongoose.model('Candidate', new mongoose.Schema({}, { strict: false }), 'candidates');
  const Job = mongoose.model('Job', new mongoose.Schema({}, { strict: false }), 'jobs');

  const totalCandidates = await Candidate.countDocuments({});
  const activeCandidates = await Candidate.countDocuments({ isActive: { $ne: false } });
  const duplicates = await Candidate.countDocuments({ isDuplicate: true });
  const nonDuplicates = await Candidate.countDocuments({ isDuplicate: { $ne: true } });

  console.log('Total Candidates in DB:', totalCandidates);
  console.log('Active Candidates (isActive !== false):', activeCandidates);
  console.log('Duplicates (isDuplicate === true):', duplicates);
  console.log('Non-Duplicates (isDuplicate !== true):', nonDuplicates);

  const sampleCandidates = await Candidate.find({}).limit(5).lean();
  console.log('Sample Candidates in DB:', sampleCandidates.map(c => ({ name: c.name, email: c.email, isActive: c.isActive, isDuplicate: c.isDuplicate })));

  const totalJobs = await Job.countDocuments({});
  console.log('Total Jobs in DB:', totalJobs);

  await mongoose.disconnect();
}

run().catch(console.error);
