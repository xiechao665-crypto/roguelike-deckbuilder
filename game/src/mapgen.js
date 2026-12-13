// Seeded run-map generation: 8 rows of rooms climbing to a boss.
// Every node is reachable, every path can reach the boss, and a rest
// site always waits on the last row before the Ashen King.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const NODE_META = {
  battle: { label: 'Battle', icon: 'sword', hue: 14 },
  elite:  { label: 'Elite', icon: 'fist', hue: 45 },
  rest:   { label: 'Rest Site', icon: 'heart', hue: 150 },
  shop:   { label: 'Shop', icon: 'star', hue: 48 },
  event:  { label: 'Mystery', icon: 'eye', hue: 275 },
  boss:   { label: 'THE ASHEN KING', icon: 'flame', hue: 8 },
};

const ROW_TYPES = [
  ['battle', 'battle', 'battle'],
  ['battle', 'event', 'battle', 'shop'],
  ['battle', 'elite', 'event', 'battle'],
  ['shop', 'battle', 'rest', 'event'],
  ['elite', 'battle', 'battle', 'event'],
  ['battle', 'shop', 'elite', 'rest'],
  ['event', 'battle', 'elite', 'battle'],
  ['rest', 'rest', 'shop'],
];

export function generateMap(rng) {
  const rows = ROW_TYPES.map((types, row) => {
    const shuffled = [...types];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const count = row === 0 ? 3 : 3 + (rng() < 0.55 ? 1 : 0);
    return shuffled.slice(0, Math.min(count, shuffled.length)).map((type, col) => ({
      id: `${row}-${col}`, row, col, type, next: [], done: false,
    }));
  });
  rows.push([{ id: '8-0', row: 8, col: 0, type: 'boss', next: [], done: false }]);

  const xOf = (node, rowLength) => (node.col + 1) / (rowLength + 1);
  for (let row = 0; row < rows.length - 1; row++) {
    const here = rows[row];
    const above = rows[row + 1];
    for (const node of here) {
      const sorted = [...above].sort((a, b) =>
        Math.abs(xOf(a, above.length) - xOf(node, here.length)) -
        Math.abs(xOf(b, above.length) - xOf(node, here.length)));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng() < 0.45) node.next.push(sorted[1].id);
    }
    // Guarantee every room above has at least one path leading into it.
    for (const target of above) {
      if (!here.some((n) => n.next.includes(target.id))) {
        const nearest = [...here].sort((a, b) =>
          Math.abs(xOf(a, here.length) - xOf(target, above.length)) -
          Math.abs(xOf(b, here.length) - xOf(target, above.length)))[0];
        nearest.next.push(target.id);
      }
    }
  }
  return rows;
}

export function nodeById(rows, id) {
  for (const row of rows) for (const node of row) if (node.id === id) return node;
  return null;
}

export function reachableIds(rows, currentId) {
  if (!currentId) return rows[0].map((n) => n.id);
  const current = nodeById(rows, currentId);
  return current ? [...current.next] : [];
}
