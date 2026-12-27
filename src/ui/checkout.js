// Checkout form and the order summary screen. No payment, no account: the order becomes a DM message.
import { art, cartStore, chip, config, esc, icons, money, nameOf, slugify, $ } from './ctx.js';
import { cartTotals } from '../engine/cart.js';
import { buildOrderMessage, instagramDmUrl, makeOrderId, validateCheckout } from '../engine/order.js';
import { groupStems } from '../engine/recipe.js';
import { downloadBlob, exportBouquetCard } from '../render/card-export.js';
import { toast } from './toast.js';

const { ordering, channels, brand } = config;
const form = freshForm();
let attempted = false;

function freshForm() {
  return { name: '', channel: channels[0].id, handle: '', fulfilment: 'pickup', address: '', neededBy: '', giftMessage: '' };
}
export function resetCheckout() {
  Object.assign(form, freshForm());
  attempted = false;
}

const pad = n => String(n).padStart(2, '0');
function minDate() {
  const d = new Date();
  d.setDate(d.getDate() + ordering.minLeadDays);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const field = (id, label, control, hint = '') => `
  <div class="field" data-field="${id}">
    <label for="f-${id}">${label}</label>${control}
    ${hint ? `<p class="field-hint" id="hint-${id}">${hint}</p>` : ''}
    <p class="field-error" id="err-${id}" hidden></p>
  </div>`;

const group = (id, legend, inner, cls = '') => `
  <div class="field" data-field="${id}">
    <fieldset id="f-${id}" class="${cls}"><legend>${legend}</legend>${inner}</fieldset>
    <p class="field-error" id="err-${id}" hidden></p>
  </div>`;

function formMarkup() {
  const channel = channels.find(c => c.id === form.channel) ?? channels[0];
  const channelPills = channels.map(c => chip({
    name: 'channel', value: c.id, checked: c.id === form.channel, cls: 'pill',
    face: esc(c.label),
  })).join('');
  const fulfil = [['pickup', 'Pickup', 'Free'], ['delivery', 'Local delivery', '+' + money(ordering.deliveryFee)]]
    .map(([id, label, price]) => chip({
      name: 'fulfilment', value: id, checked: id === form.fulfilment, cls: 'pill',
      face: `${label} <small class="num">${price}</small>`,
    })).join('');
  return `
  <form id="checkout-form" class="checkout" novalidate>
    ${field('name', 'Your name', `<input id="f-name" name="name" type="text" autocomplete="name" value="${esc(form.name)}" maxlength="80">`)}
    ${group('channel', 'Where should we reach you?', `<div class="chip-row">${channelPills}</div>`)}
    ${field('handle', 'Your handle or number', `<input id="f-handle" name="handle" type="text" autocomplete="off" autocapitalize="none" value="${esc(form.handle)}" placeholder="${esc(channel.placeholder)}" maxlength="120">`)}
    ${group('fulfilment', 'Pickup or delivery', `<div class="chip-row">${fulfil}</div><p class="field-hint" data-fulfil-note>${esc(ordering.pickupNote)}</p>`)}
    <div data-address ${form.fulfilment === 'delivery' ? '' : 'hidden'}>
      ${field('address', 'Delivery address', `<textarea id="f-address" name="address" rows="2" autocomplete="street-address" maxlength="200">${esc(form.address)}</textarea>`)}
    </div>
    ${field('neededBy', 'Needed by', `<input id="f-neededBy" name="neededBy" type="date" min="${minDate()}" value="${esc(form.neededBy)}">`,
      `We need ${ordering.minLeadDays} days to make your bouquet.`)}
    ${field('giftMessage', 'Gift card message (optional)', `<textarea id="f-giftMessage" name="giftMessage" rows="3" maxlength="200" placeholder="Happy birthday, Maya!">${esc(form.giftMessage)}</textarea>`,
      `<span data-count class="num">${Array.from(form.giftMessage).length}/200</span>`)}
  </form>`;
}

function setError(root, id, message) {
  const err = $(`#err-${id}`, root);
  const control = $(`#f-${id}`, root);
  if (!err || !control) return;
  err.hidden = !message;
  err.textContent = message || '';
  const hint = $(`#hint-${id}`, root) ? `hint-${id} ` : '';
  if (message) {
    control.setAttribute('aria-describedby', hint + err.id);
    control.setAttribute('aria-invalid', 'true');
  } else {
    if (hint) control.setAttribute('aria-describedby', hint.trim()); else control.removeAttribute('aria-describedby');
    control.removeAttribute('aria-invalid');
  }
}

function currentTotals() {
  return cartTotals(cartStore.get(), config, { delivery: form.fulfilment === 'delivery' });
}

function renderFoot(foot) {
  const t = currentTotals();
  foot.innerHTML = `
    <dl class="totals">
      ${t.deliveryFee ? `<div><dt>Subtotal</dt><dd class="num">${money(t.subtotal)}</dd></div>
      <div><dt>Delivery</dt><dd class="num">${money(t.deliveryFee)}</dd></div>` : ''}
      <div class="grand"><dt>Total</dt><dd class="num">${money(t.total)}</dd></div>
    </dl>
    <button type="submit" form="checkout-form" class="btn btn-primary btn-block">Create my order message</button>
    <p class="fine">Nothing is charged on this site. You send the message in a DM.</p>`;
}

export function mountCheckout(body, foot, { onBack, onSuccess }) {
  body.innerHTML = `<button type="button" class="back-link" data-back>${icons.chevron}<span>Back to bag</span></button>` + formMarkup();
  renderFoot(foot);
  const root = body;
  const formEl = $('#checkout-form', root);

  function validate(showAll) {
    const { ok, errors } = validateCheckout(form, config);
    for (const id of ['name', 'channel', 'handle', 'fulfilment', 'address', 'neededBy', 'giftMessage']) {
      if (showAll || attempted) setError(root, id, errors[id]);
    }
    return { ok, errors };
  }

  $('[data-back]', root).addEventListener('click', onBack);

  formEl.addEventListener('input', event => {
    const el = event.target;
    if (el.name === 'giftMessage') $('[data-count]', root).textContent = `${Array.from(el.value).length}/200`;
    if (el.type === 'radio') return;
    form[el.name] = el.value;
    if (attempted) validate(false);
  });

  formEl.addEventListener('change', event => {
    const el = event.target;
    if (el.type !== 'radio') return;
    form[el.name] = el.value;
    if (el.name === 'channel') {
      const channel = channels.find(c => c.id === el.value);
      $('#f-handle', root).placeholder = channel.placeholder;
    }
    if (el.name === 'fulfilment') {
      const delivery = el.value === 'delivery';
      $('[data-address]', root).hidden = !delivery;
      $('[data-fulfil-note]', root).textContent = delivery ? ordering.deliveryNote : ordering.pickupNote;
      renderFoot(foot);
    }
    if (attempted) validate(false);
  });

  formEl.addEventListener('submit', event => {
    event.preventDefault();
    attempted = true;
    const { ok, errors } = validate(true);
    if (!ok) {
      const first = ['name', 'channel', 'handle', 'fulfilment', 'address', 'neededBy', 'giftMessage'].find(id => errors[id]);
      const target = $(`#f-${first}`, root);
      (target.matches('fieldset') ? target.querySelector('input:checked, input') : target).focus();
      return;
    }
    const cart = cartStore.get();
    const totals = currentTotals();
    const order = { id: makeOrderId(), form: { ...form }, cart, totals };
    order.message = buildOrderMessage(order, config);
    onSuccess(order);
  });

}

async function copyText(text, pre) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const range = document.createRange();
    range.selectNodeContents(pre);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    try { return document.execCommand('copy'); } catch { return false; }
  }
}

function cardLines(item) {
  const { design } = item;
  const lines = groupStems(design, config).map(g => g.label);
  const style = nameOf(config.ribbons.styles, design.ribbon.style);
  lines.push(`${nameOf(config.wraps, design.wrap)} wrap`, `${style}, ${nameOf(config.ribbons.colors, design.ribbon.color)}`);
  for (const id of design.addOns) lines.push(nameOf(config.addOns, id));
  return lines;
}

/** Save one PNG card per cart item. Exposed so tests can check the blobs. */
export async function saveCards(cart) {
  const used = new Map();
  for (const item of cart) {
    const blob = await exportBouquetCard(item.design, config, art, {
      title: item.title, lines: cardLines(item), footer: money(item.unitPrice),
    });
    const base = slugify(item.title);
    const n = (used.get(base) ?? 0) + 1;
    used.set(base, n);
    downloadBlob(blob, `${base}${n > 1 ? '-' + n : ''}.png`);
    await new Promise(r => setTimeout(r, 250));
  }
  return cart.length;
}

export function mountDone(body, foot, order, { onNew }) {
  const channel = config.channels.find(c => c.id === order.form.channel)?.label ?? '';
  body.innerHTML = `
    <div class="done">
      <h3 class="done-title">Your order message is ready</h3>
      <p class="muted">Order ${esc(order.id)}. We will reply on ${esc(channel)}.</p>
      <pre class="message" id="order-message" tabindex="0" aria-label="Order message">${esc(order.message)}</pre>
      <div class="done-actions">
        <button type="button" class="btn btn-primary" data-copy>${icons.copy}<span>Copy order message</span></button>
        <a class="btn btn-soft" href="${esc(`mailto:${brand.email}?subject=${encodeURIComponent('Bouquet order')}&body=${encodeURIComponent(order.message)}`)}">${icons.send}<span>Email this order</span></a>
        ${brand.instagramHandle ? `<a class="btn btn-soft" href="${esc(instagramDmUrl(config))}" target="_blank" rel="noopener">${icons.send}<span>Open Instagram DM</span></a>` : ''}
        <button type="button" class="btn btn-soft" data-save>${icons.download}<span>Save bouquet card</span></button>
      </div>
      <p class="fine">Paste it in a message to ${esc(brand.name)} on Instagram, Facebook Marketplace or Kijiji, or email it to ${esc(brand.email)}. We confirm within a day.</p>
    </div>`;
  foot.innerHTML = `<button type="button" class="btn btn-ghost btn-block" data-new>Start a new order</button>
    <p class="fine">Your bag stays here until you start a new order.</p>`;

  const pre = $('#order-message', body);
  $('[data-copy]', body).addEventListener('click', async () => {
    const ok = await copyText(order.message, pre);
    toast(ok ? 'Copied. Paste it in your DM.' : 'Message selected. Copy it with your keyboard or long press.');
  });
  const save = $('[data-save]', body);
  save.addEventListener('click', async () => {
    save.disabled = true;
    try {
      const count = await saveCards(order.cart);
      toast(count === 1 ? 'Bouquet card saved.' : `${count} bouquet cards saved.`);
    } catch (error) {
      toast(error.message || 'Could not save the card. Try again.');
    } finally {
      save.disabled = false;
    }
  });
  $('[data-new]', foot).addEventListener('click', onNew);
}
