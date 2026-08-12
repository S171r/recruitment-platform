const { MongoClient } = require('mongodb');

const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

async function diagnose() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db('recruitment_platform');

  console.log('\n====== EMAIL COLLECTION - RECENT 20 ======');
  const emails = await db.collection('emails').find({}).sort({ createdAt: -1 }).limit(20).toArray();
  emails.forEach((e, i) => {
    console.log(`[${i+1}] ID: ${e._id}`);
    console.log(`     messageId: ${e.messageId}`);
    console.log(`     fromEmail: ${e.fromEmail}`);
    console.log(`     subject:   ${e.subject}`);
    console.log(`     receivedAt: ${e.receivedAt}`);
    console.log('');
  });

  console.log('\n====== CANDIDATE COLLECTION - RECENT 20 ======');
  const candidates = await db.collection('candidates').find({}).sort({ createdAt: -1 }).limit(20).toArray();
  candidates.forEach((c, i) => {
    console.log(`[${i+1}] ID: ${c._id}`);
    console.log(`     name:    ${c.name}`);
    console.log(`     email:   ${c.email}`);
    console.log(`     messageId: ${c.messageId || 'N/A'}`);
    console.log(`     isDuplicate: ${c.isDuplicate}`);
    console.log('');
  });

  console.log('\n====== EMAIL INDEXES ======');
  const emailIndexes = await db.collection('emails').indexes();
  console.log(JSON.stringify(emailIndexes, null, 2));

  console.log('\n====== CANDIDATE INDEXES ======');
  const candidateIndexes = await db.collection('candidates').indexes();
  console.log(JSON.stringify(candidateIndexes, null, 2));

  await client.close();
}

diagnose().catch(console.error);
