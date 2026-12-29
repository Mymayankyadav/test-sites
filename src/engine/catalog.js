// Listings (a kitchen as one shop shows it), their menus, and what is true about them at a moment.

var LISTINGS = { dabba: [], thali: [], rocket: [] };

KITCHENS.forEach(function (k) {
  k.shops.forEach(function (shop, nth) {
    var r = rng('listing', shop, k.id);
    var list = LISTINGS[shop];
    var listing = {
      id: list.length + 1, shop: shop, kitchen: k,
      name: k.names[nth] || k.names[0],
      rating: Math.max(31, Math.min(49, k.rating + (nth ? r.int(-3, 3) : 0))) / 10,
      ratings: r.int(4, 420) * 10 + r.int(0, 9),
      level: k.level * (0.92 + r() * 0.17),
      extraMin: r.int(-3, 6),
      packing: r.pick([0, 500, 500, 800, 1000, 1500, 2500]),   // paise per unit
      feeBase: r.pick([1500, 2500, 2500, 3500, 4900]),
      freeAbove: r.chance(0.25) ? r.pick([39900, 49900, 69900]) : 0,
      smallBelow: r.pick([14900, 19900, 24900, 29900]),
      promoted: r.chance(0.16),
      _menu: null
    };
    list.push(listing);
  });
});

function listingOf(shop, id) {
  var list = own(LISTINGS, shop) ? LISTINGS[shop] : [];
  return list[toInt(id, 0) - 1] || null;
}

var SIZE_STYLES = [
  [['', 'serves 1', 1, 1]],
  [['Half', 'serves 1', 1, 1], ['Full', 'serves 2', 2, 1.72]],
  [['', 'serves 1', 1, 1]],
  [['Regular', 'serves 1', 1, 1], ['Large', 'serves 2', 2, 1.85]],
  [['', 'serves 2', 2, 1.7]]
];
var ADDONS = {
  Gravies: [['butter', 'Extra butter', 2500], ['cream', 'Extra cream', 3000], ['paneer', 'Extra paneer', 6000]],
  Breads: [['garlic', 'Garlic topping', 1500], ['seed', 'Nigella seeds', 500]],
  'Rice and biryani': [['raita', 'Extra raita', 3500], ['salan', 'Salan', 3000]],
  Wok: [['veg', 'Extra vegetables', 3000], ['sauce', 'Chilli sauce pot', 1000]],
  Tiffin: [['chutney', 'Extra chutney', 1500], ['ghee', 'Ghee on top', 2500]],
  'From the oven': [['cheese', 'Extra cheese', 6000], ['olive', 'Olives', 3000]],
  Toasts: [['cheese', 'Cheese slice', 2500], ['mayo', 'Mint mayo', 1500]]
};

function roundRupee(paise) { return Math.round(paise / 100) * 100; }

/** The fixed part of a menu: names, sizes, extras, regular prices. */
function menuOf(listing) {
  if (listing._menu) return listing._menu;
  var r = rng('menu', listing.shop, listing.kitchen.id);
  var style = STYLE_MENU[listing.kitchen.style];
  var keys = style[0].slice();
  style[1].forEach(function (k) { if (r.chance(0.55)) keys.push(k); });
  if (listing.kitchen.veg) keys = keys.filter(function (k) { return CANON[k].veg; });
  var dishes = [];
  function base(rupee, wobble) { return roundRupee(rupee * 100 * listing.level * (1 - wobble / 2 + r() * wobble)); }
  function add(d) { d.id = 'd' + (dishes.length + 1); dishes.push(d); return d; }

  keys.forEach(function (key) {
    var c = CANON[key];
    var name = r.pick(c.names);
    var price = base(c.price, 0.16);
    var section = SECTION_OF[key];
    var sizes = c.sized ? r.pick(SIZE_STYLES) : [['', '', 1, 1]];
    var variants = sizes.map(function (s, i) {
      var provides = {}; provides[key] = s[2];
      return { id: 'v' + (i + 1), label: s[0], note: s[1], price: roundRupee(price * s[3]), provides: provides };
    });
    var groups = [];
    if (section === 'Gravies' || section === 'Wok') {
      groups.push({ id: 'spice', name: 'How hot?', required: true, max: 1, choices: [
        { id: 'mild', name: 'Mild', price: 0 }, { id: 'medium', name: 'Medium', price: 0 }, { id: 'hot', name: 'Hot', price: 0 }] });
    }
    if (ADDONS[section] && r.chance(0.8)) {
      groups.push({ id: 'add', name: 'Add extras', required: false, max: 2, choices: ADDONS[section].map(function (a) {
        return { id: a[0], name: a[1], price: a[2] }; }) });
    }
    add({ canon: key, name: name, section: section, desc: c.desc, veg: c.veg, spicy: c.spicy, art: c.art, color: c.color,
      variants: variants, groups: groups, bogo: !!c.bogo, best: r.chance(0.18),
      fakeOld: r.chance(0.14) ? r.pick([1.25, 1.4, 1.6]) : 0 });      // a "was" price nobody was ever asked
    if (key === 'naan' && r.chance(0.45)) {
      var n = r.pick([2, 4]);
      add({ canon: key, name: name + ' Basket (' + n + ' pcs)', section: section, desc: n + ' of them in one basket.', veg: true, spicy: false,
        art: c.art, color: c.color, groups: [], bogo: false, best: false, fakeOld: 0,
        variants: [{ id: 'v1', label: '', note: n + ' pieces', price: roundRupee(price * n * (0.86 + r() * 0.16)), provides: { naan: n } }] });
    }
  });

  COMBOS.forEach(function (combo, ci) {
    if (!combo.needs.every(function (k) { return keys.indexOf(k) >= 0; }) || !r.chance(0.5)) return;
    var parts = [], list = 0;
    Object.keys(combo.provides).forEach(function (k) {
      parts.push(combo.provides[k] + ' × ' + CANON[k].names[0]);
      list += CANON[k].price * combo.provides[k];
    });
    var price = base(list * (0.82 + r() * 0.22), 0.06);
    var first = CANON[combo.needs[0]];
    add({ canon: 'combo' + ci, name: r.pick(combo.names), section: 'Combos', desc: parts.join(', ') + '.', veg: true, spicy: false,
      art: 'thali', color: first.color, groups: [], bogo: false, best: r.chance(0.3), fakeOld: r.chance(0.3) ? 1.3 : 0,
      variants: [{ id: 'v1', label: '', note: '', price: price, provides: combo.provides }] });
  });

  dishes.sort(function (a, b) { return SECTION_ORDER.indexOf(a.section) - SECTION_ORDER.indexOf(b.section); });
  var byId = {};
  dishes.forEach(function (d) { byId[d.id] = d; });
  listing._menu = { dishes: dishes, byId: byId };
  return listing._menu;
}

function distanceKm(listing, areaId) {
  var a = AREA_BY_ID[areaId], k = listing.kitchen;
  var d = Math.sqrt((a.x - k.x) * (a.x - k.x) + (a.y - k.y) * (a.y - k.y)) * 1.25;   // roads are not straight
  return Math.round(Math.max(0.3, d) * 10) / 10;
}
function deliversTo(listing, areaId) { return distanceKm(listing, areaId) <= listing.kitchen.radius; }

function isOpen(listing, c) {
  var o = listing.kitchen.open;
  return (c.min >= o[0] && c.min < o[1]) || (c.min + 1440 < o[1]);
}
function openText(listing, c) {
  var o = listing.kitchen.open;
  return isOpen(listing, c) ? 'Open until ' + hhmm(o[1]) : 'Closed now · opens ' + hhmm(o[0]);
}

/** Rain is for the whole town, in half-hour steps, on some days. */
function isRaining(c) {
  if (roll('rainday', c.day) > 0.45) return false;
  var half = Math.floor(c.min / 30);
  var start = 24 + Math.floor(roll('rainstart', c.day) * 20), len = 2 + Math.floor(roll('rainlen', c.day) * 8);
  return (half >= start && half < start + len) || roll('shower', c.day, half) < 0.04;
}
/** 0 = calm, 1 = busy, 2 = very busy; per shop and ten minutes. */
function busyLevel(shop, c) {
  var peak = (c.min >= 750 && c.min < 870) || (c.min >= 1170 && c.min < 1320);
  var x = roll('busy', shop, c.day, c.slot);
  if (peak) return x < 0.3 ? 0 : x < 0.75 ? 1 : 2;
  return x < 0.92 ? 0 : 1;
}

function minutesFor(listing, areaId, c) {
  var jitter = Math.floor(roll('eta', listing.shop, listing.id, c.day, c.slot) * 5) - 2;
  var m = listing.kitchen.prep + distanceKm(listing, areaId) * 4 + listing.extraMin + busyLevel(listing.shop, c) * 4 + (isRaining(c) ? 7 : 0) + jitter;
  return Math.max(15, Math.round(m));
}

/** The charges that come with a listing, an area and a moment. The bill and the coupons both read these. */
function chargesFor(listing, areaId, c) {
  var km = distanceKm(listing, areaId);
  var busy = busyLevel(listing.shop, c);
  return {
    packing: listing.packing,
    delivery: listing.feeBase + roundRupee(Math.max(0, km - 2) * 800),
    freeAbove: listing.freeAbove,
    smallBelow: listing.smallBelow, small: 2900,
    busy: busy === 2 ? 2500 : busy === 1 ? 1200 : 0,
    rain: isRaining(c) ? 3000 : 0,
    platform: SHOP_BY_ID[listing.shop].platform
  };
}

/** The lightning deals of one shop in one ten-minute slot: listing id to { dish, pct }. */
var dealCache = {};
function lightningDeals(shop, c) {
  var key = shop + c.slot;
  if (dealCache[key]) return dealCache[key];
  var r = rng('lightning', shop, c.day, c.slot);
  var list = LISTINGS[shop], out = {}, n = 0, tries = 0;
  while (n < 7 && tries++ < 60) {
    var l = list[r.int(0, list.length - 1)];
    if (out[l.id] || !isOpen(l, c)) continue;
    var dish = r.pick(menuOf(l).dishes);
    out[l.id] = { dish: dish.id, pct: r.pick([20, 25, 30, 35, 40]) };
    n++;
  }
  if (Object.keys(dealCache).length > 600) dealCache = {};
  dealCache[key] = out;
  return out;
}
/** When the running lightning deals end. */
function slotEnd(c) { return (c.slot + 1) * SLOT_MS - IST_MS; }

function isSoldOut(listing, dish, c) {
  var x = roll('sold', listing.shop, listing.id, dish.id, c.day);
  if (x < 0.025) return true;
  if (x < 0.22) return c.min >= 1080 + Math.floor((x - 0.025) / 0.195 * 30) * 10;   // goes in the evening
  return false;
}

/** Price of a size now, with the crossed-out price if there is one. */
function priceNow(listing, dish, variant, c) {
  var deal = lightningDeals(listing.shop, c)[listing.id];
  if (deal && deal.dish === dish.id) {
    return { price: roundRupee(variant.price * (100 - deal.pct) / 100), old: variant.price, deal: deal.pct };
  }
  return { price: variant.price, old: dish.fakeOld ? roundRupee(variant.price * dish.fakeOld) : 0, deal: 0 };
}
