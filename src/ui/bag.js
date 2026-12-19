// Bag drawer: items, checkout and order summary live in one <dialog> opened with showModal().
import { $, art, cartStore, config, esc, icons, money, nameOf, reducedMotion, renderBouquetSVG, scrollToEl } from './ctx.js';
import { addItem, cartTotals, removeItem, updateQty } from '../engine/cart.js';
import { describeStems } from '../engine/recipe.js';
import { mountCheckout, mountDone, resetCheckout } from './checkout.js';
import { toast } from './toast.js';

const dialog = $('#bag');
const body = $('#bag-body');
const foot = $('#bag-foot');
const title = $('#bag-title');
const countEl = $('#bag-count');
const bagButton = $('#bag-btn');

let view = 'items';
let order = null;
let opener = null;
const thumbs = new Map();

export function addToBag(item, { quiet = false } = {}) {
  cartStore.set(cart => addItem(cart, item));
  if (!quiet) toast(`${item.title} is in your bag.`, { action: { label: 'View bag', onClick: () => openBag() } });
}

function thumb(item) {
  if (!thumbs.has(item.id)) thumbs.set(item.id, renderBouquetSVG(item.design, config, art, { width: 78, height: 93, idPrefix: 'thumb' }));
  return thumbs.get(item.id);
}

function itemDetails(item) {
  const { design, details } = item;
  const bits = [];
  if (item.kind === 'signature') bits.push(nameOf(config.sizes, details.sizeId ?? 'classic'));
  else bits.push('Custom');
  bits.push(`${nameOf(config.wraps, design.wrap)} wrap`);
  bits.push(`${nameOf(config.ribbons.styles, design.ribbon.style)}, ${nameOf(config.ribbons.colors, design.ribbon.color).toLowerCase()}`);
  if (design.addOns.length) bits.push(design.addOns.map(id => nameOf(config.addOns, id)).join(', '));
  return bits.join(' · ');
}

function itemsView() {
  const cart = cartStore.get();
  title.textContent = 'Your bag';
  if (!cart.length) {
    body.innerHTML = `<div class="empty">
      <span class="empty-bow">${icons.bow}</span>
      <p class="empty-title">Your bag is empty</p>
      <p class="muted">Pick a ready-made bouquet or build your own.</p>
      <a class="btn btn-primary" href="#shop" data-jump="shop">Browse bouquets</a></div>`;
    foot.innerHTML = '';
    return;
  }
  body.innerHTML = `<ul class="bag-list">${cart.map(item => `
    <li class="bag-item" data-id="${esc(item.id)}">
      <div class="bag-thumb">${thumb(item)}</div>
      <div class="bag-info">
        <p class="bag-name">${esc(item.title)}</p>
        <p class="bag-recipe">${esc(describeStems(item.design, config))}</p>
        <p class="bag-meta">${esc(itemDetails(item))}</p>
        <div class="bag-row">
          <div class="qty" role="group" aria-label="Quantity of ${esc(item.title)}">
            <button type="button" data-qty="-1" aria-label="One fewer">${icons.minus}</button>
            <output>${item.qty}</output>
            <button type="button" data-qty="1" aria-label="One more">${icons.plus}</button>
          </div>
          <button type="button" class="text-btn" data-remove>Remove</button>
          <span class="bag-price num">${money(Math.round(item.unitPrice * 100) * item.qty / 100)}</span>
        </div>
      </div>
    </li>`).join('')}</ul>`;
  const t = cartTotals(cart, config);
  foot.innerHTML = `<dl class="totals"><div class="grand"><dt>Subtotal</dt><dd class="num">${money(t.subtotal)}</dd></div></dl>
    <button type="button" class="btn btn-primary btn-block" data-checkout>Checkout</button>
    <p class="fine">Delivery fee is added at checkout if you choose delivery.</p>`;
}

function checkoutView() {
  title.textContent = 'Checkout';
  mountCheckout(body, foot, {
    onBack: () => show('items'),
    onSuccess: o => { order = o; show('done'); },
  });
}

function doneView() {
  title.textContent = 'Order ready';
  mountDone(body, foot, order, {
    onNew: () => {
      cartStore.set(() => []);
      order = null;
      resetCheckout();
      show('items');
    },
  });
}

function show(next, { focus = true } = {}) {
  view = next;
  ({ items: itemsView, checkout: checkoutView, done: doneView })[next]();
  body.scrollTop = 0;
  dialog.dataset.view = next;
  if (focus) title.focus({ preventScroll: true });
}

export function openBag() {
  if (dialog.open) return;
  opener = document.activeElement;
  show(order ? 'done' : 'items', { focus: false });
  dialog.showModal();
  dialog.querySelector('[data-close]').focus({ preventScroll: true });
}

function closeBag() {
  if (!dialog.open || dialog.dataset.closing) return;
  if (reducedMotion()) return finish();
  dialog.dataset.closing = '1';
  setTimeout(finish, 200);
  function finish() {
    delete dialog.dataset.closing;
    dialog.close();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  }
}

function bump() {
  if (reducedMotion()) return;
  countEl.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }],
    { duration: 300, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' });
}

let lastCount = -1;
function syncCount() {
  const { count } = cartTotals(cartStore.get(), config);
  countEl.textContent = count;
  countEl.hidden = count === 0;
  bagButton.setAttribute('aria-label', count ? `Bag, ${count} ${count === 1 ? 'item' : 'items'}` : 'Bag, empty');
  if (lastCount >= 0 && count > lastCount) bump();
  lastCount = count;
}

export function initBag() {
  bagButton.addEventListener('click', () => openBag());
  syncCount();
  cartStore.subscribe(() => {
    syncCount();
    if (dialog.open && view === 'items') {
      const hadFocus = body.contains(document.activeElement);
      itemsView();
      if (hadFocus && !body.contains(document.activeElement)) body.querySelector('button, a')?.focus({ preventScroll: true }) ?? dialog.querySelector('[data-close]').focus();
    }
  });

  // Esc and the backdrop use the same animated close as the X button.
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeBag(); });
  dialog.addEventListener('click', event => { if (event.target === dialog) closeBag(); });
  $('[data-close]', dialog).addEventListener('click', closeBag);

  body.addEventListener('click', event => {
    const jump = event.target.closest('[data-jump]');
    if (jump) {
      event.preventDefault();
      closeBag();
      setTimeout(() => scrollToEl($('#' + jump.dataset.jump)), reducedMotion() ? 0 : 220);
      return;
    }
    const row = event.target.closest('.bag-item');
    if (!row) return;
    const id = row.dataset.id;
    const qty = event.target.closest('[data-qty]');
    if (qty) {
      const item = cartStore.get().find(i => i.id === id);
      cartStore.set(cart => updateQty(cart, id, Math.min(99, item.qty + Number(qty.dataset.qty))));
      // Keep focus on the same stepper button after the list re-renders.
      $(`.bag-item[data-id="${CSS.escape(id)}"] [data-qty="${qty.dataset.qty}"]`, body)?.focus({ preventScroll: true });
    } else if (event.target.closest('[data-remove]')) {
      thumbs.delete(id);
      cartStore.set(cart => removeItem(cart, id));
    }
  });
  foot.addEventListener('click', event => {
    if (event.target.closest('[data-checkout]')) show('checkout');
  });
}
