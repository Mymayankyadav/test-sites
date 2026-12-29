// The smallest site: a wall on which signed-in people write a line. It shows everything a site can use.
export default {
  name: 'wall', title: 'The Wall', words: 'one line each, for everybody to read', keep: 'local',
  rules: { most: 200 },                                  // can be changed from outside while testing; signIn time (minutes), idle, slow, down and ahead exist for every site
  start: () => ({ lines: [] }),                          // the memory of the whole site, small: at most 300 kB
  call({ method, path, body, now, rules, who, browser, person, shared, refuse, need, mail }) {
    if (path === '/lines' && method === 'GET') { browser.visits = (browser.visits || 0) + 1; return { lines: shared.lines, visits: browser.visits }; }
    if (path === '/lines') {
      need();                                            // refuses with 401 when nobody is signed in
      const words = String(body.words || '').trim();
      if (!words) refuse(400, 'Write something first.');
      if (words.length > rules.most) refuse(400, 'At most ' + rules.most + ' letters.');
      shared.lines.unshift({ who, words, at: now }); shared.lines.length = Math.min(shared.lines.length, 50);
      person.written = (person.written || 0) + 1;        // the memory of this person, on all their devices
      mail(who, 'Your line is on the wall: ' + words);
      return { lines: shared.lines, written: person.written };
    }
    refuse(404, 'There is no such call.');
  }
};
