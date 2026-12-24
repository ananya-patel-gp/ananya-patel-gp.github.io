import * as T from 'three';

const site = window.site, stage = document.getElementById('stage'), canvas = document.getElementById('world');
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
let renderer;
try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
catch (e) { document.documentElement.classList.add('flat'); }
if (renderer) build();

function build() {
  renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 0.1, 60);

  /* Studio light: soft boxes baked once into a reflection map */
  const studio = new T.Scene(), glow = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); };
  studio.background = new T.Color('#b4c4cf');
  glow('#ffffff', 7, 7, 7, 3, 9, 3); glow('#ffffff', 4, 3, 9, -9, 3, 4); glow('#bfe9ff', 2.4, 4, 8, 9, 1, 2); glow('#ffe2b8', 1.8, 10, 3, 0, -7, 6); glow('#ffffff', 1.7, 8, 5, 0, 2.5, 11);
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(studio, 0.03).texture; scene.environmentIntensity = 0.88; pm.dispose();
  const sun = new T.DirectionalLight('#fff6ea', 2.1); sun.position.set(-3.5, 7, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 18 }); scene.add(sun);

  const mat = (c, r = 0.32, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const M = { white: mat('#fffdf8', 0.3), gold: mat('#fb9a00', 0.32), teal: mat('#0fa392', 0.32), blue: mat('#1767c4', 0.32), plum: mat('#a8397f', 0.34), ink: mat('#0b2c4d', 0.36), page: mat('#efe7d8', 0.8) };
  const put = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, M[m]); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  function outline(w, h, r) { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0).lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2).lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; }
  function solid(shape, d, b) { const g = new T.ExtrudeGeometry(shape, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 14 }); g.translate(0, 0, b - d / 2); return g; }
  const box = (w, h, d, r = 0.12, b = 0.04) => solid(outline(w - 2 * b, h - 2 * b, Math.max(0.01, r - b)), d, b);
  const slab = (w, h, d, r = 0.12, b = 0.03) => box(w, d, h, r, b).rotateX(-Math.PI / 2);
  const ball = r => new T.SphereGeometry(r, 32, 20);
  const pipe = (pts, r) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 40, r, 12);
  function drum(r, h, e) { const p = [new T.Vector2(0, -h / 2)]; for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2; p.push(new T.Vector2(r - e + Math.sin(a) * e, -h / 2 + e - Math.cos(a) * e)); } for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2; p.push(new T.Vector2(r - e + Math.cos(a) * e, h / 2 - e + Math.sin(a) * e)); } p.push(new T.Vector2(0, h / 2)); return new T.LatheGeometry(p, 72); }

  /* The objects. Each one stands for a part of the page. */
  const make = {
    teach(g) {
      [['plum', -1.12, 0.16, 2.5], ['teal', -0.7, -0.14, 2.3], ['gold', -0.28, 0.1, 2.4]].forEach(b => {
        const k = new T.Group(); k.position.y = b[1]; k.rotation.y = b[2]; g.add(k);
        put(k, slab(b[3], 0.06, 1.75, 0.08), b[0], 0, 0.18); put(k, slab(b[3], 0.06, 1.75, 0.08), b[0], 0, -0.18);
        put(k, slab(b[3] - 0.14, 0.31, 1.6, 0.04), 'page', 0.02); put(k, box(0.12, 0.42, 1.75, 0.05), b[0], -b[3] / 2 + 0.03);
        put(k, box(0.34, 0.1, 0.02, 0.03, 0.008), 'white', -b[3] / 2 + 0.6, 0, 0.8);
      });
      const c = new T.Group(); c.position.set(0.05, 0.36, 0); c.rotation.set(0.1, 0.35, -0.09); g.add(c);
      put(c, new T.CylinderGeometry(0.74, 0.8, 0.5, 48), 'ink', 0, -0.08); put(c, slab(2.05, 0.09, 2.05, 0.06), 'white', 0, 0.24, 0, 0, Math.PI / 4);
      put(c, new T.CylinderGeometry(0.11, 0.13, 0.08, 24), 'gold', 0, 0.32);
      put(c, pipe([[0, 0.33, 0], [0.5, 0.33, 0.45], [0.92, 0.31, 0.78], [1.02, 0.1, 0.86], [1.02, -0.3, 0.86]], 0.026), 'gold');
      put(c, ball(0.09), 'gold', 1.02, -0.32, 0.86); put(c, new T.ConeGeometry(0.13, 0.42, 20), 'gold', 1.02, -0.56, 0.86);
    },
    place(g) {
      put(g, box(3.1, 2, 0.8, 0.3, 0.1), 'white', 0, -0.3); put(g, box(3.14, 0.12, 0.84, 0.05, 0.03), 'gold', 0, 0.16);
      put(g, pipe([[-0.5, 0.6, 0], [-0.49, 0.9, 0], [-0.36, 1.03, 0], [0, 1.05, 0], [0.36, 1.03, 0], [0.49, 0.9, 0], [0.5, 0.6, 0]], 0.085), 'ink');
      [-0.86, 0.86].forEach(x => { put(g, box(0.3, 0.46, 0.1, 0.08, 0.025), 'ink', x, 0.12, 0.42); put(g, box(0.16, 0.1, 0.08, 0.04, 0.02), 'gold', x, 0.06, 0.49); });

      const c = new T.Group(); c.position.set(0.72, -0.72, 0.86); c.rotation.set(-0.08, -0.3, 0.14); g.add(c);
      put(c, box(0.95, 1.24, 0.06, 0.1, 0.02), 'teal'); put(c, ball(0.17), 'white', 0, 0.24, 0.02).scale.z = 0.35; put(c, box(0.52, 0.22, 0.05, 0.1, 0.015), 'white', 0, -0.07, 0.03); put(c, box(0.6, 0.07, 0.05, 0.03, 0.01), 'gold', 0, -0.32, 0.03); put(c, box(0.24, 0.07, 0.04, 0.03, 0.01), 'ink', 0, 0.53, 0.03);
    },
    guard(g) {
      const s = k => { const p = new T.Shape(); p.moveTo(0, 1.5 * k).bezierCurveTo(0.45 * k, 1.2 * k, 0.9 * k, 1.1 * k, 1.28 * k, 1.08 * k).bezierCurveTo(1.36 * k, 0.1 * k, 1.05 * k, -0.95 * k, 0, -1.55 * k).bezierCurveTo(-1.05 * k, -0.95 * k, -1.36 * k, 0.1 * k, -1.28 * k, 1.08 * k).bezierCurveTo(-0.9 * k, 1.1 * k, -0.45 * k, 1.2 * k, 0, 1.5 * k); return p; };
      put(g, solid(s(1), 0.5, 0.11), 'white'); put(g, solid(s(0.76), 0.12, 0.04), 'plum', 0, 0, 0.27);
      put(g, box(0.86, 0.68, 0.24, 0.13, 0.05), 'gold', 0, -0.2, 0.43); put(g, new T.TorusGeometry(0.27, 0.075, 14, 32, Math.PI), 'white', 0, 0.12, 0.43); put(g, ball(0.09), 'ink', 0, -0.14, 0.53); put(g, box(0.09, 0.26, 0.06, 0.03, 0.01), 'ink', 0, -0.3, 0.55);
      g.moons = [...Array(6)].map((_, k) => put(g, k % 2 ? ball(0.15) : box(0.26, 0.26, 0.26, 0.06), ['gold', 'teal', 'white'][k % 3]));
      g.spin = t => g.moons.forEach((m, k) => { const a = t * 0.45 + k * 1.0472; m.position.set(Math.cos(a) * 1.95, Math.sin(a) * 0.62 + 0.05, Math.sin(a) * 1.35); m.rotation.set(a, a, 0); }); g.spin(0.35);
    },
    data(g) {
      [[-0.98, 'white'], [-0.16, 'white'], [0.66, 'white']].forEach((d, k) => { put(g, drum(1.16, 0.62, 0.13), d[1], 0, d[0]); if (k < 2) put(g, new T.CylinderGeometry(1.0, 1.0, 0.24, 64), ['gold', 'teal'][k], 0, d[0] + 0.41); [0, 1, 2].forEach(j => put(g, ball(0.06), ['teal', 'gold', 'blue'][j], Math.sin(0.1 + j * 0.2) * 1.15, d[0], Math.cos(0.1 + j * 0.2) * 1.15)); });
      put(g, drum(0.82, 0.08, 0.03), 'blue', 0, 0.99);
      g.bits = [...Array(7)].map((_, k) => put(g, box(0.24, 0.24, 0.24, 0.05), ['gold', 'teal', 'plum'][k % 3]));
      g.spin = t => g.bits.forEach((b, k) => { const f = (t * 0.07 + k / 7) % 1, a = f * 9.4 + 0.6; b.position.set(Math.cos(a) * 1.72, -1.3 + f * 2.9, Math.sin(a) * 1.72); b.rotation.set(a, a * 0.7, 0); b.scale.setScalar(Math.min(1, f * 7, (1 - f) * 7)); }); g.spin(0.4);
    },
    blocks(g) { [['white', -0.62, -0.58, 0.1], ['gold', 0.62, -0.58, -0.12], ['teal', 0, 0.52, 0.3]].forEach(b => { const k = new T.Group(); k.position.set(b[1], b[2], 0); k.rotation.y = b[3]; g.add(k); put(k, box(1.1, 1.1, 1.1, 0.16, 0.07), b[0]); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(s => put(k, drum(0.17, 0.16, 0.03), b[0], s[0] * 0.27, 0.6, s[1] * 0.27)); }); },
    cycle(g) { ['white', 'gold', 'teal'].forEach((m, k) => { const a = k * 2.0944, k2 = new T.Group(); k2.rotation.z = a; g.add(k2); put(k2, new T.TorusGeometry(1.12, 0.2, 18, 40, 1.45), m); put(k2, new T.ConeGeometry(0.42, 0.62, 32), m, Math.cos(1.62) * 1.12, Math.sin(1.62) * 1.12, 0, 0, 0, 1.62); }); put(g, drum(0.44, 0.24, 0.06), 'white', 0, 0, 0, Math.PI / 2); put(g, drum(0.22, 0.32, 0.04), 'gold', 0, 0, 0, Math.PI / 2); },
    net(g) { const p = [[0, 0, 0, 0.5, 'white'], [-1.25, 0.85, 0.2, 0.3, 'gold'], [1.2, 1, -0.3, 0.34, 'teal'], [-1.05, -0.95, -0.2, 0.32, 'teal'], [1.25, -0.75, 0.35, 0.3, 'gold'], [0.05, 1.5, 0.3, 0.22, 'white']]; p.forEach(n => put(g, ball(n[3]), n[4], n[0], n[1], n[2])); [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 3], [2, 4], [1, 5]].forEach(e => { const a = p[e[0]], b = p[e[1]]; put(g, pipe([a.slice(0, 3), b.slice(0, 3)], 0.06), 'white'); }); },
    web(g) { put(g, box(3, 2.2, 0.22, 0.2, 0.05), 'white'); put(g, box(3.02, 0.42, 0.26, 0.16, 0.04), 'ink', 0, 0.92, 0.01); ['gold', 'teal', 'white'].forEach((m, k) => put(g, ball(0.08), m, -1.24 + k * 0.26, 0.92, 0.14)); put(g, box(1.15, 1.2, 0.16, 0.1, 0.03), 'teal', -0.72, -0.12, 0.16); put(g, box(1.15, 0.24, 0.12, 0.08, 0.03), 'gold', 0.72, 0.36, 0.14); put(g, box(1.15, 0.14, 0.08, 0.05, 0.02), 'page', 0.72, 0.02, 0.12); put(g, box(0.8, 0.14, 0.08, 0.05, 0.02), 'page', 0.54, -0.24, 0.12); put(g, box(0.62, 0.28, 0.2, 0.1, 0.03), 'plum', 0.46, -0.62, 0.2); }
  };
  const models = {}; Object.keys(make).forEach(k => { const g = new T.Group(); make[k](g); g.visible = false; scene.add(g); models[k] = g; });

  /* Still pictures for the sections, drawn once and never again */
  const looks = { teach: [0.32, 0.3, 14], place: [0.34, 0.2, 14.2], guard: [-0.32, 0.12, 16.6], data: [0.2, 0.3, 15.6], blocks: [0.62, 0.42, 15], cycle: [-0.4, 0.16, 13.8], net: [0.3, 0.12, 14.4], web: [-0.45, 0.16, 13.6] };
  function aim(az, el, d) { cam.position.set(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d); cam.lookAt(0, 0, 0); }
  const shots = [...document.querySelectorAll('canvas[data-model]')];
  function shoot() {
    const c = shots.shift(); if (!c) return begin();
    renderer.setPixelRatio(1); renderer.setSize(c.width, c.height, false); cam.fov = 15; cam.aspect = 1; cam.updateProjectionMatrix();
    const g = models[c.dataset.model], l = looks[c.dataset.model]; g.visible = true; aim(l[0], l[1], l[2]); renderer.render(scene, cam);
    c.getContext('2d').drawImage(canvas, 0, 0); c.classList.add('ready'); g.visible = false; setTimeout(shoot, 16);
  }

  /* The hero: four objects on an orbit, one at the front */
  const ring = ['teach', 'place', 'guard', 'data'].map(k => models[k]);
  function begin() {
    let ratio = Math.min(devicePixelRatio || 1, 1.6), W = 0, seen = true, going = false;
    const size = () => { W = canvas.clientWidth; if (!W) return; renderer.setPixelRatio(ratio); renderer.setSize(W, canvas.clientHeight, false); cam.fov = 26; cam.aspect = W / canvas.clientHeight; cam.updateProjectionMatrix(); if (!going) draw(0); };
    ring.forEach(g => { g.visible = true; });
    let turn = site.calm ? 0 : -2.2, vel = 0, spin = 0, held = null, px = 0, py = 0, mx = 0, my = 0, then = 0, t = 0, slow = 0, n = 0, rest = false;
    function draw(dt) {
      t += dt; const goal = site.pick, k = 1 - Math.exp(-dt * 4.2);
      turn = site.calm ? goal : mix(turn, goal, k); mx = mix(mx, px, 1 - Math.exp(-dt * 5)); my = mix(my, py, 1 - Math.exp(-dt * 5));
      if (held === null) { spin += vel * dt; vel *= Math.exp(-dt * 2.4); spin = mix(spin, Math.round(spin / 6.2832) * 6.2832, 1 - Math.exp(-dt * (Math.abs(vel) < 0.4 ? 1.6 : 0))); }
      ring.forEach((g, i) => {
        const a = (i - turn) * Math.PI / 2, f = (Math.cos(a) + 1) / 2, near = Math.pow(f, 2.3);
        g.position.set(Math.sin(a) * 2.12, mix(1.55, -0.1, near) + Math.sin(t * 1.1 + i * 1.6) * 0.07, Math.cos(a) * 3 - 3);
        g.scale.setScalar(mix(0.36, 0.95, near)); g.rotation.set(0.24 - my * 0.14, 0.3 + Math.sin(t * 0.5 + i) * 0.26 + mx * 0.4 + spin * near + (1 - near) * a * 0.5, 0); g.visible = near > 0.012; if (g.spin && near > 0.05) g.spin(t);
      });
      aim(mx * 0.05, 0.05 - my * 0.03, 9.6); renderer.render(scene, cam);
    }
    function frame(now) {
      if (!seen || document.hidden || (rest && settled())) { going = false; return; }
      requestAnimationFrame(frame); const gap = now - then; then = now; if (gap > 200) return draw(0.016);
      if (++n > 20) slow += gap;
      if (n === 65) { const ms = slow / 45; n = 0; slow = 0; if (ms > 27) { if (ratio > 1) { ratio = 1; size(); } else ease(true); } else if (ms < 20 && rest) ease(false); }
      draw(Math.min(gap / 1000, 0.05));
    }
    /* On a busy computer, stop moving unless someone asks for movement */
    const settled = () => held === null && Math.abs(turn - site.pick) < 0.004 && Math.abs(vel) < 0.02 && Math.abs(spin - Math.round(spin / 6.2832) * 6.2832) < 0.01;
    function ease(on) { if (on && !rest) site.say('touched'); rest = on; document.documentElement.classList.toggle('still', on); }
    const wake = () => { if (going || site.calm || !seen || document.hidden) return; going = true; then = 0; requestAnimationFrame(frame); };
    new ResizeObserver(size).observe(canvas); size();
    new IntersectionObserver(e => { seen = e[0].isIntersecting; wake(); }).observe(stage); document.addEventListener('visibilitychange', wake);
    canvas.addEventListener('pointerdown', e => { held = e.clientX; vel = 0; canvas.setPointerCapture(e.pointerId); site.say('touched'); wake(); });
    canvas.addEventListener('pointermove', e => { if (held === null) return; const d = (e.clientX - held) * 0.011; held = e.clientX; spin += d; vel = d * 55; if (site.calm) draw(0); });
    ['pointerup', 'pointercancel'].forEach(k => canvas.addEventListener(k, () => { held = null; }));
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && seen && !rest) { px = e.clientX / innerWidth * 2 - 1; py = 1 - e.clientY / innerHeight * 2; } }, { passive: true });
    site.on(w => { if (w === 'pick') { if (site.calm) draw(0); else wake(); } });
    stage.classList.add('live'); wake();
  }
  setTimeout(shoot, 30);
}
