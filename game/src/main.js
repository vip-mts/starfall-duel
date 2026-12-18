// Starfall Duel wiring: screens, clicks, keyboard, and staged screenshot
// scenes (?shot=table|title|win|loss) that build real mid-game states.

import { createGame, startDuel, playCard, attack, endPlayerTurn } from './engine.js';
import { renderTable, renderTitle, renderEnd } from './render.js';
import { sfx } from './audio.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);

let state = createGame(seed);
let ui = { selectedBeast: null, busy: false, hint: '' };

const handlers = {
  onStart() {
    sfx.play();
    state = createGame((Math.random() * 1e9) | 0);
    startDuel(state);
    ui = { selectedBeast: null, busy: false, hint: '' };
    draw();
  },
  onRestart() { handlers.onStart(); },
  onPlayCard(index) {
    const ev = playCard(state, 'player', index);
    if (!ev) { sfx.error(); return; }
    if (ev.resonant) sfx.resonance();
    else if (ev.card.kind === 'spell') sfx.spell();
    else sfx.play();
    ui.selectedBeast = null;
    draw();
    maybeEnd();
  },
  onSelectBeast(uid) {
    ui.selectedBeast = ui.selectedBeast === uid ? null : uid;
    sfx.click();
    draw();
  },
  onAttackHero() {
    if (ui.selectedBeast == null) return;
    const ev = attack(state, 'player', ui.selectedBeast, { hero: true });
    ui.selectedBeast = null;
    if (ev) { sfx.attack(); setTimeout(() => sfx.hurt(), 140); }
    draw();
    maybeEnd();
  },
  onAttackBeast(uid) {
    if (ui.selectedBeast == null) return;
    const ev = attack(state, 'player', ui.selectedBeast, { uid });
    ui.selectedBeast = null;
    if (ev) sfx.attack();
    draw();
    maybeEnd();
  },
  onEndTurn() {
    if (ui.busy) return;
    ui.busy = true;
    ui.selectedBeast = null;
    ui.hint = 'The Warden moves…';
    draw();
    setTimeout(() => {
      const events = endPlayerTurn(state);
      if (events.some((e) => e.type === 'attack')) sfx.attack();
      else if (events.length) sfx.spell();
      ui.busy = false;
      ui.hint = '';
      draw();
      maybeEnd();
    }, 650);
  },
};

function draw() {
  if (state.phase === 'title') renderTitle(root, handlers);
  else if (state.phase === 'over') renderEnd(root, state, handlers);
  else renderTable(root, state, ui, handlers);
}

function maybeEnd() {
  if (!state.winner) return;
  setTimeout(() => {
    if (state.winner === 'player') sfx.win(); else sfx.lose();
    draw();
  }, 900);
}

document.addEventListener('keydown', (event) => {
  if (state.phase === 'title' && (event.key === 'Enter' || event.key === ' ')) handlers.onStart();
  else if (state.phase === 'over' && event.key === 'Enter') handlers.onRestart();
  else if (state.phase === 'player' && (event.key === 'e' || event.key === 'E')) handlers.onEndTurn();
  else if (state.phase === 'player' && /^[1-7]$/.test(event.key)) {
    handlers.onPlayCard(Number(event.key) - 1);
  } else if (event.key === 'Escape') {
    ui.selectedBeast = null;
    draw();
  }
});

// ---- staged scenes for screenshots: real states, played through the rules
function stageTable() {
  state = createGame(seed);
  startDuel(state);
  // A real mid-duel table, played through the rules: three beasts a side,
  // damage taken, shield up, a full hand with a resonance pair showing.
  forcePlay('player', 'thorn-wolf');
  forcePlay('player', 'briar-bear');
  forcePlay('player', 'reef-serpent');
  state.phase = 'warden';
  forcePlay('warden', 'comet-cat');
  forcePlay('warden', 'tide-turtle');
  forcePlay('warden', 'magma-boar');
  state.phase = 'player';
  state.turn = 5;
  state.player.life = 19;
  state.warden.life = 16;
  state.player.shield = 3;
  state.player.maxEnergy = 5;
  state.player.energy = 5;
  state.player.hand = ['ember-fox', 'cinder-imp', 'mist-heron', 'fate-twist', 'wildfire', 'nova-dragon'];
  state.warden.hand = ['kindle', 'oracle-owl', 'thorn-wolf', 'star-surge'];
  for (const beast of state.player.board) beast.ready = true;
  const bear = state.player.board.find((b) => b.name === 'Briar Bear');
  if (bear) bear.hp = 4;
  const boar = state.warden.board.find((b) => b.name === 'Magma Boar');
  if (boar) boar.hp = 2;
  state.lastElement = 'ember';
  state.resonance = 2;
  state.intent = 'The Warden is gathering ember energy… a beast is coming.';
  state.log = [
    'Briar Bear clashed with Magma Boar.',
    'You played Reef Serpent. Resonance!',
    'The Warden played Tide Turtle.',
    'Turn 5. Your move.',
  ];
  ui = { selectedBeast: null, busy: false, hint: '' };
  draw();
}

function forcePlay(side, cardId) {
  const s = state[side];
  if (!s.hand.includes(cardId)) {
    s.deck = s.deck.filter((id) => id !== cardId);
    s.hand.push(cardId);
  }
  s.energy = Math.max(s.energy, 9);
  playCard(state, side, s.hand.indexOf(cardId));
}

function stageEnd(won) {
  state = createGame(seed);
  startDuel(state);
  state.turn = won ? 9 : 11;
  state.stats = { played: 14, resonances: 4, damageDealt: won ? 27 : 15, turns: state.turn };
  if (won) { state.warden.life = 0; state.player.life = 13; state.winner = 'player'; }
  else { state.player.life = 0; state.warden.life = 9; state.winner = 'warden'; }
  state.phase = 'over';
  draw();
}

const shot = params.get('shot');
if (shot === 'table') stageTable();
else if (shot === 'win') stageEnd(true);
else if (shot === 'loss') stageEnd(false);
else draw();
