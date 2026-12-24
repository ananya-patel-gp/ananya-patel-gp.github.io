/* Everything that moves: the ribbon, the avatar, the section drawings and the arrivals.
   Only what is on screen is drawn, and detail drops on a slow device. */
(function () {
  var TAU = 6.28318530718, root = document.documentElement, calm = site.calm;
  var $ = function (id) { return document.getElementById(id); };
  var all = function (s, p) { return [].slice.call((p || document).querySelectorAll(s)); };
  var phone = Math.min(innerWidth, innerHeight) < 600, q = phone ? 0.6 : 1;
  var mouse = { x: 0.7, y: 0.4, cx: 0, on: 0, at: -9e9 };
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function fract(x) { return x - Math.floor(x); }
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

  /* ---------- Section drawings ---------- */
  var BLUE = '84,112,255', VIO = '168,130,255', WARM = '255,176,120';
  function ink(g, x0, y0, x1, y1, a, stops) {
    var k = g.createLinearGradient(x0, y0, x1, y1);
    (stops || [[0, BLUE], [0.55, VIO], [1, WARM]]).forEach(function (s) { k.addColorStop(s[0], 'rgba(' + s[1] + ',' + (s.length > 2 ? s[2] * a : a) + ')'); });
    return k;
  }
  var glows = {};
  function dot(g, x, y, r, c, a) {
    if (!glows[c]) {
      var o = document.createElement('canvas'), h = o.getContext('2d'); o.width = o.height = 96;
      var k = h.createRadialGradient(48, 48, 0, 48, 48, 48); k.addColorStop(0, '#fff'); k.addColorStop(0.17, '#fff'); k.addColorStop(0.25, 'rgba(' + c + ',.62)'); k.addColorStop(0.5, 'rgba(' + c + ',.17)'); k.addColorStop(1, 'rgba(' + c + ',0)');
      h.fillStyle = k; h.fillRect(0, 0, 96, 96); glows[c] = o;
    }
    g.globalAlpha = a === undefined ? 1 : a; g.drawImage(glows[c], x - r * 5, y - r * 5, r * 10, r * 10); g.globalAlpha = 1;
  }
  function path(g, n, f) { g.beginPath(); for (var i = 0; i <= n; i++) { var p = f(i / n); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); } g.stroke(); }

  var draw = {
    cubes: function (g, w, h, t, p) {
      var s = Math.min(w, h) * 0.2, cx = w / 2, cy = h * 0.57, turn = 0.75 + t * 0.32, col = ink(g, cx - s * 2, cy + s, cx + s * 2, cy - s * 2, 1);
      function cube(px, py, pz, spin, late) {
        function at(x, y, z) { var c = Math.cos(spin), n = Math.sin(spin), a = x * c - z * n, b = x * n + z * c; a += px; b += pz; var C = Math.cos(turn), N = Math.sin(turn), X = a * C - b * N, Z = a * N + b * C; return [cx + X * s * 1.2, cy + Z * s * 0.58 - (py + y) * s * 1.08]; }
        var e = 0.52, k, grow = ease(p * 1.8 - late);
        g.strokeStyle = col;
        for (k = 0; k <= 9; k++) {
          var edge = k === 0 || k === 9; if (k / 9 > grow) break;
          g.globalAlpha = edge ? 0.95 : 0.34; g.lineWidth = edge ? 1.5 : 0.9; g.beginPath();
          [[-e, -e], [e, -e], [e, e], [-e, e]].forEach(function (c, i) { var o = at(c[0], (k / 9 - 0.5) * 1.05, c[1]); if (i) g.lineTo(o[0], o[1]); else g.moveTo(o[0], o[1]); }); g.closePath(); g.stroke();
        }
        g.globalAlpha = 1;
        if (grow > 0.95) [[-e, -e], [e, -e], [e, e], [-e, e]].forEach(function (c) { var o = at(c[0], 0.525, c[1]); dot(g, o[0], o[1], 1.9, late ? WARM : VIO); });
      }
      cube(-0.62, 0, 0.62, 0, 0); cube(0.62, 0, -0.62, 0, 0.1);
      cube(0, 1.16 + 0.3 * Math.abs(Math.sin(t * 1.5)), 0, -t * 0.9, 0.7);
    },
    loop: function (g, w, h, t, p) {
      var R = Math.min(w, h) * 0.33, cx = w / 2, cy = h / 2, N = Math.round(46 * q), M = phone ? 80 : 120;
      g.lineWidth = 0.95; g.strokeStyle = ink(g, cx - R, cy + R, cx + R, cy - R, 0.52);
      for (var j = 0; j < N; j++) {
        var u = j / N * TAU + t * 0.85;
        path(g, M, function (s) { var a = s * TAU * p, r = R * (1 + 0.27 * Math.cos(2 * a + u)), z = R * 0.27 * Math.sin(2 * a + u), x = r * Math.cos(a), y = r * Math.sin(a) * 0.8 + z * 0.75; return [cx + x * 0.97 - y * 0.24, cy + y * 0.97 + x * 0.24]; });
      }
      for (var k = 0; k < 4; k++) { var a = k / 4 * TAU + t * 0.7, x = R * Math.cos(a), y = R * 0.8 * Math.sin(a); dot(g, cx + x * 0.97 - y * 0.24, cy + y * 0.97 + x * 0.24, 3.4, k ? VIO : WARM, p); }
    },
    globe: function (g, w, h, t, p) {
      var R = Math.min(w, h) * 0.39 * (0.6 + 0.4 * p), cx = w / 2, cy = h / 2, tilt = 0.42, spin = t * 0.34, front = new Path2D(), back = new Path2D(), i;
      function at(la, lo) { var x = Math.cos(la) * Math.sin(lo + spin), y = Math.sin(la), z = Math.cos(la) * Math.cos(lo + spin); return [cx + x * R, cy - (y * Math.cos(tilt) - z * Math.sin(tilt)) * R, y * Math.sin(tilt) + z * Math.cos(tilt)]; }
      function run(n, f) { var a = f(0); for (var i = 1; i <= n; i++) { var b = f(i / n), o = a[2] + b[2] > 0 ? front : back; o.moveTo(a[0], a[1]); o.lineTo(b[0], b[1]); a = b; } }
      for (i = 1; i < 10; i++) run(44, (function (la) { return function (s) { return at(la, s * TAU); }; })(-Math.PI / 2 + i * Math.PI / 10));
      for (i = 0; i < 14; i++) run(26, (function (lo) { return function (s) { return at((s - 0.5) * Math.PI, lo); }; })(i * TAU / 14));
      g.lineWidth = 0.95; g.strokeStyle = ink(g, cx - R, cy + R, cx + R, cy - R, 1); g.globalAlpha = 0.13; g.stroke(back); g.globalAlpha = 0.6 * p; g.stroke(front); g.globalAlpha = 1;
      var P = [[0.75, -0.7], [0.1, 0.6], [-0.4, -0.35], [0.9, 1.5], [-0.15, 2.4], [0.35, 3.3], [-0.5, 4.2], [0.6, 5.1]].map(function (c) { return at(c[0], c[1]); });
      [[0, 1], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [2, 1], [2, 0], [4, 1], [5, 7]].forEach(function (e, i) {
        var a = P[e[0]], b = P[e[1]], z = Math.min(a[2], b[2]); if (z < -0.1) return;
        var al = clamp((z + 0.1) * 4, 0, 1) * p, mx = cx + ((a[0] + b[0]) / 2 - cx) * 1.18, my = cy + ((a[1] + b[1]) / 2 - cy) * 1.18, f = fract(t * 0.55 + i * 0.31), v = 1 - f;
        g.globalAlpha = al; g.strokeStyle = 'rgba(255,200,160,.85)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(mx, my, b[0], b[1]); g.stroke();
        dot(g, v * v * a[0] + 2 * v * f * mx + f * f * b[0], v * v * a[1] + 2 * v * f * my + f * f * b[1], 2.6, WARM, al);
      });
      P.forEach(function (o) { if (o[2] > -0.1) dot(g, o[0], o[1], 3, VIO, clamp((o[2] + 0.1) * 4, 0, 1) * p); });
    },
    frames: function (g, w, h, t, p) {
      var s = Math.min(w, h) * 0.4, cx = w * 0.46, cy = h * 0.56, gap = 0.42 * (0.62 + 0.38 * Math.sin(t * 0.9)) * p, sk = 0.13 + 0.06 * Math.sin(t * 0.55), col = ink(g, cx - s, cy, cx + s * 1.3, cy, 1), k;
      function at(x, y, z) { var o = 1 / (1 + z * 0.09); return [cx + (x * 0.94 + z * 0.17) * s * o, cy + (y + x * sk - z * 0.115) * s * o]; }
      function box(x0, y0, x1, y1, z) { g.beginPath(); [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(function (c, i) { var o = at(c[0], c[1], z); if (i) g.lineTo(o[0], o[1]); else g.moveTo(o[0], o[1]); }); g.closePath(); g.stroke(); }
      g.strokeStyle = col;
      for (k = 13; k >= 0; k--) { g.globalAlpha = k ? 0.58 - k * 0.03 : 1; g.lineWidth = k ? 0.9 : 1.7; box(-1, -0.7, 1, 0.7, k * gap); }
      g.globalAlpha = 0.9; g.lineWidth = 1.3; box(-1, -0.7, 1, -0.5, 0); box(-0.86, -0.34, -0.1, 0.52, 0);
      var type = fract(t * 0.13) * 8;
      for (k = 0; k < 5; k++) { var f = clamp(type - k, 0, 1); if (!f) continue; var a = at(0.08, -0.3 + k * 0.17, 0), b = at(0.08 + (k === 4 ? 0.42 : 0.78) * f, -0.3 + k * 0.17, 0); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); if (f < 1) dot(g, b[0], b[1], 2.4, WARM); }
      g.lineWidth = 0.9; g.globalAlpha = 0.5;
      for (k = 0; k < 12; k++) path(g, 26, function (u) { return at(-0.86 + 0.76 * u, 0.3 - 0.3 * Math.sin(u * 2.6 + 0.3) * (k / 12) * (0.75 + 0.25 * Math.sin(t * 1.3)) + 0.1 * Math.sin(u * 6 + k * 0.12 - t * 2.2), 0); });
      g.globalAlpha = 1; [-0.9, -0.82, -0.74].forEach(function (x, i) { var o = at(x, -0.6, 0); dot(g, o[0], o[1], 2.2, i ? VIO : WARM); });
    },
    branch: function (g, w, h, t, p, it) {
      var ends = [0.10, 0.25, 0.41, 0.59, 0.75, 0.90], N = 132, i, j;
      function spot(o, s) { var a = ease(s / (0.36 + o.c)), b = ease((s - 0.40 - o.c * 0.5) / 0.5), y = o.y + (0.5 + o.o * 0.05 - o.y) * a; y += (o.e + o.o * 0.022 - y) * b; return [s * w * 0.93, y * h]; }
      if (!it.still) {
        seed = 7; it.lines = []; for (j = 0; j < N; j++) { var o = rnd() - 0.5; it.lines.push({ e: ends[j % 6], o: o, y: 0.5 + o * 0.62, c: rnd() * 0.16 }); }
        var c = it.still = document.createElement('canvas'), k = c.getContext('2d'); c.width = it.c.width; c.height = it.c.height; k.scale(c.width / w, c.height / h); k.globalCompositeOperation = 'lighter'; k.lineWidth = 0.9; k.strokeStyle = ink(k, 0, 0, w, 0, 0.3, [[0, BLUE, 0], [0.1, BLUE, 1], [0.55, VIO, 1], [1, WARM, 1]]);
        it.lines.forEach(function (o) { path(k, 70, function (s) { return spot(o, s); }); });
      }
      var cut = Math.max(1, Math.round(it.c.width * p)); g.drawImage(it.still, 0, 0, cut, it.c.height, 0, 0, cut / it.c.width * w, h);
      if (p < 0.98) return;
      for (i = 0; i < (phone ? 22 : 38); i++) {
        var l = it.lines[(i * 7) % N], f = fract(t * 0.15 + i * 0.1618), col = f < 0.42 ? '120,145,255' : f < 0.7 ? VIO : WARM;
        for (j = 0; j < 4; j++) { var u = f - j * 0.012; if (u > 0) { var a = spot(l, u); dot(g, a[0], a[1], 2.7 - j * 0.55, col, (1 - j * 0.24) * clamp((1 - f) * 14, 0, 1)); } }
      }
      ends.forEach(function (e, i) { dot(g, w * 0.93, e * h, 4.4 + 1.5 * Math.sin(t * 3 + i * 1.3), WARM); }); dot(g, w * 0.40, h * 0.5, 5 + Math.sin(t * 2.2), VIO);
    },
    noise: function (g, w, h, t, p, it) {
      var N = Math.round(44 * q), M = phone ? 70 : 110, L = 400, j;
      if (!it.r) { seed = 7; it.r = []; for (j = 0; j < 44; j++) { var r = [], v = 0; for (var i = 0; i < L; i++) { v = v * 0.4 + rnd() - 0.5; r.push(v); } it.r.push(r); } }
      var from = 0.36 + 0.2 * Math.sin(t * 0.7); g.lineWidth = 1; g.strokeStyle = ink(g, 0, 0, w, 0, 0.72, [[0, BLUE, 0], [0.1, BLUE, 0.9], [0.5, VIO, 0.95], [0.9, WARM, 0.85], [1, WARM, 0]]);
      for (j = 0; j < N; j++) {
        var u = j / (N - 1), a = it.r[j];
        path(g, M, function (s) {
          s *= p; var x = s * 110 + t * 11, k = Math.floor(x), f = x - k, n = a[k % L] * (1 - f) + a[(k + 1) % L] * f, d = (s - 0.32 - 0.1 * Math.sin(t * 0.5)) / 0.17;
          return [s * w, h * (0.17 + u * 0.72 - Math.exp(-d * d) * (0.6 + 0.4 * Math.sin(u * 9 + 1 + t)) * 0.17 * Math.sin(u * 3.1) + n * 0.1 * Math.pow(clamp((s - from) / 0.5, 0, 1), 1.3))];
        });
      }
    },
    stream: function (g, w, h, t, p) {
      var N = Math.round(26 * q); g.lineWidth = 0.95; g.strokeStyle = ink(g, 0, 0, w, 0, 0.55, [[0, BLUE, 0], [0.14, BLUE, 1], [0.6, VIO, 1], [0.95, WARM, 1], [1, WARM, 0]]);
      [0.24, 0.5, 0.76].forEach(function (y, b) {
        function mid(s) { return y + 0.05 * Math.sin(s * 6 + b * 1.7 - t * 1.1); }
        for (var j = 0; j < N; j++) { var u = j / N - 0.5; path(g, 56, function (s) { s *= p; return [s * w, h * (mid(s) + u * (0.05 + 0.1 * Math.abs(Math.sin(s * 5.2 + b - t * 0.7))))]; }); }
        for (j = 0; j < 7; j++) { var s = fract(j / 7 + b * 0.05 + t * (0.075 + b * 0.012)), e = clamp(Math.min(s, 1 - s) * 12, 0, 1); if (s < p) dot(g, s * w, h * mid(s), 4.4, s > 0.6 ? WARM : '150,160,255', e); }
      });
    },
    rose: function (g, w, h) {
      function ring(R, a, n, k, al, N) { g.lineWidth = 0.7; g.strokeStyle = ink(g, 0, h, w, 0, al); for (var j = 0; j < N; j++) { var f = j / N * TAU; path(g, 420, function (s) { var t = s * TAU, r = (R + a * Math.sin(n * t + f) + a * 0.45 * Math.sin(k * t - 2 * f)) * w; return [w / 2 + r * Math.cos(t), h / 2 + r * Math.sin(t)]; }); } }
      ring(0.40, 0.06, 18, 30, 0.34, 20); ring(0.26, 0.05, 24, 12, 0.40, 18); ring(0.13, 0.03, 12, 18, 0.55, 12);
    }
  };
  function fit(it) {
    var w = it.c.clientWidth, h = it.c.clientHeight, d = Math.min(1.5, devicePixelRatio || 1); if (!w || !h) return false;
    it.w = w; it.h = h; it.c.width = Math.round(w * d); it.c.height = Math.round(h * d); it.still = null; it.d = d; it.done = false; return true;
  }
  function paint(it, now) {
    if (!it.w && !fit(it)) return; if (it.done) return;
    if (!it.t0) { it.t0 = now; it.c.classList.add('ready'); }
    var g = it.c.getContext('2d'), t = calm ? 2.2 : now / 1000, p = calm ? 1 : ease((now - it.t0) / 1500);
    g.setTransform(it.d, 0, 0, it.d, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1; g.clearRect(0, 0, it.w, it.h); draw[it.kind](g, it.w, it.h, t, p, it);
    if (calm || it.kind === 'rose') it.done = true;
  }

  /* ---------- The ribbon of light ---------- */
  var VS = 'attribute vec2 a;uniform vec4 U,M;uniform vec2 T;varying vec4 c;void main(){float s=a.x,u=a.y,t=U.x,k=U.y,l=step(.001,T.x),A=mix(1.,.34,l),W=mix(1.,.8,l);' +
    'float b=mix(.94-.7*pow(max(s,.0001),1.12),T.x+.03-.06*s,l);float y=b+(.165*A*sin(s*4.2*W+u*2.3+.6+k*.55+t*.62)+.075*A*sin(s*8.3*W-u*3.4+k-t*.85))*(.3+.9*s)+(u-.5)*mix(.25,.10,l)*sin(s*3.1+.5+u+k*.4+t*.5);' +
    'float d=s-M.x;y+=(M.y-y)*M.z*exp(-d*d*30.);gl_Position=vec4(s*2.08-1.04,1.-2.*y,0.,1.);' +
    'vec3 q=mix(vec3(.30,.42,1.),vec3(.66,.51,1.),smoothstep(.3,.72,s));q=mix(q,vec3(1.,.69,.47),smoothstep(.72,1.,s));' +
    'float e=mix(smoothstep(.27,.62,s),smoothstep(.0,.12,s),l)*mix(.35+.6*u,1.,smoothstep(.5,.9,s)),g=pow(max(0.,sin(s*7.-t*1.9+fract(u*7.31)*6.28)),26.);' +
    'c=vec4(q*(1.+g*3.2)*e*.30*T.y*smoothstep(0.,.18,M.w*1.2-s),0.);}';
  function Ribbon(c, turn) {
    var g = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true }); if (!g) return null;
    var P = g.createProgram(), N = phone ? 80 : 150, S = phone ? 70 : 120, D = [], j, i;
    [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, 'precision mediump float;varying vec4 c;void main(){gl_FragColor=c;}']].forEach(function (s) { var o = g.createShader(s[0]); g.shaderSource(o, s[1]); g.compileShader(o); g.attachShader(P, o); });
    g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) return null;
    for (j = 0; j < N; j++) for (i = 0; i < S; i++) D.push(i / S, (j * 0.6180339 % 1), (i + 1) / S, (j * 0.6180339 % 1));
    g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(D), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE);
    var loc = ['U', 'M', 'T'].map(function (n) { return g.getUniformLocation(P, n); }), it = { c: c, kind: 'ribbon', t0: 0, bend: 0, bx: 0.6, by: 0.5, mid: 0 };
    it.size = function () {
      var d = Math.min(phone ? 1.6 : 1.25, devicePixelRatio || 1); it.w = c.clientWidth; it.h = c.clientHeight; c.width = Math.round(it.w * d); c.height = Math.round(it.h * d); g.viewport(0, 0, c.width, c.height); it.mid = 0;
      if (it.w < 760) { var card = $('card'); it.mid = turn ? 0.3 : (card.offsetTop + card.parentNode.offsetTop - 44) / it.h; }
    };
    it.paint = function (now, dt) {
      if (!it.w) it.size(); if (!it.t0) { it.t0 = now; c.classList.add('ready'); }
      var want = mouse.on && !turn ? 0.3 : 0, k = 1 - Math.exp(-dt * 4); it.bend += (want - it.bend) * k; it.bx += (mouse.x - it.bx) * k; it.by += (mouse.y - it.by) * k;
      g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); var t = calm ? 1 : now / 1000, n = Math.round(N * (q < 0.6 ? 0.6 : 1)) * S * 2;
      g.uniform4f(loc[1], it.bx, it.by, it.bend, calm ? 1.2 : ease((now - it.t0) / 2200)); g.uniform2f(loc[2], it.mid, 1); g.uniform4f(loc[0], t, turn, 0, 0); g.drawArrays(g.LINES, 0, n);
      if (!turn) { g.uniform2f(loc[2], it.mid, 0.5); g.uniform4f(loc[0], t * 0.8 + 9, 1.4, 0, 0); g.drawArrays(g.LINES, 0, n); }
    };
    return it;
  }

  /* ---------- The avatar: sculpted once in many poses, then played like a flip book ---------- */
  var SCULPT = 'precision highp float;uniform vec2 R;uniform vec2 J;uniform vec4 V;float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*h*k/6.;}float sx(float a,float b,float k){return-sm(-a,-b,k);}float el(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}float cap(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r1,r2,h);}mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}vec3 hd(vec3 p){p.y-=0.02;p.xz=rot(-V.x)*p.xz;p.xy=rot(.045)*p.xy;p.yz=rot(-.03)*p.yz;return p;}float lips(vec3 p){vec3 q=p;q.y-=q.x*q.x*3.1;float a=el(q-vec3(0,-.243,.372),vec3(.112,.0145,.041)),b=el(q-vec3(0,-.268-.034*V.z,.366-.008*V.z),vec3(.088,.0200,.044));return min(a,b);}float gap(vec3 p){return el(vec3(p.x,p.y-p.x*p.x*3.1,p.z)-vec3(0,-.258-.018*V.z,.40),vec3(.074,.021*V.z+.001,.075));}float skin(vec3 p){vec3 s=vec3(abs(p.x),p.yz);float d=el(p-vec3(0,.05,-.01),vec3(.375,.46,.415));d=sm(d,el(p-vec3(0,-.19,.05),vec3(.245,.290,.300)),.16);d=sm(d,length(p-vec3(0,-.392,.205))-.068,.17);d=sm(d,length(s-vec3(.168,-.090,.240))-.112,.12);d=sx(d,-el(s-vec3(.15,.045,.445),vec3(.105,.058,.075)),.07);d=sm(d,cap(p,vec3(0,.075,.375),vec3(0,-.082,.436),.016,.030),.08);d=sm(d,length(p-vec3(0,-.092,.440))-.034,.04);d=sm(d,length(s-vec3(.037,-.108,.415))-.024,.03);d=sm(d,lips(p),.030);d=sx(d,-cap(vec3(s.x,p.y-p.x*p.x*3.1,p.z),vec3(0,-.258,.425),vec3(.112,-.256,.376),.0035,.0015),.012);if(V.z>.01)d=sx(d,-gap(p),.008);d=sm(d,el(s-vec3(.375,-.015,-.02),vec3(.035,.085,.055)),.04);return d;}float eye(vec3 p){vec3 s=vec3(abs(p.x),p.yz);return length(s-vec3(.150,.032,.306))-.0940;}float lid(vec3 p){vec3 s=vec3(abs(p.x),p.yz)-vec3(.150,.032,.306);float b=length(s)-.0992;float up=b;up=sx(up,-(s.y-mix(.0385,-.0370,V.y)+s.x*s.x*mix(4.3,-2.4,V.y)-s.x*.10),.008);float lo=sx(b+.002,s.y+.0455-s.x*s.x*3.1,.010);return min(up,lo);}float lash(vec3 p){vec3 s=vec3(abs(p.x),p.yz)-vec3(.150,.032,.306);float b=abs(length(s)-.1035)-.0045;return max(b,abs(s.y-mix(.0408,-.0380,V.y)+s.x*s.x*mix(4.3,-2.4,V.y)-s.x*.10)-.0060-.07*max(s.x,0.));}float browm(vec3 q){float x=abs(q.x),u=clamp((x-.068)/.178,0.,1.),y=.168+.050*sin(u*2.05+.12)-.020*u*u,w=.0175*smoothstep(0.,.16,u)*(1.-.80*u*u)+.0015;w*=step(.060,x)*step(x,.252);float e=abs(q.y-y)/max(w,.0004);return smoothstep(1.25,.45,e)*smoothstep(.060,.082,x)*smoothstep(.252,.225,x)*step(.1,q.z);}float neck(vec3 p){return cap(p,vec3(0,-.26,-.07),vec3(0,-.80,-.11),.140,.160);}float hair(vec3 p,vec3 w){vec3 f=p-vec3(.035,-.20,.42);float h=el(p-vec3(0,.10,-.07),vec3(.425,.462,.455));float pt=p.x+.13;h-=.030*exp(-14.*max(-pt,0.))*step(pt,0.)+.040*exp(-5.*max(pt,0.))*step(0.,pt);h=sx(h,-el(f,vec3(.350,.535,.44)),.05);h=sx(h,-el(vec3(abs(p.x),p.yz)-vec3(.42,-.09,.05),vec3(.08,.15,.15)),.07);h+=.006*exp(-pow(pt/.020,2.))*smoothstep(.30,.46,p.y);float wv=.03*sin(w.y*6.5+1.2);float bk=el(w-vec3(.0+wv,-.40,-.27),vec3(.43,.60,.23));h=sm(h,bk,.12);float a=atan(p.x-pt*.0,p.z+.4);h+=.0010*sin(a*88.+p.y*4.)+.0012*sin(a*41.-p.y*3.);return h;}float torso(vec3 p){float d=el(p-vec3(0,-1.40,-.12),vec3(.76,.62,.34));d=sm(d,cap(vec3(abs(p.x),p.yz),vec3(.16,-.72,-.13),vec3(.62,-.94,-.13),.09,.17),.22);return d;}float vee(vec3 p){return abs(p.x)-(p.y+1.50)*.36;}float g_id;float map(vec3 w){vec3 p=hd(w);float d=1e9;g_id=0.;float k=sm(skin(p),neck(w),.07);k=sm(k,lid(p),.022);float t=torso(w);k=sm(k,t+.012,.10);d=k;g_id=1.;float e=eye(p);if(e<d){d=e;g_id=2.;}float b=lash(p);if(b<d){d=b;g_id=4.;}float h=hair(p,w);if(h<d){d=h;g_id=3.;}float v=vee(w);float bl=max(t-.004,-(abs(w.x)-(w.y+1.02)*.52));if(bl<d){d=bl;g_id=5.;}float jk=sx(t-.045,-v,.03);jk=max(jk,-(length(w.xz-vec2(0,-.1))-.20));if(jk<d){d=jk;g_id=6.;}float lp=sx(t-.068,-v,.012);lp=max(lp,abs(w.x)-(w.y+1.50)*.36-.105-.04*sin((w.y+1.1)*3.));lp=max(lp,-(w.y+1.43));lp=max(lp,-(length(w.xz-vec2(0,-.1))-.205));if(lp<d){d=lp;g_id=7.;}vec3 s=vec3(abs(p.x),p.yz);float er=length(s-vec3(.392,-.125,-.005))-.021;if(er<d){d=er;g_id=8.;}return d*.82;}vec3 nor(vec3 p){vec2 e=vec2(.0012,0);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}float sh(vec3 o,vec3 d){float r=1.,t=.02;for(int i=0;i<34;i++){float h=map(o+d*t);r=min(r,9.*h/t);t+=clamp(h,.015,.10);if(r<.005||t>2.2)break;}return clamp(r,0.,1.);}float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=.012+.055*float(i);o+=(h-map(p+n*h))*s;s*=.78;}return clamp(1.-1.9*o,0.,1.);}void main(){vec2 u=(gl_FragCoord.xy+J-.5*R)/R.y;vec3 ro=vec3(.02,-.235,6.6),rd=normalize(vec3(u.x,u.y,-3.9));ro.y+=.0;float t=5.0,d;bool hit=false;for(int i=0;i<150;i++){d=map(ro+rd*t);if(d<.0007){hit=true;break;}t+=d;if(t>8.4)break;}if(!hit){gl_FragColor=vec4(0);return;}vec3 p=ro+rd*t,n=nor(p);map(p);float id=g_id;vec3 q=hd(p),c;float ro2=.5,sp=.25,sss=0.;if(id<1.5){c=vec3(.575,.315,.20);sss=1.;float ck=exp(-22.*dot(vec3(abs(q.x),q.yz)-vec3(.21,-.10,.33),vec3(abs(q.x),q.yz)-vec3(.21,-.10,.33)));c=mix(c,vec3(.62,.22,.16),.32*ck);float l=smoothstep(.006,-.001,lips(q));c=mix(c,vec3(.46,.12,.11),l*.80);c=mix(c,vec3(.035,.018,.015),.94*browm(q));sp=mix(.22,.5,l);if(V.z>.01){float m=smoothstep(.009,.001,gap(q));c=mix(c,q.y-q.x*q.x*3.1>-.262-.004*V.z?vec3(.60,.58,.58):vec3(.09,.014,.018),m);sp*=1.-m;}}else if(id<2.5){vec3 s=vec3(abs(q.x),q.yz)-vec3(.150,.032,.306);vec2 g=vec2(q.x-sign(q.x)*.150,q.y-.032)-vec2(V.w,-.002);float r=length(g);c=vec3(.70,.69,.71);float ir=smoothstep(.0545,.0515,r);c=mix(c,mix(vec3(.125,.055,.028),vec3(.045,.020,.012),smoothstep(.026,.050,r)),ir);c=mix(c,vec3(.012),smoothstep(.0245,.0220,r));sp=1.;}else if(id<3.5){c=vec3(.016,.010,.010);sp=.0;}else if(id<4.5){c=vec3(.022,.014,.014);sp=.05;}else if(id<5.5){c=vec3(.62,.63,.70);sp=.1;}else if(id<6.5){c=vec3(.020,.030,.085);sp=.05;}else if(id<7.5){c=vec3(.024,.036,.100);sp=.09;}else{c=vec3(.95,.68,.32);sp=1.2;}float A=ao(p,n);vec3 v=-rd;vec3 L=normalize(vec3(-.62,.62,.95));float df=max(dot(n,L),0.),S=sh(p+n*.006,L);float wr=max((dot(n,L)+.45)/1.45,0.);vec3 lit=vec3(1.0,.95,.93)*1.32*df*S;lit+=sss*vec3(.50,.15,.09)*max(wr-df,0.)*.8*mix(.5,1.,S);lit+=vec3(.26,.31,.56)*(.62+.38*n.y)*A*.62;lit+=vec3(.42,.36,.60)*max(dot(n,normalize(vec3(.9,.1,.6))),0.)*A*.32;vec3 col=c*lit;vec3 H=normalize(L+v);col+=sp*pow(max(dot(n,H),0.),id>7.5||(id>1.5&&id<2.5)?160.:26.)*S*vec3(1.,.96,.94)*(id>1.5&&id<2.5?1.4:.55);if(id>2.5&&id<3.5){vec3 T=normalize(cross(n,normalize(vec3(.15,.12,1))));T=normalize(vec3(.12*sin(p.y*9.),-1.,.08));T=normalize(T-n*dot(T,n));float a=dot(T,H),b=sqrt(max(1.-a*a,0.));col+=pow(b,60.)*vec3(.105,.075,.070)*S*max(dot(n,L)+.2,0.);col+=pow(b,14.)*vec3(.009,.008,.015)*A;}float f=pow(1.-max(dot(n,v),0.),2.6);col+=f*A*(vec3(.24,.36,1.)*2.0*smoothstep(-.1,.9,-n.x+.2*n.y)+vec3(1.,.52,.30)*1.7*smoothstep(.0,.9,n.x+.25*n.y))*(id>3.5&&id<4.5?0.:id>2.5&&id<3.5?.42:.55);col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);col=pow(clamp(col,0.,1.),vec3(1./2.2));gl_FragColor=vec4(col,1);}';
  var me = null;
  function Avatar(out) {
    var card = $('card'), W = out.width, H = out.height, c = document.createElement('canvas'), x = out.getContext('2d'); c.width = W; c.height = H;
    var g = c.getContext('webgl', { alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true }); if (!g) { card.classList.add('plain'); return null; }
    var P = g.createProgram(); [[g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'], [g.FRAGMENT_SHADER, SCULPT]].forEach(function (s) { var o = g.createShader(s[0]); g.shaderSource(o, s[1]); g.compileShader(o); g.attachShader(P, o); });
    g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) { card.classList.add('plain'); return null; }
    g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.uniform2f(g.getUniformLocation(P, 'R'), W, H); g.enable(g.SCISSOR_TEST);
    var J = g.getUniformLocation(P, 'J'), V = g.getUniformLocation(P, 'V'), n = phone ? 13 : 21, lo = -0.16, hi = 0.36, B = Math.round((0.21 - lo) / (hi - lo) * (n - 1));
    var open = [], shut = [], say = [], eyes = [Math.round(H * 0.225), Math.round(H * 0.40)], lips = [Math.round(H * 0.42), Math.round(H * 0.56)], jobs = [], jit = [[0, 0], [0.5, 0.25], [-0.25, 0.5]];
    function job(i, blink, mouth, band, into, at, aa) { jobs.push({ i: i, b: blink, m: mouth, top: band ? band[0] : 0, end: band ? band[1] : H, into: into, at: at, aa: aa || 1 }); }
    job(B, 0, 0, null, open, B, 3);
    if (!calm) {
      job(B, 1, 0, eyes, shut, B); job(B, 0, 0.5, lips, say, 0); job(B, 0, 1, lips, say, 1);
      for (var d = 1; d < n; d++) [B - d, B + d].forEach(function (i) { if (i >= 0 && i < n) { job(i, 0, 0, null, open, i); job(i, 1, 0, eyes, shut, i); } });
    }
    var cur = null, y = 0, pass = 0, pic = null, S = 26;
    function next() {
      if (!cur) { cur = jobs.shift(); if (!cur) { var l = g.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); return; } y = cur.top; pass = 0; pic = document.createElement('canvas'); pic.width = W; pic.height = cur.end - cur.top; }
      var hh = Math.min(S, cur.end - y), yaw = lo + cur.i / (n - 1) * (hi - lo);
      g.uniform4f(V, yaw, cur.b, cur.m, -0.067 * yaw); g.uniform2f(J, jit[pass][0], jit[pass][1]); g.scissor(0, H - y - hh, W, hh); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3); g.flush(); y += hh;
      if (y >= cur.end) {
        var k = pic.getContext('2d'); k.globalAlpha = 1 / (pass + 1); k.drawImage(c, 0, cur.top, W, cur.end - cur.top, 0, 0, W, cur.end - cur.top); y = cur.top;
        if (cur.at === B && cur.into === open) { open[B] = pic; dirty = true; it.paint(performance.now(), 0); card.classList.add('ready'); }
        if (++pass === cur.aa) { cur.into[cur.at] = pic; cur = null; }
      }
      setTimeout(next, open[B] ? 20 : 8);
    }
    var yaw = B, goal = B, look = 0, blinkAt = 2500, blink = 0, mouth = 0, wantMouth = 0, mouthAt = 0, dirty = true, last = '';
    var it = { talking: false };
    it.paint = function (now, dt) {
      if (!open[B]) return;
      var a = B, b = B; while (a > 0 && open[a - 1] && shut[a - 1]) a--; while (b < n - 1 && open[b + 1] && shut[b + 1]) b++;
      if (it.talking) goal = B; else if (now - mouse.at < 2600) goal = ((mouse.cx * 0.34 + 0.08) - lo) / (hi - lo) * (n - 1); else if (now > look) { look = now + 1900 + Math.random() * 2400; goal = Math.random() < 0.3 ? B : Math.random() * (n - 1); }
      goal = clamp(goal, a, b); yaw += (goal - yaw) * (1 - Math.exp(-dt * 3.4)); yaw = clamp(yaw, a, b);
      if (now > blinkAt) { var s = (now - blinkAt) / 1000; blink = s < 0.07 ? s / 0.07 : s < 0.13 ? 1 : s < 0.24 ? 1 - (s - 0.13) / 0.11 : 0; if (s >= 0.24) blinkAt = now + (Math.random() < 0.18 ? 160 : 1800 + Math.random() * 3000); }
      if (now > mouthAt) { mouthAt = now + 75 + Math.random() * 70; wantMouth = it.talking ? [0, 1, 2, 1, 2][Math.floor(Math.random() * 5)] : 0; }
      mouth = Math.abs(yaw - B) < 0.6 ? wantMouth : 0;
      var i = Math.floor(yaw), f = yaw - i, key = yaw.toFixed(2) + '|' + blink.toFixed(2) + '|' + mouth; if (key === last && !dirty) return; last = key; dirty = false;
      x.globalAlpha = 1; x.clearRect(0, 0, W, H); x.drawImage(open[i], 0, 0); if (f > 0.02 && open[i + 1]) { x.globalAlpha = f; x.drawImage(open[i + 1], 0, 0); }
      if (blink > 0.02 && shut[Math.round(yaw)]) { x.globalAlpha = blink; x.drawImage(shut[Math.round(yaw)], 0, eyes[0]); }
      if (mouth && say[mouth - 1]) { x.globalAlpha = 1; x.drawImage(say[mouth - 1], 0, lips[0]); }
      if (!$('tour').hidden) { var k = $('talk'), z = k.getContext('2d'); z.clearRect(0, 0, k.width, k.height); z.drawImage(out, W * 0.12, 0, W * 0.76, W * 0.76, 0, 0, k.width, k.height); }
    };
    setTimeout(next, 40); return it;
  }

  /* ---------- One loop for all of it ---------- */
  var items = all('canvas[data-art]').map(function (c) { return { c: c, kind: c.dataset.art, on: false }; }), heroOn = true, running = false, then = 0, slow = 0, count = 0;
  all('canvas[data-ribbon]').forEach(function (c) { var r = Ribbon(c, +c.dataset.ribbon); if (r) { r.on = false; items.push(r); } });
  function frame(now) {
    var busy = !document.hidden && (heroOn || !$('tour').hidden || items.some(function (i) { return i.on && !i.done; }));
    if (!busy) { running = false; return; }
    requestAnimationFrame(frame); var gap = now - then, dt = clamp(gap / 1000, 0, 0.05); then = now;
    if (gap < 200) { slow += gap; if (++count === 90) { if (slow / 90 > 25 && q > 0.35) { q = Math.max(0.35, q * 0.65); } slow = 0; count = 0; } }
    items.forEach(function (i) { if (i.on) { if (i.kind === 'ribbon') i.paint(now, dt); else paint(i, now); } });
    if (me) { me.talking = !!(window.speechSynthesis && speechSynthesis.speaking); if (heroOn || !$('tour').hidden) me.paint(now, dt); }
  }
  function wake() { if (running) return; if (calm) { items.forEach(function (i) { if (i.on) { if (i.kind === 'ribbon') i.paint(3000, 0); else paint(i, 3000); } }); return; } running = true; then = performance.now(); requestAnimationFrame(frame); }
  var eye = new IntersectionObserver(function (es) { es.forEach(function (e) { items.forEach(function (i) { if (i.c === e.target) i.on = e.isIntersecting; }); if (e.target.id === 'home') heroOn = e.isIntersecting; }); wake(); });
  items.forEach(function (i) { eye.observe(i.c); }); eye.observe($('home'));
  document.addEventListener('visibilitychange', wake); $('tourBtn').addEventListener('click', wake);
  var wide = innerWidth, wait = 0;
  addEventListener('resize', function () { clearTimeout(wait); wait = setTimeout(function () { if (innerWidth === wide) return; wide = innerWidth; items.forEach(function (i) { if (i.kind === 'ribbon') i.size(); else if (i.w) { fit(i); if (i.on) paint(i, performance.now()); } }); wake(); }, 200); });
  me = Avatar($('avatar'));

  /* ---------- Pointer, touch and phone tilt ---------- */
  function aim(x, y) { mouse.x = x / innerWidth; mouse.y = clamp((y + scrollY - 76) / (innerHeight - 76), 0, 1); mouse.at = performance.now(); mouse.on = 1; var b = aim.box = aim.box || $('card').getBoundingClientRect(); mouse.cx = clamp((x - b.left - b.width / 2) / innerWidth * 1.7, -1, 1); }
  addEventListener('pointermove', function (e) { if (heroOn) aim(e.clientX, e.clientY); }, { passive: true });
  addEventListener('pointerdown', function (e) { if (heroOn) aim(e.clientX, e.clientY); }, { passive: true });
  document.addEventListener('pointerleave', function () { mouse.on = 0; });
  if (!calm && matchMedia('(hover: none)').matches && window.DeviceOrientationEvent && !DeviceOrientationEvent.requestPermission) {
    var rest = null, hold = false;
    addEventListener('deviceorientation', function (e) {
      if (e.gamma === null || hold) return; hold = true; if (rest === null) rest = e.beta;
      requestAnimationFrame(function () { hold = false; var x = clamp(e.gamma / 24, -1, 1), y = clamp((e.beta - rest) / 24, -1, 1); [$('card'), document.querySelector('.courses')].forEach(function (o) { o.style.setProperty('--mx', x.toFixed(2)); o.style.setProperty('--my', y.toFixed(2)); }); if (Math.abs(x) > 0.25) { mouse.cx = x; mouse.at = performance.now(); } });
    });
  }

  /* ---------- Say hello ---------- */
  var bubble = $('bubble'), hush = 0;
  $('hiBtn').addEventListener('click', function () {
    var line = 'Hello, I am Ananya. Welcome to my website.'; bubble.textContent = line; bubble.hidden = false; clearTimeout(hush);
    function close() { clearTimeout(hush); hush = setTimeout(function () { bubble.hidden = true; }, 1600); }
    if (window.speechSynthesis) { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(line), v = site.voice(); u.lang = 'en-IN'; if (v) u.voice = v; u.onend = close; speechSynthesis.speak(u); hush = setTimeout(close, 6000); } else close();
  });

  /* ---------- Arrivals ---------- */
  if (calm) { root.classList.add('go'); return; }
  function split(h, tint) {
    var words = h.textContent.replace(/\s+/g, ' ').trim(), n = 0, len = words.length; h.setAttribute('aria-label', words);
    [].slice.call(h.childNodes).forEach(function (node) {
      if (node.nodeType !== 3) return; var box = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(function (part) {
        if (!part) return; if (/^\s+$/.test(part)) { box.appendChild(document.createTextNode(part)); return; }
        var word = document.createElement('span'); word.className = 'word'; word.setAttribute('aria-hidden', 'true');
        part.split('').forEach(function (ch) { var s = document.createElement('span'); s.className = 'ch'; s.style.setProperty('--c', n); s.textContent = ch; if (tint) s.style.color = tint(n / len); n++; word.appendChild(s); }); box.appendChild(word);
      }); h.replaceChild(box, node);
    }); h.classList.add('roll');
  }
  split(document.querySelector('h1'), function (f) { var a = [255, 255, 255], b = [176, 192, 255], c = [255, 206, 170], k = clamp((f - 0.3) / 0.42, 0, 1), m = clamp((f - 0.74) / 0.26, 0, 1); return 'rgb(' + a.map(function (v, i) { return Math.round((v + (b[i] - v) * k) * (1 - m) + c[i] * m); }).join(',') + ')'; });
  all('h2').forEach(function (h) { split(h); });
  var seen = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (!e.isIntersecting) return; seen.unobserve(e.target); e.target.classList.add('in'); if (e.target.classList.contains('wait')) setTimeout(function () { e.target.classList.remove('wait', 'in', 'hinge', 'side', 'pop'); }, 1250 + 90 * (+e.target.style.getPropertyValue('--i') || 0)); });
  }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });
  function arrive(s, kind) { all(s).forEach(function (o) { var i = [].indexOf.call(o.parentNode.children, o); o.style.setProperty('--i', kind === 'hinge' || kind === 'side' ? i % 6 : 0); o.classList.add('wait'); if (kind) o.classList.add(kind); seen.observe(o); }); }
  arrive('.head p, #about .lead, #about .lead + p, .feature .lead, .feature .lead + p, .paper, .tabs, .demo, .feature .row, .mid, .reach .links'); arrive('.courses li, .letter, .pair > div', 'hinge'); arrive('.facts div, .skills li, .path li, .tags li', 'side'); arrive('.flow, .art', 'pop');
  all('h1, h2, .path').forEach(function (o) { seen.observe(o); }); root.classList.add('go');

  /* Roles turn over, and certificates turn until someone takes over */
  var roles = all('.turns b'), r = 0;
  setInterval(function () { if (document.hidden || !heroOn) return; roles[r].className = 'gone'; var old = roles[r]; r = (r + 1) % roles.length; roles[r].className = 'cur'; setTimeout(function () { if (old.className === 'gone') old.className = ''; }, 700); }, 2800);
  var flow = $('certificates'), flowOn = false, mine = false;
  new IntersectionObserver(function (e) { flowOn = e[0].isIntersecting; }, { threshold: 0.4 }).observe($('flow'));
  ['pointerdown', 'keydown'].forEach(function (k) { flow.addEventListener(k, function () { mine = true; }); });
  setInterval(function () { if (flowOn && !mine && !document.hidden) $('next').click(); }, 3000);

  /* Older browsers: move the progress line by hand */
  if (!CSS.supports('animation-timeline: scroll()')) { var bar = document.querySelector('.bar'), due = false; addEventListener('scroll', function () { if (due) return; due = true; requestAnimationFrame(function () { due = false; bar.style.transform = 'scaleX(' + scrollY / Math.max(1, root.scrollHeight - innerHeight) + ')'; }); }, { passive: true }); }
})();
