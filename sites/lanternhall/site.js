import { films, files, media, seconds, preview } from './pages/catalogue.js';

const has = (list, id) => Array.isArray(list) && list.includes(id);
const archiveEnd = Date.parse('2026-12-28T22:00:00+05:30');

export default {
  name: 'lanternhall', title: 'Lantern Hall', words: 'six short films, two sounds and a box of downloads', keep: 'local',
  rules: { gone: [], locked: [], featured: 'orbit-study', expired: [] },
  start: () => ({}),
  call({ method, path, query, body, now, rules, who, person, need, refuse }) {
    const gone = films.filter(f => has(rules.gone, f.id)).map(f => f.id);
    const locked = films.filter(f => has(rules.locked, f.id)).map(f => f.id);
    const first = films.find(f => f.id === rules.featured && !gone.includes(f.id)) ||
      films.find(f => !gone.includes(f.id)) || films[0];
    const expired = files.filter(f => has(rules.expired, f.id) || (f.id === 'archive' && now >= archiveEnd)).map(f => f.id);
    const item = id => {
      if (!media(id)) refuse(404, 'There is no film or sound with that name.');
      if (gone.includes(id)) refuse(410, 'This film is not available. Pick another from the programme.', { gone: true, id, now });
      return { id, now, limit: !who && locked.includes(id) ? preview : seconds,
        position: person?.progress?.[id]?.ms ?? 0, gone, locked };
    };
    if (method === 'GET' && path === '/library') return {
      now, featured: first.id, locked, gone, expired, progress: person?.progress || {}
    };
    if (method === 'GET' && path === '/open') return item(query.id);
    if (method === 'POST' && path === '/progress') {
      need();
      const { id, ms } = body;
      item(id);
      if (!Number.isInteger(ms) || ms < 0 || ms > seconds * 1000) refuse(400, 'Choose a position between 0 and 16 seconds.');
      const positions = person.progress ||= {};
      if (ms === 0 || ms === seconds * 1000) delete positions[id];
      else positions[id] = { ms, at: now };
      return { id, now, position: positions[id]?.ms ?? 0 };
    }
    if (method === 'GET' && path === '/file') {
      const file = files.find(f => f.id === query.id);
      if (!file) refuse(404, 'That file is missing.');
      if (expired.includes(file.id)) refuse(410, 'This download link has expired. Choose another file.', { expired: true, now });
      return { now, file };
    }
    refuse(404, 'That screen is not available.');
  }
};
