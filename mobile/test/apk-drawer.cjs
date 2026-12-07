// Drawer on a phone with many agents: swipes move the agent list, never the page behind it.
const { app, BrowserWindow, session } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.WWW, OUT = process.env.OUT || '/tmp/apkshots';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
app.whenReady().then(async () => {
  await session.defaultSession.clearStorageData();
  const srv = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
  }).listen(0, '127.0.0.1');
  await new Promise((r) => srv.on('listening', r));
  const win = new BrowserWindow({ width: 390, height: 844, show: true, webPreferences: { preload: path.join(__dirname, 'fake-android-preload.cjs'), contextIsolation: false, sandbox: false } });
  const js = (c) => win.webContents.executeJavaScript(c);
  const dbg = win.webContents.debugger; dbg.attach('1.3'); console.log('step: debugger attached');
  const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout: ' + what)), ms))]);

  // A finger swipe: touch down, move in steps, lift (dy < 0 = finger moves up, content scrolls down).
  const swipe = async (x, y, dy) => {
    const steps = 12;
    await withTimeout(dbg.sendCommand('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }), 5000, 'touchStart');
    for (let i = 1; i <= steps; i++) { await dbg.sendCommand('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + (dy * i) / steps }] }); await wait(16); }
    await dbg.sendCommand('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  try {
    const url = `http://127.0.0.1:${srv.address().port}/renderer/index.html`;
    await win.loadURL(url); await wait(2500); console.log('step: loaded');
    await js(`document.querySelector('#uidInput').value = '1000000001'; document.querySelector('#uidForm').requestSubmit()`); await wait(2500);
    // 32 agents with builds (copies of a real one)
    await js(`(() => { const k = 'zzzScore.v1'; const s = JSON.parse(localStorage.getItem(k)); const first = Object.values(s.builds)[0];
      for (const a of S.agents.slice(0, 32)) if (!s.builds[a.id]) s.builds[a.id] = { ...JSON.parse(JSON.stringify(first)), input: { ...JSON.parse(JSON.stringify(first.input)), agentId: a.id } };
      localStorage.setItem(k, JSON.stringify(s)); })()`);
    await win.loadURL(url); await wait(3500);
    await withTimeout(dbg.sendCommand('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }), 5000, 'touch emulation'); console.log('step: touch emulation on');
    await js(`document.querySelector('.agent-row').click()`); await wait(1200); // a long build page behind
    await js(`window.scrollTo(0, 900)`); await wait(300);
    const pageY0 = await js(`Math.round(window.scrollY)`); console.log('step: page at', pageY0);
    await swipe(200, 600, -300); await wait(600);
    console.log('baseline: swipe on the page with drawer closed ->', pageY0, '->', await js(`Math.round(window.scrollY)`));
    await js(`window.scrollTo(0, 900)`); await wait(300);
    await js(`document.querySelector('#menuBtn').click()`); await wait(400);
    console.log('page stays visually where it was:', await js(`document.body.style.top`));
    const info = JSON.parse(await js(`JSON.stringify((() => { const r = document.querySelector('#roster'); return { agents: r.querySelectorAll('.agent-row').length, listScrollable: r.scrollHeight > r.clientHeight, listTop: Math.round(r.getBoundingClientRect().top), listBottom: Math.round(r.getBoundingClientRect().bottom) }; })())`));
    console.log('drawer open:', JSON.stringify(info), '| page scrolled to', pageY0);
    // swipe up on the agent list (finger moves up = list scrolls down)
    await swipe(180, 600, -500); await wait(600);
    const a = JSON.parse(await js(`JSON.stringify({ list: Math.round(document.querySelector('#roster').scrollTop), page: Math.round(window.scrollY) })`));
    console.log('swipe on agent list -> list scrollTop', a.list, '| page scrollY', a.page);
    // swipe on the drawer header (not the list) and on the dark area beside the drawer
    await swipe(150, 200, -400); await wait(600);
    await swipe(370, 500, -400); await wait(600);
    const b = JSON.parse(await js(`JSON.stringify({ list: Math.round(document.querySelector('#roster').scrollTop), page: Math.round(window.scrollY) })`));
    console.log('swipe on header and beside drawer -> page scrollY', b.page, '(was', pageY0 + ')');
    fs.writeFileSync(path.join(OUT, 'd1-drawer-scrolled.png'), (await win.webContents.capturePage()).toPNG());
    // last agent reachable
    for (let i = 0; i < 6; i++) { await swipe(180, 680, -420); await wait(250); }
    const last = JSON.parse(await js(`JSON.stringify((() => { const rows = [...document.querySelectorAll('#roster .agent-row')]; const r = rows[rows.length - 1].getBoundingClientRect(); return { lastVisible: r.bottom <= innerHeight && r.top >= 0, name: rows[rows.length - 1].innerText.split('\\n')[0] }; })())`));
    console.log('last agent reachable by swiping:', JSON.stringify(last));
    // close the drawer: page scroll works again and is where it was
    await js(`document.querySelector('#navScrim').click()`); await wait(400);
    console.log('drawer closed -> back at', await js(`Math.round(window.scrollY)`), '(expected 900)');
    await swipe(200, 600, -300); await wait(600);
    console.log('drawer closed -> page scrollY', await js(`Math.round(window.scrollY)`), '(page scrolls again)', '| lock removed:', !(await js(`document.documentElement.classList.contains('nav-lock')`)));
    await js(`window.scrollTo(0, 700)`); await js(`document.querySelector('#menuBtn').click()`); await wait(400);
    await js(`document.querySelector('[data-nav="compare"]').click()`); await wait(800);
    console.log('picked Compare from the menu -> view', await js(`S.view`), '| scrollY', await js(`Math.round(window.scrollY)`), '(expected 0)');
  } catch (e) { console.error('TEST ERROR', e); }
  srv.close(); app.exit(0);
});
