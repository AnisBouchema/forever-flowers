/** @typedef {import('./recipe.js').Config} Config */
/** @typedef {import('./recipe.js').Design} Design */

// Shift the decimal point before rounding so half cents such as 1.005 round up.
/** @param {number} amount */
export function toCents(amount) {
  if (!Number.isFinite(amount)) return 0;
  const [coefficient, exponent = '0'] = String(amount).split('e');
  const shifted = Number(coefficient + 'e' + (Number(exponent) + 2));
  return Number.isFinite(shifted) ? Math.round(shifted) : 0;
}

function optionPrice(options, id) {
  return toCents(options.find(o => o.id === id)?.price ?? 0);
}

function extrasPrice(ids, config) {
  return config.addOns.reduce((sum, a) => sum + (ids.includes(a.id) ? toCents(a.price) : 0), 0);
}

/** @param {Design} design @param {Config} config */
export function priceCustom(design, config) {
  const stemCount = design.stems.length;
  const stems = design.stems.reduce((sum, stem) => sum + optionPrice(config.flowers, stem.flower), 0);
  const tier = (config.bundleDiscounts ?? [])
    .filter(t => t.minStems <= stemCount)
    .sort((a, b) => b.minStems - a.minStems)[0];
  const percentOff = tier?.percentOff ?? 0;
  const savings = Math.round(stems * percentOff / 100);
  const wrap = optionPrice(config.wraps, design.wrap);
  const ribbon = optionPrice(config.ribbons.styles, design.ribbon.style);
  const addOns = extrasPrice(design.addOns, config);
  return {
    stemCount,
    stemsSubtotal: stems / 100,
    discount: { percentOff, amount: savings / 100 },
    wrap: wrap / 100,
    ribbon: ribbon / 100,
    addOns: addOns / 100,
    total: (stems - savings + wrap + ribbon + addOns) / 100,
  };
}

/** @param {Config['signatures'][number]} signature @param {string} sizeId
 * @param {string[]} addOnIds @param {Config} config */
export function priceSignature(signature, sizeId, addOnIds, config) {
  const price = config.sizes.some(size => size.id === sizeId) ? signature.prices?.[sizeId] : undefined;
  const base = toCents(Number.isFinite(price) ? price : signature.prices?.classic ?? 0);
  const addOns = extrasPrice(addOnIds, config);
  return { base: base / 100, addOns: addOns / 100, total: (base + addOns) / 100 };
}

/** @param {number} stemCount @param {Config} config */
export function nextBundleHint(stemCount, config) {
  const tier = (config.bundleDiscounts ?? [])
    .filter(t => t.minStems > stemCount && t.minStems <= config.ordering.maxStems)
    .sort((a, b) => a.minStems - b.minStems)[0];
  if (!tier) return null;
  const more = tier.minStems - stemCount;
  return 'Add ' + more + ' more ' + (more === 1 ? 'stem' : 'stems') + ' to save ' + tier.percentOff + '%';
}

/** @param {number} amount @param {Config} config */
export function formatMoney(amount, config) {
  const { locale, currency } = config.brand;
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);
}
