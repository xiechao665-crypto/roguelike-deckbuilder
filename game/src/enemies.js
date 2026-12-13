// Enemy templates, telegraphed move sets and hand-drawn SVG creature art.

export const ENEMIES = {
  slime:   { name: 'Cinder Slime', hp: [24, 30], kind: 'slime', hue: 95, scale: 1,
             moves: [{ k: 'attack', dmg: 7, w: 3 }, { k: 'attack', dmg: 5, hits: 2, w: 2 }, { k: 'defend', block: 8, w: 1 }] },
  bat:     { name: 'Ashwing Bat', hp: [18, 24], kind: 'bat', hue: 270, scale: 0.95,
             moves: [{ k: 'attack', dmg: 5, hits: 2, w: 3 }, { k: 'attack', dmg: 9, w: 2 }, { k: 'debuff', weak: 1, w: 1 }] },
  cultist: { name: 'Ember Cultist', hp: [30, 38], kind: 'cultist', hue: 18, scale: 1.05,
             moves: [{ k: 'buff', strength: 2, w: 1, first: true }, { k: 'attack', dmg: 8, w: 3 }, { k: 'attack', dmg: 12, w: 1 }] },
  skeleton:{ name: 'Grave Warden', hp: [34, 42], kind: 'skeleton', hue: 210, scale: 1.05,
             moves: [{ k: 'attack', dmg: 10, w: 3 }, { k: 'defend', block: 10, w: 2 }, { k: 'attack', dmg: 6, hits: 2, w: 2 }] },
  spider:  { name: 'Venom Weaver', hp: [26, 34], kind: 'spider', hue: 140, scale: 1,
             moves: [{ k: 'attack', dmg: 7, w: 3 }, { k: 'debuff', vuln: 2, w: 2 }, { k: 'attack', dmg: 4, hits: 3, w: 1 }] },
  golem:   { name: 'Basalt Golem', hp: [52, 62], kind: 'golem', hue: 25, scale: 1.25,
             moves: [{ k: 'attack', dmg: 14, w: 3 }, { k: 'defend', block: 14, w: 2 }, { k: 'buff', strength: 2, w: 1 }] },
  knight:  { name: 'Oathless Knight', hp: [58, 70], kind: 'knight', hue: 230, scale: 1.2,
             moves: [{ k: 'attack', dmg: 12, w: 3 }, { k: 'attack', dmg: 7, hits: 2, w: 2 }, { k: 'defend', block: 12, w: 2 }] },
  witch:   { name: 'Hexmother', hp: [48, 58], kind: 'witch', hue: 285, scale: 1.15,
             moves: [{ k: 'debuff', weak: 2, w: 2 }, { k: 'attack', dmg: 11, w: 3 }, { k: 'buff', strength: 3, w: 1 }] },
  boss:    { name: 'VORATH, THE ASHEN KING', hp: [150, 150], kind: 'boss', hue: 8, scale: 1.65,
             moves: [{ k: 'attack', dmg: 16, w: 3 }, { k: 'attack', dmg: 8, hits: 3, w: 2 },
                     { k: 'defend', block: 18, w: 2 }, { k: 'buff', strength: 2, w: 1 },
                     { k: 'debuff', vuln: 2, w: 1 }] },
};

// Encounter tables by depth: early rows are gentle, elites and the boss are not.
export function encounterFor(type, row, rng) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  if (type === 'boss') return ['boss'];
  if (type === 'elite') return [pick(['golem', 'knight', 'witch'])];
  if (row <= 1) return pick([['slime'], ['bat'], ['slime', 'bat'], ['cultist']]);
  if (row <= 4) return pick([['skeleton'], ['spider', 'bat'], ['cultist', 'slime'], ['skeleton', 'bat'], ['spider']]);
  return pick([['skeleton', 'spider'], ['cultist', 'skeleton'], ['golem'], ['spider', 'spider'], ['knight'], ['witch', 'bat']]);
}

const ART = {
  slime: (h) => `<path d="M30 88c0-26 14-48 34-48s34 22 34 48c0 6-6 8-14 8H44c-8 0-14-2-14-8z" fill="hsl(${h} 55% 42%)"/><path d="M42 66c2-12 10-20 20-21-6 4-11 12-12 21z" fill="#ffffff55"/><circle cx="52" cy="70" r="4.5" fill="#10131c"/><circle cx="76" cy="70" r="4.5" fill="#10131c"/><path d="M56 84q8 5 16 0" stroke="#10131c" stroke-width="3.4" fill="none" stroke-linecap="round"/><circle cx="44" cy="80" r="5" fill="hsl(${h} 80% 65%)" opacity=".7"/><circle cx="84" cy="80" r="5" fill="hsl(${h} 80% 65%)" opacity=".7"/>`,
  bat: (h) => `<path d="M64 52C48 34 26 28 8 36c6 4 8 9 7 15 6-3 11-2 15 2-1 6 2 10 7 12 4-8 12-13 27-13zM64 52c16-18 38-24 56-16-6 4-8 9-7 15-6-3-11-2-15 2 1 6-2 10-7 12-4-8-12-13-27-13z" fill="hsl(${h} 45% 34%)"/><ellipse cx="64" cy="66" rx="17" ry="21" fill="hsl(${h} 50% 44%)"/><path d="M52 50l-4-13 11 7zM76 50l4-13-11 7z" fill="hsl(${h} 50% 40%)"/><circle cx="58" cy="63" r="3.4" fill="#ffd75e"/><circle cx="70" cy="63" r="3.4" fill="#ffd75e"/><path d="M58 74h12l-3 6-3-4-3 4z" fill="#fff"/>`,
  cultist: (h) => `<path d="M64 14c15 10 21 24 20 40l7 42H37l7-42c-1-16 5-30 20-40z" fill="hsl(${h} 60% 32%)"/><path d="M64 26c9 7 13 16 12 27H52c-1-11 3-20 12-27z" fill="#171a26"/><circle cx="57" cy="44" r="3.2" fill="#ffb03a"/><circle cx="71" cy="44" r="3.2" fill="#ffb03a"/><path d="M46 96l18-30 18 30" stroke="hsl(${h} 85% 58%)" stroke-width="4" fill="none"/><circle cx="64" cy="72" r="6" fill="hsl(${h} 90% 55%)"/>`,
  skeleton: (h) => `<path d="M40 96V62h48v34l-10 4V76H50v24z" fill="hsl(${h} 25% 62%)"/><rect x="42" y="22" width="44" height="38" rx="14" fill="#e8e4d8"/><circle cx="55" cy="40" r="6" fill="#141824"/><circle cx="73" cy="40" r="6" fill="#141824"/><circle cx="55" cy="40" r="2.4" fill="#7ee0ff"/><circle cx="73" cy="40" r="2.4" fill="#7ee0ff"/><path d="M64 46l-3 7h6z" fill="#141824"/><path d="M52 60v-6M60 60v-6M68 60v-6M76 60v-6" stroke="#141824" stroke-width="3"/><path d="M92 50l16-30 4 4-14 30z" fill="#cfd6e4"/><path d="M28 58l14 6-4 26-14-8z" fill="hsl(${h} 55% 40%)"/>`,
  spider: (h) => `<path d="M46 62L18 44M44 72L12 66M44 82l-28 12M82 62l28-18M84 72l32-6M84 82l28 12" stroke="hsl(${h} 40% 26%)" stroke-width="6" stroke-linecap="round"/><ellipse cx="64" cy="72" rx="24" ry="19" fill="hsl(${h} 45% 34%)"/><circle cx="64" cy="52" r="13" fill="hsl(${h} 50% 42%)"/><circle cx="59" cy="50" r="3" fill="#ff5e5e"/><circle cx="69" cy="50" r="3" fill="#ff5e5e"/><circle cx="53" cy="56" r="2" fill="#ff5e5e"/><circle cx="75" cy="56" r="2" fill="#ff5e5e"/><path d="M57 62l3 8 4-6 4 6 3-8" fill="#fff"/><path d="M50 84q14 8 28 0" stroke="hsl(${h} 80% 60%)" stroke-width="4" fill="none"/>`,
  golem: (h) => `<path d="M34 96l4-44 14-10h24l14 10 4 44H74l-3-26H57l-3 26z" fill="hsl(${h} 18% 38%)"/><path d="M38 52L18 40l-6 34 16 6zM90 52l20-12 6 34-16 6z" fill="hsl(${h} 16% 32%)"/><rect x="48" y="18" width="32" height="26" rx="6" fill="hsl(${h} 20% 46%)"/><circle cx="57" cy="31" r="3.4" fill="#ffb03a"/><circle cx="71" cy="31" r="3.4" fill="#ffb03a"/><path d="M52 52l12 14 12-14M64 66v18" stroke="#ffb03a" stroke-width="3.4" fill="none"/><circle cx="64" cy="58" r="5" fill="#ff8a2a"/>`,
  knight: (h) => `<path d="M64 10c14 4 20 14 20 28H44c0-14 6-24 20-28z" fill="hsl(${h} 30% 52%)"/><rect x="50" y="30" width="28" height="7" rx="3" fill="#141824"/><path d="M64 10c2-6 8-9 14-8-3 4-7 7-12 8z" fill="hsl(350 70% 48%)"/><path d="M42 96V52c0-8 10-14 22-14s22 6 22 14v44H74V70H54v26z" fill="hsl(${h} 32% 44%)"/><path d="M64 44v26M50 56h28" stroke="#dfe6f2" stroke-width="4"/><path d="M94 34l8 52-10 2-6-50z" fill="#cfd6e4"/><path d="M24 50l16-6 4 34-16 8z" fill="hsl(${h} 60% 36%)"/>`,
  witch: (h) => `<path d="M64 6l22 38H42z" fill="hsl(${h} 55% 30%)"/><ellipse cx="64" cy="46" rx="30" ry="7" fill="hsl(${h} 60% 38%)"/><circle cx="64" cy="58" r="14" fill="#e8c9a8"/><circle cx="59" cy="57" r="2.6" fill="#241430"/><circle cx="69" cy="57" r="2.6" fill="#241430"/><path d="M58 66q6 4 12 0" stroke="#8a3b5e" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M44 96l8-26h24l8 26z" fill="hsl(${h} 50% 34%)"/><path d="M92 96L84 48" stroke="#7a5230" stroke-width="5" stroke-linecap="round"/><circle cx="83" cy="42" r="8" fill="hsl(${h} 85% 68%)"/><circle cx="83" cy="42" r="13" fill="hsl(${h} 85% 68%)" opacity=".25"/>`,
  boss: (h) => `<path d="M30 40C14 30 6 16 8 4c12 8 24 12 36 12zM98 40c16-10 24-24 22-36-12 8-24 12-36 12z" fill="hsl(${h} 45% 26%)"/><path d="M64 12c20 0 30 14 30 34l8 50H26l8-50c0-20 10-34 30-34z" fill="hsl(${h} 55% 30%)"/><path d="M44 22l-8-14 16 6zM84 22l8-14-16 6z" fill="#e8d9b0"/><rect x="42" y="34" width="44" height="34" rx="10" fill="#2a1c20"/><circle cx="54" cy="49" r="4" fill="#ffcf4d"/><circle cx="74" cy="49" r="4" fill="#ffcf4d"/><path d="M50 62h28l-5 8-4-5-5 5-5-5-4 5z" fill="#f2e7c9"/><path d="M40 96l24-22 24 22" stroke="#ffb03a" stroke-width="5" fill="none"/><circle cx="64" cy="82" r="8" fill="#ff8a2a"/><circle cx="64" cy="82" r="14" fill="#ff8a2a" opacity=".25"/>`,
};

export function enemyArt(kind, hue) {
  const draw = ART[kind] || ART.slime;
  return `<svg viewBox="0 0 128 104" class="enemy-svg" aria-hidden="true">${draw(hue)}</svg>`;
}

export function intentLabel(intent, strength = 0) {
  if (!intent) return '';
  if (intent.k === 'attack') {
    const dmg = intent.dmg + strength;
    return intent.hits > 1 ? `Attack ${dmg} x ${intent.hits}` : `Attack ${dmg}`;
  }
  if (intent.k === 'defend') return `Defend ${intent.block}`;
  if (intent.k === 'buff') return `Buff +${intent.strength} STR`;
  if (intent.k === 'debuff') return intent.weak ? `Hex: Weak ${intent.weak}` : `Hex: Vulnerable ${intent.vuln}`;
  return intent.k;
}

export function intentIcon(intent) {
  if (!intent) return 'star';
  return { attack: 'sword', defend: 'shield', buff: 'flame', debuff: 'moon' }[intent.k] || 'star';
}
