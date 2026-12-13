// Card, relic and potion definitions for Emberbound.
// Effects are declarative data; combat.js interprets them, so new cards are one line each.

export const ICONS = {
  sword: '<path d="M14 3l7 7-9.5 9.5a2.1 2.1 0 0 1-3-3L18 7z" fill="currentColor"/><path d="M5 14l5 5-2.5 2.5L2 16zM3 21l-1-4 4 1z" fill="currentColor" opacity=".65"/>',
  shield: '<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" fill="currentColor"/><path d="M12 5l5 2v4c0 3.4-2.2 6.2-5 7.6C9.2 17.2 7 14.4 7 11V7z" fill="#fff" opacity=".28"/>',
  flame: '<path d="M12 2c1 4-4 6-4 10a4.5 4.5 0 0 0 9 0c0-2-1-3.5-2-5-.3 1.2-1 2-2 2.5C13.6 6.6 13 4 12 2z" fill="currentColor"/><path d="M12 22a6.5 6.5 0 0 1-6.5-6.5C5.5 11 9 8.5 10 5c2 2 3 3.6 3 5.5 1-.5 1.7-1.4 2-2.5 1.8 2 3.5 4.4 3.5 7.5A6.5 6.5 0 0 1 12 22z" fill="currentColor" opacity=".45"/>',
  leaf: '<path d="M20 4C10 4 4 10 4 20c10 0 16-6 16-16z" fill="currentColor"/><path d="M4 20C7 14 11 10 17 7" stroke="#fff" stroke-width="1.6" fill="none" opacity=".5"/>',
  bolt: '<path d="M13 2L4 14h6l-1 8 9-12h-6z" fill="currentColor"/>',
  moon: '<path d="M20 14A8.5 8.5 0 1 1 10 4a7 7 0 0 0 10 10z" fill="currentColor"/>',
  drop: '<path d="M12 2c3 5 7 8.6 7 13a7 7 0 1 1-14 0c0-4.4 4-8 7-13z" fill="currentColor"/>',
  eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" fill="currentColor"/><circle cx="12" cy="12" r="3.2" fill="#fff" opacity=".75"/>',
  fist: '<path d="M7 11V6a2 2 0 0 1 4 0V5a2 2 0 0 1 4 0v1a2 2 0 0 1 4 2v6a7 7 0 0 1-7 7h-1a7 7 0 0 1-7-7v-2a2 2 0 0 1 3-1z" fill="currentColor"/>',
  star: '<path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" fill="currentColor"/>',
  wind: '<path d="M3 8h10a3 3 0 1 0-3-3M2 12h14a3 3 0 1 1-3 3M4 16h7" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  heart: '<path d="M12 21s-8-4.9-8-11a4.6 4.6 0 0 1 8-3.2A4.6 4.6 0 0 1 20 10c0 6.1-8 11-8 11z" fill="currentColor"/>',
};

export function iconSvg(name, size = 44) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${ICONS[name] || ICONS.star}</svg>`;
}

// fx keys: dmg, hits, aoe, block, draw, energy, vuln, weak, poison, strength, dex,
// heal, thorns, regen, exhaust, selfDmg, gold
export const CARDS = {
  strike:      { name: 'Ember Strike', cost: 1, type: 'Attack', rarity: 'starter', icon: 'sword', hue: 18,  fx: { dmg: 6 }, up: { dmg: 9 } },
  guard:       { name: 'Ashen Guard', cost: 1, type: 'Skill', rarity: 'starter', icon: 'shield', hue: 210, fx: { block: 5 }, up: { block: 8 } },
  spark:       { name: 'Kindle Spark', cost: 0, type: 'Attack', rarity: 'starter', icon: 'flame', hue: 32, fx: { dmg: 3, draw: 1 }, up: { dmg: 5 } },
  cleave:      { name: 'Cinder Cleave', cost: 1, type: 'Attack', rarity: 'common', icon: 'sword', hue: 8, fx: { dmg: 5, aoe: true }, up: { dmg: 8 } },
  twin:        { name: 'Twin Fangs', cost: 1, type: 'Attack', rarity: 'common', icon: 'sword', hue: 350, fx: { dmg: 4, hits: 2 }, up: { dmg: 5 } },
  shove:       { name: 'Shield Shove', cost: 1, type: 'Attack', rarity: 'common', icon: 'shield', hue: 200, fx: { dmg: 5, block: 5 }, up: { dmg: 7, block: 7 } },
  venom:       { name: 'Venom Dart', cost: 1, type: 'Attack', rarity: 'common', icon: 'drop', hue: 130, fx: { dmg: 3, poison: 4 }, up: { poison: 7 } },
  expose:      { name: 'Expose Weakness', cost: 1, type: 'Skill', rarity: 'common', icon: 'eye', hue: 265, fx: { vuln: 2 }, up: { vuln: 3 } },
  sap:         { name: 'Sap Strength', cost: 1, type: 'Skill', rarity: 'common', icon: 'moon', hue: 240, fx: { weak: 2, block: 4 }, up: { weak: 3, block: 6 } },
  surge:       { name: 'Adrenal Surge', cost: 0, type: 'Skill', rarity: 'common', icon: 'bolt', hue: 48, fx: { energy: 1, exhaust: true }, up: { energy: 2 } },
  insight:     { name: 'Battle Insight', cost: 1, type: 'Skill', rarity: 'common', icon: 'eye', hue: 190, fx: { draw: 2 }, up: { draw: 3 } },
  ironwall:    { name: 'Iron Wall', cost: 2, type: 'Skill', rarity: 'common', icon: 'shield', hue: 220, fx: { block: 12 }, up: { block: 16 } },
  heavy:       { name: 'Meteor Blow', cost: 2, type: 'Attack', rarity: 'uncommon', icon: 'fist', hue: 14, fx: { dmg: 14 }, up: { dmg: 19 } },
  flurry:      { name: 'Flurry of Embers', cost: 2, type: 'Attack', rarity: 'uncommon', icon: 'wind', hue: 26, fx: { dmg: 3, hits: 4 }, up: { dmg: 4 } },
  plague:      { name: 'Plague Cloud', cost: 2, type: 'Skill', rarity: 'uncommon', icon: 'drop', hue: 110, fx: { poison: 5, aoe: true }, up: { poison: 8 } },
  warcry:      { name: 'War Cry', cost: 1, type: 'Power', rarity: 'uncommon', icon: 'flame', hue: 0, fx: { strength: 2 }, up: { strength: 3 } },
  footwork:    { name: 'Footwork', cost: 1, type: 'Power', rarity: 'uncommon', icon: 'wind', hue: 170, fx: { dex: 2 }, up: { dex: 3 } },
  thornmail:   { name: 'Thornmail', cost: 1, type: 'Power', rarity: 'uncommon', icon: 'leaf', hue: 140, fx: { thorns: 3 }, up: { thorns: 5 } },
  secondwind:  { name: 'Second Wind', cost: 1, type: 'Skill', rarity: 'uncommon', icon: 'heart', hue: 340, fx: { heal: 6, exhaust: true }, up: { heal: 10 } },
  bloodpact:   { name: 'Blood Pact', cost: 0, type: 'Skill', rarity: 'uncommon', icon: 'drop', hue: 355, fx: { selfDmg: 3, energy: 2, draw: 1 }, up: { selfDmg: 2, draw: 2 } },
  whirlwind:   { name: 'Ember Whirlwind', cost: 2, type: 'Attack', rarity: 'rare', icon: 'wind', hue: 22, fx: { dmg: 9, aoe: true, vuln: 1 }, up: { dmg: 12 } },
  execution:   { name: 'Execution', cost: 2, type: 'Attack', rarity: 'rare', icon: 'sword', hue: 280, fx: { dmg: 18, weak: 2 }, up: { dmg: 24 } },
  phoenix:     { name: 'Phoenix Heart', cost: 2, type: 'Power', rarity: 'rare', icon: 'heart', hue: 36, fx: { regen: 3, heal: 4 }, up: { regen: 4, heal: 7 } },
  avalanche:   { name: 'Avalanche', cost: 3, type: 'Attack', rarity: 'rare', icon: 'star', hue: 205, fx: { dmg: 11, hits: 2, aoe: true }, up: { dmg: 14 } },
  meditation:  { name: 'Deep Meditation', cost: 1, type: 'Skill', rarity: 'rare', icon: 'moon', hue: 255, fx: { draw: 3, energy: 1, exhaust: true }, up: { draw: 4 } },
  bastion:     { name: 'Bastion Stance', cost: 2, type: 'Skill', rarity: 'rare', icon: 'shield', hue: 230, fx: { block: 10, dex: 1, draw: 1 }, up: { block: 14, draw: 2 } },
};

export const STARTER_DECK = ['strike', 'strike', 'strike', 'strike', 'strike',
  'guard', 'guard', 'guard', 'guard', 'spark'];

export function cardDef(id) { return CARDS[id]; }

export function cardFx(card) {
  const def = CARDS[card.id];
  return card.up ? { ...def.fx, ...def.up } : { ...def.fx };
}

export function cardText(card) {
  const fx = cardFx(card);
  const parts = [];
  if (fx.selfDmg) parts.push(`Lose ${fx.selfDmg} HP.`);
  if (fx.dmg) parts.push(`Deal ${fx.dmg}${fx.hits > 1 ? ` damage ${fx.hits} times` : ' damage'}${fx.aoe ? ' to ALL enemies' : ''}.`);
  if (fx.block) parts.push(`Gain ${fx.block} Block.`);
  if (fx.poison) parts.push(`Apply ${fx.poison} Poison${fx.aoe && !fx.dmg ? ' to ALL enemies' : ''}.`);
  if (fx.vuln) parts.push(`Apply ${fx.vuln} Vulnerable${fx.aoe ? ' to ALL' : ''}.`);
  if (fx.weak) parts.push(`Apply ${fx.weak} Weak.`);
  if (fx.strength) parts.push(`Gain ${fx.strength} Strength.`);
  if (fx.dex) parts.push(`Gain ${fx.dex} Dexterity.`);
  if (fx.thorns) parts.push(`Gain ${fx.thorns} Thorns.`);
  if (fx.regen) parts.push(`Gain ${fx.regen} Regen.`);
  if (fx.heal) parts.push(`Heal ${fx.heal} HP.`);
  if (fx.energy) parts.push(`Gain ${fx.energy} Energy.`);
  if (fx.draw) parts.push(`Draw ${fx.draw} card${fx.draw > 1 ? 's' : ''}.`);
  if (fx.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

export function needsTarget(card) {
  const fx = cardFx(card);
  return !fx.aoe && Boolean(fx.dmg || fx.poison || fx.vuln || fx.weak);
}

export const RELICS = {
  emberheart: { name: 'Ember Heart', icon: 'heart', hue: 10, text: 'Max HP +10. Heal 10 now.' },
  warbanner:  { name: 'War Banner', icon: 'flame', hue: 0, text: 'Start each combat with 1 Strength.' },
  aegis:      { name: 'Aegis Charm', icon: 'shield', hue: 215, text: 'Start each combat with 8 Block.' },
  swiftboots: { name: 'Swift Boots', icon: 'wind', hue: 175, text: 'Draw 1 extra card on turn 1.' },
  coinpurse:  { name: 'Coin Purse', icon: 'star', hue: 45, text: 'Gain 40% more gold from battles.' },
  bloodstone: { name: 'Bloodstone', icon: 'drop', hue: 350, text: 'Heal 3 HP after each battle.' },
  thorncrown: { name: 'Thorn Crown', icon: 'leaf', hue: 130, text: 'Start each combat with 2 Thorns.' },
  hourglass:  { name: 'Ember Hourglass', icon: 'bolt', hue: 40, text: 'Gain 1 Energy on turn 1.' },
  whetstone:  { name: 'Whetstone', icon: 'sword', hue: 200, text: 'Your first Attack each combat deals +4 damage.' },
};

export const POTIONS = {
  heal:   { name: 'Healing Draught', icon: 'heart', hue: 340, text: 'Heal 14 HP.' },
  energy: { name: 'Energy Tonic', icon: 'bolt', hue: 48, text: 'Gain 2 Energy.' },
  fire:   { name: 'Fire Flask', icon: 'flame', hue: 18, text: 'Deal 12 damage to ALL enemies.' },
  guard:  { name: 'Stone Skin', icon: 'shield', hue: 215, text: 'Gain 14 Block.' },
};
