const { MongoClient } = require('mongodb');
const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

async function main() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db('recruitment_platform');
  const attachments = await db.collection('attachments').find({}).toArray();
  let found = 0;
  attachments.forEach(a => {
    if (a.fileData && a.fileData !== 'filesystem-v2') {
      console.log(`- ID: ${a._id}, File: ${a.originalName}, fileData length: ${a.fileData.length}`);
      found++;
    }
  });
  console.log(`Total attachments with binary data: ${found} out of ${attachments.length}`);
  await client.close();
}

main().catch(console.error);
