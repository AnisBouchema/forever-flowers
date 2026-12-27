// Photo art: the AI flower pictures (cut out by tools/make_ai_flower_assets.py) behind the same
// ART interface the stage and renderBouquetSVG already use. DOM-free so Node tests can import it.
import manifest from '../../assets/flowers/manifest.js';

const ROOT = new URL('../../', import.meta.url);

// Displayed head width in bouquet units (viewBox 520 x 620). Tune here to rebalance the bouquet.
const HEAD_WIDTH = {
  rose: 82, tulip: 58, lily: 103, daisy: 84, gerbera: 82, sunflower: 92,
  hibiscus: 96, peony: 92, carnation: 68, lisianthus: 68, lavender: 30, magnolia: 98,
};

/** Manifest entry for a flower + colour, or null when there is no photo. */
export function photo(flowerId, colorId) {
  return manifest[`${flowerId}-${colorId}`] ?? null;
}

/** Absolute URL of the photo, usable from any page (index.html or the preview pages). */
export function photoUrl(flowerId, colorId) {
  const p = photo(flowerId, colorId);
  return p ? new URL(p.file, ROOT).href : '';
}

/**
 * Where the photo sits in local stem coordinates: (0,0) is the bottom centre of the head,
 * the head extends upward, and the photo's own stem and leaves hang below to `baseY`.
 */
export function placement(flowerId, colorId) {
  const p = photo(flowerId, colorId);
  if (!p) return null;
  const scale = (HEAD_WIDTH[flowerId] ?? 80) / p.head.w;
  const headCx = p.head.x + p.head.w / 2;
  const headBottom = p.head.y + p.head.h;
  return {
    headWidth: p.head.w * scale,
    headHeight: p.head.h * scale,
    href: photoUrl(flowerId, colorId),
    x: -headCx * scale,
    y: -headBottom * scale,
    width: p.width * scale,
    height: p.height * scale,
    // Bottom of the photo's stem, relative to (0,0).
    baseX: (p.base.x - headCx) * scale,
    baseY: (p.base.y - headBottom) * scale,
  };
}

function entry(flowerId) {
  const width = HEAD_WIDTH[flowerId] ?? 80;
  return {
    fullStem: true, // the photo already shows the stem and leaves
    headSize: width / 2,
    placement: color => placement(flowerId, color),
    stemLength: 210,
    draw(color, _rng, _opts) {
      const at = placement(flowerId, color?.id);
      if (!at) return '';
      const n = v => Math.round(v * 10) / 10;
      return `<image href="${at.href}" x="${n(at.x)}" y="${n(at.y)}" width="${n(at.width)}" height="${n(at.height)}" preserveAspectRatio="none"/>`;
    },
  };
}

export const ART = Object.fromEntries(Object.keys(HEAD_WIDTH).map(id => [id, entry(id)]));

// Kept for the ART interface; photos need no shared SVG defs or drawn leaves.
export function chenilleDefs() { return ''; }
export function leaf() { return ''; }
export function stem() { return ''; }
