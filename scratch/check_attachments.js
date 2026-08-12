const { MongoClient } = require('mongodb');
const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

async function main() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db('recruitment_platform');
  const attachments = await db.collection('attachments').find({}).toArray();
  console.log(`Found ${attachments.length} attachments.`);
  attachments.forEach((a, i) => {
    console.log(`[${i+1}] ID: ${a._id}`);
    console.log(`     originalName: ${a.originalName}`);
    console.log(`     fileName:     ${a.fileName}`);
    console.log(`     storagePath:  ${a.storagePath}`);
    console.log(`     mimeType:     ${a.mimeType}`);
    console.log('');
  });
  await client.close();
}

main().catch(console.error);
