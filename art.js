/* Line art for each section. Every picture is drawn once, then only moved by CSS. */
(function () {
  var TAU = 6.28318530718;
  function ink(g, x0, y0, x1, y1, a, stops) {
    var q = g.createLinearGradient(x0, y0, x1, y1);
    (stops || [[0, '84,112,255'], [0.55, '168,130,255'], [1, '255,176,120']]).forEach(function (s) { q.addColorStop(s[0], 'rgba(' + s[1] + ',' + (s.length > 2 ? s[2] * a : a) + ')'); });
    return q;
  }
  function path(g, n, f) { g.beginPath(); for (var i = 0; i <= n; i++) { var p = f(i / n); g.lineTo(p[0], p[1]); } g.stroke(); }
  function dot(g, x, y, r, c) {
    var q = g.createRadialGradient(x, y, 0, x, y, r * 4.5); q.addColorStop(0, 'rgba(' + c + ',.75)'); q.addColorStop(0.25, 'rgba(' + c + ',.22)'); q.addColorStop(1, 'rgba(' + c + ',0)');
    g.fillStyle = q; g.fillRect(x - r * 5, y - r * 5, r * 10, r * 10); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  function ease(t) { return t * t * (3 - 2 * t); }
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

  var draw = {
    ribbon: function (g, w, h, k) {
      var tall = w < 700, N = tall ? 90 : 160;
      for (var j = 0; j < N; j++) {
        var u = j / N; g.lineWidth = 0.9;
        g.strokeStyle = ink(g, 0, 0, w, 0, 0.3, [[0, '70,100,255', 0], [0.2, '70,100,255', 0], [0.5, '84,112,255', 0.35 + 0.5 * u], [0.76, '168,130,255', 0.6 + 0.4 * u], [1, '255,176,120', 0.15 + u]]);
        path(g, 150, function (s) {
          var base = tall ? 0.80 - 0.16 * s : 0.94 - 0.70 * Math.pow(s, 1.12), q = tall ? 0.5 : 1;
          return [s * w, h * (base + (0.165 * q * Math.sin(s * 4.2 * (tall ? 0.7 : 1) + u * 2.3 + 0.6 + k * 0.55) + 0.075 * q * Math.sin(s * 8.3 * (tall ? 0.6 : 1) - u * 3.4 + k)) * (0.3 + 0.9 * s) + (u - 0.5) * 0.25 * Math.sin(s * 3.1 + 0.5 + u + k * 0.4))];
        });
      }
    },
    cubes: function (g, w, h) {
      var s = Math.min(w, h) * 0.215, cx = w * 0.5, cy = h * 0.56;
      function iso(x, y, z) { return [cx + (x - z) * s * 0.87, cy + (x + z) * s * 0.5 - y * s]; }
      [[-0.62, 0, 0.62], [0.62, 0, -0.62], [0, 1.18, 0]].forEach(function (c, i) {
        for (var k = 0; k <= 16; k++) {
          var y = c[1] + (k / 16 - 0.5) * 1.05, e = 0.52, a = k === 0 || k === 16 ? 0.95 : 0.3;
          g.strokeStyle = ink(g, cx - s * 2, cy, cx + s * 2, cy - s * 2, a); g.lineWidth = a > 0.9 ? 1.5 : 0.9;
          g.beginPath(); [[-e, -e], [e, -e], [e, e], [-e, e], [-e, -e]].forEach(function (q) { var p = iso(c[0] + q[0], y, c[2] + q[1]); g.lineTo(p[0], p[1]); }); g.stroke();
        }
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { var p = iso(c[0] + q[0] * 0.52, c[1] + 0.525, c[2] + q[1] * 0.52); dot(g, p[0], p[1], 1.7, i === 2 ? '255,176,120' : '150,160,255'); });
      });
    },
    loop: function (g, w, h) {
      var R = Math.min(w, h) * 0.335, cx = w / 2, cy = h / 2;
      for (var j = 0; j < 64; j++) {
        var u = j / 64 * TAU; g.lineWidth = 0.9; g.strokeStyle = ink(g, cx - R, cy + R, cx + R, cy - R, 0.42);
        path(g, 220, function (s) { var t = s * TAU, r = R * (1 + 0.27 * Math.cos(1.5 * t + u)), z = R * 0.27 * Math.sin(1.5 * t + u); var x = r * Math.cos(t), y = r * Math.sin(t) * 0.80 + z * 0.75; return [cx + x * 0.97 - y * 0.24, cy + y * 0.97 + x * 0.24]; });
      }
      for (var k = 0; k < 4; k++) { var a = k / 4 * TAU + 0.5, x = R * Math.cos(a), y = R * 0.8 * Math.sin(a); dot(g, cx + x * 0.97 - y * 0.24, cy + y * 0.97 + x * 0.24, 3, k ? '170,150,255' : '255,176,120'); }
    },
    globe: function (g, w, h) {
      var R = Math.min(w, h) * 0.39, cx = w / 2, cy = h / 2, tilt = 0.42, P = [];
      function at(la, lo) { var x = Math.cos(la) * Math.sin(lo), y = Math.sin(la), z = Math.cos(la) * Math.cos(lo); return [cx + x * R, cy - (y * Math.cos(tilt) - z * Math.sin(tilt)) * R, y * Math.sin(tilt) + z * Math.cos(tilt)]; }
      function run(n, f) { for (var i = 0; i < n; i++) { var a = f(i / n), b = f((i + 1) / n), d = (a[2] + b[2]) / 2; g.globalAlpha = d > 0 ? 0.62 : 0.15; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } }
      g.lineWidth = 0.9; g.strokeStyle = ink(g, cx - R, cy + R, cx + R, cy - R, 0.85);
      for (var i = 1; i < 12; i++) run(60, (function (la) { return function (s) { return at(la, s * TAU); }; })(-Math.PI / 2 + i * Math.PI / 12));
      for (i = 0; i < 18; i++) run(40, (function (lo) { return function (s) { return at((s - 0.5) * Math.PI, lo); }; })(i * TAU / 18));
      g.globalAlpha = 1;
      [[0.75, -0.7], [0.15, 0.75], [-0.4, -0.35], [0.95, 0.5], [-0.15, -1.05], [0.35, 0.05]].forEach(function (q) { P.push(at(q[0], q[1])); });
      [[0, 5], [5, 1], [5, 2], [3, 1], [0, 3], [2, 4], [0, 4], [2, 1]].forEach(function (e) {
        var a = P[e[0]], b = P[e[1]], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, k = 1.16; g.strokeStyle = 'rgba(255,200,160,.85)'; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(cx + (mx - cx) * k, cy + (my - cy) * k, b[0], b[1]); g.stroke();
      });
      P.forEach(function (p, i) { dot(g, p[0], p[1], i === 5 ? 4 : 2.8, i === 5 ? '255,176,120' : '170,160,255'); });
    },
    frames: function (g, w, h) {
      var s = Math.min(w, h) * 0.40, cx = w * 0.46, cy = h * 0.56;
      function at(x, y, z) { var q = 1 / (1 + z * 0.09); return [cx + (x * 0.94 + z * 0.17) * s * q, cy + (y + x * 0.13 - z * 0.115) * s * q]; }
      function box(x0, y0, x1, y1, z) { g.beginPath(); [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].forEach(function (c) { var p = at(c[0], c[1], z); g.lineTo(p[0], p[1]); }); g.stroke(); }
      for (var k = 13; k >= 0; k--) { g.strokeStyle = ink(g, cx - s, cy, cx + s * 1.3, cy, k ? 0.58 - k * 0.03 : 1); g.lineWidth = k ? 0.9 : 1.6; box(-1, -0.7, 1, 0.7, k * 0.42); }
      g.lineWidth = 1.2; g.strokeStyle = ink(g, cx - s, cy, cx + s, cy, 0.85);
      box(-1, -0.7, 1, -0.5, 0); box(-0.86, -0.34, -0.1, 0.52, 0); [0.0, 0.13, 0.26, 0.39, 0.52].forEach(function (y, i) { var a = at(0.08, y - 0.30, 0), b = at(i === 4 ? 0.5 : 0.86, y - 0.30, 0); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); });
      for (k = 0; k < 14; k++) { g.strokeStyle = 'rgba(168,130,255,.45)'; g.lineWidth = 0.8; path(g, 30, function (t) { return at(-0.86 + 0.76 * t, 0.30 - 0.34 * Math.sin(t * 2.6) * (k / 14) + 0.10 * Math.sin(t * 6 + k * 0.1), 0); }); }
      [-0.9, -0.82, -0.74].forEach(function (x, i) { var p = at(x, -0.6, 0); dot(g, p[0], p[1], 2.2, i ? '150,160,255' : '255,176,120'); });
    },
    branch: function (g, w, h) {
      var ends = [0.10, 0.25, 0.41, 0.59, 0.75, 0.90], N = 132;
      for (var j = 0; j < N; j++) {
        var e = ends[j % 6], o = (rnd() - 0.5), y0 = 0.5 + o * 0.5, c = rnd() * 0.16; g.lineWidth = 0.9; g.strokeStyle = ink(g, 0, 0, w, 0, 0.36, [[0, '84,112,255', 0], [0.12, '84,112,255', 0.9], [0.55, '168,130,255', 1], [1, '255,176,120', 1]]);
        path(g, 90, function (s) { var a = ease(Math.min(1, s / (0.36 + c))), b = ease(Math.max(0, Math.min(1, (s - 0.40 - c * 0.5) / 0.50))); var y = y0 + (0.5 + o * 0.05 - y0) * a; y += (e + o * 0.022 - y) * b; return [s * w * 0.94, y * h]; });
      }
      ends.forEach(function (e) { dot(g, w * 0.94, e * h, 4, '255,176,120'); });
      for (j = 0; j < 26; j++) dot(g, w * (0.03 + rnd() * 0.16), h * (0.27 + rnd() * 0.46), 1.6, '120,145,255');
      dot(g, w * 0.40, h * 0.5, 5, '190,160,255');
    },
    noise: function (g, w, h) {
      var N = 46, M = 130;
      for (var j = 0; j < N; j++) {
        var u = j / (N - 1), r = [], v = 0; for (var i = 0; i <= M; i++) { v = v * 0.45 + (rnd() - 0.5); r.push(v); }
        g.lineWidth = 1; g.strokeStyle = ink(g, 0, 0, w, 0, 0.62, [[0, '84,112,255', 0], [0.1, '84,112,255', 0.9], [0.5, '168,130,255', 0.95], [0.9, '255,176,120', 0.8], [1, '255,176,120', 0]]);
        path(g, M, function (s) { var bump = Math.exp(-Math.pow((s - 0.36) / 0.17, 2)) * (0.6 + 0.4 * Math.sin(u * 9 + 1)) * 0.17, n = r[Math.round(s * M)] * 0.085 * Math.pow(Math.max(0, (s - 0.34) / 0.66), 1.4); return [s * w, h * (0.17 + u * 0.72 - bump * Math.sin(u * 3.1) + n)]; });
      }
    },
    stream: function (g, w, h) {
      [0.26, 0.5, 0.74].forEach(function (y, b) {
        for (var j = 0; j < 40; j++) {
          var u = j / 40 - 0.5; g.lineWidth = 0.9; g.strokeStyle = ink(g, 0, 0, w, 0, 0.42, [[0, '84,112,255', 0], [0.14, '84,112,255', 1], [0.6, '168,130,255', 1], [0.95, '255,176,120', 1], [1, '255,176,120', 0]]);
          path(g, 90, function (s) { return [s * w, h * (y + 0.045 * Math.sin(s * 6 + b * 1.7) + u * (0.05 + 0.085 * Math.abs(Math.sin(s * 5.2 + b))))]; });
        }
        for (j = 0; j < 8; j++) { var s = 0.08 + j * 0.115 + b * 0.03, yy = h * (y + 0.045 * Math.sin(s * 6 + b * 1.7)); dot(g, s * w, yy, 3.4, s > 0.6 ? '255,176,120' : '150,160,255'); }
      });
    },
    rose: function (g, w, h) {
      function ring(R, a, n, k, al, N) { for (var j = 0; j < N; j++) { var f = j / N * TAU; g.lineWidth = 0.7; g.strokeStyle = ink(g, 0, h, w, 0, al); path(g, 420, function (s) { var t = s * TAU, r = (R + a * Math.sin(n * t + f) + a * 0.45 * Math.sin(k * t - 2 * f)) * w; return [w / 2 + r * Math.cos(t), h / 2 + r * Math.sin(t)]; }); } }
      ring(0.40, 0.06, 18, 30, 0.34, 20); ring(0.26, 0.05, 24, 12, 0.40, 18); ring(0.13, 0.03, 12, 18, 0.55, 12);
    }
  };

  function render(c) {
    var w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
    var d = Math.min(1.5, window.devicePixelRatio || 1); c.width = Math.round(w * d); c.height = Math.round(h * d);
    var g = c.getContext('2d'); g.scale(d, d); g.globalCompositeOperation = 'lighter'; seed = 7; draw[c.dataset.art](g, w, h, +c.dataset.turn || 0); c.classList.add('ready');
  }
  var arts = [].slice.call(document.querySelectorAll('canvas[data-art]')), done = [], wide = innerWidth, wait = 0;
  var near = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { near.unobserve(e.target); done.push(e.target); render(e.target); } }); }, { rootMargin: '500px' });
  arts.forEach(function (c) { near.observe(c); });
  addEventListener('resize', function () { clearTimeout(wait); wait = setTimeout(function () { if (innerWidth !== wide) { wide = innerWidth; done.forEach(render); } }, 250); });

  /* The avatar: sculpted in a shader, drawn once in small strips, then kept as a picture */
  var SCULPT = 'precision highp float;uniform vec2 R;uniform vec2 J;float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*h*k/6.;}float sx(float a,float b,float k){return-sm(-a,-b,k);}float el(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}float cap(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r1,r2,h);}mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}vec3 hd(vec3 p){p.y-=0.02;p.xz=rot(-.21)*p.xz;p.xy=rot(.045)*p.xy;p.yz=rot(-.03)*p.yz;return p;}float lips(vec3 p){vec3 q=p;q.y-=q.x*q.x*3.1;float a=el(q-vec3(0,-.243,.372),vec3(.112,.0145,.041)),b=el(q-vec3(0,-.268,.366),vec3(.088,.0200,.044));return min(a,b);}float skin(vec3 p){vec3 s=vec3(abs(p.x),p.yz);float d=el(p-vec3(0,.05,-.01),vec3(.375,.46,.415));d=sm(d,el(p-vec3(0,-.19,.05),vec3(.245,.290,.300)),.16);d=sm(d,length(p-vec3(0,-.392,.205))-.068,.17);d=sm(d,length(s-vec3(.168,-.090,.240))-.112,.12);d=sx(d,-el(s-vec3(.15,.045,.445),vec3(.105,.058,.075)),.07);d=sm(d,cap(p,vec3(0,.075,.375),vec3(0,-.082,.436),.016,.030),.08);d=sm(d,length(p-vec3(0,-.092,.440))-.034,.04);d=sm(d,length(s-vec3(.037,-.108,.415))-.024,.03);d=sm(d,lips(p),.030);d=sx(d,-cap(vec3(s.x,p.y-p.x*p.x*3.1,p.z),vec3(0,-.258,.425),vec3(.112,-.256,.376),.0035,.0015),.012);d=sm(d,el(s-vec3(.375,-.015,-.02),vec3(.035,.085,.055)),.04);return d;}float eye(vec3 p){vec3 s=vec3(abs(p.x),p.yz);return length(s-vec3(.150,.032,.306))-.0940;}float lid(vec3 p){vec3 s=vec3(abs(p.x),p.yz)-vec3(.150,.032,.306);float b=length(s)-.0992;float up=b;up=sx(up,-(s.y-.0385+s.x*s.x*4.3-s.x*.10),.008);float lo=sx(b+.002,s.y+.0455-s.x*s.x*3.1,.010);return min(up,lo);}float lash(vec3 p){vec3 s=vec3(abs(p.x),p.yz)-vec3(.150,.032,.306);float b=abs(length(s)-.1035)-.0045;return max(b,abs(s.y-.0408+s.x*s.x*4.3-s.x*.10)-.0060-.07*max(s.x,0.));}float browm(vec3 q){float x=abs(q.x),u=clamp((x-.068)/.178,0.,1.),y=.168+.050*sin(u*2.05+.12)-.020*u*u,w=.0175*smoothstep(0.,.16,u)*(1.-.80*u*u)+.0015;w*=step(.060,x)*step(x,.252);float e=abs(q.y-y)/max(w,.0004);return smoothstep(1.25,.45,e)*smoothstep(.060,.082,x)*smoothstep(.252,.225,x)*step(.1,q.z);}float neck(vec3 p){return cap(p,vec3(0,-.26,-.07),vec3(0,-.80,-.11),.140,.160);}float hair(vec3 p,vec3 w){vec3 f=p-vec3(.035,-.20,.42);float h=el(p-vec3(0,.10,-.07),vec3(.425,.462,.455));float pt=p.x+.13;h-=.030*exp(-14.*max(-pt,0.))*step(pt,0.)+.040*exp(-5.*max(pt,0.))*step(0.,pt);h=sx(h,-el(f,vec3(.350,.535,.44)),.05);h=sx(h,-el(vec3(abs(p.x),p.yz)-vec3(.42,-.09,.05),vec3(.08,.15,.15)),.07);h+=.006*exp(-pow(pt/.020,2.))*smoothstep(.30,.46,p.y);float wv=.03*sin(w.y*6.5+1.2);float bk=el(w-vec3(.0+wv,-.40,-.27),vec3(.43,.60,.23));h=sm(h,bk,.12);float a=atan(p.x-pt*.0,p.z+.4);h+=.0010*sin(a*88.+p.y*4.)+.0012*sin(a*41.-p.y*3.);return h;}float torso(vec3 p){float d=el(p-vec3(0,-1.40,-.12),vec3(.76,.62,.34));d=sm(d,cap(vec3(abs(p.x),p.yz),vec3(.16,-.72,-.13),vec3(.62,-.94,-.13),.09,.17),.22);return d;}float vee(vec3 p){return abs(p.x)-(p.y+1.50)*.36;}float g_id;float map(vec3 w){vec3 p=hd(w);float d=1e9;g_id=0.;float k=sm(skin(p),neck(w),.07);k=sm(k,lid(p),.022);float t=torso(w);k=sm(k,t+.012,.10);d=k;g_id=1.;float e=eye(p);if(e<d){d=e;g_id=2.;}float b=lash(p);if(b<d){d=b;g_id=4.;}float h=hair(p,w);if(h<d){d=h;g_id=3.;}float v=vee(w);float bl=max(t-.004,-(abs(w.x)-(w.y+1.02)*.52));if(bl<d){d=bl;g_id=5.;}float jk=sx(t-.045,-v,.03);jk=max(jk,-(length(w.xz-vec2(0,-.1))-.20));if(jk<d){d=jk;g_id=6.;}float lp=sx(t-.068,-v,.012);lp=max(lp,abs(w.x)-(w.y+1.50)*.36-.105-.04*sin((w.y+1.1)*3.));lp=max(lp,-(w.y+1.43));lp=max(lp,-(length(w.xz-vec2(0,-.1))-.205));if(lp<d){d=lp;g_id=7.;}vec3 s=vec3(abs(p.x),p.yz);float er=length(s-vec3(.392,-.125,-.005))-.021;if(er<d){d=er;g_id=8.;}return d*.82;}vec3 nor(vec3 p){vec2 e=vec2(.0012,0);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}float sh(vec3 o,vec3 d){float r=1.,t=.02;for(int i=0;i<34;i++){float h=map(o+d*t);r=min(r,9.*h/t);t+=clamp(h,.015,.10);if(r<.005||t>2.2)break;}return clamp(r,0.,1.);}float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=.012+.055*float(i);o+=(h-map(p+n*h))*s;s*=.78;}return clamp(1.-1.9*o,0.,1.);}void main(){vec2 u=(gl_FragCoord.xy+J-.5*R)/R.y;vec3 ro=vec3(.02,-.235,6.6),rd=normalize(vec3(u.x,u.y,-3.9));ro.y+=.0;float t=5.0,d;bool hit=false;for(int i=0;i<150;i++){d=map(ro+rd*t);if(d<.0007){hit=true;break;}t+=d;if(t>8.4)break;}if(!hit){gl_FragColor=vec4(0);return;}vec3 p=ro+rd*t,n=nor(p);map(p);float id=g_id;vec3 q=hd(p),c;float ro2=.5,sp=.25,sss=0.;if(id<1.5){c=vec3(.575,.315,.20);sss=1.;float ck=exp(-22.*dot(vec3(abs(q.x),q.yz)-vec3(.21,-.10,.33),vec3(abs(q.x),q.yz)-vec3(.21,-.10,.33)));c=mix(c,vec3(.62,.22,.16),.32*ck);float l=smoothstep(.006,-.001,lips(q));c=mix(c,vec3(.46,.12,.11),l*.80);c=mix(c,vec3(.035,.018,.015),.94*browm(q));sp=mix(.22,.5,l);}else if(id<2.5){vec3 s=vec3(abs(q.x),q.yz)-vec3(.150,.032,.306);vec2 g=vec2(q.x-sign(q.x)*.150,q.y-.032)-vec2(-.014,-.002);float r=length(g);c=vec3(.70,.69,.71);float ir=smoothstep(.0545,.0515,r);c=mix(c,mix(vec3(.125,.055,.028),vec3(.045,.020,.012),smoothstep(.026,.050,r)),ir);c=mix(c,vec3(.012),smoothstep(.0245,.0220,r));sp=1.;}else if(id<3.5){c=vec3(.016,.010,.010);sp=.0;}else if(id<4.5){c=vec3(.022,.014,.014);sp=.05;}else if(id<5.5){c=vec3(.62,.63,.70);sp=.1;}else if(id<6.5){c=vec3(.020,.030,.085);sp=.05;}else if(id<7.5){c=vec3(.024,.036,.100);sp=.09;}else{c=vec3(.95,.68,.32);sp=1.2;}float A=ao(p,n);vec3 v=-rd;vec3 L=normalize(vec3(-.62,.62,.95));float df=max(dot(n,L),0.),S=sh(p+n*.006,L);float wr=max((dot(n,L)+.45)/1.45,0.);vec3 lit=vec3(1.0,.95,.93)*1.32*df*S;lit+=sss*vec3(.50,.15,.09)*max(wr-df,0.)*.8*mix(.5,1.,S);lit+=vec3(.26,.31,.56)*(.62+.38*n.y)*A*.62;lit+=vec3(.42,.36,.60)*max(dot(n,normalize(vec3(.9,.1,.6))),0.)*A*.32;vec3 col=c*lit;vec3 H=normalize(L+v);col+=sp*pow(max(dot(n,H),0.),id>7.5||(id>1.5&&id<2.5)?160.:26.)*S*vec3(1.,.96,.94)*(id>1.5&&id<2.5?1.4:.55);if(id>2.5&&id<3.5){vec3 T=normalize(cross(n,normalize(vec3(.15,.12,1))));T=normalize(vec3(.12*sin(p.y*9.),-1.,.08));T=normalize(T-n*dot(T,n));float a=dot(T,H),b=sqrt(max(1.-a*a,0.));col+=pow(b,60.)*vec3(.105,.075,.070)*S*max(dot(n,L)+.2,0.);col+=pow(b,14.)*vec3(.009,.008,.015)*A;}float f=pow(1.-max(dot(n,v),0.),2.6);col+=f*A*(vec3(.24,.36,1.)*2.0*smoothstep(-.1,.9,-n.x+.2*n.y)+vec3(1.,.52,.30)*1.7*smoothstep(.0,.9,n.x+.25*n.y))*(id>3.5&&id<4.5?0.:id>2.5&&id<3.5?.42:.55);col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);col=pow(clamp(col,0.,1.),vec3(1./2.2));gl_FragColor=vec4(col,1);}';
  function avatar() {
    var out = document.getElementById('avatar'), card = document.getElementById('card'), W = out.width, H = out.height;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('webgl', { alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
    function fail() { card.classList.add('plain'); }
    if (!g) return fail();
    var P = g.createProgram();
    [[g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'], [g.FRAGMENT_SHADER, SCULPT]].forEach(function (s) { var o = g.createShader(s[0]); g.shaderSource(o, s[1]); g.compileShader(o); g.attachShader(P, o); });
    g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) return fail();
    g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.uniform2f(g.getUniformLocation(P, 'R'), W, H); g.enable(g.SCISSOR_TEST);
    var J = g.getUniformLocation(P, 'J'), jit = [[0, 0], [0.5, 0.25], [-0.25, 0.5], [0.25, -0.4]], x = out.getContext('2d'), pass = 0, y = 0, S = 40;
    (function next() {
      g.uniform2f(J, jit[pass][0], jit[pass][1]); g.scissor(0, y, W, S); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3); g.flush(); y += S;
      if (y >= H) { y = 0; x.globalAlpha = 1 / (pass + 1); x.drawImage(c, 0, 0); if (!pass) card.classList.add('ready'); if (++pass === 4) { var l = g.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); return; } }
      setTimeout(next, 12);
    })();
  }
  setTimeout(avatar, 60);
})();
