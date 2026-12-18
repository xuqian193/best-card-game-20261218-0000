// GOING UP! card pool: 40 cards — 32 passengers in 6 kinds, 8 actions.
// Every passenger is told apart by colour AND shape AND a big floor number:
// kg is the cost, fare is the prize, patience is the clock.

export const PASSENGER_KINDS = [
  { kind: 'intern', name: 'INTERN', kg: 50, fare: 6, patience: 5, color: '#3fa7d6', dark: '#1d5f7d', shape: 'circle', blurb: 'light, cheap, patient' },
  { kind: 'nurse', name: 'NURSE', kg: 60, fare: 9, patience: 4, color: '#e5638c', dark: '#8f2f52', shape: 'cross', blurb: 'night shift, fair tip' },
  { kind: 'chef', name: 'CHEF', kg: 75, fare: 11, patience: 4, color: '#f2a03d', dark: '#9a5a12', shape: 'diamond', blurb: 'smells of saffron' },
  { kind: 'cellist', name: 'CELLIST', kg: 85, fare: 14, patience: 3, color: '#8e6cc8', dark: '#503a7d', shape: 'triangle', blurb: 'the cello rides too' },
  { kind: 'boxer', name: 'BOXER', kg: 95, fare: 15, patience: 3, color: '#d64541', dark: '#7d211e', shape: 'square', blurb: 'heavy, in a hurry' },
  { kind: 'vip', name: 'VIP', kg: 80, fare: 20, patience: 2, color: '#e8c33a', dark: '#8a6d0e', shape: 'star', blurb: 'pays double, waits never' },
];

export const ACTION_KINDS = [
  { kind: 'express', name: 'EXPRESS', color: '#39c98e', dark: '#176b49', shape: 'bolt', text: 'This turn your lift may travel 5 floors instead of 3.' },
  { kind: 'hold', name: 'HOLD DOORS', color: '#5ec8d8', dark: '#216a78', shape: 'hand', text: 'Every passenger aboard gains +2 patience.' },
  { kind: 'swap', name: 'SERVICE SWAP', color: '#e07b39', dark: '#8a4212', shape: 'swap', text: 'Your cabin and the rival cabin trade floors.' },
  { kind: 'luggage', name: 'HEAVY LUGGAGE', color: '#b08968', dark: '#63452c', shape: 'case', text: 'Dump 70 kg of luggage in the rival cabin. It only leaves at the roof.' },
];

export const BUILDINGS = [
  { name: 'MAPLE COURT', floors: 6, target: 120, turns: 12, rival: 0, note: 'a quiet house, a short shaft' },
  { name: 'THE BRASS HOTEL', floors: 8, target: 145, turns: 12, rival: 1, note: 'guests tip in exact change' },
  { name: 'ST. SWITHIN CLINIC', floors: 9, target: 160, turns: 12, rival: 2, note: 'nurses ride free in spirit' },
  { name: 'OPERA HOUSE ANNEXE', floors: 10, target: 170, turns: 13, rival: 0, note: 'cellists at curtain time' },
  { name: 'MERIDIAN TOWER', floors: 11, target: 165, turns: 13, rival: 1, note: 'the long climb' },
  { name: 'THE PENTHOUSE CLUB', floors: 12, target: 172, turns: 14, rival: 2, note: 'VIPs only, patience none' },
];

export const RIVALS = [
  { name: 'SAL', title: 'the sprinter', color: '#39c98e', dark: '#14532d', style: 'fast', quote: 'Doors close. We go.' },
  { name: 'BERTA', title: 'the packer', color: '#e07b39', dark: '#7c2d12', style: 'pack', quote: 'There is always room for one more.' },
  { name: 'VERA', title: 'the poacher', color: '#c84b8e', dark: '#701a45', style: 'poach', quote: 'That VIP was waving at me.' },
];

let nextId = 1;
export function makePassenger(kindIdx, floor) {
  const k = PASSENGER_KINDS[kindIdx];
  return { id: nextId++, type: 'passenger', kind: k.kind, name: k.name, kg: k.kg, fare: k.fare,
    patience: k.patience, maxPatience: k.patience, floor, color: k.color, dark: k.dark, shape: k.shape, blurb: k.blurb };
}
export function makeAction(kindIdx) {
  const k = ACTION_KINDS[kindIdx];
  return { id: nextId++, type: 'action', kind: k.kind, name: k.name, color: k.color, dark: k.dark, shape: k.shape, text: k.text, kg: 0, fare: 0 };
}

// The 40-card deck, rebuilt per building so floors always exist in it.
export function buildDeck(rng, floors) {
  const deck = [];
  const mix = [8, 7, 6, 5, 4, 2]; // intern..vip = 32 passengers
  mix.forEach((n, ki) => {
    for (let i = 0; i < n; i++) deck.push(makePassenger(ki, 2 + Math.floor(rng() * (floors - 1))));
  });
  [0, 0, 1, 1, 2, 2, 3, 3].forEach((ai) => deck.push(makeAction(ai))); // 8 actions
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export const DECK_TOTALS = { cards: 40, passengers: 32, actions: 8, kinds: 6, buildings: 6, rivals: 3 };
