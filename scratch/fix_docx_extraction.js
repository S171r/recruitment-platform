const fs = require('fs');
const path = require('path');

const workflowPath = path.join(__dirname, '../n8n/workflow.json');
const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));

// Replace the DOCX Code node with a native extractFromFile node
const docxNodeIdx = workflow.nodes.findIndex(n => n.name === 'Extract Text (DOCX)');
if (docxNodeIdx !== -1) {
  workflow.nodes[docxNodeIdx] = {
    "parameters": {
      "operation": "text",
      "binaryPropertyName": "resume",
      "options": {}
    },
    "alwaysOutputData": true,
    "id": "5293b501-6772-45ea-b0af-df97c91113f5",
    "name": "Extract Text (DOCX)",
    "type": "n8n-nodes-base.extractFromFile",
    "typeVersion": 1,
    "position": [1200, 1024]
  };
  console.log('✅ Replaced Extract Text (DOCX) Code node with native extractFromFile node!');
} else {
  console.log('❌ Could not find Extract Text (DOCX) node!');
}

// Also update "Classify & Extract Candidate Info" to read from the correct field
// The extractFromFile text node outputs to item.json.text — confirm this is what's being read
const classifyNode = workflow.nodes.find(n => n.name === 'Classify & Extract Candidate Info');
if (classifyNode) {
  let code = classifyNode.parameters.jsCode;
  // The current code reads: currentJson.text — this is correct for extractFromFile text output
  // But we should also handle the case where the text is in item.json.data (some versions use different keys)
  // Make the text reading more robust
  code = code.replace(
    "const resumeText = String(currentJson.text || upstreamJson.text || '').trim();",
    "const resumeText = String(currentJson.text || currentJson.data || currentJson.content || upstreamJson.text || upstreamJson.data || '').trim();"
  );
  classifyNode.parameters.jsCode = code;
  console.log('✅ Updated Classify & Extract Candidate Info to read text more robustly!');
}

fs.writeFileSync(workflowPath, JSON.stringify(workflow, null, 2), 'utf8');
console.log('✅ Saved workflow.json!');
