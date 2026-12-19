// Shop: filter pills and one card per signature bouquet. Each SVG renders once, then only when that card's options change.
import { $, $$, announce, art, chip, config, esc, html, icons, money, nameOf, reducedMotion, renderBouquetSVG } from './ctx.js';
import { describeStems, designFromSignature } from '../engine/recipe.js';
import { priceSignature } from '../engine/pricing.js';
import { addToBag } from './bag.js';
import { loadSignature } from './bar.js';

const wrapPrice = id => config.wraps.find(w => w.id === id)?.price ?? 0;
const lowest = sig => Math.min(...Object.values(sig.prices));
const round2 = n => Math.round(n * 100) / 100;

const matches = {
  all: () => true,
  under30: sig => lowest(sig) < 30,
  bestseller: sig => sig.bestSeller === true,
};
const filterFn = id => matches[id] ?? (sig => sig.tags.includes(id));

function designFor(sig, st) {
  const base = designFromSignature(sig, st.size, config);
  return { ...base, wrap: st.wrap, addOns: [...new Set([...base.addOns, ...st.addOns])] };
}

// Signature prices include the recipe's own wrap. Only a pricier paper adds the difference.
function priceFor(sig, st) {
  const { total } = priceSignature(sig, st.size, st.addOns, config);
  return round2(total + Math.max(0, wrapPrice(st.wrap) - wrapPrice(sig.recipe.wrap)));
}

function cardMarkup(sig) {
  const id = sig.id;
  const sizes = config.sizes.map(s => chip({
    name: `size-${id}`, value: s.id, checked: s.id === 'classic', cls: 'seg-item', face: esc(s.name), data: 'data-role="size"',
  })).join('');
  const wraps = config.wraps.map(w => chip({
    name: `wrap-${id}`, value: w.id, checked: w.id === sig.recipe.wrap, disabled: w.inStock === false, cls: 'swatch',
    sr: w.name + (w.price ? `, plus ${money(w.price)}` : '') + (w.inStock === false ? ', sold out' : ''),
    face: `<span class="dot" style="--c:${esc(w.hex)};--edge:${esc(w.edge ?? 'transparent')}"></span>`, data: 'data-role="wrap"',
  })).join('');
  const addOns = config.addOns.map(a => chip({
    type: 'checkbox', name: `addon-${id}`, value: a.id, cls: 'pill',
    face: `${esc(a.name)} <small class="num">+${money(a.price)}</small>`, data: 'data-role="addon"',
  })).join('');
  return `<li class="sig-item" data-sig="${esc(id)}">
    <article class="sig" aria-labelledby="sig-${esc(id)}">
      <div class="sig-photo" data-photo></div>
      <div class="sig-body">
        <div class="sig-head">
          <h3 id="sig-${esc(id)}" class="sig-name">${esc(sig.name)}</h3>
          <p class="sig-from">from <span class="num">${money(lowest(sig))}</span></p>
        </div>
        <p class="sig-vibe">${esc(sig.vibe)}</p>
        <p class="sig-recipe" data-recipe></p>
        <fieldset class="seg"><legend class="sr-only">Size</legend>${sizes}</fieldset>
        <button type="button" class="opt-toggle" aria-expanded="false" aria-controls="opts-${esc(id)}">
          <span>Wrap and extras<span class="opt-count" data-opt-count></span></span>${icons.chevron}
        </button>
        <div class="opts" id="opts-${esc(id)}" inert><div>
          <fieldset class="opt-group"><legend>Wrap <span class="muted" data-wrap-name></span></legend><div class="swatch-row">${wraps}</div></fieldset>
          <fieldset class="opt-group"><legend>Extras</legend><div class="chip-row">${addOns}</div></fieldset>
        </div></div>
        <div class="sig-actions">
          <button type="button" class="btn btn-primary btn-block" data-add></button>
          <button type="button" class="text-btn" data-customize>Customize in the Bouquet Bar</button>
        </div>
      </div>
    </article>
  </li>`;
}

export function initShop() {
  const grid = $('#shop-grid');
  const states = new Map();
  const cards = new Map();

  function refresh(sig, { photo = true } = {}) {
    const st = states.get(sig.id);
    const card = cards.get(sig.id);
    const design = designFor(sig, st);
    if (photo) $('[data-photo]', card).innerHTML = renderBouquetSVG(design, config, art, { width: 520, height: 620, idPrefix: 'sig' });
    $('[data-recipe]', card).textContent = describeStems(design, config);
    $('[data-wrap-name]', card).textContent = nameOf(config.wraps, st.wrap);
    const extras = st.addOns.length;
    $('[data-opt-count]', card).textContent = extras ? ` · ${extras} extra${extras > 1 ? 's' : ''}` : '';
    const add = $('[data-add]', card);
    if (!add.dataset.flash) add.innerHTML = `Add to Bag <span class="dotsep" aria-hidden="true">·</span> <span class="num">${money(priceFor(sig, st))}</span>`;
  }

  for (const sig of config.signatures) {
    states.set(sig.id, { size: 'classic', wrap: sig.recipe.wrap, addOns: [] });
    const card = html(cardMarkup(sig));
    cards.set(sig.id, card);
    grid.append(card);
    refresh(sig);
  }

  grid.addEventListener('change', event => {
    const input = event.target;
    const card = input.closest('[data-sig]');
    const sig = config.signatures.find(s => s.id === card?.dataset.sig);
    if (!sig) return;
    const st = states.get(sig.id);
    const role = input.dataset.role;
    if (role === 'size') st.size = input.value;
    else if (role === 'wrap') st.wrap = input.value;
    else if (role === 'addon') st.addOns = $$('[data-role="addon"]:checked', card).map(i => i.value);
    refresh(sig);
  });

  grid.addEventListener('click', event => {
    const card = event.target.closest('[data-sig]');
    const sig = config.signatures.find(s => s.id === card?.dataset.sig);
    if (!sig) return;
    const st = states.get(sig.id);

    const toggle = event.target.closest('.opt-toggle');
    if (toggle) {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', open);
      const panel = $('.opts', card);
      panel.classList.toggle('open', open);
      panel.inert = !open;
      return;
    }

    if (event.target.closest('[data-add]')) {
      const design = designFor(sig, st);
      const key = [sig.id, st.size, st.wrap, [...st.addOns].sort().join('+')].join(':');
      addToBag({
        id: 'sig:' + key, kind: 'signature', title: sig.name, qty: 1,
        unitPrice: priceFor(sig, st), design, details: { sizeId: st.size, signatureId: sig.id },
      });
      const add = $('[data-add]', card);
      add.dataset.flash = '1';
      add.innerHTML = `${icons.check}<span>Added</span>`;
      add.classList.add('is-added');
      setTimeout(() => {
        delete add.dataset.flash;
        add.classList.remove('is-added');
        refresh(sig, { photo: false });
      }, 1400);
      return;
    }

    if (event.target.closest('[data-customize]')) {
      loadSignature(designFor(sig, st), sig.name);
    }
  });

  // Filters
  const filters = $('#filters');
  filters.innerHTML = config.filters.map(f => chip({
    name: 'filter', value: f.id, checked: f.id === 'all', cls: 'pill', face: esc(f.label),
  })).join('');
  filters.addEventListener('change', event => {
    const pass = filterFn(event.target.value);
    let shown = 0;
    for (const sig of config.signatures) {
      const card = cards.get(sig.id);
      const show = pass(sig);
      card.hidden = !show;
      if (show && !reducedMotion()) {
        card.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
          { duration: 260, delay: Math.min(shown, 6) * 45, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'backwards' });
      }
      if (show) shown++;
    }
    $('#shop-empty').hidden = shown > 0;
    announce(`${shown} ${shown === 1 ? 'bouquet' : 'bouquets'} shown`);
  });
}
