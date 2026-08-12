const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '../n8n/workflow.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

const docxNodeIdx = data.nodes.findIndex(n => n.name === 'Extract Text (DOCX)');
if (docxNodeIdx !== -1) {
  data.nodes[docxNodeIdx] = {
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
  console.log('✅ Successfully restored Extract Text (DOCX) to HTTP Request node pointing to http://localhost:3000');
}

fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
console.log('✅ Saved workflow.json!');
