// "Pasar builds al celular": the server skips a port that another program holds on one of the PC's addresses
// (on Windows that program would win over this app's 0.0.0.0 and the phone would reach it instead).
// run: node test/lan-port-unit.cjs
const net = require('net');
const { portFreeOn, firstFreePort } = require('../app/src/lan-server');
let pass = 0, fail = 0;
const check = (name, ok, detail = '') => { if (ok) pass++; else fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
const hold = (port, host) => new Promise((res, rej) => { const s = net.createServer(); s.once('error', rej); s.listen(port, host, () => res(s)); });
(async () => {
  const base = 41000 + Math.floor(Math.random() * 2000);
  check('a free port is free', await portFreeOn(base, '127.0.0.1'));
  const other = await hold(base, '127.0.0.1');
  check('a port held on that exact address is not free', !(await portFreeOn(base, '127.0.0.1')));
  check('the next port is picked instead', (await firstFreePort(base, ['127.0.0.1'])) === base + 1);
  const other2 = await hold(base + 1, '127.0.0.1');
  check('it keeps looking past several taken ports', (await firstFreePort(base, ['127.0.0.1'])) === base + 2);
  check('an address this PC does not have is not a conflict', await portFreeOn(base + 3, '192.0.2.123'));
  other.close(); other2.close();
  await new Promise((r) => setTimeout(r, 100));
  check('once released, the first port is free again', (await firstFreePort(base, ['127.0.0.1'])) === base);
  console.log(fail ? `${fail} FAILED` : `${pass} passed`);
  process.exit(fail ? 1 : 0);
})();
