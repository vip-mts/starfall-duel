// DOM rendering for Starfall Duel. Cards are real elements so they can
// flip, lift, shake and glow; the engine state is the only source of truth.

import { ELEMENTS, cardById } from './cards.js';
import { MAX_LIFE, canPlay, legalTargets } from './engine.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

function elementArt(element, big = false) {
  const e = ELEMENTS[element];
  const art = el('div', 'card-art' + (big ? ' big' : ''));
  art.style.background =
    `radial-gradient(circle at 50% 38%, ${e.soft} 0%, ${e.hue} 46%, ${e.deep} 100%)`;
  const glyph = el('span', 'art-glyph', e.glyph);
  art.append(glyph);
  const ring = el('span', 'art-ring');
  art.append(ring);
  return art;
}

export function cardFace(card, opts = {}) {
  const e = ELEMENTS[card.element];
  const node = el('div', 'card' + (opts.cls ? ' ' + opts.cls : ''));
  node.style.setProperty('--hue', e.hue);
  node.style.setProperty('--deep', e.deep);
  node.dataset.cardId = card.id;

  const cost = el('div', 'cost', String(card.cost));
  cost.title = `Costs ${card.cost} energy`;
  node.append(cost);

  const head = el('div', 'card-head');
  head.append(el('span', 'card-name', card.name));
  head.append(el('span', 'card-wild', `${e.glyph} ${e.name}`));
  node.append(head);
  node.append(elementArt(card.element));
  node.append(el('div', 'card-text', card.text));

  if (card.kind === 'beast') {
    const stats = el('div', 'card-stats');
    stats.append(el('span', 'stat atk', `⚔ ${card.atk}`));
    stats.append(el('span', 'stat hp', `♥ ${card.hp}`));
    node.append(stats);
  } else {
    node.append(el('div', 'card-kind', '✦ SPELL ✦'));
  }
  return node;
}

function beastToken(beast, opts = {}) {
  const card = cardById(beast.cardId);
  const e = ELEMENTS[beast.element];
  const node = el('div', 'beast' + (opts.cls ? ' ' + opts.cls : ''));
  node.style.setProperty('--hue', e.hue);
  node.style.setProperty('--deep', e.deep);
  node.dataset.uid = String(beast.uid);
  if (beast.guard) node.classList.add('guard');
  if (beast.stunned) node.classList.add('stunned');
  if (opts.ready) node.classList.add('ready');
  if (opts.selected) node.classList.add('selected');
  if (opts.targetable) node.classList.add('targetable');

  node.append(elementArt(beast.element));
  node.append(el('div', 'beast-name', beast.name));
  const stats = el('div', 'beast-stats');
  stats.append(el('span', 'stat atk', `⚔ ${beast.atk}`));
  const hp = el('span', 'stat hp' + (beast.hp < beast.maxHp ? ' hurt' : ''), `♥ ${beast.hp}`);
  stats.append(hp);
  node.append(stats);
  const tags = [];
  if (beast.guard) tags.push('🛡 Guard');
  if (card.swift) tags.push('» Swift');
  if (beast.stunned) tags.push('✧ Stunned');
  if (tags.length) node.append(el('div', 'beast-tags', tags.join(' · ')));
  return node;
}

function heroPanel(state, side, opts = {}) {
  const s = state[side];
  const panel = el('div', 'hero ' + side + (opts.targetable ? ' targetable' : ''));
  const portrait = el('div', 'portrait ' + side, side === 'player' ? '☀' : '☾');
  panel.append(portrait);
  const info = el('div', 'hero-info');
  info.append(el('div', 'hero-name', side === 'player' ? 'You — Keeper of the Wilds' : 'The Warden'));
  const bar = el('div', 'life-bar');
  const fill = el('div', 'life-fill');
  fill.style.width = `${Math.max(0, (s.life / MAX_LIFE) * 100)}%`;
  if (s.life <= 7) fill.classList.add('low');
  bar.append(fill);
  info.append(bar);
  const nums = el('div', 'hero-nums');
  nums.append(el('span', 'life-num', `♥ ${s.life} / ${MAX_LIFE}`));
  if (s.shield > 0) nums.append(el('span', 'shield-num', `🛡 ${s.shield}`));
  nums.append(el('span', 'deck-num', `🂠 ${s.deck.length}`));
  info.append(nums);
  panel.append(info);
  if (side === 'player') {
    const energy = el('div', 'energy');
    energy.append(el('div', 'energy-label', 'Energy'));
    const pips = el('div', 'pips');
    for (let i = 0; i < Math.max(s.maxEnergy, 1); i++) {
      pips.append(el('span', 'pip' + (i < s.energy ? ' full' : ''), '◆'));
    }
    energy.append(pips);
    energy.append(el('div', 'energy-num', `${s.energy} / ${s.maxEnergy}`));
    panel.append(energy);
  }
  return panel;
}

function handBacks(count) {
  const wrap = el('div', 'hand-backs');
  for (let i = 0; i < count; i++) {
    const back = el('div', 'card-back', '✦');
    back.style.transform = `rotate(${(i - (count - 1) / 2) * 4}deg)`;
    wrap.append(back);
  }
  return wrap;
}

export function renderTable(root, state, ui, handlers) {
  root.innerHTML = '';
  const table = el('div', 'table');

  // Top strip: Warden hero + its hidden hand.
  const top = el('div', 'top-strip');
  const heroTargetable = ui.selectedBeast != null &&
    legalTargets(state, 'player').some((t) => t.hero);
  const wardenHero = heroPanel(state, 'warden', { targetable: heroTargetable });
  if (heroTargetable) wardenHero.addEventListener('click', () => handlers.onAttackHero());
  top.append(wardenHero);
  top.append(handBacks(state.warden.hand.length));
  const turnBadge = el('div', 'turn-badge', `Turn ${state.turn}`);
  top.append(turnBadge);
  table.append(top);

  // Intent banner: the Warden's readable plan.
  const intent = el('div', 'intent');
  intent.append(el('span', 'intent-label', '☾ Warden intent'));
  intent.append(el('span', 'intent-text', state.intent || ''));
  if (state.resonance > 0) {
    intent.append(el('span', 'resonance-badge', `Resonance ×${state.resonance}`));
  }
  table.append(intent);

  // Warden board.
  const wardenBoard = el('div', 'board warden-board');
  if (!state.warden.board.length) wardenBoard.append(el('div', 'board-empty', 'The Warden has no beasts yet'));
  for (const beast of state.warden.board) {
    const targetable = ui.selectedBeast != null &&
      legalTargets(state, 'player').some((t) => t.uid === beast.uid);
    const token = beastToken(beast, { targetable });
    if (targetable) token.addEventListener('click', () => handlers.onAttackBeast(beast.uid));
    wardenBoard.append(token);
  }
  table.append(wardenBoard);

  const divider = el('div', 'divider', '✦ · ✦ · ✦');
  table.append(divider);

  // Player board.
  const playerBoard = el('div', 'board player-board');
  if (!state.player.board.length) playerBoard.append(el('div', 'board-empty', 'Play a beast card to hold the line'));
  for (const beast of state.player.board) {
    const ready = beast.ready && state.phase === 'player' && !ui.busy;
    const token = beastToken(beast, {
      ready, selected: ui.selectedBeast === beast.uid,
    });
    if (ready) token.addEventListener('click', () => handlers.onSelectBeast(beast.uid));
    playerBoard.append(token);
  }
  table.append(playerBoard);

  // Bottom strip: player hero, hint, end turn.
  const bottom = el('div', 'bottom-strip');
  bottom.append(heroPanel(state, 'player'));
  const hint = el('div', 'hint', ui.hint || defaultHint(state, ui));
  bottom.append(hint);
  const endBtn = el('button', 'end-turn', state.phase === 'player' ? 'End Turn ▶' : 'Warden acts…');
  endBtn.disabled = state.phase !== 'player' || ui.busy || !!state.winner;
  endBtn.addEventListener('click', () => handlers.onEndTurn());
  bottom.append(endBtn);
  table.append(bottom);

  // Player hand, fanned.
  const hand = el('div', 'hand');
  state.player.hand.forEach((id, i) => {
    const card = cardById(id);
    const playable = canPlay(state, 'player', i) && !ui.busy;
    const face = cardFace(card, { cls: playable ? 'playable' : 'unplayable' });
    const mid = (state.player.hand.length - 1) / 2;
    face.style.transform = `rotate(${(i - mid) * 2.2}deg) translateY(${Math.abs(i - mid) * 6}px)`;
    face.style.zIndex = String(10 + i);
    if (state.lastElement === card.element && state.phase === 'player') {
      face.classList.add('resonant');
      face.append(el('div', 'resonance-tag', 'RESONANCE +1/+1'));
    }
    if (playable) face.addEventListener('click', () => handlers.onPlayCard(i));
    hand.append(face);
  });
  table.append(hand);

  // Battle log, last lines.
  const log = el('div', 'log');
  for (const line of state.log.slice(-4)) log.append(el('div', 'log-line', line));
  table.append(log);

  root.append(table);
}

function defaultHint(state, ui) {
  if (state.winner) return '';
  if (state.phase !== 'player') return 'The Warden is moving…';
  if (ui.selectedBeast != null) return 'Choose a target: an enemy beast, or the Warden.';
  const anyPlayable = state.player.hand.some((_, i) => canPlay(state, 'player', i));
  const anyReady = state.player.board.some((b) => b.ready);
  if (anyPlayable && anyReady) return 'Play cards, then click a glowing beast to attack.';
  if (anyPlayable) return 'Click a glowing card to play it. Chain one wild for Resonance.';
  if (anyReady) return 'Click a glowing beast, then its target.';
  return 'Nothing left to do — end your turn.';
}

export function renderTitle(root, handlers) {
  root.innerHTML = '';
  const screen = el('div', 'screen title-screen');
  const stars = el('div', 'starfield');
  for (let i = 0; i < 70; i++) {
    const s = el('span', 'star-dot');
    s.style.left = `${(i * 37.7) % 100}%`;
    s.style.top = `${(i * 53.3) % 100}%`;
    s.style.animationDelay = `${(i % 9) * 0.35}s`;
    stars.append(s);
  }
  screen.append(stars);

  screen.append(el('div', 'title-kicker', 'CARDS OF THE FOUR WILDS'));
  screen.append(el('h1', 'game-title', 'STARFALL DUEL'));
  screen.append(el('p', 'title-sub',
    'Outplay the Warden across a moonlit table. Chain one wild for Resonance, ' +
    'read its intent, and bring its 24 life to zero before it does the same to you.'));

  const showcase = el('div', 'showcase');
  for (const id of ['ash-phoenix', 'leviathan', 'elder-treant', 'nova-dragon']) {
    showcase.append(cardFace(cardById(id), { cls: 'showcase-card' }));
  }
  screen.append(showcase);

  const rules = el('div', 'rules-row');
  const ruleData = [
    ['◆ Ember', 'Burn fast, strike first'],
    ['● Tide', 'Shield, heal, endure'],
    ['▲ Grove', 'Grow wide, rally the pack'],
    ['★ Star', 'Draw deep, bend fate'],
  ];
  for (const [name, desc] of ruleData) {
    const r = el('div', 'rule-chip');
    r.append(el('strong', '', name));
    r.append(el('span', '', desc));
    rules.append(r);
  }
  screen.append(rules);

  const start = el('button', 'start-btn', '▶  Begin the Duel');
  start.addEventListener('click', () => handlers.onStart());
  screen.append(start);
  screen.append(el('p', 'title-foot',
    'Click a card to play it · click a glowing beast, then its target · End Turn when spent'));
  root.append(screen);
}

export function renderEnd(root, state, handlers) {
  root.innerHTML = '';
  const won = state.winner === 'player';
  const screen = el('div', 'screen end-screen ' + (won ? 'won' : 'lost'));
  if (won) {
    const confetti = el('div', 'confetti');
    const glyphs = ['✦', '★', '◆', '●', '▲'];
    for (let i = 0; i < 46; i++) {
      const c = el('span', 'confetti-bit', glyphs[i % glyphs.length]);
      c.style.left = `${(i * 41.3) % 100}%`;
      c.style.animationDelay = `${(i % 12) * 0.22}s`;
      c.style.color = ['#ffd166', '#ff7a3c', '#3cb6ff', '#57d977', '#c792ff'][i % 5];
      confetti.append(c);
    }
    screen.append(confetti);
  }
  screen.append(el('div', 'end-glyph', won ? '☀' : '☾'));
  screen.append(el('h1', 'end-title', won ? 'VICTORY' : 'DEFEAT'));
  screen.append(el('p', 'end-sub', won
    ? 'The Warden bows beneath a falling star. The four wilds are yours — this time.'
    : 'The moon keeps its table. Shuffle, breathe, and duel the Warden again.'));

  const stats = el('div', 'end-stats');
  const rows = [
    ['Turns', String(state.turn)],
    ['Cards played', String(state.stats.played)],
    ['Resonances chained', String(state.stats.resonances)],
    ['Damage to the Warden', String(state.stats.damageDealt)],
    ['Your life left', String(Math.max(0, state.player.life))],
    ['Warden life left', String(Math.max(0, state.warden.life))],
  ];
  for (const [k, v] of rows) {
    const row = el('div', 'stat-row');
    row.append(el('span', '', k));
    row.append(el('strong', '', v));
    stats.append(row);
  }
  screen.append(stats);

  const again = el('button', 'start-btn', '↻  Duel Again');
  again.addEventListener('click', () => handlers.onRestart());
  screen.append(again);
  root.append(screen);
}
