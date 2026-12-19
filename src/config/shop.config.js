/*
 * Petal & Twist - Shop Configuration (Owner-Editable File)
 * ========================================================
 * This is the only file you need to edit for day-to-day shop updates.
 *
 * Quick guide:
 * - Brand & contact: edit `brand` (name, instagramHandle without "@", pickupArea, email).
 * - Delivery & lead time: edit `ordering` (minLeadDays, maxStems, deliveryFee).
 * - Per-stem prices: edit `price` inside `flowers`.
 * - Out of stock: set `inStock: false` on any color in `colors` or paper in `wraps`.
 *   Customers will see it as sold out and cannot add it to a new bouquet.
 * - Add a signature bouquet: copy one object inside `signatures`, give it a unique `id`,
 *   update the name, vibe, prices, and recipe stems using flower and color ids from below.
 *
 * Rules to keep the site working:
 * - Keep every `id` lowercase with hyphens (no spaces).
 * - Every flower and color used inside `signatures` must exist in `flowers` and `colors`.
 * - Keep quotes and commas intact, and save the file before reloading the site.
 */

export default {
  // Store identity, pickup area, and currency formatting.
  brand: {
    name: 'foreverflowersOakville',
    tagline: 'Handmade fuzzy bouquets that stay bright all year.',
    instagramHandle: '', // Do not include @
    city: 'Oakville',
    pickupArea: 'Oakville',
    region: 'GTA',
    currency: 'CAD',
    locale: 'en-CA',
    email: 'hello@example.com',
    facebookUrl: '',
    kijijiUrl: ''
  },

  // Order channels shown at checkout so buyers can tell you where to reply.
  channels: [
    { id: 'instagram', label: 'Instagram DM', placeholder: '@yourhandle' },
    { id: 'facebook', label: 'Facebook Marketplace', placeholder: 'Your Facebook name' },
    { id: 'kijiji', label: 'Kijiji', placeholder: 'Your Kijiji name' },
    { id: 'sms', label: 'Text message', placeholder: '416 555 0123' },
    { id: 'email', label: 'Email', placeholder: 'you@email.com' }
  ],

  // Lead time, bouquet size cap, and local GTA pickup or drop-off notes.
  ordering: {
    minLeadDays: 3,
    maxStems: 25,
    deliveryFee: 10,
    deliveryNote: 'Local GTA drop-off is $10. Exact drop-off window is confirmed over DM.',
    pickupNote: 'Free pickup in Oakville. Exact spot is shared after confirmation.'
  },

  // Automatic custom-bouquet discounts. Applies to stem subtotal only; highest match wins.
  bundleDiscounts: [
    { minStems: 9, percentOff: 5 },
    { minStems: 15, percentOff: 10 }
  ],

  // Flower colors. Each one matches a real photo in assets/flowers/<flower>-<color>.webp.
  // `hex` is only used for small color dots; the site shows the real photo everywhere else.
  // Change `inStock: true` to `inStock: false` when you run low on a color.
  colors: [
    { id: 'red', name: 'Red', hex: '#B3141C', shade: '#6E0308', light: '#E0706A', inStock: true },
    { id: 'pink', name: 'Pink', hex: '#E07A8E', shade: '#A33A4C', light: '#F7C3C8', inStock: true },
    { id: 'white', name: 'White', hex: '#E6E3DD', shade: '#A89C8E', light: '#F8F6F2', inStock: true },
    { id: 'purple', name: 'Purple', hex: '#8A3D86', shade: '#3B0C34', light: '#D49ECD', inStock: true },
    { id: 'navy', name: 'Dark Blue', hex: '#35517E', shade: '#061129', light: '#92ABCE', inStock: true }
  ],

  // The flowers she makes. Each flower + color pair needs a photo in assets/flowers
  // (run `python tools/make_flower_assets.py` after adding a new photo to references/photos).
  // `customizable: true` shows the flower in the Build Your Own bar. For now only roses are.
  flowers: [
    { id: 'rose', name: 'Rose', plural: 'Roses', role: 'focal', price: 6, customizable: true,
      colors: ['red', 'pink', 'white', 'purple', 'navy'], defaultColor: 'red',
      blurb: 'Layered fuzzy petals rolled by hand.' },
    { id: 'tulip', name: 'Tulip', plural: 'Tulips', role: 'focal', price: 5,
      colors: ['red', 'pink'], defaultColor: 'pink',
      blurb: 'A soft closed cup with one long leaf.' },
    { id: 'lily', name: 'Lily', plural: 'Lilies', role: 'focal', price: 7,
      colors: ['white', 'pink', 'red', 'purple'], defaultColor: 'white',
      blurb: 'Six long petals and little stamens.' },
    { id: 'daisy', name: 'Daisy', plural: 'Daisies', role: 'focal', price: 4,
      colors: ['white'], defaultColor: 'white',
      blurb: 'Open loop petals around a sunny center.' },
    { id: 'blossom', name: 'Lace Blossom', plural: 'Lace Blossoms', role: 'focal', price: 5,
      colors: ['pink'], defaultColor: 'pink',
      blurb: 'Five pink petals trimmed in white.' }
  ],

  // Build Your Own bar settings. Customers pick roses one at a time, or pick up to
  // `mixMaxColors` colors and a size, and the bar mixes them evenly.
  bar: { flowers: ['rose'], mixMaxColors: 3 },

  // Korean-style matte waterproof wrapping sheets + matching inner tissue.
  // `edge` is only set for gold-border paper; set `inStock: false` if out of sheets.
  wraps: [
    { id: 'blush', name: 'Blush Pink', hex: '#F4CFD6', edge: null, tissue: '#FFF4F6', price: 0, inStock: true },
    { id: 'cream', name: 'Cream Ivory', hex: '#F6EFE2', edge: null, tissue: '#FFFDF9', price: 0, inStock: true },
    { id: 'frosted', name: 'Frosted Clear', hex: '#F7F5F2', edge: null, tissue: '#FFFFFF', price: 0, inStock: true },
    { id: 'gold-edge', name: 'Gold-Border White', hex: '#FAF7F2', edge: '#D8B467', tissue: '#FFFBF2', price: 2, inStock: true },
    { id: 'sage', name: 'Sage Mist', hex: '#C6D4C4', edge: null, tissue: '#F4F7F2', price: 0, inStock: true },
    { id: 'lavender', name: 'Soft Lavender', hex: '#D8CCE8', edge: null, tissue: '#F7F4FC', price: 0, inStock: true },
    { id: 'kraft', name: 'Warm Kraft', hex: '#D8BA96', edge: null, tissue: '#F8F1E5', price: 0, inStock: true }
  ],

  // Ribbon styles and colors tied around the wrap handle.
  ribbons: {
    styles: [
      { id: 'satin', name: 'Satin Bow', price: 0 },
      { id: 'organza', name: 'Sheer Organza', price: 0 },
      { id: 'pearl', name: 'Pearl Trim', price: 3 }
    ],
    colors: [
      { id: 'ivory', name: 'Ivory', hex: '#FFF8EC' },
      { id: 'blush', name: 'Blush Pink', hex: '#F2BAC7' },
      { id: 'berry', name: 'Berry Rose', hex: '#C95B72' },
      { id: 'sage', name: 'Sage', hex: '#98B297' },
      { id: 'lilac', name: 'Lilac', hex: '#C3AFDF' },
      { id: 'gold', name: 'Champagne Gold', hex: '#DFC17B' }
    ]
  },

  // Optional finishing touches customers can toggle on any bouquet.
  addOns: [
    { id: 'lights', name: 'Warm Fairy Lights', price: 6, blurb: 'Soft golden micro-LED wire tucked through the blooms.' },
    { id: 'butterfly', name: 'Mini Butterfly', price: 3, blurb: 'Delicate 3D clip-on butterfly perched on a petal.' },
    { id: 'pearls', name: 'Pearl Pins', price: 2, blurb: 'Tiny faux pearl accents nestled inside the bouquet.' },
    { id: 'note', name: 'Handwritten Note', price: 2, blurb: 'Small cream card with your personal message.' }
  ],

  // Size multipliers for signature bouquets. Recipes below represent the Classic size.
  sizes: [
    { id: 'mini', name: 'Sweet Mini', factor: 0.6 },
    { id: 'classic', name: 'Classic', factor: 1 },
    { id: 'grand', name: 'Grand', factor: 1.67 }
  ],

  // Filter chips shown above the Signature Bouquets grid.
  filters: [
    { id: 'all', label: 'All' },
    { id: 'pastel', label: 'Pastel & Cute' },
    { id: 'romantic', label: 'Romantic' },
    { id: 'bright', label: 'Bright & Sunny' },
    { id: 'under30', label: 'Under $30' },
    { id: 'bestseller', label: 'Best Sellers' }
  ],

  // Ready-to-order signature bouquets. Each recipe is the Classic size (9 stems).
  // Use only flower and color pairs that have a photo (see `flowers` above).
  // `tags` can include: 'pastel', 'romantic', 'bright'.
  signatures: [
    {
      id: 'strawberry-milk',
      name: 'Strawberry Milk',
      vibe: 'Red and pink roses with soft pink tulips.',
      tags: ['pastel', 'romantic'],
      bestSeller: true,
      prices: { mini: 29, classic: 46, grand: 68 },
      recipe: {
        stems: [
          { flower: 'rose', color: 'red', qty: 3 },
          { flower: 'rose', color: 'pink', qty: 3 },
          { flower: 'tulip', color: 'pink', qty: 3 }
        ],
        wrap: 'blush',
        ribbon: { style: 'satin', color: 'ivory' },
        addOns: []
      }
    },
    {
      id: 'classic-romance',
      name: 'Classic Romance',
      vibe: 'Nine red roses. The one that never misses.',
      tags: ['romantic'],
      bestSeller: true,
      prices: { mini: 32, classic: 52, grand: 78 },
      recipe: {
        stems: [
          { flower: 'rose', color: 'red', qty: 9 }
        ],
        wrap: 'cream',
        ribbon: { style: 'satin', color: 'berry' },
        addOns: []
      }
    },
    {
      id: 'coquette-blush',
      name: 'Coquette Blush',
      vibe: 'Pink lilies, pink roses and lace blossoms for bow lovers.',
      tags: ['pastel', 'romantic'],
      bestSeller: true,
      prices: { mini: 32, classic: 50, grand: 74 },
      recipe: {
        stems: [
          { flower: 'lily', color: 'pink', qty: 2 },
          { flower: 'rose', color: 'pink', qty: 3 },
          { flower: 'blossom', color: 'pink', qty: 3 }
        ],
        wrap: 'blush',
        ribbon: { style: 'pearl', color: 'blush' },
        addOns: []
      }
    },
    {
      id: 'cherry-kiss',
      name: 'Cherry Kiss',
      vibe: 'Bold red roses, tulips and one red lily.',
      tags: ['bright', 'romantic'],
      bestSeller: false,
      prices: { mini: 30, classic: 48, grand: 72 },
      recipe: {
        stems: [
          { flower: 'rose', color: 'red', qty: 4 },
          { flower: 'tulip', color: 'red', qty: 3 },
          { flower: 'lily', color: 'red', qty: 2 }
        ],
        wrap: 'kraft',
        ribbon: { style: 'satin', color: 'ivory' },
        addOns: []
      }
    }
  ]
};
