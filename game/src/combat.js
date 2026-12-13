// Pure combat math: damage, block and status effects.
// Kept free of DOM code so the rules can be unit-tested in Node.

export function shuffle(deck, rng) {
  const out = [...deck];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Damage after Strength, Weak (attacker deals 25% less) and
// Vulnerable (target takes 50% more), rounded down like the genre expects.
export function modifiedDamage(base, attacker, target) {
  let dmg = base + (attacker.strength || 0);
  if (attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (target.vuln > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

// Applies damage through Block. Returns { dealt, blocked, killed }.
export function applyDamage(target, amount) {
  const blocked = Math.min(target.block || 0, amount);
  target.block = (target.block || 0) - blocked;
  const dealt = amount - blocked;
  target.hp = Math.max(0, target.hp - dealt);
  return { dealt, blocked, killed: target.hp <= 0 };
}

export function gainBlock(who, amount) {
  const total = amount + (who.dex || 0);
  who.block = (who.block || 0) + total;
  return total;
}

// End-of-turn status decay: Weak and Vulnerable tick down by one.
export function decayStatuses(who) {
  if (who.weak > 0) who.weak -= 1;
  if (who.vuln > 0) who.vuln -= 1;
}

// Poison ticks at the start of the poisoned creature's turn, then fades by 1.
// Poison ignores Block.
export function tickPoison(who) {
  if (!who.poison || who.poison <= 0 || who.hp <= 0) return 0;
  const dealt = who.poison;
  who.hp = Math.max(0, who.hp - dealt);
  who.poison -= 1;
  return dealt;
}

export function heal(who, amount) {
  const before = who.hp;
  who.hp = Math.min(who.maxHp, who.hp + amount);
  return who.hp - before;
}

// Weighted move choice; a move flagged `first` is forced on turn one.
export function chooseIntent(moves, turn, rng, lastKind) {
  const forced = moves.find((m) => m.first && turn === 1);
  if (forced) return { ...forced };
  let pool = moves.filter((m) => !m.first);
  // Avoid defending twice in a row; it makes for dull turns.
  if (lastKind === 'defend' && pool.some((m) => m.k !== 'defend')) {
    pool = pool.filter((m) => m.k !== 'defend');
  }
  const total = pool.reduce((sum, m) => sum + (m.w || 1), 0);
  let roll = rng() * total;
  for (const move of pool) {
    roll -= move.w || 1;
    if (roll <= 0) return { ...move };
  }
  return { ...pool[pool.length - 1] };
}

// Draws n cards, reshuffling the discard pile when the draw pile runs out.
export function drawCards(piles, n, rng) {
  let drawn = 0;
  while (drawn < n) {
    if (piles.draw.length === 0) {
      if (piles.discard.length === 0) break;
      piles.draw = shuffle(piles.discard, rng);
      piles.discard = [];
    }
    piles.hand.push(piles.draw.pop());
    drawn += 1;
  }
  return drawn;
}
