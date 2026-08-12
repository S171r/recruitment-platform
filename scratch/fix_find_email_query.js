const fs = require('fs');
const path = require('path');

const workflowPath = path.join(__dirname, '../n8n/workflow.json');
const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));

// Find "Find Existing Email" node
const findEmail = workflow.nodes.find(n => n.name === 'Find Existing Email');
if (findEmail) {
  // Use a query matching either messageId OR subject + senderEmail for backward compatibility with old records
  findEmail.parameters.query = `={\n  "$or": [\n    { \"messageId\": \"{{ $json.messageId }}\" },\n    { \"fromEmail\": \"{{ $json.senderEmail }}\", \"subject\": \"{{ $json.subject }}\" }\n  ]\n}`;
  console.log('Successfully updated Find Existing Email query parameters!');
}

fs.writeFileSync(workflowPath, JSON.stringify(workflow, null, 2), 'utf8');
console.log('Saved workflow.json!');
