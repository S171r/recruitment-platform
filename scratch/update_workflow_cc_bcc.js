const fs = require('fs');
const path = require('path');

const workflowPath = path.join(__dirname, '../n8n/workflow.json');
const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));

// 1. Update "Prepare Email + Attachment" node JS code
const prepNode = workflow.nodes.find(n => n.name === 'Prepare Email + Attachment');
if (prepNode) {
  let code = prepNode.parameters.jsCode;
  
  // Insert helper function and extraction logic at the top/middle
  const extractionLogic = `
// Helper to extract email addresses from various formats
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
`;

  // Insert before receivedAt calculation
  code = code.replace('// Parse received email time correctly', extractionLogic + '\n// Parse received email time correctly');
  
  // Add ccEmails and bccEmails to returned json
  code = code.replace('messageId: uniqueMessageId', 'messageId: uniqueMessageId,\n    ccEmails,\n    bccEmails');
  
  prepNode.parameters.jsCode = code;
}

// 2. Update "Prepare Email Payload" node JS code
const emailPayloadNode = workflow.nodes.find(n => n.name === 'Prepare Email Payload');
if (emailPayloadNode) {
  let code = emailPayloadNode.parameters.jsCode;
  
  // Insert ccEmails and bccEmails mapping
  const mappings = `
    ccEmails: candidateJson.ccEmails || [],
    bccEmails: candidateJson.bccEmails || [],`;
  
  code = code.replace('isStarred: false,', 'isStarred: false,' + mappings);
  
  emailPayloadNode.parameters.jsCode = code;
}

// 3. Update "Save Email to MongoDB" node fields list
const saveEmailNode = workflow.nodes.find(n => n.name === 'Save Email to MongoDB');
if (saveEmailNode) {
  let fields = saveEmailNode.parameters.fields;
  if (!fields.includes('ccEmails')) {
    fields = fields.replace('subject', 'ccEmails,bccEmails,subject');
    saveEmailNode.parameters.fields = fields;
  }
}

fs.writeFileSync(workflowPath, JSON.stringify(workflow, null, 2), 'utf8');
console.log('Successfully updated workflow to save CC and BCC email addresses!');
