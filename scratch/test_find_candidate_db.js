const { MongoClient } = require('mongodb');
const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

async function main() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db('recruitment_platform');
  
  // Test query
  const email = 'gnvsssagar104@gmail.com';
  const candidates = await db.collection('candidates').find({ email: email }).toArray();
  console.log(`Querying { email: "${email}" } returned ${candidates.length} documents.`);
  candidates.forEach(c => {
    console.log(`- ID: ${c._id}, Name: ${c.name}, email: ${c.email}`);
  });
  
  await client.close();
}

main().catch(console.error);
