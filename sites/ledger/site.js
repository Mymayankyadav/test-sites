import { ARTICLES } from './content.js';

const byId = Object.fromEntries(ARTICLES.map(article => [article.id, article]));
const clone = value => JSON.parse(JSON.stringify(value));
const words = (value, maximum) => String(value ?? '').trim().slice(0, maximum);
const includes = (list, value) => Array.isArray(list) && list.includes(value);
const readsOf = (...lists) => [...new Set(lists.flatMap(list => Array.isArray(list) ? list : []).filter(id => byId[id]))];
const articleWords = article => (article.parts ? article.parts.flatMap(part => part.paragraphs) : article.paragraphs || []).join(' ').trim().split(/\s+/u).filter(Boolean).length;
const metadata = article => ({
  id: article.id, title: article.title, section: article.section, dek: article.dek,
  byline: article.byline, lang: article.lang || 'en', kind: article.kind || 'article',
  at: article.at, cover: article.cover, future: !!article.future,
  partsCount: article.parts?.length || 1, wordCount: articleWords(article), readMinutes: Math.max(1, Math.ceil(articleWords(article) / 220))
});

export default {
  name: 'ledger', title: 'The Ledger', words: 'A made-up newspaper. A closer look at ordinary things.', keep: 'local',
  rules: { free: 3, subscriber: [], breaking: '', corrections: {}, removed: [], commentsClosed: [], released: [] },
  start: () => ({ comments: [], nextComment: 1 }),
  arrive({ browser, person }) {
    person.reads = readsOf(person.reads, browser.reads);
    if (!person.newsletter && browser.newsletter) person.newsletter = browser.newsletter;
  },
  call({ method, path, query = {}, body = {}, now, rules, who, browser, person, shared, need, refuse, mail }) {
    const available = article => article && (!article.future || includes(rules.released, article.id));
    const find = raw => {
      const article = byId[String(raw || '')];
      if (!available(article)) refuse(404, 'This story is not in the current edition. Try the front page.');
      return article;
    };
    const isSubscriber = () => !!who && (includes(rules.subscriber, who) || !!person.demoSubscriber);
    const readList = () => readsOf(browser.reads, person && person.reads);
    const meter = () => {
      const reads = readList(), free = Number.isInteger(rules.free) && rules.free >= 0 ? Math.min(rules.free, 100) : 3;
      const subscriber = isSubscriber(), limit = free + (who ? 5 : 0);
      return { used: reads.length, limit, remaining: subscriber ? null : Math.max(0, limit - reads.length), signedIn: !!who, subscriber, reads };
    };
    const canRead = article => {
      const m = meter();
      return m.subscriber || m.reads.includes(article.id) || m.used < m.limit;
    };
    const alreadyRead = article => isSubscriber() || readList().includes(article.id);
    const removed = article => includes(rules.removed, article.id);
    const commentsOpen = article => !removed(article) && !includes(rules.commentsClosed, article.id);
    const correction = article => words(rules.corrections && rules.corrections[article.id], 900) || null;
    const breaking = words(rules.breaking, 500);
    const remember = article => {
      const reads = readsOf(readList(), [article.id]);
      browser.reads = reads;
      if (person) person.reads = reads;
    };
    const commentsView = article => ({
      comments: (shared.comments || []).filter(comment => comment.article === article.id).map(comment => ({ ...comment, mine: !!who && comment.who === who })),
      open: commentsOpen(article), now
    });

    if (method === 'GET' && path === '/edition') {
      return {
        articles: ARTICLES.filter(available).map(article => ({ ...metadata(article), removed: removed(article), corrected: !!correction(article) })),
        breaking, meter: meter(), now
      };
    }
    if (method === 'GET' && path === '/article') {
      const article = find(query.id), parts = article.parts?.length || 1;
      const requestedPart = Number(query.part || 1);
      if (!Number.isInteger(requestedPart) || requestedPart < 1 || requestedPart > parts) refuse(400, 'Choose a part from 1 to ' + parts + '.');
      const common = { breaking, now, part: requestedPart, parts, correction: correction(article), commentsOpen: commentsOpen(article) };
      if (removed(article)) return {
        ...common, article: metadata(article), access: 'removed', paywall: false, removed: true,
        removalReason: 'The editors withdrew this made-up story for review. It is not available to read or comment on.', meter: meter()
      };
      if (!canRead(article)) return {
        ...common, article: metadata(article), access: 'paywall', paywall: true, removed: false,
        meter: meter(), message: who ? 'You have read your free stories. Become a made-up subscriber to keep reading.' : 'You have read your free stories. Sign in for five more.'
      };
      remember(article);
      const content = { ...metadata(article), paragraphs: clone(article.parts ? article.parts[requestedPart - 1].paragraphs : article.paragraphs || []) };
      if (article.parts) {
        content.parts = article.parts.map((part, index) => ({ title: part.title, index: index + 1 }));
        content.partTitle = article.parts[requestedPart - 1].title;
        if (query.print === '1') content.printParts = clone(article.parts);
      }
      for (const key of ['images', 'table', 'chart']) if (article[key]) content[key] = clone(article[key]);
      let live = null;
      if (article.kind === 'live' || article.liveUpdates?.length) {
        const updates = article.liveUpdates?.length ? article.liveUpdates : ['The reading room is open. Our made-up reporter is listening.'];
        const tick = Math.floor(now / 20000), index = ((tick % updates.length) + updates.length) % updates.length;
        live = { index, words: updates[index], at: tick * 20000, nextAt: (tick + 1) * 20000 };
      }
      return { ...common, article: content, access: 'full', paywall: false, removed: false, meter: meter(), live };
    }
    if (method === 'GET' && path === '/comments') {
      const article = find(query.article);
      if (removed(article)) refuse(410, 'This story was withdrawn, so its comments are not available.');
      if (!alreadyRead(article)) refuse(403, 'Open this story before reading its comments.', { needArticle: true });
      return commentsView(article);
    }
    if (method === 'POST' && path === '/comments') {
      need();
      const article = find(body.article);
      if (!commentsOpen(article)) refuse(403, removed(article) ? 'This story was withdrawn. Comments are unavailable.' : 'Comments are closed for this story. Your draft is still yours to keep.');
      if (!alreadyRead(article)) refuse(403, 'Read this story before adding a comment.', { needArticle: true });
      const message = String(body.words ?? '').trim();
      if (!message) refuse(400, 'Write a comment first.', { fields: { words: 'Write a few words before posting.' } });
      if (message.length > 600) refuse(400, 'Keep your comment to 600 characters.', { fields: { words: 'This comment is too long. The limit is 600 characters.' } });
      shared.comments = [{ id: 'LC-' + shared.nextComment++, article: article.id, who, words: message, at: now }, ...(shared.comments || [])].slice(0, 160);
      while (shared.comments.length && new TextEncoder().encode(JSON.stringify(shared)).length > 240000) shared.comments.pop();
      return { ...commentsView(article), message: 'Your comment is on the page.' };
    }
    if (method === 'POST' && path === '/newsletter') {
      const email = words(body.email, 254).toLowerCase();
      if (!/^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.test$/i.test(email))
        refuse(400, 'Use a made-up email ending in .test, such as reader@example.test.', { fields: { email: 'Use a made-up .test address only.' } });
      browser.newsletter = email;
      if (person) person.newsletter = email;
      if (who) mail(who, 'You joined The Ledger’s made-up newsletter as ' + email + '. No real email will be sent.');
      return { subscribed: true, email, message: 'You are on our made-up list. No real email will be sent.', now };
    }
    if (method === 'POST' && path === '/subscribe') {
      need();
      const fresh = !person.demoSubscriber;
      person.demoSubscriber = true;
      if (fresh) mail(who, 'Your made-up Ledger subscription is active. Every story is open. There is no payment and no renewal.');
      return { subscribed: true, meter: meter(), message: 'Every story is open. Your subscription is made up; no money is taken.', now };
    }
    refuse(404, 'That Ledger page is not available. Try the front page.');
  }
};
