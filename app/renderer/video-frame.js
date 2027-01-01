// The hidden window of the "Tu año" video: puts one picture (HTML made by the app) on the page and says when
// its images and fonts are ready. It has no access to the app's data or to Node.
window.yvRender = async (p) => {
  document.documentElement.setAttribute('style', String(p.vars || ''));
  document.documentElement.lang = p.lang === 'en' ? 'en' : 'es';
  document.body.className = String(p.cls || '');
  const f = document.getElementById('f');
  f.innerHTML = String(p.html || '');
  // images that fail fall back to the app's own picture, like in the app
  await Promise.all([...f.querySelectorAll('img')].map((im) => (im.complete ? Promise.resolve() : new Promise((res) => {
    im.addEventListener('load', res, { once: true });
    im.addEventListener('error', () => { if (im.dataset.fallback && im.src !== im.dataset.fallback) { im.src = im.dataset.fallback; im.addEventListener('load', res, { once: true }); im.addEventListener('error', res, { once: true }); } else { im.remove(); res(); } }, { once: true });
  }))));
  await document.fonts.ready;
  await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  return true;
};
// Top or bottom half of the picture (the window is half as tall as the picture).
window.yvHalf = async (half) => {
  document.getElementById('f').style.transform = half ? 'translateY(-337.5px)' : '';
  await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  return true;
};
