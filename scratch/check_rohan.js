const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

async function run() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  const Candidate = mongoose.model('Candidate', new mongoose.Schema({}, { strict: false }), 'candidates');
  const AIAnalysis = mongoose.model('AIAnalysis', new mongoose.Schema({}, { strict: false }), 'aianalyses');
  const Job = mongoose.model('Job', new mongoose.Schema({}, { strict: false }), 'jobs');

  const rohan = await Candidate.findOne({ name: 'Rohan Mehta' }).lean();
  console.log('Rohan Candidate Document:', JSON.stringify(rohan, null, 2));

  if (rohan) {
    const analysis = await AIAnalysis.findOne({ candidateId: rohan._id }).lean();
    console.log('Rohan AIAnalysis Document:', JSON.stringify(analysis, null, 2));
  }

  const allJobs = await Job.find({}).lean();
  console.log('All Jobs in DB:', allJobs.map(j => ({ id: j._id, title: j.title, category: j.technologyCategory, isActive: j.isActive, status: j.status })));

  await mongoose.disconnect();
}

run().catch(console.error);
