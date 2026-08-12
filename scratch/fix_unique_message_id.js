const fs = require('fs');
const path = require('path');

const workflowPath = path.join(__dirname, '../n8n/workflow.json');
const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));

// 1. Fix "Prepare Email + Attachment" — Make messageId generation more robust
// using ONLY the email's native header ID, never random fallbacks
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
      if (parts.length > 1) {
        fileExt = parts.pop().toLowerCase().trim();
      }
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

// Extract CC/BCC
function extractEmailsList(val) {
  if (!val) return [];
  if (typeof val === 'string') {
    const matches = val.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}/g) || [];
    return matches.map(m => m.trim().toLowerCase());
  }
  if (Array.isArray(val)) {
    return val.flatMap(extractEmailsList);
  }
  if (typeof val === 'object') {
    if (val.address) return [val.address.trim().toLowerCase()];
    if (val.value) return extractEmailsList(val.value);
  }
  return [];
}

const rawCc = item.json.Cc || item.json.cc || item.json.headers?.cc || '';
const ccEmails = extractEmailsList(rawCc);

const rawBcc = item.json.Bcc || item.json.bcc || item.json.headers?.bcc || '';
const bccEmails = extractEmailsList(rawBcc);

// Parse received email time
let receivedAt = new Date().toISOString();
if (item.json.date) {
  try {
    const parsedDate = new Date(item.json.date);
    if (!isNaN(parsedDate.getTime())) {
      receivedAt = parsedDate.toISOString();
    }
  } catch (e) {}
}

// --- UNIQUE MESSAGE ID STRATEGY ---
// Priority: Use the native email header Message-ID which Gmail/IMAP assigns uniquely to EVERY email.
// This is a globally unique string like <CABcXXX...@mail.gmail.com>.
// We NEVER fall back to random values - if there's no native ID, we build a deterministic one
// from a hash of (senderEmail + subject + receivedAt) so the same email always generates the same ID.
let nativeId = item.json['message-id']    // Standard MIME header
             || item.json['Message-ID']
             || item.json.messageId        // Some triggers expose this
             || item.json.id               // Gmail API ID
             || item.json.uid              // IMAP UID
             || (item.json.headers && (item.json.headers['message-id'] || item.json.headers['Message-ID']))
             || '';

// Strip angle brackets < > from Message-ID if present
nativeId = String(nativeId).trim().replace(/^<|>$/g, '');

let uniqueMessageId;
if (nativeId && nativeId.length > 4) {
  // Use the real native email transaction ID - this is the ideal case
  uniqueMessageId = nativeId;
} else {
  // Build a deterministic ID from stable email properties.
  // Same email = same senderEmail + same subject + same receivedAt = same hash = same ID.
  // A new email from the same sender will have a different subject or timestamp.
  const stableKey = (senderEmail + '|' + String(item.json.Subject || item.json.subject || '') + '|' + receivedAt).toLowerCase();
  let hash = 0;
  for (let i = 0; i < stableKey.length; i++) {
    const chr = stableKey.charCodeAt(i);
    hash = ((hash << 5) - hash) + chr;
    hash |= 0;
  }
  uniqueMessageId = 'det_' + Math.abs(hash).toString(16).padStart(8, '0') + '_' + Math.abs(hash * 31 + 7).toString(16).padStart(8, '0');
}

return {
  json: {
    ...item.json,
    senderEmail: senderEmail || 'candidate@gmail.com',
    senderName: senderName || 'Candidate',
    subject: String(item.json.Subject || item.json.subject || ''),
    emailBody: String(item.json.text || item.json.textPlain || item.json.snippet || item.json.html || ''),
    receivedAt: receivedAt,
    fileExt: fileExt || 'pdf',
    originalName: originalName,
    messageId: uniqueMessageId,
    ccEmails,
    bccEmails
  },
  binary: item.binary
};`;
  console.log('Updated Prepare Email + Attachment with robust deterministic messageId!');
}

// 2. Fix "Find Existing Email" — check ONLY on messageId (the unique transaction ID)
const findEmail = workflow.nodes.find(n => n.name === 'Find Existing Email');
if (findEmail) {
  findEmail.parameters.query = `={\n  "messageId": "{{ $json.messageId }}"\n}`;
  findEmail.parameters.operation = 'find';
  console.log('Restored Find Existing Email to messageId-only lookup!');
}

fs.writeFileSync(workflowPath, JSON.stringify(workflow, null, 2), 'utf8');
console.log('Saved workflow.json!');
