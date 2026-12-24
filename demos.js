(function () {
  var $ = function (id) { return document.getElementById(id); };
  function css(name) { return getComputedStyle(document.body).getPropertyValue(name).trim(); }
  var seen = {};
  var watch = new IntersectionObserver(function (es) { es.forEach(function (e) { seen[e.target.id] = e.isIntersecting; }); });
  ['net', 'kafka'].forEach(function (id) { watch.observe($(id)); });

  /* Routing: shortest path over links that can be cut */
  var svg = $('net'), NS = 'http://www.w3.org/2000/svg';
  var spots = { You: [52, 150], A: [175, 55], B: [175, 245], C: [300, 150], D: [425, 55], E: [425, 245], Web: [548, 150] };
  var links = [['You', 'A', 2], ['You', 'B', 4], ['A', 'B', 3], ['A', 'C', 3], ['A', 'D', 7], ['B', 'C', 2], ['B', 'E', 6], ['C', 'D', 2], ['C', 'E', 3], ['D', 'E', 1], ['D', 'Web', 5], ['E', 'Web', 3]];
  function el(name, at, into) {
    var e = document.createElementNS(NS, name);
    for (var k in at) e.setAttribute(k, at[k]);
    return (into || svg).appendChild(e);
  }
  links = links.map(function (l) {
    var a = spots[l[0]], b = spots[l[1]], g = el('g', { role: 'button', tabindex: 0 });
    var at = { x1: a[0], y1: a[1], x2: b[0], y2: b[1] };
    el('line', at, g); el('line', at, g).setAttribute('class', 'hit');
    el('text', { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 + 5, 'class': 'cost' }, g).textContent = l[2];
    var link = { a: l[0], b: l[1], w: l[2], cut: false, g: g };
    function flip() { link.cut = !link.cut; solve(); }
    g.addEventListener('click', flip);
    g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
    return link;
  });
  for (var n in spots) {
    el('circle', { cx: spots[n][0], cy: spots[n][1], r: n.length > 1 ? 29 : 22, 'class': 'node' });
    el('text', { x: spots[n][0], y: spots[n][1] + 5 }).textContent = n;
  }
  var ball = el('circle', { id: 'ball', r: 9, cx: -50, cy: -50 }), path = [], along = 0;
  function solve() {
    var dist = {}, from = {}, open = Object.keys(spots);
    open.forEach(function (k) { dist[k] = Infinity; }); dist.You = 0;
    while (open.length) {
      open.sort(function (x, y) { return dist[x] - dist[y]; });
      var u = open.shift();
      links.forEach(function (l) {
        if (l.cut) return;
        var v = l.a === u ? l.b : l.b === u ? l.a : null;
        if (v && dist[u] + l.w < dist[v]) { dist[v] = dist[u] + l.w; from[v] = u; }
      });
    }
    path = [];
    if (dist.Web < Infinity) for (var k = 'Web'; k; k = from[k]) path.unshift(k);
    links.forEach(function (l) {
      var i = path.indexOf(l.a), j = path.indexOf(l.b), used = !l.cut && i >= 0 && j >= 0 && Math.abs(i - j) === 1;
      l.g.setAttribute('class', l.cut ? 'cut' : used ? 'path' : '');
      l.g.setAttribute('aria-label', (l.cut ? 'Restore' : 'Cut') + ' link ' + l.a + ' to ' + l.b + ', cost ' + l.w);
    });
    along = 0;
    ball.style.display = path.length ? '' : 'none';
    $('route').textContent = path.length ? 'Cheapest path: ' + path.join(' to ') + ', total cost ' + dist.Web : 'No path left. Restore a link to get through.';
  }
  $('fix').addEventListener('click', function () { links.forEach(function (l) { l.cut = false; }); solve(); });
  solve();

  /* Privacy: a separate amount of noise for each model layer */
  var seed = 11;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function gauss() { return Math.sqrt(-2 * Math.log(rnd())) * Math.cos(6.28318 * rnd()); }
  var N = 30, rows = [0, 1, 2].map(function () {
    var r = { v: [], z: [] };
    for (var i = 0; i < N; i++) { r.v.push(34 + rnd() * 32); r.z.push(gauss()); }
    return r;
  });
  function mean(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
  var dp = $('dp').getContext('2d');
  function privacy() {
    var sum = 0, a = css('--a'), ink = css('--ink');
    dp.clearRect(0, 0, 1200, 560);
    rows.forEach(function (r, k) {
      var s = $('n' + k).value * 0.2, base = 180 + k * 185, m0 = mean(r.v);
      var noisy = r.v.map(function (v, i) { return v + r.z[i] * s; }), m = mean(noisy);
      noisy.forEach(function (v, i) {
        var h = Math.max(2, Math.min(100, v)) * 1.6;
        dp.globalAlpha = 0.85; dp.fillStyle = a; dp.fillRect(i * 40 + 4, base - h, 30, h);
        if (s) { dp.globalAlpha = 0.8; dp.fillStyle = ink; dp.fillRect(i * 40, base - r.v[i] * 1.6 - 2, 38, 4); }
      });
      dp.globalAlpha = 1; dp.fillStyle = '#ff8a2b'; dp.fillRect(0, base - m * 1.6 - 4, 1200, 7);
      $('o' + k).textContent = 'moved ' + Math.abs(m - m0).toFixed(1);
      sum += +$('n' + k).value;
    });
    site.noise = sum / 300;
  }
  [0, 1, 2].forEach(function (k) { $('n' + k).addEventListener('input', privacy); });

  /* Streaming: orders keyed to partitions, workers that can stop */
  var kc = $('kafka').getContext('2d'), orders = [], made = 0, done = 0, clock = [0, 0, 0], turn = [0, 0, 0], shown = '';
  function owner(p) {
    for (var i = 0; i < 3; i++) if (site.workers[(p + i) % 3]) return (p + i) % 3;
    return -1;
  }
  function order(delay) { orders.push({ p: (made * 7 + (made % 5)) % 3, x: -60 - (delay || 0), id: ++made }); }
  $('one').addEventListener('click', function () { order(); });
  $('rush').addEventListener('click', function () { for (var i = 0; i < 24; i++) order(i * 45); });
  [].forEach.call(document.querySelectorAll('[data-k]'), function (b) {
    b.addEventListener('click', function () {
      var i = +b.dataset.k; site.workers[i] = !site.workers[i];
      b.setAttribute('aria-pressed', site.workers[i]);
      b.textContent = 'Worker ' + (i + 1) + (site.workers[i] ? ' on' : ' off');
    });
  });
  function box(x, y, w, h) { kc.beginPath(); if (kc.roundRect) kc.roundRect(x, y, w, h, 8); else kc.rect(x, y, w, h); }
  function stream(dt) {
    var a = css('--a'), ink = css('--ink'), bg = css('--bg'), line = css('--line'), y = [90, 240, 390];
    kc.clearRect(0, 0, 1200, 480);
    kc.font = '600 26px "Red Hat Display", Arial'; kc.textBaseline = 'middle'; kc.textAlign = 'center';
    var lanes = [[], [], []];
    orders.forEach(function (o) { lanes[o.p].push(o); });
    lanes.forEach(function (q, p) {
      kc.fillStyle = line; box(150, y[p] - 42, 760, 84); kc.fill();
      var w = owner(p);
      if (w >= 0) {
        kc.strokeStyle = a; kc.lineWidth = 5; kc.beginPath(); kc.moveTo(912, y[p]); kc.bezierCurveTo(970, y[p], 970, y[w], 1028, y[w]); kc.stroke();
      }
      q.forEach(function (o, i) {
        var stop = 850 - i * 62;
        o.x = Math.min(stop, o.x + dt * (site.calm ? 2400 : 620));
        if (o.x < -40) return;
        kc.fillStyle = a; box(o.x - 26, y[p] - 26, 52, 52); kc.fill();
        kc.fillStyle = bg; kc.fillText(o.id, o.x, y[p] + 2);
      });
    });
    for (var w = 0; w < 3; w++) {
      var live = site.workers[w];
      kc.globalAlpha = live ? 1 : 0.35; kc.strokeStyle = ink; kc.lineWidth = 4; kc.fillStyle = bg;
      box(1030, y[w] - 42, 156, 84); kc.fill(); kc.stroke();
      kc.fillStyle = ink; kc.fillText(live ? 'Worker ' + (w + 1) : 'Off', 1108, y[w] + 2); kc.globalAlpha = 1;
      clock[w] += dt;
      if (live && clock[w] > 0.7) {
        for (var t = 0; t < 3; t++) {
          var p = (turn[w] + t) % 3, first = lanes[p][0];
          if (owner(p) === w && first && first.x > 840) {
            orders.splice(orders.indexOf(first), 1); done++; clock[w] = 0; turn[w] = p + 1; break;
          }
        }
      }
    }
    kc.fillStyle = ink; kc.fillText('Orders', 66, 240);
    var s = 'Placed ' + made + ', delivered ' + done + ', waiting ' + (made - done) + (site.workers.indexOf(true) < 0 ? '. Every worker is off, so the orders wait safely.' : '');
    if (s !== shown) { shown = s; $('kout').textContent = s; }
  }
  for (var i = 0; i < 5; i++) order(i * 90);

  /* Signal: letters to bits to Manchester code */
  var wc = $('wave').getContext('2d'), sig = $('sig');
  function wave() {
    var bits = '', t = (sig.value || 'hello').slice(0, 4), i;
    for (i = 0; i < t.length; i++) bits += ('0000000' + (t.charCodeAt(i) & 255).toString(2)).slice(-8);
    var step = 1200 / 32, hi = 130, lo = 230, x = 0;
    wc.clearRect(0, 0, 1200, 300);
    wc.fillStyle = css('--ink'); wc.textAlign = 'center'; wc.font = '700 34px "Red Hat Display", Arial';
    for (i = 0; i < t.length; i++) wc.fillText(t[i], (i * 8 + 4) * step, 34);
    wc.font = '600 24px "Red Hat Display", Arial'; wc.fillStyle = css('--soft');
    for (i = 0; i < bits.length; i++) wc.fillText(bits[i], (i + 0.5) * step, 84);
    wc.strokeStyle = css('--a'); wc.lineWidth = 6; wc.lineJoin = 'round'; wc.beginPath();
    for (i = 0; i < bits.length; i++) {
      var a = bits[i] === '1' ? lo : hi, b = bits[i] === '1' ? hi : lo;
      if (i) wc.lineTo(x, a); else wc.moveTo(x, a);
      wc.lineTo(x + step / 2, a); wc.lineTo(x + step / 2, b); wc.lineTo(x + step, b);
      x += step;
    }
    wc.stroke();
  }
  sig.addEventListener('input', wave);
  site.on(function (what) {
    if (what === 'msg') sig.value = site.msg;
    setTimeout(function () { privacy(); wave(); }, 30);
  });
  sig.value = site.msg; privacy(); wave();
  if (document.fonts) document.fonts.ready.then(wave);

  var then = 0;
  function tick(now) {
    var dt = Math.max(0, Math.min(0.05, (now - then) / 1000)); then = now;
    if (seen.kafka) stream(dt);
    if (seen.net && path.length) {
      along = (along + dt * (site.calm ? 0 : 0.75)) % path.length;
      var k = Math.max(0, Math.min(path.length - 2, Math.floor(along))), f = Math.min(1, along - k);
      var a = spots[path[k]], b = spots[path[k + 1]];
      ball.setAttribute('cx', a[0] + (b[0] - a[0]) * f); ball.setAttribute('cy', a[1] + (b[1] - a[1]) * f);
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
