import { restoreCartDesign } from './recipe.js';
import { toCents } from './pricing.js';

/** @typedef {import('./recipe.js').Config} Config */
/** @typedef {{id: string, kind: 'signature' | 'custom', title: string, qty: number,
 * unitPrice: number, design: import('./recipe.js').Design,
 * details: {sizeId?: string, signatureId?: string}}} Item */
/** @typedef {Item[]} Cart */

const KEY = 'ff.bag.v1';

/** @returns {Cart} */
export function createCart() {
  return [];
}

/** @param {Cart} cart @param {Item} item */
export function addItem(cart, item) {
  const existing = cart.find(i => i.id === item.id);
  return existing ? updateQty(cart, item.id, existing.qty + item.qty) : [...cart, item];
}

/** @param {Cart} cart @param {string} id @param {number} qty */
export function updateQty(cart, id, qty) {
  if (qty === 0) return removeItem(cart, id);
  if (!Number.isSafeInteger(qty) || qty < 0) return cart;
  return cart.map(i => i.id === id ? { ...i, qty } : i);
}

/** @param {Cart} cart @param {string} id */
export function removeItem(cart, id) {
  return cart.filter(i => i.id !== id);
}

/** @param {Cart} cart @param {Config} config @param {{delivery?: boolean}} [options] */
export function cartTotals(cart, config, { delivery = false } = {}) {
  const count = cart.reduce((sum, i) => sum + i.qty, 0);
  const subtotal = cart.reduce((sum, i) => sum + toCents(i.unitPrice) * i.qty, 0);
  const fee = delivery && count ? toCents(config.ordering.deliveryFee) : 0;
  return { count, subtotal: subtotal / 100, deliveryFee: fee / 100, total: (subtotal + fee) / 100 };
}

function validItem(item) {
  return typeof item?.id === 'string' && item.id.trim().length > 0 &&
    (item.kind === 'signature' || item.kind === 'custom') &&
    typeof item.title === 'string' && Number.isInteger(item.qty) && item.qty >= 1 && item.qty <= 99 &&
    Number.isFinite(item.unitPrice) && item.unitPrice >= 0 && item.unitPrice <= 10000 &&
    item.details && typeof item.details === 'object' && !Array.isArray(item.details);
}

// Reading the localStorage property itself can throw when storage is blocked.
/** @param {Pick<Storage, 'getItem'>} [storage] @param {Config} [config] @returns {Cart} */
export function loadCart(storage, config) {
  try {
    if (storage === undefined) storage = globalThis.localStorage;
    const cart = JSON.parse(storage?.getItem(KEY) ?? 'null');
    if (!Array.isArray(cart)) return createCart();
    const result = createCart();
    const seen = new Set();
    for (const item of cart) {
      if (!validItem(item) || seen.has(item.id)) continue;
      const design = restoreCartDesign(item.design, config);
      if (!design) continue;
      seen.add(item.id);
      result.push({ ...item, design });
    }
    return result;
  } catch {
    return createCart();
  }
}

/** @param {Cart} cart @param {Pick<Storage, 'setItem'>} [storage] @returns {boolean} */
export function saveCart(cart, storage) {
  try {
    if (storage === undefined) storage = globalThis.localStorage;
    if (!storage) return false;
    storage.setItem(KEY, JSON.stringify(cart));
    return true;
  } catch {
    return false;
  }
}
