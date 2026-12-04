// FARLIGHT SURVEY — the instrument panels: fuel and resource gauges,
// the sector-depth meter, the always-visible discovery log, the
// minimap, and the title and end screens that frame a run.

import { GOAL, WORLD } from './config.js';
import { discoveryCount, goalMet, score } from './state.js';
import { docked } from './ship.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(6,14,26,0.78)';
  ctx.strokeStyle = 'rgba(110,190,240,0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  if (title) {
    ctx.font = `700 11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7fd4ff';
    ctx.fillText(title, x + 12, y + 18);
  }
}

export function drawGauges(ctx, state, view) {
  const x = 14;
  const y = 14;
  const w = 262;
  panel(ctx, x, y, w, 128, 'FARLIGHT SURVEY — SHIP');
  // Fuel bar.
  const fuel = Math.max(0, state.fuel);
  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#dcefff';
  ctx.fillText('FUEL', x + 12, y + 40);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x + 56, y + 30, w - 68, 11);
  const frac = fuel / 100;
  ctx.fillStyle = fuel < 22 ? '#ff6a55' : fuel < 45 ? '#ffb347' : '#59d98c';
  ctx.fillRect(x + 56, y + 30, (w - 68) * frac, 11);
  ctx.fillStyle = '#dcefff';
  ctx.fillText(String(Math.round(fuel)), x + 56 + (w - 68) + 4 - 26, y + 40);
  // Resources.
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = '#8fe3ff';
  ctx.fillText(`◆ DATA  ${state.data}`, x + 12, y + 66);
  ctx.fillStyle = '#ffd154';
  ctx.fillText(`★ ARTIFACTS  ${state.artifacts}`, x + 12, y + 86);
  // Depth + catalogue progress.
  const depth = Math.round(Math.hypot(state.ship.x - WORLD.baseX, state.ship.y - WORLD.baseY));
  ctx.fillStyle = '#c9b8ff';
  ctx.fillText(`◎ DEPTH  ${depth} u`, x + 12, y + 106);
  ctx.fillStyle = goalMet(state) ? '#8dff9a' : '#dcefff';
  ctx.fillText(`CATALOGUE  ${discoveryCount(state)} / ${GOAL.discoveriesNeeded}`, x + 126, y + 106);
  void view;
}

export function drawLog(ctx, state, view) {
  const w = 300;
  const x = view.w - w - 14;
  const y = 14;
  const entries = state.log.entries;
  const rows = Math.min(7, Math.max(3, entries.length));
  const h = 34 + rows * 34;
  panel(ctx, x, y, w, h, 'DISCOVERY LOG');
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'left';
  if (entries.length === 0) {
    ctx.fillStyle = 'rgba(220,239,255,0.65)';
    ctx.fillText('Nothing catalogued yet.', x + 12, y + 44);
    ctx.fillText('Ping the scanner (SPACE) to chart', x + 12, y + 62);
    ctx.fillText('a world, then fly in and press E.', x + 12, y + 80);
    return;
  }
  const shown = entries.slice(-rows);
  shown.forEach((e, i) => {
    const ey = y + 42 + i * 34;
    const fresh = i === shown.length - 1 && state.time < 9999;
    ctx.fillStyle = fresh ? '#ffd98a' : '#eaf6ff';
    ctx.font = `700 12.5px ${FONT}`;
    ctx.fillText(`${e.name} — ${e.label}`, x + 12, ey);
    ctx.font = `11.5px ${FONT}`;
    ctx.fillStyle = 'rgba(200,228,250,0.85)';
    const gain = `+${e.data} data${e.artifact ? ' · ★ artifact' : ''}${e.fuel ? ` · +${e.fuel} fuel` : ''}`;
    ctx.fillText(gain, x + 12, ey + 15);
  });
}

export function drawMinimap(ctx, state, view) {
  const size = 148;
  const x = 14;
  const y = view.h - size - 14;
  panel(ctx, x, y, size, size, '');
  const scale = size / WORLD.size;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 3, size - 6, size - 6, 6);
  ctx.clip();
  ctx.fillStyle = 'rgba(8,16,32,0.9)';
  ctx.fillRect(x, y, size, size);
  // Starbase.
  ctx.fillStyle = '#8ff2ff';
  ctx.fillRect(x + state.sector.base.x * scale - 2, y + state.sector.base.y * scale - 2, 4, 4);
  // Charted bodies only: the map knows what the scanner found.
  for (const b of state.sector.bodies) {
    if (!b.charted) continue;
    ctx.fillStyle = b.catalogued ? '#ffd154' : b.kind === 'anomaly' ? '#d9a5ff' : '#8fd0ff';
    ctx.beginPath();
    ctx.arc(x + b.x * scale, y + b.y * scale, b.catalogued ? 2.6 : 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // The ship, with a pulse so it is easy to find.
  const pulse = 3.4 + Math.sin(state.time * 4) * 0.8;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + state.ship.x * scale, y + state.ship.y * scale, pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.font = `700 10px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(160,210,250,0.8)';
  ctx.fillText('SECTOR MAP', x + 8, y + 13);
}

export function drawCenterMessage(ctx, state, view) {
  if (!state.message || state.messageTime <= 0) return;
  ctx.font = `600 15px ${FONT}`;
  ctx.textAlign = 'center';
  const w = ctx.measureText(state.message).width + 36;
  const x = view.w / 2 - w / 2;
  const y = view.h - 118;
  ctx.fillStyle = 'rgba(6,14,26,0.82)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(state.message, view.w / 2, y + 22);
}

export function drawSurveyPrompt(ctx, state, view, target) {
  if (!target) return;
  ctx.font = `700 14px ${FONT}`;
  ctx.textAlign = 'center';
  const text = docked(state)
    ? 'Docked — tanks refilling'
    : `Press E — survey ${target.name} (${target.label})`;
  ctx.fillStyle = 'rgba(4,8,16,0.8)';
  ctx.fillText(text, view.w / 2 + 1, view.h - 60 + 1);
  ctx.fillStyle = '#aef3ff';
  ctx.fillText(text, view.w / 2, view.h - 60);
}

export function drawControlsHint(ctx, view) {
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(190,220,250,0.75)';
  ctx.fillText('W/↑ thrust · A D steer · S brake · SPACE scanner ping · E survey · dock at base to refuel', view.w / 2, view.h - 16);
}

function bigPanel(ctx, view, title, titleColour) {
  const w = Math.min(620, view.w - 60);
  const h = 400;
  const x = view.w / 2 - w / 2;
  const y = view.h / 2 - h / 2;
  ctx.fillStyle = 'rgba(4,9,20,0.86)';
  ctx.strokeStyle = 'rgba(110,190,240,0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = titleColour;
  ctx.font = `800 44px ${FONT}`;
  ctx.fillText(title, view.w / 2, y + 72);
  return { x, y, w, h };
}

export function drawTitle(ctx, state, view) {
  const { y } = bigPanel(ctx, view, 'FARLIGHT SURVEY', '#aef3ff');
  ctx.fillStyle = '#dcefff';
  ctx.font = `15px ${FONT}`;
  const lines = [
    'Pilot a survey ship into a wide, uncharted sector.',
    `Catalogue ${GOAL.discoveriesNeeded} discoveries, then bring the ship home.`,
    '',
    'Thrust burns fuel. The scanner burns fuel. Far worlds pay more —',
    'and strand the careless. The starbase refuels what returns.',
    '',
    'W / ↑ thrust · A D steer · S brake',
    'SPACE — scanner ping (charts worlds) · E — survey a charted world',
  ];
  lines.forEach((line, i) => ctx.fillText(line, view.w / 2, y + 116 + i * 24));
  ctx.fillStyle = '#ffd154';
  ctx.font = `700 17px ${FONT}`;
  ctx.fillText('Click or press ENTER to launch', view.w / 2, y + 348);
}

export function drawEnd(ctx, state, view) {
  const won = state.phase === 'won';
  const { y } = bigPanel(ctx, view, won ? 'SURVEY COMPLETE' : 'ADRIFT — RESCUED', won ? '#8dff9a' : '#ff9a7a');
  ctx.fillStyle = '#dcefff';
  ctx.font = `15.5px ${FONT}`;
  const lines = won
    ? [
        'The catalogue is full and the ship is home.',
        'FARLIGHT BASE logs your survey into the permanent charts.',
      ]
    : [
        'Out of fuel and out of drift, the ship was towed home.',
        'What it found is already in the charts. What it missed is still out there.',
      ];
  lines.forEach((line, i) => ctx.fillText(line, view.w / 2, y + 118 + i * 24));
  ctx.font = `700 19px ${FONT}`;
  ctx.fillStyle = '#8fe3ff';
  ctx.fillText(`◆ DATA  ${state.data}`, view.w / 2, y + 196);
  ctx.fillStyle = '#ffd154';
  ctx.fillText(`★ ARTIFACTS  ${state.artifacts}`, view.w / 2, y + 228);
  ctx.fillStyle = '#c9b8ff';
  ctx.fillText(`DISCOVERIES  ${discoveryCount(state)} / ${GOAL.discoveriesNeeded}`, view.w / 2, y + 260);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText(`SCORE  ${score(state)}`, view.w / 2, y + 302);
  ctx.fillStyle = '#ffd154';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText('Press R to fly again', view.w / 2, y + 348);
}
