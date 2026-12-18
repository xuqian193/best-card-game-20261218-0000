// Canvas primitives and the card face. A card must read at thumbnail
// size: huge floor number, kg and fare in bold, patience as pips, and a
// shape+colour code per passenger kind (never text alone).

export const W = 1280, H = 800;
export const INK = '#241a12', PAPER = '#f7ecd7', CREAM = '#fff8ea';
export const BRASS = '#c9973f', BRASS_D = '#8a6420', WALL = '#2e2118', WALL2 = '#3d2c1e';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 700, font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}
export function wrap(ctx, str, x, y, maxW, size, color, lh, weight = 400) {
  ctx.font = `${weight} ${size}px Georgia, serif`;
  const words = str.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      text(ctx, line, x, yy, size, color, 'left', weight);
      line = w; yy += lh;
    } else line = test;
  }
  if (line) text(ctx, line, x, yy, size, color, 'left', weight);
  return yy;
}

export function shapeIcon(ctx, shape, cx, cy, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  if (shape === 'circle') ctx.arc(cx, cy, r, 0, Math.PI * 2);
  else if (shape === 'square') ctx.rect(cx - r, cy - r, r * 2, r * 2);
  else if (shape === 'diamond') { ctx.moveTo(cx, cy - r * 1.25); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r * 1.25); ctx.lineTo(cx - r, cy); }
  else if (shape === 'triangle') { ctx.moveTo(cx, cy - r * 1.2); ctx.lineTo(cx + r * 1.15, cy + r); ctx.lineTo(cx - r * 1.15, cy + r); }
  else if (shape === 'cross') {
    const t = r * 0.45;
    ctx.rect(cx - t, cy - r * 1.2, t * 2, r * 2.4);
    ctx.rect(cx - r * 1.2, cy - t, r * 2.4, t * 2);
  } else if (shape === 'star') {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.5 : r * 1.25;
      const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
  } else if (shape === 'bolt') {
    ctx.moveTo(cx + r * 0.4, cy - r * 1.3); ctx.lineTo(cx - r * 0.7, cy + r * 0.2);
    ctx.lineTo(cx - r * 0.05, cy + r * 0.2); ctx.lineTo(cx - r * 0.4, cy + r * 1.3);
    ctx.lineTo(cx + r * 0.7, cy - r * 0.2); ctx.lineTo(cx + r * 0.05, cy - r * 0.2);
  } else if (shape === 'swap') {
    ctx.rect(cx - r * 1.2, cy - r * 0.75, r * 1.7, r * 0.5);
    ctx.rect(cx - r * 0.5, cy + r * 0.25, r * 1.7, r * 0.5);
  } else if (shape === 'case') {
    rr(ctx, cx - r * 1.15, cy - r * 0.7, r * 2.3, r * 1.5, 3);
  } else { // hand: two hold bars
    ctx.rect(cx - r * 0.85, cy - r * 1.1, r * 0.55, r * 2.2);
    ctx.rect(cx + r * 0.3, cy - r * 1.1, r * 0.55, r * 2.2);
  }
  ctx.closePath();
  ctx.fill();
}

// One card face. big=true for the player's hand, small for the rival's
// face-up hand. state: 'ok' | 'cant' (too heavy) | 'hover'
export function drawCard(ctx, card, x, y, w, h, state = 'ok') {
  const lift = state === 'hover' ? -10 : 0;
  y += lift;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)';
  ctx.shadowBlur = state === 'hover' ? 18 : 8;
  ctx.shadowOffsetY = 5;
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, 12);
  ctx.strokeStyle = state === 'hover' ? '#ffd95e' : card.dark;
  ctx.lineWidth = state === 'hover' ? 4 : 2.5;
  ctx.stroke();
  // header band
  ctx.save();
  rr(ctx, x, y, w, h, 12); ctx.clip();
  ctx.fillStyle = card.color;
  ctx.fillRect(x, y, w, h * 0.24);
  ctx.fillStyle = 'rgba(255,255,255,.25)';
  ctx.fillRect(x, y + h * 0.24 - 3, w, 3);
  ctx.restore();
  const big = w > 140;
  shapeIcon(ctx, card.shape, x + (big ? 26 : 19), y + h * 0.125, big ? 13 : 9, '#fff8ea');
  const nameSize = big ? (card.name.length > 11 ? 16 : card.name.length > 8 ? 18 : 21) : (card.name.length > 11 ? 11 : card.name.length > 8 ? 12.5 : 15);
  text(ctx, card.name, x + (big ? 46 : 33), y + h * 0.125 + (big ? 7 : 5), nameSize, '#fff8ea', 'left', 800);
  if (card.type === 'passenger') {
    // huge destination floor
    text(ctx, '→ ' + card.floor, x + w / 2, y + h * (big ? 0.53 : 0.58), big ? 56 : 38, card.dark, 'center', 800);
    text(ctx, card.floor === 1 ? 'LOBBY' : 'FLOOR ' + card.floor, x + w / 2, y + h * (big ? 0.615 : 0.68), big ? 13 : 10, '#7a6a55', 'center', 700);
    // kg + fare row
    const by = y + h - (big ? 34 : 24);
    rr(ctx, x + 8, by - (big ? 24 : 17), w * 0.44, big ? 30 : 22, 7);
    ctx.fillStyle = '#efe3cb'; ctx.fill();
    text(ctx, card.kg + ' kg', x + 8 + w * 0.22, by + (big ? -2 : -1), big ? 19 : 14, INK, 'center', 800);
    rr(ctx, x + w * 0.54, by - (big ? 24 : 17), w * 0.40, big ? 30 : 22, 7);
    ctx.fillStyle = '#dcebc8'; ctx.fill();
    text(ctx, '$' + card.fare, x + w * 0.54 + w * 0.20, by + (big ? -2 : -1), big ? 19 : 14, '#2f5d1e', 'center', 800);
    // patience pips
    const pips = Math.max(0, card.patience);
    for (let i = 0; i < Math.max(card.maxPatience, pips); i++) {
      ctx.beginPath();
      ctx.arc(x + 16 + i * (big ? 17 : 13), y + h * (big ? 0.695 : 0.315), big ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fillStyle = i < pips ? (pips <= 1 ? '#d64541' : '#e8a33a') : '#d8cbb2';
      ctx.fill();
    }
    if (big) text(ctx, 'patience', x + w - 10, y + h * 0.695 + 4, 11.5, '#7a6a55', 'right', 400);
    if (pips <= 1) text(ctx, 'STORMS OUT!', x + w / 2, y + h * 0.24 + 16, big ? 14 : 11, '#d64541', 'center', 800);
  } else {
    text(ctx, 'ACTION', x + w / 2, y + h * 0.38, big ? 15 : 11, '#7a6a55', 'center', 800);
    if (big) wrap(ctx, card.text, x + 12, y + h * 0.52, w - 24, 14.5, INK, 19, 400);
    else wrap(ctx, card.text, x + 8, y + h * 0.52, w - 16, 10.5, INK, 13, 400);
  }
  if (state === 'cant') {
    ctx.save();
    rr(ctx, x, y, w, h, 12); ctx.clip();
    ctx.fillStyle = 'rgba(36,26,18,.45)';
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    text(ctx, 'TOO HEAVY', x + w / 2, y + h * 0.5, big ? 20 : 14, '#ffd95e', 'center', 800);
  }
}

export function hearts(ctx, x, y, n, size = 17) {
  for (let i = 0; i < 5; i++) {
    text(ctx, '♥', x + i * (size + 3), y, size, i < n ? '#e5484d' : '#5a4a38', 'left', 800);
  }
}

export function button(ctx, x, y, w, h, label, opts = {}) {
  const { fill = BRASS, color = '#fff8ea', size = 19, disabled = false, sub = '' } = opts;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = disabled ? '#6b5b47' : fill;
  ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, 10);
  ctx.strokeStyle = 'rgba(255,248,234,.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + (sub ? -2 : size * 0.36), size, disabled ? '#cbbfa8' : color, 'center', 800);
  if (sub) text(ctx, sub, x + w / 2, y + h / 2 + 20, 12.5, disabled ? '#cbbfa8' : 'rgba(255,248,234,.85)', 'center', 400);
}
