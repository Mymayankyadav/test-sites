import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { films, sounds, files } from './pages/catalogue.js';

export default async ({ open, check, code, rules, signIn, base }) => {
  const home = dirname(fileURLToPath(import.meta.url)), shots = join(home,'screenshots'), manifest = [];
  mkdirSync(shots, { recursive: true });
  const normal = { locked: [], gone: [], expired: [], featured: 'orbit-study', slow: 0, down: false, minutes: 43200, idle: 0, ahead: 0 };
  let world = normal;
  const change = async patch => { world = { ...world, ...patch }; await rules(world); };
  await change({});
  const page = await open('');
  let other;
  page.setDefaultTimeout(11000);
  const trace = process.env.LANTERN_TRACE;
  if (trace) page.on('pageerror', e => console.log(e.stack));
  const read = (path, p = page) => p.evaluate(url => town.get(url), path);
  const send = (path, body, p = page) => p.evaluate(d => town.post(d.path, d.body), { path, body });
  const ready = (p = page) => p.waitForFunction(() => document.body.dataset.ready === 'true' &&
    document.body.dataset.route === (location.hash.slice(1) || 'films') && document.getElementById('loading').hidden);
  const visit = async (route, p = page) => {
    const url = base + '#' + route;
    if (url === p.url()) await p.reload(); else await p.goto(url);
    await ready(p);
  };
  const state = (name, p = page) => p.waitForFunction(n => document.getElementById('stage')?.dataset.state === n, name);
  const words = async (s, text, p = page) => {
    await p.waitForFunction(([s, text]) => document.querySelector(s)?.textContent.toLowerCase().includes(text.toLowerCase()), [s, text]);
    check(true, s + ' says ' + text);
  };
  const click = s => page.click(s);
  const shot = async (name, p = page, pending = false, enter, leave) => {
    if (!pending) await ready(p);
    for (const width of [390,820]) {
      await p.setViewportSize({ width, height: width === 390 ? 844 : 980 });
      if (enter) await enter();
      await p.evaluate(() => document.fonts.ready);
      await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      const file = name + '-' + width + '.jpg';
      const overlay = await p.evaluate(() => !!(document.querySelector('dialog[open]') || document.fullscreenElement || document.querySelector('.wide-mode, .mini')));
      await p.screenshot({ path: join(shots,file), type:'jpeg', quality: 35, scale:'css', animations:'disabled', fullPage: !overlay });
      const fits = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 &&
        [...document.querySelectorAll('.control-row, dialog[open], .file-list')].every(e => e.scrollWidth <= e.clientWidth + 1) &&
        (!document.querySelector('#second') || document.querySelector('#second').contentDocument.documentElement.scrollWidth <= document.querySelector('#second').clientWidth + 1));
      check(fits, name + ' fits ' + width + ' px including controls');
      manifest.push({ state: name, width, file });
      if (leave) await leave();
    }
    await p.setViewportSize({ width:390, height:844 });
    if (trace) console.log('  Lantern Hall view ' + name);
  };
  try {
    await ready();
    await state('ready');
    check(await page.locator('#programme [data-film]').count() === 6, 'the programme has six original films');
    check(await page.locator('video').evaluate(m => m.paused && m.muted && !m.controls), 'the player starts paused and muted with custom controls');
    await shot('01-not-started-muted');
    await change({ slow: 2000 });
    await click('#play');
    await state('loading');
    await shot('02-waiting-for-data');
    await state('playing');
    await change({ slow: 0 });
    await page.waitForFunction(() => document.querySelector('#media').currentTime > .25);
    await shot('03-playing');
    await click('#play'); await state('paused');
    await shot('04-paused');
    await click('#mute');
    await page.selectOption('#speed', '1.5');
    check(await page.locator('#media').evaluate(m => !m.muted && m.playbackRate === 1.5), 'sound and speed controls reach the media element');
    await shot('05-speed-sound');
    await page.selectOption('#subtitle', 'en');
    await click('[data-at="5"]');
    await words('#caption', 'Small circles');
    await shot('06-english-chapter');
    await page.selectOption('#subtitle','hi');
    await click('[data-at="11"]');
    await words('#caption', 'रास्ते');
    await shot('07-hindi-subtitles');
    await shot('08-full-screen',page,false, async () => {
      await click('#full');
      await page.waitForFunction(() => document.querySelector('#stage').dataset.full === 'yes');
      if (trace) console.log('Native fullscreen', await page.evaluate(() => !!document.fullscreenElement));
    }, async () => {
      await click('#full');
      await page.waitForFunction(() => document.querySelector('#stage').dataset.full === 'no');
    });
    await shot('09-picture-in-picture',page,false, async () => {
      await click('#pip');
      await page.waitForFunction(() => document.pictureInPictureElement || document.querySelector('#player.mini'));
      if (trace) console.log('Native PiP', await page.evaluate(() => !!document.pictureInPictureElement));
    }, async () => {
      await click('#pip');
      await page.waitForFunction(() => !document.pictureInPictureElement && !document.querySelector('#player.mini'));
    });

    // Let a real file reach its end. Keep the eight-second advance independent of playback rate.
    await page.selectOption('#speed','2');
    await click('#play'); await state('playing'); await state('ended');
    await words('#ending','Paper Boats in 8 seconds');
    check(await page.locator('video').evaluate(m => m.ended), 'the native media ended event started the countdown');
    const started = await page.evaluate(() => performance.now());
    await shot('10-ended-eight-seconds');
    await words('#ending','7 seconds');
    await page.waitForURL('**/#film/paper-boats');
    await ready(); await state('playing');
    check(await page.evaluate(t => performance.now() - t >= 7750, started), 'auto advance waits the full eight seconds');
    await shot('11-auto-advance');
    await click('#play'); await state('paused');
    await page.press('#seek','End'); await state('ended');
    await click('#stop-next');
    await words('#ending','Up next');
    await shot('12-countdown-cancelled');
    await click('#again'); await state('playing');
    check(await page.locator('video').evaluate(m => m.currentTime < 2), 'replay begins at zero');
    await page.uncheck('#auto');
    await page.press('#seek','End'); await state('ended');
    check(await page.isHidden('#stop-next'), 'auto advance can be switched off');
    await shot('13-end-manual');
    await page.check('#auto');
    await click('#show-search'); await page.fill('#search','pen');
    check(await page.locator('#programme a').count() === 1, 'filter finds only Pendulum Room');
    await shot('14-filter');
    await page.fill('#search','lanternfish');
    await words('#nothing','Nothing found');
    await shot('15-empty-search');
    await click('#nothing button');
    check(await page.locator('#programme a').count() === 6, 'empty search can be cleared');
    await click('#swap-view'); await page.waitForURL('**/#frame/paper-boats'); await ready();
    const frame = () => page.frames().find(f => f.parentFrame());
    await state('ready',frame());
    check(await frame().locator('video').count() === 1 && await page.locator('video').count() === 0, 'the second player lives in a real iframe');
    await frame().click('#play'); await state('playing',frame());
    await frame().selectOption('#subtitle','en');
    await words('#caption','Paper boats',frame());
    await shot('16-frame-playing');
    await frame().click('#play'); await state('paused',frame());
    await frame().click('[data-at="5"]');
    await words('#caption','breeze',frame());
    await shot('17-frame-paused');
    await frame().click('#next'); await page.waitForURL('**/#frame/pendulum-room'); await ready(); await state('playing',frame());
    check(await frame().locator('#stage').getAttribute('data-source')?.then(x => x.includes('pendulum-room')), 'the frame advances through the shared programme');
    await shot('18-frame-next');

    // Both original MP3 pieces use custom audio controls. Test a real sound source, not an image timer.
    await visit('sound');
    for (const f of sounds) {
      if (f.id === 'clock') await click('#play');
      await state('playing');
      await page.waitForFunction(() => document.querySelector('audio')?.currentTime > .25);
      check(await page.locator('audio').evaluate(m => !m.controls && !m.muted && m.duration > 15.9 && m.duration < 16.2), f.title + ' plays a sixteen-second unmuted audio file');
      check(await page.locator('#stage').getAttribute('data-source') === f.audio, 'selected the correct MP3');
      await shot(f.id === 'clock' ? '19-clock' : '20-paper');
      await click('#play'); await state('paused');
      if (f.id === 'clock') await click('#next');
    }
    await page.press('#seek','End'); await state('ended');
    await words('#ending','Programme complete');
    await shot('21-sounds-complete');
    await change({ gone: ['paper-boats'], featured: 'paper-boats' });
    const fallback = await read('/library');
    check(fallback.featured === 'orbit-study', 'the landing page avoids a missing feature');
    check((await read('/open?id=paper-boats')).status === 410, 'the server refuses a withdrawn film');
    check((await read('/open?id=other')).status === 404, 'the server refuses an unknown title');
    await visit('film/paper-boats'); await state('missing');
    check(await page.isDisabled('#play') && await page.isDisabled('#seek'), 'a missing film cannot start');
    await shot('22-unavailable');
    await click('#skip'); await page.waitForURL('**/#film/pendulum-room'); await ready(); await state('playing');
    await change({ gone:['paper-boats','pendulum-room'] });
    await state('missing');
    check(await page.locator('video').evaluate(m => m.paused), 'a withdrawal during play stops the film');
    await click('#previous'); await page.waitForURL('**/#film/orbit-study'); await ready(); await state('playing');
    await click('#play'); await state('paused');
    await page.selectOption('#speed','1');
    await page.selectOption('#subtitle','off');
    await change({ gone: [], locked: ['orbit-study'], featured:'orbit-study' });
    await visit('film/orbit-study'); await state('ready');
    check((await read('/open?id=orbit-study')).limit === 5, 'a guest is given a five-second preview');
    check((await send('/progress',{id:'orbit-study',ms:12000})).status === 401, 'only signed-in people can save progress');
    await shot('23-preview-offer');
    await click('#play'); await state('playing'); await state('locked');
    check(await page.locator('video').evaluate(m => m.paused && Math.abs(m.currentTime - 5) < .01), 'guest playback stops at exactly 0:05');
    await shot('24-preview-ended');
    await click('#unlock');
    const who = 'lantern guest';
    await page.fill('#name',who);
    await shot('25-sign-in');
    await click('#name-form button'); await page.waitForSelector('#digits');
    await shot('26-postbox');
    await page.fill('#digits','000000'); await click('#code-form button');
    await words('#auth-status','not the code');
    await shot('27-incorrect-code');
    await page.fill('#digits',await code(who)); await click('#code-form button');
    await state('playing');
    await page.waitForFunction(() => document.querySelector('#media').currentTime > 5.25);
    check((await read('/open?id=orbit-study')).limit === 16, 'sign-in allows the rest of the title');
    await shot('28-unlocked');
    await click('#play'); await state('paused');
    for (const ms of [-1, 16001, 5.25, '12000']) check((await send('/progress',{id:'orbit-study',ms})).status === 400, 'the server rejects invalid progress ' + ms);
    check((await send('/progress',{id:'other',ms:12000})).status === 404, 'the server rejects an unknown progress title');
    await click('[data-at="11"]');
    await page.press('#seek','ArrowRight');
    await page.waitForFunction(() => document.querySelector('#stage').dataset.saved === '12000');
    check((await read('/library')).progress['orbit-study'].ms === 12000, 'one-second seek saves 0:12 on the account');
    await shot('29-saved-twelve');
    other = await open('');
    await ready(other);
    check(!(await read('/library',other)).progress['orbit-study'], 'a new guest browser cannot see the account position');
    await signIn(other,who);
    await visit('film/orbit-study',other); await state('resume',other);
    await words('#resume','Go on at 0:12',other);
    check(await other.locator('video').evaluate(m => m.muted && m.paused), 'the second device starts muted');
    await shot('30-other-device-resume',other);
    await other.click('#resume'); await state('playing',other);
    check(await other.locator('video').evaluate(m => m.currentTime >= 12 && m.currentTime < 14), 'other device continues from the saved time');
    await shot('31-other-device-playing',other);
    await other.click('#play'); await state('paused',other);
    await other.press('#seek','End'); await state('ended',other);
    await other.waitForFunction(() => document.querySelector('#stage').dataset.saved === '0');
    check(!(await read('/library',other)).progress['orbit-study'], 'finishing the film clears its place');
    await other.context().close(); other = null;
    await click('#show-search'); await page.fill('#search','orbit');
    await change({ idle:.00001 });
    await click('#play'); await state('signedout');
    await shot('32-session-ended');
    await change({ idle:0 });
    await click('#unlock'); await page.fill('#name',who); await click('#name-form button');
    await page.waitForSelector('#digits'); await page.fill('#digits',await code(who)); await click('#code-form button');
    await state('playing');
    check(await page.inputValue('#search') === 'orbit' && await page.locator('video').evaluate(m => m.currentTime >= 12), 'reauthentication keeps the search and resumes the same place');
    await click('#play'); await state('paused');
    await click('#account'); await page.waitForSelector('#out');
    await shot('33-account');
    await click('#out'); await words('#alert','Signed out'); await ready();
    await shot('34-signed-out');
    await change(normal);


    // A failed request in the player leaves the current title and a working retry.
    await visit('film/night-signals');
    const blockOpen = '**/town/lanternhall/open?*';
    await page.route(blockOpen,route => route.abort('internetdisconnected'));
    await click('#play'); await state('error'); await words('#overlay','No connection');
    await shot('35-offline-media');
    await page.unroute(blockOpen);
    await click('#retry-media'); await state('playing'); await click('#play'); await state('paused');
    await change({ down:'The projection room is closed for a moment.' });
    await visit('sound/clock'); await words('#alert','projection room');
    await shot('36-programme-down');
    await change({ down:false });
    await click('#alert button'); await state('ready');
    await visit('film/missing'); await words('h1','Nothing found');
    await shot('37-missing-title');
    await change({ slow:1800 });
    await page.goto(base + '#downloads'); await page.waitForSelector('#loading');
    await shot('38-loading-library',page,true);
    await ready(); await change({slow:0});
    await shot('39-downloads');
    const source = file => readFileSync(join(home,'pages',file));
    const getOne = async (f, selector) => {
      const [d] = await Promise.all([page.waitForEvent('download'), click(selector || '[data-file="' + f.id + '"] a')]);
      const bytes = readFileSync(await d.path());
      check(d.suggestedFilename().normalize('NFC') === f.name.normalize('NFC'), f.id + ' preserves its download name');
      check(!await d.failure(), f.id + ' finishes downloading');
      await words('[data-file="' + f.id + '"] .file-result','Download started');
      if (trace) console.log('  Downloaded ' + d.suggestedFilename() + ' ' + bytes.length + ' bytes');
      return bytes;
    };
    const small = await getOne(files[0]);
    check(small.equals(source(files[0].path)) && small.length === 10388,'the small download is an intact JPEG');
    await shot('40-small-jpg');
    const bmp = await getOne(files[1]);
    check(bmp.length === 5000000 && bmp.readUInt32LE(2) === bmp.length && bmp.subarray(0,2).toString() === 'BM','a complete decimal 5 MB BMP');
    check(bmp.readUInt32LE(18) === 1534 && bmp.readUInt32LE(22) === 1086 && bmp.readUInt16LE(28) === 24 &&
      bmp.readUInt32LE(10) + bmp.readUInt32LE(34) === bmp.length,'the bitmap has full rows and a valid 24-bit pixel area');
    check(new Set(bmp.subarray(56)).size > 180, 'the print contains image data');
    await shot('41-five-mb-print');
    const hi = await getOne(files[2]);
    check(hi.equals(source(files[2].path)) && hi.length === 465 && hi.toString().includes('नावें'), 'the Hindi download has genuine UTF-8 WebVTT text');
    await shot('42-hindi-filename');
    const archive = await getOne(files[3]);
    const end = archive.length - 22, directory = archive.readUInt32LE(end + 16);
    check(archive.readUInt32LE(end) === 0x06054b50 && archive.readUInt16LE(end + 10) === 18 && directory + archive.readUInt32LE(end + 12) === end,
      'the ZIP central directory holds all 18 tracks');
    let cursor = 0, index = directory;
    for (const f of films) for (const kind of ['en','hi','chapters']) {
      const filename = f.id + '.' + kind + '.vtt', expected = source('films/' + filename);
      const offset = cursor + 30 + archive.readUInt16LE(cursor + 26), len = archive.readUInt32LE(cursor + 18);
      check(archive.readUInt32LE(cursor) === 0x04034b50 && archive.readUInt32LE(index) === 0x02014b50 &&
        archive.readUInt32LE(index + 42) === cursor && archive.readUInt32LE(cursor + 14) === archive.readUInt32LE(index + 16) &&
        archive.toString('utf8',cursor + 30,offset) === filename && archive.subarray(offset,offset + len).equals(expected),
        filename + ' is present and byte-for-byte intact in the ZIP');
      index += 46 + archive.readUInt16LE(index + 28);
      cursor = offset + len;
    }
    check(index === end && cursor === directory, 'all ZIP offsets lead to the directory');
    if (process.env.LANTERN_VERIFY) {
      writeFileSync(join(shots,'_download.bmp'),bmp);
      writeFileSync(join(shots,'_download.zip'),archive);
    }
    await shot('43-track-zip');
    let requests = 0;
    const countDownload = () => requests++;
    page.on('download',countDownload);
    await click('[data-file="archive"] a');
    await words('[data-file="archive"] .file-result','expired');
    check((await read('/file?id=archive')).status === 410 && requests === 0, 'an expired link refuses the request without starting a download');
    await shot('44-expired-link');
    await change({ expired:['sheet'] });
    await click('[data-file="sheet"] a'); await words('[data-file="sheet"] .file-result','expired');
    check(requests === 0, 'a link can expire after loading the downloads page');
    page.off('download',countDownload);
    await change({expired:[]});
    const blockFile = '**/town/lanternhall/file?*';
    await page.route(blockFile,route => route.abort('internetdisconnected'));
    await click('[data-file="poster"] a'); await words('[data-file="poster"] .file-result','No connection');
    await shot('45-download-offline');
    await page.unroute(blockFile);
    check((await getOne(files[0],'[data-file="poster"] button')).equals(small), 'Try again starts a real download');
    check((await read('/file?id=none')).status === 404, 'a missing file has a 404');
    await visit('file/none'); await words('#alert','file is missing');
    await shot('46-unknown-download');

    // Decode every title, compare packaged tracks with the visible chapter controls and check both encodings.
    const inventory = JSON.parse(source('films/manifest.json'));
    for (const [i,f] of films.entries()) {
      const row = inventory.find(r => r.id === f.id);
      for (const ext of ['webm','mp4']) check(source('films/' + f.id + '.' + ext).length === row[ext], f.title + ' has its full ' + ext + ' encoding');
      await visit('film/' + f.id); await state('ready');
      await click('#play'); await state('playing');
      await page.waitForFunction(() => [...document.querySelector('#media').textTracks].every(t => t.cues?.length));
      check(await page.locator('video').evaluate(m => m.videoWidth === 480 && m.videoHeight === 270 && Math.abs(m.duration-16) < .12),
        f.title + ' plays at 480 × 270 for sixteen seconds');
      check(await page.locator('video').evaluate(m => {
        const [en,hi,chapters] = m.textTracks;
        return en.language === 'en' && hi.language === 'hi' && en.cues.length === 4 && hi.cues.length === 4 &&
          [...chapters.cues].every((c,n) => c.startTime === +document.querySelectorAll('.chapter')[n].dataset.at &&
            document.querySelectorAll('.chapter')[n].textContent.includes(c.text));
      }), f.title + ' has both subtitle sets and matching chapter markers');
      if (i >= 2) await shot((44 + i + 1) + '-' + f.id);
      await click('#play'); await state('paused');
    }
    await page.press('#seek','End'); await state('ended');
    check(await page.isDisabled('#next') && await page.isHidden('#stop-next'), 'the final film never starts a nonexistent seventh title');
    await shot('51-film-programme-complete');
    for (const width of [360,480]) {
      await page.setViewportSize({width, height:830});
      check(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth &&
        document.querySelector('.control-row').scrollWidth <= document.querySelector('.control-row').clientWidth + 1),
        'film controls also fit ' + width + ' px');
    }
    const feed = JSON.parse(readFileSync(join(home,'feed.json')));
    const days = [...new Set(feed.map(s => s.at.slice(0,10)))];
    check(days.length === 14 && days[0] === '2026-12-29' && days.at(-1) === '2027-01-11' &&
      days.every(day => feed.filter(s => s.at.startsWith(day)).length >= 3) &&
      feed.every((s,i) => !i || feed[i-1].at < s.at), 'the first fourteen days are in order, each with at least three scheduled changes');
    check(new Set(manifest.map(m => m.state)).size === 51 && manifest.length === 102, 'all 51 states have both screenshot widths');

  } catch (e) {
    if (trace) {
      console.log('View at failure', await page.evaluate(() => [location.hash, document.querySelector('#stage')?.dataset.state, document.body.innerText,
        ...[...document.querySelectorAll('#media')].map(m => [m.readyState, m.paused, m.currentTime, m.duration, m.error?.message, [...m.textTracks].map(t => [t.language,t.mode,t.cues?.length])])]));
      await page.screenshot({ path: join(shots,'_error.jpg'), fullPage:true, scale:'css' });
    }
    throw e;
  } finally {
    writeFileSync(join(shots,'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
    if (other) await other.context().close();
    await rules(normal);
  }
};
