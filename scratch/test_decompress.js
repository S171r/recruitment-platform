const fs = require('fs');

async function testDecompress() {
  if (typeof DecompressionStream === 'undefined') {
    console.log('DecompressionStream is not available');
    return;
  }
  
  console.log('DecompressionStream is available!');
}

testDecompress();
