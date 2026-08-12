const fs = require('fs');
const path = require('path');

const workflowPath = path.join(__dirname, '../n8n/workflow.json');
const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));

// Fix "Prepare Email + Attachment" - use native email ID ONLY, with deterministic hash fallback (no random)
const prepNode = workflow.nodes.find(n => n.name === 'Prepare Email + Attachment');
if (prepNode) {
  prepNode.parameters.jsCode = `const item = $input.item;
const binaryData = item.binary || {};
const binaryKeys = Object.keys(binaryData);

let fileExt = 'pdf';
let originalName = 'resume.pdf';

if (binaryKeys.length > 0) {
  const firstKey = binaryKeys[0];
  item.binary.resume = binaryData[firstKey];
  item.binary.data = binaryData[firstKey];
  const bin = binaryData[firstKey];
  if (bin) {
    originalName = bin.fileName || 'resume.pdf';
    if (bin.fileExtension) {
      fileExt = String(bin.fileExtension).toLowerCase().replace('.', '').trim();
    } else if (bin.fileName) {
      const parts = String(bin.fileName).split('.');
      if (parts.length > 1) { fileExt = parts.pop().toLowerCase().trim(); }
    } else if (bin.mimeType) {
      if (bin.mimeType.includes('pdf')) fileExt = 'pdf';
      else if (bin.mimeType.includes('word') || bin.mimeType.includes('officedocument')) fileExt = 'docx';
    }
  }
}

let rawFrom = item.json.From || item.json.from || item.json.headers?.from || '';
let fromStr = '';
let senderEmail = '';
let senderName = '';

if (typeof rawFrom === 'string') {
  fromStr = rawFrom;
} else if (rawFrom && typeof rawFrom === 'object') {
  if (typeof rawFrom.text === 'string') {
    fromStr = rawFrom.text;
  } else if (Array.isArray(rawFrom.value) && rawFrom.value.length > 0) {
    const val = rawFrom.value[0];
    senderEmail = val.address || '';
    senderName = val.name || senderEmail.split('@')[0] || '';
  } else if (rawFrom.address) {
    senderEmail = rawFrom.address || '';
    senderName = rawFrom.name || senderEmail.split('@')[0] || '';
  } else {
    fromStr = JSON.stringify(rawFrom);
  }
} else {
  fromStr = String(rawFrom || '');
}

if (!senderEmail && fromStr) {
  const emailMatch = fromStr.match(/<([^>]+)>/);
  if (emailMatch && emailMatch[1]) {
    senderEmail = emailMatch[1].trim();
    senderName = fromStr.split('<')[0].replace(/"/g, '').trim();
  } else if (fromStr.includes('@')) {
    senderEmail = fromStr.trim();
    senderName = senderEmail.split('@')[0];
  } else {
    senderEmail = fromStr.trim();
    senderName = fromStr.trim();
  }
}

function extractEmailsList(val) {
  if (!val) return [];
  if (typeof val === 'string') {
    const matches = val.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}/g) || [];
    return matches.map(m => m.trim().toLowerCase());
  }
  if (Array.isArray(val)) { return val.flatMap(extractEmailsList); }
  if (typeof val === 'object') {
    if (val.address) return [val.address.trim().toLowerCase()];
    if (val.value) return extractEmailsList(val.value);
  }
  return [];
}

const ccEmails = extractEmailsList(item.json.Cc || item.json.cc || item.json.headers?.cc || '');
const bccEmails = extractEmailsList(item.json.Bcc || item.json.bcc || item.json.headers?.bcc || '');

let receivedAt = new Date().toISOString();
if (item.json.date) {
  try {
    const parsedDate = new Date(item.json.date);
    if (!isNaN(parsedDate.getTime())) { receivedAt = parsedDate.toISOString(); }
  } catch (e) {}
}

// === UNIQUE TRANSACTION ID: Native email Message-ID ONLY ===
// Gmail/IMAP assigns a globally unique Message-ID to every email like <CABxxx@mail.gmail.com>
// This never changes when the same email is re-processed. No random numbers ever.
let nativeId = ''
  || item.json['message-id']
  || item.json['Message-ID']
  || item.json.messageId
  || item.json.id
  || item.json.uid
  || (item.json.headers && (item.json.headers['message-id'] || item.json.headers['Message-ID']))
  || '';

nativeId = String(nativeId).trim().replace(/^<+|>+$/g, '').trim();

let uniqueMessageId;
if (nativeId && nativeId.length > 4) {
  uniqueMessageId = nativeId;
} else {
  // DETERMINISTIC hash - same inputs always produce same output, no randomness
  const stableKey = [
    senderEmail.toLowerCase(),
    String(item.json.Subject || item.json.subject || '').toLowerCase().trim(),
    receivedAt.substring(0, 16) // Use minute precision (YYYY-MM-DDTHH:mm) not seconds
  ].join('|');
  let h = 5381;
  for (let i = 0; i < stableKey.length; i++) {
    h = ((h << 5) + h) ^ stableKey.charCodeAt(i);
    h = h >>> 0; // keep unsigned 32-bit
  }
  let h2 = 0x811c9dc5;
  for (let i = 0; i < stableKey.length; i++) {
    h2 ^= stableKey.charCodeAt(i);
    h2 = (h2 * 0x01000193) >>> 0;
  }
  uniqueMessageId = 'det_' + h.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

return {
  json: {
    ...item.json,
    senderEmail: senderEmail || 'candidate@gmail.com',
    senderName: senderName || 'Candidate',
    subject: String(item.json.Subject || item.json.subject || ''),
    emailBody: String(item.json.text || item.json.textPlain || item.json.snippet || item.json.html || ''),
    receivedAt,
    fileExt: fileExt || 'pdf',
    originalName,
    messageId: uniqueMessageId,
    ccEmails,
    bccEmails
  },
  binary: item.binary
};`;
  console.log('✅ Updated Prepare Email + Attachment with deterministic (no-random) messageId!');
}

// Fix "Save Email to MongoDB" - switch from insert to upsert using messageId as the filter
const saveEmailNode = workflow.nodes.find(n => n.name === 'Save Email to MongoDB');
if (saveEmailNode) {
  saveEmailNode.parameters.operation = 'update';
  saveEmailNode.parameters.filter = '={ "messageId": "{{ $json.messageId }}" }';
  saveEmailNode.parameters.update = '={ "$setOnInsert": { "messageId": "{{ $json.messageId }}", "fromName": "{{ $json.fromName }}", "fromEmail": "{{ $json.fromEmail }}", "toEmails": {{ JSON.stringify($json.toEmails || []) }}, "ccEmails": {{ JSON.stringify($json.ccEmails || []) }}, "bccEmails": {{ JSON.stringify($json.bccEmails || []) }}, "subject": "{{ $json.subject }}", "bodyText": "{{ $json.bodyText }}", "snippet": "{{ $json.snippet }}", "isRead": false, "isStarred": false, "receivedAt": "{{ $json.receivedAt }}", "hasResume": true, "candidateId": {{ JSON.stringify($json.candidateId) }}, "processingStatus": "DONE", "createdAt": "{{ $json.createdAt }}", "updatedAt": "{{ $json.updatedAt }}" } }';
  delete saveEmailNode.parameters.fields;
  saveEmailNode.parameters.options = { upsert: true };
  console.log('✅ Updated Save Email to MongoDB to use upsert (insert-if-not-exists)!');
}

// Fix "Save Candidate to MongoDB" - switch from insert to upsert using email as the filter
const saveCandidateNode = workflow.nodes.find(n => n.name === 'Save Candidate to MongoDB');
if (saveCandidateNode) {
  const currentFields = saveCandidateNode.parameters.fields || '';
  saveCandidateNode.parameters.operation = 'update';
  saveCandidateNode.parameters.filter = '={ "email": "{{ $json.email }}" }';
  saveCandidateNode.parameters.update = `={ "$setOnInsert": { "name": "{{ $json.name }}", "email": "{{ $json.email }}", "phone": "{{ $json.phone }}", "currentCompany": "{{ $json.currentCompany }}", "currentRole": "{{ $json.currentRole }}", "totalExperience": {{ $json.totalExperience || 0 }}, "primaryTechnology": "{{ $json.primaryTechnology }}", "technologyCategory": "{{ $json.technologyCategory }}", "highestQualification": "{{ $json.highestQualification }}", "skills": {{ JSON.stringify($json.skills || []) }}, "certifications": {{ JSON.stringify($json.certifications || []) }}, "emailSubject": "{{ $json.emailSubject }}", "emailBody": "{{ $json.emailBody }}", "resumeText": "{{ $json.resumeText }}", "resumeUrl": "{{ $json.resumeUrl }}", "jdMatchScore": {{ $json.jdMatchScore || 0 }}, "status": "NEW", "recommendation": "{{ $json.recommendation }}", "aiReasoning": "{{ $json.aiReasoning }}", "receivedAt": "{{ $json.receivedAt }}", "senderEmail": "{{ $json.senderEmail }}", "messageId": "{{ $json.messageId }}", "isDuplicate": false, "createdAt": "{{ $json.receivedAt }}", "updatedAt": "{{ $json.receivedAt }}" } }`;
  delete saveCandidateNode.parameters.fields;
  saveCandidateNode.parameters.options = { upsert: true };
  console.log('✅ Updated Save Candidate to MongoDB to use upsert (insert-if-not-exists)!');
}

fs.writeFileSync(workflowPath, JSON.stringify(workflow, null, 2), 'utf8');
console.log('\n✅ Saved workflow.json!');
