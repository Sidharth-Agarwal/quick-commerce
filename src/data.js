// Sample catalogue and demo settings. Everything here is placeholder data:
// swap in the store's real catalogue, prices and rules before launch.

export const CFG = {
  brand: 'Pick n Choose',
  brandFull: 'Pick n Choose Supermarket',
  tagline: 'Every day you get our best!',
  preparedBy: 'Synterra Tech Labs',
  store: 'Main store',
  stores: ['Main', 'North', 'East'],
  customer: { name: 'Sana', address: 'Home', short: '12B Lake View', line: 'Flat 12B, Lake View Apartments' },
  rider: { name: 'Aamir K.', initials: 'AK', payPerTrip: 35, bonusAt: 20, bonus: 150, seedTrips: 14, seedEarned: 512 },
  eta: 12,            // minutes shown to the customer
  freeAt: 299,        // free delivery from this item total
  fee: 25,            // delivery fee below that
  handling: 5,
  smallAt: 149,       // small-cart fee below this item total
  smallFee: 15,
  cashLimit: 500,     // largest order that may be paid in cash
  lowAt: 5,           // "Only N left" at or below this stock
};

// How long each stage lasts on autopilot, in milliseconds.
// The whole delivery plays out in a little over a minute.
export const D = { placed: 3000, picking: 12000, packed: 2500, assigned: 3500, out: 50000, swapWait: 25000 };

export const CATS = [
  { id: 'veg', label: 'Vegetables' },
  { id: 'fruit', label: 'Fruits' },
  { id: 'basics', label: 'Cooking basics' },
  { id: 'salad', label: 'Salad picks' },
  { id: 'winter', label: 'Winter fruits' },
  { id: 'exotic', label: 'Exotics' },
  { id: 'berries', label: 'Berries and grapes' },
  { id: 'dry', label: 'Dry fruits and nuts' },
];

export const DEPTS = [
  { id: 'fresh', label: 'Fresh' },
  { id: 'dairy', label: 'Dairy and bread' },
  { id: 'staples', label: 'Atta, rice and dal' },
  { id: 'snacks', label: 'Snacks' },
  { id: 'home', label: 'Home care' },
];

// id, name, pack, price, mrp, categories, search words, shelf, reorder level, case size,
// days to expiry (null = long life), stock [Main, North, East], extras
const RAW = [
  ['tomato', 'Tomatoes', '500 g', 24, 30, 'veg basics salad', 'tamatar', 'A1', 25, 30, 4, [64, 12, 40], { about: 'Firm and red, for everyday cooking', life: '4 to 5 days', keep: 'Cool and dry, refrigerate once ripe', shots: ['tomato', 'tomato_b', 'tomato_c'] }],
  ['onion', 'Onions', '1 kg', 39, 45, 'veg basics', 'pyaz pyaaz kanda', 'A2', 30, 25, 20, [80, 46, 52], { about: 'Pink onions with dry, papery skin', life: '2 to 3 weeks', keep: 'Dry and airy, away from potatoes' }],
  ['potato', 'Potatoes', '1 kg', 35, 40, 'veg basics', 'aloo', 'A3', 30, 25, 25, [72, 50, 44], { about: 'All-purpose, good for sabzi and fries', life: '2 to 3 weeks', keep: 'Cool, dark and dry' }],
  ['carrot', 'Carrots', '500 g', 32, 40, 'veg salad', 'gajar', 'A4', 15, 20, 5, [30, 26, 9], { about: 'Crunchy and sweet', life: '5 to 7 days', keep: 'Refrigerate in the crisper' }],
  ['cucumber', 'Cucumber', '2 pcs', 28, 35, 'veg salad', 'kheera', 'A5', 12, 20, 3, [34, 18, 22], { about: 'Cool and crisp, for salads and raita', life: '3 to 4 days', keep: 'Refrigerate' }],
  ['capsicum', 'Green capsicum', '250 g', 27, 32, 'veg salad', 'shimla mirch', 'A6', 10, 16, 4, [22, 14, 16], { about: 'Glossy and firm', life: '4 to 5 days', keep: 'Refrigerate' }],
  ['cabbage', 'Cabbage', '1 pc', 30, 36, 'veg salad', 'patta gobhi', 'A7', 8, 12, 7, [18, 12, 10], { about: 'Tightly packed, fresh leaves', life: 'About a week', keep: 'Refrigerate' }],
  ['ginger', 'Ginger', '100 g', 18, 20, 'veg basics', 'adrak', 'A8', 10, 20, 12, [26, 9, 14], { about: 'Fresh root with a sharp bite', life: '2 weeks', keep: 'Cool and dry' }],
  ['garlic', 'Garlic', '200 g', 44, 50, 'veg basics', 'lehsun lahsun', 'A9', 10, 20, 30, [28, 20, 18], { about: 'Whole bulbs, firm cloves', life: 'About a month', keep: 'Dry and airy' }],
  ['lemon', 'Lemons', '4 pcs', 18, 24, 'veg basics salad', 'nimbu', 'A10', 20, 30, 9, [58, 36, 41], { about: 'Thin-skinned and juicy', life: '1 to 2 weeks', keep: 'Refrigerate' }],
  ['brinjal', 'Long brinjal', '500 g', 29, 35, 'veg', 'baingan', 'A11', 8, 12, 4, [16, 10, 12], { about: 'Slender purple brinjals', life: '3 to 4 days', keep: 'Refrigerate' }],
  ['banana', 'Bananas', '6 pcs', 48, 60, 'fruit', 'kela', 'B1', 20, 24, 2, [42, 30, 18], { max: 3, about: 'Ripe and ready to eat', life: '2 to 3 days', keep: 'Room temperature' }],
  ['apple', 'Royal Gala apples', '4 pcs', 120, 150, 'fruit', 'seb', 'B2', 10, 24, 6, [6, 8, 15], { about: 'Crisp, sweet and striped red', life: 'About a week', keep: 'Refrigerate' }],
  ['orange', 'Oranges', '1 kg', 79, 99, 'fruit winter', 'santra kinnow', 'B3', 12, 20, 7, [38, 24, 30], { about: 'Winter oranges, easy to peel', life: 'About a week', keep: 'Cool and dry' }],
  ['guava', 'Guava', '500 g', 45, 55, 'fruit winter', 'amrood', 'B4', 10, 16, 4, [20, 14, 12], { about: 'Fragrant winter guavas', life: '3 to 4 days', keep: 'Room temperature' }],
  ['pomegranate', 'Pomegranate', '2 pcs', 110, 130, 'fruit winter', 'anaar anar', 'B5', 8, 12, 8, [14, 10, 9], { about: 'Deep red and full of seeds', life: '1 to 2 weeks', keep: 'Cool and dry' }],
  ['papaya', 'Papaya', '1 pc', 62, 70, 'fruit', 'papita', 'B6', 6, 10, 4, [12, 8, 7], { about: 'Semi-ripe, sweetens in a day or two', life: '3 to 4 days', keep: 'Room temperature until ripe' }],
  ['pear', 'Pears', '4 pcs', 95, 110, 'fruit winter', 'nashpati', 'B7', 8, 12, 6, [18, 12, 10], { about: 'Juicy green pears', life: '5 to 6 days', keep: 'Refrigerate once ripe' }],
  ['greenapple', 'Green apples', '4 pcs', 160, 180, 'fruit exotic', 'seb', 'B8', 6, 12, 8, [10, 8, 6], { about: 'Tart and crunchy', life: 'About a week', keep: 'Refrigerate' }],
  ['strawberry', 'Strawberries', '200 g', 99, 120, 'berries winter', 'berries', 'C1', 8, 12, 1, [3, 14, 10], { max: 3, about: 'Bright red winter berries', life: '1 to 2 days', keep: 'Refrigerate, wash before eating' }],
  ['grapes', 'Green grapes', '500 g', 85, 95, 'berries', 'angoor', 'C2', 8, 12, 4, [16, 12, 9], { about: 'Seedless and sweet', life: '4 to 5 days', keep: 'Refrigerate' }],
  ['blackberry', 'Blackberries', '125 g', 149, 170, 'berries', 'berries', 'C3', 5, 8, 3, [9, 6, 5], { about: 'Plump and dark', life: '2 to 3 days', keep: 'Refrigerate' }],
  ['plum', 'Plums', '250 g', 75, 90, 'berries', 'aloo bukhara', 'C4', 6, 10, 5, [12, 9, 8], { about: 'Sweet with a tart skin', life: '4 to 5 days', keep: 'Refrigerate once ripe' }],
  ['avocado', 'Avocado', '2 pcs', 180, 210, 'exotic', 'butter fruit', 'D1', 5, 8, 5, [8, 6, 7], { about: 'Ready to eat in a day or two', life: '4 to 5 days', keep: 'Room temperature until soft' }],
  ['kiwi', 'Kiwi', '3 pcs', 89, 105, 'exotic', 'fruit', 'D2', 12, 24, 6, [0, 20, 16], { about: 'Tangy green kiwis', life: 'About a week', keep: 'Refrigerate' }],
  ['zucchini', 'Zucchini', '500 g', 58, 70, 'exotic', 'courgette', 'D3', 6, 10, 5, [10, 7, 8], { about: 'Tender green zucchini', life: '4 to 5 days', keep: 'Refrigerate' }],
  ['bellpepper', 'Yellow capsicum', '2 pcs', 72, 85, 'exotic', 'shimla mirch bell pepper', 'D4', 6, 10, 5, [11, 8, 6], { about: 'Sweet and colourful', life: '4 to 5 days', keep: 'Refrigerate' }],
  ['redcabbage', 'Red cabbage', '1 pc', 48, 55, 'exotic', 'purple cabbage', 'D5', 5, 8, 7, [9, 5, 6], { about: 'Crunchy and colourful in salads', life: 'About a week', keep: 'Refrigerate' }],
  ['almond', 'Almonds', '200 g', 185, 210, 'dry', 'badam', 'E1', 10, 24, null, [25, 18, 22], { about: 'Whole almonds', life: '6 months', keep: 'Airtight jar, cool and dry' }],
  ['cashew', 'Cashews', '200 g', 215, 240, 'dry', 'kaju', 'E2', 8, 12, null, [16, 9, 12], { about: 'Whole cashews', life: '6 months', keep: 'Airtight jar, cool and dry' }],
  ['pistachio', 'Pistachios', '200 g', 260, 290, 'dry', 'pista', 'E3', 6, 12, null, [14, 10, 8], { about: 'Roasted, in shell', life: '6 months', keep: 'Airtight jar, cool and dry' }],
  ['walnut', 'Walnuts in shell', '250 g', 175, 200, 'dry', 'akhrot', 'E4', 6, 12, null, [12, 8, 9], { about: 'Whole walnuts in shell', life: '6 months', keep: 'Cool and dry' }],
  ['dates', 'Dates', '250 g', 99, 120, 'dry', 'khajoor', 'E5', 8, 12, null, [20, 14, 15], { about: 'Soft, sweet dates', life: '6 months', keep: 'Airtight jar' }],
];

export const PRODUCTS = RAW.map((r) => ({
  id: r[0], name: r[1], pack: r[2], price: r[3], mrp: r[4], cats: r[5].split(' '), kw: r[6],
  shelf: r[7], re: r[8], cs: r[9], exp: r[10], stock: r[11], ...r[12],
}));
export const BY_ID = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));

// When the picker cannot find the first item, they offer the second.
export const SUBS = { apple: 'pear' };

export const BEST = ['tomato', 'banana', 'strawberry', 'apple', 'kiwi', 'almond', 'orange'];
export const REGULARS = ['onion', 'potato', 'lemon', 'carrot', 'orange'];

export const photo = (id) => `assets/photos/${id}.jpg`;

// Sample sales history for the admin dashboard (live orders are added on top).
export const HISTORY = {
  byHour: [2, 3, 5, 9, 14, 11, 8, 7, 9, 12, 15, 18, 21, 16, 9, 4],   // 7 am to 10 pm
  firstHour: 7,
  days: [[96, 28450], [104, 30980], [118, 36210], [147, 46830], [139, 44120], [101, 29870]],   // the six days before today: [orders, revenue]
  orderValue: 301,   // sample average order value
  units: { onion: 58, potato: 52, tomato: 47, banana: 41, lemon: 33, orange: 26, carrot: 21, apple: 18, cucumber: 15, almond: 9 },   // units on a full sample day
};
