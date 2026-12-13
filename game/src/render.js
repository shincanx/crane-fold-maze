// All drawing: cream paper, navy ink walls with fold shadows, a vector
// origami crane, the red EXIT gate, ink stamps and the filling minimap.
export const PAPER = '#fdf6e3';
export const INK = '#1d2a52';
export const RED = '#d63a2f';
export const PINK = '#f6c9d4';
export const BLUE = '#bcd8f5';

export function mazeGeometry(level, area) {
  const cell = Math.floor(Math.min(area.w / level.width, area.h / level.height));
  const w = cell * level.width;
  const h = cell * level.height;
  return { cell, x: area.x + (area.w - w) / 2, y: area.y + (area.h - h) / 2, w, h };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// The origami crane: white folded polygons, navy outline, red eye spot.
export function drawCrane(ctx, cx, cy, size, facing, flap) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(facing * size, size);
  const wing = Math.sin(flap) * 0.22;
  const poly = (pts, fill) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.045;
    ctx.stroke();
  };
  poly([[-0.42, 0.28], [0.05, -0.05], [0.38, 0.3], [0.02, 0.38]], '#ffffff'); // body
  poly([[0.02, 0.05], [-0.55, -0.42 - wing], [-0.1, -0.28]], '#eef2fb'); // far wing
  poly([[0.08, 0.02], [0.62, -0.5 - wing], [0.3, 0.08]], '#ffffff'); // near wing
  poly([[0.3, 0.05], [0.62, -0.34], [0.78, -0.3], [0.48, 0.12]], '#ffffff'); // neck+head
  poly([[-0.42, 0.28], [-0.72, -0.12], [-0.28, 0.02]], '#eef2fb'); // tail
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.arc(0.6, -0.3, 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStamp(ctx, cx, cy, cell, pulse) {
  const s = cell * (0.62 + pulse * 0.05);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.06);
  ctx.fillStyle = RED;
  roundRect(ctx, -s / 2, -s / 2, s, s, s * 0.18);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2, cell * 0.06);
  ctx.beginPath();
  ctx.arc(0, -s * 0.16, s * 0.17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s * 0.3, s * 0.3);
  ctx.lineTo(0, s * 0.02);
  ctx.lineTo(s * 0.3, s * 0.3);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawExit(ctx, x, y, cell, open, stampsHeld, stampsNeeded) {
  ctx.fillStyle = open ? RED : '#8a8fa3';
  roundRect(ctx, x + 2, y + 2, cell - 4, cell - 4, 6);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + cell * 0.18, y + cell * 0.3, cell * 0.64, cell * 0.58);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.max(11, cell * 0.34)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', x + cell / 2, y + cell * (open ? 0.52 : 0.4));
  if (!open) {
    ctx.font = `800 ${Math.max(9, cell * 0.26)}px system-ui, sans-serif`;
    ctx.fillText(`${stampsHeld}/${stampsNeeded}`, x + cell / 2, y + cell * 0.82);
  }
}

// One frame of the maze itself, including crease, flap cells and hint path.
export function drawMaze(ctx, state, geo, now) {
  const { level, folded, visited, hintPath, foldAnim } = state;
  const { cell } = geo;
  ctx.fillStyle = '#fffdf4';
  ctx.fillRect(geo.x - 10, geo.y - 10, geo.w + 20, geo.h + 20);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(geo.x - 10, geo.y - 10, geo.w + 20, geo.h + 20);

  for (let y = 0; y < level.height; y++) {
    for (let x = 0; x < level.width; x++) {
      const ch = level.cells[y][x];
      const px = geo.x + x * cell;
      const py = geo.y + y * cell;
      const seen = visited.has(`${x},${y}`);
      if (ch === '#') {
        ctx.fillStyle = INK;
        ctx.fillRect(px, py, cell, cell);
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.beginPath();
        ctx.moveTo(px, py + cell);
        ctx.lineTo(px + cell, py);
        ctx.lineTo(px + cell, py + cell);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = seen ? '#fff3cf' : '#fdf6e3';
        ctx.fillRect(px, py, cell, cell);
        ctx.strokeStyle = 'rgba(29,42,82,0.10)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
        if (ch === 'A' || ch === 'B') {
          const open = ch === 'A' ? !folded : folded;
          ctx.fillStyle = ch === 'A' ? PINK : BLUE;
          ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
          ctx.strokeStyle = ch === 'A' ? '#c2547a' : '#3a6fb5';
          ctx.lineWidth = 2;
          ctx.setLineDash(open ? [] : [4, 3]);
          ctx.strokeRect(px + 3, py + 3, cell - 6, cell - 6);
          ctx.setLineDash([]);
          if (!open) {
            ctx.beginPath();
            ctx.moveTo(px + 4, py + 4);
            ctx.lineTo(px + cell - 4, py + cell - 4);
            ctx.moveTo(px + cell - 4, py + 4);
            ctx.lineTo(px + 4, py + cell - 4);
            ctx.stroke();
          }
          ctx.fillStyle = ch === 'A' ? '#8c2f52' : '#274f82';
          ctx.font = `900 ${Math.max(10, cell * 0.32)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(ch === 'A' ? 'flap' : 'fold', px + cell / 2, py + cell / 2);
        }
      }
    }
  }

  // The crease: a red dashed line down the middle of the sheet.
  const creaseX = geo.x + geo.w / 2;
  ctx.strokeStyle = RED;
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 7]);
  ctx.beginPath();
  ctx.moveTo(creaseX, geo.y - 6);
  ctx.lineTo(creaseX, geo.y + geo.h + 6);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = RED;
  ctx.font = '900 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CREASE — press F to fold', creaseX, geo.y - 22);

  for (const stamp of level.stamps) {
    if (!stamp.taken) {
      drawStamp(
        ctx,
        geo.x + (stamp.x + 0.5) * cell,
        geo.y + (stamp.y + 0.5) * cell,
        cell,
        Math.sin(now / 300),
      );
    }
  }
  drawExit(
    ctx,
    geo.x + level.exit.x * cell,
    geo.y + level.exit.y * cell,
    cell,
    state.stampsHeld >= level.stampsNeeded,
    state.stampsHeld,
    level.stampsNeeded,
  );

  if (hintPath && hintPath.length) {
    ctx.fillStyle = RED;
    for (const step of hintPath.slice(0, 14)) {
      ctx.beginPath();
      ctx.arc(geo.x + (step.x + 0.5) * cell, geo.y + (step.y + 0.5) * cell, cell * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (foldAnim > 0) {
    const t = 1 - foldAnim;
    ctx.fillStyle = `rgba(214,58,47,${0.16 * foldAnim})`;
    ctx.fillRect(geo.x + geo.w * t - 26, geo.y, 52, geo.h);
  }

  const bob = Math.sin(now / 260) * cell * 0.05;
  drawCrane(
    ctx,
    geo.x + (state.drawX + 0.5) * cell,
    geo.y + (state.drawY + 0.5) * cell + bob,
    cell * 1.18,
    state.facing,
    now / 180,
  );
}

// Minimap: only visited paper is inked in, so the map fills as you go.
export function drawMinimap(ctx, state, box) {
  const { level, visited, folded } = state;
  ctx.fillStyle = '#fffdf4';
  roundRect(ctx, box.x, box.y, box.w, box.h, 12);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('MAP — fills as you go', box.x + 14, box.y + 28);
  const cell = Math.min((box.w - 28) / level.width, (box.h - 52) / level.height);
  const ox = box.x + (box.w - cell * level.width) / 2;
  const oy = box.y + 40;
  for (let y = 0; y < level.height; y++) {
    for (let x = 0; x < level.width; x++) {
      if (!visited.has(`${x},${y}`)) continue;
      const ch = level.cells[y][x];
      ctx.fillStyle =
        ch === '#' ? INK : ch === 'E' ? RED : ch === 'A' ? PINK : ch === 'B' ? BLUE : '#f3dfae';
      ctx.fillRect(ox + x * cell, oy + y * cell, Math.ceil(cell), Math.ceil(cell));
    }
  }
  ctx.strokeStyle = 'rgba(29,42,82,0.35)';
  ctx.strokeRect(ox, oy, cell * level.width, cell * level.height);
  // EXIT is always marked so the goal is findable; the crane is a red dot.
  ctx.fillStyle = RED;
  ctx.fillRect(ox + level.exit.x * cell - 1, oy + level.exit.y * cell - 1, cell + 2, cell + 2);
  ctx.beginPath();
  ctx.arc(ox + (state.pos.x + 0.5) * cell, oy + (state.pos.y + 0.5) * cell, Math.max(4, cell * 0.45), 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = RED;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = folded ? '#274f82' : '#8c2f52';
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(folded ? 'FOLDED' : 'UNFOLDED', box.x + box.w - 14, box.y + 28);
}

export function drawBanner(ctx, w, text, sub) {
  ctx.fillStyle = 'rgba(253,246,227,0.88)';
  ctx.fillRect(0, 250, w, 190);
  ctx.fillStyle = INK;
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, w / 2, 340);
  ctx.font = '700 27px system-ui, sans-serif';
  ctx.fillStyle = RED;
  ctx.fillText(sub, w / 2, 392);
}
