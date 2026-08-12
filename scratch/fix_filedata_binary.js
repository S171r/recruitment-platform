const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '../n8n/workflow.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

const node = data.nodes.find(n => n.name === 'Prepare Attachment Payload');
if (node && node.parameters && node.parameters.jsCode) {
  let jsCode = node.parameters.jsCode;
  
  // Replace the bin.data reading block
  const targetCode = `  if (bin) {
    fileBase64 = bin.data || '';`;
    
  const replacementCode = `  if (bin) {
    if (bin.data === 'filesystem-v2') {
      try {
        const buffer = await this.helpers.getBinaryDataBuffer(0, firstKey);
        fileBase64 = buffer.toString('base64');
      } catch (err) {
        fileBase64 = 'Error reading binary data: ' + err.message;
      }
    } else {
      fileBase64 = bin.data || '';
    }`;

  if (jsCode.includes(targetCode)) {
    jsCode = jsCode.replace(targetCode, replacementCode);
    node.parameters.jsCode = jsCode;
    console.log('✅ Updated Prepare Attachment Payload to support filesystem-v2!');
  } else {
    console.log('ℹ️  targetCode not found or already updated.');
  }
}

fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
console.log('✅ Saved workflow.json!');
