const { MongoClient } = require('mongodb');
const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

async function main() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db('recruitment_platform');
  const attachment = await db.collection('attachments').findOne({originalName: 'AMIT SHARMA.docx'});
  console.log('Keys:', Object.keys(attachment));
  if (attachment) {
    console.log('ID:', attachment._id);
    console.log('file:', attachment.fileName);
    console.log('hasContent:', !!attachment.data || !!attachment.content || !!attachment.binaryData || !!attachment.fileData);
    // Print first 10 keys
    for (const key of Object.keys(attachment)) {
      if (key !== 'data' && key !== 'content') {
        console.log(`${key}:`, attachment[key]);
      } else {
        console.log(`${key} size:`, attachment[key] ? attachment[key].length || attachment[key].size : 'null');
      }
    }
  }
  await client.close();
}

main().catch(console.error);
