import { wordmark } from './wordmark.js';
// Static page parts that read from the config: header icons, hero, how-it-works notes and footer.
import { $, $$, art, config, designStore, icons, renderBouquetSVG } from './ctx.js';
import { designFromSignature } from '../engine/recipe.js';

export function initPage() {
  const { brand, ordering } = config;
  for (const el of $$('[data-icon]')) el.innerHTML = icons[el.dataset.icon];
  for (const el of $$('[data-brand]')) el.textContent = brand.name;
  document.title = `${brand.name} | Handmade flower bouquets`;

  $('[data-hero-support]').textContent =
    `Pick up in ${brand.pickupArea}`;
  for (const panel of $$('.hero-art')) {
    const sig = config.signatures.find(s => s.id === panel.dataset.signature) ?? config.signatures[0];
    if (!sig) continue;
    panel.innerHTML = renderBouquetSVG(designFromSignature(sig, 'classic', config), config, art,
      { width: 520, height: 620, idPrefix: 'hero-' + panel.dataset.signature });
  }
  const title = $('[data-hero-title]');
  title.textContent = brand.name;
  if (brand.name === 'foreverflowersOakville') {
    $('.brand [data-brand]').innerHTML = 'foreverflowers<wbr>Oakville';
    title.setAttribute('aria-label', brand.name);
    title.classList.add('wordmark');
    title.innerHTML = wordmark;
    $$('path', title).forEach((path, i) => path.style.setProperty('--letter', i));
  }
  // Bloom: wrap each stem's contents so CSS can animate it without touching the SVG transform attributes.
  for (const svg of $$('.hero-art svg')) {
    const stems = $$(':scope > g:nth-of-type(2) > g', svg);
    stems.forEach((g, i) => {
      const bloom = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      bloom.setAttribute('class', 'bloom');
      bloom.style.setProperty('--i', String(i));
      bloom.append(...g.childNodes);
      g.append(bloom);
    });
  }

  $('[data-how-notes]').textContent = `${ordering.pickupNote} ${ordering.deliveryNote}`;
  $('[data-lead-note]').textContent =
    `Please order at least ${ordering.minLeadDays} days before you need it so we have time to make it.`;

  $('[data-footer-line]').textContent = `${brand.tagline} Based in ${brand.city}.`;
  const ig = $('[data-instagram]');
  if (!brand.instagramHandle) { ig.parentElement.hidden = true; return; }
  ig.href = `https://instagram.com/${brand.instagramHandle.replace(/^@/, '')}`;
  ig.textContent = `@${brand.instagramHandle.replace(/^@/, '')} on Instagram`;
}
