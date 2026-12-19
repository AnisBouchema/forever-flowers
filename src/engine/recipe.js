/** @typedef {typeof import('../config/shop.config.js').default} Config */
/** @typedef {{uid: string, flower: string, color: string}} Stem */
/** @typedef {{stems: Stem[], nextUid?: number | string, wrap: string, ribbon: {style: string, color: string}, addOns: string[], name: string}} Design */

/** @param {Config} config @returns {Design} */
export function createDesign(config) {
  return {
    stems: [],
    wrap: config.wraps.find(w => w.inStock !== false)?.id ?? '',
    ribbon: { style: config.ribbons.styles[0].id, color: config.ribbons.colors[0].id },
    addOns: [],
    name: '',
  };
}

function available(items, id) {
  return items.some(item => item.id === id && item.inStock !== false);
}

const validUid = uid => typeof uid === 'string' && /^[\w-]{1,64}$/.test(uid);

// Older designs lack a counter. Recover it before a removal can erase the highest id.
function nextStemUid({ stems, nextUid }) {
  const validCounter = (Number.isSafeInteger(nextUid) && nextUid > 0) ||
    (typeof nextUid === 'string' && /^[1-9]\d{0,63}$/.test(nextUid));
  let next = validCounter ? BigInt(nextUid) : 1n;
  for (const { uid } of stems) {
    if (!/^s[1-9]\d{0,62}$/.test(uid)) continue;
    const serial = BigInt(uid.slice(1));
    if (serial >= next) next = serial + 1n;
  }
  return next;
}

// Keep the counter JSON-safe even for imported ids beyond integer precision.
function savedCounter(next) {
  return next <= Number.MAX_SAFE_INTEGER ? Number(next) : String(next);
}

function stemError(flowerId, colorId, config) {
  const flower = config.flowers.find(f => f.id === flowerId);
  if (!flower) return 'Pick a flower from the menu.';
  const color = config.colors.find(c => c.id === colorId);
  if (!color || !flower.colors.includes(colorId)) return 'Pick a colour for this flower.';
  if (flower.inStock === false) return 'That flower is sold out.';
  if (color.inStock === false) return 'That colour is sold out. Try another one.';
  return null;
}

/** @param {Design} design @param {string} flowerId @param {string} colorId @param {Config} config */
export function addStem(design, flowerId, colorId, config, qty = 1) {
  const error = stemError(flowerId, colorId, config);
  if (error) return { design, added: 0, error };
  if (!Number.isInteger(qty) || qty < 1) {
    return { design, added: 0, error: 'Choose a whole number of stems.' };
  }

  const { maxStems } = config.ordering;
  const added = Math.max(0, Math.min(qty, maxStems - design.stems.length));
  let next = nextStemUid(design);
  const stems = design.stems.slice();
  for (let i = 0; i < added; i++) {
    stems.push({ uid: 's' + next++, flower: flowerId, color: colorId });
  }
  return {
    design: added ? { ...design, stems, nextUid: savedCounter(next) } : design,
    added,
    error: added < qty ? 'Each bouquet holds up to ' + maxStems + ' stems.' : null,
  };
}

/**
 * Make the bouquet's `flowerId` stems an even mix of `colorIds`, `count` stems in total.
 * Stems that already match are kept (same uid), so the live stage only animates the change.
 * Other flowers in the design are left alone.
 * @param {Design} design @param {string} flowerId @param {string[]} colorIds @param {number} count @param {Config} config
 */
export function fillMix(design, flowerId, colorIds, count, config) {
  const colors = [...new Set(colorIds)].filter(id => !stemError(flowerId, id, config));
  if (!colors.length) return { design, added: 0, error: 'Pick at least one colour.' };
  const others = design.stems.filter(s => s.flower !== flowerId);
  const room = config.ordering.maxStems - others.length;
  const total = Math.max(0, Math.min(Number.isInteger(count) ? count : 0, room));
  const want = new Map(colors.map(c => [c, 0]));
  for (let i = 0; i < total; i++) want.set(colors[i % colors.length], want.get(colors[i % colors.length]) + 1);
  const have = new Map();
  const stems = [];
  for (const stem of design.stems) {
    if (stem.flower !== flowerId) { stems.push(stem); continue; }
    const n = have.get(stem.color) ?? 0;
    if (n < (want.get(stem.color) ?? 0)) { stems.push(stem); have.set(stem.color, n + 1); }
  }
  let next = nextStemUid(design);
  let added = 0;
  // Add the missing stems interleaved so the colours spread across the bouquet.
  for (let i = 0; stems.length - others.length < total && i < total * colors.length; i++) {
    const color = colors[i % colors.length];
    if ((have.get(color) ?? 0) >= want.get(color)) continue;
    stems.push({ uid: 's' + next++, flower: flowerId, color });
    have.set(color, (have.get(color) ?? 0) + 1);
    added++;
  }
  return {
    design: { ...design, stems, nextUid: savedCounter(next) },
    added,
    error: total < count ? 'Each bouquet holds up to ' + config.ordering.maxStems + ' stems.' : null,
  };
}

/** @param {Design} design @param {string} uid */
export function removeStem(design, uid) {
  const stems = design.stems.filter(s => s.uid !== uid);
  return { ...design, nextUid: savedCounter(nextStemUid(design)), stems };
}

/** @param {Design} design @param {string} uid @param {string} colorId @param {Config} config */
export function recolorStem(design, uid, colorId, config) {
  const stem = design.stems.find(s => s.uid === uid);
  if (!stem || stemError(stem.flower, colorId, config)) return design;
  return { ...design, stems: design.stems.map(s => s === stem ? { ...s, color: colorId } : s) };
}

/** @param {Design} design @param {string} flowerId @param {string} colorId */
export function removeGroup(design, flowerId, colorId) {
  const stems = design.stems.filter(s => s.flower !== flowerId || s.color !== colorId);
  return { ...design, nextUid: savedCounter(nextStemUid(design)), stems };
}

/** @param {Design} design @param {string} wrap */
export function setWrap(design, wrap) {
  return { ...design, wrap };
}

/** @param {Design} design @param {Partial<Design['ribbon']>} ribbon */
export function setRibbon(design, ribbon) {
  return { ...design, ribbon: { ...design.ribbon, ...ribbon } };
}

/** @param {Design} design @param {string} id */
export function toggleAddOn(design, id) {
  const addOns = design.addOns.includes(id)
    ? design.addOns.filter(a => a !== id)
    : [...design.addOns, id];
  return { ...design, addOns };
}

/** @param {Design} design @param {string} name */
export function setName(design, name) {
  const clean = name.replace(/[\p{Cc}\u2028\u2029<>]/gu, '').trim();
  return { ...design, name: Array.from(clean).slice(0, 40).join('').trimEnd() };
}

/** @param {Design} design @param {Config} config */
export function groupStems(design, config) {
  const groups = [];
  for (const { flower, color, uid } of design.stems) {
    let group = groups.find(g => g.flower === flower && g.color === color);
    if (!group) {
      group = { flower, color, qty: 0, uids: [] };
      groups.push(group);
    }
    group.uids.push(uid);
    group.qty++;
  }
  return groups.map(group => {
    const flower = config.flowers.find(f => f.id === group.flower);
    const color = config.colors.find(c => c.id === group.color);
    const noun = group.qty === 1 ? flower?.name : flower?.plural;
    const standardGreen = flower?.role === 'greenery' && group.color === flower.defaultColor;
    let shade = standardGreen || flower?.colors.length === 1 ? '' : color?.name;
    // 'Sunflower Gold' + 'Sunflowers' reads twice; keep only the color word.
    if (shade && flower?.name && shade.toLowerCase().includes(flower.name.toLowerCase())) shade = shade.replace(new RegExp(flower.name, 'i'), '').trim();
    const label = [group.qty, shade, noun ?? group.flower].filter(Boolean).join(' ');
    return { ...group, label };
  });
}

/** @param {Design} design @param {Config} config */
export function describeStems(design, config) {
  return groupStems(design, config).map(g => g.label).join(', ');
}

/** @param {Config['signatures'][number]} signature @param {string} sizeId @param {Config} config */
export function designFromSignature(signature, sizeId, config) {
  const factor = config.sizes.find(s => s.id === sizeId)?.factor ?? 1;
  const { stems, wrap, ribbon, addOns } = signature.recipe;
  let design = createDesign(config);
  for (const { flower, color, qty } of stems) {
    const count = Math.max(1, Math.round(qty * factor));
    design = addStem(design, flower, color, config, count).design;
  }
  return { ...design, wrap, ribbon: { ...ribbon }, addOns: [...addOns] };
}

// A run stores [flower, color, count] and, after an edit, an optional first uid.
// Each id is written once, then referenced by its index in this link's dictionary.
// This lets the shop change the catalog order without breaking links.
/** @param {Design} design @returns {string} */
export function encodeDesign(design) {
  const runs = [];
  const ids = new Map();
  function code(id) {
    if (ids.has(id)) return ids.get(id);
    ids.set(id, ids.size);
    return id;
  }
  let previous = 0;
  design.stems.forEach(({ uid, flower, color }, index) => {
    const last = runs.at(-1);
    const previousStem = design.stems[index - 1];
    const serial = /^s[1-9]\d{0,9}$/.test(uid) ? Number(uid.slice(1)) : 0;
    if (previousStem?.flower === flower && previousStem.color === color && previous && serial === previous + 1) {
      last[2]++;
    } else {
      const row = [code(flower), code(color), 1];
      if (serial !== index + 1) row.push(serial || uid);
      runs.push(row);
    }
    previous = serial;
  });
  const { wrap, ribbon, addOns, name } = design;
  const data = [1, runs, wrap, ribbon.style, ribbon.color, addOns, name];
  // Keep the original seven-field link unless a deleted uid would be lost.
  if (design.nextUid !== undefined && design.nextUid !== savedCounter(nextStemUid({ stems: design.stems }))) {
    data.push(design.nextUid);
  }
  const json = JSON.stringify(data);
  const bytes = new TextEncoder().encode(json);
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

/** @param {string} str @param {Config} config @returns {Design | null} */
export function decodeDesign(str, config) {
  try {
    if (typeof str !== 'string' || str.length > 8192 || !/^[\w-]+$/.test(str)) return null;
    const binary = atob(str.replaceAll('-', '+').replaceAll('_', '/'));
    const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (!Array.isArray(data) || ![7, 8].includes(data.length) || data[0] !== 1) return null;
    const [, runs, wrap, style, color, extras, name, nextUid] = data;
    if (!Array.isArray(runs) || !Array.isArray(extras) || typeof name !== 'string') return null;

    const design = createDesign(config);
    if (available(config.wraps, wrap)) design.wrap = wrap;
    if (available(config.ribbons.styles, style)) design.ribbon.style = style;
    if (available(config.ribbons.colors, color)) design.ribbon.color = color;
    design.addOns = [...new Set(extras.filter(id => available(config.addOns, id)))];

    const used = new Set();
    const ids = [];
    function readId(value) {
      if (Number.isInteger(value)) return ids[value];
      if (typeof value !== 'string') return undefined;
      ids.push(value);
      return value;
    }
    let next = 1;
    for (const row of runs) {
      const remaining = config.ordering.maxStems - design.stems.length;
      if (remaining <= 0) break;
      if (!Array.isArray(row)) continue;
      const [flowerCode, shadeCode, qty, first = design.stems.length + 1] = row;
      const flower = readId(flowerCode);
      const shade = readId(shadeCode);
      if (!Number.isInteger(qty) || qty <= 0 || stemError(flower, shade, config)) continue;
      for (let i = 0; i < Math.min(qty, remaining); i++) {
        let uid = Number.isSafeInteger(first) && first > 0 ? 's' + (first + i) : first;
        if (!validUid(uid) || used.has(uid)) {
          while (used.has('s' + next)) next++;
          uid = 's' + next++;
        }
        used.add(uid);
        design.stems.push({ uid, flower, color: shade });
      }
    }
    if (runs.length && !design.stems.length) return null;
    if (design.stems.length || nextUid !== undefined) {
      design.nextUid = savedCounter(nextStemUid({ stems: design.stems, nextUid }));
    }
    return setName(design, name);
  } catch {
    return null;
  }
}

// A saved price belongs to the exact selections. Reject a stale item instead of
// silently replacing an unavailable option as we do for editable share links.
/** @param {Design} design @param {Config} [config] @returns {Design | null} */
export function restoreCartDesign(design, config) {
  const { stems, wrap, ribbon, addOns, name } = design ?? {};
  if (typeof name !== 'string' || typeof wrap !== 'string' ||
      typeof ribbon?.style !== 'string' || typeof ribbon.color !== 'string' ||
      !Array.isArray(addOns) || !addOns.every(id => typeof id === 'string') ||
      !Array.isArray(stems) || (config && stems.length > config.ordering.maxStems)) return null;
  if (config && (!available(config.wraps, wrap) || !available(config.ribbons.styles, ribbon.style) ||
      !available(config.ribbons.colors, ribbon.color) || !addOns.every(id => available(config.addOns, id)))) {
    return null;
  }
  const seen = new Set();
  for (const stem of stems) {
    if (!validUid(stem?.uid) || seen.has(stem.uid) ||
        typeof stem.flower !== 'string' || typeof stem.color !== 'string' ||
        (config && stemError(stem.flower, stem.color, config))) return null;
    seen.add(stem.uid);
  }
  const clean = { stems, wrap, ribbon, addOns: [...new Set(addOns)], name };
  if (design.nextUid !== undefined) clean.nextUid = savedCounter(nextStemUid(design));
  return setName(clean, name);
}
