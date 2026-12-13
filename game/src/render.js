// HTML rendering helpers: cards, the top bar, unit badges and the hero.

import { CARDS, RELICS, POTIONS, cardText, iconSvg } from './cards.js';
import { isMuted } from './audio.js';

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function cardHtml(card, opts = {}) {
  const def = CARDS[card.id];
  const classes = ['card', `rarity-${def.rarity}`];
  if (card.up) classes.push('upgraded');
  if (opts.unplayable) classes.push('unplayable');
  if (opts.selected) classes.push('selected');
  const rot = opts.rot ? ` style="transform: rotate(${opts.rot}deg) translateY(${opts.lift || 0}px)"` : '';
  const key = opts.keyHint ? `<span class="key-hint">[${opts.keyHint}]</span>` : '';
  return `<button type="button" class="${classes.join(' ')}" data-action="${opts.action || 'card'}"
    data-index="${opts.index ?? ''}"${rot} aria-label="${esc(def.name)}: ${esc(cardText(card))}">
    <span class="cost">${def.cost}</span>
    <span class="card-name">${esc(def.name)}${card.up ? '+' : ''}</span>
    <span class="card-art" style="background: radial-gradient(circle at 50% 35%, hsl(${def.hue} 85% 62%), hsl(${def.hue} 70% 34%) 75%)">${iconSvg(def.icon, 52)}</span>
    <span class="card-type">${def.type} · ${def.rarity}</span>
    <span class="card-text">${esc(cardText(card))}</span>${key}
  </button>`;
}

export function badgeRow(unit, isHero = false) {
  const badges = [];
  if (unit.block > 0) badges.push(`<span class="badge block">Block ${unit.block}</span>`);
  if (unit.strength > 0) badges.push(`<span class="badge str">Strength +${unit.strength}</span>`);
  if (isHero && unit.dex > 0) badges.push(`<span class="badge good">Dexterity +${unit.dex}</span>`);
  if (unit.thorns > 0) badges.push(`<span class="badge good">Thorns ${unit.thorns}</span>`);
  if (isHero && unit.regen > 0) badges.push(`<span class="badge good">Regen ${unit.regen}</span>`);
  if (unit.poison > 0) badges.push(`<span class="badge poison">Poison ${unit.poison}</span>`);
  if (unit.vuln > 0) badges.push(`<span class="badge vuln">Vulnerable ${unit.vuln}</span>`);
  if (unit.weak > 0) badges.push(`<span class="badge weak">Weak ${unit.weak}</span>`);
  return `<div class="badge-row">${badges.join('')}</div>`;
}

export function hpBar(unit, width) {
  const pct = Math.max(0, Math.round((unit.hp / unit.maxHp) * 100));
  const style = width ? ` style="width:${width}px"` : '';
  return `<div class="unit-hp"${style}><div class="bar"><i style="width:${pct}%"></i>
    <span>${unit.hp} / ${unit.maxHp}</span></div></div>`;
}

export function heroArt() {
  return `<svg viewBox="0 0 128 128" class="hero-art" aria-hidden="true">
    <path d="M64 30C46 38 38 56 40 78l-6 36h60l-6-36c2-22-6-40-24-48z" fill="#31506e"/>
    <path d="M64 30C52 36 46 48 46 62h36c0-14-6-26-18-32z" fill="#1b2c42"/>
    <circle cx="56" cy="52" r="3.4" fill="#ffd75e"/><circle cx="72" cy="52" r="3.4" fill="#ffd75e"/>
    <path d="M40 92l24-18 24 18" stroke="#ffb03a" stroke-width="4" fill="none"/>
    <path d="M96 20l14 44-8 3-12-42z" fill="#dfe6f2"/>
    <path d="M92 62l14 6-3 8-14-6z" fill="#8a6a34"/>
    <circle cx="64" cy="84" r="7" fill="#ff8a2a"/><circle cx="64" cy="84" r="12" fill="#ff8a2a" opacity=".28"/>
    <path d="M28 66l14 8-4 30-14-10z" fill="#7a4a22"/>
    <path d="M28 66l14 8-1 10-13-8z" fill="#ffb03a"/>
  </svg>`;
}

export function topBar(run, screen) {
  const hpPct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  const relics = run.relics.map((id) => {
    const r = RELICS[id];
    return `<span class="relic-chip" title="${esc(r.name)}: ${esc(r.text)}" style="color:hsl(${r.hue} 85% 72%)">${iconSvg(r.icon, 19)}</span>`;
  }).join('');
  const potions = [0, 1, 2].map((slot) => {
    const id = run.potions[slot];
    if (!id) return '<span class="potion-chip empty" title="Empty potion slot"></span>';
    const p = POTIONS[id];
    const usable = screen === 'combat';
    return `<button type="button" class="potion-chip" data-action="potion" data-index="${slot}"
      title="${esc(p.name)}: ${esc(p.text)}${usable ? ' (click to use)' : ''}"
      style="color:hsl(${p.hue} 85% 74%)">${iconSvg(p.icon, 19)}</button>`;
  }).join('');
  return `<div class="topbar">
    <span class="logo">EMBERBOUND</span>
    <span class="stat" title="Health">${iconSvg('heart', 19)}<span class="hpbar"><i style="width:${hpPct}%"></i></span><b>${run.hp}/${run.maxHp}</b></span>
    <span class="stat" title="Gold"><span style="color:#ffd98a">${iconSvg('star', 19)}</span><b>${run.gold}</b> gold</span>
    <span class="stat">Floor <b>${run.floor}</b> / 9</span>
    <span class="relic-row" title="Relics">${relics}</span>
    <span class="spacer"></span>
    <span class="relic-row" title="Potions">${potions}</span>
    <button type="button" class="chip-btn" data-action="deck">Deck (${run.deck.length})</button>
    <button type="button" class="chip-btn" data-action="mute">${isMuted() ? 'Sound: Off' : 'Sound: On'}</button>
  </div>`;
}

export function embers(count = 26) {
  let html = '<div class="embers" aria-hidden="true">';
  for (let i = 0; i < count; i++) {
    const left = (i * 37.7) % 100;
    const size = 3 + ((i * 13) % 5);
    const dur = 7 + ((i * 7) % 9);
    const delay = -((i * 1.37) % 12);
    html += `<i style="left:${left}%;width:${size}px;height:${size}px;animation-duration:${dur}s;animation-delay:${delay}s"></i>`;
  }
  return html + '</div>';
}
