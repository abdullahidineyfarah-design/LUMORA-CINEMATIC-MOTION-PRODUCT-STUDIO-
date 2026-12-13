// Procedural artwork for Lumora: carousel cards + project layers.
// All drawn with the 2D canvas API in the violet / lime identity.

export const C = {
  ink: '#07040f', v900: '#12043a', v800: '#1d0766', v700: '#2f0f9a', v600: '#4c1ad6',
  v500: '#6d33ff', v400: '#8f5cff', v300: '#b79cff', lime: '#c8ff2e', pink: '#ff4fd8', paper: '#ece8fb'
};

if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.min(typeof r === 'number' ? r : (r && r[0]) || 0, w / 2, h / 2);
    this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
  };
}

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

let noiseTile;
function noisePattern(ctx) {
  if (!noiseTile) {
    noiseTile = document.createElement('canvas'); noiseTile.width = noiseTile.height = 128;
    const n = noiseTile.getContext('2d'); const id = n.createImageData(128, 128); const r = mulberry(7);
    for (let i = 0; i < id.data.length; i += 4) { const v = r() * 255 | 0; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    n.putImageData(id, 0, 0);
  }
  return ctx.createPattern(noiseTile, 'repeat');
}
function grain(ctx, w, h, a = 0.07, mode = 'overlay') {
  ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = mode; ctx.fillStyle = noisePattern(ctx); ctx.fillRect(0, 0, w, h); ctx.restore();
}
function glow(ctx, x, y, r, c0, c1 = 'rgba(0,0,0,0)') {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c0); g.addColorStop(1, c1);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
// CSS-like elliptical radial gradient: color at centre fading to transparent at `stop` of the radius
function ell(ctx, cx, cy, rx, ry, color, stop = 0.6) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, color);
  g.addColorStop(stop, color.replace(/[\d.]+\)$/, '0)')); g.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
  ctx.fillStyle = g; ctx.fillRect(-4, -4, 8, 8); ctx.restore();
}
function star4(ctx, cx, cy, r, k = 0.16) {
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * k, cy - r * k, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * k, cy + r * k, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * k, cy + r * k, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * k, cy - r * k, cx, cy - r);
  ctx.closePath();
}
function smooth(ctx, pts) {
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  const l = pts[pts.length - 1]; ctx.lineTo(l[0], l[1]);
}
const FONT = 'Geist, ui-sans-serif, system-ui, sans-serif';

function labelBlock(ctx, w, h, i, title, sub, fg, muted) {
  const p = 54; ctx.save(); ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = muted; ctx.font = `600 24px ${FONT}`; ctx.fillText('0' + i + ' / 05', p, p + 20);
  ctx.fillStyle = fg; ctx.beginPath(); star4(ctx, w - p - 18, p + 8, 20, .18); ctx.fill();
  ctx.fillStyle = fg; ctx.font = `700 58px ${FONT}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '-1.5px';
  ctx.fillText(title, p, h - p - 44);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.fillStyle = muted; ctx.font = `500 24px ${FONT}`; ctx.fillText(sub, p, h - p);
  ctx.restore();
}

/* ---------- Hero gradient (matches the DOM hero card) ---------- */
export function heroGradient(ctx, w, h) {
  const g = ctx.createLinearGradient(w * 0.28, 0, w * 0.72, h);
  g.addColorStop(0, '#6d33ff'); g.addColorStop(.48, '#3a0ca3'); g.addColorStop(1, '#16033f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ell(ctx, w * .15, 0, w * .9, h * .7, 'rgba(176,120,255,.85)', .6);
  ell(ctx, w, h, w * .7, h * .6, 'rgba(200,255,46,.38)', .55);
  ell(ctx, w * .5, h * 1.2, w * .8, h * .7, 'rgba(255,79,216,.35)', .6);
  grain(ctx, w, h, .08);
}

/* ---------- 01 Fintech product ---------- */
function payCard(ctx, x, y, w, h, mode) {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 30;
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  if (mode === 'lime') { g.addColorStop(0, '#e6ff80'); g.addColorStop(.5, '#c8ff2e'); g.addColorStop(1, '#8fd600'); }
  else { g.addColorStop(0, '#6a38ee'); g.addColorStop(1, '#1d0766'); }
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, w, h, 34); ctx.fill(); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 34); ctx.clip();
  const s = ctx.createLinearGradient(x, y, x + w * .6, y + h);
  s.addColorStop(0, 'rgba(255,255,255,.5)'); s.addColorStop(.4, 'rgba(255,255,255,0)'); ctx.fillStyle = s; ctx.fillRect(x, y, w, h);
  if (mode === 'lime') {
    ctx.fillStyle = 'rgba(18,4,58,.92)'; ctx.beginPath(); ctx.roundRect(x + 40, y + 52, 76, 58, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(200,255,46,.75)'; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(x + 40, y + 81); ctx.lineTo(x + 116, y + 81); ctx.moveTo(x + 78, y + 52); ctx.lineTo(x + 78, y + 110); ctx.stroke();
    ctx.strokeStyle = 'rgba(18,4,58,.8)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + w - 70, y + 82, 14 + i * 14, -.8, .8); ctx.stroke(); }
    ctx.fillStyle = 'rgba(18,4,58,.85)';
    for (let g2 = 0; g2 < 3; g2++) for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x + 48 + g2 * 92 + i * 17, y + h - 92, 5, 0, 7); ctx.fill(); }
    ctx.beginPath(); star4(ctx, x + w - 62, y + h - 54, 26, .18); ctx.fill();
  }
  ctx.restore();
}
function fintech(ctx, w, h) {
  let g = ctx.createLinearGradient(0, 0, w * .3, h); g.addColorStop(0, '#3a0fa8'); g.addColorStop(.55, '#2a0b78'); g.addColorStop(1, '#10033a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  glow(ctx, w * .85, h * .8, w * .75, 'rgba(200,255,46,.5)'); glow(ctx, w * .08, h * .1, w * .85, 'rgba(157,75,255,.7)');
  const pts = [[.0, .83], [.14, .79], [.3, .82], [.46, .70], [.62, .74], [.78, .60], [.9, .56], [1.05, .5]].map(p => [p[0] * w, p[1] * h]);
  ctx.save(); ctx.beginPath(); smooth(ctx, pts); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
  const fg = ctx.createLinearGradient(0, h * .5, 0, h); fg.addColorStop(0, 'rgba(200,255,46,.32)'); fg.addColorStop(1, 'rgba(200,255,46,0)');
  ctx.fillStyle = fg; ctx.fill(); ctx.restore();
  ctx.save(); ctx.beginPath(); smooth(ctx, pts); ctx.strokeStyle = C.lime; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.shadowColor = C.lime; ctx.shadowBlur = 24; ctx.stroke(); ctx.restore();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(pts[6][0], pts[6][1], 12, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(w * .58, h * .37); ctx.rotate(.24); payCard(ctx, -250, -160, 500, 320, 'dark'); ctx.restore();
  ctx.save(); ctx.translate(w * .46, h * .45); ctx.rotate(-.2); payCard(ctx, -270, -172, 540, 344, 'lime'); ctx.restore();
  grain(ctx, w, h, .07);
  labelBlock(ctx, w, h, 1, 'Fintech product', 'Card-forward launch film', '#fff', 'rgba(255,255,255,.72)');
}

/* ---------- 02 Template collection ---------- */
function sheet(ctx, th) {
  const W = 400, H = 560, x = -W / 2, y = -H;
  ctx.save(); ctx.shadowColor = 'rgba(18,4,58,.4)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 24;
  ctx.fillStyle = th.bg; ctx.beginPath(); ctx.roundRect(x, y, W, H, 30); ctx.fill(); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, W, H, 30); ctx.clip();
  ctx.fillStyle = th.a; ctx.beginPath(); ctx.roundRect(x + 30, y + 30, 90, 22, 11); ctx.fill();
  ctx.fillStyle = th.fg; ctx.fillRect(x + 30, y + 84, 270, 34); ctx.fillRect(x + 30, y + 128, 190, 34);
  const ig = ctx.createLinearGradient(x, y + 190, x + W, y + 400); ig.addColorStop(0, th.a); ig.addColorStop(1, th.b);
  ctx.fillStyle = ig; ctx.beginPath(); ctx.roundRect(x + 30, y + 190, W - 60, 190, 20); ctx.fill();
  ctx.fillStyle = th.bg; ctx.globalAlpha = .55; ctx.beginPath(); ctx.arc(x + W - 110, y + 285, 52, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = th.fg; ctx.globalAlpha = .35;
  for (let i = 0; i < 3; i++) ctx.fillRect(x + 30, y + 404 + i * 22, i === 2 ? 150 : 300, 9);
  ctx.globalAlpha = 1; ctx.fillStyle = th.b; ctx.beginPath(); ctx.roundRect(x + 30, y + H - 66, 120, 38, 19); ctx.fill();
  ctx.restore();
}
function templates(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#dcff63'); g.addColorStop(1, '#b4ee12');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(76,26,214,.9)'; ctx.beginPath(); ctx.arc(w * .86, h * .12, 230, 0, 7); ctx.fill();
  glow(ctx, w * .2, h * .95, w * .8, 'rgba(255,255,255,.45)');
  const px = w * .5, py = h * .8;
  const T = [
    { bg: '#ffffff', a: '#6d33ff', b: '#c8ff2e', fg: '#12043a', r: -.34 },
    { bg: '#0b0615', a: '#ff4fd8', b: '#8f5cff', fg: '#ffffff', r: .34 },
    { bg: '#4c1ad6', a: '#c8ff2e', b: '#ff4fd8', fg: '#ffffff', r: 0 }
  ];
  T.forEach(t => { ctx.save(); ctx.translate(px, py); ctx.rotate(t.r); sheet(ctx, t); ctx.restore(); });
  grain(ctx, w, h, .06);
  labelBlock(ctx, w, h, 2, 'Template collection', 'Modular social system', C.v900, 'rgba(18,4,58,.7)');
}

/* ---------- 03 Wearable app ---------- */
function wearable(ctx, w, h) {
  ctx.fillStyle = '#07030f'; ctx.fillRect(0, 0, w, h);
  glow(ctx, w * .5, h * .4, w * .85, 'rgba(109,51,255,.65)'); glow(ctx, w * .8, h * .2, w * .5, 'rgba(255,79,216,.3)');
  const cx = w / 2, cy = h * .42;
  ctx.strokeStyle = 'rgba(183,156,255,.14)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(cx, cy, 250 + i * 52, 0, 7); ctx.stroke(); }
  // straps
  [[-1, 0], [1, 0]].forEach(([d]) => {
    const sg = ctx.createLinearGradient(cx - 95, 0, cx + 95, 0); sg.addColorStop(0, '#1a0f3d'); sg.addColorStop(.5, '#3a2579'); sg.addColorStop(1, '#150a33');
    ctx.fillStyle = sg; ctx.beginPath();
    if (d < 0) ctx.roundRect(cx - 95, -40, 190, cy - 130 + 40, 26); else ctx.roundRect(cx - 95, cy + 130, 190, h - cy - 130 + 40, 26);
    ctx.fill();
  });
  ctx.fillStyle = 'rgba(200,255,46,.9)';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(cx, cy + 215 + i * 46, 7, 0, 7); ctx.fill(); }
  // body
  ctx.save(); ctx.shadowColor = 'rgba(109,51,255,.6)'; ctx.shadowBlur = 80;
  const bg = ctx.createLinearGradient(cx - 170, cy - 200, cx + 170, cy + 200);
  bg.addColorStop(0, '#f2efff'); bg.addColorStop(.35, '#7c779a'); bg.addColorStop(.6, '#e7e3fa'); bg.addColorStop(1, '#5b5679');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(cx - 170, cy - 205, 340, 410, 100); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#05020c'; ctx.beginPath(); ctx.roundRect(cx - 150, cy - 185, 300, 370, 84); ctx.fill();
  const arcs = [[118, C.lime, 1.55], [84, C.pink, 1.2], [50, C.v400, 1.8]];
  ctx.lineCap = 'round'; ctx.lineWidth = 24;
  arcs.forEach(([r, col, p]) => {
    ctx.strokeStyle = col; ctx.globalAlpha = .16; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 24; ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * p); ctx.stroke(); ctx.restore();
  });
  ctx.fillStyle = '#fff'; ctx.beginPath(); star4(ctx, cx, cy, 20, .2); ctx.fill();
  ctx.fillStyle = '#e7e3fa'; ctx.beginPath(); ctx.roundRect(cx + 164, cy - 40, 16, 80, 8); ctx.fill();
  grain(ctx, w, h, .08);
  labelBlock(ctx, w, h, 3, 'Wearable app', 'Ring-led product motion', '#fff', 'rgba(255,255,255,.65)');
}

/* ---------- 04 Typeface ---------- */
function typeface(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f3eeff'); g.addColorStop(1, '#d6c7ff');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const asc = h * .2, xh = h * .36, base = h * .62, desc = h * .8;
  ctx.strokeStyle = 'rgba(76,26,214,.35)'; ctx.lineWidth = 2; ctx.fillStyle = 'rgba(76,26,214,.6)'; ctx.font = `600 16px ${FONT}`;
  [[asc, 'ASC'], [xh, 'X-HEIGHT'], [base, 'BASELINE'], [desc, 'DESC']].forEach(([y, t]) => {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); ctx.fillText(t, 54, y - 8);
  });
  const r = (base - xh) / 2, cy = (base + xh) / 2, lw = 62;
  ctx.strokeStyle = '#3b12b8'; ctx.lineWidth = lw; ctx.lineCap = 'butt';
  const ax = w * .28; // a
  ctx.beginPath(); ctx.arc(ax, cy, r - lw / 2, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + r - lw / 2, xh); ctx.lineTo(ax + r - lw / 2, base); ctx.stroke();
  const gx = w * .7; // g
  ctx.beginPath(); ctx.arc(gx, cy, r - lw / 2, 0, 7); ctx.stroke();
  const hk = 100, sx = gx + r - lw / 2;
  ctx.beginPath(); ctx.moveTo(sx, xh); ctx.lineTo(sx, desc - hk - lw / 2); ctx.arc(sx - hk, desc - hk - lw / 2, hk, 0, Math.PI * .92); ctx.stroke();
  // construction nodes + accent
  ctx.fillStyle = C.lime; ctx.beginPath(); ctx.arc(ax + r - lw / 2, xh, 18, 0, 7); ctx.fill();
  ctx.strokeStyle = '#12043a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ax + r - lw / 2, xh, 18, 0, 7); ctx.stroke();
  ctx.fillStyle = C.pink; ctx.beginPath(); ctx.arc(sx, desc - hk - lw / 2, 14, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#12043a'; ctx.lineWidth = 3;
  [[ax - r + lw / 2, cy], [gx - r + lw / 2, cy], [gx, xh + lw / 2]].forEach(([x, y]) => { ctx.beginPath(); ctx.rect(x - 9, y - 9, 18, 18); ctx.fill(); ctx.stroke(); });
  ctx.fillStyle = '#12043a'; ctx.font = `300 28px ${FONT}`; ctx.fillText('abcdefghijklm', 54, h - 214);
  ctx.font = `700 28px ${FONT}`; ctx.fillText('nopqrstuvwxyz', 54, h - 176);
  // variable axis hint
  ctx.fillStyle = 'rgba(18,4,58,.25)'; ctx.fillRect(w - 270, h - 192, 216, 4);
  ctx.fillStyle = '#12043a'; ctx.beginPath(); ctx.arc(w - 270 + 150, h - 190, 11, 0, 7); ctx.fill();
  grain(ctx, w, h, .05, 'multiply');
  labelBlock(ctx, w, h, 4, 'Typeface', 'Type in motion', C.v900, 'rgba(18,4,58,.7)');
}

/* ---------- 05 Sonic identity ---------- */
function sonic(ctx, w, h) {
  ctx.fillStyle = '#09021f'; ctx.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h * .4;
  glow(ctx, cx, cy, w * .9, 'rgba(109,51,255,.75)'); glow(ctx, cx, h * 1.05, w * .8, 'rgba(255,79,216,.3)');
  const r = mulberry(21), N = 112; let amp = .5;
  ctx.lineCap = 'round'; ctx.lineWidth = 7;
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2 - Math.PI / 2;
    amp += (r() - .5) * .5; amp = Math.max(.12, Math.min(1, amp));
    const e = .55 + .45 * Math.sin(i / N * Math.PI * 6), len = 22 + amp * e * 150, r0 = 150;
    const t = i / N, col = t < .5 ? mix('#c8ff2e', '#ff4fd8', t * 2) : mix('#ff4fd8', '#c8ff2e', (t - .5) * 2);
    ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len)); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(183,156,255,.3)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 125, 0, 7); ctx.stroke();
  const dg = ctx.createRadialGradient(cx - 30, cy - 40, 10, cx, cy, 120); dg.addColorStop(0, '#6d33ff'); dg.addColorStop(1, '#12043a');
  ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(cx, cy, 112, 0, 7); ctx.fill();
  ctx.fillStyle = C.lime; ctx.beginPath(); star4(ctx, cx, cy, 46, .2); ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = C.lime;
  for (let i = 0; i < 88; i++) {
    const x = 62 + i * ((w - 124) / 87), e = Math.sin(i * .21) * Math.sin(i * .07 + 1), a2 = 6 + Math.abs(e) * 62 * (.4 + r() * .6);
    ctx.globalAlpha = .35 + Math.abs(e) * .65; ctx.beginPath(); ctx.moveTo(x, h * .76 - a2); ctx.lineTo(x, h * .76 + a2); ctx.stroke();
  }
  ctx.globalAlpha = 1; grain(ctx, w, h, .08);
  labelBlock(ctx, w, h, 5, 'Sonic identity', 'Audio-visual brand signal', '#fff', 'rgba(255,255,255,.68)');
}
function mix(a, b, t) {
  const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}

export const CARDS = [
  { key: 'fintech', title: 'Fintech product', desc: 'Card-forward launch film with kinetic interface moments.', draw: fintech },
  { key: 'templates', title: 'Template collection', desc: 'A modular template system built for fast, on-brand social cuts.', draw: templates },
  { key: 'wearable', title: 'Wearable app', desc: 'A ring-driven motion language for a wrist-first product.', draw: wearable },
  { key: 'typeface', title: 'Typeface', desc: 'A geometric display face, introduced through type in motion.', draw: typeface },
  { key: 'sonic', title: 'Sonic identity', desc: 'Sound and visuals designed together as one recognisable signal.', draw: sonic }
];
export const CARD_W = 768, CARD_H = 1080;

export function drawCard(i, canvas, scale = 1) {
  canvas.width = Math.round(CARD_W * scale); canvas.height = Math.round(CARD_H * scale);
  const ctx = canvas.getContext('2d'); ctx.scale(scale, scale); CARDS[i].draw(ctx, CARD_W, CARD_H); return canvas;
}
export function drawHero(canvas, scale = 1) {
  canvas.width = Math.round(CARD_W * scale); canvas.height = Math.round(CARD_H * scale);
  const ctx = canvas.getContext('2d'); ctx.scale(scale, scale); heroGradient(ctx, CARD_W, CARD_H); return canvas;
}

/* ================= Project artwork (three parallax layers each) ================= */
function ribbon(ctx, w, h, y0, amp, f, ph, th, col) {
  const top = x => y0 + amp * Math.sin(x / w * f * 6.283 + ph) + amp * .4 * Math.sin(x / w * f * 5.1 + ph * 2);
  const thick = x => th * (.45 + .55 * Math.sin(x / w * 3 + ph) ** 2);
  ctx.beginPath();
  for (let x = -40; x <= w + 40; x += 16) ctx.lineTo(x, top(x));
  for (let x = w + 40; x >= -40; x -= 16) ctx.lineTo(x, top(x) + thick(x));
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, col + '00'); g.addColorStop(.35, col + 'dd'); g.addColorStop(.7, col + 'aa'); g.addColorStop(1, col + '00');
  ctx.fillStyle = g; ctx.shadowColor = col; ctx.shadowBlur = 36; ctx.fill();
}
function zumar([a, b, c], w, h) {
  const r = mulberry(11);
  let g = a.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#12043a'); g.addColorStop(.5, '#2a0b78'); g.addColorStop(1, '#0b0224');
  a.fillStyle = g; a.fillRect(0, 0, w, h);
  glow(a, w * .2, h * .2, w * .6, 'rgba(143,92,255,.55)'); glow(a, w * .85, h * .9, w * .55, 'rgba(255,79,216,.35)'); grain(a, w, h, .09);
  b.globalCompositeOperation = 'lighter'; const cols = ['#c8ff2e', '#8f5cff', '#ff4fd8'];
  for (let i = 0; i < 8; i++) ribbon(b, w, h, h * (.12 + i * .095), h * (.06 + r() * .07), 1.6 + r() * 2.4, r() * 6.28, h * (.05 + r() * .06), cols[i % 3]);
  for (let i = 0; i < 34; i++) {
    const x = r() * w, y = r() * h, rad = 6 + r() ** 2 * 46; const col = ['200,255,46', '255,255,255', '183,156,255'][i % 3];
    glow(c, x, y, rad, `rgba(${col},${.25 + r() * .5})`);
  }
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.ellipse(w * .72, h * .42, w * .17, h * .17, -.5, 0, 7); c.stroke();
  c.strokeStyle = 'rgba(200,255,46,.6)'; c.beginPath(); c.ellipse(w * .72, h * .42, w * .2, h * .08, -.5, 0, 7); c.stroke();
}
function nova([a, b, c], w, h) {
  const r = mulberry(5), cx = w * .5, cy = h * .5;
  a.fillStyle = '#080119'; a.fillRect(0, 0, w, h);
  glow(a, cx, cy, w * .75, 'rgba(120,40,190,.9)'); glow(a, cx, cy, w * .4, 'rgba(255,79,216,.55)'); grain(a, w, h, .08);
  b.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 110; i++) {
    const ang = r() * 6.283, len = w * (.25 + r() * .55), wd = .004 + r() * .02;
    const gr = b.createLinearGradient(cx, cy, cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
    gr.addColorStop(0, i % 5 === 0 ? 'rgba(200,255,46,.7)' : 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(143,92,255,0)');
    b.fillStyle = gr; b.beginPath(); b.moveTo(cx + Math.cos(ang - wd) * 30, cy + Math.sin(ang - wd) * 30);
    b.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len); b.lineTo(cx + Math.cos(ang + wd) * 30, cy + Math.sin(ang + wd) * 30); b.fill();
  }
  b.lineWidth = 2; for (let i = 0; i < 7; i++) { b.strokeStyle = i % 3 === 0 ? 'rgba(200,255,46,.45)' : 'rgba(183,156,255,.25)'; b.beginPath(); b.arc(cx, cy, h * (.12 + i * .075), 0, 7); b.stroke(); }
  c.globalCompositeOperation = 'lighter';
  glow(c, cx, cy, h * .34, 'rgba(255,255,255,.95)', 'rgba(200,255,46,0)'); glow(c, cx, cy, h * .6, 'rgba(200,255,46,.28)');
  c.save(); c.translate(cx, cy); c.scale(1, .035); glow(c, 0, 0, w * .5, 'rgba(255,255,255,.9)'); c.restore();
  for (let i = 0; i < 18; i++) { c.fillStyle = `rgba(255,255,255,${.4 + r() * .5})`; c.beginPath(); star4(c, r() * w, r() * h, 8 + r() * 26, .12); c.fill(); }
}
function ridge(ctx, w, h, base, amp, seed, c0, c1) {
  const r = mulberry(seed), p = [r() * 6, r() * 6, r() * 6];
  ctx.beginPath(); ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 12) ctx.lineTo(x, base - amp * (.5 * Math.sin(x / w * 5 + p[0]) + .3 * Math.sin(x / w * 11 + p[1]) + .2 * Math.sin(x / w * 23 + p[2])));
  ctx.lineTo(w, h); ctx.closePath();
  const g = ctx.createLinearGradient(0, base - amp, 0, h); g.addColorStop(0, c0); g.addColorStop(1, c1); ctx.fillStyle = g; ctx.fill();
}
function halcyon([a, b, c], w, h) {
  const r = mulberry(9);
  let g = a.createLinearGradient(0, 0, 0, h); [[0, '#0b0230'], [.45, '#3a0ca3'], [.68, '#8f3dff'], [.8, '#ff4fd8'], [.9, '#ffc4f2']].forEach(([o, col]) => g.addColorStop(o, col));
  a.fillStyle = g; a.fillRect(0, 0, w, h);
  for (let i = 0; i < 120; i++) { a.fillStyle = `rgba(255,255,255,${r() * .8})`; a.fillRect(r() * w, r() * h * .5, 2, 2); }
  glow(a, w * .62, h * .68, h * .75, 'rgba(200,255,46,.5)');
  const sg = a.createRadialGradient(w * .62, h * .66, 0, w * .62, h * .66, h * .17); sg.addColorStop(0, '#f4ffb8'); sg.addColorStop(1, '#c8ff2e');
  a.fillStyle = sg; a.beginPath(); a.arc(w * .62, h * .66, h * .17, 0, 7); a.fill(); grain(a, w, h, .08);
  ridge(b, w, h, h * .72, h * .14, 3, 'rgba(112,54,214,.95)', 'rgba(60,20,150,1)');
  ridge(b, w, h, h * .8, h * .13, 4, 'rgba(60,18,150,1)', 'rgba(26,6,80,1)');
  const hz = b.createLinearGradient(0, h * .6, 0, h * .85); hz.addColorStop(0, 'rgba(255,196,242,0)'); hz.addColorStop(1, 'rgba(255,79,216,.25)'); b.fillStyle = hz; b.fillRect(0, h * .6, w, h * .3);
  ridge(c, w, h, h * .9, h * .08, 6, '#0a0220', '#05010f');
  c.beginPath(); for (let x = 0; x <= w; x += 12) { const y = h * .9 - h * .08 * (.5 * Math.sin(x / w * 5 + (mulberry(6)() * 6)) + .3 * Math.sin(x / w * 11 + 1) + .2 * Math.sin(x / w * 23 + 2)); x ? c.lineTo(x, y) : c.moveTo(x, y); }
  c.strokeStyle = 'rgba(200,255,46,.0)'; c.stroke(); grain(c, w, h, .05);
}
function project3(p, rx, ry, rz, d) {
  let [x, y, z] = p; let c = Math.cos(ry), s = Math.sin(ry); [x, z] = [x * c + z * s, -x * s + z * c];
  c = Math.cos(rx); s = Math.sin(rx); [y, z] = [y * c - z * s, y * s + z * c];
  c = Math.cos(rz); s = Math.sin(rz); [x, y] = [x * c - y * s, x * s + y * c];
  const k = d / (d + z); return [x * k, y * k];
}
function lattice([a, b, c], w, h) {
  const r = mulberry(13), vy = h * .56, vx = w * .5;
  let g = a.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#07030f'); g.addColorStop(1, '#1d0766'); a.fillStyle = g; a.fillRect(0, 0, w, h);
  glow(a, vx, vy, w * .6, 'rgba(109,51,255,.5)');
  a.strokeStyle = 'rgba(200,255,46,.32)'; a.lineWidth = 1.5;
  for (let i = -24; i <= 24; i++) { a.beginPath(); a.moveTo(vx, vy); a.lineTo(vx + i * w * .16, h); a.stroke(); }
  for (let i = 0; i < 16; i++) { const t = (i / 16) ** 2.1, y = vy + t * (h - vy); a.globalAlpha = .25 + t * .75; a.beginPath(); a.moveTo(0, y); a.lineTo(w, y); a.stroke(); }
  a.globalAlpha = 1; grain(a, w, h, .08);
  const cube = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
  const E = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  [[.3, .4, .17, .6, .5, .2], [.72, .32, .1, .9, .3, -.3], [.58, .66, .07, .4, .8, .5]].forEach(([px, py, sz, rx, ry, rz], k) => {
    const S = sz * h * 1.6, pts = cube.map(p => { const q = project3(p, rx, ry, rz, 5); return [px * w + q[0] * S, py * h + q[1] * S]; });
    b.strokeStyle = k === 1 ? '#c8ff2e' : '#b79cff'; b.lineWidth = k === 0 ? 3 : 2; b.shadowColor = b.strokeStyle; b.shadowBlur = 18;
    E.forEach(([i, j]) => { b.beginPath(); b.moveTo(pts[i][0], pts[i][1]); b.lineTo(pts[j][0], pts[j][1]); b.stroke(); });
    b.shadowBlur = 0; b.fillStyle = '#fff'; pts.forEach(p => { b.beginPath(); b.arc(p[0], p[1], 5, 0, 7); b.fill(); });
  });
  [[.14, .62, .2], [.86, .7, .17]].forEach(([x, y, s]) => {
    c.save(); c.translate(w * x, h * y); c.rotate((x - .5) * .5); const pw = w * s, ph = pw * 1.25;
    const pg = c.createLinearGradient(0, 0, pw, ph); pg.addColorStop(0, 'rgba(255,255,255,.18)'); pg.addColorStop(1, 'rgba(143,92,255,.06)');
    c.fillStyle = pg; c.beginPath(); c.roundRect(-pw / 2, -ph / 2, pw, ph, 22); c.fill(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; c.stroke(); c.restore();
  });
  const nodes = Array.from({ length: 11 }, () => [r() * w, r() * h]);
  c.strokeStyle = 'rgba(200,255,46,.55)'; c.lineWidth = 1.5;
  nodes.forEach((n, i) => { const m = nodes[(i * 3 + 1) % nodes.length]; c.beginPath(); c.moveTo(n[0], n[1]); c.lineTo(m[0], m[1]); c.stroke(); });
  nodes.forEach((n, i) => { glow(c, n[0], n[1], 22 + (i % 3) * 14, i % 2 ? 'rgba(200,255,46,.9)' : 'rgba(255,255,255,.9)'); });
}

export const PROJECTS = [
  { key: 'zumar', title: 'Zumar', tags: ['Motion identity', 'Launch film'], desc: 'A liquid-light identity. Ribbons of colour ease into place as the product reveal builds.', draw: zumar },
  { key: 'nova', title: 'Nova', tags: ['Social teaser', '3D'], desc: 'Light blooms from a single point and snaps into a reveal made for vertical feeds.', draw: nova },
  { key: 'halcyon', title: 'Halcyon', tags: ['Brand film', 'Art direction'], desc: 'Slow, atmospheric storytelling. Long horizons, soft haze and one confident moment of colour.', draw: halcyon },
  { key: 'lattice', title: 'Lattice', tags: ['Visual system', 'Templates'], desc: 'Grids resolve into form. A structure-first system built for modular, fast social cuts.', draw: lattice }
];
export function drawProject(i, canvases, w, h) {
  const ctxs = canvases.map(cv => { cv.width = w; cv.height = h; return cv.getContext('2d'); });
  PROJECTS[i].draw(ctxs, w, h);
}
