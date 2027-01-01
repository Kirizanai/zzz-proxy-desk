// "Tu año" as a vertical video for reels (1.23.0): 1080×1920, 30 fps, MP4 (H.264 + AAC, or Opus where the
// system has no AAC encoder). Everything happens in the page, the same on the PC and the phone:
//  - each picture is drawn from its own HTML (SVG foreignObject, with the app's CSS and fonts inlined), at
//    several moments of its entrance animation, so the video shows what the app shows;
//  - the motion around it (header, story bars, transitions, confetti, the 3-2-1 questions) is drawn on a canvas;
//  - the sound is the app's own (made here, note by note, with the Web Audio API), or an audio file the person
//    picked, which stays on their device;
//  - WebCodecs encodes, mp4-muxer (vendor/mp4-muxer.js, MIT) packs the MP4. Nothing is uploaded anywhere.
/* global Mp4Muxer */
const YV = { W: 1080, H: 1920, FPS: 30, SW: 540, SH: 675, SCALE: 2, TOP: 300 };
const YV_COLORS = {
  cover: ['#ff3d8b', '#7a1fd1'], extremes: ['#1f8bff', '#0b2a6e'], fifty: ['#ff8a1e', '#a3240f'], streak: ['#ff5a2b', '#8f1538'],
  months: ['#17c48a', '#064d3a'], versus: ['#2b6bff', '#121a5c'], coll: ['#8b4dff', '#2a0a5c'],
};
const yvClamp = (x) => Math.max(0, Math.min(1, x));
const yvEase = (x) => 1 - (1 - yvClamp(x)) ** 3;
const yvBack = (x) => { const c = 1.7, k = yvClamp(x) - 1; return 1 + (c + 1) * k ** 3 + c * k ** 2; };

function yvSupport() {
  return typeof VideoEncoder === 'function' && typeof VideoFrame === 'function' && typeof OfflineAudioContext === 'function' && typeof Mp4Muxer === 'object';
}

// ---------------------------------------------------------------- pictures
// Each picture is a photo of the real page: on the PC a hidden window draws it at 1080 px wide (video:snap), on
// the phone Android draws it on screen at the phone's own resolution (captureFrame). Either way it comes back as
// a JPEG data URL, which the canvas can use.
// The picture's entrance, at time t (ms), written as inline styles (the same motion as the app's CSS).
function yvPose(el, t) {
  const set = (n, tr, op) => { if (tr != null) n.style.transform = tr; if (op != null) n.style.opacity = String(op); };
  const k = (n) => Number(n.style.getPropertyValue('--k')) || 0;
  el.querySelectorAll('[data-count]').forEach((n) => {
    const end = Number(n.dataset.count); if (!Number.isFinite(end) || end <= 0) return;
    const dec = (String(n.dataset.count).split('.')[1] || '').length, v = end * yvEase((t - 250) / 900);
    n.textContent = t >= 1150 ? (n.dataset.countFmt === 'nf' ? nf(end) : n.dataset.count) : n.dataset.countFmt === 'nf' ? nf(Math.round(v)) : v.toFixed(dec);
  });
  el.querySelectorAll('.yr-bar i').forEach((n) => { n.style.transformOrigin = '50% 100%'; set(n, `scaleY(${yvEase((t - 200 - k(n.closest('.yr-bar')) * 55) / 600)})`); });
  el.querySelectorAll('.yr-faces li').forEach((n) => { const p = yvClamp((t - 150 - k(n) * 30) / 450); set(n, `translateY(${(1 - yvBack(p)) * -26}px) scale(${0.8 + 0.2 * yvBack(p)})`, p); });
  el.querySelectorAll('.yr-strip li').forEach((n) => { const p = yvClamp((t - 300 - k(n) * 40) / 300); set(n, `scale(${0.3 + 0.7 * yvEase(p)})`, p); });
  el.querySelectorAll('.yr-title b, .yr-rate, .yr-hero b, .yr-stk > b').forEach((n) => { const p = yvClamp((t - 100) / 500); set(n, `scale(${0.6 + 0.4 * yvBack(p)})`, p); });
  el.querySelectorAll('.yr-ext, .yr-vs-row, .yr-stk').forEach((n, i) => { const p = yvClamp((t - i * 150) / 450); set(n, `translateY(${(1 - yvEase(p)) * 18}px)`, p); });
}
async function yvSnap(html, t) {
  const tpl = document.createElement('template'); tpl.innerHTML = html.trim();
  const el = tpl.content.firstElementChild; el.classList.add('still');
  yvPose(el, t);
  const url = await window.zzz.yrSnap({ html: el.outerHTML, vars: document.documentElement.getAttribute('style') || '', cls: document.body.className, lang: window.__lang || 'es' });
  // One picture, or two halves (PC) put back together here.
  const parts = (Array.isArray(url) ? url : [url]).slice(0, 2);
  if (!parts.length || parts.some((u) => typeof u !== 'string' || !u.startsWith('data:image/'))) throw new Error(t('yv.noSupport'));
  const ims = await Promise.all(parts.map(async (u) => { const im = new Image(); im.src = u; await im.decode(); return im; }));
  if (ims.length === 1) return ims[0];
  const c = document.createElement('canvas'); c.width = YV.SW * YV.SCALE; c.height = YV.SH * YV.SCALE;
  const g = c.getContext('2d'); g.drawImage(ims[0], 0, 0, c.width, c.height / 2); g.drawImage(ims[1], 0, c.height / 2, c.width, c.height / 2);
  return c;
}

// ---------------------------------------------------------------- the timeline
const YV_T = { intro: 1.8, q: 4.6, slide: 4.2, outro: 2.6, anim: 1.9 };
const YV_SAMPLE = 1.6; // photo k of N is taken at anim × (k/(N-1))^1.6: more photos early in the entrance
function yvTimeline(slides) {
  const segs = []; let t = 0;
  segs.push({ kind: 'intro', key: 'cover', t0: t, t1: (t += YV_T.intro) });
  slides.forEach((s, i) => {
    if (s.guess) segs.push({ kind: 'q', i, key: s.key, t0: t, t1: (t += YV_T.q) });
    segs.push({ kind: 'slide', i, key: s.key, t0: t, t1: (t += YV_T.slide) });
  });
  segs.push({ kind: 'outro', key: 'coll', t0: t, t1: (t += YV_T.outro) });
  segs.forEach((g, k) => { g.prevKey = k ? segs[k - 1].key : g.key; g.nextKind = segs[k + 1]?.kind || null; });
  return { segs, dur: t };
}

// ---------------------------------------------------------------- drawing
function yvRound(ctx, x, y, w, hh, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, hh, r) : ctx.rect(x, y, w, hh); }
function yvWrap(ctx, text, maxW) {
  const words = String(text).split(/\s+/); const lines = []; let cur = '';
  for (const w of words) { const test = cur ? `${cur} ${w}` : w; if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test; }
  if (cur) lines.push(cur);
  return lines;
}
// The background of a part, fading in from the one before during its first 0.45 s.
function yvBgSeg(ctx, seg, tt, year) {
  if (seg.prevKey !== seg.key && tt < 0.45) { yvBg(ctx, seg.prevKey, year); ctx.save(); ctx.globalAlpha = yvEase(tt / 0.45); yvBg(ctx, seg.key, year); ctx.restore(); } else yvBg(ctx, seg.key, year);
}
function yvBg(ctx, key, year) {
  const [a, b] = YV_COLORS[key] || YV_COLORS.cover;
  const g = ctx.createLinearGradient(0, 0, YV.W * 0.4, YV.H);
  g.addColorStop(0, a); g.addColorStop(0.55, b); g.addColorStop(1, '#0a0a0a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, YV.W, YV.H);
  ctx.save(); ctx.globalAlpha = 0.07; ctx.strokeStyle = '#fff'; ctx.lineWidth = 18;
  for (let x = -YV.H; x < YV.W; x += 64) { ctx.beginPath(); ctx.moveTo(x, YV.H); ctx.lineTo(x + YV.H, 0); ctx.stroke(); }
  ctx.restore();
  void year;
}
function yvHeader(ctx, year, n, idx, p) {
  // story bars
  const gap = 10, x0 = 48, w = (YV.W - x0 * 2 - gap * (n - 1)) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * (w + gap);
    yvRound(ctx, x, 58, w, 10, 5); ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fill();
    const f = i < idx ? 1 : i === idx ? p : 0;
    if (f > 0) { yvRound(ctx, x, 58, w * f, 10, 5); ctx.fillStyle = '#fff'; ctx.fill(); }
  }
  ctx.fillStyle = YV.neon; ctx.font = "italic 900 40px Cond, 'Arial Narrow', sans-serif";
  ctx.save(); ctx.translate(48, 118); ctx.transform(1, 0, -0.18, 1, 0, 0);
  const tag = 'ZZZ · PROXY DESK'; const tw = ctx.measureText(tag).width;
  ctx.fillRect(0, 0, tw + 36, 58); ctx.fillStyle = '#121212'; ctx.fillText(tag, 18, 45); ctx.restore();
  ctx.fillStyle = '#fff'; ctx.font = "italic 900 96px Cond, 'Arial Narrow', sans-serif";
  ctx.fillText(t('yv.head', year).toUpperCase(), 48, 268);
}
function yvFooter(ctx) {
  ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.font = "600 34px Barlow, 'Segoe UI', sans-serif";
  ctx.textAlign = 'center'; ctx.fillText(t('yv.foot'), YV.W / 2, YV.H - 92); ctx.textAlign = 'left';
}
function yvConfetti(ctx, seed, p) {
  if (p <= 0 || p >= 1) return;
  let x = seed * 7919 + 17; const rnd = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
  const colors = [YV.neon, '#ff4f8b', '#3aa8ff', '#ffcf5c', '#47e0a1', '#ffffff'];
  for (let i = 0; i < 70; i++) {
    const ang = -Math.PI / 2 + (rnd() - 0.5) * 2.4, sp = 900 + rnd() * 1300, tt = p * 1.6;
    const px = YV.W / 2 + Math.cos(ang) * sp * tt, py = YV.TOP + 500 + Math.sin(ang) * sp * tt + 1400 * tt * tt;
    ctx.save(); ctx.globalAlpha = 1 - p; ctx.translate(px, py); ctx.rotate(rnd() * 6 + tt * 8);
    ctx.fillStyle = colors[i % colors.length];
    if (i % 3) ctx.fillRect(-9, -5, 18, 10); else { ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}
function yvIntro(ctx, year, tt) {
  yvBg(ctx, 'cover', year);
  // a charge that builds up, a flash, then the year lands
  const charge = yvClamp(tt / 1.2);
  ctx.save(); ctx.globalAlpha = 0.5 * charge; ctx.strokeStyle = YV.neon; ctx.lineWidth = 6;
  for (let i = 0; i < 3; i++) { const r = 120 + ((tt * 700 + i * 160) % 480); ctx.beginPath(); ctx.arc(YV.W / 2, YV.H / 2, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
  if (tt > 1.2) {
    const f = yvClamp((tt - 1.2) / 0.35); ctx.fillStyle = `rgba(255,255,255,${(1 - f) * 0.9})`; ctx.fillRect(0, 0, YV.W, YV.H);
    const s = yvBack((tt - 1.2) / 0.5);
    ctx.save(); ctx.translate(YV.W / 2, YV.H / 2); ctx.scale(s, s); ctx.textAlign = 'center';
    ctx.fillStyle = '#fff'; ctx.font = "italic 900 92px Cond, 'Arial Narrow', sans-serif"; ctx.fillText(t('yr.your').toUpperCase(), 0, -190);
    ctx.fillStyle = YV.neon; ctx.font = "italic 900 330px Cond, 'Arial Narrow', sans-serif"; ctx.fillText(String(year), 0, 100);
    ctx.fillStyle = '#fff'; ctx.font = "italic 900 80px Cond, 'Arial Narrow', sans-serif"; ctx.fillText(t('yr.inSignals').toUpperCase(), 0, 210);
    ctx.restore(); ctx.textAlign = 'left';
  }
  yvConfetti(ctx, year, (tt - 1.2) / 1.6);
}
function yvQuestion(ctx, seg, s, year, n, tt) {
  yvBgSeg(ctx, seg, tt, year);
  yvHeader(ctx, year, n, seg.i, 0);
  const out = yvEase((tt - (YV_T.q - 0.3)) / 0.3);
  const a = yvEase(tt / 0.4) * (1 - out);
  ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - yvEase(tt / 0.4)) * 40 - out * 60);
  yvRound(ctx, 60, YV.TOP + 40, YV.W - 120, 1300, 36); ctx.fillStyle = 'rgba(10,10,10,.72)'; ctx.fill();
  ctx.fillStyle = YV.neon; ctx.font = "italic 800 46px Cond, 'Arial Narrow', sans-serif"; ctx.textAlign = 'center';
  ctx.fillText(t('yr.g.kick').toUpperCase(), YV.W / 2, YV.TOP + 150);
  ctx.fillStyle = '#fff'; ctx.font = "italic 900 84px Cond, 'Arial Narrow', sans-serif";
  const lines = yvWrap(ctx, s.guess.q.toUpperCase(), YV.W - 220);
  lines.forEach((l, i) => ctx.fillText(l, YV.W / 2, YV.TOP + 260 + i * 86));
  const top = YV.TOP + 300 + lines.length * 86, reveal = tt >= 3.6;
  const opts = s.guess.opts, cols = opts.length > 2 ? 2 : opts.length, bw = 400, bh = 124, gx = 30;
  opts.forEach(([v, label], i) => {
    const c = i % cols, r = Math.floor(i / cols);
    const x = YV.W / 2 - (cols * bw + (cols - 1) * gx) / 2 + c * (bw + gx), y = top + r * (bh + 26);
    const right = s.guess.right.includes(v);
    const glow = reveal && right ? yvBack((tt - 3.6) / 0.35) : 0;
    ctx.save(); ctx.globalAlpha = reveal && !right && !s.guess.half ? 0.35 : 1;
    yvRound(ctx, x - glow * 8, y - glow * 8, bw + glow * 16, bh + glow * 16, 22);
    ctx.fillStyle = reveal && right ? YV.neon : 'rgba(255,255,255,.1)'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = reveal && right ? YV.neon : 'rgba(255,255,255,.4)'; ctx.stroke();
    ctx.fillStyle = reveal && right ? '#121212' : '#fff'; ctx.font = "800 50px Cond, 'Arial Narrow', sans-serif";
    const txt = label.charAt(0).toUpperCase() + label.slice(1);
    ctx.fillText(reveal && right ? `✓ ${txt}` : txt, x + bw / 2, y + bh / 2 + 18);
    ctx.restore();
  });
  const rows = Math.ceil(opts.length / cols);
  const cy = top + rows * (bh + 26) + 250;
  if (!reveal) {
    const k = Math.floor((tt - 0.6) / 1); const num = 3 - k;
    if (tt >= 0.6 && num >= 1) {
      const ph = (tt - 0.6) % 1, s2 = 1.35 - 0.35 * yvEase(ph / 0.3);
      ctx.save(); ctx.translate(YV.W / 2, cy); ctx.scale(s2, s2); ctx.globalAlpha = 1 - yvClamp((ph - 0.7) / 0.3) * 0.6;
      ctx.fillStyle = YV.neon; ctx.font = "italic 900 300px Cond, 'Arial Narrow', sans-serif"; ctx.fillText(String(num), 0, 100); ctx.restore();
    }
  } else {
    const s3 = yvBack((tt - 3.6) / 0.4);
    ctx.save(); ctx.translate(YV.W / 2, cy); ctx.scale(s3, s3);
    ctx.fillStyle = '#fff'; ctx.font = "italic 900 110px Cond, 'Arial Narrow', sans-serif";
    ctx.fillText((s.guess.half ? t('yr.g.half') : t('yv.answer')).toUpperCase(), 0, 30); ctx.restore();
  }
  ctx.restore(); ctx.textAlign = 'left';
  yvFooter(ctx);
}
function yvSlide(ctx, seg, s, year, n, tt, frames) {
  yvBgSeg(ctx, seg, tt, year);
  yvHeader(ctx, year, n, seg.i, yvClamp(tt / YV_T.slide));
  const ms = tt * 1000, inP = yvEase(tt / 0.45);
  // the exit: the picture slides away to the left while the next part comes in
  const outP = yvEase((tt - (YV_T.slide - 0.35)) / 0.35);
  // between two photos of the entrance, a blend of both: smooth at 30 fps
  // photos are denser at the start of the entrance, where most of the motion is (see YV_SAMPLE)
  const pos = Math.pow(Math.min(ms, YV_T.anim * 1000) / (YV_T.anim * 1000), 1 / YV_SAMPLE) * (frames.length - 1);
  const i0 = Math.floor(pos), i1 = Math.min(frames.length - 1, i0 + 1), raw = pos - i0;
  const mix = raw * raw * (3 - 2 * raw); // a short blend in the middle, so text never looks doubled for long
  ctx.save();
  const alpha = (0.2 + 0.8 * inP) * (1 - 0.8 * outP);
  ctx.translate((1 - inP) * 240 - outP * 320, 0); ctx.globalAlpha = alpha;
  const cx = YV.W / 2, cy = YV.TOP + YV.SH;
  ctx.translate(cx, cy); ctx.rotate((1 - inP) * 0.045 - outP * 0.035); const sc = 0.94 + 0.06 * inP - 0.04 * outP; ctx.scale(sc, sc); ctx.translate(-cx, -cy);
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 20;
  ctx.drawImage(frames[i0], 0, YV.TOP, YV.SW * YV.SCALE, YV.SH * YV.SCALE);
  if (mix > 0.01 && i1 !== i0) { ctx.shadowColor = 'transparent'; ctx.globalAlpha = alpha * mix; ctx.drawImage(frames[i1], 0, YV.TOP, YV.SW * YV.SCALE, YV.SH * YV.SCALE); }
  ctx.restore();
  yvConfetti(ctx, year * 31 + seg.i, (tt - 0.25) / 1.5);
  yvFooter(ctx);
}
function yvOutro(ctx, year, tt, seg) {
  if (seg) yvBgSeg(ctx, seg, tt, year); else yvBg(ctx, 'coll', year);
  const s = yvBack(tt / 0.6); ctx.save(); ctx.translate(YV.W / 2, YV.H / 2 - 60); ctx.scale(s, s); ctx.textAlign = 'center';
  ctx.fillStyle = '#fff'; ctx.font = "italic 900 120px Cond, 'Arial Narrow', sans-serif"; ctx.fillText(t('yv.thanks').toUpperCase(), 0, -40);
  ctx.fillStyle = YV.neon; ctx.font = "italic 900 150px Cond, 'Arial Narrow', sans-serif"; ctx.fillText(String(year + 1), 0, 120);
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = "600 40px Barlow, 'Segoe UI', sans-serif"; ctx.fillText(t('yv.foot'), 0, 240);
  ctx.restore(); ctx.textAlign = 'left';
  yvConfetti(ctx, year * 7, tt / 1.8);
}

// ---------------------------------------------------------------- sound (the app's own, made note by note)
function yvCues(tl) {
  const c = [{ type: 'intro', t: 0 }];
  for (const s of tl.segs) {
    if (s.kind === 'q') { c.push({ type: 'whoosh', t: s.t0 }); [0.6, 1.6, 2.6].forEach((x) => c.push({ type: 'tick', t: s.t0 + x })); c.push({ type: 'answer', t: s.t0 + 3.6 }); }
    if (s.kind === 'slide') { c.push({ type: 'whoosh', t: s.t0 }); c.push({ type: 'count', t: s.t0 + 0.25 }); c.push({ type: 'sparkle', t: s.t0 + 0.3 }); }
    if (s.kind === 'outro') c.push({ type: 'outro', t: s.t0 });
  }
  return c;
}
async function yvSound(tl, userBuf) {
  const SR = 48000, len = Math.ceil((tl.dur + 0.2) * SR);
  const ac = new OfflineAudioContext(2, len, SR);
  // Loud enough for a reel, without clipping: a compressor, then a limiter-like second stage.
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -20; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
  const post = ac.createGain(); post.gain.value = 1.05;
  const master = ac.createGain(); master.gain.value = 1;
  master.connect(comp).connect(post).connect(lim).connect(ac.destination);
  if (userBuf) {
    // The person's own audio: repeated to fill the video, fading out at the end.
    const src = ac.createBufferSource(); src.buffer = userBuf; src.loop = userBuf.duration < tl.dur;
    const g = ac.createGain(); g.gain.setValueAtTime(1, 0); g.gain.setValueAtTime(1, Math.max(0, tl.dur - 1.6)); g.gain.linearRampToValueAtTime(0, tl.dur);
    src.connect(g).connect(ac.destination); src.start(0); src.stop(tl.dur);
    return ac.startRendering();
  }
  const noise = ac.createBuffer(1, SR * 2, SR); const nd = noise.getChannelData(0);
  let seed = 7; for (let i = 0; i < nd.length; i++) { seed = (seed * 16807) % 2147483647; nd[i] = (seed / 2147483647) * 2 - 1; }
  const out = (t0, pan = 0) => { const p = ac.createStereoPanner(); p.pan.value = pan; p.connect(master); void t0; return p; };
  const tone = (f, t0, dur, { type = 'sine', vol = 0.2, pan = 0, glideTo = null, attack = 0.005 } = {}) => {
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(out(t0, pan)); o.start(t0); o.stop(t0 + dur + 0.05);
  };
  const bell = (f, t0, vol = 0.12, pan = 0, dur = 1.1) => { tone(f, t0, dur, { vol, pan }); tone(f * 2.76, t0, dur * 0.5, { vol: vol * 0.35, pan }); tone(f * 5.4, t0, dur * 0.25, { vol: vol * 0.15, pan }); };
  const hiss = (t0, dur, f0, f1, vol = 0.25, q = 1.2) => {
    const s = ac.createBufferSource(); s.buffer = noise; s.loop = true;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(f0, t0); bp.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(bp).connect(g).connect(master); s.start(t0); s.stop(t0 + dur + 0.05);
  };
  const boom = (t0, vol = 0.55) => { tone(110, t0, 0.9, { vol, glideTo: 38 }); hiss(t0, 0.35, 5000, 1800, 0.18, 0.6); };
  // A major pentatonic, high: the sparkle notes.
  const PENTA = [880, 987.77, 1108.73, 1318.51, 1479.98, 1760, 1975.53, 2217.46];
  let r = 3; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  const sparkle = (t0, n = 6, vol = 0.07) => { for (let i = 0; i < n; i++) bell(PENTA[Math.floor(rnd() * PENTA.length)], t0 + i * 0.055 + rnd() * 0.02, vol, rnd() * 1.6 - 0.8, 0.5); };
  // A quiet bed that follows the pictures: A, F#m, D, E.
  const CHORDS = [[110, 164.81, 220, 277.18], [92.5, 138.59, 185, 220], [73.42, 110, 146.83, 185], [82.41, 123.47, 164.81, 207.65]];
  const pad = (t0, dur, notes) => {
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.05, t0 + 0.6); g.gain.setValueAtTime(0.05, t0 + dur - 0.5); g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
    lp.connect(g).connect(master);
    for (const f of notes) for (const d of [-4, 4]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(t0); o.stop(t0 + dur + 0.05); }
  };
  tl.segs.filter((s) => s.kind !== 'intro').forEach((s, i) => pad(s.t0, s.t1 - s.t0 + 0.3, CHORDS[i % 4]));
  for (const c of yvCues(tl)) {
    const t0 = c.t;
    if (c.type === 'intro') {
      // the charge: a rising hiss and a climbing tone, then a bright chord, a low hit and sparkles
      hiss(t0, 1.2, 300, 7000, 0.3, 1.5);
      tone(220, t0, 1.2, { type: 'triangle', vol: 0.12, glideTo: 1320, attack: 0.9 });
      [880, 1108.73, 1318.51, 1760].forEach((f, i) => bell(f, t0 + 1.2 + i * 0.045, 0.14, (i - 1.5) * 0.3, 1.6));
      boom(t0 + 1.2); sparkle(t0 + 1.35, 10, 0.06);
    } else if (c.type === 'whoosh') hiss(t0, 0.32, 700, 3200, 0.16, 0.9);
    else if (c.type === 'count') { for (let i = 0; i < 14; i++) { const x = 0.9 * (1 - (1 - i / 14) ** 1.6); tone(900 + i * 60, t0 + x, 0.04, { type: 'square', vol: 0.018 }); } }
    else if (c.type === 'sparkle') { sparkle(t0 + 0.9, 5, 0.06); }
    else if (c.type === 'tick') { tone(1400, t0, 0.07, { type: 'square', vol: 0.05 }); tone(700, t0, 0.12, { vol: 0.08 }); }
    else if (c.type === 'answer') { [1318.51, 1760, 2217.46].forEach((f, i) => bell(f, t0 + i * 0.06, 0.12, (i - 1) * 0.4, 1.2)); boom(t0, 0.35); sparkle(t0 + 0.15, 7, 0.05); }
    else if (c.type === 'outro') { [440, 554.37, 659.25, 880].forEach((f, i) => bell(f, t0 + i * 0.09, 0.12, (i - 1.5) * 0.3, 2)); sparkle(t0 + 0.4, 12, 0.05); boom(t0, 0.4); }
  }
  return ac.startRendering();
}

// ---------------------------------------------------------------- encoding
async function yvPickVideoCodec() {
  for (const codec of ['avc1.640028', 'avc1.4D0028', 'avc1.42E028']) {
    for (const hardwareAcceleration of ['no-preference', 'prefer-software']) {
      const cfg = { codec, width: YV.W, height: YV.H, bitrate: 10e6, framerate: YV.FPS, hardwareAcceleration, avc: { format: 'avc' } };
      try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) return cfg; } catch { /* next */ }
    }
  }
  return null;
}
async function yvPickAudioCodec() {
  if (typeof AudioEncoder !== 'function') return null;
  for (const [codec, mux] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) {
    const cfg = { codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 160000 };
    try { if ((await AudioEncoder.isConfigSupported(cfg)).supported) return { cfg, mux }; } catch { /* next */ }
  }
  return null;
}

/**
 * Makes the video. slides: [{ html, key, guess: { q, opts: [[value, label]], right: [values], half } | null }].
 * onProgress(0..1). Returns { bytes: Uint8Array, audio: 'aac' | 'opus' | null }. Throws 'cancel' when cancelled.
 */
async function yrMakeVideo({ slides, year, userAudio = null, silent = false, onProgress = () => {}, cancelled = () => false }) {
  if (!yvSupport()) throw new Error(t('yv.noSupport'));
  const vcfg = await yvPickVideoCodec(); if (!vcfg) throw new Error(t('yv.noSupport'));
  const acodec = silent ? null : await yvPickAudioCodec();
  YV.neon = getComputedStyle(document.documentElement).getPropertyValue('--neon').trim() || '#d7ff1e';
  await document.fonts.load("italic 900 40px Cond"); await document.fonts.load("600 20px Barlow"); await document.fonts.load("800 20px Cond");
  const tl = yvTimeline(slides);
  // 1) pictures: each one at 24 moments of its entrance (blended in between)
  const N = 24, frames = [];
  try {
    for (let i = 0; i < slides.length; i++) {
      const list = [];
      for (let k = 0; k < N; k++) { if (cancelled()) throw new Error('cancel'); list.push(await yvSnap(slides[i].html, Math.pow(k / (N - 1), YV_SAMPLE) * YV_T.anim * 1000)); onProgress(0.25 * ((i * N + k + 1) / (slides.length * N))); }
      frames.push(list);
    }
  } finally { try { await window.zzz.yrSnapDone?.(); } catch { /* closed */ } }
  // 2) sound
  let audioBuf = null;
  if (acodec) {
    let user = null;
    if (userAudio) { try { user = await new AudioContext().decodeAudioData(userAudio.slice(0)); } catch { throw new Error(t('yv.badAudio')); } }
    audioBuf = await yvSound(tl, user);
  }
  onProgress(0.3);
  // 3) encode
  const target = new Mp4Muxer.ArrayBufferTarget();
  const muxer = new Mp4Muxer.Muxer({ target, video: { codec: 'avc', width: YV.W, height: YV.H, frameRate: YV.FPS },
    ...(acodec ? { audio: { codec: acodec.mux, numberOfChannels: 2, sampleRate: 48000 } } : {}), fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
  let encErr = null;
  const venc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { encErr = e; } });
  venc.configure(vcfg);
  const canvas = document.createElement('canvas'); canvas.width = YV.W; canvas.height = YV.H;
  const ctx = canvas.getContext('2d', { alpha: false });
  const total = Math.ceil(tl.dur * YV.FPS);
  for (let f = 0; f < total; f++) {
    if (cancelled()) { try { venc.close(); } catch { /* closed */ } throw new Error('cancel'); }
    if (encErr) throw encErr;
    const tt = f / YV.FPS, seg = tl.segs.find((s) => tt < s.t1) || tl.segs[tl.segs.length - 1], local = tt - seg.t0;
    ctx.save();
    if (seg.kind === 'intro') yvIntro(ctx, year, local);
    else if (seg.kind === 'q') yvQuestion(ctx, seg, slides[seg.i], year, slides.length, local);
    else if (seg.kind === 'slide') yvSlide(ctx, seg, slides[seg.i], year, slides.length, local, frames[seg.i]);
    else yvOutro(ctx, year, local, seg);
    ctx.restore();
    const vf = new VideoFrame(canvas, { timestamp: Math.round((f * 1e6) / YV.FPS), duration: Math.round(1e6 / YV.FPS) });
    venc.encode(vf, { keyFrame: f % (YV.FPS * 2) === 0 }); vf.close();
    while (venc.encodeQueueSize > 4) await new Promise((r) => setTimeout(r, 4));
    if (f % 10 === 0) { onProgress(0.3 + 0.62 * (f / total)); await new Promise((r) => setTimeout(r, 0)); }
  }
  await venc.flush(); venc.close();
  if (acodec && audioBuf) {
    const aenc = new AudioEncoder({ output: (chunk, meta) => muxer.addAudioChunk(chunk, meta), error: (e) => { encErr = e; } });
    aenc.configure(acodec.cfg);
    const L = audioBuf.getChannelData(0), R = audioBuf.getChannelData(1), STEP = 4800;
    const frames2 = Math.min(audioBuf.length, Math.round(tl.dur * 48000));
    for (let i = 0; i < frames2; i += STEP) {
      const n = Math.min(STEP, frames2 - i), data = new Float32Array(n * 2);
      data.set(L.subarray(i, i + n), 0); data.set(R.subarray(i, i + n), n);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((i / 48000) * 1e6), data });
      aenc.encode(ad); ad.close();
      while (aenc.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 2));
    }
    await aenc.flush(); aenc.close();
  }
  if (encErr) throw encErr;
  muxer.finalize();
  onProgress(1);
  return { bytes: new Uint8Array(target.buffer), audio: acodec?.mux || null, seconds: tl.dur };
}
