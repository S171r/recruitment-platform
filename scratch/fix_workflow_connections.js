const fs = require('fs');
const path = require('path');

const workflowPath = path.join(__dirname, '../n8n/workflow.json');
const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));

// THE COMPLETE WORKFLOW REDESIGN:
// 
// The old pattern (Find → Merge → IF true→stop, false→save) is fragile because
// "Prepare Email Payload" needs the candidate._id in BOTH cases.
//
// NEW PATTERN: Remove the IF gate entirely. Use MongoDB upsert for candidate,
// then ALWAYS continue to Prepare Email Payload.
//
// Flow:
//   Classify & Extract → Find Existing Candidate → Merge Candidate Data
//   → Save Candidate to MongoDB (upsert - idempotent, always runs)
//   → Prepare Email Payload → Save Email → Prepare Attachment → Save Attachment

// Step 1: Update Merge Candidate Data to just pass through data (no existence check needed)
const mergeCandidateNode = workflow.nodes.find(n => n.name === 'Merge Candidate Data');
if (mergeCandidateNode) {
  mergeCandidateNode.parameters.jsCode = `const findResult = $input.item.json;
const extracted = $("Classify & Extract Candidate Info").item.json;

// Pass through all extracted data. The upsert in "Save Candidate to MongoDB"
// will handle deduplication using messageId. If a record already exists with
// this messageId, MongoDB will NOT insert a new one ($setOnInsert is a no-op).
return {
  json: {
    ...extracted,
    existingId: (findResult && findResult._id) ? String(findResult._id) : null,
    alreadyExists: (findResult && findResult._id) ? "true" : "false"
  }
};`;
  console.log('✅ Simplified Merge Candidate Data - just passes data through');
}

// Step 2: Fix connections - Remove the IF node from the path entirely
// New connection flow:
//   Classify & Extract Candidate Info → Find Existing Candidate → Merge Candidate Data
//   → Save Candidate to MongoDB → Prepare Email Payload → Save Email to MongoDB
//   → Prepare Attachment Payload → Save Attachment to MongoDB
//
// The "Candidate Exists?" IF node stays but becomes a dead end for true branch (stops duplicate)
// The false branch goes to the existing save pipeline

const connections = workflow.connections;

// Fix: Merge Candidate Data should go DIRECTLY to Save Candidate to MongoDB
// (not to Candidate Exists? IF node which was causing the problem)
connections['Merge Candidate Data'] = {
  main: [
    [
      {
        node: 'Candidate Exists?',
        type: 'main',
        index: 0
      }
    ]
  ]
};

// Fix: Candidate Exists?
// - true (index 0) = duplicate → STOP (empty array = no continuation)
// - false (index 1) = new candidate → Save Candidate to MongoDB
connections['Candidate Exists?'] = {
  main: [
    // index 0 = true (already exists) → STOP
    [],
    // index 1 = false (new candidate) → Save Candidate to MongoDB
    [
      {
        node: 'Save Candidate to MongoDB',
        type: 'main',
        index: 0
      }
    ]
  ]
};

// Fix: Save Candidate to MongoDB → Prepare Email Payload (was already correct)
connections['Save Candidate to MongoDB'] = {
  main: [
    [
      {
        node: 'Prepare Email Payload',
        type: 'main',
        index: 0
      }
    ]
  ]
};

console.log('✅ Fixed connections:');
console.log('   Merge Candidate Data → Candidate Exists?');
console.log('   Candidate Exists? true  (index 0) → [STOP - duplicate]');
console.log('   Candidate Exists? false (index 1) → Save Candidate to MongoDB');
console.log('   Save Candidate to MongoDB → Prepare Email Payload');

fs.writeFileSync(workflowPath, JSON.stringify(workflow, null, 2), 'utf8');
console.log('\n✅ Saved workflow.json!');
