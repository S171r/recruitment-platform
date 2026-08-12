const { MongoClient } = require('mongodb');
const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

async function main() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db('recruitment_platform');
  const candidates = await db.collection('candidates').find({isActive: {$ne: false}, isDuplicate: {$ne: true}}).toArray();
  console.log(`Found ${candidates.length} candidates.`);
  candidates.forEach(c => {
    console.log(`- ${c.name} (${c.email}): status=${c.status}, recommendation=${c.recommendation}`);
  });
  await client.close();
}

main().catch(console.error);
