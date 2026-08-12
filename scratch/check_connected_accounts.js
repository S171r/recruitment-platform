const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

async function check() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Successfully connected to MongoDB!');
    
    // Define schema inline to avoid imports
    const MailAccountSchema = new mongoose.Schema({}, { strict: false });
    const MailAccount = mongoose.models.MailAccount || mongoose.model('MailAccount', MailAccountSchema, 'mailaccounts');
    
    const accounts = await MailAccount.find({}).lean();
    console.log(`\nFound ${accounts.length} connected mail account(s):`);
    
    accounts.forEach((acc, i) => {
      console.log(`\n[Account #${i + 1}]`);
      console.log(`- Provider: ${acc.provider}`);
      console.log(`- Email Address: ${acc.emailAddress}`);
      console.log(`- Display Name: ${acc.displayName || 'N/A'}`);
      console.log(`- Is Active: ${acc.isActive}`);
      console.log(`- Last Synced At: ${acc.lastSyncedAt || 'N/A'}`);
      console.log(`- Has Refresh Token: ${!!acc.encryptedRefreshToken}`);
      console.log(`- Token Expires At: ${acc.tokenExpiresAt || 'N/A'}`);
    });
    
  } catch (err) {
    console.error('Error checking accounts:', err);
  } finally {
    await mongoose.disconnect();
  }
}

check();
