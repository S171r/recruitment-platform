const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '../n8n/workflow.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

console.log('Nodes in workflow:');
data.nodes.forEach((n, i) => {
  console.log(`[${i+1}] Name: "${n.name}", Type: "${n.type}"`);
});
