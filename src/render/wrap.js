import photos from '../../assets/wraps/manifest.js';
import bows from '../../assets/ribbons/manifest.js';

const ROOT = new URL('../../', import.meta.url);
const papers = new Set(photos.papers);

/** Absolute URL of a paper's folded-wrap picture, or '' when it has none and is drawn instead. */
export function wrapUrl(id, thumb = false) {
  return papers.has(id) ? new URL(`assets/wraps/${thumb ? 'thumb/' : ''}${id}.webp`, ROOT).href : '';
}

/** Absolute URL of a tied bow's picture, or '' when that colour has none and is drawn instead. */
export function ribbonUrl(id, thumb = false) {
  return bows.colours.includes(id) ? new URL(`assets/ribbons/${thumb ? 'thumb/' : ''}${id}.webp`, ROOT).href : '';
}

// Photo wraps keep their proportions, so they vary less in size than drawn ones: enough paper
// around a single stem (0.75), and a skirt that still fits the frame at 25 stems (1.03).
const photoScale = scale => 0.75 + 0.475 * Math.max(0, scale - 0.51);

/** One empty wrap picture holds any flowers: whole behind them, then its front folds again on top. */
function photoPaper(wrap, scale) {
  const { x, y, width, height } = photos.box;
  return `<image href="${wrapUrl(wrap.id)}" transform="translate(260 450) scale(${photoScale(scale)})" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="none"/>`;
}

/** Paper coordinates are relative to the tie. Scale the upper cone with
 * the spread, keeping the knot, handle and cut ends at the same height. */
export function paperScale(placements, art) {
  if (art?.ART[placements[0]?.flower]?.fullStem) {
    return Math.min(1.1, .51 + .105 * Math.sqrt(placements.length - 1) + (placements.length > 1 ? .23 : 0));
  }
  let half = 106;
  for (const p of placements) half = Math.max(half, Math.abs(p.x - 260) + 44 * p.scale);
  return Math.min(1.1, half / 209 + 0.08);
}

export function safeHex(value, fallback = '#fff8ec') {
  if (typeof value !== 'string') return fallback;
  if (/^#[0-9a-f]{6}$/i.test(value)) return value;
  if (/^#[0-9a-f]{3}$/i.test(value)) return '#' + value.slice(1).replace(/./g, '$&$&');
  return fallback;
}

function tint(hex, target, amount) {
  return '#' + safeHex(hex).slice(1).match(/../g).map((s, i) =>
    Math.round(parseInt(s, 16) * (1 - amount) + target[i] * amount).toString(16).padStart(2, '0')
  ).join('');
}
const shade = (h, amount) => tint(h, [82, 51, 47], amount);
const light = (h, amount) => tint(h, [255, 255, 255], amount);

function gradient(id, stops, vertical = false) {
  return `<linearGradient id="${id}" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">${stops.map(
    ([offset, color]) => `<stop offset="${offset}" stop-color="${color}"/>`).join('')}</linearGradient>`;
}

const paperHeight = scale => .70 + .27 * scale;

// Clip excess leaves where they disappear between the two front sheets.
// Coordinates are local to the tie, just inside the paper's outside edge.
export function pocket(scale, wrap) {
  if (wrapUrl(wrap?.id)) return `<path transform="scale(${photoScale(scale)})" d="M-520 -630H520V-48H152L40 0H-40L-160 -48H-520Z"/>`;
  return `<path transform="scale(${scale} ${paperHeight(scale)})" d="M-520 -630H520V-177H208L34 0H-34L-206 -177H-520Z"/>`;
}

/** @param {{id:string, hex:string, tissue:string, edge?:string}} wrap */
function paper(wrap, scale, id, content) {
  const frost = wrap.id === 'frosted';
  const base = wrap.id === 'gold-edge' ? '#fffefb' : safeHex(wrap.hex, '#f4cfd6');
  const edge = frost ? '#fff' : safeHex(wrap.edge, shade(base, 0.24));
  const height = paperHeight(scale);
  return `<g transform="translate(260 450) scale(${scale} ${height})" stroke-linejoin="round"
    fill="url(#${id})" stroke="${edge}" stroke-width="${wrap.edge || frost ? 2 : 1}" fill-opacity="${frost ? 0.56 : 1}">
    <defs>${gradient(id, [[0, light(base, 0.48)], [0.32, base], [0.62, shade(base, 0.13)], [1, light(base, 0.28)]])}</defs>
    ${content}
  </g>`;
}

export function backWrap(wrap, scale, prefix) {
  if (wrapUrl(wrap.id)) return photoPaper(wrap, scale);
  const t = safeHex(wrap.tissue, '#fff4f6');
  return paper(wrap, scale, prefix + '-paper', `
    <path d="M-36 0L-123 -310L-36 -383L94 -334L38 0Z"/>
    <path d="M-36 0L-210 -187L-177 -307L-92 -341L31 -19Z"/>
    <path d="M-30 -14L90 -346L193 -287L211 -173L36 0Z"/>
    <path d="M-177 -307L-111 -269L-92 -341Z M193 -287L104 -259L90 -346Z" stroke="none" fill="#fff" opacity=".46"/>
    <path d="M-177 -307L-21 -5M193 -287L15 -4M-36 -383L-4 -3" stroke="#fff" stroke-opacity=".56" fill="none"/>
    <g fill="${t}" stroke="${shade(t, 0.16)}">
      <path d="M-38 0L-195 -218L-134 -308L-62 -275L-7 -345L79 -309L118 -318L195 -208L33 0Z"/>
      <path d="M-18 -5L-183 -166L-171 -254L-97 -226L-82 -313L14 -256L101 -300L117 -233L180 -257L173 -166L24 -3Z"/>
    </g>
    <path d="M-171 -254L-21 -4L-97 -226ZM180 -257L16 -3L117 -233Z" fill="${shade(t, 0.16)}" stroke="none" opacity=".55"/>
  `);
}

export function frontWrap(wrap, scale, prefix) {
  if (wrapUrl(wrap.id)) {
    const { path, x, y, scale: unit } = photos.front;
    return `<clipPath id="${prefix}-front"><path transform="translate(260 450) scale(${photoScale(scale) * unit}) translate(${-x} ${-y})" d="${path}"/></clipPath>
      <g clip-path="url(#${prefix}-front)">${photoPaper(wrap, scale)}</g>`;
  }
  return paper(wrap, scale, prefix + '-fold', `
    <path d="M-38 -12L-61 132L-7 153L65 130L35 -12Z"/>
    <path d="M-12 0L-7 153L-29 109Z M20 -8L65 130L38 136Z" fill="#704433" opacity=".13" stroke="none"/>
    <path d="M-35 -10L-61 132L-16 119L3 -8Z" fill="#fff" opacity=".27" stroke="none"/>
    <path d="M-38 7L-208 -176Q-142 -165 -68 -128L52 -44L28 17Z"/>
    <path d="M-208 -176Q-120 -151 -68 -128L-12 -75Q-106 -106 -208 -176Z" fill="#fff" opacity=".37"/>
    <path d="M-42 -26Q9 -104 98 -128L210 -177L37 6L-26 22Z"/>
    <path d="M-42 -26Q-1 -112 98 -128L210 -177Q137 -121 85 -109Q12 -92 -42 -26Z" fill="#fff" opacity=".46"/>
    <path d="M-154 -133L-24 2M161 -132L31 3M-112 -96L-21 -14M99 -86L28 -7" stroke="#fff" opacity=".72" fill="none"/>
  `);
}

function pearl(x, y, r, id) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id}-pearl)" stroke="#b8926e" stroke-width=".65"/>`;
}

/** Shared paints for all the accessories. */
export function accessoryDefs(id) {
  return `<radialGradient id="${id}-pearl" cx=".34" cy=".24" r=".8">
    <stop stop-color="#fff"/><stop offset=".54" stop-color="#fff6e5"/><stop offset="1" stop-color="#c7a99a"/>
  </radialGradient><radialGradient id="${id}-glow">
    <stop stop-color="#fffef0"/><stop offset=".32" stop-color="#ffe487" stop-opacity=".83"/>
    <stop offset="1" stop-color="#ffbf52" stop-opacity="0"/>
  </radialGradient>`;
}

/** @param {string} style @param {{id:string, hex:string} | undefined} ribbon */
export function ribbonBow(style, ribbon, prefix, sharedId) {
  const pearls = style === 'pearl' ? Array.from({ length: 11 }, (_, i) => pearl((i - 5) * 7.5, 7 - (i - 5) ** 2 * 0.13, 3.75, sharedId)).join('') : '';
  const href = ribbonUrl(ribbon?.id);
  if (href) {
    const { x, y, width, height } = bows.box;
    return `<g transform="translate(260 450)"><image href="${href}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="none"/>${pearls}</g>`;
  }
  const color = safeHex(ribbon?.hex);
  const dark = shade(color, 0.32);
  const silk = prefix + '-silk';
  const loop = `<path d="M0 -3C18 -28 66 -55 75 -31C86 -1 74 19 54 18Q29 17 0 6Z"/>
    <path d="M7 2C34 -8 61 -20 69 -10C77 5 52 15 7 2Z" fill="${dark}" opacity=".66"/>
    <path d="M11 -6Q47 -35 67 -30" fill="none" stroke="#fff" opacity=".65" stroke-width="2"/>`;
  return `<g transform="translate(260 450)"
    stroke="${dark}" stroke-linejoin="round" fill="url(#${silk})">
    <defs>${gradient(silk, [[0, dark], [0.19, color], [0.39, light(color, 0.65)], [0.62, color], [1, dark]], true)}</defs>
    <path d="M-43 -13Q0 -7 43 -13L41 10Q0 16 -41 10Z"/>
    <path d="M-13 -1C-16 39 -68 52 -78 100L-55 86L-46 111C-34 60 4 53 8 3Z"/>
    <path d="M3 4C8 64 55 54 48 123L64 102L86 112C87 55 36 42 15 0Z"/>
    <path d="M-7 12Q-12 42 -51 70M15 18C31 55 69 64 65 90" fill="none" stroke="#fff" opacity=".58" stroke-width="3"/>
    <g transform="scale(-1 1) rotate(-6)">${loop}</g>${loop}
    <rect x="-15" y="-14" width="30" height="29" rx="10" transform="rotate(-9)"/>
    ${pearls}
  </g>`;
}

/** Sample the same quadratic curves used by the wire so every bulb sits on it. */
export function fairyLights(scale, id) {
  const curves = [[-143, 166, -40, 280, 156, 195], [156, 195, 218, 301, -139, 314],
    [-139, 314, -180, 394, 109, 344]];
  let bulbs = '';
  let i = 0;
  for (const [x, y, cx, cy, ex, ey] of curves) {
    for (let j = 0; j < 7; j++, i++) {
      const t = (j + 0.4) / 7;
      const at = (a, b, c) => (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t ** 2 * c;
      bulbs += `<g transform="translate(${at(x, cx, ex)} ${at(y, cy, ey)})">
        <circle class="ff-light" style="animation-delay:-${(i * 0.73).toFixed(2)}s" r="17" fill="url(#${id}-glow)"/>
        <circle r="3.4" fill="#fffde8" stroke="#ffd471"/></g>`;
    }
  }
  return `<g transform="translate(260 0) scale(${scale} 1)">
    <path d="M-143 166${curves.map(c => 'Q' + c.slice(2).join(' ')).join('')}" fill="none" stroke="#b27747" stroke-width="1.5" opacity=".73"/>
    ${bulbs}</g>`;
}

export function butterfly(x, y) {
  const wing = `<path d="M1 1C8 -29 37 -35 30 -13Q26 -2 13 1C35 1 19 30 6 15Z" fill="#ffb8b7"/>
    <path d="M4 -2Q14 -15 25 -19M5 2L16 11" fill="none"/>
    <circle cx="22" cy="-13" r="3.3" stroke="none" fill="#fff8dd"/>`;
  return `<g transform="translate(${x} ${y}) rotate(18)" stroke="#9f5349" stroke-width="1.4" stroke-linecap="round">
    ${wing}<g transform="scale(-1 1)">${wing}</g>
    <path d="M0 -5Q-3 -18 -10 -17M0 -5Q3 -18 10 -17" fill="none"/>
    <ellipse rx="2.4" ry="10" fill="#734638"/></g>`;
}

export function pearlPin(size, id) {
  return pearl(size * 0.17, -size * 0.56, 2.9, id);
}
