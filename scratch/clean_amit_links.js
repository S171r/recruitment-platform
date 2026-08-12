const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

const CandidateSchema = new mongoose.Schema({}, { strict: false });
const EmailSchema = new mongoose.Schema({}, { strict: false });
const AttachmentSchema = new mongoose.Schema({}, { strict: false });

const Candidate = mongoose.models.Candidate || mongoose.model('Candidate', CandidateSchema, 'candidates');
const Email = mongoose.models.Email || mongoose.model('Email', EmailSchema, 'emails');
const Attachment = mongoose.models.Attachment || mongoose.model('Attachment', AttachmentSchema, 'attachments');

async function run() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  // Find the primary Amit Sharma
  const primaryAmit = await Candidate.findOne({ name: /Amit Sharma/i, isDuplicate: { $ne: true } }).lean();
  if (!primaryAmit) {
    console.log('Primary Amit Sharma not found!');
    await mongoose.disconnect();
    return;
  }
  console.log(`Primary Amit Sharma ID: ${primaryAmit._id}`);

  // Find all other Amit Sharmas
  const otherAmits = await Candidate.find({ name: /Amit Sharma/i, _id: { $ne: primaryAmit._id } }).lean();
  console.log(`Found ${otherAmits.length} other Amit Sharma copies in DB.`);

  const secondaryIds = otherAmits.map(c => c._id);

  // Set their isDuplicate to true, duplicateOf to primaryAmit._id
  if (secondaryIds.length > 0) {
    await Candidate.updateMany(
      { _id: { $in: secondaryIds } },
      { $set: { isDuplicate: true, duplicateOf: primaryAmit._id } }
    );
    console.log(`Updated duplicateOf to primary Amit Sharma on all copy records.`);

    // Re-link emails and attachments to primary Amit Sharma
    const emailResult = await Email.updateMany(
      { candidateId: { $in: [primaryAmit._id, ...secondaryIds] } },
      { $set: { candidateId: primaryAmit._id } }
    );
    console.log(`Merged ${emailResult.modifiedCount} emails into primary Amit Sharma.`);

    const attResult = await Attachment.updateMany(
      { candidateId: { $in: [primaryAmit._id, ...secondaryIds] } },
      { $set: { candidateId: primaryAmit._id } }
    );
    console.log(`Merged ${attResult.modifiedCount} attachments into primary Amit Sharma.`);
  }

  // Also do same for Rohan Mehta
  const primaryRohan = await Candidate.findOne({ name: /Rohan Mehta/i, isDuplicate: { $ne: true } }).lean();
  if (primaryRohan) {
    console.log(`Primary Rohan Mehta ID: ${primaryRohan._id}`);
    const otherRohans = await Candidate.find({ name: /Rohan Mehta/i, _id: { $ne: primaryRohan._id } }).lean();
    console.log(`Found ${otherRohans.length} other Rohan Mehta copies.`);
    if (otherRohans.length > 0) {
      const rohanSecIds = otherRohans.map(c => c._id);
      await Candidate.updateMany(
        { _id: { $in: rohanSecIds } },
        { $set: { isDuplicate: true, duplicateOf: primaryRohan._id } }
      );
      await Email.updateMany(
        { candidateId: { $in: [primaryRohan._id, ...rohanSecIds] } },
        { $set: { candidateId: primaryRohan._id } }
      );
      await Attachment.updateMany(
        { candidateId: { $in: [primaryRohan._id, ...rohanSecIds] } },
        { $set: { candidateId: primaryRohan._id } }
      );
    }
  }

  await mongoose.disconnect();
  console.log('\nDisconnected');
}

run().catch(console.error);
