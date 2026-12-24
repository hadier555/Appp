import {
  getArtifactsForMode,
  getModeById,
  getSkinById,
  ITEM_COLORS,
  TUBE_CAPACITY,
} from '../config.js';
import { storage } from './storage.js';
import { BLOCK_GRID, canPlacePiece } from './blockEngine.js';
import { CANDY_SIZE } from './candyEngine.js';
import { isFlowPairConnected } from './flowEngine.js';
import {
  countFinishedTokens,
  FINISH_TOKEN_COORDS,
  getTokenBoardGridCoord,
  HOME_STRETCH_COORDS,
  LUDO_COLORS,
  SAFE_TRACK_INDICES,
  STAR_ONLY_INDICES,
  TRACK_COORDS,
  YARD_TOKEN_COORDS,
} from './ludoEngine.js';
import { findMergeablePairs2048, get2048Style, GRID_2048 } from './merge2048Engine.js';
import { isPlateAttached, isScrewBlocked } from './screwSolver.js';
import { isTubeComplete } from './solver.js';
import { pointInPolygon, STATE_FACTIONS } from './stateWarEngine.js';
import { AGARIO_CELL_COLORS } from './agarioEngine.js';
import { GUN_MONSTER_TYPES } from './gunBlasterEngine.js';
import { ARROW_DIRS } from './arrowEngine.js';

const BLOCK_COLOR_IDS = [0, 1, 2, 4, 6, 7, 9]; // Red, Orange, Yellow, Green, Cyan, Blue, Purple

export function getBlockColorObj(colorIdx) {
  const mappedId = BLOCK_COLOR_IDS[((colorIdx % BLOCK_COLOR_IDS.length) + BLOCK_COLOR_IDS.length) % BLOCK_COLOR_IDS.length];
  return ITEM_COLORS[mappedId] || ITEM_COLORS[0];
}

export const CANDY_PALETTE = [
  { id: 0, name: 'Strawberry', hex: '#FF1E56', light: '#FF9EBB', dark: '#8F0028', symbol: 'heart' },
  { id: 1, name: 'Tangerine', hex: '#FF6B00', light: '#FFC880', dark: '#9E3200', symbol: 'circle' },
  { id: 2, name: 'Lemon', hex: '#FFE600', light: '#FFFAA8', dark: '#A67800', symbol: 'star' },
  { id: 3, name: 'Mint', hex: '#00FF9D', light: '#A6FFE0', dark: '#007A49', symbol: 'square' },
  { id: 4, name: 'Blueberry', hex: '#00CCFF', light: '#A6EEFF', dark: '#005F99', symbol: 'diamond' },
  { id: 5, name: 'Grape', hex: '#D438FF', light: '#F4AEFF', dark: '#6A079E', symbol: 'hex' },
];

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function roundedRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function drawColorBlindSymbol(ctx, cx, cy, r, colorId, lightBg = false) {
  const color = ITEM_COLORS[colorId] || ITEM_COLORS[0];
  const sym = color.symbol;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = lightBg ? 'rgba(15,23,42,0.85)' : 'rgba(255,255,255,0.95)';
  ctx.fillStyle = lightBg ? 'rgba(15,23,42,0.85)' : 'rgba(255,255,255,0.95)';
  ctx.lineWidth = Math.max(1.8, r * 0.17);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const s = r * 0.44;
  ctx.beginPath();
  switch (sym) {
    case 'circle':
      ctx.arc(0, 0, s * 0.78, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'triangle':
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.9, s * 0.75);
      ctx.lineTo(-s * 0.9, s * 0.75);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'star': {
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? s : s * 0.42;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'diamond':
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.8, 0);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.8, 0);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'cross':
      ctx.moveTo(-s * 0.75, 0);
      ctx.lineTo(s * 0.75, 0);
      ctx.moveTo(0, -s * 0.75);
      ctx.lineTo(0, s * 0.75);
      ctx.stroke();
      break;
    case 'square':
      ctx.rect(-s * 0.7, -s * 0.7, s * 1.4, s * 1.4);
      ctx.stroke();
      break;
    case 'ring':
      ctx.arc(0, 0, s * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'chevron':
      ctx.moveTo(-s * 0.8, s * 0.35);
      ctx.lineTo(0, -s * 0.5);
      ctx.lineTo(s * 0.8, s * 0.35);
      ctx.stroke();
      break;
    case 'hex': {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        if (i === 0) ctx.moveTo(Math.cos(a) * s * 0.85, Math.sin(a) * s * 0.85);
        else ctx.lineTo(Math.cos(a) * s * 0.85, Math.sin(a) * s * 0.85);
      }
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'wave':
      ctx.moveTo(-s * 0.9, 0);
      ctx.quadraticCurveTo(-s * 0.45, -s * 0.75, 0, 0);
      ctx.quadraticCurveTo(s * 0.45, s * 0.75, s * 0.9, 0);
      ctx.stroke();
      break;
    case 'dots':
      ctx.arc(-s * 0.45, 0, s * 0.25, 0, Math.PI * 2);
      ctx.arc(s * 0.45, 0, s * 0.25, 0, Math.PI * 2);
      ctx.fill();
      break;
    default:
      ctx.moveTo(-s * 0.7, s * 0.7);
      ctx.lineTo(s * 0.7, -s * 0.7);
      ctx.stroke();
      break;
  }
  ctx.restore();
}

// Offscreen sprite cache for ultra-fast, studio-grade 3D balls/gems/orbs/coins/screws at 60fps
const SPRITE_CACHE = new Map();
const MAX_SPRITE_CACHE = 420;

function getOrBuildItemSprite(skinId, colorId, revealed, r, dpr, colorBlind) {
  const qR = Math.max(8, Math.round(r * 2) / 2);
  const key = `${skinId}|${revealed ? colorId : 'q'}|${qR}|${dpr}|${colorBlind ? 1 : 0}`;
  const hit = SPRITE_CACHE.get(key);
  if (hit) return hit;

  if (SPRITE_CACHE.size > MAX_SPRITE_CACHE) {
    SPRITE_CACHE.clear();
  }

  const pad = Math.ceil(qR * 0.35);
  const logicalSize = (qR + pad) * 2;
  const c = document.createElement('canvas');
  c.width = Math.ceil(logicalSize * dpr);
  c.height = Math.ceil(logicalSize * dpr);
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.save();
  ctx.translate(logicalSize / 2, logicalSize / 2);
  paintDetailedItem(ctx, qR, skinId, colorId, revealed, colorBlind);
  ctx.restore();

  const entry = { canvas: c, logicalSize };
  SPRITE_CACHE.set(key, entry);
  return entry;
}

function drawCandyShapePath(ctx, color, r) {
  ctx.beginPath();
  if (color === 0) {
    // Heart / Strawberry gem
    ctx.moveTo(0, r * 0.88);
    ctx.bezierCurveTo(-r * 1.15, r * 0.25, -r * 1.05, -r * 0.85, 0, -r * 0.34);
    ctx.bezierCurveTo(r * 1.05, -r * 0.85, r * 1.15, r * 0.25, 0, r * 0.88);
    ctx.closePath();
  } else if (color === 1) {
    // Glossy Tangerine Oval
    ctx.ellipse(0, 0, r * 0.96, r * 0.88, 0, 0, Math.PI * 2);
  } else if (color === 2) {
    // Rounded Star Candy
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r * 1.02 : r * 0.54;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
  } else if (color === 3) {
    // Mint Cushion Square
    const s = r * 0.86;
    roundedRectPath(ctx, -s, -s, s * 2, s * 2, r * 0.44);
  } else if (color === 4) {
    // Blueberry Faceted Diamond Drop
    ctx.moveTo(0, -r * 0.98);
    ctx.quadraticCurveTo(r * 0.95, -r * 0.15, 0, r * 0.98);
    ctx.quadraticCurveTo(-r * 0.95, -r * 0.15, 0, -r * 0.98);
    ctx.closePath();
  } else {
    // Grape Hexagon
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 3;
      const px = Math.cos(a) * r * 0.96;
      const py = Math.sin(a) * r * 0.96;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
}

function getOrBuildCandySprite(skinId, color, r, dpr, colorBlind) {
  const qR = Math.max(8, Math.round(r * 2) / 2);
  const key = `candy|${skinId}|${color}|${qR}|${dpr}|${colorBlind ? 1 : 0}`;
  const hit = SPRITE_CACHE.get(key);
  if (hit) return hit;

  if (SPRITE_CACHE.size > MAX_SPRITE_CACHE) {
    SPRITE_CACHE.clear();
  }

  const pad = Math.ceil(qR * 0.36);
  const logicalSize = (qR + pad) * 2;
  const c = document.createElement('canvas');
  c.width = Math.ceil(logicalSize * dpr);
  c.height = Math.ceil(logicalSize * dpr);
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.save();
  ctx.translate(logicalSize / 2, logicalSize / 2);

  if (color === -1) {
    // Chocolate Rainbow Color Bomb!
    const bg = ctx.createRadialGradient(-qR * 0.28, -qR * 0.28, qR * 0.08, 0, 0, qR * 0.96);
    bg.addColorStop(0, '#784830');
    bg.addColorStop(0.55, '#3C1E12');
    bg.addColorStop(1, '#1A0A05');
    ctx.beginPath();
    ctx.arc(0, 0, qR * 0.96, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, qR * 0.08);
    ctx.strokeStyle = 'rgba(255,215,130,0.68)';
    ctx.stroke();

    // Bright rainbow sprinkles
    const sprinkles = [
      [-0.42, -0.32, '#FF3B5C', 0.4],
      [0.32, -0.45, '#FFD60A', -0.5],
      [0.48, 0.12, '#22C55E', 0.9],
      [-0.48, 0.24, '#3B82F6', -0.7],
      [0.04, 0.48, '#A855F7', 0.2],
      [-0.08, -0.05, '#22D3EE', -0.3],
      [0.18, 0.15, '#FF8400', 0.8],
      [-0.22, 0.44, '#FFFFFF', -0.2],
    ];
    for (const [sx, sy, scol, ang] of sprinkles) {
      ctx.save();
      ctx.translate(sx * qR, sy * qR);
      ctx.rotate(ang);
      roundedRectPath(ctx, -qR * 0.16, -qR * 0.065, qR * 0.32, qR * 0.13, qR * 0.06);
      ctx.fillStyle = scol;
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.ellipse(-qR * 0.3, -qR * 0.36, qR * 0.28, qR * 0.13, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.fill();
  } else {
    const pal = CANDY_PALETTE[color] || CANDY_PALETTE[0];
    // Soft ambient shadow
    ctx.save();
    ctx.translate(0, qR * 0.08);
    drawCandyShapePath(ctx, color, qR);
    ctx.fillStyle = 'rgba(12, 22, 68, 0.16)';
    ctx.fill();
    ctx.restore();

    // Main candy body with 3D deep jelly gradient
    drawCandyShapePath(ctx, color, qR);
    const grad = ctx.createRadialGradient(-qR * 0.28, -qR * 0.3, qR * 0.05, 0, 0, qR * 1.08);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.18, pal.light);
    grad.addColorStop(0.55, pal.hex);
    grad.addColorStop(1, pal.dark);
    ctx.fillStyle = grad;
    ctx.fill();

    // Inner faceted crystal sheen
    ctx.save();
    drawCandyShapePath(ctx, color, qR * 0.64);
    ctx.fillStyle = skinId === 'candy_cobalt' ? 'rgba(200, 248, 255, 0.24)' : 'rgba(255, 255, 255, 0.2)';
    ctx.fill();
    ctx.restore();

    drawCandyShapePath(ctx, color, qR);
    ctx.lineWidth = Math.max(1.5, qR * 0.085);
    ctx.strokeStyle =
      skinId === 'candy_choco' || skinId === 'candy_celestial'
        ? 'rgba(255, 230, 130, 0.85)'
        : skinId === 'candy_cobalt'
        ? 'rgba(0, 245, 255, 0.88)'
        : skinId === 'candy_royal_berry'
        ? 'rgba(255, 110, 160, 0.9)'
        : 'rgba(255, 255, 255, 0.78)';
    ctx.stroke();

    // Dual specular jelly shines
    ctx.beginPath();
    ctx.ellipse(-qR * 0.26, -qR * 0.36, qR * 0.32, qR * 0.14, -0.45, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(qR * 0.34, qR * 0.34, qR * 0.09, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fill();

    if (colorBlind) {
      drawColorBlindSymbol(ctx, 0, qR * 0.04, qR * 0.8, color, color === 2);
    }
  }

  ctx.restore();
  const entry = { canvas: c, logicalSize };
  SPRITE_CACHE.set(key, entry);
  return entry;
}

function getOrBuildBlockTileSprite(skinId, colorIdx, cellSize, dpr, colorBlind) {
  const qSize = Math.max(12, Math.round(cellSize));
  const key = `blk3d|${skinId}|${colorIdx}|${qSize}|${dpr}|${colorBlind ? 1 : 0}`;
  const hit = SPRITE_CACHE.get(key);
  if (hit) return hit;

  if (SPRITE_CACHE.size > MAX_SPRITE_CACHE) {
    SPRITE_CACHE.clear();
  }

  const c = document.createElement('canvas');
  c.width = Math.ceil(qSize * dpr);
  c.height = Math.ceil(qSize * dpr);
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const col = getBlockColorObj(colorIdx);
  const pad = Math.max(1.5, qSize * 0.055);
  const depth = Math.max(2.5, qSize * 0.11);
  const s = qSize - pad * 2 - depth * 0.45;
  const r = Math.max(4, qSize * 0.19);
  const fx = pad;
  const fy = pad;

  // Soft ambient shadow under cube
  roundedRectPath(ctx, fx + depth * 0.4, fy + depth * 0.72, s, s, r);
  ctx.fillStyle = 'rgba(10, 22, 68, 0.16)';
  ctx.fill();

  // 3D Extruded Bottom/Right Cube Depth Shell
  roundedRectPath(ctx, fx + depth * 0.35, fy + depth * 0.48, s, s, r);
  ctx.fillStyle = col.dark;
  ctx.fill();
  ctx.lineWidth = Math.max(1, qSize * 0.03);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.stroke();

  // Main Luminous Front Cube Face
  roundedRectPath(ctx, fx, fy, s, s, r);
  const bodyGrad = ctx.createLinearGradient(fx, fy, fx + s, fy + s);
  bodyGrad.addColorStop(0, col.light);
  bodyGrad.addColorStop(0.42, col.hex);
  bodyGrad.addColorStop(1, col.dark);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Top & Left Bright 3D Bevel Rim
  ctx.save();
  roundedRectPath(ctx, fx, fy, s, s, r);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.beginPath();
  ctx.moveTo(fx, fy);
  ctx.lineTo(fx + s, fy);
  ctx.lineTo(fx + s * 0.78, fy + s * 0.22);
  ctx.lineTo(fx + s * 0.22, fy + s * 0.22);
  ctx.lineTo(fx + s * 0.22, fy + s * 0.78);
  ctx.lineTo(fx, fy + s);
  ctx.closePath();
  ctx.fill();

  // Bottom & Right Inner Shade Bevel
  ctx.fillStyle = 'rgba(12, 22, 68, 0.14)';
  ctx.beginPath();
  ctx.moveTo(fx + s, fy + s);
  ctx.lineTo(fx, fy + s);
  ctx.lineTo(fx + s * 0.22, fy + s * 0.78);
  ctx.lineTo(fx + s * 0.78, fy + s * 0.78);
  ctx.lineTo(fx + s * 0.78, fy + s * 0.22);
  ctx.lineTo(fx + s, fy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Inner Raised Crystal Cube Crown
  const inset = Math.max(3, s * 0.2);
  const innerS = s - inset * 2;
  roundedRectPath(ctx, fx + inset, fy + inset, innerS, innerS, Math.max(2, r * 0.5));
  const innerGrad = ctx.createLinearGradient(fx + inset, fy + inset, fx + s - inset, fy + s - inset);
  innerGrad.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
  innerGrad.addColorStop(0.55, `${col.hex}CC`);
  innerGrad.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
  ctx.fillStyle = innerGrad;
  ctx.fill();
  ctx.lineWidth = Math.max(1, qSize * 0.03);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.stroke();

  // Crisp Luminous Outer Neon Edge
  roundedRectPath(ctx, fx, fy, s, s, r);
  ctx.lineWidth = Math.max(1.4, qSize * 0.05);
  ctx.strokeStyle =
    skinId === 'block_wood' || skinId === 'block_gold_vault' || skinId === 'block_sovereign'
      ? 'rgba(255, 230, 120, 0.92)'
      : skinId === 'block_emerald'
      ? 'rgba(0, 255, 157, 0.92)'
      : skinId === 'block_galaxy' || skinId === 'block_nebula'
      ? 'rgba(224, 140, 255, 0.95)'
      : skinId === 'block_crystal'
      ? 'rgba(186, 230, 253, 0.96)'
      : skinId === 'block_rainbow'
      ? 'rgba(255, 255, 255, 0.96)'
      : 'rgba(255, 255, 255, 0.85)';
  ctx.stroke();

  if (skinId === 'block_crystal') {
    ctx.save();
    roundedRectPath(ctx, fx, fy, s, s, r);
    ctx.clip();
    ctx.fillStyle = 'rgba(224, 247, 255, 0.24)';
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + s, fy);
    ctx.lineTo(fx + s * 0.45, fy + s);
    ctx.lineTo(fx, fy + s * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (skinId === 'block_galaxy') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(fx + s * 0.68, fy + s * 0.34, Math.max(1.2, qSize * 0.04), 0, Math.PI * 2);
    ctx.fill();
  }

  // Holographic Corner Specular Glints
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.ellipse(fx + s * 0.28, fy + s * 0.23, s * 0.17, s * 0.075, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.beginPath();
  ctx.arc(fx + s * 0.74, fy + s * 0.74, s * 0.055, 0, Math.PI * 2);
  ctx.fill();

  if (colorBlind) {
    drawColorBlindSymbol(ctx, fx + s / 2, fy + s / 2, s * 0.44, col.id, col.id === 2 || col.id === 3);
  }

  const entry = { canvas: c, size: qSize };
  SPRITE_CACHE.set(key, entry);
  return entry;
}

function getOrBuildLudoPawnSprite(skinId, colorId, r, dpr) {
  const qR = Math.max(8, Math.round(r * 2) / 2);
  const key = `ludoPawn|${skinId}|${colorId}|${qR}|${dpr}`;
  const hit = SPRITE_CACHE.get(key);
  if (hit) return hit;

  if (SPRITE_CACHE.size > MAX_SPRITE_CACHE) {
    SPRITE_CACHE.clear();
  }

  const pad = Math.ceil(qR * 0.36);
  const logicalSize = (qR + pad) * 2;
  const c = document.createElement('canvas');
  c.width = Math.ceil(logicalSize * dpr);
  c.height = Math.ceil(logicalSize * dpr);
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const col = LUDO_COLORS[colorId] || LUDO_COLORS[0];
  ctx.save();
  ctx.translate(logicalSize / 2, logicalSize / 2);

  // Drop shadow
  ctx.beginPath();
  ctx.arc(0, qR * 0.16, qR * 0.96, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fill();

  // Outer metallic gold/silver/cobalt-diamond pedestal bezel
  const rimGrad = ctx.createLinearGradient(-qR, -qR, qR, qR);
  if (skinId === 'ludo_classic' || skinId === 'ludo_royal_gold') {
    rimGrad.addColorStop(0, '#FFF5B8');
    rimGrad.addColorStop(0.5, '#FFD426');
    rimGrad.addColorStop(1, '#8C5200');
  } else if (skinId === 'ludo_cobalt' || skinId === 'ludo_celestial') {
    rimGrad.addColorStop(0, '#E0F7FF');
    rimGrad.addColorStop(0.45, skinId === 'ludo_celestial' ? '#00FF9D' : '#00E5FF');
    rimGrad.addColorStop(1, '#1D4ED8');
  } else if (skinId === 'ludo_crimson') {
    rimGrad.addColorStop(0, '#FFE4EE');
    rimGrad.addColorStop(0.5, '#FF1E56');
    rimGrad.addColorStop(1, '#700626');
  } else {
    rimGrad.addColorStop(0, '#FFFFFF');
    rimGrad.addColorStop(0.55, '#CBD5E1');
    rimGrad.addColorStop(1, '#475569');
  }
  ctx.beginPath();
  ctx.arc(0, 0, qR * 0.96, 0, Math.PI * 2);
  ctx.fillStyle = rimGrad;
  ctx.fill();

  // Deep color bevel socket
  ctx.beginPath();
  ctx.arc(0, 0, qR * 0.82, 0, Math.PI * 2);
  ctx.fillStyle = col.dark;
  ctx.fill();

  // Raised luminous 3D jewel crown head
  const domeY = -qR * 0.08;
  const domeR = qR * 0.72;
  const domeGrad = ctx.createRadialGradient(-qR * 0.24, domeY - qR * 0.24, qR * 0.05, 0, domeY, domeR);
  domeGrad.addColorStop(0, '#FFFFFF');
  domeGrad.addColorStop(0.24, col.light);
  domeGrad.addColorStop(0.65, col.hex);
  domeGrad.addColorStop(1, col.dark);
  ctx.beginPath();
  ctx.arc(0, domeY, domeR, 0, Math.PI * 2);
  ctx.fillStyle = domeGrad;
  ctx.fill();

  ctx.lineWidth = Math.max(1.1, qR * 0.06);
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.stroke();

  // Center 4-point star gem emblem
  const sr = domeR * 0.44;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? sr : sr * 0.36;
    const a = -Math.PI / 2 + (i * Math.PI) / 4;
    const px = Math.cos(a) * rad;
    const py = domeY + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fill();

  // Specular top-left highlight
  ctx.beginPath();
  ctx.ellipse(-qR * 0.25, domeY - qR * 0.3, qR * 0.22, qR * 0.1, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fill();

  ctx.restore();
  const entry = { canvas: c, logicalSize };
  SPRITE_CACHE.set(key, entry);
  return entry;
}

function getOrBuild2048Sprite(skinId, val, cellSize, dpr) {
  const qSize = Math.max(20, Math.round(cellSize));
  const key = `c2048|${skinId}|${val}|${qSize}|${dpr}`;
  const hit = SPRITE_CACHE.get(key);
  if (hit) return hit;

  if (SPRITE_CACHE.size > MAX_SPRITE_CACHE) {
    SPRITE_CACHE.clear();
  }

  const c = document.createElement('canvas');
  c.width = Math.ceil(qSize * dpr);
  c.height = Math.ceil(qSize * dpr);
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const st = get2048Style(val);
  const pad = Math.max(2, qSize * 0.055);
  const depth = Math.max(3, qSize * 0.095);
  const s = qSize - pad * 2 - depth * 0.35;
  const r = Math.max(6, qSize * 0.2);
  const fx = pad;
  const fy = pad;

  // Drop shadow
  roundedRectPath(ctx, fx + depth * 0.35, fy + depth * 0.9, s, s, r);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fill();

  // 3D extruded base depth
  roundedRectPath(ctx, fx + depth * 0.25, fy + depth * 0.55, s, s, r);
  ctx.fillStyle = st.dark;
  ctx.fill();

  // Luminous 3D front cube face
  roundedRectPath(ctx, fx, fy, s, s, r);
  const faceGrad = ctx.createLinearGradient(fx, fy, fx + s, fy + s);
  faceGrad.addColorStop(0, st.light);
  faceGrad.addColorStop(0.42, st.hex);
  faceGrad.addColorStop(1, st.dark);
  ctx.fillStyle = faceGrad;
  ctx.fill();

  // Top & left glossy bevel highlight
  ctx.save();
  roundedRectPath(ctx, fx, fy, s, s, r);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.fillRect(fx, fy, s, s * 0.22);
  ctx.restore();

  // Inner faceted glass panel
  const ins = Math.max(4, s * 0.12);
  roundedRectPath(ctx, fx + ins, fy + ins, s - ins * 2, s - ins * 2, Math.max(4, r * 0.65));
  const innerGrad = ctx.createLinearGradient(fx + ins, fy + ins, fx + s - ins, fy + s - ins);
  innerGrad.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
  innerGrad.addColorStop(1, 'rgba(0, 0, 0, 0.14)');
  ctx.fillStyle = innerGrad;
  ctx.fill();

  // Crisp outer bevel border
  roundedRectPath(ctx, fx, fy, s, s, r);
  ctx.lineWidth = Math.max(1.5, qSize * 0.042);
  ctx.strokeStyle =
    skinId === 'cube2048_gold' || skinId === 'cube2048_solar'
      ? 'rgba(255, 232, 130, 0.9)'
      : skinId === 'cube2048_cobalt' || skinId === 'cube2048_diamond'
      ? 'rgba(0, 229, 255, 0.92)'
      : 'rgba(255, 255, 255, 0.72)';
  ctx.stroke();

  // Crisp bold number
  const label = String(val);
  const digits = label.length;
  const fontSize = Math.round(
    digits <= 1 ? s * 0.48 : digits === 2 ? s * 0.42 : digits === 3 ? s * 0.34 : s * 0.27
  );
  ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.fillText(label, fx + s / 2, fy + s / 2 + 1.5);
  ctx.fillStyle = st.text;
  ctx.fillText(label, fx + s / 2, fy + s / 2 + 0.5);

  const entry = { canvas: c, size: qSize };
  SPRITE_CACHE.set(key, entry);
  return entry;
}

function paintDetailedItem(ctx, r, skinId, colorId, revealed, colorBlind) {
  if (!revealed) {
    const grad = ctx.createRadialGradient(-r * 0.28, -r * 0.3, r * 0.08, 0, 0, r);
    if (skinId === 'mystery_galaxy') {
      grad.addColorStop(0, '#5B6FE6');
      grad.addColorStop(0.5, '#252F70');
      grad.addColorStop(1, '#0C1133');
    } else if (skinId === 'mystery_ruby') {
      grad.addColorStop(0, '#FF4D79');
      grad.addColorStop(0.52, '#780D36');
      grad.addColorStop(1, '#2D0417');
    } else {
      grad.addColorStop(0, '#6B46B8');
      grad.addColorStop(0.52, '#341B69');
      grad.addColorStop(1, '#14082E');
    }
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.lineWidth = Math.max(1.4, r * 0.08);
    ctx.strokeStyle = skinId === 'mystery_ruby' ? 'rgba(255,212,38,0.55)' : 'rgba(255,255,255,0.28)';
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-r * 0.3, -r * 0.36, r * 0.34, r * 0.16, -0.55, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.26)';
    ctx.fill();

    ctx.fillStyle = skinId === 'mystery_ruby' ? '#FFD426' : '#FFFFFF';
    ctx.font = `900 ${Math.round(r * 1.12)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, r * 0.06);
    return;
  }

  const col = ITEM_COLORS[colorId] || ITEM_COLORS[0];

  if (skinId === 'screw_steel' || skinId === 'screw_timber' || skinId === 'screw_cobalt') {
    // 3D Glossy Hex-Rim Phillips Screw Head
    // Outer metallic collar
    const collarGrad = ctx.createLinearGradient(-r, -r, r, r);
    if (skinId === 'screw_timber') {
      collarGrad.addColorStop(0, '#FFF2B2');
      collarGrad.addColorStop(0.5, '#EAB308');
      collarGrad.addColorStop(1, '#854D0E');
    } else if (skinId === 'screw_cobalt') {
      collarGrad.addColorStop(0, '#E0F7FF');
      collarGrad.addColorStop(0.5, '#38BDF8');
      collarGrad.addColorStop(1, '#1E3A8A');
    } else {
      collarGrad.addColorStop(0, '#F1F5F9');
      collarGrad.addColorStop(0.5, '#94A3B8');
      collarGrad.addColorStop(1, '#334155');
    }
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = collarGrad;
    ctx.fill();

    // Colored anodized head
    const headR = r * 0.82;
    const headGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.05, 0, 0, headR);
    headGrad.addColorStop(0, col.light);
    headGrad.addColorStop(0.55, col.hex);
    headGrad.addColorStop(1, col.dark);
    ctx.beginPath();
    ctx.arc(0, 0, headR, 0, Math.PI * 2);
    ctx.fillStyle = headGrad;
    ctx.fill();

    // Phillips cross slot
    if (!colorBlind) {
      const slotL = headR * 0.52;
      const slotW = Math.max(2.4, headR * 0.26);
      ctx.strokeStyle = 'rgba(10, 15, 30, 0.58)';
      ctx.lineWidth = slotW;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-slotL, 0);
      ctx.lineTo(slotL, 0);
      ctx.moveTo(0, -slotL);
      ctx.lineTo(0, slotL);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = Math.max(1, slotW * 0.35);
      ctx.beginPath();
      ctx.moveTo(-slotL * 0.85, -slotW * 0.25);
      ctx.lineTo(slotL * 0.85, -slotW * 0.25);
      ctx.stroke();
    }

    // Specular rim shine
    ctx.beginPath();
    ctx.ellipse(-r * 0.32, -r * 0.34, r * 0.26, r * 0.12, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.fill();

    if (colorBlind) {
      drawColorBlindSymbol(ctx, 0, 0, r * 0.82, colorId, colorId === 2 || colorId === 3);
    }
    return;
  }

  if (skinId === 'classic_candy') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.save();
    ctx.clip();

    const baseGrad = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.1, 0, 0, r);
    baseGrad.addColorStop(0, col.light);
    baseGrad.addColorStop(0.55, col.hex);
    baseGrad.addColorStop(1, col.dark);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(-r, -r, r * 2, r * 2);

    ctx.strokeStyle = 'rgba(255,255,255,0.52)';
    ctx.lineWidth = r * 0.32;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 1.1, -r * 0.45);
    ctx.quadraticCurveTo(0, -r * 0.92, r * 1.1, -r * 0.22);
    ctx.moveTo(-r * 1.1, r * 0.48);
    ctx.quadraticCurveTo(0, 0.05 * r, r * 1.1, r * 0.68);
    ctx.stroke();

    const rimGrad = ctx.createRadialGradient(0, 0, r * 0.65, 0, 0, r);
    rimGrad.addColorStop(0, 'rgba(0,0,0,0)');
    rimGrad.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = rimGrad;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();

    ctx.beginPath();
    ctx.ellipse(-r * 0.33, -r * 0.36, r * 0.34, r * 0.18, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.fill();
  } else if (skinId === 'mystery_gems' || skinId === 'mystery_ruby') {
    const sides = [6, 8, 5, 4][colorId % 4];
    const rot = colorId % 4 === 3 ? Math.PI / 4 : -Math.PI / 2;
    const gr = r * 0.98;

    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rot + (i * Math.PI * 2) / sides;
      const px = Math.cos(a) * gr;
      const py = Math.sin(a) * gr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    const grad = ctx.createLinearGradient(-gr, -gr, gr, gr);
    grad.addColorStop(0, col.light);
    grad.addColorStop(0.5, col.hex);
    grad.addColorStop(1, col.dark);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.lineWidth = Math.max(1.3, r * 0.08);
    ctx.strokeStyle = skinId === 'mystery_ruby' ? 'rgba(255,212,38,0.86)' : 'rgba(255,255,255,0.65)';
    ctx.stroke();

    const ir = gr * 0.52;
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rot + (i * Math.PI * 2) / sides;
      const px = Math.cos(a) * ir;
      const py = Math.sin(a) * ir;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = skinId === 'mystery_ruby' ? 'rgba(255,220,160,0.34)' : 'rgba(255,255,255,0.28)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    ctx.lineWidth = Math.max(1, r * 0.05);
    ctx.stroke();
  } else if (skinId === 'mystery_galaxy') {
    const halo = ctx.createRadialGradient(0, 0, r * 0.65, 0, 0, r * 1.28);
    halo.addColorStop(0, `${col.hex}66`);
    halo.addColorStop(1, `${col.hex}00`);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.28, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createRadialGradient(-r * 0.28, -r * 0.3, r * 0.08, 0, 0, r * 0.88);
    grad.addColorStop(0, col.light);
    grad.addColorStop(0.55, col.hex);
    grad.addColorStop(1, col.dark);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(-r * 0.28, -r * 0.3, r * 0.26, r * 0.13, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.fill();

    ctx.save();
    ctx.rotate(-0.36);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.12, r * 0.3, 0, 0, Math.PI);
    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = Math.max(1.6, r * 0.11);
    ctx.stroke();
    ctx.restore();
  } else if (skinId === 'timerush_arcade' || skinId === 'timerush_cyber') {
    const aura = ctx.createRadialGradient(0, 0, r * 0.72, 0, 0, r * 1.3);
    aura.addColorStop(0, skinId === 'timerush_cyber' ? 'rgba(0, 229, 255, 0.55)' : `${col.hex}70`);
    aura.addColorStop(1, `${col.hex}00`);
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.3, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.28, r * 0.06, 0, 0, r * 0.94);
    grad.addColorStop(0, col.light);
    grad.addColorStop(0.55, col.hex);
    grad.addColorStop(1, col.dark);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.lineWidth = Math.max(1.4, r * 0.08);
    ctx.strokeStyle = skinId === 'timerush_cyber' ? '#00E5FF' : 'rgba(255,255,255,0.62)';
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-r * 0.3, -r * 0.32, r * 0.3, r * 0.15, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.fill();
  } else if (skinId === 'timerush_gold') {
    const goldGrad = ctx.createLinearGradient(-r, -r, r, r);
    goldGrad.addColorStop(0, '#FFF5B8');
    goldGrad.addColorStop(0.45, '#FFC83D');
    goldGrad.addColorStop(1, '#A66500');
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.97, 0, Math.PI * 2);
    ctx.fillStyle = goldGrad;
    ctx.fill();

    const innerGrad = ctx.createRadialGradient(-r * 0.22, -r * 0.24, r * 0.05, 0, 0, r * 0.74);
    innerGrad.addColorStop(0, col.light);
    innerGrad.addColorStop(0.58, col.hex);
    innerGrad.addColorStop(1, col.dark);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2);
    ctx.fillStyle = innerGrad;
    ctx.fill();
    ctx.lineWidth = Math.max(1.1, r * 0.06);
    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-r * 0.24, -r * 0.26, r * 0.22, r * 0.11, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.fill();
  } else {
    // 3D Glossy Beveled Neon Cube for Colour Slot
    const s = r * 1.72;
    const x0 = -s / 2;
    const y0 = -s / 2 - r * 0.04;
    const cr = Math.max(4, s * 0.24);
    const depth = Math.max(2.2, r * 0.14);

    // Subtle neon outer bloom
    const glow = ctx.createRadialGradient(0, 0, s * 0.25, 0, 0, r * 1.15);
    glow.addColorStop(0, `${col.hex}44`);
    glow.addColorStop(1, `${col.hex}00`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // 3D extruded depth ledge
    roundedRectPath(ctx, x0 + depth * 0.3, y0 + depth, s, s, cr);
    ctx.fillStyle = col.dark;
    ctx.fill();

    // Main front crystal cube body
    roundedRectPath(ctx, x0, y0, s, s, cr);
    const faceGrad = ctx.createLinearGradient(x0, y0, x0 + s, y0 + s);
    faceGrad.addColorStop(0, col.light);
    faceGrad.addColorStop(0.45, col.hex);
    faceGrad.addColorStop(1, col.dark);
    ctx.fillStyle = faceGrad;
    ctx.fill();

    // Top-left bevel highlight & bottom-right shadow
    ctx.save();
    roundedRectPath(ctx, x0, y0, s, s, cr);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.fillRect(x0, y0, s, s * 0.24);
    ctx.fillStyle = `${col.light}66`;
    ctx.fillRect(x0 + s * 0.68, y0 + s * 0.68, s * 0.35, s * 0.35);
    ctx.restore();

    // Inner raised 3D crown facet
    const ins = s * 0.21;
    roundedRectPath(ctx, x0 + ins, y0 + ins, s - ins * 2, s - ins * 2, cr * 0.55);
    const crownGrad = ctx.createLinearGradient(x0 + ins, y0 + ins, x0 + s - ins, y0 + s - ins);
    crownGrad.addColorStop(0, 'rgba(255,255,255,0.48)');
    crownGrad.addColorStop(0.6, 'rgba(255,255,255,0.08)');
    crownGrad.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = crownGrad;
    ctx.fill();

    // Crisp luminous outer rim
    roundedRectPath(ctx, x0, y0, s, s, cr);
    ctx.strokeStyle = skinId === 'classic_emerald' ? 'rgba(158,255,206,0.85)' : 'rgba(255,255,255,0.68)';
    ctx.lineWidth = Math.max(1.2, r * 0.065);
    ctx.stroke();

    // Gloss specular glint
    ctx.beginPath();
    ctx.ellipse(x0 + s * 0.28, y0 + s * 0.23, s * 0.16, s * 0.075, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fill();
  }

  if (colorBlind) {
    drawColorBlindSymbol(ctx, 0, 0, r * 0.85, colorId, colorId === 2 || colorId === 3);
  }
}

function drawItem(ctx, cx, cy, r, colorId, options) {
  const {
    skinId,
    revealed = true,
    flipScaleX = 1,
    colorBlind = false,
    dpr = 1,
    squashX = 1,
    squashY = 1,
    rot = 0,
    alpha = 1,
  } = options;

  const sprite = getOrBuildItemSprite(skinId, colorId, revealed, r, dpr, colorBlind);
  const drawSize = sprite.logicalSize;

  if (flipScaleX !== 1 || squashX !== 1 || squashY !== 1 || rot !== 0 || alpha !== 1) {
    ctx.save();
    if (alpha !== 1) ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    if (rot !== 0) ctx.rotate(rot);
    ctx.scale(Math.max(0.05, Math.abs(flipScaleX)) * squashX, squashY);
    ctx.drawImage(sprite.canvas, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
    ctx.restore();
  } else {
    ctx.drawImage(sprite.canvas, cx - drawSize / 2, cy - drawSize / 2, drawSize, drawSize);
  }
}

function clipTubeInterior(ctx, x, y, w, h, skinId) {
  ctx.beginPath();
  if (skinId === 'classic_candy') {
    const r = w * 0.34;
    ctx.moveTo(x + w * 0.12, y);
    ctx.lineTo(x + w * 0.88, y);
    ctx.quadraticCurveTo(x + w, y + h * 0.08, x + w, y + h * 0.2);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + h * 0.2);
    ctx.quadraticCurveTo(x, y + h * 0.08, x + w * 0.12, y);
  } else if (skinId === 'water_juice') {
    const inset = w * 0.12;
    const br = w * 0.18;
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - inset, y + h - br);
    ctx.quadraticCurveTo(x + w - inset, y + h, x + w - inset - br, y + h);
    ctx.lineTo(x + inset + br, y + h);
    ctx.quadraticCurveTo(x + inset, y + h, x + inset, y + h - br);
    ctx.closePath();
  } else {
    const r = w / 2;
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h - r);
    ctx.arc(x + r, y + h - r, r, 0, Math.PI, false);
    ctx.closePath();
  }
}

function drawTubeShell(ctx, x, y, w, h, options) {
  const {
    skinId,
    isSelected = false,
    isComplete = false,
    isHintSrc = false,
    isHintDst = false,
    accent = '#22D3EE',
    isLightBg = false,
    timeSec = 0,
  } = options;

  ctx.save();

  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h + 8, w * 0.46, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = isLightBg ? 'rgba(15, 23, 42, 0.14)' : 'rgba(0, 0, 0, 0.34)';
  ctx.fill();

  clipTubeInterior(ctx, x, y, w, h, skinId);
  ctx.fillStyle = isLightBg ? 'rgba(255, 255, 255, 0.42)' : 'rgba(255, 255, 255, 0.055)';
  ctx.fill();

  ctx.save();
  clipTubeInterior(ctx, x, y, w, h, skinId);
  ctx.clip();
  ctx.fillStyle = isLightBg ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.11)';
  ctx.fillRect(x + w * 0.12, y, w * 0.12, h);
  ctx.fillStyle = isLightBg ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.045)';
  ctx.fillRect(x + w * 0.8, y, w * 0.06, h);
  ctx.restore();

  clipTubeInterior(ctx, x, y, w, h, skinId);
  let strokeColor = isLightBg ? 'rgba(30, 41, 59, 0.3)' : 'rgba(255, 255, 255, 0.38)';
  let lineW = 2.2;
  let glowColor = null;

  if (skinId === 'timerush_arcade') {
    strokeColor = isSelected ? '#FFC83D' : '#22D3EE';
    glowColor = strokeColor;
    lineW = 2.5;
  } else if (skinId === 'timerush_cyber') {
    strokeColor = isSelected ? '#FFC83D' : '#00E5FF';
    glowColor = '#2979FF';
    lineW = 2.6;
  } else if (skinId === 'timerush_gold') {
    strokeColor = '#FFC83D';
    lineW = 2.6;
  } else if (skinId === 'water_neon' || skinId === 'water_cobalt') {
    strokeColor = isSelected ? '#2EE59D' : (skinId === 'water_cobalt' ? 'rgba(0, 229, 255, 0.78)' : 'rgba(120, 230, 255, 0.6)');
    glowColor = isSelected ? '#2EE59D' : (skinId === 'water_cobalt' ? '#00E5FF' : '#38BDF8');
  } else if (skinId === 'classic_emerald') {
    strokeColor = isSelected ? '#FFD426' : 'rgba(0, 240, 134, 0.72)';
    glowColor = '#00F086';
  } else if (skinId === 'mystery_ruby') {
    strokeColor = isSelected ? '#FFD426' : 'rgba(255, 36, 102, 0.72)';
    glowColor = '#FF2466';
  }

  if (isSelected) {
    strokeColor = '#FFD426';
    glowColor = '#FFD426';
    lineW = 3.2;
  } else if (isHintSrc || isHintDst) {
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 8);
    strokeColor = isHintSrc ? '#FFD426' : '#00F5D4';
    glowColor = strokeColor;
    lineW = 2.6 + pulse * 1.4;
  } else if (isComplete) {
    strokeColor = accent || '#00F5D4';
    glowColor = accent || '#00F5D4';
    lineW = 2.8;
  }

  if (glowColor) {
    ctx.save();
    ctx.globalAlpha = isSelected ? 0.38 : isComplete ? 0.32 : 0.24;
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = lineW + (isSelected ? 7 : isComplete ? 6 : 5);
    ctx.stroke();
    ctx.restore();
  }

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineW;
  ctx.stroke();

  if (skinId !== 'water_juice') {
    const rimPad = skinId === 'classic_candy' ? w * 0.04 : w * 0.09;
    const rimH = Math.max(6, w * 0.13);
    roundedRectPath(
      ctx,
      x - rimPad + (skinId === 'classic_candy' ? w * 0.08 : 0),
      y - rimH * 0.65,
      w + rimPad * 2 - (skinId === 'classic_candy' ? w * 0.16 : 0),
      rimH,
      rimH / 2
    );
    ctx.fillStyle =
      skinId === 'timerush_gold'
        ? '#FFC83D'
        : isLightBg
        ? 'rgba(255,255,255,0.78)'
        : 'rgba(255,255,255,0.22)';
    ctx.fill();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  if (isComplete) {
    const capW = w * 0.78;
    const capH = Math.max(11, w * 0.23);
    const capX = x + (w - capW) / 2;
    const capY = y - capH * 0.85;
    roundedRectPath(ctx, capX, capY, capW, capH, 5);
    ctx.fillStyle = accent || '#FFC83D';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Subtle crisp checkmark on completed cork/cap
    const cx = capX + capW / 2;
    const cy = capY + capH / 2;
    ctx.beginPath();
    ctx.moveTo(cx - capH * 0.24, cy + capH * 0.02);
    ctx.lineTo(cx - capH * 0.04, cy + capH * 0.22);
    ctx.lineTo(cx + capH * 0.28, cy - capH * 0.2);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  ctx.restore();
}

function drawWaterTubeContents(ctx, x, y, w, h, tube, options) {
  const {
    skinId,
    colorBlind,
    timeSec,
    levelOverride = null,
    wobbleAmp = 0,
    isLightBg = false,
  } = options;

  if (!tube.length && !levelOverride) return;

  const usableH = h * 0.84;
  const bottomY = y + h - 3;
  const layerH = usableH / TUBE_CAPACITY;

  ctx.save();
  clipTubeInterior(ctx, x + 2, y + 2, w - 4, h - 4, skinId);
  ctx.clip();

  const units = levelOverride
    ? levelOverride
    : tube.map((c) => ({ colorId: c, amount: 1 }));

  let curY = bottomY;
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    const segH = layerH * u.amount;
    const topY = curY - segH;
    const col = ITEM_COLORS[u.colorId] || ITEM_COLORS[0];
    const isTop = i === units.length - 1;

    ctx.fillStyle = col.hex;
    if (isTop) {
      ctx.beginPath();
      const waveA = Math.max(1.6, wobbleAmp * 5 + (skinId === 'water_juice' ? 2.4 : 1.4));
      const steps = 10;
      ctx.moveTo(x - 2, curY + 2);
      ctx.lineTo(x - 2, topY);
      for (let s = 0; s <= steps; s++) {
        const px = x - 2 + ((w + 4) * s) / steps;
        const py = topY + Math.sin(timeSec * 7.2 + s * 0.8) * waveA;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(x + w + 2, curY + 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(x + w * 0.14, topY, w * 0.16, segH + 2);

      ctx.beginPath();
      for (let s = 0; s <= steps; s++) {
        const px = x - 2 + ((w + 4) * s) / steps;
        const py = topY + Math.sin(timeSec * 7.2 + s * 0.8) * waveA;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.62)';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillRect(x - 2, topY - 1, w + 4, segH + 2);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(x + w * 0.14, topY - 1, w * 0.16, segH + 2);
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.fillRect(x + w * 0.72, topY - 1, w * 0.28, segH + 2);
    }

    if (skinId === 'water_neon' || skinId === 'water_cobalt') {
      ctx.fillStyle = skinId === 'water_cobalt' ? 'rgba(190, 248, 255, 0.5)' : 'rgba(255,255,255,0.38)';
      for (let b = 0; b < 2; b++) {
        const bx = x + w * (0.28 + ((i * 37 + b * 53) % 45) / 100);
        const phase = (timeSec * 0.55 + i * 0.31 + b * 0.47) % 1;
        const by = curY - phase * segH;
        ctx.beginPath();
        ctx.arc(bx, by, 1.8 + (b % 2), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (colorBlind && segH > 10) {
      drawColorBlindSymbol(
        ctx,
        x + w / 2,
        topY + segH / 2,
        Math.min(w * 0.32, segH * 0.45),
        u.colorId,
        isLightBg && (u.colorId === 2 || u.colorId === 3)
      );
    }

    curY = topY;
  }

  ctx.restore();
}

function getBallArcPosition(startX, startY, endX, endY, targetTopY, ballR, t) {
  const arcPeakY = Math.min(startY, targetTopY - ballR * 2.1) - 26;
  const bx = startX + (endX - startX) * easeInOutCubic(t);
  let by;
  if (t < 0.58) {
    const u = t / 0.58;
    const entryY = targetTopY - ballR * 1.1;
    by = (1 - u) * (1 - u) * startY + 2 * (1 - u) * u * arcPeakY + u * u * entryY;
  } else {
    const u = easeOutCubic((t - 0.58) / 0.42);
    const entryY = targetTopY - ballR * 1.1;
    by = entryY + (endY - entryY) * u;
  }
  return { x: bx, y: by };
}

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.width = 360;
    this.height = 500;
    this.dpr = 1;
    this.layouts = [];
    this.lastLayoutCount = -1;
    this.lastLayoutW = 0;
    this.lastLayoutH = 0;
    this.particles = [];
    this.popups = [];
    this.shockwaves = [];
    this.beams = [];
    this.unscrewRipples = [];
    this.cellFlashes = [];
    this.screwMetrics = null;
    this.candyMetrics = null;
    this.blockMetrics = null;
    this.flowMetrics = null;
    this.ludoMetrics = null;
    this.cube2048Metrics = null;
    this.stateWarMetrics = null;
    this.arrowMetrics = null;
    this.reducedMotion = false;
    this.graphicsQuality = 'high';
    this.trailId = 'trail_standard';

    this.bgCacheCanvas = document.createElement('canvas');
    this.bgCacheKey = '';
    this.boardCacheCanvas = document.createElement('canvas');
    this.boardCacheKey = '';

    this.stars = Array.from({ length: 36 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      r: 0.9 + (i % 3) * 0.6,
      phase: i * 0.7,
    }));
  }

  clearEffects() {
    this.particles = [];
    this.popups = [];
    this.shockwaves = [];
    this.beams = [];
    this.unscrewRipples = [];
    this.cellFlashes = [];
    this.lastLayoutCount = -1;
    this.screwMetrics = null;
    this.candyMetrics = null;
    this.blockMetrics = null;
    this.flowMetrics = null;
    this.ludoMetrics = null;
    this.cube2048Metrics = null;
    this.stateWarMetrics = null;
    this.arrowMetrics = null;
  }

  resize() {
    const cw = this.canvas.clientWidth;
    const ch = this.canvas.clientHeight;
    if (!cw || !ch) return;
    const maxDpr = this.performanceMode ? 1 : this.graphicsQuality === 'balanced' ? 1.4 : 1.75;
    this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.width = cw;
    this.height = ch;
    const targetW = Math.round(cw * this.dpr);
    const targetH = Math.round(ch * this.dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
      this.bgCacheKey = '';
      this.boardCacheKey = '';
      this.lastLayoutCount = -1;
      this.screwMetrics = null;
      this.candyMetrics = null;
      this.blockMetrics = null;
      this.flowMetrics = null;
      this.ludoMetrics = null;
      this.cube2048Metrics = null;
      this.stateWarMetrics = null;
      this.arrowMetrics = null;
    }
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  computeLayout(tubeCount) {
    if (
      this.lastLayoutCount === tubeCount &&
      this.lastLayoutW === this.width &&
      this.lastLayoutH === this.height
    ) {
      return this.layouts;
    }

    this.lastLayoutCount = tubeCount;
    this.lastLayoutW = this.width;
    this.lastLayoutH = this.height;

    const w = this.width;
    const h = this.height;
    const twoRows = tubeCount > 6;
    const topCount = twoRows ? Math.ceil(tubeCount / 2) : tubeCount;
    const botCount = twoRows ? tubeCount - topCount : 0;
    const maxPerRow = Math.max(topCount, botCount);

    const sidePad = Math.max(12, w * 0.04);
    const availW = w - sidePad * 2;
    const gapX = Math.max(8, Math.min(20, availW * 0.035));
    const maxTubeW = Math.min(68, (availW - gapX * (maxPerRow - 1)) / maxPerRow);
    const tubeW = Math.max(34, maxTubeW);

    const topSpace = twoRows ? 46 : 64;
    const rowGap = twoRows ? 56 : 0;
    const availH = h - topSpace - 24 - (twoRows ? rowGap : 0);
    const maxTubeH = twoRows ? availH / 2 : Math.min(235, availH * 0.82);
    const tubeH = Math.max(108, Math.min(tubeW * 3.4, maxTubeH));

    const finalW = Math.min(tubeW, tubeH / 2.7);
    const finalH = tubeH;

    const layouts = [];
    const buildRow = (count, rowY) => {
      const rowTotalW = count * finalW + (count - 1) * gapX;
      const startX = (w - rowTotalW) / 2;
      for (let i = 0; i < count; i++) {
        layouts.push({
          x: startX + i * (finalW + gapX),
          y: rowY,
          w: finalW,
          h: finalH,
        });
      }
    };

    if (twoRows) {
      const totalBlockH = finalH * 2 + rowGap;
      const startY = Math.max(46, (h - totalBlockH) / 2 + 10);
      buildRow(topCount, startY);
      buildRow(botCount, startY + finalH + rowGap);
    } else {
      const startY = Math.max(60, (h - finalH) / 2 + 16);
      buildRow(topCount, startY);
    }

    this.layouts = layouts;
    return layouts;
  }

  computeScrewMetrics(bufferMax = 5) {
    const w = this.width;
    const h = this.height;
    const maxW = Math.min(500, w - 24);
    const leftX = (w - maxW) / 2;

    const boxAreaY = 6;
    const boxW = Math.min(138, (maxW - 18) / 2);
    const boxH = 56;
    const boxesStartX = w / 2 - (boxW * 2 + 14) / 2;
    const boxRects = [
      { x: boxesStartX, y: boxAreaY, w: boxW, h: boxH },
      { x: boxesStartX + boxW + 14, y: boxAreaY, w: boxW, h: boxH },
    ];

    const bufY = boxAreaY + boxH + 10;
    const bufH = 42;
    const bufGap = 10;
    const holeR = Math.min(16, (maxW - (bufferMax - 1) * bufGap) / (bufferMax * 2.4));
    const totalBufW = bufferMax * (holeR * 2) + (bufferMax - 1) * bufGap;
    const bufStartX = w / 2 - totalBufW / 2 + holeR;
    const bufferCenters = [];
    for (let i = 0; i < bufferMax; i++) {
      bufferCenters.push({
        cx: bufStartX + i * (holeR * 2 + bufGap),
        cy: bufY + bufH / 2,
        r: holeR,
      });
    }

    const boardTop = bufY + bufH + 10;
    const boardPadBot = 12;
    const boardH = Math.max(200, h - boardTop - boardPadBot);
    const boardW = Math.min(maxW, boardH * 1.05);
    const boardX = (w - boardW) / 2;

    this.screwMetrics = {
      boxRects,
      bufferCenters,
      board: { x: boardX, y: boardTop, w: boardW, h: boardH },
      screwR: Math.max(13, Math.min(20, boardW * 0.052)),
    };
    return this.screwMetrics;
  }

  getScrewAtPoint(px, py, state) {
    const m = this.computeScrewMetrics(state.bufferMax);
    const hitR = Math.max(24, m.screwR * 1.45);
    let bestIdx = -1;
    let bestDist = hitR * hitR;

    for (let i = 0; i < state.screws.length; i++) {
      const s = state.screws[i];
      if (s.removed) continue;
      if (state.activeScrewAnims.some((a) => a.screwId === i)) continue;
      const sx = m.board.x + s.x * m.board.w;
      const sy = m.board.y + s.y * m.board.h;
      const dx = px - sx;
      const dy = py - sy;
      const d2 = dx * dx + dy * dy;
      if (d2 <= bestDist) {
        bestDist = d2;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  getTubeAtPoint(px, py) {
    for (let i = 0; i < this.layouts.length; i++) {
      const l = this.layouts[i];
      const padX = Math.max(6, (48 - l.w) / 2);
      const padTop = 34;
      const padBot = 14;
      if (
        px >= l.x - padX &&
        px <= l.x + l.w + padX &&
        py >= l.y - padTop &&
        py <= l.y + l.h + padBot
      ) {
        return i;
      }
    }
    return -1;
  }

  getBallSlotCenter(layout, slotIndex) {
    const ballR = Math.min(layout.w * 0.39, (layout.h * 0.84) / (TUBE_CAPACITY * 2.15));
    const slotStep = (layout.h * 0.84) / TUBE_CAPACITY;
    const bottomY = layout.y + layout.h - 6;
    const cy = bottomY - slotStep * slotIndex - ballR * 1.05;
    return { cx: layout.x + layout.w / 2, cy, r: ballR };
  }

  spawnSparkles(x, y, colorHex, count = 18) {
    const MAX_PARTICLES = 90;
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.splice(0, Math.min(this.particles.length, count));
    }
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 60 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
        r: 2.5 + Math.random() * 3.5,
        color: i % 2 === 0 ? '#FFC83D' : colorHex || '#FFFFFF',
      });
    }
  }

  spawnPopup(x, y, text, color = '#FFC83D') {
    this.popups.push({
      x,
      y,
      text,
      color,
      life: 0,
      maxLife: 1.05,
    });
  }

  spawnShockwave(x, y, color = '#FFC83D', maxR = 72) {
    this.shockwaves.push({
      x,
      y,
      color,
      maxR,
      life: 0,
      maxLife: 0.36,
    });
  }

  spawnBeam(x1, y1, x2, y2, color = '#FFFFFF') {
    this.beams.push({
      x1,
      y1,
      x2,
      y2,
      color,
      life: 0,
      maxLife: 0.32,
    });
  }

  spawnUnscrewRipple(x, y, color = '#FFC83D') {
    this.unscrewRipples.push({
      x,
      y,
      color,
      life: 0,
      maxLife: 0.38,
    });
  }

  spawnCellFlash(x, y, size, color = '#FFFFFF') {
    this.cellFlashes.push({
      x,
      y,
      size,
      color,
      life: 0,
      maxLife: 0.26,
    });
  }

  ensureBgCache(skin) {
    const w = this.width;
    const h = this.height;
    const key = `${skin.id}|${w}|${h}|${this.dpr}`;
    if (this.bgCacheKey === key) return;
    this.bgCacheKey = key;

    const bc = this.bgCacheCanvas;
    bc.width = Math.round(w * this.dpr);
    bc.height = Math.round(h * this.dpr);
    const bctx = bc.getContext('2d');
    bctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const grad = bctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, skin.bgTop);
    grad.addColorStop(1, skin.bgBottom);
    bctx.fillStyle = grad;
    bctx.fillRect(0, 0, w, h);

    if (skin.id === 'timerush_arcade' || skin.id === 'timerush_cyber') {
      const sunGrad = bctx.createRadialGradient(w * 0.5, h * 0.36, 10, w * 0.5, h * 0.36, w * 0.65);
      if (skin.id === 'timerush_cyber') {
        sunGrad.addColorStop(0, 'rgba(0, 229, 255, 0.36)');
        sunGrad.addColorStop(0.45, 'rgba(41, 121, 255, 0.2)');
        sunGrad.addColorStop(1, 'rgba(3, 11, 40, 0)');
      } else {
        sunGrad.addColorStop(0, 'rgba(255, 46, 147, 0.34)');
        sunGrad.addColorStop(0.45, 'rgba(139, 92, 246, 0.16)');
        sunGrad.addColorStop(1, 'rgba(19, 7, 43, 0)');
      }
      bctx.fillStyle = sunGrad;
      bctx.fillRect(0, 0, w, h);

      bctx.strokeStyle = skin.id === 'timerush_cyber' ? 'rgba(0, 229, 255, 0.22)' : 'rgba(0, 245, 212, 0.16)';
      bctx.lineWidth = 1;
      const horizonY = h * 0.55;
      for (let i = -6; i <= 6; i++) {
        bctx.beginPath();
        bctx.moveTo(w * 0.5 + i * 22, horizonY);
        bctx.lineTo(w * 0.5 + i * 110, h);
        bctx.stroke();
      }
      for (let r = 0; r < 8; r++) {
        const gy = horizonY + Math.pow(r / 8, 1.8) * (h - horizonY);
        bctx.beginPath();
        bctx.moveTo(0, gy);
        bctx.lineTo(w, gy);
        bctx.stroke();
      }
    } else {
      const blobs = [
        { x: 0.16, y: 0.2, r: 0.52, c: skin.isLight ? 'rgba(255,255,255,0.58)' : `${skin.accent}33` },
        { x: 0.84, y: 0.76, r: 0.54, c: skin.isLight ? 'rgba(255,255,255,0.46)' : 'rgba(122, 92, 255, 0.25)' },
        { x: 0.5, y: 0.45, r: 0.42, c: skin.isLight ? 'rgba(255,255,255,0.22)' : 'rgba(0, 245, 233, 0.12)' },
      ];
      for (const b of blobs) {
        const bx = b.x * w;
        const by = b.y * h;
        const br = b.r * Math.max(w, h);
        const rg = bctx.createRadialGradient(bx, by, 0, bx, by, br);
        rg.addColorStop(0, b.c);
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        bctx.fillStyle = rg;
        bctx.fillRect(0, 0, w, h);
      }

      if (!skin.isLight) {
        bctx.fillStyle = 'rgba(255, 255, 255, 0.042)';
        const step = 26;
        for (let gx = step; gx < w; gx += step) {
          for (let gy = step; gy < h; gy += step) {
            bctx.fillRect(gx, gy, 1.6, 1.6);
          }
        }
      }
    }
  }

  drawCanvasArtifactGlyph(ctx, cx, cy, r, shape, hex, secondary) {
    ctx.save();
    ctx.translate(cx, cy);
    const grad = ctx.createLinearGradient(-r, -r, r, r);
    grad.addColorStop(0, hex || '#00F5E9');
    grad.addColorStop(1, secondary || '#7A5CFF');
    ctx.fillStyle = grad;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = Math.max(1.2, r * 0.14);
    ctx.lineJoin = 'round';

    ctx.beginPath();
    if (shape === 'prism') {
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.9, -r * 0.25);
      ctx.lineTo(r * 0.56, r * 0.92);
      ctx.lineTo(-r * 0.56, r * 0.92);
      ctx.lineTo(-r * 0.9, -r * 0.25);
      ctx.closePath();
    } else if (shape === 'flask') {
      ctx.moveTo(-r * 0.28, -r * 0.9);
      ctx.lineTo(r * 0.28, -r * 0.9);
      ctx.lineTo(r * 0.28, -r * 0.35);
      ctx.lineTo(r * 0.88, r * 0.65);
      ctx.lineTo(r * 0.58, r * 0.95);
      ctx.lineTo(-r * 0.58, r * 0.95);
      ctx.lineTo(-r * 0.88, r * 0.65);
      ctx.lineTo(-r * 0.28, -r * 0.35);
      ctx.closePath();
    } else if (shape === 'crown') {
      ctx.moveTo(-r * 0.88, r * 0.62);
      ctx.lineTo(-r * 0.72, -r * 0.45);
      ctx.lineTo(-r * 0.3, r * 0.08);
      ctx.lineTo(0, -r * 0.75);
      ctx.lineTo(r * 0.3, r * 0.08);
      ctx.lineTo(r * 0.72, -r * 0.45);
      ctx.lineTo(r * 0.88, r * 0.62);
      ctx.closePath();
    } else if (shape === 'shield') {
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.85, -r * 0.55);
      ctx.lineTo(r * 0.75, r * 0.25);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.75, r * 0.25);
      ctx.lineTo(-r * 0.85, -r * 0.55);
      ctx.closePath();
    } else if (shape === 'bolt') {
      ctx.moveTo(r * 0.15, -r);
      ctx.lineTo(-r * 0.65, r * 0.1);
      ctx.lineTo(-r * 0.05, r * 0.1);
      ctx.lineTo(-r * 0.2, r);
      ctx.lineTo(r * 0.68, -r * 0.12);
      ctx.lineTo(r * 0.05, -r * 0.12);
      ctx.closePath();
    } else if (shape === 'star') {
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.46;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
    } else if (shape === 'gear') {
      for (let i = 0; i < 12; i++) {
        const rad = i % 2 === 0 ? r : r * 0.7;
        const a = (i * Math.PI) / 6;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
    } else if (shape === 'arrow') {
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.82, -r * 0.08);
      ctx.lineTo(r * 0.34, -r * 0.08);
      ctx.lineTo(r * 0.34, r * 0.9);
      ctx.lineTo(-r * 0.34, r * 0.9);
      ctx.lineTo(-r * 0.34, -r * 0.08);
      ctx.lineTo(-r * 0.82, -r * 0.08);
      ctx.closePath();
    } else if (shape === 'orb' || shape === 'compass') {
      ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
    } else {
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 3;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();

    if (shape === 'compass') {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.56);
      ctx.lineTo(r * 0.2, 0);
      ctx.lineTo(0, r * 0.56);
      ctx.lineTo(-r * 0.2, 0);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
    } else if (shape === 'gear') {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(5, 8, 28, 0.82)';
      ctx.fill();
    }
    ctx.restore();
  }

  drawModeVisualArtifacts(ctx, w, h, skin, timeSec, modeId) {
    const t = this.reducedMotion ? 0 : timeSec;
    const isHigh = this.graphicsQuality !== 'balanced';
    const accent = skin.accent || '#00F5E9';
    const light = Boolean(skin.isLight);
    const strokeMain = light ? 'rgba(15, 23, 42, 0.14)' : accent;
    const strokeAlpha = light ? 0.16 : 0.17;

    ctx.save();

    // Precision HUD corner laser brackets on every arena frame
    const bLen = Math.min(24, w * 0.06);
    const mPad = 10;
    ctx.strokeStyle = strokeMain;
    ctx.globalAlpha = light ? 0.18 : 0.24;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(mPad, mPad + bLen); ctx.lineTo(mPad, mPad); ctx.lineTo(mPad + bLen, mPad);
    ctx.moveTo(w - mPad - bLen, mPad); ctx.lineTo(w - mPad, mPad); ctx.lineTo(w - mPad, mPad + bLen);
    ctx.moveTo(mPad, h - mPad - bLen); ctx.lineTo(mPad, h - mPad); ctx.lineTo(mPad + bLen, h - mPad);
    ctx.moveTo(w - mPad - bLen, h - mPad); ctx.lineTo(w - mPad, h - mPad); ctx.lineTo(w - mPad, h - mPad - bLen);
    ctx.stroke();

    // Bespoke World Architectural Artifacts per Mode
    ctx.globalAlpha = strokeAlpha;
    ctx.strokeStyle = strokeMain;
    ctx.fillStyle = strokeMain;
    ctx.lineWidth = 1.4;

    if (modeId === 'classic' || modeId === 'blocks' || modeId === 'cube2048') {
      // Floating isometric wireframe prisms & holographic voxel artifacts
      const spots = [
        [0.1, 0.16, 18, 0.35],
        [0.9, 0.18, 22, -0.4],
        [0.08, 0.82, 20, -0.25],
        [0.91, 0.84, 16, 0.5],
      ];
      for (let i = 0; i < (isHigh ? spots.length : 2); i++) {
        const [rx, ry, sz, spd] = spots[i];
        const px = w * rx;
        const py = h * ry + Math.sin(t * 1.4 + i * 1.7) * 6;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(t * spd + i * 0.7);
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          if (k === 0) ctx.moveTo(Math.cos(a) * sz, Math.sin(a) * sz);
          else ctx.lineTo(Math.cos(a) * sz, Math.sin(a) * sz);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(0, -sz);
        ctx.moveTo(0, 0); ctx.lineTo(sz * 0.86, sz * 0.5);
        ctx.moveTo(0, 0); ctx.lineTo(-sz * 0.86, sz * 0.5);
        ctx.stroke();
        ctx.restore();
      }
      if (modeId === 'cube2048') {
        ctx.globalAlpha = light ? 0.08 : 0.1;
        ctx.font = '900 18px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('2048', w * 0.16, h * 0.13 + Math.sin(t * 1.2) * 4);
        ctx.fillText('1024', w * 0.84, h * 0.88 - Math.sin(t * 1.2) * 4);
      }
    } else if (modeId === 'water' || modeId === 'candy') {
      // Rising luminous alchemy bubbles / sugar crystal stars
      const count = isHigh ? 8 : 4;
      for (let i = 0; i < count; i++) {
        const bx = w * (0.08 + ((i * 0.13) % 0.86));
        const by = ((h * (1 - ((i * 0.17 + t * 0.04) % 1))) + h) % h;
        const br = 6 + (i % 3) * 5;
        ctx.beginPath();
        if (modeId === 'water') {
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(bx - br * 0.3, by - br * 0.3, br * 0.22, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.moveTo(bx, by - br);
          ctx.lineTo(bx + br * 0.7, by);
          ctx.lineTo(bx, by + br);
          ctx.lineTo(bx - br * 0.7, by);
          ctx.closePath();
          ctx.stroke();
        }
      }
    } else if (modeId === 'mystery' || modeId === 'timerush' || modeId === 'screw') {
      // Celestial astrolabe rings / Chrono cogs / Workshop blueprint gears
      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.min(w, h) * 0.44;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * (modeId === 'timerush' ? 0.35 : 0.14));
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, maxR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (isHigh) {
        ctx.rotate(-t * 0.28);
        ctx.beginPath();
        ctx.arc(0, 0, maxR * 0.78, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Corner gears or arcane runes
      const cornerCoords = [[w * 0.11, h * 0.14], [w * 0.89, h * 0.14], [w * 0.11, h * 0.86], [w * 0.89, h * 0.86]];
      for (let i = 0; i < (isHigh ? 4 : 2); i++) {
        const [gx, gy] = cornerCoords[i];
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(t * (i % 2 === 0 ? 0.45 : -0.45));
        const gr = 17;
        ctx.beginPath();
        for (let k = 0; k < 12; k++) {
          const rad = k % 2 === 0 ? gr : gr * 0.72;
          const a = (k * Math.PI) / 6;
          if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
    } else if (modeId === 'flow') {
      // Fiber-optic PCB trace lines & pulsing circuit nodes
      const traces = [
        [[0.04, 0.2], [0.14, 0.2], [0.2, 0.12]],
        [[0.96, 0.22], [0.85, 0.22], [0.79, 0.14]],
        [[0.04, 0.8], [0.15, 0.8], [0.21, 0.88]],
        [[0.96, 0.78], [0.85, 0.78], [0.79, 0.86]],
      ];
      for (const tr of traces) {
        ctx.beginPath();
        tr.forEach(([px, py], idx) => {
          if (idx === 0) ctx.moveTo(w * px, h * py);
          else ctx.lineTo(w * px, h * py);
        });
        ctx.stroke();
        const last = tr[tr.length - 1];
        ctx.beginPath();
        ctx.arc(w * last[0], h * last[1], 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (
      modeId === 'ludo' ||
      modeId === 'statewar' ||
      modeId === 'agario' ||
      modeId === 'barahtani' ||
      modeId === 'teentani'
    ) {
      // Tactical radar rings / Royal arena crests
      const cx = w * 0.5;
      const cy = h * 0.5;
      const baseR = Math.min(w, h) * 0.36;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 1.25, 0, Math.PI * 2);
      ctx.stroke();
      if (modeId === 'statewar' && isHigh) {
        const ang = t * 0.9;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang) * baseR * 1.25, cy + Math.sin(ang) * baseR * 1.25);
        ctx.stroke();
      }
    } else if (modeId === 'gunblaster') {
      // Volumetric spotlights & range azimuth ticks
      const beamG1 = ctx.createLinearGradient(0, 0, w * 0.4, h * 0.65);
      beamG1.addColorStop(0, `${accent}24`);
      beamG1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = beamG1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w * 0.45, h * 0.7);
      ctx.lineTo(w * 0.12, h * 0.7);
      ctx.closePath();
      ctx.fill();
      const beamG2 = ctx.createLinearGradient(w, 0, w * 0.6, h * 0.65);
      beamG2.addColorStop(0, `${accent}24`);
      beamG2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = beamG2;
      ctx.beginPath();
      ctx.moveTo(w, 0);
      ctx.lineTo(w * 0.88, h * 0.7);
      ctx.lineTo(w * 0.55, h * 0.7);
      ctx.closePath();
      ctx.fill();
    } else if (modeId === 'arrows') {
      // Compass rose & precision chevron guides
      const cx = w * 0.5;
      const cy = h * 0.5;
      const r = Math.min(w, h) * 0.42;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.08);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(-6, -r + 8);
        ctx.lineTo(0, -r - 4);
        ctx.lineTo(6, -r + 8);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Subtle Collected World Artifacts Showcase along safe bottom-left/bottom-right or top-edge margin
    const modeArtifacts = getArtifactsForMode(modeId);
    if (modeArtifacts.length > 0 && w >= 240 && h >= 260) {
      const pipR = 7.5;
      const startX = modeId === 'gunblaster' ? 22 : w - 18 - (modeArtifacts.length - 1) * 19;
      const pipY = modeId === 'gunblaster' ? 20 : 18;
      for (let i = 0; i < modeArtifacts.length; i++) {
        const art = modeArtifacts[i];
        const unlocked = storage.isArtifactUnlocked(art.id);
        const px = startX + i * 19;
        const bob = unlocked && !this.reducedMotion ? Math.sin(t * 2.4 + i) * 1.2 : 0;
        ctx.globalAlpha = unlocked ? 0.88 : 0.22;
        ctx.beginPath();
        ctx.arc(px, pipY + bob, pipR + 2.5, 0, Math.PI * 2);
        ctx.fillStyle = light ? 'rgba(255,255,255,0.65)' : 'rgba(6, 10, 28, 0.72)';
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = unlocked ? art.hex : (light ? 'rgba(15,23,42,0.3)' : 'rgba(255,255,255,0.3)');
        ctx.stroke();
        this.drawCanvasArtifactGlyph(
          ctx,
          px,
          pipY + bob,
          pipR * 0.72,
          art.shape,
          unlocked ? art.hex : '#64748B',
          unlocked ? art.secondary : '#334155'
        );
      }
    }

    ctx.restore();
  }

  drawSkinBackground(ctx, w, h, skin, timeSec, modeId = 'classic') {
    this.ensureBgCache(skin);
    ctx.drawImage(this.bgCacheCanvas, 0, 0, w, h);

    if (skin.id === 'mystery_galaxy') {
      for (const s of this.stars) {
        const alpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(timeSec * 2.2 + s.phase));
        ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (!skin.isLight) {
      // Subtle Cobalt aurora drifting motes for smooth, premium atmosphere across all worlds
      ctx.save();
      for (let i = 0; i < 14; i++) {
        const s = this.stars[i];
        const mx = ((s.x + timeSec * 0.012 * (i % 2 === 0 ? 1 : -1)) % 1 + 1) % 1;
        const my = ((s.y - timeSec * 0.015) % 1 + 1) % 1;
        const alpha = 0.1 + 0.14 * (0.5 + 0.5 * Math.sin(timeSec * 1.6 + s.phase));
        ctx.fillStyle = skin.accent || '#00E5FF';
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(mx * w, my * h, s.r * 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (modeId) {
      this.drawModeVisualArtifacts(ctx, w, h, skin, timeSec, modeId);
    }
  }

  updateParticlesAndPopups(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      if (p.life >= p.maxLife) this.particles.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life += dt;
      pop.y -= 36 * dt;
      if (pop.life >= pop.maxLife) this.popups.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].life += dt;
      if (this.shockwaves[i].life >= this.shockwaves[i].maxLife) this.shockwaves.splice(i, 1);
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life += dt;
      if (this.beams[i].life >= this.beams[i].maxLife) this.beams.splice(i, 1);
    }
    for (let i = this.unscrewRipples.length - 1; i >= 0; i--) {
      this.unscrewRipples[i].life += dt;
      if (this.unscrewRipples[i].life >= this.unscrewRipples[i].maxLife) this.unscrewRipples.splice(i, 1);
    }
    for (let i = this.cellFlashes.length - 1; i >= 0; i--) {
      this.cellFlashes[i].life += dt;
      if (this.cellFlashes[i].life >= this.cellFlashes[i].maxLife) this.cellFlashes.splice(i, 1);
    }
  }

  drawParticlesAndPopups(ctx) {
    for (const cf of this.cellFlashes) {
      const p = cf.life / cf.maxLife;
      const scale = 1 + p * 0.22;
      const s = cf.size * scale;
      const off = (s - cf.size) / 2;
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - p) * 0.8);
      roundedRectPath(ctx, cf.x - off, cf.y - off, s, s, Math.max(4, cf.size * 0.2));
      ctx.fillStyle = cf.color;
      ctx.fill();
      ctx.restore();
    }

    for (const sw of this.shockwaves) {
      const p = sw.life / sw.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = Math.max(2, (1 - p) * 6);
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, Math.max(4, sw.maxR * easeOutCubic(p)), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const bm of this.beams) {
      const p = bm.life / bm.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.strokeStyle = bm.color;
      ctx.lineCap = 'round';
      ctx.lineWidth = (1 - p) * 8 + 2;
      ctx.beginPath();
      ctx.moveTo(bm.x1, bm.y1);
      ctx.lineTo(bm.x2, bm.y2);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(1.5, (1 - p) * 3);
      ctx.stroke();
      ctx.restore();
    }

    for (const rp of this.unscrewRipples) {
      const p = rp.life / rp.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 3 * (1 - p);
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, 10 + p * 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const pop of this.popups) {
      const alpha = Math.max(0, 1 - Math.pow(pop.life / pop.maxLife, 1.8));
      const scale = 0.85 + 0.3 * Math.sin(Math.min(1, pop.life * 4) * Math.PI * 0.5);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pop.x, pop.y);
      ctx.scale(scale, scale);
      ctx.font = '900 18px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(10,14,35,0.85)';
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }
  }

  render(state, dt, timeSec) {
    if (state.modeId === 'screw') {
      this.renderScrewMode(state, dt, timeSec);
      return;
    }
    if (state.modeId === 'candy') {
      this.renderCandyMode(state, dt, timeSec);
      return;
    }
    if (state.modeId === 'blocks') {
      this.renderBlockMode(state, dt, timeSec);
      return;
    }
    if (state.modeId === 'flow') {
      this.renderFlowMode(state, dt, timeSec);
      return;
    }
    if (state.modeId === 'ludo') {
      this.renderLudoMode(state, dt, timeSec);
      return;
    }
    if (state.modeId === 'cube2048') {
      this.render2048Mode(state, dt, timeSec);
      return;
    }
    if (state.modeId === 'statewar') {
      this.renderStateWarMode(state, dt, timeSec);
      return;
    }
    if (state.modeId === 'agario') {
      this.renderAgarioMode(state, dt, timeSec);
      return;
    }
    if (state.modeId === 'gunblaster') {
      this.renderGunBlasterMode(state, dt, timeSec);
      return;
    }
    if (state.modeId === 'arrows') {
      this.renderArrowEscapeMode(state, dt, timeSec);
      return;
    }
    if (state.modeId === 'barahtani' || state.modeId === 'teentani') {
      this.renderTaniMode(state, dt, timeSec);
      return;
    }

    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const mode = getModeById(state.modeId);
    const skin = getSkinById(state.modeId, state.skinId);
    const isWater = state.modeId === 'water';

    this.drawSkinBackground(ctx, w, h, skin, timeSec, state.modeId);
    const layouts = this.computeLayout(state.tubes.length);
    this.updateParticlesAndPopups(dt);

    const anim = state.activeAnim;

    for (let i = 0; i < state.tubes.length; i++) {
      const tube = state.tubes[i];
      const base = layouts[i];
      if (!base) continue;

      let tx = base.x;
      let ty = base.y;
      let rot = 0;

      if (state.shakes[i] && state.shakes[i] > 0) {
        const s = state.shakes[i];
        tx += Math.sin(s * 38) * 7 * s;
      }

      if (isWater && state.selectedTube === i && !anim) {
        ty -= 14;
      }

      if (anim && anim.type === 'pour' && anim.from === i) {
        const dstLayout = layouts[anim.to];
        const p = anim.progress;
        const dir = dstLayout.x >= base.x ? 1 : -1;
        const targetX = dstLayout.x + (dir > 0 ? -base.w * 0.55 : dstLayout.w + base.w * 0.55) - base.w / 2;
        const targetY = dstLayout.y - base.h * 0.52;

        let moveT = 0;
        let tiltT = 0;
        if (p < 0.28) {
          moveT = easeOutCubic(p / 0.28);
          tiltT = easeOutCubic(Math.max(0, (p - 0.1) / 0.18));
        } else if (p < 0.78) {
          moveT = 1;
          tiltT = 1;
        } else {
          const ret = easeInOutCubic((p - 0.78) / 0.22);
          moveT = 1 - ret;
          tiltT = 1 - ret;
        }

        tx = base.x + (targetX - base.x) * moveT;
        ty = base.y + (targetY - base.y) * moveT;
        rot = dir * tiltT * 0.68;
      }

      ctx.save();
      if (rot !== 0) {
        const pivotX = tx + base.w / 2;
        const pivotY = ty + base.h * 0.2;
        ctx.translate(pivotX, pivotY);
        ctx.rotate(rot);
        ctx.translate(-pivotX, -pivotY);
      }

      if (isWater) {
        let levelOverride = null;
        let wobbleAmp = 0;
        if (anim && anim.type === 'pour') {
          const pourT = Math.max(0, Math.min(1, (anim.progress - 0.28) / 0.5));
          if (anim.from === i) {
            const keepCount = tube.length - anim.amount;
            const remaining = anim.amount * (1 - pourT);
            levelOverride = [];
            for (let k = 0; k < keepCount; k++) {
              levelOverride.push({ colorId: tube[k], amount: 1 });
            }
            if (remaining > 0.02) {
              levelOverride.push({ colorId: anim.colorId, amount: remaining });
            }
            wobbleAmp = pourT > 0 && pourT < 1 ? 0.75 : 0;
          } else if (anim.to === i) {
            const added = anim.amount * pourT;
            levelOverride = tube.map((c) => ({ colorId: c, amount: 1 }));
            if (added > 0.02) {
              levelOverride.push({ colorId: anim.colorId, amount: added });
            }
            wobbleAmp = pourT > 0 && pourT < 1 ? 1.45 : 0;
          }
        }
        drawWaterTubeContents(ctx, tx, ty, base.w, base.h, tube, {
          skinId: skin.id,
          colorBlind: state.colorBlind,
          timeSec,
          levelOverride,
          wobbleAmp,
          isLightBg: skin.isLight,
        });
      } else {
        for (let slot = 0; slot < tube.length; slot++) {
          const isTop = slot === tube.length - 1;
          if (anim && anim.type === 'ball' && anim.from === i && isTop) continue;

          const center = this.getBallSlotCenter(
            { x: tx, y: ty, w: base.w, h: base.h },
            slot
          );
          let cy = center.cy;
          let squashX = 1;
          let squashY = 1;

          if (isTop && state.selectedTube === i && !anim) {
            const liftAmt = easeOutBack(Math.min(1, state.selectAnim));
            const bob = Math.sin(timeSec * 5) * 2.5;
            cy = ty - center.r * 1.25 * liftAmt + bob;
            squashX = 1.04;
            squashY = 1.04;
          } else if (isTop && state.bounces && state.bounces[i] > 0) {
            const b = state.bounces[i];
            const wave = Math.sin(b * Math.PI);
            squashX = 1 + wave * 0.16;
            squashY = 1 - wave * 0.14;
            cy += wave * 2.8;
          }

          const revealed =
            state.modeId !== 'mystery' ||
            (state.revealed[i] && state.revealed[i][slot] !== false);
          const flipKey = `${i}:${slot}`;
          let flipScaleX = 1;
          if (state.flips[flipKey] !== undefined) {
            const fp = state.flips[flipKey];
            flipScaleX = Math.abs(Math.cos(fp * Math.PI));
          }

          drawItem(ctx, center.cx, cy, center.r, tube[slot], {
            skinId: skin.id,
            revealed: fpCheck(revealed, state.flips[flipKey]),
            flipScaleX,
            colorBlind: state.colorBlind,
            dpr: this.dpr,
            squashX,
            squashY,
          });
        }
      }

      const complete = isTubeComplete(tube) && !(anim && anim.to === i);
      drawTubeShell(ctx, tx, ty, base.w, base.h, {
        skinId: skin.id,
        isSelected: state.selectedTube === i,
        isComplete: complete,
        isHintSrc: state.hint && state.hint.from === i,
        isHintDst: state.hint && state.hint.to === i,
        accent: mode.accent,
        isLightBg: skin.isLight,
        timeSec,
      });

      ctx.restore();
    }

    // Enhanced flying ball transfer with glowing motion trail + scale pop!
    if (anim && anim.type === 'ball') {
      const fromL = layouts[anim.from];
      const toL = layouts[anim.to];
      const srcCenter = this.getBallSlotCenter(fromL, Math.max(0, state.tubes[anim.from].length - 1));
      const dstSlot = state.tubes[anim.to].length;
      const dstCenter = this.getBallSlotCenter(toL, dstSlot);

      const startX = srcCenter.cx;
      const startY = fromL.y - srcCenter.r * 1.25;
      const endX = dstCenter.cx;
      const endY = dstCenter.cy;
      const t = anim.progress;

      // Glowing comet trail behind flying ball
      const trailCol = ITEM_COLORS[anim.colorId] || ITEM_COLORS[0];
      for (let k = 5; k >= 1; k--) {
        const tt = Math.max(0, t - k * 0.042);
        const tp = getBallArcPosition(startX, startY, endX, endY, toL.y, dstCenter.r, tt);
        const fade = (1 - k / 6) * 0.42;
        const tr = dstCenter.r * (1 - k * 0.11);
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.fillStyle = trailCol.light;
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, tr, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const pos = getBallArcPosition(startX, startY, endX, endY, toL.y, dstCenter.r, t);
      const scalePop = 1 + Math.sin(t * Math.PI) * 0.18;

      drawItem(ctx, pos.x, pos.y, dstCenter.r, anim.colorId, {
        skinId: skin.id,
        revealed: true,
        colorBlind: state.colorBlind,
        dpr: this.dpr,
        squashX: scalePop,
        squashY: scalePop,
      });
    } else if (anim && anim.type === 'pour') {
      const p = anim.progress;
      if (p >= 0.24 && p <= 0.79) {
        const fromL = layouts[anim.from];
        const toL = layouts[anim.to];
        const dir = toL.x >= fromL.x ? 1 : -1;
        const mouthX = toL.x + toL.w / 2 - dir * fromL.w * 0.14;
        const mouthY = toL.y - fromL.h * 0.22;
        const pourT = Math.max(0, Math.min(1, (p - 0.28) / 0.5));
        const targetFillY =
          toL.y + toL.h - 4 - ((state.tubes[anim.to].length + anim.amount * pourT) * (toL.h * 0.84)) / TUBE_CAPACITY;

        const col = ITEM_COLORS[anim.colorId] || ITEM_COLORS[0];
        ctx.save();
        // Smooth curved stream
        ctx.strokeStyle = col.hex;
        ctx.lineWidth = Math.max(6, toL.w * 0.16);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mouthX, mouthY);
        ctx.quadraticCurveTo(
          toL.x + toL.w / 2,
          (mouthY + targetFillY) * 0.45,
          toL.x + toL.w / 2,
          targetFillY
        );
        ctx.stroke();

        // Animated flow highlight streak inside stream
        ctx.strokeStyle = col.light;
        ctx.lineWidth = Math.max(2.2, toL.w * 0.055);
        ctx.setLineDash([12, 10]);
        ctx.lineDashOffset = -timeSec * 140;
        ctx.stroke();
        ctx.setLineDash([]);

        // Splash droplets at target liquid surface
        for (let d = 0; d < 3; d++) {
          const dp = (timeSec * 4.5 + d * 0.33) % 1;
          const dx = toL.x + toL.w / 2 + (d - 1) * 9 * dp;
          const dy = targetFillY - Math.sin(dp * Math.PI) * 14;
          ctx.fillStyle = col.light;
          ctx.globalAlpha = 1 - dp;
          ctx.beginPath();
          ctx.arc(dx, dy, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    if (state.hint && layouts[state.hint.from] && layouts[state.hint.to]) {
      const a = layouts[state.hint.from];
      const b = layouts[state.hint.to];
      const ax = a.x + a.w / 2;
      const ay = a.y - 16;
      const bx = b.x + b.w / 2;
      const by = b.y - 16;
      const midX = (ax + bx) / 2;
      const midY = Math.min(ay, by) - 34 - Math.sin(timeSec * 6) * 5;

      ctx.save();
      ctx.strokeStyle = '#FFC83D';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.setLineDash([7, 6]);
      ctx.lineDashOffset = -timeSec * 40;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo(midX, midY, bx, by);
      ctx.stroke();

      ctx.setLineDash([]);
      const angle = Math.atan2(by - midY, bx - midX);
      ctx.translate(bx, by);
      ctx.rotate(angle);
      ctx.fillStyle = '#FFC83D';
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(-8, -7);
      ctx.lineTo(-8, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    this.drawParticlesAndPopups(ctx);
  }

  // -------------------------
  // SCREW SORT RENDERER (3D TOOLBOXES, EXTRUDED PLATES & BUFFER DRAIN ANIMS)
  // -------------------------
  renderScrewMode(state, dt, timeSec) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const skin = getSkinById('screw', state.skinId);

    this.drawSkinBackground(ctx, w, h, skin, timeSec, 'screw');
    const m = this.computeScrewMetrics(state.bufferMax);
    this.updateParticlesAndPopups(dt);

    // 1. Draw 3D Beveled Toolboxes at Top
    for (let b = 0; b < m.boxRects.length; b++) {
      const rect = m.boxRects[b];
      const box = state.activeBoxes[b];
      const slide = state.boxSlideAnims && state.boxSlideAnims[b] ? state.boxSlideAnims[b] : 0;
      const scaleAnim = slide > 0 ? 1 + Math.sin(slide * Math.PI) * 0.1 : 1;
      const slideY = slide > 0 ? -slide * 14 : 0;

      ctx.save();
      ctx.translate(rect.x + rect.w / 2, rect.y + rect.h / 2 + slideY);
      ctx.scale(scaleAnim, scaleAnim);
      ctx.translate(-(rect.x + rect.w / 2), -(rect.y + rect.h / 2));

      // Soft drop shadow under toolbox
      roundedRectPath(ctx, rect.x + 2, rect.y + 4, rect.w, rect.h, 15);
      ctx.fillStyle = 'rgba(12, 24, 68, 0.18)';
      ctx.fill();

      roundedRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 15);
      if (box) {
        const col = ITEM_COLORS[box.colorId] || ITEM_COLORS[0];
        const bodyGrad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
        bodyGrad.addColorStop(0, 'rgba(42, 58, 108, 0.96)');
        bodyGrad.addColorStop(1, 'rgba(24, 34, 72, 0.96)');
        ctx.fillStyle = bodyGrad;
        ctx.fill();
        ctx.strokeStyle = col.hex;
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Colored metallic top lid + latch + fill progress meter
        roundedRectPath(ctx, rect.x + 2, rect.y + 2, rect.w - 4, 15, 11);
        const lidGrad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + 16);
        lidGrad.addColorStop(0, col.light);
        lidGrad.addColorStop(0.55, col.hex);
        lidGrad.addColorStop(1, col.dark);
        ctx.fillStyle = lidGrad;
        ctx.fill();

        // Subtle fill bar inside lid
        const barW = Math.max(24, (rect.w - 28) * 0.45);
        roundedRectPath(ctx, rect.x + 10, rect.y + 7, barW, 4, 2);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fill();
        if (box.filled > 0) {
          roundedRectPath(ctx, rect.x + 10, rect.y + 7, barW * (box.filled / 3), 4, 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
        }

        // Center metallic latch notch
        roundedRectPath(ctx, rect.x + rect.w / 2 - 11, rect.y + 13, 22, 6, 3);
        ctx.fillStyle = '#E2E8F0';
        ctx.fill();

        // 3 screw sockets inside toolbox
        const slotGap = (rect.w - 22) / 3;
        for (let s = 0; s < 3; s++) {
          const sx = rect.x + 11 + slotGap * (s + 0.5);
          const sy = rect.y + rect.h * 0.66;
          const sr = Math.min(12.5, slotGap * 0.37);

          ctx.beginPath();
          ctx.arc(sx, sy, sr + 1.5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.14)';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(14, 24, 62, 0.36)';
          ctx.fill();

          if (s < box.filled) {
            drawItem(ctx, sx, sy, sr * 0.94, box.colorId, {
              skinId: skin.id,
              revealed: true,
              colorBlind: state.colorBlind,
              dpr: this.dpr,
            });
          }
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Upcoming box queue mini color chips
    if (state.boxQueue.length > 0) {
      ctx.save();
      const previewMax = Math.min(4, state.boxQueue.length);
      const pillW = 64 + previewMax * 12;
      roundedRectPath(ctx, w / 2 - pillW / 2, m.boxRects[0].y + m.boxRects[0].h + 2, pillW, 16, 8);
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fill();

      const startDotX = w / 2 - pillW / 2 + 11;
      const dotY = m.boxRects[0].y + m.boxRects[0].h + 10;
      for (let q = 0; q < previewMax; q++) {
        const qCol = ITEM_COLORS[state.boxQueue[q]] || ITEM_COLORS[0];
        ctx.beginPath();
        ctx.arc(startDotX + q * 11, dotY, 4, 0, Math.PI * 2);
        ctx.fillStyle = qCol.hex;
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.font = '800 10px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`+${state.boxQueue.length} boxes`, startDotX + previewMax * 11 + 2, dotY);
      ctx.restore();
    }

    // 2. Draw Metallic Buffer Holes
    const nearFull = state.buffer.length >= state.bufferMax - 1;
    for (let i = 0; i < m.bufferCenters.length; i++) {
      const bc = m.bufferCenters[i];
      ctx.save();
      ctx.beginPath();
      ctx.arc(bc.cx, bc.cy, bc.r + 2.5, 0, Math.PI * 2);
      ctx.fillStyle = state.bufferShake > 0 ? 'rgba(255,59,92,0.5)' : 'rgba(255,255,255,0.12)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(bc.cx, bc.cy, bc.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(14, 26, 68, 0.34)';
      ctx.fill();
      ctx.strokeStyle =
        state.bufferShake > 0
          ? '#FF3B5C'
          : nearFull && i >= state.buffer.length
          ? 'rgba(255, 190, 60, 0.72)'
          : 'rgba(255,255,255,0.26)';
      ctx.lineWidth = state.bufferShake > 0 ? 2.4 : 1.6;
      ctx.stroke();
      ctx.restore();

      if (i < state.buffer.length) {
        drawItem(ctx, bc.cx, bc.cy, bc.r * 0.92, state.buffer[i], {
          skinId: skin.id,
          revealed: true,
          colorBlind: state.colorBlind,
          dpr: this.dpr,
        });
      }
    }

    // 3. Draw Workshop Pegboard with corner rivets
    const b = m.board;
    ctx.save();
    roundedRectPath(ctx, b.x, b.y, b.w, b.h, 24);
    ctx.fillStyle =
      skin.id === 'screw_timber'
        ? '#3B2313'
        : skin.id === 'screw_cobalt'
        ? '#0A1E4D'
        : '#141D35';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle =
      skin.id === 'screw_timber'
        ? 'rgba(255,200,61,0.42)'
        : skin.id === 'screw_cobalt'
        ? 'rgba(0, 229, 255, 0.56)'
        : 'rgba(148,163,184,0.34)';
    ctx.stroke();

    // Subtle pegboard dot matrix
    ctx.fillStyle =
      skin.id === 'screw_timber'
        ? 'rgba(0,0,0,0.24)'
        : skin.id === 'screw_cobalt'
        ? 'rgba(112, 199, 255, 0.12)'
        : 'rgba(255,255,255,0.065)';
    for (let gx = 1; gx <= 6; gx++) {
      for (let gy = 1; gy <= 6; gy++) {
        ctx.beginPath();
        ctx.arc(b.x + (b.w * gx) / 7, b.y + (b.h * gy) / 7, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Corner decorative rivets
    const rivetOff = 14;
    const rivets = [
      [b.x + rivetOff, b.y + rivetOff],
      [b.x + b.w - rivetOff, b.y + rivetOff],
      [b.x + rivetOff, b.y + b.h - rivetOff],
      [b.x + b.w - rivetOff, b.y + b.h - rivetOff],
    ];
    ctx.fillStyle =
      skin.id === 'screw_timber'
        ? '#C2822E'
        : skin.id === 'screw_cobalt'
        ? '#38BDF8'
        : '#475569';
    for (const [rx, ry] of rivets) {
      ctx.beginPath();
      ctx.arc(rx, ry, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 4. Draw Attached 3D Extruded Plates in layer order (0 -> 1 -> 2)
    const drawPlate = (plate, px, py, pw, ph, ang, alpha = 1) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(px, py);
      ctx.rotate(ang);
      const cr = Math.min(pw, ph) * 0.36;

      // Soft plate shadow
      roundedRectPath(ctx, -pw / 2 + 2, -ph / 2 + 6, pw, ph, cr);
      ctx.fillStyle = 'rgba(12, 24, 68, 0.18)';
      ctx.fill();

      // 3D beveled bottom thickness edge
      roundedRectPath(ctx, -pw / 2, -ph / 2 + 4, pw, ph, cr);
      ctx.fillStyle = 'rgba(20, 34, 78, 0.36)';
      ctx.fill();

      // Main acrylic / painted timber body
      roundedRectPath(ctx, -pw / 2, -ph / 2, pw, ph, cr);
      ctx.fillStyle = plate.tint;
      ctx.globalAlpha = alpha * (skin.id === 'screw_timber' ? 0.94 : 0.82);
      ctx.fill();

      // Inner top specular highlight & subtle wood/brushed grain lines
      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(-pw / 2, -ph / 2, pw, ph * 0.32);
      ctx.strokeStyle = skin.id === 'screw_timber' ? 'rgba(60, 28, 8, 0.16)' : 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1.2;
      for (let g = -1; g <= 1; g++) {
        ctx.beginPath();
        ctx.moveTo(-pw * 0.45, g * ph * 0.2);
        ctx.lineTo(pw * 0.45, g * ph * 0.2);
        ctx.stroke();
      }
      ctx.restore();

      // Crisp edge border
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.62)';
      ctx.stroke();

      ctx.restore();
    };

    const sortedPlates = state.plates.slice().sort((p1, p2) => p1.layer - p2.layer);
    for (const plate of sortedPlates) {
      if (!isPlateAttached(plate, state.screws)) continue;
      drawPlate(
        plate,
        b.x + plate.cx * b.w,
        b.y + plate.cy * b.h,
        plate.w * b.w,
        plate.h * b.h,
        plate.angle,
        1
      );
    }

    // Draw falling detached plates
    for (const fp of state.fallingPlates) {
      drawPlate(fp.plate, fp.x, fp.y, fp.w, fp.h, fp.angle, Math.max(0, 1 - fp.y / (h + 80)));
    }

    // 5. Draw Empty Screw Holes, Eyelets & Active Screws
    for (let i = 0; i < state.screws.length; i++) {
      const s = state.screws[i];
      const sx = b.x + s.x * b.w;
      const sy = b.y + s.y * b.h;

      if (s.removed) {
        ctx.beginPath();
        ctx.arc(sx, sy, m.screwR * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.fill();
        continue;
      }

      if (state.activeScrewAnims.some((a) => a.screwId === i)) continue;

      const blocked = isScrewBlocked(s, state.screws, state.plates);
      const shakeX = state.screwShakes[i] ? Math.sin(state.screwShakes[i] * 38) * 6 * state.screwShakes[i] : 0;

      // Metallic washer eyelet under screw
      ctx.beginPath();
      ctx.arc(sx + shakeX, sy, m.screwR * 1.12, 0, Math.PI * 2);
      ctx.fillStyle = blocked ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.28)';
      ctx.fill();

      // Hint highlight ring
      if (state.hintScrewIdx === i) {
        const pulse = 1 + 0.16 * Math.sin(timeSec * 8);
        ctx.save();
        ctx.strokeStyle = '#FFC83D';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(sx, sy, m.screwR * 1.38 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      drawItem(ctx, sx + shakeX, sy, m.screwR, s.colorId, {
        skinId: skin.id,
        revealed: true,
        colorBlind: state.colorBlind,
        dpr: this.dpr,
        alpha: blocked ? 0.5 : 1,
      });
    }

    // 6. Draw Spinning & Flying Screw Animations (both board->box/buffer AND buffer->box drain!)
    const allFlying = state.visualScrewAnims
      ? state.activeScrewAnims.concat(state.visualScrewAnims)
      : state.activeScrewAnims;

    for (const anim of allFlying) {
      const t = Math.min(1, anim.progress);
      const col = ITEM_COLORS[anim.colorId] || ITEM_COLORS[0];
      const midX = (anim.startX + anim.endX) / 2;
      const midY = Math.min(anim.startY, anim.endY) - 46;

      for (let k = 4; k >= 1; k--) {
        const tt = Math.max(0, t - k * 0.05);
        const u = easeInOutCubic(tt);
        const tx = (1 - u) * (1 - u) * anim.startX + 2 * (1 - u) * u * midX + u * u * anim.endX;
        const ty = (1 - u) * (1 - u) * anim.startY + 2 * (1 - u) * u * midY + u * u * anim.endY;
        ctx.save();
        ctx.globalAlpha = (1 - k / 5) * 0.44;
        ctx.fillStyle = col.light;
        ctx.beginPath();
        ctx.arc(tx, ty, m.screwR * (0.9 - k * 0.12), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const u = easeInOutCubic(t);
      const px = (1 - u) * (1 - u) * anim.startX + 2 * (1 - u) * u * midX + u * u * anim.endX;
      const py = (1 - u) * (1 - u) * anim.startY + 2 * (1 - u) * u * midY + u * u * anim.endY;
      const scale = 1 + Math.sin(t * Math.PI) * 0.28;

      drawItem(ctx, px, py, m.screwR, anim.colorId, {
        skinId: skin.id,
        revealed: true,
        colorBlind: state.colorBlind,
        dpr: this.dpr,
        squashX: scale,
        squashY: scale,
        rot: -t * Math.PI * 4.5,
      });
    }

    this.drawParticlesAndPopups(ctx);
  }

  // -------------------------
  // CANDY MATCH-3 RENDERER
  // -------------------------
  computeCandyMetrics() {
    const w = this.width;
    const h = this.height;
    const padX = 16;
    const padY = 12;
    const boardSide = Math.max(220, Math.min(w - padX * 2, h - padY * 2, 520));
    const cellSize = (boardSide - 16) / CANDY_SIZE;
    const innerSide = cellSize * CANDY_SIZE;
    const x = (w - innerSide) / 2;
    const y = (h - innerSide) / 2;

    this.candyMetrics = {
      x,
      y,
      side: innerSide,
      cellSize,
      candyR: cellSize * 0.41,
    };
    return this.candyMetrics;
  }

  getCandyCellAtPoint(px, py) {
    const m = this.computeCandyMetrics();
    if (px < m.x || px >= m.x + m.side || py < m.y || py >= m.y + m.side) {
      return null;
    }
    const c = Math.floor((px - m.x) / m.cellSize);
    const r = Math.floor((py - m.y) / m.cellSize);
    if (r < 0 || r >= CANDY_SIZE || c < 0 || c >= CANDY_SIZE) return null;
    return { r, c };
  }

  drawCandyTile(ctx, cx, cy, cellSize, cell, skinId, dpr, colorBlind, timeSec, scale = 1, alpha = 1) {
    // Keep base radius static so SPRITE_CACHE never thrashes when selected candy pulses
    const baseR = cellSize * 0.41;
    const r = baseR * scale;
    const sprite = getOrBuildCandySprite(skinId, cell.color, baseR, dpr, colorBlind);
    const drawSize = sprite.logicalSize * scale;

    ctx.save();
    if (alpha !== 1) ctx.globalAlpha = alpha;
    ctx.drawImage(sprite.canvas, cx - drawSize / 2, cy - drawSize / 2, drawSize, drawSize);

    // Special candy dynamic overlays
    if (cell.special === 'striped_h' || cell.special === 'striped_v') {
      ctx.save();
      ctx.translate(cx, cy);
      if (cell.special === 'striped_v') ctx.rotate(Math.PI / 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = Math.max(2.2, r * 0.16);
      ctx.lineCap = 'round';
      for (const oy of [-0.36, 0, 0.36]) {
        ctx.beginPath();
        ctx.moveTo(-r * 0.68, r * oy);
        ctx.lineTo(r * 0.68, r * oy);
        ctx.stroke();
      }
      const glow = 0.6 + 0.4 * Math.sin(timeSec * 6);
      ctx.fillStyle = `rgba(255,255,255,${glow.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(-r * 0.78, 0, r * 0.12, 0, Math.PI * 2);
      ctx.arc(r * 0.78, 0, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (cell.special === 'wrapped') {
      const pulse = 1 + 0.08 * Math.sin(timeSec * 7);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(pulse, pulse);
      roundedRectPath(ctx, -r * 0.98, -r * 0.98, r * 1.96, r * 1.96, r * 0.42);
      ctx.strokeStyle = 'rgba(255, 240, 150, 0.92)';
      ctx.lineWidth = Math.max(2.4, r * 0.15);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.beginPath();
      ctx.arc(-r * 0.74, -r * 0.74, r * 0.16, 0, Math.PI * 2);
      ctx.arc(r * 0.74, r * 0.74, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (cell.special === 'color_bomb') {
      const rot = timeSec * 1.8;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.strokeStyle = 'rgba(255, 220, 120, 0.78)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.06, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.restore();
  }

  renderCandyMode(state, dt, timeSec) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const skin = getSkinById('candy', state.skinId);

    this.drawSkinBackground(ctx, w, h, skin, timeSec, 'candy');
    const m = this.computeCandyMetrics();
    this.updateParticlesAndPopups(dt);

    // 1. Outer Board Bezel & Neon Rim Glow
    ctx.save();
    roundedRectPath(ctx, m.x - 10, m.y - 10, m.side + 20, m.side + 20, 23);
    ctx.fillStyle =
      skin.id === 'candy_choco'
        ? '#2A120A'
        : skin.id === 'candy_cobalt'
        ? '#091A48'
        : 'rgba(18, 8, 36, 0.88)';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle =
      skin.id === 'candy_choco'
        ? 'rgba(255, 212, 38, 0.68)'
        : skin.id === 'candy_cobalt'
        ? 'rgba(0, 229, 255, 0.72)'
        : 'rgba(255, 92, 184, 0.68)';
    ctx.stroke();

    // 2. 8x8 Grid Cells & Frosted Jelly Tiles
    for (let r = 0; r < CANDY_SIZE; r++) {
      for (let c = 0; c < CANDY_SIZE; c++) {
        const cx = m.x + c * m.cellSize;
        const cy = m.y + r * m.cellSize;
        const isEven = (r + c) % 2 === 0;

        roundedRectPath(ctx, cx + 1.5, cy + 1.5, m.cellSize - 3, m.cellSize - 3, 9);
        if (skin.id === 'candy_choco') {
          ctx.fillStyle = isEven ? 'rgba(255,215,170,0.08)' : 'rgba(0,0,0,0.22)';
        } else if (skin.id === 'candy_cobalt') {
          ctx.fillStyle = isEven ? 'rgba(56, 189, 248, 0.12)' : 'rgba(15, 23, 42, 0.35)';
        } else {
          ctx.fillStyle = isEven ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.04)';
        }
        ctx.fill();

        const cell = state.board[r][c];
        if (cell && cell.jelly > 0) {
          roundedRectPath(ctx, cx + 2.5, cy + 2.5, m.cellSize - 5, m.cellSize - 5, 8);
          ctx.fillStyle =
            cell.jelly === 2 ? 'rgba(56, 189, 248, 0.36)' : 'rgba(244, 114, 182, 0.28)';
          ctx.fill();
          ctx.lineWidth = cell.jelly === 2 ? 2.4 : 1.5;
          ctx.strokeStyle = cell.jelly === 2 ? 'rgba(186, 230, 253, 0.88)' : 'rgba(255, 220, 245, 0.7)';
          ctx.stroke();

          // Glossy frost corner glint
          ctx.fillStyle = 'rgba(255,255,255,0.34)';
          ctx.beginPath();
          ctx.arc(cx + 9, cy + 9, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    // 3. Selection & Hint Highlights
    if (state.selectedCell) {
      const { r, c } = state.selectedCell;
      const sx = m.x + c * m.cellSize;
      const sy = m.y + r * m.cellSize;
      ctx.save();
      roundedRectPath(ctx, sx + 2, sy + 2, m.cellSize - 4, m.cellSize - 4, 10);
      ctx.strokeStyle = '#FFC83D';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    if (state.candyHint) {
      const pulse = 0.55 + 0.45 * Math.sin(timeSec * 8);
      for (const [hr, hc] of [
        [state.candyHint.r1, state.candyHint.c1],
        [state.candyHint.r2, state.candyHint.c2],
      ]) {
        const hx = m.x + hc * m.cellSize;
        const hy = m.y + hr * m.cellSize;
        ctx.save();
        ctx.globalAlpha = pulse;
        roundedRectPath(ctx, hx + 2, hy + 2, m.cellSize - 4, m.cellSize - 4, 10);
        ctx.strokeStyle = '#2EE59D';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }
    }

    // 4. Draw Candies (clipped cleanly to board bounds so falling items enter from top!)
    ctx.save();
    roundedRectPath(ctx, m.x - 4, m.y - 4, m.side + 8, m.side + 8, 16);
    ctx.clip();

    const swap = state.swapAnim;
    const fallT = state.fallAnim ? easeOutCubic(Math.min(1, state.fallAnim.progress)) : 1;

    for (let r = 0; r < CANDY_SIZE; r++) {
      for (let c = 0; c < CANDY_SIZE; c++) {
        const cell = state.board[r][c];
        if (!cell || cell.empty) continue;

        let drawR = r;
        let drawC = c;
        let scale = 1;

        if (state.selectedCell && state.selectedCell.r === r && state.selectedCell.c === c && !swap) {
          scale = 1.12 + 0.05 * Math.sin(timeSec * 8);
        }

        if (state.fallAnim && cell.fallFromRow !== null && cell.fallFromRow !== undefined) {
          drawR = cell.fallFromRow + (r - cell.fallFromRow) * fallT;
        }

        if (swap) {
          const p = swap.reverting
            ? easeInOutCubic(1 - swap.progress)
            : easeInOutCubic(swap.progress);
          if (r === swap.r1 && c === swap.c1) {
            drawR = swap.r1 + (swap.r2 - swap.r1) * p;
            drawC = swap.c1 + (swap.c2 - swap.c1) * p;
          } else if (r === swap.r2 && c === swap.c2) {
            drawR = swap.r2 + (swap.r1 - swap.r2) * p;
            drawC = swap.c2 + (swap.c1 - swap.c2) * p;
          }
        }

        const px = m.x + (drawC + 0.5) * m.cellSize;
        const py = m.y + (drawR + 0.5) * m.cellSize;

        this.drawCandyTile(
          ctx,
          px,
          py,
          m.cellSize,
          cell,
          skin.id,
          this.dpr,
          state.colorBlind,
          timeSec,
          scale,
          1
        );
      }
    }
    ctx.restore();

    this.drawParticlesAndPopups(ctx);
  }

  // -------------------------
  // BLOCK BLAST RENDERER (8x8 GRID + 3-PIECE TRAY + FLOATING DRAG + LINE CLEAR PREVIEW)
  // -------------------------
  computeBlockMetrics() {
    const w = this.width;
    const h = this.height;
    const padX = 16;
    const trayH = Math.max(88, Math.min(122, h * 0.24));
    const maxSideW = w - padX * 2;
    const maxSideH = h - trayH - 26;
    const boardSide = Math.max(200, Math.min(maxSideW, maxSideH, 460));
    const cellSize = (boardSide - 12) / BLOCK_GRID;
    const innerSide = cellSize * BLOCK_GRID;
    const x = (w - innerSide) / 2;
    const y = Math.max(8, (h - trayH - innerSide - 14) / 2 + 4);

    const trayY = y + innerSide + 14;
    const trayW = Math.min(w - 24, Math.max(innerSide + 12, 300));
    const trayStartX = (w - trayW) / 2;
    const slotGap = 10;
    const slotW = (trayW - slotGap * 2) / 3;
    const slotH = Math.min(trayH - 6, h - trayY - 8);
    const trayRects = [0, 1, 2].map((i) => ({
      x: trayStartX + i * (slotW + slotGap),
      y: trayY,
      w: slotW,
      h: Math.max(76, slotH),
    }));

    this.blockMetrics = {
      x,
      y,
      side: innerSide,
      cellSize,
      trayRects,
    };
    return this.blockMetrics;
  }

  getBlockHitTarget(px, py) {
    const m = this.computeBlockMetrics();
    for (let i = 0; i < m.trayRects.length; i++) {
      const tr = m.trayRects[i];
      if (px >= tr.x - 4 && px <= tr.x + tr.w + 4 && py >= tr.y - 8 && py <= tr.y + tr.h + 12) {
        return { area: 'tray', idx: i };
      }
    }
    if (px >= m.x && px < m.x + m.side && py >= m.y && py < m.y + m.side) {
      const c = Math.floor((px - m.x) / m.cellSize);
      const r = Math.floor((py - m.y) / m.cellSize);
      if (r >= 0 && r < BLOCK_GRID && c >= 0 && c < BLOCK_GRID) {
        return { area: 'board', r, c };
      }
    }
    return null;
  }

  screenPointToBlockAnchor(px, py, piece, isDrag = false) {
    const m = this.computeBlockMetrics();
    const liftY = isDrag ? py - m.cellSize * (1.2 + piece.rows * 0.35) : py;
    const centerC = (px - m.x) / m.cellSize;
    const centerR = (liftY - m.y) / m.cellSize;
    const r0 = Math.round(centerR - piece.rows / 2);
    const c0 = Math.round(centerC - piece.cols / 2);
    return { r0, c0, drawX: px - (piece.cols * m.cellSize) / 2, drawY: liftY - (piece.rows * m.cellSize) / 2 };
  }

  renderBlockMode(state, dt, timeSec) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const skin = getSkinById('blocks', state.skinId);

    this.drawSkinBackground(ctx, w, h, skin, timeSec, 'blocks');
    const m = this.computeBlockMetrics();
    this.updateParticlesAndPopups(dt);

    // 1. Cached Static Board Frame & Sunken 8x8 Grid with Streak Neon Aura
    const blockBoardKey = `blocks|${skin.id}|${m.side.toFixed(1)}|${this.dpr}`;
    if (this.boardCacheKey !== blockBoardKey) {
      this.boardCacheKey = blockBoardKey;
      const bc = this.boardCacheCanvas;
      const pad = 12;
      bc.width = Math.ceil((m.side + pad * 2) * this.dpr);
      bc.height = Math.ceil((m.side + pad * 2) * this.dpr);
      const bctx = bc.getContext('2d');
      bctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      roundedRectPath(bctx, pad - 9, pad - 9, m.side + 18, m.side + 18, 20);
      bctx.fillStyle =
        skin.id === 'block_wood'
          ? '#2A180D'
          : skin.id === 'block_emerald'
          ? '#06261E'
          : skin.id === 'block_galaxy'
          ? '#090624'
          : skin.id === 'block_crystal'
          ? '#071F36'
          : 'rgba(10, 15, 36, 0.9)';
      bctx.fill();
      bctx.lineWidth = 3;
      bctx.strokeStyle =
        skin.id === 'block_wood'
          ? 'rgba(255, 212, 38, 0.58)'
          : skin.id === 'block_emerald'
          ? 'rgba(0, 240, 134, 0.62)'
          : skin.id === 'block_galaxy'
          ? 'rgba(212, 56, 255, 0.66)'
          : skin.id === 'block_crystal'
          ? 'rgba(125, 211, 252, 0.68)'
          : skin.id === 'block_rainbow'
          ? 'rgba(255, 46, 166, 0.66)'
          : 'rgba(0, 212, 255, 0.58)';
      bctx.stroke();

      for (let r = 0; r < BLOCK_GRID; r++) {
        for (let c = 0; c < BLOCK_GRID; c++) {
          const cx = pad + c * m.cellSize;
          const cy = pad + r * m.cellSize;
          const isDarkSq = (Math.floor(r / 4) + Math.floor(c / 4)) % 2 === 1;
          roundedRectPath(bctx, cx + 1.5, cy + 1.5, m.cellSize - 3, m.cellSize - 3, 7);
          if (skin.id === 'block_wood') {
            bctx.fillStyle = isDarkSq ? 'rgba(0,0,0,0.28)' : 'rgba(255,215,170,0.08)';
          } else if (skin.id === 'block_emerald') {
            bctx.fillStyle = isDarkSq ? 'rgba(0, 240, 134, 0.045)' : 'rgba(0, 240, 134, 0.1)';
          } else if (skin.id === 'block_crystal') {
            bctx.fillStyle = isDarkSq ? 'rgba(56, 189, 248, 0.06)' : 'rgba(186, 230, 253, 0.13)';
          } else if (skin.id === 'block_galaxy') {
            bctx.fillStyle = isDarkSq ? 'rgba(168, 85, 247, 0.06)' : 'rgba(255, 255, 255, 0.09)';
          } else {
            bctx.fillStyle = isDarkSq ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.08)';
          }
          bctx.fill();
        }
      }
    }

    ctx.drawImage(this.boardCacheCanvas, m.x - 12, m.y - 12, m.side + 24, m.side + 24);

    if (state.streak > 0) {
      ctx.save();
      roundedRectPath(ctx, m.x - 13, m.y - 13, m.side + 26, m.side + 26, 24);
      ctx.strokeStyle = 'rgba(0, 245, 212, 0.42)';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.restore();
    }

    // Determine active preview piece (drag or tap-hover)
    let previewPiece = null;
    let previewAnchor = null;
    if (state.dragState) {
      previewPiece = state.tray[state.dragState.pieceIdx];
      previewAnchor = { r0: state.dragState.anchorR, c0: state.dragState.anchorC };
    } else if (state.selectedPieceIdx >= 0 && state.hoverAnchor) {
      previewPiece = state.tray[state.selectedPieceIdx];
      previewAnchor = state.hoverAnchor;
    }

    let previewValid = false;
    const completedRowsPreview = new Set();
    const completedColsPreview = new Set();

    if (previewPiece && !previewPiece.used && previewAnchor) {
      previewValid = canPlacePiece(state.board, previewPiece, previewAnchor.r0, previewAnchor.c0);
      if (previewValid) {
        const tempSet = new Set();
        for (const [dr, dc] of previewPiece.cells) {
          tempSet.add(`${previewAnchor.r0 + dr},${previewAnchor.c0 + dc}`);
        }
        for (let r = 0; r < BLOCK_GRID; r++) {
          let full = true;
          for (let c = 0; c < BLOCK_GRID; c++) {
            if (state.board[r][c] === null && !tempSet.has(`${r},${c}`)) {
              full = false;
              break;
            }
          }
          if (full) completedRowsPreview.add(r);
        }
        for (let c = 0; c < BLOCK_GRID; c++) {
          let full = true;
          for (let r = 0; r < BLOCK_GRID; r++) {
            if (state.board[r][c] === null && !tempSet.has(`${r},${c}`)) {
              full = false;
              break;
            }
          }
          if (full) completedColsPreview.add(c);
        }
      }
    }

    // 2. Highlight Rows/Cols that would clear on drop!
    if (completedRowsPreview.size > 0 || completedColsPreview.size > 0) {
      const col = getBlockColorObj(previewPiece.color);
      ctx.save();
      ctx.fillStyle = `${col.hex}44`;
      for (const r of completedRowsPreview) {
        roundedRectPath(ctx, m.x + 1, m.y + r * m.cellSize + 1, m.side - 2, m.cellSize - 2, 8);
        ctx.fill();
      }
      for (const c of completedColsPreview) {
        roundedRectPath(ctx, m.x + c * m.cellSize + 1, m.y + 1, m.cellSize - 2, m.side - 2, 8);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Draw Placed Blocks on Board
    for (let r = 0; r < BLOCK_GRID; r++) {
      for (let c = 0; c < BLOCK_GRID; c++) {
        const cell = state.board[r][c];
        if (!cell) continue;
        const cx = m.x + c * m.cellSize;
        const cy = m.y + r * m.cellSize;
        const sp = getOrBuildBlockTileSprite(skin.id, cell.color, m.cellSize, this.dpr, state.colorBlind);
        if (cell.popScale && cell.popScale > 1.01) {
          ctx.save();
          ctx.translate(cx + m.cellSize / 2, cy + m.cellSize / 2);
          ctx.scale(cell.popScale, cell.popScale);
          ctx.drawImage(sp.canvas, -sp.size / 2, -sp.size / 2, sp.size, sp.size);
          ctx.restore();
        } else {
          ctx.drawImage(sp.canvas, cx, cy, sp.size, sp.size);
        }
      }
    }

    // 4. Draw Bomb 3x3 Target Crosshair if Armed
    if (state.bombArmed) {
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 8);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 200, 61, ${(0.45 + pulse * 0.45).toFixed(2)})`;
      ctx.lineWidth = 3;
      roundedRectPath(ctx, m.x - 3, m.y - 3, m.side + 6, m.side + 6, 14);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Draw Ghost Placement Preview on Board
    if (previewPiece && !previewPiece.used && previewAnchor && previewValid) {
      const col = getBlockColorObj(previewPiece.color);
      ctx.save();
      ctx.globalAlpha = 0.48;
      for (const [dr, dc] of previewPiece.cells) {
        const rr = previewAnchor.r0 + dr;
        const cc = previewAnchor.c0 + dc;
        const gx = m.x + cc * m.cellSize;
        const gy = m.y + rr * m.cellSize;
        roundedRectPath(ctx, gx + 2, gy + 2, m.cellSize - 4, m.cellSize - 4, 7);
        ctx.fillStyle = col.light;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6. Draw Hint Footprint if Active
    if (state.blockHint && state.tray[state.blockHint.pieceIdx]) {
      const hp = state.tray[state.blockHint.pieceIdx];
      const pulse = 0.45 + 0.5 * Math.sin(timeSec * 8);
      ctx.save();
      ctx.globalAlpha = pulse;
      for (const [dr, dc] of hp.cells) {
        const hx = m.x + (state.blockHint.c + dc) * m.cellSize;
        const hy = m.y + (state.blockHint.r + dr) * m.cellSize;
        roundedRectPath(ctx, hx + 2, hy + 2, m.cellSize - 4, m.cellSize - 4, 7);
        ctx.fillStyle = '#2EE59D';
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 7. Draw Bottom 3-Slot Piece Tray
    for (let i = 0; i < 3; i++) {
      const tr = m.trayRects[i];
      const piece = state.tray[i];
      const isSelected = state.selectedPieceIdx === i && !state.dragState;
      const isHinted = state.blockHint && state.blockHint.pieceIdx === i;

      ctx.save();
      roundedRectPath(ctx, tr.x, tr.y, tr.w, tr.h, 16);
      ctx.fillStyle = isSelected
        ? 'rgba(255, 200, 61, 0.16)'
        : skin.id === 'block_wood'
        ? 'rgba(42, 24, 13, 0.72)'
        : 'rgba(255, 255, 255, 0.06)';
      ctx.fill();
      ctx.lineWidth = isSelected || isHinted ? 2.4 : 1.2;
      ctx.strokeStyle = isSelected
        ? '#FFC83D'
        : isHinted
        ? '#2EE59D'
        : 'rgba(255, 255, 255, 0.14)';
      ctx.stroke();
      ctx.restore();

      if (!piece || piece.used) continue;
      if (state.dragState && state.dragState.pieceIdx === i) continue;

      const miniCell = Math.min(tr.w * 0.78 / piece.cols, tr.h * 0.78 / piece.rows, m.cellSize * 0.62);
      const pw = piece.cols * miniCell;
      const ph = piece.rows * miniCell;
      const sx = tr.x + (tr.w - pw) / 2;
      const sy = tr.y + (tr.h - ph) / 2;
      const sp = getOrBuildBlockTileSprite(skin.id, piece.color, miniCell, this.dpr, state.colorBlind);

      for (const [dr, dc] of piece.cells) {
        ctx.drawImage(sp.canvas, sx + dc * miniCell, sy + dr * miniCell, sp.size, sp.size);
      }
    }

    // 8. Draw Floating Dragged Piece Under Finger
    if (state.dragState) {
      const piece = state.tray[state.dragState.pieceIdx];
      if (piece && !piece.used) {
        const sp = getOrBuildBlockTileSprite(skin.id, piece.color, m.cellSize, this.dpr, state.colorBlind);
        ctx.save();
        ctx.globalAlpha = 0.94;
        for (const [dr, dc] of piece.cells) {
          const fx = state.dragState.drawX + dc * m.cellSize;
          const fy = state.dragState.drawY + dr * m.cellSize;
          ctx.drawImage(sp.canvas, fx, fy, sp.size, sp.size);
        }
        ctx.restore();
      }
    }

    this.drawParticlesAndPopups(ctx);
  }

  // -------------------------
  // COLOR LINK (FLOW PIPE PUZZLE) RENDERER
  // -------------------------
  computeFlowMetrics(gridSize) {
    const w = this.width;
    const h = this.height;
    const padX = 16;
    const padY = 14;
    const boardSide = Math.max(210, Math.min(w - padX * 2, h - padY * 2, 500));
    const cellSize = (boardSide - 12) / gridSize;
    const innerSide = cellSize * gridSize;
    const x = (w - innerSide) / 2;
    const y = (h - innerSide) / 2;

    this.flowMetrics = {
      x,
      y,
      side: innerSide,
      cellSize,
      gridSize,
    };
    return this.flowMetrics;
  }

  getFlowCellAtPoint(px, py, gridSize) {
    const m = this.computeFlowMetrics(gridSize);
    if (px < m.x || px >= m.x + m.side || py < m.y || py >= m.y + m.side) {
      return null;
    }
    const c = Math.floor((px - m.x) / m.cellSize);
    const r = Math.floor((py - m.y) / m.cellSize);
    if (r < 0 || r >= gridSize || c < 0 || c >= gridSize) return null;
    return { r, c };
  }

  renderFlowMode(state, dt, timeSec) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const skin = getSkinById('flow', state.skinId);

    this.drawSkinBackground(ctx, w, h, skin, timeSec, 'flow');
    const m = this.computeFlowMetrics(state.size);
    this.updateParticlesAndPopups(dt);

    // 1. Outer Bezel & Grid
    ctx.save();
    roundedRectPath(ctx, m.x - 9, m.y - 9, m.side + 18, m.side + 18, 22);
    ctx.fillStyle =
      skin.id === 'flow_candy'
        ? 'rgba(26, 10, 48, 0.9)'
        : skin.id === 'flow_cobalt'
        ? 'rgba(6, 20, 58, 0.92)'
        : 'rgba(7, 13, 32, 0.92)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle =
      skin.id === 'flow_candy'
        ? 'rgba(255, 72, 184, 0.62)'
        : skin.id === 'flow_cobalt'
        ? 'rgba(41, 121, 255, 0.72)'
        : 'rgba(0, 245, 212, 0.58)';
    ctx.stroke();

    // Cell tint map from active paths
    const cellTint = new Map();
    for (const pair of state.pairs) {
      const path = state.paths[pair.colorId] || [];
      for (const [r, c] of path) {
        cellTint.set(`${r},${c}`, pair.colorId);
      }
    }

    for (let r = 0; r < state.size; r++) {
      for (let c = 0; c < state.size; c++) {
        const cx = m.x + c * m.cellSize;
        const cy = m.y + r * m.cellSize;
        const tid = cellTint.get(`${r},${c}`);

        roundedRectPath(ctx, cx + 1.5, cy + 1.5, m.cellSize - 3, m.cellSize - 3, 8);
        if (tid !== undefined) {
          const col = ITEM_COLORS[tid] || ITEM_COLORS[0];
          ctx.fillStyle = `${col.hex}36`;
        } else {
          ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.032)';
        }
        ctx.fill();

        ctx.strokeStyle = 'rgba(255,255,255,0.07)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    ctx.restore();

    // 2. Hint Path Pulse (if active)
    if (state.flowHint) {
      const hp = state.flowHint.solutionPath;
      const col = ITEM_COLORS[state.flowHint.colorId] || ITEM_COLORS[0];
      const pulse = 0.4 + 0.5 * Math.sin(timeSec * 8);
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = col.light;
      ctx.lineWidth = m.cellSize * 0.24;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash([6, 8]);
      ctx.lineDashOffset = -timeSec * 40;
      ctx.beginPath();
      for (let i = 0; i < hp.length; i++) {
        const px = m.x + (hp[i][1] + 0.5) * m.cellSize;
        const py = m.y + (hp[i][0] + 0.5) * m.cellSize;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 3. Draw Connected & Active Neon Pipes
    for (const pair of state.pairs) {
      const path = state.paths[pair.colorId];
      if (!path || path.length < 2) continue;
      const col = ITEM_COLORS[pair.colorId] || ITEM_COLORS[0];
      const connected = isFlowPairConnected(pair, path);

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const tracePath = () => {
        ctx.beginPath();
        for (let i = 0; i < path.length; i++) {
          const px = m.x + (path[i][1] + 0.5) * m.cellSize;
          const py = m.y + (path[i][0] + 0.5) * m.cellSize;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
      };

      // Vivid outer neon bloom
      tracePath();
      ctx.strokeStyle = connected ? `${col.hex}66` : `${col.hex}48`;
      ctx.lineWidth = m.cellSize * 0.56;
      ctx.stroke();

      // Main vibrant neon pipe body
      tracePath();
      ctx.strokeStyle = col.hex;
      ctx.lineWidth = m.cellSize * 0.35;
      ctx.stroke();

      // Inner luminous core highlight
      tracePath();
      ctx.strokeStyle = connected ? 'rgba(255,255,255,0.82)' : 'rgba(255,255,255,0.52)';
      ctx.lineWidth = m.cellSize * 0.12;
      if (connected && (skin.id === 'flow_cyber' || skin.id === 'flow_cobalt')) {
        ctx.setLineDash([10, 8]);
        ctx.lineDashOffset = -timeSec * 48;
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 4. Draw Glowing 3D Neon Cube Endpoint Nodes
    const nodeR = m.cellSize * 0.36;
    for (const pair of state.pairs) {
      const col = ITEM_COLORS[pair.colorId] || ITEM_COLORS[0];
      const path = state.paths[pair.colorId];
      const connected = isFlowPairConnected(pair, path);
      const isDraggingThis = state.activeFlowColor === pair.colorId;

      for (const [nr, nc] of [pair.start, pair.end]) {
        const cx = m.x + (nc + 0.5) * m.cellSize;
        const cy = m.y + (nr + 0.5) * m.cellSize;
        const pulseScale = isDraggingThis ? 1.15 : connected ? 1.04 + 0.04 * Math.sin(timeSec * 5) : 1;
        const rr = nodeR * pulseScale;
        const s = rr * 1.76;
        const x0 = cx - s / 2;
        const y0 = cy - s / 2;
        const cr = Math.max(4, s * 0.25);

        ctx.save();
        if (connected || isDraggingThis) {
          ctx.beginPath();
          ctx.arc(cx, cy, rr * 1.38, 0, Math.PI * 2);
          ctx.fillStyle = `${col.light}4C`;
          ctx.fill();
        }

        // 3D depth edge
        roundedRectPath(ctx, x0 + 1, y0 + 2.5, s, s, cr);
        ctx.fillStyle = col.dark;
        ctx.fill();

        // 3D Neon Cube node body
        const ng = ctx.createLinearGradient(x0, y0, x0 + s, y0 + s);
        ng.addColorStop(0, col.light);
        ng.addColorStop(0.5, col.hex);
        ng.addColorStop(1, col.dark);
        roundedRectPath(ctx, x0, y0, s, s, cr);
        ctx.fillStyle = ng;
        ctx.fill();

        ctx.lineWidth = Math.max(1.8, rr * 0.12);
        ctx.strokeStyle = connected ? '#FFFFFF' : 'rgba(255,255,255,0.72)';
        ctx.stroke();

        // Inner bevel facet & gloss
        const ins = s * 0.22;
        roundedRectPath(ctx, x0 + ins, y0 + ins, s - ins * 2, s - ins * 2, cr * 0.5);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(x0 + s * 0.3, y0 + s * 0.24, s * 0.16, s * 0.08, -0.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fill();

        if (state.colorBlind) {
          drawColorBlindSymbol(ctx, cx, cy, rr * 0.85, pair.colorId, pair.colorId === 2 || pair.colorId === 3);
        }
        ctx.restore();
      }
    }

    this.drawParticlesAndPopups(ctx);
  }

  // -------------------------
  // LUDO MASTER 4-PLAYER BOARD RENDERER
  // -------------------------
  computeLudoMetrics() {
    const w = this.width;
    const h = this.height;
    const sidePad = 10;
    const topBarH = 44;
    const botBarH = 60;
    const boardSide = Math.max(210, Math.min(w - sidePad * 2, h - topBarH - botBarH - 16, 480));
    const cellSize = boardSide / 15;
    const x = (w - boardSide) / 2;
    const y = topBarH + Math.max(4, (h - topBarH - botBarH - boardSide) / 2);

    const badgeW = Math.min(134, Math.max(96, (w - 28) * 0.35));
    const badgeH = 38;
    const topY = Math.max(4, y - badgeH - 6);
    const botY = Math.min(h - badgeH - 8, y + boardSide + 10);

    const playerBadges = [
      { x: Math.max(10, x), y: topY, w: badgeW, h: badgeH },                         // 0: Red (Top-Left)
      { x: Math.min(w - badgeW - 10, x + boardSide - badgeW), y: topY, w: badgeW, h: badgeH }, // 1: Green (Top-Right)
      { x: Math.min(w - badgeW - 10, x + boardSide - badgeW), y: botY, w: badgeW, h: badgeH }, // 2: Yellow (Bottom-Right)
      { x: Math.max(10, x), y: botY, w: badgeW, h: badgeH },                         // 3: Blue (Bottom-Left)
    ];

    const diceSize = Math.min(52, Math.max(42, w - badgeW * 2 - 34));
    const diceRect = {
      x: w / 2 - diceSize / 2,
      y: Math.min(h - diceSize - 6, y + boardSide + 4),
      size: diceSize,
    };

    this.ludoMetrics = {
      x,
      y,
      side: boardSide,
      cellSize,
      playerBadges,
      diceRect,
    };
    return this.ludoMetrics;
  }

  getLudoTokenRenderPositions(state, m) {
    // Returns screen coords for every active token, stacking multiple tokens cleanly
    const anim = state.moveAnim;
    const positions = [];
    const groups = new Map();

    for (const player of state.players) {
      if (player.type === 'off') continue;
      for (let t = 0; t < 4; t++) {
        if (anim && anim.playerId === player.id && anim.tokenIdx === t) {
          continue;
        }
        const prog = player.tokens[t];
        const coord = getTokenBoardGridCoord(player.id, t, prog);
        const key = `${coord.r.toFixed(2)},${coord.c.toFixed(2)}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push({ playerId: player.id, tokenIdx: t, prog, coord });
      }
    }

    const spreadOffsets = [
      [[0, 0]],
      [[-0.19, -0.1], [0.19, 0.1]],
      [[-0.2, -0.15], [0.2, -0.15], [0, 0.2]],
      [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]],
    ];

    for (const list of groups.values()) {
      const n = Math.min(4, list.length);
      const offs = spreadOffsets[n - 1];
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        const off = offs[i % offs.length];
        const isYard = item.prog < 0;
        const scale = list.length > 1 && !isYard ? 0.78 : 1;
        const cx = m.x + (item.coord.c + 0.5 + (isYard ? 0 : off[0])) * m.cellSize;
        const cy = m.y + (item.coord.r + 0.5 + (isYard ? 0 : off[1])) * m.cellSize;
        positions.push({
          playerId: item.playerId,
          tokenIdx: item.tokenIdx,
          prog: item.prog,
          cx,
          cy,
          scale,
          countOnCell: list.length,
        });
      }
    }

    // Add currently hopping/animating token on top
    if (anim) {
      const steps = anim.steps;
      const totalSegs = Math.max(1, steps.length - 1);
      const exact = Math.min(totalSegs, Math.max(0, anim.progress * totalSegs));
      const segIdx = Math.min(totalSegs - 1, Math.floor(exact));
      const localT = exact - segIdx;
      const cA = getTokenBoardGridCoord(anim.playerId, anim.tokenIdx, steps[segIdx]);
      const cB = getTokenBoardGridCoord(anim.playerId, anim.tokenIdx, steps[segIdx + 1]);
      const eT = easeInOutCubic(localT);
      const rPos = cA.r + (cB.r - cA.r) * eT;
      const cPos = cA.c + (cB.c - cA.c) * eT;
      const hopSine = Math.sin(localT * Math.PI);
      const hopArc = hopSine * m.cellSize * 0.62;
      const gx = m.x + (cPos + 0.5) * m.cellSize;
      const gy = m.y + (rPos + 0.5) * m.cellSize;
      positions.push({
        playerId: anim.playerId,
        tokenIdx: anim.tokenIdx,
        prog: steps[segIdx],
        cx: gx,
        cy: gy - hopArc,
        groundY: gy,
        hopHeight: hopSine,
        scale: 1.12 + hopSine * 0.18,
        squashX: 1 - hopSine * 0.08,
        squashY: 1 + hopSine * 0.1,
        countOnCell: 1,
        isMoving: true,
      });
    }

    return positions;
  }

  getLudoHitTarget(px, py, state) {
    const m = this.computeLudoMetrics();
    // 1. Check 3D dice area first when waiting for roll
    const dr = m.diceRect;
    if (
      px >= dr.x - 14 &&
      px <= dr.x + dr.size + 14 &&
      py >= dr.y - 12 &&
      py <= dr.y + dr.size + 14
    ) {
      return { type: 'dice' };
    }

    // 2. Check movable tokens for active human player
    if (state.phase === 'choose_move' && state.legalMoves && state.legalMoves.length > 0) {
      const positions = this.getLudoTokenRenderPositions(state, m);
      const legalSet = new Set(state.legalMoves.map((mv) => mv.tokenIdx));
      const hitR = Math.max(22, m.cellSize * 0.95);
      let bestToken = -1;
      let bestD2 = hitR * hitR;

      for (const pos of positions) {
        if (pos.playerId !== state.currentPlayerIdx || !legalSet.has(pos.tokenIdx)) continue;
        const dx = px - pos.cx;
        const dy = py - pos.cy;
        const d2 = dx * dx + dy * dy;
        if (d2 <= bestD2) {
          bestD2 = d2;
          bestToken = pos.tokenIdx;
        }
      }
      if (bestToken >= 0) {
        return { type: 'token', tokenIdx: bestToken };
      }
    }
    return null;
  }

  drawLudoStarMark(ctx, cx, cy, r, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.44;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  drawLudoDice(ctx, cx, cy, size, value, accentHex, rollAnim, canRoll, timeSec) {
    ctx.save();
    ctx.translate(cx, cy);

    let liftY = 0;
    let shadowScale = 1;
    if (rollAnim) {
      const p = rollAnim.progress;
      const bounceCurve = Math.abs(Math.sin(p * Math.PI * 2));
      liftY = -bounceCurve * 12;
      shadowScale = 1 - bounceCurve * 0.24;
      const wobble = Math.sin(p * Math.PI * 5) * (0.42 * (1 - p * 0.45));
      const pop = 1 + bounceCurve * 0.18;
      // Dynamic floor shadow under airborne dice
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, size * 0.46, size * 0.48 * shadowScale, size * 0.16 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(3, 10, 32, ${(0.34 * shadowScale).toFixed(2)})`;
      ctx.fill();
      ctx.restore();
      ctx.translate(0, liftY);
      ctx.rotate(wobble);
      ctx.scale(pop, pop);
    } else if (canRoll) {
      const pulse = 1 + 0.055 * Math.sin(timeSec * 5.8);
      ctx.scale(pulse, pulse);
    }

    const hs = size / 2;
    const cr = size * 0.23;

    if (canRoll) {
      const ringR = hs * (1.28 + 0.14 * Math.sin(timeSec * 6.2));
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = `${accentHex}AA`;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();

      const aura = ctx.createRadialGradient(0, 0, hs * 0.35, 0, 0, hs * 1.55);
      aura.addColorStop(0, `${accentHex}88`);
      aura.addColorStop(0.65, `${accentHex}2A`);
      aura.addColorStop(1, `${accentHex}00`);
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, hs * 1.55, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3D cube extruded bottom ledge
    roundedRectPath(ctx, -hs + 1.5, -hs + 4, size, size, cr);
    ctx.fillStyle = 'rgba(10, 20, 56, 0.38)';
    ctx.fill();

    // Ivory/Pearl glowing cube body
    roundedRectPath(ctx, -hs, -hs, size, size, cr);
    const bodyGrad = ctx.createLinearGradient(-hs, -hs, hs, hs);
    bodyGrad.addColorStop(0, '#FFFFFF');
    bodyGrad.addColorStop(0.45, '#F1F5F9');
    bodyGrad.addColorStop(0.85, '#CBD5E1');
    bodyGrad.addColorStop(1, '#94A3B8');
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    ctx.lineWidth = canRoll ? 2.6 : 1.8;
    ctx.strokeStyle = canRoll ? accentHex : 'rgba(255,255,255,0.85)';
    ctx.stroke();

    // Inner recessed polished face
    const ins = size * 0.13;
    roundedRectPath(ctx, -hs + ins, -hs + ins, size - ins * 2, size - ins * 2, cr * 0.65);
    const faceGrad = ctx.createRadialGradient(-hs * 0.25, -hs * 0.25, 2, 0, 0, hs);
    faceGrad.addColorStop(0, '#FFFFFF');
    faceGrad.addColorStop(1, 'rgba(226, 232, 240, 0.72)');
    ctx.fillStyle = faceGrad;
    ctx.fill();

    // Specular corner shine
    ctx.beginPath();
    ctx.ellipse(-hs * 0.35, -hs * 0.42, size * 0.18, size * 0.06, -0.45, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fill();

    const showVal = rollAnim ? rollAnim.displayVal : value || 6;
    const pipMap = {
      1: [[0, 0]],
      2: [[-0.25, -0.25], [0.25, 0.25]],
      3: [[-0.26, -0.26], [0, 0], [0.26, 0.26]],
      4: [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]],
      5: [[-0.25, -0.25], [0.25, -0.25], [0, 0], [-0.25, 0.25], [0.25, 0.25]],
      6: [[-0.24, -0.28], [0.24, -0.28], [-0.24, 0], [0.24, 0], [-0.24, 0.28], [0.24, 0.28]],
    };
    const pips = pipMap[showVal] || pipMap[6];
    const pipR = showVal === 1 ? size * 0.13 : size * 0.088;
    for (const [px, py] of pips) {
      const ppx = px * size;
      const ppy = py * size;
      // Subtle lower highlight rim for recessed dimple feel
      ctx.beginPath();
      ctx.arc(ppx, ppy + 1, pipR * 1.05, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fill();
      // Main colored pip pit
      ctx.beginPath();
      ctx.arc(ppx, ppy, pipR, 0, Math.PI * 2);
      ctx.fillStyle = showVal === 6 ? '#E11D48' : showVal === 1 ? '#0284C7' : '#0F172A';
      ctx.fill();
      // Tiny inner specular speck
      ctx.beginPath();
      ctx.arc(ppx - pipR * 0.28, ppy - pipR * 0.28, pipR * 0.24, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fill();
    }

    ctx.restore();
  }

  renderLudoMode(state, dt, timeSec) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const skin = getSkinById('ludo', state.skinId);
    const isClassic = skin.id === 'ludo_classic';
    const isCobalt = skin.id === 'ludo_cobalt';

    this.drawSkinBackground(ctx, w, h, skin, timeSec, 'ludo');
    const m = this.computeLudoMetrics();
    this.updateParticlesAndPopups(dt);

    const cs = m.cellSize;
    const activePlayer = state.players[state.currentPlayerIdx];
    const offSig = state.players.map((pl) => (pl.type === 'off' ? '0' : '1')).join('');
    const ludoCacheKey = `ludoV2|${skin.id}|${m.side.toFixed(1)}|${this.dpr}|${offSig}`;

    // 1. Cached Static Ludo Tournament Board Base (60 FPS zero-redraw optimization)
    if (this.boardCacheKey !== ludoCacheKey) {
      this.boardCacheKey = ludoCacheKey;
      const bc = this.boardCacheCanvas;
      const pad = 12;
      bc.width = Math.ceil((m.side + pad * 2) * this.dpr);
      bc.height = Math.ceil((m.side + pad * 2) * this.dpr);
      const bctx = bc.getContext('2d');
      bctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      // Multi-layer beveled wooden/royal tournament frame
      const fGrad = bctx.createLinearGradient(0, 0, m.side + pad * 2, m.side + pad * 2);
      if (isClassic) {
        fGrad.addColorStop(0, '#6B3A18');
        fGrad.addColorStop(0.5, '#3D1E0C');
        fGrad.addColorStop(1, '#241005');
      } else if (isCobalt) {
        fGrad.addColorStop(0, '#0D2F7A');
        fGrad.addColorStop(0.5, '#071B4D');
        fGrad.addColorStop(1, '#040F2D');
      } else {
        fGrad.addColorStop(0, '#233261');
        fGrad.addColorStop(0.5, '#111938');
        fGrad.addColorStop(1, '#080D20');
      }
      roundedRectPath(bctx, pad - 10, pad - 10, m.side + 20, m.side + 20, 23);
      bctx.fillStyle = fGrad;
      bctx.fill();

      // Inner gold/cyan metallic trim lip
      roundedRectPath(bctx, pad - 3, pad - 3, m.side + 6, m.side + 6, 17);
      bctx.strokeStyle = isClassic ? '#EAB308' : isCobalt ? 'rgba(0,229,255,0.65)' : 'rgba(255,212,38,0.45)';
      bctx.lineWidth = 2;
      bctx.stroke();

      // 4 decorative corner brass/chrome bolts
      const boltOff = pad - 5.5;
      const boltCoords = [
        [boltOff, boltOff],
        [pad + m.side + 5.5, boltOff],
        [boltOff, pad + m.side + 5.5],
        [pad + m.side + 5.5, pad + m.side + 5.5],
      ];
      for (const [bx, by] of boltCoords) {
        bctx.beginPath();
        bctx.arc(bx, by, 3.2, 0, Math.PI * 2);
        const bg = bctx.createRadialGradient(bx - 1, by - 1, 0.4, bx, by, 3.2);
        bg.addColorStop(0, '#FFF8CC');
        bg.addColorStop(0.6, isClassic ? '#EAB308' : '#38BDF8');
        bg.addColorStop(1, isClassic ? '#854D0E' : '#1E3A8A');
        bctx.fillStyle = bg;
        bctx.fill();
      }

      bctx.save();
      roundedRectPath(bctx, pad, pad, m.side, m.side, 14);
      bctx.fillStyle = isClassic ? '#FFF8EC' : isCobalt ? '#071642' : '#0E1533';
      bctx.fill();
      bctx.clip();

      const gridStroke = isClassic
        ? 'rgba(60, 30, 10, 0.2)'
        : isCobalt
        ? 'rgba(0, 229, 255, 0.18)'
        : 'rgba(255, 255, 255, 0.14)';

      for (let idx = 0; idx < TRACK_COORDS.length; idx++) {
        const [r, c] = TRACK_COORDS[idx];
        const cx = pad + c * cs;
        const cy = pad + r * cs;
        bctx.fillStyle = isClassic
          ? '#FFF6E5'
          : isCobalt
          ? ((r + c) % 2 === 0 ? 'rgba(41, 121, 255, 0.16)' : 'rgba(12, 34, 88, 0.55)')
          : ((r + c) % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.03)');
        bctx.fillRect(cx, cy, cs, cs);
        bctx.strokeStyle = gridStroke;
        bctx.lineWidth = 1;
        bctx.strokeRect(cx, cy, cs, cs);

        if (SAFE_TRACK_INDICES.has(idx) && !isClassic) {
          bctx.fillStyle = isCobalt ? 'rgba(0, 229, 255, 0.18)' : 'rgba(0, 245, 212, 0.11)';
          bctx.fillRect(cx + 1, cy + 1, cs - 2, cs - 2);
        }

        if (STAR_ONLY_INDICES.has(idx)) {
          bctx.beginPath();
          bctx.arc(cx + cs / 2, cy + cs / 2, cs * 0.4, 0, Math.PI * 2);
          bctx.strokeStyle = isClassic
            ? 'rgba(180, 120, 10, 0.35)'
            : isCobalt
            ? 'rgba(0, 229, 255, 0.52)'
            : 'rgba(255, 212, 38, 0.38)';
          bctx.lineWidth = 1.2;
          bctx.stroke();
          this.drawLudoStarMark(
            bctx,
            cx + cs / 2,
            cy + cs / 2,
            cs * 0.34,
            isClassic
              ? 'rgba(180, 120, 10, 0.65)'
              : isCobalt
              ? '#00E5FF'
              : 'rgba(255, 212, 38, 0.85)'
          );
        }
      }

      for (let p = 0; p < 4; p++) {
        const col = LUDO_COLORS[p];
        const [sr, sc] = TRACK_COORDS[col.startTrack];
        const sx = pad + sc * cs;
        const sy = pad + sr * cs;
        bctx.fillStyle = isClassic ? col.hex : `${col.hex}CC`;
        bctx.fillRect(sx, sy, cs, cs);
        bctx.strokeStyle = gridStroke;
        bctx.strokeRect(sx, sy, cs, cs);
        this.drawLudoStarMark(bctx, sx + cs / 2, sy + cs / 2, cs * 0.32, '#FFFFFF');

        for (const [hr, hc] of HOME_STRETCH_COORDS[p]) {
          const hx = pad + hc * cs;
          const hy = pad + hr * cs;
          const hGrad = bctx.createLinearGradient(hx, hy, hx + cs, hy + cs);
          hGrad.addColorStop(0, isClassic ? `${col.hex}EE` : `${col.hex}B0`);
          hGrad.addColorStop(1, isClassic ? `${col.hex}C4` : `${col.dark}D0`);
          bctx.fillStyle = hGrad;
          bctx.fillRect(hx, hy, cs, cs);
          bctx.strokeStyle = gridStroke;
          bctx.strokeRect(hx, hy, cs, cs);
        }
        // Crisp directional entry arrow on each player's home stretch entrance
        const entryCells = [
          { r: 7, c: 0, dx: 1, dy: 0 },
          { r: 0, c: 7, dx: 0, dy: 1 },
          { r: 7, c: 14, dx: -1, dy: 0 },
          { r: 14, c: 7, dx: 0, dy: -1 },
        ];
        const ec = entryCells[p];
        const ax = pad + (ec.c + 0.5) * cs;
        const ay = pad + (ec.r + 0.5) * cs;
        const ar = cs * 0.25;
        bctx.save();
        bctx.translate(ax, ay);
        bctx.rotate(Math.atan2(ec.dy, ec.dx));
        bctx.beginPath();
        bctx.moveTo(ar, 0);
        bctx.lineTo(-ar * 0.6, -ar * 0.72);
        bctx.lineTo(-ar * 0.25, 0);
        bctx.lineTo(-ar * 0.6, ar * 0.72);
        bctx.closePath();
        bctx.fillStyle = col.hex;
        bctx.fill();
        bctx.restore();
      }

      const yardOrigins = [[0, 0], [0, 9], [9, 9], [9, 0]];
      for (let p = 0; p < 4; p++) {
        const col = LUDO_COLORS[p];
        const isOff = state.players[p]?.type === 'off';
        const [yr, yc] = yardOrigins[p];
        const yx = pad + yc * cs;
        const yy = pad + yr * cs;
        const ys = cs * 6;

        bctx.save();
        if (isOff) bctx.globalAlpha = 0.42;
        bctx.fillStyle = isClassic ? col.hex : col.dark;
        bctx.fillRect(yx, yy, ys, ys);

        if (!isClassic) {
          const yGrad = bctx.createLinearGradient(yx, yy, yx + ys, yy + ys);
          yGrad.addColorStop(0, `${col.hex}EE`);
          yGrad.addColorStop(1, `${col.dark}EE`);
          bctx.fillStyle = yGrad;
          bctx.fillRect(yx, yy, ys, ys);
        }

        const kPad = cs * 0.92;
        roundedRectPath(bctx, yx + kPad, yy + kPad, ys - kPad * 2, ys - kPad * 2, cs * 0.65);
        bctx.fillStyle = isClassic ? '#FFF8EE' : isCobalt ? '#06153D' : '#0B1028';
        bctx.fill();
        bctx.lineWidth = 1.6;
        bctx.strokeStyle = isCobalt ? 'rgba(0, 229, 255, 0.55)' : 'rgba(255,255,255,0.45)';
        bctx.stroke();

        for (let t = 0; t < 4; t++) {
          const [tr, tc] = YARD_TOKEN_COORDS[p][t];
          const tx = pad + (tc + 0.5) * cs;
          const ty = pad + (tr + 0.5) * cs;
          bctx.beginPath();
          bctx.arc(tx, ty, cs * 0.52, 0, Math.PI * 2);
          bctx.fillStyle = `${col.hex}36`;
          bctx.fill();
          bctx.lineWidth = 1.6;
          bctx.strokeStyle = col.hex;
          bctx.stroke();
        }
        bctx.restore();
      }

      const cx0 = pad + 6 * cs;
      const cy0 = pad + 6 * cs;
      const cSize = cs * 3;
      const midX = cx0 + cSize / 2;
      const midY = cy0 + cSize / 2;
      const triVerts = [
        [[cx0, cy0], [cx0, cy0 + cSize], [midX, midY]],
        [[cx0, cy0], [cx0 + cSize, cy0], [midX, midY]],
        [[cx0 + cSize, cy0], [cx0 + cSize, cy0 + cSize], [midX, midY]],
        [[cx0, cy0 + cSize], [cx0 + cSize, cy0 + cSize], [midX, midY]],
      ];
      for (let p = 0; p < 4; p++) {
        const col = LUDO_COLORS[p];
        bctx.beginPath();
        bctx.moveTo(triVerts[p][0][0], triVerts[p][0][1]);
        bctx.lineTo(triVerts[p][1][0], triVerts[p][1][1]);
        bctx.lineTo(triVerts[p][2][0], triVerts[p][2][1]);
        bctx.closePath();
        bctx.fillStyle = col.hex;
        bctx.fill();
        bctx.strokeStyle = 'rgba(255,255,255,0.65)';
        bctx.lineWidth = 1.4;
        bctx.stroke();
      }

      bctx.beginPath();
      bctx.arc(midX, midY, cs * 0.44, 0, Math.PI * 2);
      bctx.fillStyle = '#0B1028';
      bctx.fill();
      bctx.lineWidth = 2;
      bctx.strokeStyle = '#FFD426';
      bctx.stroke();
      this.drawLudoStarMark(bctx, midX, midY, cs * 0.28, '#FFD426');
      bctx.restore();
    }

    // Subtle board micro-shake on capture/home finish
    const shakeMag = !this.reducedMotion && state.ludoShake > 0 ? state.ludoShake * 5.5 : 0;
    const shakeOx = shakeMag > 0 ? (Math.random() * 2 - 1) * shakeMag : 0;
    const shakeOy = shakeMag > 0 ? (Math.random() * 2 - 1) * shakeMag : 0;
    ctx.save();
    if (shakeMag > 0) ctx.translate(shakeOx, shakeOy);

    ctx.drawImage(this.boardCacheCanvas, m.x - 12, m.y - 12, m.side + 24, m.side + 24);

    // Animated soft shimmer across center finish medallion
    const centerX = m.x + m.side / 2;
    const centerY = m.y + m.side / 2;
    const starPulse = 0.5 + 0.5 * Math.sin(timeSec * 3.8);
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, cs * (0.55 + starPulse * 0.14), 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 212, 38, ${(0.18 + starPulse * 0.25).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Dynamic outer turn border & pulsing active yard glow
    const turnPulse = 0.5 + 0.5 * Math.sin(timeSec * 5.2);
    ctx.save();
    roundedRectPath(ctx, m.x - 10, m.y - 10, m.side + 20, m.side + 20, 23);
    ctx.lineWidth = 2.6 + turnPulse * 1.4;
    ctx.strokeStyle = activePlayer ? activePlayer.hex : skin.accent;
    ctx.globalAlpha = 0.72 + turnPulse * 0.28;
    ctx.stroke();

    if (!state.won && activePlayer && activePlayer.type !== 'off') {
      const yardOrigins = [[0, 0], [0, 9], [9, 9], [9, 0]];
      const [yr, yc] = yardOrigins[state.currentPlayerIdx];
      const yx = m.x + yc * cs;
      const yy = m.y + yr * cs;
      const ys = cs * 6;
      const kPad = cs * 0.92;
      roundedRectPath(ctx, yx + kPad, yy + kPad, ys - kPad * 2, ys - kPad * 2, cs * 0.65);
      ctx.lineWidth = 2.6 + turnPulse * 1.2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.globalAlpha = 0.58 + turnPulse * 0.42;
      ctx.stroke();
    }
    ctx.restore();

    // 6. Draw 3D Jewel Tokens & Legal Move Halos
    const legalTokenSet = new Set(
      state.phase === 'choose_move' && state.legalMoves
        ? state.legalMoves.map((mv) => mv.tokenIdx)
        : []
    );
    const renderTokens = this.getLudoTokenRenderPositions(state, m);
    const basePawnR = Math.max(9, cs * 0.42);

    // Draw non-movable tokens first, then movable/moving tokens on top
    renderTokens.sort((a, b) => {
      const aPri = a.isMoving ? 2 : (a.playerId === state.currentPlayerIdx && legalTokenSet.has(a.tokenIdx) ? 1 : 0);
      const bPri = b.isMoving ? 2 : (b.playerId === state.currentPlayerIdx && legalTokenSet.has(b.tokenIdx) ? 1 : 0);
      return aPri - bPri;
    });

    for (const pt of renderTokens) {
      const isMovable =
        state.phase === 'choose_move' &&
        pt.playerId === state.currentPlayerIdx &&
        legalTokenSet.has(pt.tokenIdx) &&
        activePlayer?.type === 'human';

      const r = basePawnR * pt.scale;
      let bobY = 0;
      if (isMovable) {
        bobY = -Math.abs(Math.sin(timeSec * 6.5)) * 4.2;
        const pulseR = r * (1.28 + 0.18 * Math.sin(timeSec * 7.5));
        ctx.save();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.6;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(pt.cx, pt.cy + bobY, pulseR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = LUDO_COLORS[pt.playerId].light;
        ctx.lineWidth = 4.5;
        ctx.globalAlpha = 0.36;
        ctx.stroke();
        ctx.restore();
      }

      // Dynamic floor shadow underneath hopping tokens
      if (pt.isMoving && typeof pt.groundY === 'number') {
        const shScale = 1 - (pt.hopHeight || 0) * 0.38;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(pt.cx, pt.groundY + r * 0.18, r * 0.85 * shScale, r * 0.38 * shScale, 0, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(3, 8, 28, ${(0.42 * shScale).toFixed(2)})`;
        ctx.fill();
        ctx.restore();
      }

      const sp = getOrBuildLudoPawnSprite(skin.id, pt.playerId, r, this.dpr);
      if (pt.isMoving && (pt.squashX || pt.squashY)) {
        ctx.save();
        ctx.translate(pt.cx, pt.cy + bobY);
        ctx.scale(pt.squashX || 1, pt.squashY || 1);
        ctx.drawImage(sp.canvas, -sp.logicalSize / 2, -sp.logicalSize / 2, sp.logicalSize, sp.logicalSize);
        ctx.restore();
      } else {
        ctx.drawImage(
          sp.canvas,
          pt.cx - sp.logicalSize / 2,
          pt.cy + bobY - sp.logicalSize / 2,
          sp.logicalSize,
          sp.logicalSize
        );
      }
    }
    ctx.restore();

    // 7. Draw 4 Corner Player / Computer Badges
    for (let p = 0; p < 4; p++) {
      const player = state.players[p];
      const br = m.playerBadges[p];
      const col = LUDO_COLORS[p];
      const isTurn = state.currentPlayerIdx === p && !state.won;
      const doneCount = countFinishedTokens(player);

      ctx.save();
      if (player.type === 'off') ctx.globalAlpha = 0.38;
      roundedRectPath(ctx, br.x, br.y, br.w, br.h, 12);
      ctx.fillStyle = isTurn ? `${col.hex}36` : 'rgba(12, 17, 42, 0.86)';
      ctx.fill();
      ctx.lineWidth = isTurn ? 2.4 : 1.2;
      ctx.strokeStyle = isTurn ? col.hex : 'rgba(255,255,255,0.16)';
      ctx.stroke();

      // Color dot + Player label
      ctx.beginPath();
      ctx.arc(br.x + 14, br.y + br.h / 2, 6, 0, Math.PI * 2);
      ctx.fillStyle = col.hex;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const tag = player.type === 'off' ? 'OFF' : player.name;
      ctx.fillText(tag, br.x + 25, br.y + br.h * 0.36);

      // 4 mini home progress dots
      for (let d = 0; d < 4; d++) {
        ctx.beginPath();
        ctx.arc(br.x + 29 + d * 11, br.y + br.h * 0.72, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = d < doneCount ? '#FFD426' : 'rgba(255,255,255,0.22)';
        ctx.fill();
      }

      if (player.type === 'bot') {
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.font = '900 9px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('AI', br.x + br.w - 8, br.y + br.h * 0.36);
      }
      ctx.restore();
    }

    // 8. Draw Interactive 3D Dice at Bottom Center
    const dr = m.diceRect;
    const canHumanRoll =
      !state.won &&
      state.phase === 'wait_roll' &&
      activePlayer &&
      activePlayer.type === 'human' &&
      !state.diceRollAnim;
    this.drawLudoDice(
      ctx,
      dr.x + dr.size / 2,
      dr.y + dr.size / 2,
      dr.size,
      state.diceValue,
      activePlayer ? activePlayer.hex : '#FF2E93',
      state.diceRollAnim,
      canHumanRoll,
      timeSec
    );

    this.drawParticlesAndPopups(ctx);
  }

  // -------------------------
  // CUBE 2048 RENDERER (Goal Strip + Pair Glow + Clickable D-Pad)
  // -------------------------
  compute2048Metrics() {
    const w = this.width;
    const h = this.height;
    const padX = 16;
    const padTop = 44;
    const padBot = 92;
    const boardSide = Math.max(200, Math.min(w - padX * 2, h - padTop - padBot - 8, 430));
    const gap = Math.max(6, Math.round(boardSide * 0.025));
    const innerPad = Math.max(8, Math.round(boardSide * 0.03));
    const cellSize = (boardSide - innerPad * 2 - gap * (GRID_2048 - 1)) / GRID_2048;
    const x = (w - boardSide) / 2;
    const y = padTop + Math.max(4, (h - padTop - padBot - boardSide) / 2);

    this.cube2048Metrics = {
      x,
      y,
      side: boardSide,
      innerPad,
      gap,
      cellSize,
    };
    return this.cube2048Metrics;
  }

  get2048CellAtPoint(px, py) {
    const m = this.compute2048Metrics();
    for (let r = 0; r < GRID_2048; r++) {
      for (let c = 0; c < GRID_2048; c++) {
        const cx = m.x + m.innerPad + c * (m.cellSize + m.gap);
        const cy = m.y + m.innerPad + r * (m.cellSize + m.gap);
        if (px >= cx - m.gap * 0.5 && px <= cx + m.cellSize + m.gap * 0.5 && py >= cy - m.gap * 0.5 && py <= cy + m.cellSize + m.gap * 0.5) {
          return { r, c };
        }
      }
    }
    return null;
  }

  get2048DpadAtPoint(px, py) {
    if (!this.c2048DpadRects) return null;
    for (const [dir, rect] of Object.entries(this.c2048DpadRects)) {
      if (px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h) {
        return dir;
      }
    }
    return null;
  }

  render2048Mode(state, dt, timeSec) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const skin = getSkinById('cube2048', state.skinId);
    const isGold = skin.id === 'cube2048_gold';
    const isCobalt = skin.id === 'cube2048_cobalt';

    this.drawSkinBackground(ctx, w, h, skin, timeSec, 'cube2048');
    const m = this.compute2048Metrics();
    this.updateParticlesAndPopups(dt);

    const cellCoord = (r, c) => ({
      x: m.x + m.innerPad + c * (m.cellSize + m.gap),
      y: m.y + m.innerPad + r * (m.cellSize + m.gap),
    });

    // 1. Cached Static 2048 Grid & 16 Sunken Sockets (60 FPS optimization)
    const c2048CacheKey = `cube2048|${skin.id}|${m.side.toFixed(1)}|${this.dpr}`;
    if (this.boardCacheKey !== c2048CacheKey) {
      this.boardCacheKey = c2048CacheKey;
      const bc = this.boardCacheCanvas;
      const pad = 8;
      bc.width = Math.ceil((m.side + pad * 2) * this.dpr);
      bc.height = Math.ceil((m.side + pad * 2) * this.dpr);
      const bctx = bc.getContext('2d');
      bctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      roundedRectPath(bctx, pad - 4, pad - 4, m.side + 8, m.side + 8, 24);
      bctx.strokeStyle = isGold
        ? 'rgba(255, 215, 0, 0.28)'
        : isCobalt
        ? 'rgba(0, 229, 255, 0.34)'
        : 'rgba(0, 255, 229, 0.26)';
      bctx.lineWidth = 6;
      bctx.stroke();

      roundedRectPath(bctx, pad, pad, m.side, m.side, 22);
      bctx.fillStyle = isGold
        ? 'rgba(28, 17, 7, 0.92)'
        : isCobalt
        ? 'rgba(6, 22, 66, 0.92)'
        : 'rgba(8, 13, 36, 0.92)';
      bctx.fill();
      bctx.lineWidth = 2.6;
      bctx.strokeStyle = isGold
        ? 'rgba(255, 215, 0, 0.66)'
        : isCobalt
        ? 'rgba(0, 229, 255, 0.72)'
        : 'rgba(0, 255, 229, 0.62)';
      bctx.stroke();

      for (let r = 0; r < GRID_2048; r++) {
        for (let c = 0; c < GRID_2048; c++) {
          const sx = pad + m.innerPad + c * (m.cellSize + m.gap);
          const sy = pad + m.innerPad + r * (m.cellSize + m.gap);
          roundedRectPath(bctx, sx, sy, m.cellSize, m.cellSize, Math.max(8, m.cellSize * 0.2));
          bctx.fillStyle = isGold
            ? 'rgba(255, 215, 130, 0.08)'
            : isCobalt
            ? 'rgba(56, 189, 248, 0.1)'
            : 'rgba(255, 255, 255, 0.065)';
          bctx.fill();
          bctx.lineWidth = 1;
          bctx.strokeStyle = isCobalt ? 'rgba(0, 229, 255, 0.16)' : 'rgba(255, 255, 255, 0.08)';
          bctx.stroke();
        }
      }
    }

    ctx.drawImage(this.boardCacheCanvas, m.x - 8, m.y - 8, m.side + 16, m.side + 16);

    // 2. Top Goal Strip (crystal-clear target preview above board)
    ctx.save();
    const goalPillW = Math.min(310, Math.max(230, m.side));
    const goalPillH = 32;
    const goalPillX = w / 2 - goalPillW / 2;
    const goalPillY = Math.max(6, m.y - 40);
    roundedRectPath(ctx, goalPillX, goalPillY, goalPillW, goalPillH, 16);
    ctx.fillStyle = 'rgba(6, 12, 36, 0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 245, 212, 0.36)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const goalMiniSize = 22;
    const goalSp = getOrBuild2048Sprite(skin.id, state.targetTile, goalMiniSize, this.dpr);
    ctx.fillStyle = '#E2F5FF';
    ctx.font = '800 11.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const captionTop = state.hammerArmed ? 'Tap any cube to smash!' : 'Match same numbers (2+2=4) -> Goal:';
    ctx.fillText(captionTop, goalPillX + 12, goalPillY + goalPillH / 2 + 0.5);
    ctx.drawImage(goalSp.canvas, goalPillX + goalPillW - goalMiniSize - 10, goalPillY + (goalPillH - goalMiniSize) / 2, goalSp.size, goalSp.size);
    ctx.restore();

    // 3. Tiles (sliding transition OR resting board with pop/spawn bounce)
    if (state.slideAnim) {
      const t = easeOutCubic(Math.min(1, state.slideAnim.progress));
      for (const mv of state.slideAnim.items) {
        const pA = cellCoord(mv.fromR, mv.fromC);
        const pB = cellCoord(mv.toR, mv.toC);
        const dx = pA.x + (pB.x - pA.x) * t;
        const dy = pA.y + (pB.y - pA.y) * t;
        const sp = getOrBuild2048Sprite(skin.id, mv.val, m.cellSize, this.dpr);
        ctx.drawImage(sp.canvas, dx, dy, sp.size, sp.size);
      }
    } else {
      const mergePairs = findMergeablePairs2048(state.board);
      const mergeSet = new Set();
      for (const pr of mergePairs) {
        mergeSet.add(`${pr.r1},${pr.c1}`);
        mergeSet.add(`${pr.r2},${pr.c2}`);
      }

      for (let r = 0; r < GRID_2048; r++) {
        for (let c = 0; c < GRID_2048; c++) {
          const cell = state.board[r][c];
          if (!cell) continue;
          const pt = cellCoord(r, c);
          const sp = getOrBuild2048Sprite(skin.id, cell.val, m.cellSize, this.dpr);
          const sc = (cell.spawnScale || 1) * (cell.popScale || 1);
          if (Math.abs(sc - 1) > 0.01) {
            ctx.save();
            ctx.translate(pt.x + m.cellSize / 2, pt.y + m.cellSize / 2);
            ctx.scale(sc, sc);
            ctx.drawImage(sp.canvas, -sp.size / 2, -sp.size / 2, sp.size, sp.size);
            ctx.restore();
          } else {
            ctx.drawImage(sp.canvas, pt.x, pt.y, sp.size, sp.size);
          }

          if (mergeSet.has(`${r},${c}`)) {
            const glowAlpha = (0.4 + 0.35 * Math.sin(timeSec * 5)).toFixed(2);
            ctx.save();
            roundedRectPath(ctx, pt.x + 1.5, pt.y + 1.5, m.cellSize - 3, m.cellSize - 3, Math.max(8, m.cellSize * 0.2));
            ctx.strokeStyle = `rgba(255, 255, 255, ${glowAlpha})`;
            ctx.lineWidth = 2.4;
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // Draw subtle pulsing "+" connector between matching adjacent/unobstructed pairs
      const pairPulse = 0.55 + 0.45 * Math.sin(timeSec * 5);
      for (const pr of mergePairs) {
        const p1 = cellCoord(pr.r1, pr.c1);
        const p2 = cellCoord(pr.r2, pr.c2);
        const cx1 = p1.x + m.cellSize / 2;
        const cy1 = p1.y + m.cellSize / 2;
        const cx2 = p2.x + m.cellSize / 2;
        const cy2 = p2.y + m.cellSize / 2;
        const midX = (cx1 + cx2) * 0.5;
        const midY = (cy1 + cy2) * 0.5;
        ctx.save();
        ctx.strokeStyle = `rgba(0, 245, 212, ${(0.34 + 0.25 * pairPulse).toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(cx1, cy1);
        ctx.lineTo(cx2, cy2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.beginPath();
        ctx.arc(midX, midY, 9, 0, Math.PI * 2);
        ctx.fillStyle = '#041428';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#00F5D4';
        ctx.stroke();
        ctx.fillStyle = '#00F5D4';
        ctx.font = '900 12px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+', midX, midY + 0.5);
        ctx.restore();
      }
    }

    // 4. Smash Hammer Armed Overlay
    if (state.hammerArmed) {
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 8);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 212, 38, ${(0.48 + pulse * 0.45).toFixed(2)})`;
      ctx.lineWidth = 3.5;
      roundedRectPath(ctx, m.x - 4, m.y - 4, m.side + 8, m.side + 8, 24);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Directional Hint Overlay
    if (state.hint2048) {
      const dirAngle = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[state.hint2048] ?? 0;
      const bounce = Math.sin(timeSec * 8) * 9;
      ctx.save();
      ctx.translate(m.x + m.side / 2, m.y + m.side / 2);
      ctx.rotate(dirAngle);
      ctx.translate(bounce, 0);

      ctx.fillStyle = 'rgba(0, 245, 212, 0.92)';
      ctx.strokeStyle = '#041424';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(32, 0);
      ctx.lineTo(-4, -22);
      ctx.lineTo(4, -8);
      ctx.lineTo(-30, -8);
      ctx.lineTo(-30, 8);
      ctx.lineTo(4, 8);
      ctx.lineTo(-4, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 6. Clickable 3D D-Pad Buttons below board + Swipe tip
    const btnDirs = ['left', 'up', 'down', 'right'];
    const gapD = 10;
    const bw = Math.min(68, Math.max(52, (m.side - gapD * 3) / 4));
    const bh = 48;
    const totalDpadW = bw * 4 + gapD * 3;
    const startDx = w / 2 - totalDpadW / 2;
    const dpadY = m.y + m.side + 12;
    this.c2048DpadRects = {};

    btnDirs.forEach((dir, idx) => {
      const bx = startDx + idx * (bw + gapD);
      const by = dpadY;
      this.c2048DpadRects[dir] = { x: bx, y: by, w: bw, h: bh };
      const isHinted = state.hint2048 === dir;

      ctx.save();
      // 3D beveled button shadow
      roundedRectPath(ctx, bx, by + 3, bw, bh, 14);
      ctx.fillStyle = isHinted ? '#007864' : 'rgba(2, 6, 22, 0.72)';
      ctx.fill();

      roundedRectPath(ctx, bx, by, bw, bh, 14);
      const bGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
      if (isHinted) {
        bGrad.addColorStop(0, '#00F5D4');
        bGrad.addColorStop(1, '#00A8FF');
      } else {
        bGrad.addColorStop(0, 'rgba(38, 62, 130, 0.92)');
        bGrad.addColorStop(1, 'rgba(14, 24, 64, 0.96)');
      }
      ctx.fillStyle = bGrad;
      ctx.fill();
      ctx.lineWidth = isHinted ? 2.2 : 1.5;
      ctx.strokeStyle = isHinted ? '#FFFFFF' : 'rgba(112, 199, 255, 0.42)';
      ctx.stroke();

      // Draw crisp directional arrow vector inside button
      const acx = bx + bw / 2;
      const acy = by + bh / 2;
      const rotMap = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
      ctx.translate(acx, acy);
      ctx.rotate(rotMap[dir]);
      ctx.fillStyle = isHinted ? '#041424' : '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-2, -10);
      ctx.lineTo(-2, -4);
      ctx.lineTo(-10, -4);
      ctx.lineTo(-10, 4);
      ctx.lineTo(-2, 4);
      ctx.lineTo(-2, 10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    ctx.save();
    ctx.fillStyle = 'rgba(200, 225, 255, 0.78)';
    ctx.font = '700 10.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Tap Arrows or Swipe to slide all cubes', w / 2, dpadY + bh + 14);
    ctx.restore();

    this.drawParticlesAndPopups(ctx);
  }

  computeStateWarMetrics() {
    const w = Math.max(1, this.width);
    const h = Math.max(1, this.height);
    this.stateWarMetrics = { x: 0, y: 0, w, h };
    return this.stateWarMetrics;
  }

  worldToScreenStateWar(wx, wy, state) {
    const m = this.computeStateWarMetrics();
    const cx = m.x + m.w * 0.5;
    const cy = m.y + m.h * 0.5;
    const zoom = state.zoom || 1;
    const panX = state.panX || 0;
    const panY = state.panY || 0;
    return {
      x: cx + (wx - 0.5 - panX) * m.w * zoom,
      y: cy + (wy - 0.5 - panY) * m.h * zoom,
    };
  }

  screenToWorldStateWar(px, py, state) {
    const m = this.computeStateWarMetrics();
    const cx = m.x + m.w * 0.5;
    const cy = m.y + m.h * 0.5;
    const zoom = state.zoom || 1;
    const panX = state.panX || 0;
    const panY = state.panY || 0;
    return {
      x: 0.5 + panX + (px - cx) / (m.w * zoom),
      y: 0.5 + panY + (py - cy) / (m.h * zoom),
    };
  }

  hitTestStateWar(px, py, state) {
    const m = this.computeStateWarMetrics();
    if (px < m.x || px > m.x + m.w || py < m.y || py > m.y + m.h) return -1;
    const wp = this.screenToWorldStateWar(px, py, state);
    for (let i = 0; i < state.states.length; i++) {
      if (pointInPolygon(wp.x, wp.y, state.states[i].poly)) {
        return state.states[i].id;
      }
    }
    // Fallback centroid hit radius for tight zoomed-out corners
    let bestId = -1;
    let bestD2 = (0.045 / (state.zoom || 1)) ** 2;
    for (const s of state.states) {
      const dx = wp.x - s.cx;
      const dy = wp.y - s.cy;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestId = s.id;
      }
    }
    return bestId;
  }

  renderStateWarMode(state, dt, timeSec) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const skin = getSkinById('statewar', state.skinId);

    // Crisp light State.io ocean backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#EEF3F7');
    bgGrad.addColorStop(0.55, '#E4ECF2');
    bgGrad.addColorStop(1, '#DCE6EE');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    const m = this.computeStateWarMetrics();
    this.updateParticlesAndPopups(dt);

    const zoom = state.zoom || 1;
    const panX = state.panX || 0;
    const panY = state.panY || 0;
    const badgeScale = Math.min(1.42, Math.max(0.86, Math.sqrt(zoom)));

    // Helper for world -> viewport screen coords
    const tracePoly = (targetCtx, poly, ox = 0, oy = 0, baseX = m.x, baseY = m.y) => {
      const cx0 = baseX + m.w * 0.5;
      const cy0 = baseY + m.h * 0.5;
      targetCtx.beginPath();
      for (let i = 0; i < poly.length; i++) {
        const sx = cx0 + (poly[i].x - 0.5 - panX) * m.w * zoom;
        const sy = cy0 + (poly[i].y - 0.5 - panY) * m.h * zoom;
        if (i === 0) targetCtx.moveTo(sx + ox, sy + oy);
        else targetCtx.lineTo(sx + ox, sy + oy);
      }
      targetCtx.closePath();
    };

    // 1. Cached State.io Light Map + Faint Neighbor Continents + Crisp White-Bordered Flat Territories
    const ownersSig = state.states.map((s) => `${s.owner}:${s.fortLevel || 0}`).join(',');
    const swCacheKey = `sw_sio_v1|${skin.id}|${state.level}|${m.w.toFixed(1)}|${m.h.toFixed(1)}|${zoom.toFixed(3)}|${panX.toFixed(4)}|${panY.toFixed(4)}|${this.dpr}|${ownersSig}`;
    if (this.boardCacheKey !== swCacheKey) {
      this.boardCacheKey = swCacheKey;
      const bc = this.boardCacheCanvas;
      bc.width = Math.ceil(m.w * this.dpr);
      bc.height = Math.ceil(m.h * this.dpr);
      const bctx = bc.getContext('2d');
      bctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      bctx.save();
      const seaGrad = bctx.createLinearGradient(0, 0, 0, m.h);
      seaGrad.addColorStop(0, '#EEF3F7');
      seaGrad.addColorStop(1, '#DFE8F0');
      bctx.fillStyle = seaGrad;
      bctx.fillRect(0, 0, m.w, m.h);

      // Subtle distant landmass silhouettes around edges (exact State.io map feel)
      bctx.fillStyle = '#D5DFE7';
      bctx.beginPath();
      bctx.ellipse(m.w * 0.04, m.h * 0.25, m.w * 0.16, m.h * 0.22, -0.25, 0, Math.PI * 2);
      bctx.fill();
      bctx.beginPath();
      bctx.ellipse(m.w * 0.98, m.h * 0.62, m.w * 0.18, m.h * 0.28, 0.2, 0, Math.PI * 2);
      bctx.fill();
      bctx.beginPath();
      bctx.ellipse(m.w * 0.14, m.h * 0.92, m.w * 0.22, m.h * 0.12, 0.12, 0, Math.PI * 2);
      bctx.fill();

      // Soft continent drop shadow under the states
      for (const s of state.states) {
        if (s.poly.length < 3) continue;
        tracePoly(bctx, s.poly, 0, 6 * zoom, 0, 0);
        bctx.fillStyle = 'rgba(42, 62, 86, 0.11)';
        bctx.fill();
      }

      // Clean State.io pastel-vibrant flat territories with crisp white borders
      for (const s of state.states) {
        if (s.poly.length < 3) continue;
        const fac = STATE_FACTIONS[s.owner] || STATE_FACTIONS[0];
        const cpX = m.w * 0.5 + (s.cx - 0.5 - panX) * m.w * zoom;
        const cpY = m.h * 0.5 + (s.cy - 0.5 - panY) * m.h * zoom;

        tracePoly(bctx, s.poly, 0, 0, 0, 0);
        const polyGrad = bctx.createLinearGradient(
          cpX - 42 * zoom,
          cpY - 42 * zoom,
          cpX + 46 * zoom,
          cpY + 46 * zoom
        );
        // Subtle gentle tint so adjacent same-color states feel alive like State.io
        polyGrad.addColorStop(0, fac.light);
        polyGrad.addColorStop(0.6, fac.hex);
        polyGrad.addColorStop(1, fac.hex);
        bctx.fillStyle = polyGrad;
        bctx.fill();

        // Crisp pure-white State.io border separating every state
        bctx.lineJoin = 'round';
        bctx.lineCap = 'round';
        bctx.strokeStyle = '#FFFFFF';
        bctx.lineWidth = 2.8 * Math.min(1.25, Math.sqrt(zoom));
        bctx.stroke();
      }
      bctx.restore();
    }

    // Blit cached State.io map
    ctx.save();
    ctx.drawImage(this.boardCacheCanvas, m.x, m.y, m.w, m.h);

    const selectedState =
      state.selectedStateId !== null && state.selectedStateId !== undefined
        ? state.states[state.selectedStateId]
        : null;
    const validTargetSet = new Set(selectedState ? selectedState.neighbors : []);

    // Dynamic Territory Capture Flashes & Selection/Target Borders
    for (const s of state.states) {
      if (s.poly.length < 3) continue;
      const isSel = state.selectedStateId === s.id || state.dragFromId === s.id;
      const isHoverTarget = state.dragHoverId === s.id && state.dragFromId !== null && state.dragFromId !== s.id;
      const isTargetable = validTargetSet.has(s.id);
      if (!isSel && !isHoverTarget && !isTargetable && !(s.captureFlash > 0)) continue;

      tracePoly(ctx, s.poly, 0, 0, m.x, m.y);
      if (s.captureFlash > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(s.captureFlash * 0.65).toFixed(2)})`;
        ctx.fill();
      }
      ctx.lineJoin = 'round';
      if (isSel) {
        const pulse = 0.5 + 0.5 * Math.sin(timeSec * 8);
        ctx.strokeStyle = '#1458E0';
        ctx.lineWidth = 3.8 + pulse * 1.4;
        ctx.stroke();
      } else if (isHoverTarget) {
        ctx.strokeStyle = '#111820';
        ctx.lineWidth = 4.0;
        ctx.stroke();
      } else if (isTargetable) {
        const pulse = 0.45 + 0.45 * Math.sin(timeSec * 7);
        ctx.strokeStyle = `rgba(20, 88, 224, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 2.8;
        ctx.stroke();
      }
    }

    // State.io Segmented Top Territory Balance Bar inside canvas
    const factionCounts = new Map();
    let totalStates = 0;
    for (const s of state.states) {
      factionCounts.set(s.owner, (factionCounts.get(s.owner) || 0) + 1);
      totalStates += 1;
    }
    if (totalStates > 0) {
      const order = [1, 2, 3, 4, 5, 0];
      if (!state._smoothBal) {
        state._smoothBal = {};
        for (const fid of order) {
          state._smoothBal[fid] = (factionCounts.get(fid) || 0) / totalStates;
        }
      }
      const lerpAlpha = Math.min(1, Math.max(0.06, dt * 6.5));
      let sumSmooth = 0;
      for (const fid of order) {
        const target = (factionCounts.get(fid) || 0) / totalStates;
        const cur = state._smoothBal[fid] ?? target;
        const next = cur + (target - cur) * lerpAlpha;
        state._smoothBal[fid] = next < 0.001 && target === 0 ? 0 : next;
        sumSmooth += state._smoothBal[fid];
      }
      const barW = Math.min(264, m.w * 0.66);
      const barH = 12;
      const barX = m.x + (m.w - barW) * 0.5;
      const barY = m.y + Math.max(108, m.h * 0.145);
      ctx.save();
      roundedRectPath(ctx, barX - 2, barY - 2, barW + 4, barH + 4, 8);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = 'rgba(20, 32, 48, 0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();

      roundedRectPath(ctx, barX, barY, barW, barH, 6);
      ctx.clip();
      let curX = barX;
      const norm = sumSmooth > 0 ? sumSmooth : 1;
      for (const fid of order) {
        const frac = (state._smoothBal[fid] || 0) / norm;
        if (frac <= 0.001) continue;
        const segW = frac * barW;
        const fac = STATE_FACTIONS[fid] || STATE_FACTIONS[0];
        ctx.fillStyle = fac.hex;
        ctx.fillRect(curX, barY, segW + 0.6, barH);
        if (curX > barX) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(curX - 0.8, barY, 1.6, barH);
        }
        curX += segW;
      }
      // Subtle glossy top highlight across the balance bar
      const barSheen = ctx.createLinearGradient(0, barY, 0, barY + barH);
      barSheen.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
      barSheen.addColorStop(0.55, 'rgba(255, 255, 255, 0.04)');
      barSheen.addColorStop(1, 'rgba(0, 0, 0, 0.08)');
      ctx.fillStyle = barSheen;
      ctx.fillRect(barX, barY, barW, barH);
      ctx.restore();
    }

    // 4. Clean Dashed Neighbor Hint when Selected
    if (selectedState && selectedState.owner === 1) {
      const fromPt = this.worldToScreenStateWar(selectedState.cx, selectedState.cy, state);
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.lineDashOffset = -timeSec * 28;
      ctx.lineWidth = 2.4;
      for (const nbId of selectedState.neighbors) {
        const nb = state.states[nbId];
        if (!nb) continue;
        const toPt = this.worldToScreenStateWar(nb.cx, nb.cy, state);
        ctx.strokeStyle = nb.owner === 1 ? 'rgba(46, 98, 127, 0.45)' : 'rgba(20, 24, 31, 0.42)';
        ctx.beginPath();
        ctx.moveTo(fromPt.x, fromPt.y);
        ctx.lineTo(toPt.x, toPt.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4b. Active Troop Stream Subtle Guide Lines
    if (state.streams && state.streams.length > 0) {
      for (const stream of state.streams) {
        const fromS = state.states[stream.fromId];
        const toS = state.states[stream.toId];
        if (!fromS || !toS) continue;
        const p1 = this.worldToScreenStateWar(fromS.cx, fromS.cy, state);
        const p2 = this.worldToScreenStateWar(toS.cx, toS.cy, state);
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 3.2 * badgeScale;
        ctx.setLineDash([6, 7]);
        ctx.lineDashOffset = -timeSec * 40;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 5. Marching Troop Columns (Crisp State.io Round Dot Formations!)
    for (const march of state.marches) {
      const fromS = state.states[march.fromId];
      const toS = state.states[march.toId];
      if (!fromS || !toS) continue;
      const p1 = this.worldToScreenStateWar(fromS.cx, fromS.cy, state);
      const p2 = this.worldToScreenStateWar(toS.cx, toS.cy, state);
      const fac = STATE_FACTIONS[march.owner] || STATE_FACTIONS[1];
      const dotColor = fac.dot || fac.dark || '#2E627F';

      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / len;
      const uy = dy / len;
      const pxN = -uy;
      const pyN = ux;

      const prog = Math.max(0, Math.min(1, march.progress));
      const dotCount = Math.min(9, Math.max(3, Math.ceil(march.amount / 2)));
      const cols = dotCount >= 6 ? 3 : 2;
      const dotR = 4.6 * badgeScale;

      ctx.save();
      for (let i = dotCount - 1; i >= 0; i--) {
        const row = Math.floor(i / cols);
        const col = i % cols;
        const tUnit = Math.max(0, Math.min(1, prog - row * 0.052));
        const lateralCenter = (cols - 1) * 0.5;
        const lateral = (col - lateralCenter) * 10.5 * badgeScale;
        const bob = Math.sin(timeSec * 14 + i * 1.1) * 1.2;
        const mx = p1.x + dx * tUnit + pxN * lateral;
        const my = p1.y + dy * tUnit + pyN * lateral + bob;

        // Soft State.io shadow
        ctx.beginPath();
        ctx.arc(mx, my + 1.8, dotR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
        ctx.fill();

        // Crisp flat dot
        ctx.beginPath();
        ctx.arc(mx, my, dotR, 0, Math.PI * 2);
        ctx.fillStyle = dotColor;
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. State.io Circular State Dots & Bold Dark Troop Count Underneath
    for (const s of state.states) {
      const fac = STATE_FACTIONS[s.owner] || STATE_FACTIONS[0];
      const cp = this.worldToScreenStateWar(s.cx, s.cy, state);
      const pulseScale = 1 + (s.pulseAnim || 0) * 0.18;
      const r = (s.isCapital ? 16.5 : 14.5) * badgeScale * pulseScale;
      const dotColor = s.owner === 0 ? '#FFFFFF' : (fac.dot || fac.dark);

      ctx.save();
      ctx.translate(cp.x, cp.y - 4 * badgeScale);

      // Subtle selection glow ring
      if (state.selectedStateId === s.id) {
        const pulse = 0.5 + 0.5 * Math.sin(timeSec * 8);
        ctx.beginPath();
        ctx.arc(0, 0, r + 5.5 + pulse * 2.5, 0, Math.PI * 2);
        ctx.strokeStyle = '#1458E0';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Soft drop shadow beneath circle
      ctx.beginPath();
      ctx.arc(0, 2.2, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
      ctx.fill();

      // Main State.io flat circular troop emblem
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = dotColor;
      ctx.fill();

      // For fortified / capital states, draw a crisp mini inner star/crown emblem or fort ring
      if ((s.fortLevel || 0) > 0 && s.owner > 1) {
        ctx.beginPath();
        ctx.arc(0, 0, r + 3.2, 0, Math.PI * 2);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.0;
        ctx.stroke();
      }
      if (s.isCapital && s.owner > 0) {
        // Clean State.io mini tri-stripe flag badge inside the capital circle
        const fw = r * 1.1;
        const fh = r * 0.72;
        ctx.save();
        roundedRectPath(ctx, -fw / 2, -fh / 2, fw, fh, 3);
        ctx.clip();
        ctx.fillStyle = '#FFD82E';
        ctx.fillRect(-fw / 2, -fh / 2, fw, fh / 3);
        ctx.fillStyle = fac.hex;
        ctx.fillRect(-fw / 2, -fh / 6, fw, fh / 3);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-fw / 2, fh / 6, fw, fh / 3);
        ctx.restore();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        roundedRectPath(ctx, -fw / 2, -fh / 2, fw, fh, 3);
        ctx.stroke();
      }

      // Bold dark troop number neatly BELOW the circular dot (exact State.io style!)
      const countTxt = String(Math.floor(s.troops));
      const fontSz = Math.round(13.5 * badgeScale);
      ctx.font = `900 ${fontSz}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      // Crisp thin white halo so number stays 100% legible over any border/march
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.strokeText(countTxt, 0, r + 3.5 * badgeScale);
      ctx.fillStyle = '#111820';
      ctx.fillText(countTxt, 0, r + 3.5 * badgeScale);
      ctx.restore();
    }

    // 6b. Interactive Map Relic Shrines on Territories
    for (const art of state.mapArtifacts || []) {
      if (art.collected) continue;
      const host = state.states[art.stateId];
      if (!host) continue;
      const cp = this.worldToScreenStateWar(host.cx, host.cy, state);
      const bob = Math.sin(timeSec * 3.2 + (art.pulsePhase || 0)) * 3.5;
      const rx = cp.x + 21 * badgeScale;
      const ry = cp.y - 21 * badgeScale + bob;
      const ar = 11 * badgeScale;

      ctx.save();
      ctx.translate(rx, ry);

      // Rotating artifact shrine halo
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, ar * 2.1);
      aura.addColorStop(0, `${art.hex}AA`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, ar * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.rotate(timeSec * 1.4);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = art.hex;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, ar * 1.25, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(0, 0, ar, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(5, 10, 28, 0.86)';
      ctx.fill();
      ctx.strokeStyle = art.hex;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      this.drawCanvasArtifactGlyph(ctx, 0, 0, ar * 0.72, art.shape, art.hex, art.secondary);
      ctx.restore();
    }

    // 7. Drag Aiming Beam
    if (state.dragFromId !== null && state.dragPos) {
      const fromS = state.states[state.dragFromId];
      if (fromS) {
        const p1 = this.worldToScreenStateWar(fromS.cx, fromS.cy, state);
        let p2 = state.dragPos;
        let isValid = false;
        if (state.dragHoverId !== null && fromS.neighbors.includes(state.dragHoverId)) {
          const hs = state.states[state.dragHoverId];
          if (hs) {
            p2 = this.worldToScreenStateWar(hs.cx, hs.cy, state);
            isValid = true;
          }
        }
        ctx.save();
        ctx.strokeStyle = isValid ? '#00E5FF' : 'rgba(255, 212, 38, 0.85)';
        ctx.lineWidth = isValid ? 5 : 3.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        ctx.translate(p2.x, p2.y);
        ctx.rotate(ang);
        ctx.fillStyle = isValid ? '#00E5FF' : '#FFD426';
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-9, -8);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-9, 8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // 8. Tactical Hint Arrow Overlay
    if (state.stateWarHint) {
      const fromS = state.states[state.stateWarHint.fromId];
      const toS = state.states[state.stateWarHint.toId];
      if (fromS && toS) {
        const p1 = this.worldToScreenStateWar(fromS.cx, fromS.cy, state);
        const p2 = this.worldToScreenStateWar(toS.cx, toS.cy, state);
        const pulse = 0.55 + 0.45 * Math.sin(timeSec * 7);
        ctx.save();
        ctx.strokeStyle = `rgba(255, 212, 38, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 4.5;
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -timeSec * 34;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        ctx.setLineDash([]);
        ctx.translate(p2.x - Math.cos(ang) * 14, p2.y - Math.sin(ang) * 14);
        ctx.rotate(ang);
        ctx.fillStyle = '#FFD426';
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-8, -8);
        ctx.lineTo(-8, 8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore(); // end full-screen tactical viewport

    // 9. Floating Tactical Status Pill above bottom dock
    ctx.save();
    const tierTxt = (state.config?.enemyTierLabel || 'Scout').toUpperCase();
    const pillW = Math.min(324, m.w - 28);
    const pillY = Math.max(120, h - 98);
    roundedRectPath(ctx, w / 2 - pillW / 2, pillY, pillW, 26, 13);
    ctx.fillStyle = 'rgba(9, 13, 24, 0.86)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(22, 139, 255, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 10.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const caption =
      state.selectedStateId !== null && state.states[state.selectedStateId]?.owner === 1
        ? `LV.${state.level} ${tierTxt} \u2022 Tap glowing neighbor to strike!`
        : `LV.${state.level} ${tierTxt} \u2022 Drag from blue base to conquer`;
    ctx.fillText(caption, w / 2, pillY + 13);
    ctx.restore();

    this.drawParticlesAndPopups(ctx);
  }

  // -------------------------
  // SNAKE ARENA (SLITHER) 60 FPS RENDERER
  // -------------------------
  renderAgarioMode(state, dt, timeSec) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const skin = getSkinById('agario', state.skinId);
    const isGalaxy = skin.id === 'agario_galaxy';
    const isCyber = skin.id === 'agario_cyber';
    const isGold = skin.id === 'agario_gold';
    const isInferno = skin.id === 'agario_inferno';

    this.drawSkinBackground(ctx, w, h, skin, timeSec, 'agario');
    this.updateParticlesAndPopups(dt);

    const zoom = state.camZoom || 1;
    const camX = state.camX || state.arenaSize * 0.5;
    const camY = state.camY || state.arenaSize * 0.5;
    const halfViewW = (w * 0.5) / zoom + 160;
    const halfViewH = (h * 0.5) / zoom + 160;

    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);

    // 1. Arena Floor & Precision Coordinate Grid
    const minGX = Math.max(0, Math.floor((camX - halfViewW) / 90) * 90);
    const maxGX = Math.min(state.arenaSize, Math.ceil((camX + halfViewW) / 90) * 90);
    const minGY = Math.max(0, Math.floor((camY - halfViewH) / 90) * 90);
    const maxGY = Math.min(state.arenaSize, Math.ceil((camY + halfViewH) / 90) * 90);

    ctx.fillStyle = isGalaxy
      ? 'rgba(11, 5, 34, 0.66)'
      : isCyber
      ? 'rgba(20, 4, 38, 0.66)'
      : isGold
      ? 'rgba(24, 15, 4, 0.66)'
      : isInferno
      ? 'rgba(28, 4, 12, 0.66)'
      : 'rgba(2, 14, 28, 0.66)';
    ctx.fillRect(0, 0, state.arenaSize, state.arenaSize);

    ctx.strokeStyle = isGalaxy
      ? 'rgba(212, 56, 255, 0.14)'
      : isCyber
      ? 'rgba(255, 46, 166, 0.16)'
      : isGold
      ? 'rgba(255, 230, 0, 0.13)'
      : isInferno
      ? 'rgba(255, 30, 86, 0.15)'
      : 'rgba(0, 255, 157, 0.12)';
    ctx.lineWidth = 1.2 / zoom;
    ctx.beginPath();
    for (let gx = minGX; gx <= maxGX; gx += 90) {
      ctx.moveTo(gx, minGY);
      ctx.lineTo(gx, maxGY);
    }
    for (let gy = minGY; gy <= maxGY; gy += 90) {
      ctx.moveTo(minGX, gy);
      ctx.lineTo(maxGX, gy);
    }
    ctx.stroke();

    // Glowing intersection dots
    ctx.fillStyle = isGold ? 'rgba(255, 230, 0, 0.25)' : isInferno ? 'rgba(255, 107, 0, 0.25)' : 'rgba(0, 255, 157, 0.22)';
    for (let gx = minGX; gx <= maxGX; gx += 180) {
      for (let gy = minGY; gy <= maxGY; gy += 180) {
        ctx.fillRect(gx - 2, gy - 2, 4, 4);
      }
    }

    // Pulsing Laser Arena Perimeter
    const borderPulse = 0.72 + 0.28 * Math.sin(timeSec * 4.5);
    const borderColor = isCyber ? '#FF2EA6' : isGalaxy ? '#D438FF' : isGold ? '#FFE600' : isInferno ? '#FF1E56' : '#00FF9D';
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 12 / zoom;
    ctx.globalAlpha = 0.28 * borderPulse;
    ctx.strokeRect(-5, -5, state.arenaSize + 10, state.arenaSize + 10);
    ctx.globalAlpha = 0.95;
    ctx.lineWidth = 4 / zoom;
    ctx.strokeRect(0, 0, state.arenaSize, state.arenaSize);
    ctx.globalAlpha = 1;

    // 1b. Holographic Visual Cyber-Ruins & Energy Rings on Arena Floor
    ctx.save();
    const ruinStep = 360;
    const minRX = Math.max(180, Math.floor((camX - halfViewW) / ruinStep) * ruinStep);
    const maxRX = Math.min(state.arenaSize - 180, Math.ceil((camX + halfViewW) / ruinStep) * ruinStep);
    const minRY = Math.max(180, Math.floor((camY - halfViewH) / ruinStep) * ruinStep);
    const maxRY = Math.min(state.arenaSize - 180, Math.ceil((camY + halfViewH) / ruinStep) * ruinStep);
    ctx.strokeStyle = isGold ? 'rgba(255, 230, 0, 0.14)' : isInferno ? 'rgba(255, 107, 0, 0.14)' : 'rgba(0, 245, 233, 0.14)';
    ctx.lineWidth = 1.6 / zoom;
    for (let rx = minRX; rx <= maxRX; rx += ruinStep) {
      for (let ry = minRY; ry <= maxRY; ry += ruinStep) {
        ctx.beginPath();
        ctx.arc(rx, ry, 42, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3 + timeSec * 0.2;
          const hx = rx + Math.cos(a) * 26;
          const hy = ry + Math.sin(a) * 26;
          if (k === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.restore();

    // 2. Shining Food Pellets
    for (const f of state.foods) {
      if (
        f.x < camX - halfViewW ||
        f.x > camX + halfViewW ||
        f.y < camY - halfViewH ||
        f.y > camY + halfViewH
      ) {
        continue;
      }
      const col = AGARIO_CELL_COLORS[f.colorIdx % AGARIO_CELL_COLORS.length];
      const bob = 1 + 0.16 * Math.sin(timeSec * 4.5 + f.phase);
      const fr = f.r * bob;

      ctx.fillStyle = `${col.hex}44`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, fr * 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = col.hex;
      ctx.beginPath();
      ctx.arc(f.x, f.y, fr, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(f.x - fr * 0.26, f.y - fr * 0.26, fr * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2b. Collectible Glowing Snake Arena Artifacts!
    for (const art of state.arenaArtifacts || []) {
      if (
        art.x < camX - halfViewW ||
        art.x > camX + halfViewW ||
        art.y < camY - halfViewH ||
        art.y > camY + halfViewH
      ) {
        continue;
      }
      const bob = Math.sin(timeSec * 3.4 + (art.phase || 0)) * 3.5;
      const ay = art.y + bob;
      const ar = art.r || 17;

      ctx.save();
      ctx.translate(art.x, ay);

      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, ar * 2.2);
      aura.addColorStop(0, `${art.hex}AA`);
      aura.addColorStop(0.55, `${art.secondary}44`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, ar * 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.rotate(timeSec * 1.6);
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = art.hex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, ar * 1.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(0, 0, ar, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(4, 10, 28, 0.88)';
      ctx.fill();
      ctx.strokeStyle = art.hex;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      this.drawCanvasArtifactGlyph(ctx, 0, 0, ar * 0.74, art.shape, art.hex, art.secondary);

      ctx.font = '900 9.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(4, 6, 20, 0.92)';
      ctx.strokeText(art.label, 0, -ar - 10);
      ctx.fillStyle = art.hex;
      ctx.fillText(art.label, 0, -ar - 10);
      ctx.restore();
    }

    // 3. Fallen Snake Loot Coin / Plasma Orbs
    for (const lt of state.loot || []) {
      if (
        lt.x < camX - halfViewW ||
        lt.x > camX + halfViewW ||
        lt.y < camY - halfViewH ||
        lt.y > camY + halfViewH
      ) {
        continue;
      }
      const col = AGARIO_CELL_COLORS[lt.colorIdx % AGARIO_CELL_COLORS.length];
      const pulse = 1 + 0.18 * Math.sin(timeSec * 6.5 + lt.phase);
      const lr = lt.r * pulse;

      const aura = ctx.createRadialGradient(lt.x, lt.y, 1, lt.x, lt.y, lr * 2.0);
      aura.addColorStop(0, 'rgba(255, 230, 0, 0.72)');
      aura.addColorStop(0.5, `${col.hex}66`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(lt.x, lt.y, lr * 2.0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFE600';
      ctx.beginPath();
      ctx.arc(lt.x, lt.y, lr, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      ctx.fillStyle = col.hex;
      ctx.beginPath();
      ctx.arc(lt.x, lt.y, lr * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Snake Crash Dissolve Shockwaves
    for (const fx of state.dissolveEffects || []) {
      const alpha = Math.max(0, 1 - fx.progress);
      const rr = fx.r * (0.7 + fx.progress * 1.9);
      ctx.save();
      ctx.globalAlpha = alpha * 0.75;
      ctx.strokeStyle = fx.color || '#FFE600';
      ctx.lineWidth = 5 * alpha;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, rr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Render All 3D Segmented Snakes (Smaller to Larger, Player on top if tie)
    const leaderId = state.agarioLeaderboard && state.agarioLeaderboard[0]?.ownerId;
    const sortedSnakes = (state.snakes || []).slice().sort((a, b) => a.mass - b.mass);

    for (const snake of sortedSnakes) {
      const playerPal = isGalaxy
        ? AGARIO_CELL_COLORS[3]
        : isCyber
        ? AGARIO_CELL_COLORS[6]
        : isGold
        ? AGARIO_CELL_COLORS[7]
        : isInferno
        ? AGARIO_CELL_COLORS[1]
        : AGARIO_CELL_COLORS[0];
      const col = snake.isPlayer ? playerPal : AGARIO_CELL_COLORS[snake.colorIdx % AGARIO_CELL_COLORS.length];
      const segs = snake.segments || [];
      if (segs.length === 0) continue;

      const invulnAlpha = snake.invulnTimer > 0 ? 0.62 + 0.35 * Math.sin(timeSec * 16) : 1;
      ctx.save();
      ctx.globalAlpha = invulnAlpha;

      // Draw body segments tail -> head for smooth 3D overlapping scale depth
      for (let i = segs.length - 1; i >= 1; i--) {
        const seg = segs[i];
        if (
          seg.x < camX - halfViewW ||
          seg.x > camX + halfViewW ||
          seg.y < camY - halfViewH ||
          seg.y > camY + halfViewH
        ) {
          continue;
        }
        const taper = 1 - (i / Math.max(2, segs.length)) * 0.42;
        const sr = snake.r * taper * (1 + (snake.eatFlash || 0) * 0.08);
        const isStripe = i % 3 === 0;

        // Boost flame glow aura around segments when dashing
        if (snake.boosting && i % 2 === 0) {
          ctx.fillStyle = isInferno ? 'rgba(255, 110, 0, 0.44)' : `${col.hex}55`;
          ctx.beginPath();
          ctx.arc(seg.x, seg.y, sr * 1.55, 0, Math.PI * 2);
          ctx.fill();
        }
        if (snake.isPlayer && (state.growthMult || 1) > 1.05 && i % 5 === 0) {
          ctx.strokeStyle = 'rgba(255, 230, 0, 0.45)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(seg.x, seg.y, sr * 1.18, 0, Math.PI * 2);
          ctx.stroke();
        }

        const sg = ctx.createRadialGradient(seg.x - sr * 0.25, seg.y - sr * 0.3, sr * 0.08, seg.x, seg.y, sr);
        if (snake.isPlayer && isGold && isStripe) {
          sg.addColorStop(0, '#FFFFFF');
          sg.addColorStop(0.45, '#FFF59D');
          sg.addColorStop(1, '#8C5200');
        } else if (snake.isPlayer && isCyber && isStripe) {
          sg.addColorStop(0, '#FFFFFF');
          sg.addColorStop(0.45, '#00F5E9');
          sg.addColorStop(1, '#083299');
        } else if (snake.isPlayer && isInferno && isStripe) {
          sg.addColorStop(0, '#FFF3B0');
          sg.addColorStop(0.5, '#FF7A00');
          sg.addColorStop(1, '#7A001E');
        } else {
          sg.addColorStop(0, '#FFFFFF');
          sg.addColorStop(0.24, col.light);
          sg.addColorStop(0.66, isStripe ? col.core : col.hex);
          sg.addColorStop(1, col.dark);
        }

        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(seg.x, seg.y, sr, 0, Math.PI * 2);
        ctx.fill();

        if (i % 4 === 0 || snake.isPlayer) {
          ctx.lineWidth = snake.isPlayer ? 1.5 : 1.0;
          ctx.strokeStyle = snake.isPlayer ? 'rgba(255,255,255,0.48)' : 'rgba(255,255,255,0.28)';
          ctx.stroke();
        }
      }

      // Draw Snake Head with 3D Shine, Glowing Eyes & Forked Tongue
      if (
        snake.x >= camX - halfViewW - snake.r &&
        snake.x <= camX + halfViewW + snake.r &&
        snake.y >= camY - halfViewH - snake.r &&
        snake.y <= camY + halfViewH + snake.r
      ) {
        const hr = snake.r * (1.1 + (snake.eatFlash || 0) * 0.09);
        ctx.save();
        ctx.translate(snake.x, snake.y);
        ctx.rotate(snake.angle);

        // Head glow halo
        const hAura = ctx.createRadialGradient(0, 0, hr * 0.4, 0, 0, hr * 1.75);
        hAura.addColorStop(0, snake.boosting ? 'rgba(255, 230, 0, 0.55)' : col.glow);
        hAura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = hAura;
        ctx.beginPath();
        ctx.arc(0, 0, hr * 1.75, 0, Math.PI * 2);
        ctx.fill();

        // Flickering Forked Tongue
        const tongueFlick = 0.65 + 0.35 * Math.sin(timeSec * 14 + snake.phase);
        const tLen = hr * (0.95 + tongueFlick * 0.45);
        ctx.strokeStyle = '#FF2E63';
        ctx.lineWidth = Math.max(2, hr * 0.14);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(hr * 0.72, 0);
        ctx.lineTo(tLen, 0);
        ctx.lineTo(tLen + hr * 0.28, -hr * 0.22);
        ctx.moveTo(tLen, 0);
        ctx.lineTo(tLen + hr * 0.28, hr * 0.22);
        ctx.stroke();

        // 3D Head Sphere
        const hg = ctx.createRadialGradient(-hr * 0.2, -hr * 0.25, hr * 0.08, 0, 0, hr);
        hg.addColorStop(0, '#FFFFFF');
        hg.addColorStop(0.28, col.light);
        hg.addColorStop(0.68, col.hex);
        hg.addColorStop(1, col.dark);
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.ellipse(0, 0, hr * 1.08, hr * 0.96, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = snake.isPlayer ? 2.8 : 2.0;
        ctx.strokeStyle = snake.isPlayer ? '#FFFFFF' : 'rgba(255,255,255,0.75)';
        ctx.stroke();

        // Expressive Eyes
        const eyeX = hr * 0.36;
        const eyeY = hr * 0.44;
        const eyeR = Math.max(3.5, hr * 0.32);
        for (const sign of [-1, 1]) {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(eyeX, sign * eyeY, eyeR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.35)';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = '#070B1E';
          ctx.beginPath();
          ctx.arc(eyeX + eyeR * 0.28, sign * eyeY, eyeR * 0.52, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(eyeX + eyeR * 0.42, sign * eyeY - eyeR * 0.2, eyeR * 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Leader Crown Badge + Name Tag above head
        ctx.save();
        ctx.translate(snake.x, snake.y - hr - 13);
        if (snake.ownerId === leaderId) {
          ctx.fillStyle = '#FFE600';
          ctx.beginPath();
          ctx.moveTo(-8, -8);
          ctx.lineTo(-9, -16);
          ctx.lineTo(-4, -12);
          ctx.lineTo(0, -18);
          ctx.lineTo(4, -12);
          ctx.lineTo(9, -16);
          ctx.lineTo(8, -8);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#78350F';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = snake.isPlayer ? '900 12px system-ui, sans-serif' : '800 11px system-ui, sans-serif';
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = 'rgba(4, 6, 20, 0.9)';
        const label = `${snake.name} (${Math.round(snake.mass)})`;
        ctx.strokeText(label, 0, 0);
        ctx.fillStyle = snake.isPlayer ? '#FFE600' : '#FFFFFF';
        ctx.fillText(label, 0, 0);
        ctx.restore();
      }

      ctx.restore();
    }

    // 6. Hint Arrow pointing toward rich fallen loot or big cluster
    if (state.agarioHintTarget) {
      const pSnake = (state.snakes || []).find((s) => s.isPlayer);
      if (pSnake) {
        const ang = Math.atan2(state.agarioHintTarget.y - pSnake.y, state.agarioHintTarget.x - pSnake.x);
        const ax = pSnake.x + Math.cos(ang) * (pSnake.r + 32);
        const ay = pSnake.y + Math.sin(ang) * (pSnake.r + 32);
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        ctx.fillStyle = '#FFE600';
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(-9, -9);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-9, 9);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore(); // end world camera space

    // 7. Screen-Space Mini Leaderboard (TOP SNAKES)
    if (state.agarioLeaderboard && state.agarioLeaderboard.length > 0) {
      ctx.save();
      const lbW = 138;
      const rows = Math.min(4, state.agarioLeaderboard.length);
      const lbH = 22 + rows * 17;
      roundedRectPath(ctx, 10, 8, lbW, lbH, 12);
      ctx.fillStyle = 'rgba(5, 3, 20, 0.7)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 255, 157, 0.36)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#00FF9D';
      ctx.font = '900 9.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('TOP SNAKES', 18, 19);

      for (let i = 0; i < rows; i++) {
        const row = state.agarioLeaderboard[i];
        const ry = 34 + i * 17;
        ctx.font = row.isPlayer ? '900 10.5px system-ui, sans-serif' : '700 10.5px system-ui, sans-serif';
        ctx.fillStyle = row.isPlayer ? '#FFE600' : 'rgba(235, 245, 255, 0.88)';
        ctx.textAlign = 'left';
        ctx.fillText(`${i + 1}. ${row.name}`, 18, ry);
        ctx.textAlign = 'right';
        ctx.fillText(String(row.mass), 10 + lbW - 9, ry);
      }

      if ((state.artifactSpeedTimer || 0) > 0) {
        const by = 8 + lbH + 6;
        roundedRectPath(ctx, 10, by, lbW, 22, 10);
        ctx.fillStyle = 'rgba(0, 42, 48, 0.82)';
        ctx.fill();
        ctx.strokeStyle = '#00F5E9';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#00F5E9';
        ctx.font = '900 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`RELIC SPEED ${Math.ceil(state.artifactSpeedTimer)}s`, 10 + lbW / 2, by + 11.5);
      }
      ctx.restore();
    }

    // 8. Virtual Analog Joystick Overlay when dragging
    if (state.agarioDrag && state.agarioDrag.active) {
      const dg = state.agarioDrag;
      ctx.save();
      ctx.beginPath();
      ctx.arc(dg.startX, dg.startY, 44, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 245, 233, 0.08)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(0, 255, 157, 0.52)';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(dg.startX, dg.startY);
      ctx.lineTo(dg.curX, dg.curY);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(dg.curX, dg.curY, 17, 0, Math.PI * 2);
      ctx.fillStyle = state.boostPressed ? '#FFE600' : 'rgba(0, 255, 157, 0.76)';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // 9. Bottom Control Tip Pill
    ctx.save();
    const pillW = Math.min(312, w - 20);
    const pillY = h - 32;
    roundedRectPath(ctx, w / 2 - pillW / 2, pillY, pillW, 24, 12);
    ctx.fillStyle = 'rgba(5, 3, 20, 0.7)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 255, 157, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(226, 245, 255, 0.92)';
    ctx.font = '800 10.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Steer to cut off rivals • Head hits tail = Loot!', w / 2, pillY + 12);
    ctx.restore();

    this.drawParticlesAndPopups(ctx);
  }

  // -------------------------
  // GUN BLASTER (SHOOT THE BOX) 3D ARMORY & CRATES RENDERER
  // -------------------------
  computeGunMetrics() {
    const w = this.width;
    const h = this.height;
    const padX = Math.max(8, w * 0.025);
    const padY = 6;
    const arenaW = Math.min(w - padX * 2, 500);
    const arenaH = Math.max(280, h - padY * 2);
    const x = (w - arenaW) / 2;
    const y = padY;
    this.gunMetrics = { x, y, w: arenaW, h: arenaH };
    return this.gunMetrics;
  }

  drawGunWeaponSilhouette(ctx, gunModel, bodyMain, bodyLight, bodyDark, muzzleFlash = 0) {
    const model = gunModel || 'pistol';
    const drawMuzzle = (tipX, tipY, glowCol = '#FFE600') => {
      if (muzzleFlash <= 0.05) return;
      const a = muzzleFlash;
      const r = 17 + a * 18;
      const mg = ctx.createRadialGradient(tipX, tipY, 2, tipX, tipY, r);
      mg.addColorStop(0, `rgba(255,255,255,${a.toFixed(2)})`);
      mg.addColorStop(0.4, `rgba(255,215,50,${(a * 0.92).toFixed(2)})`);
      mg.addColorStop(1, 'rgba(255,70,0,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(tipX, tipY, r, 0, Math.PI * 2);
      ctx.fill();
      // Starburst flare spikes
      ctx.fillStyle = glowCol;
      ctx.globalAlpha = Math.min(1, a);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI) / 5;
        const rad = i % 2 === 0 ? r * 0.95 : r * 0.28;
        const px = tipX + Math.cos(ang) * rad;
        const py = tipY + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    };

    const drawCrown = (cx, cy, sc = 1) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sc, sc);
      ctx.fillStyle = '#FFE600';
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-6, 4);
      ctx.lineTo(-7, -3);
      ctx.lineTo(-3, 0.5);
      ctx.lineTo(0, -5);
      ctx.lineTo(3, 0.5);
      ctx.lineTo(7, -3);
      ctx.lineTo(6, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    // 1. ALL AK-47 FAMILY VARIANTS (ak47, ak_gold, ak_lightning, ak_ice, ak_toxic, ak_galaxy, ak_dragon, ak_crown, sovereign, inferno)
    if (
      model.startsWith('ak') ||
      model === 'sovereign' ||
      model === 'inferno'
    ) {
      const themes = {
        ak47: { rec: '#EF4444', dark: '#520A16', trim: '#FFE600', glow: '#FF4D4D', emblem: 'crown' },
        ak_gold: { rec: '#F59E0B', dark: '#78350F', trim: '#FEF08A', glow: '#FFE600', emblem: 'crown' },
        sovereign: { rec: '#F59E0B', dark: '#78350F', trim: '#FEF08A', glow: '#FFE600', emblem: 'crown' },
        ak_lightning: { rec: '#0284C7', dark: '#082F49', trim: '#38BDF8', glow: '#00E5FF', emblem: 'bolt' },
        ak_crown: { rec: '#0284C7', dark: '#082F49', trim: '#FFC800', glow: '#00E5FF', emblem: 'bolt' },
        ak_ice: { rec: '#06B6D4', dark: '#164E63', trim: '#E0F2FE', glow: '#7DD3FC', emblem: 'snow' },
        ak_toxic: { rec: '#22C55E', dark: '#14532D', trim: '#BEF264', glow: '#84FF00', emblem: 'bio' },
        ak_galaxy: { rec: '#7E22CE', dark: '#2E1065', trim: '#E879F9', glow: '#D946EF', emblem: 'star' },
        ak_dragon: { rec: '#DC2626', dark: '#450A0A', trim: '#FB923C', glow: '#FF6B00', emblem: 'flame' },
        inferno: { rec: '#DC2626', dark: '#450A0A', trim: '#FB923C', glow: '#FF6B00', emblem: 'flame' },
      };
      const t = themes[model] || themes.ak47;

      // Buttstock
      ctx.beginPath();
      ctx.moveTo(-38, -6);
      ctx.lineTo(-10, -8);
      ctx.lineTo(-10, 7);
      ctx.lineTo(-40, 14);
      ctx.closePath();
      ctx.fillStyle = t.rec;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = t.glow;
      ctx.stroke();

      // Stock buttpad trim
      ctx.fillStyle = t.trim;
      ctx.fillRect(-41, -6, 4.5, 20);

      // Stock thematic emblem
      if (t.emblem === 'crown') {
        drawCrown(-24, 2, 0.85);
      } else if (t.emblem === 'bolt') {
        ctx.fillStyle = '#E0F2FE';
        ctx.beginPath();
        ctx.moveTo(-29, 4);
        ctx.lineTo(-22, -3);
        ctx.lineTo(-24, 1);
        ctx.lineTo(-17, -2);
        ctx.lineTo(-24, 5);
        ctx.lineTo(-22, 1.5);
        ctx.closePath();
        ctx.fill();
      } else if (t.emblem === 'snow') {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.4;
        for (let a = 0; a < 3; a++) {
          const ang = (a * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(-25 + Math.cos(ang) * 5, 2 + Math.sin(ang) * 5);
          ctx.lineTo(-25 - Math.cos(ang) * 5, 2 - Math.sin(ang) * 5);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = t.trim;
        ctx.beginPath();
        ctx.arc(-24, 2, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pistol Grip
      roundedRectPath(ctx, -8, 6, 9, 17, 3);
      ctx.fillStyle = t.dark;
      ctx.fill();
      ctx.strokeStyle = t.trim;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Curved Ribbed Banana Magazine
      ctx.beginPath();
      ctx.moveTo(6, 7);
      ctx.quadraticCurveTo(14, 18, 21, 28);
      ctx.lineTo(10, 30);
      ctx.quadraticCurveTo(2, 19, -2, 7);
      ctx.closePath();
      ctx.fillStyle = model === 'ak47' ? '#1E293B' : t.dark;
      ctx.fill();
      ctx.strokeStyle = t.trim;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.strokeStyle = t.glow;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(4, 11);
      ctx.quadraticCurveTo(9, 19, 14, 26);
      ctx.stroke();

      // Receiver + Handguard
      const rg = ctx.createLinearGradient(0, -10, 0, 9);
      rg.addColorStop(0, t.trim);
      rg.addColorStop(0.45, t.rec);
      rg.addColorStop(1, t.dark);
      roundedRectPath(ctx, -12, -9, 41, 17, 4);
      ctx.fillStyle = rg;
      ctx.fill();
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = t.glow;
      ctx.stroke();

      // Top dust cover ridge
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(-10, -8, 28, 3);

      // Gas tube & Barrel
      roundedRectPath(ctx, 27, -7.5, 22, 5.5, 2);
      ctx.fillStyle = t.rec;
      ctx.fill();
      roundedRectPath(ctx, 27, -3.2, 35, 6.5, 2);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
      ctx.strokeStyle = t.trim;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Front Sight + Muzzle Brake
      ctx.fillStyle = t.trim;
      ctx.fillRect(51, -10, 4, 7);
      roundedRectPath(ctx, 58, -5.2, 8.5, 10.4, 2);
      ctx.fillStyle = '#1E293B';
      ctx.fill();
      ctx.strokeStyle = t.glow;
      ctx.stroke();

      drawMuzzle(70, 0, t.glow);
      return;
    }

    // 2. SNIPER (Scoped Lime-Black Chassis)
    if (model === 'sniper') {
      roundedRectPath(ctx, -40, -5, 26, 14, 4);
      ctx.fillStyle = '#15803D';
      ctx.fill();
      ctx.strokeStyle = '#84FF00';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      roundedRectPath(ctx, -16, -7, 44, 14, 4);
      ctx.fillStyle = '#22C55E';
      ctx.fill();
      ctx.strokeStyle = '#DCFCE7';
      ctx.stroke();

      // Heavy Long Fluted Barrel + Muzzle Brake
      roundedRectPath(ctx, 28, -3.5, 42, 6, 2);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
      ctx.strokeStyle = '#84FF00';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      roundedRectPath(ctx, 64, -5.5, 9, 10, 2);
      ctx.fillStyle = '#1E293B';
      ctx.fill();
      ctx.strokeStyle = '#84FF00';
      ctx.stroke();

      // Telephoto Scope on Top
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, -13, 4, 6);
      ctx.fillRect(16, -13, 4, 6);
      roundedRectPath(ctx, -6, -19, 34, 8, 3);
      ctx.fillStyle = '#1E293B';
      ctx.fill();
      ctx.strokeStyle = '#00FF9D';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#00E5FF';
      ctx.fillRect(25, -17.5, 3, 5);

      // Grip & Mag
      roundedRectPath(ctx, -8, 6, 8, 15, 3);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
      roundedRectPath(ctx, 8, 6, 10, 12, 2);
      ctx.fillStyle = '#166534';
      ctx.fill();

      drawMuzzle(76, 0, '#84FF00');
      return;
    }

    // 3. MINIGUN (6-Barrel Rotary Crimson Gatling)
    if (model === 'minigun') {
      // Top carry handle + rear motor block
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-24, -10);
      ctx.lineTo(-20, -21);
      ctx.lineTo(4, -21);
      ctx.lineTo(8, -10);
      ctx.stroke();

      roundedRectPath(ctx, -28, -12, 42, 26, 7);
      const mg = ctx.createLinearGradient(0, -12, 0, 14);
      mg.addColorStop(0, '#F87171');
      mg.addColorStop(0.5, '#DC2626');
      mg.addColorStop(1, '#450A0A');
      ctx.fillStyle = mg;
      ctx.fill();
      ctx.strokeStyle = '#FFE600';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // 6 Multi-barrel cluster
      for (let by = -8; by <= 8; by += 4) {
        ctx.fillStyle = by % 8 === 0 ? '#94A3B8' : '#334155';
        ctx.fillRect(14, by - 1.5, 50, 3);
      }
      // Barrel clamps
      ctx.fillStyle = '#EF4444';
      roundedRectPath(ctx, 26, -11, 7, 22, 2);
      ctx.fill();
      roundedRectPath(ctx, 48, -11, 7, 22, 2);
      ctx.fill();
      ctx.strokeStyle = '#FFE600';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      drawMuzzle(68, 0, '#FFE600');
      return;
    }

    // 4. LASER GUN / PLASMA (White/Red/Cobalt Sci-Fi Blaster)
    if (model === 'laser' || model === 'plasma') {
      roundedRectPath(ctx, -18, 5, 11, 17, 3);
      ctx.fillStyle = '#EA580C';
      ctx.fill();
      roundedRectPath(ctx, -24, -12, 46, 23, 7);
      const lg = ctx.createLinearGradient(0, -12, 0, 11);
      lg.addColorStop(0, '#F8FAFC');
      lg.addColorStop(0.55, '#EF4444');
      lg.addColorStop(1, '#7F1D1D');
      ctx.fillStyle = lg;
      ctx.fill();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Glowing cyan plasma reactor core
      ctx.fillStyle = '#00F5E9';
      ctx.beginPath();
      ctx.arc(4, 2, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Glowing Cobalt Plasma Nozzle
      roundedRectPath(ctx, 22, -9, 34, 17, 5);
      ctx.fillStyle = '#0284C7';
      ctx.fill();
      ctx.strokeStyle = '#67E8F9';
      ctx.stroke();
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(26, -3, 28, 6);

      drawMuzzle(61, 0, '#00F5E9');
      return;
    }

    // 5. SHOTGUN (Wood Stock + Pump Forend + Steel Receiver)
    if (model === 'shotgun') {
      ctx.beginPath();
      ctx.moveTo(-40, 2);
      ctx.lineTo(-10, -7);
      ctx.lineTo(-8, 7);
      ctx.lineTo(-36, 17);
      ctx.closePath();
      ctx.fillStyle = '#D97706';
      ctx.fill();
      ctx.strokeStyle = '#FCD34D';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      roundedRectPath(ctx, -12, -9, 32, 16, 4);
      ctx.fillStyle = '#334155';
      ctx.fill();
      ctx.strokeStyle = '#94A3B8';
      ctx.stroke();

      // Barrel & under-tube
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(20, -7, 42, 5.5);
      ctx.fillRect(20, 0, 38, 4.5);
      // Ribbed orange pump handle
      roundedRectPath(ctx, 24, -1, 22, 9, 3);
      ctx.fillStyle = '#EA580C';
      ctx.fill();
      ctx.strokeStyle = '#FDBA74';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      drawMuzzle(65, -4, '#FF8C1A');
      return;
    }

    // 6. M4A1 & SCAR
    if (model === 'm4a1' || model === 'scar') {
      const isScar = model === 'scar';
      const mainCol = isScar ? '#9333EA' : '#334155';
      const trimCol = isScar ? '#D8B4FE' : '#EAB308';
      const railCol = isScar ? '#A855F7' : '#D6B882';

      // Stock
      roundedRectPath(ctx, -38, -7, 24, 15, 3);
      ctx.fillStyle = isScar ? '#6B21A8' : '#C2A36B';
      ctx.fill();
      ctx.strokeStyle = trimCol;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Receiver + Handguard rail
      roundedRectPath(ctx, -14, -9, 44, 16, 4);
      ctx.fillStyle = mainCol;
      ctx.fill();
      ctx.strokeStyle = trimCol;
      ctx.stroke();
      roundedRectPath(ctx, 14, -8, 22, 13, 3);
      ctx.fillStyle = railCol;
      ctx.fill();

      // Carry handle / Scope
      roundedRectPath(ctx, -4, -16, 20, 7, 2);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
      ctx.strokeStyle = trimCol;
      ctx.stroke();

      // Barrel + Mag
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(36, -4, 24, 6);
      roundedRectPath(ctx, 6, 7, 10, 19, 2);
      ctx.fillStyle = '#1E293B';
      ctx.fill();
      ctx.strokeStyle = trimCol;
      ctx.stroke();

      drawMuzzle(64, -1, trimCol);
      return;
    }

    // 7. UZI & MP5 & legacy SMG
    if (model === 'uzi' || model === 'mp5' || model === 'smg') {
      const isMp5 = model === 'mp5';
      const bodyCol = isMp5 ? '#1E3A8A' : '#0284C7';
      const glowCol = isMp5 ? '#FF2E63' : '#00F5E9';

      // Folding stock
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-26, -3);
      ctx.lineTo(-10, -5);
      ctx.moveTo(-26, 6);
      ctx.lineTo(-10, 4);
      ctx.stroke();

      // Extended vertical/curved mag
      roundedRectPath(ctx, 6, 7, 9, 20, 2);
      ctx.fillStyle = isMp5 ? '#0F172A' : '#00F5E9';
      ctx.fill();
      ctx.strokeStyle = glowCol;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Receiver
      roundedRectPath(ctx, -12, -10, 44, 17, 4);
      ctx.fillStyle = bodyCol;
      ctx.fill();
      ctx.strokeStyle = glowCol;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Grip & Barrel shroud
      roundedRectPath(ctx, -7, 6, 9, 15, 3);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(32, -5, 14, 8);

      drawMuzzle(50, -1, glowCol);
      return;
    }

    // 8. DESERT EAGLE & PISTOL
    const isDeagle = model === 'deagle';
    const gripCol = isDeagle ? '#DB2777' : '#D97706';
    const slideTop = isDeagle ? '#F472B6' : '#F8FAFC';
    const slideMid = isDeagle ? '#C026D3' : '#334155';
    const trimCol = isDeagle ? '#FFE600' : '#FDE047';

    // Grip + Crown
    roundedRectPath(ctx, -14, 4, 13, 19, 4);
    ctx.fillStyle = gripCol;
    ctx.fill();
    ctx.strokeStyle = trimCol;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawCrown(-7.5, 13, 0.68);

    // Slide
    const sg = ctx.createLinearGradient(0, -11, 0, 6);
    sg.addColorStop(0, slideTop);
    sg.addColorStop(0.48, slideMid);
    sg.addColorStop(1, '#0F172A');
    roundedRectPath(ctx, -16, -11, isDeagle ? 52 : 46, 16, 4);
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = trimCol;
    ctx.stroke();

    // Accent strip + iron sight
    ctx.fillStyle = isDeagle ? '#FFE600' : '#38BDF8';
    ctx.fillRect(4, -5.5, 18, 3.2);
    ctx.fillStyle = trimCol;
    ctx.fillRect(isDeagle ? 29 : 24, -13, 4.5, 2.5);

    drawMuzzle(isDeagle ? 41 : 35, -3, trimCol);
  }

  renderGunBlasterMode(state, dt, timeSec) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const skin = getSkinById('gunblaster', state.skinId);
    const weapon = state.weapon || { gunModel: 'pistol', bulletColor: '#38BDF8' };
    const accent = skin.accent || '#00CCFF';

    this.drawSkinBackground(ctx, w, h, skin, timeSec, 'gunblaster');
    const m = this.computeGunMetrics();
    this.updateParticlesAndPopups(dt);

    const toPxX = (nx) => m.x + nx * m.w;
    const toPxY = (ny) => m.y + ny * m.h;

    const shakeMag = !this.reducedMotion && state.screenShake > 0 ? state.screenShake * 7 : 0;
    const shakeOx = shakeMag > 0 ? (Math.random() * 2 - 1) * shakeMag : 0;
    const shakeOy = shakeMag > 0 ? (Math.random() * 2 - 1) * shakeMag : 0;

    // 1. Side-Scrolling Tactical Firing Range Arena
    ctx.save();
    ctx.translate(shakeOx, shakeOy);
    roundedRectPath(ctx, m.x, m.y, m.w, m.h, 22);
    const rangeGrad = ctx.createLinearGradient(m.x, m.y, m.x + m.w, m.y + m.h);
    rangeGrad.addColorStop(0, skin.bgTop || '#13347D');
    rangeGrad.addColorStop(1, skin.bgBottom || '#1E52A8');
    ctx.fillStyle = rangeGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = `${accent}88`;
    ctx.stroke();
    ctx.clip();

    // Subtle Blueprint Grid scrolling leftward
    const gridCell = Math.max(26, m.w / 10);
    ctx.strokeStyle = 'rgba(180, 245, 255, 0.1)';
    ctx.lineWidth = 1;
    const scrollX = (-(timeSec * 22) % gridCell + gridCell) % gridCell;
    for (let gxLine = m.x + scrollX; gxLine < m.x + m.w; gxLine += gridCell) {
      ctx.beginPath();
      ctx.moveTo(gxLine, m.y);
      ctx.lineTo(gxLine, m.y + m.h);
      ctx.stroke();
    }
    for (let gyLine = m.y + gridCell; gyLine < m.y + m.h; gyLine += gridCell) {
      ctx.beginPath();
      ctx.moveTo(m.x, gyLine);
      ctx.lineTo(m.x + m.w, gyLine);
      ctx.stroke();
    }

    // 2. Vertical Left Defense Line (Red Alert Zone / Shield Glow)
    const dangerPx = toPxX(state.dangerX || 0.255);
    const dangerPulse = 0.55 + 0.45 * Math.sin(timeSec * 6.5);
    const hasShield = state.powerUp === 'shield';
    const dStrip = ctx.createLinearGradient(m.x, 0, dangerPx, 0);
    dStrip.addColorStop(0, hasShield ? 'rgba(0, 255, 157, 0.18)' : 'rgba(255, 30, 86, 0.16)');
    dStrip.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = dStrip;
    ctx.fillRect(m.x, m.y, dangerPx - m.x, m.h);

    ctx.save();
    ctx.strokeStyle = hasShield
      ? `rgba(0, 255, 157, ${(0.62 + dangerPulse * 0.35).toFixed(2)})`
      : `rgba(255, 30, 86, ${(0.58 + dangerPulse * 0.4).toFixed(2)})`;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([10, 6]);
    ctx.lineDashOffset = -timeSec * 24;
    ctx.beginPath();
    ctx.moveTo(dangerPx, m.y + 10);
    ctx.lineTo(dangerPx, m.y + m.h - 10);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.save();
    ctx.translate(dangerPx + 10, m.y + 44);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = hasShield ? '#00FF9D' : 'rgba(255, 140, 165, 0.9)';
    ctx.font = '900 8.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(hasShield ? 'SHIELD ACTIVE' : 'DEFENSE LINE', 0, 0);
    ctx.restore();
    ctx.restore();

    // 3. Left Weapon Vertical Rail + Dotted Rightward Aim Laser + Crosshair Reticle
    const gx = toPxX(state.gunX || 0.155);
    const gy = toPxY(state.gunY || 0.54);
    const dirX = Math.cos(state.aimAngle);
    const dirY = Math.sin(state.aimAngle);

    // Subtle vertical slide track on the left
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gx - 8, toPxY(0.15));
    ctx.lineTo(gx - 8, toPxY(0.84));
    ctx.stroke();
    ctx.restore();

    // Raycast rightward against monsters to place reticle cleanly on target
    let rayMaxDist = m.w * 0.82;
    let reticleHit = false;
    for (const mon of state.monsters || []) {
      const mxPx = toPxX(mon.x + (mon.knockX || 0));
      const myPx = toPxY(mon.y);
      const t = (mxPx - gx) * dirX + (myPx - gy) * dirY;
      if (t > 24 && t < rayMaxDist) {
        const pxAt = gx + dirX * t;
        const pyAt = gy + dirY * t;
        if (Math.abs(pxAt - mxPx) <= mon.w * m.w * 0.56 && Math.abs(pyAt - myPx) <= mon.h * m.h * 0.6) {
          rayMaxDist = t;
          reticleHit = true;
        }
      }
    }

    ctx.save();
    const dotStep = 18;
    for (let d = 52; d < rayMaxDist; d += dotStep) {
      const dx = gx + dirX * d;
      const dy = gy + dirY * d;
      if (dx > m.x + m.w - 8 || dy < m.y + 8 || dy > m.y + m.h - 8) break;
      ctx.fillStyle = reticleHit ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing Target Reticle
    const rDist = Math.min(rayMaxDist, m.w * 0.72);
    const rx = Math.max(m.x + 24, Math.min(m.x + m.w - 22, gx + dirX * rDist));
    const ry = Math.max(m.y + 24, Math.min(m.y + m.h - 24, gy + dirY * rDist));
    ctx.strokeStyle = reticleHit ? '#00E5FF' : 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(rx, ry, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rx - 18, ry);
    ctx.lineTo(rx - 7, ry);
    ctx.moveTo(rx + 7, ry);
    ctx.lineTo(rx + 18, ry);
    ctx.moveTo(rx, ry - 18);
    ctx.lineTo(rx, ry - 7);
    ctx.moveTo(rx, ry + 7);
    ctx.lineTo(rx, ry + 18);
    ctx.stroke();
    ctx.fillStyle = '#FF1E56';
    ctx.beginPath();
    ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 4. TNT, Shield & Air-Strike Blast Shockwaves
    for (const bl of state.blasts) {
      const bx = toPxX(bl.x);
      const by = toPxY(bl.y);
      const br = bl.r * m.w * (0.28 + bl.progress * 0.95);
      const alpha = Math.max(0, 1 - bl.progress);
      const bGrad = ctx.createRadialGradient(bx, by, 2, bx, by, br);
      if (bl.isShield) {
        bGrad.addColorStop(0, `rgba(167, 243, 208, ${(alpha * 0.85).toFixed(2)})`);
        bGrad.addColorStop(0.5, `rgba(0, 255, 157, ${(alpha * 0.55).toFixed(2)})`);
        bGrad.addColorStop(1, 'rgba(0, 204, 255, 0)');
      } else {
        bGrad.addColorStop(0, `rgba(255, 255, 210, ${(alpha * 0.92).toFixed(2)})`);
        bGrad.addColorStop(0.45, `rgba(255, 110, 20, ${(alpha * 0.72).toFixed(2)})`);
        bGrad.addColorStop(1, 'rgba(255, 30, 86, 0)');
      }
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = bl.isShield
        ? `rgba(0, 255, 157, ${(alpha * 0.9).toFixed(2)})`
        : `rgba(255, 230, 120, ${(alpha * 0.88).toFixed(2)})`;
      ctx.lineWidth = 3 * alpha;
      ctx.beginPath();
      ctx.arc(bx, by, br * 0.92, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 4b. Expanding Muzzle Shockwave Rings
    for (const mr of state.muzzleRings || []) {
      const rxPx = toPxX(mr.x);
      const ryPx = toPxY(mr.y);
      const alpha = Math.max(0, 1 - mr.progress);
      const ringRx = 5 + mr.progress * 14;
      const ringRy = 9 + mr.progress * 26;
      ctx.save();
      ctx.translate(rxPx, ryPx);
      ctx.rotate(mr.angle || 0);
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = mr.color || '#38BDF8';
      ctx.lineWidth = 2.6 * alpha;
      ctx.beginPath();
      ctx.ellipse(mr.progress * 8, 0, ringRx, ringRy, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. 3-Wave Neon Germs, Scary Nightmare Beasts & Giant Boss Monster
    let activeBoss = null;
    for (const mon of state.monsters || []) {
      const mx = toPxX(mon.x + (mon.knockX || 0));
      const bobY = Math.sin((mon.bobPhase || 0) + timeSec * 1.4) * (mon.isBoss ? 5 : 3.5);
      const my = toPxY(mon.y) + bobY;
      const mr = Math.min(mon.w * m.w, mon.h * m.h) * 0.52;
      const style = GUN_MONSTER_TYPES[mon.type] || GUN_MONSTER_TYPES.slime;
      const wob = mon.wobble > 0 ? Math.sin(mon.wobble * 24) * 0.08 * mon.wobble : 0;

      if (mon.isBoss) activeBoss = mon;

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(wob);
      // Soft ground shadow under floating monster
      ctx.fillStyle = 'rgba(4, 10, 28, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, mr * 1.05, mr * 0.82, mr * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();

      this.drawGermCreature(
        ctx,
        0,
        0,
        mr,
        {
          ...style,
          hp: mon.hp,
          maxHp: mon.maxHp,
          hitFlash: mon.hitFlash || 0,
          scalePop: mon.wobble ? mon.wobble * 0.09 : 0,
          phase: mon.bobPhase || 0,
          type: mon.type,
          isMegaBoss: Boolean(mon.isMegaBoss),
          lungeActive: mon.lungeActive || 0,
        },
        timeSec,
        !!mon.isBoss,
        !!mon.isScary
      );
      ctx.restore();
    }

    // Boss Top Health Bar (Wave 3 — Extra Dramatic for Level 10/20/30 Mega Titans!)
    if (activeBoss) {
      const isMega = Boolean(activeBoss.isMegaBoss);
      const barW = Math.min(isMega ? 304 : 276, m.w - 36);
      const barX = m.x + m.w * 0.5 - barW * 0.5;
      const barY = m.y + 10;
      const hpPct = Math.max(0, Math.min(1, activeBoss.hp / Math.max(1, activeBoss.maxHp)));
      ctx.save();
      if (isMega) {
        const pulseGlow = 0.45 + 0.35 * Math.sin(timeSec * 8);
        ctx.shadowColor = `rgba(255, 30, 86, ${pulseGlow})`;
        ctx.shadowBlur = 16;
      }
      roundedRectPath(ctx, barX - 8, barY - 4, barW + 16, isMega ? 44 : 38, 13);
      ctx.fillStyle = isMega ? 'rgba(38, 4, 24, 0.94)' : 'rgba(14, 6, 22, 0.88)';
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = isMega ? '#FFE600' : '#FF1E56';
      ctx.lineWidth = isMega ? 2.4 : 1.6;
      ctx.stroke();

      ctx.fillStyle = isMega ? '#FFD82E' : '#FFE600';
      ctx.font = `900 ${isMega ? 11 : 10}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        isMega ? `MEGA TITAN • ${activeBoss.name || 'APEX DOOM TITAN'}` : activeBoss.name || 'NIGHTMARE OVERLORD',
        barX + 4,
        barY + (isMega ? 9 : 7)
      );

      ctx.textAlign = 'right';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`${Math.ceil(activeBoss.hp)} / ${activeBoss.maxHp}`, barX + barW - 4, barY + (isMega ? 9 : 7));

      roundedRectPath(ctx, barX + 2, barY + (isMega ? 21 : 17), barW - 4, isMega ? 12 : 10, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fill();
      if (hpPct > 0) {
        const hpGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
        if (isMega) {
          hpGrad.addColorStop(0, '#9B11FF');
          hpGrad.addColorStop(0.5, '#FF1E56');
          hpGrad.addColorStop(1, '#FFE600');
        } else {
          hpGrad.addColorStop(0, '#FF1E56');
          hpGrad.addColorStop(1, '#FFE600');
        }
        roundedRectPath(ctx, barX + 3, barY + (isMega ? 22 : 18), Math.max(6, (barW - 6) * hpPct), isMega ? 10 : 8, 5);
        ctx.fillStyle = hpGrad;
        ctx.fill();
      }
      ctx.restore();
    }

    // Wave / Boss Transition Alert Banner
    if ((state.waveBannerTimer || 0) > 0 && state.waveBannerText) {
      ctx.save();
      const bAlpha = Math.min(1, state.waveBannerTimer * 1.4);
      ctx.globalAlpha = bAlpha;
      const bw = Math.min(310, m.w - 30);
      const bx = m.x + m.w * 0.5 - bw * 0.5;
      const by = m.y + (activeBoss ? 58 : 18);
      roundedRectPath(ctx, bx, by, bw, 32, 16);
      ctx.fillStyle = state.wave === 3 ? 'rgba(130, 10, 32, 0.92)' : state.wave === 2 ? 'rgba(65, 16, 102, 0.9)' : 'rgba(6, 26, 62, 0.88)';
      ctx.fill();
      ctx.strokeStyle = state.wave === 3 ? '#FFE600' : state.wave === 2 ? '#FF2E63' : '#00E5FF';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.waveBannerText, m.x + m.w * 0.5, by + 16);
      ctx.restore();
    }

    // 6. Floating Power-Up Orbs (Spread / Rapid / Pierce / Shield / Magnet)
    for (const pk of state.pickups) {
      const px = toPxX(pk.x);
      const py = toPxY(pk.y);
      const pr = 15 + Math.sin(pk.pulse) * 1.8;
      const pColor =
        pk.kind === 'spread'
          ? '#00E5FF'
          : pk.kind === 'rapid'
          ? '#FFD426'
          : pk.kind === 'shield'
          ? '#00FF9D'
          : pk.kind === 'magnet'
          ? '#FF2E63'
          : '#E033FF';
      const pLbl =
        pk.kind === 'spread'
          ? '3X'
          : pk.kind === 'rapid'
          ? 'FAST'
          : pk.kind === 'shield'
          ? 'SHLD'
          : pk.kind === 'magnet'
          ? 'MAG'
          : 'LASER';

      ctx.save();
      const aura = ctx.createRadialGradient(px, py, 2, px, py, pr * 1.6);
      aura.addColorStop(0, `${pColor}99`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(px, py, pr * 1.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fillStyle = '#071330';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = pColor;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 8.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pLbl, px, py + 0.5);
      ctx.restore();
    }

    // 6b. Animated Collectible Gun Artifacts (Shoot or Catch to Activate!)
    for (const art of state.gunArtifacts || []) {
      const ax = toPxX(art.x);
      const ay = toPxY(art.y);
      const pulse = 1 + Math.sin(timeSec * 6.5 + (art.phase || 0)) * 0.08;
      const ar = 20 * pulse;

      ctx.save();
      ctx.translate(ax, ay);

      // Soft pulsing radial aura
      const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, ar * 2.1);
      aura.addColorStop(0, `${art.hex}CC`);
      aura.addColorStop(0.55, `${art.secondary}44`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, ar * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Outer counter-rotating dashed energy ring
      ctx.save();
      ctx.rotate(-(art.angle || timeSec * 1.4));
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = art.hex;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, ar * 1.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Rotating inner halo dots
      ctx.save();
      ctx.rotate(art.angle || timeSec * 1.4);
      ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < 3; i++) {
        const da = (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(Math.cos(da) * ar * 1.28, Math.sin(da) * ar * 1.28, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Relic badge core
      ctx.beginPath();
      ctx.arc(0, 0, ar, 0, Math.PI * 2);
      const coreGrad = ctx.createLinearGradient(-ar, -ar, ar, ar);
      coreGrad.addColorStop(0, 'rgba(11, 29, 76, 0.96)');
      coreGrad.addColorStop(1, 'rgba(6, 16, 46, 0.98)');
      ctx.fillStyle = coreGrad;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = art.hex;
      ctx.stroke();

      // Floating glowing weapon relic glyph
      this.drawCanvasArtifactGlyph(ctx, 0, 0, ar * 0.66, art.shape, art.hex, art.secondary);

      // Crisp short label pill underneath
      const lbl = art.short || 'RELIC';
      ctx.font = '900 8px system-ui, -apple-system, sans-serif';
      const lw = Math.max(46, ctx.measureText(lbl).width + 12);
      roundedRectPath(ctx, -lw / 2, ar + 4, lw, 14, 7);
      ctx.fillStyle = 'rgba(5, 14, 40, 0.92)';
      ctx.fill();
      ctx.strokeStyle = art.hex;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, 0, ar + 11.5);
      ctx.restore();
    }

    // 6c. Artifact Collection Shockwaves
    for (const fx of state.artifactFx || []) {
      const fxX = toPxX(fx.x);
      const fxY = toPxY(fx.y);
      const alpha = Math.max(0, 1 - fx.progress);
      const r1 = 18 + fx.progress * 68;
      const r2 = 12 + fx.progress * 44;
      ctx.save();
      ctx.translate(fxX, fxY);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = fx.color || '#00F5E9';
      ctx.lineWidth = 4 * alpha;
      ctx.beginPath();
      ctx.arc(0, 0, r1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2 * alpha;
      ctx.beginPath();
      ctx.arc(0, 0, r2, 0, Math.PI * 2);
      ctx.stroke();
      this.drawCanvasArtifactGlyph(
        ctx,
        0,
        -fx.progress * 34,
        14 * (1 + fx.progress * 0.4),
        fx.shape || 'bolt',
        fx.color || '#00F5E9',
        fx.secondary || '#1D8BFF'
      );
      ctx.restore();
    }

    // 7. Spinning Brass/Red-Shell Casings, Wood Splinters & Crown Gold Coins
    for (const cs of state.casings) {
      ctx.save();
      ctx.translate(toPxX(cs.x), toPxY(cs.y));
      ctx.rotate(cs.rot);
      ctx.globalAlpha = Math.max(0, Math.min(1, cs.life * 1.4));
      if (cs.isShotgunShell) {
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(-4.5, -2.5, 6.5, 5);
        ctx.fillStyle = '#FFD426';
        ctx.fillRect(2, -2.5, 2.5, 5);
      } else {
        ctx.fillStyle = '#FFD426';
        ctx.fillRect(-3.8, -1.9, 7.6, 3.8);
      }
      ctx.restore();
    }
    for (const sp of state.splinters) {
      const sz = sp.size * m.w;
      ctx.save();
      ctx.translate(toPxX(sp.x), toPxY(sp.y));
      ctx.rotate(sp.rot);
      ctx.globalAlpha = Math.max(0, Math.min(1, sp.life / sp.maxLife));
      ctx.fillStyle = sp.color;
      ctx.fillRect(-sz / 2, -sz / 3, sz, sz * 0.66);
      ctx.restore();
    }
    for (const cp of state.coinParticles || []) {
      const cx = toPxX(cp.x);
      const cy = toPxY(cp.y);
      const cr = cp.r * m.w;
      const scaleX = Math.max(0.25, Math.abs(Math.cos(cp.spin)));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scaleX, 1);
      ctx.globalAlpha = Math.max(0, Math.min(1, cp.life / cp.maxLife));
      ctx.fillStyle = '#FFE600';
      ctx.beginPath();
      ctx.arc(0, 0, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFF7B2';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.arc(0, 0, cr * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7b. Crisp Directional Hit Sparks on Monster Impacts
    for (const hs of state.hitSparks || []) {
      const sx = toPxX(hs.x);
      const sy = toPxY(hs.y);
      const alpha = Math.max(0, Math.min(1, hs.life / hs.maxLife));
      const ang = Math.atan2(hs.vy, hs.vx);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(ang);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = hs.color || '#FFE600';
      roundedRectPath(ctx, -hs.size * 1.9, -hs.size * 0.45, hs.size * 3.8, hs.size * 0.9, hs.size * 0.45);
      ctx.fill();
      ctx.restore();
    }

    // 8. Fiery Flame-Trailed Bullets & Shotgun Shells (respecting selected Trail cosmetic + Crits!)
    const activeTrail = this.trailId || 'trail_standard';
    for (const b of state.bullets) {
      const bx = toPxX(b.x);
      const by = toPxY(b.y);
      const ang = Math.atan2(b.vy, b.vx);
      const isPlasma = b.kind === 'pierce' || weapon.gunModel === 'laser';
      const isCrit = !!b.isCrit;
      let bColor = isCrit ? '#FFE600' : isPlasma ? '#00F5E9' : b.kind === 'spread' ? '#38BDF8' : (weapon.bulletColor || '#FFE600');
      let tailMid = isPlasma ? bColor : '#FF6B00';
      if (activeTrail === 'trail_cyan') {
        tailMid = '#00F5E9';
      } else if (activeTrail === 'trail_rainbow') {
        tailMid = b.id % 3 === 0 ? '#FF2EA6' : b.id % 3 === 1 ? '#00F5E9' : '#FFE600';
      } else if (activeTrail === 'trail_gold' || isCrit) {
        tailMid = '#FFE600';
      }

      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(ang);
      const tLen = isCrit ? 32 : 26;
      const tGrad = ctx.createLinearGradient(-tLen, 0, 8, 0);
      tGrad.addColorStop(0, 'rgba(255, 90, 0, 0)');
      tGrad.addColorStop(0.5, tailMid);
      tGrad.addColorStop(1, '#FFFFFF');
      ctx.fillStyle = tGrad;
      roundedRectPath(ctx, -tLen, isCrit ? -4.2 : -3.5, tLen + 6, isCrit ? 8.4 : 7, 4);
      ctx.fill();

      ctx.fillStyle = b.shellType === 'shotgun' ? '#EF4444' : bColor;
      ctx.beginPath();
      ctx.ellipse(4, 0, isCrit ? 7.6 : 6.5, isCrit ? 4 : 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(6, 0, 3, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 9. Floating Vertical Cyan Magazine Bullet Bar / Reload Indicator Above Gun
    ctx.save();
    const maxAmmo = Math.max(1, state.maxAmmo || 12);
    const ammo = Math.max(0, state.ammo || 0);
    const barAnchorX = gx + 4;
    const barAnchorY = Math.max(m.y + 26, gy - 46);
    if (state.reloadTimer > 0) {
      const pct = 1 - state.reloadTimer / Math.max(0.1, state.reloadDuration || 0.65);
      ctx.fillStyle = 'rgba(4, 12, 34, 0.88)';
      roundedRectPath(ctx, barAnchorX - 38, barAnchorY - 11, 76, 20, 10);
      ctx.fill();
      ctx.strokeStyle = '#FFE600';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#FFE600';
      ctx.font = '900 9.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`RELOAD ${Math.round(pct * 100)}%`, barAnchorX, barAnchorY - 1);
    } else {
      const showCount = Math.min(10, maxAmmo);
      const ratio = ammo / maxAmmo;
      const litCount = Math.ceil(ratio * showCount);
      const stepW = 5.6;
      const totalW = showCount * stepW;
      for (let i = 0; i < showCount; i++) {
        const bxx = barAnchorX - totalW / 2 + i * stepW + 1;
        const lit = i < litCount;
        ctx.fillStyle = lit ? (weapon.bulletColor || '#00E5FF') : 'rgba(255,255,255,0.18)';
        roundedRectPath(ctx, bxx, barAnchorY - 9, 3.6, 12, 1.6);
        ctx.fill();
      }
    }
    ctx.restore();

    // 10. Left-Mounted High-Detail Side-Profile Gun Rig + Idle Sway + Glowing Touch Ring
    const idleBobY = this.reducedMotion ? 0 : Math.sin(timeSec * 3.2) * 2.4;
    ctx.save();
    ctx.translate(gx, gy + idleBobY);

    // Outer tactile aim ring behind gun (brighter + colored when artifact power-up active!)
    const ringGlow = state.firing ? 0.92 : state.powerUp ? 0.8 : 0.48;
    const ringColor =
      state.powerUp === 'rapid'
        ? '#FFD82E'
        : state.powerUp === 'shield'
        ? '#00FF9D'
        : state.powerUp === 'spread'
        ? '#E879F9'
        : '#00E5FF';
    if (state.powerUp) {
      ctx.save();
      ctx.rotate(timeSec * 2.2);
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 2, 35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 2, 29, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(4, 14, 34, 0.55)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = state.powerUp ? ringColor : `rgba(0, 229, 255, ${ringGlow.toFixed(2)})`;
    ctx.stroke();

    ctx.rotate(state.aimAngle);
    const kick = (state.recoil || 0) * 10;
    ctx.translate(-kick, 0);

    const bodyMain = accent;
    const bodyLight = '#FFFFFF';
    const bodyDark = '#092B68';
    ctx.scale(0.88, 0.88);
    this.drawGunWeaponSilhouette(ctx, weapon.gunModel, bodyMain, bodyLight, bodyDark, state.muzzleFlash || 0);
    ctx.restore();

    // 10b. Top-Left Collected Gun Artifact Counter Pill
    if ((state.collectedArtifacts || 0) > 0 || (state.gunArtifacts && state.gunArtifacts.length > 0)) {
      ctx.save();
      const px = m.x + 12;
      const py = m.y + 12;
      roundedRectPath(ctx, px, py, 82, 24, 12);
      ctx.fillStyle = 'rgba(5, 16, 46, 0.86)';
      ctx.fill();
      ctx.strokeStyle = '#00F5E9';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      this.drawCanvasArtifactGlyph(ctx, px + 14, py + 12, 7.5, 'bolt', '#FFD82E', '#00F5E9');
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 10px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`RELICS ${state.collectedArtifacts || 0}`, px + 26, py + 12.5);
      ctx.restore();
    }

    // 10c. Floating Artifact Acquired Banner
    if ((state.lastArtifactTimer || 0) > 0 && state.lastArtifactBanner) {
      const bAlpha = Math.min(1, state.lastArtifactTimer * 1.4);
      const lift = (1.9 - Math.min(1.9, state.lastArtifactTimer)) * 10;
      ctx.save();
      ctx.globalAlpha = bAlpha;
      const bw = 228;
      const bx = m.x + m.w * 0.5 - bw * 0.5;
      const by = m.y + (activeBoss ? 92 : 56) - lift * 0.4;
      roundedRectPath(ctx, bx, by, bw, 28, 14);
      ctx.fillStyle = 'rgba(5, 16, 46, 0.92)';
      ctx.fill();
      ctx.strokeStyle = state.lastArtifactHex || '#00F5E9';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = state.lastArtifactHex || '#FFD82E';
      ctx.font = '900 10.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.lastArtifactBanner, m.x + m.w * 0.5, by + 14.5);
      ctx.restore();
    }

    // 11. Bold Top-Right COMBO X{N} Counter (100% unobstructed!)
    if ((state.combo || 0) >= 1) {
      ctx.save();
      const bx = m.x + m.w - 14;
      const by = m.y + 22;
      const scale = 1 + Math.min(0.2, (state.comboTimer || 0) * 0.06);
      ctx.translate(bx, by);
      ctx.scale(scale, scale);
      ctx.font = '900 11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillText('COMBO', -28, -10);
      ctx.font = 'italic 900 26px system-ui, -apple-system, sans-serif';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = 'rgba(4, 12, 32, 0.9)';
      const comboTxt = `X${state.combo}`;
      ctx.strokeText(comboTxt, 0, 8);
      ctx.fillStyle = state.combo >= 10 ? '#FFE600' : '#FFFFFF';
      ctx.fillText(comboTxt, 0, 8);
      ctx.restore();
    }

    // 12. Active Power-up / Bottom Control Pill
    ctx.save();
    const tipW = Math.min(280, m.w - 24);
    const tipY = m.y + m.h - 32;
    roundedRectPath(ctx, w / 2 - tipW / 2, tipY, tipW, 24, 12);
    ctx.fillStyle = 'rgba(4, 10, 28, 0.84)';
    ctx.fill();
    ctx.strokeStyle = state.powerUp ? '#00F5D4' : 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = state.powerUp ? '#00F5D4' : 'rgba(226, 240, 255, 0.92)';
    ctx.font = '900 10.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const gunCaption = state.powerUp
      ? `${state.powerUp.toUpperCase()} MODE ACTIVE (${Math.ceil(state.powerUpTimer)}s)`
      : `${weapon.name || 'Pistol'} • Drag & Hold to Shoot Monsters!`;
    ctx.fillText(gunCaption, w / 2, tipY + 12);
    ctx.restore();

    // 13. Floating Damage Numbers (Crits & Hits)
    if (Array.isArray(state.damagePopups)) {
      for (const dp of state.damagePopups) {
        const px = toPxX(dp.x);
        const py = toPxY(dp.y);
        const alpha = Math.max(0, Math.min(1, dp.life / dp.maxLife));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = dp.isCrit
          ? '900 15px system-ui, -apple-system, sans-serif'
          : '900 12px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = 'rgba(4, 10, 28, 0.88)';
        const lbl = dp.isCrit ? `${dp.text}!` : dp.text;
        ctx.strokeText(lbl, px, py);
        ctx.fillStyle = dp.isCrit ? '#FFE600' : '#E0F7FF';
        ctx.fillText(lbl, px, py);
        ctx.restore();
      }
    }

    ctx.restore(); // end firing range clip
    this.drawParticlesAndPopups(ctx);
  }

  computeArrowMetrics(gridSize = 4) {
    const w = this.width;
    const h = this.height;
    const topBand = 46;
    const bottomBand = 46;
    const maxW = Math.min(430, w - 28);
    const maxH = Math.max(200, h - topBand - bottomBand);
    const side = Math.min(maxW, maxH);
    const cellSize = side / Math.max(4, gridSize);
    const x = (w - side) / 2;
    const y = topBand + (maxH - side) / 2;
    this.arrowMetrics = { x, y, side, cellSize, gridSize };
    return this.arrowMetrics;
  }

  getArrowAtPoint(px, py, state) {
    if (!state || !state.arrows) return null;
    const m = this.computeArrowMetrics(state.size || 4);
    const hitPad = 4;
    for (const arrow of state.arrows) {
      if (arrow.removed || arrow.flying) continue;
      const ax = m.x + arrow.c * m.cellSize;
      const ay = m.y + arrow.r * m.cellSize;
      if (
        px >= ax - hitPad &&
        px <= ax + m.cellSize + hitPad &&
        py >= ay - hitPad &&
        py <= ay + m.cellSize + hitPad
      ) {
        return arrow;
      }
    }
    return null;
  }

  renderArrowEscapeMode(state, dt, timeSec) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const skin = getSkinById('arrows', state.skinId);
    const size = state.size || 4;

    this.drawSkinBackground(ctx, w, h, skin, timeSec, 'arrows');
    const m = this.computeArrowMetrics(size);
    this.updateParticlesAndPopups(dt);

    const arrowPaletteBySkin = {
      arrow_neon: ['#00F5E9', '#A855F7', '#38BDF8', '#00FF9D'],
      arrow_rainbow: ['#FF1E56', '#FF9F1C', '#FFE600', '#00FF9D', '#00CCFF', '#D438FF'],
      arrow_electric: ['#00E5FF', '#2962FF', '#7DD3FC', '#00F5E9'],
      arrow_galaxy: ['#D438FF', '#818CF8', '#F472B6', '#38BDF8'],
      arrow_gold: ['#FFE600', '#FFA200', '#FFF099', '#F59E0B'],
    };
    const pal = arrowPaletteBySkin[skin.id] || arrowPaletteBySkin.arrow_neon;

    // 1. Top Arrow Status Pill (Remaining Arrows + Mistakes / Hearts)
    ctx.save();
    const pillW = Math.min(340, w - 28);
    const pillH = 30;
    const pillX = (w - pillW) / 2;
    const pillY = Math.max(8, m.y - 40);
    roundedRectPath(ctx, pillX, pillY, pillW, pillH, 15);
    ctx.fillStyle = 'rgba(7, 13, 36, 0.86)';
    ctx.fill();
    ctx.strokeStyle = `${skin.accent || '#00F5E9'}66`;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.font = '800 11px system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#00F5E9';
    ctx.fillText(`LEFT ${state.remainingCount}/${state.totalCount}`, pillX + 14, pillY + pillH / 2);

    ctx.textAlign = 'center';
    ctx.fillStyle = state.combo >= 3 ? '#FFE600' : 'rgba(226, 240, 255, 0.9)';
    ctx.fillText(
      state.combo >= 2 ? `COMBO X${state.combo}` : `MOVES ${state.moves}`,
      w / 2,
      pillY + pillH / 2
    );

    // Draw mistake hearts/shields on the right
    const maxLives = state.maxMistakes || 3;
    const livesLeft = Math.max(0, maxLives - (state.mistakes || 0));
    for (let i = 0; i < maxLives; i++) {
      const lx = pillX + pillW - 18 - i * 16;
      const ly = pillY + pillH / 2;
      ctx.beginPath();
      ctx.arc(lx, ly, 5.2, 0, Math.PI * 2);
      ctx.fillStyle = i < livesLeft ? '#00FF9D' : 'rgba(255, 30, 86, 0.28)';
      ctx.fill();
      ctx.strokeStyle = i < livesLeft ? '#FFFFFF' : 'rgba(255, 30, 86, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();

    // 2. Board Outer Bezel & Subtle Cell Sockets
    ctx.save();
    roundedRectPath(ctx, m.x - 10, m.y - 10, m.side + 20, m.side + 20, 22);
    ctx.fillStyle =
      skin.id === 'arrow_gold'
        ? 'rgba(28, 17, 4, 0.9)'
        : skin.id === 'arrow_galaxy'
        ? 'rgba(11, 6, 36, 0.9)'
        : 'rgba(8, 14, 38, 0.88)';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = `${skin.accent || '#00F5E9'}77`;
    ctx.stroke();

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const sx = m.x + c * m.cellSize + 3;
        const sy = m.y + r * m.cellSize + 3;
        const sw = m.cellSize - 6;
        roundedRectPath(ctx, sx, sy, sw, sw, Math.max(7, m.cellSize * 0.18));
        ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.075)';
        ctx.fill();
      }
    }
    ctx.restore();

    // 3. Draw Blocked Ray Flash if Player Tapped a Blocked Arrow
    if (state.blockedRayFlash && state.blockedRayFlash.timer > 0) {
      const bf = state.blockedRayFlash;
      const alpha = Math.min(1, bf.timer / 0.45);
      const x1 = m.x + (bf.fromC + 0.5) * m.cellSize;
      const y1 = m.y + (bf.fromR + 0.5) * m.cellSize;
      const x2 = m.x + (bf.toC + 0.5) * m.cellSize;
      const y2 = m.y + (bf.toR + 0.5) * m.cellSize;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#FF1E56';
      ctx.lineWidth = 4;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(x2, y2, m.cellSize * 0.42, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // 4. Draw Every Active & Flying Neon Arrow Tile
    for (const arrow of state.arrows) {
      if (arrow.removed) continue;
      const dirDef = ARROW_DIRS[arrow.dir] || ARROW_DIRS.R;
      const color = pal[arrow.colorIdx % pal.length];
      const pad = Math.max(4, m.cellSize * 0.08);
      const tileSize = m.cellSize - pad * 2;
      const shakeOff = arrow.shakeTimer > 0 && !this.reducedMotion
        ? Math.sin(arrow.shakeTimer * 48) * 5
        : 0;
      const flyOffX = arrow.flying ? arrow.flyOffset * dirDef.dc * m.side * 0.95 : 0;
      const flyOffY = arrow.flying ? arrow.flyOffset * dirDef.dr * m.side * 0.95 : 0;
      const cx = m.x + (arrow.c + 0.5) * m.cellSize + shakeOff + flyOffX;
      const cy = m.y + (arrow.r + 0.5) * m.cellSize + flyOffY;
      const isHinted = state.hintArrowId === arrow.id;

      ctx.save();
      ctx.globalAlpha = arrow.flying ? Math.max(0, 1 - arrow.flyOffset * 0.85) : 1;

      if (arrow.flying && arrow.flyOffset > 0.02) {
        // Luminous streak behind flying arrow
        const tx = cx - dirDef.dc * m.cellSize * 0.85;
        const ty = cy - dirDef.dr * m.cellSize * 0.85;
        const tGrad = ctx.createLinearGradient(tx, ty, cx, cy);
        tGrad.addColorStop(0, 'rgba(0,0,0,0)');
        tGrad.addColorStop(1, color);
        ctx.strokeStyle = tGrad;
        ctx.lineCap = 'round';
        ctx.lineWidth = tileSize * 0.36;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(cx, cy);
        ctx.stroke();
      }

      ctx.translate(cx, cy);
      // 3D Rounded Neon Tile Base
      roundedRectPath(ctx, -tileSize / 2, -tileSize / 2 + 2.5, tileSize, tileSize, Math.max(8, tileSize * 0.24));
      ctx.fillStyle = 'rgba(12, 24, 68, 0.20)';
      ctx.fill();

      roundedRectPath(ctx, -tileSize / 2, -tileSize / 2, tileSize, tileSize, Math.max(8, tileSize * 0.24));
      const tileGrad = ctx.createLinearGradient(0, -tileSize / 2, 0, tileSize / 2);
      tileGrad.addColorStop(0, 'rgba(40, 58, 122, 0.96)');
      tileGrad.addColorStop(1, 'rgba(20, 32, 82, 0.98)');
      ctx.fillStyle = tileGrad;
      ctx.fill();

      ctx.lineWidth = isHinted ? 3 : 2;
      ctx.strokeStyle = arrow.shakeTimer > 0
        ? '#FF1E56'
        : isHinted
        ? '#00FF9D'
        : color;
      ctx.stroke();

      if (isHinted) {
        const pulse = 0.5 + 0.5 * Math.sin(timeSec * 8);
        roundedRectPath(
          ctx,
          -tileSize / 2 - 4,
          -tileSize / 2 - 4,
          tileSize + 8,
          tileSize + 8,
          Math.max(10, tileSize * 0.28)
        );
        ctx.strokeStyle = `rgba(0, 255, 157, ${(0.4 + pulse * 0.55).toFixed(2)})`;
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }

      // Rotated 3D Neon Arrow Vector inside tile
      ctx.rotate(dirDef.angle);
      const arm = tileSize * 0.28;
      ctx.strokeStyle = arrow.shakeTimer > 0 ? '#FF1E56' : color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(3.2, tileSize * 0.13);
      ctx.beginPath();
      ctx.moveTo(-arm * 0.95, 0);
      ctx.lineTo(arm * 0.85, 0);
      ctx.moveTo(arm * 0.22, -arm * 0.65);
      ctx.lineTo(arm * 0.92, 0);
      ctx.lineTo(arm * 0.22, arm * 0.65);
      ctx.stroke();

      // White specular highlight center on arrow shaft
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = Math.max(1.3, tileSize * 0.045);
      ctx.beginPath();
      ctx.moveTo(-arm * 0.68, 0);
      ctx.lineTo(arm * 0.62, 0);
      ctx.stroke();

      ctx.restore();
    }

    // 5. Bottom Hint Caption Pill
    ctx.save();
    const footW = Math.min(280, w - 36);
    const footY = Math.min(h - 30, m.y + m.side + 16);
    roundedRectPath(ctx, w / 2 - footW / 2, footY, footW, 22, 11);
    ctx.fillStyle = 'rgba(6, 12, 32, 0.78)';
    ctx.fill();
    ctx.fillStyle = 'rgba(226, 240, 255, 0.88)';
    ctx.font = '800 10.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      state.isDailyChallenge ? 'DAILY CHALLENGE • Tap Clear Arrows!' : 'Tap Any Unblocked Arrow to Escape',
      w / 2,
      footY + 11
    );
    ctx.restore();

    this.drawParticlesAndPopups(ctx);
  }

  getTaniTheme(modeId, skinId) {
    if (skinId === 'tani_maharaja') {
      return {
        boardBg: '#3D210E',
        boardRim: '#FFD84D',
        boardGlow: 'rgba(255, 210, 77, 0.35)',
        lineColor: 'rgba(255, 224, 128, 0.85)',
        lineGlow: 'rgba(255, 196, 61, 0.28)',
        nodeFill: '#241206',
        nodeRim: 'rgba(255, 220, 120, 0.72)',
        p1: { core: '#FF2E63', rim: '#FFB6C9', dark: '#6E0C2B', glow: 'rgba(255,46,99,0.55)', label: 'P1' },
        p2: { core: '#F7E7CE', rim: '#FFFFFF', dark: '#8C7456', glow: 'rgba(255,236,200,0.5)', label: 'P2' },
      };
    }
    if (skinId === 'tani_neon') {
      return {
        boardBg: '#1D094B',
        boardRim: '#E066FF',
        boardGlow: 'rgba(212, 56, 255, 0.45)',
        lineColor: 'rgba(0, 245, 255, 0.9)',
        lineGlow: 'rgba(212, 56, 255, 0.35)',
        nodeFill: '#120530',
        nodeRim: 'rgba(224, 102, 255, 0.78)',
        p1: { core: '#FF2EA6', rim: '#FFC4E8', dark: '#6B0C47', glow: 'rgba(255,46,166,0.65)', label: 'P1' },
        p2: { core: '#00F5E9', rim: '#C8FFF9', dark: '#005A5A', glow: 'rgba(0,245,233,0.65)', label: 'P2' },
      };
    }
    if (skinId === 'tani_emerald') {
      return {
        boardBg: '#063B2C',
        boardRim: '#34F5B4',
        boardGlow: 'rgba(0, 255, 157, 0.35)',
        lineColor: 'rgba(130, 255, 212, 0.85)',
        lineGlow: 'rgba(0, 255, 157, 0.25)',
        nodeFill: '#032018',
        nodeRim: 'rgba(84, 245, 190, 0.75)',
        p1: { core: '#168BFF', rim: '#B8E4FF', dark: '#063675', glow: 'rgba(22,139,255,0.6)', label: 'P1' },
        p2: { core: '#FFE600', rim: '#FFF8B8', dark: '#8A6B00', glow: 'rgba(255,230,0,0.6)', label: 'P2' },
      };
    }
    if (skinId === 'teen_gold') {
      return {
        boardBg: '#3B2609',
        boardRim: '#FFE600',
        boardGlow: 'rgba(255, 230, 0, 0.38)',
        lineColor: 'rgba(255, 224, 102, 0.92)',
        lineGlow: 'rgba(255, 184, 28, 0.32)',
        nodeFill: '#221404',
        nodeRim: 'rgba(255, 224, 102, 0.8)',
        p1: { core: '#FF43B8', rim: '#FFD1EC', dark: '#730F4C', glow: 'rgba(255,67,184,0.6)', label: 'P1' },
        p2: { core: '#00E5FF', rim: '#D4FAFF', dark: '#05536B', glow: 'rgba(0,229,255,0.6)', label: 'P2' },
      };
    }
    if (skinId === 'teen_magenta') {
      return {
        boardBg: '#360B57',
        boardRim: '#FF43B8',
        boardGlow: 'rgba(255, 67, 184, 0.42)',
        lineColor: 'rgba(255, 130, 214, 0.92)',
        lineGlow: 'rgba(255, 67, 184, 0.34)',
        nodeFill: '#1B0530',
        nodeRim: 'rgba(0, 245, 233, 0.8)',
        p1: { core: '#00F5E9', rim: '#D6FFFC', dark: '#045C58', glow: 'rgba(0,245,233,0.65)', label: 'P1' },
        p2: { core: '#FFE600', rim: '#FFF8B8', dark: '#8A6B00', glow: 'rgba(255,230,0,0.62)', label: 'P2' },
      };
    }
    if (modeId === 'teentani') {
      return {
        boardBg: '#0952A8',
        boardRim: '#00F5E9',
        boardGlow: 'rgba(0, 245, 233, 0.42)',
        lineColor: 'rgba(255, 232, 112, 0.95)',
        lineGlow: 'rgba(0, 245, 233, 0.35)',
        nodeFill: '#083273',
        nodeRim: 'rgba(0, 245, 233, 0.85)',
        p1: { core: '#FF2EA6', rim: '#FFD1EC', dark: '#730B47', glow: 'rgba(255,46,166,0.65)', label: 'P1' },
        p2: { core: '#3B9EFF', rim: '#DCEEFF', dark: '#0D3C8F', glow: 'rgba(59,158,255,0.65)', label: 'P2' },
      };
    }
    // Default bright Royal Cyber Glass (Barah Tani / 12 Tani)
    return {
      boardBg: '#0B3F9E',
      boardRim: '#00E5FF',
      boardGlow: 'rgba(0, 229, 255, 0.45)',
      lineColor: 'rgba(0, 245, 255, 0.92)',
      lineGlow: 'rgba(22, 139, 255, 0.35)',
      nodeFill: '#08266B',
      nodeRim: 'rgba(130, 242, 255, 0.88)',
      p1: { core: '#D438FF', rim: '#F7CCFF', dark: '#540B82', glow: 'rgba(212,56,255,0.68)', label: 'P1' },
      p2: { core: '#FFB800', rim: '#FFF3B8', dark: '#804B00', glow: 'rgba(255,200,0,0.68)', label: 'P2' },
    };
  }

  computeTaniMetrics(modeId) {
    const isTeen = modeId === 'teentani';
    const gridN = isTeen ? 3 : 5;
    const w = this.width;
    const h = this.height;
    const padX = Math.max(20, w * 0.065);
    const topReserve = 104;
    const bottomReserve = 76;
    const availW = Math.max(180, w - padX * 2);
    const availH = Math.max(180, h - topReserve - bottomReserve);
    const side = Math.min(availW, availH, 386);
    const bx = (w - side) / 2;
    const by = topReserve + (availH - side) / 2;
    const innerPad = side * (isTeen ? 0.14 : 0.105);
    const span = side - innerPad * 2;
    const step = span / (gridN - 1);
    const beadR = isTeen ? Math.max(20, step * 0.25) : Math.max(14, step * 0.31);
    return {
      isTeen,
      gridN,
      bx,
      by,
      side,
      innerPad,
      step,
      beadR,
      nodeXY(idx) {
        const r = Math.floor(idx / gridN);
        const c = idx % gridN;
        return {
          x: bx + innerPad + c * step,
          y: by + innerPad + r * step,
        };
      },
    };
  }

  getTaniHitNode(px, py, state) {
    if (!state) return -1;
    const m = this.computeTaniMetrics(state.modeId);
    const total = m.gridN * m.gridN;
    const hitR = Math.max(24, m.step * 0.44);
    let best = -1;
    let bestD = hitR;
    for (let i = 0; i < total; i++) {
      const p = m.nodeXY(i);
      const d = Math.hypot(px - p.x, py - p.y);
      if (d <= bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  getTaniEdges(modeId, variant = 'classic_diagonal') {
    if (modeId === 'teentani') {
      const ortho = [
        [0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8],
        [0, 3], [3, 6], [1, 4], [4, 7], [2, 5], [5, 8],
      ];
      if (variant === 'orthogonal_only') return ortho;
      return ortho.concat([[0, 4], [2, 4], [4, 6], [4, 8]]);
    }
    const edges = [];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const a = r * 5 + c;
        if (c + 1 < 5) edges.push([a, a + 1]);
        if (r + 1 < 5) edges.push([a, a + 5]);
        if ((r + c) % 2 === 0) {
          if (r + 1 < 5 && c + 1 < 5) edges.push([a, a + 6]);
          if (r + 1 < 5 && c - 1 >= 0) edges.push([a, a + 4]);
        }
      }
    }
    return edges;
  }

  drawTaniBead(ctx, x, y, r, style, opts = {}) {
    const { isSelected = false, isChain = false, isPulse = false, lift = 0, timeSec = 0 } = opts;
    const drawY = y - lift;
    const scale = isSelected ? 1.16 : isPulse ? 1 + 0.06 * Math.sin(timeSec * 8) : 1;
    const rr = r * scale;

    ctx.save();
    // Contact shadow
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.45, rr * 0.85, rr * 0.42, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(4, 10, 32, 0.42)';
    ctx.fill();

    // Selection or chain halo
    if (isSelected || isChain) {
      const hR = rr * (1.42 + 0.08 * Math.sin(timeSec * 10));
      const halo = ctx.createRadialGradient(x, drawY, rr * 0.4, x, drawY, hR);
      halo.addColorStop(0, isChain ? 'rgba(255, 230, 0, 0.85)' : 'rgba(0, 245, 233, 0.85)');
      halo.addColorStop(1, 'rgba(0, 245, 233, 0)');
      ctx.beginPath();
      ctx.arc(x, drawY, hR, 0, Math.PI * 2);
      ctx.fillStyle = halo;
      ctx.fill();
    }

    // Outer ambient glow
    const gOut = ctx.createRadialGradient(x, drawY, rr * 0.25, x, drawY, rr * 1.25);
    gOut.addColorStop(0, style.glow);
    gOut.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.arc(x, drawY, rr * 1.25, 0, Math.PI * 2);
    ctx.fillStyle = gOut;
    ctx.fill();

    // Metallic rim ring
    ctx.beginPath();
    ctx.arc(x, drawY, rr, 0, Math.PI * 2);
    const rimGrad = ctx.createLinearGradient(x - rr, drawY - rr, x + rr, drawY + rr);
    rimGrad.addColorStop(0, '#FFFFFF');
    rimGrad.addColorStop(0.5, style.rim);
    rimGrad.addColorStop(1, style.dark);
    ctx.fillStyle = rimGrad;
    ctx.fill();

    // Inner glossy jewel sphere
    const innerR = rr * 0.83;
    const sphere = ctx.createRadialGradient(x - innerR * 0.32, drawY - innerR * 0.35, innerR * 0.1, x, drawY, innerR);
    sphere.addColorStop(0, '#FFFFFF');
    sphere.addColorStop(0.28, style.rim);
    sphere.addColorStop(0.62, style.core);
    sphere.addColorStop(1, style.dark);
    ctx.beginPath();
    ctx.arc(x, drawY, innerR, 0, Math.PI * 2);
    ctx.fillStyle = sphere;
    ctx.fill();

    // Crisp specular glint
    ctx.beginPath();
    ctx.ellipse(x - innerR * 0.32, drawY - innerR * 0.36, innerR * 0.3, innerR * 0.16, -0.55, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.fill();

    // Tiny crown dot on chain-active bead
    if (isChain) {
      ctx.beginPath();
      ctx.arc(x, drawY, innerR * 0.24, 0, Math.PI * 2);
      ctx.fillStyle = '#FFE600';
      ctx.fill();
    }
    ctx.restore();
  }

  renderTaniMode(state, dt, timeSec) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const skin = getSkinById(state.modeId, state.skinId);
    const theme = this.getTaniTheme(state.modeId, state.skinId);
    const m = this.computeTaniMetrics(state.modeId);
    const gs = state.tani;

    this.drawSkinBackground(ctx, w, h, skin, timeSec, state.modeId);
    this.updateParticlesAndPopups(dt);

    if (!gs) return;

    // 1. Exact Top Opponent Card + Status Strip (matching original Barah Tani / Teen Tani layout)
    const p1Count = gs.board.filter((v) => v === 1).length;
    const p2Count = gs.board.filter((v) => v === 2).length;
    const p1Display = String(state.p1Name || 'You').slice(0, 18);
    const p2Display = state.twoPlayer
      ? String(state.p2Name || 'Player 2').slice(0, 18)
      : `Bot (${(state.difficulty || 'medium').toUpperCase()})`;
    const cardW = Math.min(Math.max(m.side, 250), w - 24);
    const cardX = (w - cardW) / 2;
    const cardH = 50;

    const drawPlayerCard = (cy, style, name, subtitle, countLbl, countVal, active, thinking) => {
      ctx.save();
      if (active) {
        ctx.shadowColor = style.glow;
        ctx.shadowBlur = 16;
      }
      roundedRectPath(ctx, cardX, cy, cardW, cardH, 16);
      const grad = ctx.createLinearGradient(cardX, cy, cardX + cardW, cy + cardH);
      if (active) {
        grad.addColorStop(0, 'rgba(22, 139, 255, 0.54)');
        grad.addColorStop(1, 'rgba(108, 60, 255, 0.48)');
      } else {
        grad.addColorStop(0, 'rgba(6, 26, 98, 0.68)');
        grad.addColorStop(1, 'rgba(8, 20, 68, 0.64)');
      }
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = active ? 2.4 : 1.2;
      ctx.strokeStyle = active ? style.rim : 'rgba(120, 214, 255, 0.34)';
      ctx.stroke();

      // 3D Bead Avatar
      this.drawTaniBead(ctx, cardX + 26, cy + cardH / 2, 14, style, { timeSec, isPulse: active });

      // Name & Subtitle
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 13.5px system-ui, -apple-system, sans-serif';
      ctx.fillText(name, cardX + 50, cy + 17.5);
      ctx.fillStyle = thinking ? '#FFE878' : 'rgba(214, 238, 255, 0.9)';
      ctx.font = '700 10.5px system-ui, -apple-system, sans-serif';
      ctx.fillText(thinking ? 'Thinking...' : subtitle, cardX + 50, cy + 34.5);

      // Right count pill (LEFT / PIECES or HAND / BOARD)
      const badgeW = 62;
      const badgeH = 36;
      const bxBadge = cardX + cardW - badgeW - 8;
      const byBadge = cy + (cardH - badgeH) / 2;
      roundedRectPath(ctx, bxBadge, byBadge, badgeW, badgeH, 11);
      ctx.fillStyle = active ? 'rgba(255, 255, 255, 0.18)' : 'rgba(4, 14, 46, 0.56)';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = active ? '#FFE600' : 'rgba(120, 214, 255, 0.35)';
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFE878';
      ctx.font = '900 14px system-ui, -apple-system, sans-serif';
      ctx.fillText(String(countVal), bxBadge + badgeW / 2, byBadge + 13);
      ctx.fillStyle = '#BCEEFF';
      ctx.font = '800 8.5px system-ui, -apple-system, sans-serif';
      ctx.fillText(countLbl, bxBadge + badgeW / 2, byBadge + 27);
      ctx.restore();
    };

    const p2CountLbl = m.isTeen
      ? (gs.phase === 'placement' ? 'HAND' : 'BOARD')
      : (gs.phase === 'placement' ? 'LEFT' : 'PIECES');
    const p2CountVal = m.isTeen
      ? (gs.phase === 'placement' ? gs.p2InHand : p2Count)
      : (gs.phase === 'placement' ? gs.p2InHand : (p2Count + gs.p2InHand));
    const p2Sub = state.twoPlayer
      ? (m.isTeen ? 'Local Player 2' : `Captured: ${gs.p2CapturedCount} • Player 2`)
      : (m.isTeen ? `AI • ${(state.difficulty || 'medium').toUpperCase()}` : `Captured: ${gs.p2CapturedCount} • AI`);

    const p1CountLbl = p2CountLbl;
    const p1CountVal = m.isTeen
      ? (gs.phase === 'placement' ? gs.p1InHand : p1Count)
      : (gs.phase === 'placement' ? gs.p1InHand : (p1Count + gs.p1InHand));
    const p1Sub = m.isTeen
      ? (gs.phase === 'placement' ? 'Tap empty spot to place' : 'Slide to align 3 in a row')
      : `Captured: ${gs.p1CapturedCount} • Your Beads`;

    const p2Y = Math.max(8, m.by - cardH - 42);
    drawPlayerCard(
      p2Y,
      theme.p2,
      p2Display,
      p2Sub,
      p2CountLbl,
      p2CountVal,
      gs.outcome === 'ongoing' && gs.currentPlayer === 2,
      Boolean(state.aiThinking && gs.currentPlayer === 2)
    );

    // Status instruction pill directly between Opponent Card & Board
    const statusH = 26;
    const statusY = p2Y + cardH + 8;
    const hasForcedCap = !m.isTeen && gs.phase === 'movement' && gs.rules?.forcedCapture && (state.forcedCaptureFrom || []).length > 0;
    const statusText = state.aiThinking
      ? 'Bot is thinking...'
      : !m.isTeen && gs.chainPieceIndex !== null
      ? 'Chain jump open! Jump again or tap End Jump.'
      : hasForcedCap
      ? 'Capture available! Jump an opponent bead.'
      : (m.isTeen && gs.phase === 'placement' && gs.rules?.centerRestrictedFirstTurn && gs.totalMoves === 0)
      ? 'First move cannot take the center!'
      : gs.phase === 'placement'
      ? 'Tap any empty glowing point to place'
      : state.selectedNode >= 0
      ? 'Tap a glowing target point to move'
      : (gs.statusNote || `Move ${gs.totalMoves + 1} • Select your bead`);
    ctx.save();
    roundedRectPath(ctx, cardX, statusY, cardW, statusH, 13);
    ctx.fillStyle = hasForcedCap ? 'rgba(255, 46, 166, 0.36)' : 'rgba(6, 20, 68, 0.78)';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = hasForcedCap ? '#FFE600' : 'rgba(0, 229, 255, 0.5)';
    ctx.stroke();
    ctx.fillStyle = hasForcedCap ? '#FFF5B8' : '#F0F9FF';
    ctx.font = '800 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(statusText, w / 2, statusY + statusH / 2 + 0.5);
    ctx.restore();

    // Save bottom Player 1 card parameters for drawing after board
    const p1Y = Math.min(h - cardH - 8, m.by + m.side + 14);
    const drawBottomPlayerCard = () => drawPlayerCard(
      p1Y,
      theme.p1,
      p1Display,
      p1Sub,
      p1CountLbl,
      p1CountVal,
      gs.outcome === 'ongoing' && gs.currentPlayer === 1,
      false
    );

    // 2. Floating Glass / Wood Board Frame
    ctx.save();
    ctx.shadowColor = theme.boardGlow;
    ctx.shadowBlur = 24;
    roundedRectPath(ctx, m.bx, m.by, m.side, m.side, 24);
    const bgGrad = ctx.createLinearGradient(m.bx, m.by, m.bx + m.side, m.by + m.side);
    bgGrad.addColorStop(0, theme.boardBg);
    bgGrad.addColorStop(1, 'rgba(6, 18, 56, 0.92)');
    ctx.fillStyle = bgGrad;
    ctx.fill();
    ctx.restore();

    // Inner recessed bevel
    ctx.save();
    roundedRectPath(ctx, m.bx, m.by, m.side, m.side, 24);
    ctx.lineWidth = 3;
    ctx.strokeStyle = theme.boardRim;
    ctx.stroke();

    roundedRectPath(ctx, m.bx + 8, m.by + 8, m.side - 16, m.side - 16, 18);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.stroke();

    // Subtle sheen highlight on top half of board
    const sheen = ctx.createLinearGradient(m.bx, m.by, m.bx, m.by + m.side * 0.45);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    roundedRectPath(ctx, m.bx + 3, m.by + 3, m.side - 6, m.side * 0.48, 20);
    ctx.fillStyle = sheen;
    ctx.fill();
    ctx.restore();

    // 3. Crisp Glowing Board Edges
    const edges = this.getTaniEdges(state.modeId, gs.rules?.boardVariant);
    ctx.save();
    ctx.lineCap = 'round';
    // Soft outer glow pass
    ctx.strokeStyle = theme.lineGlow;
    ctx.lineWidth = m.isTeen ? 11 : 7;
    for (const [a, b] of edges) {
      const pa = m.nodeXY(a);
      const pb = m.nodeXY(b);
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
    }
    // Crisp core line pass
    ctx.strokeStyle = theme.lineColor;
    ctx.lineWidth = m.isTeen ? 4 : 2.8;
    for (const [a, b] of edges) {
      const pa = m.nodeXY(a);
      const pb = m.nodeXY(b);
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
    }
    ctx.restore();

    // 4. Last-Move subtle golden trail
    if (gs.lastMove && !gs.lastMove.isPlacement && gs.lastMove.from >= 0) {
      const pf = m.nodeXY(gs.lastMove.from);
      const pt = m.nodeXY(gs.lastMove.to);
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 230, 0, 0.55)';
      ctx.lineWidth = 5;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(pf.x, pf.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Intersection Nodes & Target Hints
    const legalTargets = state.legalTargets || [];
    const totalNodes = m.gridN * m.gridN;
    const hintMove = state.hintMove;
    for (let i = 0; i < totalNodes; i++) {
      const p = m.nodeXY(i);
      const isCenter = i === Math.floor(totalNodes / 2);
      ctx.beginPath();
      ctx.arc(p.x, p.y, isCenter ? 10.5 : 7.5, 0, Math.PI * 2);
      ctx.fillStyle = theme.nodeFill;
      ctx.fill();
      ctx.lineWidth = isCenter ? 2.4 : 1.7;
      ctx.strokeStyle = isCenter ? '#FFE600' : theme.nodeRim;
      ctx.stroke();

      // Highlight hint source/destination
      if (hintMove && (hintMove.to === i || hintMove.from === i)) {
        const pr = m.beadR * (1.1 + 0.12 * Math.sin(timeSec * 9));
        ctx.save();
        ctx.strokeStyle = '#FFE600';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, pr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Draw legal target rings on top of intersections
    for (const mv of legalTargets) {
      const p = m.nodeXY(mv.to);
      const isCap = mv.captured !== undefined && mv.captured >= 0;
      const pulse = 0.85 + 0.18 * Math.sin(timeSec * 8);
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, (isCap ? m.beadR * 0.95 : m.beadR * 0.56) * pulse, 0, Math.PI * 2);
      ctx.fillStyle = isCap ? 'rgba(255, 216, 46, 0.34)' : 'rgba(0, 245, 233, 0.28)';
      ctx.fill();
      ctx.lineWidth = isCap ? 3.2 : 2.2;
      ctx.strokeStyle = isCap ? '#FFE600' : '#00F5E9';
      ctx.stroke();
      if (isCap) {
        const pc = m.nodeXY(mv.captured);
        ctx.beginPath();
        ctx.arc(pc.x, pc.y, m.beadR * 1.18, 0, Math.PI * 2);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = '#FF3B5C';
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6. Beads (skip animating destination piece until drawn in arc below)
    const anim = state.moveAnim;
    const capturableNodes = state.forcedCaptureFrom || [];
    for (let i = 0; i < totalNodes; i++) {
      const owner = gs.board[i];
      if (!owner) continue;
      if (anim && anim.to === i) continue;
      const p = m.nodeXY(i);
      const stObj = owner === 1 ? theme.p1 : theme.p2;
      const isSelected = state.selectedNode === i;
      const isChain = gs.chainPieceIndex === i;
      const mustCap = capturableNodes.includes(i) && gs.outcome === 'ongoing';
      this.drawTaniBead(ctx, p.x, p.y, m.beadR, stObj, {
        isSelected,
        isChain,
        isPulse: mustCap && !isSelected,
        lift: isSelected ? 7 : 0,
        timeSec,
      });
      if (mustCap && !isSelected) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(p.x, p.y, m.beadR * 1.24, 0, Math.PI * 2);
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = 'rgba(255, 230, 0, 0.85)';
        ctx.stroke();
        ctx.restore();
      }
    }

    // 7. Smooth hopping / sliding bead animation
    if (anim) {
      const t = Math.max(0, Math.min(1, anim.progress));
      const ease = 1 - Math.pow(1 - t, 3);
      const pt = m.nodeXY(anim.to);
      const pf = anim.isPlacement ? { x: pt.x, y: pt.y - 44 } : m.nodeXY(anim.from);
      const curX = pf.x + (pt.x - pf.x) * ease;
      const curY = pf.y + (pt.y - pf.y) * ease;
      const arc = anim.isCapture ? Math.sin(t * Math.PI) * 34 : Math.sin(t * Math.PI) * 14;
      const stObj = anim.player === 1 ? theme.p1 : theme.p2;
      this.drawTaniBead(ctx, curX, curY, m.beadR, stObj, {
        isSelected: true,
        lift: arc,
        timeSec,
      });
    }

    // 8. Winning 3-in-a-row beam for Teen Tani
    if (m.isTeen && gs.winningLine && gs.winningLine.length === 3) {
      const p0 = m.nodeXY(gs.winningLine[0]);
      const p2 = m.nodeXY(gs.winningLine[2]);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255, 230, 0, 0.45)';
      ctx.lineWidth = 18 + Math.sin(timeSec * 12) * 3;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.restore();
    }

    // 9. Bottom Player 1 HUD Card (matching original Barah Tani / Teen Tani layout)
    drawBottomPlayerCard();

    this.drawParticlesAndPopups(ctx);
  }

  drawGermCreature(ctx, x, y, r, m, timeSec, isBoss = false, isScary = false) {
    const hitFlash = m.hitFlash || 0;
    const popScale = 1 + (m.scalePop || 0);
    const wobble = 1 + Math.sin(timeSec * (isBoss ? 5.5 : isScary ? 6.8 : 7.5) + (m.phase || 0)) * 0.045;
    const drawR = r * popScale * wobble;
    const spikes = m.spikes || 8;
    const scaryMode = isBoss || isScary || m.isScary;

    ctx.save();
    ctx.translate(x, y);

    // Outer bioluminescent / menace aura
    const aura = ctx.createRadialGradient(0, 0, drawR * 0.3, 0, 0, drawR * (isBoss ? 1.9 : scaryMode ? 1.65 : 1.5));
    aura.addColorStop(0, `${m.aura || m.hex}88`);
    const isMegaBoss = Boolean(m.isMegaBoss);
    const lunging = (m.lungeActive || 0) > 0;
    const walkPhase = (m.phase || 0) + timeSec * (isMegaBoss ? 7.5 : isBoss ? 6.5 : scaryMode ? 8.5 : 10.0);
    const legSwing = Math.sin(walkPhase) * (isBoss ? 0.34 : 0.42);
    const armSwing = Math.sin(walkPhase + 0.9) * (lunging ? 0.55 : isBoss ? 0.32 : 0.36);
    const breath = 1 + Math.sin(timeSec * 5 + (m.phase || 0)) * 0.035;

    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, drawR * (isMegaBoss ? 2.25 : isBoss ? 1.9 : scaryMode ? 1.65 : 1.5), 0, Math.PI * 2);
    ctx.fill();

    // Mega Titan pulsing danger ring
    if (isMegaBoss) {
      ctx.save();
      ctx.strokeStyle = lunging ? '#FFE600' : 'rgba(255, 30, 86, 0.72)';
      ctx.lineWidth = lunging ? 3.5 : 2.2;
      ctx.setLineDash([8, 6]);
      ctx.rotate(-timeSec * 1.4);
      ctx.beginPath();
      ctx.arc(0, 0, drawR * (1.58 + Math.sin(timeSec * 6) * 0.06), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Back / Left Bat or Demon Wings for Wave 2 Nightmare Beasts & Bosses
    if (scaryMode) {
      const flap = Math.sin(timeSec * (isMegaBoss ? 10 : isBoss ? 8 : 11) + (m.phase || 0)) * 0.16;
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.scale(s, 1);
        ctx.rotate(flap);
        ctx.beginPath();
        ctx.moveTo(drawR * 0.38, -drawR * 0.15);
        ctx.quadraticCurveTo(drawR * 1.15, -drawR * 1.25, drawR * (isMegaBoss ? 1.95 : 1.72), -drawR * 0.72);
        ctx.quadraticCurveTo(drawR * 1.38, -drawR * 0.14, drawR * (isMegaBoss ? 1.75 : 1.52), drawR * 0.25);
        ctx.quadraticCurveTo(drawR * 1.15, drawR * 0.14, drawR * 1.2, drawR * 0.46);
        ctx.quadraticCurveTo(drawR * 0.85, drawR * 0.22, drawR * 0.5, drawR * 0.42);
        ctx.closePath();
        const wingGrad = ctx.createLinearGradient(drawR * 0.38, -drawR * 0.9, drawR * 1.85, drawR * 0.4);
        wingGrad.addColorStop(0, isMegaBoss ? '#220030' : (m.dark || '#2A0418'));
        wingGrad.addColorStop(0.65, isMegaBoss ? '#D90452' : (m.border || '#FF245B'));
        wingGrad.addColorStop(1, isMegaBoss ? '#FFE600' : (m.light || '#FF85A6'));
        ctx.fillStyle = wingGrad;
        ctx.globalAlpha = 0.9;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.lineWidth = isMegaBoss ? 2.4 : isBoss ? 2.0 : 1.4;
        ctx.strokeStyle = isBoss ? '#FFE600' : (m.light || '#FF85A6');
        ctx.stroke();
        ctx.restore();
      }
    }

    // 1. Spiked Tail (for Scary Beasts & Bosses)
    if (scaryMode) {
      const tailWag = Math.sin(timeSec * 6.5 + (m.phase || 0)) * drawR * 0.16;
      ctx.save();
      ctx.strokeStyle = isMegaBoss ? '#5B0A88' : m.dark;
      ctx.lineWidth = Math.max(4, drawR * 0.22);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(drawR * 0.52, drawR * 0.25);
      ctx.quadraticCurveTo(drawR * 1.15, drawR * 0.58 + tailWag, drawR * 1.32, drawR * 0.1 + tailWag);
      ctx.stroke();
      ctx.fillStyle = isMegaBoss ? '#FFE600' : (m.border || '#FF245B');
      ctx.beginPath();
      ctx.moveTo(drawR * 1.24, drawR * 0.12 + tailWag);
      ctx.lineTo(drawR * 1.56, drawR * -0.02 + tailWag);
      ctx.lineTo(drawR * 1.36, drawR * 0.28 + tailWag);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 2. Articulated Stomping Legs & Clawed Feet
    const drawLeg = (side, angleOffset) => {
      ctx.save();
      const hipX = side * drawR * (isBoss ? 0.36 : 0.32);
      const hipY = drawR * 0.54;
      ctx.translate(hipX, hipY);
      ctx.rotate(angleOffset);
      // Upper muscular leg / shin
      const legW = drawR * (isBoss ? 0.32 : 0.28);
      const legH = drawR * (isBoss ? 0.62 : 0.54);
      const legGrad = ctx.createLinearGradient(-legW * 0.5, 0, legW * 0.5, legH);
      legGrad.addColorStop(0, hitFlash > 0.2 ? '#FFFFFF' : m.hex);
      legGrad.addColorStop(1, hitFlash > 0.2 ? '#FFE600' : m.dark);
      ctx.fillStyle = legGrad;
      ctx.strokeStyle = isMegaBoss ? '#FFE600' : 'rgba(10, 6, 20, 0.72)';
      ctx.lineWidth = isBoss ? 2 : 1.4;
      roundedRectPath(ctx, -legW * 0.5, -drawR * 0.08, legW, legH, legW * 0.45);
      ctx.fill();
      ctx.stroke();
      // Heavy clawed foot facing left (toward player)
      ctx.fillStyle = isMegaBoss ? '#FFE600' : (scaryMode ? '#1F0828' : m.dark);
      ctx.beginPath();
      ctx.ellipse(-drawR * 0.1, legH - drawR * 0.04, legW * 0.85, legW * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      // Sharp foot claws
      ctx.fillStyle = '#FFFFFF';
      for (let c = 0; c < 3; c++) {
        const cx = -drawR * (0.28 + c * 0.09);
        const cy = legH - drawR * 0.04;
        ctx.beginPath();
        ctx.moveTo(cx, cy - drawR * 0.06);
        ctx.lineTo(cx - drawR * 0.14, cy + drawR * 0.04);
        ctx.lineTo(cx, cy + drawR * 0.08);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    };
    drawLeg(-1, legSwing);
    drawLeg(1, -legSwing);

    // 3. Back Arm & Reaching Claws
    const drawArm = (side, angleOffset, front) => {
      ctx.save();
      const shX = side * drawR * (isBoss ? 0.68 : 0.62);
      const shY = drawR * 0.04;
      ctx.translate(shX, shY);
      ctx.rotate((front ? -0.35 : -0.15) + angleOffset);
      const armW = drawR * (isMegaBoss ? 0.34 : isBoss ? 0.3 : 0.24);
      const armL = drawR * (isMegaBoss ? 0.82 : isBoss ? 0.74 : 0.6);
      // Shoulder armor pad for bosses / scary beasts
      if (scaryMode) {
        ctx.fillStyle = isMegaBoss ? '#6B00A8' : m.dark;
        ctx.strokeStyle = isBoss ? '#FFE600' : (m.border || '#FF245B');
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, armW * 0.88, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Muscular arm
      const armGrad = ctx.createLinearGradient(0, -armW * 0.5, -armL, armW * 0.5);
      armGrad.addColorStop(0, hitFlash > 0.2 ? '#FFFFFF' : m.light);
      armGrad.addColorStop(0.55, hitFlash > 0.2 ? '#FFE600' : m.hex);
      armGrad.addColorStop(1, m.dark);
      ctx.fillStyle = armGrad;
      ctx.strokeStyle = isMegaBoss ? '#FFE600' : 'rgba(8, 4, 20, 0.75)';
      ctx.lineWidth = isBoss ? 1.9 : 1.3;
      roundedRectPath(ctx, side === -1 ? -armL : -armW * 0.2, -armW * 0.45, armL, armW * 0.9, armW * 0.42);
      ctx.fill();
      ctx.stroke();

      // Fist + Sharp Slashing Claws pointing left
      const handX = side === -1 ? -armL : armL - armW * 0.2;
      ctx.fillStyle = isMegaBoss ? '#FFE600' : '#FFFFFF';
      for (const cy of [-0.26, 0, 0.26]) {
        ctx.beginPath();
        ctx.moveTo(handX, cy * armW * 1.4 - drawR * 0.05);
        ctx.lineTo(handX + (side === -1 ? -drawR * 0.24 : drawR * 0.2), cy * armW * 1.9);
        ctx.lineTo(handX, cy * armW * 1.4 + drawR * 0.07);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    };
    drawArm(1, -armSwing * 0.85, false);

    // 4. Muscular Hulking Monster Torso / Head Silhouette (with Dorsal Spines!)
    ctx.save();
    ctx.scale(1, breath);
    // Dorsal / Back Spikes along top ridge
    const dorsalCount = isMegaBoss ? 7 : isBoss ? 5 : scaryMode ? 4 : 3;
    ctx.fillStyle = isMegaBoss ? '#FFE600' : (scaryMode ? m.border || '#FF3B6B' : m.light);
    for (let i = 0; i < dorsalCount; i++) {
      const t = (i / Math.max(1, dorsalCount - 1)) - 0.5;
      const sx = t * drawR * 1.1;
      const sy = -drawR * 0.68;
      ctx.beginPath();
      ctx.moveTo(sx - drawR * 0.14, sy + drawR * 0.18);
      ctx.lineTo(sx + drawR * 0.05, sy - drawR * (isBoss ? 0.48 : 0.34));
      ctx.lineTo(sx + drawR * 0.16, sy + drawR * 0.2);
      ctx.closePath();
      ctx.fill();
    }

    // Main armored torso oval
    const bodyGrad = ctx.createRadialGradient(-drawR * 0.26, -drawR * 0.28, drawR * 0.08, 0, 0, drawR * 1.08);
    if (isMegaBoss) {
      bodyGrad.addColorStop(0, '#FFFFFF');
      bodyGrad.addColorStop(0.18, hitFlash > 0.2 ? '#FFF59D' : '#FF7597');
      bodyGrad.addColorStop(0.55, hitFlash > 0.2 ? '#FF9500' : '#9B0D3A');
      bodyGrad.addColorStop(1, '#220030');
    } else {
      bodyGrad.addColorStop(0, '#FFFFFF');
      bodyGrad.addColorStop(0.22, hitFlash > 0.2 ? '#FFF59D' : m.light);
      bodyGrad.addColorStop(0.66, hitFlash > 0.2 ? '#FF9500' : m.hex);
      bodyGrad.addColorStop(1, m.dark);
    }
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, drawR * (isBoss ? 0.94 : 0.88), drawR * (isBoss ? 0.82 : 0.78), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = isMegaBoss ? 3.2 : isBoss ? 2.6 : 1.9;
    ctx.strokeStyle = hitFlash > 0.2 ? '#FFFFFF' : isMegaBoss ? '#FFE600' : scaryMode ? (m.border || '#FF3B6B') : 'rgba(255,255,255,0.75)';
    ctx.stroke();

    // Glowing Armor Belly Plates / Chest Core
    if (isBoss || scaryMode) {
      ctx.fillStyle = isMegaBoss ? 'rgba(255, 230, 0, 0.22)' : 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(-drawR * 0.06, drawR * 0.34, drawR * 0.44, drawR * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
      if (isMegaBoss) {
        const coreGlow = 0.7 + 0.3 * Math.sin(timeSec * 10);
        ctx.fillStyle = `rgba(255, 230, 0, ${coreGlow})`;
        ctx.beginPath();
        ctx.arc(-drawR * 0.06, drawR * 0.34, drawR * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Curved Demon Horns for Scary Beasts, Bosses & Mega Titans
    if (scaryMode || m.type === 'hopper' || m.type === 'boom_germ') {
      for (const s of [-1, 1]) {
        ctx.fillStyle = isMegaBoss ? '#FFE600' : isBoss ? '#FFD82E' : '#1E0826';
        ctx.strokeStyle = isBoss ? '#FFFFFF' : (m.border || '#FF3B6B');
        ctx.lineWidth = isBoss ? 1.8 : 1.3;
        ctx.beginPath();
        ctx.moveTo(s * drawR * 0.34, -drawR * 0.56);
        ctx.quadraticCurveTo(s * drawR * 0.96, -drawR * 0.98, s * drawR * (isMegaBoss ? 0.88 : 0.72), -drawR * (isMegaBoss ? 1.68 : isBoss ? 1.48 : 1.24));
        ctx.quadraticCurveTo(s * drawR * 0.54, -drawR * 0.92, s * drawR * 0.14, -drawR * 0.7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Boss Central Golden Crown Spire
    if (isBoss) {
      ctx.fillStyle = '#FFE600';
      ctx.beginPath();
      ctx.moveTo(-drawR * 0.36, -drawR * 0.68);
      ctx.lineTo(-drawR * 0.24, -drawR * (isMegaBoss ? 1.32 : 1.18));
      ctx.lineTo(-drawR * 0.08, -drawR * 0.92);
      ctx.lineTo(0, -drawR * (isMegaBoss ? 1.56 : 1.36));
      ctx.lineTo(drawR * 0.08, -drawR * 0.92);
      ctx.lineTo(drawR * 0.24, -drawR * (isMegaBoss ? 1.32 : 1.18));
      ctx.lineTo(drawR * 0.36, -drawR * 0.68);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 1.9;
      ctx.strokeStyle = isMegaBoss ? '#FF1E56' : '#FFFFFF';
      ctx.stroke();
    }

    // Special Bio-Bomb fuse spark or Power Mutant emblem
    if (m.type === 'boom_germ') {
      ctx.fillStyle = '#FFE600';
      ctx.beginPath();
      ctx.arc(0, -drawR * 0.48, drawR * 0.16, 0, Math.PI * 2);
      ctx.fill();
    } else if (m.type === 'orb_germ') {
      ctx.strokeStyle = '#00F5E9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -drawR * 0.04, drawR * 0.56, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Fierce Monster Eyes (Glowing Slit Eyes + Furrowed Brows)
    const eyeY = -drawR * 0.18;
    const eyeXOff = drawR * 0.3;
    const eyeR = drawR * (isMegaBoss ? 0.22 : isBoss ? 0.21 : 0.2);
    for (const sign of [-1, 1]) {
      ctx.fillStyle = scaryMode ? '#14061E' : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(sign * eyeXOff, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isMegaBoss ? '#FFE600' : scaryMode ? (m.eye || '#FF1E56') : '#0B0F26';
      ctx.beginPath();
      if (scaryMode) {
        ctx.ellipse(sign * (eyeXOff - drawR * 0.04), eyeY, eyeR * 0.34, eyeR * 0.72, sign * 0.2, 0, Math.PI * 2);
      } else {
        ctx.arc(sign * (eyeXOff - drawR * 0.04), eyeY + drawR * 0.02, eyeR * 0.56, 0, Math.PI * 2);
      }
      ctx.fill();

      // Angry brow line on all monsters so they look genuinely fierce!
      ctx.strokeStyle = isMegaBoss ? '#FFE600' : '#090312';
      ctx.lineWidth = Math.max(2, drawR * 0.095);
      ctx.beginPath();
      ctx.moveTo(sign * (eyeXOff - eyeR * 1.1), eyeY - eyeR * 0.85);
      ctx.lineTo(sign * (eyeXOff + eyeR * 0.8), eyeY - eyeR * 0.32);
      ctx.stroke();
    }

    // Huge Fanged Monster Jaw
    const jawOpen = lunging ? 0.32 : scaryMode ? 0.24 : 0.18;
    const mw = drawR * (isBoss ? 0.52 : 0.44);
    const my = drawR * 0.16;
    ctx.fillStyle = '#180212';
    ctx.beginPath();
    ctx.ellipse(-drawR * 0.04, my + drawR * 0.07, mw, drawR * jawOpen, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isMegaBoss ? '#FFE600' : scaryMode ? (m.border || '#FF245B') : '#090312';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Glowing Tongue inside Jaw
    ctx.fillStyle = isMegaBoss ? '#FF1E56' : isBoss ? '#FF245B' : '#FF5C8D';
    ctx.beginPath();
    ctx.ellipse(-drawR * 0.04, my + drawR * (jawOpen * 0.72), mw * 0.44, drawR * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();

    // Upper & Lower Sharp White Fangs
    ctx.fillStyle = '#FFFFFF';
    const fangPos = [-mw * 0.68, -mw * 0.24, mw * 0.2, mw * 0.64];
    for (const fx of fangPos) {
      ctx.beginPath();
      ctx.moveTo(fx - drawR * 0.08, my - drawR * 0.09);
      ctx.lineTo(fx, my + drawR * 0.12);
      ctx.lineTo(fx + drawR * 0.08, my - drawR * 0.09);
      ctx.closePath();
      ctx.fill();
    }
    for (const fx of [-mw * 0.46, -drawR * 0.04, mw * 0.38]) {
      ctx.beginPath();
      ctx.moveTo(fx - drawR * 0.065, my + drawR * (jawOpen + 0.02));
      ctx.lineTo(fx, my + drawR * 0.06);
      ctx.lineTo(fx + drawR * 0.065, my + drawR * (jawOpen + 0.02));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 5. Front Slashing Arm drawn in front of torso for 3D depth!
    drawArm(-1, armSwing, true);

    // Monster HP Pill above head (for Wave 1 & Wave 2 monsters)
    if (!isBoss && Number.isFinite(m.hp) && Number.isFinite(m.maxHp)) {
      const hpPct = Math.max(0, Math.min(1, m.hp / Math.max(1, m.maxHp)));
      const bw = Math.max(28, drawR * 1.45);
      const bh = 6;
      const by = -drawR - (scaryMode ? 24 : 15);
      roundedRectPath(ctx, -bw / 2, by, bw, bh, 3);
      ctx.fillStyle = 'rgba(4, 8, 22, 0.88)';
      ctx.fill();
      if (hpPct > 0) {
        roundedRectPath(ctx, -bw / 2 + 1, by + 1, (bw - 2) * hpPct, bh - 2, 2);
        ctx.fillStyle = scaryMode ? '#FF3B6B' : hpPct > 0.5 ? '#00FF9D' : '#FFE600';
        ctx.fill();
      }
    }

    ctx.restore();
  }
}

function fpCheck(revealed, flipProgress) {
  if (flipProgress !== undefined) {
    return flipProgress >= 0.5;
  }
  return revealed;
}

// High-Detail AAA Studio Mini Preview & Home Card Logo Renderer (All 13 Game Modes!)
export function renderMiniPreview(canvas, modeId, skinId, timeSec) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.round(w * dpr);
  const targetH = Math.round(h * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const skin = getSkinById(modeId, skinId);
  const mode = getModeById(modeId);
  const accent = mode.accent || '#00F5E9';

  // Rich metallic-studio radial + linear backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, skin.bgTop || '#13347D');
  bgGrad.addColorStop(1, skin.bgBottom || '#1E52A8');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient radial halo behind logo artwork
  const halo = ctx.createRadialGradient(w * 0.5, h * 0.5, 2, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
  halo.addColorStop(0, `${accent}3A`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);

  // Corner holographic brackets & shimmering Artifact Pips on card preview
  ctx.save();
  ctx.strokeStyle = `${accent}66`;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(6, 15); ctx.lineTo(6, 6); ctx.lineTo(15, 6);
  ctx.moveTo(w - 15, h - 6); ctx.lineTo(w - 6, h - 6); ctx.lineTo(w - 6, h - 15);
  ctx.stroke();
  const arts = getArtifactsForMode(modeId);
  for (let i = 0; i < arts.length; i++) {
    const unlocked = storage.isArtifactUnlocked(arts[i].id);
    ctx.beginPath();
    ctx.arc(w - 10 - i * 8.5, 10, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = unlocked ? arts[i].hex : 'rgba(255,255,255,0.22)';
    ctx.fill();
  }
  ctx.restore();

  if (modeId === 'blocks') {
    const cell = Math.min((w - 28) / 5, (h - 10) / 3, 24);
    const sx = (w - cell * 5) / 2;
    const sy = (h - cell * 3) / 2;
    const bob = Math.sin(timeSec * 3.5) * 2.5;
    const layout = [
      [0, 0, 0], [0, 1, 0], [1, 0, 1], [1, 1, 1],
      [2, 0, 4], [2, 1, 4], [2, 2, 4],
      [0, 3, 2], [0, 4, 2], [1, 4, 2],
    ];
    for (const [r, c, cid] of layout) {
      const sp = getOrBuildBlockTileSprite(skinId, cid, cell, dpr, false);
      const dy = c >= 3 ? bob : 0;
      ctx.drawImage(sp.canvas, sx + c * cell, sy + r * cell + dy, sp.size, sp.size);
    }
    return;
  }

  if (modeId === 'flow') {
    const side = Math.min(w - 24, h - 8, 96);
    const cell = side / 4;
    const sx = (w - side) / 2;
    const sy = (h - side) / 2;

    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        roundedRectPath(ctx, sx + c * cell + 1, sy + r * cell + 1, cell - 2, cell - 2, 4);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fill();
      }
    }

    const demoPipes = [
      { cid: 6, pts: [[0, 0], [0, 1], [1, 1], [1, 2]] },
      { cid: 0, pts: [[2, 0], [3, 0], [3, 1], [3, 2]] },
      { cid: 2, pts: [[0, 3], [1, 3], [2, 3], [3, 3]] },
    ];
    for (const dp of demoPipes) {
      const col = ITEM_COLORS[dp.cid];
      ctx.save();
      ctx.strokeStyle = col.hex;
      ctx.lineWidth = cell * 0.38;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      dp.pts.forEach(([r, c], idx) => {
        const px = sx + (c + 0.5) * cell;
        const py = sy + (r + 0.5) * cell;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.78)';
      ctx.lineWidth = cell * 0.1;
      ctx.stroke();

      for (const endPt of [dp.pts[0], dp.pts[dp.pts.length - 1]]) {
        const px = sx + (endPt[1] + 0.5) * cell;
        const py = sy + (endPt[0] + 0.5) * cell;
        const ns = cell * 0.72;
        roundedRectPath(ctx, px - ns / 2, py - ns / 2, ns, ns, 4);
        ctx.fillStyle = col.hex;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
      }
      ctx.restore();
    }
    return;
  }

  if (modeId === 'candy') {
    const cols = 3;
    const rows = 2;
    const cell = Math.min((w - 20) / cols, (h - 10) / rows, 36);
    const startX = (w - cols * cell) / 2;
    const startY = (h - rows * cell) / 2;
    const grid = [
      [0, -1, 2],
      [4, 3, 5],
    ];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = startX + (c + 0.5) * cell;
        const cy = startY + (r + 0.5) * cell;
        const color = grid[r][c];
        const pulse = r === 0 && c === 1 ? 1 + 0.08 * Math.sin(timeSec * 4) : 1;
        const sp = getOrBuildCandySprite(skinId, color, cell * 0.42, dpr, false);
        const drawSize = sp.logicalSize * pulse;
        ctx.drawImage(sp.canvas, cx - drawSize / 2, cy - drawSize / 2, drawSize, drawSize);
      }
    }
    return;
  }

  if (modeId === 'screw') {
    const cx = w / 2;
    const cy = h / 2;
    const pw = Math.min(w * 0.68, 118);
    const ph = Math.min(h * 0.34, 30);

    const drawMiniPlate = (ang, lightCol, darkCol) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      roundedRectPath(ctx, -pw / 2, -ph / 2, pw, ph, ph * 0.38);
      const pg = ctx.createLinearGradient(0, -ph / 2, 0, ph / 2);
      pg.addColorStop(0, lightCol);
      pg.addColorStop(1, darkCol);
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    };

    drawMiniPlate(-0.22, '#38BDF8', '#1D4ED8');
    drawMiniPlate(0.22, '#FF5C8D', '#9D174D');

    const sr = Math.min(11.5, ph * 0.38);
    const spin = Math.sin(timeSec * 2.5) * 0.8;
    drawItem(ctx, cx - pw * 0.3, cy - 3, sr, 2, { skinId, revealed: true, dpr, rot: spin });
    drawItem(ctx, cx, cy, sr, 0, { skinId, revealed: true, dpr, rot: -spin });
    drawItem(ctx, cx + pw * 0.3, cy + 3, sr, 4, { skinId, revealed: true, dpr, rot: spin });
    return;
  }

  if (modeId === 'ludo') {
    const side = Math.min(w - 22, h - 8, 92);
    const sx = (w - side) / 2;
    const sy = (h - side) / 2;
    const q = side * 0.4;

    roundedRectPath(ctx, sx, sy, side, side, 8);
    ctx.fillStyle = skinId === 'ludo_classic' ? '#2B170A' : '#0B1330';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,0,0.6)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const quads = [
      [sx, sy, LUDO_COLORS[0].hex],
      [sx + side - q, sy, LUDO_COLORS[1].hex],
      [sx + side - q, sy + side - q, LUDO_COLORS[2].hex],
      [sx, sy + side - q, LUDO_COLORS[3].hex],
    ];
    for (const [qx, qy, qcol] of quads) {
      roundedRectPath(ctx, qx + 1.5, qy + 1.5, q - 3, q - 3, 4);
      ctx.fillStyle = qcol;
      ctx.fill();
    }

    // Center golden diamond star
    ctx.fillStyle = '#FFE600';
    ctx.beginPath();
    ctx.moveTo(sx + side / 2, sy + side / 2 - 9);
    ctx.lineTo(sx + side / 2 + 9, sy + side / 2);
    ctx.lineTo(sx + side / 2, sy + side / 2 + 9);
    ctx.lineTo(sx + side / 2 - 9, sy + side / 2);
    ctx.closePath();
    ctx.fill();

    const bob = Math.sin(timeSec * 4) * 2;
    const pr = Math.max(8, side * 0.13);
    const sp0 = getOrBuildLudoPawnSprite(skinId, 0, pr, dpr);
    const sp2 = getOrBuildLudoPawnSprite(skinId, 2, pr, dpr);
    ctx.drawImage(sp0.canvas, sx + q * 0.5 - sp0.logicalSize / 2, sy + q * 0.5 + bob - sp0.logicalSize / 2, sp0.logicalSize, sp0.logicalSize);
    ctx.drawImage(sp2.canvas, sx + side - q * 0.5 - sp2.logicalSize / 2, sy + side - q * 0.5 - bob - sp2.logicalSize / 2, sp2.logicalSize, sp2.logicalSize);
    return;
  }

  if (modeId === 'barahtani' || modeId === 'teentani') {
    const isTeen = modeId === 'teentani';
    const side = Math.min(w - 22, h - 8, 92);
    const sx = (w - side) / 2;
    const sy = (h - side) / 2;
    const rim = isTeen ? '#00F5E9' : '#D438FF';
    roundedRectPath(ctx, sx, sy, side, side, 10);
    ctx.fillStyle = '#0B3F9E';
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    ctx.stroke();

    const n = isTeen ? 3 : 5;
    const pad = side * 0.16;
    const step = (side - pad * 2) / (n - 1);
    const pt = (r, c) => [sx + pad + c * step, sy + pad + r * step];
    ctx.strokeStyle = isTeen ? '#FFE600' : '#00F5E9';
    ctx.lineWidth = isTeen ? 2 : 1.3;
    for (let i = 0; i < n; i++) {
      const a = pt(i, 0), b = pt(i, n - 1);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      const c = pt(0, i), d = pt(n - 1, i);
      ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.stroke();
    }
    const d1 = pt(0, 0), d2 = pt(n - 1, n - 1), d3 = pt(0, n - 1), d4 = pt(n - 1, 0);
    ctx.beginPath(); ctx.moveTo(d1[0], d1[1]); ctx.lineTo(d2[0], d2[1]); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(d3[0], d3[1]); ctx.lineTo(d4[0], d4[1]); ctx.stroke();

    const bob = Math.sin(timeSec * 3.8) * 1.5;
    const br = isTeen ? 6.5 : 4.2;
    const dots = isTeen
      ? [[0, 0, '#FF2EA6'], [1, 1, '#FF2EA6'], [2, 2, '#FF2EA6'], [0, 2, '#3B9EFF'], [2, 0, '#3B9EFF']]
      : [[0, 0, '#FFB800'], [0, 2, '#FFB800'], [1, 1, '#FFB800'], [2, 2, '#D438FF'], [3, 1, '#D438FF'], [4, 4, '#D438FF']];
    for (const [r, c, col] of dots) {
      const [px, py] = pt(r, c);
      ctx.beginPath();
      ctx.arc(px, py + (col === '#D438FF' || col === '#FF2EA6' ? bob * 0.4 : -bob * 0.4), br, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    return;
  }

  if (modeId === 'cube2048') {
    const cols = 3;
    const rows = 2;
    const cell = Math.min((w - 24) / cols, (h - 8) / rows, 34);
    const startX = (w - cols * cell) / 2;
    const startY = (h - rows * cell) / 2;
    const vals = [
      [2, 4, 8],
      [16, 64, 2048],
    ];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const sp = getOrBuild2048Sprite(skinId, vals[r][c], cell, dpr);
        const pulse = r === 1 && c === 2 ? 1 + 0.07 * Math.sin(timeSec * 4) : 1;
        const dw = sp.size * pulse;
        const cx = startX + (c + 0.5) * cell;
        const cy = startY + (r + 0.5) * cell;
        ctx.drawImage(sp.canvas, cx - dw / 2, cy - dw / 2, dw, dw);
      }
    }
    return;
  }

  if (modeId === 'statewar') {
    const mw = Math.min(w - 16, 134);
    const mh = h - 10;
    const mx = (w - mw) / 2;
    const my = 5;
    const polys = [
      { fac: 1, pts: [[0.06, 0.16], [0.46, 0.12], [0.42, 0.56], [0.1, 0.62]], cx: 0.26, cy: 0.36 },
      { fac: 0, pts: [[0.46, 0.12], [0.72, 0.14], [0.68, 0.52], [0.42, 0.56]], cx: 0.56, cy: 0.34 },
      { fac: 2, pts: [[0.72, 0.14], [0.94, 0.22], [0.92, 0.72], [0.68, 0.52]], cx: 0.81, cy: 0.41 },
      { fac: 3, pts: [[0.1, 0.62], [0.42, 0.56], [0.58, 0.88], [0.14, 0.88]], cx: 0.32, cy: 0.74 },
      { fac: 4, pts: [[0.42, 0.56], [0.68, 0.52], [0.92, 0.72], [0.58, 0.88]], cx: 0.66, cy: 0.72 },
    ];
    for (const p of polys) {
      const f = STATE_FACTIONS[p.fac];
      ctx.beginPath();
      p.pts.forEach(([px, py], idx) => {
        const sx = mx + px * mw;
        const sy = my + py * mh;
        if (idx === 0) ctx.moveTo(sx, sy + 4);
        else ctx.lineTo(sx, sy + 4);
      });
      ctx.closePath();
      ctx.fillStyle = f.dark;
      ctx.fill();

      ctx.beginPath();
      p.pts.forEach(([px, py], idx) => {
        const sx = mx + px * mw;
        const sy = my + py * mh;
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.closePath();
      ctx.fillStyle = f.hex;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgba(255,255,255,0.82)';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(mx + p.cx * mw, my + p.cy * mh, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = f.dark;
      ctx.fill();
      ctx.strokeStyle = '#FFE600';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    const mt = (timeSec * 0.75) % 1;
    const xA = mx + 0.26 * mw;
    const yA = my + 0.36 * mh;
    const xB = mx + 0.56 * mw;
    const yB = my + 0.34 * mh;
    const tx = xA + (xB - xA) * mt;
    const ty = yA + (yB - yA) * mt;
    roundedRectPath(ctx, tx - 4, ty - 4, 8, 8, 2);
    ctx.fillStyle = '#00E5FF';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    return;
  }

  if (modeId === 'agario') {
    const cMain =
      skinId === 'agario_galaxy'
        ? AGARIO_CELL_COLORS[3]
        : skinId === 'agario_cyber'
        ? AGARIO_CELL_COLORS[6]
        : skinId === 'agario_gold'
        ? AGARIO_CELL_COLORS[7]
        : skinId === 'agario_inferno'
        ? AGARIO_CELL_COLORS[1]
        : AGARIO_CELL_COLORS[0];

    // Glowing hexagonal energy crystals around serpent
    const pellets = [
      [0.14, 0.24, 1], [0.22, 0.78, 5], [0.8, 0.22, 7], [0.88, 0.74, 2],
    ];
    for (const [px, py, cid] of pellets) {
      const pc = AGARIO_CELL_COLORS[cid];
      ctx.fillStyle = pc.hex;
      ctx.beginPath();
      ctx.moveTo(w * px, h * py - 4);
      ctx.lineTo(w * px + 4, h * py);
      ctx.lineTo(w * px, h * py + 4);
      ctx.lineTo(w * px - 4, h * py);
      ctx.closePath();
      ctx.fill();
    }

    // Iridescent Cyber-Armor Serpent + Angular Armored Head (Zero cartoonish eyes!)
    const segCount = 13;
    const baseR = Math.min(w, h) * 0.135;
    let headX = w * 0.76;
    let headY = h * 0.5;
    let prevX = headX;
    let prevY = headY;
    for (let i = segCount - 1; i >= 0; i--) {
      const t = i / (segCount - 1);
      const sx = w * (0.75 - t * 0.54);
      const sy = h * 0.52 + Math.sin(timeSec * 3.4 - t * 4.4) * (h * 0.17);
      const sr = baseR * (1 - t * 0.48);
      if (i === 1) {
        prevX = sx;
        prevY = sy;
      }
      if (i === 0) {
        headX = sx;
        headY = sy;
      }
      const g = ctx.createRadialGradient(sx - sr * 0.25, sy - sr * 0.25, 1, sx, sy, sr);
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(0.28, cMain.light);
      g.addColorStop(1, i % 2 === 0 ? cMain.core : cMain.dark);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Angular Armored Viper Head with Neon Visor
    const hAng = Math.atan2(headY - prevY, headX - prevX);
    ctx.save();
    ctx.translate(headX, headY);
    ctx.rotate(hAng);
    ctx.beginPath();
    ctx.moveTo(baseR * 1.45, 0);
    ctx.lineTo(-baseR * 0.75, -baseR * 0.95);
    ctx.lineTo(-baseR * 0.45, 0);
    ctx.lineTo(-baseR * 0.75, baseR * 0.95);
    ctx.closePath();
    const hg = ctx.createLinearGradient(-baseR, 0, baseR * 1.4, 0);
    hg.addColorStop(0, cMain.dark);
    hg.addColorStop(0.55, cMain.core);
    hg.addColorStop(1, '#FFFFFF');
    ctx.fillStyle = hg;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // Glowing Cyber Visor Slit
    ctx.fillStyle = '#FFE600';
    ctx.fillRect(baseR * 0.15, -baseR * 0.45, baseR * 0.65, baseR * 0.22);
    ctx.fillRect(baseR * 0.15, baseR * 0.23, baseR * 0.65, baseR * 0.22);
    ctx.restore();
    return;
  }

  if (modeId === 'gunblaster') {
    const gunModel = skin.gunModel || 'ak_lightning';
    const bodyMain = skin.accent || '#00CCFF';

    // Target Scary Horned Monster on the Right
    const bx = w * 0.76;
    const by = h * 0.5;
    const br = Math.min(h * 0.25, 18);
    if (GameRenderer.prototype && GameRenderer.prototype.drawGermCreature) {
      GameRenderer.prototype.drawGermCreature(
        ctx,
        bx,
        by,
        br,
        {
          ...GUN_MONSTER_TYPES.fang_demon,
          spikes: 10,
          aura: '#FF1E56',
        },
        timeSec,
        false,
        true
      );
    }

    // Fire-trailed bullet shooting rightward!
    const bt = (timeSec * 2.2) % 1;
    const bpx = w * (0.44 + bt * 0.22);
    const tGrad = ctx.createLinearGradient(bpx - 22, by, bpx + 5, by);
    tGrad.addColorStop(0, 'rgba(255,107,0,0)');
    tGrad.addColorStop(0.6, '#FF6B00');
    tGrad.addColorStop(1, '#FFFFFF');
    ctx.fillStyle = tGrad;
    roundedRectPath(ctx, bpx - 20, by - 2.5, 25, 5, 2.5);
    ctx.fill();

    // High-Detail Weapon Silhouette on the Left pointing Right
    ctx.save();
    ctx.translate(w * 0.26, h * 0.52);
    const sc = Math.min(w / 170, h / 82) * 0.84;
    ctx.scale(sc, sc);
    const dummyFlash = bt < 0.22 ? 1 - bt * 4.5 : 0;
    if (GameRenderer.prototype && GameRenderer.prototype.drawGunWeaponSilhouette) {
      GameRenderer.prototype.drawGunWeaponSilhouette(ctx, gunModel, bodyMain, '#FFFFFF', '#0B173D', dummyFlash);
    }
    ctx.restore();
    return;
  }

  if (modeId === 'arrows') {
    const pal =
      skin.id === 'arrow_gold'
        ? ['#FFE600', '#FFA200', '#FFF099', '#F59E0B']
        : skin.id === 'arrow_rainbow'
        ? ['#FF1E56', '#00FF9D', '#00CCFF', '#D438FF']
        : ['#00F5E9', '#38BDF8', '#A855F7', '#00FF9D'];
    const cell = Math.min(w * 0.26, h * 0.34, 30);
    const gap = 6;
    const ox = w / 2 - (cell * 2 + gap) / 2;
    const oy = h / 2 - (cell * 2 + gap) / 2;
    const dirs = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
    for (let i = 0; i < 4; i++) {
      const r = Math.floor(i / 2);
      const c = i % 2;
      const bounce = i === 1 ? Math.sin(timeSec * 3.6) * 3.5 : 0;
      const cx = ox + c * (cell + gap) + cell / 2;
      const cy = oy + r * (cell + gap) + cell / 2 + bounce;
      ctx.save();
      ctx.translate(cx, cy);
      roundedRectPath(ctx, -cell / 2, -cell / 2, cell, cell, 7);
      ctx.fillStyle = 'rgba(12, 18, 48, 0.94)';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = pal[i];
      ctx.stroke();
      ctx.rotate(dirs[i]);
      const arm = cell * 0.26;
      ctx.strokeStyle = pal[i];
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-arm, 0);
      ctx.lineTo(arm * 0.85, 0);
      ctx.moveTo(arm * 0.2, -arm * 0.6);
      ctx.lineTo(arm * 0.9, 0);
      ctx.lineTo(arm * 0.2, arm * 0.6);
      ctx.stroke();
      ctx.restore();
    }
    return;
  }

  if (modeId === 'timerush') {
    // Chrono Reactor Emblem + Neon Energy Tubes
    const cx = w * 0.28;
    const cy = h * 0.52;
    const cr = Math.min(w * 0.16, h * 0.34, 24);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(12, 8, 42, 0.9)';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#FFE600';
    ctx.stroke();
    // Chrono dial hands
    const ang = -Math.PI / 2 + timeSec * 2.2;
    ctx.strokeStyle = '#00F5E9';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * cr * 0.68, cy + Math.sin(ang) * cr * 0.68);
    ctx.stroke();
    ctx.restore();

    // Twin sleek energy tubes on right
    const tubeW = Math.min(26, w * 0.16);
    const tubeH = Math.min(h * 0.72, tubeW * 2.5);
    const startX = w * 0.48;
    const baseY = (h - tubeH) / 2 + 4;
    const bob = Math.sin(timeSec * 3.4) * 2.5;
    for (let t = 0; t < 2; t++) {
      const tx = startX + t * (tubeW + 10);
      const r = Math.min(tubeW * 0.36, (tubeH * 0.84) / (TUBE_CAPACITY * 2.15));
      const step = (tubeH * 0.84) / TUBE_CAPACITY;
      const items = t === 0 ? [0, 2, 6, 4] : [4, 6, 2];
      for (let s = 0; s < items.length; s++) {
        let cyItem = baseY + tubeH - 4 - step * s - r * 1.05;
        if (t === 1 && s === items.length - 1) cyItem = baseY - r * 0.7 + bob;
        drawItem(ctx, tx + tubeW / 2, cyItem, r, items[s], { skinId, revealed: true, colorBlind: false, dpr });
      }
      drawTubeShell(ctx, tx, baseY, tubeW, tubeH, {
        skinId,
        isSelected: t === 1,
        isComplete: false,
        accent: '#FFE600',
        isLightBg: skin.isLight,
        timeSec,
      });
    }
    return;
  }

  // Classic (Colour Slot), Water Sort & Mystery Sort AAA Studio Logos
  const tubeW = Math.min(34, w * 0.22);
  const tubeH = Math.min(h * 0.68, tubeW * 2.8);
  const gap = tubeW * 0.45;
  const startX = (w - (tubeW * 2 + gap)) / 2;
  const baseY = (h - tubeH) / 2 + 6;

  const leftItems = [0, 2, 6, 4];
  const rightItems = [4, 6, 2];
  const bob = Math.sin(timeSec * 3.2) * 3;

  for (let t = 0; t < 2; t++) {
    const tx = startX + t * (tubeW + gap);
    const ty = baseY;
    const items = t === 0 ? leftItems : rightItems;

    if (modeId === 'water') {
      drawWaterTubeContents(ctx, tx, ty, tubeW, tubeH, items, {
        skinId,
        colorBlind: false,
        timeSec,
        wobbleAmp: 0.4,
        isLightBg: skin.isLight,
      });
    } else {
      const r = Math.min(tubeW * 0.38, (tubeH * 0.84) / (TUBE_CAPACITY * 2.15));
      const step = (tubeH * 0.84) / TUBE_CAPACITY;
      for (let s = 0; s < items.length; s++) {
        const cx = tx + tubeW / 2;
        let cy = ty + tubeH - 4 - step * s - r * 1.05;
        if (t === 1 && s === items.length - 1) {
          cy = ty - r * 0.8 + bob;
        }
        const revealed = modeId !== 'mystery' || s === items.length - 1;
        drawItem(ctx, cx, cy, r, items[s], {
          skinId,
          revealed,
          colorBlind: false,
          dpr,
        });
      }
    }

    drawTubeShell(ctx, tx, ty, tubeW, tubeH, {
      skinId,
      isSelected: t === 1,
      isComplete: false,
      accent: mode.accent,
      isLightBg: skin.isLight,
      timeSec,
    });
  }
}
