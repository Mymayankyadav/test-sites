// Reading requests and writing responses.

function readRequest(raw) {
  raw = raw || {};
  var headers = {};
  var h = raw.headers || {};
  Object.keys(h).forEach(function (k) { headers[k.toLowerCase()] = String(h[k]); });
  var full = String(raw.path || '/');
  var cut = full.indexOf('?');
  var path = (cut < 0 ? full : full.slice(0, cut)).split('#')[0] || '/';
  var cookies = {};
  String(headers.cookie || '').split(';').forEach(function (p) {
    var i = p.indexOf('=');
    if (i > 0) cookies[p.slice(0, i).trim()] = p.slice(i + 1).trim();
  });
  var body = typeof raw.body === 'string' ? raw.body.slice(0, 20000) : '';
  return {
    method: String(raw.method || 'GET').toUpperCase(),
    host: String(raw.host || headers.host || '').toLowerCase().replace(/:\d+$/, ''),
    path: path, parts: path.split('/').filter(Boolean).map(decodePart),
    query: parseQuery(cut < 0 ? '' : full.slice(cut + 1).split('#')[0]),
    headers: headers, cookies: cookies, body: body, now: clock(raw.now).now,
    chance: typeof raw.chance === 'number' && raw.chance >= 0 && raw.chance < 1 ? raw.chance : roll('chance', path, body, raw.now)
  };
}

/** The body as an object, from JSON or from a form. */
function bodyOf(req) {
  if (/json/.test(req.headers['content-type'] || '') || /^\s*\{/.test(req.body)) {
    try { var v = JSON.parse(req.body); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; }
  }
  return parseQuery(req.body);
}

function respond(status, type, body, extra) {
  var headers = { 'content-type': type, 'cache-control': 'no-store' };
  for (var k in extra) headers[k] = extra[k];
  return { status: status, headers: headers, body: body };
}
function htmlRes(body, status) { return respond(status || 200, 'text/html; charset=utf-8', body); }
function jsonRes(data, status) { return respond(status || 200, 'application/json; charset=utf-8', JSON.stringify(data)); }
function redirect(to) { return respond(303, 'text/plain', '', { location: to }); }
function svgRes(body) { return respond(200, 'image/svg+xml', body); }
function cssRes(body) { return respond(200, 'text/css; charset=utf-8', body); }
function jsRes(body) { return respond(200, 'text/javascript; charset=utf-8', body); }

var FOOT = 'A made-up shop for tests. Nothing is ordered or paid here.';

function page(title, cssPath, body, head) {
  return '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + esc(title) + '</title><link rel="icon" href="data:,">' +
    '<link rel="stylesheet" href="' + cssPath + '">' + (head || '') + '</head><body>' + body + '</body></html>';
}
