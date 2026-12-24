/* Page state shared with the labs and the 3D scene */
var site = {
  calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
  p: 0, layer: 0, msg: 'hello', noise: 0.4, workers: [true, true, true], light: false, listeners: [],
  on: function (f) { this.listeners.push(f); },
  say: function (what) { this.listeners.forEach(function (f) { f(what); }); }
};
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var stops = [].slice.call(document.querySelectorAll('.stop'));
  var nav = [].slice.call(document.querySelectorAll('.layers a'));

  /* Where the reader is: 0 is the top, 1 to 5 are the layers, 6 is the end */
  function measure() {
    var vh = innerHeight, p = 0;
    stops.forEach(function (el, k) {
      if (!k) return;
      var x = (vh - el.getBoundingClientRect().top) / (vh * 0.85);
      x = Math.max(0, Math.min(1, x));
      p += x * x * (3 - 2 * x);
    });
    site.p = p;
    var k = Math.round(p), layer = k > 0 && k < 6 ? 6 - k : 0;
    stops.forEach(function (el, j) { el.classList.toggle('on', j === k); });
    if (layer !== site.layer || !site.ready) {
      site.layer = layer; site.ready = true;
      document.body.dataset.layer = layer;
      nav.forEach(function (a) { a.classList.toggle('on', +a.dataset.i === layer); });
      site.say('layer');
    }
    frame(k);
  }
  addEventListener('scroll', measure, { passive: true });
  addEventListener('resize', measure);

  function go(id) {
    var el = $(id);
    el.scrollIntoView({ behavior: site.calm ? 'auto' : 'smooth' });
  }
  site.go = go;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault(); go(a.getAttribute('href').slice(1));
    history.replaceState(null, '', a.getAttribute('href'));
  });

  /* The packet: one more header at each layer down, all removed at the far end */
  var heads = [
    { c: 'c1', t: 'Bits', s: '1s and 0s' },
    { c: 'c2', t: 'Ethernet', s: 'which card' },
    { c: 'c3', t: 'IP', s: 'which machine' },
    { c: 'c4', t: 'TCP', s: 'which program' }
  ];
  var segs = $('segs');
  heads.forEach(function (h) {
    var li = document.createElement('li');
    li.style.setProperty('--c', 'var(--' + h.c + ')');
    li.innerHTML = h.t + '<small>' + h.s + '</small>';
    segs.appendChild(li);
  });
  var data = document.createElement('li');
  data.className = 'data in'; segs.appendChild(data);
  var words = ['Your packet, ready to send', 'Application layer: just your data', 'Transport layer adds a TCP header', 'Network layer adds an IP header', 'Data link layer adds an Ethernet header', 'Physical layer sends it as bits', 'Delivered, with every header removed'];
  var last = -1;
  function frame(k) {
    if (k === last) return;
    last = k;
    $('where').textContent = words[k];
    [].forEach.call(segs.children, function (li, j) {
      if (j < 4) li.classList.toggle('in', k < 6 && 5 - j <= k);
    });
  }
  function setMsg(v) {
    site.msg = (v || '').trim().slice(0, 14) || 'hello';
    data.innerHTML = '';
    data.appendChild(document.createTextNode(site.msg));
    var s = document.createElement('small'); s.textContent = 'your data'; data.appendChild(s);
    $('arrived').textContent = site.msg === 'hello' ? 'Your packet went down five layers and back up. It arrived.' : 'Hello, ' + site.msg + '. Your packet went down five layers and back up. It arrived.';
    site.say('msg');
  }
  $('send').addEventListener('submit', function (e) {
    e.preventDefault(); setMsg($('name').value); $('name').blur(); tour(false);
  });
  $('name').addEventListener('input', function () { setMsg(this.value); });

  /* Tour */
  var script = [
    ['teaching', 'This is the application layer, and it stands for teaching. Ananya teaches object-oriented programming, software development methodology, computer networks and web development.'],
    ['placements', 'The packet drops to the transport layer and gains a TCP header. This layer is about placements. Ananya coordinates internships and placements for her department.'],
    ['research', 'At the network layer it gains an IP address. Here is her research, on keeping devices private while they learn together.'],
    ['engineering', 'The data link layer adds an Ethernet header. This is the hands-on work, with a Kafka pipeline and two internships.'],
    ['foundations', 'At the physical layer the packet is only a signal. This is her education and certificates.'],
    ['end', 'The packet climbs back up at the other end, and every header comes off. It has arrived.']
  ];
  var step = -1, timer = 0, speak = false, synth = window.speechSynthesis, moving = 0;
  function tour(withVoice) {
    speak = !!(withVoice && synth); step = -1;
    $('tour').hidden = false; document.body.classList.add('touring');
    $('voice').hidden = !synth; label(); advance();
  }
  function label() { $('voice').textContent = speak ? 'Turn voice off' : 'Turn voice on'; }
  function advance() {
    clearTimeout(timer); if (synth) synth.cancel();
    step++;
    if (step >= script.length) return end();
    moving = Date.now(); go(script[step][0]);
    $('cap').textContent = script[step][1];
    $('next').textContent = step === script.length - 1 ? 'Finish' : 'Next';
    var mine = step;
    if (speak) {
      var u = new SpeechSynthesisUtterance(script[step][1]);
      u.lang = 'en-IN'; u.rate = 0.97;
      u.onend = function () { if (mine === step && speak) timer = setTimeout(advance, 900); };
      synth.speak(u);
      timer = setTimeout(advance, 24000);
    } else timer = setTimeout(advance, 7500);
  }
  function end() {
    clearTimeout(timer); if (synth) synth.cancel();
    step = -1; $('tour').hidden = true; document.body.classList.remove('touring');
  }
  $('tourBtn').addEventListener('click', function () { setMsg($('name').value); tour(true); });
  $('next').addEventListener('click', advance);
  $('stopTour').addEventListener('click', end);
  $('voice').addEventListener('click', function () { speak = !speak; label(); step--; advance(); });
  ['wheel', 'touchmove'].forEach(function (t) {
    addEventListener(t, function () { if (step >= 0 && Date.now() - moving > 400) end(); }, { passive: true });
  });

  /* Ask */
  var facts = [
    ['What does she teach?', 'Object-Oriented Programming, Software Development Methodology, Fundamentals of Computer Networks and Web Development.', 'teaching', 'teach course subject class oops oop sdm fcn network web java programming lecture'],
    ['What is her current role?', 'Assistant Professor in Information Science and Engineering at GM University, Davanagere, since December 2026. She was Faculty there from August 2025.', 'teaching', 'role job position work professor faculty designation university gmu gm experience who'],
    ['What is her research about?', 'Layer-wise differential privacy for federated intrusion detection in heterogeneous IoT networks, presented at ICCMN 2026.', 'research', 'research paper publication publish conference iccmn privacy federated iot intrusion security thesis'],
    ['Can I hire students or offer internships?', 'Yes. Ananya is the Internship and Placement Coordinator for her department. The Placements layer has a message you can send her.', 'placements', 'hire recruit internship intern placement company job offer campus drive student'],
    ['What has she built?', 'QuickBasket, a real-time event streaming pipeline for grocery delivery, using Apache Kafka and Flask in Python.', 'engineering', 'project built build kafka flask quickbasket code github streaming portfolio'],
    ['Where has she interned?', 'Swavik, as a Data Engineering Intern from March to June 2026, and Technologics Global from August to September 2023.', 'engineering', 'internship intern swavik technologics experience industry company'],
    ['What are her skills?', 'Data engineering, Python, machine learning, cloud and edge computing, web and software development, networking and object-oriented programming.', 'engineering', 'skill python machine learning ml ai cloud edge data technology tool know'],
    ['Where did she study?', 'M.Tech in Data Engineering at GM University with 9.4 CGPA, and B.E. in Information Science and Engineering at GM Institute of Technology.', 'foundations', 'study education degree mtech btech be cgpa college school puc qualification university marks'],
    ['Which certificates does she have?', 'Two AICTE ATAL faculty development programs, NPTEL Edge Computing, Google Cloud Arcade, Besant Python Training and GDSC Cloud Mastery.', 'foundations', 'certificate certification course nptel atal aicte google cloud training award'],
    ['How do I contact her?', 'Message her on LinkedIn at linkedin.com/in/ananya-patel-gp. The Placements layer can write the message for you.', 'placements', 'contact email phone message reach linkedin connect talk mail'],
    ['Try the routing lab', 'Cut links and watch packets find another path.', 'teaching', 'lab try demo routing route path dijkstra play'],
    ['Try the privacy lab', 'Add noise to three model layers and see what the average does.', 'research', 'lab try demo privacy noise play'],
    ['Try the streaming lab', 'Send orders through Kafka partitions and stop a worker.', 'engineering', 'lab try demo kafka stream order play'],
    ['Try the signal lab', 'See your own text as bits and as a signal on a wire.', 'foundations', 'lab try demo signal bits binary manchester play']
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
    var ul = $('answers'); ul.innerHTML = '';
    hits.slice(0, ws.length ? 4 : 10).forEach(function (h) {
      var li = document.createElement('li'), b = document.createElement('button'), t = document.createElement('b');
      t.textContent = h[1][0]; b.type = 'button'; b.appendChild(t);
      b.appendChild(document.createTextNode(h[1][1]));
      b.addEventListener('click', function () { ask.close(); go(h[1][2]); });
      li.appendChild(b); ul.appendChild(li);
    });
    if (!ul.children.length) {
      var none = document.createElement('li');
      none.textContent = 'Nothing on this page answers that. Try "research", "courses" or "placements", or ask Ananya on LinkedIn.';
      none.style.padding = '.8rem .2rem'; ul.appendChild(none);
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

  /* Theme */
  function theme(light) {
    site.light = light;
    document.documentElement.classList.toggle('light', light);
    $('themeBtn').textContent = light ? 'Dark' : 'Light';
    try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch (e) {}
    site.say('theme');
  }
  $('themeBtn').addEventListener('click', function () { theme(!site.light); });
  var saved = null; try { saved = localStorage.getItem('theme'); } catch (e) {}

  /* Write to me */
  var notes = [
    'Hello Ananya,\n\nWe would like to offer internships or jobs to Information Science and Engineering students at GM University. Could we talk about dates, roles and eligibility?\n\nName:\nCompany:',
    'Hello Ananya,\n\nI am a student in the department and would like guidance on internships and placements. When would be a good time to talk?\n\nName:\nSemester:',
    'Hello Ananya,\n\nI read about your paper on layer-wise differential privacy for federated intrusion detection and would like to discuss it.\n\nName:\nInstitution:'
  ];
  $('msg').value = notes[0];
  $('who').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    [].forEach.call(this.children, function (x) { x.setAttribute('aria-pressed', x === b); });
    $('msg').value = notes[+b.dataset.w];
  });
  $('copy').addEventListener('click', function () {
    var me = this, done = function () { me.textContent = 'Copied'; setTimeout(function () { me.textContent = 'Copy message'; }, 1800); };
    var old = function () { $('msg').select(); document.execCommand('copy'); done(); };
    if (navigator.clipboard) navigator.clipboard.writeText($('msg').value).then(done, old); else old();
  });
  $('cv').addEventListener('click', function () { print(); });

  setMsg(''); theme(saved === 'light'); measure();
})();
