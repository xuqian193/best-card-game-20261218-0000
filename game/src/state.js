// GOING UP! rules engine — pure state, no canvas. The bot tests drive this
// file directly, and the renderer only reads it.
//
// A turn: BOARD any passengers from your hand that fit the 240 kg cabin
// (and play actions), then MOVE 1-3 floors and stop. Only the stop floor
// delivers. Same-floor deliveries together pay a FULL FLOOR tip. Patience
// ticks for everyone aboard and everyone waiting in a hand; at zero they
// storm out and cost a complaint heart. First to the fare target wins the
// building; lose all 5 hearts, or let the rival get there first, and the
// shift is theirs.

import { BUILDINGS, RIVALS, buildDeck } from './cards.js';
import { mulberry32 } from './random.js';

export const CAPACITY = 240;
export const HAND_SIZE = 5;
export const BASE_TRAVEL = 3;

function operator(name, color, dark) {
  return { name, color, dark, hand: [], cabin: [], floor: 1, fare: 0, hearts: 5,
    delivered: 0, complaints: 0, bestTip: 0, luggage: 0, travel: BASE_TRAVEL, streak: 0 };
}

export function newShift(buildingIdx, seed) {
  const b = BUILDINGS[buildingIdx];
  const rng = mulberry32(seed);
  const rival = RIVALS[b.rival];
  const s = {
    buildingIdx, building: b, rival, seed, rng,
    deck: buildDeck(rng, b.floors), discard: [],
    you: operator('YOU', '#e8c33a', '#8a6d0e'),
    foe: operator(rival.name, rival.color, rival.dark),
    turn: 1, phase: 'board', // board -> foe -> board ... -> over
    ledger: [], banner: '', over: null, // over: {win, reason}
    lastDelivery: null, tutorial: buildingIdx === 0,
  };
  drawTo(s, s.you); drawTo(s, s.foe);
  log(s, `Shift started at ${b.name}: first to $${b.target} takes the building.`);
  log(s, `${rival.name} ${rival.title} is working the other shaft. Watch their hand.`);
  return s;
}

export function cabinKg(op) { return op.cabin.reduce((a, c) => a + c.kg, 0) + op.luggage; }
export function log(s, text) { s.ledger.push(text); if (s.ledger.length > 40) s.ledger.shift(); }

export function drawTo(s, op) {
  while (op.hand.length < HAND_SIZE) {
    if (s.deck.length === 0) { s.deck = s.discard; s.discard = []; reshuffle(s); }
    if (s.deck.length === 0) break;
    op.hand.push(s.deck.pop());
  }
}
function reshuffle(s) {
  s.deck.forEach((c) => { if (c.type === 'passenger') c.patience = c.maxPatience; });
  for (let i = s.deck.length - 1; i > 0; i--) {
    const j = Math.floor(s.rng() * (i + 1));
    [s.deck[i], s.deck[j]] = [s.deck[j], s.deck[i]];
  }
  log(s, 'The lobby refills — the deck is reshuffled.');
}

// --- boarding -------------------------------------------------------------
export function canBoard(s, op, card) {
  return card.type === 'passenger' && cabinKg(op) + card.kg <= CAPACITY;
}
export function boardCard(s, op, card) {
  const i = op.hand.indexOf(card);
  if (i < 0 || !canBoard(s, op, card)) return false;
  op.hand.splice(i, 1);
  op.cabin.push(card);
  log(s, `${op.name} ${op.name === 'YOU' ? 'board' : 'boards'} the ${card.name} (${card.kg} kg) for floor ${card.floor} — ${cabinKg(op)}/${CAPACITY} kg.`);
  return true;
}

export function playAction(s, op, foe, card) {
  const i = op.hand.indexOf(card);
  if (i < 0 || card.type !== 'action') return false;
  if (card.kind === 'swap' && op.floor === foe.floor) return false;
  if (card.kind === 'express' && op.travel >= 5) return false;
  if (card.kind === 'luggage' && foe.luggage >= 70) return false;
  op.hand.splice(i, 1);
  s.discard.push(card);
  if (card.kind === 'express') { op.travel = 5; log(s, `${op.name} ${op.name === 'YOU' ? 'play' : 'plays'} EXPRESS — travel 5 floors this turn.`); }
  if (card.kind === 'hold') {
    op.cabin.forEach((c) => { c.patience = Math.min(c.maxPatience, c.patience + 2); });
    log(s, `${op.name} ${op.name === 'YOU' ? 'hold' : 'holds'} the doors — everyone aboard breathes (+2 patience).`);
  }
  if (card.kind === 'swap') {
    [op.floor, foe.floor] = [foe.floor, op.floor];
    log(s, `SERVICE SWAP! ${op.name} and ${foe.name} trade floors (${op.floor} ↔ ${foe.floor}).`);
  }
  if (card.kind === 'luggage') {
    foe.luggage += 70;
    log(s, `${op.name} ${op.name === 'YOU' ? 'dump' : 'dumps'} 70 kg of HEAVY LUGGAGE in ${foe.name}'s cabin — roof only.`);
  }
  return true;
}

// --- moving & delivering ----------------------------------------------------
export function reachableFloors(s, op) {
  const out = [];
  for (let f = 1; f <= s.building.floors; f++) {
    if (f !== op.floor && Math.abs(f - op.floor) <= op.travel) out.push(f);
  }
  return out;
}

export function moveTo(s, op, foe, floor) {
  if (!reachableFloors(s, op).includes(floor)) return null;
  const from = op.floor;
  op.floor = floor;
  const got = op.cabin.filter((c) => c.floor === floor);
  op.cabin = op.cabin.filter((c) => c.floor !== floor);
  let paid = 0, tip = 0;
  got.forEach((c) => {
    const t = c.patience >= c.maxPatience ? Math.ceil(c.fare / 2) : c.patience >= 2 ? 2 : 0;
    tip += t; paid += c.fare + t; op.delivered++; s.discard.push(c);
    log(s, `${op.name} ${op.name === 'YOU' ? 'deliver' : 'delivers'} the ${c.name} to floor ${floor}: $${c.fare}${t ? ` + $${t} tip` : ''}.`);
  });
  if (got.length >= 2) {
    const bonus = got.length * 3;
    paid += bonus; tip += bonus;
    log(s, `FULL FLOOR ×${got.length}! Same-floor bonus +$${bonus}.`);
  }
  if (floor === s.building.floors && op.luggage > 0) {
    log(s, `${op.name} ${op.name === 'YOU' ? 'reach' : 'reaches'} the roof — ${op.luggage} kg of luggage finally leaves.`);
    op.luggage = 0;
  }
  op.fare += paid;
  op.bestTip = Math.max(op.bestTip, tip);
  op.streak = got.length > 0 ? op.streak + 1 : 0;
  if (got.length === 0) log(s, `${op.name} ${op.name === 'YOU' ? 'ride' : 'rides'} ${from} → ${floor}, doors open on nobody.`);
  s.lastDelivery = { who: op.name, floor, count: got.length, paid, tip };
  return s.lastDelivery;
}

// Patience ticks at the end of each operator's own turn.
export function tickPatience(s, op) {
  const stormed = [];
  const tick = (list) => list.filter((c) => {
    if (c.type !== 'passenger') return true;
    c.patience--;
    if (c.patience <= 0) { stormed.push(c); return false; }
    return true;
  });
  op.cabin = tick(op.cabin);
  if (s.turn % 2 === 0) op.hand = tick(op.hand); // waiting room is calmer than the cabin
  stormed.forEach((c) => {
    op.hearts--; op.complaints++; s.discard.push(c);
    log(s, `The ${c.name} storms out — complaint! ${op.name} has ${Math.max(0, op.hearts)} ♥ left.`);
  });
  return stormed;
}

export function checkOver(s) {
  if (s.over) return s.over;
  const t = s.building.target;
  if (s.you.fare >= t) s.over = { win: true, reason: `You reached $${t} first. ${s.building.name} is your shaft now.` };
  else if (s.foe.fare >= t) s.over = { win: false, reason: `${s.foe.name} reached $${t} first and takes the building.` };
  else if (s.you.hearts <= 0) s.over = { win: false, reason: 'Five complaints. The manager takes your keys.' };
  else if (s.foe.hearts <= 0) s.over = { win: true, reason: `${s.foe.name} drowned in complaints. The building is yours.` };
  else if (s.turn > s.building.turns) {
    s.over = s.you.fare > s.foe.fare
      ? { win: true, reason: `Shift over — you out-earned ${s.foe.name} $${s.you.fare} to $${s.foe.fare}.` }
      : s.you.fare === s.foe.fare
        ? { win: false, reason: `Shift over — tied $${s.you.fare} to $${s.foe.fare}, so the building stays with ${s.foe.name}.` }
        : { win: false, reason: `Shift over — ${s.foe.name} out-earned you $${s.foe.fare} to $${s.you.fare}.` };
  }
  if (s.over) s.phase = 'over';
  return s.over;
}

// End the player's turn: patience, rival turn, new turn.
export function endPlayerTurn(s, foeMove) {
  tickPatience(s, s.you);
  s.you.travel = BASE_TRAVEL;
  if (checkOver(s)) return s.over;
  s.phase = 'foe';
  foeMove(s);
  tickPatience(s, s.foe);
  s.foe.travel = BASE_TRAVEL;
  drawTo(s, s.you); drawTo(s, s.foe);
  s.turn++;
  if (checkOver(s)) return s.over;
  s.phase = 'board';
  return null;
}

// What the rival is plainly about to do — printed on the banner so the
// player can counter it (swap them away, dump luggage, race the floor).
export function foeIntent(s) {
  const foe = s.foe;
  if (foe.cabin.length === 0) {
    const best = foe.hand.filter((c) => c.type === 'passenger')
      .sort((a, b) => b.fare - a.fare)[0];
    return best ? `${foe.name} will board the ${best.name} for floor ${best.floor} ($${best.fare})`
      : `${foe.name} is waiting for the lobby to fill`;
  }
  const target = foeTargetFloor(s);
  const aboard = foe.cabin.filter((c) => c.floor === target);
  const value = aboard.reduce((a, c) => a + c.fare, 0);
  return `${foe.name} heads to floor ${target}: ${foe.cabin.length} aboard, $${value} there before tips`;
}

export function foeTargetFloor(s) {
  const foe = s.foe;
  const reach = reachableFloors(s, foe);
  let best = null, bestScore = -1e9;
  for (const f of reach) {
    const got = foe.cabin.filter((c) => c.floor === f);
    let score = got.reduce((a, c) => a + c.fare + (c.patience >= 2 ? 2 : 0), 0);
    if (got.length >= 2) score += got.length * 3;
    score -= Math.abs(f - foe.floor) * 0.4;
    // head toward the richest aboard passenger even if out of reach
    const near = foe.cabin.reduce((a, c) => Math.min(a, Math.abs(c.floor - f)), 99);
    score -= near * 1.2;
    if (foe.luggage > 0 && f === s.building.floors) score += 9; // clear the luggage
    if (score > bestScore) { bestScore = score; best = f; }
  }
  return best ?? foe.floor;
}
