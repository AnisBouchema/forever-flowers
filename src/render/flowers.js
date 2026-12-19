// Forever Flowers: handmade pipe cleaner (chenille stem) SVG art module.
// Zero dependencies, DOM-free ES module (runs cleanly in Node and browsers).
// Local coordinates: (0, 0) is where the stem meets the head; heads grow upward (-y).

const DEFAULT_LEAF_COLOR = { hex: '#6E965A', shade: '#486C39', light: '#A7CA90' };
const DEFAULT_STEM_COLOR = { hex: '#6A9454', shade: '#456835', light: '#A4C88D' };
const SAGE_CALYX = { hex: '#6B9257', shade: '#466836', light: '#A2C58B' };
const DAISY_CENTER = { hex: '#F6C234', shade: '#CF8D10', light: '#FFF2A8' };
const SUNFLOWER_CENTER = { hex: '#52301D', shade: '#31180B', light: '#966547' };
const LILY_ANTHER = { hex: '#7C3629', shade: '#4D1D14', light: '#BA7160' };

function n(val) {
  const num = Number(val);
  return Number.isFinite(num) ? Math.round(num * 10) / 10 : 0;
}

function safeRng(rng) {
  return typeof rng === 'function' ? rng : () => 0.5;
}

function jitter(rng, amount) {
  return (rng() - 0.5) * 2 * amount;
}

function safePrefix(prefix) {
  if (!prefix) return '';
  return String(prefix).replace(/[^a-zA-Z0-9_-]/g, '');
}

function safeHex(hex, fallback) {
  if (typeof hex !== 'string') return fallback;
  const s = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s;
  if (/^#[0-9a-fA-F]{3}$/.test(s)) {
    return '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
  }
  return fallback;
}

function hexToRgb(hex) {
  const clean = safeHex(hex, '#F6C4CF').slice(1);
  const num = parseInt(clean, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgbToHex(r, g, b) {
  const toHex = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return '#' + toHex(r) + toHex(g) + toHex(b);
}

function mixHex(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const k = Math.max(0, Math.min(1, Number(t) || 0));
  return rgbToHex(
    a.r + (b.r - a.r) * k,
    a.g + (b.g - a.g) * k,
    a.b + (b.b - a.b) * k
  );
}

// Hue-preserving depth darken (avoids muddy grey/brown on yellows, blues, and whites).
function deepenHex(hex, amount) {
  const { r, g, b } = hexToRgb(hex);
  const k = Math.max(0.15, Math.min(1, 1 - (Number(amount) || 0)));
  // Slightly deepen G a touch faster than R/B for warm organic shadow saturation
  return rgbToHex(r * k, g * Math.pow(k, 1.08), b * Math.pow(k, 1.04));
}

function lightenHex(hex, amount) {
  return mixHex(hex, '#FFFFFF', amount);
}

function luminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function normalizeColor(color, fallback) {
  const fb = fallback || { hex: '#F6C4CF', shade: '#E29AAB', light: '#FCE3E9' };
  const hex = safeHex(color && color.hex, fb.hex);
  const shade = safeHex(color && color.shade, deepenHex(hex, 0.22));
  const light = safeHex(color && color.light, lightenHex(hex, 0.38));
  return { hex, shade, light, isLight: luminance(hex) > 0.88 };
}

function fuzzAttr(prefix) {
  return prefix ? ` filter="url(#${prefix}-fuzz)"` : '';
}

function stemFuzzAttr(prefix) {
  return prefix ? ` filter="url(#${prefix}-stem-fuzz)"` : '';
}

function shadowAttr(prefix) {
  return prefix ? ` filter="url(#${prefix}-shadow)"` : '';
}

function gradOverlay(d, prefix, gradId, extra = '') {
  if (!prefix) return '';
  return `<path d="${d}" fill="url(#${prefix}-${gradId})"${extra}/>`;
}

function rotPt(x, y, deg, cx, cy) {
  const rad = (deg * Math.PI) / 180;
  const cs = Math.cos(rad);
  const sn = Math.sin(rad);
  return [n(cx + x * cs - y * sn), n(cy + x * sn + y * cs)];
}

function buildRotatedClosedLoop(pts, deg, cx, cy) {
  const p = (idx) => rotPt(pts[idx][0], pts[idx][1], deg, cx, cy);
  const p0 = p(0), p1 = p(1), p2 = p(2), p3 = p(3), p4 = p(4), p5 = p(5), p6 = p(6);
  return `M ${p0[0]} ${p0[1]} C ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]} ${p3[0]} ${p3[1]} C ${p4[0]} ${p4[1]} ${p5[0]} ${p5[1]} ${p6[0]} ${p6[1]} Z`;
}

function buildRotatedLine(x1, y1, x2, y2, deg, cx, cy) {
  const a = rotPt(x1, y1, deg, cx, cy);
  const b = rotPt(x2, y2, deg, cx, cy);
  return `M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`;
}

// Plush calyx cup sitting at (0, 0) where the flower head joins the stem.
function drawCalyx(prefix, w = 8.2, yTop = -4.0, withEars = false) {
  const rim = deepenHex(SAGE_CALYX.shade, 0.16);
  const cupD =
    `M ${n(-w)} ${n(yTop)}` +
    ` Q ${n(-w * 0.62)} ${n(yTop + 4.4)} 0 ${n(yTop + 5.8)}` +
    ` Q ${n(w * 0.62)} ${n(yTop + 4.4)} ${n(w)} ${n(yTop)}` +
    ` Q 0 ${n(yTop + 2.2)} ${n(-w)} ${n(yTop)} Z`;
  let out = '';
  if (withEars) {
    const earsD =
      `M ${n(-w * 0.68)} ${n(yTop + 1.2)} Q ${n(-w * 1.45)} ${n(yTop - 2.0)} ${n(-w * 1.72)} ${n(yTop - 6.0)}` +
      ` Q ${n(-w * 1.0)} ${n(yTop - 3.8)} ${n(-w * 0.3)} ${n(yTop - 0.5)} Z` +
      ` M ${n(w * 0.68)} ${n(yTop + 1.2)} Q ${n(w * 1.45)} ${n(yTop - 2.0)} ${n(w * 1.72)} ${n(yTop - 6.0)}` +
      ` Q ${n(w * 1.0)} ${n(yTop - 3.8)} ${n(w * 0.3)} ${n(yTop - 0.5)} Z`;
    out += `<path d="${earsD}" fill="${SAGE_CALYX.hex}" stroke="${rim}" stroke-width="1.25" stroke-linejoin="round"/>`;
  }
  out += `<path d="${cupD}" fill="${SAGE_CALYX.hex}" stroke="${rim}" stroke-width="1.35" stroke-linejoin="round"/>`;
  out += gradOverlay(cupD, prefix, 'leaf-grad');
  return out;
}

// Plump 4-lobe fluffy cloud puff around (cx, cy) for baby's breath clusters.
function puffPath(cx, cy, r) {
  const x0 = n(cx);
  const y0 = n(cy - r);
  const d = n(r * 0.56);
  const k = n(r * 1.15);
  return (
    `M ${x0} ${y0}` +
    ` C ${n(cx + d)} ${n(cy - k)} ${n(cx + k)} ${n(cy - d)} ${n(cx + r)} ${n(cy)}` +
    ` C ${n(cx + k)} ${n(cy + d)} ${n(cx + d)} ${n(cy + k)} ${x0} ${n(cy + r)}` +
    ` C ${n(cx - d)} ${n(cy + k)} ${n(cx - k)} ${n(cy + d)} ${n(cx - r)} ${n(cy)}` +
    ` C ${n(cx - k)} ${n(cy - d)} ${n(cx - d)} ${n(cy - k)} ${x0} ${y0} Z`
  );
}

/* =========================================================================
 * EXPORTED DEFS: shared chenille fiber filters, soft contact shadow, and
 * volumetric lighting gradients (defined once per prefix, shared by all stems)
 * ========================================================================= */

export function chenilleDefs(prefix) {
  const p = safePrefix(prefix) || 'ff';
  return (
    // Primary plush chenille filter: fine silky fuzzy edge displacement + soft interior velvet fiber grain
    `<filter id="${p}-fuzz" x="-14%" y="-14%" width="128%" height="128%" color-interpolation-filters="sRGB">` +
      `<feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="2" seed="11" result="noise"/>` +
      `<feDisplacementMap in="SourceGraphic" in2="noise" scale="1.65" xChannelSelector="R" yChannelSelector="G" result="hairy"/>` +
      `<feColorMatrix in="noise" type="matrix" values="1.25 0 0 0 -0.10 1.25 0 0 0 -0.10 1.25 0 0 0 -0.10 0 0 0 0 0.34" result="fiber"/>` +
      `<feComposite in="fiber" in2="hairy" operator="in" result="clippedFiber"/>` +
      `<feBlend in="clippedFiber" in2="hairy" mode="soft-light" result="plush"/>` +
      `<feComposite in="plush" in2="hairy" operator="in"/>` +
    `</filter>` +
    // Slender stem fuzz filter with expanded horizontal margin so thin vertical stems never clip
    `<filter id="${p}-stem-fuzz" x="-120%" y="-4%" width="340%" height="108%" color-interpolation-filters="sRGB">` +
      `<feTurbulence type="fractalNoise" baseFrequency="1.3 1.05" numOctaves="2" seed="19" result="noise"/>` +
      `<feDisplacementMap in="SourceGraphic" in2="noise" scale="1.45" xChannelSelector="R" yChannelSelector="G" result="hairy"/>` +
      `<feColorMatrix in="noise" type="matrix" values="1.2 0 0 0 -0.08 1.2 0 0 0 -0.08 1.2 0 0 0 -0.08 0 0 0 0 0.36" result="fiber"/>` +
      `<feComposite in="fiber" in2="hairy" operator="in" result="clippedFiber"/>` +
      `<feBlend in="clippedFiber" in2="hairy" mode="soft-light" result="plush"/>` +
      `<feComposite in="plush" in2="hairy" operator="in"/>` +
    `</filter>` +
    // Shared soft blur for overlapping petal contact shadows
    `<filter id="${p}-shadow" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">` +
      `<feGaussianBlur stdDeviation="1.35"/>` +
    `</filter>` +
    // Upward petal volume: luminous plush tip/belly, warm soft shade at base
    `<linearGradient id="${p}-petal-up" x1="25%" y1="0%" x2="75%" y2="100%">` +
      `<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.34"/>` +
      `<stop offset="42%" stop-color="#FFFFFF" stop-opacity="0.08"/>` +
      `<stop offset="76%" stop-color="#3B1E28" stop-opacity="0.06"/>` +
      `<stop offset="100%" stop-color="#341822" stop-opacity="0.22"/>` +
    `</linearGradient>` +
    // Light-petal variant (keeps Cream White bright and snowy without greying)
    `<linearGradient id="${p}-petal-light" x1="25%" y1="0%" x2="75%" y2="100%">` +
      `<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.48"/>` +
      `<stop offset="56%" stop-color="#FFFFFF" stop-opacity="0.14"/>` +
      `<stop offset="100%" stop-color="#8C735B" stop-opacity="0.18"/>` +
    `</linearGradient>` +
    // Pillowy radial petal sheen: bright plush center puff, soft rounded edge
    `<radialGradient id="${p}-petal-rad" cx="46%" cy="32%" r="68%" fx="44%" fy="26%">` +
      `<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.4"/>` +
      `<stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.04"/>` +
      `<stop offset="84%" stop-color="#3A1D27" stop-opacity="0.1"/>` +
      `<stop offset="100%" stop-color="#2E141E" stop-opacity="0.24"/>` +
    `</radialGradient>` +
    // Deep cupped petal lighting: bright curled upper lip, rich velvety tucked base
    `<linearGradient id="${p}-cup-deep" x1="50%" y1="0%" x2="50%" y2="100%">` +
      `<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.4"/>` +
      `<stop offset="30%" stop-color="#FFFFFF" stop-opacity="0.06"/>` +
      `<stop offset="70%" stop-color="#361823" stop-opacity="0.15"/>` +
      `<stop offset="100%" stop-color="#281018" stop-opacity="0.34"/>` +
    `</linearGradient>` +
    // 3D raised fuzzy dome shading for sunflower and daisy centers
    `<radialGradient id="${p}-dome" cx="36%" cy="30%" r="68%">` +
      `<stop offset="0%" stop-color="#FFFDF0" stop-opacity="0.48"/>` +
      `<stop offset="44%" stop-color="#FFFDF0" stop-opacity="0.02"/>` +
      `<stop offset="76%" stop-color="#241006" stop-opacity="0.24"/>` +
      `<stop offset="100%" stop-color="#140702" stop-opacity="0.5"/>` +
    `</radialGradient>` +
    // Natural sage/leaf plush lighting
    `<linearGradient id="${p}-leaf-grad" x1="16%" y1="0%" x2="84%" y2="100%">` +
      `<stop offset="0%" stop-color="#F6FFE8" stop-opacity="0.38"/>` +
      `<stop offset="48%" stop-color="#FFFFFF" stop-opacity="0.04"/>` +
      `<stop offset="84%" stop-color="#1C3618" stop-opacity="0.14"/>` +
      `<stop offset="100%" stop-color="#152B12" stop-opacity="0.28"/>` +
    `</linearGradient>` +
    // Soft luminous throat star for the lily
    `<radialGradient id="${p}-throat" cx="50%" cy="50%" r="50%">` +
      `<stop offset="0%" stop-color="#F8F9C8" stop-opacity="0.92"/>` +
      `<stop offset="58%" stop-color="#FFF5C8" stop-opacity="0.42"/>` +
      `<stop offset="100%" stop-color="#FFF5C8" stop-opacity="0"/>` +
    `</radialGradient>`
  );
}

/* =========================================================================
 * EXPORTED LEAF: plush handmade chenille blade leaf, base at (0, 0), pointing up (-y)
 * ========================================================================= */

export function leaf(color, rng, opts = {}) {
  const c = normalizeColor(color, DEFAULT_LEAF_COLOR);
  const r = safeRng(rng);
  const p = safePrefix(opts && opts.prefix);
  const lean = n(jitter(r, 2.4));
  const tipY = n(-44 + jitter(r, 2.4));
  const w = n(8.2 + jitter(r, 0.7));
  const rim = deepenHex(c.shade, 0.14);

  const bladeD =
    `M 0 0` +
    ` C ${n(-w * 0.92)} -9 ${n(-w * 0.98 + lean * 0.35)} ${n(tipY * 0.65)} ${lean} ${tipY}` +
    ` C ${n(w * 0.98 + lean * 0.35)} ${n(tipY * 0.65)} ${n(w * 0.92)} -9 0 0 Z`;

  const litHalfD =
    `M 0 -2` +
    ` C ${n(-w * 0.76)} -10 ${n(-w * 0.78 + lean * 0.35)} ${n(tipY * 0.62)} ${lean} ${n(tipY + 2)}` +
    ` Q ${n(lean * 0.4)} ${n(tipY * 0.48)} 0 -2 Z`;

  const veinD = `M 0 -2 Q ${n(lean * 0.4)} ${n(tipY * 0.48)} ${n(lean * 0.88)} ${n(tipY * 0.9)}`;

  let inner = '';
  inner += `<path d="${bladeD}" fill="${c.hex}" stroke="${rim}" stroke-width="1.65" stroke-linejoin="round"/>`;
  inner += `<path d="${litHalfD}" fill="${c.light}" fill-opacity="0.26"/>`;
  inner += gradOverlay(bladeD, p, 'leaf-grad');
  inner += `<path d="${veinD}" fill="none" stroke="${rim}" stroke-width="1.3" stroke-linecap="round" stroke-opacity="0.58"/>`;
  inner += `<path d="${veinD}" fill="none" stroke="${c.light}" stroke-width="0.9" stroke-linecap="round" stroke-opacity="0.55" transform="translate(-0.7 0)"/>`;
  inner += `<path d="M -2.5 0.6 Q 0 -1.5 2.5 0.6" fill="none" stroke="${rim}" stroke-width="2.2" stroke-linecap="round"/>`;

  return `<g${fuzzAttr(p)}>${inner}</g>`;
}

/* =========================================================================
 * EXPORTED STEM: fuzzy green chenille stem from (0, 2) up to (0, -length)
 * with optional long gracefully arching fuzzy green blade leaf partway up.
 * Deterministic for the same arguments.
 * ========================================================================= */

export function stem(length = 210, opts = {}) {
  const rawLen = Number(length);
  const L = n(Number.isFinite(rawLen) && rawLen > 10 ? rawLen : 210);
  const p = safePrefix(opts && opts.prefix);
  const sideRaw = opts && opts.leafSide;
  const leafSide = sideRaw === -1 || sideRaw === 1 ? sideRaw : 0;
  const c = normalizeColor(opts && opts.color, DEFAULT_STEM_COLOR);
  const rim = deepenHex(c.shade, 0.14);
  const deep = deepenHex(c.shade, 0.26);

  // Subtle organic curve in the middle while keeping endpoints exact at (0, 2) and (0, -L)
  const bow = leafSide !== 0 ? n(-leafSide * 1.1) : 0.6;
  const midY = n(-L * 0.5);
  const shaftD = `M 0 2 Q ${bow} ${midY} 0 ${n(-L)}`;
  const hiD = `M -0.85 1.2 Q ${n(bow - 0.85)} ${midY} -0.85 ${n(-L + 1)}`;
  const shD = `M 1.05 1.2 Q ${n(bow + 1.05)} ${midY} 1.05 ${n(-L + 1)}`;

  let shaft = '';
  shaft += `<path d="${shaftD}" fill="none" stroke="${rim}" stroke-width="5.8" stroke-linecap="round"/>`;
  shaft += `<path d="${shaftD}" fill="none" stroke="${c.hex}" stroke-width="4.1" stroke-linecap="round"/>`;
  shaft += `<path d="${hiD}" fill="none" stroke="${c.light}" stroke-width="1.45" stroke-linecap="round" stroke-opacity="0.62"/>`;
  shaft += `<path d="${shD}" fill="none" stroke="${deep}" stroke-width="1.1" stroke-linecap="round" stroke-opacity="0.42"/>`;
  shaft += `<path d="${shaftD}" fill="none" stroke="${c.light}" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="0.8 2.8" stroke-opacity="0.28"/>`;

  let leafOut = '';
  if (leafSide !== 0) {
    // Long gracefully arching fuzzy chenille blade leaf (like real pipe cleaner foliage in ref-2)
    const s = leafSide;
    const ay = n(-L * 0.44);
    const bladeLen = n(Math.min(76, Math.max(44, L * 0.36)));
    const tipX = n(s * bladeLen * 0.66);
    const tipY = n(ay - bladeLen * 0.72);
    const ax = n(bow * 0.5);

    const bladeD =
      `M ${n(ax + s * 0.6)} ${n(ay + 2)}` +
      ` C ${n(ax + s * 6.5)} ${n(ay - bladeLen * 0.32)} ${n(ax + s * bladeLen * 0.36)} ${n(ay - bladeLen * 0.68)} ${tipX} ${tipY}` +
      ` C ${n(ax + s * bladeLen * 0.56)} ${n(ay - bladeLen * 0.36)} ${n(ax + s * bladeLen * 0.28)} ${n(ay - bladeLen * 0.04)} ${n(ax + s * 0.7)} ${n(ay + 5.8)}` +
      ` Z`;

    const upperHalfD =
      `M ${n(ax + s * 0.8)} ${n(ay + 2.4)}` +
      ` C ${n(ax + s * 7.5)} ${n(ay - bladeLen * 0.3)} ${n(ax + s * bladeLen * 0.38)} ${n(ay - bladeLen * 0.66)} ${tipX} ${tipY}` +
      ` Q ${n(ax + s * bladeLen * 0.36)} ${n(ay - bladeLen * 0.34)} ${n(ax + s * 0.8)} ${n(ay + 2.4)} Z`;

    const spineD = `M ${n(ax + s * 0.8)} ${n(ay + 3.2)} Q ${n(ax + s * bladeLen * 0.38)} ${n(ay - bladeLen * 0.36)} ${n(tipX * 0.94)} ${n(tipY + 1.4)}`;

    let lf = '';
    lf += `<path d="${bladeD}" fill="${c.hex}" stroke="${rim}" stroke-width="1.65" stroke-linejoin="round"/>`;
    lf += `<path d="${upperHalfD}" fill="${c.light}" fill-opacity="0.26"/>`;
    lf += gradOverlay(bladeD, p, 'leaf-grad');
    lf += `<path d="${spineD}" fill="none" stroke="${rim}" stroke-width="1.25" stroke-linecap="round" stroke-opacity="0.58"/>`;
    lf += `<path d="${spineD}" fill="none" stroke="${c.light}" stroke-width="0.85" stroke-linecap="round" stroke-opacity="0.5" transform="translate(${n(-s * 0.6)} -0.4)"/>`;
    lf += `<path d="M ${n(ax - 2.6)} ${n(ay + 3.8)} Q ${ax} ${n(ay + 5.8)} ${n(ax + 2.6)} ${n(ay + 3.8)}" fill="none" stroke="${rim}" stroke-width="2.2" stroke-linecap="round"/>`;
    leafOut = `<g${fuzzAttr(p)}>${lf}</g>`;
  }

  return `<g><g${stemFuzzAttr(p)}>${shaft}</g>${leafOut}</g>`;
}

/* =========================================================================
 * 8 HANDMADE PIPE CLEANER FLOWERS
 * ========================================================================= */

// 1. ROSE: 3/4 bouquet-angle layered rose with 4 cupped petal rings around a tightly folded rose heart.
// Zero spiral line; authentic cupped overlapping chenille petals like ref-1 top left.
function drawRose(color, rng, opts = {}) {
  const c = normalizeColor(color);
  const r = safeRng(rng);
  const p = safePrefix(opts && opts.prefix);
  const tilt = n(jitter(r, 2.5));
  const cy = -25;
  const j = (amt) => jitter(r, amt);

  const rim = c.isLight ? mixHex(c.shade, '#A99680', 0.14) : deepenHex(c.shade, 0.14);
  const shadowCol = c.isLight ? deepenHex(c.shade, 0.24) : deepenHex(c.shade, 0.38);
  const heartDeep = c.isLight ? deepenHex(c.shade, 0.26) : deepenHex(c.shade, 0.42);
  const backTone = mixHex(c.hex, c.shade, c.isLight ? 0.16 : 0.18);
  const midTone = c.isLight ? lightenHex(c.hex, 0.28) : c.hex;
  const frontTone = mixHex(c.hex, c.light, c.isLight ? 0.5 : 0.14);
  const lipCol = lightenHex(c.light, 0.32);
  const gradMain = c.isLight ? 'petal-light' : 'cup-deep';
  const gradFront = c.isLight ? 'petal-light' : 'petal-rad';

  // Broad cupped rose petal (wide rolled upper lip, snug tucked base)
  const broadCup = (w, h, dip = 1.4) =>
    `M ${n(-w * 0.44)} 2` +
    ` C ${n(-w * 1.15)} ${n(-h * 0.15)} ${n(-w * 1.08)} ${n(-h * 0.86)} ${n(-w * 0.42)} ${n(-h)}` +
    ` Q 0 ${n(-h + dip)} ${n(w * 0.42)} ${n(-h)}` +
    ` C ${n(w * 1.08)} ${n(-h * 0.86)} ${n(w * 1.15)} ${n(-h * 0.15)} ${n(w * 0.44)} 2 Z`;

  // Crescent embracing front cup (curves upward around the rose heart like ref-1 top-left)
  const frontCrescent = (w, h, belly) =>
    `M ${n(-w)} ${n(-h * 0.55)}` +
    ` C ${n(-w * 0.92)} ${n(belly)} ${n(w * 0.92)} ${n(belly)} ${n(w)} ${n(-h * 0.55)}` +
    ` C ${n(w * 0.72)} ${n(-h * 0.98)} ${n(w * 0.24)} ${n(-h * 0.85)} 0 ${n(-h * 0.72)}` +
    ` C ${n(-w * 0.24)} ${n(-h * 0.85)} ${n(-w * 0.72)} ${n(-h * 0.98)} ${n(-w)} ${n(-h * 0.55)} Z`;

  const drawPetal = (d, fill, grad, x, y, a, rimW = 1.55) => {
    const xf = ` transform="translate(${n(x)} ${n(cy + y)}) rotate(${n(a)})"`;
    return (
      `<path d="${d}" fill="${fill}" stroke="${rim}" stroke-width="${rimW}" stroke-linejoin="round"${xf}/>` +
      gradOverlay(d, p, grad, xf)
    );
  };

  let fuzzy = '';
  fuzzy += drawCalyx(p, 9.2, -4.4, true);

  // --- RING 4: Back outer crown (4 tall cupped petals framing upper & side silhouette) ---
  const backOuter = [
    { x: -6.2, y: -7.5, a: n(-28 + j(3)), w: 12.0, h: 17.6, dip: 1.2 },
    { x: 6.2, y: -7.5, a: n(28 + j(3)), w: 12.0, h: 17.6, dip: 1.2 },
    { x: -10.5, y: 1.0, a: n(-78 + j(3)), w: 11.4, h: 16.5, dip: 1.4 },
    { x: 10.5, y: 1.0, a: n(78 + j(3)), w: 11.4, h: 16.5, dip: 1.4 }
  ];
  for (let i = 0; i < backOuter.length; i++) {
    const s = backOuter[i];
    fuzzy += drawPetal(broadCup(s.w, s.h, s.dip), backTone, gradMain, s.x, s.y, s.a, 1.55);
  }

  // Deep velvety rose bowl recess creating unmistakable 3D rose depth behind the inner petals
  fuzzy += `<ellipse cx="0" cy="${n(cy - 3.0)}" rx="15.8" ry="13.8" fill="${heartDeep}" fill-opacity="${c.isLight ? '0.45' : '0.68'}"/>`;

  // --- RING 3: Upper-inner & side cupped petals curving tightly around the rose heart ---
  const ring3 = [
    { x: n(j(0.6)), y: -6.5, a: n(j(4)), w: 10.8, h: 14.2, dip: 0.8 },
    { x: -7.2, y: -1.8, a: n(-52 + j(3)), w: 10.2, h: 13.8, dip: 1.0 },
    { x: 7.2, y: -1.8, a: n(52 + j(3)), w: 10.2, h: 13.8, dip: 1.0 }
  ];
  // Contact shadow behind ring 3
  fuzzy += `<ellipse cx="0" cy="${n(cy - 5.5)}" rx="14.5" ry="11.5" fill="${shadowCol}" fill-opacity="0.28"${shadowAttr(p)}/>`;
  for (let i = 0; i < ring3.length; i++) {
    const s = ring3[i];
    fuzzy += drawPetal(broadCup(s.w, s.h, s.dip), midTone, gradMain, s.x, s.y, s.a, 1.5);
  }

  // --- RING 2 & RING 1: Tight nested folded rose-heart bud (slightly high for natural 3/4 view) ---
  const heartY = -5.0;
  fuzzy += `<ellipse cx="0" cy="${n(cy + heartY)}" rx="9.4" ry="7.8" fill="${heartDeep}" fill-opacity="${c.isLight ? '0.52' : '0.88'}"/>`;

  // Back inner bud cup
  fuzzy += drawPetal(broadCup(7.8, 9.2, 0.4), frontTone, gradFront, n(j(0.5)), heartY + 0.5, n(j(4)), 1.35);
  // Deep center heart pocket
  fuzzy += `<ellipse cx="0" cy="${n(cy + heartY - 1.2)}" rx="5.2" ry="3.8" fill="${heartDeep}" fill-opacity="${c.isLight ? '0.58' : '0.94'}"/>`;

  // Tight interlocking left + right inner bud folds wrapping the dark heart
  const innerLeftD = `M -6.4 -1.5 C -7.4 -6.8 -2.2 -9.4 2.2 -7.4 C -0.8 -5.4 -1.8 -2.0 0.8 1.4 C -3.0 2.6 -5.8 1.2 -6.4 -1.5 Z`;
  const innerRightD = `M 6.4 -1.2 C 7.2 -6.4 2.8 -8.8 -1.2 -6.8 C 1.2 -4.8 1.8 -1.6 -1.4 1.6 C 2.4 2.8 5.6 1.4 6.4 -1.2 Z`;
  const innerChinD = `M -5.8 -0.6 C -4.6 4.6 4.6 4.6 5.8 -0.6 C 3.4 1.2 -3.4 1.2 -5.8 -0.6 Z`;
  const hXf = ` transform="translate(0 ${n(cy + heartY + 1.2)})"`;
  fuzzy += `<path d="${innerLeftD}" fill="${frontTone}" stroke="${rim}" stroke-width="1.3" stroke-linejoin="round"${hXf}/>`;
  fuzzy += gradOverlay(innerLeftD, p, gradFront, hXf);
  fuzzy += `<path d="${innerRightD}" fill="${frontTone}" stroke="${rim}" stroke-width="1.3" stroke-linejoin="round"${hXf}/>`;
  fuzzy += gradOverlay(innerRightD, p, gradFront, hXf);
  fuzzy += `<path d="${innerChinD}" fill="${frontTone}" stroke="${rim}" stroke-width="1.25" stroke-linejoin="round"${hXf}/>`;

  // --- FRONT EMBRACING CUPPED PETALS (curve upward to cradle the heart, like ref-1 & ref-3!) ---
  // Contact shadow cast onto inner rings by front lower cups
  const frontLeftD = broadCup(10.8, 13.4, 1.0);
  const frontRightD = broadCup(10.8, 13.4, 1.0);
  const frontChinD = frontCrescent(15.2, 11.2, 12.2);

  fuzzy += `<path d="${frontChinD}" fill="${shadowCol}" fill-opacity="0.34" transform="translate(0 ${n(cy + 10.6)}) scale(1.06 1.04)"${shadowAttr(p)}/>`;

  // Lower-left and lower-right cupping petals wrapping around the rose cheeks
  fuzzy += drawPetal(frontLeftD, midTone, gradFront, -8.8, 7.2, n(-116 + j(3)), 1.5);
  fuzzy += drawPetal(frontRightD, midTone, gradFront, 8.8, 7.2, n(116 + j(3)), 1.5);

  // Soft shadow under the broad lower-front hero chin cup
  fuzzy += `<path d="${frontChinD}" fill="${shadowCol}" fill-opacity="0.32" transform="translate(0 ${n(cy + 11.4)})"${shadowAttr(p)}/>`;
  // Broad plump front chin cup cradling the whole bloom from below
  const chinXf = ` transform="translate(0 ${n(cy + 9.4)})"`;
  fuzzy += `<path d="${frontChinD}" fill="${frontTone}" stroke="${rim}" stroke-width="1.6" stroke-linejoin="round"${chinXf}/>`;
  fuzzy += gradOverlay(frontChinD, p, gradFront, chinXf);

  // Velvety rolled-lip plush highlights along key curled petal rims (single compound path)
  const rimHighlights =
    `M -12.6 ${n(cy + 3.2)} C -7.6 ${n(cy - 1.2)} 7.6 ${n(cy - 1.2)} 12.6 ${n(cy + 3.2)}` +
    ` M -15.8 ${n(cy - 4.2)} C -18.2 ${n(cy - 10.2)} -13.2 ${n(cy - 16.5)} -6.8 ${n(cy - 16.5)}` +
    ` M 15.8 ${n(cy - 4.2)} C 18.2 ${n(cy - 10.2)} 13.2 ${n(cy - 16.5)} 6.8 ${n(cy - 16.5)}` +
    ` M -7.6 ${n(cy - 16.2)} Q 0 ${n(cy - 20.6)} 7.6 ${n(cy - 16.2)}` +
    ` M -5.6 ${n(cy - 8.2)} Q -1.2 ${n(cy - 11.4)} 3.2 ${n(cy - 8.6)}`;
  fuzzy += `<path d="${rimHighlights}" fill="none" stroke="${lipCol}" stroke-width="1.45" stroke-linecap="round" stroke-opacity="${c.isLight ? '0.88' : '0.62'}"/>`;

  return `<g transform="rotate(${tilt} 0 0)"><g${fuzzAttr(p)}>${fuzzy}</g></g>`;
}

// 2. LILY: 6 long graceful pointed petals with soft center crease and curled tips, delicate stamens & fuzzy anthers.
function drawLily(color, rng, opts = {}) {
  const c = normalizeColor(color);
  const r = safeRng(rng);
  const p = safePrefix(opts && opts.prefix);
  const cy = -27;
  const baseRot = jitter(r, 4.2);

  const rim = c.isLight ? mixHex(c.shade, '#A99680', 0.14) : deepenHex(c.shade, 0.12);
  const shadowCol = c.isLight ? deepenHex(c.shade, 0.22) : deepenHex(c.shade, 0.34);
  const backFill = c.isLight ? mixHex(c.hex, c.shade, 0.14) : mixHex(c.hex, c.shade, 0.15);
  const frontFill = c.isLight ? lightenHex(c.hex, 0.42) : mixHex(c.hex, c.light, 0.14);
  const speckleCol = deepenHex(c.shade, 0.3);
  const gradId = c.isLight ? 'petal-light' : 'petal-up';

  // Full graceful lance petal pointing up (-y) with slightly curled tip (like ref-2 row 2 col 2)
  const makePetalPts = (L, curl) => [
    [-2.5, -1.8],
    [-10.2, -L * 0.3],
    [-9.4, -L * 0.68],
    [curl, -L],
    [8.6, -L * 0.68],
    [10.0, -L * 0.3],
    [2.5, -1.8]
  ];

  const makePetal = (L, curl) =>
    `M -2.5 -1.8` +
    ` C -10.2 ${n(-L * 0.3)} -9.4 ${n(-L * 0.68)} ${n(curl)} ${n(-L)}` +
    ` C 8.6 ${n(-L * 0.68)} 10.0 ${n(-L * 0.3)} 2.5 -1.8 Z`;

  const makeLitHalf = (L, curl) =>
    `M -1.8 -2.8` +
    ` C -7.8 ${n(-L * 0.32)} -7.2 ${n(-L * 0.66)} ${n(curl * 0.9)} ${n(-L + 2.2)}` +
    ` Q ${n(curl * 0.25)} ${n(-L * 0.5)} -0.2 -3.2 Z`;

  const makeCrease = (L, curl) =>
    `M 0 -4.2 Q ${n(curl * 0.24)} ${n(-L * 0.52)} ${n(curl * 0.84)} ${n(-L * 0.88)}`;

  const backSpecs = [];
  const frontSpecs = [];
  for (let i = 0; i < 3; i++) {
    backSpecs.push({
      a: n(60 + i * 120 + baseRot + jitter(r, 3.0)),
      L: n(27.8 + jitter(r, 1.0)),
      curl: n((i % 2 === 0 ? 1 : -1) * (2.4 + jitter(r, 0.5)))
    });
    frontSpecs.push({
      a: n(i * 120 + baseRot + jitter(r, 3.0)),
      L: n(29.2 + jitter(r, 1.0)),
      curl: n((i % 2 === 0 ? -1 : 1) * (2.6 + jitter(r, 0.5)))
    });
  }

  let fuzzy = '';
  fuzzy += drawCalyx(p, 6.2, -3.2, false);

  for (let i = 0; i < backSpecs.length; i++) {
    const s = backSpecs[i];
    const d = makePetal(s.L, s.curl);
    const xf = ` transform="translate(0 ${cy}) rotate(${s.a})"`;
    fuzzy += `<path d="${d}" fill="${backFill}" stroke="${rim}" stroke-width="1.5" stroke-linejoin="round"${xf}/>`;
    fuzzy += gradOverlay(d, p, gradId, xf);
    fuzzy += `<path d="${makeCrease(s.L, s.curl)}" fill="none" stroke="${rim}" stroke-width="1.15" stroke-linecap="round" stroke-opacity="0.46"${xf}/>`;
  }

  const shParts = frontSpecs.map((s) => buildRotatedClosedLoop(makePetalPts(s.L, s.curl), s.a, 0, cy + 1.4)).join(' ');
  fuzzy += `<path d="${shParts}" fill="${shadowCol}" fill-opacity="0.24"${shadowAttr(p)}/>`;

  for (let i = 0; i < frontSpecs.length; i++) {
    const s = frontSpecs[i];
    const d = makePetal(s.L, s.curl);
    const cr = makeCrease(s.L, s.curl);
    const xf = ` transform="translate(0 ${cy}) rotate(${s.a})"`;
    fuzzy += `<path d="${d}" fill="${frontFill}" stroke="${rim}" stroke-width="1.55" stroke-linejoin="round"${xf}/>`;
    fuzzy += `<path d="${makeLitHalf(s.L, s.curl)}" fill="${lightenHex(c.light, 0.3)}" fill-opacity="0.32"${xf}/>`;
    fuzzy += gradOverlay(d, p, gradId, xf);
    fuzzy += `<path d="${cr}" fill="none" stroke="${rim}" stroke-width="1.2" stroke-linecap="round" stroke-opacity="0.48"${xf}/>`;
    fuzzy += `<path d="${cr}" fill="none" stroke="${lightenHex(c.light, 0.3)}" stroke-width="0.9" stroke-linecap="round" stroke-opacity="0.62" transform="translate(0 ${cy}) rotate(${s.a}) translate(-0.8 0)"/>`;
  }

  // Luminous pale yellow-green botanical throat star + gentle throat freckles
  const throatFill = p ? `url(#${p}-throat)` : '#F8F9C8';
  fuzzy += `<circle cx="0" cy="${cy}" r="8.6" fill="${throatFill}" fill-opacity="${p ? '0.95' : '0.45'}"/>`;
  fuzzy += `<circle cx="0" cy="${cy}" r="2.6" fill="#A5C47B"/>`;

  const dots = [
    [-3.4, -5.2], [3.6, -4.8], [-4.8, 2.0], [4.6, 2.6],
    [0.5, -7.4], [-1.0, 6.2], [-2.2, -2.5], [2.4, -2.2]
  ];
  const dotD = dots.map(([dx, dy]) => `M ${n(dx)} ${n(cy + dy)} h 0.01`).join(' ');
  fuzzy += `<path d="${dotD}" fill="none" stroke="${speckleCol}" stroke-width="1.35" stroke-linecap="round" stroke-opacity="0.52"/>`;

  // Graceful slender arching stamens + dainty softly-fuzzy dark anthers (integrated inside fuzz group)
  const stamens = [
    { c1: [-5.6, -4.5], end: [-13.4, -9.2], a: [-14.7, -8.3], b: [-12.1, -10.1] },
    { c1: [-2.8, -8.6], end: [-6.4, -16.8], a: [-7.8, -16.4], b: [-5.0, -17.2] },
    { c1: [0.3, -9.8], end: [0.5, -18.8], a: [-0.9, -19.0], b: [1.9, -18.6] },
    { c1: [3.0, -8.4], end: [6.8, -16.4], a: [5.4, -16.9], b: [8.2, -15.9] },
    { c1: [5.8, -4.2], end: [13.6, -8.6], a: [12.3, -9.6], b: [14.9, -7.6] }
  ];
  const wireParts = [];
  const tipParts = [];
  for (let i = 0; i < stamens.length; i++) {
    const s = stamens[i];
    wireParts.push(`M 0 ${cy} Q ${n(s.c1[0])} ${n(cy + s.c1[1])} ${n(s.end[0])} ${n(cy + s.end[1])}`);
    tipParts.push(`M ${n(s.a[0])} ${n(cy + s.a[1])} L ${n(s.b[0])} ${n(cy + s.b[1])}`);
  }

  // Slender filaments crisp for cleanliness, anthers softly fuzzy inside the fuzz group
  fuzzy += `<path d="${tipParts.join(' ')}" fill="none" stroke="${LILY_ANTHER.shade}" stroke-width="2.9" stroke-linecap="round"/>`;
  fuzzy += `<path d="${tipParts.join(' ')}" fill="none" stroke="${LILY_ANTHER.hex}" stroke-width="1.8" stroke-linecap="round"/>`;
  fuzzy += `<path d="${tipParts.join(' ')}" fill="none" stroke="${LILY_ANTHER.light}" stroke-width="0.8" stroke-linecap="round" stroke-opacity="0.72"/>`;

  const crisp = `<path d="${wireParts.join(' ')}" fill="none" stroke="#8FA668" stroke-width="1.15" stroke-linecap="round"/>`;

  return `<g><g${fuzzAttr(p)}>${fuzzy}</g><g>${crisp}</g></g>`;
}

// 3. TULIP: 3 distinct overlapping cupped petals with pointed tops, front petal prominently in front,
// and delicate curved chenille strand ribs (like ref-1 row 1 col 2).
function drawTulip(color, rng, opts = {}) {
  const c = normalizeColor(color);
  const r = safeRng(rng);
  const p = safePrefix(opts && opts.prefix);
  const lean = n(jitter(r, 2.2));

  const rim = c.isLight ? mixHex(c.shade, '#A99680', 0.14) : deepenHex(c.shade, 0.12);
  const shadowCol = c.isLight ? deepenHex(c.shade, 0.2) : deepenHex(c.shade, 0.34);
  const innerTone = mixHex(c.hex, c.shade, 0.24);
  const leftTone = c.isLight ? mixHex(c.hex, c.shade, 0.08) : mixHex(c.hex, c.shade, 0.08);
  const rightTone = c.isLight ? lightenHex(c.hex, 0.24) : mixHex(c.hex, c.light, 0.05);
  const frontTone = c.isLight ? lightenHex(c.hex, 0.44) : mixHex(c.hex, c.light, 0.15);
  const gradSide = c.isLight ? 'petal-light' : 'cup-deep';
  const gradFront = c.isLight ? 'petal-light' : 'petal-rad';

  // Recessed inner back cup peeking gently inside the two V-notches
  const backCupD =
    `M -11 -16 C -11 -31 -7.6 -39.5 -4.4 -42 C -1.8 -40 -0.8 -35.5 0 -34.5` +
    ` C 0.8 -35.5 1.8 -40 4.4 -42 C 7.6 -39.5 11 -31 11 -16 Z`;

  // Left & right cupped side petals with distinct pointed tulip crown peaks
  const sideLeftD =
    `M -0.5 -2.5` +
    ` C -15.2 -3.8 -22.2 -16.5 -20.0 -33.2` +
    ` C -18.8 -40.8 -16.0 -44.8 -13.6 -46.2` +
    ` C -8.6 -42.4 -4.4 -34.8 -2.2 -23.0` +
    ` C -0.8 -15.0 -0.5 -8.2 -0.5 -2.5 Z`;

  const sideRightD =
    `M 0.5 -2.5` +
    ` C 15.2 -3.8 22.2 -16.5 20.0 -33.2` +
    ` C 18.8 -40.8 16.0 -44.8 13.6 -46.2` +
    ` C 8.6 -42.4 4.4 -34.8 2.2 -23.0` +
    ` C 0.8 -15.0 0.5 -8.2 0.5 -2.5 Z`;

  // Plump front center cupped petal sitting squarely in front with crisp pointed peak
  const frontD =
    `M 0 -2` +
    ` C -11.6 -3.2 -14.8 -16.5 -11.8 -32.4` +
    ` C -9.6 -40.5 -4.0 -45.6 0 -48.0` +
    ` C 4.0 -45.6 9.6 -40.5 11.8 -32.4` +
    ` C 14.8 -16.5 11.6 -3.2 0 -2 Z`;

  const sideRibsD =
    `M -12.8 -11 C -17.0 -20.5 -17.0 -32 -13.6 -42.2` +
    ` M -8.2 -9.5 C -11.0 -19.5 -11.2 -30.5 -10.2 -39.5` +
    ` M 12.8 -11 C 17.0 -20.5 17.0 -32 13.6 -42.2` +
    ` M 8.2 -9.5 C 11.0 -19.5 11.2 -30.5 10.2 -39.5`;

  const frontGroovesD =
    `M 0 -5.5 L 0 -44.2` +
    ` M -4.8 -6.5 C -7.8 -17.5 -7.4 -30.5 -3.8 -41.8` +
    ` M 4.8 -6.5 C 7.8 -17.5 7.4 -30.5 3.8 -41.8`;

  const frontHighlightsD =
    `M -2.5 -7.5 C -4.6 -18.5 -4.4 -31 -1.8 -42.8` +
    ` M 2.5 -7.5 C 4.6 -18.5 4.4 -31 1.8 -42.8` +
    ` M -7.6 -10.5 C -10.4 -20.5 -9.8 -31.5 -6.2 -40.2`;

  let fuzzy = '';
  fuzzy += `<path d="${backCupD}" fill="${innerTone}" stroke="${rim}" stroke-width="1.35" stroke-linejoin="round"/>`;
  fuzzy += gradOverlay(backCupD, p, gradSide);
  fuzzy += `<ellipse cx="0" cy="-34" rx="8.2" ry="5.0" fill="${shadowCol}" fill-opacity="0.28"${shadowAttr(p)}/>`;

  fuzzy += `<path d="${sideLeftD}" fill="${leftTone}" stroke="${rim}" stroke-width="1.6" stroke-linejoin="round"/>`;
  fuzzy += gradOverlay(sideLeftD, p, gradSide);
  fuzzy += `<path d="${sideRightD}" fill="${rightTone}" stroke="${rim}" stroke-width="1.6" stroke-linejoin="round"/>`;
  fuzzy += gradOverlay(sideRightD, p, gradSide);
  fuzzy += `<path d="${sideRibsD}" fill="none" stroke="${rim}" stroke-width="1.1" stroke-linecap="round" stroke-opacity="0.32"/>`;

  // Soft contact shadow cast by front petal onto left and right cupped petals
  fuzzy += `<path d="${frontD}" fill="${shadowCol}" fill-opacity="0.32" transform="translate(0 1.4) scale(1.07 1)"${shadowAttr(p)}/>`;

  fuzzy += `<path d="${frontD}" fill="${frontTone}" stroke="${rim}" stroke-width="1.65" stroke-linejoin="round"/>`;
  fuzzy += gradOverlay(frontD, p, gradFront);
  fuzzy += `<path d="${frontGroovesD}" fill="none" stroke="${rim}" stroke-width="1.05" stroke-linecap="round" stroke-opacity="0.32"/>`;
  fuzzy += `<path d="${frontHighlightsD}" fill="none" stroke="${lightenHex(c.light, 0.35)}" stroke-width="1.3" stroke-linecap="round" stroke-opacity="0.65"/>`;

  // Petite snug green calyx cup matching ref-1 / ref-3 tulip base
  fuzzy += drawCalyx(p, 6.2, -3.2, false);

  return `<g transform="rotate(${lean} 0 0)"><g${fuzzAttr(p)}>${fuzzy}</g></g>`;
}

// 4. DAISY: many slender plush rounded petals in two dense overlapping rings + raised yellow dome center.
function drawDaisy(color, rng, opts = {}) {
  const c = normalizeColor(color);
  const r = safeRng(rng);
  const p = safePrefix(opts && opts.prefix);
  const cy = -24;
  const baseRot = jitter(r, 8);

  const rim = c.isLight ? mixHex(c.shade, '#B8A690', 0.1) : deepenHex(c.shade, 0.1);
  const shadowCol = c.isLight ? deepenHex(c.shade, 0.2) : deepenHex(c.shade, 0.28);
  const backFill = c.isLight ? mixHex(c.hex, '#FFFFFF', 0.35) : mixHex(c.hex, c.shade, 0.12);
  const frontFill = c.isLight ? '#FFFDF8' : mixHex(c.hex, c.light, 0.15);
  const gradId = c.isLight ? 'petal-light' : 'petal-up';

  // Lush slender rounded chenille petal (like gerbera in ref-2 row 3 col 5 and white daisy in ref-1)
  const makeDaisyPts = (len) => [
    [-1.7, -6.0],
    [-4.3, -11.5],
    [-4.1, -len + 3.0],
    [0, -len],
    [4.1, -len + 3.0],
    [4.3, -11.5],
    [1.7, -6.0]
  ];

  const makeDaisyPetal = (len) =>
    `M -1.7 -6.0` +
    ` C -4.3 -11.5 -4.1 ${n(-len + 3.0)} 0 ${n(-len)}` +
    ` C 4.1 ${n(-len + 3.0)} 4.3 -11.5 1.7 -6.0 Z`;

  const count = 10;
  const backSpecs = [];
  const frontSpecs = [];
  for (let i = 0; i < count; i++) {
    backSpecs.push({
      a: n(18 + i * (360 / count) + baseRot + jitter(r, 2.2)),
      L: n(22.4 + jitter(r, 0.8))
    });
    frontSpecs.push({
      a: n(i * (360 / count) + baseRot + jitter(r, 2.2)),
      L: n(23.0 + jitter(r, 0.8))
    });
  }

  let fuzzy = '';
  fuzzy += drawCalyx(p, 6.8, -3.4, false);

  for (let i = 0; i < count; i++) {
    const s = backSpecs[i];
    const d = makeDaisyPetal(s.L);
    const xf = ` transform="translate(0 ${cy}) rotate(${s.a})"`;
    fuzzy += `<path d="${d}" fill="${backFill}" stroke="${rim}" stroke-width="1.25" stroke-linejoin="round"${xf}/>`;
    fuzzy += gradOverlay(d, p, gradId, xf);
  }

  const shD = frontSpecs.map((s) => buildRotatedClosedLoop(makeDaisyPts(s.L), s.a, 0, cy + 1.0)).join(' ');
  fuzzy += `<path d="${shD}" fill="${shadowCol}" fill-opacity="${c.isLight ? '0.2' : '0.24'}"${shadowAttr(p)}/>`;

  const creaseParts = [];
  for (let i = 0; i < count; i++) {
    const s = frontSpecs[i];
    const d = makeDaisyPetal(s.L);
    const xf = ` transform="translate(0 ${cy}) rotate(${s.a})"`;
    fuzzy += `<path d="${d}" fill="${frontFill}" stroke="${rim}" stroke-width="1.2" stroke-linejoin="round"${xf}/>`;
    fuzzy += gradOverlay(d, p, gradId, xf);
    creaseParts.push(buildRotatedLine(0, -8.5, 0, -s.L + 3.8, s.a, 0, cy));
  }
  fuzzy += `<path d="${creaseParts.join(' ')}" fill="none" stroke="${rim}" stroke-width="0.85" stroke-linecap="round" stroke-opacity="0.32"/>`;

  // Raised plush sunny yellow pom-pom dome center
  fuzzy += `<circle cx="0" cy="${n(cy + 1.1)}" r="9.4" fill="${shadowCol}" fill-opacity="0.32"${shadowAttr(p)}/>`;
  fuzzy += `<circle cx="0" cy="${cy}" r="8.6" fill="${DAISY_CENTER.light}" stroke="${DAISY_CENTER.shade}" stroke-width="0.95"/>`;
  fuzzy += `<circle cx="0" cy="${cy}" r="7.4" fill="${DAISY_CENTER.hex}"/>`;
  if (p) {
    fuzzy += `<circle cx="0" cy="${cy}" r="8.4" fill="url(#${p}-dome)"/>`;
  }

  const darkDots = [];
  const lightDots = [];
  const goldenAngle = 2.3999632;
  for (let i = 0; i < 20; i++) {
    const rad = Math.sqrt((i + 0.5) / 20) * 6.8;
    const theta = i * goldenAngle;
    const dx = Math.cos(theta) * rad;
    const dy = Math.sin(theta) * rad;
    darkDots.push(`M ${n(dx + 0.3)} ${n(cy + dy + 0.35)} h 0.01`);
    lightDots.push(`M ${n(dx - 0.3)} ${n(cy + dy - 0.3)} h 0.01`);
  }
  fuzzy += `<path d="${darkDots.join(' ')}" fill="none" stroke="${DAISY_CENTER.shade}" stroke-width="1.5" stroke-linecap="round" stroke-opacity="0.62"/>`;
  fuzzy += `<path d="${lightDots.join(' ')}" fill="none" stroke="${DAISY_CENTER.light}" stroke-width="1.25" stroke-linecap="round" stroke-opacity="0.9"/>`;

  return `<g><g${fuzzAttr(p)}>${fuzzy}</g></g>`;
}

// 5. SUNFLOWER: two dense rings of plump pointed golden petal loops + dark brown textured dome with tiny dots.
function drawSunflower(color, rng, opts = {}) {
  const c = normalizeColor(color, { hex: '#F2B93B', shade: '#D19318', light: '#FCE08E' });
  const r = safeRng(rng);
  const p = safePrefix(opts && opts.prefix);
  const cy = -28;
  const baseRot = jitter(r, 6);

  const rim = deepenHex(c.shade, 0.12);
  const shadowCol = deepenHex(c.shade, 0.32);
  const backTone = mixHex(c.hex, c.shade, 0.22);
  const frontTone = mixHex(c.hex, c.light, 0.12);

  // Plump pointed golden chenille loop petal pointing up (-y)
  const makeSunPts = (len) => [
    [-2.4, -9.8],
    [-6.8, -15.5],
    [-6.2, -len + 5.2],
    [0, -len],
    [6.2, -len + 5.2],
    [6.8, -15.5],
    [2.4, -9.8]
  ];

  const makeSunPetal = (len) =>
    `M -2.4 -9.8` +
    ` C -6.8 -15.5 -6.2 ${n(-len + 5.2)} 0 ${n(-len)}` +
    ` C 6.2 ${n(-len + 5.2)} 6.8 -15.5 2.4 -9.8 Z`;

  const count = 10;
  const backSpecs = [];
  const frontSpecs = [];
  for (let i = 0; i < count; i++) {
    backSpecs.push({
      a: n(18 + i * (360 / count) + baseRot + jitter(r, 2.0)),
      L: n(27.8 + jitter(r, 0.8))
    });
    frontSpecs.push({
      a: n(i * (360 / count) + baseRot + jitter(r, 2.0)),
      L: n(28.8 + jitter(r, 0.8))
    });
  }

  let fuzzy = '';
  fuzzy += drawCalyx(p, 8.8, -4.2, false);

  for (let i = 0; i < count; i++) {
    const s = backSpecs[i];
    const d = makeSunPetal(s.L);
    const xf = ` transform="translate(0 ${cy}) rotate(${s.a})"`;
    fuzzy += `<path d="${d}" fill="${backTone}" stroke="${rim}" stroke-width="1.4" stroke-linejoin="round"${xf}/>`;
    fuzzy += gradOverlay(d, p, 'petal-up', xf);
  }

  const shD = frontSpecs.map((s) => buildRotatedClosedLoop(makeSunPts(s.L), s.a, 0, cy + 1.1)).join(' ');
  fuzzy += `<path d="${shD}" fill="${shadowCol}" fill-opacity="0.26"${shadowAttr(p)}/>`;

  const creaseParts = [];
  const hiParts = [];
  for (let i = 0; i < count; i++) {
    const s = frontSpecs[i];
    const d = makeSunPetal(s.L);
    const xf = ` transform="translate(0 ${cy}) rotate(${s.a})"`;
    fuzzy += `<path d="${d}" fill="${frontTone}" stroke="${rim}" stroke-width="1.45" stroke-linejoin="round"${xf}/>`;
    fuzzy += gradOverlay(d, p, 'petal-up', xf);
    creaseParts.push(buildRotatedLine(0, -11.5, 0, -s.L + 4.4, s.a, 0, cy));
    hiParts.push(buildRotatedLine(-2.0, -13.0, -1.2, -s.L + 6.5, s.a, 0, cy));
  }
  fuzzy += `<path d="${creaseParts.join(' ')}" fill="none" stroke="${rim}" stroke-width="1.05" stroke-linecap="round" stroke-opacity="0.44"/>`;
  fuzzy += `<path d="${hiParts.join(' ')}" fill="none" stroke="${lightenHex(c.light, 0.25)}" stroke-width="1.15" stroke-linecap="round" stroke-opacity="0.52"/>`;

  // Raised dark cocoa-brown textured dome center with soft transition rim + phyllotaxis seed tufts
  fuzzy += `<circle cx="0" cy="${n(cy + 1.3)}" r="13.5" fill="${SUNFLOWER_CENTER.shade}" fill-opacity="0.44"${shadowAttr(p)}/>`;
  fuzzy += `<circle cx="0" cy="${cy}" r="12.6" fill="${SUNFLOWER_CENTER.shade}" stroke="#241007" stroke-width="1.5"/>`;
  fuzzy += `<circle cx="0" cy="${cy}" r="10.4" fill="${SUNFLOWER_CENTER.hex}"/>`;
  if (p) {
    fuzzy += `<circle cx="0" cy="${cy}" r="12.4" fill="url(#${p}-dome)"/>`;
  }

  const pitDots = [];
  const nubDots = [];
  const goldenAngle = 2.3999632;
  for (let i = 0; i < 38; i++) {
    const rad = Math.sqrt((i + 0.5) / 38) * 10.9;
    const theta = i * goldenAngle;
    const dx = Math.cos(theta) * rad;
    const dy = Math.sin(theta) * rad;
    pitDots.push(`M ${n(dx + 0.35)} ${n(cy + dy + 0.4)} h 0.01`);
    nubDots.push(`M ${n(dx - 0.3)} ${n(cy + dy - 0.3)} h 0.01`);
  }
  fuzzy += `<path d="${pitDots.join(' ')}" fill="none" stroke="#220E06" stroke-width="1.95" stroke-linecap="round" stroke-opacity="0.82"/>`;
  fuzzy += `<path d="${nubDots.join(' ')}" fill="none" stroke="${SUNFLOWER_CENTER.light}" stroke-width="1.2" stroke-linecap="round" stroke-opacity="0.72"/>`;

  return `<g><g${fuzzAttr(p)}>${fuzzy}</g></g>`;
}

// 6. LAVENDER: dense bouncy spike of small plush fuzzy bud loops, darker at the base of each bud.
function drawLavender(color, rng, opts = {}) {
  const c = normalizeColor(color, { hex: '#C4B0E3', shade: '#9F86C7', light: '#E3D8F5' });
  const r = safeRng(rng);
  const p = safePrefix(opts && opts.prefix);
  const sway = n(jitter(r, 2.0));
  const tipX = n(sway * 0.65);

  const rim = deepenHex(c.shade, 0.2);
  const shadowCol = deepenHex(c.shade, 0.36);
  const stemRim = deepenHex(SAGE_CALYX.shade, 0.14);
  const backBudCol = mixHex(c.hex, c.shade, 0.18);
  const frontBudCol = mixHex(c.hex, c.light, 0.18);

  const spineD = `M 0 0 Q ${sway} -40 ${tipX} -80`;
  const stemAt = (y) => {
    const t = Math.max(0, Math.min(1, -y / 80));
    return n(2 * (1 - t) * t * sway + t * t * tipX);
  };

  // Graceful slender green blade shoots flanking the lower spike (like ref-1 row 2 col 2)
  const baseLeavesD =
    `M -0.8 -3 C -6.5 -9 -11.5 -16.5 -14.2 -26.5 C -9.5 -20 -4.8 -13.5 -0.6 -7.2 Z` +
    ` M 0.8 -4 C 6.5 -10 11.5 -17.5 14.2 -27.5 C 9.5 -21 4.8 -14.5 0.6 -8.2 Z`;

  const budPts = (rx, h) => [
    [-rx * 0.42, 0.6],
    [-rx * 1.18, -h * 0.32],
    [-rx * 1.02, -h * 0.94],
    [0, -h],
    [rx * 1.02, -h * 0.94],
    [rx * 1.18, -h * 0.32],
    [rx * 0.42, 0.6]
  ];

  const budShape = (rx, h) =>
    `M ${n(-rx * 0.42)} 0.6` +
    ` C ${n(-rx * 1.18)} ${n(-h * 0.32)} ${n(-rx * 1.02)} ${n(-h * 0.94)} 0 ${n(-h)}` +
    ` C ${n(rx * 1.02)} ${n(-h * 0.94)} ${n(rx * 1.18)} ${n(-h * 0.32)} ${n(rx * 0.42)} 0.6 Z`;

  // 8 lush flaring whorls giving distinct bouncy fuzzy bud silhouette (like ref-1 row 2 col 2)
  const tiers = [
    { y: -18, dx: 2.5, rx: 3.9, h: 10.2, ang: 54 },
    { y: -27, dx: 2.8, rx: 4.2, h: 11.2, ang: 52 },
    { y: -36, dx: 2.8, rx: 4.2, h: 11.2, ang: 48 },
    { y: -45, dx: 2.5, rx: 4.0, h: 10.6, ang: 44 },
    { y: -54, dx: 2.2, rx: 3.7, h: 9.8, ang: 40 },
    { y: -62.5, dx: 1.9, rx: 3.4, h: 8.8, ang: 35 },
    { y: -70.5, dx: 1.5, rx: 3.0, h: 7.8, ang: 29 },
    { y: -77.5, dx: 1.1, rx: 2.6, h: 6.8, ang: 22 }
  ];

  const frontTiers = [
    { y: -19, rx: 3.7, h: 9.4, ang: -10 },
    { y: -28.5, rx: 4.1, h: 10.4, ang: 11 },
    { y: -38, rx: 4.2, h: 10.6, ang: -9 },
    { y: -47.5, rx: 4.0, h: 10.0, ang: 10 },
    { y: -56.5, rx: 3.7, h: 9.2, ang: -8 },
    { y: -65, rx: 3.3, h: 8.4, ang: 7 },
    { y: -73, rx: 2.9, h: 7.5, ang: -5 },
    { y: -80, rx: 2.6, h: 7.4, ang: 2 }
  ];

  let fuzzy = '';
  fuzzy += `<path d="${spineD}" fill="none" stroke="${stemRim}" stroke-width="3.4" stroke-linecap="round"/>`;
  fuzzy += `<path d="${spineD}" fill="none" stroke="${SAGE_CALYX.hex}" stroke-width="2.1" stroke-linecap="round"/>`;
  fuzzy += `<path d="${baseLeavesD}" fill="${SAGE_CALYX.hex}" stroke="${stemRim}" stroke-width="1.25" stroke-linejoin="round"/>`;

  const bractParts = [];
  for (let i = 0; i < tiers.length; i++) {
    const tr = tiers[i];
    const sx = stemAt(tr.y);
    const d = budShape(tr.rx, tr.h);
    const aL = n(-tr.ang + jitter(r, 4));
    const aR = n(tr.ang + jitter(r, 4));
    const xfL = ` transform="translate(${n(sx - tr.dx)} ${n(tr.y)}) rotate(${aL})"`;
    const xfR = ` transform="translate(${n(sx + tr.dx)} ${n(tr.y + 1.2)}) rotate(${aR})"`;
    fuzzy += `<path d="${d}" fill="${backBudCol}" stroke="${rim}" stroke-width="1.25" stroke-linejoin="round"${xfL}/>`;
    fuzzy += gradOverlay(d, p, 'cup-deep', xfL);
    fuzzy += `<path d="${d}" fill="${backBudCol}" stroke="${rim}" stroke-width="1.25" stroke-linejoin="round"${xfR}/>`;
    fuzzy += gradOverlay(d, p, 'cup-deep', xfR);
    bractParts.push(`M ${n(sx - 3.2)} ${n(tr.y + 1.4)} Q ${sx} ${n(tr.y - 0.8)} ${n(sx + 3.2)} ${n(tr.y + 1.6)}`);
  }

  fuzzy += `<path d="${bractParts.join(' ')}" fill="none" stroke="${stemRim}" stroke-width="1.65" stroke-linecap="round"/>`;

  const frontComputed = frontTiers.map((ft) => ({
    sx: stemAt(ft.y),
    y: ft.y,
    rx: ft.rx,
    h: ft.h,
    ang: n(ft.ang + jitter(r, 3.5))
  }));

  const shFront = frontComputed
    .map((ft) => buildRotatedClosedLoop(budPts(ft.rx, ft.h), ft.ang, ft.sx, ft.y + 1.5))
    .join(' ');
  fuzzy += `<path d="${shFront}" fill="${shadowCol}" fill-opacity="0.34"${shadowAttr(p)}/>`;

  const tipDots = [];
  for (let i = 0; i < frontComputed.length; i++) {
    const ft = frontComputed[i];
    const d = budShape(ft.rx, ft.h);
    const xf = ` transform="translate(${ft.sx} ${n(ft.y)}) rotate(${ft.ang})"`;
    fuzzy += `<path d="${d}" fill="${frontBudCol}" stroke="${rim}" stroke-width="1.25" stroke-linejoin="round"${xf}/>`;
    fuzzy += gradOverlay(d, p, 'cup-deep', xf);
    const tipPt = rotPt(0, -ft.h * 0.72, ft.ang, ft.sx, ft.y);
    tipDots.push(`M ${tipPt[0]} ${tipPt[1]} h 0.01`);
  }
  fuzzy += `<path d="${tipDots.join(' ')}" fill="none" stroke="${lightenHex(c.light, 0.35)}" stroke-width="2.1" stroke-linecap="round" stroke-opacity="0.62"/>`;

  return `<g><g${fuzzAttr(p)}>${fuzzy}</g></g>`;
}

// 7. BABY'S BREATH: fine airy branching green stems with clusters of tiny fuzzy white/pastel puffs.
function drawBabysBreath(color, rng, opts = {}) {
  const c = normalizeColor(color, { hex: '#FFFDF8', shade: '#D7CCBB', light: '#FFFFFF' });
  const r = safeRng(rng);
  const p = safePrefix(opts && opts.prefix);
  const j = (amt) => jitter(r, amt);
  const stemRim = deepenHex(SAGE_CALYX.shade, 0.12);

  // Delicate wide spray of 18 dainty bud clusters (like ref-1 row 3 col 1)
  const nodes = [
    { x: n(-12 + j(1.6)), y: n(-80 + j(1.6)), rad: 3.4, count: 3 },
    { x: n(3 + j(1.6)), y: n(-84 + j(1.4)), rad: 3.5, count: 3 },
    { x: n(16 + j(1.6)), y: n(-73 + j(1.6)), rad: 3.3, count: 3 },
    { x: n(-22 + j(1.6)), y: n(-64 + j(1.6)), rad: 3.4, count: 3 },
    { x: n(-10 + j(1.4)), y: n(-66 + j(1.5)), rad: 3.0, count: 2 },
    { x: n(2 + j(1.4)), y: n(-67 + j(1.5)), rad: 3.1, count: 2 },
    { x: n(24 + j(1.6)), y: n(-55 + j(1.6)), rad: 3.3, count: 3 },
    { x: n(-25 + j(1.6)), y: n(-47 + j(1.6)), rad: 3.2, count: 2 },
    { x: n(-12 + j(1.4)), y: n(-49 + j(1.4)), rad: 3.2, count: 2 },
    { x: n(12 + j(1.4)), y: n(-50 + j(1.4)), rad: 3.3, count: 3 },
    { x: n(1 + j(1.3)), y: n(-41 + j(1.4)), rad: 3.0, count: 2 },
    { x: n(-16 + j(1.4)), y: n(-33 + j(1.4)), rad: 3.0, count: 2 },
    { x: n(16 + j(1.4)), y: n(-34 + j(1.4)), rad: 3.0, count: 2 },
    { x: n(-2 + j(1.2)), y: n(-55 + j(1.4)), rad: 2.8, count: 2 },
    { x: n(19 + j(1.4)), y: n(-63 + j(1.5)), rad: 2.9, count: 2 },
    { x: n(-19 + j(1.3)), y: n(-74 + j(1.4)), rad: 2.6, count: 1 },
    { x: n(11 + j(1.3)), y: n(-80 + j(1.4)), rad: 2.6, count: 1 },
    { x: n(25 + j(1.3)), y: n(-42 + j(1.4)), rad: 2.6, count: 1 }
  ];

  const twigs = [
    `M 0 0 Q -1 -20 0 -44 Q -4 -63 ${nodes[0].x} ${nodes[0].y}`,
    `M 0 -44 Q 2 -64 ${nodes[1].x} ${nodes[1].y}`,
    `M 0 -36 Q 9 -53 ${nodes[2].x} ${nodes[2].y}`,
    `M 0 -30 Q -11 -46 ${nodes[3].x} ${nodes[3].y}`,
    `M -6 -47 Q -8 -56 ${nodes[4].x} ${nodes[4].y}`,
    `M 1 -51 Q 2 -59 ${nodes[5].x} ${nodes[5].y}`,
    `M 0 -27 Q 14 -38 ${nodes[6].x} ${nodes[6].y}`,
    `M 0 -19 Q -13 -30 ${nodes[7].x} ${nodes[7].y}`,
    `M -5 -33 Q -9 -41 ${nodes[8].x} ${nodes[8].y}`,
    `M 5 -33 Q 9 -41 ${nodes[9].x} ${nodes[9].y}`,
    `M 0 -26 Q 0.5 -33 ${nodes[10].x} ${nodes[10].y}`,
    `M 0 -14 Q -8 -22 ${nodes[11].x} ${nodes[11].y}`,
    `M 0 -16 Q 8 -24 ${nodes[12].x} ${nodes[12].y}`,
    `M -1 -42 L ${nodes[13].x} ${nodes[13].y}`,
    `M 10 -47 Q 15 -55 ${nodes[14].x} ${nodes[14].y}`,
    `M -12 -56 Q -16 -65 ${nodes[15].x} ${nodes[15].y}`,
    `M 6 -63 Q 9 -72 ${nodes[16].x} ${nodes[16].y}`,
    `M 14 -34 Q 20 -38 ${nodes[17].x} ${nodes[17].y}`
  ].join(' ');

  const calyxParts = [];
  const shadowParts = [];
  const rimParts = [];
  const mainParts = [];
  const hiParts = [];
  const centerDots = [];

  const puffShadow = c.isLight ? deepenHex(c.shade, 0.16) : deepenHex(c.shade, 0.24);
  const softRim = c.isLight ? mixHex(c.hex, c.shade, 0.52) : mixHex(c.hex, c.shade, 0.56);
  const puffMain = c.isLight ? '#FFFDF9' : c.hex;
  const brightTop = lightenHex(c.light, 0.55);

  const offsets3 = [
    [0, -0.52, 0.72],
    [-0.66, 0.34, 0.62],
    [0.66, 0.3, 0.6]
  ];
  const offsets2 = [
    [-0.42, -0.24, 0.68],
    [0.44, 0.24, 0.62]
  ];
  const offsets1 = [[0, 0, 0.85]];

  for (let i = 0; i < nodes.length; i++) {
    const nd = nodes[i];
    const rad = nd.rad;
    calyxParts.push(
      `M ${n(nd.x - 1.2)} ${n(nd.y + rad * 0.72)} Q ${nd.x} ${n(nd.y + rad * 1.15)} ${n(nd.x + 1.2)} ${n(nd.y + rad * 0.72)}`
    );
    const offs = nd.count === 3 ? offsets3 : nd.count === 2 ? offsets2 : offsets1;
    for (let k = 0; k < offs.length; k++) {
      const ox = n(nd.x + offs[k][0] * rad);
      const oy = n(nd.y + offs[k][1] * rad);
      const sr = rad * offs[k][2];
      shadowParts.push(puffPath(ox + 0.25, oy + 0.85, sr + 0.75));
      rimParts.push(puffPath(ox, oy + 0.1, sr + 0.65));
      mainParts.push(puffPath(ox, oy - 0.15, sr * 0.92));
      hiParts.push(puffPath(ox - sr * 0.2, oy - sr * 0.24, sr * 0.54));
      centerDots.push(`M ${n(ox)} ${n(oy)} h 0.01`);
    }
  }

  let crispStems = '';
  crispStems += `<path d="${twigs}" fill="none" stroke="${stemRim}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  crispStems += `<path d="${twigs}" fill="none" stroke="${SAGE_CALYX.hex}" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/>`;
  crispStems += `<path d="${calyxParts.join(' ')}" fill="none" stroke="${stemRim}" stroke-width="1.45" stroke-linecap="round"/>`;

  let fuzzyPuffs = '';
  fuzzyPuffs += `<path d="${shadowParts.join(' ')}" fill="${puffShadow}" fill-opacity="0.28"${shadowAttr(p)}/>`;
  fuzzyPuffs += `<path d="${rimParts.join(' ')}" fill="${softRim}" stroke="${c.shade}" stroke-width="0.75"/>`;
  fuzzyPuffs += `<path d="${mainParts.join(' ')}" fill="${puffMain}"/>`;
  fuzzyPuffs += `<path d="${hiParts.join(' ')}" fill="${brightTop}" fill-opacity="0.98"/>`;
  fuzzyPuffs += `<path d="${centerDots.join(' ')}" fill="none" stroke="#EED99C" stroke-width="0.85" stroke-linecap="round" stroke-opacity="0.58"/>`;

  return `<g><g>${crispStems}</g><g${fuzzAttr(p)}>${fuzzyPuffs}</g></g>`;
}

// 8. EUCALYPTUS: natural staggered round silver-dollar coin leaves nestled close to a soft S-curved stem.
function drawEucalyptus(color, rng, opts = {}) {
  const c = normalizeColor(color, { hex: '#88AA8E', shade: '#5A7D62', light: '#C2DBC5' });
  const r = safeRng(rng);
  const p = safePrefix(opts && opts.prefix);
  const sway = n(jitter(r, 2.2));
  const rim = deepenHex(c.shade, 0.15);
  const shadowCol = deepenHex(c.shade, 0.3);
  const coinBase = mixHex(c.hex, c.light, 0.12);

  const stemD = `M 0 0 C ${n(-2.8 + sway)} -28 ${n(2.8 - sway * 0.6)} -56 ${n(sway * 0.5)} -83`;
  const stemX = (y) => {
    const t = Math.max(0, Math.min(1, -y / 83));
    const u = 1 - t;
    return n(3 * u * u * t * (-2.8 + sway) + 3 * u * t * t * (2.8 - sway * 0.6) + t * t * t * (sway * 0.5));
  };

  // Softly cupped round coin leaf centered at (0, 0)
  const coinD = (rx, ry) => {
    const k = 0.57;
    return (
      `M 0 ${n(-ry)}` +
      ` C ${n(rx * k)} ${n(-ry)} ${n(rx)} ${n(-ry * k)} ${n(rx)} 0` +
      ` C ${n(rx)} ${n(ry * k)} ${n(rx * k)} ${n(ry)} 0 ${n(ry)}` +
      ` C ${n(-rx * k)} ${n(ry)} ${n(-rx)} ${n(ry * k)} ${n(-rx)} 0` +
      ` C ${n(-rx)} ${n(-ry * k)} ${n(-rx * k)} ${n(-ry)} 0 ${n(-ry)} Z`
    );
  };

  const coinWorld = (cx, cy, rx, ry, deg) => {
    const k = 0.57;
    const pt = (x, y) => rotPt(x, y, deg, cx, cy);
    const t = pt(0, -ry), ri = pt(rx, 0), b = pt(0, ry), l = pt(-rx, 0);
    const c1 = pt(rx * k, -ry), c2 = pt(rx, -ry * k);
    const c3 = pt(rx, ry * k), c4 = pt(rx * k, ry);
    const c5 = pt(-rx * k, ry), c6 = pt(-rx, ry * k);
    const c7 = pt(-rx, -ry * k), c8 = pt(-rx * k, -ry);
    return (
      `M ${t[0]} ${t[1]}` +
      ` C ${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${ri[0]} ${ri[1]}` +
      ` C ${c3[0]} ${c3[1]} ${c4[0]} ${c4[1]} ${b[0]} ${b[1]}` +
      ` C ${c5[0]} ${c5[1]} ${c6[0]} ${c6[1]} ${l[0]} ${l[1]}` +
      ` C ${c7[0]} ${c7[1]} ${c8[0]} ${c8[1]} ${t[0]} ${t[1]} Z`
    );
  };

  // Naturally staggered silver-dollar coin pairs nestled close to the curving stem (like ref-1 row 3 col 2)
  const pairs = [
    { yL: -13, yR: -18, dx: 11.2, rx: 8.4, ry: 7.7, tilt: 22 },
    { yL: -28.5, yR: -34, dx: 10.4, rx: 7.6, ry: 7.0, tilt: 24 },
    { yL: -44, yR: -49.5, dx: 9.4, rx: 6.7, ry: 6.2, tilt: 25 },
    { yL: -59, yR: -64, dx: 8.1, rx: 5.7, ry: 5.3, tilt: 26 },
    { yL: -72, yR: -76.5, dx: 6.4, rx: 4.7, ry: 4.4, tilt: 28 }
  ];

  const leaves = [];
  const petioles = [];

  for (let i = 0; i < pairs.length; i++) {
    const pr = pairs[i];
    const sxL = stemX(pr.yL);
    const sxR = stemX(pr.yR);
    const lX = n(sxL - pr.dx + jitter(r, 0.7));
    const lY = n(pr.yL - 2.0 + jitter(r, 0.7));
    const rX = n(sxR + pr.dx + jitter(r, 0.7));
    const rY = n(pr.yR - 2.0 + jitter(r, 0.7));

    petioles.push(
      `M ${sxL} ${n(pr.yL + 1.4)} Q ${n((sxL + lX) * 0.5)} ${n(pr.yL + 0.2)} ${lX} ${lY}`,
      `M ${sxR} ${n(pr.yR + 1.4)} Q ${n((sxR + rX) * 0.5)} ${n(pr.yR + 0.2)} ${rX} ${rY}`
    );

    leaves.push({ x: lX, y: lY, rx: pr.rx, ry: pr.ry, a: n(-pr.tilt + jitter(r, 4)) });
    leaves.push({ x: rX, y: rY, rx: pr.rx, ry: pr.ry, a: n(pr.tilt + jitter(r, 4)) });
  }

  const topX = stemX(-83);
  leaves.push({ x: topX, y: -85.5, rx: 4.0, ry: 4.1, a: n(jitter(r, 5)) });

  let fuzzy = '';
  fuzzy += `<path d="${stemD}" fill="none" stroke="${rim}" stroke-width="2.7" stroke-linecap="round"/>`;
  fuzzy += `<path d="${stemD}" fill="none" stroke="${c.hex}" stroke-width="1.5" stroke-linecap="round"/>`;
  fuzzy += `<path d="${petioles.join(' ')}" fill="none" stroke="${rim}" stroke-width="1.55" stroke-linecap="round"/>`;

  const shLeaves = leaves.map((lf) => coinWorld(lf.x, lf.y + 1.1, lf.rx, lf.ry, lf.a)).join(' ');
  fuzzy += `<path d="${shLeaves}" fill="${shadowCol}" fill-opacity="0.22"${shadowAttr(p)}/>`;

  const veinParts = [];
  for (let i = 0; i < leaves.length; i++) {
    const lf = leaves[i];
    const d = coinD(lf.rx, lf.ry);
    const xf = ` transform="translate(${lf.x} ${lf.y}) rotate(${lf.a})"`;
    fuzzy += `<path d="${d}" fill="${coinBase}" stroke="${rim}" stroke-width="1.45" stroke-linejoin="round"${xf}/>`;
    fuzzy += gradOverlay(d, p, 'leaf-grad', xf);
    veinParts.push(buildRotatedLine(0, lf.ry * 0.68, 0, -lf.ry * 0.42, lf.a, lf.x, lf.y));
  }
  fuzzy += `<path d="${veinParts.join(' ')}" fill="none" stroke="${lightenHex(c.light, 0.2)}" stroke-width="1.0" stroke-linecap="round" stroke-opacity="0.54"/>`;

  return `<g><g${fuzzAttr(p)}>${fuzzy}</g></g>`;
}

/* =========================================================================
 * EXPORTED ART MAP
 * ========================================================================= */

export const ART = {
  rose: { headSize: 46, stemLength: 210, draw: drawRose },
  lily: { headSize: 52, stemLength: 215, draw: drawLily },
  tulip: { headSize: 44, stemLength: 205, draw: drawTulip },
  daisy: { headSize: 44, stemLength: 200, draw: drawDaisy },
  sunflower: { headSize: 54, stemLength: 220, draw: drawSunflower },
  lavender: { headSize: 42, stemLength: 230, draw: drawLavender },
  'babys-breath': { headSize: 42, stemLength: 225, draw: drawBabysBreath },
  eucalyptus: { headSize: 44, stemLength: 235, draw: drawEucalyptus }
};
