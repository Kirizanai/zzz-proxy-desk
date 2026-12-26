// Runs the Android app's web part in a phone-sized window with a fake Android side.
const { app, BrowserWindow } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.WWW || '/tmp/www-test', OUT = process.env.OUT || '/tmp/apkshots';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
app.whenReady().then(async () => {
  const srv = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
  }).listen(0, '127.0.0.1');
  await new Promise((r) => srv.on('listening', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const win = new BrowserWindow({ width: 390, height: 844, show: true, x: 0, y: 0, webPreferences: { preload: path.join(__dirname, 'fake-android-preload.cjs'), contextIsolation: false, sandbox: false } });
  win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 2 || msg.startsWith('[native]')) console.log('[page]', msg.slice(0, 220)); });
  const js = (c) => win.webContents.executeJavaScript(c);
  const shot = async (n) => fs.writeFileSync(path.join(OUT, n), (await win.webContents.capturePage()).toPNG());
  const click = (sel) => js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`);
  const nav = async (v) => { await click('#menuBtn'); await wait(250); await click(`[data-nav="${v}"]`); await wait(700); };
  try {
    await win.loadURL(`${base}/renderer/index.html`); await wait(3500);
    console.log('booted:', await js(`!!S.agents?.length && S.agents.length`), 'agents | apk class:', await js(`document.documentElement.classList.contains('apk')`), '| native ready:', await js(`JSON.stringify(window.__nativeLog)`));
    console.log('hidden PC parts:', await js(`JSON.stringify(['#hoyoBox','.auto-wrap','[data-nav=farm]','[data-nav=dailies]','[data-nav=challenges]','[data-nav=newagents]','.datastat'].map((s) => getComputedStyle(document.querySelector(s)).display))`));
    await shot('a0-empty.png');
    // UID showcase
    await click('#menuBtn'); await wait(250);
    await js(`document.querySelector('#uidInput').value = '1000000001'; document.querySelector('#uidForm').requestSubmit();`); await wait(2500);
    await js(`S.view = 'builds'; render()`); await wait(400);
    console.log('builds after UID:', await js(`[...document.querySelectorAll('.bl-card')].map((r) => r.innerText.replace(/\\s+/g, ' ').trim()).join(' | ')`));
    console.log('uid status:', await js(`document.querySelector('#uidStatus').innerText`));
    await shot('a1-roster.png');
    await click('.bl-card'); await wait(1200);
    console.log('build view:', await js(`JSON.stringify({ score: document.querySelector('.hero')?.innerText.match(/\\d+\\.\\d/)?.[0], discCards: document.querySelectorAll('#buildDiscs .disc').length, share: !!document.querySelector('#shareBtn') })`));
    await shot('a2-build.png');
    await js(`document.querySelector('#buildDiscs [data-why]')?.click()`); await wait(600);
    console.log('why modal:', await js(`!document.querySelector('#whyModal')?.hidden && document.querySelector('#whyModal .why-inner')?.innerText.slice(0, 80).replace(/\\n/g, ' ')`));
    await shot('a3-why.png');
    console.log('back closes modal:', await js(`window.__onBack()`), await js(`document.querySelector('#whyModal').hidden`));
    // screenshots -> discs
    await nav('capture');
    console.log('capture buttons:', await js(`JSON.stringify({ pick: document.querySelector('#capOpen')?.innerText, listen: !!document.querySelector('#capToggle') })`));
    await js(`window.__fakeQueue = ['347', '342']`);
    await click('#capOpen');
    for (let i = 0; i < 30; i++) { await wait(400); if (await js(`Object.keys(S.cap.discs).length >= 2`)) break; }
    console.log('read discs:', await js(`JSON.stringify(Object.entries(S.cap.discs).map(([k, v]) => k + ' ' + v.disc.set + ' ' + v.disc.mainStat.type + ' [' + v.disc.subStats.map((s) => s.type + '+' + (s.rolls - 1)).join(', ') + '] thumb:' + !!v.thumb))`));
    await js(`(() => { const s = document.querySelector('#capAgent'); const o = [...s.options].find((o) => /Miyabi/.test(o.text)); if (o) { s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); } })()`); await wait(800);
    console.log('capture score panel:', await js(`document.querySelector('#capScore')?.innerText.replace(/\\s+/g, ' ').slice(0, 160)`));
    await shot('a4-capture.png');
    // a non-disc screen
    await js(`window.__fakeQueue = ['348']`); await click('#capOpen'); await wait(1500);
    console.log('non-disc screen ->', await js(`S.cap.log[0]`));
    // compare
    await nav('compare');
    await js(`window.__fakeQueue = ['347']`);
    await click('[data-open-cand="0"]');
    for (let i = 0; i < 25; i++) { await wait(400); if (await js(`!!S.cmp?.cands?.[0]`)) break; }
    await wait(1200);
    console.log('compare verdict:', await js(`document.querySelector('#cmpResult')?.innerText.replace(/\\s+/g, ' ').slice(0, 200)`));
    await shot('a5-compare.png');
    // settings
    await nav('settings');
    console.log('settings sections:', await js(`[...document.querySelectorAll('.set-list .gcard h4')].map((x) => x.textContent).join(' | ')`));
    await click('[data-lang="en"]'); await wait(600);
    console.log('after English:', await js(`document.querySelector('.cap-head h2').textContent + ' | ' + document.querySelector('[data-nav=capture]').textContent`));
    await shot('a6-settings.png');
    await click('[data-lang="es"]'); await wait(400);
    // persistence
    await win.reload(); await wait(3500);
    console.log('after reload: builds', await js(`S.builds.size`), 'uid', await js(`S.store.uid`), 'lang', await js(`window.__lang`));
    // shared picture from the gallery
    await js(`S.view = 'build'; render(); window.__fakeQueue = null; window.__native.shared(1); window.__native.page(JSON.stringify(${JSON.stringify(null)} || {}), 'compartida')`).catch(() => {});
    await wait(1200);
    console.log('shared picture -> view:', await js(`S.view`), '| last log:', await js(`S.cap.log[0]`));
    var pageErrors = await js(`window.__errs || 0`);
    console.log('errors in page:', pageErrors);
  } catch (e) { console.error('TEST ERROR', e); pageErrors = -1; }
  srv.close(); app.exit(pageErrors === 0 ? 0 : 1); // run-all.sh reads the exit code
});
