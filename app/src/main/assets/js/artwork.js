// Unique per-game cover artwork generator & Game Master brand emblem SVG.
// Raster key art is used for flagship Action games; remaining games get bespoke,
// distinct multi-layer illustrated WebP/PNG covers generated once and cached in IndexedDB.

import { dbCache } from './dbCache.js';
import { getGameMeta } from './gameManager.js';

const ARTWORK_VERSION = 4;
const coverMemoryMap = new Map();
const pendingRenders = new Map();

// Sleek interlocking G + M gaming emblem SVG with subtle controller silhouette
export const GM_LOGO_SVG = `
<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="gmBluePurple" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#00D9FF"/>
      <stop offset="48%" stop-color="#168BFF"/>
      <stop offset="100%" stop-color="#9747FF"/>
    </linearGradient>
    <linearGradient id="gmAccent" x1="12" y1="48" x2="52" y2="16" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#168BFF"/>
      <stop offset="100%" stop-color="#9747FF"/>
    </linearGradient>
  </defs>
  <rect x="3" y="3" width="58" height="58" rx="16" fill="#090D18" stroke="url(#gmBluePurple)" stroke-width="2.5"/>
  <path d="M16 20h14v7H23v14h10v-6h-6v-6h13v19H16V20z" fill="url(#gmBluePurple)" opacity="0.22"/>
  <path d="M14 43V21c0-3.3 2.7-6 6-6h24c3.3 0 6 2.7 6 6v5" stroke="url(#gmBluePurple)" stroke-width="3.6" stroke-linecap="round"/>
  <path d="M16 40V23l8.5 9L33 23v17" stroke="#00D9FF" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M33 40V24l7.5 8L48 24v16" stroke="#9747FF" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="19" y="42" width="26" height="10" rx="5" fill="#101827" stroke="url(#gmAccent)" stroke-width="2"/>
  <path d="M24 47h4M26 45v4" stroke="#00D9FF" stroke-width="1.8" stroke-linecap="round"/>
  <circle cx="37.5" cy="46" r="1.4" fill="#FFC83D"/>
  <circle cx="40.5" cy="48.2" r="1.4" fill="#9747FF"/>
</svg>
`;

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawGridBg(ctx, w, h, accent, bgTop, bgBot) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#0E64FA');
  g.addColorStop(0.55, '#0B49CE');
  g.addColorStop(1, '#1A3EC2');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Subtle bright horizon glow
  const rg = ctx.createRadialGradient(w * 0.5, h * 0.42, 10, w * 0.5, h * 0.42, w * 0.68);
  rg.addColorStop(0, `${accent}77`);
  rg.addColorStop(1, 'rgba(14,100,250,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, w, h);

  // Perspective grid lines
  ctx.save();
  ctx.strokeStyle = `${accent}1F`;
  ctx.lineWidth = 1;
  const step = 28;
  for (let x = 0; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCube(ctx, cx, cy, s, cTop, cLeft, cRight) {
  const h = s * 0.56;
  ctx.beginPath();
  ctx.moveTo(cx, cy - s);
  ctx.lineTo(cx + s, cy - h * 0.55);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx - s, cy - h * 0.55);
  ctx.closePath();
  ctx.fillStyle = cTop;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx - s, cy - h * 0.55);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx, cy + s * 0.92);
  ctx.lineTo(cx - s, cy + h * 0.4);
  ctx.closePath();
  ctx.fillStyle = cLeft;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + s, cy - h * 0.55);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx, cy + s * 0.92);
  ctx.lineTo(cx + s, cy + h * 0.4);
  ctx.closePath();
  ctx.fillStyle = cRight;
  ctx.fill();
}

function drawBespokeArtwork(canvas, modeId) {
  const w = 360;
  const h = 240;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (modeId === 'classic') {
    drawGridBg(ctx, w, h, '#00D9FF', '#09142B', '#110C2E');
    const cols = [
      { x: 96, colors: ['#168BFF', '#00D9FF', '#FFC83D'] },
      { x: 180, colors: ['#9747FF', '#FF43B8', '#00D9FF'] },
      { x: 264, colors: ['#2EE59D', '#168BFF', '#9747FF'] },
    ];
    cols.forEach((col) => {
      roundRectPath(ctx, col.x - 28, 36, 56, 166, 22);
      ctx.fillStyle = 'rgba(21,29,45,0.72)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,217,255,0.48)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      col.colors.forEach((c, i) => {
        const cy = 172 - i * 44;
        const cg = ctx.createLinearGradient(col.x - 18, cy - 18, col.x + 18, cy + 18);
        cg.addColorStop(0, '#FFFFFF');
        cg.addColorStop(0.24, c);
        cg.addColorStop(1, '#090D18');
        roundRectPath(ctx, col.x - 19, cy - 17, 38, 34, 9);
        ctx.fillStyle = cg;
        ctx.fill();
      });
    });
  } else if (modeId === 'water') {
    drawGridBg(ctx, w, h, '#00E5FF', '#051A2E', '#0E1438');
    const flasks = [
      { x: 98, c1: '#00D9FF', c2: '#168BFF', rot: -0.14, y: 44 },
      { x: 182, c1: '#9747FF', c2: '#FF43B8', rot: 0, y: 38 },
      { x: 264, c1: '#2EE59D', c2: '#00D9FF', rot: 0.12, y: 46 },
    ];
    flasks.forEach((f) => {
      ctx.save();
      ctx.translate(f.x, f.y + 80);
      ctx.rotate(f.rot);
      roundRectPath(ctx, -26, -72, 52, 146, 24);
      ctx.fillStyle = 'rgba(16,24,39,0.7)';
      ctx.fill();
      ctx.save();
      ctx.clip();
      const lg = ctx.createLinearGradient(0, -10, 0, 74);
      lg.addColorStop(0, f.c1);
      lg.addColorStop(1, f.c2);
      ctx.fillStyle = lg;
      ctx.fillRect(-30, -8, 60, 88);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.ellipse(0, -8, 28, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      roundRectPath(ctx, -26, -72, 52, 146, 24);
      ctx.strokeStyle = 'rgba(255,255,255,0.48)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    });
    // Floating droplets
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(138 + i * 22, 46 + (i % 2) * 18, 4 + (i % 3), 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? '#00D9FF' : '#9747FF';
      ctx.fill();
    }
  } else if (modeId === 'mystery') {
    drawGridBg(ctx, w, h, '#9747FF', '#140928', '#090D18');
    // Glowing holographic oracle diamond
    ctx.save();
    ctx.translate(180, 118);
    ctx.rotate(Math.PI / 4);
    roundRectPath(ctx, -58, -58, 116, 116, 18);
    const dg = ctx.createLinearGradient(-60, -60, 60, 60);
    dg.addColorStop(0, '#9747FF');
    dg.addColorStop(0.55, '#168BFF');
    dg.addColorStop(1, '#090D18');
    ctx.fillStyle = dg;
    ctx.fill();
    ctx.strokeStyle = '#00D9FF';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    // Question cipher mark
    ctx.fillStyle = '#FFC83D';
    ctx.font = '900 72px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 180, 122);
    // Flanking mystery tiles
    [68, 292].forEach((x, idx) => {
      roundRectPath(ctx, x - 24, 72, 48, 92, 16);
      ctx.fillStyle = 'rgba(21,29,45,0.88)';
      ctx.fill();
      ctx.strokeStyle = idx === 0 ? '#9747FF' : '#00D9FF';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = idx === 0 ? '#FF43B8' : '#00D9FF';
      ctx.font = '900 32px system-ui, sans-serif';
      ctx.fillText('?', x, 120);
    });
  } else if (modeId === 'timerush') {
    drawGridBg(ctx, w, h, '#FFC83D', '#1E1305', '#090D18');
    // Speed lines
    ctx.save();
    for (let i = 0; i < 12; i++) {
      const y = 20 + i * 19;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,200,61,0.34)' : 'rgba(22,139,255,0.32)';
      ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(120 + (i * 37) % 240, y);
      ctx.stroke();
    }
    ctx.restore();
    // Neon speedometer / chronometer dial
    ctx.beginPath();
    ctx.arc(180, 122, 74, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(9,13,24,0.82)';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(180, 122, 74, -Math.PI * 0.85, Math.PI * 0.25);
    const sg = ctx.createLinearGradient(100, 50, 260, 180);
    sg.addColorStop(0, '#00D9FF');
    sg.addColorStop(0.55, '#FFC83D');
    sg.addColorStop(1, '#FF3B5C');
    ctx.strokeStyle = sg;
    ctx.lineCap = 'round';
    ctx.stroke();
    // Needle
    ctx.beginPath();
    ctx.moveTo(180, 122);
    ctx.lineTo(226, 82);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(180, 122, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#FFC83D';
    ctx.fill();
  } else if (modeId === 'screw') {
    drawGridBg(ctx, w, h, '#FF8800', '#18100C', '#090D18');
    // Layered steel plates
    roundRectPath(ctx, 74, 52, 198, 72, 16);
    ctx.fillStyle = '#1E293B';
    ctx.fill();
    ctx.strokeStyle = '#168BFF';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.save();
    ctx.translate(182, 134);
    ctx.rotate(-0.14);
    roundRectPath(ctx, -104, -36, 208, 74, 16);
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.strokeStyle = '#FFC83D';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // Machined glowing bolts
    const bolts = [
      { x: 102, y: 88, c: '#00D9FF' },
      { x: 244, y: 88, c: '#FF43B8' },
      { x: 118, y: 144, c: '#FFC83D' },
      { x: 242, y: 126, c: '#2EE59D' },
    ];
    bolts.forEach((b) => {
      ctx.beginPath();
      ctx.arc(b.x, b.y, 17, 0, Math.PI * 2);
      ctx.fillStyle = b.c;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.strokeStyle = '#090D18';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(b.x - 8, b.y - 4);
      ctx.lineTo(b.x + 8, b.y + 4);
      ctx.stroke();
    });
  } else if (modeId === 'candy') {
    drawGridBg(ctx, w, h, '#FF43B8', '#220A2A', '#0D1330');
    const gems = [
      { x: 104, y: 74, c: '#FF43B8', r: 28 },
      { x: 180, y: 68, c: '#FFC83D', r: 24 },
      { x: 256, y: 80, c: '#00D9FF', r: 26 },
      { x: 124, y: 156, c: '#2EE59D', r: 26 },
      { x: 204, y: 148, c: '#9747FF', r: 32 },
      { x: 274, y: 164, c: '#FF6B00', r: 22 },
    ];
    gems.forEach((g) => {
      const rg = ctx.createRadialGradient(g.x - g.r * 0.3, g.y - g.r * 0.3, 2, g.x, g.y, g.r);
      rg.addColorStop(0, '#FFFFFF');
      rg.addColorStop(0.28, g.c);
      rg.addColorStop(1, '#1A0A28');
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
      ctx.fillStyle = rg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    // Sparkle burst
    ctx.strokeStyle = '#FFC83D';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(180, 108); ctx.lineTo(180, 134);
    ctx.moveTo(167, 121); ctx.lineTo(193, 121);
    ctx.stroke();
  } else if (modeId === 'blocks') {
    drawGridBg(ctx, w, h, '#168BFF', '#081833', '#090D18');
    // Isometric voxel cluster
    drawCube(ctx, 180, 118, 42, '#00D9FF', '#168BFF', '#0B46A3');
    drawCube(ctx, 126, 148, 34, '#C4B5FD', '#9747FF', '#581C87');
    drawCube(ctx, 234, 148, 34, '#FFE680', '#FFC83D', '#A16207');
    drawCube(ctx, 180, 62, 28, '#FF9EBB', '#FF43B8', '#831843');
    // Shatter sparks
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.fillStyle = i % 2 === 0 ? '#00D9FF' : '#FFC83D';
      ctx.fillRect(180 + Math.cos(a) * 98, 120 + Math.sin(a) * 68, 7, 7);
    }
  } else if (modeId === 'flow') {
    drawGridBg(ctx, w, h, '#00D9FF', '#061326', '#101827');
    const paths = [
      { color: '#00D9FF', pts: [[64, 62], [180, 62], [180, 138], [296, 138]] },
      { color: '#9747FF', pts: [[64, 124], [122, 124], [122, 192], [296, 192]] },
      { color: '#FFC83D', pts: [[236, 48], [296, 48], [296, 94], [220, 94]] },
    ];
    paths.forEach((p) => {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(p.pts[0][0], p.pts[0][1]);
      for (let i = 1; i < p.pts.length; i++) ctx.lineTo(p.pts[i][0], p.pts[i][1]);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 3;
      ctx.stroke();

      [p.pts[0], p.pts[p.pts.length - 1]].forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(px, py, 16, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.stroke();
      });
    });
  } else if (modeId === 'ludo') {
    drawGridBg(ctx, w, h, '#FFC83D', '#101A36', '#1E1138');
    // 4-color Ludo board quadrant frame
    const bx = 94, by = 34, bs = 172;
    roundRectPath(ctx, bx, by, bs, bs, 22);
    ctx.fillStyle = '#090D18';
    ctx.fill();
    ctx.strokeStyle = '#FFC83D';
    ctx.lineWidth = 4;
    ctx.stroke();

    const quads = [
      { x: bx + 12, y: by + 12, c: '#FF3B5C' },
      { x: bx + 98, y: by + 12, c: '#2EE59D' },
      { x: bx + 12, y: by + 98, c: '#168BFF' },
      { x: bx + 98, y: by + 98, c: '#FFC83D' },
    ];
    quads.forEach((q) => {
      roundRectPath(ctx, q.x, q.y, 62, 62, 12);
      ctx.fillStyle = q.c;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(q.x + 31, q.y + 31, 14, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fill();
    });
    // Center trophy star + glowing die
    ctx.beginPath();
    ctx.arc(180, 120, 22, 0, Math.PI * 2);
    ctx.fillStyle = '#090D18';
    ctx.fill();
    ctx.strokeStyle = '#FFC83D';
    ctx.lineWidth = 3;
    ctx.stroke();
    roundRectPath(ctx, 272, 126, 56, 56, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    [[288, 142], [312, 142], [300, 154], [288, 166], [312, 166]].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#168BFF';
      ctx.fill();
    });
  } else if (modeId === 'cube2048') {
    drawGridBg(ctx, w, h, '#2EE59D', '#071B24', '#090D18');
    const tiles = [
      { x: 64, y: 42, s: 70, lbl: '512', bg: '#168BFF' },
      { x: 146, y: 42, s: 70, lbl: '1024', bg: '#9747FF' },
      { x: 228, y: 42, s: 70, lbl: '256', bg: '#00D9FF' },
      { x: 100, y: 124, s: 160, lbl: '2048', bg: '#FFC83D', h: 78 },
    ];
    tiles.forEach((t) => {
      const th = t.h || t.s;
      roundRectPath(ctx, t.x, t.y, t.s, th, 16);
      ctx.fillStyle = t.bg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = t.bg === '#FFC83D' ? '#1E1000' : '#FFFFFF';
      ctx.font = `900 ${t.lbl === '2048' ? 36 : 20}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t.lbl, t.x + t.s / 2, t.y + th / 2 + 1);
    });
  } else {
    // arrows (Arrow Escape) & any fallback
    drawGridBg(ctx, w, h, '#00D9FF', '#06142A', '#190C34');
    const arrows = [
      { x: 86, y: 74, a: 0, c: '#00D9FF' },
      { x: 186, y: 66, a: Math.PI / 2, c: '#9747FF' },
      { x: 274, y: 106, a: -Math.PI / 4, c: '#FFC83D' },
      { x: 124, y: 162, a: Math.PI, c: '#FF43B8' },
      { x: 226, y: 172, a: 0, c: '#2EE59D' },
    ];
    arrows.forEach((ar) => {
      ctx.save();
      ctx.translate(ar.x, ar.y);
      ctx.rotate(ar.a);
      ctx.fillStyle = ar.c;
      ctx.beginPath();
      ctx.moveTo(-34, -10);
      ctx.lineTo(10, -10);
      ctx.lineTo(10, -24);
      ctx.lineTo(40, 0);
      ctx.lineTo(10, 24);
      ctx.lineTo(10, 10);
      ctx.lineTo(-34, 10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    });
  }
}

export function getImmediateCoverUrl(modeId) {
  const meta = getGameMeta(modeId);
  if (meta.coverUrl) return meta.coverUrl;
  if (coverMemoryMap.has(modeId)) return coverMemoryMap.get(modeId);
  // Synchronously generate once so every game card shows a crisp logo on first paint
  try {
    const canvas = document.createElement('canvas');
    drawBespokeArtwork(canvas, modeId);
    let dataUrl = '';
    try {
      dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    } catch (_e) {
      dataUrl = canvas.toDataURL('image/png');
    }
    if (dataUrl && dataUrl.startsWith('data:image/')) {
      coverMemoryMap.set(modeId, dataUrl);
      const cacheKey = `cover_v${ARTWORK_VERSION}_${modeId}`;
      dbCache.setCachedAsset(cacheKey, dataUrl, ARTWORK_VERSION).catch(() => {});
      return dataUrl;
    }
  } catch (_err) {
    // Fallback to async path
  }
  return null;
}

export async function getOrCreateCoverUrl(modeId) {
  const meta = getGameMeta(modeId);
  if (meta.coverUrl) return meta.coverUrl;
  if (coverMemoryMap.has(modeId)) return coverMemoryMap.get(modeId);

  if (pendingRenders.has(modeId)) {
    return pendingRenders.get(modeId);
  }

  const job = (async () => {
    const cacheKey = `cover_v${ARTWORK_VERSION}_${modeId}`;
    const cached = await dbCache.getCachedAsset(cacheKey);
    if (cached && typeof cached === 'string' && cached.startsWith('data:image/')) {
      coverMemoryMap.set(modeId, cached);
      return cached;
    }

    const canvas = document.createElement('canvas');
    drawBespokeArtwork(canvas, modeId);
    let dataUrl = '';
    try {
      // Prefer compressed WebP for low memory & fast caching on Android WebView
      dataUrl = canvas.toDataURL('image/webp', 0.82);
      if (!dataUrl.startsWith('data:image/webp')) {
        dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      }
    } catch (_err) {
      dataUrl = canvas.toDataURL('image/png');
    }
    coverMemoryMap.set(modeId, dataUrl);
    await dbCache.setCachedAsset(cacheKey, dataUrl, ARTWORK_VERSION);
    return dataUrl;
  })();

  pendingRenders.set(modeId, job);
  try {
    return await job;
  } finally {
    pendingRenders.delete(modeId);
  }
}

export function hydrateCoverImages(container) {
  if (!container) return;
  const imgs = container.querySelectorAll('img[data-cover-mode]');
  imgs.forEach((img) => {
    const modeId = img.getAttribute('data-cover-mode');
    if (!modeId) return;
    const immediate = getImmediateCoverUrl(modeId);
    if (immediate) {
      img.src = immediate;
      return;
    }
    getOrCreateCoverUrl(modeId).then((url) => {
      if (url && img.getAttribute('data-cover-mode') === modeId) {
        img.src = url;
      }
    });
  });
}

export function clearMemoryCovers() {
  coverMemoryMap.clear();
}
