// PC 1.16: new version notice. GitHub's release list is simulated (setUpdateFetch); links are caught instead of
// opening the browser. Checks Inicio's card (notes, link, skip), the Windows notification sent only once per version,
// the Inicio menu dot, the Settings card (check now, show again, turn off) and a failed check.
// Needs a store.json with builds (ZZZ_USERDATA).
// run: ZZZ_USERDATA=/tmp/ud13 ZZZ_DEVSCRIPT=$PWD/test/devshots-v13.cjs ZZZ_SHOTDIR=/tmp/shots13 electron app
const fs = require('fs'), path = require('path');
module.exports = async ({ app, win, ipcMain, store, checkUpdates, setUpdateFetch }) => {
  const out = process.env.ZZZ_SHOTDIR;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (c) => win.webContents.executeJavaScript(c);
  const shot = async (n) => { await wait(250); fs.writeFileSync(path.join(out, n), (await win.webContents.capturePage()).toPNG()); };
  let fails = 0;
  const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
  const opened = [];
  ipcMain.removeHandler('open:external');
  ipcMain.handle('open:external', (_e, u) => { opened.push(u); });

  const cur = app.getVersion().split('.').map(Number);
  const next = `${cur[0]}.${cur[1] + 1}.0`;
  const release = (tag, body = '') => ({ tag_name: tag, draft: false, prerelease: false, published_at: new Date(Date.now() - 3 * 3600e3).toISOString(), body, html_url: 'https://evil.example/' });
  const list = [
    release(`pc-v${next}`, '### Novedades\n- Aviso cuando hay una **versión nueva**\n- <b>Builds</b> más rápidas\n\nRelease\n\n### SHA-256\n```\nabc  f.zip\n```'),
    release('android-v9.9.9', '### Novedades\n- solo celular'),
    release(`pc-v${app.getVersion()}`),
  ];
  let calls = 0, mode = 'ok';
  setUpdateFetch(async (url, opts) => {
    calls++;
    if (mode === 'down') throw new Error('offline');
    check(`request ${calls}: fixed GitHub address with a User-Agent`, url === 'https://api.github.com/repos/Kirizanai/zzz-proxy-desk/releases?per_page=10' && /^ZZZ-Proxy-Desk\//.test(opts.headers['User-Agent']));
    return { ok: true, status: 200, text: async () => JSON.stringify(mode === 'same' ? [release(`pc-v${app.getVersion()}`)] : list) };
  });
  try {
    win.setContentSize(1600, 1000);
    // the app checks by itself ~20 s after it opens
    for (let i = 0; i < 60 && !store.updates.checkedAt; i++) await wait(500);
    check('checks by itself after opening', calls === 1 && store.updates.latest?.version === next, `calls=${calls}`);
    store.settings.updates = { check: true, skip: '' };
    store.updates = {}; calls = 0;
    await js(`S.update = null; onUpdate(); S.view = 'home'; render()`); await wait(800);
    check('no notice before a check', await js(`!document.querySelector('#updCard')`));

    let st = await checkUpdates();
    check('finds the newer PC version (not the phone one)', st.newer && st.latest.version === next && st.latest.tag === `pc-v${next}`, JSON.stringify(st.latest));
    check('link is built from the tag, not taken from GitHub', st.latest.url === `https://github.com/Kirizanai/zzz-proxy-desk/releases/tag/pc-v${next}`);
    check('Windows notification marked as sent for that version', store.updates.notified === next);
    await wait(500);
    check('Inicio shows the card right away', await js(`!!document.querySelector('#homeUpd #updCard')`));
    check('card: title, current version and when', await js(`(() => { const c = document.querySelector('#updCard'); return c.querySelector('h4').textContent.includes('${next}') && /Tienes la ${app.getVersion().replace(/\./g, '\\.')}/.test(c.textContent) && /publicada hace 3 h/.test(c.textContent); })()`));
    check('card: Novedades as plain text', JSON.stringify(await js(`[...document.querySelectorAll('#updCard .upd-notes li')].map((l) => l.textContent)`)) === JSON.stringify(['Aviso cuando hay una versión nueva', 'Builds más rápidas']));
    check('card: no HTML from the notes', await js(`!document.querySelector('#updCard .upd-notes b ~ ul b')`));
    check('menu: dot on Inicio', await js(`document.querySelector('.tools [data-nav="home"]').classList.contains('has-upd')`));
    await shot('u1-home-card.png');

    await js(`document.querySelector('#updCard [data-upd-open]').click()`); await wait(300);
    check('"Ver en GitHub" opens the release page', opened.at(-1) === `https://github.com/Kirizanai/zzz-proxy-desk/releases/tag/pc-v${next}`, opened.at(-1));

    const n0 = store.updates.notified;
    await checkUpdates();
    check('second check: no second notification (same version)', store.updates.notified === n0 && calls === 2, `calls=${calls}`);

    await js(`document.querySelector('#updCard [data-upd-skip]').click()`); await wait(500);
    check('skip: card goes away, toast says so', await js(`!document.querySelector('#updCard') && /No volveré a avisar de la ${next.replace(/\./g, '\\.')}/.test(document.querySelector('.toast')?.textContent || '')`));
    check('skip: remembered', store.settings.updates.skip === next);
    check('skip: menu dot gone', await js(`!document.querySelector('.tools [data-nav="home"]').classList.contains('has-upd')`));

    await js(`S.view = 'settings'; render()`); await wait(600);
    check('settings: card in General', await js(`!!document.querySelector('.g-general #updSec')`));
    check('settings: says it was skipped', /elegiste omitirla/.test(await js(`document.querySelector('#updLine').textContent`)));
    await shot('u2-settings-skipped.png');
    await js(`document.querySelector('#updUnskip').click()`); await wait(500);
    check('settings: show again', store.settings.updates.skip === '' && /ya salió la/.test(await js(`document.querySelector('#updLine').textContent`)));
    await js(`document.querySelector('.tools [data-nav="home"]').click()`); await wait(600);
    check('Inicio shows the card again', await js(`!!document.querySelector('#updCard')`));

    await js(`S.view = 'settings'; render()`); await wait(500);
    await js(`document.querySelector('#updToggle').click()`); await wait(400);
    check('turn off: saved', store.settings.updates.check === false);
    const before = calls;
    await checkUpdates();
    check('turned off: automatic check does not ask GitHub', calls === before);
    await js(`S.view = 'home'; render()`); await wait(400);
    check('turned off: no card on Inicio', await js(`!document.querySelector('#updCard')`));
    await js(`S.view = 'settings'; render()`); await wait(400);
    await js(`document.querySelector('#updToggle').click()`); await wait(1200);
    check('turn on again: checks right away', store.settings.updates.check === true && calls === before + 1);

    mode = 'down';
    await js(`document.querySelector('#updNow').click()`); await wait(800);
    check('failed check: says so, keeps the last answer', /No se pudo revisar/.test(await js(`document.querySelector('#updLine').textContent`)) || /ya salió la/.test(await js(`document.querySelector('#updLine').textContent`)));
    check('failed check: error recorded', store.updates.error === 'network');
    check('failed check: a toast says so', /No se pudo revisar/.test(await js(`[...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' | ')`)));

    mode = 'same';
    await js(`document.querySelector('#updNow').click()`); await wait(800);
    check('up to date: "Tienes la última versión"', /Tienes la última versión/.test(await js(`document.querySelector('#updLine').textContent`)), await js(`document.querySelector('#updLine').textContent`));
    check('up to date: a toast says so', /Ya tienes la última versión/.test(await js(`[...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' | ')`)), await js(`[...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' | ')`));
    await shot('u3-settings-latest.png');
    await js(`S.view = 'home'; render()`); await wait(400);
    check('up to date: no card', await js(`!document.querySelector('#updCard')`));

    // English
    mode = 'ok';
    await checkUpdates({ manual: true });
    await js(`window.__lang = 'en'; S.view = 'home'; render()`); await wait(500);
    check('English card', await js(`/A new version is out: ${next.replace(/\./g, '\\.')}/.test(document.querySelector('#updCard h4').textContent) && document.querySelector('#updCard [data-upd-open]').textContent === 'View on GitHub'`));
    await js(`window.__lang = 'es'; render()`);
    win.setContentSize(800, 900); await wait(500);
    await shot('u4-home-narrow.png');
  } catch (e) { fails++; console.log('ERR', e.stack || e); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  app.exit(fails ? 1 : 0);
};
