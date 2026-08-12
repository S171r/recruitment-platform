const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '../n8n/workflow.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

const node = data.nodes.find(n => n.name === 'Classify & Extract Candidate Info');
if (node && node.parameters && node.parameters.jsCode) {
  let jsCode = node.parameters.jsCode;
  
  // Replace skills assignment
  if (jsCode.includes('skills: matched[bestCategory] || [],')) {
    // 1. Add aggregation logic just before return statement
    const aggregationLogic = `// Combine matched skills from all categories
const allSkills = [];
for (const [cat, hits] of Object.entries(matched)) {
  for (const hit of hits) {
    if (!allSkills.includes(hit)) {
      allSkills.push(hit);
    }
  }
}

return {`;
    
    jsCode = jsCode.replace('return {', aggregationLogic);
    // 2. Change the return value property
    jsCode = jsCode.replace('skills: matched[bestCategory] || [],', 'skills: allSkills,');
    
    node.parameters.jsCode = jsCode;
    console.log('✅ Updated jsCode in Classify node to collect all matched skills!');
  } else {
    console.log('ℹ️  Skills assignment already updated or not found.');
  }
}

fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
console.log('✅ Saved workflow.json!');
