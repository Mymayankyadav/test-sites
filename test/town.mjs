// Two people's browsers on the internet side, by hand: node test/town.mjs [address of the pages]. Without an address it starts the preview.
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const given = process.argv[2]; let stop = () => {};
const base = given || 'http://127.0.0.1:8098/test-sites/';
let store = null;
// the shops are asked at half past seven in the evening, whatever time it is (on the internet: town.rules, site '*')
const minute = Math.floor((Date.now() + 19800000) / 60000) % 1440, evening = { ahead: 1170 - minute };
if (!given) { const p = await (await import('../preview.mjs')).startPreview(8098); store = p.store; store.t.rules['*'] = evening; stop = () => p.server.close(); }
let right = 0, wrong = 0; const check = (ok, what) => { if (ok) right++; else { wrong++; console.log('  WRONG: ' + what); } };
const name = 'tester ' + Math.random().toString(36).slice(2, 7).replace(/[0-9]/g, 'x'), browser = await chromium.launch(), faults = [];
const person = async () => { const c = await browser.newContext({ ...devices['Pixel 7'], locale: 'en-IN' }); const p = await c.newPage(); p.on('pageerror', (e) => faults.push(String(e))); p.setDefaultTimeout(9000); return { c, p }; };
const has = (p, t) => p.getByText(t).first().waitFor().then(() => true, () => false);
const signIn = async ({ c, p }) => {
  await p.fill('#signName', name); await p.click('#nameForm button');
  const [post] = await Promise.all([c.waitForEvent('page'), p.getByText('Open the postbox').click()]);
  await post.locator('#post li').first().waitFor(); const code = /\b\d{6}\b/.exec(await post.locator('#post li p').first().innerText())[0]; await post.close();
  await p.fill('#signCode', '000000'); await p.click('#codeForm button'); check(await has(p, /tries left/), 'a wrong code is refused');
  await p.fill('#signCode', code); await p.click('#codeForm button'); await p.locator('#meBtn.in').waitFor();
};
try {
  const a = await person(), t0 = Date.now();
  check((await a.p.goto(base + 'dabbadash/')).status() === 200, 'home opens'); await a.p.click('[data-act=area]'); await a.p.locator('.card:not(.closed)').first().waitFor();
  console.log('  first list after ' + (Date.now() - t0) + ' ms');
  const cards = await a.p.locator('.card:not(.closed)').evaluateAll((l) => l.map((x) => x.getAttribute('href'))); let placed = false;
  for (const href of cards.slice(0, 6)) {
    check((await a.p.goto(new URL(href, base).href)).status() === 200, 'a restaurant opens by its own address');
    await a.p.locator('.dish').first().waitFor(); const add = a.p.locator('.add').first(); if (!(await add.count())) continue;
    await add.click(); if (await a.p.locator('#sheet').isVisible()) { for (const f of await a.p.locator('#sheet fieldset').all()) { const r = f.locator('input[type=radio]'); if ((await r.count()) && !(await f.locator('input:checked').count())) await r.first().check(); } await a.p.click('#confirm'); }
    await a.p.locator('#cartbar:not([hidden])').waitFor(); placed = true; break;
  }
  check(placed, 'something could be put into the cart');
  check(await a.p.locator('.dish img.in').first().waitFor().then(() => true, () => false), 'pictures come');
  await a.p.click('#cartbar a'); await a.p.getByRole('link', { name: /Checkout/ }).click(); await a.p.locator('#orderForm button.big').click(); await a.p.locator('#nameForm').waitFor();
  check(true, 'ordering asks for a sign-in'); await signIn(a); await a.p.locator('#orderForm button.big').click(); check(await has(a.p, /Nothing was ordered and nothing was paid/), 'the order is placed after signing in');
  const number = /DA-\d+/.exec(await a.p.locator('h1').innerText())[0]; await a.p.reload(); check(await has(a.p, 'Order ' + number), 'the order opens again after a reload'); check(await a.p.locator('#meBtn.in').count() === 1, 'still signed in after a reload');
  const b = await person(); await b.p.goto(base + 'dabbadash/orders/'); await b.p.click('#sheet [data-act=area]'); check(await has(b.p, 'Sign in to see your orders.'), 'another browser sees no orders');
  await b.p.click('#view [data-act=signin]'); await signIn(b); check(await has(b.p, new RegExp(number)), 'the same person sees the order in the other browser');
  await b.p.click('#meBtn'); await b.p.click('[data-act=signoutall]'); check(await has(b.p, 'Sign in to see your orders.'), 'signed out here');
  await a.p.goto(base + 'dabbadash/cart/'); check(await a.p.locator('#meBtn:not(.in)').waitFor().then(() => true, () => false), 'signed out in the first browser too');
  check(await a.p.locator('html').evaluate((h) => h.scrollWidth <= innerWidth), 'nothing sticks out at the side');
  await a.p.goto(base + 'dabbadash/'); await a.p.locator('.card').first().waitFor(); await a.p.screenshot({ path: ''+(process.env.SHOTS||'/tmp')+'/town-home.png' });
  await a.p.click('#meBtn'); await a.p.screenshot({ path: ''+(process.env.SHOTS||'/tmp')+'/town-sign.png' });
  if (store) {   // what we can change from outside
    store.t.rules.dabbadash = { minutes: 0 }; await a.p.fill('#signName', name); await a.p.click('#nameForm button'); await a.p.locator('#codeForm').waitFor();
    await a.p.fill('#signCode', /\d{6}/.exec(store.t.mail[0].words)[0]); await a.p.click('#codeForm button'); await a.p.waitForTimeout(500); store.t.rules.dabbadash = { down: true };
    await a.p.goto(base + 'dabbadash/'); check(await has(a.p, /We are mending something/), 'a shop that is down says so');
  }
} catch (e) { wrong++; console.log('  STOPPED: ' + String(e.message).slice(0, 700)); }
check(!faults.length, 'no fault on a page: ' + faults[0]); await browser.close(); stop(); console.log(right + ' of ' + (right + wrong) + ' right'); process.exitCode = wrong ? 1 : 0; setTimeout(() => process.exit(), 300);
