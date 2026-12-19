// Toasts render inside the open drawer when there is one, because a modal dialog sits above the page.
import { $, esc, html, reducedMotion } from './ctx.js';

export function toast(message, { action, duration = 3600 } = {}) {
  const drawerOpen = $('#bag')?.open;
  const host = drawerOpen ? $('#bag [data-toast-host]') : $('#toast-host');
  const node = html(`<div class="toast"><span>${esc(message)}</span>${action ? `<button type="button" class="toast-action">${esc(action.label)}</button>` : ''}</div>`);
  if (action) node.querySelector('button').addEventListener('click', () => { action.onClick(); dismiss(); });
  host.replaceChildren(node);
  let gone = false;
  function dismiss() {
    if (gone) return;
    gone = true;
    if (reducedMotion()) return node.remove();
    node.classList.add('is-leaving');
    setTimeout(() => node.remove(), 200);
  }
  setTimeout(dismiss, duration);
}
