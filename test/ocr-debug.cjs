const fs = require('fs'), path = require('path');
const ocr = require('../app/src/ocr.js'); const P = require('../app/src/ocr-parse.js');
(async () => {
  for (const f of process.argv.slice(2)) {
    const r = await ocr.recognizeRGBA(ocr.decodePNG(fs.readFileSync(path.join(__dirname, 'shots', f))), {});
    console.log('##', f); console.log(r.rawText.split('\n').map(t => '  > ' + t + '   => ' + JSON.stringify(P.parseStatLine(t) && P.parseStatLine(t).family)).join('\n'));
  }
  await ocr.terminate();
})();
