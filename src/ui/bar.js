// The Bouquet Bar: live stage plus five steps. Static controls are built once and synced from the design store.
// Step 1 builds with the flowers listed in config.bar.flowers (flower.customizable), today roses only.
import { $, $$, announce, art, chip, config, designStore, esc, headPhoto, html, icons, money, nameOf, onMotionChange, photoDot, reducedMotion, scrollToEl } from './ctx.js';
import { addStem, encodeDesign, fillMix, groupStems, recolorStem, removeGroup, removeStem, setName, setRibbon, setWrap, toggleAddOn } from '../engine/recipe.js';
import { nextBundleHint, priceCustom } from '../engine/pricing.js';
import { createStage } from '../render/stage.js';
import { addToBag } from './bag.js';
import { toast } from './toast.js';

const { maxStems } = config.ordering;
const hexOf = id => config.colors.find(c => c.id === id)?.hex ?? '#ddd';
const stacked = matchMedia('(max-width: 959px)');

const flowerById = id => config.flowers.find(f => f.id === id);
const colorsOf = flower => flower.colors.map(id => config.colors.find(c => c.id === id)).filter(Boolean);
const barFlowers = config.bar.flowers.map(flowerById).filter(f => f?.customizable);
const maxMix = config.bar.mixMaxColors;
// Classic is a 9 stem bouquet; the other sizes scale the same way the shop's signatures do.
const mixSizes = config.sizes.map(s => ({ ...s, count: Math.round(9 * s.factor) }));
const lower = text => text.toLowerCase();
const barNames = barFlowers.map(f => lower(f.plural)).join(' and ');

// mode: 'one' adds one stem per tap; 'mix' fills the bouquet from up to maxMix colors and a size.
const sel = { flower: barFlowers[0].id, mode: 'one', mix: [], size: 'classic' };
let stage;
let pop = null;
let popKey = null;
let fromMix = false; // true while the mix controls themselves are changing the design

const flower = () => flowerById(sel.flower);
const countOf = (d, color) => d.stems.filter(s => s.flower === sel.flower && s.color === color).length;

function markup() {
  const modes = [['one', 'One at a time'], ['mix', 'Mix for me']].map(([id, label]) => chip({
    name: 'mode', value: id, checked: id === sel.mode, cls: 'seg-item', face: label,
  })).join('');
  const sizes = mixSizes.map(s => chip({
    name: 'mix-size', value: s.id, checked: s.id === sel.size, cls: 'seg-item',
    face: `<span>${esc(s.name)}</span><span class="seg-sub num">${s.count} ${esc(lower(s.count === 1 ? flower().name : flower().plural))}</span>`,
  })).join('');
  const flowerPills = barFlowers.length > 1
    ? `<fieldset class="group"><legend>Flower</legend><div class="chip-row">${barFlowers.map(f => chip({
        name: 'flower', value: f.id, checked: f.id === sel.flower, cls: 'pill',
        face: `${esc(f.name)} <small class="num">${money(f.price)}</small>`,
      })).join('')}</div></fieldset>`
    : '';
  const wraps = config.wraps.map(w => chip({
    name: 'wrap', value: w.id, disabled: w.inStock === false, cls: 'card-opt',
    face: `<span class="dot" style="--c:${esc(w.hex)};--edge:${esc(w.edge ?? 'transparent')}"></span>
      <span class="opt-text"><span class="opt-name">${esc(w.name)}</span><span class="opt-sub num">${w.inStock === false ? 'Sold out' : w.price ? '+' + money(w.price) : ''}</span></span>`,
  })).join('');
  const styles = config.ribbons.styles.map(r => chip({
    name: 'ribbon-style', value: r.id, cls: 'pill',
    face: `${esc(r.name)}${r.price ? ` <small class="num">+${money(r.price)}</small>` : ''}`,
  })).join('');
  const ribbonColors = config.ribbons.colors.map(r => chip({
    name: 'ribbon-color', value: r.id, cls: 'swatch', sr: r.name,
    face: `<span class="dot" style="--c:${esc(r.hex)}"></span>`,
  })).join('');
  const addOns = config.addOns.map(a => chip({
    type: 'checkbox', name: 'addon', value: a.id, cls: 'card-opt',
    face: `<span class="opt-text"><span class="opt-name">${esc(a.name)} <small class="num">+${money(a.price)}</small></span><span class="opt-sub">${esc(a.blurb)}</span></span>`,
  })).join('');

  return `
  <div class="container">
    <header class="section-head center-head">
      <p class="eyebrow">${icons.bow}<span>Bouquet Bar</span></p>
      <h2 id="bar-title">Build your own bouquet</h2>
      <p class="lede">Pick ${esc(barNames)} one at a time, or let us mix a few colors for you. Then choose a wrap and watch it come together.</p>
    </header>
    <div class="bar-grid">
      <div class="stage-wrap" data-stage-wrap>
        <div class="stage-card">
          <div id="stage" class="stage"></div>
          <p class="stage-empty" data-empty>Add your first flower to begin</p>
        </div>
        <p class="stage-meta"><span class="num" data-count-short></span><span class="num stage-total" data-total></span></p>
      </div>

      <ol class="steps">
        <li class="step">
          <h3 class="step-title"><span class="step-num" aria-hidden="true">1</span>${barFlowers.length > 1 ? 'Pick your flowers' : `Pick your ${esc(lower(flower().plural))}`}</h3>
          ${flowerPills}
          <fieldset class="seg seg-2"><legend class="sr-only">How to pick</legend>${modes}</fieldset>
          <div class="mode-panel" data-panel="one">
            <p class="fine mode-help">Tap a color to add one. Use the minus under it to take one away.</p>
            <div class="rose-grid" data-cards="one"></div>
          </div>
          <div class="mode-panel" data-panel="mix" hidden>
            <p class="fine mode-help" data-mix-help></p>
            <div class="rose-grid" data-cards="mix"></div>
            <fieldset class="group"><legend>Size</legend><div class="seg" data-sizes>${sizes}</div></fieldset>
          </div>
          <p class="counter" data-hint></p>
          <p class="msg" data-msg role="status"></p>
        </li>

        <li class="step">
          <h3 class="step-title"><span class="step-num" aria-hidden="true">2</span>Your flowers</h3>
          <div class="chips-wrap" data-chips-wrap><div class="chips" data-chips></div></div>
          <dl class="price" data-price></dl>
        </li>

        <li class="step">
          <h3 class="step-title"><span class="step-num" aria-hidden="true">3</span>Wrap</h3>
          <fieldset class="group"><legend class="sr-only">Wrap paper</legend><div class="card-grid">${wraps}</div></fieldset>
        </li>

        <li class="step">
          <h3 class="step-title"><span class="step-num" aria-hidden="true">4</span>Ribbon and extras</h3>
          <fieldset class="group"><legend>Ribbon style</legend><div class="chip-row">${styles}</div></fieldset>
          <fieldset class="group"><legend>Ribbon color <span class="muted" data-ribbon-name></span></legend><div class="swatch-row">${ribbonColors}</div></fieldset>
          <fieldset class="group"><legend>Extras</legend><div class="card-grid">${addOns}</div></fieldset>
        </li>

        <li class="step">
          <h3 class="step-title"><span class="step-num" aria-hidden="true">5</span>Name it and add</h3>
          <div class="field"><label for="bar-name">Bouquet name (optional)</label>
            <input id="bar-name" type="text" maxlength="40" autocomplete="off" placeholder="Maya's Birthday Bouquet"></div>
          <div class="finish">
            <p class="finish-total"><span>Total</span><strong class="num" data-total-big></strong></p>
            <button type="button" class="btn btn-primary btn-block" data-add-bag>Add to Bag</button>
            <button type="button" class="btn btn-soft btn-block" data-share>${icons.link}<span>Copy share link</span></button>
            <input class="share-url" data-share-url readonly hidden aria-label="Share link">
            <p class="fine" data-finish-note>Add at least one flower to continue.</p>
          </div>
        </li>
      </ol>
    </div>
  </div>`;
}

const design = () => designStore.get();
const update = fn => designStore.set(fn);
const say = text => { $('[data-msg]').textContent = text ?? ''; };

/* Step 1: colour cards. Built once per flower; counts and pressed states are updated in place. */
function cardMarkup(c, mode) {
  const f = flower();
  const out = c.inStock === false;
  const photo = `<span class="rc-photo">${headPhoto(f.id, c.id, '')}</span>`;
  const text = `<span class="rc-name">${esc(c.name)}</span><span class="rc-price num">${out ? 'Sold out' : money(f.price)}</span>`;
  const main = mode === 'one'
    ? `<button type="button" class="rc-main" data-add-color="${esc(c.id)}" ${out ? 'disabled' : ''}>${photo}${text}</button>
       <span class="rc-badge num" data-badge aria-hidden="true" hidden></span>
       <button type="button" class="rc-minus" data-minus-color="${esc(c.id)}" disabled>${icons.minus}</button>`
    : `<button type="button" class="rc-main" data-mix-color="${esc(c.id)}" aria-pressed="false" ${out ? 'disabled' : ''}>${photo}${text}</button>
       <span class="rc-badge" data-badge aria-hidden="true" hidden>${icons.check}</span>`;
  return `<div class="rc${out ? ' is-out' : ''}" data-color="${esc(c.id)}">${main}</div>`;
}

function buildCards() {
  const colors = colorsOf(flower());
  $('[data-cards="one"]').innerHTML = colors.map(c => cardMarkup(c, 'one')).join('');
  $('[data-cards="mix"]').innerHTML = colors.map(c => cardMarkup(c, 'mix')).join('');
  const f = flower();
  $$('[data-sizes] .seg-sub').forEach((el, i) => {
    el.textContent = `${mixSizes[i].count} ${lower(mixSizes[i].count === 1 ? f.name : f.plural)}`;
  });
}

function updateCards() {
  const d = design();
  const f = flower();
  const full = d.stems.length >= maxStems;
  for (const card of $$('[data-cards="one"] .rc')) {
    const id = card.dataset.color;
    const name = lower(nameOf(config.colors, id) + ' ' + f.name);
    const n = countOf(d, id);
    const add = $('.rc-main', card);
    const minus = $('.rc-minus', card);
    const badge = $('[data-badge]', card);
    add.disabled = full || card.classList.contains('is-out');
    add.setAttribute('aria-label', `Add one ${name}, ${money(f.price)}. ${n} in your bouquet.`);
    badge.hidden = !n;
    badge.textContent = n;
    card.classList.toggle('has-count', n > 0);
    // A disabled button drops focus, so hand it to the add button first.
    if (!n && minus === document.activeElement) add.focus({ preventScroll: true });
    minus.disabled = !n;
    minus.setAttribute('aria-label', `Take one ${name} out`);
  }
  for (const card of $$('[data-cards="mix"] .rc')) {
    const on = sel.mix.includes(card.dataset.color);
    $('.rc-main', card).setAttribute('aria-pressed', on);
    $('[data-badge]', card).hidden = !on;
    card.classList.toggle('has-count', on);
  }
  $$('input[name="mix-size"]').forEach(i => { i.checked = i.value === sel.size; });
  $('[data-mix-help]').textContent = sel.mix.length
    ? `${sel.mix.length} of ${maxMix} colors picked. We mix them evenly.`
    : `Pick 1 to ${maxMix} colors. We mix them evenly.`;
}

function showMode() {
  $$('input[name="mode"]').forEach(i => { i.checked = i.value === sel.mode; });
  $$('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== sel.mode; });
}

/** Read the mix controls back from the bouquet, so edits made elsewhere stay in step. */
function pullMix() {
  const colors = [...new Set(design().stems.filter(s => s.flower === sel.flower).map(s => s.color))];
  const n = design().stems.filter(s => s.flower === sel.flower).length;
  sel.mix = colors.length <= maxMix ? colors : [];
  sel.size = mixSizes.find(s => s.count === n)?.id ?? sel.size;
}

function applyMix() {
  if (!sel.mix.length) { say(''); return; }
  const count = mixSizes.find(s => s.id === sel.size).count;
  const result = fillMix(design(), sel.flower, sel.mix, count, config);
  say(result.error);
  fromMix = true;
  update(() => result.design);
  fromMix = false;
  updateCards();
}

function groupFor(key) {
  return groupStems(design(), config).find(g => g.flower + '|' + g.color === key);
}

function renderChips() {
  const groups = groupStems(design(), config);
  const box = $('[data-chips]');
  box.innerHTML = groups.length
    ? groups.map(g => `<button type="button" class="recipe-chip" data-key="${esc(g.flower + '|' + g.color)}" aria-haspopup="dialog" aria-expanded="false">
        <span class="pdot">${photoDot(g.flower, g.color, hexOf(g.color))}</span><span>${esc(g.label)}</span></button>`).join('')
    : '<p class="muted">No flowers yet. Pick a color above to add your first one.</p>';
  if (groups.length) box.insertAdjacentHTML('beforeend', '<p class="fine chips-hint">Tap a group to recolor or remove flowers.</p>');
  if (popKey) {
    if (groupFor(popKey)) openPop(popKey, { animate: false });
    else closePop(false);
  }
}

function renderPrice() {
  const p = priceCustom(design(), config);
  const rows = [[`Flowers (${p.stemCount})`, money(p.stemsSubtotal)]];
  if (p.discount.amount) rows.push([`Bundle discount (${p.discount.percentOff}% off)`, '-' + money(p.discount.amount), 'save']);
  if (p.wrap) rows.push(['Wrap', money(p.wrap)]);
  if (p.ribbon) rows.push(['Ribbon', money(p.ribbon)]);
  if (p.addOns) rows.push(['Extras', money(p.addOns)]);
  rows.push(['Total', money(p.total), 'total']);
  $('[data-price]').innerHTML = rows.map(([k, v, cls = '']) => `<div class="${cls}"><dt>${esc(k)}</dt><dd class="num">${esc(v)}</dd></div>`).join('');
  return p;
}

function syncChoices() {
  const d = design();
  $$('input[name="wrap"]').forEach(i => { i.checked = i.value === d.wrap; });
  $$('input[name="ribbon-style"]').forEach(i => { i.checked = i.value === d.ribbon.style; });
  $$('input[name="ribbon-color"]').forEach(i => { i.checked = i.value === d.ribbon.color; });
  $$('input[name="addon"]').forEach(i => { i.checked = d.addOns.includes(i.value); });
  $('[data-ribbon-name]').textContent = '· ' + nameOf(config.ribbons.colors, d.ribbon.color);
  const input = $('#bar-name');
  if (document.activeElement !== input) input.value = d.name;
}

let prev = null;
function sync() {
  const d = design();
  const p = renderPrice();
  const n = d.stems.length;
  const stemsChanged = !prev || prev.stems !== d.stems;
  const structural = !prev || stemsChanged || prev.wrap !== d.wrap || prev.ribbon !== d.ribbon || prev.addOns !== d.addOns;
  if (structural) stage.update(d);
  if (stemsChanged) {
    if (!fromMix) pullMix();
    renderChips();
    updateCards();
  }
  syncChoices();

  const total = money(p.total);
  $('[data-count-short]').textContent = `${n} of ${maxStems} stems`;
  $('[data-hint]').textContent = !n ? '' : n >= maxStems ? 'Your bouquet is full.' : nextBundleHint(n, config) ?? (p.discount.percentOff ? `${p.discount.percentOff}% bundle discount applied` : '');
  $('[data-total]').textContent = total;
  $('[data-total-big]').textContent = total;
  $('[data-empty]').classList.toggle('is-hidden', n > 0);
  const empty = n === 0;
  $('[data-add-bag]').disabled = empty;
  $('[data-share]').disabled = empty;
  $('[data-finish-note]').hidden = !empty;
  if (structural && prev) announce(`${n} of ${maxStems} stems. Total ${total}.`);
  prev = d;
}

/* Recipe chip popover */
function chipFor(key) { return $$('.recipe-chip').find(b => b.dataset.key === key); }

function ensureVisible(el) {
  const rect = el.getBoundingClientRect();
  const top = stacked.matches ? $('[data-stage-wrap]').getBoundingClientRect().bottom + 8 : 70;
  if (rect.top < top) scrollBy({ top: rect.top - top, behavior: 'auto' });
  else if (rect.bottom > innerHeight - 8) scrollBy({ top: rect.bottom - innerHeight + 16, behavior: 'auto' });
}

function openPop(key, { animate = true } = {}) {
  const g = groupFor(key);
  const trigger = chipFor(key);
  if (!g || !trigger) return closePop(false);
  const focused = pop?.contains(document.activeElement) ? document.activeElement : null;
  const focusSel = focused ? (focused.dataset.pop ? `[data-pop="${focused.dataset.pop}"]` : focused.value ? `[value="${focused.value}"]` : '') : '';
  pop?.remove();
  const swatches = colorsOf(flowerById(g.flower)).map(c => chip({
    name: 'recolor', value: c.id, checked: c.id === g.color, disabled: c.inStock === false, cls: 'swatch swatch-photo' + (c.inStock === false ? ' sold-out' : ''),
    sr: c.name + (c.inStock === false ? ', sold out' : ''), face: photoDot(g.flower, c.id, c.hex),
  })).join('');
  pop = html(`<div class="pop" role="dialog" aria-label="Edit ${esc(g.label)}" tabindex="-1">
    <p class="pop-title">${esc(g.label)}</p>
    <fieldset class="group"><legend>Change color</legend><div class="swatch-row">${swatches}</div></fieldset>
    <div class="pop-actions">
      ${g.qty > 1 ? '<button type="button" class="btn btn-soft btn-sm" data-pop="one">Remove one</button>' : ''}
      <button type="button" class="btn btn-soft btn-sm" data-pop="all">${g.qty > 1 ? `Remove all ${g.qty}` : 'Remove'}</button>
      <button type="button" class="btn btn-ghost btn-sm" data-pop="close">Done</button>
    </div></div>`);
  popKey = key;
  const wrap = $('[data-chips-wrap]');
  wrap.append(pop);
  $$('.recipe-chip').forEach(b => b.setAttribute('aria-expanded', b.dataset.key === key));
  const wr = wrap.getBoundingClientRect();
  const tr = trigger.getBoundingClientRect();
  const left = Math.max(0, Math.min(tr.left - wr.left, wr.width - pop.offsetWidth));
  pop.style.left = left + 'px';
  pop.style.top = tr.bottom - wr.top + 8 + 'px';
  pop.style.transformOrigin = `${tr.left + tr.width / 2 - wr.left - left}px 0`;
  if (animate && !reducedMotion()) {
    pop.animate([{ opacity: 0, transform: 'scale(0.95)' }, { opacity: 1, transform: 'none' }], { duration: 160, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
  }
  if (animate) { ensureVisible(pop); pop.focus({ preventScroll: true }); }
  else if (focusSel) (pop.querySelector(focusSel) ?? pop.querySelector('[data-pop="all"]'))?.focus({ preventScroll: true });
}

function closePop(returnFocus) {
  const key = popKey;
  pop?.remove();
  pop = null;
  popKey = null;
  $$('.recipe-chip').forEach(b => b.setAttribute('aria-expanded', 'false'));
  if (returnFocus && key) chipFor(key)?.focus({ preventScroll: true });
}

function onPopAction(action) {
  const g = groupFor(popKey);
  if (!g) return;
  if (action === 'close') return closePop(true);
  if (action === 'one') update(d => removeStem(d, g.uids.at(-1)));
  if (action === 'all') { closePop(false); update(d => removeGroup(d, g.flower, g.color)); chipsFocusFallback(); }
}

function chipsFocusFallback() {
  (document.activeElement === document.body ? ($('.recipe-chip') ?? $('[data-cards] .rc-main:not(:disabled)')) : null)?.focus({ preventScroll: true });
}

function buildStage() {
  stage?.destroy();
  stage = createStage($('#stage'), config, art, { reducedMotion: reducedMotion() });
  stage.update(design());
}

// Nearest bar-flower colour to a stem's colour, by hex distance. Used when a bouquet has no roses.
function nearestColor(flowerDef, colorId) {
  const options = colorsOf(flowerDef).filter(c => c.inStock !== false);
  if (options.some(c => c.id === colorId)) return colorId;
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const from = rgb(hexOf(colorId));
  const dist = c => rgb(c.hex).reduce((sum, v, i) => sum + (v - from[i]) ** 2, 0);
  return options.reduce((best, c) => dist(c) < dist(best) ? c : best, options[0]).id;
}

/** Load a design into the bar and bring it into view. Used by share links. */
export function loadIntoBar(next, message) {
  closePop(false);
  say('');
  designStore.set(() => next);
  if (message) toast(message);
  requestAnimationFrame(() => scrollToEl($('.bar-grid')));
}

/** "Customize" on a shop bouquet. The bar only builds with its own flowers, so keep those and say so. */
export function loadSignature(full, name) {
  const allowed = new Set(barFlowers.map(f => f.id));
  const kept = full.stems.filter(s => allowed.has(s.flower));
  let stems = kept;
  let message = `${name} is loaded. Change anything you like.`;
  if (!kept.length) {
    stems = full.stems.map(s => ({ ...s, flower: barFlowers[0].id, color: nearestColor(barFlowers[0], s.color) }));
    message = `${name} has no ${barNames}, so we started with ${barNames} in its colors. For now the Bouquet Bar builds with ${barNames} only.`;
  } else if (kept.length < full.stems.length) {
    message = `${name} is loaded with its ${barNames}. For now the Bouquet Bar builds with ${barNames} only.`;
  }
  loadIntoBar({ ...full, stems }, message);
}

export function initBar() {
  const section = $('#bar');
  section.innerHTML = markup();
  buildCards();
  showMode();
  buildStage();
  onMotionChange(buildStage);

  const flash = (button, label, done) => {
    const old = button.innerHTML;
    button.innerHTML = `${icons.check}<span>${label}</span>`;
    button.classList.add('is-added');
    setTimeout(() => { button.classList.remove('is-added'); button.innerHTML = old; done?.(); }, 1400);
  };

  section.addEventListener('change', event => {
    const input = event.target;
    const { name, value } = input;
    if (name === 'mode') {
      sel.mode = value;
      say('');
      if (value === 'mix') pullMix();
      showMode();
      updateCards();
    } else if (name === 'flower') {
      sel.flower = value;
      sel.mix = [];
      say('');
      buildCards();
      pullMix();
      updateCards();
    } else if (name === 'mix-size') {
      sel.size = value;
      applyMix();
    } else if (name === 'wrap') update(d => setWrap(d, value));
    else if (name === 'ribbon-style') update(d => setRibbon(d, { style: value }));
    else if (name === 'ribbon-color') update(d => setRibbon(d, { color: value }));
    else if (name === 'addon') update(d => toggleAddOn(d, value));
    else if (name === 'recolor') {
      const g = groupFor(popKey);
      if (!g) return;
      let next = design();
      for (const uid of g.uids) next = recolorStem(next, uid, value, config);
      popKey = g.flower + '|' + value;
      update(() => next);
    }
  });

  section.addEventListener('click', event => {
    const t = event.target;
    const addBtn = t.closest('[data-add-color]');
    if (addBtn) {
      const result = addStem(design(), sel.flower, addBtn.dataset.addColor, config, 1);
      say(result.error);
      update(() => result.design);
      return;
    }
    const minusBtn = t.closest('[data-minus-color]');
    if (minusBtn) {
      const stem = design().stems.findLast(s => s.flower === sel.flower && s.color === minusBtn.dataset.minusColor);
      say('');
      if (stem) update(d => removeStem(d, stem.uid));
      return;
    }
    const mixBtn = t.closest('[data-mix-color]');
    if (mixBtn) {
      const id = mixBtn.dataset.mixColor;
      if (sel.mix.includes(id)) sel.mix = sel.mix.filter(c => c !== id);
      else if (sel.mix.length >= maxMix) {
        say(`A mix holds up to ${maxMix} colors. Tap a picked color to swap it out first.`);
        return;
      } else sel.mix = [...sel.mix, id];
      applyMix();
      updateCards();
      return;
    }
    const chipBtn = t.closest('.recipe-chip');
    if (chipBtn) {
      if (popKey === chipBtn.dataset.key) closePop(true);
      else openPop(chipBtn.dataset.key);
      return;
    }
    const popBtn = t.closest('[data-pop]');
    if (popBtn) return onPopAction(popBtn.dataset.pop);

    if (t.closest('[data-add-bag]')) {
      const d = design();
      addToBag({
        id: 'custom:' + encodeDesign(d), kind: 'custom', title: d.name || 'Custom bouquet', qty: 1,
        unitPrice: priceCustom(d, config).total, design: d, details: {},
      });
      flash($('[data-add-bag]'), 'Added');
      return;
    }
    if (t.closest('[data-share]')) share();
  });

  $('#bar-name').addEventListener('input', event => update(d => setName(d, event.target.value)));

  section.addEventListener('keydown', event => {
    if (event.key === 'Escape' && pop) { event.stopPropagation(); closePop(true); }
  });
  document.addEventListener('pointerdown', event => {
    if (pop && !pop.contains(event.target) && !event.target.closest('.recipe-chip')) closePop(false);
  });

  designStore.subscribe(sync);
  sync();
}

async function share() {
  const url = location.origin + location.pathname + location.search + '#b=' + encodeDesign(design());
  history.replaceState(null, '', url);
  const box = $('[data-share-url]');
  try {
    await navigator.clipboard.writeText(url);
    box.hidden = true;
    toast('Link copied. Anyone can open this bouquet.');
  } catch {
    box.value = url;
    box.hidden = false;
    box.focus();
    box.select();
    toast('Link is in the box. Copy it from there.');
  }
}
