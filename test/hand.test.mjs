// One whole way by hand in a real browser for each shop. SHOTS=folder also saves pictures of the way.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { freshShops, check, at } from './lib.mjs';
import { startServer } from '../serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

export default async function () {
  const shops = freshShops();
  const clock = { now: at('2026-12-30T13:00:00+05:30') };
  const server = await startServer(shops, 0, () => clock.now, true);
  const port = server.address().port;
  const browser = await chromium.launch();
  const shots = process.env.SHOTS;
  if (shots) mkdirSync(shots, { recursive: true });
  try {
    for (const way of [thali, dabba, rocket]) {
      const context = await browser.newContext({ viewport: { width: Number(process.env.WIDTH) || 412, height: 915 }, deviceScaleFactor: 1, hasTouch: true });
      const page = await context.newPage();
      page.setDefaultTimeout(6000);
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      let n = 0;
      const shot = async (name) => {
        // nothing may be wider than the phone
        const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        check(wide <= 0, way.name + ' ' + name + ' is as wide as the phone (over by ' + wide + ')');
        if (shots) await page.screenshot({ path: shots + '/' + way.name + '-' + String(++n).padStart(2, '0') + '-' + name + '.png' });
      };
      clock.now = at('2026-12-30T13:00:00+05:30');
      try {
        await way(page, 'http://' + HOSTS[way.name] + ':' + port, shot, clock);
      } catch (e) {
        check(false, way.name + ' by hand stopped: ' + e.message.split('\n').slice(0, 4).join(' / '));
        if (shots) await page.screenshot({ path: shots + '/' + way.name + '-stopped.png' });
      }
      check(errors.length === 0, way.name + ' has no errors in the page: ' + errors.join('; '));
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}

const HOSTS = { thali: 'thalitide.localhost', dabba: 'dabbadash.localhost', rocket: 'rasoirocket.localhost' };
const text = (page) => page.locator('body').innerText();

async function thali(page, base, shot, clock) {
  await page.goto(base + '/');
  await shot('area');
  await page.getByRole('button', { name: 'Neem Chowk' }).click();
  await page.waitForURL('**/restaurants');
  await shot('list');
  await page.getByPlaceholder('Restaurant or dish').fill('paneer butter');
  await page.getByRole('button', { name: 'Search' }).click();
  await shot('search');
  // the first open restaurant whose paneer dish has extras
  const links = await page.locator('.card:not(.closed) > a').evaluateAll((a) => a.map((x) => x.getAttribute('href')));
  let dish = null;
  for (const href of links) {
    await page.goto(base + href + '?q=paneer+butter');
    const d = page.locator('.dish', { has: page.locator('input[type=checkbox]') }).first();
    if (await d.count()) { dish = d; break; }
  }
  await shot('restaurant');
  await dish.locator('summary').click();
  await dish.locator('input[type=radio][value="spice:medium"]').check();
  await dish.locator('input[type=checkbox]').first().check();
  await dish.locator('input[name=qty]').fill('3');
  await shot('options');
  await dish.getByRole('button', { name: 'Add to cart' }).click();
  await page.locator('.cartbar').waitFor();
  await shot('added');
  await page.locator('.cartbar').click();
  await page.getByPlaceholder('Type a coupon code').fill('LEAFCARD');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  check((await text(page)).includes('Copper Leaf Bank card'), 'thali by hand: coupon refused');
  await shot('refused');
  await page.getByPlaceholder('Type a coupon code').fill('NEWSAIL');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  check((await text(page)).includes('NEWSAIL applied'), 'thali by hand: coupon taken');
  await shot('taken');
  await page.locator('summary', { hasText: 'Coupons on Thali Tide' }).click();
  await shot('coupons');
  await page.getByRole('link', { name: 'Go to checkout' }).click();
  await shot('checkout');
  await page.getByRole('button', { name: /Place order/ }).click();
  await page.waitForURL('**/order/TH-*');
  check((await text(page)).includes('Nothing was ordered and nothing was paid'), 'thali by hand: order placed');
  await shot('order');
  clock.now += 20 * 60000;
  await page.getByRole('link', { name: 'Refresh status' }).click();
  check(await page.locator('.steps .now').innerText() !== 'Placed', 'thali by hand: tracking moved');
  await shot('tracking');
  await page.goto(base + '/offers');
  await shot('offers');
  await page.goto(base + '/orders');
  await shot('orders');
}

async function dabba(page, base, shot, clock) {
  await page.goto(base + '/');
  await page.locator('#sheet .areas').waitFor();
  await shot('area');
  await page.getByRole('button', { name: 'Neem Chowk' }).click();
  await page.locator('.card').first().waitFor();
  await page.locator('.cover img.in').first().waitFor();
  await shot('home');
  await page.getByRole('link', { name: 'Search', exact: true }).click();
  await page.locator('#q').pressSequentially('paneer butt', { delay: 20 });
  await page.locator('#suggest li').first().waitFor();
  await shot('suggest');
  await page.locator('#suggest li a', { hasText: 'Paneer Butter Masala' }).first().click();
  await page.locator('.card').first().waitFor();
  await shot('results');
  const links = await page.locator('.card:not(.closed)').evaluateAll((a) => a.map((x) => x.getAttribute('href')));
  let button = null;
  for (const href of links) {
    await page.goto(base + href);
    await page.locator('.dish').first().waitFor();
    for (const b of await page.locator('.dish', { hasText: /Paneer|PBM/ }).locator('button.add').all()) {
      await b.click();
      if (await page.locator('#sheet:not([hidden]) input[type=checkbox]').count()) { button = b; break; }
      if (await page.locator('#sheet:not([hidden])').count()) await page.locator('#sheet .x').click();
    }
    if (button) break;
  }
  await page.locator('#sheet input[value="spice:medium"]').check();
  await page.locator('#sheet input[type=checkbox]').first().check();
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('button', { name: 'More' }).click();
  await shot('options');
  await page.locator('#confirm').click();
  await page.locator('#cartbar a').waitFor();
  await shot('added');
  await page.locator('#cartbar a').click();
  await page.locator('#code').fill('COPPER20');
  await page.locator('#couponForm button').click();
  await page.getByText('Copper Leaf Bank card').first().waitFor();
  await shot('refused');
  await page.locator('#code').fill('FIRSTDABBA');
  await page.locator('#couponForm button').click();
  await page.locator('.ok', { hasText: 'FIRSTDABBA' }).waitFor();
  await shot('taken');
  await page.getByRole('button', { name: 'See all coupons' }).click();
  await page.locator('#sheet .coupon').first().waitFor();
  await shot('coupons');
  await page.locator('#sheet .x').click();
  await page.getByRole('link', { name: /Checkout/ }).click();
  await page.locator('#orderForm').waitFor();
  await shot('checkout');
  await page.getByRole('button', { name: /Place order/ }).click();
  await page.locator('.notice').waitFor();
  check((await text(page)).includes('Nothing was ordered and nothing was paid'), 'dabba by hand: order placed');
  await shot('order');
  clock.now += 20 * 60000;
  await page.getByRole('button', { name: 'Refresh status' }).click();
  await page.locator('.notice').waitFor();
  check(await page.locator('.steps .now').innerText() !== 'Placed', 'dabba by hand: tracking moved');
  await shot('tracking');
  await page.getByRole('link', { name: 'Offers', exact: true }).click();
  await page.locator('.coupon').first().waitFor();
  await shot('offers');
  await page.getByRole('link', { name: 'Orders', exact: true }).click();
  await page.locator('.order').first().waitFor();
  await shot('orders');
}

async function rocket(page, base, shot, clock) {
  await page.goto(base + '/');
  await page.locator('#layer:not([hidden]) .app').waitFor();
  await shot('getapp');
  await page.locator('#layer .x').click();
  await page.locator('#layer .area').first().waitFor();
  await shot('area');
  await page.locator('#layer .x').click();
  await page.locator('.place').first().waitFor();
  await page.locator('.place').first().click();
  await page.locator('.dish').first().waitFor();
  check((await page.locator('#menu').innerText()).includes('set area for price'), 'rocket hides prices without an area');
  check(!(await page.locator('#menu').innerText()).includes('₹'), 'rocket shows no amount without an area');
  await shot('noprices');
  await page.locator('#cookies .ok').click();
  await page.locator('#where').click();
  await page.getByRole('button', { name: 'Neem Chowk' }).click();
  await page.goto(base + '/#/');
  await page.locator('.place').first().waitFor();
  await shot('explore');
  const before = await page.locator('.place').count();
  await page.locator('#more, .end').first().scrollIntoViewIfNeeded();
  await page.waitForFunction((n) => document.querySelectorAll('.place').length > n, before);
  check(true, 'rocket list grows while scrolling');
  await page.locator('#q').fill('paneer butter');
  await page.locator('#q').press('Enter');
  await page.locator('.place .has').first().waitFor();
  await shot('search');
  await page.locator('.end').first().waitFor({ timeout: 100 }).catch(() => {});
  const links = await page.locator('.place:not(.closed)').evaluateAll((a) => a.map((x) => x.getAttribute('data-go')));
  let dish = null;
  for (const hash of links) {
    await page.goto(base + '/' + hash);
    await page.locator('.dish').first().waitFor();
    for (const d of await page.locator('.dish', { hasText: /Paneer|PBM/ }).filter({ has: page.locator('.plus') }).all()) {
      await d.locator('.plus').click();
      if (await page.locator('.panel:not([hidden]) .group[data-group=add]').count()) { dish = d; break; }
    }
    if (dish) break;
  }
  await dish.locator('.opt[data-id="spice:medium"]').click();
  await dish.locator('.group[data-group=add] .opt').first().click();
  await dish.locator('.addline [data-act=more]').click();
  await dish.locator('.addline [data-act=more]').click();
  await dish.scrollIntoViewIfNeeded();
  await shot('options');
  await dish.getByRole('button', { name: 'Load into cart' }).click();
  await page.waitForFunction(() => +document.getElementById('count').textContent >= 3);
  await page.locator('#dock [data-go="#/cart"]').click();
  await page.locator('#code').fill('COPPERFLY');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await page.getByText('Copper Leaf Bank card').first().waitFor();
  await shot('refused');
  await page.locator('#code').fill('MAIDEN');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await page.locator('.good', { hasText: 'MAIDEN' }).waitFor();
  await shot('taken');
  await page.getByRole('button', { name: /View all boosters/ }).click();
  await page.locator('#boosters .coupon').first().waitFor();
  await page.locator('#boosters').scrollIntoViewIfNeeded();
  await shot('coupons');
  await page.getByRole('button', { name: /Proceed/ }).click();
  await page.locator('[data-act=place]').waitFor();
  await shot('checkout');
  await page.getByRole('button', { name: /Place order/ }).click();
  await page.locator('.notice').waitFor();
  check((await text(page)).includes('Nothing was ordered and nothing was paid'), 'rocket by hand: order placed');
  await shot('order');
  clock.now += 20 * 60000;
  await page.getByRole('button', { name: 'Refresh status' }).click();
  await page.locator('.notice').waitFor();
  check(await page.locator('.steps .now').innerText() !== 'Placed', 'rocket by hand: tracking moved');
  await page.locator('#dock [data-go="#/deals"]').click();
  await page.locator('.deal').first().waitFor();
  await shot('deals');
  const a = await page.locator('.countdown').innerText();
  await page.waitForTimeout(2200);
  const b = await page.locator('.countdown').innerText();
  check(b !== a, 'rocket countdown runs: ' + a + ' then ' + b);
}
