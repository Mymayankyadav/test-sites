// The door from a page to its server. Every site gets a copy of its own with the four words filled in.
//   town.get('/products?q=tea')   town.post('/cart', { id: 3 })   both give { ok, status, me, over, error?, needSignIn?, … }
//   town.askCode('ravi')   town.giveCode('123456')   town.signOut(everywhere)   town.me = null or { name, since, until }
//   town.on(function (me, over) { … }) when it changes who is signed in; over = the sign-in has just ended by itself.   town.postbox(name) = where the code arrives
(function () {
  'use strict';
  var API = 'https://etopfjhowlrhlcehepzr.supabase.co/functions/v1/town/yantrabazaar', SITE = 'yantrabazaar', KEEP = 'local', POSTBOX = '/test-sites/postbox/', KEY = SITE + '.session', ears = [], root = new URL('.', document.currentScript.src).pathname;
  function token(t) {
    try {
      if (KEEP === 'cookie') {
        if (t === undefined) return (document.cookie.match(new RegExp('(?:^|; )' + SITE + '_session=([0-9a-f]+)')) || [])[1] || '';
        document.cookie = SITE + '_session=' + t + '; path=' + root + '; max-age=2592000; samesite=lax' + (location.protocol === 'https:' ? '; secure' : ''); return t;
      }
      var box = KEEP === 'tab' ? sessionStorage : localStorage; if (t === undefined) return box.getItem(KEY) || ''; box.setItem(KEY, t);
    } catch (e) { return ''; }
  }
  function ask(method, path, body) {
    var headers = body ? { 'content-type': 'application/json' } : {}; if (token()) headers.authorization = 'Bearer ' + token();
    return fetch(API + path, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined }).then(function (r) {
      var fresh = r.headers.get('x-session'); if (fresh) token(fresh);
      return r.json().then(function (d) {
        d.ok = r.ok; d.status = r.status; var was = JSON.stringify(town.me && town.me.name);
        if (d.me !== undefined) { town.me = d.me; if (d.over || JSON.stringify(d.me && d.me.name) !== was) ears.forEach(function (f) { f(town.me, !!d.over); }); }
        return d;
      });
    }).catch(function () { return { ok: false, status: 0, error: 'No connection. Please try again.' }; });
  }
  var town = window.town = {
    me: null, get: function (path) { return ask('GET', path); }, post: function (path, body) { return ask('POST', path, body || {}); },
    askCode: function (name) { return ask('POST', '/signin', { name: name }); }, giveCode: function (code) { return ask('POST', '/code', { code: code }); },
    signOut: function (everywhere) { return ask('POST', '/signout', { everywhere: !!everywhere }); }, on: function (f) { ears.push(f); }, postbox: function (name) { return POSTBOX + '?for=' + encodeURIComponent(name); }
  };
})();
