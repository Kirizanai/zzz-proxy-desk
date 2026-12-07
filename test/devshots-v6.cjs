// New views with HoYoLAB mocked: check-in (auto-claim and verification), challenges, plan for new agents,
// disc explanation, official numbers check, weekly reminder.
const fs = require('fs'), path = require('path');
const hoyo = require('../app/src/hoyolab.js');
const F = require('./fixtures-challenges.cjs');
const fx = require('./fixtures-hoyolab.cjs');
const rawNotes = require('./fixtures-notes.cjs');
module.exports = async ({ app, win, store, runCheckin, checkAlerts, fetchNotes }) => {
  const out = process.env.ZZZ_SHOTDIR;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const shot = async (name) => { const img = await win.webContents.capturePage(); fs.writeFileSync(path.join(out, name), img.toPNG()); };
  const js = (code) => win.webContents.executeJavaScript(code);
  win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 1 && !/inline event handler|Electron Security/.test(msg)) console.log('[renderer]', msg.slice(0, 200)); });
  let signed = false, claims = 0, captcha = false;
  hoyo.status = async () => ({ connected: true, uid: '1000000001', region: 'prod_gf_us', nickname: 'Proxy', level: 60 });
  hoyo.notes = async () => JSON.parse(JSON.stringify(rawNotes));
  hoyo.checkinInfo = async () => ({ info: { ...F.checkinInfo.info, is_sign: signed, total_sign_day: signed ? 5 : 4 }, home: F.checkinInfo.home });
  hoyo.checkinClaim = async () => { claims++; if (captcha) return { ok: false, captcha: true }; signed = true; return { ok: true }; };
  hoyo.shiyu = async () => JSON.parse(JSON.stringify(F.shiyuV2));
  hoyo.assault = async () => JSON.parse(JSON.stringify(F.assault));
  hoyo.guideDetail = async (_st, id) => ({ ...JSON.parse(JSON.stringify(fx.data.list[0])), avatar: { ...fx.data.list[0].avatar, id: Number(id) } });
  hoyo.calc = async () => ({ avatar_consume: [{ id: 10, name: 'Registro de investigador', icon: '', num: 120, rarity: 3 }], skill_consume: [{ id: 11, name: 'Chip de habilidad', icon: '', num: 60, rarity: 4 }], user_owns_materials: { 10: 40, 11: 70 } });
  hoyo.fetchAll = async () => ({ owned: 1, details: fx.data.list });
  hoyo.icons = async () => ({}); hoyo.flush = async () => {};
  try {
    await wait(1500);
    await fetchNotes({ reason: 'test' });
    // auto-claim
    await runCheckin({ auto: true });
    console.log('checkin after auto:', JSON.stringify({ signed: store.checkin.signed, days: store.checkin.totalDays, reward: store.checkin.reward, claims }));
    await runCheckin({ auto: true });
    console.log('second auto run claims (should stay 1):', claims);
    await js(`document.querySelector('[data-nav="dailies"]').click()`); await wait(500); await shot('d1-dailies-claimed.png');
    // verification requested
    signed = false; captcha = true; store.checkin = {};
    await runCheckin({ auto: true }); await wait(300);
    console.log('captcha state:', store.checkin.captcha, 'claims', claims);
    await runCheckin({ auto: true });
    console.log('no retry after captcha, claims', claims);
    await js(`document.querySelector('[data-nav="dailies"]').click()`); await wait(400); await shot('d2-dailies-captcha.png');
    // weekly reminder
    store.notes.weekly.ridu.resetAt = Date.now() + 5 * 3600e3; store.notes.weekly.bounty.resetAt = Date.now() + 5 * 3600e3; store.notes.fetchedAt = Date.now();
    store.settings.weekly = { enabled: true, time: '00:00' }; store.notesState.weeklyKey = null;
    hoyo.notes = async () => { const n = JSON.parse(JSON.stringify(rawNotes)); n.weekly_task.refresh_time = 5 * 3600; n.bounty_commission.refresh_time = 5 * 3600; return n; };
    await checkAlerts();
    console.log('weekly reminder key set:', !!store.notesState.weeklyKey);
    // official numbers: sync the HoYoLAB fixture
    await js(`document.querySelector('#hoyoSync').click()`); await wait(2000);
    await js(`[...document.querySelectorAll('.agent-row')].find(r => r.dataset.agent === '1601').click()`); await wait(600);
    await js(`document.querySelector('#statView').scrollIntoView({block:'center'})`); await wait(300);
    console.log('official table:', await js(`[...document.querySelectorAll('#statView tr')].map(r => r.innerText.replace(/\\s+/g,' ')).join(' | ') + ' || ' + (document.querySelector('#statView .ok-line, #statView .warn-line')?.innerText || 'no check line')`));
    await shot('d3-official.png');
    // disc explanation
    await js(`[...document.querySelectorAll('.agent-row')].find(r => r.dataset.agent === '1091').click()`); await wait(500);
    await js(`document.querySelector('[data-why="Drive4"]').click()`); await wait(400);
    console.log('why:', await js(`document.querySelector('#whyModal .why-inner').innerText.replace(/\\s+/g,' ').slice(0, 400)`));
    await shot('d4-why.png');
    await js(`document.querySelector('#whyClose').click()`); await wait(200);
    // challenges
    await js(`document.querySelector('[data-nav="challenges"]').click()`); await wait(1200); await shot('d5-challenges.png');
    console.log('weak marks:', await js(`document.querySelectorAll('.ch-agent.weak').length`), 'teams', await js(`document.querySelectorAll('.ch-card').length`));
    // plan for new agents
    await js(`document.querySelector('[data-nav="newagents"]').click()`); await wait(1500);
    await js(`document.querySelector('#planCalc')?.click()`); await wait(800);
    await shot('d6-plan.png');
    console.log('plan:', await js(`(document.querySelector('#planBody')?.innerText || '').replace(/\\s+/g,' ').slice(0, 300)`));
    await js(`document.querySelector('[data-nav="settings"]').click()`); await wait(400);
    await js(`document.querySelector('#main').scrollTo(0, 99999)`); await wait(200); await shot('d7-settings.png');
    // English
    await js(`document.querySelector('[data-lang="en"]').click()`); await wait(1500);
    await js(`document.querySelector('[data-nav="challenges"]').click()`); await wait(1000); await shot('d8-en-challenges.png');
    await js(`document.querySelector('[data-nav="dailies"]').click()`); await wait(400); await shot('d9-en-dailies.png');
  } catch (e) { console.error('devshots error', e); }
  app.exit(0);
};
