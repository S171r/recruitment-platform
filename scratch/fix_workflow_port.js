const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '../n8n/workflow.json');
let text = fs.readFileSync(file, 'utf8');

// Replace http://localhost:3001/api/extract-docx with http://localhost:3000/api/extract-docx
text = text.replace(/http:\/\/localhost:3001\/api\/extract-docx/g, 'http://localhost:3000/api/extract-docx');

fs.writeFileSync(file, text, 'utf8');
console.log('✅ Updated workflow.json port to 3000!');
