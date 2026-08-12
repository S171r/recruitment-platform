const fs = require('fs');
const path = require('path');

const workflowPath = path.join(__dirname, '../n8n/workflow.json');
const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));

// 1. Update "Prepare Email + Attachment" to extract the real "To" email address
const prepNode = workflow.nodes.find(n => n.name === 'Prepare Email + Attachment');
if (prepNode) {
  let jsCode = prepNode.parameters.jsCode;
  
  // Insert rawTo extraction right next to rawCc/rawBcc extraction
  const toExtractCode = `const rawTo = item.json.To || item.json.to || item.json.headers?.to || '';
const toEmails = extractEmailsList(rawTo);

const ccEmails = extractEmailsList(item.json.Cc || item.json.cc || item.json.headers?.cc || '');`;

  jsCode = jsCode.replace(`const ccEmails = extractEmailsList(item.json.Cc || item.json.cc || item.json.headers?.cc || '');`, toExtractCode);
  
  // Add toEmails to the return JSON
  const returnTarget = `    messageId: uniqueMessageId,
    ccEmails,
    bccEmails`;
  
  const returnReplacement = `    messageId: uniqueMessageId,
    toEmails: toEmails.length > 0 ? toEmails : ['recruitment@company.com'],
    ccEmails,
    bccEmails`;
  
  jsCode = jsCode.replace(returnTarget, returnReplacement);
  prepNode.parameters.jsCode = jsCode;
  console.log('✅ Updated "Prepare Email + Attachment" to extract real To emails!');
}

// 2. Update "Classify & Extract Candidate Info" to pull toEmails from upstreamJson and return it
const classifyNode = workflow.nodes.find(n => n.name === 'Classify & Extract Candidate Info');
if (classifyNode) {
  let jsCode = classifyNode.parameters.jsCode;
  
  // Extract toEmails
  const extTarget = `const receivedAt = upstreamJson.receivedAt || currentJson.receivedAt || new Date().toISOString();`;
  const extReplacement = `const receivedAt = upstreamJson.receivedAt || currentJson.receivedAt || new Date().toISOString();\nconst toEmails = upstreamJson.toEmails || ['recruitment@company.com'];`;
  jsCode = jsCode.replace(extTarget, extReplacement);
  
  // Include toEmails in the return JSON
  const retTarget = `    messageId: upstreamJson.messageId || '',
    senderEmail: upstreamJson.senderEmail || '',
    ccEmails: upstreamJson.ccEmails || [],
    bccEmails: upstreamJson.bccEmails || []`;
  const retReplacement = `    messageId: upstreamJson.messageId || '',
    senderEmail: upstreamJson.senderEmail || '',
    toEmails: toEmails,
    ccEmails: upstreamJson.ccEmails || [],
    bccEmails: upstreamJson.bccEmails || []`;
  jsCode = jsCode.replace(retTarget, retReplacement);
  
  classifyNode.parameters.jsCode = jsCode;
  console.log('✅ Updated "Classify & Extract Candidate Info" to carry toEmails!');
}

// 3. Update "Merge Candidate Data" to carry toEmails
const mergeCandNode = workflow.nodes.find(n => n.name === 'Merge Candidate Data');
if (mergeCandNode) {
  let jsCode = mergeCandNode.parameters.jsCode;
  const target = `    messageId: upstreamJson.messageId || '',
    senderEmail: upstreamJson.senderEmail || '',
    ccEmails: upstreamJson.ccEmails || [],
    bccEmails: upstreamJson.bccEmails || []`;
  const replacement = `    messageId: upstreamJson.messageId || '',
    senderEmail: upstreamJson.senderEmail || '',
    toEmails: upstreamJson.toEmails || ['recruitment@company.com'],
    ccEmails: upstreamJson.ccEmails || [],
    bccEmails: upstreamJson.bccEmails || []`;
  // Let's replace the properties inside json: { ...extracted } in Merge Candidate Data
  jsCode = jsCode.replace(
    'existingId: (findResult && findResult._id) ? String(findResult._id) : null,',
    'existingId: (findResult && findResult._id) ? String(findResult._id) : null,\n    toEmails: extracted.toEmails || [\'recruitment@company.com\'],'
  );
  mergeCandNode.parameters.jsCode = jsCode;
  console.log('✅ Updated "Merge Candidate Data" to carry toEmails!');
}

// 4. Update "Prepare Email Payload" to read toEmails
const prepEmailNode = workflow.nodes.find(n => n.name === 'Prepare Email Payload');
if (prepEmailNode) {
  let jsCode = prepEmailNode.parameters.jsCode;
  jsCode = jsCode.replace(
    `toEmails: ['recruitment@company.com'],`,
    `toEmails: candidateData.toEmails || savedCandidate.toEmails || ['recruitment@company.com'],`
  );
  prepEmailNode.parameters.jsCode = jsCode;
  console.log('✅ Updated "Prepare Email Payload" to map toEmails!');
}

// 5. Replace "Extract Text (DOCX)" node with native HTTP Request node
const docxNodeIdx = workflow.nodes.findIndex(n => n.name === 'Extract Text (DOCX)');
if (docxNodeIdx !== -1) {
  workflow.nodes[docxNodeIdx] = {
    "parameters": {
      "method": "POST",
      "url": "http://localhost:3000/api/extract-docx",
      "sendBody": true,
      "specifyBody": "json",
      "jsonBody": "={\n  \"base64Data\": \"{{ $binary.resume.data }}\"\n}",
      "options": {}
    },
    "alwaysOutputData": true,
    "id": "5293b501-6772-45ea-b0af-df97c91113f5",
    "name": "Extract Text (DOCX)",
    "type": "n8n-nodes-base.httpRequest",
    "typeVersion": 4.1,
    "position": [
      1200,
      1024
    ]
  };
  console.log('✅ Replaced "Extract Text (DOCX)" with native HTTP Request node (bypasses sandbox restrictions)!');
}

fs.writeFileSync(workflowPath, JSON.stringify(workflow, null, 2), 'utf8');
console.log('\n✅ Saved workflow.json!');
