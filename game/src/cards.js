// Starfall Duel card pool: four wilds, each with its own colour, glyph and
// way of winning. Every card is original to this game.

export const ELEMENTS = {
  ember: { name: 'Ember', glyph: '◆', hue: '#ff7a3c', deep: '#7a2408', soft: '#ffd9c2' },
  tide:  { name: 'Tide',  glyph: '●', hue: '#3cb6ff', deep: '#0a3d63', soft: '#cdeeff' },
  grove: { name: 'Grove', glyph: '▲', hue: '#57d977', deep: '#14532a', soft: '#d8f7df' },
  star:  { name: 'Star',  glyph: '★', hue: '#c792ff', deep: '#3d1a63', soft: '#ecdfff' },
};

// kind: 'beast' takes a board slot and fights; 'spell' resolves at once.
// effect keys are interpreted by engine.js: burn, heal, shield, draw,
// stun, rally, splash, mend-all, surge.
export const CARD_POOL = [
  // Ember — fast, hot, trades life for tempo.
  { id: 'ember-fox',    name: 'Ember Fox',     element: 'ember', kind: 'beast', cost: 1, atk: 2, hp: 1, text: 'Swift. Can attack at once.', swift: true },
  { id: 'cinder-imp',   name: 'Cinder Imp',    element: 'ember', kind: 'beast', cost: 2, atk: 3, hp: 2, text: 'Arrival: deal 1 to the foe.' , arrival: { burn: 1 } },
  { id: 'magma-boar',   name: 'Magma Boar',    element: 'ember', kind: 'beast', cost: 3, atk: 4, hp: 3, text: 'A wall of cooling stone and spite.' },
  { id: 'ash-phoenix',  name: 'Ash Phoenix',   element: 'ember', kind: 'beast', cost: 5, atk: 5, hp: 5, text: 'Arrival: deal 2 to every enemy beast.', arrival: { splash: 2 } },
  { id: 'kindle',       name: 'Kindle',        element: 'ember', kind: 'spell', cost: 1, text: 'Deal 2 damage to the foe.', effect: { burn: 2 } },
  { id: 'wildfire',     name: 'Wildfire',      element: 'ember', kind: 'spell', cost: 4, text: 'Deal 3 to every enemy beast.', effect: { splash: 3 } },

  // Tide — shields, healing, patience.
  { id: 'tide-turtle',  name: 'Tide Turtle',   element: 'tide', kind: 'beast', cost: 2, atk: 1, hp: 5, text: 'Guard. Enemies must strike it first.', guard: true },
  { id: 'reef-serpent', name: 'Reef Serpent',  element: 'tide', kind: 'beast', cost: 3, atk: 3, hp: 4, text: 'Arrival: gain 3 shield.', arrival: { shield: 3 } },
  { id: 'mist-heron',   name: 'Mist Heron',    element: 'tide', kind: 'beast', cost: 4, atk: 4, hp: 5, text: 'Arrival: heal yourself for 3.', arrival: { heal: 3 } },
  { id: 'leviathan',    name: 'Pale Leviathan',element: 'tide', kind: 'beast', cost: 6, atk: 7, hp: 8, text: 'Guard. The deep remembers every debt.', guard: true },
  { id: 'undertow',     name: 'Undertow',      element: 'tide', kind: 'spell', cost: 2, text: 'Stun the strongest enemy beast.', effect: { stun: 1 } },
  { id: 'spring-rain',  name: 'Spring Rain',   element: 'tide', kind: 'spell', cost: 3, text: 'Heal 5 and draw a card.', effect: { heal: 5, draw: 1 } },

  // Grove — growth, numbers, rallying the pack.
  { id: 'sprout-sprite',name: 'Sprout Sprite', element: 'grove', kind: 'beast', cost: 1, atk: 1, hp: 2, text: 'Arrival: draw a card.', arrival: { draw: 1 } },
  { id: 'thorn-wolf',   name: 'Thorn Wolf',    element: 'grove', kind: 'beast', cost: 2, atk: 2, hp: 3, text: 'Swift. Can attack at once.', swift: true },
  { id: 'briar-bear',   name: 'Briar Bear',    element: 'grove', kind: 'beast', cost: 4, atk: 4, hp: 6, text: 'Guard. Enemies must strike it first.', guard: true },
  { id: 'elder-treant', name: 'Elder Treant',  element: 'grove', kind: 'beast', cost: 6, atk: 6, hp: 9, text: 'Arrival: heal your beasts for 3.', arrival: { mendAll: 3 } },
  { id: 'rally-horns',  name: 'Rally Horns',   element: 'grove', kind: 'spell', cost: 2, text: 'Your beasts get +1 attack.', effect: { rally: 1 } },
  { id: 'overgrowth',   name: 'Overgrowth',    element: 'grove', kind: 'spell', cost: 3, text: 'Draw 2 cards.', effect: { draw: 2 } },

  // Star — foresight, energy, strange angles.
  { id: 'comet-cat',    name: 'Comet Cat',     element: 'star', kind: 'beast', cost: 2, atk: 3, hp: 2, text: 'Swift. Can attack at once.', swift: true },
  { id: 'oracle-owl',   name: 'Oracle Owl',    element: 'star', kind: 'beast', cost: 3, atk: 2, hp: 4, text: 'Arrival: draw a card.', arrival: { draw: 1 } },
  { id: 'void-stag',    name: 'Void Stag',     element: 'star', kind: 'beast', cost: 5, atk: 6, hp: 5, text: 'Arrival: stun the strongest enemy.', arrival: { stun: 1 } },
  { id: 'nova-dragon',  name: 'Nova Dragon',   element: 'star', kind: 'beast', cost: 7, atk: 8, hp: 8, text: 'Arrival: deal 3 to the foe.', arrival: { burn: 3 } },
  { id: 'star-surge',   name: 'Star Surge',    element: 'star', kind: 'spell', cost: 0, text: 'Gain 2 energy this turn.', effect: { surge: 2 } },
  { id: 'fate-twist',   name: 'Fate Twist',    element: 'star', kind: 'spell', cost: 2, text: 'Deal 2 to the foe, draw a card.', effect: { burn: 2, draw: 1 } },
];

const byId = new Map(CARD_POOL.map((c) => [c.id, c]));
export function cardById(id) { return byId.get(id); }

// A 24-card duelling deck: two copies of every card of two wilds, so a
// hand often holds a resonance pair but never only one plan.
export function buildDeck(rng, wilds) {
  const ids = [];
  for (const card of CARD_POOL) {
    if (wilds.includes(card.element)) ids.push(card.id, card.id);
  }
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

// The Warden leans ember/star: hotter, faster, readable.
export const PLAYER_WILDS = ['grove', 'tide', 'ember', 'star'];
export const WARDEN_WILDS = ['ember', 'star', 'grove', 'tide'];

export function playerDeck(rng) {
  // One of each wild's cheap cards plus pairs of the rest keeps hands varied.
  const ids = [];
  for (const card of CARD_POOL) ids.push(card.id);
  return shuffle(ids, rng);
}

export function wardenDeck(rng) {
  const ids = [];
  for (const card of CARD_POOL) {
    ids.push(card.id);
    if (card.element === 'ember' || card.element === 'star') ids.push(card.id);
  }
  return shuffle(ids.slice(0, 26), rng);
}

function shuffle(ids, rng) {
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}
