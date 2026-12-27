// Static page parts that read from the config: header icons, hero pickup line, ordering notes and footer.
import { $, $$, config, icons, reducedMotion, shortMoney } from './ctx.js';

export function initPage() {
  const { brand, ordering } = config;
  for (const el of $$('[data-icon]')) el.innerHTML = icons[el.dataset.icon];
  document.title = `${brand.name} | Handmade pipe cleaner bouquets`;

  const delivery = shortMoney(ordering.deliveryFee);
  $('[data-hero-support]').textContent = `Free pickup in ${brand.pickupArea}`;
  $('[data-how-title]').textContent = `Or get it delivered in the ${brand.region} for ${delivery}.`;
  $('[data-lead-note]').textContent = `Order at least ${ordering.minLeadDays} days ahead.`;

  const mail = $('[data-email]');
  mail.href = `mailto:${brand.email}`;
  mail.textContent = brand.email;
  const ig = $('[data-instagram]');
  if (!brand.instagramHandle) { ig.parentElement.hidden = true; return; }
  ig.href = `https://instagram.com/${brand.instagramHandle.replace(/^@/, '')}`;
  ig.textContent = `@${brand.instagramHandle.replace(/^@/, '')} on Instagram`;
}

/** Headings are written on like the title, each one the first time it scrolls into view. */
export function initWriting() {
  if (reducedMotion()) return;
  const seen = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      seen.unobserve(target);
      target.classList.replace('to-write', 'written');
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  for (const el of $$('.section-head h2, .lede, .sig-name, .step-title, .how-list h3, .sign-off, #bag-title')) {
    el.classList.add('to-write');
    seen.observe(el);
  }
}
