// Hand-written pages shaped like Prydwen.gg's (the class names and nesting the parser reads), with no text taken
// from their site: only game names and stat priorities. Used by test/devshots-guides.cjs.
const engine = (name, sup, pct) => `<div class="single-item Ether"><div class="percentage"><p>${pct}%</p></div><div><div class="pw-accordion zzz-engine profile"><div class="pw-accordion-item"><div class="pw-accordion-header"><button class="pw-accordion-button"><div class="zzz-icon rarity-S"><img alt="${name}"></div><span class="zzz-set-name rarity-S">${name}</span><span class="cone-super">(${sup})</span></button></div></div></div></div></div>
<div class="information with-padding">Test note.</div>`;
const set4 = (name, pct, two) => `<div class="single-item Ether"><div class="percentage"><p>${pct}%</p></div><div><div class="pw-accordion zzz-weapon-accordion"><div class="pw-accordion-item"><div class="pw-accordion-header"><button class="pw-accordion-button"><div class="zzz-icon rarity-S"><img alt="${name}"></div><span class="zzz-weapon-name rarity-S">${name}<span>(4-PC)</span></span></button></div></div></div></div></div>
<div class="information"><p class="notes">Test note.</p><ul class="small-sets">${two.map(([names, rec]) => `<li>2P ${rec ? '(Recommended)' : ''}${names.map((n) => `<div class="zzz-set-min"><div class="zzz-icon rarity-S"><img alt="${n}"></div><p>${n}</p></div>`).join('')}</li>`).join('')}</ul></div>`;

const agentPage = ({ engines, sets, mains, subs, endgame }) => `<!doctype html><html><head><title>Test</title><script>window.__ran = 1</script></head><body>
<div class="single-tab Ether"><div class="top-icon"></div><h2>Build</h2></div>
<div class="tab-inside"><div class="build-tips">
  <div class="content-header Ether">Collaboration Disclaimer</div><div class="info-box riv with-margin"><p>Test.</p></div>
  <div class="content-header Ether">Best W-Engines</div><div class="info-box with-margin"><p><strong>The W-Engines are listed in order of priority</strong></p></div>
  ${engines.map((e) => engine(...e)).join('\n')}
  <div class="content-header Ether">Best Disk Drives Sets</div>
  <div class="build-tips">${sets.map((s) => set4(...s)).join('\n')}</div>
  <div class="content-header Ether">Best Disk Drives Stats</div>
  <div class="build-tips"><div class="main-stats">${Object.entries(mains).map(([n, v]) => `<div class="box"><div class="stats-inside"><strong class="Ether">Disk ${n}</strong></div><div class="list-stats">${v}</div></div>`).join('')}</div>
    <div class="flex flex-wrap"><div class="flex-1"><div class="box sub-stats"><p><span>Substats:</span> ${subs}</p></div></div></div></div>
  <div class="content-header Ether">Best Endgame Stats (Level 60)</div>
  <div class="endgame-stats"><div class="box raw"><div><ul>${endgame.map(([s, v, note]) => `<li><p>${s}: ${note || ''}<b>${v}</b></p></li>`).join('')}</ul></div></div></div>
</div></div></body></html>`;

const sunbringer = agentPage({
  engines: [['Dragonfire Mirage', 'S1', '100.00'], ['Crimson Thirst', 'S1', '91.20'], ['&lt;img src=x onerror=window.__pwned=1&gt;Steel Cushion', 'S5', '80.00']],
  sets: [['Monument of the Star', '100.00', [[['Woodpecker Electro'], true], [['Hormone Punk', 'Astral Voice'], false]]], ['Woodpecker Electro', '92.10', [[['Monument of the Star'], true]]]],
  mains: { 4: 'CRIT Rate% &gt;= CRIT DMG%', 5: 'Ether DMG% = DEF%', 6: 'DEF%' },
  subs: 'CRIT RATE (Until 80%) &gt;= CRIT DMG &gt; DEF% &gt; Flat DEF',
  endgame: [['CRIT RATE', '75-95%'], ['DEF', '2800+', '(With buffs)']],
});

const index = `<!doctype html><html><body><div class="employees-container">
${[['anby-demara', 'Anby'], ['anby-demara-soldier-0', 'Anby: Soldier 0'], ['billy-kid', 'Billy'], ['billy-starlight', 'Billy - Starlight'], ['sunbringer', 'Sunbringer'], ['jane-doe', 'Jane Doe'], ['ellen', 'Ellen']]
  .map(([slug, name]) => `<a href="/zenless/characters/${slug}"><img alt="${name}"><span>${name}</span></a>`).join('\n')}
</div></body></html>`;

const noBuild = '<!doctype html><html><body><h1>Ellen</h1><p>No build yet.</p></body></html>';

module.exports = { index, sunbringer, noBuild, agentPage };
