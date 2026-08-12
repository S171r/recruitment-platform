const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '../n8n/workflow.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

const node = data.nodes.find(n => n.name === 'Classify & Extract Candidate Info');
console.log(JSON.stringify(node, null, 2));
