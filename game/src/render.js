// FARLIGHT SURVEY — all the drawing: nebula and starfield backdrop,
// procedurally surfaced worlds, the starbase, the ship and the scanner
// ring. Nothing here keeps state; it paints the world it is handed.

import { SCAN } from './config.js';
import { mulberry32, cellHash } from './random.js';
import { pingRadius } from './scan.js';

// ---- backdrop -------------------------------------------------------

let nebulaTiles = null;

function makeNebulaTile(fields, peak) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#04050d';
  g.fillRect(0, 0, 1024, 1024);
  for (const f of fields) {
    const x = (f.x / 12000) * 1024;
    const y = (f.y / 12000) * 1024;
    const r = (f.r / 12000) * 1024 * 2.4;
    const [cr, cg, cb] = f.colour;
    // Draw each cloud at all nine wrap offsets so the tile is seamless:
    // a cloud cut by one edge continues on the opposite edge.
    for (const ox of [-1024, 0, 1024]) {
      for (const oy of [-1024, 0, 1024]) {
        const grad = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        grad.addColorStop(0, `rgba(${cr},${cg},${cb},${peak})`);
        grad.addColorStop(0.55, `rgba(${cr},${cg},${cb},${(peak * 0.38).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grad;
        g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
  }
  return c;
}

function drawTileLayer(ctx, view, tile, tileSize, parallax, alpha) {
  const { w, h, camX, camY } = view;
  const ox = -((camX * parallax) % tileSize);
  const oy = -((camY * parallax) % tileSize);
  ctx.globalAlpha = alpha;
  for (let x = ox - tileSize; x < w + tileSize; x += tileSize) {
    for (let y = oy - tileSize; y < h + tileSize; y += tileSize) {
      ctx.drawImage(tile, x, y, tileSize, tileSize);
    }
  }
  ctx.globalAlpha = 1;
}

export function drawBackdrop(ctx, view, nebula, time) {
  if (!nebulaTiles) {
    nebulaTiles = {
      far: makeNebulaTile(nebula.far, 0.5),
      main: makeNebulaTile(nebula.main, 0.56),
      near: makeNebulaTile(nebula.near, 0.5),
    };
  }
  const { w, h } = view;
  ctx.fillStyle = '#04050d';
  ctx.fillRect(0, 0, w, h);
  // Three nebula layers at three parallaxes, far to near, so the sky has
  // depth instead of one flat wash.
  drawTileLayer(ctx, view, nebulaTiles.far, 2600, 0.15, 0.85);
  drawTileLayer(ctx, view, nebulaTiles.main, 2100, 0.35, 0.9);
  drawTileLayer(ctx, view, nebulaTiles.near, 1500, 0.62, 0.5);
  drawStarLayer(ctx, view, 0, 0.22, 13, 1.2, time);
  drawStarLayer(ctx, view, 1, 0.48, 10, 1.8, time);
  drawStarLayer(ctx, view, 2, 0.78, 7, 2.5, time);
  drawHeroStars(ctx, view, time);
}

function drawStarLayer(ctx, view, layer, parallax, perCell, maxSize, time) {
  const { w, h, camX, camY } = view;
  const cell = 420;
  const px = camX * parallax;
  const py = camY * parallax;
  const x0 = Math.floor(px / cell) - 1;
  const y0 = Math.floor(py / cell) - 1;
  const x1 = Math.floor((px + w) / cell) + 1;
  const y1 = Math.floor((py + h) / cell) + 1;
  for (let cx = x0; cx <= x1; cx++) {
    for (let cy = y0; cy <= y1; cy++) {
      for (let i = 0; i < perCell; i++) {
        const hx = cellHash(cx, cy, layer * 97 + i * 2);
        const hy = cellHash(cx, cy, layer * 97 + i * 2 + 1);
        const sx = cx * cell + hx * cell - px;
        const sy = cy * cell + hy * cell - py;
        const tw = 0.72 + 0.28 * Math.sin(time * (0.6 + hx) + hx * 40);
        const size = 0.5 + hy * maxSize;
        const warm = hx > 0.82;
        ctx.fillStyle = warm
          ? `rgba(255,214,160,${0.75 * tw})`
          : `rgba(205,225,255,${0.8 * tw})`;
        ctx.fillRect(sx, sy, size, size);
        if (size > 2) {
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          ctx.fillRect(sx - size, sy + size / 2, size * 3, 0.7);
        }
      }
    }
  }
}

function drawHeroStars(ctx, view, time) {
  // A few bright stars with a cross flare and a soft halo, one per large
  // cell, so the sky has landmarks instead of uniform dust.
  const { w, h, camX, camY } = view;
  const cell = 860;
  const px = camX * 0.55;
  const py = camY * 0.55;
  const x0 = Math.floor(px / cell) - 1;
  const y0 = Math.floor(py / cell) - 1;
  const x1 = Math.floor((px + w) / cell) + 1;
  const y1 = Math.floor((py + h) / cell) + 1;
  for (let cx = x0; cx <= x1; cx++) {
    for (let cy = y0; cy <= y1; cy++) {
      const hx = cellHash(cx, cy, 977);
      if (hx < 0.45) continue;   // a little over half the cells hold one
      const hy = cellHash(cx, cy, 978);
      const sx = cx * cell + hx * cell - px;
      const sy = cy * cell + hy * cell - py;
      const tw = 0.7 + 0.3 * Math.sin(time * 0.9 + hx * 30);
      const s = 2.2 + hy * 2.4;
      const warm = hx > 0.72;
      const col = warm ? '255,214,160' : '210,228,255';
      const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, s * 4);
      glow.addColorStop(0, `rgba(${col},${0.5 * tw})`);
      glow.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(sx - s * 4, sy - s * 4, s * 8, s * 8);
      ctx.fillStyle = `rgba(255,255,255,${0.95 * tw})`;
      ctx.fillRect(sx - s * 2.6, sy - 0.6, s * 5.2, 1.2);
      ctx.fillRect(sx - 0.6, sy - s * 2.6, 1.2, s * 5.2);
      ctx.fillRect(sx - s * 0.6, sy - s * 0.6, s * 1.2, s * 1.2);
    }
  }
}

// ---- bodies ---------------------------------------------------------

function shade(ctx, x, y, r) {
  // A soft terminator: light from the upper left, night to the lower right.
  const grad = ctx.createRadialGradient(x - r * 0.45, y - r * 0.45, r * 0.2, x, y, r * 1.45);
  grad.addColorStop(0, 'rgba(255,255,255,0.20)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0)');
  grad.addColorStop(0.78, 'rgba(2,4,12,0.28)');
  grad.addColorStop(1, 'rgba(2,4,12,0.62)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function atmosphere(ctx, x, y, r, rgb, strength) {
  // A coloured halo bleeding past the rim, so a world reads as a place
  // with air instead of a flat disc.
  const glow = ctx.createRadialGradient(x, y, r * 0.7, x, y, r * 1.85);
  glow.addColorStop(0, `rgba(${rgb},0)`);
  glow.addColorStop(0.62, `rgba(${rgb},${0.28 * strength})`);
  glow.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 1.85, y - r * 1.85, r * 3.7, r * 3.7);
}

function thinRing(ctx, x, y, r, colour, tilt) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(1.5, r * 0.05);
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.7, r * 0.44, tilt, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.7, r * 0.44, tilt, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
}

function clipped(ctx, x, y, r, draw) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  draw();
  ctx.restore();
}

function drawGasGiant(ctx, b, x, y) {
  const rng = mulberry32(b.seed);
  const hues = [[196, 132, 74], [206, 164, 108], [176, 108, 84], [222, 196, 150], [188, 122, 96]];
  const r = b.radius;
  atmosphere(ctx, x, y, r, '222,180,120', 0.8);
  // The ring, back half.
  ctx.save();
  ctx.strokeStyle = 'rgba(220,190,140,0.5)';
  ctx.lineWidth = r * 0.16;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.65, r * 0.42, -0.32, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  clipped(ctx, x, y, r, () => {
    ctx.fillStyle = `rgb(${hues[0]})`;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    const bands = 12;
    for (let i = 0; i < bands; i++) {
      const c = hues[Math.floor(rng() * hues.length)];
      ctx.fillStyle = `rgba(${c},${0.55 + rng() * 0.4})`;
      const by = y - r + (i / bands) * r * 2;
      ctx.fillRect(x - r, by, r * 2, (r * 2) / bands + 1);
    }
    // Turbulent eddies riding the bands.
    ctx.fillStyle = 'rgba(240,220,190,0.5)';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.25, y + r * 0.18, r * 0.3, r * 0.11, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(200,120,80,0.45)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.4, y - r * 0.3, r * 0.16, r * 0.07, 0.2, 0, Math.PI * 2);
    ctx.fill();
  });
  shade(ctx, x, y, r);
  // The ring, front half.
  ctx.save();
  ctx.strokeStyle = 'rgba(232,204,152,0.75)';
  ctx.lineWidth = r * 0.13;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.65, r * 0.42, -0.32, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
}

function drawRockWorld(ctx, b, x, y) {
  const rng = mulberry32(b.seed);
  const r = b.radius;
  atmosphere(ctx, x, y, r, '201,161,132', 0.5);
  if (b.seed % 3 === 0) thinRing(ctx, x, y, r, 'rgba(200,180,150,0.4)', -0.28);
  clipped(ctx, x, y, r, () => {
    ctx.fillStyle = '#8a6f5c';
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.fillStyle = 'rgba(160,128,98,0.8)';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.ellipse(x + (rng() - 0.5) * r * 1.5, y + (rng() - 0.5) * r * 1.5, r * (0.2 + rng() * 0.3), r * 0.16, rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Long ridge shadows across the high ground.
    ctx.strokeStyle = 'rgba(60,44,34,0.5)';
    ctx.lineWidth = r * 0.05;
    for (let i = 0; i < 3; i++) {
      const ry = y + (rng() - 0.5) * r * 1.2;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.8, ry);
      ctx.quadraticCurveTo(x, ry + (rng() - 0.5) * r * 0.4, x + r * 0.8, ry + (rng() - 0.5) * r * 0.3);
      ctx.stroke();
    }
    for (let i = 0; i < 14; i++) {
      const cx = x + (rng() - 0.5) * r * 1.6;
      const cy = y + (rng() - 0.5) * r * 1.6;
      const cr = r * (0.07 + rng() * 0.13);
      ctx.fillStyle = 'rgba(52,38,30,0.55)';
      ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(230,205,175,0.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(cx, cy, cr, Math.PI * 0.9, Math.PI * 1.7); ctx.stroke();
    }
  });
  shade(ctx, x, y, r);
}

function drawOceanWorld(ctx, b, x, y) {
  const rng = mulberry32(b.seed);
  const r = b.radius;
  atmosphere(ctx, x, y, r, '79,168,232', 1.4);
  clipped(ctx, x, y, r, () => {
    const grad = ctx.createLinearGradient(x, y - r, x, y + r);
    grad.addColorStop(0, '#2e7fc2');
    grad.addColorStop(1, '#123f74');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.strokeStyle = 'rgba(190,230,255,0.35)';
    ctx.lineWidth = r * 0.05;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(x + (rng() - 0.5) * r * 1.4, y + (rng() - 0.5) * r * 1.4, r * (0.16 + rng() * 0.3), rng() * 3, rng() * 2 + 1.5);
      ctx.stroke();
    }
    // Cloud swirls: bright curls over the blue.
    ctx.strokeStyle = 'rgba(240,250,255,0.55)';
    ctx.lineWidth = r * 0.07;
    for (let i = 0; i < 4; i++) {
      const cx = x + (rng() - 0.5) * r * 1.2;
      const cy = y + (rng() - 0.5) * r * 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, r * (0.25 + rng() * 0.25), rng() * 3, rng() * 2 + 2.2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(240,250,255,0.9)';
    ctx.beginPath();
    ctx.ellipse(x, y - r * 0.86, r * 0.5, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(96,168,110,0.75)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.3, y + r * 0.15, r * 0.22, r * 0.12, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(120,190,120,0.7)';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.42, y - r * 0.28, r * 0.16, r * 0.09, -0.4, 0, Math.PI * 2);
    ctx.fill();
  });
  shade(ctx, x, y, r);
}

function drawDesertWorld(ctx, b, x, y) {
  const rng = mulberry32(b.seed);
  const r = b.radius;
  atmosphere(ctx, x, y, r, '232,176,106', 1.0);
  clipped(ctx, x, y, r, () => {
    ctx.fillStyle = '#c99a54';
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.strokeStyle = 'rgba(146,102,52,0.65)';
    ctx.lineWidth = r * 0.055;
    for (let i = 0; i < 10; i++) {
      const dy = y - r + rng() * r * 2;
      ctx.beginPath();
      ctx.arc(x + (rng() - 0.5) * r, dy, r * (0.3 + rng() * 0.45), Math.PI * 1.05, Math.PI * 1.75);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(240,220,180,0.5)';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.3, y - r * 0.35, r * 0.4, r * 0.15, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // A dark canyon scar across the dunes.
    ctx.strokeStyle = 'rgba(120,80,40,0.55)';
    ctx.lineWidth = r * 0.06;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.7, y + r * 0.45);
    ctx.quadraticCurveTo(x, y + r * 0.2, x + r * 0.75, y + r * 0.55);
    ctx.stroke();
  });
  shade(ctx, x, y, r);
}

function drawIceWorld(ctx, b, x, y) {
  const rng = mulberry32(b.seed);
  const r = b.radius;
  atmosphere(ctx, x, y, r, '191,230,255', 1.2);
  if (b.seed % 4 === 0) thinRing(ctx, x, y, r, 'rgba(190,220,255,0.35)', 0.3);
  clipped(ctx, x, y, r, () => {
    const grad = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    grad.addColorStop(0, '#dceef8');
    grad.addColorStop(1, '#7fb2d9');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.strokeStyle = 'rgba(90,140,190,0.6)';
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 7; i++) {
      let px = x + (rng() - 0.5) * r * 1.5;
      let py = y + (rng() - 0.5) * r * 1.5;
      ctx.beginPath();
      ctx.moveTo(px, py);
      for (let s = 0; s < 3; s++) {
        px += (rng() - 0.5) * r * 0.5;
        py += (rng() - 0.5) * r * 0.5;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 16; i++) {
      ctx.fillRect(x + (rng() - 0.5) * r * 1.7, y + (rng() - 0.5) * r * 1.7, 2, 2);
    }
    // A deep blue crevasse lake.
    ctx.fillStyle = 'rgba(40,110,180,0.55)';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.25, y + r * 0.4, r * 0.3, r * 0.13, -0.3, 0, Math.PI * 2);
    ctx.fill();
  });
  shade(ctx, x, y, r);
}

function drawLavaWorld(ctx, b, x, y, time) {
  const rng = mulberry32(b.seed);
  const r = b.radius;
  const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.0);
  glow.addColorStop(0, 'rgba(255,110,30,0.42)');
  glow.addColorStop(1, 'rgba(255,110,30,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 2.0, y - r * 2.0, r * 4.0, r * 4.0);
  clipped(ctx, x, y, r, () => {
    ctx.fillStyle = '#38291f';
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  });
  shade(ctx, x, y, r);
  // The fire is drawn after the shading so the cracks stay molten-bright
  // instead of drowning under the terminator.
  clipped(ctx, x, y, r, () => {
    const pulse = 0.78 + 0.22 * Math.sin(time * 1.7 + b.seed % 7);
    ctx.strokeStyle = `rgba(255,${Math.floor(130 + 70 * pulse)},44,${0.95 * pulse})`;
    ctx.lineWidth = r * 0.06;
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      let px = x + (rng() - 0.5) * r * 1.4;
      let py = y + (rng() - 0.5) * r * 1.4;
      ctx.beginPath();
      ctx.moveTo(px, py);
      for (let s = 0; s < 3; s++) {
        px += (rng() - 0.5) * r * 0.55;
        py += (rng() - 0.5) * r * 0.55;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(255,176,64,${0.65 * pulse})`;
    ctx.beginPath();
    ctx.ellipse(x + r * 0.2, y + r * 0.3, r * 0.32, r * 0.15, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255,214,120,${0.5 * pulse})`;
    ctx.beginPath();
    ctx.ellipse(x - r * 0.34, y - r * 0.2, r * 0.18, r * 0.09, -0.3, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawCrystalWorld(ctx, b, x, y) {
  const rng = mulberry32(b.seed);
  const r = b.radius;
  atmosphere(ctx, x, y, r, '183,140,255', 1.1);
  clipped(ctx, x, y, r, () => {
    ctx.fillStyle = '#4a3566';
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    for (let i = 0; i < 18; i++) {
      const cx = x + (rng() - 0.5) * r * 1.5;
      const cy = y + (rng() - 0.5) * r * 1.5;
      const s = r * (0.1 + rng() * 0.22);
      ctx.fillStyle = rng() > 0.5 ? 'rgba(196,160,255,0.85)' : 'rgba(140,220,255,0.8)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - s);
      ctx.lineTo(cx + s * 0.4, cy + s * 0.5);
      ctx.lineTo(cx - s * 0.4, cy + s * 0.5);
      ctx.closePath();
      ctx.fill();
      // A bright facet line down each shard.
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy - s);
      ctx.lineTo(cx, cy + s * 0.5);
      ctx.stroke();
    }
  });
  shade(ctx, x, y, r);
}

const PLANET_DRAW = {
  gas: drawGasGiant,
  rock: drawRockWorld,
  ocean: drawOceanWorld,
  desert: drawDesertWorld,
  ice: drawIceWorld,
  lava: drawLavaWorld,
  crystal: drawCrystalWorld,
};

function drawAnomaly(ctx, b, x, y, time) {
  const r = b.radius;
  if (b.type === 'derelict') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.6 + Math.sin(time * 0.2 + b.seed) * 0.05);
    ctx.fillStyle = '#6d7683';
    ctx.fillRect(-r, -r * 0.32, r * 2, r * 0.64);
    ctx.fillStyle = '#4a515c';
    ctx.fillRect(-r * 0.4, -r * 0.62, r * 0.8, r * 0.3);
    ctx.fillStyle = '#596270';
    ctx.fillRect(r * 0.5, -r * 0.5, r * 0.5, r);
    ctx.fillStyle = Math.sin(time * 2.4 + b.seed) > 0 ? '#ff5545' : '#571d18';
    ctx.beginPath(); ctx.arc(-r * 0.7, 0, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (b.type === 'comet') {
    const grad = ctx.createLinearGradient(x, y, x - r * 4.4, y - r * 2.2);
    grad.addColorStop(0, 'rgba(190,235,255,0.65)');
    grad.addColorStop(1, 'rgba(190,235,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.5);
    ctx.lineTo(x - r * 4.4, y - r * 2.2);
    ctx.lineTo(x, y + r * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#eaf7ff';
    ctx.beginPath(); ctx.arc(x, y, r * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(140,200,240,0.6)';
    ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0, Math.PI * 2); ctx.fill();
  } else {
    // Pale rift: slow swirling arcs around a bright seam.
    ctx.save();
    ctx.translate(x, y);
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = `rgba(206,170,255,${0.55 - i * 0.15})`;
      ctx.lineWidth = 2.4 - i * 0.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * (0.5 + i * 0.34), time * (0.5 + i * 0.2) + i * 2, time * (0.5 + i * 0.2) + i * 2 + 4.2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(240,230,255,0.9)';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.34, r * 0.1, 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawMoon(ctx, b, x, y) {
  // Small cratered world, no label, no ring: dressing that makes a
  // planet's neighbourhood read as a system.
  const rng = mulberry32(b.seed);
  const r = b.radius;
  clipped(ctx, x, y, r, () => {
    ctx.fillStyle = '#7d7468';
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    for (let i = 0; i < 6; i++) {
      const cx = x + (rng() - 0.5) * r * 1.4;
      const cy = y + (rng() - 0.5) * r * 1.4;
      const cr = r * (0.12 + rng() * 0.2);
      ctx.fillStyle = 'rgba(52,46,40,0.6)';
      ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(220,205,185,0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, cr, Math.PI * 0.9, Math.PI * 1.7); ctx.stroke();
    }
  });
  shade(ctx, x, y, r);
}

export function drawAsteroids(ctx, view, asteroids, time) {
  for (const a of asteroids) {
    const x = a.x - view.camX;
    const y = a.y - view.camY;
    if (x < -40 || y < -40 || x > view.w + 40 || y > view.h + 40) continue;
    const rng = mulberry32(a.seed);
    const verts = 7;
    const pts = [];
    for (let i = 0; i < verts; i++) {
      const rr = a.r * (0.72 + rng() * 0.5);
      const aa = (i / verts) * Math.PI * 2;
      pts.push([Math.cos(aa) * rr, Math.sin(aa) * rr]);
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a.rot + time * 0.05 * (a.seed % 2 === 0 ? 1 : -1));
    ctx.fillStyle = '#6d7078';
    ctx.strokeStyle = 'rgba(20,24,34,0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < verts; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(160,165,175,0.5)';
    ctx.beginPath();
    ctx.arc(-a.r * 0.2, -a.r * 0.25, a.r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawBody(ctx, view, body, shipPos, time) {
  const x = body.x - view.camX;
  const y = body.y - view.camY;
  const margin = 340;
  if (x < -margin || y < -margin || x > view.w + margin || y > view.h + margin) return;

  if (body.kind === 'moon') {
    drawMoon(ctx, body, x, y);
    return;
  }

  const distToShip = Math.hypot(body.x - shipPos.x, body.y - shipPos.y);

  if (!body.charted) {
    if (distToShip < SCAN.ghostRange + body.radius) {
      // A ghost: something is there, but the charts do not know it yet.
      ctx.fillStyle = 'rgba(10,14,24,0.88)';
      ctx.beginPath(); ctx.arc(x, y, body.radius, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(150,180,220,0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(170,200,240,0.6)';
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', x, y + 5);
    }
    return;
  }

  if (body.kind === 'planet') PLANET_DRAW[body.type](ctx, body, x, y, time);
  else drawAnomaly(ctx, body, x, y, time);

  if (body.catalogued) {
    ctx.strokeStyle = 'rgba(255,205,84,0.95)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y, body.radius + 9, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd154';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', x, y - body.radius - 16);
  } else {
    ctx.strokeStyle = 'rgba(140,220,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(x, y, body.radius + 7, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(4,8,16,0.85)';
  const label = body.catalogued ? body.name : `${body.name} — ${body.label}`;
  ctx.fillText(label, x + 1, y + body.radius + 22);
  ctx.fillStyle = body.catalogued ? '#ffd98a' : '#bfe3ff';
  ctx.fillText(label, x, y + body.radius + 21);
}

// ---- starbase and ship ----------------------------------------------

export function drawStarbase(ctx, view, base, time) {
  const x = base.x - view.camX;
  const y = base.y - view.camY;
  if (x < -300 || y < -300 || x > view.w + 300 || y > view.h + 300) return;
  ctx.strokeStyle = 'rgba(120,220,255,0.20)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 10]);
  ctx.beginPath(); ctx.arc(x, y, base.radius, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.08);
  ctx.strokeStyle = '#9fd8ef';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#7fb6cf';
    ctx.fillRect(38, -6, 34, 12);
    ctx.fillStyle = Math.sin(time * 3 + i * 1.7) > 0 ? '#8ff2ff' : '#2b6a80';
    ctx.fillRect(66, -2.5, 5, 5);
  }
  ctx.restore();
  ctx.fillStyle = '#dff6ff';
  ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1b3a4d';
  ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(4,8,16,0.85)';
  ctx.fillText('FARLIGHT BASE — dock to refuel', x + 1, y + 86);
  ctx.fillStyle = '#bfe9ff';
  ctx.fillText('FARLIGHT BASE — dock to refuel', x, y + 85);
}

export function drawShip(ctx, view, ship, time) {
  const x = ship.x - view.camX;
  const y = ship.y - view.camY;
  // A soft engine glow first, so the hull sits on light, not on a disc.
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 66);
  glow.addColorStop(0, 'rgba(130,205,255,0.22)');
  glow.addColorStop(1, 'rgba(130,205,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 66, y - 66, 132, 132);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  ctx.scale(1.85, 1.85);
  if (ship.flame > 0.03) {
    const flick = 0.8 + Math.random() * 0.45;
    const len = 34 * ship.flame * flick;
    const grad = ctx.createLinearGradient(-12, 0, -12 - len, 0);
    grad.addColorStop(0, 'rgba(255,240,180,0.95)');
    grad.addColorStop(0.4, 'rgba(255,150,50,0.8)');
    grad.addColorStop(1, 'rgba(255,80,30,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-11, -5);
    ctx.lineTo(-12 - len, 0);
    ctx.lineTo(-11, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a crisp survey-ship silhouette, nose to the right — longer
  // wings, side pods and a canopy so it reads at a glance.
  const hull = ctx.createLinearGradient(0, -10, 0, 10);
  hull.addColorStop(0, '#e8f4ff');
  hull.addColorStop(0.5, '#9db8d6');
  hull.addColorStop(1, '#5d7ea6');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(6, -6);
  ctx.lineTo(-6, -12);
  ctx.lineTo(-14, -16);   // port wingtip
  ctx.lineTo(-11, -6);
  ctx.lineTo(-13, -5);
  ctx.lineTo(-13, 5);
  ctx.lineTo(-11, 6);
  ctx.lineTo(-14, 16);    // starboard wingtip
  ctx.lineTo(-6, 12);
  ctx.lineTo(6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,32,54,0.8)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Side pods.
  ctx.fillStyle = '#7d9cbd';
  ctx.fillRect(-12, -17, 7, 4);
  ctx.fillRect(-12, 13, 7, 4);
  // Canopy: a bright gradient dome over the nose.
  const canopy = ctx.createLinearGradient(4, -4, 12, 2);
  canopy.addColorStop(0, '#bff4ff');
  canopy.addColorStop(1, '#2e9fc4');
  ctx.fillStyle = canopy;
  ctx.beginPath();
  ctx.ellipse(8, 0, 5.5, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,32,54,0.6)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Spine antenna and survey dish.
  ctx.strokeStyle = '#c8dcef';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-2, -6);
  ctx.lineTo(-2, -13);
  ctx.stroke();
  ctx.fillStyle = '#ff5a4a';
  ctx.beginPath(); ctx.arc(-2, -14, 1.6, 0, Math.PI * 2); ctx.fill();
  // Engine pods and blinking nav lights (red port, green starboard).
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(-12, -8, 3, 4);
  ctx.fillRect(-12, 4, 3, 4);
  const blink = Math.sin(time * 5) > 0;
  ctx.fillStyle = blink ? '#ff5a4a' : '#7a2a22';
  ctx.beginPath(); ctx.arc(-8, -15, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = blink ? '#7aff8a' : '#2a6a35';
  ctx.beginPath(); ctx.arc(-8, 15, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawScannerRing(ctx, view, ship, scanner) {
  const r = pingRadius(scanner);
  if (r <= 0) return;
  const x = ship.x - view.camX;
  const y = ship.y - view.camY;
  const t = r / SCAN.pingRadius;
  ctx.strokeStyle = `rgba(110,240,255,${0.95 * (1 - t * 0.45)})`;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = `rgba(110,240,255,${0.42 * (1 - t * 0.35)})`;
  ctx.lineWidth = 12;
  ctx.beginPath(); ctx.arc(x, y, r * 0.97, 0, Math.PI * 2); ctx.stroke();
}

export function drawParticles(ctx, view, particles) {
  for (const p of particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color.replace('A', String(0.85 * a));
    ctx.beginPath();
    ctx.arc(p.x - view.camX, p.y - view.camY, p.size * (0.5 + a * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawVignette(ctx, view) {
  const grad = ctx.createRadialGradient(
    view.w / 2, view.h / 2, Math.min(view.w, view.h) * 0.42,
    view.w / 2, view.h / 2, Math.max(view.w, view.h) * 0.78,
  );
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(1,2,8,0.5)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, view.h);
}
