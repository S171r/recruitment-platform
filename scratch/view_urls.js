const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '../n8n/workflow.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

data.nodes.forEach(n => {
  if (n.parameters && n.parameters.url) {
    console.log(`Node: "${n.name}", URL: ${n.parameters.url}`);
  }
});
