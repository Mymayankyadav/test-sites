const marks = {
  play:'M6 4v16l13-8z', pause:'M6 5h4v14H6zM14 5h4v14h-4z',
  next:'M5 5l10 7-10 7zM18 5v14', previous:'M19 5 9 12l10 7zM6 5v14',
  sound:'M3 9v6h4l5 4V5L7 9zm12 0q3 3 0 6m3-9q6 6 0 12',
  mute:'M3 9v6h4l5 4V5L7 9zm13 1 5 5m0-5-5 5',
  full:'M9 4H4v5m0 6v5h5m6 0h5v-5m0-6V4h-5',
  shrink:'M4 9h5V4m0 16v-5H4m16 0h-5v5m0-16v5h5',
  frame:'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2Zm6 7h9v6h-9z',
  films:'M3 5h18v14H3zm0 4h18M6 5l3 4m3-4 3 4',
  music:'M3 10v4m4-9v14m5-16v18m5-14v10m4-7v4',
  arrow:'M4 12h16m-6-6 6 6-6 6', back:'M20 12H4m6-6-6 6 6 6', down:'M7 10l5 5 5-5',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  repeat:'M5 4v6h6M5 10a8 8 0 1 1 1 8',
  lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2Zm2 0V7a4 4 0 1 1 8 0v3m-4 4v3',
  signin:'M4 21q0-7 8-7t8 7M16 7a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
  close:'M6 6l12 12m-12 0L18 6',
  search:'M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0zm-2 4 6 6',
  sun:'M12 2v20M2 12h20M5 5l14 14M5 19 19 5',
  chapter:'M3 5h18v14H3zm5 0v14M15 5v14',
  picture:'M3 4h18v16H3zm0 12 6-6 5 5 3-3 4 4M17 8h.01',
  text:'M5 3h10l4 4v14H5zm4 6h3m-3 4h6m-6 4h6',
  archive:'M4 6h16v14H4zm-1-3h18v4H3zm6 8h6',
  check:'M4 12l5 5 11-11',
  screen:'M3 5h18v13H3zm6 16h6m-3 0v-3'
};
export const icon = (id, size = 20) =>
  '<svg class="icon" aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="' +
  (['play','pause','next','previous'].includes(id) ? 'currentColor' : 'none') +
  '" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + marks[id] + '"/></svg>';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const press = (id, symbol, name, style = 'iconbutton') =>
  '<button type="button" id="' + id + '" class="' + style + '" aria-label="' + esc(name) + '" title="' + esc(name) + '">' + icon(symbol) + '</button>';
export const setMark = (button, symbol, name) => {
  button.title = name;
  button.setAttribute('aria-label', name);
  button.innerHTML = icon(symbol);
};
export const pad = value => String(value).padStart(2,'0');
