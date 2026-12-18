# GOING UP!

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/xuqian193/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/xuqian193/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A card game for the make.fun bounty
[best-card-game-20261218-0000](https://make.fun/bounty/best-card-game-20261218-0000).
Two lifts, one lobby, every kilogram counts.

**Board passengers by weight, stop on their floor, beat the rival operator
to the fare target.** Your cabin holds 240 kg. A 50 kg intern pays $6 and
waits longest; an 80 kg VIP pays $20 and storms out in two turns. Each
turn you board any passengers who fit, then travel 1–3 floors — and only
the floor you stop at delivers, so a full cabin headed three different
ways is a problem you chose. Deliver two or more to the same floor
together for a FULL FLOOR bonus (+$3 each); fresh passengers tip half
their fare, and anyone with patience to spare tips $2.
Everyone aboard and waiting loses patience each turn, and five complaints
cost you the keys.

The rival works the other shaft with their hand face-up and their intent
bannered — SAL the sprinter, BERTA the packer, VERA the poacher — so you
can read every move and counter it: SERVICE SWAP trades cabins' floors,
HEAVY LUGGAGE dumps 70 kg in theirs (roof only), EXPRESS stretches your
travel to five floors, HOLD DOORS buys patience.

## The campaign

- **40 cards**: 32 passengers in 6 kinds (intern, nurse, chef, cellist,
  boxer, VIP — told apart by colour, shape, kg, fare and patience) and
  8 actions
- **6 buildings**, 6 → 12 floors, fare targets $120 → $172, each with its
  own rival and shift clock
- A **shift ledger** that writes every boarding, delivery, tip and
  storm-out as a sentence, and a win/loss receipt that totals the race

## Controls

- Mouse: click a card to board/play it, click a green floor (or ▲▼) to ride
- Keyboard: 1–5 board/play, ↑↓ choose a stop, Enter ride, H help, P pause,
  M mute, R restart
- Static files only: open `game/index.html` in a desktop browser, no network

## Run it

```sh
node serve.ts        # then open http://localhost:8080
node main.ts         # hand-in: copies game/ + screenshots/ to /output, writes dossier.json
node --test tests/game.test.mjs
```

Built for make.fun. MIT licensed; all art is drawn in code, all sound synthesised.
