// ENDPOINT: a start page for kiwix-serve. No dependencies, no requests to anywhere but your own server.
(function () {
  'use strict';
  var ICONS = /*ICONS*/{};
  var $ = function (id) { return document.getElementById(id); };
  var q = $('q'), res = $('res'), view = $('v');
  var ROOT = location.pathname.replace(/\/[^\/]*$/, '');   // works with kiwix-serve --urlRootLocation too

  // ---------- small helpers ----------
  function num(n) { return n.toLocaleString('en-US'); }
  function tag(xml, name) { var x = xml.getElementsByTagName(name)[0]; return x ? x.textContent : ''; }
  function parse(text) { return new DOMParser().parseFromString(text, 'text/xml'); }
  function plain(html) { var x = document.createElement('textarea'); x.innerHTML = html; return x.value; }
  function icon(id) { for (var k in ICONS) if (id.indexOf(k) === 0) return ICONS[k]; return ICONS['*']; }
  function svg(id) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + icon(id) + '</svg>'; }

  // ---------- libraries ----------
  var libs = [], language = '';
  function readCatalog(text) {
    var count = {};
    [].forEach.call(parse(text).getElementsByTagName('entry'), function (e) {
      var L = { title: tag(e, 'title'), about: tag(e, 'summary'), articles: +tag(e, 'articleCount') || 0, date: tag(e, 'updated').slice(0, 7), lang: tag(e, 'language').split(',')[0] };
      [].forEach.call(e.getElementsByTagName('link'), function (l) { if (l.getAttribute('type') === 'text/html') L.href = l.getAttribute('href'); });
      if (!L.href) return;
      L.id = L.href.split('/content/')[1];
      count[L.lang] = (count[L.lang] || 0) + 1;
      libs.push(L);
    });
    libs.sort(function (a, b) { return b.articles - a.articles; });
    language = Object.keys(count).sort(function (a, b) { return count[b] - count[a]; })[0];   // the main one; others get a small mark
  }
  function mark(L) {                                       // "HR" next to results in another language
    if (!L.lang || L.lang === language || L.lang === 'mul') return '';
    var m = L.id.match(/_([a-z]{2,3})_/); return (m ? m[1] : L.lang).toUpperCase();
  }
  function drawLibraries() {
    libs.forEach(function (L) {
      var a = document.createElement('a');
      a.className = 'panel lib'; a.href = L.href + '/'; a.dataset.id = L.id; a.title = L.about;
      a.innerHTML = svg(L.id) + '<b></b><span></span><i></i>';
      a.children[1].textContent = L.title; a.children[2].textContent = L.about;
      a.children[3].textContent = [L.articles > 2 ? num(L.articles) + ' articles' : '', L.date, mark(L)].filter(Boolean).join(' · ');
      $('libs').append(a);
    });
    var sum = libs.reduce(function (n, L) { return n + L.articles; }, 0);
    $('all').textContent = libs.length + (libs.length === 1 ? ' library · ' : ' libraries · ') + num(sum) + ' articles';
  }

  // ---------- searching inside one library: its tag sits in the search box ----------
  var scope = null;
  function find(id) { return libs.filter(function (L) { return L.id === id; })[0] || null; }
  function setScope(L) {
    scope = L || null; $('sc').className = scope ? 'on' : '';
    if (scope) { $('sc').innerHTML = svg(L.id) + '<span></span>'; $('sc').lastChild.textContent = $('sc').title = L.title; }
  }
  function unscope() { setScope(null); history.replaceState(null, '', location.href); q.focus(); if (q.value.trim()) suggest(); }
  function pool() { return scope ? [scope] : libs; }

  // ---------- pages: start, #libraries, #/article ----------
  function toHash(url) { return '#/' + url.split('/content/')[1]; }
  function show(name) { document.body.className = name; res.textContent = ''; run++; busy(false); }
  function open(href) { history.pushState(scope ? { s: scope.id } : null, '', toHash(href)); show('read'); q.blur(); load(href); }
  function route() {
    var h = location.hash; setScope(find((history.state || {}).s));
    if (h.indexOf('#/') === 0) {
      show('read');
      setTimeout(function () { var u = new URL(ROOT + '/content/' + location.hash.slice(2), location).href; if (document.body.className === 'read' && at() !== u) load(u); }, 250);
      return;
    }
    show(h === '#libraries' ? 'list' : ''); q.value = ''; document.title = 'ENDPOINT'; load('about:blank'); scrollTo(0, 0);
    if (!h) hint();
  }
  function home() { history.pushState(null, '', location.pathname); route(); }

  // ---------- the article: dark, and hidden until it is dark, so it never flashes white ----------
  var DARK = [
    'html,body{background:#07080a!important;color:#d5e1e8!important;color-scheme:dark}',
    'body *:not(:where(img,video,svg,svg *,canvas,.leaflet-container *)){background-color:transparent!important;color:inherit!important;border-color:rgba(0,240,255,.16)!important;box-shadow:none!important;text-shadow:none!important}',
    'body :not(#_){-webkit-text-fill-color:currentcolor!important}body a:not(#_),body a:not(#_) *{color:#00f0ff!important}',
    'h1,h2,h3,h4,h5,h6{color:#f2f7fa!important}pre,code,kbd{background-color:rgba(0,240,255,.035)!important}th{background-color:rgba(0,240,255,.07)!important}',
    '[class*="fc-"]:not(a){color:inherit!important}.fc-light,.fc-light *{color:#7d8c97!important}',                       // Stack Exchange
    'img.svg-icon{filter:invert(79%) sepia(65%) saturate(3000%) hue-rotate(132deg) brightness(1.05)}img[class*="mwe-math"]{filter:invert(1)}',   // black icons and formulas
    'figure img,.thumb img,.infobox img{background-color:#f2f7fa!important}',                                              // drawings with a see-through background
    'body{padding-top:12px!important}img{max-width:100%;height:auto}table{max-width:100%}::selection{background:#00f0ff;color:#07080a}',
    '@media(max-width:640px){table{display:block;overflow-x:auto}}'
  ].join('');
  var last = null, timer;
  function hide() { view.className = 'wait'; clearTimeout(timer); timer = setTimeout(unhide, 4000); }
  function unhide() { clearTimeout(timer); view.className = ''; }
  function at() { try { return view.contentWindow.location.href; } catch (e) { return ''; } }
  function load(url) { hide(); view.contentWindow.location.replace(new URL(url, location).href); }
  function missing(img) {                                   // a picture that isn't in the file: a logo becomes its name, others go
    if (!img.getAttribute('src') || img.dataset.gone) return; img.dataset.gone = 1;
    if (img.alt && img.closest('header')) img.replaceWith(img.ownerDocument.createTextNode(img.alt)); else img.style.setProperty('display', 'none', 'important');
  }
  function dress(doc) {
    var s = doc.createElement('style'); s.textContent = DARK; doc.documentElement.append(s);
    doc.addEventListener('error', function (e) { if (e.target.tagName === 'IMG') missing(e.target); }, true);
    doc.addEventListener('click', function () { res.textContent = ''; });
    doc.defaultView.addEventListener('pagehide', hide);
    requestAnimationFrame(function () { if (view.contentDocument === doc) unhide(); });
    history.replaceState(history.state, '', toHash(doc.URL));
  }
  view.addEventListener('load', function () { requestAnimationFrame(function () { requestAnimationFrame(unhide); }); });
  (function watch() {
    try {
      var d = view.contentDocument, reading = document.body.className === 'read';
      if (d && d !== last && d.head && reading && /\/content\//.test(d.URL)) { last = d; dress(d); }
      if (d && d === last && reading && d.title && document.title !== d.title) document.title = d.title;
    } catch (e) { /* not our page */ }
    requestAnimationFrame(watch);
  })();

  // ---------- results ----------
  var run = 0, shown = '', chosen = -1, stop = null;
  function row(r) {
    var li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('span'), s = document.createElement('small');
    if (r.library) { a.dataset.id = r.library.id; a.className = 'l'; b.innerHTML = svg(r.library.id); }
    b.append(plain(r.title)); if (r.mark) { var m = document.createElement('em'); m.textContent = r.mark; b.append(m); }
    s.textContent = r.from; a.href = r.href; a.append(b, s); li.append(a); return li;
  }
  // A list that stays put: the first draw decides the order, late answers only join at the bottom.
  function List(text, me, max) {
    var got = [], fixed = null, self = this; this.late = false;
    function best() {
      var seen = {}; got.sort(function (a, b) { return a.rank - b.rank; });
      return got.filter(function (r) { return seen[r.href] ? false : (seen[r.href] = true); }).slice(0, max);
    }
    this.any = function () { return got.length > 0; };
    this.draw = function () { if (fixed || me !== run) return; fixed = best(); chosen = -1; shown = text; res.replaceChildren.apply(res, fixed.map(row)); };
    this.add = function (more) {
      got = got.concat(more);
      if (self.late && !fixed && got.length) return self.draw();
      if (!fixed || me !== run) return;
      var have = fixed.map(function (r) { return r.href; });
      best().filter(function (r) { return have.indexOf(r.href) < 0; }).slice(0, Math.max(0, max + 4 - fixed.length)).forEach(function (r) { fixed.push(r); res.append(row(r)); });
    };
  }
  function begin() { if (stop) stop.abort(); stop = new AbortController(); return { signal: stop.signal }; }   // a new letter cancels the old questions
  function busy(on) { $('f').classList.toggle('busy', !!on); }
  function weight(L) { return libs.indexOf(L) / 100 - (/^wikipedia_/.test(L.id) && L.lang === language ? 0.5 : 0); }
  function noise(path) { return /(^|\/)(users|tagged)\//.test(path) ? 40 : 0; }                                       // profile and tag pages last
  function libraryNames(text) {
    var t = text.toLowerCase(); if (scope || t.length < 2) return [];
    return libs.map(function (L) {
      var n = L.title.toLowerCase(), r = n === t ? -20 : n.indexOf(t) === 0 ? -8 : (' ' + n).indexOf(' ' + t) >= 0 ? -7 : 0;
      return { title: L.title, href: L.href + '/', from: L.about, rank: r, library: L, mark: mark(L) };
    }).filter(function (r) { return r.rank; });
  }
  // Kiwix often leaves the plain article out of its suggestions: "salt" gives SALT, the arms treaty, but not Salt.
  // So Wikipedia (in the main language, or the one being searched) is also asked for the page itself, and that one goes first.
  function wikipedia() { return pool().filter(function (L) { return /^wikipedia_/.test(L.id) && (scope || L.lang === language); })[0]; }
  function address(L, path) { return L.href + '/' + path.split('/').map(encodeURIComponent).join('/'); }
  function landing(L, path, opt) {                          // where a title really leads, after redirects; '' = no such page
    return fetch(address(L, path), { method: 'HEAD', signal: opt.signal }).then(function (r) {
      var u = decodeURIComponent(new URL(r.url).pathname), i = u.indexOf('/' + L.id + '/'); return r.ok && i >= 0 ? u.slice(i + L.id.length + 2) : '';
    }).catch(function () { return ''; });
  }
  // while typing: titles
  function suggest(everything) {
    var text = q.value.trim(), me = ++run, opt = begin(); if (!text) { res.textContent = ''; return Promise.resolve(false); }
    var list = new List(text, me, 12); list.add(libraryNames(text));
    // one or two letters match half an encyclopedia and take ages, so the libraries are asked from three letters on (or with Enter)
    var ask = text.length > 2 || everything === true || scope ? pool() : [];
    setTimeout(function () { if (me === run && ask.length && shown !== text) busy(true); }, 500);     // a cold disk needs a moment: show that something is happening
    var wiki = ask.length ? wikipedia() : null, main = wiki ? landing(wiki, (text.charAt(0).toUpperCase() + text.slice(1)).replace(/ /g, '_'), opt) : Promise.resolve('');
    main.then(function (path) { if (path) list.add([{ title: path.replace(/_/g, ' '), href: address(wiki, path), from: wiki.title, mark: mark(wiki), rank: -12 }]); });
    // don't wait for the slowest library, but do wait a little longer for that one page: the first draw decides the order
    function ready() { list.late = true; if (list.any()) list.draw(); }
    setTimeout(function () { main.then(ready); }, 1200); setTimeout(ready, 4000);
    // other spellings that only lead to that same page (WATER) are left out
    function others(L, a) {
      if (L !== wiki) return a;
      return main.then(function (path) {
        return Promise.all(a.map(function (x) { return path && x.kind === 'path' && plain(x.value).toLowerCase() === text.toLowerCase() ? landing(L, x.path, opt) : ''; }))
          .then(function (to) { return a.filter(function (x, i) { return !to[i] || to[i] !== path; }); });
      });
    }
    return Promise.all(ask.map(function (L) {
      return fetch(ROOT + '/suggest?count=8&content=' + encodeURIComponent(L.id) + '&term=' + encodeURIComponent(text), opt)
        .then(function (r) { return r.json(); }).catch(function () { return []; }).then(function (a) { return others(L, a); }).then(function (a) {
          list.add(a.filter(function (x) { return x.kind === 'path'; }).map(function (x, i) {
            return { title: x.value, href: L.href + '/' + x.path.split('/').map(encodeURIComponent).join('/'), from: L.title, mark: mark(L), rank: (plain(x.value).toLowerCase() === text.toLowerCase() ? -9 + i / 50 : i) + weight(L) + noise(x.path) };
          }));
        });
    })).then(function () { if (me !== run) return false; busy(false); list.draw(); return true; });
  }
  // Enter without a matching title, or Shift+Enter: inside the articles. Three libraries at a time, kiwix-serve doesn't like a crowd.
  function deep() {
    var text = q.value.trim(), me = ++run, opt = begin(), next = 0, queue = pool().slice(); if (!text) return;
    var list = new List(text, me, 40); res.textContent = ''; busy(true);
    setTimeout(function () { list.late = true; if (list.any()) list.draw(); }, 3000);
    function worker() {
      var L = queue[next++]; if (!L || me !== run) return Promise.resolve();
      return fetch(ROOT + '/search?format=xml&pageLength=15&content=' + encodeURIComponent(L.id) + '&pattern=' + encodeURIComponent(text), opt)
        .then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; }).then(function (x) {
          if (x) list.add([].map.call(parse(x).getElementsByTagName('item'), function (e, i) { var h = tag(e, 'link'); return { title: tag(e, 'title'), href: h, from: L.title, mark: mark(L), rank: i + weight(L) + noise(h) }; }));
        }).then(worker);
    }
    Promise.all([worker(), worker(), worker()]).then(function () { if (me === run) { busy(false); list.draw(); } });
  }
  function pick(a) { if (a.dataset.id) setScope(find(a.dataset.id)); open(a.getAttribute('href')); }
  function first() { var li = res.children[Math.max(0, chosen)]; if (li) pick(li.firstChild); return !!li; }
  function enter() {
    var text = q.value.trim(), done = false; if (!text) return;
    if (shown === text && res.children.length) return first();
    var p = suggest(true), me = run;
    setTimeout(function hop() { if (done || me !== run) return; if (res.children.length && shown === text) { done = true; first(); } else setTimeout(hop, 150); }, 1300);   // don't wait for the slowest library
    p.then(function (ok) { if (done || !ok) return; done = true; if (!first()) deep(); });
  }

  // ---------- one line from a random page, under the search box ----------
  var hinting = 0;
  function hint() {
    var me = ++hinting, h = $('hint'), from = libs.filter(function (L) { return L.articles > 20 && L.lang === language && !/^maps_/.test(L.id); }), left = 8;
    h.className = ''; h.textContent = ''; h.removeAttribute('href'); if (!from.length) return;
    (function go() {
      if (me !== hinting || !left--) return;
      var L = from[Math.random() * from.length | 0];
      fetch(ROOT + '/random?content=' + encodeURIComponent(L.id)).then(function (r) {
        var u = new URL(r.url).pathname; if (!r.ok || !/html/.test(r.headers.get('content-type') || '') || u.indexOf('/content/') < 0 || /\/(users|tags?)(\/|$)|\/(Category|Kategorija|Portal|Template)(:|%3A)/.test(u)) throw 0;
        return r.text().then(function (x) {
          var d = new DOMParser().parseFromString(x, 'text/html'), title = (d.title || '').replace(/ - [^-]*Stack Exchange$/, '').trim();
          [].forEach.call(d.querySelectorAll('style,script,table,sup'), function (e) { e.remove(); });
          var p = [].map.call(d.querySelectorAll('p'), function (e) { return e.textContent.replace(/\s+/g, ' ').trim(); }).filter(function (t) { return t.length > 40; })[0]; if (!p || !title) throw 0;
          var one = (p.match(/^.{30,130}?[a-z)"”]{2}[.!?](?=\s|$)/) || [])[0], say = /\/questions\//.test(u) ? title : one || (title.length > 14 ? title : ''); if (!say) throw 0;
          if (me !== hinting) return; h.textContent = say; h.href = u; requestAnimationFrame(function () { h.className = 'on'; });
        });
      }).catch(go);
    })();
  }

  // ---------- keys and clicks ----------
  var typing;
  q.addEventListener('input', function () { busy(false); clearTimeout(typing); typing = setTimeout(suggest, 180); });
  q.addEventListener('keydown', function (e) {
    var n = res.children.length;
    if (e.key === 'Escape') { res.textContent = ''; return; }
    if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); clearTimeout(typing); return deep(); }
    if (e.key === 'Backspace' && scope && !q.value) return unscope();
    if (!n || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault(); if (chosen >= 0) res.children[chosen].className = '';
    chosen = (chosen + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; if (chosen < 0) chosen = n - 1;
    res.children[chosen].className = 'on'; res.children[chosen].scrollIntoView({ block: 'nearest' });
  });
  $('f').addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(typing); enter(); });
  $('sc').addEventListener('click', unscope);
  $('home').addEventListener('click', home);
  document.addEventListener('click', function (e) {
    var a = e.target.closest('#libs a,#res a,#hint[href]'); if (a && !e.metaKey && !e.ctrlKey) { e.preventDefault(); pick(a); }
  });
  addEventListener('popstate', route);

  fetch(ROOT + '/catalog/v2/entries?count=-1').then(function (r) { return r.text(); }).then(function (x) {
    readCatalog(x); drawLibraries(); if (location.hash) route(); else hint();
  });
  if (!matchMedia('(pointer:coarse)').matches) q.focus();
})();
