const fs = require('fs');
const path = require('path');

const workflowPath = path.join(__dirname, '../n8n/workflow.json');
const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));

// 1. Fix "Find Existing Candidate" — search by messageId NOT email
const findCandidate = workflow.nodes.find(n => n.name === 'Find Existing Candidate');
if (findCandidate) {
  findCandidate.parameters.query = `={\n  "messageId": "{{ $json.messageId }}"\n}`;
  findCandidate.parameters.operation = 'find';
  console.log('✅ Find Existing Candidate now searches by messageId');
}

// 2. Fix "Save Candidate to MongoDB" — upsert on messageId NOT email
const saveCandidate = workflow.nodes.find(n => n.name === 'Save Candidate to MongoDB');
if (saveCandidate) {
  saveCandidate.parameters.operation = 'update';
  saveCandidate.parameters.collection = 'candidates';
  saveCandidate.parameters.filter = '={ "messageId": "{{ $json.messageId }}" }';
  saveCandidate.parameters.update = `={ "$setOnInsert": { "name": "{{ $json.name }}", "email": "{{ $json.email }}", "phone": "{{ $json.phone }}", "currentCompany": "{{ $json.currentCompany }}", "currentRole": "{{ $json.currentRole }}", "totalExperience": {{ $json.totalExperience || 0 }}, "primaryTechnology": "{{ $json.primaryTechnology }}", "technologyCategory": "{{ $json.technologyCategory }}", "highestQualification": "{{ $json.highestQualification }}", "skills": {{ JSON.stringify($json.skills || []) }}, "certifications": {{ JSON.stringify($json.certifications || []) }}, "emailSubject": "{{ $json.emailSubject }}", "emailBody": "{{ $json.emailBody }}", "resumeText": "{{ $json.resumeText }}", "resumeUrl": "{{ $json.resumeUrl }}", "jdMatchScore": {{ $json.jdMatchScore || 0 }}, "status": "NEW", "recommendation": "{{ $json.recommendation }}", "aiReasoning": "{{ $json.aiReasoning }}", "receivedAt": "{{ $json.receivedAt }}", "senderEmail": "{{ $json.senderEmail }}", "messageId": "{{ $json.messageId }}", "isDuplicate": false, "createdAt": "{{ $json.receivedAt }}", "updatedAt": "{{ $json.receivedAt }}" } }`;
  delete saveCandidate.parameters.fields;
  saveCandidate.parameters.options = { upsert: true };
  console.log('✅ Save Candidate to MongoDB now upserts on messageId');
}

// 3. Fix "Merge Candidate Data" — check alreadyExists based on messageId match
const mergeCandidateNode = workflow.nodes.find(n => n.name === 'Merge Candidate Data');
if (mergeCandidateNode) {
  mergeCandidateNode.parameters.jsCode = `const findResult = $input.item.json;
const extracted = $("Classify & Extract Candidate Info").item.json;

// findResult._id means we found an existing record with the SAME messageId (same email transaction)
// This is the real duplicate check - not by candidate email, by email transaction ID
if (findResult && findResult._id) {
  return {
    json: {
      ...extracted,
      _id: findResult._id,
      alreadyExists: "true"
    }
  };
} else {
  return {
    json: {
      ...extracted,
      alreadyExists: "false"
    }
  };
}`;
  console.log('✅ Merge Candidate Data updated with correct messageId-based duplicate check');
}

fs.writeFileSync(workflowPath, JSON.stringify(workflow, null, 2), 'utf8');
console.log('\n✅ Saved workflow.json!');
console.log('\nSummary of dedup logic:');
console.log('  - Same email re-sent (same messageId)  → BLOCKED (Find returns existing record)');
console.log('  - Same person, new email for new job   → SAVED  (different messageId = new record)');
console.log('  - Completely new candidate             → SAVED  (no match at all)');
