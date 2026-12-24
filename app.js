/* State shared with the demos and the 3D hero */
var site = {
  calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
  pick: 0, msg: 'hello', noise: 0.4, workers: [true, true, true], listeners: [],
  on: function (f) { this.listeners.push(f); },
  say: function (what) { this.listeners.forEach(function (f) { f(what); }); }
};
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var all = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var root = document.documentElement;
  function press(list, i) { list.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i); }); }
  function go(id) { $(id).scrollIntoView(); }

  /* Which section is on screen, without reading layout while scrolling */
  var links = all('nav a');
  var spy = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) links.forEach(function (a) { a.classList.toggle('on', a.hash === '#' + e.target.id); });
    });
  }, { rootMargin: '-35% 0px -60%' });
  all('main > section').forEach(function (s) { spy.observe(s); });
  $('menuBtn').addEventListener('click', function () { this.setAttribute('aria-expanded', $('nav').classList.toggle('open')); });
  $('nav').addEventListener('click', function () { this.classList.remove('open'); $('menuBtn').setAttribute('aria-expanded', false); });

  /* The hero: change role by hand, or let it turn by itself until someone does */
  var picks = all('.picks button'), auto = 0;
  function pick(i) {
    var n = picks.length, now = ((site.pick % n) + n) % n, d = ((i - now) % n + n) % n;
    site.pick += d > n / 2 ? d - n : d; press(picks, i); site.say('pick');
  }
  function stopAuto() { clearInterval(auto); auto = 0; }
  picks.forEach(function (b, i) { b.addEventListener('click', function () { stopAuto(); pick(i); }); });
  site.on(function (w) { if (w === 'touched') stopAuto(); });
  if (!site.calm) {
    auto = setInterval(function () { if (!document.hidden && scrollY < innerHeight * 0.6) pick((((site.pick + 1) % 4) + 4) % 4); }, 5200);
    $('stage').addEventListener('pointerenter', stopAuto);
  }

  /* Panels lean towards the pointer. Only transforms change. */
  if (!site.calm && matchMedia('(hover: hover)').matches) {
    all('.tilt, .stage').forEach(function (el) {
      var box = null, x = 0, y = 0, queued = false;
      if (el.closest('.feature')) el.style.setProperty('--lean', '7deg');
      function paint() { queued = false; el.style.setProperty('--mx', x.toFixed(3)); el.style.setProperty('--my', y.toFixed(3)); }
      function ask() { if (!queued) { queued = true; requestAnimationFrame(paint); } }
      el.addEventListener('pointerenter', function () { box = el.getBoundingClientRect(); });
      el.addEventListener('pointermove', function (e) {
        if (!box) return;
        x = Math.max(-1, Math.min(1, (e.clientX - box.left) / box.width * 2 - 1));
        y = Math.max(-1, Math.min(1, (e.clientY - box.top) / box.height * 2 - 1)); ask();
      }, { passive: true });
      el.addEventListener('pointerleave', function () { box = null; x = y = 0; ask(); });
    });
  }

  /* Demo tabs */
  var tabs = all('[role=tab]');
  function show(i, focus) {
    tabs.forEach(function (t, j) { t.setAttribute('aria-selected', i === j); t.tabIndex = i === j ? 0 : -1; $('d' + j).hidden = i !== j; });
    if (focus) tabs[i].focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { show(i); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); show((i + d + tabs.length) % tabs.length, true); }
    });
  });
  all('[data-demo]').forEach(function (a) { a.addEventListener('click', function () { show(+a.dataset.demo); }); });

  /* Certificates: the front card is flat, the others turn away behind it */
  var cards = all('#flow li'), front = 0;
  function deal(i) {
    var n = cards.length; front = ((i % n) + n) % n;
    cards.forEach(function (c, j) {
      var o = ((j - front) % n + n) % n; if (o > n / 2) o -= n;
      c.style.setProperty('--o', o); c.classList.toggle('far', Math.abs(o) > 2); c.classList.toggle('front', !o); c.classList.toggle('left', o < 0);
    });
    $('count').textContent = (front + 1) + ' of ' + n;
  }
  $('prev').addEventListener('click', function () { deal(front - 1); });
  $('next').addEventListener('click', function () { deal(front + 1); });
  cards.forEach(function (c, i) { c.addEventListener('click', function () { deal(i); }); });
  var from = null;
  $('flow').addEventListener('pointerdown', function (e) { from = e.clientX; });
  addEventListener('pointerup', function (e) {
    if (from === null) return;
    var d = e.clientX - from; from = null;
    if (Math.abs(d) > 45) deal(front + (d < 0 ? 1 : -1));
  });
  deal(0);

  /* Messages */
  var notes = [
    'Hello Ananya,\n\nWe would like to offer internships or jobs to Information Science and Engineering students at GM University. Could we talk about dates, roles and eligibility?\n\nName:\nCompany:',
    'Hello Ananya,\n\nI am a student in the department and would like guidance on internships and placements. When would be a good time to talk?\n\nName:\nSemester:',
    'Hello Ananya,\n\nI read about your paper on layer-wise differential privacy for federated intrusion detection and would like to discuss it.\n\nName:\nInstitution:'
  ];
  var who = all('#who button');
  function write(i) { press(who, i); $('msg').value = notes[i]; }
  who.forEach(function (b, i) { b.addEventListener('click', function () { write(i); }); });
  all('[data-who]').forEach(function (a) { a.addEventListener('click', function () { write(+a.dataset.who); }); });
  write(0);
  $('copy').addEventListener('click', function () {
    var me = this, done = function () { me.textContent = 'Copied'; setTimeout(function () { me.textContent = 'Copy message'; }, 1800); };
    var old = function () { $('msg').select(); document.execCommand('copy'); done(); };
    if (navigator.clipboard) navigator.clipboard.writeText($('msg').value).then(done, old); else old();
  });
  all('.cv').forEach(function (b) { b.addEventListener('click', function () { print(); }); });

  /* Light and dark */
  function theme(dark) {
    root.classList.toggle('dark', dark); $('themeBtn').textContent = dark ? 'Light' : 'Dark'; site.say('theme');
  }
  $('themeBtn').addEventListener('click', function () {
    var dark = !root.classList.contains('dark'); theme(dark);
    try { localStorage.setItem('look', dark ? 'dark' : 'light'); } catch (e) {}
  });
  try { if (localStorage.getItem('look') === 'dark') theme(true); } catch (e) {}

  /* Spoken tour */
  var script = [
    ['teaching', 'Ananya teaches object-oriented programming, software development methodology, computer networks and web development.'],
    ['placements', 'She coordinates internships and placements for the Department of Information Science and Engineering.'],
    ['research', 'Her research is on keeping devices private while they learn together. She presented it at ICCMN 2026.'],
    ['projects', 'QuickBasket is her streaming data project, built with Kafka, Flask and Python. The demos below it are ones you can try.'],
    ['journey', 'This is her journey, from high school to an M.Tech, two internships and teaching.'],
    ['contact', 'To get in touch, choose who you are, copy the message and send it on LinkedIn.']
  ];
  var step = -1, timer = 0, speak = false, synth = window.speechSynthesis, moving = 0;
  function label() { $('voice').textContent = speak ? 'Turn voice off' : 'Turn voice on'; }
  function end() { clearTimeout(timer); if (synth) synth.cancel(); step = -1; $('tour').hidden = true; }
  function advance() {
    clearTimeout(timer); if (synth) synth.cancel();
    if (++step >= script.length) return end();
    var mine = step, line = script[step];
    moving = Date.now(); go(line[0]); $('cap').textContent = line[1];
    $('tourNext').textContent = step === script.length - 1 ? 'Finish' : 'Next';
    if (speak) {
      var u = new SpeechSynthesisUtterance(line[1]);
      u.lang = 'en-IN'; u.rate = 0.97;
      u.onend = function () { if (mine === step && speak) timer = setTimeout(advance, 900); };
      synth.speak(u); timer = setTimeout(advance, 22000);
    } else timer = setTimeout(advance, 7000);
  }
  $('tourBtn').addEventListener('click', function () { speak = !!synth; $('voice').hidden = !synth; step = -1; $('tour').hidden = false; label(); advance(); });
  $('tourNext').addEventListener('click', advance);
  $('tourEnd').addEventListener('click', end);
  $('voice').addEventListener('click', function () { speak = !speak; label(); step--; advance(); });
  ['wheel', 'touchmove'].forEach(function (t) {
    addEventListener(t, function () { if (step >= 0 && Date.now() - moving > 400) end(); }, { passive: true });
  });

  /* Ask */
  var facts = [
    ['What does she teach?', 'Object-Oriented Programming, Software Development Methodology, Fundamentals of Computer Networks and Web Development.', 'teaching', 'teach course subject class oops oop sdm fcn network web java programming lecture'],
    ['What is her current role?', 'Assistant Professor in Information Science and Engineering at GM University, Davanagere, since December 2026. She was Faculty there from August 2025.', 'journey', 'role job position work professor faculty designation university gmu gm experience who'],
    ['What is her research about?', 'Layer-wise differential privacy for federated intrusion detection in heterogeneous IoT networks, presented at ICCMN 2026.', 'research', 'research paper publication publish conference iccmn privacy federated iot intrusion security thesis'],
    ['Can I hire students or offer internships?', 'Yes. Ananya is the Internship and Placement Coordinator for her department. Contact has a message you can send her.', 'contact', 'hire recruit internship intern placement company job offer campus drive student'],
    ['What has she built?', 'QuickBasket, a real-time event streaming pipeline for grocery delivery, using Apache Kafka and Flask in Python.', 'projects', 'project built build kafka flask quickbasket code github streaming portfolio'],
    ['Where has she interned?', 'Swavik, as a Data Engineering Intern from March to June 2026, and Technologics Global from August to September 2023.', 'journey', 'internship intern swavik technologics experience industry company'],
    ['What are her skills?', 'Data engineering, Python, machine learning, cloud and edge computing, web and software development, networking and object-oriented programming.', 'about', 'skill python machine learning ml ai cloud edge data technology tool know'],
    ['Where did she study?', 'M.Tech in Data Engineering at GM University with 9.4 CGPA, and B.E. in Information Science and Engineering at GM Institute of Technology.', 'journey', 'study education degree mtech btech be cgpa college school puc qualification university marks'],
    ['Which certificates does she have?', 'Two AICTE ATAL faculty development programs, NPTEL Edge Computing, Google Cloud Arcade, Besant Python Training and GDSC Cloud Mastery.', 'certificates', 'certificate certification course nptel atal aicte google cloud training award'],
    ['How do I contact her?', 'Message her on LinkedIn at linkedin.com/in/ananya-patel-gp. Contact can write the message for you.', 'contact', 'contact email phone message reach linkedin connect talk mail'],
    ['Are there demos to try?', 'Four: how packets are routed, how noise protects a device, how a stream keeps moving and how text becomes a signal.', 'demos', 'demo lab try play routing route path dijkstra privacy noise kafka stream signal bits binary manchester']
  ];
  var ask = $('ask'), q = $('q');
  function find() {
    var ws = q.value.toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length > 1 && !/^(is|the|she|her|does|do|what|how|can|are|has|in|of|to|me|my|you|your|did|an|and|for|where|which|about)$/.test(w); });
    var hits = facts.map(function (f) {
      var hay = (f[0] + ' ' + f[1] + ' ' + f[3]).toLowerCase(), keys = f[3].split(' '), s = 0;
      ws.forEach(function (w) {
        if (keys.indexOf(w) >= 0 || keys.indexOf(w.replace(/s$/, '')) >= 0) s += 3;
        else if (hay.indexOf(w) >= 0) s += 1;
      });
      return [s, f];
    });
    if (ws.length) hits = hits.filter(function (h) { return h[0]; }).sort(function (a, b) { return b[0] - a[0]; });
    var ul = $('answers'); ul.textContent = '';
    hits.slice(0, ws.length ? 4 : 11).forEach(function (h) {
      var li = document.createElement('li'), b = document.createElement('button'), t = document.createElement('b');
      t.textContent = h[1][0]; b.type = 'button'; b.appendChild(t); b.appendChild(document.createTextNode(h[1][1]));
      b.addEventListener('click', function () { ask.close(); go(h[1][2]); });
      li.appendChild(b); ul.appendChild(li);
    });
    if (!ul.children.length) {
      var none = document.createElement('li'); none.style.padding = '.9rem .4rem';
      none.textContent = 'Nothing on this page answers that. Try "research", "courses" or "placements", or ask Ananya on LinkedIn.'; ul.appendChild(none);
    }
  }
  function openAsk() { end(); q.value = ''; find(); ask.showModal(); q.focus(); }
  $('askBtn').addEventListener('click', openAsk);
  q.addEventListener('input', find);
  q.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); var b = $('answers').querySelector('button'); if (b) b.click(); }
  });
  ask.addEventListener('click', function (e) { if (e.target === ask) ask.close(); });
  addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!ask.open) openAsk(); }
    if (e.key === 'Escape') end();
  });
})();
