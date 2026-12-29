import { media, neighbour, seconds, preview, nextDelay, format, chapters } from './catalogue.js';
import { icon, press, setMark, esc } from './marks.js';

export function preference(key, fallback = '') {
  try { return sessionStorage.getItem('lantern.' + key) ?? fallback; } catch { return fallback; }
}
export function remember(key, value) {
  try { sessionStorage.setItem('lantern.' + key, String(value)); } catch {}
}
const toggle = (id, mark, label) => '<button class="pill" id="' + id + '">' + icon(mark, 16) + esc(label) + '</button>';
const full = () => document.fullscreenElement || document.webkitFullscreenElement;
const stateText = {
  ready: 'Not started', loading: 'Waiting for data…', playing: 'Playing', paused: 'Paused', ended: 'Ended',
  locked: 'Preview ended', missing: 'Not available', resume: 'Saved place', error: 'Playback stopped', signedout: 'Signed out'
};
const clock = n => format(Math.min(seconds, Math.max(0, n)));

// One instance per page. The primary page and the child frame each own their
// HTMLMediaElement, listeners and object URL. Neither relies on native controls.
export class Player {
  constructor(root, id, library, hooks) {
    this.root = root;
    this.entry = media(id);
    this.id = id;
    this.audio = !!this.entry.audio;
    this.library = library;
    this.hooks = hooks;
    this.max = !town.me && library.locked.includes(id) ? preview : seconds;
    this.position = (library.progress[id]?.ms || 0) / 1000;
    this.group = new AbortController();
    this.intent = false;
    this.loaded = false;
    this.closed = false;
    this.busy = false;
    this.serial = Promise.resolve();
    this.lastWritten = -1;
    this.latestCheck = 0;
    this.mount();
  }
  $(id) { return this.root.querySelector('#' + id); }
  adjacent(dir) { return neighbour(this.id, dir, this.library.gone); }
  listen(obj, event, fn) { obj.addEventListener(event, fn, { signal: this.group.signal }); }

  mount() {
    const { id, entry, audio } = this;
    const poster = audio ? id + '.svg' : 'films/' + id + '.jpg';
    const visual = audio ?
      '<img class="audio-art" src="' + poster + '" alt=""><audio muted id="media" preload="none"></audio>' :
      '<video id="media" muted playsinline preload="none" poster="' + poster + '" aria-label="' + entry.title + '">' +
      ['en','hi','chapters'].map(lang => '<track kind="' + (lang === 'chapters' ? 'chapters' : 'subtitles') +
        '" label="' + (lang === 'hi' ? 'हिन्दी' : lang === 'en' ? 'English' : 'Chapters') + '" srclang="' +
        (lang === 'hi' ? 'hi' : 'en') + '" src="films/' + id + '.' + lang + '.vtt">').join('') + '</video>';
    this.root.innerHTML =
      '<div class="player" id="player" aria-label="' + entry.title + ' player" role="region">' +
        '<div id="screen">' + visual + '<div id="caption" aria-live="off" hidden></div>' +
          '<div id="overlay" hidden></div></div>' +
        '<div id="console"><div class="timebar"><input type="range" id="seek" aria-label="Seek in seconds" min="0" max="16" step="1" value="0">' +
        '<span id="elapsed">0:00</span><span class="slash">/</span><span>0:16</span></div>' +
        '<div class="control-row"><div>' + press('previous','previous','Previous item') +
        press('play','play','Play','iconbutton start') + press('next','next','Next item') + '</div><div>' +
        press('mute','mute','Turn sound on') +
        '<label class="menu rate" title="Playback speed"><select id="speed" aria-label="Playback speed">' +
          [0.5,0.75,1,1.25,1.5,2].map(rate => '<option value="' + rate + '">' + rate + '×</option>').join('') + '</select></label>' +
        (audio ? '' : press('pip','frame','Picture in picture')) + press('full','full','Full screen') +
        '</div></div><div id="mode-note" role="status" hidden></div></div></div>' +
      '<div class="state-row"><span id="state" role="status"></span><span id="volume-state"></span>' +
      (audio ? '' : '<label class="menu subtitles">Subtitles<select id="subtitle" aria-label="Subtitles">' +
        '<option value="off">Off</option><option value="en">English</option><option value="hi">हिन्दी</option></select>' + icon('down', 14) + '</label>') +
      '</div><div id="sync-error" role="alert" hidden></div>' +
      (audio ? '' : '<div id="chapters" aria-label="Chapters">' + chapters.map(c =>
        '<button class="chapter" data-at="' + c.at + '"><small>' + format(c.at) + '</small>' + c.title + '</button>').join('') + '</div>');
    const m = this.m = this.$('media');
    m.muted = preference('muted', 'true') !== 'false';
    this.$('speed').value = preference('speed', '1');
    this.rate = Number(this.$('speed').value) || 1;
    this.updateSound();
    this.$('speed').onchange = () => {
      this.rate = Number(this.$('speed').value);
      m.playbackRate = this.rate;
      remember('speed', this.rate);
    };
    this.$('mute').onclick = () => {
      m.muted = !m.muted;
      remember('muted', m.muted);
      this.updateSound();
    };
    this.$('play').onclick = () => this.toggle();
    this.$('previous').onclick = () => this.move(-1);
    this.$('next').onclick = () => this.move(1);
    this.$('seek').oninput = e => this.seek(Number(e.target.value));
    this.$('screen').onclick = e => { if (!e.target.closest('#overlay')) this.toggle(); };
    this.$('full').onclick = () => this.fullscreen();
    this.listen(document, 'fullscreenchange', () => this.screenStatus());
    this.listen(document, 'webkitfullscreenchange', () => this.screenStatus());
    this.listen(document, 'keydown', e => {
      if (document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape' && this.$('player').classList.contains('wide-mode')) this.fullscreen();
      if (e.target.closest('input,button,a,select')) return;
      if (e.code === 'Space') { e.preventDefault(); this.toggle(); }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        this.seek(Math.min(seconds, Math.max(0, this.position + (e.key === 'ArrowRight' ? 1 : -1))));
      }
    });
    if (!audio) {
      this.$('subtitle').value = preference('captions', 'off');
      this.$('subtitle').onchange = () => {
        remember('captions', this.$('subtitle').value);
        this.captions();
      };
      for (const button of this.root.querySelectorAll('[data-at]')) button.onclick = () => this.seek(Number(button.dataset.at));
      for (const track of m.textTracks) {
        track.mode = 'hidden';
        this.listen(track, 'cuechange', () => this.captions());
      }
      this.$('pip').onclick = () => this.picture();
      this.listen(m, 'enterpictureinpicture', () => {
        this.note('Picture in picture is on.');
        setMark(this.$('pip'), 'frame', 'Exit picture in picture');
      });
      this.listen(m, 'leavepictureinpicture', () => {
        if (this.closed) return;
        this.note(this.max === preview && this.state !== 'locked' ? 'Sign in to watch beyond the five-second preview.' : '');
        setMark(this.$('pip'), 'frame', 'Picture in picture');
      });
    }
    this.listen(m, 'playing', () => {
      if (!this.intent) { m.pause(); return; }
      this.set('playing');
      this.guard();
    });
    for (const type of ['waiting','stalled']) this.listen(m, type, () => { if (this.intent && !m.ended) this.set('loading'); });
    this.listen(m, 'timeupdate', () => this.time());
    this.listen(m, 'seeked', () => {
      this.time();
      if (!this.busy && !this.intent && this.state === 'paused') this.save();
    });
    this.listen(m, 'pause', () => {
      if (!this.intent || m.ended || this.busy) return;
      this.intent = false;
      this.time();
      this.set('paused');
      this.save();
    });
    this.listen(m, 'ended', () => this.finish());
    this.listen(m, 'volumechange', () => this.updateSound());
    this.listen(m, 'error', () => {
      if (this.loaded && !this.busy) this.failed('The file stopped playing. Try loading it again.');
    });
    this.listen(document, 'visibilitychange', () => {
      if (document.hidden && this.loaded && !m.ended) this.save();
    });
    this.paint();
    this.set(this.library.gone.includes(id) ? 'missing' : this.position >= 1 ? 'resume' : 'ready');
    if (this.max === preview && this.state !== 'missing') this.note('Sign in to watch beyond the five-second preview.');
  }

  note(words) {
    const node = this.$('mode-note');
    node.textContent = words;
    node.hidden = !words;
  }
  updateSound() {
    const muted = this.m.muted;
    setMark(this.$('mute'), muted ? 'mute' : 'sound', muted ? 'Turn sound on' : 'Mute sound');
    this.$('volume-state').textContent = muted ? 'Muted' : 'Sound on';
  }
  set(state, extra = '') {
    if (this.closed) return;
    this.state = this.root.dataset.state = state;
    this.$('state').textContent = stateText[state];
    const overlay = this.$('overlay');
    let html = '';
    if (state === 'loading') html = '<span class="spinner"></span><b>Waiting for data…</b>';
    if (state === 'resume') html = '<b>' + esc(this.entry.title) + '</b><div>' +
      toggle('resume','play','Go on at ' + format(this.position)) + '<button id="restart" class="text">Start over</button></div>';
    if (state === 'locked') html = icon('lock', 25) + '<b>Five-second preview ended</b>' + toggle('unlock','signin','Sign in to continue');
    if (state === 'signedout') html = '<b>You were signed out</b><span>Your place is still here.</span>' + toggle('unlock','signin','Sign in again');
    if (state === 'missing') html = '<b>This film is not available</b><span>Choose another from the programme.</span>' +
      (this.adjacent(1) ? toggle('skip','next','Next film') : '');
    if (state === 'error') html = '<b>' + esc(extra) + '</b>' + toggle('retry-media','repeat','Try again');
    if (state === 'ended') {
      const next = this.adjacent(1);
      html = '<b id="ending">' + (next ? 'Next up · ' + next.title : 'Programme complete') + '</b><div>' +
        (next ? toggle('skip','next','Play next') : '') + toggle('again','repeat','Replay') +
        '</div><button id="stop-next" class="text" hidden>Cancel countdown</button>';
    }
    overlay.innerHTML = html;
    overlay.hidden = !html;
    for (const key of ['play','seek']) this.$(key).disabled = ['missing','loading','locked','signedout'].includes(state);
    this.$('previous').disabled = !this.adjacent(-1);
    this.$('next').disabled = !this.adjacent(1);
    if (!this.audio) {
      this.$('pip').disabled = !this.loaded || ['missing','locked','signedout','error'].includes(state);
      for (const c of this.root.querySelectorAll('[data-at]')) c.disabled = ['missing','loading','locked','signedout'].includes(state);
    }
    setMark(this.$('play'), state === 'playing' ? 'pause' : state === 'ended' ? 'repeat' : 'play',
      state === 'playing' ? 'Pause' : state === 'ended' ? 'Replay' : 'Play');
    if (this.$('resume')) this.$('resume').onclick = () => this.start(this.position);
    if (this.$('restart')) this.$('restart').onclick = () => this.start(0);
    if (this.$('unlock')) this.$('unlock').onclick = async () => {
      if (full() || this.$('player').classList.contains('wide-mode')) await this.fullscreen();
      if (!this.closed) this.hooks.auth(() => this.start(this.position));
    };
    if (this.$('again')) this.$('again').onclick = () => this.start(0);
    if (this.$('skip')) this.$('skip').onclick = () => this.move(1);
    if (this.$('retry-media')) this.$('retry-media').onclick = () => this.start(this.position);
    this.captions();
  }
  paint() {
    const value = Math.min(seconds, this.position);
    this.$('elapsed').textContent = clock(value);
    const slider = this.$('seek');
    slider.value = Math.floor(value);
    slider.style.setProperty('--filled', value * 100 / seconds + '%');
    slider.setAttribute('aria-valuetext', clock(value) + ' of 0:16');
    if (!this.audio) {
      const current = chapters.filter(c => c.at <= value).at(-1);
      for (const b of this.root.querySelectorAll('[data-at]')) b.setAttribute('aria-current', String(+b.dataset.at === current.at));
    }
  }
  captions() {
    if (this.audio || this.closed) return;
    const lang = this.$('subtitle').value;
    const track = [...this.m.textTracks].find(t => t.kind === 'subtitles' && t.language === lang);
    const cue = track?.activeCues?.[0];
    const line = this.$('caption');
    line.lang = lang;
    line.textContent = cue?.text || '';
    line.hidden = !cue || !['playing','paused'].includes(this.state);
  }
  toggle() {
    if (this.busy || ['missing','locked','signedout'].includes(this.state)) return;
    if (this.intent || !this.m.paused) this.pause();
    else this.start(this.state === 'ended' ? 0 : this.position);
  }
  pause() {
    if (!this.loaded || !this.intent) return;
    this.intent = false;
    this.m.pause();
    this.position = this.m.currentTime;
    this.paint();
    this.set('paused');
    this.save();
  }
  move(dir) {
    const other = this.adjacent(dir);
    if (!other) return;
    this.stopCountdown();
    this.pause();
    this.hooks.move(other.id);
  }
  seek(at) {
    if (this.busy || ['missing','locked','signedout'].includes(this.state)) return;
    this.stopCountdown();
    if (!this.loaded) { this.start(at, false); return; }
    if (at >= this.max && this.max < seconds) { this.block(); return; }
    if (at >= seconds) { this.finish(); return; }
    this.position = at;
    this.m.currentTime = at;
    this.paint();
    if (!this.intent) { this.set('paused'); this.save(); }
  }
  async attach() {
    const m = this.m;
    const sources = this.audio ? [this.entry.audio] : ['webm', 'mp4'].map(ext => 'films/' + this.id + '.' + ext);
    for (const source of sources) {
      if (!this.audio && !m.canPlayType('video/' + source.split('.').at(-1))) continue;
      const response = await fetch(source, { signal: this.group.signal });
      if (!response.ok) continue;
      const buffer = await response.blob();
      if (this.closed) return;
      if (this.url) URL.revokeObjectURL(this.url);
      this.url = URL.createObjectURL(buffer);
      try {
        await new Promise((resolve, reject) => {
          const done = e => {
            m.removeEventListener('loadeddata', done);
            m.removeEventListener('error', done);
            this.group.signal.removeEventListener('abort', done);
            if (e.type === 'loadeddata') resolve(); else reject(new Error('Media decode failed'));
          };
          m.addEventListener('loadeddata', done);
          m.addEventListener('error', done);
          this.group.signal.addEventListener('abort', done, { once: true });
          m.preload = 'auto';
          m.src = this.url;
          m.load();
        });
        this.loaded = true;
        this.root.dataset.source = source;
        return;
      } catch {
        if (this.closed) return;
      }
    }
    throw new Error('No playable file');
  }
  async start(at, autoplay = true) {
    if (this.closed || this.busy || this.state === 'missing') return;
    this.stopCountdown();
    this.busy = true;
    this.position = at;
    this.intent = autoplay;
    this.set('loading');
    const access = await town.get('/open?id=' + this.id);
    if (this.closed) return;
    this.busy = false;
    if (!this.accept(access)) return;
    if (at >= this.max && this.max < seconds) { this.block(); return; }
    if (at >= seconds) { this.finish(); return; }
    this.busy = true;
    try {
      if (!this.loaded) await this.attach();
      if (this.closed) return;
      this.m.currentTime = at;
      this.m.playbackRate = this.rate;
      this.latestCheck = at;
      this.paint();
      this.busy = false;
      if (!autoplay) { this.set('paused'); this.save(); return; }
      try { await this.m.play(); }
      catch (e) {
        if (this.closed || !this.intent) return;
        if (!this.m.muted && e.name === 'NotAllowedError') {
          this.m.muted = true;
          this.updateSound();
          await this.m.play();
        } else throw e;
      }
    } catch (e) {
      if (this.closed) return;
      this.busy = false;
      this.failed(e.name === 'NotAllowedError' ? 'Your browser needs a tap to play.' : 'No connection or playable file.');
    }
  }
  accept(d) {
    if (this.closed) return false;
    if (d.gone === true) {
      this.stopCountdown();
      this.intent = false;
      this.m.pause();
      this.library.gone = [...new Set([...this.library.gone, this.id])];
      this.set('missing');
      this.note('');
      this.hooks.gone(this.id);
      return false;
    }
    if (d.over || d.needSignIn) {
      this.stopCountdown();
      this.intent = false;
      this.m.pause();
      this.set('signedout');
      return false;
    }
    if (!d.ok) { this.failed(d.error || 'No connection.'); return false; }
    if (d.limit) {
      this.max = d.limit;
      this.library.gone = d.gone;
      this.library.locked = d.locked;
      if (document.pictureInPictureElement === this.m) this.note('Picture in picture is on.');
      else if (this.max === preview) this.note('Sign in to watch beyond the five-second preview.');
      else if (!this.$('player').classList.contains('mini')) this.note('');
    }
    return true;
  }
  failed(reason) {
    this.intent = false;
    this.m.pause();
    this.set('error', reason);
  }
  block() {
    if (this.closed || this.state === 'locked') return;
    this.intent = false;
    this.m.pause();
    this.position = this.max;
    if (this.loaded) this.m.currentTime = this.max;
    this.paint();
    this.set('locked');
    this.note('');
    if (document.pictureInPictureElement === this.m) document.exitPictureInPicture().catch(() => {});
  }
  guard() {
    cancelAnimationFrame(this.frame);
    const check = () => {
      if (this.closed || !this.intent) return;
      if (this.max < seconds && this.m.currentTime >= this.max) { this.block(); return; }
      this.frame = requestAnimationFrame(check);
    };
    check();
  }
  time() {
    if (this.closed || !this.loaded || this.busy || this.state === 'ended') return;
    if (this.max < seconds && this.m.currentTime >= this.max) { this.block(); return; }
    this.position = Math.min(this.m.currentTime, seconds);
    this.paint();
    if (this.intent && Math.abs(this.position - this.latestCheck) >= 2) {
      this.latestCheck = this.position;
      if (town.me) this.save();
      else if (!this.checking) {
        this.checking = true;
        town.get('/open?id=' + this.id).then(d => {
          this.checking = false;
          if (this.closed || !this.intent || town.me) return;
          if (this.accept(d) && this.max < seconds && this.position >= this.max) this.block();
        });
      }
    }
  }

  save(finished = false) {
    if (!town.me || this.closed || !this.loaded) return;
    const ms = finished ? 16000 : Math.min(15999, Math.round(this.position * 1000));
    if (ms === this.lastWritten) return;
    this.lastWritten = ms;
    const owner = town.me.name;
    this.serial = this.serial.then(async () => {
      if (town.me?.name !== owner) return;
      const d = await town.post('/progress', { id: this.id, ms });
      if (this.closed) return;
      const warning = this.$('sync-error');
      if (d.gone || d.needSignIn) {
        this.lastWritten = -1;
        this.accept(d);
      } else if (!d.ok) {
        this.lastWritten = -1;
        warning.hidden = false;
        warning.innerHTML = 'Could not save your place. <button class="text">Try again</button>';
        warning.querySelector('button').onclick = () => this.save(this.state === 'ended');
      } else {
        warning.hidden = true;
        this.hooks.saved(this.id, d.position);
        this.root.dataset.saved = String(d.position);
      }
    });
  }
  finish() {
    if (this.closed || this.state === 'ended') return;
    if (this.max < seconds) { this.block(); return; }
    this.intent = false;
    this.m.pause();
    this.position = seconds;
    if (this.loaded && this.m.currentTime < seconds - .1) this.m.currentTime = Math.min(seconds, this.m.duration);
    this.paint();
    this.set('ended');
    this.save(true);
    const next = this.adjacent(1);
    if (!next || preference('auto','on') !== 'on') return;
    const target = performance.now() + nextDelay * 1000;
    this.$('stop-next').hidden = false;
    this.$('stop-next').onclick = () => this.stopCountdown();
    const update = () => {
      const n = Math.ceil((target - performance.now()) / 1000);
      if (n <= 0) { this.move(1); return; }
      this.$('ending').textContent = next.title + ' in ' + n + (n === 1 ? ' second' : ' seconds');
    };
    this.tick = setInterval(update, 150);
    update();
  }
  stopCountdown() {
    clearInterval(this.tick);
    if (this.$('stop-next')) {
      this.$('stop-next').hidden = true;
      this.$('ending').textContent = 'Up next · ' + (this.adjacent(1)?.title || 'End of programme');
    }
  }
  async fullscreen() {
    const box = this.$('player');
    try {
      if (box.classList.contains('wide-mode')) box.classList.remove('wide-mode');
      else if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.webkitFullscreenElement) await document.webkitExitFullscreen();
      else if (box.requestFullscreen) await box.requestFullscreen();
      else if (box.webkitRequestFullscreen) await box.webkitRequestFullscreen();
      else throw new Error('Unsupported');
    } catch { box.classList.toggle('wide-mode'); }
    if (!this.closed) this.screenStatus();
  }
  screenStatus() {
    const wide = !!full() || this.$('player').classList.contains('wide-mode');
    setMark(this.$('full'), wide ? 'shrink' : 'full', wide ? 'Exit full screen' : 'Full screen');
    this.root.dataset.full = wide ? 'yes' : 'no';
  }
  async picture() {
    const box = this.$('player');
    if (box.classList.contains('mini')) {
      box.classList.remove('mini');
      setMark(this.$('pip'), 'frame', 'Picture in picture');
      this.note('');
      return;
    }
    try {
      if (document.pictureInPictureElement === this.m) await document.exitPictureInPicture();
      else if (document.pictureInPictureEnabled && this.m.requestPictureInPicture) await this.m.requestPictureInPicture();
      else throw new Error('Unsupported');
    } catch {
      box.classList.add('mini');
      this.note('Picture in picture is unavailable here. This small player stays on the page.');
      setMark(this.$('pip'), 'frame', 'Return to page');
    }
  }
  destroy() {
    if (this.closed) return;
    this.pause();
    this.closed = true;
    this.group.abort();
    cancelAnimationFrame(this.frame);
    clearInterval(this.tick);
    this.m.pause();
    this.m.removeAttribute('src');
    this.m.load();
    if (this.url) URL.revokeObjectURL(this.url);
  }
}
