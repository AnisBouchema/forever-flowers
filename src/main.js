import { $, config } from './ui/ctx.js';
import { decodeDesign } from './engine/recipe.js';
import { initPage, initWriting } from './ui/page.js';
import { initBag } from './ui/bag.js';
import { initShop } from './ui/shop.js';
import { initBar, loadIntoBar } from './ui/bar.js';

initPage();
initBag();
initShop();
initBar();
initWriting();

// A shared link looks like #b=<code>. Open it in the bar; ignore codes that do not decode.
const code = new URLSearchParams(location.hash.slice(1)).get('b');
if (code) {
  const design = decodeDesign(code, config);
  if (design) {
    loadIntoBar(design, null);
    addEventListener('load', () => $('.bar-grid').scrollIntoView({ block: 'start' }), { once: true });
  }
}
