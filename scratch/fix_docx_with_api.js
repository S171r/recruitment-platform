const fs = require('fs');
const path = require('path');

const workflowPath = path.join(__dirname, '../n8n/workflow.json');
const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));

// Replace "Extract Text (DOCX)" node:
// - Was: extractFromFile with operation "text" → outputs raw binary garbage for DOCX
// - Now: Code node that sends the binary as base64 to our Next.js /api/extract-docx endpoint
//   which uses mammoth to properly extract clean plain text
const docxNodeIdx = workflow.nodes.findIndex(n => n.name === 'Extract Text (DOCX)');
if (docxNodeIdx !== -1) {
  workflow.nodes[docxNodeIdx] = {
    "parameters": {
      "mode": "runOnceForEachItem",
      "jsCode": `const item = $input.item;
const binaryData = item.binary || {};
const binaryKeys = Object.keys(binaryData);

let base64Data = '';
if (binaryKeys.length > 0) {
  const firstKey = binaryKeys[0];
  const bin = binaryData[firstKey];
  if (bin && bin.data) {
    base64Data = bin.data;
  }
}

if (!base64Data) {
  return {
    json: { text: 'No binary data found for DOCX extraction' },
    binary: item.binary
  };
}

// Call our Next.js API endpoint which uses mammoth to extract DOCX text properly
// This avoids using zlib (which is blocked in n8n Cloud sandbox)
try {
  const response = await fetch('http://localhost:3000/api/extract-docx', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ base64Data })
  });
  
  if (!response.ok) {
    const err = await response.text();
    return {
      json: { text: 'DOCX extraction API error: ' + err },
      binary: item.binary
    };
  }
  
  const result = await response.json();
  return {
    json: { text: result.text || '' },
    binary: item.binary
  };
} catch(e) {
  return {
    json: { text: 'DOCX extraction failed: ' + e.message },
    binary: item.binary
  };
}`
    },
    "id": "5293b501-6772-45ea-b0af-df97c91113f5",
    "name": "Extract Text (DOCX)",
    "type": "n8n-nodes-base.code",
    "typeVersion": 2,
    "position": [1200, 1024]
  };
  console.log('✅ Replaced Extract Text (DOCX) with fetch-based Code node calling /api/extract-docx');
}

// Also ensure Classify & Extract Candidate Info reads text correctly
const classifyNode = workflow.nodes.find(n => n.name === 'Classify & Extract Candidate Info');
if (classifyNode) {
  let code = classifyNode.parameters.jsCode;
  // Make sure text reading handles both text and data fields
  if (!code.includes('currentJson.data || currentJson.content')) {
    code = code.replace(
      "const resumeText = String(currentJson.text || upstreamJson.text || '').trim();",
      "const resumeText = String(currentJson.text || currentJson.data || currentJson.content || upstreamJson.text || upstreamJson.data || '').trim();"
    );
    classifyNode.parameters.jsCode = code;
    console.log('✅ Updated Classify node to read text more robustly');
  } else {
    console.log('ℹ️  Classify node already reads text robustly');
  }
}

fs.writeFileSync(workflowPath, JSON.stringify(workflow, null, 2), 'utf8');
console.log('✅ Saved workflow.json!');
