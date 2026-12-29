// The postbox: made-up mail for made-up people. Codes and news of the shops arrive here. Anybody may look into any box.

function postboxShell(at) {
  at = at || {};
  var b = at.base || '';
  return page('Postbox', b + '/postbox.css',
    '<header><svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><path d="M4 12a7 7 0 0 1 14 0v13H4z" fill="#f4b63f"/><path d="M11 5h8a7 7 0 0 1 7 7v13H18V12a7 7 0 0 0-7-7z" fill="#d9902a"/><rect x="7" y="13" width="8" height="2.6" rx="1.3" fill="#14403a"/></svg><h1>Postbox</h1></header>' +
    '<main><form id="who"><label for="name">Whose post?</label><div><input id="name" name="name" autocomplete="off" autocapitalize="none" maxlength="24" placeholder="a made-up name"><button>Open</button></div></form>' +
    '<ul id="post" aria-live="polite"></ul><p id="say"></p></main><footer>Made-up mail for tests. Nothing real is sent here.</footer>' +
    '<script src="' + b + '/postbox.js" data-api="' + esc(at.api || '') + '"></script>', at.head);
}

/** The newest twenty for one name, newest first. */
function postOf(name) {
  var key = nameKey(name);
  return state.mail.filter(function (m) { return m.to === key; }).slice(-20).reverse().map(function (m) { return { from: m.from, words: m.words, at: dateText(m.at) }; });
}

function postboxShop(req) {
  if (req.path === '/postbox.css') return cssRes(ASSETS['postbox.css']);
  if (req.path === '/postbox.js') return jsRes(ASSETS['postbox.client.js']);
  if (req.path === '/api/messages') return jsonRes({ messages: postOf(req.query['for']) });
  return htmlRes(postboxShell(), req.path === '/' ? 200 : 404);
}
