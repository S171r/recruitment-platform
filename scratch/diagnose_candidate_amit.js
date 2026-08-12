const { MongoClient } = require('mongodb');
const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

async function main() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db('recruitment_platform');
  
  const attachments = await db.collection('attachments').find({}).sort({createdAt: -1}).limit(5).toArray();
  console.log(`Found ${attachments.length} attachments.`);
  attachments.forEach(a => {
    console.log(`- ID: ${a._id}, originalName: ${a.originalName}, candidateId: ${a.candidateId}, emailId: ${JSON.stringify(a.emailId)}, createdAt: ${a.createdAt}`);
  });
  
  await client.close();
}

main().catch(console.error);
