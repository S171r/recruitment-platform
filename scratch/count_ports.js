const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '../n8n/workflow.json');
const text = fs.readFileSync(file, 'utf8');

// Find all matches of localhost with port numbers
const regex = /localhost:\d+/g;
const matches = text.match(regex);
console.log('Matches:', matches);
