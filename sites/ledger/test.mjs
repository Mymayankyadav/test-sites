import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Real newspaper journeys, including the two real twenty-second behaviours.
// Screenshots use literal CSS widths, with viewport captures for fixed boxes
// and the longest article so that the complete site stays below six megabytes.
export default async ({ open, code, check, rules, base, post }) => {
  const home = dirname(fileURLToPath(import.meta.url));
  const pictures = join(home, 'screenshots');
  mkdirSync(pictures, { recursive: true });
  const manifest = [];
  let world = {
    free: 3, subscriber: [], breaking: '', corrections: {}, removed: [],
    commentsClosed: [], released: [], minutes: 43200, idle: 0,
    slow: 0, down: false, ahead: 0
  };
  const change = async (patch = {}) => { world = { ...world, ...patch }; await rules(world); };
  await change();
  const readingStarted = Date.now();
  const page = await open('');
  page.setDefaultTimeout(12000);
  const external = [];
  page.on('request', request => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith(new URL(base).origin)) external.push(request.url());
  });
  const settled = async () => page.waitForFunction(() => document.body.dataset.ready === 'true' && document.querySelector('#loading')?.hidden);
  const visit = async path => { await page.goto(base + path); await settled(); };
  const story = (id, part = 1) => visit('article.html?id=' + id + '&part=' + part);
  const words = async (selector, text) => {
    await page.waitForFunction(({ selector, text }) => (document.querySelector(selector)?.textContent || '').toLowerCase().includes(text.toLowerCase()), { selector, text });
    check(true, `${selector} explains ${text}`);
  };
  const call = async (path, action) => {
    const response = page.waitForResponse(r => r.url().includes('/town/ledger' + path) && r.request().method() === 'POST').then(r => r.json());
    await action();
    const result = await response;
    await settled();
    return result;
  };
  const read = path => page.evaluate(path => town.get(path), path);
  const meter = async (used, limit, message) => {
    const d = await read('/edition');
    check(d.meter.used === used && d.meter.limit === limit, message);
    return d.meter;
  };
  const shot = async (state, options = {}) => {
    if (options.ready !== false) await settled();
    for (const width of [390, 820]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.evaluate(() => document.fonts.ready);
      if (options.focus) await page.locator(options.focus).evaluate((element, block) => element.scrollIntoView({ block, behavior: 'instant' }), options.block || 'start');
      const filename = state + '-' + width + '.jpg';
      const dialog = await page.locator('dialog[open]').count() > 0;
      await page.screenshot({ path: join(pictures, filename), type: 'jpeg', quality: 42, scale: 'css', fullPage: !dialog && options.full !== false, animations: 'disabled' });
      check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), state + ' fits ' + width + 'px');
      manifest.push({ state, width, file: filename });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    writeFileSync(join(pictures, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  };
  const signin = async name => {
    if (!(await page.locator('#signin').isVisible())) await page.click('#auth');
    await page.fill('#made-name', name);
    await call('/signin', () => page.click('#name-form button:not([type=button])'));
    await page.fill('#digits', await code(name));
    await call('/code', () => page.click('#code-form button:not([type=button])'));
    await page.locator('#signin').waitFor({ state: 'hidden' });
    await settled();
  };
  const settings = async () => {
    await page.click('#cookie-reopen');
    await page.click('#cookie-choose');
    await page.locator('#cookie-settings').waitFor({ state: 'visible' });
  };
  const saveCookies = async () => {
    await page.click('#cookie-save');
    await page.locator('#cookie-dialog').waitFor({ state: 'hidden' });
  };
  const closeNewsletter = async () => {
    if (await page.locator('#newsletter').isVisible()) await page.click('#newsletter-close');
  };
  const articleText = () => page.locator('#article-body').innerText();
  try {
    await settled();
    await page.locator('#cookie-dialog').waitFor({ state: 'visible' });
    await shot('01-cookie-question');
    await page.click('#cookie-choose');
    await page.check('#cookie-settings [name=analytics]');
    await page.uncheck('#cookie-settings [name=personalisation]');
    await shot('02-cookie-choose');
    await saveCookies();
    await visit('index.html');
    check(!(await page.locator('#cookie-dialog').isVisible()), 'a saved cookie choice survives a new page load');
    await settings();
    check(await page.isChecked('[name=analytics]') && !(await page.isChecked('[name=personalisation]')), 'custom cookie settings keep their separate values');
    await shot('03-cookie-choice-remembered');
    await saveCookies();
    await page.click('#cookie-reopen');
    await page.click('#cookie-needed');
    await visit('index.html');
    await settings();
    check(!(await page.isChecked('[name=analytics]')) && !(await page.isChecked('[name=personalisation]')), 'Only needed switches off both optional choices and remembers it');
    await shot('04-cookies-only-needed');
    await saveCookies();
    await page.click('#cookie-reopen');
    await page.click('#cookie-all');
    await visit('index.html');
    await settings();
    check(await page.isChecked('[name=analytics]') && await page.isChecked('[name=personalisation]'), 'Allow all remembers both optional choices');
    await shot('05-cookies-all');
    await saveCookies();
    await page.locator('#newsletter').waitFor({ state: 'visible', timeout: 26000 });
    check(Date.now() - readingStarted >= 19000, 'newsletter appears after the real twenty-second reading delay');
    await shot('06-newsletter-after-twenty-seconds');
    await page.fill('#newsletter-form [name=email]', 'reader@example.test');
    const joined = await call('/newsletter', () => page.click('#newsletter-form button:not([type=button])'));
    check(joined.subscribed === true, 'made-up newsletter address is accepted without sending real mail');
    await words('#newsletter-status', 'made-up');
    await shot('07-newsletter-subscribed');
    await closeNewsletter();
    await page.evaluate(() => scrollTo(0, 0));
    const edition = await read('/edition');
    check(edition.articles.length === 10 && edition.articles.every(a => a.wordCount >= 300 && a.wordCount <= 2500), 'all ten current articles contain 300 to 2500 words');
    check(await page.locator('#articles a[data-article]').count() === 10, 'the edition gives every current article a real address');
    await meter(0, 3, 'front-page browsing and newsletter choices spend no article reads');
    await shot('08-edition');

    await story('river-minute');
    await page.locator('#article-body').waitFor({ state: 'visible' });
    await meter(1, 3, 'the first distinct article spends one free read');
    const beforeLive = await page.locator('#live-update').getAttribute('data-revision');
    check(beforeLive !== null, 'live report exposes its current revision');
    await shot('09-live-report', { full: false, focus: '#live-update' });
    await page.waitForFunction(old => document.querySelector('#live-update')?.dataset.revision !== old, beforeLive, { timeout: 26000 });
    check(await page.locator('#live-update').getAttribute('data-revision') !== beforeLive, 'live report changes on its real twenty-second server clock');
    await meter(1, 3, 'live refreshes never spend another article read');
    await shot('10-live-update', { full: false, focus: '#live-update' });
    const ads = page.locator('iframe[data-ad]');
    check(await ads.count() > 0, 'article contains its made-up advertisement in a frame');
    await ads.first().scrollIntoViewIfNeeded();
    const handle = await ads.first().elementHandle();
    const frame = await handle.contentFrame();
    await frame.locator('body').waitFor();
    check(frame.url().startsWith(base) && /made-up/i.test(await frame.locator('body').innerText()), 'advertising frame stays local and identifies itself as made up');
    for (const width of [390, 820]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.evaluate(() => scrollTo({ top: 900, behavior: 'instant' }));
      const sticky = await page.evaluate(() => [...document.querySelectorAll('.sticky-box')].some(el => {
        const r = el.getBoundingClientRect(), position = getComputedStyle(el).position;
        return ['sticky', 'fixed'].includes(position) && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight;
      }));
      check(sticky, 'reading controls remain visible mid-article at ' + width + 'px');
    }
    await shot('11-sticky-reading-box', { full: false });

    await story('market-count');
    await meter(2, 3, 'the second distinct article spends one more read');
    check(await page.locator('#article-body table').count() === 1, 'market article contains a real data table');
    const market = await read('/article?id=market-count');
    check(!!market.article.chart?.src && market.article.chart.src.endsWith('.svg'), 'market chart is a local drawn SVG');
    await page.locator('#article-body img').first().scrollIntoViewIfNeeded();
    await page.waitForFunction(src => [...document.querySelectorAll('#article-body img')].some(img => img.getAttribute('src') === src && img.complete && img.naturalWidth > 0), market.article.chart.src);
    await shot('12-table-and-chart');
    const partTexts = [];
    for (const part of [1, 2, 3]) {
      if (part === 1) await story('three-streets');
      else {
        await page.click('#part-nav a[data-part="' + part + '"]');
        await settled();
      }
      partTexts.push(await articleText());
      await meter(3, 3, 'part ' + part + ' shares one article read');
      await shot('13-part-' + part);
    }
    check(new Set(partTexts).size === 3 && partTexts.every(text => text.trim().split(/\s+/u).length >= 80), 'all three parts contain their own substantial selectable text');
    await story('river-minute');
    await meter(3, 3, 'rereading an article does not spend another read');
    await story('twenty-windows');
    await page.locator('#paywall').waitFor({ state: 'visible' });
    await meter(3, 3, 'the fourth anonymous article meets the wall without spending a read');
    const denied = await read('/article?id=twenty-windows');
    check(denied.access === 'paywall' && !denied.article.paragraphs && !denied.article.images, 'the server withholds the article body and gallery at the wall');
    await shot('14-anonymous-paywall');
    await visit('print.html?id=twenty-windows');
    await page.locator('#paywall').waitFor({ state: 'visible' });
    await meter(3, 3, 'the print page respects the same reading allowance');
    await shot('15-print-paywall');
    await story('twenty-windows');
    await page.click('#auth');
    await shot('16-sign-in');
    await page.fill('#made-name', 'ledger tester');
    await call('/signin', () => page.click('#name-form button:not([type=button])'));
    await shot('17-code-sent');
    await page.fill('#digits', await code('ledger tester'));
    await call('/code', () => page.click('#code-form button:not([type=button])'));
    await page.locator('#signin').waitFor({ state: 'hidden' });
    await settled();
    await meter(4, 8, 'sign-in adds five reads and opens the waiting fourth article');
    const gallery = page.locator('#gallery img[data-gallery]');
    check(await gallery.count() === 20, 'photo essay has all twenty original pictures');
    check(await gallery.evaluateAll(images => images.some(img => img.getAttribute('src') !== img.dataset.src)), 'offscreen pictures arrive late instead of all loading immediately');
    await shot('18-gallery-arriving', { full: false });
    for (let i = 0; i < 20; i++) {
      await gallery.nth(i).scrollIntoViewIfNeeded();
      await page.waitForFunction(i => {
        const img = document.querySelectorAll('#gallery img[data-gallery]')[i];
        return img && img.getAttribute('src') === img.dataset.src && img.dataset.loaded === 'true' && img.complete && img.naturalWidth > 0;
      }, i);
    }
    check(await gallery.evaluateAll(images => images.every(img => img.getAttribute('src') === img.dataset.src && img.dataset.loaded === 'true' && img.complete && img.naturalWidth > 0 && img.alt.trim())), 'all twenty pictures load during a real scroll and have useful alt text');
    await page.evaluate(() => scrollTo(0, 0));
    await shot('19-gallery-complete');
    await story('hindi-library');
    await meter(5, 8, 'Hindi story uses the fifth distinct read');
    check(await page.locator('#article-body').getAttribute('lang') === 'hi' && /[\u0900-\u097f]/u.test(await articleText()), 'Hindi article has Hindi text and language metadata');
    await shot('20-hindi-article');
    await story('german-canal');
    await meter(6, 8, 'German story uses the sixth distinct read');
    check(await page.locator('#article-body').getAttribute('lang') === 'de' && /Kanal|Wasser|Brücke/u.test(await articleText()), 'German article has German text and language metadata');
    await shot('21-german-article');
    await story('roof-garden');
    await meter(7, 8, 'long story uses the seventh distinct read');
    const longWords = (await articleText()).trim().split(/\s+/u).length;
    check(longWords >= 1800 && longWords <= 2600, 'the long article is fully rendered as selectable prose');
    await shot('22-long-article', { full: false });
    await story('night-tram');
    await meter(8, 8, 'five additional distinct stories exhaust the signed-in allowance');
    await story('repair-room');
    await page.locator('#paywall').waitFor({ state: 'visible' });
    await meter(8, 8, 'signed-in readers meet the wall after exactly five additional stories');
    await shot('23-signed-in-paywall');
    const subscription = await call('/subscribe', () => page.click('#subscribe'));
    check(subscription.subscribed && subscription.meter.subscriber, 'demo subscription opens every story without payment');
    await page.locator('#article-body').waitFor({ state: 'visible' });
    await shot('24-subscriber-article', { full: false, focus: '#article-body' });
    await story('paper-museum');
    const unlimited = await read('/edition');
    check(unlimited.meter.subscriber && unlimited.meter.remaining === null, 'subscriber can continue beyond the signed-in quota');

    await change({ breaking: 'A new reading room opens on Paper Lane.' });
    await visit('index.html');
    await words('#breaking', 'Paper Lane');
    await shot('25-breaking-edition', { full: false });
    await change({ corrections: { 'market-count': 'Correction: the desk has clarified the wording of a caption. The figures in the table are unchanged.' } });
    await story('market-count');
    await words('#breaking', 'Paper Lane');
    await words('#correction', 'figures in the table are unchanged');
    await shot('26-correction-added', { full: false, focus: '#correction', block: 'center' });
    await change({ removed: ['paper-museum'] });
    await story('paper-museum');
    await page.locator('#withdrawn').waitFor({ state: 'visible' });
    const withdrawn = await read('/article?id=paper-museum');
    check(withdrawn.access === 'removed' && !withdrawn.article.paragraphs, 'withdrawn article has a reason and no remaining body');
    await shot('27-article-withdrawn');
    await story('market-count');
    await page.locator('#comment-form').waitFor({ state: 'visible' });
    await page.locator('#comment-form').scrollIntoViewIfNeeded();
    await shot('28-comments-open', { full: false });
    const ownComment = 'The imaginary market sounds like a fine place to spend a quiet morning.';
    await page.fill('#comment-form [name=words]', ownComment);
    await change({ slow: 700 });
    const sendingComment = call('/comments', () => page.click('#comment-form button:not([type=button])'));
    await page.waitForFunction(() => document.querySelector('#comment-form [name=words]')?.disabled === true);
    check(true, 'pending comment submission protects the text being sent from accidental replacement');
    let posted = await sendingComment;
    await change({ slow: 0 });
    check(posted.comments.some(c => c.words === ownComment && c.mine), 'the new comment is identified as the reader’s own');
    await words('#comments', ownComment);
    await shot('29-own-comment', { full: false });
    await change({ commentsClosed: ['market-count'] });
    await story('market-count');
    await page.locator('#comments-closed').waitFor({ state: 'visible' });
    await page.locator('#comments').scrollIntoViewIfNeeded();
    await shot('30-comments-closed', { full: false });
    await change({ commentsClosed: [] });
    await story('market-count');
    const draft = 'This made-up comment should survive a sign-in ending and a lost connection.';
    await page.fill('#comment-form [name=words]', draft);
    await change({ ahead: 43201 });
    const expired = await call('/comments', () => page.click('#comment-form button:not([type=button])'));
    check(expired.needSignIn && expired.me === null, 'an expired sign-in stops a comment from being posted');
    check(await page.inputValue('#comment-form [name=words]') === draft, 'expiry preserves the typed comment at the same story');
    await words('#meter', 'Signed out');
    await shot('31-comment-draft-signed-out', { full: false });
    await change({ ahead: 0 });
    await signin('ledger tester');
    check(await page.inputValue('#comment-form [name=words]') === draft, 'signing back in restores the same comment draft');
    await page.route('**/town/ledger/comments', route => route.abort('internetdisconnected'));
    await page.click('#comment-form button:not([type=button])');
    await words('#error', 'connection');
    check(await page.inputValue('#comment-form [name=words]') === draft, 'a connection failure preserves the comment draft');
    check(!(await page.locator('#comment-form [name=words]').isDisabled()), 'a failed comment can be edited and retried');
    await shot('32-comment-draft-offline', { full: false });
    await page.unroute('**/town/ledger/comments');
    posted = await call('/comments', () => page.click('#retry'));
    check(posted.comments.filter(c => c.words === draft).length === 1, 'Try again posts the preserved comment exactly once');
    await words('#comments', draft);
    await shot('33-comment-retry-succeeded', { full: false, focus: '#comments', block: 'center' });
    await story('three-streets');
    await page.click('#print-link');
    await settled();
    check(new URL(page.url()).pathname.endsWith('/print.html'), 'print link opens a real printable page');
    const printable = await read('/article?id=three-streets&print=1');
    const printText = await articleText();
    check(printable.article.printParts.length === 3 && printable.article.printParts.every(part => printText.includes(part.title.replace(/^\s*\d+\.\s*/, ''))), 'print page includes all three parts in one document');
    check(await page.locator('#print-now').isVisible(), 'print action is a real user control');
    await shot('34-print-page');
    await visit('index.html');
    const rssUrl = new URL(await page.locator('#rss-link').getAttribute('href'), page.url()).href;
    const rss = await page.request.get(rssUrl);
    const xml = await rss.text();
    check(rss.ok() && /<rss\b/.test(xml) && /<channel>/.test(xml) && (xml.match(/<item>/g) || []).length >= 10, 'local RSS link returns a complete feed with at least ten stories');
    check(!/<script\b/i.test(xml), 'RSS contains feed data');
    await change({ released: ['lantern-walk'] });
    await visit('index.html');
    check(await page.locator('#articles a[data-article="lantern-walk"]').count() === 1, 'a scheduled future story can enter the edition');
    await story('lantern-walk');
    await shot('35-new-story-released', { full: false });

    await change({ slow: 6500 });
    await page.goto(base + 'index.html');
    await page.locator('#loading').waitFor({ state: 'visible' });
    await shot('36-loading', { ready: false, full: false });
    await settled();
    await change({ slow: 0 });
    await page.route('**/town/ledger/**', route => route.abort('internetdisconnected'));
    await visit('index.html');
    await words('#error', 'connection');
    await shot('37-no-connection');
    await page.unroute('**/town/ledger/**');
    await page.click('#retry');
    await settled();
    check(await page.locator('#articles a[data-article]').count() === 11, 'Try again restores the whole current edition');
    await shot('38-reconnected', { full: false });
    await change({ down: 'The presses are resting. Please try again soon.' });
    await visit('index.html');
    await words('#error', 'presses');
    await shot('39-temporarily-unavailable');
    await change({ down: false });
    await page.click('#retry');
    await settled();
    check(await page.locator('#articles a[data-article]').count() === 11, 'the front page recovers after a temporary closure');
    const letters = await post('ledger tester');
    check(letters.some(letter => /subscription/i.test(letter.words)), 'the made-up subscription has a postbox confirmation');
    check(external.length === 0, 'articles, ads, pictures and fonts make no third-party requests');
    check(manifest.length === 82, 'all forty-one named states have both required pictures');
  } finally {
    writeFileSync(join(pictures, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
    await change({ slow: 0, down: false, ahead: 0 });
  }
};
