import { films } from './catalogue.js';
import { Player } from './player.js';

const args = new URLSearchParams(location.search), root = document.getElementById('stage');
const id = args.get('film');
let screen, resume;
const embedded = window.parent !== window;
const send = (event, values = {}) => { if (embedded) parent.postMessage({ from: 'lantern-frame', event, ...values }, location.origin); };
function size() { send('height', { pixels: Math.ceil(document.body.getBoundingClientRect().height) + 2 }); }
new ResizeObserver(size).observe(document.body);
window.addEventListener('message', e => {
  if (e.origin !== location.origin || e.source !== parent || e.data?.from !== 'lantern-hall') return;
  if (e.data.event === 'signed-in') { const fn = resume; resume = null; fn?.(); }
  if (e.data.event === 'stop') screen?.stopCountdown();
  if (e.data.event === 'pause') screen?.pause();
});
async function open() {
  const d = await town.get('/library');
  if (!d.ok) {
    root.innerHTML = '<div class="warning"><span></span><button class="text">Try again</button></div>';
    root.querySelector('span').textContent = d.error;
    root.querySelector('button').onclick = open;
    send('ready');
    return;
  }
  if (!films.some(f => f.id === id)) {
    root.innerHTML = '<p>Film not found. <a class="text" href="index.html#films" target="_top">Open the programme</a></p>';
    send('ready');
    return;
  }
  screen = new Player(root, id, d, {
    auth(fn) {
      if (embedded) { resume = fn; send('auth'); }
      else location.href = 'index.html#frame/' + id;
    },
    saved(key, ms) { send('saved', { key, ms }); },
    gone(key) { send('gone', { key }); },
    move(key) {
      if (embedded) send('next', { key });
      else location.search = '?film=' + key + '&play=1';
    }
  });
  if (args.get('play') === '1' && screen.state !== 'missing') screen.start(0);
  document.body.dataset.ready = 'true';
  send('ready');
  size();
}
window.addEventListener('pagehide', () => screen?.destroy());
open();
