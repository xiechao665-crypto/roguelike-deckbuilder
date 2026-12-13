// Emberbound — a roguelike deckbuilder. Climb 8 rows of rooms, build a deck
// from card rewards, spend gold, rest, and face Vorath, the Ashen King.

import { CARDS, RELICS, POTIONS, STARTER_DECK, cardFx, needsTarget, iconSvg } from './cards.js';
import { ENEMIES, encounterFor, enemyArt, intentLabel, intentIcon } from './enemies.js';
import { mulberry32, generateMap, nodeById, reachableIds, NODE_META } from './mapgen.js';
import { shuffle, modifiedDamage, applyDamage, gainBlock, decayStatuses, tickPoison, heal, chooseIntent, drawCards } from './combat.js';
import { cardHtml, badgeRow, hpBar, heroArt, topBar, embers, esc } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const app = document.getElementById('app');
const overlay = document.getElementById('overlay');
const floaters = document.getElementById('floaters');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
if (SHOT) document.body.classList.add('shot');

let run = null;          // persistent run state: hp, gold, deck, relics, map
let screen = 'title';    // title | map | combat | reward | shop | rest | event | win | lose
let combat = null;       // per-fight state
let reward = null;
let shop = null;
let eventState = null;
let overlayMode = null;  // deck | upgrade | remove
let selected = -1;       // hand index awaiting a target
let busy = false;        // true while enemies act / animations resolve

const sleep = (ms) => new Promise((r) => setTimeout(r, SHOT ? 0 : ms));
const aliveEnemies = () => combat.enemies.filter((e) => e.hp > 0);
const hasRelic = (id) => run.relics.includes(id);

function announce(text) { statusEl.textContent = text; }

function newRun(seed) {
  const rng = mulberry32(seed);
  run = {
    seed, rng, hp: 72, maxHp: 72, gold: 60, floor: 1,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: [], potions: [null, null, null],
    map: generateMap(rng), currentNodeId: null,
    kills: 0, cardsPlayed: 0, turns: 0, goldEarned: 0,
  };
  combat = null; reward = null; shop = null; eventState = null; selected = -1; busy = false;
}

function randomCardId(rareBoost = 0) {
  const pool = Object.entries(CARDS).filter(([, d]) => d.rarity !== 'starter');
  const weights = { common: 62, uncommon: 30, rare: 8 + rareBoost };
  let total = 0;
  for (const [, d] of pool) total += weights[d.rarity];
  let roll = run.rng() * total;
  for (const [id, d] of pool) { roll -= weights[d.rarity]; if (roll <= 0) return id; }
  return pool[0][0];
}

function randomRelicId() {
  const pool = Object.keys(RELICS).filter((id) => !hasRelic(id));
  return pool.length ? pool[Math.floor(run.rng() * pool.length)] : null;
}

function gainRelic(id) {
  if (!id || hasRelic(id)) return;
  run.relics.push(id);
  if (id === 'emberheart') { run.maxHp += 10; run.hp = Math.min(run.maxHp, run.hp + 10); }
}

function gainPotion(id) {
  const slot = run.potions.indexOf(null);
  if (slot === -1) return false;
  run.potions[slot] = id;
  return true;
}

// ---------------- combat setup ----------------

function makeEnemy(id, row) {
  const def = ENEMIES[id];
  const hp = def.hp[0] + Math.floor(run.rng() * (def.hp[1] - def.hp[0] + 1)) + (id === 'boss' ? 0 : Math.floor(row / 3));
  return {
    id, name: def.name, kind: def.kind, hue: def.hue, scale: def.scale,
    hp, maxHp: hp, block: 0, strength: 0, weak: 0, vuln: 0, poison: 0, thorns: 0,
    intent: null, lastKind: null, moves: def.moves,
  };
}

function startCombat(node) {
  const ids = encounterFor(node.type, node.row, run.rng);
  combat = {
    nodeType: node.type, row: node.row, turn: 0, energy: 3, maxEnergy: 3,
    hero: {
      hp: run.hp, maxHp: run.maxHp, block: 0,
      strength: hasRelic('warbanner') ? 1 : 0, dex: 0, weak: 0, vuln: 0,
      thorns: hasRelic('thorncrown') ? 2 : 0, regen: 0, poison: 0,
    },
    enemies: ids.map((id) => makeEnemy(id, node.row)),
    piles: { draw: shuffle(run.deck.map((c) => ({ ...c })), run.rng), hand: [], discard: [], exhaust: [] },
    firstAttackUsed: false,
  };
  for (const enemy of combat.enemies) {
    enemy.intent = chooseIntent(enemy.moves, 1, run.rng, null);
  }
  screen = 'combat';
  startHeroTurn(true);
  announce(`Combat against ${combat.enemies.map((e) => e.name).join(' and ')}.`);
}

function startHeroTurn(first = false) {
  combat.turn += 1;
  run.turns += 1;
  const hero = combat.hero;
  hero.block = first && hasRelic('aegis') ? 8 : 0;
  combat.energy = combat.maxEnergy + (first && hasRelic('hourglass') ? 1 : 0);
  if (hero.regen > 0) heal(hero, hero.regen);
  drawCards(combat.piles, 5 + (first && hasRelic('swiftboots') ? 1 : 0), run.rng);
  selected = -1;
  render();
}

function syncHeroHp() { run.hp = Math.max(0, combat.hero.hp); }

function spawnFloater(text, el, cls = '') {
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const div = document.createElement('div');
  div.className = `floater ${cls}`;
  div.textContent = text;
  div.style.left = `${rect.left + rect.width / 2 + (Math.random() * 36 - 18)}px`;
  div.style.top = `${rect.top + rect.height * 0.32}px`;
  floaters.appendChild(div);
  setTimeout(() => div.remove(), 1150);
}

function enemyEl(index) { return app.querySelector(`[data-enemy="${index}"]`); }
function heroEl() { return app.querySelector('.hero-side'); }

function showBanner(text) {
  const div = document.createElement('div');
  div.className = 'big-banner';
  div.textContent = text;
  document.body.appendChild(div);
  setTimeout(() => div.remove(), 1450);
}

// ---------------- playing cards ----------------

async function playCard(handIndex, targetIndex) {
  if (busy || screen !== 'combat') return;
  const card = combat.piles.hand[handIndex];
  if (!card) return;
  const def = CARDS[card.id];
  if (def.cost > combat.energy) { announce('Not enough Energy.'); return; }
  if (needsTarget(card) && aliveEnemies().length > 1 && targetIndex === undefined) {
    selected = selected === handIndex ? -1 : handIndex;
    sfx.click();
    render();
    return;
  }
  busy = true;
  selected = -1;
  combat.energy -= def.cost;
  combat.piles.hand.splice(handIndex, 1);
  run.cardsPlayed += 1;
  sfx.playCard();
  const fx = cardFx(card);
  const hero = combat.hero;
  if (fx.selfDmg) { hero.hp = Math.max(1, hero.hp - fx.selfDmg); spawnFloater(`-${fx.selfDmg}`, heroEl()); }
  if (fx.strength) hero.strength += fx.strength;
  if (fx.dex) hero.dex += fx.dex;
  if (fx.thorns) hero.thorns += fx.thorns;
  if (fx.regen) hero.regen += fx.regen;
  if (fx.block) { const gained = gainBlock(hero, fx.block); spawnFloater(`Block +${gained}`, heroEl(), 'blocked'); sfx.block(); }
  if (fx.heal) { const healed = heal(hero, fx.heal); spawnFloater(`+${healed} HP`, heroEl(), 'heal'); }
  if (fx.energy) combat.energy += fx.energy;

  const targets = fx.aoe ? aliveEnemies()
    : needsTarget(card) ? [combat.enemies[targetIndex ?? combat.enemies.findIndex((e) => e.hp > 0)]]
    : [];
  if (fx.dmg) {
    const hits = fx.hits || 1;
    for (let hit = 0; hit < hits; hit++) {
      for (const enemy of targets) {
        if (enemy.hp <= 0) continue;
        let base = fx.dmg;
        if (hasRelic('whetstone') && !combat.firstAttackUsed) { base += 4; combat.firstAttackUsed = true; }
        const result = applyDamage(enemy, modifiedDamage(base, hero, enemy));
        const el = enemyEl(combat.enemies.indexOf(enemy));
        if (el) { el.classList.add('hit'); spawnFloater(result.dealt > 0 ? `-${result.dealt}` : 'Blocked', el, result.dealt > 0 ? '' : 'blocked'); }
        sfx.hit();
        if (result.killed) { run.kills += 1; sfx.death(); }
      }
      render();
      await sleep(210);
    }
  }
  for (const enemy of targets) {
    if (enemy.hp <= 0) continue;
    if (fx.poison) enemy.poison += fx.poison;
    if (fx.vuln) enemy.vuln += fx.vuln;
    if (fx.weak) enemy.weak += fx.weak;
  }
  if (fx.draw) drawCards(combat.piles, fx.draw, run.rng);
  (fx.exhaust ? combat.piles.exhaust : combat.piles.discard).push(card);
  syncHeroHp();
  busy = false;
  if (aliveEnemies().length === 0) { await victory(); return; }
  render();
}

async function usePotion(slot) {
  if (busy || screen !== 'combat') return;
  const id = run.potions[slot];
  if (!id) return;
  run.potions[slot] = null;
  const hero = combat.hero;
  if (id === 'heal') { const h = heal(hero, 14); spawnFloater(`+${h} HP`, heroEl(), 'heal'); }
  if (id === 'energy') combat.energy += 2;
  if (id === 'guard') { const b = gainBlock(hero, 14); spawnFloater(`Block +${b}`, heroEl(), 'blocked'); }
  if (id === 'fire') {
    for (const enemy of aliveEnemies()) {
      const result = applyDamage(enemy, 12);
      const el = enemyEl(combat.enemies.indexOf(enemy));
      if (el) spawnFloater(`-${result.dealt}`, el);
      if (result.killed) run.kills += 1;
    }
    sfx.hit();
  }
  syncHeroHp();
  if (aliveEnemies().length === 0) { await victory(); return; }
  render();
}

async function endTurn() {
  if (busy || screen !== 'combat') return;
  busy = true;
  selected = -1;
  combat.piles.discard.push(...combat.piles.hand);
  combat.piles.hand = [];
  if (combat.hero.weak > 0) combat.hero.weak -= 1;
  render();
  await sleep(320);

  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0) continue;
    enemy.block = 0;
    const poisoned = tickPoison(enemy);
    if (poisoned > 0) {
      spawnFloater(`Poison -${poisoned}`, enemyEl(combat.enemies.indexOf(enemy)), 'poison');
      if (enemy.hp <= 0) { run.kills += 1; sfx.death(); }
      render();
      await sleep(380);
      if (aliveEnemies().length === 0) { busy = false; await victory(); return; }
      if (enemy.hp <= 0) continue;
    }
    const intent = enemy.intent;
    enemy.lastKind = intent.k;
    if (intent.k === 'attack') {
      const hits = intent.hits || 1;
      for (let hit = 0; hit < hits; hit++) {
        const result = applyDamage(combat.hero, modifiedDamage(intent.dmg, enemy, combat.hero));
        const el = heroEl();
        if (el) { el.classList.add('hit'); spawnFloater(result.dealt > 0 ? `-${result.dealt}` : 'Blocked', el, result.dealt > 0 ? '' : 'blocked'); }
        if (result.dealt > 0) sfx.hurt(); else sfx.block();
        if (combat.hero.thorns > 0 && enemy.hp > 0) {
          const thorn = applyDamage(enemy, combat.hero.thorns);
          spawnFloater(`Thorns -${thorn.dealt}`, enemyEl(combat.enemies.indexOf(enemy)), 'poison');
          if (thorn.killed) run.kills += 1;
        }
        syncHeroHp();
        render();
        await sleep(330);
        if (combat.hero.hp <= 0) { busy = false; defeat(); return; }
      }
    } else if (intent.k === 'defend') {
      enemy.block += intent.block;
      spawnFloater(`Block +${intent.block}`, enemyEl(combat.enemies.indexOf(enemy)), 'blocked');
      sfx.block();
    } else if (intent.k === 'buff') {
      enemy.strength += intent.strength;
      spawnFloater(`Strength +${intent.strength}`, enemyEl(combat.enemies.indexOf(enemy)), 'info');
    } else if (intent.k === 'debuff') {
      if (intent.weak) combat.hero.weak += intent.weak;
      if (intent.vuln) combat.hero.vuln += intent.vuln;
      spawnFloater(intent.weak ? `Weak +${intent.weak}` : `Vulnerable +${intent.vuln}`, heroEl(), 'info');
    }
    decayStatuses(enemy);
    enemy.intent = chooseIntent(enemy.moves, combat.turn + 1, run.rng, enemy.lastKind);
    render();
    await sleep(360);
    if (aliveEnemies().length === 0) { busy = false; await victory(); return; }
  }
  if (combat.hero.vuln > 0) combat.hero.vuln -= 1;
  busy = false;
  startHeroTurn();
}

async function victory() {
  syncHeroHp();
  const nodeType = combat.nodeType;
  combat = null;
  if (nodeType === 'boss') {
    screen = 'win';
    sfx.win();
    render();
    return;
  }
  let gold = nodeType === 'elite' ? 32 + Math.floor(run.rng() * 16) : 13 + Math.floor(run.rng() * 13);
  if (hasRelic('coinpurse')) gold = Math.round(gold * 1.4);
  run.gold += gold;
  run.goldEarned += gold;
  if (hasRelic('bloodstone')) run.hp = Math.min(run.maxHp, run.hp + 3);
  const choices = [];
  while (choices.length < 3) {
    const id = randomCardId(nodeType === 'elite' ? 14 : 0);
    if (!choices.includes(id)) choices.push(id);
  }
  reward = {
    gold,
    choices: choices.map((id) => ({ id, up: false })),
    relic: nodeType === 'elite' ? randomRelicId() : null,
    potion: run.rng() < 0.38 ? Object.keys(POTIONS)[Math.floor(run.rng() * 4)] : null,
    elite: nodeType === 'elite',
  };
  if (reward.relic) gainRelic(reward.relic);
  if (reward.potion && !gainPotion(reward.potion)) reward.potion = null;
  screen = 'reward';
  sfx.reward();
  showBanner(nodeType === 'elite' ? 'ELITE SLAIN' : 'VICTORY');
  render();
}

function defeat() {
  syncHeroHp();
  screen = 'lose';
  sfx.death();
  render();
}

// ---------------- map, shop, rest, events ----------------

function enterNode(node) {
  node.done = true;
  run.currentNodeId = node.id;
  run.floor = node.row + 1;
  sfx.click();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(node);
  } else if (node.type === 'shop') {
    openShop();
  } else if (node.type === 'rest') {
    screen = 'rest';
    render();
  } else {
    openEvent();
  }
}

function backToMap() {
  screen = 'map';
  reward = null; shop = null; eventState = null;
  render();
}

const CARD_PRICES = { common: 48, uncommon: 78, rare: 135, starter: 40 };

function openShop() {
  const cards = [];
  while (cards.length < 4) {
    const id = randomCardId(6);
    if (!cards.some((c) => c.id === id)) {
      cards.push({ id, up: false, price: CARD_PRICES[CARDS[id].rarity] + Math.floor(run.rng() * 15) - 7, sold: false });
    }
  }
  shop = {
    cards,
    relic: randomRelicId(), relicPrice: 155, relicSold: false,
    potion: Object.keys(POTIONS)[Math.floor(run.rng() * 4)], potionPrice: 52, potionSold: false,
    removePrice: 75, removeUsed: false,
  };
  screen = 'shop';
  render();
}

const EVENTS = [
  {
    title: 'The Ember Shrine', icon: 'flame', hue: 20,
    text: 'A shrine of banked coals hums in the dark. The warmth feels like a held breath.',
    choices: [
      { label: 'Pray at the coals', desc: 'Heal 14 HP.', fx: { heal: 14 } },
      { label: 'Offer 45 gold', desc: 'The shrine answers with a relic.', fx: { gold: -45, relic: true }, needGold: 45 },
      { label: 'Walk away', desc: 'The coals dim behind you.', fx: {} },
    ],
  },
  {
    title: 'The Wandering Smith', icon: 'sword', hue: 200,
    text: 'A smith with soot-black hands has set up her anvil between two broken pillars.',
    choices: [
      { label: 'Sharpen a card (60 gold)', desc: 'Upgrade a random card in your deck.', fx: { gold: -60, upgradeRandom: true }, needGold: 60 },
      { label: 'Melt a card down (35 gold)', desc: 'Remove a random card from your deck.', fx: { gold: -35, removeRandom: true }, needGold: 35 },
      { label: 'Leave her to her work', desc: 'She nods and keeps hammering.', fx: {} },
    ],
  },
  {
    title: 'The Cursed Chest', icon: 'eye', hue: 275,
    text: 'Gold glints through the chest\'s teeth. Something inside is breathing slowly.',
    choices: [
      { label: 'Pry it open', desc: 'Gain 95 gold. Lose 8 HP to the curse.', fx: { gold: 95, hp: -8 } },
      { label: 'Take only the loose coins', desc: 'Gain 30 gold, safely.', fx: { gold: 30 } },
      { label: 'Leave it breathing', desc: 'Not every treasure is worth it.', fx: {} },
    ],
  },
  {
    title: 'The Still Fountain', icon: 'drop', hue: 195,
    text: 'Water so clear it looks like held light. Your reflection looks braver than you feel.',
    choices: [
      { label: 'Drink deeply', desc: 'Heal 20 HP.', fx: { heal: 20 } },
      { label: 'Bottle the water', desc: 'Gain a random potion.', fx: { potion: true } },
      { label: 'Train by the fountain', desc: 'Max HP +5.', fx: { maxHp: 5 } },
    ],
  },
];

function openEvent() {
  eventState = { event: EVENTS[Math.floor(run.rng() * EVENTS.length)], result: null };
  screen = 'event';
  render();
}

function applyEventChoice(choice) {
  const fx = choice.fx;
  const notes = [];
  if (fx.gold) { run.gold = Math.max(0, run.gold + fx.gold); if (fx.gold > 0) { run.goldEarned += fx.gold; sfx.coin(); } notes.push(`${fx.gold > 0 ? '+' : ''}${fx.gold} gold`); }
  if (fx.heal) { const h = Math.min(run.maxHp - run.hp, fx.heal); run.hp += h; notes.push(`healed ${h} HP`); }
  if (fx.hp) { run.hp = Math.max(1, run.hp + fx.hp); notes.push(`${fx.hp} HP`); }
  if (fx.maxHp) { run.maxHp += fx.maxHp; run.hp += fx.maxHp; notes.push(`Max HP +${fx.maxHp}`); }
  if (fx.relic) { const id = randomRelicId(); if (id) { gainRelic(id); notes.push(`gained ${RELICS[id].name}`); } else notes.push('the shrine had nothing left to give'); }
  if (fx.potion) { const id = Object.keys(POTIONS)[Math.floor(run.rng() * 4)]; notes.push(gainPotion(id) ? `gained ${POTIONS[id].name}` : 'your potion belt is full'); }
  if (fx.upgradeRandom) {
    const pool = run.deck.filter((c) => !c.up);
    if (pool.length) { const card = pool[Math.floor(run.rng() * pool.length)]; card.up = true; notes.push(`upgraded ${CARDS[card.id].name}`); }
  }
  if (fx.removeRandom && run.deck.length > 5) {
    const index = Math.floor(run.rng() * run.deck.length);
    notes.push(`removed ${CARDS[run.deck[index].id].name}`);
    run.deck.splice(index, 1);
  }
  eventState.result = notes.length ? `You ${notes.join(', ')}.` : 'Nothing happens. The climb continues.';
  sfx.reward();
  render();
}

// ---------------- screens ----------------

function titleScreen() {
  return `<div class="stage">${embers(34)}
    <div class="title-wrap">
      <div class="game-sub">A roguelike deckbuilder</div>
      <h1 class="game-title">EMBERBOUND</h1>
      <p class="title-blurb">Climb eight rows of ash and ember with a deck you build as you go.
      Read each enemy's intent, spend your Energy wisely, and face <b>Vorath, the Ashen King</b> at the top.
      Die, and the mountain keeps your cards.</p>
      <button type="button" class="big-btn" data-action="start">Begin the Climb</button>
      <div class="howto">
        <div><b>1 · BUILD YOUR DECK</b>Win battles to draft 1 of 3 cards. Elites drop relics, shops sell power, rest sites heal or upgrade.</div>
        <div><b>2 · READ INTENTS</b>Every enemy telegraphs its next move. Block the big hits, exploit Vulnerable, stack Poison and Strength.</div>
        <div><b>3 · CHOOSE YOUR PATH</b>Pick your route up the map: elites for glory, rest sites to survive, mystery rooms for strange bargains.</div>
      </div>
      <p class="screen-hint">Mouse: click cards and targets · Keys 1-9 play cards · E ends your turn</p>
    </div>
  </div>`;
}

function mapScreen() {
  const available = new Set(reachableIds(run.map, run.currentNodeId));
  const pos = (node) => {
    const rowLength = run.map[node.row].length;
    return { x: ((node.col + 1) / (rowLength + 1)) * 100, y: 94.5 - node.row * 10.5 };
  };
  let lines = '';
  for (const row of run.map) for (const node of row) {
    const a = pos(node);
    for (const nextId of node.next) {
      const b = pos(nodeById(run.map, nextId));
      const traveled = node.done && nodeById(run.map, nextId).done;
      lines += `<line x1="${a.x * 10}" y1="${a.y * 6.2}" x2="${b.x * 10}" y2="${b.y * 6.2}"
        stroke="${traveled ? '#ffb03a' : '#6b5a86'}" stroke-width="${traveled ? 4 : 2.5}"
        stroke-dasharray="${traveled ? '0' : '7 7'}" opacity="${traveled ? 0.95 : 0.55}"/>`;
    }
  }
  let nodes = '';
  for (const row of run.map) for (const node of row) {
    const meta = NODE_META[node.type];
    const p = pos(node);
    const classes = ['map-node'];
    if (node.type === 'boss') classes.push('boss');
    if (node.done) classes.push('done');
    if (available.has(node.id)) classes.push('available');
    nodes += `<button type="button" class="${classes.join(' ')}" data-action="node" data-id="${node.id}"
      ${available.has(node.id) ? '' : 'disabled'} style="left:${p.x}%;top:${p.y}%;color:hsl(${meta.hue} 85% ${available.has(node.id) ? 76 : 64}%)"
      aria-label="${meta.label} on floor ${node.row + 1}">
      ${iconSvg(meta.icon, node.type === 'boss' ? 38 : 27)}
      <span class="node-label">${meta.label}</span></button>`;
  }
  return `<div class="stage">${embers()}${topBar(run, screen)}
    <div class="map-wrap">
      <h2 class="screen-title">THE ASHEN SPIRE</h2>
      <p class="screen-hint">${run.currentNodeId ? 'Choose your next room — the glowing paths are open.' : 'Choose your first room. Every path ends at the Ashen King.'}</p>
      <div class="map-board">
        <svg class="map-lines" viewBox="0 0 1000 620" preserveAspectRatio="none">${lines}</svg>
        ${nodes}
      </div>
    </div>
  </div>`;
}

function combatScreen() {
  const hero = combat.hero;
  const foes = combat.enemies.map((enemy, index) => {
    if (enemy.hp <= 0) return '';
    const intent = enemy.intent;
    const targetable = selected >= 0;
    const size = Math.round(150 * enemy.scale);
    return `<div class="foe ${targetable ? 'targetable' : ''}" data-enemy="${index}" data-action="enemy" data-index="${index}">
      <div class="intent ${intent.k}">${iconSvg(intentIcon(intent), 19)} ${esc(intentLabel(intent, enemy.strength))}</div>
      <div class="enemy-art" style="width:${size}px">${enemyArt(enemy.kind, enemy.hue)}</div>
      <div class="foe-name">${esc(enemy.name)}</div>
      ${hpBar(enemy, Math.max(150, size))}
      ${badgeRow(enemy)}
    </div>`;
  }).join('');
  const hand = combat.piles.hand.map((card, index) => {
    const mid = (combat.piles.hand.length - 1) / 2;
    const rot = (index - mid) * 4.5;
    const lift = Math.abs(index - mid) * 5;
    return cardHtml(card, {
      index, rot, lift, keyHint: index + 1,
      unplayable: CARDS[card.id].cost > combat.energy,
      selected: selected === index,
    });
  }).join('');
  const hint = selected >= 0
    ? `<span class="target-hint">Choose a target for ${esc(CARDS[combat.piles.hand[selected].id].name)} (Esc to cancel)</span>`
    : `<span class="turn-banner">Turn ${combat.turn} · ${combat.nodeType === 'boss' ? 'THE FINAL BATTLE' : combat.nodeType === 'elite' ? 'Elite battle' : 'Battle'} — click a card to play it</span>`;
  return `<div class="stage">${embers()}${topBar(run, screen)}
    <div class="arena">
      <div class="battlefield">
        <div class="ground"></div>
        <div class="hero-side">
          ${heroArt()}
          <div class="foe-name">THE EMBER KNIGHT</div>
          ${hpBar(hero, 180)}
          ${badgeRow(hero, true)}
        </div>
        <div class="foe-row">${foes}</div>
      </div>
      <div class="hand-zone">
        <div class="combat-bar">
          <div><div class="energy-orb">${combat.energy}/${combat.maxEnergy}</div><div class="energy-label">ENERGY</div></div>
          <div class="pile" title="Draw pile"><div><b>${combat.piles.draw.length}</b>DRAW</div></div>
          <div class="pile discard" title="Discard pile"><div><b>${combat.piles.discard.length}</b>DISCARD</div></div>
          ${hint}
          <button type="button" class="end-turn" data-action="endturn" ${busy ? 'disabled' : ''}>End Turn [E]</button>
        </div>
        <div class="hand">${hand || '<p class="screen-hint">Your hand is empty — end your turn.</p>'}</div>
      </div>
    </div>
  </div>`;
}

function rewardScreen() {
  const loot = [`<span>+${reward.gold} gold</span>`];
  if (reward.relic) loot.push(`<span>Relic: ${esc(RELICS[reward.relic].name)}</span>`);
  if (reward.potion) loot.push(`<span>Potion: ${esc(POTIONS[reward.potion].name)}</span>`);
  const cards = reward.choices.map((card, index) =>
    cardHtml(card, { action: 'reward-card', index })).join('');
  return `<div class="stage">${embers()}${topBar(run, screen)}
    <div class="panel-wrap"><div class="panel">
      <h2>${reward.elite ? 'ELITE SLAIN' : 'VICTORY'}</h2>
      <div class="loot-line">${loot.join('')}</div>
      <p>Add one card to your deck — or skip it and take 8 gold instead. A lean deck draws its best cards more often.</p>
      <div class="reward-row">${cards}</div>
      <div class="choice-row">
        <button type="button" class="ghost-btn" data-action="reward-skip">Skip card · +8 gold</button>
      </div>
    </div></div>
  </div>`;
}

function shopScreen() {
  const cards = shop.cards.map((item, index) => `
    <div class="shop-item ${item.sold ? 'sold' : ''}">
      ${cardHtml(item, { action: 'shop-card', index })}
      <div class="price-tag">${item.sold ? 'SOLD' : `${item.price} gold`}</div>
    </div>`).join('');
  const relic = shop.relic && !shop.relicSold ? `
    <button type="button" class="extra-item" data-action="shop-relic" ${run.gold < shop.relicPrice ? 'disabled' : ''}>
      <span class="relic-chip" style="color:hsl(${RELICS[shop.relic].hue} 85% 72%)">${iconSvg(RELICS[shop.relic].icon, 19)}</span>
      <span><b>${esc(RELICS[shop.relic].name)}</b> · ${shop.relicPrice} gold<small>${esc(RELICS[shop.relic].text)}</small></span>
    </button>` : '';
  const potion = !shop.potionSold ? `
    <button type="button" class="extra-item" data-action="shop-potion" ${run.gold < shop.potionPrice ? 'disabled' : ''}>
      <span class="potion-chip" style="color:hsl(${POTIONS[shop.potion].hue} 85% 74%)">${iconSvg(POTIONS[shop.potion].icon, 19)}</span>
      <span><b>${esc(POTIONS[shop.potion].name)}</b> · ${shop.potionPrice} gold<small>${esc(POTIONS[shop.potion].text)}</small></span>
    </button>` : '';
  const remove = !shop.removeUsed ? `
    <button type="button" class="extra-item" data-action="shop-remove" ${run.gold < shop.removePrice ? 'disabled' : ''}>
      <span class="relic-chip">${iconSvg('flame', 19)}</span>
      <span><b>Card Removal</b> · ${shop.removePrice} gold<small>Burn one card from your deck forever.</small></span>
    </button>` : '';
  return `<div class="stage">${embers()}${topBar(run, screen)}
    <div class="panel-wrap"><div class="panel">
      <h2>THE EMBER MARKET</h2>
      <p>"Cards, relics, potions — everything a doomed knight needs." You carry <b>${run.gold} gold</b>.</p>
      <div class="shop-row">${cards}</div>
      <div class="shop-extras">${relic}${potion}${remove}</div>
      <div class="choice-row"><button type="button" class="big-btn" data-action="leave">Leave Shop</button></div>
    </div></div>
  </div>`;
}

function restScreen() {
  const healAmount = Math.floor(run.maxHp * 0.3);
  return `<div class="stage">${embers()}${topBar(run, screen)}
    <div class="panel-wrap"><div class="panel">
      <h2>REST SITE</h2>
      <p>A sheltered ledge, a small fire, a moment to breathe. The spire waits above.</p>
      <div class="choice-row">
        <button type="button" class="choice-card" data-action="rest-heal">
          <span style="color:#7dff8a">${iconSvg('heart', 44)}</span>
          <h3>Rest</h3><p>Heal ${healAmount} HP (30% of max). You are at ${run.hp}/${run.maxHp}.</p>
        </button>
        <button type="button" class="choice-card" data-action="rest-upgrade">
          <span style="color:#ffb03a">${iconSvg('sword', 44)}</span>
          <h3>Sharpen</h3><p>Upgrade one card in your deck, permanently.</p>
        </button>
      </div>
    </div></div>
  </div>`;
}

function eventScreen() {
  const { event, result } = eventState;
  const body = result
    ? `<p style="font-size:20px">${esc(result)}</p>
       <div class="choice-row"><button type="button" class="big-btn" data-action="leave">Continue Climbing</button></div>`
    : `<p>${esc(event.text)}</p>
       <div class="choice-row">${event.choices.map((choice, index) => `
         <button type="button" class="choice-card" data-action="event-choice" data-index="${index}"
           ${choice.needGold && run.gold < choice.needGold ? 'disabled style="opacity:.45"' : ''}>
           <h3>${esc(choice.label)}</h3><p>${esc(choice.desc)}</p>
         </button>`).join('')}
       </div>`;
  return `<div class="stage">${embers()}${topBar(run, screen)}
    <div class="panel-wrap"><div class="panel">
      <span style="color:hsl(${event.hue} 85% 70%)">${iconSvg(event.icon, 58)}</span>
      <h2>${esc(event.title).toUpperCase()}</h2>
      ${body}
    </div></div>
  </div>`;
}

function endScreen(won) {
  return `<div class="stage">${embers(won ? 40 : 12)}
    <div class="title-wrap">
      <div class="game-sub">${won ? 'The Ashen King has fallen' : 'The mountain keeps your cards'}</div>
      <h1 class="end-title ${won ? 'win' : 'lose'}">${won ? 'EMBERBOUND NO MORE' : 'YOU DIED'}</h1>
      <p class="title-blurb">${won
        ? 'Vorath crumbles to warm ash. Dawn breaks over the spire, and your deck — every card you chose — carried you here.'
        : `You reached floor ${run.floor} of 9. The deck you built was not quite enough. Shuffle up and climb again.`}</p>
      <div class="run-stats">
        <span><b>${run.floor}</b>Floor reached</span>
        <span><b>${run.kills}</b>Enemies slain</span>
        <span><b>${run.deck.length}</b>Cards in deck</span>
        <span><b>${run.relics.length}</b>Relics</span>
        <span><b>${run.cardsPlayed}</b>Cards played</span>
        <span><b>${run.goldEarned}</b>Gold earned</span>
      </div>
      <button type="button" class="big-btn" data-action="start">Climb Again</button>
    </div>
  </div>`;
}

function render() {
  const screens = {
    title: titleScreen, map: mapScreen, combat: combatScreen, reward: rewardScreen,
    shop: shopScreen, rest: restScreen, event: eventScreen,
    win: () => endScreen(true), lose: () => endScreen(false),
  };
  app.innerHTML = (screens[screen] || titleScreen)();
  renderOverlay();
}

function renderOverlay() {
  if (!overlayMode) { overlay.className = ''; overlay.innerHTML = ''; return; }
  const titles = { deck: `YOUR DECK (${run.deck.length} CARDS)`, upgrade: 'CHOOSE A CARD TO UPGRADE', remove: 'CHOOSE A CARD TO REMOVE' };
  const cards = run.deck.map((card, index) => {
    if (overlayMode === 'upgrade' && card.up) return '';
    return cardHtml(card, { action: 'overlay-card', index });
  }).join('');
  overlay.className = 'open';
  overlay.innerHTML = `<div class="overlay-bg" data-action="close-overlay"></div>
    <div class="overlay-panel"><h2>${titles[overlayMode]}</h2>
      <div class="deck-grid">${cards || '<p class="screen-hint">Nothing here.</p>'}</div>
      <div class="close-row"><button type="button" class="ghost-btn" data-action="close-overlay">Close [Esc]</button></div>
    </div>`;
}

// ---------------- input ----------------

function handleAction(action, el) {
  const index = Number(el.dataset.index);
  if (action === 'start') {
    newRun(Math.floor(Math.random() * 1e9));
    screen = 'map';
    sfx.reward();
    render();
  } else if (action === 'node') {
    const node = nodeById(run.map, el.dataset.id);
    if (node && reachableIds(run.map, run.currentNodeId).includes(node.id)) enterNode(node);
  } else if (action === 'card') {
    playCard(index);
  } else if (action === 'enemy') {
    if (selected >= 0) playCard(selected, index);
  } else if (action === 'endturn') {
    endTurn();
  } else if (action === 'potion') {
    usePotion(index);
  } else if (action === 'reward-card') {
    run.deck.push({ ...reward.choices[index] });
    sfx.coin();
    backToMap();
  } else if (action === 'reward-skip') {
    run.gold += 8; run.goldEarned += 8;
    backToMap();
  } else if (action === 'shop-card') {
    const item = shop.cards[index];
    if (!item.sold && run.gold >= item.price) {
      run.gold -= item.price; item.sold = true;
      run.deck.push({ id: item.id, up: false });
      sfx.coin(); render();
    }
  } else if (action === 'shop-relic') {
    if (run.gold >= shop.relicPrice) { run.gold -= shop.relicPrice; gainRelic(shop.relic); shop.relicSold = true; sfx.reward(); render(); }
  } else if (action === 'shop-potion') {
    if (run.gold >= shop.potionPrice && gainPotion(shop.potion)) { run.gold -= shop.potionPrice; shop.potionSold = true; sfx.coin(); render(); }
  } else if (action === 'shop-remove') {
    overlayMode = 'remove'; renderOverlay();
  } else if (action === 'rest-heal') {
    run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
    sfx.reward();
    backToMap();
  } else if (action === 'rest-upgrade') {
    overlayMode = 'upgrade'; renderOverlay();
  } else if (action === 'event-choice') {
    applyEventChoice(eventState.event.choices[index]);
  } else if (action === 'leave') {
    backToMap();
  } else if (action === 'deck') {
    overlayMode = 'deck'; renderOverlay();
  } else if (action === 'close-overlay') {
    overlayMode = null; renderOverlay();
  } else if (action === 'overlay-card') {
    if (overlayMode === 'upgrade') {
      run.deck[index].up = true;
      overlayMode = null;
      sfx.reward();
      backToMap();
    } else if (overlayMode === 'remove') {
      run.gold -= shop.removePrice;
      shop.removeUsed = true;
      run.deck.splice(index, 1);
      overlayMode = null;
      sfx.coin();
      render();
    }
  } else if (action === 'mute') {
    setMuted(!isMuted());
    render();
  }
}

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (el && !el.disabled) handleAction(el.dataset.action, el);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (overlayMode) { overlayMode = null; renderOverlay(); }
    else if (selected >= 0) { selected = -1; render(); }
    return;
  }
  if (screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
    handleAction('start', document.body);
    return;
  }
  if (screen !== 'combat' || busy || overlayMode) return;
  if (event.key >= '1' && event.key <= '9') playCard(Number(event.key) - 1);
  else if (event.key === 'e' || event.key === 'E' || event.key === ' ') { event.preventDefault(); endTurn(); }
});

// ---------------- deterministic scenes for screenshots ----------------
// ?shot=combat|map|reward|boss builds a fixed mid-run moment so the
// screenshots in the repository are real renders of this exact code.

function markPath(rowsDone) {
  let node = run.map[0][1];
  for (let row = 0; row < rowsDone; row++) {
    node.done = true;
    run.currentNodeId = node.id;
    const nextId = node.next[0];
    node = nodeById(run.map, nextId);
  }
  run.floor = rowsDone + 1;
  return node;
}

function presetRun() {
  newRun(20261213);
  run.hp = 54; run.gold = 137;
  run.deck.push(
    { id: 'cleave', up: false }, { id: 'venom', up: true }, { id: 'warcry', up: false },
    { id: 'heavy', up: false }, { id: 'insight', up: false }, { id: 'ironwall', up: false },
  );
  run.deck[0].up = true;
  gainRelic('warbanner'); gainRelic('aegis'); gainRelic('coinpurse');
  gainPotion('fire'); gainPotion('heal');
}

function shotCombat(bossFight) {
  presetRun();
  const node = markPath(bossFight ? 8 : 3);
  node.done = true;
  run.currentNodeId = node.id;
  run.floor = node.row + 1;
  if (bossFight) run.hp = 41;
  startCombat({ type: bossFight ? 'boss' : 'battle', row: node.row });
  if (bossFight) {
    const boss = combat.enemies[0];
    boss.hp = 118; boss.strength = 2; boss.vuln = 1; boss.poison = 4;
    boss.intent = { k: 'attack', dmg: 16, w: 3 };
    combat.hero.hp = 41; combat.hero.block = 12; combat.hero.strength = 3;
    combat.piles.hand = [
      { id: 'execution', up: true }, { id: 'guard', up: true }, { id: 'flurry', up: false },
      { id: 'secondwind', up: false }, { id: 'spark', up: false },
    ];
  } else {
    combat.enemies = [makeEnemy('skeleton', 3), makeEnemy('cultist', 3)];
    const [warden, cultist] = combat.enemies;
    warden.hp = 27; warden.vuln = 2; warden.poison = 3;
    warden.intent = { k: 'attack', dmg: 10, w: 3 };
    cultist.hp = 31; cultist.strength = 2;
    cultist.intent = { k: 'attack', dmg: 8, w: 3 };
    combat.hero.block = 9; combat.hero.strength = 2;
    combat.piles.hand = [
      { id: 'strike', up: true }, { id: 'cleave', up: false }, { id: 'guard', up: false },
      { id: 'venom', up: true }, { id: 'surge', up: false },
    ];
    combat.piles.discard = [{ id: 'guard', up: false }, { id: 'strike', up: false }, { id: 'spark', up: false }];
  }
  combat.turn = bossFight ? 6 : 3;
  combat.energy = 3;
  render();
}

function shotMap() {
  presetRun();
  markPath(3);
  screen = 'map';
  render();
}

function shotReward() {
  presetRun();
  markPath(4);
  gainRelic('thorncrown');
  reward = {
    gold: 44, elite: true, relic: 'thorncrown', potion: 'energy',
    choices: [{ id: 'whirlwind', up: false }, { id: 'execution', up: false }, { id: 'phoenix', up: false }],
  };
  gainPotion('energy');
  screen = 'reward';
  render();
}

if (SHOT === 'combat') shotCombat(false);
else if (SHOT === 'boss') shotCombat(true);
else if (SHOT === 'map') shotMap();
else if (SHOT === 'reward') shotReward();
else { newRun(1); screen = 'title'; render(); }
