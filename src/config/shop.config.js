/*
 * Forever Flowers - Shop Configuration (Owner-Editable File)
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
    name: 'Forever Flowers',
    tagline: 'Handmade fuzzy bouquets that stay bright all year.',
    instagramHandle: '', // Do not include @
    city: 'Oakville',
    pickupArea: 'Oakville',
    region: 'GTA',
    currency: 'CAD',
    locale: 'en-CA',
    email: 'ForeverFlowersOakville@gmail.com',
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

  // Flower colors, matching the pipe cleaner kit. Each flower + color pair is a picture in
  // assets/flowers/<flower>-<color>.webp. `hex` is only used for small color dots.
  // Change `inStock: true` to `inStock: false` when you run low on a color.
  colors: [
    { id: 'white', name: 'White', hex: '#DACCBF', shade: '#787069', light: '#EBE3DC', inStock: true },
    { id: 'light-pink', name: 'Light Pink', hex: '#EBB0AE', shade: '#816160', light: '#F4D4D2', inStock: true },
    { id: 'medium-pink', name: 'Pink', hex: '#E59493', shade: '#7E5151', light: '#F1C4C4', inStock: true },
    { id: 'red', name: 'Red', hex: '#E51216', shade: '#7E0A0C', light: '#F17D7F', inStock: true },
    { id: 'crimson', name: 'Crimson', hex: '#921A33', shade: '#500E1C', light: '#C3818F', inStock: true },
    { id: 'pale-lilac', name: 'Pale Lilac', hex: '#CEA9C5', shade: '#715D6C', light: '#E4D0DF', inStock: true },
    { id: 'lavender', name: 'Lavender', hex: '#AA8FC6', shade: '#5E4F6D', light: '#D0C1E0', inStock: true },
    { id: 'deep-purple', name: 'Deep Purple', hex: '#69307F', shade: '#3A1A46', light: '#AC8DB9', inStock: true },
    { id: 'sky-blue', name: 'Sky Blue', hex: '#A1B0D5', shade: '#596175', light: '#CBD4E8', inStock: true },
    { id: 'yellow', name: 'Yellow', hex: '#F0B02F', shade: '#84611A', light: '#F7D48D', inStock: true },
    { id: 'orange', name: 'Orange', hex: '#E4862F', shade: '#7D4A1A', light: '#F0BC8D', inStock: true }
  ],

  // The flowers she makes. The pictures are AI concepts, cut out by tools/make_ai_flower_assets.py.
  // `customizable: true` lets the flower be picked in the Build Your Own bar.
  // PRICE TO CONFIRM: flowers marked below use a placeholder price, and customers now see it.
  // Set the real prices before publishing.
  flowers: [
    { id: 'rose', name: 'Rose', plural: 'Roses', role: 'focal', price: 6, customizable: true,
      colors: ['white', 'light-pink', 'medium-pink', 'red', 'crimson', 'pale-lilac', 'lavender', 'deep-purple', 'sky-blue', 'yellow', 'orange'], defaultColor: 'medium-pink',
      blurb: 'Coiled layered petals.' },
    { id: 'tulip', name: 'Tulip', plural: 'Tulips', role: 'focal', price: 5, customizable: true,
      colors: ['white', 'light-pink', 'medium-pink', 'red', 'crimson', 'pale-lilac', 'lavender', 'deep-purple', 'sky-blue', 'yellow', 'orange'], defaultColor: 'medium-pink',
      blurb: 'A closed cup with two long leaves.' },
    { id: 'lily', name: 'Lily', plural: 'Lilies', role: 'focal', price: 7, customizable: true,
      colors: ['white', 'light-pink', 'medium-pink', 'red', 'crimson', 'pale-lilac', 'lavender', 'deep-purple', 'sky-blue', 'yellow', 'orange'], defaultColor: 'medium-pink',
      blurb: 'Six open petals and yellow stamens.' },
    { id: 'daisy', name: 'Daisy', plural: 'Daisies', role: 'focal', price: 4, customizable: true,
      colors: ['white', 'light-pink', 'medium-pink', 'red', 'crimson', 'pale-lilac', 'lavender', 'deep-purple', 'sky-blue', 'yellow', 'orange'], defaultColor: 'medium-pink',
      blurb: 'Loop petals around a yellow center.' },
    { id: 'gerbera', name: 'Gerbera', plural: 'Gerberas', role: 'focal', price: 6, customizable: true, // placeholder price
      colors: ['white', 'light-pink', 'medium-pink', 'red', 'crimson', 'pale-lilac', 'lavender', 'deep-purple', 'sky-blue', 'yellow', 'orange'], defaultColor: 'medium-pink',
      blurb: 'Loop petals with a ringed center.' },
    { id: 'sunflower', name: 'Sunflower', plural: 'Sunflowers', role: 'focal', price: 6, customizable: true, // placeholder price
      colors: ['yellow'], defaultColor: 'yellow',
      blurb: 'Full petals around a dark center.' },
    { id: 'hibiscus', name: 'Hibiscus', plural: 'Hibiscus', role: 'focal', price: 6, customizable: true, // placeholder price
      colors: ['white', 'light-pink', 'medium-pink', 'red', 'crimson', 'pale-lilac', 'lavender', 'deep-purple', 'sky-blue', 'yellow', 'orange'], defaultColor: 'medium-pink',
      blurb: 'Five wide petals and a long stamen.' },
    { id: 'peony', name: 'Peony', plural: 'Peonies', role: 'focal', price: 6, customizable: true, // placeholder price
      colors: ['white', 'light-pink', 'medium-pink', 'red', 'crimson', 'pale-lilac', 'lavender', 'deep-purple', 'sky-blue', 'yellow', 'orange'], defaultColor: 'medium-pink',
      blurb: 'Deep cupped petals.' },
    { id: 'carnation', name: 'Carnation', plural: 'Carnations', role: 'focal', price: 6, customizable: true, // placeholder price
      colors: ['white', 'light-pink', 'medium-pink', 'red', 'crimson', 'pale-lilac', 'lavender', 'deep-purple', 'sky-blue', 'yellow', 'orange'], defaultColor: 'medium-pink',
      blurb: 'A ruffled top.' },
    { id: 'lisianthus', name: 'Lisianthus', plural: 'Lisianthus', role: 'focal', price: 6, customizable: true, // placeholder price
      colors: ['white', 'light-pink', 'medium-pink', 'red', 'crimson', 'pale-lilac', 'lavender', 'deep-purple', 'sky-blue', 'yellow', 'orange'], defaultColor: 'medium-pink',
      blurb: 'A ruffled cup.' },
    { id: 'lavender', name: 'Lavender', plural: 'Lavender', role: 'focal', price: 6, customizable: true, // placeholder price
      colors: ['white', 'light-pink', 'medium-pink', 'red', 'crimson', 'pale-lilac', 'lavender', 'deep-purple', 'sky-blue', 'yellow', 'orange'], defaultColor: 'medium-pink',
      blurb: 'A slim spike.' },
    { id: 'magnolia', name: 'Magnolia', plural: 'Magnolias', role: 'focal', price: 6, customizable: true, // placeholder price
      colors: ['white', 'light-pink', 'medium-pink', 'red', 'crimson', 'pale-lilac', 'lavender', 'deep-purple', 'sky-blue', 'yellow', 'orange'], defaultColor: 'medium-pink',
      blurb: 'Wide petals around a yellow cone.' }
  ],

  // Build Your Own bar settings. Customers pick a flower, then add it one at a time, or pick up to
  // `mixMaxColors` colors and a size, and the bar mixes them evenly.
  bar: { flowers: ['rose', 'tulip', 'lily', 'daisy', 'gerbera', 'sunflower', 'hibiscus', 'peony', 'carnation', 'lisianthus', 'lavender', 'magnolia'], mixMaxColors: 3 },

  // Wrapping papers, one per bouquet. Each is a picture in assets/wraps/<id>.webp, made from the
  // Wrapaholic papers by tools/make_wrap_assets.py. Set `inStock: false` on any paper not on hand.
  // PRICE TO CONFIRM: every paper is free for now.
  wraps: [
    { id: 'light-pink', name: 'Light Pink', price: 0, inStock: true },
    { id: 'pastel-pink', name: 'Pastel Pink', price: 0, inStock: true },
    { id: 'pink', name: 'Pink', price: 0, inStock: true },
    { id: 'hot-pink', name: 'Hot Pink', price: 0, inStock: true },
    { id: 'red', name: 'Red', price: 0, inStock: true },
    { id: 'cherry-red', name: 'Cherry Red', price: 0, inStock: true },
    { id: 'wine-red', name: 'Wine Red', price: 0, inStock: true },
    { id: 'cameo-brown', name: 'Cameo Brown', price: 0, inStock: true },
    { id: 'orange', name: 'Orange', price: 0, inStock: true },
    { id: 'champagne', name: 'Champagne', price: 0, inStock: true },
    { id: 'cream-yellow', name: 'Cream Yellow', price: 0, inStock: true },
    { id: 'cream-tea', name: 'Cream Tea', price: 0, inStock: true },
    { id: 'nude', name: 'Nude', price: 0, inStock: true },
    { id: 'coffee', name: 'Coffee', price: 0, inStock: true },
    { id: 'brown', name: 'Brown', price: 0, inStock: true },
    { id: 'green', name: 'Green', price: 0, inStock: true },
    { id: 'light-green', name: 'Light Green', price: 0, inStock: true },
    { id: 'mint', name: 'Mint', price: 0, inStock: true },
    { id: 'sky-blue', name: 'Sky Blue', price: 0, inStock: true },
    { id: 'light-blue', name: 'Light Blue', price: 0, inStock: true },
    { id: 'royal-blue', name: 'Royal Blue', price: 0, inStock: true },
    { id: 'light-purple', name: 'Light Purple', price: 0, inStock: true },
    { id: 'dark-purple', name: 'Dark Purple', price: 0, inStock: true },
    { id: 'white', name: 'White', price: 0, inStock: true },
    { id: 'translucent-white', name: 'Translucent White', price: 0, inStock: true },
    { id: 'light-grey', name: 'Light Grey', price: 0, inStock: true },
    { id: 'black', name: 'Black', price: 0, inStock: true },
    { id: 'lines-white', name: 'White Lines', price: 0, inStock: true },
    { id: 'dots-pink', name: 'Pink with White Dots', price: 0, inStock: true },
    { id: 'dots-purple', name: 'Purple with White Dots', price: 0, inStock: true },
    { id: 'dots-black', name: 'White with Black Dots', price: 0, inStock: true },
    { id: 'butterfly-pink', name: 'Pink Butterfly', price: 0, inStock: true },
    { id: 'butterfly-purple', name: 'Purple Butterfly', price: 0, inStock: true },
    { id: 'floral-red', name: 'Red Floral', price: 0, inStock: true },
    { id: 'floral-coffee', name: 'Coffee Floral', price: 0, inStock: true },
    { id: 'floral-light-purple', name: 'Light Purple Floral', price: 0, inStock: true },
    { id: 'floral-blue', name: 'Blue Floral', price: 0, inStock: true }
  ],

  // Ribbon tied around the wrap. One 1.5 inch satin ribbon (Amazon B0FNWLYYV7) in the nine flower
  // colors plus black. The comment is the listing's own color name, for reordering. Pictures are in
  // assets/ribbons/<id>.webp, made by tools/make_ribbon_assets.py.
  ribbons: {
    styles: [
      { id: 'satin', name: 'Satin Bow', price: 0 }
    ],
    colors: [
      { id: 'white', name: 'White', hex: '#F7F7FD' }, // White
      { id: 'light-pink', name: 'Light Pink', hex: '#FEC7D3' }, // Pink
      { id: 'medium-pink', name: 'Pink', hex: '#F98EB4' }, // Dark Pink
      { id: 'pale-lilac', name: 'Pale Lilac', hex: '#D8A5EE' }, // Lavender
      { id: 'lavender', name: 'Lavender', hex: '#B990FF' }, // Violet
      { id: 'deep-purple', name: 'Deep Purple', hex: '#52166B' }, // Dark Purple
      { id: 'sky-blue', name: 'Sky Blue', hex: '#7FA4CA' }, // Sky Blue
      { id: 'yellow', name: 'Yellow', hex: '#FFC507' }, // Yellow
      { id: 'orange', name: 'Orange', hex: '#FF7300' }, // Orange
      { id: 'black', name: 'Black', hex: '#161616' } // Black
    ]
  },

  // Optional finishing touches customers can toggle on any bouquet.
  addOns: [],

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
      vibe: 'Pink roses and light pink peonies with white tulips.',
      tags: ['pastel', 'romantic'],
      bestSeller: true,
      prices: { mini: 29, classic: 46, grand: 68 },
      recipe: {
        stems: [
          { flower: 'rose', color: 'medium-pink', qty: 3 },
          { flower: 'peony', color: 'light-pink', qty: 3 },
          { flower: 'tulip', color: 'white', qty: 3 }
        ],
        wrap: 'light-pink',
        ribbon: { style: 'satin', color: 'white' },
        addOns: []
      }
    },
    {
      id: 'classic-romance',
      name: 'Classic Romance',
      vibe: 'Nine pink roses. The one that never misses.',
      tags: ['romantic'],
      bestSeller: true,
      prices: { mini: 32, classic: 52, grand: 78 },
      recipe: {
        stems: [
          { flower: 'rose', color: 'medium-pink', qty: 9 }
        ],
        wrap: 'cream-tea',
        ribbon: { style: 'satin', color: 'medium-pink' },
        addOns: []
      }
    },
    {
      id: 'coquette-blush',
      name: 'Coquette Blush',
      vibe: 'Light pink lilies and roses with pale lilac carnations.',
      tags: ['pastel', 'romantic'],
      bestSeller: true,
      prices: { mini: 32, classic: 50, grand: 74 },
      recipe: {
        stems: [
          { flower: 'lily', color: 'light-pink', qty: 2 },
          { flower: 'rose', color: 'light-pink', qty: 3 },
          { flower: 'carnation', color: 'pale-lilac', qty: 3 }
        ],
        wrap: 'pastel-pink',
        ribbon: { style: 'satin', color: 'light-pink' },
        addOns: []
      }
    },
    {
      id: 'cherry-kiss',
      name: 'Cherry Kiss',
      vibe: 'Pink roses, deep purple tulips and light pink lilies.',
      tags: ['bright', 'romantic'],
      bestSeller: false,
      prices: { mini: 30, classic: 48, grand: 72 },
      recipe: {
        stems: [
          { flower: 'rose', color: 'medium-pink', qty: 4 },
          { flower: 'tulip', color: 'deep-purple', qty: 3 },
          { flower: 'lily', color: 'light-pink', qty: 2 }
        ],
        wrap: 'brown',
        ribbon: { style: 'satin', color: 'white' },
        addOns: []
      }
    }
  ]
};
