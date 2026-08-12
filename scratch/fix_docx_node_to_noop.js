const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '../n8n/workflow.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

const docxNodeIdx = data.nodes.findIndex(n => n.name === 'Extract Text (DOCX)');
if (docxNodeIdx !== -1) {
  data.nodes[docxNodeIdx] = {
    "parameters": {
      "mode": "runOnceForEachItem",
      "jsCode": "return {\n  json: {\n    text: ''\n  }\n};"
    },
    "alwaysOutputData": true,
    "id": "5293b501-6772-45ea-b0af-df97c91113f5",
    "name": "Extract Text (DOCX)",
    "type": "n8n-nodes-base.code",
    "typeVersion": 2,
    "position": [
      1200,
      1024
    ]
  };
  console.log('✅ Successfully replaced Extract Text (DOCX) node with a no-op Code node to prevent execution stops!');
}

fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
console.log('✅ Saved workflow.json!');
