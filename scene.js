import * as T from 'three';

const site = window.site, root = document.documentElement;
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const COLORS = ['#ff8a2b', '#2fd08a', '#6f95ff', '#dba06c', '#cfd5ff'];
const DEEP = ['#4a240c', '#0b4431', '#16277a', '#432a18', '#262a6b'];
const PALE = ['#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff'];
const INKS = ['#d65f06', '#128a57', '#2450d3', '#8b5534', '#1a1d45'];
const BACK = { dark: ['#12143c', '#2b1409', '#06281d', '#0c1850', '#27180e', '#14163a', '#12143c'], light: ['#e6e9f6', '#faebe0', '#dff1e8', '#dfe6fb', '#f1e7df', '#e1e3ef', '#e6e9f6'] };
const NAMES = ['Teaching', 'Placements', 'Research', 'Engineering', 'Foundations'];

let renderer;
try {
  renderer = new T.WebGLRenderer({ canvas: document.getElementById('world'), antialias: true, powerPreference: 'high-performance' });
} catch (e) { root.classList.add('no3d'); }
if (renderer) start();

async function start() {
  try { await Promise.race([document.fonts.load('800 60px Archivo'), new Promise(r => setTimeout(r, 1800))]); } catch (e) {}
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, 0.1, 200);
  scene.background = new T.Color(BACK.dark[0]); scene.fog = new T.Fog(BACK.dark[0], 30, 62);
  scene.add(new T.HemisphereLight('#ffffff', '#8088c0', 1.5));
  const sun = new T.DirectionalLight('#ffffff', 2.1); sun.position.set(8, 20, 12); scene.add(sun);
  const lamp = new T.PointLight('#ffffff', 60, 18); scene.add(lamp);
  const themed = [];
  const tint = (m, dark, light) => { themed.push([m, dark, light]); return m; };
  const wireMat = i => tint(new T.LineBasicMaterial({ transparent: true }), COLORS[i], INKS[i]);
  const flat = i => tint(new T.MeshBasicMaterial(), COLORS[i], INKS[i]);
  const solid = i => tint(new T.MeshStandardMaterial({ roughness: 0.45, metalness: 0.1 }), COLORS[i], INKS[i]);

  function drawn(w, h, paint) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    t.paint = () => { const g = c.getContext('2d'); g.clearRect(0, 0, w, h); paint(g, w, h); t.needsUpdate = true; };
    t.paint(); return t;
  }
  const font = (g, s, w = 800) => { g.font = w + ' ' + s + 'px Archivo, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; };

  /* A soft round glow used for pulses and dust */
  const glow = drawn(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const spark = (dark, light, s) => { const p = new T.Sprite(tint(new T.SpriteMaterial({ map: glow, transparent: true, depthWrite: false }), dark, light)); p.scale.setScalar(s); return p; };

  /* The five plates, each with a round opening the packet drops through */
  const S = 12, stack = new T.Group(); scene.add(stack);
  const shape = new T.Shape(), a = S / 2, r = 0.7;
  shape.moveTo(-a + r, -a).lineTo(a - r, -a).quadraticCurveTo(a, -a, a, -a + r).lineTo(a, a - r).quadraticCurveTo(a, a, a - r, a).lineTo(-a + r, a).quadraticCurveTo(-a, a, -a, a - r).lineTo(-a, -a + r).quadraticCurveTo(-a, -a, -a + r, -a);
  shape.holes.push(new T.Path().absarc(0, 0, 1.9, 0, Math.PI * 2, true));
  const slab = new T.ExtrudeGeometry(shape, { depth: 0.4, bevelEnabled: false, curveSegments: 40 }); slab.rotateX(-Math.PI / 2);
  const rim = new T.EdgesGeometry(slab, 30), ringGeo = new T.TorusGeometry(1.95, 0.07, 10, 60); ringGeo.rotateX(Math.PI / 2);
  const hits = [], plates = NAMES.map((name, i) => {
    const g = new T.Group(); stack.add(g);
    const body = new T.Mesh(slab, tint(new T.MeshStandardMaterial({ roughness: 0.5, metalness: 0.15, transparent: true, opacity: 0.95 }), DEEP[i], PALE[i]));
    body.userData.go = name.toLowerCase(); hits.push(body); g.add(body, new T.LineSegments(rim, wireMat(i)));
    const ring = new T.Mesh(ringGeo, flat(i)); ring.position.y = 0.42; g.add(ring); g.ring = ring;
    const tex = drawn(1024, 200, (c, w, h) => { font(c, 150); c.fillStyle = site.light ? INKS[i] : COLORS[i]; c.fillText(name, w / 2, h / 2 + 6); });
    const label = new T.Mesh(new T.PlaneGeometry(9, 1.76), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    label.rotation.x = -Math.PI / 2; label.position.set(0, 0.43, 4.75); g.add(label); g.tex = tex;
    g.top = new T.Group(); g.top.position.y = 0.4; g.add(g.top); return g;
  });
  const m4 = new T.Matrix4(), v3 = new T.Vector3(), moves = [];
  const line = (pts, i) => new T.Line(new T.BufferGeometry().setFromPoints(pts), wireMat(i));

  /* Teaching: four screens, one for each course */
  const pics = [
    (g) => { [[190, 60], [50, 210], [330, 210]].forEach(b => { g.strokeRect(b[0], b[1], 132, 96); g.beginPath(); g.moveTo(b[0], b[1] + 32); g.lineTo(b[0] + 132, b[1] + 32); g.stroke(); }); g.beginPath(); g.moveTo(116, 210); g.lineTo(116, 182); g.lineTo(396, 182); g.lineTo(396, 210); g.moveTo(256, 182); g.lineTo(256, 156); g.stroke(); },
    (g) => { for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(256, 182, 104, k * 1.57 + 0.2, k * 1.57 + 1.3); g.stroke(); g.beginPath(); g.arc(256 + 104 * Math.cos(k * 1.57), 182 + 104 * Math.sin(k * 1.57), 14, 0, 7); g.fill(); } },
    (g) => { const p = [[256, 80], [110, 150], [400, 140], [170, 280], [350, 285]]; [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4], [1, 2]].forEach(e => { g.beginPath(); g.moveTo(...p[e[0]]); g.lineTo(...p[e[1]]); g.stroke(); }); p.forEach(q => { g.beginPath(); g.arc(q[0], q[1], 20, 0, 7); g.fill(); }); },
    (g) => { g.strokeRect(60, 60, 392, 250); g.beginPath(); g.moveTo(60, 104); g.lineTo(452, 104); g.stroke(); [[84, 128, 150, 158], [256, 128, 170, 26], [256, 170, 120, 26], [256, 212, 170, 74]].forEach(b => g.fillRect(...b)); }
  ];
  const titles = ['Objects', 'Methodology', 'Networks', 'Web'];
  const screens = pics.map((draw, k) => {
    const tex = drawn(512, 420, (g, w, h) => { g.fillStyle = site.light ? '#ffffff' : '#2b1409'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = site.light ? '#d65f06' : '#ffb27a'; g.lineWidth = 9; g.lineJoin = 'round'; draw(g); font(g, 46, 700); g.fillText(titles[k], w / 2, 366); });
    const s = new T.Group(), side = k % 2 ? 1 : -1, back = k < 2;
    s.add(new T.Mesh(new T.BoxGeometry(3.5, 2.9, 0.16), solid(0)));
    const f = new T.Mesh(new T.PlaneGeometry(3.3, 2.7), new T.MeshBasicMaterial({ map: tex })); f.position.z = 0.09; s.add(f);
    s.position.set(side * (back ? 3.3 : 4.1), back ? 3.9 : 1.9, back ? -3.6 : 1.2); s.rotation.y = -side * 0.35; s.tex = tex; plates[0].top.add(s); return s;
  });
  moves.push(t => screens.forEach((s, k) => { s.position.y = (k < 2 ? 3.9 : 1.9) + Math.sin(t * 0.9 + k * 1.7) * 0.16; }));

  /* Placements: students travelling to companies */
  const windows = drawn(128, 256, (g) => { g.fillStyle = site.light ? '#128a57' : '#0f5a41'; g.fillRect(0, 0, 128, 256); g.fillStyle = site.light ? '#ffffff' : '#a8f5d2'; for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) if ((x * 7 + y * 5) % 4) g.fillRect(12 + x * 29, 12 + y * 31, 17, 18); });
  const homes = [[3.1, 2.6, -4], [4.6, 4.4, -2.9], [4.4, 3.2, -0.7], [4.7, 5.2, 1.3], [3.3, 2.4, 2.9]].map(h => {
    const b = new T.Mesh(new T.BoxGeometry(1.25, h[1], 1.25), new T.MeshStandardMaterial({ map: windows, roughness: 0.6 })); b.position.set(h[0], h[1] / 2, h[2]); plates[1].top.add(b); return new T.Vector3(h[0] - 0.7, h[1] * 0.55, h[2]);
  });
  const crowd = new T.InstancedMesh(new T.SphereGeometry(0.17, 14, 10), solid(1), 44); plates[1].top.add(crowd);
  const routes = [...Array(11)].map((_, k) => { const s = new T.Vector3(-5 + (k % 2) * 0.7, 0.3, -4.2 + k * 0.72), e = homes[k % 5]; return new T.CatmullRomCurve3([s, new T.Vector3(-2.8, 1 + (k % 3) * 0.4, s.z * 0.95), new T.Vector3(0.6, 3.1 + (k % 4) * 0.5, mix(s.z, e.z, 0.6)), e]); });
  routes.forEach(c => { const l = line(c.getPoints(30), 1); l.material.opacity = 0.35; plates[1].top.add(l); });
  moves.push(t => { for (let k = 0; k < 44; k++) { routes[k % 11].getPoint((t * 0.09 + k * 0.137) % 1, v3); crowd.setMatrixAt(k, m4.makeTranslation(v3.x, v3.y, v3.z)); } crowd.instanceMatrix.needsUpdate = true; });

  /* Research: unlike devices, each inside its own cloud of noise */
  const kinds = [new T.BoxGeometry(0.9, 0.9, 0.9), new T.CylinderGeometry(0.45, 0.45, 1.1, 20), new T.OctahedronGeometry(0.65), new T.SphereGeometry(0.52, 20, 14), new T.ConeGeometry(0.55, 1.1, 5), new T.TorusGeometry(0.42, 0.17, 10, 24), new T.DodecahedronGeometry(0.58), new T.BoxGeometry(1.3, 0.45, 0.8)];
  const devs = kinds.map((geo, k) => { const t = k / 8 * 6.283 + 0.35, m = new T.Mesh(geo, solid(2)); m.position.set(Math.cos(t) * 4.3, 1.25, Math.sin(t) * 3.6 - 0.4); plates[2].top.add(m, line([m.position.clone(), new T.Vector3(0, 3, 0)], 2)); return m; });
  const hub = new T.Mesh(new T.IcosahedronGeometry(0.8, 1), tint(new T.MeshBasicMaterial({ wireframe: true }), '#ffffff', '#1a1d45')); hub.position.y = 3.6; plates[2].top.add(hub);
  const per = 70, dirs = [], fuzz = new Float32Array(8 * per * 3);
  for (let k = 0; k < 8 * per; k++) dirs.push(new T.Vector3().randomDirection().multiplyScalar(0.35 + Math.random() * 0.75));
  const fuzzGeo = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(fuzz, 3));
  const cloud = new T.Points(fuzzGeo, tint(new T.PointsMaterial({ size: 0.13, map: glow, transparent: true, depthWrite: false }), '#ffd2a8', '#d65f06')); cloud.frustumCulled = false; plates[2].top.add(cloud);
  const ups = devs.map(() => { const s = spark('#ffffff', '#2450d3', 0.7); plates[2].top.add(s); return s; });
  let noise = 0.4;
  moves.push(t => {
    noise = mix(noise, site.noise, 0.08); hub.rotation.y = t * 0.4;
    devs.forEach((d, k) => { d.rotation.y = t * 0.3 + k; const f = (t * 0.35 + k * 0.19) % 1; ups[k].position.lerpVectors(d.position, v3.set(0, 3.4, 0), f); });
    for (let k = 0; k < dirs.length; k++) { const d = devs[k / per | 0].position, w = noise * 2.1 * (1 + 0.25 * Math.sin(t * 3 + k * 2.4)); fuzz[k * 3] = d.x + dirs[k].x * w; fuzz[k * 3 + 1] = d.y + dirs[k].y * w; fuzz[k * 3 + 2] = d.z + dirs[k].z * w; }
    fuzzGeo.attributes.position.needsUpdate = true;
  });

  /* Engineering: three partitions feeding three workers */
  const lanes = [-4.3, -2.8, 2.9], cans = [];
  lanes.forEach(z => { const l = new T.Mesh(new T.BoxGeometry(8.4, 0.18, 1.05), tint(new T.MeshStandardMaterial({ roughness: 0.7 }), '#6b4628', '#e3cdbb')); l.position.set(-1, 0.55, z); const c = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 1.5, 28), solid(3)); c.position.set(4.4, 0.85, z); plates[3].top.add(l, c); cans.push(c); });
  const boxes = new T.InstancedMesh(new T.BoxGeometry(0.58, 0.58, 0.58), solid(3), 27); plates[3].top.add(boxes);
  moves.push(t => {
    cans.forEach((c, k) => { c.scale.y = mix(c.scale.y, site.workers[k] ? 1 : 0.25, 0.1); });
    const any = site.workers.indexOf(true) >= 0;
    for (let k = 0; k < 27; k++) { const f = ((any ? t * 0.11 : 0) + (k / 3 | 0) / 9 + (k % 3) * 0.04) % 1; boxes.setMatrixAt(k, m4.makeTranslation(-5.1 + f * 8.6, 0.95, lanes[k % 3])); }
    boxes.instanceMatrix.needsUpdate = true;
  });

  /* Foundations: education as rising blocks */
  [['10th', 1.1], ['PUC', 2], ['B.E.', 3.2], ['M.Tech', 4.6]].forEach((e, k) => {
    const tex = drawn(256, 128, (g, w, h) => { font(g, 74); g.fillStyle = site.light ? '#ffffff' : '#14163a'; g.fillText(e[0], w / 2, h / 2 + 4); });
    const b = new T.Mesh(new T.BoxGeometry(2.3, e[1], 1.9), solid(4)); b.position.set(-4 + k * 2.65, e[1] / 2, -3.7);
    const f = new T.Mesh(new T.PlaneGeometry(2, 1), new T.MeshBasicMaterial({ map: tex, transparent: true })); f.position.set(b.position.x, e[1] - 0.62, -2.73); plates[4].top.add(b, f); f.tex = tex; themed.push([f, 0, 0]);
  });
  const cards = [...Array(6)].map((_, k) => { const c = new T.Mesh(new T.BoxGeometry(1.15, 0.8, 0.07), solid(4)); c.position.set((k < 3 ? -4.9 : 2.4) + (k % 3) * 1.25, 1, 2.6); plates[4].top.add(c); return c; });
  moves.push(t => cards.forEach((c, k) => { c.position.y = 1 + Math.sin(t * 1.1 + k) * 0.14; c.rotation.y = Math.sin(t * 0.7 + k) * 0.35; }));

  /* Four twisted pairs at the corners */
  class Helix extends T.Curve { constructor(o) { super(); this.o = o; } getPoint(t, p = new T.Vector3()) { const q = t * 6.283 * 16 + this.o; return p.set(Math.cos(q) * 0.17, t, Math.sin(q) * 0.17); } }
  const strand = [0, Math.PI].map(o => new T.TubeGeometry(new Helix(o), 420, 0.085, 6)), pulses = [];
  const pairs = [[-1, -1, 0], [1, -1, 1], [1, 1, 2], [-1, 1, 3]].map(c => {
    const g = new T.Group(); g.position.set(c[0] * 5.35, 0, c[1] * 5.35);
    g.add(new T.Mesh(strand[0], solid(c[2])), new T.Mesh(strand[1], tint(new T.MeshStandardMaterial({ roughness: 0.5 }), '#f4f5ff', '#ffffff'))); stack.add(g);
    for (let k = 0; k < 3; k++) { const s = spark('#ffffff', INKS[c[2]], 0.95); s.position.set(g.position.x, 0, g.position.z); s.f = k / 3 + c[2] * 0.09; s.up = c[2] % 2; stack.add(s); pulses.push(s); }
    return g;
  });

  /* The visitor's packet, wrapped once more at every layer */
  const packet = new T.Group(); scene.add(packet);
  const face = drawn(256, 256, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#12143c'; let s = 92; do { font(g, s); s -= 6; } while (g.measureText(site.msg).width > 226 && s > 20); g.fillText(site.msg, 128, 134); });
  packet.add(new T.Mesh(new T.BoxGeometry(1.35, 1.35, 1.35), new T.MeshBasicMaterial({ map: face })), new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.36, 1.36, 1.36)), tint(new T.LineBasicMaterial(), '#ffffff', '#1a1d45')));
  const shells = [1, 2, 3, 4].map((c, k) => { const b = new T.BoxGeometry(1.75 + k * 0.36, 1.75 + k * 0.36, 1.75 + k * 0.36), g = new T.Group(); g.add(new T.LineSegments(new T.EdgesGeometry(b), wireMat(c)), new T.Mesh(b, tint(new T.MeshBasicMaterial({ transparent: true, opacity: 0.13, depthWrite: false }), COLORS[c], INKS[c]))); packet.add(g); return g; });

  /* Dust gives the space depth */
  const dust = new Float32Array(900); for (let k = 0; k < 300; k++) { dust[k * 3] = (Math.random() - 0.5) * 70; dust[k * 3 + 1] = 14 - Math.random() * 74; dust[k * 3 + 2] = 4 - Math.random() * 46; }
  scene.add(new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(dust, 3)), tint(new T.PointsMaterial({ size: 0.22, map: glow, transparent: true, opacity: 0.6, depthWrite: false }), '#ffffff', '#9aa2d6')));

  function retheme() {
    themed.forEach(m => { if (m[1]) m[0].color.set(site.light ? m[2] : m[1]); else m[0].tex.paint(); });
    plates.forEach(p => p.tex.paint()); screens.forEach(s => s.tex.paint()); windows.paint();
  }
  site.on(w => { if (w === 'msg') face.paint(); if (w === 'theme') retheme(); });
  retheme(); face.paint();

  /* Size, dragging and picking a layer */
  let W = 0, H = 0, ratio = Math.min(devicePixelRatio || 1, 1.75), wide = true;
  function size() {
    W = innerWidth; H = innerHeight; wide = W > 960; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false);
    cam.aspect = W / H; if (wide) cam.setViewOffset(W, H, -W * 0.25, 0, W, H); else cam.setViewOffset(W, H, 0, H * 0.23, W, H); cam.updateProjectionMatrix();
  }
  addEventListener('resize', size); size();
  let spin = 0, vel = 0, held = null, moved = 0; const mouse = new T.Vector2(), ray = new T.Raycaster();
  const free = e => !e.target.closest('a,button,input,textarea,.lab,dialog,.tour,p,h1,h2,h3,li,dl,label');
  addEventListener('pointerdown', e => { if (free(e)) { held = e.clientX; moved = 0; } });
  addEventListener('pointermove', e => { if (held === null) { if (e.pointerType === 'mouse') { ray.setFromCamera(mouse.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2), cam); document.body.style.cursor = free(e) && ray.intersectObjects(hits)[0] ? 'pointer' : ''; } return; } const d = e.clientX - held; held = e.clientX; moved += Math.abs(d); vel = d * 0.006; spin += vel; });
  addEventListener('pointerup', e => { if (held === null) return; held = null; if (moved > 6 || (site.p > 0.5 && site.p < 5.5)) return; ray.setFromCamera(mouse.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2), cam); const h = ray.intersectObjects(hits)[0]; if (h) site.go(h.object.userData.go); });
  addEventListener('pointercancel', () => { held = null; });

  /* Camera stops: azimuth, elevation, distance */
  const view = [[0.62, 0.42, 51], [-0.3, 0.5, 33], [0.26, 0.5, 33], [-0.34, 0.54, 33], [0.22, 0.52, 33], [-0.3, 0.44, 33], [-0.62, 0.36, 51]];
  const gaps = [3.9, 13, 13, 13, 13, 13, 3.9], c1 = new T.Color(), c2 = new T.Color();
  let p = site.p, slow = 0, count = 0, then = performance.now(), t = 0; const born = then;
  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden) { then = now; return; }
    const dt = clamp((now - then) / 1000, 0, 0.05);
    if (++count > 20 && count < 200) { slow += now - then; if (count === 199 && slow / 178 > 30 && ratio > 1) { ratio = 1; size(); } }
    then = now; t += site.calm ? 0 : dt;
    p = site.calm ? site.p : mix(p, site.p, 1 - Math.pow(0.0025, dt));
    const k = clamp(Math.floor(p), 0, 5), f = p - k, at = j => mix(view[k][j], view[k + 1][j], f), gap = mix(gaps[k], gaps[k + 1], f);
    const intro = site.calm ? 1 : clamp((now - born) / 2200, 0, 1), rise = 1 - Math.pow(1 - intro, 4);
    plates.forEach((g, i) => { const d = clamp(intro * 2.1 - (4 - i) * 0.24, 0, 1), e = 1 - Math.pow(1 - d, 4); g.position.y = -i * gap + (1 - e) * 26; g.rotation.y = (1 - e) * 1.6; g.visible = d > 0; g.top.visible = Math.abs(p - 1 - i) < 1.6 || gap < 7; });
    const low = -4 * gap, focus = p < 1 ? mix(low / 2, 0, p) : p > 5 ? mix(low, low / 2, p - 5) : -(p - 1) * gap;
    if (!held && !site.calm) { spin += vel; vel *= 0.94; } if (site.p !== p && Math.abs(site.p - p) > 0.05) spin *= 0.97;
    const az = at(0) + spin + (1 - rise) * 1.4 + (site.calm ? 0 : Math.sin(t * 0.25) * 0.05), el = at(1), dist = at(2) * (wide ? clamp(1.62 / cam.aspect, 0.96, 1.3) : clamp(0.62 / cam.aspect, 0.9, 1.6)) * (wide ? 1 : mix(1.3, 1.08, clamp((gap - 3.9) / 9, 0, 1))) + (1 - rise) * 16;
    const ty = focus + mix(1.9, 1.2, clamp((gap - 3.9) / 9, 0, 1));
    cam.position.set(Math.sin(az) * Math.cos(el) * dist, ty + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist); cam.lookAt(0, ty, 0);
    const back = site.light ? BACK.light : BACK.dark; c1.set(back[k]).lerp(c2.set(back[k + 1]), f); scene.background.lerp(c1, 0.12); scene.fog.color.copy(scene.background); scene.fog.near = dist + 3; scene.fog.far = dist + (gap < 7 ? 40 : 24);
    pairs.forEach(g => { g.position.y = low; g.scale.y = Math.max(0.001, -low * clamp(rise * 1.6 - 0.6, 0, 1)); g.scale.x = g.scale.z = gap < 7 ? 1 : 0.55; });
    pulses.forEach(s => { const q = (t * 0.13 + s.f) % 1; s.position.y = low * (s.up ? 1 - q : q); s.visible = intro === 1; });
    const y = p < 1 ? 2.7 : p > 5 ? mix(low + 2.9, 3.4, Math.min(1, (p - 5) * 1.05)) : -(p - 1) * gap + 2.7;
    packet.position.y = y + (site.calm ? 0 : Math.sin(t * 1.4) * 0.14); packet.rotation.y = t * 0.5 + p * 1.57; packet.scale.setScalar(rise * (gap < 7 ? 1.15 : 1));
    shells.forEach((s, j) => { const on = p < 5.02 ? clamp((p - (j + 1.45)) * 2.4, 0, 1) : clamp((5.25 + (3 - j) * 0.18 - p) * 8, 0, 1); s.scale.setScalar(mix(2.2, 1, on)); s.visible = on > 0.02; s.children[1].material.opacity = 0.13 * on; s.children[0].material.opacity = on; });
    plates.forEach((g, i) => { g.ring.scale.setScalar(1 + 0.16 * Math.exp(-Math.pow((y - 0.4 - g.position.y) / 1.6, 2))); });
    lamp.position.set(0, y + 0.6, 0); lamp.intensity = site.light ? 20 : 70;
    moves.forEach((m, i) => { if (plates[i].top.visible) m(t); });
    renderer.render(scene, cam);
  }
  requestAnimationFrame(frame);
}
