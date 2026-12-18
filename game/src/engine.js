// Starfall Duel rules engine: pure state transitions, no DOM. The render
// layer reads state and an event log so animations can follow the rules.

import { cardById, playerDeck, wardenDeck } from './cards.js';

export const MAX_LIFE = 24;
export const BOARD_LIMIT = 4;
export const HAND_LIMIT = 7;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let uid = 1;

function makeSide(deck) {
  return {
    life: MAX_LIFE, shield: 0, energy: 0, maxEnergy: 0,
    deck, hand: [], board: [], fatigue: 0,
  };
}

export function createGame(seed = 1) {
  const rng = mulberry32(seed);
  const state = {
    rng, turn: 1, phase: 'title', winner: null,
    player: makeSide(playerDeck(rng)),
    warden: makeSide(wardenDeck(rng)),
    lastElement: null, resonance: 0, log: [], intent: '',
    stats: { played: 0, resonances: 0, damageDealt: 0, turns: 0 },
  };
  drawCards(state, 'player', 4);
  drawCards(state, 'warden', 4);
  return state;
}

export function startDuel(state) {
  state.phase = 'player';
  beginTurn(state, 'player');
  state.intent = wardenIntent(state);
  pushLog(state, 'The duel begins. Play a card, then strike with your beasts.');
}

function foeOf(side) { return side === 'player' ? 'warden' : 'player'; }
export function sideName(side) { return side === 'player' ? 'You' : 'The Warden'; }

function pushLog(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

export function drawCards(state, side, n) {
  const s = state[side];
  for (let i = 0; i < n; i++) {
    if (s.deck.length === 0) {
      s.fatigue += 1;
      hurtHero(state, side, s.fatigue, 'fatigue');
      continue;
    }
    const id = s.deck.pop();
    if (s.hand.length < HAND_LIMIT) s.hand.push(id);
  }
}

function beginTurn(state, side) {
  const s = state[side];
  s.maxEnergy = Math.min(8, s.maxEnergy + 1);
  s.energy = s.maxEnergy;
  for (const beast of s.board) {
    beast.ready = !beast.stunned;
    beast.stunned = false;
  }
  state.lastElement = null;
  if (state.turn > 1 || side === 'warden') drawCards(state, side, 1);
}

export function canPlay(state, side, handIndex) {
  if (state.phase !== side || state.winner) return false;
  const s = state[side];
  const card = cardById(s.hand[handIndex]);
  if (!card || card.cost > s.energy) return false;
  if (card.kind === 'beast' && s.board.length >= BOARD_LIMIT) return false;
  return true;
}

// Returns an event describing what happened, for animation and sound.
export function playCard(state, side, handIndex) {
  if (!canPlay(state, side, handIndex)) return null;
  const s = state[side];
  const foe = foeOf(side);
  const card = cardById(s.hand[handIndex]);
  s.hand.splice(handIndex, 1);
  s.energy -= card.cost;
  if (side === 'player') state.stats.played += 1;

  // Resonance: chaining the same wild in one turn empowers the second card.
  const resonant = state.lastElement === card.element;
  state.lastElement = card.element;
  let bonusNote = '';
  if (resonant) {
    state.resonance += 1;
    if (side === 'player') state.stats.resonances += 1;
    bonusNote = ' Resonance!';
  }

  let beast = null;
  if (card.kind === 'beast') {
    beast = {
      uid: uid++, cardId: card.id, name: card.name, element: card.element,
      atk: card.atk + (resonant ? 1 : 0), hp: card.hp + (resonant ? 1 : 0),
      maxHp: card.hp + (resonant ? 1 : 0),
      guard: !!card.guard, ready: !!card.swift, stunned: false, justPlayed: true,
    };
    s.board.push(beast);
    if (card.arrival) applyEffect(state, side, card.arrival);
  } else {
    applyEffect(state, side, card.effect || {});
    if (resonant) drawCards(state, side, 1);
  }
  pushLog(state, `${sideName(side)} played ${card.name}.${bonusNote}`);
  checkWinner(state);
  return { type: 'play', side, card, beast, resonant };
}

function applyEffect(state, side, effect) {
  const s = state[side];
  const foeSide = foeOf(side);
  const foe = state[foeSide];
  if (effect.burn) hurtHero(state, foeSide, effect.burn, 'spell');
  if (effect.heal) s.life = Math.min(MAX_LIFE, s.life + effect.heal);
  if (effect.shield) s.shield += effect.shield;
  if (effect.draw) drawCards(state, side, effect.draw);
  if (effect.surge) s.energy += effect.surge;
  if (effect.rally) for (const b of s.board) b.atk += effect.rally;
  if (effect.mendAll) for (const b of s.board) b.hp = Math.min(b.maxHp, b.hp + effect.mendAll);
  if (effect.splash) {
    for (const b of [...foe.board]) damageBeast(state, foeSide, b, effect.splash);
  }
  if (effect.stun && foe.board.length) {
    const target = [...foe.board].sort((a, b) => b.atk - a.atk)[0];
    target.stunned = true;
    target.ready = false;
    pushLog(state, `${target.name} is stunned and will miss its strike.`);
  }
}

export function hurtHero(state, side, amount, source) {
  const s = state[side];
  const absorbed = Math.min(s.shield, amount);
  s.shield -= absorbed;
  s.life -= amount - absorbed;
  if (side === 'warden') state.stats.damageDealt += amount - absorbed;
  if (amount - absorbed > 0) {
    pushLog(state, `${sideName(side)} took ${amount - absorbed} damage${source === 'fatigue' ? ' from an empty deck' : ''}.`);
  }
  checkWinner(state);
}

function damageBeast(state, side, beast, amount) {
  beast.hp -= amount;
  if (beast.hp <= 0) {
    const s = state[side];
    s.board = s.board.filter((b) => b.uid !== beast.uid);
    pushLog(state, `${beast.name} fell.`);
  }
}

// target: { hero: true } or { uid } of an enemy beast.
export function legalTargets(state, side) {
  const foe = state[foeOf(side)];
  const guards = foe.board.filter((b) => b.guard);
  if (guards.length) return guards.map((b) => ({ uid: b.uid }));
  return [{ hero: true }, ...foe.board.map((b) => ({ uid: b.uid }))];
}

export function attack(state, side, beastUid, target) {
  if (state.phase !== side || state.winner) return null;
  const s = state[side];
  const foeSide = foeOf(side);
  const foe = state[foeSide];
  const beast = s.board.find((b) => b.uid === beastUid);
  if (!beast || !beast.ready) return null;
  const legal = legalTargets(state, side);
  const ok = legal.some((t) => (t.hero && target.hero) || t.uid === target.uid);
  if (!ok) return null;
  beast.ready = false;
  let defender = null;
  if (target.hero) {
    hurtHero(state, foeSide, beast.atk, 'beast');
    pushLog(state, `${beast.name} struck ${sideName(foeSide).toLowerCase()} for ${beast.atk}.`);
  } else {
    defender = foe.board.find((b) => b.uid === target.uid);
    if (!defender) return null;
    const defAtk = defender.atk;
    damageBeast(state, foeSide, defender, beast.atk);
    damageBeast(state, side, beast, defAtk);
    pushLog(state, `${beast.name} clashed with ${defender.name}.`);
  }
  checkWinner(state);
  return { type: 'attack', side, beast, defender, target };
}

function checkWinner(state) {
  if (state.winner) return;
  if (state.warden.life <= 0 && state.player.life <= 0) state.winner = 'player';
  else if (state.warden.life <= 0) state.winner = 'player';
  else if (state.player.life <= 0) state.winner = 'warden';
  if (state.winner) {
    state.phase = 'over';
    pushLog(state, state.winner === 'player' ? 'The Warden yields. You win!' : 'The Warden prevails.');
  }
}

// A readable telegraph: what the Warden is likely to do next, from its hand.
export function wardenIntent(state) {
  const w = state.warden;
  const playable = w.hand.map(cardById).filter((c) => c && c.cost <= Math.min(8, w.maxEnergy + 1));
  const readyAtk = w.board.filter((b) => !b.stunned).reduce((sum, b) => sum + b.atk, 0);
  if (readyAtk >= state.player.life + state.player.shield) return 'The Warden smells a finish — its beasts can end this.';
  const big = playable.filter((c) => c.kind === 'beast').sort((a, b) => b.cost - a.cost)[0];
  if (big && w.board.length < BOARD_LIMIT) return `The Warden is gathering ${big.element} energy… a beast is coming.`;
  const spell = playable.find((c) => c.kind === 'spell');
  if (spell) return `The Warden fingers a ${spell.element} spell. Brace yourself.`;
  if (readyAtk > 0) return `The Warden's beasts will strike for ${readyAtk}. Guard up.`;
  return 'The Warden watches, and waits.';
}

// One full Warden turn, as a list of events the UI can play back slowly.
export function wardenTurn(state) {
  const events = [];
  if (state.winner) return events;
  state.phase = 'warden';
  beginTurn(state, 'warden');
  const w = state.warden;

  // Play greedily: biggest affordable beast first, then useful spells,
  // chaining the same wild when two plays are possible (resonance).
  let guard = 0;
  while (guard++ < 8 && !state.winner) {
    const options = w.hand
      .map((id, i) => ({ card: cardById(id), i }))
      .filter(({ i }) => canPlay(state, 'warden', i));
    if (!options.length) break;
    options.sort((a, b) => scorePlay(state, b.card) - scorePlay(state, a.card));
    const pick = options[0];
    if (scorePlay(state, pick.card) < 0) break;
    const ev = playCard(state, 'warden', pick.i);
    if (ev) events.push(ev);
  }

  // Attack: clear guards, take favourable trades, else go for the hero.
  for (const beast of [...w.board]) {
    if (state.winner) break;
    if (!beast.ready || !w.board.includes(beast)) continue;
    const target = chooseAttack(state, beast);
    if (!target) continue;
    const ev = attack(state, 'warden', beast.uid, target);
    if (ev) events.push(ev);
  }

  if (!state.winner) {
    state.turn += 1;
    state.stats.turns = state.turn;
    state.phase = 'player';
    beginTurn(state, 'player');
    state.intent = wardenIntent(state);
    pushLog(state, `Turn ${state.turn}. Your move.`);
  }
  return events;
}

function scorePlay(state, card) {
  const w = state.warden;
  let score = card.cost * 2;
  if (card.kind === 'beast') score += card.atk + card.hp;
  if (card.guard && state.player.board.length) score += 3;
  if (state.lastElement === card.element) score += 4; // resonance
  const eff = card.effect || card.arrival || {};
  if (eff.burn && state.player.life <= eff.burn + 2) score += 20;
  if (eff.heal && w.life > MAX_LIFE - 3) score -= 6;
  if (eff.splash && state.player.board.length === 0) score -= 8;
  if (eff.stun && state.player.board.length === 0) score -= 8;
  return score;
}

function chooseAttack(state, beast) {
  const targets = legalTargets(state, 'warden');
  const foe = state.player;
  // Lethal first.
  const heroTarget = targets.find((t) => t.hero);
  if (heroTarget && beast.atk >= foe.life + foe.shield) return heroTarget;
  // Favourable trade: kill without dying, or kill a bigger beast.
  let best = null;
  let bestValue = 0;
  for (const t of targets) {
    if (t.hero) continue;
    const def = foe.board.find((b) => b.uid === t.uid);
    if (!def) continue;
    let value = 0;
    if (beast.atk >= def.hp) value += def.atk + def.hp;
    if (def.atk < beast.hp) value += 3;
    if (def.guard) value += 2;
    if (value > bestValue) { bestValue = value; best = t; }
  }
  if (best && bestValue >= 5) return best;
  if (heroTarget) return heroTarget;
  return best || targets[0] || null;
}

export function endPlayerTurn(state) {
  if (state.phase !== 'player' || state.winner) return [];
  pushLog(state, 'You end your turn.');
  return wardenTurn(state);
}
