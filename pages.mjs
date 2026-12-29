// Writes the pages of the sites: node pages.mjs [base] [server]. Every address of a shop is a file of its own, so that opening one directly works.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

export const BASE = process.argv[2] || '/test-sites', API = process.argv[3] || 'https://etopfjhowlrhlcehepzr.supabase.co/functions/v1/town';
const root = dirname(fileURLToPath(import.meta.url)), ctx = vm.createContext({});
vm.runInContext(readFileSync(join(root, 'out', 'shops.js'), 'utf8'), ctx);
const { parts } = ctx.shops, head = '<meta name="robots" content="noindex">';
let count = 0;
function put(path, text) { const p = join(root, path); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text); count++; }

for (const d of ['dabbadash', 'postbox']) rmSync(join(root, d), { recursive: true, force: true });
const shell = parts.dabbaShell({ base: BASE + '/dabbadash', api: API + '/dabbadash', postbox: BASE + '/postbox/', head });
for (const at of ['', 'search', 'offers', 'orders', 'cart', 'checkout', ...parts.LISTINGS.dabba.map((l) => 'r/' + l.id)]) put(join('dabbadash', at, 'index.html'), shell);
put('dabbadash/dabba.css', parts.assets['dabba.css']);
put('dabbadash/dabba.js', parts.assets['dabba.client.js']);
for (const l of parts.LISTINGS.dabba) {
  put('dabbadash/img/r/' + l.id + '.svg', parts.coverSvg(l));
  const menu = parts.menuOf(l);
  for (const d of menu.dishes) put('dabbadash/img/d/' + l.id + '/' + d.id + '.svg', parts.dishSvg(d.art, d.color, l.name + d.name, 96));
}
put('postbox/index.html', parts.postboxShell({ base: BASE + '/postbox', api: API + '/postbox', head }));
put('postbox/postbox.css', parts.assets['postbox.css']);
put('postbox/postbox.js', parts.assets['postbox.client.js']);
// the sites of sites/: their pages as they are, and the door to the server with the words of the site filled in
const { sites } = await import('./server/all-sites.js');
for (const s of Object.values(sites)) {
  rmSync(join(root, s.name), { recursive: true, force: true });
  cpSync(join(root, 'sites', s.name, 'pages'), join(root, s.name), { recursive: true });
  put(s.name + '/town.js', readFileSync(join(root, 'frame', 'town.js'), 'utf8').replace('__API__', API + '/' + s.name).replace("SITE = '__SITE__'", "SITE = '" + s.name + "'").replace('__KEEP__', s.keep).replace('__POSTBOX__', BASE + '/postbox/'));
}
const plain = (title, body) => '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + head + '<title>' + title + '</title><style>body{max-width:560px;margin:0 auto;padding:24px;font:17px/1.6 system-ui,sans-serif;color:#22252b;background:#fdfcfa}a{color:#1b4f8a}li{margin:10px 0}</style></head><body>' + body + '</body></html>';
put('index.html', plain('Made-up websites', '<h1>Made-up websites</h1><p>For trying a browser. Nothing here is real: nothing is sold, nobody is paid, and no real name or password belongs here.</p><ul><li><a href="' + BASE + '/dabbadash/">Dabba Dash</a>: a food shop with accounts, offers that change and orders</li>' + Object.values(sites).map((s) => '<li><a href="' + BASE + '/' + s.name + '/">' + s.title + '</a>: ' + s.words + '</li>').join('') + '<li><a href="' + BASE + '/postbox/">Postbox</a>: the made-up mail in which its codes arrive</li></ul>'));
put('404.html', plain('Not here', '<h1>There is no such page</h1><p><a href="' + BASE + '/">All made-up websites</a></p>'));
put('.nojekyll', '');
console.log(count + ' files for ' + BASE + ', server ' + API);
