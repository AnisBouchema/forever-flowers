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

// Blooms per row, top to bottom, for 1 to 25 stems. Every row is centred, so
// the bouquet is always a mirror image in shape. Only an odd row has a middle
// seat, and each kind with an odd count needs one, so some counts list a second
// shape with more odd rows.
const rows = [
  '1', '2', '21 3', '22', '32 131', '321 33', '232 331', '332', '342 333', '343',
  '443 353', '3432', '454 3532', '4532', '4542 3543', '4543', '35432', '45432',
  '34543', '45542', '45543', '45553', '45653', '56553', '56554',
].map(options => options.split(' ').map(shape => [...shape].map(Number)));

/** Seats in bloom spacings, top row first. A unit is a middle seat or a mirrored pair. */
function seatUnits(n, oddKinds) {
  const options = rows[n - 1];
  const shape = options.find(o => o.filter(c => c % 2).length >= oddKinds) ?? options[0];
  const centres = [], pairs = [];
  shape.forEach((count, r) => {
    const seat = x => ({ dx: x, dy: r - (shape.length - 1) / 2 + .07 * x * x });
    for (let j = 0; j < Math.floor(count / 2); j++) {
      const x = (count - 1) / 2 - j;
      pairs.push([seat(-x), seat(x)]);
    }
    if (count % 2) centres.push(seat(0));
  });
  return { centres, pairs };
}

// Lilies sit towards the top, roses and tulips towards the front.
const order = { lily: 0, daisy: 2, rose: 3, tulip: 4 }; // other flowers sit after lilies
const height = stem => order[stem.flower] ?? 1;

/** Give every stem a seat so that each kind mirrors itself left to right. */
function seatStems(stems) {
  const kinds = new Map();
  for (const s of stems) {
    const key = s.flower + '/' + s.color;
    if (!kinds.has(key)) kinds.set(key, []);
    kinds.get(key).push(s);
  }
  const groups = [...kinds.values()].sort((a, b) => height(a[0]) - height(b[0]));
  const { centres, pairs } = seatUnits(stems.length, groups.filter(g => g.length % 2).length);
  const seated = [];
  const put = (stem, seat) => seated.push({ stem, ...seat });
  // Odd kinds take the middle first; spare middle seats go to one kind in twos.
  for (const g of groups) if (g.length % 2 && centres.length) put(g.pop(), centres.shift());
  while (centres.length > 1) {
    const g = groups.find(g => g.length > 1);
    if (!g) break;
    put(g.pop(), centres.shift());
    put(g.pop(), centres.shift());
  }
  for (const pair of [...pairs]) {
    const ready = groups.filter(g => g.length > 1);
    if (!ready.length) break;
    // Keep like blooms apart and respect the preferred height.
    const cost = g => {
      let total = -.25 * (height(g[0]) - 2) * pair[0].dy - .01 * g.length;
      for (const a of seated) for (const seat of pair) {
        const d = Math.max(.5, Math.hypot(seat.dx - a.dx, seat.dy - a.dy));
        if (a.stem.color === g[0].color) total += .5 / d ** 4;
        if (a.stem.flower === g[0].flower) total += .4 / d ** 4;
      }
      return total;
    };
    const g = ready.reduce((best, x) => cost(x) < cost(best) ? x : best);
    pairs.splice(pairs.indexOf(pair), 1);
    for (const seat of pair) put(g.pop(), seat);
  }
  // Only reached when there are more odd kinds than middle seats.
  const free = [...centres, ...pairs.flat()];
  for (const g of groups) while (g.length) put(g.pop(), free.shift());
  return seated;
}

function photoDome(stems, artwork) {
  const n = stems.length;
  const width = 164 / Math.sqrt(1 + (n - 1) * .11);
  return seatStems(stems).map(({ stem: { uid, flower, color }, dx, dy }) => {
    const entry = artwork[flower];
    const at = entry.placement?.(color);
    const scale = width / 78 * (1 - .03 * Math.abs(dx));
    const cx = BIND.x + dx * .80 * width;
    const cy = 205 + dy * .64 * width;
    const angle = Math.atan2(cx - BIND.x, BIND.y - cy) * 180 / Math.PI;
    const rad = angle * Math.PI / 180;
    const offset = (at?.headHeight ?? entry.headSize * 1.6) * scale / 2;
    const x = cx - Math.sin(rad) * offset;
    const y = cy + Math.cos(rad) * offset;
    return { uid, flower, color, x, y, angle, scale, z: cy,
      stemLength: Math.hypot(x - BIND.x, y - BIND.y) };
  }).sort((a, b) => a.z - b.z);
}
