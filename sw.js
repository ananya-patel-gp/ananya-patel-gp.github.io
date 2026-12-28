/* Keeps the site working on a weak signal or with none.
   The page and the files it needs are saved together, as one version. Anything not listed here is left to the browser. */
var N = '16', V = 'ananya-' + N, root = new URL('./', location.href).pathname;
var need = ['home.css?16', 'home.js?16', 'lab.js?16', 'font-inter.woff2', 'font-poppins-600.woff2', 'font-poppins-700.woff2', 'font-poppins-800.woff2', 'film-face2.webp'];
var nice = ['film-pro-dark.webp', 'film-pro-light.webp', 'film-shelf.webp', 'film-at-oop.webp', 'film-at-net.webp', 'film-at-notes.webp', 'film-at-web.webp', 'film-at-job.webp', 'film-at-iot.webp', 'film-paper-agromist.webp', 'film-paper-drift.webp', 'film-logo-gmu-d.webp', 'film-logo-gmu-l.webp', 'film-logo-gmit-d.webp', 'film-logo-gmit-l.webp', 'film-logo-ignitron-d.webp', 'film-logo-ignitron-l.webp', 'film-logo-swavik-d.webp', 'film-logo-swavik-l.webp', 'film-logo-techno-d.webp', 'film-logo-techno-l.webp', 'film-icon.png', 'shop.css?16', 'shop.js?16', 'kits.css?14', 'kits-students.js?14', 'kits-courses.js?14', 'kits-demos.js?14'];
var used = ['py-core.js', 'py-lib.js', 'py-work.js?14', 'sql-core.js', 'sql-core.wasm', 'sql-work.js?14', 'film-her-dark.webp', 'film-her-light.webp', 'film-davanagere.webp'].concat(['milk', 'banana', 'tomato', 'bread', 'eggs', 'onion', 'apple', 'curd', 'paneer', 'carrot', 'orange', 'juice', 'butter', 'cookies', 'capsicum', 'papaya', 'choco', 'cucumber', 'water', 'cabbage', 'strawberry', 'garlic', 'ginger', 'brinjal'].map(function (n) { return 'film-g-' + n + '.webp'; }));
function none() {}
/* one after another, so that the pictures on screen never have to wait for this */
function each(list, job) { return list.reduce(function (p, u) { return p.then(function () { return job(u); }); }, Promise.resolve()); }
addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) {
    return fetch('./', { cache: 'no-cache' }).then(function (a) { return a.clone().text().then(function (t) { if (!a.ok || t.indexOf('home.css?' + N) < 0) throw new Error('not this version'); return c.put('./', a); }); })
      .then(function () { return each(need, function (u) { return c.add(u); }); }).then(function () { return each(nice, function (u) { return c.add(u).catch(none); }); });
  }).then(function () { return skipWaiting(); }));
});
addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (l) { return Promise.all(l.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); })); }).then(function () { return clients.claim(); })); });
/* the newest page, or the saved one when the signal takes more than four seconds */
function page(url) {
  return new Promise(function (ok, no) {
    var done = false, saved = function () { return caches.match('./').catch(none).then(function (a) { if (a && !done) { done = true; ok(a); } return a; }); }, slow = setTimeout(saved, 4000);
    fetch(url, { cache: 'no-cache' }).then(function (a) { clearTimeout(slow); if (!done) { done = true; ok(a); } }, function (x) { clearTimeout(slow); saved().then(function () { if (!done) no(x); }); });
  });
}
function file(r) { return caches.match(r).catch(none).then(function (hit) { return hit || fetch(r).then(function (a) { if (a.status === 200) { var b = a.clone(); caches.open(V).then(function (c) { return c.put(r, b); }).catch(none); } return a; }); }); }
addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url), n = u.pathname.slice(root.length) + u.search; if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.indexOf(root) !== 0) return;
  if (r.mode === 'navigate') { if (u.pathname === root || u.pathname === root + 'index.html') e.respondWith(page(r.url)); return; }
  if (need.concat(nice, used).indexOf(n) >= 0) e.respondWith(file(r));
});
