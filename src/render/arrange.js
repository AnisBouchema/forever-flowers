import { ART } from './flowers.js';
import { ART as photos } from './photo-art.js';

/** @typedef {{uid:string, flower:string, color:string}} Stem */
/** @typedef {Stem & {x:number, y:number, angle:number, scale:number, z:number, stemLength:number}} Placement */

export const BIND = { x: 260, y: 450 };

// Slots describe bloom centres, relative to the middle of the paper. The first
// few form a loose triangle. Later rows interleave so the faces remain visible.
const middle = [
  [0, 226], [-88, 183], [89, 177], [4, 124], [-75, 277], [78, 273],
  [-160, 239], [158, 232], [-150, 127], [144, 120], [-65, 87], [72, 82],
  [3, 318], [-137, 314], [137, 308], [-195, 182], [193, 169],
  [-43, 160], [45, 154], [-44, 217], [45, 219], [-120, 214], [122, 210],
  [-106, 136], [106, 132], [-43, 301], [45, 303], [-181, 278], [183, 273],
];
const tall = [
  [-111, 109], [116, 104], [0, 89], [-181, 172], [183, 166],
  [-58, 117], [59, 110], [-154, 115], [155, 111],
];
const gaps = [
  [159, 211], [-162, 219], [54, 143], [-51, 147], [3, 305],
  [-129, 282], [132, 283], [-93, 102], [89, 99],
];
const layers = { greenery: 0, line: 1, focal: 2, filler: 3 };
// Head sizes are diameters for focal blooms and half-heights for sprays.
const radius = { rose: 24, lily: 27, tulip: 22, daisy: 23, sunflower: 28,
  lavender: 42, eucalyptus: 44, 'babys-breath': 42 };

/** Each new stem takes the first clear slot for its role. If the bouquet
 * gets crowded, take the largest remaining gap. Never evict a prior stem. */
function chooseSlot(role, flower, placed) {
  const back = role === 'line' || role === 'greenery';
  if (!placed.length && back) return [0, 124];
  if (!placed.length && role === 'filler') return [0, 178];
  const slots = back ? [...tall, ...middle] : role === 'filler' ? [...gaps, ...middle] : middle;
  const clearance = Math.max(52, 88 - placed.length * 2.5);
  // In dense bouquets, open space matters more than preferred slot order.
  const priority = Math.max(0.28, 1.5 - Math.max(0, placed.length - 8) * 0.11);
  const large = (flower === 'sunflower' || flower === 'lily') && !back;
  let bestScore = -Infinity;
  let best;
  for (const [i, slot] of slots.entries()) {
    const [x, y] = slot;
    const distance = placed.reduce((min, p) => Math.min(min, Math.hypot(x - p.dx, y - p.cy)), Infinity);
    const bonus = large ? (y - Math.abs(x) - 160) * 0.025 : 0;
    const score = Math.min(distance, clearance) - i * priority + bonus;
    if (score > bestScore) {
      bestScore = score;
      best = slot;
    }
  }
  return best;
}

/**
 * Pure layout in a 520 x 620 viewBox. x and y mark the head socket. The
 * angle is clockwise from vertical, including a little bend at the neck.
 * @param {Stem[]} stems
 * @param {{flowers: Array<{id:string, role:string}>}} config
 * @returns {Placement[]} back to front
 */
export function arrangeStems(stems, config) {
  const catalog = config.flowers.every(f => photos[f.id]?.fullStem) ? photos : ART;
  return arrangeWithArt(stems, config, catalog);
}

// The stage can supply a different art catalog, including the demo artwork.
export function arrangeWithArt(stems, config, artwork) {
  const roles = new Map(config.flowers.map(f => [f.id, f.role ?? 'focal']));
  const available = stems.filter(s => roles.has(s.flower) && typeof artwork[s.flower]?.draw === 'function');
  if (available.length && available.every(s => artwork[s.flower].fullStem)) {
    return photoDome(available, artwork);
  }
  const placed = [];
  const counts = { greenery: 0, line: 0, focal: 0, filler: 0 };
  for (const stem of available) {
    const role = roles.get(stem.flower);
    const index = counts[role]++;
    const [dx, cy] = chooseSlot(role, stem.flower, placed);
    placed.push({ ...stem, role, dx, cy, index });
  }

  const n = placed.length;
  // Ease outwards by under 2% per addition. Shrink dense bouquets gradually.
  const spread = 0.86 + 0.14 * Math.min(1, (n - 1) / 10);
  const size = 1.28 - 0.036 * Math.min(10, n - 1) - 0.012 * Math.max(0, n - 11);
  return placed.map(({ uid, flower, color, role, dx, cy, index }) => {
    const back = role === 'greenery' || role === 'line';
    const lean = Math.atan2(dx * spread, BIND.y - cy);
    const angle = lean * 180 / Math.PI * (back ? 0.93 : 0.69) + [-3, 4, -1, 2, -5, 1][index % 6];
    const scale = size * (back ? 1.27 : role === 'filler' ? 1.07 : 1.92) * (1 - 0.10 * Math.abs(dx) / 200);
    const offset = (radius[flower] ?? 46) * scale;
    const x = BIND.x + dx * spread - Math.sin(angle * Math.PI / 180) * offset;
    const y = cy + Math.cos(angle * Math.PI / 180) * offset + (1 - spread) * 90;
    const stemLength = Math.hypot(x - BIND.x, y - BIND.y);
    return { uid, flower, color, x, y, angle, scale, z: layers[role] * 1000 + cy, stemLength };
  }).sort((a, b) => a.z - b.z);
}

// Grow out from the centre in staggered rows. Coordinates are in bloom
// spacings. An addition opens one new seat without rebuilding earlier rows.
const dome = [
  [0, 0], [1, .24], [-1, .29], [.52, 1.05], [-.51, 1.03],
  [.49, -.88], [-.54, -.84], [-1.51, -.42], [1.49, -.47],
  [-1.47, 1.15], [1.49, 1.13], [0, -1.79], [1, -1.57], [-1.02, -1.54],
  [0, 1.93], [2, .46], [-2.02, .48], [-1.98, -1.27], [1.98, -1.29],
  [-1, 2.08], [1, 2.06], [-2.47, -.26], [2.46, -.32], [2.45, 1.42], [-2.48, 1.36],
];

function photoDome(stems, artwork) {
  const n = stems.length;
  const width = 164 / Math.sqrt(1 + (n - 1) * .11);
  const slots = dome.slice(0, n).map(([dx, dy], i) => ({ dx, dy, i }));
  const mixed = stems.some(s => s.flower !== stems[0].flower);
  // Balance a short back row in mixed arrangements.
  if (mixed && n === 8) slots.splice(5, 3, { dx: 0, dy: -.97, i: 5 },
    { dx: 1.18, dy: -.69, i: 6 }, { dx: -1.15, dy: -.63, i: 7 });
  const order = { lily: 0, blossom: 1, daisy: 2, rose: 3, tulip: 4 };
  const sorted = [...stems].sort((a, b) => order[a.flower] - order[b.flower]);
  const assigned = [];
  return sorted.map(({ uid, flower, color }) => {
    // The fixed sequence alternates sides to spread two- and three-colour
    // rose mixes. In mixed recipes, favour open space around similar blooms.
    const score = s => {
      let cost = (s.dy - .65 * Math.abs(s.dx)) * (flower === 'lily' ? 5 : 1);
      for (const a of assigned) {
        const distance = Math.hypot(s.dx - a.dx, (s.dy - a.dy) * .87);
        if (a.color === color) cost += 1 / distance ** 4;
        if (a.flower === flower) cost += .85 / distance ** 4;
      }
      return cost;
    };
    const seat = mixed ? slots.reduce((best, s) => score(s) < score(best) ? s : best) : slots[0];
    slots.splice(slots.indexOf(seat), 1);
    const { dx, dy, i } = seat;
    assigned.push({ dx, dy, color, flower });
    const entry = artwork[flower];
    const at = entry.placement?.(color);
    const scale = width / 78 * (1 - .04 * Math.abs(dx) + [0, -.012, .015, .018, -.02][i % 5]);
    const cx = BIND.x + dx * .80 * width;
    const cy = 195 + dy * .625 * width;
    const tilt = Math.atan2(cx - BIND.x, BIND.y - cy);
    const angle = tilt * 180 / Math.PI + [-2, -3, 2, 2, -4, 3, -1][i % 7];
    const rad = angle * Math.PI / 180;
    const offset = (at?.headHeight ?? entry.headSize * 1.6) * scale / 2;
    const x = cx - Math.sin(rad) * offset;
    const y = cy + Math.cos(rad) * offset;
    return { uid, flower, color, x, y, angle, scale, z: cy,
      stemLength: Math.hypot(x - BIND.x, y - BIND.y) };
  }).sort((a, b) => a.z - b.z);
}
