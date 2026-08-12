const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

async function run() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  const Candidate = mongoose.model('Candidate', new mongoose.Schema({}, { strict: false }), 'candidates');

  const totalCandidatesQuery = { isActive: { $ne: false }, isDuplicate: { $ne: true } };
  const totalInDb = await Candidate.countDocuments({});
  console.log('Total in Collection:', totalInDb);

  const totalFiltered = await Candidate.countDocuments(totalCandidatesQuery);
  console.log('Total with Filter { isActive: { $ne: false }, isDuplicate: { $ne: true } }:', totalFiltered);

  const allRecords = await Candidate.find({}).lean();
  allRecords.forEach((c, idx) => {
    console.log(`[${idx}] Name: "${c.name}", Email: "${c.email}", isActive: ${c.isActive}, isDuplicate: ${c.isDuplicate}`);
  });

  await mongoose.disconnect();
}

run().catch(console.error);
