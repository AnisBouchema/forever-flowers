import { describeStems } from './recipe.js';
import { formatMoney, toCents } from './pricing.js';

/** @typedef {import('./recipe.js').Config} Config */
/** @typedef {{name: string, channel: string, handle: string, fulfilment: 'pickup' | 'delivery',
 * address?: string, neededBy: string, giftMessage?: string}} Checkout */
/** @typedef {{id: string, form: Checkout, cart: import('./cart.js').Cart,
 * totals: ReturnType<typeof import('./cart.js').cartTotals>}} Order */

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const pad = n => String(n).padStart(2, '0');

/** @param {Date} [date] @param {() => number} [rand] */
export function makeOrderId(date = new Date(), rand = Math.random) {
  const code = Array.from({ length: 4 }, () => alphabet[Math.floor(rand() * alphabet.length)]).join('');
  return 'PT-' + pad(date.getMonth() + 1) + pad(date.getDate()) + '-' + code;
}

// Local noon keeps a date-only input on its calendar day across time zones and DST.
function calendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + 'T12:00:00');
  return date.getDate() === Number(value.slice(-2)) ? date : null;
}

/** @param {Partial<Checkout>} form @param {Config} config @param {Date} [today] */
export function validateCheckout(form, config, today = new Date()) {
  const errors = {};
  const filled = value => typeof value === 'string' && value.trim() !== '';
  if (!filled(form.name)) errors.name = 'Add your name.';
  if (!config.channels.some(c => c.id === form.channel)) errors.channel = 'Choose how we can reach you.';
  if (!filled(form.handle)) errors.handle = 'Add your contact details.';
  if (form.fulfilment !== 'pickup' && form.fulfilment !== 'delivery') {
    errors.fulfilment = 'Choose pickup or delivery.';
  } else if (form.fulfilment === 'delivery' && !filled(form.address)) {
    errors.address = 'Add a delivery address.';
  }

  const days = config.ordering.minLeadDays;
  const earliest = new Date(today.getFullYear(), today.getMonth(), today.getDate() + days, 12);
  const neededBy = calendarDate(form.neededBy);
  if (!neededBy) errors.neededBy = 'Pick a valid date.';
  else if (neededBy < earliest) {
    errors.neededBy = 'Pick a date at least ' + days + (days === 1 ? ' day' : ' days') + ' out so we can make it.';
  }
  if (Array.from(form.giftMessage ?? '').length > 200) {
    errors.giftMessage = 'Keep your gift note to 200 characters.';
  }
  return { ok: Object.keys(errors).length === 0, errors };
}

function plain(value) {
  return String(value ?? '').replace(/\u2014/g, '-')
    .replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u200D\u20E3]/gu, '')
    .replace(/\s+/g, ' ').trim();
}

/** @param {Order} order @param {Config} config */
export function buildOrderMessage({ id, form, cart, totals }, config) {
  const money = amount => formatMoney(amount, config);
  const label = (items, key) => items.find(i => i.id === key)?.name ?? key;
  const channel = config.channels.find(c => c.id === form.channel)?.label ?? form.channel;
  const lines = [
    '🌷 New order ' + plain(id),
    'Name: ' + plain(form.name),
    'Contact: ' + plain(channel) + ' ' + plain(form.handle),
    '',
  ];
  cart.forEach(({ kind, title, qty, unitPrice, design, details }, index) => {
    const size = kind === 'signature' ? label(config.sizes, details.sizeId ?? 'classic') : design.stems.length + ' stems';
    const price = toCents(unitPrice) * qty / 100;
    const wrap = label(config.wraps, design.wrap);
    const style = label(config.ribbons.styles, design.ribbon.style);
    const color = label(config.ribbons.colors, design.ribbon.color);
    const extras = design.addOns.map(key => label(config.addOns, key)).join(', ') || 'None';
    lines.push(
      (index + 1) + ') ' + plain(title) + ' (' + plain(size) + ') x' + qty + '  ' + money(price),
      '   ' + plain(describeStems(design, config)),
      '   Wrap: ' + plain(wrap) + '. Ribbon: ' + plain(style) + ', ' + plain(color) + (config.addOns.length ? '. Extras: ' + plain(extras) : ''),
    );
  });

  const destination = form.fulfilment === 'delivery'
    ? 'Delivery to ' + plain(form.address)
    : 'Pickup at ' + plain(config.brand.pickupArea);
  const date = calendarDate(form.neededBy);
  const neededBy = date?.toLocaleDateString(config.brand.locale, {
    weekday: 'short', month: 'short', day: 'numeric',
  }).replaceAll(',', '') ?? form.neededBy;
  lines.push('',
    'Subtotal: ' + money(totals.subtotal),
    'Delivery: ' + money(totals.deliveryFee),
    'Total: ' + money(totals.total),
    'Pickup or delivery: ' + destination,
    'Needed by: ' + plain(neededBy),
  );
  if (plain(form.giftMessage)) lines.push('Gift note: "' + plain(form.giftMessage) + '"');
  return lines.join('\n');
}

/** @param {Config} config */
export function instagramDmUrl(config) {
  return 'https://ig.me/m/' + config.brand.instagramHandle.replace(/^@/, '');
}
