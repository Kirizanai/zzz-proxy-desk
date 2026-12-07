module.exports = async ({ app }) => {
  const { session } = require('electron');
  const hoyo = require('../app/src/hoyolab.js');
  const t0 = Date.now();
  const st = await hoyo.status();
  console.log('status offline ->', JSON.stringify(st), Date.now() - t0, 'ms');
  console.log('UA ->', session.fromPartition('persist:hoyolab').getUserAgent());
  hoyo.closeApiWindow();
  app.quit();
};
