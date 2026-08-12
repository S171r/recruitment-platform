const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

const CandidateSchema = new mongoose.Schema({}, { strict: false });
const EmailSchema = new mongoose.Schema({}, { strict: false });

const Candidate = mongoose.models.Candidate || mongoose.model('Candidate', CandidateSchema, 'candidates');
const Email = mongoose.models.Email || mongoose.model('Email', EmailSchema, 'emails');

async function run() {
  await mongoose.connect(MONGODB_URI);

  const email = await Email.findOne({ fromName: /Amit Sharma/i }).lean();
  console.log('Email Document:');
  console.log(JSON.stringify(email, null, 2));

  await mongoose.disconnect();
}

run().catch(console.error);
