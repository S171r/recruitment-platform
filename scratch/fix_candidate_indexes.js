const { MongoClient } = require('mongodb');

const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

async function fixIndexes() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db('recruitment_platform');

  console.log('\n--- Fixing candidate collection indexes ---');

  // Drop the unique email index if exists (email should NOT be unique - one person can apply multiple times)
  const candIndexes = await db.collection('candidates').indexes();
  console.log('Current candidate indexes:', candIndexes.map(i => `${i.name} (unique: ${i.unique})`).join(', '));
  
  for (const idx of candIndexes) {
    if (idx.key && idx.key.email && idx.unique) {
      try {
        await db.collection('candidates').dropIndex(idx.name);
        console.log(`✅ Dropped unique email index: ${idx.name}`);
      } catch(e) {
        console.log(`Could not drop: ${e.message}`);
      }
    }
    // Drop old messageId index if exists to recreate clean
    if (idx.key && idx.key.messageId) {
      try {
        await db.collection('candidates').dropIndex(idx.name);
        console.log(`Dropped old messageId index: ${idx.name}`);
      } catch(e) {}
    }
  }

  // Recreate email index as NON-unique (for querying, not deduplication)
  await db.collection('candidates').createIndex({ email: 1 }, { name: 'email_1', background: true });
  console.log('✅ Created non-unique email index on candidates');

  // Create UNIQUE index on messageId - this is the true dedup key
  await db.collection('candidates').createIndex(
    { messageId: 1 },
    { unique: true, sparse: true, name: 'messageId_unique', background: true }
  );
  console.log('✅ Created unique messageId index on candidates');

  // Show final state
  const finalIndexes = await db.collection('candidates').indexes();
  console.log('\nFinal candidate indexes:');
  finalIndexes.forEach(i => console.log(` - ${i.name}: ${JSON.stringify(i.key)} unique=${i.unique}`));

  await client.close();
  console.log('\n✅ Done!');
}

fixIndexes().catch(console.error);
