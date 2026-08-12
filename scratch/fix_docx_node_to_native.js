const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '../n8n/workflow.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

const docxNodeIdx = data.nodes.findIndex(n => n.name === 'Extract Text (DOCX)');
if (docxNodeIdx !== -1) {
  data.nodes[docxNodeIdx] = {
    "parameters": {
      "mode": "runOnceForEachItem",
      "jsCode": `const item = $input.item;
const binaryData = item.binary || {};
const binaryKeys = Object.keys(binaryData);

if (binaryKeys.length === 0) {
  return {
    json: { text: 'No binary data found for DOCX extraction' },
    binary: item.binary
  };
}

const firstKey = binaryKeys[0];
const bin = binaryData[firstKey];

if (!bin) {
  return {
    json: { text: 'No content in binary data for DOCX' },
    binary: item.binary
  };
}

let docxBuffer;
if (bin.data === 'filesystem-v2') {
  try {
    docxBuffer = await this.helpers.getBinaryDataBuffer(0, firstKey);
  } catch (err) {
    return {
      json: { text: 'Error reading binary data buffer: ' + err.message },
      binary: item.binary
    };
  }
} else {
  docxBuffer = Buffer.from(bin.data, 'base64');
}

let offset = 0;
let compressedData = null;
let compressionMethod = 0;

while (offset < docxBuffer.length - 30) {
  const signature = docxBuffer.readUInt32LE(offset);
  if (signature !== 0x04034b50) {
    break;
  }

  const compMethod = docxBuffer.readUInt16LE(offset + 8);
  const compressedSize = docxBuffer.readUInt32LE(offset + 18);
  const fileNameLength = docxBuffer.readUInt16LE(offset + 26);
  const extraFieldLength = docxBuffer.readUInt16LE(offset + 28);
  const fileName = docxBuffer.toString('utf8', offset + 30, offset + 30 + fileNameLength);

  const dataOffset = offset + 30 + fileNameLength + extraFieldLength;

  if (fileName === 'word/document.xml') {
    compressedData = docxBuffer.slice(dataOffset, dataOffset + compressedSize);
    compressionMethod = compMethod;
    break;
  }

  offset = dataOffset + compressedSize;
}

if (!compressedData) {
  return {
    json: { text: 'Could not find word/document.xml inside DOCX structure.' },
    binary: item.binary
  };
}

let xmlText = '';

if (compressionMethod === 0) {
  xmlText = compressedData.toString('utf8');
} else if (compressionMethod === 8) {
  try {
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(compressedData);
    writer.close();

    const response = new Response(ds.readable);
    const decompressedBuffer = await response.arrayBuffer();
    xmlText = Buffer.from(decompressedBuffer).toString('utf8');
  } catch(e) {
    return {
      json: { text: 'DOCX decompression error: ' + e.message },
      binary: item.binary
    };
  }
} else {
  return {
    json: { text: 'Unsupported DOCX compression method: ' + compressionMethod },
    binary: item.binary
  };
}

// Parse XML
let extractedText = '';
const wMatches = xmlText.match(/<w:t[^>]*>(.*?)<\\/w:t>/g);
if (wMatches && wMatches.length > 0) {
  extractedText = wMatches.map(m => m.replace(/<[^>]+>/g, '')).join(' ');
}

return {
  json: { text: extractedText.trim() },
  binary: item.binary
};`
    },
    "id": "5293b501-6772-45ea-b0af-df97c91113f5",
    "name": "Extract Text (DOCX)",
    "type": "n8n-nodes-base.code",
    "typeVersion": 2,
    "position": [
      1200,
      1024
    ]
  };
  console.log('✅ Successfully replaced Extract Text (DOCX) node with native JS zip/deflate parser!');
}

fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
console.log('✅ Saved workflow.json!');
