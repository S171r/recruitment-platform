const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '../n8n/workflow.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

const node = data.nodes.find(n => n.name === 'Classify & Extract Candidate Info');
if (node && node.parameters && node.parameters.jsCode) {
  let jsCode = node.parameters.jsCode;
  
  // Replace the resumeText assignment
  const targetLine = "const resumeText = String(currentJson.text || currentJson.data || currentJson.content || upstreamJson.text || upstreamJson.data || '').trim();";
  
  const replacementLine = `let resumeText = '';
const fileExt = String(currentJson.fileExt || upstreamJson.fileExt || '').toLowerCase();
if (fileExt === 'docx' || fileExt === 'pdf') {
  resumeText = String(currentJson.text || currentJson.data || '').trim();
} else {
  resumeText = String(currentJson.text || currentJson.data || currentJson.content || upstreamJson.text || upstreamJson.data || '').trim();
}`;

  if (jsCode.includes(targetLine)) {
    jsCode = jsCode.replace(targetLine, replacementLine);
    node.parameters.jsCode = jsCode;
    console.log('✅ Successfully updated Classify node fallback logic in workflow.json!');
  } else {
    console.log('ℹ️  Target line not found or already updated in Classify node.');
  }
}

fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
console.log('✅ Saved workflow.json!');
