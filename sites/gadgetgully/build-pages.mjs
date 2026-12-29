import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const home = dirname(fileURLToPath(import.meta.url));
const phones = [
  ['nila-5','Nila 5'],['nila-mini','Nila Mini'],['aamra-one','Aamra One'],['aamra-pro','Aamra Pro'],
  ['tara-lite','Tara Lite'],['tara-max','Tara Max'],['vaayu-s','Vaayu S'],['vaayu-note','Vaayu Note'],
  ['megha-8','Megha 8'],['megha-fold','Megha Fold'],['peepal-go','Peepal Go'],['peepal-plus','Peepal Plus']
];
const put = (path, content) => { const file = join(home, 'pages', path); mkdirSync(dirname(file), {recursive:true}); writeFileSync(file, content); };

put('index.html', `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#101825"><title>Gadget Gully · Your next nice upgrade</title><link rel="stylesheet" href="style.css"></head>
<body data-view="list" data-product="" data-root="">
<div class="ribbon"><span class="ribbon-live">GG / DAILY</span><span>12 phones. Zero guesswork.</span><span class="ribbon-end">STEP INTO THE GULLY ›</span></div>
<header><a class="brand" href="#list" aria-label="Gadget Gully home"><span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M7 6h18v7H14v6h5v-3h6v10H7z" fill="currentColor"/></svg></span><span>gadget<span class="brand-second">gully</span><span class="brand-dot">.</span></span></a><span class="header-note">GOOD TECH.<br>GREAT POSSIBILITIES.</span><button id="auth" class="quiet">Sign in</button></header>
<nav aria-label="Main"><a href="#list" aria-current="page">Explore phones</a><a href="#wishlist">Saved picks</a><a href="#orders">My orders</a><a href="#cart" class="cart-link">Cart <span aria-hidden="true">›</span></a></nav>
<main><div id="session-note" role="status"></div><p id="status" role="status"></p><div id="error" role="alert"></div><div id="loading" role="status"><span class="pulse"></span> Loading your next upgrade…</div><div id="content"></div></main>
<footer><div class="footer-top"><a class="brand" href="#list">gadget<span class="brand-second">gully</span><span class="brand-dot">.</span></a><p>Better tech.<br>Bigger possibilities.</p><span class="footer-stamp" aria-hidden="true">GG<br>SELECT</span></div><div class="footer-bottom"><p>A made-up shop for browser tests. All phones and orders are fictional. Use made-up names and details; no payment is taken.</p><span>12 PHONES / 6 MAKERS / YOUR NEXT UPGRADE</span></div></footer>
<dialog id="signin"><button id="close-auth" class="quiet close" aria-label="Close sign in">×</button><span class="eyebrow">YOUR GULLY PASS</span><h2>Good to see you.</h2><p>Keep your picks. Track your orders. Make yourself at home.</p><p id="auth-status" role="alert"></p><div id="auth-forms"><form id="name-form"><label for="made-name">Made-up name</label><input id="made-name" autocomplete="username" required minlength="2" maxlength="24" placeholder="e.g. tara spark"><button class="primary">Send me a code ›</button></form><form id="code-form" hidden><p>Your code is in <a id="postbox" target="_blank" rel="noopener">your postbox ›</a>.</p><label for="digits">Six-digit code</label><input id="digits" inputmode="numeric" autocomplete="one-time-code" required pattern="[0-9]{6}"><button class="primary">Let me in</button><button type="button" id="another-code" class="quiet">Use another name</button></form></div><div id="signed-tools" hidden><p id="signed-name"></p><button id="signout" class="primary">Sign out</button><button id="signout-all" class="quiet">Sign out everywhere</button></div><p class="fine">Made-up names only. Codes last five minutes.</p></dialog>
<script src="town.js"></script><script src="app.js"></script></body></html>`);

const themes = [
  ['#d7ff63','#4a9c85','#091f2e'],['#ffb05b','#f0475f','#2e1548'],['#70e4ee','#2875c2','#0e1b54'],
  ['#c8a0ff','#7150d1','#151b4a'],['#a4f39d','#1d9d95','#072c36'],['#ffe867','#ed8a4a','#3b174c']
];

function wallpaper(i,w,h) {
  const [bright,mid,dark] = themes[i%themes.length];
  return `<rect width="${w}" height="${h}" fill="url(#display)"/>
  <path d="M${-w*.2} ${h*.82}L${w*1.4} ${h*.05}L${w*1.5} ${h*.37}L${-w*.2} ${h*1.12}Z" fill="${mid}" opacity=".5"/>
  <g fill="none" stroke="${bright}" stroke-width="${i%2?12:7}" opacity=".85">
  <ellipse cx="${w*.68}" cy="${h*.53}" rx="${w*.78}" ry="${h*.22}" transform="rotate(-38 ${w*.68} ${h*.53})"/>
  <ellipse cx="${w*.68}" cy="${h*.53}" rx="${w*.52}" ry="${h*.14}" transform="rotate(-38 ${w*.68} ${h*.53})"/>
  </g><path d="M0 ${h*.76}L${w} ${h*.24}V${h}H0Z" fill="${dark}" opacity=".32"/>
  <g fill="${bright}" opacity=".4">${Array.from({length:9},(_,j)=>`<circle cx="${w*.16+(j%3)*7}" cy="${h*.78+Math.floor(j/3)*7}" r="1.2"/>`).join('')}</g>`;
}

phones.forEach(([id,name],i) => {
  const [bright,mid,dark] = themes[i%themes.length];
  for(const color of ['Ink','Sea','Clay']) for(const side of ['front','back']) {
    const suffix=color==='Ink'?'':'-'+color.toLowerCase();
    const paint={Ink:'#253047',Sea:'#287e87',Clay:'#b56f5b'}[color];
    const edge={Ink:'#95a1b5',Sea:'#8ed2cf',Clay:'#e4b5a0'}[color];
    const wide=id==='megha-fold', w=wide?246:178, h=wide?318:342, sw=w-14, sh=h-14, x=(360-w)/2, y=wide?34:24;
    const camera = (cx,cy,r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#080e18" stroke="${edge}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${r*.58}" fill="#182a49"/><circle cx="${cx+2}" cy="${cy-3}" r="${r*.25}" fill="#538296" opacity=".75"/><circle cx="${cx-3}" cy="${cy+4}" r="2" fill="#a9dce8" opacity=".65"/>`;
    const screen = `<rect x="7" y="7" width="${sw}" height="${sh}" rx="18" fill="url(#display)"/><g transform="translate(7 7)" clip-path="url(#screenclip)">${wallpaper(i,sw,sh)}</g>${wide?`<path d="M${w/2} 12v${h-24}" stroke="#04090f" opacity=".32" stroke-width="3"/><path d="M${w/2+2} 12v${h-24}" stroke="#fff" opacity=".16"/>`:''}<circle cx="${w/2}" cy="17" r="4" fill="#080c17"/><path d="M${w/2-20} ${h-15}h40" stroke="#fff" stroke-opacity=".75" stroke-width="3" stroke-linecap="round"/>`;
    const back = `<rect x="13" y="14" width="${i%3===0?79:68}" height="100" rx="15" fill="#111e30" opacity=".68"/>${camera(34,38,15)}${camera(34,82,15)}${i%3===0?camera(69,61,12):''}<circle cx="${i%3===0?70:63}" cy="30" r="5" fill="#e6eddf"/><path d="M${w/2-18} ${h*.62}h36v21h-13v-9h-10v20h23" fill="none" stroke="${edge}" stroke-width="4" opacity=".45"/><text x="${w/2}" y="${h-39}" text-anchor="middle" fill="${edge}" font-size="10" font-family="Arial,sans-serif" letter-spacing="3">${name.split(' ')[0].toUpperCase()}</text>${wide?`<path d="M${w/2} 6v${h-12}" stroke="#091321" stroke-width="4" opacity=".5"/>`:''}`;
    put('images/'+id+'-'+side+suffix+'.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 400" role="img" aria-label="${name} ${side} in ${color}"><defs><linearGradient id="metal" x1="0" y1="0" x2="1" y2=".7"><stop stop-color="${edge}"/><stop offset=".07" stop-color="${paint}"/><stop offset=".8" stop-color="${paint}"/><stop offset="1" stop-color="#101a2b"/></linearGradient><linearGradient id="display" x1=".1" y1="0" x2=".8" y2="1"><stop stop-color="${dark}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></linearGradient><clipPath id="screenclip"><rect width="${sw}" height="${sh}" rx="18"/></clipPath><filter id="shadow" x="-.5" y="-1" width="2" height="3"><feGaussianBlur stdDeviation="5"/></filter></defs><ellipse cx="184" cy="378" rx="${wide?109:83}" ry="9" fill="#0a1325" opacity=".17" filter="url(#shadow)"/><g transform="translate(${x} ${y}) rotate(${i%2?7:-7} ${w/2} ${h/2})"><rect x="-2" y="73" width="4" height="41" rx="2" fill="${edge}"/><rect x="${w-2}" y="85" width="4" height="29" rx="2" fill="${edge}"/><rect width="${w}" height="${h}" rx="24" fill="url(#metal)" stroke="${edge}" stroke-width="1.5"/><path d="M20 3H${w-20}" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>${side==='front'?screen:back}</g></svg>`);
  }
});
