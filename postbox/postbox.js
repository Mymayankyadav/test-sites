// The postbox in the browser: asks for the newest messages every few seconds while one looks at it.
(function () {
  'use strict';
  var API = document.currentScript.getAttribute('data-api') || '', box = document.getElementById('post'), say = document.getElementById('say'), field = document.getElementById('name');
  var name = new URLSearchParams(location.search).get('for') || '', last = '';
  function esc(v) { return String(v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function look() {
    if (!name) { say.textContent = 'Type a name to see its post.'; return; }
    fetch(API + '/api/messages?for=' + encodeURIComponent(name)).then(function (r) { return r.json(); }).then(function (d) {
      var text = JSON.stringify(d.messages || []);
      if (text === last) return;
      last = text;
      box.innerHTML = (d.messages || []).map(function (m) {
        var code = /\b\d{6}\b/.exec(m.words);
        return '<li><b>' + esc(m.from) + '</b><small>' + esc(m.at) + '</small><p>' + esc(m.words) + '</p>' + (code ? '<button type="button" data-code="' + code[0] + '">Copy the code</button>' : '') + '</li>';
      }).join('');
      say.textContent = d.error || (d.messages && d.messages.length ? '' : 'No post for ' + name + ' yet.');
    }).catch(function () { say.textContent = 'The postbox can’t be reached.'; });
  }
  field.value = name;
  document.getElementById('who').addEventListener('submit', function (e) {
    e.preventDefault(); name = field.value.trim(); last = '';
    history.replaceState(null, '', location.pathname + (name ? '?for=' + encodeURIComponent(name) : '')); box.innerHTML = ''; look();
  });
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-code]');
    if (b && navigator.clipboard) navigator.clipboard.writeText(b.getAttribute('data-code')).then(function () { b.textContent = 'Copied'; });
  });
  setInterval(function () { if (!document.hidden && name) look(); }, 4000);
  look();
})();
