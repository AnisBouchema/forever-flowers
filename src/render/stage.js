import { arrangeWithArt, BIND } from './arrange.js';
import { accessoryDefs, backWrap, butterfly, fairyLights, frontWrap, paperScale,
  pearlPin, pocket, ribbonBow, ribbonUrl, safeHex, wrapUrl } from './wrap.js';
import { stageMotion } from './motion.js';

/** @typedef {import('./arrange.js').Placement} Placement */
/** @typedef {{stems: import('./arrange.js').Stem[], wrap:string, ribbon:{style:string,color:string}, addOns:string[]}} Design */
/** @typedef {typeof import('../config/shop.config.js').default} Config */
/** @typedef {typeof import('./photo-art.js') | typeof import('./flowers.js')} Art */

const NS = 'http://www.w3.org/2000/svg';
const viewBox = '0 0 520 620';
let serial = 0;
const nextId = (base = 'ff') => String(base).replace(/[^a-zA-Z0-9_-]/g, '') + '-' + ++serial;
const xml = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');

function seedFor(uid) {
  let seed = 2166136261;
  for (const char of String(uid)) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
  return seed >>> 0;
}

function random(uid) {
  let seed = seedFor(uid);
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function label(placed, config) {
  const groups = new Map();
  for (const s of placed) {
    const flower = config.flowers.find(f => f.id === s.flower);
    const color = config.colors.find(c => c.id === s.color);
    const key = [color?.name, flower?.name ?? s.flower].filter(Boolean).join(' ');
    const item = groups.get(key) ?? { count: 0, name: key,
      plural: flower?.plural ? [color?.name, flower.plural].filter(Boolean).join(' ') : key };
    item.count++;
    groups.set(key, item);
  }
  return groups.size ? 'Bouquet of ' + Array.from(groups.values(), ({ count, name, plural }) =>
    `${count} ${count === 1 ? name : plural}`).join(', ')
    : 'Empty bouquet wrap. Choose your first flower.';
}

function defs(art, id, scale = 1, wrap) {
  return `<defs>${art.chenilleDefs(id)}${accessoryDefs(id)}<clipPath id="${id}-pocket">${pocket(scale, wrap)}</clipPath>
    </defs>`;
}

function palette(color, hex, shade, light) {
  return { hex: safeHex(color?.hex, hex), shade: safeHex(color?.shade, shade),
    light: safeHex(color?.light, light) };
}

function placement(p, art) {
  return art.ART[p.flower].fullStem ? art.placement?.(p.flower, p.color) : null;
}

// The photo and its extension share the local axis. Project the binding
// into the photo's coordinates so a leaning or offset base ends at the knot.
function extension(p, art) {
  const at = placement(p, art);
  if (!at) return '';
  const rad = p.angle * Math.PI / 180;
  const sin = Math.sin(rad), cos = Math.cos(rad);
  const endY = p.y + p.scale * (at.baseX * sin + at.baseY * cos);
  if (endY >= BIND.y) return '';
  const dx = (BIND.x - p.x) / p.scale, dy = (BIND.y - p.y) / p.scale;
  const d = `M${at.baseX} ${at.baseY}L${dx * cos + dy * sin} ${dy * cos - dx * sin}`;
  const width = Math.max(2.8, (at.headWidth ?? 78) * .048);
  return `<g data-extension="" fill="none" stroke-linecap="round">
    <path d="${d}" stroke="#506C2B" stroke-width="${width + 2 / p.scale}"/>
    <path d="${d}" stroke="#6E8F3A" stroke-width="${width}"/></g>`;
}

function shaft(p, config, art, id) {
  if (art.ART[p.flower].fullStem) return '';
  const green = palette(config.colors.find(c => c.id === 'sage-green'), '#80a574', '#537551', '#b0c79a');
  const rng = random(p.uid);
  const side = rng() > 0.5 ? 1 : -1;
  const leaf = (y, angle, size) => `<g transform="translate(0 ${y}) rotate(${angle}) scale(${size})">${art.leaf(green, rng, { prefix: id })}</g>`;
  return `<path d="M0 2V-212" stroke="#416344" stroke-width="7" stroke-linecap="round"/>
    <path d="M0 2V-212" stroke="#83a36c" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M-1 0V-210" stroke="#bed49a" stroke-width="1.4" stroke-dasharray="1 2" opacity=".8"/>
    ${leaf(-115 - rng() * 25, side * 43, 1.05)}${leaf(-80 - rng() * 18, -side * 51, 0.84)}`;
}

function head(p, config, art, id) {
  const color = config.colors.find(c => c.id === p.color) ?? config.colors[0];
  return art.ART[p.flower]?.draw?.({ id: color?.id, ...palette(color, '#f6c4cf', '#e29aab', '#fce3e9') },
    random(p.uid), { prefix: id }) ?? '';
}

function pins(p, design, config, art, id) {
  if (!design.addOns.includes('pearls') || !art.ART[p.flower] ||
    !config.flowers.some(f => f.id === p.flower && f.role === 'focal')) return '';
  return pearlPin(placement(p, art)?.headHeight ?? art.ART[p.flower].headSize, id);
}

function pose(p) {
  const axis = Math.atan2(p.x - BIND.x, BIND.y - p.y) * 180 / Math.PI;
  return [[axis], [p.stemLength / 210], [-p.stemLength, p.angle - axis, p.scale]];
}

const transforms = [
  angle => `rotate(${angle})`,
  length => `scale(1 ${length})`,
  (y, angle, size) => `translate(0 ${y}) rotate(${angle}) scale(${size})`,
];
const cssTransforms = [
  angle => `rotate(${angle}deg)`,
  length => `scaleY(${length})`,
  (y, angle, size) => `translateY(${y}px) rotate(${angle}deg) scale(${size})`,
];

function stemBody(p, design, config, art, id) {
  const [axis, rod, seat] = pose(p).map((v, i) => transforms[i](...v));
  return `<g data-sway=""><g data-axis="" transform="${axis}">
    <g data-shaft="" transform="${rod}">${shaft(p, config, art, id)}</g>
    <g data-seat="" transform="${seat}"><g data-petals="">
      <g data-tail="">${extension(p, art)}</g><g data-head="">${head(p, config, art, id)}</g><g data-pins="">${pins(p, design, config, art, id)}</g>
    </g></g>
  </g></g>`;
}

function bow(design, config, prefix, id) {
  const color = config.ribbons.colors.find(c => c.id === design.ribbon.color);
  return ribbonBow(design.ribbon.style, color, prefix, id);
}

function lightsFor(placed, art, scale, id) {
  let top = Infinity, bottom = -Infinity, halfWidth = 0;
  for (const p of placed) {
    const at = placement(p, art);
    if (!at?.headHeight || !at.headWidth) return fairyLights(scale, id);
    const rad = p.angle * Math.PI / 180;
    const h = at.headHeight * p.scale;
    const cx = p.x + Math.sin(rad) * h / 2;
    const cy = p.y - Math.cos(rad) * h / 2;
    halfWidth = Math.max(halfWidth, Math.abs(cx - BIND.x) + at.headWidth * p.scale / 2);
    top = Math.min(top, cy - h / 2);
    bottom = Math.max(bottom, cy + h / 2);
  }
  // Fit the wire between the top and bottom rows, including a single bloom.
  const span = bottom - top;
  const yScale = span * .72 / 190;
  return `<g transform="translate(0 ${top + span * .18 - 166 * yScale}) scale(1 ${yScale})">
    ${fairyLights(halfWidth / 188, id)}</g>`;
}

function insect(placed, art, config) {
  let highest = Infinity;
  let x;
  for (const p of placed) {
    const flower = config.flowers.find(f => f.id === p.flower);
    if (!flower || !art.ART[p.flower]) continue;
    const focal = flower.role === 'focal';
    const size = (placement(p, art)?.headHeight ?? art.ART[p.flower].headSize) * p.scale * (focal ? 0.5 : 1);
    const angle = p.angle * Math.PI / 180;
    const y = p.y - Math.cos(angle) * size * 1.8;
    if (y < highest) {
      highest = y;
      x = p.x + Math.sin(angle) * size * 1.8 + size * 0.28;
    }
  }
  return x === undefined ? '' : butterfly(Math.max(40, Math.min(480, x)), Math.max(37, highest));
}

const placeholder = `<g fill="none" stroke="#9c6d76" stroke-linecap="round" opacity=".44">
  <path d="M260 364Q267 277 260 238M264 317Q226 311 225 276Q255 280 264 317M264 299Q270 263 296 264Q293 287 264 299" stroke-width="3" stroke-dasharray="4 7"/>
  <path d="M260 181C277 146 307 182 284 202C320 218 285 252 263 229C243 259 212 226 236 206C204 182 243 151 260 181Z" stroke-width="3"/>
  <circle cx="260" cy="205" r="11" stroke-width="3"/></g>`;

/**
 * Standalone, deterministic art with a private paint namespace per instance.
 * @param {Design} design @param {Config} config @param {Art} art
 * @param {{width?:number,height?:number,idPrefix?:string}} [opts]
 */
export function renderBouquetSVG(design, config, art, { width = 520, height = 620, idPrefix } = {}) {
  const id = nextId(idPrefix);
  const placed = arrangeWithArt(design.stems, config, art.ART);
  const scale = paperScale(placed, art);
  const wrap = config.wraps.find(w => w.id === design.wrap) ?? config.wraps[0];
  const paints = defs(art, id, scale, wrap);
  const stems = placed.map(p => `<g data-uid="${xml(p.uid)}">${stemBody(p, design, config, art, id)}</g>`).join('');
  return `<svg xmlns="${NS}" viewBox="${viewBox}" width="${Number(width)}" height="${Number(height)}" role="img" aria-label="${xml(label(placed, config))}">
    ${paints}${backWrap(wrap, scale, id)}
    ${placed.length ? `<g clip-path="url(#${id}-pocket)" transform="translate(260 450)">${stems}</g>` : placeholder}
    ${placed.length && design.addOns.includes('lights') ? lightsFor(placed, art, scale, id) : ''}
    ${frontWrap(wrap, scale, id)}${bow(design, config, id, id)}
    ${placed.length && design.addOns.includes('butterfly') ? insect(placed, art, config) : ''}
  </svg>`;
}

function group(parent, markup = '') {
  const node = document.createElementNS(NS, 'g');
  node.innerHTML = markup;
  parent.append(node);
  return node;
}

/**
 * @param {Element} containerEl @param {Config} config @param {Art} art
 * @param {{reducedMotion?:boolean}} [opts]
 * @returns {{update(design:Design):void,destroy():void}}
 */
export function createStage(containerEl, config, art, { reducedMotion = false } = {}) {
  const id = nextId();
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('role', 'img');
  svg.setAttribute('width', '100%');
  svg.setAttribute('height', '100%');
  svg.setAttribute('data-stage', id);
  svg.innerHTML = defs(art, id) + `<style>
    @keyframes ${id}-shine {0%,100%{opacity:.42}50%{opacity:1}}
    @media (prefers-reduced-motion: no-preference) {
      [data-stage="${id}"]:not([data-reduced]) .ff-light {animation:${id}-shine 2.6s ease-in-out infinite}
      [data-stage="${id}"][data-paused] .ff-light {animation-play-state:paused}
    }</style>`;
  const back = group(svg), empty = group(svg), flowers = group(svg), lamps = group(svg);
  const front = group(svg), ribbon = group(svg), butterflyLayer = group(svg);
  flowers.setAttribute('clip-path', `url(#${id}-pocket)`);
  flowers.setAttribute('transform', 'translate(260 450)');
  containerEl.replaceChildren(svg);
  const motion = stageMotion(svg, reducedMotion);
  const records = new Map();
  let previousWrap, previousScale, previousBow, lastLights;
  let destroyed = false;

  function swap(layer, markup, unfold = false) {
    const old = layer.lastElementChild;
    if (old) motion.fade(old, true);
    const next = group(layer, markup);
    if (old) motion.fade(next, false, unfold);
    return next;
  }

  function add(p, design) {
    const node = group(flowers, stemBody(p, design, config, art, id));
    node.dataset.uid = p.uid;
    const sway = node.querySelector('[data-sway]');
    const petals = node.querySelector('[data-petals]');
    const parts = ['axis', 'shaft', 'seat'].map(key => node.querySelector(`[data-${key}]`));
    const record = { node, sway, parts, petals, p, tail: node.querySelector('[data-tail]'), pins: node.querySelector('[data-pins]'),
      head: node.querySelector('[data-head]'), enter: motion.enter(node, petals, p.x < 260 ? 1 : -1) };
    motion.sway(sway, seedFor(p.uid));
    records.set(p.uid, record);
    return record;
  }

  function updateStem(record, p, design) {
    const old = record.p;
    if (old.color !== p.color || old.flower !== p.flower) {
      record.cancelFade?.();
      const prior = record.head;
      const outgoing = motion.fade(prior, true);
      record.head = group(record.petals, head(p, config, art, id));
      record.head.dataset.head = '';
      record.petals.insertBefore(record.head, record.pins);
      const incoming = motion.fade(record.head);
      record.cancelFade = () => {
        outgoing.cancel();
        incoming.cancel();
        prior.remove();
      };
    }
    const pin = pins(p, design, config, art, id);
    if (Boolean(pin) !== record.pins.hasChildNodes() || old.flower !== p.flower || old.color !== p.color) {
      record.pins.innerHTML = pin;
    }
    if (old.flower !== p.flower) record.parts[1].innerHTML = shaft(p, config, art, id);
    if (old.x !== p.x || old.y !== p.y || old.angle !== p.angle || old.scale !== p.scale ||
        old.color !== p.color || old.flower !== p.flower) record.tail.innerHTML = extension(p, art);
    const before = pose(old);
    pose(p).forEach((v, i) => {
      if (v.every((n, j) => n === before[i][j])) return;
      record.parts[i].setAttribute('transform', transforms[i](...v));
      motion.move(record.parts[i], before[i], v, cssTransforms[i]);
    });
    record.p = p;
  }

  // Wait for new colours together. Only the latest request may commit,
  // even when a removal or destroy arrives while a photo is decoding.
  let revision = 0;
  function update(design) {
    if (destroyed) return;
    const current = ++revision;
    const placed = arrangeWithArt(design.stems, config, art.ART);
    const photos = new Set(placed.map(p => placement(p, art)?.href).filter(Boolean));
    for (const href of [wrapUrl(design.wrap), ribbonUrl(design.ribbon.color)]) if (href) photos.add(href);
    const pending = [...photos].map(preload).filter(Boolean);
    if (!pending.length) return paint(design, placed);
    Promise.all(pending).then(() => {
      if (!destroyed && revision === current) paint(design, placed);
    });
  }

  function paint(design, placed) {
    const scale = paperScale(placed, art);
    const wanted = new Set(placed.map(p => p.uid));
    svg.setAttribute('aria-label', label(placed, config));
    for (const [uid, record] of records) {
      if (wanted.has(uid)) continue;
      // Release the key before starting the exit, which may finish immediately.
      records.delete(uid);
      delete record.node.dataset.uid;
      record.enter.cancel();
      record.cancelFade?.();
      motion.exit(record.node, () => {
        // Only the detached record owns these nodes, even if uid was reused.
        motion.forget(record.sway);
        record.node.remove();
      });
    }

    let cursor = flowers.firstElementChild;
    for (const p of placed) {
      const existing = records.get(p.uid);
      const record = existing ?? add(p, design);
      if (existing) updateStem(record, p, design);
      if (cursor !== record.node) flowers.insertBefore(record.node, cursor);
      cursor = record.node.nextElementSibling;
    }
    if (!placed.length && !empty.hasChildNodes()) empty.innerHTML = placeholder;
    if (placed.length && empty.hasChildNodes()) empty.replaceChildren();
    if (design.wrap !== previousWrap || previousScale !== scale) {
      const wrap = config.wraps.find(w => w.id === design.wrap) ?? config.wraps[0];
      svg.querySelector('#' + id + '-pocket').innerHTML = pocket(scale, wrap);
      const prefix = nextId();
      swap(back, backWrap(wrap, scale, prefix), previousWrap !== design.wrap);
      swap(front, frontWrap(wrap, scale, prefix), previousWrap !== design.wrap);
      previousWrap = design.wrap;
      previousScale = scale;
    }
    const bowKey = design.ribbon.style + '/' + design.ribbon.color;
    if (previousBow !== bowKey) {
      swap(ribbon, bow(design, config, nextId(), id));
      previousBow = bowKey;
    }
    const lights = placed.length && design.addOns.includes('lights') ? lightsFor(placed, art, scale, id) : '';
    if (lastLights !== lights) {
      lamps.innerHTML = lights;
      lastLights = lights;
    }
    butterflyLayer.innerHTML = placed.length && design.addOns.includes('butterfly') ? insect(placed, art, config) : '';
  }

  function destroy() {
    destroyed = true;
    motion.destroy();
    records.clear();
    svg.remove();
  }
  return { update, destroy };
}

const decoded = new Map();
function preload(href) {
  if (decoded.has(href)) return decoded.get(href).pending;
  const image = new Image();
  image.src = href;
  const pending = new Promise(resolve => {
    const timer = setTimeout(resolve, 1600);
    image.decode().then(() => {
      decoded.set(href, { image });
    }, () => decoded.delete(href)).finally(() => {
      clearTimeout(timer);
      resolve();
    });
  });
  decoded.set(href, { image, pending });
  return pending;
}
