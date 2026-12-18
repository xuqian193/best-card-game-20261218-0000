// GOING UP! rules tests: deck shape, kg capacity, stop-floor delivery,
// full-floor bonus, patience/complaints, actions, rival turns, balance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILDINGS, DECK_TOTALS, buildDeck } from '../game/src/cards.js';
import { CAPACITY, boardCard, cabinKg, canBoard, checkOver, endPlayerTurn, foeIntent, moveTo, newShift, playAction, reachableFloors, tickPatience } from '../game/src/state.js';
import { botTakeTurn, foeTakeTurn } from '../game/src/ai.js';
import { mulberry32 } from '../game/src/random.js';

test('deck is 40 cards: 32 passengers, 8 actions, floors in range', () => {
  const deck = buildDeck(mulberry32(7), 10);
  assert.equal(deck.length, DECK_TOTALS.cards);
  assert.equal(deck.filter((c) => c.type === 'passenger').length, 32);
  assert.equal(deck.filter((c) => c.type === 'action').length, 8);
  for (const c of deck) if (c.type === 'passenger') assert.ok(c.floor >= 2 && c.floor <= 10);
});

test('six buildings ramp floors and targets, three rivals rotate', () => {
  assert.equal(BUILDINGS.length, 6);
  for (let i = 1; i < 6; i++) assert.ok(BUILDINGS[i].floors > BUILDINGS[i - 1].floors);
  assert.deepEqual([...new Set(BUILDINGS.map((b) => b.rival))].sort(), [0, 1, 2]);
});

test('boarding respects the 240 kg cabin', () => {
  const s = newShift(0, 42);
  s.you.hand = s.deck.filter((c) => c.type === 'passenger').slice(0, 5);
  let boarded = 0;
  for (const c of [...s.you.hand]) if (boardCard(s, s.you, c)) boarded++;
  assert.ok(boarded >= 2);
  assert.ok(cabinKg(s.you) <= CAPACITY);
  const heavy = s.you.hand.find((c) => c.type === 'passenger');
  if (heavy) assert.equal(canBoard(s, s.you, heavy), cabinKg(s.you) + heavy.kg <= CAPACITY);
});

test('only the stop floor delivers; same floor together pays FULL FLOOR', () => {
  const s = newShift(3, 99);
  const pax = s.deck.filter((c) => c.type === 'passenger');
  const a = pax[0], b = pax[1];
  a.floor = 3; b.floor = 3; a.patience = a.maxPatience; b.patience = b.maxPatience;
  s.you.hand = [a, b];
  boardCard(s, s.you, a); boardCard(s, s.you, b);
  const res = moveTo(s, s.you, s.foe, 3);
  assert.equal(res.count, 2);
  assert.equal(res.paid, a.fare + Math.ceil(a.fare / 2) + b.fare + Math.ceil(b.fare / 2) + 6);
  assert.equal(s.you.cabin.length, 0);
});

test('passing a floor without stopping delivers nobody', () => {
  const s = newShift(3, 5);
  const a = s.deck.find((c) => c.type === 'passenger');
  a.floor = 2; s.you.hand = [a]; boardCard(s, s.you, a);
  const res = moveTo(s, s.you, s.foe, 4);
  assert.equal(res.count, 0);
  assert.equal(s.you.cabin.length, 1);
});

test('travel range is 3, EXPRESS stretches to 5', () => {
  const s = newShift(5, 11);
  assert.deepEqual(reachableFloors(s, s.you), [2, 3, 4]);
  const ex = s.deck.find((c) => c.kind === 'express');
  s.you.hand = [ex]; playAction(s, s.you, s.foe, ex);
  assert.deepEqual(reachableFloors(s, s.you), [2, 3, 4, 5, 6]);
});

test('patience zero storms out and costs a heart', () => {
  const s = newShift(0, 3);
  const a = s.deck.find((c) => c.type === 'passenger');
  a.patience = 1; s.you.hand = [a]; boardCard(s, s.you, a);
  const stormed = tickPatience(s, s.you);
  assert.equal(stormed.length, 1);
  assert.equal(s.you.hearts, 4);
  assert.equal(s.you.cabin.length, 0);
});

test('SERVICE SWAP trades floors; HEAVY LUGGAGE leaves only at the roof', () => {
  const s = newShift(2, 17);
  s.you.floor = 2; s.foe.floor = 7;
  const swap = s.deck.find((c) => c.kind === 'swap');
  s.you.hand = [swap]; playAction(s, s.you, s.foe, swap);
  assert.equal(s.you.floor, 7); assert.equal(s.foe.floor, 2);
  const lug = s.deck.find((c) => c.kind === 'luggage');
  s.you.hand = [lug]; playAction(s, s.you, s.foe, lug);
  assert.equal(s.foe.luggage, 70);
  s.foe.floor = s.building.floors - 1;
  moveTo(s, s.foe, s.you, s.building.floors);
  assert.equal(s.foe.luggage, 0);
});

test('rival intent is readable text naming a floor or passenger', () => {
  const s = newShift(1, 23);
  assert.match(foeIntent(s), /BERTA/);
  foeTakeTurn(s);
  assert.ok(s.foe.floor >= 1 && s.foe.floor <= s.building.floors);
});

test('win and loss both trigger from fare target', () => {
  const s = newShift(0, 31);
  s.you.fare = s.building.target;
  assert.equal(checkOver(s).win, true);
  const s2 = newShift(0, 31);
  s2.foe.fare = s2.building.target;
  assert.equal(checkOver(s2).win, false);
});

test('full bot-vs-rival shifts finish; bot wins a sane share', () => {
  let wins = 0; const n = 240;
  for (let i = 0; i < n; i++) {
    const s = newShift(i % 6, i * 131 + 7);
    let guard = 0;
    while (!s.over && guard++ < 40) { botTakeTurn(s); endPlayerTurn(s, foeTakeTurn); }
    assert.ok(s.over, 'shift must finish');
    if (s.over.win) wins++;
  }
  const rate = wins / n;
  assert.ok(rate > 0.3 && rate < 0.75, `bot win rate ${rate}`);
});
