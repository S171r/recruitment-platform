const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '../n8n/workflow.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

const node = data.nodes.find(n => n.name === 'Prepare Attachment Payload');
if (node && node.parameters && node.parameters.jsCode) {
  let jsCode = node.parameters.jsCode;
  
  const targetCode = `let candidateId = '';
if (candidateJson._id) {
  candidateId = typeof candidateJson._id === 'object' ? (candidateJson._id.$oid || '') : String(candidateJson._id);
}`;

  const replacementCode = `let candidateId = '';
// Try to get it from Save Candidate to MongoDB (for new candidates)
try {
  const saveNode = $("Save Candidate to MongoDB");
  if (saveNode && saveNode.item && saveNode.item.json && saveNode.item.json._id) {
    const cid = saveNode.item.json._id;
    candidateId = typeof cid === 'object' ? (cid.$oid || '') : String(cid);
  }
} catch (e) {}

// If not found, try to get it from Merge Candidate Data (for existing candidates)
if (!candidateId) {
  try {
    const mergeNode = $("Merge Candidate Data");
    if (mergeNode && mergeNode.item && mergeNode.item.json) {
      const json = mergeNode.item.json;
      const cid = json.existingId || json._id;
      if (cid) {
        candidateId = typeof cid === 'object' ? (cid.$oid || '') : String(cid);
      }
    }
  } catch (e) {}
}`;

  if (jsCode.includes(targetCode)) {
    jsCode = jsCode.replace(targetCode, replacementCode);
    node.parameters.jsCode = jsCode;
    console.log('✅ Successfully updated candidateId resolution in Prepare Attachment Payload node!');
  } else {
    console.log('ℹ️  candidateId resolution targetCode not found or already updated.');
  }
}

fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
console.log('✅ Saved workflow.json!');
