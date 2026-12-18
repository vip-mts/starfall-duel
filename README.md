# Starfall Duel — Cards of the Four Wilds

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/vip-mts/starfall-duel/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/vip-mts/starfall-duel/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

An original card battler for the desktop browser. Duel **the Warden** across a
moonlit table: both duelists start at 24 life, energy grows by one each turn,
and the first to bring the other to zero wins.

## The four wilds

- **◆ Ember** — burn fast, strike first: swift beasts and direct damage.
- **● Tide** — shield, heal, endure: guards and spring rain.
- **▲ Grove** — grow wide, rally the pack: card draw and team buffs.
- **★ Star** — draw deep, bend fate: energy surges and stuns.

## How it plays

- Click a glowing card to play it. Chain two cards of the same wild in one
  turn for **Resonance**: the beast arrives +1/+1, a spell also draws.
- Click a glowing beast, then its target. Guards must be struck first;
  beasts trade damage when they clash.
- The **Warden intent** banner telegraphs the AI's plan each turn, so every
  loss is one you could have read. The Warden plays for resonance, takes
  favourable trades, and goes for lethal when it sees it.
- Keyboard: `1`–`7` play hand cards, `E` ends the turn, `Esc` deselects.
- Synthesised WebAudio sound, no audio files; the game runs fully offline
  from static files with no network request.

## Layout

- `game/` — the playable game (`index.html`, `style.css`, `src/` modules:
  `cards.js` the pool, `engine.js` the rules and Warden AI, `render.js` the
  DOM table, `audio.js` the synth, `main.js` the wiring).
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — the table mid-duel, the title screen, victory and defeat.
- `node serve.ts` serves the game at http://localhost:8080 for play-testing.

MIT licensed. Built for the make.fun "Make the best card game" bounty:
https://make.fun/c/best-card-game-20261218-0000
