(function () {
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var stage = document.getElementById('stage');
  var stack = document.getElementById('stack');
  var plates = [].slice.call(stack.querySelectorAll('.plate'))
    .sort(function (a, b) { return a.dataset.i - b.dataset.i; });
  var wires = stack.querySelectorAll('.wires i');
  var packets = stack.querySelectorAll('.packets i');
  var shadow = stack.querySelector('.shadow');
  var bar = document.querySelectorAll('.bar a');
  var wide = matchMedia('(min-width: 961px)');
  var active = 0;

  /* Which layer is being read */
  var marks = [].slice.call(document.querySelectorAll('.hero, section, footer'));
  function setLayer(n) {
    if (n === active) return;
    active = n;
    document.body.dataset.layer = n;
    stage.classList.toggle('focus', n > 0 && wide.matches);
    plates.forEach(function (p) { p.classList.toggle('on', +p.dataset.i === n); });
    bar.forEach(function (a) { a.classList.toggle('on', +a.dataset.i === n); });
  }
  var seen = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) setLayer(+(e.target.dataset.layer || 0));
    });
  }, { rootMargin: '-45% 0px -54% 0px' });
  marks.forEach(function (m) { seen.observe(m); });

  /* Turning the stack */
  var rx = 58, rz = -36, trx = 58, trz = -36, down = null, moved = 0;
  stage.addEventListener('pointerdown', function (e) {
    down = { x: e.clientX, y: e.clientY, rx: trx, rz: trz }; moved = 0;
    stage.classList.add('drag');
  });
  addEventListener('pointermove', function (e) {
    if (!down) return;
    var dx = e.clientX - down.x, dy = e.clientY - down.y;
    moved = Math.max(moved, Math.abs(dx) + Math.abs(dy));
    trz = down.rz - dx * 0.35;
    trx = Math.max(38, Math.min(76, down.rx - dy * 0.15));
  });
  function up() { down = null; stage.classList.remove('drag'); }
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  stack.addEventListener('dragstart', function (e) { e.preventDefault(); });
  stack.addEventListener('click', function (e) {
    if (moved > 6) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  /* Layout of the plates along the vertical axis */
  var z = [0, 0, 0, 0, 0], start = null;
  function targets(size) {
    var g = size * 0.27, a = wide.matches ? active : 0, t = [], y = 0, i;
    for (i = 0; i < 5; i++) {
      if (i > 0) {
        if (!a) y += g;
        else if (i === a) y += size * 0.62;       /* gap above the open layer */
        else if (i === a - 1) y += size * 0.26;
        else y += size * 0.17;
      }
      t.push(y);
    }
    var mid = a ? (t[a - 1] * 0.6 + t[4] * 0.2) : y / 2;
    return t.map(function (v) { return v - mid; });
  }
  function ease(x) { return 1 - Math.pow(1 - x, 4); }

  function frame(now) {
    if (start === null) start = now;
    var t = (now - start) / 1000, size = stack.offsetWidth, want = targets(size), i;
    var k = calm ? 1 : 0.09;
    rx += (trx - rx) * (calm ? 1 : 0.12);
    rz += (trz - rz) * (calm ? 1 : 0.12);
    var sway = calm || down ? 0 : Math.sin(t * 0.45) * 5;
    stack.style.transform = 'rotateX(' + rx + 'deg) rotateZ(' + (rz + sway) + 'deg)';
    for (i = 0; i < 5; i++) {
      z[i] += (want[i] - z[i]) * (t < 0.05 ? 1 : k);
      var drop = calm ? 0 : (1 - ease(Math.max(0, Math.min(1, (t - i * 0.16) / 0.9)))) * size * 3;
      plates[i].style.transform = 'translateZ(' + (z[i] + drop) + 'px)';
    }
    shadow.style.transform = 'translateZ(' + (z[0] - size * 0.2) + 'px)';
    var span = z[4] - z[0], m = 16;
    var spots = [[m, m], [size - m, m], [size - m, size - m], [m, size - m]];
    var ready = calm ? 1 : ease(Math.max(0, Math.min(1, (t - 1.5) / 0.8)));
    for (i = 0; i < 4; i++) {
      wires[i].style.left = spots[i][0] + 'px';
      wires[i].style.top = spots[i][1] + 'px';
      wires[i].style.height = span * ready + 'px';
      wires[i].style.transform = 'translateZ(' + z[0] + 'px) rotateX(90deg) rotateY(' + (rz + sway) + 'deg)';
      var p = calm ? 0.2 * (i + 1) : (t * 0.16 + i * 0.27) % 1;
      if (i % 2) p = 1 - p;
      packets[i].style.visibility = ready < 1 ? 'hidden' : 'visible';
      packets[i].style.transform = 'translate3d(' + spots[i][0] + 'px,' + spots[i][1] + 'px,' + (z[0] + span * p) + 'px) rotateZ(' + -(rz + sway) + 'deg) rotateX(' + -rx + 'deg)';
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* Noise and average: 30 devices, repeatable random numbers */
  var seed = 11;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function gauss() { return Math.sqrt(-2 * Math.log(rnd())) * Math.cos(6.28318 * rnd()); }
  var N = 30, vals = [], nz = [], n;
  for (n = 0; n < N; n++) { vals.push(35 + rnd() * 30); nz.push(gauss()); }
  var svg = document.getElementById('bars'), NS = 'http://www.w3.org/2000/svg';
  function el(name, attrs) {
    var e = document.createElementNS(NS, name);
    for (var a in attrs) e.setAttribute(a, attrs[a]);
    return svg.appendChild(e);
  }
  var bars = vals.map(function (v, j) { return el('rect', { x: j * 20 + 2, width: 14, fill: '#2450d3', rx: 2 }); });
  var ghosts = vals.map(function (v, j) { return el('rect', { x: j * 20, width: 18, height: 3, y: Y(v), fill: '#1a1d45' }); });
  var line = el('line', { x1: 0, x2: 600, stroke: '#ec6f12', 'stroke-width': 4 });
  function Y(v) { return 210 - v * 2; }
  function mean(a) { return a.reduce(function (s, v) { return s + v; }, 0) / a.length; }
  var input = document.getElementById('noise');
  function draw() {
    var s = input.value * 0.18;
    var noisy = vals.map(function (v, j) { return v + nz[j] * s; });
    noisy.forEach(function (v, j) {
      var h = Math.max(2, Math.min(100, v));
      bars[j].setAttribute('y', Y(h)); bars[j].setAttribute('height', h * 2);
      ghosts[j].setAttribute('opacity', s ? 0.55 : 0);
    });
    var m = mean(noisy);
    line.setAttribute('y1', Y(m)); line.setAttribute('y2', Y(m));
    document.getElementById('avgT').textContent = mean(vals).toFixed(1);
    document.getElementById('avgN').textContent = m.toFixed(1);
    document.getElementById('err').textContent = mean(nz.map(function (q) { return Math.abs(q * s); })).toFixed(1);
  }
  input.addEventListener('input', draw);
  draw();
})();
