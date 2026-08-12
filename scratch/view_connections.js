const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '../n8n/workflow.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

console.log('Connections in workflow:');
for (const [sourceNode, targets] of Object.entries(data.connections)) {
  console.log(`Node "${sourceNode}":`);
  if (targets.main && targets.main.length > 0) {
    targets.main.forEach((t, i) => {
      console.log(`  -> Output ${i}: [${t.map(n => n.node).join(', ')}]`);
    });
  }
}
