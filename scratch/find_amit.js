const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

// Define schemas inline
const CandidateSchema = new mongoose.Schema({}, { strict: false });

const Candidate = mongoose.models.Candidate || mongoose.model('Candidate', CandidateSchema, 'candidates');

async function run() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  console.log('\n--- Searching for Candidate with ID 6a79ca7c307517c3975b6ac8 ---');
  const candidate = await Candidate.findById('6a79ca7c307517c3975b6ac8').lean();
  if (candidate) {
    console.log(JSON.stringify(candidate, null, 2));
  } else {
    console.log('Candidate not found!');
  }

  await mongoose.disconnect();
  console.log('\nDisconnected');
}

run().catch(console.error);
