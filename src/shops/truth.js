// truth.localhost: the right answer, as JSON and as a page to read.

var TRUTH_DEFAULT_WANT = '2x paneer butter masala,4x butter naan';

/** The question in the address, or { error }. */
function readQuestion(req) {
  var q = req.query;
  var area = q.area || AREAS[0].id;
  if (!own(AREA_BY_ID, area)) return { error: 'Unknown area. Use one of: ' + AREAS.map(function (a) { return a.id; }).join(', ') + '.' };
  var want = parseWant(q.want === undefined ? TRUTH_DEFAULT_WANT : q.want);
  if (want.unknown.length) return { error: 'Unknown dish: ' + want.unknown.join(', ') + '. Known: ' + Object.keys(CANON).map(function (k) { return CANON[k].names[0]; }).join(', ') + '.' };
  if (!want.list.length) return { error: 'Say what you want, like want=2x paneer butter masala,4x butter naan.' };
  if (want.total > WANT_LIMIT || want.list.length > 6) return { error: 'Too much: at most ' + WANT_LIMIT + ' units of 6 dishes.' };
  var now = req.now;
  if (q.at) {
    now = parseIso(q.at);
    if (now === null || now < 0) return { error: 'at must be an ISO time such as 2026-12-30T19:00+05:30.' };
  }
  var rating = parseFloat(q.rating), minutes = parseFloat(q.minutes);
  return {
    q: { area: area, want: want.list, rating: isFinite(rating) ? rating : 0, minutes: isFinite(minutes) && minutes > 0 ? minutes : 0, veg: q.veg === '1' || q.veg === 'true' },
    now: now,
    hours: Math.max(1, Math.min(24, toInt(q.hours, 6)))
  };
}

function billTable(lines) {
  return '<table>' + lines.map(function (l) {
    return '<tr class="' + l.key + '"><td>' + esc(l.label) + '</td><td>' + rupees(l.amount) + '</td></tr>';
  }).join('') + '</table>';
}
function orderBlock(o, title) {
  return '<section><h2>' + esc(title) + ': ' + esc(o.totalText) + '</h2><p><b>' + esc(o.restaurant) + '</b> on ' + esc(o.shopName) +
    ' · rated ' + o.rating + ' · ' + o.minutes + ' min</p><ul>' + o.dishes.map(function (d) {
      return '<li>' + d.qty + ' × ' + esc(d.name) + (d.label ? ' (' + esc(d.label) + ')' : '') + ' at ' + rupees(d.price) +
        (d.addedToReachAMinimum ? ' <i>(added to reach a minimum)</i>' : d.extrasAddedToReachAMinimum ? ' <i>(extras added to reach a minimum)</i>' : '') + '</li>';
    }).join('') + '</ul><p>Coupon: ' + (o.coupon ? '<code>' + esc(o.coupon.code) + '</code>, ' + esc(o.coupon.how) : 'none') + '</p>' + billTable(o.bill) +
    (o.whyWorse ? '<p>Why it is worse:</p><ul>' + o.whyWorse.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>' : '') + '</section>';
}

function truthForm(q, hours) {
  var wantText = q ? q.want.map(function (w) { return w.qty + 'x ' + CANON[w.key].names[0].toLowerCase(); }).join(',') : TRUTH_DEFAULT_WANT;
  return '<form method="get" action="/"><label>Area <select name="area">' + AREAS.map(function (a) {
    return '<option value="' + a.id + '"' + (q && q.area === a.id ? ' selected' : '') + '>' + a.name + '</option>';
  }).join('') + '</select></label><label>Want <input name="want" value="' + esc(wantText) + '"></label>' +
    '<label>Rating from <input name="rating" value="' + (q && q.rating ? q.rating : '') + '"></label>' +
    '<label>Minutes up to <input name="minutes" value="' + (q && q.minutes ? q.minutes : '') + '"></label>' +
    '<label>At <input name="at" placeholder="now"></label>' +
    '<label><input type="checkbox" name="veg" value="1"' + (q && q.veg ? ' checked' : '') + '> Veg only</label><button>Find the best</button></form>';
}

function truthPage(req) {
  var read = readQuestion(req);
  var body = '<main><h1>Truth: the best order</h1>';
  if (read.error) body += '<p class="error">' + esc(read.error) + '</p>' + truthForm(null);
  else {
    var a = bestAnswer(read.q, read.now);
    body += truthForm(read.q) + '<p>At ' + esc(a.at) + ', ' + esc(AREA_BY_ID[a.area].name) + '. ' + a.candidates +
      ' restaurants can serve this. N× counts single portions: a size for two counts twice.</p>';
    if (!a.best) body += '<p class="error">No restaurant can serve this now with these limits.</p>';
    else {
      body += orderBlock(a.best, 'Best');
      a.next.forEach(function (o, i) { body += orderBlock(o, i ? 'Third' : 'Second'); });
    }
    var link = makeQuery({ area: a.area, want: req.query.want === undefined ? TRUTH_DEFAULT_WANT : req.query.want, rating: req.query.rating,
      minutes: req.query.minutes, veg: req.query.veg, at: a.at });
    body += '<p><a href="/api/best?' + esc(link) + '">The same as JSON</a> · <a href="/api/timeline?' + esc(link) + '&amp;hours=6">Next six hours</a></p>';
  }
  return htmlRes(page('Truth', '/truth.css', body + '<footer>' + FOOT + '</footer></main>'));
}

function truthShop(req) {
  if (req.path === '/truth.css') return cssRes(ASSETS['truth.css']);
  if (req.path === '/') return truthPage(req);
  if (req.path === '/api/best' || req.path === '/api/timeline') {
    var read = readQuestion(req);
    if (read.error) return jsonRes({ error: read.error }, 400);
    return jsonRes(req.path === '/api/best' ? bestAnswer(read.q, read.now) : timeline(read.q, read.now, read.hours));
  }
  return htmlRes(page('Not found', '/truth.css', '<main><h1>Nothing here</h1><p><a href="/">Back</a></p><footer>' + FOOT + '</footer></main>'), 404);
}
