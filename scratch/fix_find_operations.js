const fs = require('fs');
const path = require('path');

const workflowPath = path.join(__dirname, '../n8n/workflow.json');
const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));

// Find "Find Existing Candidate" node
const findCandidate = workflow.nodes.find(n => n.name === 'Find Existing Candidate');
if (findCandidate) {
  findCandidate.parameters.operation = 'find';
  console.log('Added operation: find to Find Existing Candidate');
}

// Find "Find Existing Email" node
const findEmail = workflow.nodes.find(n => n.name === 'Find Existing Email');
if (findEmail) {
  findEmail.parameters.operation = 'find';
  console.log('Added operation: find to Find Existing Email');
}

fs.writeFileSync(workflowPath, JSON.stringify(workflow, null, 2), 'utf8');
console.log('Successfully saved workflow.json!');
