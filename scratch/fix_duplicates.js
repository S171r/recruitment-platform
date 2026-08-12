const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

// Define schemas inline
const CandidateSchema = new mongoose.Schema({}, { strict: false });
const EmailSchema = new mongoose.Schema({}, { strict: false });
const AttachmentSchema = new mongoose.Schema({}, { strict: false });

const Candidate = mongoose.models.Candidate || mongoose.model('Candidate', CandidateSchema, 'candidates');
const Email = mongoose.models.Email || mongoose.model('Email', EmailSchema, 'emails');
const Attachment = mongoose.models.Attachment || mongoose.model('Attachment', AttachmentSchema, 'attachments');

async function run() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  // Find all duplicates
  const duplicates = await Candidate.find({ isDuplicate: true }).lean();
  console.log(`Found ${duplicates.length} duplicate candidate records in DB.`);

  for (const dup of duplicates) {
    if (!dup.duplicateOf) continue;
    const primary = await Candidate.findById(dup.duplicateOf).lean();
    if (!primary) continue;

    const dupName = (dup.name || '').trim().toLowerCase();
    const primName = (primary.name || '').trim().toLowerCase();

    // If names are different, they are different people!
    if (dupName !== primName && dupName !== 's s' && primName !== 's s') {
      console.log(`\nFixing Candidate "${dup.name}" (ID: ${dup._id}) who was falsely merged into "${primary.name}" (ID: ${primary._id})`);
      
      // 1. Reset duplicate flags
      await Candidate.updateOne(
        { _id: dup._id },
        { $set: { isDuplicate: false }, $unset: { duplicateOf: 1 } }
      );
      console.log(`- Restored candidate status to active (isDuplicate: false)`);

      // 2. Link emails back to this candidate
      // We look for emails that came from this name
      const emailsCount = await Email.updateMany(
        { 
          candidateId: primary._id, 
          $or: [
            { fromName: new RegExp(dup.name, 'i') },
            { bodyText: new RegExp(dup.name, 'i') },
            { subject: new RegExp(dup.name, 'i') }
          ]
        },
        { $set: { candidateId: dup._id } }
      );
      console.log(`- Re-linked ${emailsCount.modifiedCount} emails back to "${dup.name}"`);

      // 3. Link attachments back to this candidate
      const attachmentsCount = await Attachment.updateMany(
        { 
          candidateId: primary._id,
          filename: new RegExp(dup.name.split(' ')[0], 'i')
        },
        { $set: { candidateId: dup._id } }
      );
      console.log(`- Re-linked ${attachmentsCount.modifiedCount} attachments back to "${dup.name}"`);
    } else if (primName === 's s' || dupName === 's s') {
      // If one of them has name "S S", they are definitely different if the other has a real name like "Amit Sharma"!
      console.log(`\nFixing Candidate "${dup.name}" (ID: ${dup._id}) falsely merged with "S S" (ID: ${primary._id})`);
      
      await Candidate.updateOne(
        { _id: dup._id },
        { $set: { isDuplicate: false }, $unset: { duplicateOf: 1 } }
      );
      console.log(`- Restored candidate status to active`);

      // Link emails containing this name back to the correct candidate
      const emailsCount = await Email.updateMany(
        { 
          candidateId: primary._id, 
          $or: [
            { fromName: new RegExp(dup.name, 'i') },
            { bodyText: new RegExp(dup.name, 'i') }
          ]
        },
        { $set: { candidateId: dup._id } }
      );
      console.log(`- Re-linked ${emailsCount.modifiedCount} emails`);
    }
  }

  // Also make sure at least one Amit Sharma is the primary one, and the others are duplicate of that Amit Sharma
  const amitCandidates = await Candidate.find({ name: /Amit Sharma/i, isDuplicate: false }).sort({ createdAt: 1 }).lean();
  if (amitCandidates.length > 1) {
    const primaryAmit = amitCandidates[0];
    const secondaryAmitIds = amitCandidates.slice(1).map(c => c._id);
    
    await Candidate.updateMany(
      { _id: { $in: secondaryAmitIds } },
      { $set: { isDuplicate: true, duplicateOf: primaryAmit._id } }
    );
    console.log(`\nDeduplicated Amit Sharma copies: kept primary ${primaryAmit._id} and marked ${secondaryAmitIds.length} copies as duplicates.`);
  }

  await mongoose.disconnect();
  console.log('\nDisconnected');
}

run().catch(console.error);
