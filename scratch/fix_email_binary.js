const fs = require('fs');
const path = require('path');

const workflowPath = path.join(__dirname, '../n8n/workflow.json');
const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));

// Find "Merge Email Data" node
const mergeNode = workflow.nodes.find(n => n.name === 'Merge Email Data');
if (mergeNode) {
  mergeNode.parameters.jsCode = `const findResult = $input.item.json;
const preparedItem = $("Prepare Email + Attachment").item;

return {
  json: {
    ...preparedItem.json,
    emailAlreadyExists: (findResult && findResult._id) ? "true" : "false"
  },
  binary: preparedItem.binary
};`;
  console.log('Successfully updated Merge Email Data node to preserve and restore binary data!');
}

fs.writeFileSync(workflowPath, JSON.stringify(workflow, null, 2), 'utf8');
console.log('Saved workflow.json!');
