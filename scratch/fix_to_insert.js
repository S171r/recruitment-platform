const fs = require('fs');
const path = require('path');

const workflowPath = path.join(__dirname, '../n8n/workflow.json');
const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));

// ROOT CAUSE: n8n's MongoDB node does NOT evaluate {{ expression }} syntax inside
// the "filter" and "update" string fields. Those expressions only work in native n8n field inputs.
// The upsert operations were silently failing/no-oping, so nothing was saved.
//
// THE FIX: Since "Candidate Exists?" IF node already gates duplicates (blocks true/existing),
// we can safely use simple INSERT for both candidates and emails.
// Only NEW records ever reach the save nodes, so INSERT is perfectly safe.

// 1. Fix "Save Candidate to MongoDB" → simple INSERT with fields
const saveCandidate = workflow.nodes.find(n => n.name === 'Save Candidate to MongoDB');
if (saveCandidate) {
  saveCandidate.parameters = {
    operation: 'insert',
    collection: 'candidates',
    fields: 'name,email,phone,status,primaryTechnology,technologyCategory,skills,certifications,emailSubject,emailBody,resumeText,receivedAt,isActive,isDuplicate,currentCTC,expectedCTC,noticePeriod,currentLocation,currentCompany,totalExperience,relevantExperience,avatarColor,resumeOriginalName,resumePath,messageId,senderEmail,ccEmails,bccEmails,createdAt,updatedAt',
    options: {}
  };
  console.log('✅ Save Candidate to MongoDB → restored to simple INSERT');
}

// 2. Fix "Save Email to MongoDB" → simple INSERT with fields
const saveEmail = workflow.nodes.find(n => n.name === 'Save Email to MongoDB');
if (saveEmail) {
  saveEmail.parameters = {
    operation: 'insert',
    collection: 'emails',
    fields: 'messageId,fromName,fromEmail,toEmails,ccEmails,bccEmails,subject,bodyText,snippet,isRead,isStarred,receivedAt,hasResume,candidateId,processingStatus,createdAt,updatedAt',
    options: {}
  };
  console.log('✅ Save Email to MongoDB → restored to simple INSERT');
}

// 3. Update Prepare Email Payload to correctly pull the saved candidate _id
// The INSERT node DOES return the inserted document with its _id
const prepEmailNode = workflow.nodes.find(n => n.name === 'Prepare Email Payload');
if (prepEmailNode) {
  prepEmailNode.parameters.jsCode = `// After INSERT, $input.item.json contains the inserted document with _id
const savedCandidate = $input.item.json || {};

// Get the upstream data for email fields
let candidateData = {};
try {
  candidateData = $("Merge Candidate Data").item.json || {};
} catch(e) {
  candidateData = savedCandidate;
}

// Extract _id from the inserted candidate document
let candidateId = null;
if (savedCandidate._id) {
  if (typeof savedCandidate._id === 'object' && savedCandidate._id.$oid) {
    candidateId = savedCandidate._id.$oid;
  } else {
    candidateId = String(savedCandidate._id);
  }
}

const messageId = candidateData.messageId || savedCandidate.messageId || '';
const receivedAt = candidateData.receivedAt || savedCandidate.receivedAt || new Date().toISOString();

return {
  json: {
    messageId,
    fromName: candidateData.name || savedCandidate.name || 'Candidate',
    fromEmail: candidateData.senderEmail || savedCandidate.senderEmail || candidateData.email || 'applicant@recruitment.com',
    toEmails: ['recruitment@company.com'],
    subject: candidateData.emailSubject || savedCandidate.emailSubject || 'Application for Position',
    bodyText: candidateData.emailBody || savedCandidate.emailBody || '',
    snippet: (candidateData.emailBody || savedCandidate.emailBody || '').slice(0, 200),
    isRead: false,
    isStarred: false,
    ccEmails: candidateData.ccEmails || savedCandidate.ccEmails || [],
    bccEmails: candidateData.bccEmails || savedCandidate.bccEmails || [],
    receivedAt,
    hasResume: true,
    candidateId,
    processingStatus: 'DONE',
    createdAt: receivedAt,
    updatedAt: receivedAt
  }
};`;
  console.log('✅ Prepare Email Payload updated to read _id from INSERT result');
}

fs.writeFileSync(workflowPath, JSON.stringify(workflow, null, 2), 'utf8');
console.log('\n✅ Saved workflow.json!');
console.log('\nDedup strategy:');
console.log('  Find Existing Candidate (by messageId) → Candidate Exists? IF node:');
console.log('    true  → STOP (blocked at IF node, no save attempted)');
console.log('    false → INSERT candidate → INSERT email → INSERT attachment');
console.log('  MongoDB unique index on messageId is a safety net for race conditions.');
