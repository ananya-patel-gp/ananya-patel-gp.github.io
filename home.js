/* Ananya Patel G P. Films and pictures are made in advance, so the page only plays them. The star field is the one thing drawn live. */
var site = {
  still: document.documentElement.classList.contains('still'), said: null,
  voice: function () {
    var v = window.speechSynthesis ? speechSynthesis.getVoices().filter(function (o) { return /^en[-_]IN/i.test(o.lang); }) : [];
    return v.filter(function (o) { return /heera|neerja|veena|female|kavya|ananya/i.test(o.name); })[0] || v[0];
  }
};
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var $ = function (id) { return doc.getElementById(id); };
  var all = function (s, e) { return [].slice.call((e || doc).querySelectorAll(s)); };
  var fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  function make(tag, cls, text, into) { var o = doc.createElement(tag); if (cls) o.className = cls; if (text) o.textContent = text; if (into) into.appendChild(o); return o; }
  function icon(n) { return '<svg class="i" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
  function press(list, i) { list.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i); }); }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function go(id) { var e = $(id); if (e) e.scrollIntoView(); }
  function theme() { return root.dataset.theme; }
  if (window.speechSynthesis) speechSynthesis.getVoices();

  /* ---------- Pictures: one that fails on a weak signal is asked for again, and never shows a broken mark ---------- */
  var lost = [], waits = [1500, 4000, 8000, 15000, 30000, 60000];
  function empty(i) { return /^data:/.test(i.src); }
  function failed(i) {
    if (!i.getAttribute('src') || empty(i)) return; i.real = i.src; i.tries = 0; if (lost.indexOf(i) < 0) lost.push(i);
    i.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + (i.getAttribute('width') || 160) + '" height="' + (i.getAttribute('height') || 100) + '"/>'); later(i);
  }
  function drop(i) { var k = lost.indexOf(i); if (k >= 0) lost.splice(k, 1); clearTimeout(i.wait); }
  function later(i) { clearTimeout(i.wait); if (i.tries < waits.length) i.wait = setTimeout(function () { fetchAgain(i); }, waits[i.tries++]); }
  function fetchAgain(i) {
    if (i.busy) return; if (!empty(i)) return drop(i);
    var url = i.real, t = new Image(); i.busy = true;
    t.onload = function () { i.busy = false; if (empty(i) && i.real === url) { drop(i); i.src = url; } else if (empty(i)) later(i); };
    t.onerror = function () { i.busy = false; later(i); }; t.src = url;
  }
  function retryAll() { lost.slice().forEach(function (i) { i.tries = 0; fetchAgain(i); }); films.forEach(function (v) { if (v.error) { v.src = src(v); roll(v); } }); }
  doc.addEventListener('error', function (e) { if (e.target.tagName === 'IMG') failed(e.target); }, true);
  all('img').forEach(function (i) { if (i.complete && !i.naturalWidth) failed(i); });
  addEventListener('online', retryAll);

  /* ---------- Films: loaded when close, played only while on screen ---------- */
  var net = navigator.connection || {}, saver = !!net.saveData || /2g/.test(net.effectiveType || ''), rolling = !site.still && !saver, covered = false, weak = false, begun = false, small = innerWidth < 700 ? '-s' : '';
  /* how fast the page itself arrived, in KB a second; a browser may not say what kind of connection it has */
  function pace() { var got = 0; performance.getEntriesByType('resource').concat(performance.getEntriesByType('navigation')).forEach(function (e) { got += e.transferSize || 0; }); return got < 1e5 ? 0 : got / performance.now(); }
  var act = $('act'), spin = $('spin'), films = all('video[data-film]').concat(act);
  function saree() { return root.dataset.look === 'saree'; }
  function src(v) { return v === act ? 'film-' + (saree() ? 'her-' : 'pro-') + theme() + small + '.mp4?3' : 'film-' + v.dataset.film + '.mp4'; }
  function play(v) { var p = v.play(); if (p) p.catch(function () {}); }
  function roll(v) {
    if (rolling && !covered && v.seen && !(v === act && turning)) { if (v.src) play(v); else if (v === act ? begun : true) bring(v); } else if (!v.paused) v.pause();
  }
  /* a film waits until its picture is there, and is left out on a weak signal */
  function bring(v) {
    var i = v === act ? $('still') : v.previousElementSibling; if (v.src || !rolling || (weak && v !== act)) return;
    if (!i.complete || !i.naturalWidth || empty(i)) return i.addEventListener('load', function () { bring(v); }, { once: true });
    v.preload = 'auto'; v.src = src(v); if (v.seen) roll(v);
  }
  films.forEach(function (v) { v.muted = true; v.addEventListener('playing', function () { if (!(v === act && turning)) v.classList.add('on'); }); });
  var near = new IntersectionObserver(function (es) { es.forEach(function (e) { var v = e.target; if (e.isIntersecting && rolling && begun) { bring(v); near.unobserve(v); } }); }, { rootMargin: small ? '60px 0px' : '600px 0px' });
  var seen = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.seen = e.isIntersecting; roll(e.target); }); }, { threshold: 0.15 });
  films.forEach(function (v) { if (v !== act) near.observe(v); seen.observe(v); });
  addEventListener('load', function () { var k = pace(); weak = saver || (k > 0 && k < 45); setTimeout(function () { begun = true; films.forEach(function (v) { roll(v); if (v !== act && !v.src) { near.unobserve(v); near.observe(v); } }); }, weak ? 4000 : 120); });
  function cover(on) { covered = on || doc.hidden; films.forEach(roll); if (!covered) wake(); }
  site.cover = cover;
  doc.addEventListener('visibilitychange', function () { if (!doc.hidden) retryAll(); cover(!!doc.querySelector('dialog[open]')); });

  /* ---------- Turn her round: a film of one full turn, moved by the drag ---------- */
  var her = $('her'), turning = false, hold = false, angle = 0, speed = 0, at = 0, now = -1, want = -1, ready = false, last = 0, loop = 0, rest = 0;
  function fetchTurn() {
    var t = (saree() ? 'turn-' : 'proturn-') + theme() + small, url = 'film-' + t + '.mp4?3'; if (spin.dataset.t === t) return; spin.dataset.t = t; ready = false; now = -1; spin.preload = 'auto';
    /* the whole film is fetched first, so that every angle is at hand while dragging */
    fetch(url).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { return URL.createObjectURL(b); }).catch(function () { return url; }).then(function (u) { if (spin.dataset.t === t) { spin.src = u; spin.load(); } });
  }
  spin.addEventListener('loadeddata', function () { ready = true; seek(); });
  spin.addEventListener('seeked', function () { if (turning) spin.classList.add('on'); var w = want; want = -1; now = at; if (w >= 0 && w !== at) set(w); });
  function set(k) { at = k; now = -2; spin.currentTime = (k + 0.5) / 24; }
  function seek() { if (!ready || !turning) return; var k = ((Math.round(-angle / 7.5) % 48) + 48) % 48; if (now === -2) want = k; else if (k !== now) set(k); else spin.classList.add('on'); }
  function grab() { fetchTurn(); if (!turning) { turning = true; roll(act); } seek(); run(); }
  function home() { turning = false; angle = 0; spin.classList.remove('on'); if (act.src) { try { act.currentTime = 0; } catch (e) {} } roll(act); }
  function run() { if (!loop) { last = performance.now(); loop = requestAnimationFrame(ease); } }
  function ease(t) {
    var dt = Math.min(0.05, (t - last) / 1000); last = t; loop = 0;
    if (!hold) {
      angle += speed * dt; speed *= Math.pow(0.05, dt);
      if (Math.abs(speed) > 10) rest = t; else if (t - rest > 1400) { var to = Math.round(angle / 360) * 360; angle += (to - angle) * (1 - Math.pow(0.03, dt)); if (Math.abs(to - angle) < 2) { seek(); return setTimeout(home, 60); } }
    } else rest = t;
    seek(); loop = requestAnimationFrame(ease);
  }
  var px = 0, pt = 0;
  her.addEventListener('pointerenter', function () { if (fine) fetchTurn(); });
  her.addEventListener('pointerdown', function (e) { if (e.button) return; hold = true; px = e.clientX; pt = e.timeStamp; speed = 0; her.setPointerCapture(e.pointerId); fetchTurn(); });
  her.addEventListener('pointermove', function (e) { if (!hold) return; var d = e.clientX - px; if (!turning && Math.abs(d) < 5) return; var gap = Math.max(8, e.timeStamp - pt); if (!turning) grab(); angle += d * 0.62; speed = speed * 0.6 + (d * 0.62 / gap * 1000) * 0.4; px = e.clientX; pt = e.timeStamp; });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { her.addEventListener(n, function () { if (hold) { hold = false; if (!turning && n === 'pointerup') hello(); rest = performance.now(); if (site.still) speed = 0; } }); });
  her.addEventListener('keydown', function (e) { var d = e.key === 'ArrowLeft' ? -22.5 : e.key === 'ArrowRight' ? 22.5 : 0; if (d) { e.preventDefault(); angle += d; speed = 0; rest = performance.now(); grab(); } });

  /* ---------- Light and dark ---------- */
  function paint(t) {
    root.dataset.theme = t; store('theme', t); doc.querySelector('meta[name=theme-color]').content = t === 'light' ? '#f4f7fe' : '#060d1b';
    dress(act.currentTime || 0); wake();
  }
  /* the right picture and film for the look and the light */
  function dress(when) {
    $('still').src = 'film-' + (saree() ? 'her-' : 'pro-') + theme() + '.webp'; act.classList.remove('on'); if (turning) home();
    if (act.src) { act.src = src(act); act.addEventListener('loadedmetadata', function () { act.currentTime = when; }, { once: true }); roll(act); }
  }
  function lookName() { $('lookBtn').querySelector('span').textContent = saree() ? 'Formal look' : 'Saree look'; }
  function change() { if (saree()) delete root.dataset.look; else root.dataset.look = 'saree'; store('look', saree() ? 'saree' : 'formal'); lookName(); dress(0); }
  $('lookBtn').addEventListener('click', change); lookName();
  function flip() {
    var t = theme() === 'light' ? 'dark' : 'light'; if (site.still || !doc.startViewTransition) return paint(t);
    var r = $('themeBtn').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    doc.startViewTransition(function () { paint(t); }).ready.then(function () { root.animate({ clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + far + 'px at ' + x + 'px ' + y + 'px)'] }, { duration: 620, easing: 'cubic-bezier(.3,.7,.2,1)', pseudoElement: '::view-transition-new(root)' }); }).catch(function () {});
  }
  $('themeBtn').addEventListener('click', flip);
  $('motion').textContent = site.still ? 'Turn animations on' : 'Turn animations off';
  $('motion').addEventListener('click', function () { store('motion', site.still ? 'on' : 'off'); location.reload(); });

  /* ---------- Stars: a slow drift that stretches into light as the page moves ---------- */
  var sky = $('sky'), c = sky.getContext('2d'), W = 0, H = 0, S = [], push = 0, top = scrollY, prev = 0, frame = 0, skip = false, sum = 0, count = 0, cut = 1;
  var hues = { dark: ['#8fdcff', '#9aa6ff', '#d0a6ff'], light: ['#3d8cc7', '#6a6fe0', '#a06ae0'] };
  function size() { W = sky.width = innerWidth; H = sky.height = innerHeight; var n = Math.round(Math.min(115, W * H / 11500) * cut); while (S.length < n) S.push({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: 0.14 + Math.random() * 0.86 }); S.length = n; }
  function stars(move) {
    var hue = hues[theme()]; c.clearRect(0, 0, W, H);
    for (var k = 0; k < 3; k++) {
      c.fillStyle = c.strokeStyle = hue[k]; c.lineWidth = 1.3;
      for (var deep = 0; deep < 2; deep++) {
        c.globalAlpha = deep ? 0.34 : 0.8; c.beginPath(); var dots = [];
        for (var i = k; i < S.length; i += 3) {
          var s = S[i], ax = W / 2 * (1 + s.x / s.z), ay = H / 2 * (1 + s.y / s.z), far = s.z > 0.55 ? 1 : 0; if (far !== deep) continue;
          if (move) { s.n = s.z - move; } else s.n = s.z; var bx = W / 2 * (1 + s.x / s.n), by = H / 2 * (1 + s.y / s.n);
          if (Math.abs(bx - ax) + Math.abs(by - ay) > 3) { c.moveTo(ax, ay); c.lineTo(bx, by); } else dots.push(bx, by, 0.7 + (1 - s.n) * 1.25);
        }
        c.stroke(); for (var j = 0; j < dots.length; j += 3) c.fillRect(dots[j], dots[j + 1], dots[j + 2] * 1.6, dots[j + 2] * 1.6);
      }
    }
    if (move) S.forEach(function (s) { s.z = s.n; if (s.z < 0.1 || Math.abs(s.x / s.z) > 1.15 || Math.abs(s.y / s.z) > 1.15) { s.x = Math.random() * 2 - 1; s.y = Math.random() * 2 - 1; s.z = 0.75 + Math.random() * 0.25; } }); c.globalAlpha = 1;
  }
  function fly(t) {
    frame = 0; if (covered || doc.hidden) return; var gap = t - prev; prev = t; var y = scrollY, d = Math.abs(y - top); top = y;
    push += (Math.min(1, d / 90) - push) * 0.22; if (push < 0.004) push = 0;
    /* on a slow machine there are fewer stars, and then none that move */
    if (gap < 200) { sum += gap; if (++count === 90) { if (sum / count > 27) { cut = cut === 1 ? 0.45 : 0; size(); } sum = count = 0; if (!cut) { c.clearRect(0, 0, W, H); return; } } }
    skip = !skip; if (push || !skip) stars(Math.min(0.05, gap / 1000) * (push ? 0.02 + push * 1.5 : 0.04)); frame = requestAnimationFrame(fly);
  }
  function wake() { if (site.still) { if (W) stars(0); } else if (!frame && cut) { prev = performance.now(); frame = requestAnimationFrame(fly); } }
  size(); addEventListener('resize', function () { size(); if (site.still) stars(0); }); setTimeout(wake, site.still ? 0 : 500);

  /* ---------- The pointer: a soft light, cards that tilt, buttons that lean ---------- */
  if (fine && !site.still) {
    var spot = $('spot'), mx = 0, my = 0, over = null, queued = false, card = null, lean = null;
    var follow = function () {
      queued = false; spot.style.opacity = 1; spot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
      var e = over && over.closest ? over.closest('.tilt') : null, m = over && over.closest ? over.closest('.mag') : null, r;
      if (card && card !== e) card.style.transform = ''; card = e; if (lean && lean !== m) lean.style.transform = ''; lean = m;
      if (e) { r = e.getBoundingClientRect(); e.style.transform = 'perspective(900px) rotateX(' + ((0.5 - (my - r.top) / r.height) * 6).toFixed(2) + 'deg) rotateY(' + (((mx - r.left) / r.width - 0.5) * 7).toFixed(2) + 'deg) translateY(-4px)'; }
      if (m) { r = m.getBoundingClientRect(); m.style.transform = 'translate(' + ((mx - r.left - r.width / 2) * 0.14).toFixed(1) + 'px,' + ((my - r.top - r.height / 2) * 0.22).toFixed(1) + 'px)'; }
    };
    addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; over = e.target; if (!queued) { queued = true; requestAnimationFrame(follow); } }, { passive: true });
    root.addEventListener('pointerleave', function () { spot.style.opacity = 0; over = null; if (!queued) { queued = true; requestAnimationFrame(function () { follow(); spot.style.opacity = 0; }); } });
  }

  /* ---------- Arrivals, and things that rest when out of sight ---------- */
  var come = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); come.unobserve(e.target); } }); }, { rootMargin: '0px 0px -7% 0px' });
  all('.rv').forEach(function (e) { come.observe(e); });
  var idle = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('off-screen', !e.isIntersecting); }); }, { rootMargin: '80px' });
  all('.hero,.mq,.me,.shelf').forEach(function (e) { idle.observe(e); });

  /* ---------- Bar, menu, where we are ---------- */
  var links = all('#links a'), part = { about: 0, news: 0, skills: 0, research: 1, teaching: 2, stories: 2, guided: 2, students: 3, leadership: 4, events: 5, certificates: 5, journey: 6, live: 7, contact: 8 };
  var spy = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) links.forEach(function (a, i) { a.classList.toggle('on', i === part[e.target.id]); }); }); }, { rootMargin: '-38% 0px -58%' });
  all('main>section').forEach(function (s) { spy.observe(s); });
  function menu(open) { var o = $('links').classList.toggle('open', open); $('menuBtn').setAttribute('aria-expanded', o); }
  $('menuBtn').addEventListener('click', function () { menu(); }); $('links').addEventListener('click', function () { menu(false); });
  new IntersectionObserver(function (es) { $('up').classList.toggle('on', !es[0].isIntersecting); }, { rootMargin: '-60px' }).observe($('home'));
  new IntersectionObserver(function (es) { $('fab').classList.toggle('hide', es[0].isIntersecting); }, { rootMargin: '0px 0px -30% 0px' }).observe($('contact'));
  if (!(window.CSS && CSS.supports('animation-timeline:view()'))) {
    var pend = false, meter = function () {
      pend = false; var h = root.scrollHeight - innerHeight, p = h > 0 ? scrollY / h : 0; $('bar').style.transform = 'scaleX(' + p + ')'; $('ring').style.strokeDashoffset = 100 - p * 100;
    };
    addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(meter); } }, { passive: true }); meter();
  }

  /* ---------- The line under her name ---------- */
  (function () {
    var lines = ['Assistant Professor, GM University', 'Internship and Placement Coordinator', 'M.Tech in Data Engineering'], box = $('typed'), n = 0, i = lines[0].length, back = true;
    if (site.still) return;
    function tick() {
      if (doc.hidden || scrollY > innerHeight) return setTimeout(tick, 900);
      i += back ? -1 : 1; box.textContent = lines[n].slice(0, i); var wait = back ? 22 : 48;
      if (back && !i) { back = false; n = (n + 1) % lines.length; wait = 260; } else if (!back && i === lines[n].length) { back = true; wait = 2300; } setTimeout(tick, wait);
    }
    setTimeout(tick, 3200);
  })();

  /* ---------- Her face: eight pictures, changed a few times a minute, or while she speaks ---------- */
  var faces = all('[data-face]'), talking = false, mouth = [3, 5, 4, 6, 3, 7, 5, 0, 4, 6, 3, 0], m = 0;
  function look(f) { faces.forEach(function (x) { x.style.setProperty('--f', f); }); }
  function blink() { if (!talking && !doc.hidden) [1, 2, 1, 0].forEach(function (f, i) { setTimeout(function () { if (!talking) look(f); }, i * 65); }); setTimeout(blink, 2600 + Math.random() * 3200); }
  function chat() { if (!talking) return look(0); look(mouth[m++ % mouth.length]); setTimeout(chat, 95 + Math.random() * 55); }
  if (!site.still) setTimeout(blink, 2500);
  site.speak = function (text, done) {
    var synth = window.speechSynthesis; synth.cancel(); var u = new SpeechSynthesisUtterance(text), v = site.voice(); u.lang = 'en-IN'; u.rate = 0.97; if (v) u.voice = v;
    u.onstart = function () { if (!talking && !site.still) { talking = true; chat(); } };
    u.onend = u.onerror = function (e) { talking = false; if (done) { var d = done; done = null; d(e.type === 'end'); } }; site.said = u; synth.speak(u);
  };
  site.hush = function () { if (window.speechSynthesis) speechSynthesis.cancel(); talking = false; };
  var hush = 0;
  function hello() {
    var b = $('say'); clearTimeout(hush); b.hidden = true; void b.offsetWidth; b.hidden = false; if (turning) home(); else if (act.src) { try { act.currentTime = 0; } catch (e) {} roll(act); }
    if (window.speechSynthesis) site.speak('Namaste! Welcome to my page.'); hush = setTimeout(function () { b.hidden = true; }, 4800);
  }
  /* ---------- Copying, saving, sharing ---------- */
  var tip = 0;
  function toast(t) { var o = $('toast'); clearTimeout(tip); o.hidden = true; void o.offsetWidth; var d = doc.querySelector('dialog[open]'); (d || doc.body).appendChild(o); o.textContent = t; o.hidden = false; tip = setTimeout(function () { o.hidden = true; }, 2400); }
  function copy(text, said) {
    function hand() { var t = make('textarea', '', '', doc.querySelector('dialog[open]') || doc.body); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; t.select(); try { doc.execCommand('copy'); } catch (e) {} t.remove(); toast(said); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(said); }, hand); else hand();
  }
  site.toast = toast; site.copy = copy;
  var URL_ = 'https://ananya-patel-gp.github.io/', LI = 'https://www.linkedin.com/in/ananya-patel-gp';
  var acts = {
    cite2: function () { copy('Aditi Jagannatha, Ashwini H S, Swaroop M H, Yogitha J S and Ananya Patel, "AgroMist: An Intelligent IoT-Edge Robotic Framework for Autonomous Field Navigation and Vision-Based Precision Crop Spraying," International Journal of Research Publication and Reviews, vol. 7, no. 12, pp. 595-602, December 2026.', 'Paper details copied'); },
    cite3: function () { copy('Ananya Patel G. P. and Pooja M. V., "A Self-Adaptive Framework for Concept Drift in Streaming Classification: Shadow-Model Pre-Training, Reliability-Weighted Detection and Scored Strategy Selection," International Journal of Engineering Research & Technology (IJERT), vol. 15, no. 11, November 2026, doi: 10.5281/zenodo.24270699.', 'Paper details copied'); },
    cv: function () { print(); }, tools: function () { search('Tools'); }, qr: function () { open($('qr')); },
    share: function () { if (navigator.share) navigator.share({ title: 'Ananya Patel G P', text: 'Assistant Professor and Placement Coordinator, GM University', url: URL_ }).catch(function () {}); else copy(URL_, 'Link copied'); },
    save: function () {
      var card = ['BEGIN:VCARD', 'VERSION:3.0', 'N:Patel G P;Ananya;;;', 'FN:Ananya Patel G P', 'ORG:GM University;Information Science and Engineering', 'TITLE:Assistant Professor and Placement Coordinator', 'ADR;TYPE=WORK:;;GM University;Davanagere;Karnataka;;India', 'URL:' + URL_, 'URL:' + LI, 'END:VCARD', ''].join('\r\n');
      var a = make('a', '', '', doc.body); a.href = URL.createObjectURL(new Blob([card], { type: 'text/vcard' })); a.download = 'Ananya Patel G P.vcf'; a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); toast('Contact saved');
    }
  };
  doc.addEventListener('click', function (e) {
    var b = e.target.closest('[data-do],[data-write],[data-close],[data-skill]'); if (!b) return;
    if (b.dataset.do) acts[b.dataset.do](); else if (b.dataset.write) talk(+b.dataset.write); else if (b.dataset.skill) skill(b.dataset.skill, b); else b.closest('dialog').close();
  });
  $('cite').addEventListener('click', function () { copy('Ananya Patel G P, "Layer-Wise Differential Privacy for Federated Intrusion Detection in Heterogeneous IoT Networks," presented at the International Conference on Computing, Communication and Mobile Networks (ICCMN 2026), 23-24 October 2026.', 'Paper details copied'); });
  var clock = $('now'); function tell() { clock.textContent = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' }).format(new Date()).toUpperCase() + ' IST'; } tell(); setInterval(tell, 10000);

  /* ---------- Numbers that count up once, and the results of the AgroMist paper ---------- */
  if (!site.still) new IntersectionObserver(function (es, o) {
    if (!es[0].isIntersecting) return; o.disconnect(); var t0 = performance.now(), l = all('.nums b');
    (function up(t) { var k = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - k, 3); l.forEach(function (b) { b.textContent = Math.round(b.dataset.to * e); }); if (k < 1) requestAnimationFrame(up); })(t0);
  }, { threshold: 0.4 }).observe(doc.querySelector('.nums'));
  (function () {
    /* right, wrongly given this name, not found: from Table I of the paper */
    var leaf = [['Healthy', 40, 32, 0], ['Virus', 38, 2, 1], ['Shot hole', 35, 0, 5], ['Leaf rust', 33, 1, 7], ['Leaf curl', 31, 0, 9], ['Powdery mildew', 27, 0, 13]], modes = all('#metric button'), ul = $('bars'), pct = function (v) { return (Math.round(v * 1000) / 10) + '%'; };
    leaf.forEach(function (r) { var li = make('li', '', '', ul); li.tabIndex = 0; make('span', '', r[0], li); make('s', '', '', make('i', '', '', li)); make('b', '', '', li); });
    var t = '<table><thead><tr><th>Leaf</th><th>Photos</th><th>Found</th><th>Missed</th><th>Wrongly given this name</th></tr></thead><tbody>'; leaf.forEach(function (r) { t += '<tr><th>' + r[0] + '</th><td>' + (r[1] + r[3]) + '</td><td>' + r[1] + '</td><td>' + r[3] + '</td><td>' + r[2] + '</td></tr>'; }); $('resT').innerHTML = t + '</tbody></table>';
    function show(m) {
      press(modes, m); ul.hidden = m === 2; $('resT').hidden = m !== 2;
      $('metricSay').textContent = ['Of all the photos of each kind, how many did the model find? It never missed a healthy leaf.', 'When the model names a kind, how often is it right? Faint disease is sometimes called healthy, so that bar is the lowest.', 'The same results as counts of photos.'][m];
      if (m < 2) leaf.forEach(function (r, i) { var li = ul.children[i], v = m ? r[1] / (r[1] + r[2]) : r[1] / (r[1] + r[3]); li.style.setProperty('--v', v); li.lastChild.textContent = pct(v); li.dataset.tip = m ? r[1] + ' of the ' + (r[1] + r[2]) + ' photos it called ' + r[0].toLowerCase() + ' were right' : r[1] + ' of ' + (r[1] + r[3]) + ' ' + r[0].toLowerCase() + ' photos were found'; });
    }
    modes.forEach(function (b, i) { b.addEventListener('click', function () { show(i); }); }); show(0);
  })();
  (function () {
    /* average accuracy, macro F1 and milliseconds for one record: from the results of the concept drift paper. Last: which side the name goes */
    var way = [['Plain tree', 90.15, 59.47, 0.44, 0], ['Tree with ADWIN', 89.87, 59.31, 0.47, 0], ['Tree with DDM', 90.47, 59.82, 0.51, 1], ['Reactive', 89.96, 59.39, 0.52, 1], ['Hoeffding adaptive tree', 90.26, 59.65, 0.74, 1], ['Proactive', 90.71, 60.04, 0.92, 0], ['Our framework', 90.82, 60.12, 1.07, 1], ['Adaptive Random Forest', 92.07, 61.03, 2.80, 0]];
    var box = $('plot'), W0 = innerWidth < 700 ? 340 : 530, X = function (v) { return 46 + v / 3 * (W0 - 60); }, Y = function (v) { return 286 - (v - 89.5) / 3 * 266; }, h = '', tipx = 0;
    [89.5, 90.5, 91.5, 92.5].forEach(function (v) { h += '<line class="ax" x1="46" x2="' + (W0 - 14) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="38" y="' + (Y(v) + 4) + '" text-anchor="end">' + v + '</text>'; });
    [0, 1, 2, 3].forEach(function (v) { h += '<text x="' + X(v) + '" y="308" text-anchor="middle">' + v + '</text>'; });
    way.forEach(function (r, i) { h += '<g tabindex="0" data-i="' + i + '"' + (i === 6 ? ' class="me3"' : '') + '><circle cx="' + X(r[3]) + '" cy="' + Y(r[1]) + '" r="' + (i === 6 ? 8 : 6.5) + '"/><circle cx="' + X(r[3]) + '" cy="' + Y(r[1]) + '" r="16" style="opacity:0"/><text x="' + (X(r[3]) + (r[4] ? 13 : -13)) + '" y="' + (Y(r[1]) + 4.5) + '" text-anchor="' + (r[4] ? 'start' : 'end') + '">' + (i === 4 ? 'Adaptive tree' : i === 1 ? 'ADWIN' : i === 2 ? 'DDM' : r[0]) + '</text></g>'; });
    box.innerHTML = '<svg viewBox="0 -12 ' + W0 + ' 352" role="img" aria-label="Accuracy in percent against milliseconds for one record. Our framework reaches 90.82 percent in 1.07 milliseconds. Adaptive Random Forest reaches 92.07 percent in 2.80 milliseconds. The other six are between 89.87 and 90.71 percent, in 0.44 to 0.92 milliseconds.">' + h + '<text x="0" y="2">Accuracy, %</text><text x="' + (W0 - 14) + '" y="332" text-anchor="end">Milliseconds for one record</text></svg>';
    function tell(e) { var g = e.target.closest('g[data-i]'); if (tipx) { tipx.remove(); tipx = 0; } if (!g) return; var r = way[+g.dataset.i], b = box.getBoundingClientRect(), k = b.width / W0; tipx = make('div', 'tipx', '', box); tipx.innerHTML = '<b>' + r[0] + '</b><br>' + r[1].toFixed(2) + '% in ' + r[3].toFixed(2) + ' ms'; tipx.style.left = Math.max(90, Math.min(b.width - 90, X(r[3]) * k)) + 'px'; tipx.style.top = (Y(r[1]) + 12) * k + 'px'; }
    box.addEventListener('pointerover', tell); box.addEventListener('focusin', tell); box.addEventListener('pointerleave', tell); box.addEventListener('focusout', tell);
    $('resT2').innerHTML = '<table><thead><tr><th>Method</th><th>Accuracy</th><th>Macro F1</th><th>Time, ms</th></tr></thead><tbody>' + way.map(function (r) { return '<tr><th>' + r[0] + '</th><td>' + r[1].toFixed(2) + '%</td><td>' + r[2].toFixed(2) + '%</td><td>' + r[3].toFixed(2) + '</td></tr>'; }).join('') + '</tbody></table>';
    var two = all('#metric2 button'), which = all('#which button');
    two.forEach(function (b, i) { b.addEventListener('click', function () { press(two, i); box.hidden = i === 1; $('resT2').hidden = i === 0; }); });
    which.forEach(function (b, i) { b.addEventListener('click', function () { press(which, i); $('results').hidden = i === 1; $('results2').hidden = i === 0; }); });
  })();

  /* ---------- Works without a connection, and can be installed ---------- */
  if ('serviceWorker' in navigator && (location.hostname === 'ananya-patel-gp.github.io' || /[?&]offline/.test(location.search))) addEventListener('load', function () { setTimeout(function () { navigator.serviceWorker.register('sw.js').catch(function () {}); }, weak ? 30000 : 6000); });
  addEventListener('load', function () { if (site.tool) try { sessionStorage.removeItem('again'); } catch (e) {} });
  var ask = null; addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ask = e; $('appBox').hidden = false; }); addEventListener('appinstalled', function () { $('appBox').hidden = true; toast('Installed'); });
  $('app').addEventListener('click', function () { if (ask) { ask.prompt(); ask = null; $('appBox').hidden = true; } });

  /* ---------- Skills ---------- */
  var forms = {}, chips = all('.cat [data-skill]'); all('template[data-for]').forEach(function (t) { forms[t.dataset.for] = t; });
  function skill(n, from) {
    var box = $('sk'); box.textContent = ''; box.appendChild(forms[n].content.cloneNode(true)); chips.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.skill === n); });
    box.classList.remove('swap'); void box.offsetWidth; box.classList.add('swap'); if (from.closest('.cat') && innerWidth < 981) box.scrollIntoView({ block: 'center' });
  }

  /* ---------- What each part of the paper title means ---------- */
  var terms = ['Layer-wise: a model is built in layers, and each layer can be given its own amount of protection.', 'Differential privacy: carefully measured noise is added, so what any one device contributed stays hidden.', 'Federated: each device trains on its own data and shares only what it learned, never the data itself.', 'Intrusion detection: spotting traffic that looks like an attack on a network.', 'Heterogeneous IoT networks: connected devices of many kinds, from cameras to sensors, with different data and computing power.'], parts = all('#title button');
  parts.forEach(function (b, i) { b.addEventListener('click', function () { press(parts, i); $('term').textContent = terms[i]; }); });

  /* ---------- The grocery app: fetched when it is close, and asked for again when the signal drops ---------- */
  function load(tag, url, then, n) {
    var o = make(tag); if (tag === 'link') { o.rel = 'stylesheet'; o.href = url; } else o.src = url; o.onload = then;
    o.onerror = function () { o.remove(); setTimeout(function () { load(tag, url, then, (n || 0) + 1); }, waits[Math.min(n || 0, 5)]); }; doc.head.appendChild(o);
  }
  new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { o.disconnect(); load('link', 'shop.css?17', function () { load('script', 'shop.js?17', function () {}); }); } }, { rootMargin: '900px 0px' }).observe($('shop'));

  /* ---------- Journey: a bar on the line of years points at its row below ---------- */
  $('career').addEventListener('click', function (e) { var b = e.target.closest('[data-row]'); if (!b) return; var t = $('row-' + b.dataset.row); t.classList.remove('hot'); void t.offsetWidth; t.classList.add('hot'); t.scrollIntoView({ block: 'center' }); });

  /* ---------- Questions and answers, for the chat and the search ---------- */
  var facts = [
    ['What does she teach?', 'Object-Oriented Programming, Software Development Methodology, Fundamentals of Computer Networks and Web Development.', 'teaching', 'teach course courses subject class oops oop sdm fcn network web java programming lecture'],
    ['What is her current role?', 'Assistant Professor in Information Science and Engineering at GM University, Davanagere, since December 2026. She was Faculty there from August 2025.', 'journey', 'role job position work professor faculty designation university gmu gm experience who'],
    ['What is her research about?', 'She has three papers from 2026: a framework for data that changes over time, in IJERT; the AgroMist farming robot, in IJRPR; and privacy for connected devices that learn together, presented at ICCMN 2026.', 'research', 'research paper papers publication publish conference iccmn privacy federated iot intrusion security thesis'],
    ['What is the concept drift paper about?', 'Data that arrives all the time slowly changes, and a model trained on old data gets worse. The framework starts training a stand-in model at the first warning, so it is ready when the change is confirmed. It was published in IJERT, Volume 15, Issue 11, in November 2026, with Pooja M V.', 'research', 'concept drift ijert stream streaming framework shadow model journal change paper'],
    ['Which student projects has she guided?', 'Nine are listed here. At GMIT: AGROMIST, a farming robot, and ransomware mitigation with machine learning. Seven at GM University, on intrusion detection, AI for health, DevOps, a smart campus, traffic lights, code similarity and a healthcare chatbot.', 'guided', 'guide guided guidance mentor mentoring student major mini final year agromist robot farming devops chatbot campus ransomware security traffic plagiarism project projects'],
    ['Can I hire students or offer internships?', 'Yes. Ananya is the Internship and Placement Coordinator for her department. Choose “Leave a message” and I will write one for you to send.', 'leadership', 'hire recruit recruiter intern placement placements company job offer campus drive hiring'],
    ['What has she built?', 'QuickBasket, a grocery delivery web app in Python and Flask. It uses events to keep stock correct, predict shortages and track deliveries.', 'live', 'project projects built build kafka sqlite app stock flask quickbasket code github streaming portfolio'],
    ['Where has she interned?', 'At Swavik, online, as a Data Engineering Intern from 30 March to 30 June 2026, and at Technologics Global, also online, from August to September 2023.', 'journey', 'internship internships interned swavik technologics experience industry company'],
    ['What are her skills?', 'Data engineering, Python, machine learning, cloud and edge computing, web and software development, networking and object-oriented programming.', 'skills', 'skill skills python machine learning ml ai cloud edge data technology tool know'],
    ['Where did she study?', 'M.Tech in Data Engineering at GM University with 9.4 CGPA, and B.E. in Information Science and Engineering at GM Institute of Technology.', 'journey', 'study studied education degree mtech btech be cgpa college school puc qualification university marks'],
    ['Which certificates does she have?', 'Nine can be opened here, including ICCMN 2026, IGNITRON 2K26, two AICTE ATAL programs, NPTEL Edge Computing and Google Cloud Arcade.', 'certificates', 'certificate certificates certification course nptel atal aicte google cloud training award'],
    ['How do I contact her?', 'Message her on LinkedIn at linkedin.com/in/ananya-patel-gp. “Leave a message” writes the message for you.', 'contact', 'contact email phone message reach linkedin connect talk mail number'],
    ['What can students use here?', 'A study guide and a quiz for each course, a resume builder, timed aptitude tests, real Python and SQL practice, and interview and group discussion practice.', 'students', 'student students tool tools quiz interview practice practise prepare checklist resume cv sql python code coding aptitude subnet calculator ip mcq test revision cgpa notes guide'],
    ['Are there demos to try?', 'Yes, four from her own research, and they run on real data: a model that keeps up with change, attack detection without sharing data, the AgroMist robot dashboard, and an early ransomware warning.', 'live', 'demo demos lab try play drift stream spray robot ransomware federated privacy'],
    ['How do I prepare for placements?', 'Start with the plan for your year. Then use the resume builder, aptitude practice, Python and SQL tasks, and interview practice.', 'students', 'prepare preparation plan roadmap year first second third final job career aptitude resume coding group discussion fresher'],
    ['What are her research interests?', 'Big data analytics, machine learning, learning from live data, privacy for connected devices and intrusion detection.', 'about', 'interest interests area areas big data analytics topic'],
    ['How good is the AgroMist robot?', 'In the published paper it named 85.36% of 239 test photos correctly. Asking three frames to agree cut false sprays from 29 to 1 in 100 runs, and it stopped for 20 of 20 obstacles.', 'research', 'agromist robot result results accuracy spray farming yolo test performance'],
    ['Has she won any awards?', 'Second prize in the “Minds On, Hands On” science exhibition for National Science Day at GMIT in 2021. She was also Sports Coordinator for Forum Exotic in 2022.', 'leadership', 'award awards prize won achievement achievements sports exhibition'],
    ['Where is her official profile?', 'On the ISE department website of GM University, and on Vidwan, the national database of experts. Both links are in the contact section.', 'contact', 'official profile vidwan irins scholar orcid website faculty page'],
    ['Which faculty programs has she attended?', 'Agentic AI Foundations at KLE Technological University, 7 to 12 December 2026, and Empowering Educators, on AI for teaching and research, 8 to 13 December 2025. She also coordinated an AICTE ATAL program at GMIT in 2024.', 'events', 'fdp faculty development program programs workshop aicte atal agentic ai kle vidya vikas'],
    ['Has she organised any events?', 'She was Faculty Coordinator of Engineer’s Eye at IGNITRON 2K26, the national-level tech fest of GM University, from 3 to 5 December 2026.', 'leadership', 'event events organise organised organize coordinator fest ignitron engineer eye club gdsc'],
    ['How do I save her contact?', '“Digital card” has a code to scan and a button that saves her details to your phone.', 'contact', 'save card vcard qr scan share link']
  ], dull = /^(is|the|she|her|does|do|what|how|can|are|has|in|of|to|me|my|you|your|did|an|and|for|where|which|about|tell|any|have|with|at|on|it|please|ananya)$/;
  function rank(text, list) {
    var ws = text.toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length > 1 && !dull.test(w); }); if (!ws.length) return [];
    return list.map(function (f) { var hay = (f[0] + ' ' + f[1] + ' ' + f[3]).toLowerCase(), keys = f[3].split(' '), s = 0; ws.forEach(function (w) { if (keys.indexOf(w) >= 0 || keys.indexOf(w.replace(/s$/, '')) >= 0) s += 3; else if (w.length > 2 && hay.indexOf(w) >= 0) s += 1; if (w.length > 2 && f[0].toLowerCase().indexOf(w) >= 0) s += 3; }); return [s, f]; }).filter(function (h) { return h[0]; }).sort(function (a, b) { return b[0] - a[0]; });
  }
  var places = { teaching: 'Teaching', journey: 'Journey', research: 'Research', leadership: 'Leadership', live: 'Projects', skills: 'Skills', certificates: 'Certificates', contact: 'Contact', events: 'Events', guided: 'Guided projects', students: 'Students', about: 'About', news: 'Latest' };
  var notes = [
    ['Company', 'Hello Ananya,\n\nWe would like to offer internships or jobs to Information Science and Engineering students at GM University. Could we talk about dates, roles and eligibility?\n\nName:\nCompany:'],
    ['Student', 'Hello Ananya,\n\nI am a student in the department and would like guidance on internships and placements. When would be a good time to talk?\n\nName:\nSemester:'],
    ['Researcher', 'Hello Ananya,\n\nI read about your paper on layer-wise differential privacy for federated intrusion detection and would like to discuss it.\n\nName:\nInstitution:']
  ];
  function Chat(box) {
    var h = make('div', 'chat-h', '', box), f = make('span', 'face', '', h); faces.push(f); var t = make('div', '', '', h); make('b', '', 'Ask, or leave a message', t); make('span', '', 'Quick answers about my work', t);
    var log = make('div', 'chat-m', '', box), bar = make('div', 'chat-c', '', box), form = make('form', 'chat-i', '', box), inp = make('input', '', '', form), send = make('button', '', '', form), me = this;
    log.setAttribute('aria-live', 'polite'); inp.type = 'text'; inp.placeholder = 'Ask a question…'; inp.setAttribute('aria-label', 'Your question'); inp.autocomplete = 'off'; send.setAttribute('aria-label', 'Send'); send.innerHTML = icon('paper-plane');
    function end() { log.scrollTop = log.scrollHeight; }
    function hers(text, id) { var p = make('p', '', text, log); if (id) { var b = make('button', 'lnk goto', 'Go to ' + places[id], log); b.type = 'button'; b.insertAdjacentHTML('beforeend', icon('arrow-right')); b.addEventListener('click', function () { var d = box.closest('dialog'); if (d) d.close(); go(id); }); } end(); return p; }
    function mine(text) { make('p', 'me2', text, log); end(); }
    function think(then) { if (site.still) return then(); var d = make('p', 'typing', '', log); d.innerHTML = '<i></i><i></i><i></i>'; end(); setTimeout(function () { d.remove(); then(); }, 620); }
    this.ask = function (text, shown) { mine(shown || text); think(function () { var r = rank(text, facts)[0]; if (r) hers(r[1][1], r[1][2]); else hers('I can answer questions about courses, research, projects, placements and certificates. For anything else, please leave a message.'); }); };
    this.write = function (i) {
      if (i === undefined) { mine('Leave a message'); return think(function () { hers('Who is writing?'); quick(notes.map(function (n, j) { return [n[0], function () { me.write(j); }]; })); }); }
      mine(notes[i][0]); think(function () {
        hers('Here is a message you can change. Copy it, then send it to me on LinkedIn.'); var d = make('div', 'draft', '', log), a = make('textarea', '', '', d); a.value = notes[i][1]; a.setAttribute('aria-label', 'Your message');
        var b = make('div', 'btns sm', '', d), x = make('button', 'btn main', 'Copy message', b), l = make('a', 'btn', 'Open LinkedIn', b); x.type = 'button'; l.href = LI; l.target = '_blank'; l.rel = 'noopener'; x.addEventListener('click', function () { copy(a.value, 'Message copied'); }); usual(); end();
      });
    };
    function quick(list) { bar.textContent = ''; list.forEach(function (q) { var b = make('button', '', q[0], bar); b.type = 'button'; b.addEventListener('click', q[1]); }); }
    function usual() { quick([['Courses', function () { me.ask('courses', 'Courses'); }], ['Research', function () { me.ask('research paper', 'Research'); }], ['Placements', function () { me.ask('hire placement', 'Placements'); }], ['Leave a message', function () { me.write(); }]]); }
    form.addEventListener('submit', function (e) { e.preventDefault(); var v = inp.value.trim(); if (!v) return; inp.value = ''; me.ask(v); }); this.input = inp;
    hers('Namaste! I am the assistant on Ananya’s site. Ask me about her courses, research or projects, or leave a message for her.'); usual();
  }
  var chats = all('[data-chat]').map(function (b) { return new Chat(b); });
  function open(d) { endTour(); if (!d.open) d.showModal(); cover(true); }
  function talk(i) { open($('talk')); if (i !== undefined) chats[1].write(i); else if (fine) chats[1].input.focus(); }
  $('fab').addEventListener('click', function () { talk(); }); $('aboutPaper').addEventListener('click', function () { talk(); chats[1].ask('research paper', 'Tell me about the paper'); });
  all('dialog').forEach(function (d) { d.addEventListener('close', function () { cover(false); var t = $('toast'); if (d.contains(t)) doc.body.appendChild(t); }); d.addEventListener('click', function (e) { if (e.target === d) d.close(); }); });

  /* ---------- Certificates ---------- */
  var certs = all('#certs [data-cert]'), showing = 0;
  function cert(i) {
    showing = (i + certs.length) % certs.length; var b = certs[showing], img = $('certI'), w = +b.dataset.w, h = +b.dataset.h; img.width = w; img.height = h; img.style.cssText = 'aspect-ratio:' + w + '/' + h + ';width:min(100%,' + w + 'px,calc((100dvh - 190px)*' + (w / h).toFixed(3) + '));background-image:' + b.dataset.soft; img.src = 'film-cert-' + b.dataset.cert + '.webp';
    $('certT').textContent = b.querySelector('b').textContent; $('certP').textContent = b.querySelectorAll('.ct span')[0].textContent + ', ' + b.querySelector('.when').textContent; img.alt = 'Certificate: ' + $('certT').textContent;
  }
  doc.addEventListener('click', function (e) { var b = e.target.closest('[data-cert]'); if (!b) return; cert(certs.findIndex(function (c) { return c.dataset.cert === b.dataset.cert; })); open($('cert')); });
  $('certA').addEventListener('click', function () { cert(showing - 1); }); $('certB').addEventListener('click', function () { cert(showing + 1); });
  $('cert').addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') cert(showing - 1); if (e.key === 'ArrowRight') cert(showing + 1); });
  $('allCerts').addEventListener('click', function () { var on = $('certs').classList.toggle('all'); this.setAttribute('aria-expanded', on); this.firstElementChild.textContent = on ? 'Show fewer' : 'View all ' + certs.length + ' certificates'; });

  /* ---------- In your room: the phone's own camera view, on Android and iPhone ---------- */
  (function () {
    var ua = navigator.userAgent, droid = /Android/i.test(ua), ios = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1), a = $('roomGo'), f = URL_ + 'film-ar-ananya';
    if (droid) a.href = 'intent://arvr.google.com/scene-viewer/1.2?file=' + encodeURIComponent(f + '.glb') + '&mode=ar_preferred&title=' + encodeURIComponent('Ananya Patel G P') + '#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url=' + encodeURIComponent(URL_) + ';end;';
    if (ios) { a.rel = 'ar'; a.href = 'film-ar-ananya.usdz'; var t = a.textContent; a.textContent = ''; var i = make('img', '', '', a); i.src = 'film-icon.png'; i.alt = ''; i.width = i.height = 22; i.style.borderRadius = '6px'; make('span', '', t, a); }
    $('roomPhone').hidden = !(droid || ios); $('roomDesk').hidden = droid || ios;
    $('roomBtn').addEventListener('click', function () { open($('room')); }); if (/[?&]room/.test(location.search)) setTimeout(function () { open($('room')); }, 700);
  })();

  /* ---------- Search ---------- */
  var find = $('find'), q = $('q'), hits = $('hits'), pick = 0, rows = [];
  var things = [
    ['Actions', 'comment-dots', 'Send me a message', 'Opens the chat', 'message contact chat write', function () { talk(); }], ['Actions', 'play', 'Take the tour', 'My avatar shows you around', 'tour guide start', function () { tour(); }],
    ['Actions', 'comment-dots', 'Say hello', 'My avatar greets you', 'hello hi namaste greet voice', function () { scrollTo(0, 0); hello(); }], ['Actions', 'moon', 'Switch light or dark', 'Shortcut: T', 'theme light dark mode colour color', flip], ['Actions', 'person-dress', 'Change the avatar’s look', 'Formal or saree', 'avatar look saree formal blazer dress', change], ['Actions', 'file-lines', 'Print my CV', 'Two pages, ready for print or PDF', 'cv resume print pdf download', acts.cv],
    ['Actions', 'copy', 'Copy the ICCMN paper details', 'For a reference list', 'cite citation paper reference', function () { $('cite').click(); }], ['Actions', 'copy', 'Copy the concept drift paper details', 'For a reference list', 'cite citation paper reference ijert drift', acts.cite3], ['Actions', 'copy', 'Copy the AgroMist paper details', 'For a reference list', 'cite citation paper reference ijrpr agromist', acts.cite2], ['Actions', 'address-card', 'Save my contact', 'Downloads a contact card', 'save contact vcard phone', acts.save],
    ['Actions', 'share-nodes', 'Share this profile', 'Sends or copies the link', 'share link copy', acts.share], ['Actions', 'qrcode', 'Digital card', 'Scan to open on a phone', 'qr code card scan', acts.qr]
  ];
  [['about', 'About', 'building-columns', 'who profile bio'], ['skills', 'Skills', 'layer-group', 'skill technology'], ['research', 'Research', 'flask', 'paper iccmn privacy federated conference'], ['teaching', 'Teaching', 'chalkboard-user', 'course courses class oop sdm fcn web'], ['stories', 'In real life', 'expand', 'film video picture photo subject'], ['guided', 'Guided projects', 'robot', 'mentor student agromist project'], ['students', 'Students', 'user-graduate', 'placement plan year resume aptitude practice link'], ['news', 'Latest', 'calendar-check', 'news new update recent'], ['leadership', 'Leadership', 'briefcase', 'placement internship coordinator hire'], ['events', 'Events', 'calendar-check', 'conference fdp program'], ['certificates', 'Certificates', 'award', 'certificate nptel atal google'], ['live', 'Projects', 'laptop-code', 'project quickbasket demo'], ['journey', 'Journey', 'graduation-cap', 'experience education study work'], ['contact', 'Contact', 'comment-dots', 'linkedin github']].forEach(function (s) { things.push(['Sections', s[2], s[1], 'Go to this part of the page', s[3], function () { go(s[0]); }]); });
  all('.tool[data-tool]').forEach(function (b) { things.push(['Tools', b.querySelector('b use').getAttribute('href').slice(3), b.querySelector('b').textContent, b.querySelector('span').textContent, b.querySelector('small').textContent + ' tool demo student', function () { site.tool(b.dataset.tool); }]); });
  all('.labc').forEach(function (b) { things.push(['Tools', b.dataset.i, b.querySelector('b').textContent, b.querySelector('.say2 span').textContent, b.querySelector('small').textContent + ' tool demo research', function () { site.tool(b.dataset.tool); }]); });
  ['Object-Oriented Programming', 'Software Development Methodology', 'Computer Networks', 'Web Development'].forEach(function (c, i) { things.push(['Study guides', 'book-open', c, 'Six topics with examples and questions', 'study guide notes course learn topic', function () { site.tool('guide', i); }]); });
  facts.forEach(function (f) { things.push(['Answers', 'circle-question', f[0], f[1], f[3], function () { go(f[2]); }]); });
  var only = '';
  function list() {
    var pool = only ? things.filter(function (t) { return t[0] === only; }) : things, v = q.value.trim(), found = v ? rank(v, pool.map(function (t) { return [t[2], t[3], t, t[4]]; })).slice(0, 9).map(function (r) { return r[1][2]; }) : only ? pool : things.slice(0, 26), grp = ''; hits.textContent = ''; rows = []; pick = 0;
    if (!found.length) { make('li', 'grp', 'Nothing found. Try “courses”, “paper” or “placements”.', hits); return; }
    found.forEach(function (t, i) {
      if (!v && t[0] !== grp) { grp = t[0]; make('li', 'grp', grp, hits).setAttribute('role', 'presentation'); }
      var li = make('li', 'hit', '', hits); li.setAttribute('role', 'option'); li.id = 'hit' + i; li.innerHTML = '<span class="ico">' + icon(t[1]) + '</span>'; var d = make('div', '', '', li); make('b', '', t[2], d); make('em', '', t[3], d);
      li.addEventListener('click', function () { find.close(); t[5](); }); li.addEventListener('pointermove', function () { if (pick !== i) { pick = i; mark(); } }); rows.push(li);
    }); mark();
  }
  function mark(move) { rows.forEach(function (r, i) { r.setAttribute('aria-selected', i === pick); }); q.setAttribute('aria-activedescendant', 'hit' + pick); if (move && rows[pick]) rows[pick].scrollIntoView({ block: 'nearest' }); }
  function search(kind) { only = typeof kind === 'string' ? kind : ''; q.placeholder = only ? 'Search the tools' : 'Search courses, research, tools and actions'; q.value = ''; list(); open(find); q.focus(); hits.scrollTop = 0; }
  $('findBtn').addEventListener('click', search); q.addEventListener('input', list);
  q.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (rows.length) { pick = (pick + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length; mark(true); } } else if (e.key === 'Enter') { e.preventDefault(); if (rows[pick]) rows[pick].click(); } });

  /* ---------- Tour ---------- */
  var script = [['about', 'I am an Assistant Professor in Information Science and Engineering at GM University, Davanagere.'], ['research', 'I published three papers in 2026: on a farming robot, on data that keeps changing, and on privacy for devices that learn together.'], ['teaching', 'I teach object-oriented programming, software development methodology, computer networks and web development.'], ['students', 'For students there is a plan for each year, with tools to practise resumes, aptitude, Python and SQL.'], ['leadership', 'I coordinate internships and placements for the department.'], ['live', 'QuickBasket is my grocery delivery project. Shop on the phone and watch the owner’s screen.'], ['journey', 'Ten years on one line: school, an M.Tech, two internships and teaching.'], ['contact', 'To reach me, leave a message here and send it on LinkedIn.']];
  var step = -1, timer = 0, aloud = false, moving = 0;
  function label() { $('voice').textContent = aloud ? 'Voice off' : 'Voice on'; }
  function endTour() { clearTimeout(timer); if (step >= 0) site.hush(); step = -1; $('tour').hidden = true; } site.quiet = endTour;
  function advance() {
    clearTimeout(timer); site.hush(); if (++step >= script.length) return endTour(); var mine = step, line = script[step]; moving = Date.now(); go(line[0]); $('cap').textContent = line[1]; $('tourNext').textContent = step === script.length - 1 ? 'Finish' : 'Next';
    if (aloud) { timer = setTimeout(advance, 22000); site.speak(line[1], function (said) { if (mine === step && aloud) { clearTimeout(timer); timer = setTimeout(advance, said ? 900 : 7000); } }); } else timer = setTimeout(advance, 7000);
  }
  function tour() { aloud = !!window.speechSynthesis; $('voice').hidden = !aloud; step = -1; $('tour').hidden = false; label(); advance(); }
  $('tourBtn').addEventListener('click', tour); $('tourNext').addEventListener('click', advance); $('tourEnd').addEventListener('click', endTour); $('voice').addEventListener('click', function () { aloud = !aloud; label(); step--; advance(); });
  ['wheel', 'touchmove'].forEach(function (t) { addEventListener(t, function () { if (step >= 0 && Date.now() - moving > 700) endTour(); }, { passive: true }); });

  addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase(), typing = /^(input|textarea|select)$/i.test(e.target.tagName), box = doc.querySelector('dialog[open]');
    if ((e.ctrlKey || e.metaKey) && k === 'k') { e.preventDefault(); if (!box) search(); } else if (!typing && !box && !e.ctrlKey && !e.metaKey && !e.altKey) { if (k === 't') flip(); else if (k === 'm') { e.preventDefault(); talk(); } } if (e.key === 'Escape') { endTour(); menu(false); }
  });
})();
