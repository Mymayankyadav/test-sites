// Writes the pages of the sites: node pages.mjs [base] [server]. Every address of a shop is a file of its own, so that opening one directly works.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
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
const plain = (title, body) => '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + head + '<title>' + title + '</title><style>body{max-width:560px;margin:0 auto;padding:24px;font:17px/1.6 system-ui,sans-serif;color:#22252b;background:#fdfcfa}a{color:#1b4f8a}li{margin:10px 0}</style></head><body>' + body + '</body></html>';
put('index.html', plain('Made-up websites', '<h1>Made-up websites</h1><p>For trying a browser. Nothing here is real: nothing is sold, nobody is paid, and no real name or password belongs here.</p><ul><li><a href="' + BASE + '/dabbadash/">Dabba Dash</a>: a food shop with accounts, offers that change and orders</li><li><a href="' + BASE + '/postbox/">Postbox</a>: the made-up mail in which its codes arrive</li></ul>'));
put('404.html', plain('Not here', '<h1>There is no such page</h1><p><a href="' + BASE + '/">All made-up websites</a></p>'));
put('.nojekyll', '');
console.log(count + ' files for ' + BASE + ', server ' + API);
