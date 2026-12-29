// THE ONE PLACE where a bill is worked out. Cart, checkout, order and truth all come here.
// All money is in paise, whole numbers.
//
// items = [{ key: "d3|v1", qty, unit (price of the size now), extra (price of extras), bogo }]
// deal  = { listing, c, charges, coupons, firstUsed, stockUsed(cp) }

function sumItems(items) {
  var dishes = 0, units = 0;
  for (var i = 0; i < items.length; i++) {
    dishes += (items[i].unit + items[i].extra) * items[i].qty;
    units += items[i].qty;
  }
  return { dishes: dishes, units: units };
}

/** What a coupon takes off, if nothing refuses it. */
function couponValue(cp, items, dishes, delivery) {
  if (cp.kind === 'percent') return Math.min(cp.cap, Math.round(dishes * cp.pct / 100));
  if (cp.kind === 'flat') return Math.min(cp.off, dishes);
  if (cp.kind === 'freedel') return delivery;
  var count = {}, price = {}, off = 0;
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    if (!it.bogo) continue;
    count[it.key] = (count[it.key] || 0) + it.qty;
    price[it.key] = it.unit;
  }
  for (var k in count) off += Math.floor(count[k] / 2) * price[k];
  return off;
}

/** The bill with this coupon (or none). The coupon is taken as allowed. */
function billWith(items, sums, deal, cp) {
  var ch = deal.charges;
  var dishes = sums.dishes;
  var packing = ch.packing * sums.units;
  var delivery = ch.freeAbove && dishes >= ch.freeAbove ? 0 : ch.delivery;
  var small = dishes < ch.smallBelow ? ch.small : 0;
  var discount = cp ? couponValue(cp, items, dishes, delivery) : 0;
  var offFood = cp && cp.kind !== 'freedel' ? discount : 0;
  var gst = Math.round((dishes + packing - offFood) * 5 / 100);
  return {
    dishes: dishes, packing: packing, delivery: delivery, small: small, busy: ch.busy, rain: ch.rain, platform: ch.platform,
    gst: gst, discount: discount, coupon: cp ? cp.code : '',
    total: dishes + packing + delivery + small + ch.busy + ch.rain + ch.platform + gst - discount
  };
}

function refusalFor(cp, sums, deal) {
  return couponRefusal(cp, { listing: deal.listing, c: deal.c, dishes: sums.dishes, firstUsed: deal.firstUsed, stockUsed: deal.stockUsed(cp) });
}

/**
 * The bill of a cart. With no code (or a code that is refused) the best coupon that applies by itself is taken.
 * A typed code that is valid is kept, even when the automatic one would give more.
 */
function makeBill(items, deal, code) {
  var sums = sumItems(items);
  var chosen = null, refusal = '', auto = false;
  if (code) {
    var typed = null;
    for (var i = 0; i < deal.coupons.length; i++) if (deal.coupons[i].code === code) typed = deal.coupons[i];
    refusal = typed ? refusalFor(typed, sums, deal) : 'There is no coupon called ' + code + '.';
    if (!refusal) chosen = typed;
  }
  var bill = billWith(items, sums, deal, chosen);
  if (!chosen) {
    for (var j = 0; j < deal.coupons.length; j++) {
      var cp = deal.coupons[j];
      if (!cp.auto || refusalFor(cp, sums, deal)) continue;
      var other = billWith(items, sums, deal, cp);
      if (other.total < bill.total) { bill = other; auto = true; }
    }
  }
  bill.auto = auto;
  bill.refusal = refusal;
  return bill;
}

var BILL_LABELS = [['dishes', 'Dishes'], ['packing', 'Packing'], ['delivery', 'Delivery'], ['small', 'Small-order fee'],
  ['busy', 'Busy-hour fee'], ['rain', 'Rain fee'], ['platform', 'Platform fee'], ['gst', 'GST 5%'], ['discount', 'Discount']];

/** The bill as lines for showing; the discount is negative, the total comes last. */
function billLines(bill) {
  var out = [];
  BILL_LABELS.forEach(function (l) {
    var v = bill[l[0]];
    if (!v && l[0] !== 'dishes' && l[0] !== 'delivery') return;
    var label = l[0] === 'discount' ? 'Discount (' + bill.coupon + ')' : l[1];
    out.push({ key: l[0], label: label, amount: l[0] === 'discount' ? -v : v });
  });
  out.push({ key: 'total', label: 'Total', amount: bill.total });
  return out;
}
