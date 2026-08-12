const fs = require('fs');
const path = require('path');

const workflowPath = path.join(__dirname, '../n8n/workflow.json');
const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));

// Find "Prepare Attachment Payload" node
const prepareNode = workflow.nodes.find(n => n.name === 'Prepare Attachment Payload');
if (prepareNode) {
  let code = prepareNode.parameters.jsCode;
  
  // Replace the entire extractedText block with clean direct reference
  const targetCode = `let extractedText = '';\ntry {\n  extractedText = $("Classify & Extract Candidate Info").item.json.resumeText || '';\n} catch(e) {}\ntry {\n  if (!extractedText && $("Extract Text (DOCX)") && $("Extract Text (DOCX)").item && $("Extract Text (DOCX)").item.json) {\n    extractedText = $("Extract Text (DOCX)").item.json.text || '';\n  }\n} catch(e) {}`;
  
  const replacementCode = `let extractedText = '';\ntry {\n  extractedText = $("Classify & Extract Candidate Info").item.json.resumeText || '';\n} catch(e) {}`;
  
  if (code.includes(targetCode)) {
    code = code.replace(targetCode, replacementCode);
    prepareNode.parameters.jsCode = code;
    fs.writeFileSync(workflowPath, JSON.stringify(workflow, null, 2), 'utf8');
    console.log('Successfully cleaned up Prepare Attachment Payload node!');
  } else {
    console.log('Target code block not found - maybe already updated?');
  }
}
