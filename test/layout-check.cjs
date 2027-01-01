// Page check shared by the layout reviews (PC and phone): text spilling out of its own box, elements sticking out
// of their container, and neighbours that overlap. Run in the page: executeJavaScript(require('./layout-check.cjs')).
// Scrolling containers (tables) may be wider than the page. A few older pieces go past their box on purpose.
module.exports = (root = '#main') => `(() => {
    const desc = (el) => (el.id ? '#' + el.id : '') + '.' + [...el.classList].join('.') + ' "' + (el.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 50) + '"';
    const scrolls = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return p; } return null; };
    const vis = (el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
    const issues = [];
    const root = document.querySelector(${JSON.stringify(root)});
    for (const el of root.querySelectorAll('*')) {
      // Older pieces that go past their box on purpose (hero art, Inicio art clipped by its card, score stamp, disc level badge, switch knob, score bars), checked by eye.
      if (!vis(el) || el.closest('.vh, svg, .hero, .hh-arts, .record, .track, .bar, .breakdown')) continue;
      const cs = getComputedStyle(el);
      if (['visible'].includes(cs.overflowX) && /block|flex|grid|table-cell|inline-block/.test(cs.display) && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0) issues.push('spills: ' + desc(el) + ' ' + el.scrollWidth + '>' + el.clientWidth);
      const p = el.parentElement;
      if (p && !['absolute', 'fixed'].includes(cs.position) && getComputedStyle(p).display !== 'inline') {
        const r = el.getBoundingClientRect(), pr = p.getBoundingClientRect();
        const sc = scrolls(el);
        if (!sc || sc === root || !sc.contains(p) || sc === p) { if (r.right > pr.right + 2 || r.left < pr.left - 2) issues.push('sticks out: ' + desc(el)); }
      }
    }
    for (const row of root.querySelectorAll('.bl-showcase-heading, .row-btns, .bl-row, .gc-item, .why-list li, .guide-head, .cap-head, .hb-card, .bl-foot, .yr-slide, .yr-filters, .yr-pick, .yr-big, .yr-ext, .modal-actions')) {
      // On a card everything is laid over the picture: compare the texts on it (name, score, origin) with each other.
      const card = row.matches('.hb-card, .bl-foot, .yr-slide');
      const kids = [...row.children].filter((k) => vis(k) && (card ? !k.matches('.hb-art, .yr-confetti, .yr-mosaic') : !['absolute', 'fixed'].includes(getComputedStyle(k).position)));
      for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
        const a = kids[i].getBoundingClientRect(), b = kids[j].getBoundingClientRect();
        const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left), iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ix > 2 && iy > 2) issues.push('overlap: ' + desc(kids[i]) + ' / ' + desc(kids[j]));
      }
    }
    return [...new Set(issues)];
  })()`;
