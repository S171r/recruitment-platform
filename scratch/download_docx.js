const { MongoClient } = require('mongodb');
const fs = require('fs');
const path = require('path');

const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

async function main() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db('recruitment_platform');
  const attachment = await db.collection('attachments').findOne({originalName: 'AMIT SHARMA.docx'});
  if (attachment && attachment.fileData && attachment.fileData !== 'filesystem-v2') {
    const buffer = Buffer.from(attachment.fileData, 'base64');
    const dest = path.join(__dirname, '../public/uploads/AMIT SHARMA.docx');
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, buffer);
    console.log('✅ Wrote AMIT SHARMA.docx to public/uploads/!');
  } else {
    console.log('❌ Attachment not found or has no valid binary data.');
    // Let's print what is in fileData
    console.log('fileData:', attachment ? attachment.fileData : 'null');
  }
  await client.close();
}

main().catch(console.error);
