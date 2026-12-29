import { films } from './catalogue.js';

async function bytes(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error('This file could not be loaded.');
  return new Uint8Array(await response.arrayBuffer());
}
function block(size) {
  const data = new Uint8Array(size), view = new DataView(data.buffer);
  return { data, word: (offset, value) => view.setUint16(offset, value, true), number: (offset, value) => view.setUint32(offset, value, true) };
}

// One 24-bit, uncompressed contact sheet. The 56-byte file/pixel offset aligns
// rows to 4-byte boundaries. 56 + 1,086 * 4,604 is exactly 5,000,000 bytes.
async function printSheet() {
  const images = await Promise.all(films.map(async f => {
    const image = new Image();
    image.src = 'films/' + f.id + '.jpg';
    await image.decode();
    return image;
  }));
  const canvas = document.createElement('canvas');
  const w = canvas.width = 1534, h = canvas.height = 1086;
  const c = canvas.getContext('2d', { alpha: false });
  const fill = (color, x, y, width, height) => { c.fillStyle = color; c.fillRect(x, y, width, height); };
  const text = (color, font, x, y, value) => { c.fillStyle = color; c.font = font; c.fillText(value, x, y); };
  const ink = '#14141b', amber = '#ffca72', paper = '#fff3df', grey = '#ccc9c7';
  fill(ink, 0, 0, w, h);
  fill(amber, 58, 52, 14, 77);
  text(paper, 'bold 78px Georgia, serif', 96, 119, 'Lantern Hall');
  text(amber, 'bold 24px monospace', 1155, 103, 'SIX SHORT FILMS');
  fill('#58545d', 58, 165, 1418, 2);
  films.forEach((f, index) => {
    const x = 58 + (index % 3) * 483, y = 212 + Math.floor(index / 3) * 381;
    c.drawImage(images[index], x, y, 452, 254);
    text(amber, 'bold 22px monospace', x, y + 302, '0' + (index + 1));
    text(paper, 'bold 32px Georgia, serif', x + 49, y + 304, f.title);
    text(grey, '20px sans-serif', x + 49, y + 337, '00:16    /    ' + (f.sound === 'clock' ? 'Clockwork' : 'Paper Flutter'));
  });
  fill('#58545d', 58, 970, 1418, 2);
  text(grey, '22px sans-serif', 58, 1027, 'A made-up cinema. Six original studies in shape, sound and time.');
  text(amber, 'bold 22px monospace', 1248, 1027, '01  /  06');
  const pixels = c.getImageData(0, 0, w, h).data;
  const stride = Math.ceil(3 * w / 4) * 4;
  const bmp = block(56 + stride * h);
  bmp.word(0, 0x4d42); bmp.number(2, bmp.data.length); bmp.number(10, 56);
  bmp.number(14, 40); bmp.number(18, w); bmp.number(22, h);
  bmp.word(26, 1); bmp.word(28, 24); bmp.number(34, stride * h);
  bmp.number(38, 5669); bmp.number(42, 5669);
  for (let y = 0; y < h; y++) {
    let source = (h - y - 1) * w * 4, target = 56 + y * stride;
    for (let x = 0; x < w; x++, source += 4) {
      bmp.data[target++] = pixels[source + 2];
      bmp.data[target++] = pixels[source + 1];
      bmp.data[target++] = pixels[source];
    }
  }
  return new Blob([bmp.data], { type: 'image/bmp' });
}

// ZIP store mode, UTF-8 entries and a separate central directory. Only the
// original subtitle and chapter bytes are bundled. No network ZIP service.
function crc32(data) {
  let v = -1;
  for (const b of data) {
    v ^= b;
    for (let i = 0; i < 8; i++) v = (v >>> 1) ^ ((v & 1) ? 0xedb88320 : 0);
  }
  return (~v) >>> 0;
}
async function trackArchive() {
  const entries = await Promise.all(films.flatMap(f => ['en','hi','chapters'].map(async language => {
    const name = f.id + '.' + language + '.vtt';
    return { name: new TextEncoder().encode(name), data: await bytes('films/' + name) };
  })));
  const parts = [], directory = [];
  let offset = 0, count = 0;
  for (const { name, data } of entries) {
    const local = block(30), index = block(46);
    local.number(0, 0x04034b50); local.word(4, 20); local.word(6, 0x800);
    local.word(12, ((2026 - 1980) << 9) | (12 << 5) | 29);
    local.number(14, crc32(data)); local.number(18, data.length); local.number(22, data.length); local.word(26, name.length);
    index.number(0, 0x02014b50); index.word(4, 20);
    index.data.set(local.data.subarray(4), 6); index.number(42, offset);
    parts.push(local.data, name, data);
    directory.push(index.data, name);
    offset += local.data.length + name.length + data.length;
    count += index.data.length + name.length;
  }
  const end = block(22);
  end.number(0, 0x06054b50); end.word(8, entries.length); end.word(10, entries.length);
  end.number(12, count); end.number(16, offset);
  return new Blob([...parts, ...directory, end.data], { type: 'application/zip' });
}
export async function download(file) {
  const blob = file.id === 'sheet' ? await printSheet() : file.id === 'tracks' ? await trackArchive() :
    new Blob([await bytes(file.path)], { type: file.kind === 'VTT' ? 'text/vtt;charset=utf-8' : 'image/jpeg' });
  const a = document.createElement('a');
  a.download = file.name;
  a.href = URL.createObjectURL(blob);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  return blob.size;
}
