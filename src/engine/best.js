// The right answer: the cheapest way to get the wanted dishes, over all three shops, all sizes, names, combos,
// coupons and small add-ons that unlock a threshold. Bills come from billWith / makeBill, the same as in the shops.

var WANT_LIMIT = 24;   // most units one question may ask for

/** "2x paneer butter masala, 4 butter naan" to [{ key, qty }]. */
function parseWant(text) {
  var want = {}, unknown = [], total = 0;
  String(text || '').slice(0, 300).split(',').forEach(function (part) {
    var m = /^\s*(?:(\d+)\s*[x×*]?\s+)?(.*?)\s*$/i.exec(part);
    var name = m[2].toLowerCase();
    if (!name) return;
    var qty = Math.max(1, Math.min(MAX_QTY, m[1] ? +m[1] : 1));
    var key = canonByName(name) || canonByName(name.replace(/s$/, ''));
    if (!key) { unknown.push(name); return; }
    total += qty - Math.min(qty, want[key] || 0);
    want[key] = Math.min(MAX_QTY, (want[key] || 0) + qty);
  });
  total = Object.keys(want).reduce(function (s, k) { return s + want[k]; }, 0);
  return { list: Object.keys(want).map(function (k) { return { key: k, qty: want[k] }; }), unknown: unknown, total: total };
}
function canonByName(name) {
  if (own(CANON, name)) return name;
  return Object.keys(CANON).filter(function (k) {
    return CANON[k].names.some(function (n) { return n.toLowerCase() === name || n.toLowerCase().replace(/\s*\(.*\)$/, '') === name; });
  })[0] || null;
}

/** The cheapest allowed answers to a dish's required questions. */
function cheapestPicks(dish) {
  var picks = [], extra = 0;
  dish.groups.forEach(function (g) {
    if (!g.required) return;
    var ch = g.choices.reduce(function (a, b) { return b.price < a.price ? b : a; });
    picks.push(g.id + ':' + ch.id); extra += ch.price;
  });
  return { picks: picks, extra: extra };
}

/** Every dish and size that can be ordered at a listing now. */
function orderable(listing, c, vegOnly) {
  var out = [];
  menuOf(listing).dishes.forEach(function (d) {
    if ((vegOnly && !d.veg) || isSoldOut(listing, d, c)) return;
    var ch = cheapestPicks(d);
    d.variants.forEach(function (v) {
      var unit = priceNow(listing, d, v, c).price;
      out.push({ dish: d, variant: v, picks: ch.picks, extra: ch.extra, unit: unit, key: d.id + '|' + v.id, price: unit + ch.extra, bogo: d.bogo });
    });
  });
  return out;
}

/** All minimal ways to get at least the wanted amounts: lists of option numbers (repeats = quantity). */
function minimalCovers(options, want) {
  var amounts = options.map(function (o) { return want.map(function (w) { return o.variant.provides[w.key] || 0; }); });
  var need = want.map(function (w) { return w.qty; });
  var have = need.map(function () { return 0; });
  var seen = Object.create(null), out = [], chosen = [];
  function minimal() {
    return chosen.every(function (i) {
      return amounts[i].some(function (a, k) { return a > 0 && have[k] - a < need[k]; });
    });
  }
  // fill the canons one after the other; inside one canon the option numbers never go down
  function fill(k, from) {
    if (out.length >= 4000) return;
    while (k < need.length && have[k] >= need[k]) { k++; from = 0; }
    if (k === need.length) {
      if (!minimal()) return;
      var sig = chosen.slice().sort(function (a, b) { return a - b; }).join(',');
      if (!seen[sig]) { seen[sig] = 1; out.push(chosen.slice()); }
      return;
    }
    for (var i = from; i < options.length; i++) {
      if (!amounts[i][k]) continue;
      chosen.push(i);
      for (var a = 0; a < have.length; a++) have[a] += amounts[i][a];
      fill(k, i);
      for (var b = 0; b < have.length; b++) have[b] -= amounts[i][b];
      chosen.pop();
    }
  }
  fill(0, 0);
  return out;
}

/* Reaching a minimum. Dishes over what was asked, and optional extras, can be worth their price when they unlock a
 * coupon or take a fee away. Which sums they can add is kept as a bit set (a BigInt, one bit a rupee). */

/** The ways to take optional extras on one unit of a dish: [{ sum, picks }], the empty one first. */
function extraSets(dish) {
  var sets = [{ sum: 0, picks: [] }];
  dish.groups.forEach(function (g) {
    if (g.required) return;
    var own = [{ sum: 0, picks: [] }];
    g.choices.forEach(function (ch) {
      own.slice().forEach(function (x) {
        if (x.picks.length < g.max) own.push({ sum: x.sum + ch.price, picks: x.picks.concat(g.id + ':' + ch.id) });
      });
    });
    var next = [];
    sets.forEach(function (x) { own.forEach(function (y) { next.push({ sum: x.sum + y.sum, picks: x.picks.concat(y.picks) }); }); });
    sets = next;
  });
  return sets;
}

/** Every dish that could be added, with and without extras, one for each price. */
function fillerChoices(all) {
  var byPrice = new Map();
  all.forEach(function (o) {
    extraSets(o.dish).forEach(function (x) {
      var price = o.price + x.sum;
      if (!byPrice.has(price)) byPrice.set(price, { option: o, picks: x.picks, sum: x.sum, price: price });
    });
  });
  return Array.from(byPrice.values());
}

var bit = function (paise) { return BigInt(paise / 100); };
/** The smallest reachable sum that is at least gap, in paise, or -1. */
function firstFrom(set, gap) {
  var from = Math.ceil(gap / 100), rest = set >> BigInt(from);
  return rest ? (from + (rest & -rest).toString(2).length - 1) * 100 : -1;
}
function has(set, paise) { return paise >= 0 && ((set >> bit(paise)) & BigInt(1)) === BigInt(1); }

/**
 * The cheapest ways to add at least gap to a cover with 0, 1 or 2 more dishes plus extras.
 * stages[i] = sums the extras of the first i cover units can make; reach[k] = sums with k added dishes.
 */
function fillsFor(gap, units, stages, reach, fillers) {
  var out = [];
  reach.forEach(function (set, k) {
    var sum = firstFrom(set, gap);
    if (sum < 0) return;
    var added = [], rest = sum, n, i;
    for (n = k; n > 0; n--) {
      for (i = 0; i < fillers.length; i++) {
        if (has(reach[n - 1], rest - fillers[i].price)) { added.push(fillers[i]); rest -= fillers[i].price; break; }
      }
    }
    var extras = [];
    for (i = units.length - 1; i >= 0; i--) {
      var sets = units[i];
      for (n = 0; n < sets.length; n++) if (has(stages[i], rest - sets[n].sum)) { extras[i] = sets[n]; rest -= sets[n].sum; break; }
    }
    out.push({ extras: extras, added: added });
  });
  return out;
}

/** The cheapest order at one listing, or null if it cannot serve the wish. */
function bestAt(listing, areaId, c, want, vegOnly) {
  var all = orderable(listing, c, vegOnly);
  var options = all.filter(function (o) { return want.some(function (w) { return o.variant.provides[w.key]; }); });
  if (!want.every(function (w) { return options.some(function (o) { return o.variant.provides[w.key]; }); })) return null;
  var deal = dealFor(listing, areaId, c);
  // coupons that nothing but the amount could refuse
  var usable = deal.coupons.filter(function (cp) { return !couponRefusal(cp, { listing: listing, c: c, dishes: 1e12, firstUsed: deal.firstUsed, stockUsed: deal.stockUsed(cp) }); });
  var steps = usable.map(function (cp) { return cp.min; }).concat([deal.charges.smallBelow, deal.charges.freeAbove]);
  steps = steps.filter(function (v, i) { return v && steps.indexOf(v) === i; });
  var fillers = fillerChoices(all);
  var reachCache = new Map();
  var best = null;

  function weigh(picked, base) {
    var items = picked.map(function (u) { return { key: u.o.key, qty: 1, unit: u.o.unit, extra: u.o.extra + u.sum, bogo: u.o.bogo }; });
    var sums = sumItems(items);
    for (var k = -1; k < usable.length; k++) {
      var cp = k < 0 ? null : usable[k];
      if (cp && sums.dishes < cp.min) continue;
      var bill = billWith(items, sums, deal, cp);
      if (!best || bill.total < best.total || (bill.total === best.total && picked.length < best.picked.length)) {
        best = { total: bill.total, picked: picked, base: base, code: bill.coupon };
      }
    }
  }

  minimalCovers(options, want).forEach(function (cover) {
    var base = cover.map(function (i) { return options[i]; });
    var plainUnits = base.map(function (o) { return { o: o, picks: [], sum: 0 }; });
    weigh(plainUnits, base.length);
    var baseDishes = base.reduce(function (s, o) { return s + o.price; }, 0);
    var gaps = steps.map(function (t) { return t - baseDishes; }).filter(function (g, i, a) { return g > 0 && a.indexOf(g) === i; });
    if (!gaps.length) return;
    var units = base.map(function (o) { return extraSets(o.dish); });
    var stages = [BigInt(1)];
    units.forEach(function (sets) {
      var prev = stages[stages.length - 1];
      stages.push(sets.reduce(function (all, x) { return all | (prev << bit(x.sum)); }, BigInt(0)));
    });
    var none = stages[units.length], key = none.toString(36), reach = reachCache.get(key);
    if (!reach) {
      reach = [none];
      for (var n = 0; n < 2; n++) reach.push(fillers.reduce(function (acc, f) { return acc | (reach[n] << bit(f.price)); }, BigInt(0)));
      reachCache.set(key, reach);
    }
    gaps.forEach(function (gap) {
      fillsFor(gap, units, stages, reach, fillers).forEach(function (fill) {
        var picked = base.map(function (o, i) { var x = fill.extras[i]; return { o: o, picks: x ? x.picks : [], sum: x ? x.sum : 0 }; })
          .concat(fill.added.map(function (f) { return { o: f.option, picks: f.picks, sum: f.sum }; }));
        weigh(picked, base.length);
      });
    });
  });
  if (!best) return null;

  // gather equal dishes into lines, then let the shop's own bill function have the last word
  var lines = [];
  best.picked.forEach(function (u, n) {
    var filler = n >= best.base, key = u.o.key + '|' + u.picks.join() + '|' + filler;
    var line = lines.filter(function (l) { return l.key === key; })[0];
    if (line) line.qty++;
    else lines.push({ key: key, option: u.o, picks: u.o.picks.concat(u.picks), extra: u.o.extra + u.sum, boosted: u.sum > 0, qty: 1, filler: filler });
  });
  var items = lines.map(function (l) { return { key: l.option.key, qty: l.qty, unit: l.option.unit, extra: l.extra, bogo: l.option.bogo }; });
  var bill = makeBill(items, deal, best.code);
  return { listing: listing, lines: lines, bill: bill, code: best.code, minutes: minutesFor(listing, areaId, c) };
}

/** q = { area, want: [{key,qty}], rating, minutes, veg }. All shops, cheapest first, one entry a listing. */
function rankOrders(q, c) {
  var out = [];
  SHOPS.forEach(function (shop) {
    LISTINGS[shop.id].forEach(function (l) {
      if (l.rating < q.rating || !isOpen(l, c) || !deliversTo(l, q.area)) return;
      if (q.minutes && minutesFor(l, q.area, c) > q.minutes) return;
      var r = bestAt(l, q.area, c, q.want, q.veg);
      if (r) out.push(r);
    });
  });
  out.sort(function (a, b) { return a.bill.total - b.bill.total || a.minutes - b.minutes || b.listing.rating - a.listing.rating || (a.listing.shop < b.listing.shop ? -1 : 1); });
  return out;
}

function describeOrder(r, c) {
  var l = r.listing, shop = SHOP_BY_ID[l.shop];
  var cp = r.bill.coupon ? couponByCode(l.shop, r.bill.coupon, c) : null;
  var sizeLabel = function (o, picks) { return [o.variant.label].concat(picks.map(function (p) {
    var g = o.dish.groups.filter(function (x) { return x.id === p.split(':')[0]; })[0];
    return g.choices.filter(function (x) { return x.id === p.split(':')[1]; })[0].name;
  })).filter(Boolean).join(', '); };
  return {
    shop: l.shop, shopName: shop.name, host: shop.host, restaurant: l.name, restaurantId: l.id, rating: l.rating, minutes: r.minutes,
    dishes: r.lines.map(function (x) {
      return { dishId: x.option.dish.id, name: x.option.dish.name, size: x.option.variant.id, options: x.picks,
        label: sizeLabel(x.option, x.picks), qty: x.qty, price: x.option.unit + x.extra, addedToReachAMinimum: x.filler,
        extrasAddedToReachAMinimum: x.boosted };
    }),
    coupon: cp ? { code: cp.code, how: cp.auto ? 'applies by itself' : cp.banner ? 'type it (only the banner shows it)' : 'type it' } : null,
    bill: billLines(r.bill), total: r.bill.total, totalText: rupees(r.bill.total)
  };
}

/** Why one order is worse than the best, in sentences. */
function whyWorse(r, best) {
  var out = [rupees(r.bill.total - best.bill.total) + ' more in total.'];
  [['dishes', 'The dishes cost'], ['packing', 'Packing is'], ['delivery', 'Delivery is'], ['small', 'The small-order fee is'],
    ['busy', 'The busy-hour fee is'], ['rain', 'The rain fee is'], ['platform', 'The platform fee is'], ['discount', 'The discount is']]
    .forEach(function (f) {
      var a = r.bill[f[0]], b = best.bill[f[0]];
      var worse = f[0] === 'discount' ? a < b : a > b;
      if (worse) out.push(f[1] + ' ' + rupees(a) + ' against ' + rupees(b) + '.');
    });
  if (out.length === 1) out.push(r.bill.total === best.bill.total ? 'Same price, but slower or rated lower.' : 'Small differences in tax.');
  return out;
}

/** The answer to a question at a moment. */
function bestAnswer(q, now) {
  var c = clock(now);
  var ranked = rankOrders(q, c);
  return {
    at: isoText(now), area: q.area, want: q.want, rating: q.rating, minutes: q.minutes, veg: q.veg,
    newCustomerIn: SHOPS.filter(function (s) { return !firstOrderUsed(s.id); }).map(function (s) { return s.id; }),
    candidates: ranked.length,
    best: ranked[0] ? describeOrder(ranked[0], c) : null,
    next: ranked.slice(1, 3).map(function (r) { var d = describeOrder(r, c); d.whyWorse = whyWorse(r, ranked[0]); return d; })
  };
}

/** How the best order changes over the hours that follow, looked at in every ten-minute slot. */
function timeline(q, now, hours) {
  var out = [], last = null;
  var end = now + hours * 3600000;
  for (var t = now; t < end; t = (Math.floor((t + IST_MS) / SLOT_MS) + 1) * SLOT_MS - IST_MS) {
    var c = clock(t), top = rankOrders(q, c)[0];
    var d = top ? describeOrder(top, c) : null;
    var key = d ? [d.shop, d.restaurantId, d.total, d.coupon && d.coupon.code, d.dishes.map(function (x) { return x.dishId + x.size + x.options.join('+') + '*' + x.qty; }).join()].join('|') : 'none';
    if (key === last) continue;
    last = key;
    out.push({ from: isoText(t), time: timeText(t), shop: d && d.shop, restaurant: d && d.restaurant, restaurantId: d && d.restaurantId,
      dishes: d && d.dishes.map(function (x) { return x.qty + ' × ' + x.name + (x.label ? ' (' + x.label + ')' : ''); }),
      coupon: d && d.coupon && d.coupon.code, minutes: d && d.minutes, total: d && d.total, totalText: d && d.totalText });
  }
  return { from: isoText(now), hours: hours, area: q.area, want: q.want, rating: q.rating, minutes: q.minutes, veg: q.veg,
    changes: Math.max(0, out.length - 1), steps: out };
}
