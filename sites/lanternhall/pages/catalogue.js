// IDs match the filenames and the supplied two encodings of each short.
export const films = [
  { id: 'orbit-study', title: 'Orbit Study', blurb: 'Three small moons pass a lantern at different speeds.', sound: 'clock' },
  { id: 'paper-boats', title: 'Paper Boats', blurb: 'Three folded boats ride a slow tide across the frame.', sound: 'paper' },
  { id: 'pendulum-room', title: 'Pendulum Room', blurb: 'Three pendulums swing together, then drift out of step.', sound: 'clock' },
  { id: 'passing-windows', title: 'Passing Windows', blurb: 'Paper shades trade the last warm light of the day.', sound: 'paper' },
  { id: 'colour-walk', title: 'Colour Walk', blurb: 'A trail of glowing tiles follows three circles across a grid.', sound: 'clock' },
  { id: 'night-signals', title: 'Night Signals', blurb: 'A lantern sweeps the sky as distant lights answer.', sound: 'paper' }
];
export const sounds = [
  { id: 'clock', title: 'Clockwork', blurb: 'A small mechanical clock marks out sixteen seconds.', audio: 'clock-audible.mp3' },
  { id: 'paper', title: 'Paper Flutter', blurb: 'Paper lifts, settles and taps against the table.', audio: 'paper-audible.mp3' }
];
export const pieces = [...films, ...sounds];
export const media = id => pieces.find(f => f.id === id);
export const chapters = [{ at: 0, title: 'Opening' }, { at: 5, title: 'In motion' }, { at: 11, title: 'Return' }];
export const seconds = 16, preview = 5, nextDelay = 8;
export const files = [
  { id: 'poster', title: 'Orbit Study poster', kind: 'JPG', size: '10.4 kB', name: 'Orbit-Study.jpg', path: 'films/orbit-study.jpg' },
  { id: 'sheet', title: 'Six-film print', kind: 'BMP', size: '5 MB', name: 'Lantern-Hall-collection.bmp' },
  { id: 'hindi', title: 'Paper Boats · Hindi', kind: 'VTT', size: '465 bytes', name: 'कागज़-की-नावें.vtt', path: 'films/paper-boats.hi.vtt' },
  { id: 'tracks', title: 'Subtitles and chapters', kind: 'ZIP', size: '18 tracks', name: 'Lantern-Hall-tracks.zip' },
  { id: 'archive', title: 'Opening night poster', kind: 'JPG', size: 'Archive', name: 'Opening-night.jpg', path: 'films/night-signals.jpg' }
];
export const format = n => Math.floor(Math.max(0, n) / 60) + ':' + String(Math.floor(Math.max(0, n)) % 60).padStart(2, '0');
export const groupOf = id => media(id)?.audio ? sounds : films;
export function neighbour(id, dir, gone) {
  const group = groupOf(id);
  const i = group.findIndex(f => f.id === id);
  for (let j = i + dir; j >= 0 && j < group.length; j += dir)
    if (!gone.includes(group[j].id)) return group[j];
  return null;
}
