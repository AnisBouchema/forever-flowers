// Shared context for every UI module: config, art, stores and tiny DOM helpers.
import config from '../config/shop.config.js';
import * as art from '../render/photo-art.js';
import { renderBouquetSVG } from '../render/stage.js';
import { ribbonUrl, wrapUrl } from '../render/wrap.js';
import { createStore } from '../engine/store.js';
import { createDesign } from '../engine/recipe.js';
import { loadCart, saveCart } from '../engine/cart.js';
import { formatMoney } from '../engine/pricing.js';

export { config, art, renderBouquetSVG };

export const designStore = createStore(createDesign(config));
export const cartStore = createStore(loadCart(undefined, config));
cartStore.subscribe(cart => saveCart(cart));

export const money = amount => formatMoney(amount, config);
/** Whole-dollar prices without the cents, for headline prices. */
export const shortMoney = amount => money(amount).replace(/\.00$/, '');

const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
export const reducedMotion = () => motionQuery.matches;
export const onMotionChange = fn => motionQuery.addEventListener('change', fn);

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => entities[c]);

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/** Parse one element from markup. Escape every dynamic value with esc() first. */
export function html(markup) {
  const template = document.createElement('template');
  template.innerHTML = markup.trim();
  return template.content.firstElementChild;
}

export const slugify = text => String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'bouquet';
export const nameOf = (items, id) => items.find(i => i.id === id)?.name ?? id;

/** Polite announcements for price and stem count changes. Coalesced so rapid taps read once. */
let liveTimer = 0;
export function announce(message) {
  clearTimeout(liveTimer);
  liveTimer = setTimeout(() => { $('#live').textContent = message; }, 350);
}

export function scrollToEl(el) {
  el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
}

/** Small inline icons. All decorative; the button around them carries the label. */
const svg = (body, extra = '') =>
  `<svg class="icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" ${extra}>${body}</svg>`;
export const icons = {
  bow: svg('<path d="M12 12C9.5 6.5 3.5 5.5 3.5 9.2S9 14.6 12 12Zm0 0c2.500-5.500 8.500-6.500 8.500-2.800S15 14.600 12 12Z"/><path d="M12 12l-3.200 7.500M12 12l3.200 7.500"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  minus: svg('<path d="M5 12h14"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  bag: svg('<path d="M5.500 8.500h13l-1 11h-11z"/><path d="M9 8.500V7a3 3 0 0 1 6 0v1.500"/>'),
  check: svg('<path d="M5 12.500l4.500 4.500L19 7.500"/>'),
  chevron: svg('<path d="M6 9.500l6 6 6-6"/>'),
  copy: svg('<rect x="8.500" y="8.500" width="11" height="11" rx="2.500"/><path d="M15.500 8.500V6.500a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>'),
  link: svg('<path d="M10 14a4 4 0 0 0 5.600 0l3-3a4 4 0 0 0-5.600-5.600l-1 1"/><path d="M14 10a4 4 0 0 0-5.600 0l-3 3a4 4 0 0 0 5.600 5.600l1-1"/>'),
  download: svg('<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 19.500h14"/>'),
  send: svg('<path d="M4 12l16-7-6 15-2.500-6z"/>'),
};

/**
 * The real photo cropped to the flower's head, for small icons. The wrapper keeps the head's aspect ratio
 * and clips the full-stem photo, so the image still loads as one cached file. Size it with .ph-w or .ph-h.
 */
export function headPhoto(flowerId, colorId, alt = '') {
  const p = art.photo(flowerId, colorId);
  if (!p) return '';
  const { x, y, w, h } = p.head;
  const pct = n => Math.round(n * 1000) / 1000;
  return `<span class="ph ${w >= h ? 'ph-w' : 'ph-h'}" style="aspect-ratio:${w} / ${h}"><img src="${esc(art.photoUrl(flowerId, colorId))}" alt="${esc(alt)}" width="${p.width}" height="${p.height}" loading="lazy" decoding="async" style="width:${pct(p.width / w * 100)}%;left:${pct(-x / w * 100)}%;top:${pct(-y / h * 100)}%"></span>`;
}

/** The flower with all its leaves, cropped just below them. The inner svg does the cropping. */
export function fullPhoto(flowerId, colorId) {
  const p = art.photo(flowerId, colorId);
  return p ? `<svg class="ph ph-full" viewBox="0 0 ${p.width} ${p.cut}" aria-hidden="true"><svg width="${p.width}" height="${p.cut}" viewBox="0 0 ${p.width} ${p.cut}"><image href="${esc(art.photoUrl(flowerId, colorId))}" width="${p.width}" height="${p.height}"/></svg></svg>` : '';
}

/** Small photo for chips and swatches. Falls back to a colour dot when a pair has no photo. */
export function photoDot(flowerId, colorId, hex) {
  return headPhoto(flowerId, colorId) || `<span class="dot" style="--c:${esc(hex)}"></span>`;
}

/** Small picture of a folded wrap. Falls back to a colour dot when a paper has no picture. */
export function wrapThumb(wrap) {
  const src = wrapUrl(wrap.id, true);
  return src ? `<img src="${esc(src)}" alt="" width="144" height="167" loading="lazy" decoding="async">`
    : `<span class="dot" style="--c:${esc(wrap.hex)};--edge:${esc(wrap.edge ?? 'transparent')}"></span>`;
}

/** Small picture of a tied bow. Falls back to a colour dot when a colour has no picture. */
export function ribbonThumb(ribbon) {
  const src = ribbonUrl(ribbon.id, true);
  return src ? `<img src="${esc(src)}" alt="" width="120" height="123" loading="lazy" decoding="async">`
    : `<span class="dot" style="--c:${esc(ribbon.hex)}"></span>`;
}

/** Radio or checkbox chip. The native input fills the label so it is keyboard and touch friendly. */
export function chip({ type = 'radio', name, value, checked = false, disabled = false, cls = '', sr = '', face = '', data = '' }) {
  return `<label class="chip ${cls}${disabled ? ' is-disabled' : ''}">
    <input type="${type}" name="${esc(name)}" value="${esc(value)}" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''} ${data}>
    <span class="face">${face}</span>${sr ? `<span class="sr-only">${esc(sr)}</span>` : ''}
  </label>`;
}
