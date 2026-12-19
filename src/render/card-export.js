import { renderBouquetSVG } from './stage.js';
import { formatMoney, priceCustom } from '../engine/pricing.js';

const serif = '"Fraunces", Georgia, serif';
const sans = '"Plus Jakarta Sans", Arial, sans-serif';
const brandFont = `italic 38px ${serif}`;
const titleFont = `600 66px ${serif}`;
const footerFont = `600 42px ${serif}`;
const handleFont = `27px ${sans}`;
const recipeSizes = Array.from({ length: 12 }, (_, i) => 31 - i);
const recipeFont = size => `${size}px ${sans}`;

async function loadCardFonts() {
  if (!document.fonts?.load) return;
  const fonts = [brandFont, titleFont, footerFont, handleFont, ...recipeSizes.map(recipeFont)];
  let timer;
  try {
    await Promise.race([
      Promise.allSettled(fonts.map(async font => document.fonts.load(font))),
      new Promise(resolve => { timer = setTimeout(resolve, 1500); }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

const embeddedPhotos = new Map();

function withTimeout(work, ms = 10000) {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('The card took too long to load. Please try again.')), ms);
  });
  return Promise.race([work, limit]).finally(() => clearTimeout(timer));
}

// SVG image documents cannot load external resources when drawn to canvas.
// Share in-flight reads across repeated stems, but allow a retry after failure.
function embedPhoto(href) {
  if (embeddedPhotos.has(href)) return embeddedPhotos.get(href);
  const controller = new AbortController();
  const load = async () => {
    const response = await fetch(href, { signal: controller.signal });
    if (!response.ok) throw new Error('Could not load a flower photo.');
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  };
  const result = withTimeout(load()).catch(error => {
    controller.abort();
    embeddedPhotos.delete(href);
    throw error;
  });
  embeddedPhotos.set(href, result);
  return result;
}

async function inlinePhotos(svg) {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  if (doc.querySelector('parsererror')) throw new Error('Could not read the bouquet.');
  const photos = new Map();
  const defs = doc.querySelector('defs');
  for (const node of doc.querySelectorAll('image[href]')) {
    const href = node.getAttribute('href');
    if (href.startsWith('data:')) continue;
    // Repeated colours share one embedded bitmap. Keep each instance's
    // transform and dimensions on the original image in the definitions.
    const key = node.outerHTML;
    if (!photos.has(key)) {
      const source = node.cloneNode();
      source.id = 'card-photo-' + photos.size;
      defs.append(source);
      photos.set(key, source);
    }
    const use = doc.createElementNS(node.namespaceURI, 'use');
    use.setAttribute('href', '#' + photos.get(key).id);
    node.replaceWith(use);
  }
  await Promise.all([...photos.values()].map(async source => {
    source.setAttribute('href', await embedPhoto(source.getAttribute('href')));
  }));
  return new XMLSerializer().serializeToString(doc.documentElement);
}

async function bouquetImage(design, config, art) {
  const svg = await inlinePhotos(renderBouquetSVG(design, config, art, { width: 1040, height: 1240 }));
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const image = new Image();
    await withTimeout(new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error('Could not load the bouquet illustration.'));
      image.src = url;
    }));
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Balance long recipes across rows without dropping the last ingredient.
function recipeRows(ctx, lines, width) {
  const rows = [];
  let row = '';
  for (const part of lines) {
    const joined = row ? row + '   ·   ' + part : part;
    if (row && ctx.measureText(joined).width > width) {
      rows.push(row);
      row = part;
    } else row = joined;
  }
  if (row) rows.push(row);
  return rows;
}

/**
 * Pass the formatted total in footer for a signature bouquet. If no price
 * was supplied, the pricing engine provides the custom bouquet total.
 * @param {import('./stage.js').Design} design
 * @param {import('./stage.js').Config} config
 * @param {import('./stage.js').Art} art
 * @param {{title?:string, lines?:string[], footer?:string}} [options]
 * @returns {Promise<Blob>}
 */
export async function exportBouquetCard(design, config, art, { title, lines = [], footer = '' } = {}) {
  const [image] = await Promise.all([bouquetImage(design, config, art), loadCardFonts()]);
  const canvas = typeof OffscreenCanvas === 'function' && OffscreenCanvas.prototype.convertToBlob
    ? new OffscreenCanvas(1080, 1350) : document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable.');
  ctx.fillStyle = '#fff9ef';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.beginPath();
  ctx.roundRect(43, 43, 994, 1264, 56);
  ctx.strokeStyle = '#dfbac5';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  function print(text, y, font, color = '#492d36') {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(text, 540, y, 880);
  }
  print(config.brand.name, 107, brandFont, '#a32e50');
  print(title || design.name || 'My bouquet', 190, titleFont);
  const parts = (Array.isArray(lines) ? lines : [lines]).map(String).filter(Boolean);
  let rows;
  let size;
  for (size of recipeSizes) {
    ctx.font = recipeFont(size);
    rows = recipeRows(ctx, parts, 868);
    if (rows.length * size * 1.4 <= 247) break;
  }
  const lineHeight = Math.min(size * 1.4, 295 / Math.max(1, rows.length));
  const top = 1125 - lineHeight * rows.length;
  const height = Math.min(780, top - 240);
  const width = height * 520 / 620;
  ctx.drawImage(image, 540 - width / 2, 232 + (top - 232 - height) / 2, width, height);
  rows.forEach((line, i) => print(line, top + i * lineHeight, ctx.font, '#6e4c56'));
  const currency = config.brand.currency;
  const hasPrice = /\p{Sc}\s*\d|\d\s*\p{Sc}/u.test(footer) ||
    (/^[A-Z]{3}$/i.test(currency) && new RegExp(`\\b${currency}\\s*\\d|\\d\\s*${currency}\\b`, 'i').test(footer));
  const total = hasPrice ? '' : formatMoney(priceCustom(design, config).total, config);
  print([footer, total].filter(Boolean).join('   ·   '), 1168, footerFont);
  ctx.fillStyle = '#dfbac5';
  ctx.fillRect(448, 1211, 184, 2);
  if (config.brand.instagramHandle) print('@' + config.brand.instagramHandle.replace(/^@/, ''), 1257, handleFont, '#a32e50');
  if (canvas.convertToBlob) return withTimeout(canvas.convertToBlob({ type: 'image/png' }));
  return withTimeout(new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (blob) resolve(blob);
    else reject(new Error('Could not encode the bouquet card.'));
  }, 'image/png')));
}

/** Start a local download and release the URL after the browser accepts it. */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  try {
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
