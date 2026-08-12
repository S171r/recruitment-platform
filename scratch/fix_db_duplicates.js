const { MongoClient } = require('mongodb');

const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

async function fix() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db('recruitment_platform');

  // ---- STEP 1: Remove duplicate emails (keep oldest per fromEmail+subject) ----
  console.log('\n--- Cleaning duplicate emails ---');
  const allEmails = await db.collection('emails').find({}).sort({ createdAt: 1 }).toArray();
  const seenEmails = new Map();
  const emailsToDelete = [];

  for (const email of allEmails) {
    const key = `${(email.fromEmail||'').toLowerCase()}|${(email.subject||'').toLowerCase()}`;
    if (seenEmails.has(key)) {
      emailsToDelete.push(email._id);
    } else {
      seenEmails.set(key, email._id);
    }
  }

  if (emailsToDelete.length > 0) {
    const result = await db.collection('emails').deleteMany({ _id: { $in: emailsToDelete } });
    console.log(`Deleted ${result.deletedCount} duplicate email records`);
  } else {
    console.log('No duplicate emails found');
  }

  // ---- STEP 2: Remove duplicate candidates (keep oldest per email address) ----
  console.log('\n--- Cleaning duplicate candidates ---');
  const allCandidates = await db.collection('candidates').find({}).sort({ createdAt: 1 }).toArray();
  const seenCandidates = new Map();
  const candidatesToDelete = [];

  for (const c of allCandidates) {
    if (!c.email) continue;
    const key = c.email.toLowerCase().trim();
    if (seenCandidates.has(key)) {
      candidatesToDelete.push(c._id);
    } else {
      seenCandidates.set(key, c._id);
    }
  }

  if (candidatesToDelete.length > 0) {
    const result = await db.collection('candidates').deleteMany({ _id: { $in: candidatesToDelete } });
    console.log(`Deleted ${result.deletedCount} duplicate candidate records`);
  } else {
    console.log('No duplicate candidates found');
  }

  // ---- STEP 3: Drop old email index and create proper unique one ----
  console.log('\n--- Fixing email messageId index ---');
  const emailIndexes = await db.collection('emails').indexes();
  for (const idx of emailIndexes) {
    if (idx.key && idx.key.messageId) {
      try { await db.collection('emails').dropIndex(idx.name); console.log('Dropped old messageId index:', idx.name); } catch(e) { console.log('Could not drop:', e.message); }
    }
  }
  await db.collection('emails').createIndex({ messageId: 1 }, { unique: true, name: 'messageId_unique', background: true });
  console.log('Created unique index on emails.messageId');

  // Also update all existing emails to have a normalized messageId based on fromEmail+subject
  // (so future lookups can find them)
  console.log('\n--- Normalizing existing email messageIds ---');
  const remainingEmails = await db.collection('emails').find({}).toArray();
  for (const email of remainingEmails) {
    const key = `${(email.fromEmail||'').toLowerCase()}|${(email.subject||'').toLowerCase()}`;
    // Simple djb2 hash
    let h = 5381;
    for (let i = 0; i < key.length; i++) {
      h = ((h << 5) + h) ^ key.charCodeAt(i);
      h = h >>> 0;
    }
    let h2 = 0x811c9dc5;
    for (let i = 0; i < key.length; i++) {
      h2 ^= key.charCodeAt(i);
      h2 = (h2 * 0x01000193) >>> 0;
    }
    const normalizedId = 'det_' + h.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
    
    try {
      await db.collection('emails').updateOne(
        { _id: email._id },
        { $set: { messageId: normalizedId } }
      );
    } catch(e) {
      // Skip conflicts - another record already has this ID, which means this IS a duplicate
      console.log(`Skipping ${email._id} - duplicate detected`);
    }
  }

  // ---- STEP 4: Fix candidate email index ----
  console.log('\n--- Fixing candidate email index ---');
  const candIndexes = await db.collection('candidates').indexes();
  for (const idx of candIndexes) {
    if (idx.key && idx.key.email && !idx.unique) {
      try { await db.collection('candidates').dropIndex(idx.name); console.log('Dropped old email index:', idx.name); } catch(e) {}
    }
  }
  try {
    await db.collection('candidates').createIndex({ email: 1 }, { unique: true, name: 'email_unique', background: true });
    console.log('Created unique index on candidates.email');
  } catch(e) {
    console.log('Could not create unique email index (duplicates may remain):', e.message);
  }

  // ---- FINAL COUNTS ----
  const emailCount = await db.collection('emails').countDocuments();
  const candidateCount = await db.collection('candidates').countDocuments();
  console.log(`\n✅ DONE! Emails: ${emailCount}, Candidates: ${candidateCount}`);

  await client.close();
}

fix().catch(console.error);
