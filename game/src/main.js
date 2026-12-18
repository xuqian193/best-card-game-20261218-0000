// GOING UP! — entry point: screens, input (mouse + keyboard), cabin
// animation, and the deterministic ?shot= states the screenshots use.
// Rules live in state.js, rivals in ai.js, drawing in render.js/draw.js.

import { BUILDINGS } from './cards.js';
import { boardCard, canBoard, checkOver, drawTo, foeIntent, moveTo, newShift, playAction, reachableFloors, tickPatience } from './state.js';
import { botTakeTurn, foeTakeTurn } from './ai.js';
import { GEO, drawReceipt, drawTable, drawTitle, floorRect, moveButtons } from './render.js';
import { isMuted, setMuted, sfx } from './audio.js';
import { seedFromString } from './random.js';
import { endPlayerTurn } from './state.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const view = {
  screen: 'title', buildingSel: 0, hover: -1, hoverFloor: null,
  youY: 1, foeY: 1, popups: [], msg: '', msgUntil: 0, time: 0,
  help: false, paused: false, muted: false, pendingDest: null,
};
let s = newShift(0, seedFromString('going-up-title'));
let busyUntil = 0;
let generation = 0;
let lastBoardAt = -999;

function fitCanvas() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 800);
  canvas.style.width = Math.floor(1280 * scale) + 'px';
  canvas.style.height = Math.floor(800 * scale) + 'px';
}
addEventListener('resize', fitCanvas);
fitCanvas();

function say(msg, ms = 2600) { view.msg = msg; view.msgUntil = view.time + ms; }
function popup(text, x, y, color) { view.popups.push({ text, x, y, color, t: view.time }); }

function startShift(idx, seed) {
  generation++;
  busyUntil = 0;
  s = newShift(idx, seed ?? (Date.now() % 2147483647));
  view.screen = 'table';
  view.youY = 1; view.foeY = 1; view.popups = []; view.pendingDest = null;
  say(`${s.building.name}: first to $${s.building.target}. Board passengers, then move.`, 3400);
  sfx.bell();
}

function afterDelivery(op, res, x) {
  if (!res) return;
  if (res.count > 0) {
    popup(`+$${res.paid}${res.tip ? ' (tip $' + res.tip + ')' : ''}`, x, 300, op === s.you ? '#7ee787' : '#ffb3c8');
    if (op === s.you) { sfx.coin(res.count + 1); sfx.bell(); }
  }
}

function playerMove(dest) {
  if (view.screen !== 'table' || s.phase !== 'board' || view.time < busyUntil || view.paused) return;
  const res = moveTo(s, s.you, s.foe, dest);
  if (!res) { sfx.refuse(); say('Out of travel range — EXPRESS stretches it to 5.'); return; }
  sfx.ride();
  afterDelivery(s.you, res, 531);
  if (tickPatience(s, s.you).length) sfx.complaint();
  s.you.travel = 3;
  view.pendingDest = null;
  if (checkOver(s)) return finish();
  s.phase = 'foe';
  busyUntil = view.time + 1500;
  const gen = generation, shift = s;
  const foeStep = () => {
    if (gen !== generation || shift !== s || view.screen !== 'table') return;
    if (view.paused) { setTimeout(foeStep, 300); return; }
    foeTakeTurn(s);
    afterDelivery(s.foe, s.lastDelivery, 725);
    if (tickPatience(s, s.foe).length) sfx.complaint();
    s.foe.travel = 3;
    // draw both hands back up
    drawTo(s, s.you); drawTo(s, s.foe);
    s.turn++;
    if (checkOver(s)) return finish();
    s.phase = 'board';
    say(foeIntent(s), 2400);
  };
  setTimeout(foeStep, 950);
}

function finish() {
  view.screen = 'over';
  if (s.over.win) sfx.win(); else sfx.lose();
  try {
    const unlocked = Math.max(Number(localStorage.getItem('going-up-unlocked') || 0), s.buildingIdx + (s.over.win ? 1 : 0));
    localStorage.setItem('going-up-unlocked', String(Math.min(5, unlocked)));
  } catch { /* private mode */ }
}

function clickCard(i) {
  if (view.time - lastBoardAt < 200) return;
  lastBoardAt = view.time;
  view.pendingDest = null;
  const card = s.you.hand[i];
  if (!card || s.phase !== 'board' || view.time < busyUntil) return;
  if (card.type === 'passenger') {
    if (boardCard(s, s.you, card)) {
      sfx.board();
      say(`${card.name} aboard for floor ${card.floor} — now move, or board more.`, 2000);
    } else {
      sfx.refuse();
      say(`Too heavy: ${card.kg} kg will not fit. Deliver someone first.`);
    }
  } else if (playAction(s, s.you, s.foe, card)) {
    sfx.action();
    say(card.name + ' played.', 2000);
    if (checkOver(s)) finish();
  }
}

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * 1280 / r.width, y: (e.clientY - r.top) * 800 / r.height };
}
const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

canvas.addEventListener('mousemove', (e) => {
  const p = canvasPos(e);
  view.hover = -1; view.hoverFloor = null;
  if (view.screen !== 'table') return;
  s.you.hand.forEach((_, i) => { if (inRect(p, GEO.playerCard(i))) view.hover = i; });
  for (let f = 1; f <= s.building.floors; f++) if (inRect(p, floorRect(s, f))) view.hoverFloor = f;
});

canvas.addEventListener('click', (e) => {
  const p = canvasPos(e);
  if (view.help) { view.help = false; return; }
  if (view.screen === 'title') {
    BUILDINGS.forEach((_, i) => {
      if (inRect(p, { x: 88 + i * 188, y: 596, w: 172, h: 118 })) { view.buildingSel = i; sfx.board(); }
    });
    if (inRect(p, { x: 490, y: 440, w: 300, h: 64 })) startShift(view.buildingSel);
    else if (inRect(p, { x: 490, y: 518, w: 300, h: 46 })) view.help = true;
    return;
  }
  if (view.screen === 'over') {
    if (inRect(p, { x: 400, y: 560, w: 230, h: 54 })) {
      startShift(s.over.win && s.buildingIdx < 5 ? s.buildingIdx + 1 : s.buildingIdx);
    } else if (inRect(p, { x: 660, y: 560, w: 220, h: 54 })) {
      view.screen = 'title';
      s = newShift(view.buildingSel, seedFromString('going-up-title'));
      view.youY = 1; view.foeY = 1;
    }
    return;
  }
  if (view.screen !== 'table' || view.paused) return;
  for (let i = 0; i < s.you.hand.length; i++) {
    if (inRect(p, GEO.playerCard(i))) return clickCard(i);
  }
  for (const btn of moveButtons(s)) {
    if (inRect(p, btn)) return playerMove(s.you.floor + btn.dir * btn.dist);
  }
  for (let f = 1; f <= s.building.floors; f++) {
    if (inRect(p, floorRect(s, f)) && reachableFloors(s, s.you).includes(f)) return playerMove(f);
  }
});

addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (view.help && k !== 'h' && k !== 'escape') return;
  if (k === 'h') { view.help = !view.help; return; }
  if (k === 'm') { view.muted = !isMuted(); setMuted(view.muted); return; }
  if (k === 'p' && view.screen === 'table') { view.paused = !view.paused; return; }
  if (view.screen === 'title') {
    if (k >= '1' && k <= '6') view.buildingSel = Number(k) - 1;
    if (k === 'enter' || k === ' ') startShift(view.buildingSel);
    return;
  }
  if (view.screen === 'over') {
    if (k === 'enter') startShift(s.over.win && s.buildingIdx < 5 ? s.buildingIdx + 1 : s.buildingIdx);
    if (k === 'escape') view.screen = 'title';
    return;
  }
  if (view.screen !== 'table' || view.paused) return;
  if (k >= '1' && k <= '5') clickCard(Number(k) - 1);
  if (k === 'arrowup' || k === 'arrowdown') {
    e.preventDefault();
    const reach = reachableFloors(s, s.you).sort((a, b) => a - b);
    if (!reach.length) return;
    let idx = reach.indexOf(view.pendingDest ?? s.you.floor);
    if (idx < 0) idx = reach.findIndex((f) => f > s.you.floor); if (idx < 0) idx = reach.length - 1;
    idx = k === 'arrowup' ? Math.min(reach.length - 1, idx + 1) : Math.max(0, idx - 1);
    view.pendingDest = reach[idx];
    view.hoverFloor = view.pendingDest;
    say(`Stop at floor ${view.pendingDest}? Enter to ride.`, 1600);
  }
  if (k === 'enter' && view.pendingDest) playerMove(view.pendingDest);
  if (k === 'r') startShift(s.buildingIdx);
});

// --- deterministic screenshot states (real game states, seeded) -----------
function shotCover() {
  s = newShift(3, 427880);
  for (let t = 0; t < 5 && !s.over; t++) { botTakeTurn(s); endPlayerTurn(s, foeTakeTurn); }
  // board a readable cabin for the cover: heaviest fitting passengers
  const cands = s.you.hand.filter((c) => c.type === 'passenger').sort((a, b) => b.fare - a.fare);
  for (const c of cands) if (canBoard(s, s.you, c) && s.you.cabin.length < 2) boardCard(s, s.you, c);
  while (s.you.hand.length < 5 && s.deck.length) s.you.hand.push(s.deck.pop());
  s.phase = 'board';
  view.screen = 'table';
  view.youY = s.you.floor; view.foeY = s.foe.floor;
  view.hover = 0;
}
function shotEnd(wantWin) {
  for (let seed = 1; seed < 400; seed++) {
    s = newShift(wantWin ? 3 : 5, seed * 7919);
    let guard = 0;
    while (!s.over && guard++ < 40) { botTakeTurn(s); endPlayerTurn(s, foeTakeTurn); }
    const byTarget = wantWin ? s.you.fare >= s.building.target : s.foe.fare >= s.building.target;
    if (s.over && s.over.win === wantWin && byTarget) break;
  }
  view.screen = 'over';
  view.youY = s.you.floor; view.foeY = s.foe.floor;
}
if (shot === 'cover') shotCover();
else if (shot === 'win') shotEnd(true);
else if (shot === 'loss') shotEnd(false);
else if (shot === 'title') {
  s = newShift(3, seedFromString('going-up-title'));
  botTakeTurn(s); foeTakeTurn(s);
  view.buildingSel = 3;
  view.screen = 'title';
  view.youY = s.you.floor; view.foeY = s.foe.floor;
} else if (params.get('seed')) {
  startShift(Number(params.get('building') || 0), seedFromString(params.get('seed')));
}

function frame(t) {
  view.time = t;
  // cabins glide toward their floor with weight
  view.youY += (s.you.floor - view.youY) * 0.08;
  view.foeY += (s.foe.floor - view.foeY) * 0.08;
  if (Math.abs(s.you.floor - view.youY) < 0.01) view.youY = s.you.floor;
  if (Math.abs(s.foe.floor - view.foeY) < 0.01) view.foeY = s.foe.floor;
  if (view.pendingDest) view.hoverFloor = view.pendingDest;
  if (view.screen === 'title') drawTitle(ctx, s, view);
  else if (view.screen === 'over') drawReceipt(ctx, s, view);
  else drawTable(ctx, s, view);
  window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
