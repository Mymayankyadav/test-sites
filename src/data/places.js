// Six made-up delivery areas and 45 made-up kitchens. x and y are kilometres on an invented town map.

var AREAS = [
  { id: 'neem', name: 'Neem Chowk', x: 3.0, y: 3.2 },
  { id: 'lantern', name: 'Lantern Park', x: 5.4, y: 3.6 },
  { id: 'kiln', name: 'Old Kiln Road', x: 6.6, y: 6.0 },
  { id: 'banyan', name: 'Banyan Circle', x: 3.6, y: 5.8 },
  { id: 'tamarind', name: 'Tamarind Heights', x: 1.6, y: 6.8 },
  { id: 'wharf', name: 'Saffron Wharf', x: 7.8, y: 1.8 }
];
var AREA_BY_ID = {};
AREAS.forEach(function (a) { AREA_BY_ID[a.id] = a; });

var SHOPS = [
  { id: 'dabba', host: 'dabbadash.localhost', name: 'Dabba Dash', platform: 700 },
  { id: 'thali', host: 'thalitide.localhost', name: 'Thali Tide', platform: 500 },
  { id: 'rocket', host: 'rasoirocket.localhost', name: 'Rasoi Rocket', platform: 900 }
];
var SHOP_BY_ID = {};
SHOPS.forEach(function (s) { SHOP_BY_ID[s.id] = s; });

// [style, shops it is on (d t r), name, name on the second shop, name on the third]
var KITCHEN_ROWS = [
  ['north', 'dtr', 'Copper Ladle Kitchen', 'The Copper Ladle', 'Copper Laddle Foods'],
  ['north', 'dtr', 'Shree Tulsi Vatika Veg', 'Sri Tulasi Vatika Pure Veg', 'Tulsi Vatika (Veg)'],
  ['north', 'dtr', 'Marigold Handi', 'Marigold Handi House', 'Handi Marigold'],
  ['north', 'dtr', 'Seven Spoons Dhaba', '7 Spoons Da Dhaba', 'Seven Spoon Dhaba'],
  ['biryani', 'dtr', 'Dum Lantern Biryani', 'Lantern Dum Biryani Co', 'Dum Laltain'],
  ['north', 'dt', 'Kesar Courtyard', 'Kesari Courtyard Dining'],
  ['north', 'dr', 'Nani Gulmohar Rasoi', "Gulmohar Nani's Kitchen"],
  ['north', 'tr', 'Blue Kettle Curry Co', 'BlueKettle Curries'],
  ['north', 'dt', 'Peepal Shade Pure Veg', 'Pipal Shade Veg'],
  ['north', 'dr', 'Tandoor Theory', 'The Tandoor Theory Grill'],
  ['north', 'tr', 'Ghee & Gud', 'Ghee n Gud Family Kitchen'],
  ['south', 'dt', 'Murmur Mandapam Tiffins', 'Mandapam Murmur Tiffin Room'],
  ['chinese', 'dr', 'Paper Crane Wok', 'PaperCrane Wok Express'],
  ['thali', 'tr', 'Brass Thali Samaj', 'Brass Thaali Samaaj'],
  ['cafe', 'dt', 'Crumb Orchard Cafe', 'Crumb Orchard Bakehouse'],
  ['north', 'd', 'Jamun Junction'], ['north', 't', 'Ivory Matka'], ['north', 'r', 'Tin Rocket Dhaba'],
  ['north', 'd', 'Sarson Field Kitchen'], ['north', 't', 'Cardamom Verandah'], ['north', 'r', 'Midnight Paratha Depot'],
  ['north', 'd', 'Hing & Haldi'], ['north', 't', 'Kulhad Corner Veg'], ['north', 'r', 'Amber Tawa'],
  ['north', 'd', 'Bori Bazaar Bhoj'], ['north', 't', 'Laung Leaf Table'],
  ['south', 'r', 'Coconut Grove Meals'], ['south', 'd', 'Ginger Sail Dosa Bar'], ['south', 't', 'Filter Drum House'],
  ['biryani', 'r', 'Handful of Saffron'], ['biryani', 'd', 'Pot Lid Biryani'], ['biryani', 't', 'Zafran Ferry'],
  ['chinese', 't', 'Red Kite Noodle Yard'], ['chinese', 'r', 'Wok This Lane'], ['chinese', 'd', 'Bamboo Pocket'],
  ['thali', 'd', 'Twelve Katori'], ['thali', 'r', 'Ghar Jaisa Dabba Co'],
  ['cafe', 'r', 'Pigeon Post Cafe'], ['cafe', 'd', 'Oven Moth Pizzeria'], ['cafe', 't', 'Little Ladder Sandwiches'],
  ['sweets', 'd', 'Mishri Mahal Sweets'], ['sweets', 't', 'Peda Parade'], ['sweets', 'r', 'Jalebi Orbit'],
  ['north', 't', 'Phulka Harbour'], ['north', 'r', 'Kadhai Comet']
];
var SHOP_LETTER = { d: 'dabba', t: 'thali', r: 'rocket' };
var ALWAYS_VEG = /Veg|Vatika|Mandapam|Thali Samaj|Sweets|Peda|Jalebi/;

var KITCHENS = KITCHEN_ROWS.map(function (row, i) {
  var r = rng('kitchen', i);
  var home = AREAS[i % AREAS.length];
  var shared = row[1].length > 1;
  var style = row[0];
  var open = { north: [660, 1410], biryani: [690, 1470], south: [420, 1350], chinese: [720, 1425],
    thali: [660, 1350], cafe: [480, 1380], sweets: [540, 1320] }[style].slice();
  if (i % 9 === 4) open = [1020, 1560];          // evenings and late nights only
  if (i % 11 === 6) open = [600, 960];           // lunch only
  if (i % 7 === 3) open[1] -= 90;                // shuts early
  return {
    id: i, style: style, shops: row[1].split('').map(function (c) { return SHOP_LETTER[c]; }), names: row.slice(2),
    veg: ALWAYS_VEG.test(row[2]) || i % 13 === 8,
    x: home.x + (r() - 0.5) * 2.4, y: home.y + (r() - 0.5) * 2.4,
    rating: (shared ? 40 : 37) + r.int(0, shared ? 7 : 10),   // tenths
    open: open, radius: 4.2 + r() * 2.4, prep: r.int(12, 24), level: 0.86 + r() * 0.32
  };
});
