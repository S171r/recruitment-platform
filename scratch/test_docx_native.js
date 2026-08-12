const fs = require('fs');

async function extractDocxText(docxBuffer) {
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
    return 'Could not find word/document.xml inside DOCX zip structure.';
  }

  if (compressionMethod === 0) {
    // Stored (no compression)
    return parseXmlText(compressedData.toString('utf8'));
  } else if (compressionMethod === 8) {
    // Deflate
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(compressedData);
    writer.close();

    const response = new Response(ds.readable);
    const decompressedBuffer = await response.arrayBuffer();
    const xmlText = Buffer.from(decompressedBuffer).toString('utf8');
    return parseXmlText(xmlText);
  } else {
    return 'Unsupported compression method: ' + compressionMethod;
  }
}

function parseXmlText(xmlText) {
  // Extract all text nodes within <w:t> tags
  const wMatches = xmlText.match(/<w:t[^>]*>(.*?)<\/w:t>/g);
  if (wMatches && wMatches.length > 0) {
    return wMatches.map(m => m.replace(/<[^>]+>/g, '')).join(' ');
  }
  return '';
}

// Let's run a test on any docx if we can find one in uploads
async function run() {
  const uploadDir = 'public/uploads';
  if (!fs.existsSync(uploadDir)) {
    console.log('No uploads directory');
    return;
  }
  
  const files = fs.readdirSync(uploadDir);
  const docxFile = files.find(f => f.toLowerCase().endsWith('.docx'));
  if (!docxFile) {
    console.log('No DOCX file found in uploads directory to test.');
    return;
  }
  
  console.log('Testing DOCX extraction on:', docxFile);
  const buf = fs.readFileSync(`${uploadDir}/${docxFile}`);
  const text = await extractDocxText(buf);
  console.log('--- Extracted Text Preview ---');
  console.log(text.substring(0, 500));
}

run().catch(console.error);
