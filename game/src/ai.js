// The three rival lift operators. One greedy scoring skeleton, three
// personalities: SAL sprints (boards light, moves far), BERTA packs the
// cabin to the kilogram, VERA poaches VIPs and sabotages with luggage.
// Their hand is face-up and their intent is bannered, so every choice
// they make can be read and countered.

import { CAPACITY, boardCard, cabinKg, foeTargetFloor, moveTo, playAction, reachableFloors } from './state.js';

function scorePassenger(s, card) {
  const foe = s.foe;
  let score = card.fare * 2 - card.kg * 0.05;
  if (card.patience <= 1) score += 14;               // rescue before storm-out
  if (foe.cabin.some((c) => c.floor === card.floor)) score += 10; // full-floor combo
  score -= Math.abs(card.floor - foe.floor) * 1.5;
  if (s.rival.style === 'poach' && card.kind === 'vip') score += 30;
  if (s.rival.style === 'fast') score -= card.kg * 0.08;
  if (s.rival.style === 'pack') score += card.kg * 0.04;
  return score;
}

export function foeTakeTurn(s) {
  const foe = s.foe, you = s.you;
  // Actions first when they plainly pay.
  for (const card of [...foe.hand]) {
    if (card.type !== 'action') continue;
    if (card.kind === 'hold' && foe.cabin.some((c) => c.patience <= 1)) playAction(s, foe, you, card);
    else if (card.kind === 'luggage' && you.cabin.length >= 2 && cabinKg(you) > 140) playAction(s, foe, you, card);
    else if (card.kind === 'swap' && foe.cabin.length > 0 && Math.abs(you.floor - foeTargetFloor(s)) < Math.abs(foe.floor - foeTargetFloor(s))) playAction(s, foe, you, card);
    else if (card.kind === 'express' && foe.cabin.some((c) => Math.abs(c.floor - foe.floor) > 3)) playAction(s, foe, you, card);
  }
  // Board greedily by score while kilograms allow. SAL keeps it light.
  const limit = s.rival.style === 'fast' ? 205 : CAPACITY;
  const candidates = foe.hand.filter((c) => c.type === 'passenger')
    .sort((a, b) => scorePassenger(s, b) - scorePassenger(s, a));
  for (const card of candidates) {
    if (cabinKg(foe) + card.kg > limit) continue;
    if (scorePassenger(s, card) < -6 && foe.cabin.length > 0) continue;
    boardCard(s, foe, card);
  }
  // Move: best reachable delivery, else head for the richest passenger.
  const reach = reachableFloors(s, foe);
  if (reach.length === 0) return;
  let dest = foeTargetFloor(s);
  if (!reach.includes(dest)) dest = reach[0];
  moveTo(s, foe, you, dest);
}

// A sensible player bot, used by the balance tests (and the attract demo).
export function botTakeTurn(s) {
  const you = s.you, foe = s.foe;
  for (const card of [...you.hand]) {
    if (card.type !== 'action') continue;
    if (card.kind === 'hold' && you.cabin.some((c) => c.patience <= 1)) playAction(s, you, foe, card);
    else if (card.kind === 'luggage' && foe.cabin.length >= 2) playAction(s, you, foe, card);
    else if (card.kind === 'express' && you.cabin.some((c) => Math.abs(c.floor - you.floor) > 3)) playAction(s, you, foe, card);
  }
  const candidates = you.hand.filter((c) => c.type === 'passenger')
    .sort((a, b) => (b.fare / b.kg) - (a.fare / a.kg));
  for (const card of candidates) {
    if (cabinKg(you) + card.kg <= CAPACITY) boardCard(s, you, card);
  }
  const reach = reachableFloors(s, you);
  let best = reach[0], bestScore = -1e9;
  for (const f of reach) {
    const got = you.cabin.filter((c) => c.floor === f);
    let score = got.reduce((a, c) => a + c.fare, 0) + (got.length >= 2 ? got.length * 3 : 0);
    score -= you.cabin.reduce((a, c) => Math.min(a, Math.abs(c.floor - f)), 99) * 1.2;
    if (score > bestScore) { bestScore = score; best = f; }
  }
  if (best !== undefined) moveTo(s, you, foe, best);
}
