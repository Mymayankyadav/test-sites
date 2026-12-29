// Tries one site of sites/: node try.mjs <name>. First its form, then its own test.mjs with a real browser (Playwright, or any Chromium through CHROME=/path/to/chrome).
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, extname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const root = dirname(fileURLToPath(import.meta.url)), name = process.argv[2], home = join(root, 'sites', name || '');
if (!name || !existsSync(join(home, 'site.js'))) { console.log('node try.mjs <name>, one of: ' + readdirSync(join(root, 'sites')).join(', ')); process.exit(2); }
let right = 0, wrong = 0; const check = (ok, what) => { if (ok) right++; else { wrong++; console.log('  WRONG: ' + what); } };
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const site = (await import('./sites/' + name + '/site.js')).default, files = walk(join(home, 'pages'));
check(/^[a-z]{3,20}$/.test(name) && site.name === name, 'the folder and "name" are the same, small letters only'); check(site.title && site.words && ['local', 'tab', 'cookie'].includes(site.keep), 'title, words and keep are given');
check(typeof site.call === 'function' && existsSync(join(home, 'NOTES.md')), 'call() and NOTES.md are there'); check(files.reduce((n, f) => n + statSync(f).size, 0) < 6e6, 'all pages together are under 6 MB');
for (const f of files.filter((f) => ['.html', '.js', '.css'].includes(extname(f)))) {
  const t = readFileSync(f, 'utf8'), at = relative(home, f);
  check(!/(?:href|src|action)=["']\//.test(t), at + ': addresses begin without a slash, so the site works in any folder');
  check(!/(?:src|href)=["'](?:https?:)?\/\/(?!www\.w3\.org)/.test(t) && !/@import|url\(["']?https?:/.test(t), at + ': everything comes from the site itself');
  if (extname(f) === '.html') { check(/name="viewport"/.test(t) && /noindex/.test(t) && /<title>[^<]+</.test(t), at + ': viewport, noindex and a title'); check(/made-up/i.test(t), at + ': says that the site is made up'); check(!/type=["']password/i.test(t), at + ': no password field'); }
}
const src = readFileSync(join(home, 'site.js'), 'utf8'); check(!/Date\.now|Math\.random|fetch\(|new Date\(\)/.test(src), 'site.js takes the time from now and chance from random()');
if (existsSync(join(home, 'feed.json'))) {
  const feed = JSON.parse(readFileSync(join(home, 'feed.json'), 'utf8')), known = new Set([...Object.keys(site.rules || {}), 'minutes', 'idle', 'slow', 'down', 'ahead']);
  check(Array.isArray(feed) && feed.every((f) => /^20\d\d-\d\d-\d\d \d\d:\d\d$/.test(f.at) && f.rules && f.why), 'feed.json: each step has at ("2026-12-30 17:20"), rules and why');
  check(feed.every((f) => Object.keys(f.rules).every((k) => known.has(k))), 'feed.json: uses only rules the site has');
}
process.argv.splice(2, 9, '/test-sites', '/town'); await import('./build.mjs'); await import('./pages.mjs');
const { startPreview } = await import('./preview.mjs'), port = 8200 + Math.floor(Math.random() * 700), { server, store } = await startPreview(port), base = 'http://127.0.0.1:' + port + '/test-sites/' + name + '/';
let playwright = null; try { playwright = createRequire(import.meta.url)('playwright'); } catch { console.log('  no Playwright here: only the form was looked at'); }
if (playwright && existsSync(join(home, 'test.mjs'))) {
  const browser = await playwright.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {}), faults = [];
  const open = async (path = '') => { const c = await browser.newContext({ ...playwright.devices['Pixel 7'], locale: 'en-IN', acceptDownloads: true }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => faults.push(String(e))); await p.goto(base + path); return p; };
  const code = async (who) => { for (let i = 0; i < 40; i++) { const m = (await store.post(who)).find((x) => x.from === site.title && /\b\d{6}\b/.test(x.words)); if (m) return /\b\d{6}\b/.exec(m.words)[0]; await new Promise((r) => setTimeout(r, 100)); } throw new Error('no code came for ' + who); };
  const signIn = async (p, who) => { const r = await p.evaluate((n) => town.askCode(n), who); if (r.error) throw new Error(r.error); const d = await p.evaluate((c) => town.giveCode(c), await code(who)); if (!d.ok) throw new Error(d.error); return d; };
  try { await (await import('./sites/' + name + '/test.mjs')).default({ open, code, signIn, check, base, browser, post: (who) => store.post(who), rules: async (r) => { store.t.rules[name] = r; } }); } catch (e) { wrong++; console.log('  STOPPED: ' + String(e.stack || e).slice(0, 900)); }
  check(!faults.length, 'no fault on a page: ' + faults[0]); await browser.close();
} else check(existsSync(join(home, 'test.mjs')), 'test.mjs is there');
server.close(); console.log(name + ': ' + right + ' of ' + (right + wrong) + ' right'); process.exit(wrong ? 1 : 0);
