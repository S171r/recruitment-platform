const fs = require('fs');
const path = require('path');

const workflowPath = path.join(__dirname, '../n8n/workflow.json');
const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));

// Find "Classify & Extract Candidate Info" node
const classifyNode = workflow.nodes.find(n => n.name === 'Classify & Extract Candidate Info');
if (classifyNode) {
  let jsCode = classifyNode.parameters.jsCode;
  
  // Replace the return block to include messageId, senderEmail, ccEmails, bccEmails
  const targetReturn = `return {
  json: {
    name: candidateName || 'Candidate Application',
    email: candidateEmail || 'applicant@recruitment.com',
    phone: phoneMatch ? phoneMatch[0].trim() : '',
    status: 'NEW',
    primaryTechnology: bestCategory,
    technologyCategory: bestCategory,
    skills: matched[bestCategory] || [],
    emailSubject: subject,
    emailBody: emailBody.slice(0, 2000),
    resumeText: resumeText.slice(0, 5000),
    receivedAt: receivedAt,
    isActive: true,
    isDuplicate: false,
    currentCTC,
    expectedCTC,
    noticePeriod,
    currentLocation: location || 'Hyderabad',
    currentCompany: currentCompany || 'Envisioned Strategy Consulting',
    totalExperience,
    relevantExperience,
    avatarColor: randColor,
    resumeOriginalName: originalName,
    resumePath: '/uploads/' + originalName,
    createdAt: receivedAt,
    updatedAt: receivedAt,
    fileExt: currentJson.fileExt || 'pdf',
    certifications: certificationsList
  }
};`;

  const newReturn = `return {
  json: {
    name: candidateName || 'Candidate Application',
    email: candidateEmail || 'applicant@recruitment.com',
    phone: phoneMatch ? phoneMatch[0].trim() : '',
    status: 'NEW',
    primaryTechnology: bestCategory,
    technologyCategory: bestCategory,
    skills: matched[bestCategory] || [],
    emailSubject: subject,
    emailBody: emailBody.slice(0, 2000),
    resumeText: resumeText.slice(0, 5000),
    receivedAt: receivedAt,
    isActive: true,
    isDuplicate: false,
    currentCTC,
    expectedCTC,
    noticePeriod,
    currentLocation: location || 'Hyderabad',
    currentCompany: currentCompany || 'Envisioned Strategy Consulting',
    totalExperience,
    relevantExperience,
    avatarColor: randColor,
    resumeOriginalName: originalName,
    resumePath: '/uploads/' + originalName,
    createdAt: receivedAt,
    updatedAt: receivedAt,
    fileExt: currentJson.fileExt || 'pdf',
    certifications: certificationsList,
    messageId: upstreamJson.messageId || '',
    senderEmail: upstreamJson.senderEmail || '',
    ccEmails: upstreamJson.ccEmails || [],
    bccEmails: upstreamJson.bccEmails || []
  }
};`;

  if (jsCode.includes('name: candidateName || \'Candidate Application\',')) {
    classifyNode.parameters.jsCode = jsCode.replace(targetReturn, newReturn);
    console.log('✅ Updated Classify & Extract Candidate Info jsCode return block!');
  } else {
    // Fallback if formatting differed slightly
    console.log('⚠️ Formatting did not match exactly, doing robust replacement...');
    const endBraceIdx = jsCode.lastIndexOf('}');
    const beforeLastReturn = jsCode.lastIndexOf('return {');
    if (beforeLastReturn !== -1) {
      classifyNode.parameters.jsCode = jsCode.substring(0, beforeLastReturn) + newReturn;
      console.log('✅ Applied fallback replacement successfully!');
    }
  }
}

fs.writeFileSync(workflowPath, JSON.stringify(workflow, null, 2), 'utf8');
console.log('✅ Saved workflow.json!');
