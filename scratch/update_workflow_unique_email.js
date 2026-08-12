const fs = require('fs');
const path = require('path');

const workflowPath = path.join(__dirname, '../n8n/workflow.json');
const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));

// 1. Shift positions of existing nodes to the right by 720 to make space for Email check nodes
const positions = {
  "Route by File Type": [960, 1024],
  "Extract Text (PDF)": [1200, 896],
  "Extract Text (DOCX)": [1200, 1024],
  "No Attachment / Unsupported": [1200, 1136],
  "Classify & Extract Candidate Info": [1440, 1024],
  "Find Existing Candidate": [1680, 1024],
  "Merge Candidate Data": [1920, 1024],
  "Candidate Exists?": [2160, 1024],
  "Save Candidate to MongoDB": [2352, 1136],
  "Prepare Email Payload": [2640, 1024],
  "Save Email to MongoDB": [2896, 1024],
  "Prepare Attachment Payload": [3136, 1024],
  "Save Attachment to MongoDB": [3392, 1024]
};

for (const node of workflow.nodes) {
  if (positions[node.name]) {
    node.position = positions[node.name];
  }
}

// 2. Update "Prepare Email + Attachment" node JS code
const prepNode = workflow.nodes.find(n => n.name === 'Prepare Email + Attachment');
if (prepNode) {
  prepNode.parameters.jsCode = `const item = $input.item;
const binaryData = item.binary || {};
const binaryKeys = Object.keys(binaryData);

let fileExt = 'pdf';
let originalName = 'resume.pdf';

if (binaryKeys.length > 0) {
  const firstKey = binaryKeys[0];
  item.binary.resume = binaryData[firstKey];
  item.binary.data = binaryData[firstKey];
  const bin = binaryData[firstKey];
  if (bin) {
    originalName = bin.fileName || 'resume.pdf';
    if (bin.fileExtension) {
      fileExt = String(bin.fileExtension).toLowerCase().replace('.', '').trim();
    } else if (bin.fileName) {
      const parts = String(bin.fileName).split('.');
      if (parts.length > 1) {
        fileExt = parts.pop().toLowerCase().trim();
      }
    } else if (bin.mimeType) {
      if (bin.mimeType.includes('pdf')) fileExt = 'pdf';
      else if (bin.mimeType.includes('word') || bin.mimeType.includes('officedocument')) fileExt = 'docx';
    }
  }
}

let rawFrom = item.json.From || item.json.from || item.json.headers?.from || '';
let fromStr = '';
let senderEmail = '';
let senderName = '';

if (typeof rawFrom === 'string') {
  fromStr = rawFrom;
} else if (rawFrom && typeof rawFrom === 'object') {
  if (typeof rawFrom.text === 'string') {
    fromStr = rawFrom.text;
  } else if (Array.isArray(rawFrom.value) && rawFrom.value.length > 0) {
    const val = rawFrom.value[0];
    senderEmail = val.address || '';
    senderName = val.name || senderEmail.split('@')[0] || '';
  } else if (rawFrom.address) {
    senderEmail = rawFrom.address || '';
    senderName = rawFrom.name || senderEmail.split('@')[0] || '';
  } else {
    fromStr = JSON.stringify(rawFrom);
  }
} else {
  fromStr = String(rawFrom || '');
}

if (!senderEmail && fromStr) {
  const emailMatch = fromStr.match(/<([^>]+)>/);
  if (emailMatch && emailMatch[1]) {
    senderEmail = emailMatch[1].trim();
    senderName = fromStr.split('<')[0].replace(/"/g, '').trim();
  } else if (fromStr.includes('@')) {
    senderEmail = fromStr.trim();
    senderName = senderEmail.split('@')[0];
  } else {
    senderEmail = fromStr.trim();
    senderName = fromStr.trim();
  }
}

// Parse received email time correctly
let receivedAt = new Date().toISOString();
if (item.json.date) {
  try {
    const parsedDate = new Date(item.json.date);
    if (!isNaN(parsedDate.getTime())) {
      receivedAt = parsedDate.toISOString();
    }
  } catch (e) {}
}

// Generate stable messageId from Gmail/IMAP fields
let uniqueMessageId = item.json.messageId || item.json.id || item.json.uid || '';
if (!uniqueMessageId) {
  uniqueMessageId = 'msg_' + Buffer.from(senderEmail + '_' + receivedAt + '_' + String(item.json.Subject || item.json.subject || '')).toString('base64').replace(/[^a-zA-Z0-9]/g, '').slice(0, 50);
}

return {
  json: {
    ...item.json,
    senderEmail: senderEmail || 'candidate@gmail.com',
    senderName: senderName || 'Candidate',
    subject: String(item.json.Subject || item.json.subject || ''),
    emailBody: String(item.json.text || item.json.textPlain || item.json.snippet || item.json.html || ''),
    receivedAt: receivedAt,
    fileExt: fileExt || 'pdf',
    originalName: originalName,
    messageId: uniqueMessageId
  },
  binary: item.binary
};`;
}

// 3. Update "Prepare Email Payload" node JS code to use candidateJson.messageId
const prepEmailPayloadNode = workflow.nodes.find(n => n.name === 'Prepare Email Payload');
if (prepEmailPayloadNode) {
  prepEmailPayloadNode.parameters.jsCode = `const item = $input.item;
const candidateJson = item.json || {};

let candidateId = '';
if (candidateJson._id) {
  if (typeof candidateJson._id === 'object' && candidateJson._id.$oid) {
    candidateId = candidateJson._id.$oid;
  } else {
    candidateId = String(candidateJson._id);
  }
}

const messageId = candidateJson.messageId || ('msg_' + new Date(candidateJson.receivedAt || new Date()).getTime() + '_' + Math.floor(Math.random() * 1000));

return {
  json: {
    messageId,
    fromName: candidateJson.name || 'Candidate',
    fromEmail: candidateJson.email || 'applicant@recruitment.com',
    toEmails: ['recruitment@company.com'],
    subject: candidateJson.emailSubject || 'Application for Position',
    bodyText: candidateJson.emailBody || '',
    snippet: (candidateJson.emailBody || '').slice(0, 200),
    isRead: false,
    isStarred: false,
    receivedAt: candidateJson.receivedAt || new Date().toISOString(),
    hasResume: true,
    candidateId: candidateId ? { "$oid": candidateId } : null,
    processingStatus: 'DONE',
    createdAt: candidateJson.receivedAt || new Date().toISOString(),
    updatedAt: candidateJson.receivedAt || new Date().toISOString()
  }
};`;
}

// 4. Define new nodes to add
const findEmailNode = {
  "parameters": {
    "collection": "emails",
    "options": {},
    "query": "={\n  \"messageId\": \"{{ $json.messageId }}\"\n}"
  },
  "alwaysOutputData": true,
  "id": "f2e8c212-e88e-4a6f-bd3c-efea88d752dd",
  "name": "Find Existing Email",
  "type": "n8n-nodes-base.mongoDb",
  "typeVersion": 1.1,
  "position": [
    240,
    1024
  ],
  "credentials": {
    "mongoDb": {
      "id": "gMDXT96JgWMKO57K",
      "name": "MongoDB account"
    }
  }
};

const mergeEmailNode = {
  "parameters": {
    "mode": "runOnceForEachItem",
    "jsCode": "const findResult = $input.item.json;\nconst prepared = $(\"Prepare Email + Attachment\").item.json;\n\nif (findResult && findResult._id) {\n  return {\n    json: {\n      ...prepared,\n      emailAlreadyExists: \"true\"\n    }\n  };\n} else {\n  return {\n    json: {\n      ...prepared,\n      emailAlreadyExists: \"false\"\n    }\n  };\n}"
  },
  "id": "m3e8c212-d88e-4a6f-bd3c-efea88d752ee",
  "name": "Merge Email Data",
  "type": "n8n-nodes-base.code",
  "typeVersion": 2,
  "position": [
    480,
    1024
  ]
};

const ifEmailExistsNode = {
  "parameters": {
    "conditions": {
      "options": {
        "caseSensitive": true,
        "leftValue": "",
        "typeValidation": "strict",
        "version": 1
      },
      "conditions": [
        {
          "leftValue": "={{ $json.emailAlreadyExists }}",
          "rightValue": "true",
          "operator": {
            "type": "string",
            "operation": "equals"
          },
          "id": "c93c898e-399e-4451-9387-10748a359416"
        }
      ],
      "combinator": "and"
    },
    "options": {}
  },
  "id": "440dc354-c23e-49c3-9403-63252186ae23",
  "name": "Email Exists?",
  "type": "n8n-nodes-base.if",
  "typeVersion": 2,
  "position": [
    720,
    1024
  ]
};

workflow.nodes.push(findEmailNode, mergeEmailNode, ifEmailExistsNode);

// 5. Update connections
// Delete connections that will be replaced
delete workflow.connections["Prepare Email + Attachment"];
delete workflow.connections["Route by File Type"];

// Set up new connections
workflow.connections["Prepare Email + Attachment"] = {
  "main": [
    [
      {
        "node": "Find Existing Email",
        "type": "main",
        "index": 0
      }
    ]
  ]
};

workflow.connections["Find Existing Email"] = {
  "main": [
    [
      {
        "node": "Merge Email Data",
        "type": "main",
        "index": 0
      }
    ]
  ]
};

workflow.connections["Merge Email Data"] = {
  "main": [
    [
      {
        "node": "Email Exists?",
        "type": "main",
        "index": 0
      }
    ]
  ]
};

workflow.connections["Email Exists?"] = {
  "main": [
    [
      // Output 0 (true): Email already exists. Stop workflow (empty connection list)
    ],
    [
      // Output 1 (false): Email does not exist. Proceed to Route by File Type
      {
        "node": "Route by File Type",
        "type": "main",
        "index": 0
      }
    ]
  ]
};

fs.writeFileSync(workflowPath, JSON.stringify(workflow, null, 2), 'utf8');
console.log('Successfully added unique email protection and received time parsing!');
