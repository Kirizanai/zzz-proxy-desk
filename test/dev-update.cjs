module.exports = async ({ app, win, runDataUpdate, dataStatus }) => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (code) => win.webContents.executeJavaScript(code);
  await wait(1500);
  const before = await js(`S.agents.length`);
  const t0 = Date.now();
  const r = await runDataUpdate({ manual: true }).catch((e) => ({ thrown: e.message }));
  console.log('update result', JSON.stringify(r), Date.now() - t0, 'ms');
  await wait(1200);
  console.log('agents before/after in UI', before, await js(`S.agents.length`), 'status:', await js(`document.querySelector('#dataStatus').textContent`));
  console.log('toast', await js(`[...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | ')`));
  const r2 = await runDataUpdate({ manual: true }).catch((e) => ({ thrown: e.message }));
  console.log('second run', JSON.stringify(r2), JSON.stringify(dataStatus()));
  app.quit();
};
