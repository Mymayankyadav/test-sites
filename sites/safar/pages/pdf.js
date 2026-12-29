import { station, pretty, hhmm, price, dayOf, duration } from './rail.js';
import { assigned } from './ui.js';

// A single A4 page. PDF text uses the standard fonts. A tiny, tagged image is
// used only for a name requiring glyphs outside those fonts.
export function ticketPdf(t) {
  const r = t.train;
  const inks = { green: '.06 .26 .24', coral: '.75 .23 .09', pale: '.91 .96 .94', cream: '.99 .96 .91', white: '1 1 1', grey: '.32 .40 .39' };
  const stream = [], extra = [];
  const rect = (x, y, w, h, color) => stream.push(inks[color] + ' rg ' + x + ' ' + (842 - y - h) + ' ' + w + ' ' + h + ' re f');
  const write = (x, y, size, text, weight = 'B', color = 'green') => {
    const safe = String(text).replace(/[\\()]/g, '\\$&')
      .replace(/[\xa0-\xff]/g, c => '\\' + c.charCodeAt(0).toString(8).padStart(3, '0'));
    stream.push('BT ' + inks[color] + ' rg /' + weight + ' ' + size + ' Tf ' + x + ' ' + (842 - y) + ' Td (' + safe + ') Tj ET');
  };
  const label = (x, y, words) => write(x, y, 10, words, 'B', 'grey');
  const money = n => price(n, 'INR ');
  function name(y, words) {
    const canvas = document.createElement('canvas');
    const c = canvas.getContext('2d');
    c.font = 'bold 15px Arial, sans-serif';
    const size = Math.min(15, Math.floor(15 * 338 / c.measureText(words).width));
    if (/^[\x20-\x7e\xa0-\xff]+$/.test(words)) { write(65, y, size, words); return; }
    canvas.width = 1040; canvas.height = 78;
    c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height);
    c.font = 'bold ' + size * 3 + 'px Arial, sans-serif'; c.fillStyle = '#10423e';
    c.fillText(words, 0, 55, canvas.width);
    const hex = (n, width) => n.toString(16).padStart(width, '0');
    const jpg = [...atob(canvas.toDataURL('image/jpeg', .96).split(',')[1])].map(s => hex(s.charCodeAt(0), 2)).join('') + '>';
    const actual = words.split('').map(s => hex(s.charCodeAt(0), 4)).join('');
    const key = 'N' + extra.length;
    extra.push('<< /Type /XObject /Subtype /Image /Width 1040 /Height 78 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode] /Length ' +
      jpg.length + ' >>\nstream\n' + jpg + '\nendstream');
    stream.push('q 346 0 0 26 65 ' + (842 - y - 8) + ' cm /' + key + ' Do Q');
    // Supply a selectable text equivalent at the same baseline as the rendered name.
    stream.push('/Span << /ActualText <FEFF' + actual + '> >> BDC q BT /R ' + size +
      ' Tf 3 Tr 65 ' + (842 - y) + ' Td (' + 'x'.repeat(words.length) + ') Tj ET Q EMC');
  }
  rect(38, 36, 519, 81, 'green');
  rect(38, 117, 519, 5, 'coral');
  write(61, 84, 30, 'Safar', 'B', 'white');
  write(396, 68, 11, 'JOURNEY RECORD', 'B', 'white');
  write(396, 94, 20, t.ref, 'B', 'white');
  rect(38, 128, 519, 50, 'pale');
  const status = t.cancelled ? 'CANCELLED' : t.first ? 'WAITING LIST' : 'BOOKED';
  write(63, 159, 14, status, 'B', t.cancelled ? 'coral' : 'green');
  write(371, 159, 15, pretty(r.date, true));
  label(63, 213, 'FROM'); label(350, 213, 'TO');
  write(63, 243, 23, station(r.from).name);
  write(350, 243, 23, station(r.to).name);
  write(63, 270, 18, hhmm(r.depart)); write(350, 270, 18, hhmm(r.arrive));
  write(236, 252, 12, duration(r.mins), 'R', 'grey');
  write(63, 290, 12, pretty(dayOf(r.depart), true), 'R');
  write(350, 290, 12, pretty(dayOf(r.arrive), true), 'R');
  rect(38, 314, 519, 94, 'cream');
  write(63, 341, 16, r.name + '   #' + r.id);
  write(63, 365, 13, 'Platform ' + r.platform + (r.platform !== r.original ? ' (changed from ' + r.original + ')' : '') +
    (t.first ? '     /     No seat assigned' : '     /     Coach C1'), 'R');
  write(63, 389, 12, t.cancelled ? 'This journey is cancelled.' : r.delay ?
    'Delayed ' + r.delay + ' min.  Scheduled departure ' + hhmm(r.planned) + '.' : 'Times are in IST.', 'B', 'coral');
  label(63, 443, 'TRAVELLER'); label(430, 443, t.first ? 'POSITION' : 'SEAT');
  t.names.forEach((n, i) => {
    const y = 473 + 36 * i;
    name(y, n);
    write(430, y, 15, assigned(t, i));
    rect(63, y + 11, 467, 1, 'pale');
  });
  rect(38, 615, 519, 58, 'green');
  write(63, 650, 16, 'Ticket total', 'B', 'white');
  write(360, 650, 18, money(t.bill.total), 'B', 'white');
  write(63, 699, 12, t.bill.count + ' x ' + money(t.bill.fare) + '   +   ' + money(t.bill.fee) + ' booking fee', 'R');
  if (t.cancelled) write(63, 726, 13, 'Refund due: ' + money(t.cancelled.refund), 'B', 'coral');
  write(63, 768, 13, 'Made-up ticket. Invalid for travel. No money was taken.');
  write(63, 789, 11, 'Check My journeys on Safar for updates. All times are in IST.', 'R', 'grey');
  const content = stream.join('\n');
  const images = extra.map((_, i) => '/N' + i + ' ' + (i + 7) + ' 0 R').join(' ');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /R 4 0 R /B 5 0 R >> /XObject << ' +
      images + ' >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream', ...extra
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((obj, i) => {
    offsets.push(String(pdf.length).padStart(10, '0') + ' 00000 n \n');
    pdf += (i + 1) + ' 0 obj\n' + obj + '\nendobj\n';
  });
  const pointer = pdf.length;
  pdf += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n' + offsets.join('') +
    'trailer\n<< /Root 1 0 R /Size ' + (objects.length + 1) + ' >>\nstartxref\n' + pointer + '\n%%EOF\n';
  return new Blob([pdf], { type: 'application/pdf' });
}
export function downloadTicket(t) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(ticketPdf(t));
  link.download = 'Safar-' + t.ref + '.pdf';
  document.body.appendChild(link);
  link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
