const fs = require('fs');
const path = require('path');

const workflowPath = path.join(__dirname, '../n8n/workflow.json');
const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));

// 1. Update "Prepare Email Payload" node to store senderEmail as fromEmail
const emailPayloadNode = workflow.nodes.find(n => n.name === 'Prepare Email Payload');
if (emailPayloadNode) {
  let code = emailPayloadNode.parameters.jsCode;
  
  // Replace fromEmail mapping to use senderEmail
  code = code.replace(
    "fromEmail: candidateJson.email || 'applicant@recruitment.com'",
    "fromEmail: candidateJson.senderEmail || candidateJson.email || 'applicant@recruitment.com'"
  );
  
  emailPayloadNode.parameters.jsCode = code;
  console.log('Successfully updated Prepare Email Payload to use senderEmail as fromEmail!');
}

fs.writeFileSync(workflowPath, JSON.stringify(workflow, null, 2), 'utf8');
console.log('Saved workflow.json!');
