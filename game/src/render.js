// GOING UP! renderer: the table (both hands face-up, twin shafts, ledger),
// the title screen over a live building cutaway, and the win/loss receipt.
// Layout constants are exported so main.js hit-tests the same rectangles.

import { W, H, INK, PAPER, CREAM, BRASS, BRASS_D, WALL, WALL2, rr, text, wrap, shapeIcon, drawCard, hearts, button } from './draw.js';
import { BUILDINGS, RIVALS, DECK_TOTALS } from './cards.js';
import { CAPACITY, cabinKg, foeIntent, reachableFloors } from './state.js';

export const GEO = {
  rivalCard: (i) => ({ x: 196 + i * 126, y: 60, w: 118, h: 106 }),
  playerCard: (i) => ({ x: 168 + i * 180, y: 608, w: 168, h: 180 }),
  building: { x: 348, y: 182, w: 544, h: 398 },
  ledger: { x: 16, y: 182, w: 316, h: 398 },
  panel: { x: 908, y: 182, w: 356, h: 398 },
};
export function floorRect(s, f) {
  const b = GEO.building, fh = b.h / s.building.floors;
  return { x: b.x, y: b.y + b.h - f * fh, w: b.w, h: fh };
}
export function moveButtons(s) {
  // ▲3 ▲2 ▲1 ▼1 ▼2 ▼3 in the right panel, disabled beyond travel/walls.
  const out = [];
  const p = GEO.panel;
  [3, 2, 1].forEach((d, i) => out.push({ label: '▲ ' + d, dir: 1, dist: d, x: p.x + 18 + i * 108, y: p.y + 252, w: 100, h: 46 }));
  [1, 2, 3].forEach((d, i) => out.push({ label: '▼ ' + d, dir: -1, dist: d, x: p.x + 18 + i * 108, y: p.y + 306, w: 100, h: 46 }));
  return out;
}

function backdrop(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1d4a44'); g.addColorStop(0.55, '#14332f'); g.addColorStop(1, '#0b1f1d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // wallpaper diamonds
  ctx.fillStyle = 'rgba(201,151,63,.07)';
  for (let x = 20; x < W; x += 44) for (let y = 14; y < H; y += 44) {
    ctx.beginPath();
    ctx.moveTo(x, y - 7); ctx.lineTo(x + 7, y); ctx.lineTo(x, y + 7); ctx.lineTo(x - 7, y);
    ctx.fill();
  }
}

function portrait(ctx, x, y, r, color, dark, name) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c99a'; ctx.fill();
  ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke();
  // operator cap
  ctx.beginPath(); ctx.arc(x, y - r * 0.25, r * 0.92, Math.PI, 0); ctx.fillStyle = color; ctx.fill();
  ctx.fillRect(x - r * 1.05, y - r * 0.32, r * 2.1, r * 0.18);
  shapeIcon(ctx, 'star', x, y - r * 0.62, r * 0.22, '#fff8ea');
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(x - r * 0.34, y + r * 0.08, r * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + r * 0.34, y + r * 0.08, r * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y + r * 0.34, r * 0.34, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  if (name === 'BERTA' || color === '#e07b39') { // spectacles + bun
    ctx.beginPath(); ctx.arc(x, y - r * 1.05, r * 0.34, 0, Math.PI * 2); ctx.fillStyle = dark; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    for (const dx of [-0.34, 0.34]) { ctx.beginPath(); ctx.arc(x + dx * r, y + r * 0.08, r * 0.24, 0, Math.PI * 2); ctx.stroke(); }
  } else if (name === 'VERA' || color === '#c84b8e') { // earring + beauty mark
    shapeIcon(ctx, 'star', x + r * 0.95, y + r * 0.45, r * 0.18, '#ffd95e');
    ctx.beginPath(); ctx.arc(x + r * 0.42, y + r * 0.42, r * 0.07, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
  } else { // SAL: moustache
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.42, r * 0.42, r * 0.13, 0, 0, Math.PI * 2); ctx.fillStyle = dark; ctx.fill();
  }
  if (name) text(ctx, name, x, y + r + 20, 17, CREAM, 'center', 800);
}

function cabin(ctx, s, op, shaftX, floatFloor, isYou) {
  const b = GEO.building, fh = b.h / s.building.floors;
  const cw = 150, ch = Math.min(86, fh - 4);
  const top = b.y + b.h - floatFloor * fh + (fh - ch) / 2;
  // cable
  ctx.strokeStyle = '#0f0b08'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(shaftX + cw / 2, b.y - 6); ctx.lineTo(shaftX + cw / 2, top); ctx.stroke();
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  rr(ctx, shaftX, top, cw, ch, 8);
  ctx.fillStyle = isYou ? '#f3d98b' : '#e8dcc4'; ctx.fill();
  ctx.restore();
  rr(ctx, shaftX, top, cw, ch, 8);
  ctx.strokeStyle = isYou ? BRASS_D : op.dark; ctx.lineWidth = 4; ctx.stroke();
  // doors
  ctx.strokeStyle = 'rgba(90,64,32,.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(shaftX + cw / 2, top + 4); ctx.lineTo(shaftX + cw / 2, top + ch - 4); ctx.stroke();
  // passengers aboard as shape + destination
  op.cabin.forEach((c, i) => {
    const px = shaftX + 24 + (i % 4) * 34, py = top + ch / 2 - 6 + Math.floor(i / 4) * 26;
    shapeIcon(ctx, c.shape, px, py, Math.min(11, ch / 4), c.color);
    text(ctx, String(c.floor), px + 13, py + 5, 14, c.dark, 'left', 800);
    if (c.patience <= 1) text(ctx, '!', px + 12, py - 6, 17, '#d64541', 'center', 800);
  });
  if (op.cabin.length === 0) text(ctx, 'EMPTY', shaftX + cw / 2, top + ch / 2 + 6, 16, '#9a8465', 'center', 800);
  if (op.luggage > 0) {
    rr(ctx, shaftX + cw - 52, top + ch - 30, 46, 24, 4);
    ctx.fillStyle = '#8a6a4a'; ctx.fill();
    text(ctx, op.luggage + 'kg', shaftX + cw - 29, top + ch - 13, 12, CREAM, 'center', 800);
  }
  // kg plate
  const kg = cabinKg(op);
  rr(ctx, shaftX + 18, top - 24, cw - 36, 20, 6);
  ctx.fillStyle = kg > CAPACITY - 60 ? '#d64541' : '#241a12'; ctx.fill();
  text(ctx, `${kg} / ${CAPACITY} kg`, shaftX + cw / 2, top - 9, 14, CREAM, 'center', 800);
}

function buildingView(ctx, s, view) {
  const b = GEO.building, floors = s.building.floors, fh = b.h / floors;
  rr(ctx, b.x - 8, b.y - 8, b.w + 16, b.h + 16, 12);
  ctx.fillStyle = '#171008'; ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 8);
  const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  g.addColorStop(0, '#2c5a52'); g.addColorStop(1, '#1d3d38');
  ctx.fillStyle = g; ctx.fill();
  const reach = view.screen === 'table' && s.phase === 'board' ? reachableFloors(s, s.you) : [];
  for (let f = 1; f <= floors; f++) {
    const r = floorRect(s, f);
    if (reach.includes(f)) {
      ctx.fillStyle = view.hoverFloor === f ? 'rgba(57,201,142,.38)' : 'rgba(57,201,142,.18)';
      ctx.fillRect(r.x + 4, r.y + 2, r.w - 8, r.h - 4);
    }
    ctx.fillStyle = 'rgba(201,151,63,.5)';
    ctx.fillRect(b.x, r.y + r.h - 3, b.w, 3);
    // floor number plate
    rr(ctx, b.x + 10, r.y + r.h / 2 - 15, 44, 30, 6);
    ctx.fillStyle = f === floors ? BRASS : '#241a12'; ctx.fill();
    text(ctx, String(f), b.x + 32, r.y + r.h / 2 + 8, 21, CREAM, 'center', 800);
    if (f === 1) text(ctx, 'LOBBY', b.x + 62, r.y + r.h / 2 + 5, 12, '#cbbfa8', 'left', 700);
    if (f === floors) text(ctx, 'ROOF', b.x + 62, r.y + r.h / 2 + 5, 12, '#ffd95e', 'left', 800);
    // lit windows on both wings (deterministic pattern)
    for (const wx of [b.x + 468, b.x + 502]) {
      const lit = ((f * 7 + (wx % 13)) % 5) < 3;
      rr(ctx, wx, r.y + 7, 24, Math.max(12, r.h - 16), 3);
      ctx.fillStyle = lit ? 'rgba(255,205,92,.85)' : 'rgba(20,14,10,.7)'; ctx.fill();
    }
    // delivery value if you stop here
    const got = s.you.cabin.filter((c) => c.floor === f);
    if (got.length && reach.includes(f)) {
      const val = got.reduce((a, c) => a + c.fare, 0) + (got.length >= 2 ? got.length * 3 : 0);
      rr(ctx, b.x + b.w - 252, r.y + 4, 118, 24, 12);
      ctx.fillStyle = '#2f5d1e'; ctx.fill();
      text(ctx, `STOP +$${val}${got.length >= 2 ? ' FULL FLOOR' : ''}`, b.x + b.w - 193, r.y + 21, 13, CREAM, 'center', 800);
    }
  }
  // shafts
  for (const sx of [b.x + 108, b.x + 302]) {
    ctx.fillStyle = 'rgba(10,7,5,.55)';
    ctx.fillRect(sx - 6, b.y + 2, 162, b.h - 4);
    ctx.strokeStyle = 'rgba(201,151,63,.65)'; ctx.lineWidth = 2;
    ctx.strokeRect(sx - 6, b.y + 2, 162, b.h - 4);
  }
  if (view.screen === 'table') {
    rr(ctx, b.x + 108, b.y + b.h - 26, 150, 22, 6); ctx.fillStyle = 'rgba(15,10,7,.85)'; ctx.fill();
    text(ctx, '▲ YOUR LIFT', b.x + 183, b.y + b.h - 10, 14, '#ffd95e', 'center', 800);
    rr(ctx, b.x + 302, b.y + b.h - 26, 150, 22, 6); ctx.fillStyle = 'rgba(15,10,7,.85)'; ctx.fill();
    text(ctx, '▲ ' + s.foe.name + ' LIFT', b.x + 377, b.y + b.h - 10, 14, s.foe.color, 'center', 800);
  }
  cabin(ctx, s, s.you, b.x + 108, view.youY, true);
  cabin(ctx, s, s.foe, b.x + 302, view.foeY, false);
}

function header(ctx, s, view) {
  ctx.fillStyle = 'rgba(15,10,7,.88)'; ctx.fillRect(0, 0, W, 50);
  ctx.fillStyle = BRASS; ctx.fillRect(0, 50, W, 3);
  text(ctx, 'GOING UP!', 18, 36, 30, '#ffd95e', 'left', 800);
  text(ctx, `${s.building.name} · ${s.building.floors} floors · first to $${s.building.target}`, 218, 34, 18, CREAM, 'left', 700);
  // fare race bar
  const bx = 700, bw = 330;
  rr(ctx, bx, 12, bw, 26, 8); ctx.fillStyle = '#241a12'; ctx.fill();
  const yw = Math.min(1, s.you.fare / s.building.target) * bw;
  const fw = Math.min(1, s.foe.fare / s.building.target) * bw;
  ctx.fillStyle = '#e8c33a'; ctx.fillRect(bx, 12, yw, 12);
  ctx.fillStyle = s.foe.color; ctx.fillRect(bx, 26, fw, 12);
  text(ctx, `YOU $${s.you.fare}`, bx + bw - 8, 23, 12, CREAM, 'right', 800);
  text(ctx, `${s.foe.name} $${s.foe.fare}`, bx + bw - 8, 37, 12, CREAM, 'right', 800);
  text(ctx, `TURN ${Math.min(s.turn, s.building.turns)}/${s.building.turns}`, 1060, 34, 19, CREAM, 'left', 800);
  text(ctx, view.muted ? 'M 🔊✕' : 'M 🔊', 1206, 34, 16, '#cbbfa8', 'left', 700);
}

function rivalStrip(ctx, s, view) {
  portrait(ctx, 62, 104, 34, s.rival.color, s.rival.dark, '');
  text(ctx, s.foe.name, 62, 158, 19, s.rival.color, 'center', 800);
  text(ctx, s.rival.title, 62, 176, 12.5, '#cbbfa8', 'center', 400);
  hearts(ctx, 20, 82, s.foe.hearts, 14);
  text(ctx, 'RIVAL HAND — face up, read it', 196, 56 + 0, 0, CREAM); // (label drawn below cards instead)
  s.foe.hand.forEach((card, i) => {
    const r = GEO.rivalCard(i);
    drawCard(ctx, card, r.x, r.y, r.w, r.h, 'ok');
  });
  // intent panel
  const px = 838;
  rr(ctx, px, 60, 426, 106, 12);
  ctx.fillStyle = 'rgba(15,10,7,.82)'; ctx.fill();
  ctx.strokeStyle = s.rival.color; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, '⚠ RIVAL INTENT', px + 16, 88, 15, s.rival.color, 'left', 800);
  text(ctx, `$${s.foe.fare} / $${s.building.target}`, px + 410, 90, 22, CREAM, 'right', 800);
  wrap(ctx, foeIntent(s), px + 16, 116, 394, 20, CREAM, 25, 700);
  text(ctx, `"${s.rival.quote}"`, px + 16, 156, 14, '#cbbfa8', 'left', 400);
}

function ledgerPanel(ctx, s) {
  const p = GEO.ledger;
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fillStyle = 'rgba(247,236,215,.96)'; ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, 'SHIFT LEDGER', p.x + 16, p.y + 32, 19, INK, 'left', 800);
  text(ctx, `${DECK_TOTALS.cards} cards · ${DECK_TOTALS.buildings} buildings · ${DECK_TOTALS.rivals} rivals`, p.x + 16, p.y + 54, 13, '#7a6a55', 'left', 700);
  ctx.fillStyle = BRASS; ctx.fillRect(p.x + 16, p.y + 64, p.w - 32, 2);
  let y = p.y + 88;
  const lines = s.ledger.slice(-8);
  ctx.save();
  ctx.beginPath(); ctx.rect(p.x + 8, p.y + 70, p.w - 16, p.h - 118); ctx.clip();
  for (const line of lines) {
    y = wrap(ctx, '• ' + line, p.x + 16, y, p.w - 32, 14.5, '#3d2c1e', 18, 400) + 22;
    if (y > p.y + p.h - 40) break;
  }
  ctx.restore();
  text(ctx, `Delivered ${s.you.delivered} · complaints ${s.you.complaints} · best tip $${s.you.bestTip}`,
    p.x + 16, p.y + p.h - 16, 13.5, '#7a6a55', 'left', 700);
}

function controlPanel(ctx, s, view) {
  const p = GEO.panel;
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fillStyle = 'rgba(15,10,7,.85)'; ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 2.5; ctx.stroke();
  const kg = cabinKg(s.you);
  text(ctx, 'YOUR CABIN', p.x + 18, p.y + 34, 19, '#ffd95e', 'left', 800);
  hearts(ctx, p.x + 238, p.y + 34, s.you.hearts, 17);
  // kg gauge
  rr(ctx, p.x + 18, p.y + 48, p.w - 36, 30, 8);
  ctx.fillStyle = '#241a12'; ctx.fill();
  const frac = Math.min(1, kg / CAPACITY);
  rr(ctx, p.x + 18, p.y + 48, (p.w - 36) * frac, 30, 8);
  ctx.fillStyle = frac > 0.85 ? '#d64541' : frac > 0.6 ? '#e8a33a' : '#39c98e'; ctx.fill();
  text(ctx, `${kg} / ${CAPACITY} kg — ${CAPACITY - kg} kg free`, p.x + p.w / 2, p.y + 69, 17, CREAM, 'center', 800);
  // aboard chips
  let cy = p.y + 100;
  if (s.you.cabin.length === 0) text(ctx, 'Cabin empty — board passengers below.', p.x + 18, cy + 6, 15, '#cbbfa8', 'left', 400);
  s.you.cabin.slice(0, 4).forEach((c) => {
    shapeIcon(ctx, c.shape, p.x + 32, cy, 10, c.color);
    text(ctx, `${c.name} → floor ${c.floor} · $${c.fare} · patience ${c.patience}`, p.x + 52, cy + 6, 15.5, CREAM, 'left', 700);
    cy += 26;
  });
  if (s.you.luggage > 0) text(ctx, `+ ${s.you.luggage} kg luggage (roof only!)`, p.x + 18, cy + 6, 15, '#e8a33a', 'left', 700);
  // tutorial / instruction
  const step = s.you.cabin.length === 0
    ? '1 · BOARD: click passengers who fit the kg.'
    : '2 · MOVE: click a green floor (or ▲▼). Only the stop floor delivers.';
  rr(ctx, p.x + 18, p.y + 196, p.w - 36, 44, 9);
  ctx.fillStyle = 'rgba(232,195,58,.16)'; ctx.fill();
  wrap(ctx, step, p.x + 30, p.y + 216, p.w - 60, 15.5, '#ffd95e', 19, 700);
  for (const btn of moveButtons(s)) {
    const dest = s.you.floor + btn.dir * btn.dist;
    const ok = s.phase === 'board' && btn.dist <= s.you.travel && dest >= 1 && dest <= s.building.floors;
    const got = ok ? s.you.cabin.filter((c) => c.floor === dest) : [];
    button(ctx, btn.x, btn.y, btn.w, btn.h, btn.label + (got.length ? ` +$${got.reduce((a, c) => a + c.fare, 0)}` : ''),
      { fill: got.length ? '#2f5d1e' : BRASS_D, disabled: !ok, size: 18 });
  }
  text(ctx, `Travel ${s.you.travel} floors · keys 1-5 board · ↑↓+Enter move · H help`,
    p.x + p.w / 2, p.y + p.h - 14, 13, '#cbbfa8', 'center', 400);
}

function playerHand(ctx, s, view) {
  text(ctx, 'YOUR HAND — click to board / play', 16, 600, 15, '#ffd95e', 'left', 800);
  hearts(ctx, 16, 640, s.you.hearts, 19);
  text(ctx, 'YOU', 16, 672, 20, '#ffd95e', 'left', 800);
  text(ctx, `$${s.you.fare} / $${s.building.target}`, 16, 700, 19, CREAM, 'left', 800);
  text(ctx, `floor ${s.you.floor}`, 16, 726, 15, '#cbbfa8', 'left', 400);
  s.you.hand.forEach((card, i) => {
    const r = GEO.playerCard(i);
    const cant = card.type === 'passenger' && cabinKg(s.you) + card.kg > CAPACITY;
    drawCard(ctx, card, r.x, r.y, r.w, r.h, cant ? 'cant' : view.hover === i ? 'hover' : 'ok');
    text(ctx, String(i + 1), r.x + r.w - 14, r.y + r.h - 10, 13, '#9a8465', 'center', 800);
  });
  // deck pile
  rr(ctx, 1100, 608, 128, 180, 12);
  ctx.fillStyle = '#241a12'; ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 2.5; ctx.stroke();
  shapeIcon(ctx, 'star', 1164, 668, 26, BRASS);
  text(ctx, 'LOBBY', 1164, 724, 17, CREAM, 'center', 800);
  text(ctx, s.deck.length + ' waiting', 1164, 748, 14, '#cbbfa8', 'center', 400);
}


function planStrip(ctx, s) {
  if (s.phase !== 'board') return;
  const reach = reachableFloors(s, s.you);
  let best = null;
  for (const f of reach) {
    const got = s.you.cabin.filter((c) => c.floor === f);
    const val = got.reduce((a, c) => a + c.fare, 0) + (got.length >= 2 ? got.length * 3 : 0);
    if (val && (!best || val > best.val)) best = { f, val, n: got.length };
  }
  const free = CAPACITY - cabinKg(s.you);
  const sameFloor = s.you.hand.filter((c) => c.type === 'passenger' && s.you.cabin.some((a) => a.floor === c.floor));
  const parts = [];
  if (best) parts.push(`stop ${best.f} pays $${best.val}${best.n >= 2 ? ' FULL FLOOR' : ''}`);
  parts.push(`${free} kg free`);
  if (sameFloor.length) parts.push(`${sameFloor[0].name} →${sameFloor[0].floor} joins the cabin`);
  parts.push(`you $${s.you.fare} · ${s.foe.name} $${s.foe.fare}`);
  rr(ctx, 348, 584, 544, 22, 8);
  ctx.fillStyle = 'rgba(15,10,7,.92)'; ctx.fill();
  ctx.strokeStyle = '#ffd95e'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, 'PLAN · ' + parts.join(' · '), 620, 600, 13.5, '#ffd95e', 'center', 800);
}

export function drawTable(ctx, s, view) {
  backdrop(ctx);
  header(ctx, s, view);
  rivalStrip(ctx, s, view);
  buildingView(ctx, s, view);
  ledgerPanel(ctx, s);
  controlPanel(ctx, s, view);
  playerHand(ctx, s, view);
  planStrip(ctx, s);
  if (s.phase === 'foe') {
    rr(ctx, 440, 300, 400, 56, 14);
    ctx.fillStyle = 'rgba(15,10,7,.9)'; ctx.fill();
    ctx.strokeStyle = s.rival.color; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, `${s.foe.name} IS RIDING…`, 640, 337, 24, CREAM, 'center', 800);
  }
  if (view.msg && view.time < view.msgUntil) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (view.msgUntil - view.time) / 400);
    rr(ctx, 340, 540, 600, 44, 12);
    ctx.fillStyle = 'rgba(15,10,7,.92)'; ctx.fill();
    ctx.strokeStyle = '#ffd95e'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, view.msg, 640, 569, 19, CREAM, 'center', 700);
    ctx.restore();
  }
  for (const pop of view.popups) {
    const age = (view.time - pop.t) / 1400;
    if (age > 1) continue;
    ctx.save();
    ctx.globalAlpha = 1 - age * 0.7;
    ctx.font = '800 30px Georgia, serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(15,10,7,.9)';
    ctx.strokeText(pop.text, pop.x, pop.y - age * 64);
    text(ctx, pop.text, pop.x, pop.y - age * 64, 30, pop.color, 'center', 800);
    ctx.restore();
  }
  if (view.help) drawHelp(ctx);
  if (view.paused) {
    ctx.fillStyle = 'rgba(10,7,5,.72)'; ctx.fillRect(0, 0, W, H);
    text(ctx, 'PAUSED — P to resume', W / 2, H / 2, 40, CREAM, 'center', 800);
  }
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(10,7,5,.78)'; ctx.fillRect(0, 0, W, H);
  rr(ctx, 290, 110, 700, 580, 16);
  ctx.fillStyle = PAPER; ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'HOW TO WORK THE LIFT', 640, 168, 32, INK, 'center', 800);
  const lines = [
    '1 · BOARD — Click passengers in your hand. Their kg must fit the 240 kg cabin. Heavy fares pay more; light interns fill the gaps.',
    '2 · MOVE — Click a green floor, or use ▲▼. You travel 1–3 floors (5 with EXPRESS) and only the floor you STOP at delivers.',
    '3 · COMBINE — Deliver 2+ to the same floor together: FULL FLOOR pays +$3 each. Fresh passengers tip half their fare; patience 2+ tips $2.',
    'PATIENCE — Everyone aboard and waiting loses 1 patience each of your turns. At zero they storm out: −1 ♥. Lose 5 ♥ and the shift is gone.',
    'THE RIVAL — Their hand is face-up and their intent is bannered. Counter with SERVICE SWAP, dump HEAVY LUGGAGE in their cabin, or race them to the fare target.',
    'WIN — First to the fare target, ahead when the shift clock runs out, or the rival drowns in complaints. Six buildings, three rivals, forty cards.',
    'Keys: 1–5 board/play · ↑ ↓ choose · Enter move · H help · P pause · M mute',
  ];
  let y = 212;
  for (const line of lines) y = wrap(ctx, line, 340, y, 600, 17, '#3d2c1e', 23, 400) + 34;
  text(ctx, 'Click or press H to close', 640, 656, 15, '#7a6a55', 'center', 700);
}

export function drawTitle(ctx, s, view) {
  backdrop(ctx);
  // live building cutaway behind the title
  ctx.save();
  ctx.globalAlpha = 0.9;
  buildingView(ctx, s, { ...view, screen: 'title' });
  ctx.restore();
  ctx.fillStyle = 'rgba(15,10,7,.45)'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'GOING UP!', W / 2, 128, 92, '#ffd95e', 'center', 800);
  text(ctx, 'Two lifts. One lobby. Every kilogram counts.', W / 2, 168, 26, CREAM, 'center', 700);
  text(ctx, 'Board passengers by weight, stop on their floor, beat the rival operator to the fare target.',
    W / 2, 200, 18, '#e8dcc4', 'center', 400);
  // rival portraits
  RIVALS.forEach((r, i) => {
    const x = 470 + i * 170;
    portrait(ctx, x, 262, 36, r.color, r.dark, '');
    text(ctx, r.name, x, 322, 19, r.color, 'center', 800);
    text(ctx, r.title, x, 342, 13, '#e8dcc4', 'center', 400);
  });
  // building select
  BUILDINGS.forEach((b, i) => {
    const x = 88 + i * 188, y = 596, w = 172, h = 118;
    const sel = view.buildingSel === i;
    rr(ctx, x, y, w, h, 12);
    ctx.fillStyle = sel ? '#f7ecd7' : 'rgba(36,26,18,.92)'; ctx.fill();
    ctx.strokeStyle = sel ? '#ffd95e' : BRASS_D; ctx.lineWidth = sel ? 4 : 2; ctx.stroke();
    text(ctx, String(i + 1), x + w / 2, y + 34, 26, sel ? BRASS_D : '#ffd95e', 'center', 800);
    wrap(ctx, b.name, x + 12, y + 58, w - 24, 14.5, sel ? INK : CREAM, 17, 800);
    text(ctx, `${b.floors} floors · $${b.target}`, x + w / 2, y + h - 12, 13.5, sel ? '#7a6a55' : '#cbbfa8', 'center', 700);
  });
  s.you.hand.slice(0, 2).forEach((card, i) => drawCard(ctx, card, 56, 232 + i * 182, 150, 172, 'ok'));
  s.foe.hand.slice(0, 2).forEach((card, i) => drawCard(ctx, card, 1074, 232 + i * 182, 150, 172, 'ok'));
  text(ctx, 'YOUR HAND', 131, 220, 14, '#ffd95e', 'center', 800);
  text(ctx, 'RIVAL HAND', 1149, 220, 14, '#ffb3c8', 'center', 800);
  button(ctx, 490, 440, 300, 64, '▶  START SHIFT', { fill: '#2f5d1e', size: 26 });
  button(ctx, 490, 518, 300, 46, 'HOW TO PLAY  (H)', { fill: BRASS_D, size: 18 });
  text(ctx, `${DECK_TOTALS.cards} cards · ${DECK_TOTALS.passengers} passengers · ${DECK_TOTALS.actions} actions · ${DECK_TOTALS.buildings} buildings · ${DECK_TOTALS.rivals} rivals · 240 kg cabins`,
    W / 2, 584, 16, '#e8dcc4', 'center', 700);
  text(ctx, 'Mouse + keyboard · click a building, then start · seeded shifts replay exactly', W / 2, 756, 14, '#cbbfa8', 'center', 400);
  if (view.help) drawHelp(ctx);
}

export function drawReceipt(ctx, s, view) {
  backdrop(ctx);
  ctx.save(); ctx.globalAlpha = 0.95;
  buildingView(ctx, s, { ...view, screen: 'over' });
  ctx.restore();
  ctx.fillStyle = 'rgba(15,10,7,.38)'; ctx.fillRect(0, 0, W, H);
  const win = s.over.win;
  const x = 290, y = 64, w = 700, h = 600;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
  rr(ctx, x, y, w, h, 14); ctx.fillStyle = PAPER; ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, 14); ctx.strokeStyle = BRASS_D; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, s.building.name, 640, y + 52, 20, '#7a6a55', 'center', 800);
  text(ctx, win ? 'SHIFT WON!' : 'SHIFT LOST', 640, y + 112, 56, win ? '#2f5d1e' : '#a32724', 'center', 800);
  wrap(ctx, s.over.reason, x + 60, y + 146, w - 120, 18, INK, 24, 400);
  // stamp
  ctx.save();
  ctx.translate(868, y + 150); ctx.rotate(-0.18);
  rr(ctx, -86, -30, 172, 60, 8);
  ctx.strokeStyle = win ? '#2f5d1e' : '#a32724'; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, win ? '★ PAID ★' : 'KEYS TAKEN', 0, 10, 24, win ? '#2f5d1e' : '#a32724', 'center', 800);
  ctx.restore();
  // stats table
  const rows = [
    ['', 'YOU', s.foe.name],
    ['Fares earned', '$' + s.you.fare, '$' + s.foe.fare],
    ['Passengers delivered', String(s.you.delivered), String(s.foe.delivered)],
    ['Complaints', String(s.you.complaints), String(s.foe.complaints)],
    ['Hearts left', '♥'.repeat(Math.max(0, s.you.hearts)) || '—', '♥'.repeat(Math.max(0, s.foe.hearts)) || '—'],
    ['Best tip', '$' + s.you.bestTip, '$' + s.foe.bestTip],
    ['Turns worked', String(Math.min(s.turn, s.building.turns)) + ' / ' + s.building.turns, 'target $' + s.building.target],
  ];
  let ry = y + 212;
  rows.forEach((row, i) => {
    if (i === 0) { ctx.fillStyle = '#efe3cb'; ctx.fillRect(x + 40, ry - 24, w - 80, 34); }
    text(ctx, row[0], x + 56, ry, 17, i === 0 ? '#7a6a55' : INK, 'left', i === 0 ? 800 : 400);
    text(ctx, row[1], x + 380, ry, 19, '#2f5d1e', 'center', 800);
    text(ctx, row[2], x + 500, ry, 19, s.rival.dark, 'center', 800);
    ry += 37;
  });
  text(ctx, `"${s.rival.quote}" — ${s.foe.name}`, 640, ry + 4, 16, '#7a6a55', 'center', 400);
  s.you.hand.slice(0, 2).forEach((card, i) => drawCard(ctx, card, 56, 232 + i * 182, 150, 172, 'ok'));
  s.foe.hand.slice(0, 2).forEach((card, i) => drawCard(ctx, card, 1074, 232 + i * 182, 150, 172, 'ok'));
  text(ctx, 'YOUR HAND', 131, 220, 14, '#ffd95e', 'center', 800);
  text(ctx, 'RIVAL HAND', 1149, 220, 14, '#ffb3c8', 'center', 800);
  const next = s.buildingIdx < BUILDINGS.length - 1;
  if (win && next) button(ctx, 400, y + h - 76, 230, 54, 'NEXT BUILDING ▶', { fill: '#2f5d1e', size: 19 });
  else button(ctx, 400, y + h - 76, 230, 54, win ? 'PLAY AGAIN' : 'RETRY SHIFT', { fill: '#2f5d1e', size: 19 });
  button(ctx, 660, y + h - 76, 220, 54, 'TITLE SCREEN', { fill: BRASS_D, size: 19 });
}
