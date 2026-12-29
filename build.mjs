// Puts everything into one classic script, out/shops.js.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, 'src');
const ORDER = [
  'core/util.js', 'data/places.js', 'data/dishes.js',
  'engine/catalog.js', 'engine/coupons.js', 'engine/bill.js', 'engine/store.js', 'engine/people.js', 'engine/browse.js', 'engine/best.js',
  'web/http.js', 'web/art.js', 'web/session.js',
  'shops/truth.js', 'shops/thali.js', 'shops/dabba.js', 'shops/rocket.js', 'shops/postbox.js',
  'main.js'
];

const assets = {};
for (const name of readdirSync(join(src, 'assets')).sort()) assets[name] = readFileSync(join(src, 'assets', name), 'utf8');

let out = '// Three made-up food shops and their backend. Built by build.mjs; edit the files in src/.\n' +
  '(function () {\n"use strict";\nvar ASSETS = ' + JSON.stringify(assets) + ';\n';
for (const file of ORDER) {
  if (!existsSync(join(src, file))) continue;
  out += '\n// ---- ' + file + ' ----\n' + readFileSync(join(src, file), 'utf8');
}
// the parts, for the tests
out += '\nglobalThis.shops.parts = { LISTINGS: LISTINGS, KITCHENS: KITCHENS, AREAS: AREAS, CANON: CANON, clock: clock, menuOf: menuOf,' +
  ' makeBill: makeBill, billWith: billWith, sumItems: sumItems, couponsAt: couponsAt, couponRefusal: couponRefusal, chargesFor: chargesFor,' +
  ' deliversTo: deliversTo, isOpen: isOpen, isSoldOut: isSoldOut, priceNow: priceNow, minutesFor: minutesFor, parseIso: parseIso, rupees: rupees,' +
  ' rankOrders: rankOrders, dealFor: dealFor, orderable: orderable,' +
  ' dabbaShell: dbShell, postboxShell: postboxShell, coverSvg: coverSvg, dishSvg: dishSvg, listingOf: listingOf, assets: ASSETS, dateText: dateText, nameKey: nameKey,' +
  ' resetState: function () { state = freshState(); } };\n})();\n';

mkdirSync(join(root, 'out'), { recursive: true });
writeFileSync(join(root, 'out', 'shops.js'), out);
const names = readdirSync(join(root, 'sites')).filter((n) => existsSync(join(root, 'sites', n, 'site.js'))).sort();
writeFileSync(join(root, 'server', 'all-sites.js'), '// Written by build.mjs: every site in sites/.\n' + names.map((n) => 'import ' + n + " from '../sites/" + n + "/site.js';\n").join('') + 'export const sites = { ' + names.join(', ') + ' };\n');
console.log('sites: ' + names.join(', '));
console.log('out/shops.js', Buffer.byteLength(out), 'bytes');
