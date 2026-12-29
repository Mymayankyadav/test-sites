// The date on a page always comes from the campus clock, including on a phone in another zone.
export const $ = id => document.getElementById(id);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, x => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[x]);
export const query = new URLSearchParams(location.search);
export const page = document.body.dataset.page;
export const link = (href, text, extra = '') => '<a href="' + esc(href) + '" ' + extra + '>' + esc(text) + '</a>';
export const pad = n => String(n).padStart(2, '0');
const format = (v, options) => new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'Asia/Kolkata' }).format(v);
export const date = (v, year = false) => format(v, { day:'numeric', month:'short', ...(year ? {year:'numeric'} : {}) });
export const dayName = v => format(v, { weekday:'short' });
export const time = v => format(v, { hour:'2-digit', minute:'2-digit', hourCycle:'h23' });
export const stamp = v => date(v, true) + ' · ' + time(v);
export const range = p => time(p.start) + '–' + time(p.end);
export const course = (d, id) => d.courses.find(c => c.id === id);
export const note = (c, n) => 'notes/' + c.id + '-' + pad(n) + '.pdf';
export const hint = words => '<p class="hint">' + esc(words) + '</p>';
export function heading(label, title, intro = '') {
  document.title = title + ' · Meridian University';
  return '<div class="title"><span class="eyebrow">' + esc(label) + '</span><h1>' + esc(title) + '</h1>' +
    (intro ? '<p>' + esc(intro) + '</p>' : '') + '</div>';
}
export const tag = words => {
  const tone = ['Late','Taken back','Closed'].includes(words) ? 'red' :
    ['Due tomorrow','Due today','Draft kept'].includes(words) ? 'gold' :
    ['Marked','Handed in again'].includes(words) ? 'blue' : words === 'Read' ? 'gray' : 'green';
  return '<span class="badge ' + tone + '">' + esc(words) + '</span>';
};
export const empty = (text, href, label) => '<div class="empty"><p>' + esc(text) + '</p>' + link(href, label) + '</div>';
export function read(key, fallback) {
  try { return JSON.parse(sessionStorage.getItem('mu.' + key)) ?? fallback; } catch { return fallback; }
}
export function write(key, data) {
  try {
    if (data === null) sessionStorage.removeItem('mu.' + key);
    else sessionStorage.setItem('mu.' + key, JSON.stringify(data));
    return true;
  } catch { return false; }
}
export function busy(form, yes) {
  form.setAttribute('aria-busy', String(yes));
  form.querySelectorAll('button,input,select,textarea').forEach(field => { field.disabled = yes; });
}
export const crumbs = (url, words) => '<div class="crumb">' + link(url, '‹  ' + words) + '</div>';
export const lecturePDF = (c, n, label) => link(note(c, n), label, 'download class="pdf"');
