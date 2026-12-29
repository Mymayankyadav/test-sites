// Small pen drawings used by the mailbox. No icon font or external resources.
const paths = {
  inbox:'M5 4h14l3 10v6H2v-6ZM2 14h6l1.5 3h5l1.5-3h6',
  sent:'M3 4l19 8-19 8 3-8Zm3 8h16',
  star:'M12 2l3.1 6.6 7.1 1-5.2 5 .9 7-5.9-3.5-6 3.5 1-7-5.2-5 7.1-1Z',
  draft:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6M9 17h5',
  archive:'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
  trash:'M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7M14 10v7',
  settings:'M10 2h4l.6 3 2 .9 2.6-1.1 2.1 3.6-2.4 2 .1 3.1 2.3 2-2.1 3.6-2.6-1.1-2 .9L14 22h-4l-.6-3-2-.9-2.6 1.1-2.1-3.6 2.4-2L5 10.5l-2.3-2 2.1-3.6L7.4 6l2-.9ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  write:'M4 15 16 3c1.8-1.8 6.8 3.2 5 5L9 20l-6 1ZM14 5l5 5M4 15l5 5',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  close:'M6 6l12 12M6 18 18 6',
  menu:'M3 6h18M3 12h18M3 18h13',
  back:'M20 12H4M11 5l-7 7 7 7',
  down:'M5 9l7 7 7-7',
  next:'M9 5l7 7-7 7',
  right:'M4 12h16M13 5l7 7-7 7',
  refresh:'M20 6v5h-5M4 18v-5h5M20 11A8 8 0 0 0 5 8M4 13a8 8 0 0 0 15 3',
  reply:'M11 5 3 12l8 7v-5q7-1 10 5c0-7-3-10-10-10Z',
  clip:'M20 10 10.5 19.5a5.7 5.7 0 0 1-8-8l9-9a4 4 0 0 1 5.7 5.7L8.8 16.6a2.1 2.1 0 1 1-3-3L14 5.5',
  photo:'M3 4h18v16H3zM3 16l6-6 6 6 2-2 4 4M17 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  calendar:'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M8 15h2M14 15h2',
  download:'M12 3v12M7 10l5 5 5-5M4 15v5h16v-5',
  check:'M4 12l6 6L21 6',
  alert:'M12 8v5M12 16h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  done:'M8 12l3 3 5-6M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  mail:'M2 5h20v14H2zM2 6l10 8 10-8',
  unread:'M11 5H2v14h20v-8M2 6l10 8 4-3M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  external:'M11 4H4v16h16v-7M14 3h7v7M21 3l-9 9',
  shield:'M12 2 4 6v6q0 6 8 10 8-4 8-10V6ZM9 12l2 2 4-5',
  power:'M13 2 4 14h7l-1 8 10-13h-8Z',
  parcel:'M3 7 12 3l9 4v10l-9 4-9-4ZM3 7l9 4 9-4m-9 4v10M7.5 5 17 9',
  pencil:'M5 17 15 7l4 4L9 21H5ZM15 7l3-3 4 4-3 3M3 7l4-4 4 4-4 4ZM14 17l4-4 4 4-4 4Z',
  newspaper:'M5 4h15v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8h3ZM5 8v10M9 8h7M9 12h7M9 16h3',
  leaf:'M5 18Q0 5 20 3q1 20-15 15ZM3 21 15 9',
  exit:'M11 4H4v16h7m-1-8h11m-5-5 5 5-5 5',
  eyeoff:'M4 4l16 16M6 6q-3 2-5 6 6 9 15 6M10 5q8-1 13 7-1 2-3 4M10 10a3 3 0 0 0 4 4',
  undo:'M10 5 4 11l6 6M4 11h9q7 0 7 8'
};
function icon(name, size = 21, solid = false) {
  return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="'+(solid ? 'currentColor' : 'none')+'" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
}
const tones = {
  tara: ['#ffd37c','#b96b44','#352731','#088277'],
  prof: ['#c8deff','#c58459','#eef4f0','#374c71'],
  avi: ['#80d9b4','#d68b57','#4f3534','#304c56'],
  mia: ['#ffd2ce','#de9267','#5d3638','#bd4c44'],
  nikhil: ['#f7d4ae','#a55a39','#36292f','#206469'],
  vani: ['#d6ceff','#aa634e','#422447','#236b73']
};
function portrait(key) {
  const [sky, skin, hair, shirt] = tones[key];
  const long = ['tara','mia','vani'].includes(key);
  const glasses = ['prof','nikhil','mia'].includes(key);
  return '<svg aria-hidden="true" viewBox="0 0 48 48" width="100%" height="100%">'+
    '<path fill="'+sky+'" d="M0 0h48v48H0z"/><path fill="'+hair+'" d="'+(long?'M8 40Q3 5 23 5Q44 2 42 39Z':'M10 23Q6 3 24 5Q44 4 38 23Z')+'"/>'+
    '<path fill="'+shirt+'" d="M4 49Q7 35 24 35T44 49Z"/>'+
    '<path fill="'+skin+'" d="M20 30h8v9q-4 6-8 0Z"/><ellipse cx="24" cy="22" rx="12.5" ry="14" fill="'+skin+'"/>'+
    '<path fill="'+hair+'" d="'+(key==='prof'?'M10 22Q8 4 24 5Q42 4 38 22L34 19V11L24 13L15 11V19Z':long?'M10 23Q6 5 24 5Q41 4 39 23Q30 20 25 11Q22 18 10 23Z':'M10 20Q10 5 25 4Q42 3 38 22L32 14Q25 17 15 15L13 21Z')+'"/>'+
    '<g fill="#241e25"><circle cx="19" cy="22" r="1.35"/><circle cx="29" cy="22" r="1.35"/></g>'+
    (glasses?'<g fill="none" stroke="#263035" stroke-width="1.5"><circle cx="18" cy="22" r="4"/><circle cx="30" cy="22" r="4"/><path d="M22 22h4"/></g>':'')+
    (key==='prof'?'<path fill="#f7fbf9" d="M18 30q6-7 12 0Z"/>':'<path d="M20 28q4 4 8 0" fill="none" stroke="#653637" stroke-width="1.5" stroke-linecap="round"/>')+
    (long?'<g fill="#ffe47b"><circle cx="12" cy="28" r="1.6"/><circle cx="36" cy="28" r="1.6"/></g>':'')+'</svg>';
}
const business = { press:['#433a88','#ffe49a','newspaper'], club:['#c9e9dd','#086253','pencil'], power:['#fff0bd','#9a5900','power'], shop:['#ffdfcc','#9f411c','parcel'], train:['#d6e5fd','#2e5996','sent'], garden:['#d9ecc5','#3e7128','leaf'] };
function avatar(m) {
  const b = business[m.sender];
  let body = '', style = '';
  if (tones[m.sender]) body = portrait(m.sender);
  else if (b) { style = ' style="background:'+b[0]+';color:'+b[1]+'"'; body = icon(b[2], 23); }
  else body = initials(m.senderName);
  return '<span aria-hidden="true" class="avatar"'+style+'>'+body+'</span>';
}
