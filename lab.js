/* The tool window. Eight tools live here, and the larger ones are fetched when they are first opened. Every tool stops when the window closes. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var all = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  function press(list, i) { list.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i); }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function make(tag, text, into) { var o = document.createElement(tag); if (text) o.textContent = text; into.appendChild(o); return o; }
  var box = $('tool'), ready = {}, now = '', frame = 0, then = 0;
  var names = { interview: 'Interview practice', quiz: 'Quiz', ready: 'Placement checklist', subnet: 'Subnet calculator', route: 'How packets find a path', noise: 'How noise protects a device', queue: 'How a stream keeps moving', signal: 'How text becomes a signal',
    resume: 'Resume builder', aptitude: 'Aptitude practice', python: 'Python practice', sql: 'SQL practice', cgpa: 'CGPA calculator', discuss: 'Group discussion practice',
    guide: 'Study guide', uml: 'Class diagram maker', board: 'Sprint board', packet: 'Packet builder', web: 'Web page editor',
    train: 'Learning together', spray: 'Spray only the sick plants', entropy: 'Catching ransomware early', similar: 'Code comparison', release: 'A release with no downtime', lights: 'Smarter traffic signals', inside: 'Inside the project' };
  var parts = { students: ['resume', 'aptitude', 'python', 'sql', 'cgpa', 'discuss'], courses: ['guide', 'uml', 'board', 'packet', 'web'], demos: ['train', 'spray', 'entropy', 'similar', 'release', 'lights', 'inside'] }, asked = {};
  function open(kit, arg) {
    if (!names[kit]) return; if (!kits[kit]) return bring(kit, arg);
    if (box.open && now !== kit && ready[now] && ready[now].stop) ready[now].stop();
    now = kit; $('toolName').textContent = names[kit]; all('.kit').forEach(function (k) { k.hidden = k.dataset.kit !== kit; });
    if (!ready[kit]) ready[kit] = kits[kit]() || {}; if (site.quiet) site.quiet();
    if (!box.open) box.showModal(); box.scrollTop = 0; site.cover(true); if (ready[kit].start) ready[kit].start(arg); if (ready[kit].tick) { then = performance.now(); cancelAnimationFrame(frame); frame = requestAnimationFrame(tick); }
  }
  function tick(t) { if (!box.open || !ready[now].tick) return; var dt = Math.max(0, Math.min(0.05, (t - then) / 1000)); then = t; ready[now].tick(dt); frame = requestAnimationFrame(tick); }
  /* the larger tools come in three files, each fetched once; on a weak signal a file gets three tries */
  function get(make, n) { return new Promise(function (ok, no) { var x = make(); x.onload = ok; x.onerror = function () { x.remove(); if (n > 2) no(); else setTimeout(function () { get(make, n + 1).then(ok, no); }, 900 * n); }; document.head.appendChild(x); }); }
  function part(k, make) { if (!asked[k]) { asked[k] = get(make, 1); asked[k].catch(function () { asked[k] = 0; }); } return asked[k]; }
  function fetchPart(p) {
    return Promise.all([part('look', function () { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'kits.css?14'; return l; }), part(p, function () { var j = document.createElement('script'); j.src = 'kits-' + p + '.js?14'; return j; })]);
  }
  function bring(kit, arg) {
    var p = Object.keys(parts).filter(function (k) { return parts[k].indexOf(kit) >= 0; })[0]; box.classList.add('wait');
    fetchPart(p).then(function () { if (kits[kit]) open(kit, arg); }, function () { site.toast('That did not load. Check your connection and try again.'); });
  }
  $('toolLink').addEventListener('click', function () { site.copy('https://ananya-patel-gp.github.io/?tool=' + now + (now === 'guide' || now === 'inside' || now === 'quiz' ? '&n=' + (ready[now].at ? ready[now].at() : 0) : ''), 'Link copied. Anyone can open this tool with it.'); });
  $('toolEnd').addEventListener('click', function () { box.close(); });
  box.addEventListener('close', function () { if (!box.open && ready[now] && ready[now].stop) ready[now].stop(); });
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-tool]'); if (b) open(b.dataset.tool, b.dataset.quiz); });

  var kits = site.kits = {
  /* ---------- Interview practice ---------- */
  interview: function () {
  var asks = [
    [['Tell me about yourself.', 'Who you are, one thing you have built, and why this role suits you. About a minute is enough.'],
     ['Why do you want to work with us?', 'One specific thing the company does, and which of your skills would help with it.'],
     ['Tell me about a time your team disagreed.', 'What the disagreement was, what you did, and how it ended.'],
     ['What is one weakness you are working on?', 'A real one, and the steps you are already taking to improve it.'],
     ['Where would you like to be in three years?', 'The skills you want to grow, and how this job helps you get there.']],
    [['What is the difference between TCP and UDP?', 'TCP confirms delivery and keeps order. UDP skips that and is lighter. Give one use for each, such as web pages and live calls.'],
     ['What happens after you type a web address and press Enter?', 'DNS finds the address, a connection opens, the browser sends a request, the server replies, and the page is drawn.'],
     ['Explain polymorphism with an example.', 'One call, different behaviour. For example, a Shape has an area method, and Circle and Square each work it out their own way.'],
     ['Why does a database table need a primary key?', 'It identifies each row, cannot repeat or be empty, and lets other tables point to that row.'],
     ['What is the difference between an array and a linked list?', 'An array gives quick access by position. A linked list makes adding and removing easier. Mention memory too.']],
    [['Walk me through a project you are proud of.', 'The problem, what you built, your own part in it, and the result.'],
     ['What was the hardest bug you fixed?', 'What went wrong, how you narrowed it down, and what you changed so that it stays fixed.'],
     ['How did you test your project?', 'What you checked, any tests you automated, and one problem that testing found.'],
     ['If you had one more month, what would you improve?', 'One clear weakness of the project, and how you would fix it.'],
     ['Why did you choose that technology?', 'What the project needed, what else you considered, and what you gave up.']]
  ];
    var topic = 0, topics = all('#topic button'), queue = [], item = null, ends = 0, timer = 0, voice = !!window.speechSynthesis, LIMIT = 90;
    $('mute').hidden = !voice;
    function stop() { clearInterval(timer); timer = 0; $('clock').style.setProperty('--p', 0); }
    function count() { var s = Math.max(0, Math.ceil((ends - Date.now()) / 1000)); $('clock').style.setProperty('--p', (s / LIMIT).toFixed(3)); $('left').textContent = s ? 'Time left: ' + Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2) : 'Time is up. How did it go?'; if (!s) stop(); }
    function begin() { clearInterval(timer); ends = Date.now() + LIMIT * 1000; count(); timer = setInterval(count, 250); }
    function askOne() {
      site.hush(); stop(); if (!queue.length) { queue = shuffle(asks[topic]); if (item === queue[queue.length - 1]) queue.reverse(); } item = queue.pop();
      $('question').textContent = item[0]; $('cover').hidden = true; $('reveal').hidden = false; $('askMe').textContent = 'Next question'; $('left').textContent = 'Listen first';
      if (voice) { var mine = item, started = false, go = function () { if (!started && mine === item && box.open && now === 'interview') { started = true; begin(); } }; site.speak(item[0], go); setTimeout(go, 7000); } else begin();
    }
    $('askMe').addEventListener('click', askOne);
    $('reveal').addEventListener('click', function () { $('cover').textContent = item[1]; $('cover').hidden = false; this.hidden = true; });
    $('mute').addEventListener('click', function () { voice = !voice; this.textContent = voice ? 'Turn voice off' : 'Turn voice on'; if (!voice) site.hush(); });
    topics.forEach(function (b, i) { b.addEventListener('click', function () { topic = i; queue = []; press(topics, i); if (item) askOne(); }); });
    return { stop: function () { stop(); site.hush(); $('left').textContent = ''; } };
  },
  /* ---------- Quiz: the first choice is the right one, and choices are shuffled ---------- */
  quiz: function () {
  var bank = [
    [['Which idea lets a subclass give its own version of a method it inherited?', ['Overriding', 'Overloading', 'Encapsulation', 'Recursion'], 'The subclass redefines the method with the same name and parameters.'],
     ['Keeping data private and changing it only through methods is called what?', ['Encapsulation', 'Inheritance', 'Polymorphism', 'Compilation'], 'Data and the methods that protect it are kept together in one class.'],
     ['What is an object?', ['An instance of a class', 'A blueprint for a class', 'A kind of loop', 'A folder of source files'], 'The class is the blueprint, and each object is built from it.'],
     ['A class has two add methods, one for two numbers and one for three. What is this?', ['Overloading', 'Overriding', 'Abstraction', 'Inheritance'], 'Same name, different parameters, in the same class.'],
     ['Which Java keyword makes one class inherit from another?', ['extends', 'implements', 'inherits', 'super'], 'A class extends a class, and implements an interface.']],
    [['In Scrum, what is a short, fixed period of work called?', ['A sprint', 'A backlog', 'A milestone', 'A release'], 'A sprint lasts a month or less and ends with work that can be used.'],
     ['Which model finishes each phase before the next one starts?', ['Waterfall', 'Scrum', 'Kanban', 'Extreme Programming'], 'Requirements, design, building and testing follow in order.'],
     ['Who orders the product backlog in Scrum?', ['The Product Owner', 'The Scrum Master', 'The tester', 'The newest developer'], 'The Product Owner decides what is most valuable to do next.'],
     ['"Pages must load within two seconds." What kind of requirement is this?', ['Non-functional', 'Functional', 'A use case', 'A test report'], 'It describes how well the system works, not what it does.'],
     ['Running old tests again after a change is called what?', ['Regression testing', 'Load testing', 'Usability testing', 'Acceptance testing'], 'It checks that the change did not break something that worked.']],
    [['Which OSI layer moves packets from one network to another?', ['Network', 'Transport', 'Data link', 'Session'], 'Routers work at the network layer, using IP addresses.'],
     ['How many bits are in an IPv4 address?', ['32', '64', '128', '48'], 'Four numbers of 8 bits each. IPv6 uses 128.'],
     ['Which system turns a name such as example.com into an IP address?', ['DNS', 'DHCP', 'ARP', 'FTP'], 'DHCP hands out addresses, and ARP finds hardware addresses.'],
     ['What does TCP do that UDP does not?', ['Confirm that data arrived', 'Use port numbers', 'Run over IP', 'Carry video'], 'TCP numbers its data, waits for confirmation and sends again if needed.'],
     ['How many usable host addresses are in a /26 network?', ['62', '64', '30', '126'], 'Six host bits give 64 addresses, less the network and broadcast addresses.']],
    [['Which language describes how a web page looks?', ['CSS', 'HTML', 'SQL', 'HTTP'], 'HTML gives the content and structure, and CSS gives the style.'],
     ['Which HTTP status code means that a page was not found?', ['404', '200', '301', '500'], '200 is success, 301 is moved, and 500 is a server error.'],
     ['Which attribute describes an image for someone who cannot see it?', ['alt', 'src', 'href', 'class'], 'Screen readers read the alt text aloud.'],
     ['Which CSS feature changes the layout for small screens?', ['Media queries', 'Keyframes', 'Gradients', 'Comments'], 'A media query applies styles only when the screen matches it.'],
     ['Which HTTP method normally sends a completed form to be saved?', ['POST', 'GET', 'HEAD', 'OPTIONS'], 'POST carries the data in the request body. GET is for reading.']]
  ];
    var courses = ['Object-Oriented Programming', 'Software Development Methodology', 'Computer Networks', 'Web Development'], subjects = all('#subject button'), sub = 2, at = 0, marks = [], set = [];
    function dots() { var d = $('dots'); d.textContent = ''; for (var i = 0; i < 5; i++) make('i', '', d).className = marks[i] === undefined ? (i === at ? 'here' : '') : marks[i] ? 'yes' : 'no'; }
    function pose() {
      var item = set[at]; dots(); $('ask1').textContent = item[0]; $('why').textContent = ''; $('more').hidden = true; var picks = $('picks'); picks.textContent = '';
      shuffle(item[1]).forEach(function (t) {
        var b = make('button', t, picks); b.type = 'button';
        b.addEventListener('click', function () {
          if (marks[at] !== undefined) return; var good = t === item[1][0]; marks[at] = good;
          [].forEach.call(picks.children, function (o) { o.disabled = true; if (o.textContent === item[1][0]) o.className = 'yes'; }); if (!good) b.className = 'no';
          $('why').textContent = (good ? 'Correct. ' : 'The answer is ' + item[1][0] + '. ') + item[2]; dots(); $('more').textContent = at === 4 ? 'See my score' : 'Next question'; $('more').hidden = false;
        });
      });
    }
    function begin(i) { sub = i; at = 0; marks = []; set = shuffle(bank[i]); press(subjects, i); pose(); }
    $('more').addEventListener('click', function () {
      if (at === 5) return begin(sub);
      if (++at < 5) return pose();
      var n = marks.filter(Boolean).length; $('picks').textContent = ''; $('ask1').textContent = 'You got ' + n + ' of 5 in ' + courses[sub] + '.';
      $('why').textContent = n === 5 ? 'Full marks. Try another course.' : n > 2 ? 'Good going. The dots show which ones to look at again.' : 'Go back to the basics once, then try again.'; this.textContent = 'Try again';
    });
    subjects.forEach(function (b, i) { b.addEventListener('click', function () { begin(i); }); });
    return { start: function (i) { if (i !== undefined) begin(+i); else if (!set.length) begin(2); }, at: function () { return sub; } };
  },
  /* ---------- Placement checklist, kept in this browser ---------- */
  ready: function () {
  var steps = ['My resume fits on one page', 'My resume says what each project achieved', 'My LinkedIn profile is complete', 'My best code is on GitHub with a short readme', 'I can explain every project on my resume', 'I have practised aptitude questions this week', 'I can solve basic array, string and SQL questions', 'I have done a mock interview', 'I have read about the companies I am applying to', 'My marks cards and ID are scanned and ready'];
    var done = []; try { done = JSON.parse(localStorage.getItem('ready') || '[]'); } catch (e) {} if (!Array.isArray(done)) done = [];
    function tally() {
      var n = steps.filter(function (s, i) { return done[i]; }).length, next = steps.filter(function (s, i) { return !done[i]; })[0];
      $('pct').textContent = Math.round(n / steps.length * 100) + '%'; $('ready').style.setProperty('--p', n / steps.length); $('todo').textContent = next ? 'Next: ' + next.replace(/^My/, 'my') : 'All done. You are ready to apply.';
    }
    steps.forEach(function (s, i) {
      var l = make('label', '', make('li', '', $('ticks'))), c = make('input', '', l); c.type = 'checkbox'; c.checked = !!done[i]; make('span', s, l);
      c.addEventListener('change', function () { done[i] = c.checked; try { localStorage.setItem('ready', JSON.stringify(done)); } catch (e) {} tally(); });
    }); tally();
  },
  /* ---------- Subnet calculator ---------- */
  subnet: function () {
    var cells = []; for (var b = 0; b < 32; b++) cells.push(make('i', '0', $('cells')));
    function dotted(n) { return [n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255].join('.'); }
    function work() {
      var t = $('ip').value.trim(), m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(t), p = +$('cut').value, list = $('net4'); $('bits').textContent = '/' + p; list.textContent = '';
      if (!m || m.slice(1).some(function (o) { return +o > 255; })) { var d = make('div', '', list); make('dt', 'Address', d); make('dd', 'Enter four numbers from 0 to 255, such as 192.168.10.37', d); $('ip').setAttribute('aria-invalid', true); return; }
      $('ip').removeAttribute('aria-invalid'); var ip = m.slice(1).reduce(function (a, o) { return a * 256 + +o; }, 0) >>> 0, mask = (0xffffffff << (32 - p)) >>> 0, net = (ip & mask) >>> 0, last = (net | ~mask) >>> 0;
      cells.forEach(function (c, i) { c.textContent = ip >>> (31 - i) & 1; c.className = i < p ? 'n' : ''; });
      [['Network address', dotted(net)], ['Broadcast address', dotted(last)], ['Devices can use', dotted(net + 1) + ' to ' + dotted(last - 1)], ['Room for', (last - net - 1).toLocaleString('en-IN') + ' devices'], ['Subnet mask', dotted(mask)]].forEach(function (r) { var d = make('div', '', list); make('dt', r[0], d); make('dd', r[1], d); });
    }
    $('ip').addEventListener('input', work); $('cut').addEventListener('input', work); work();
  },
  /* ---------- Routing: the cheapest path over links that can be cut ---------- */
  route: function () {
    var svg = $('net'), NS = 'http://www.w3.org/2000/svg', spots = { You: [52, 150], A: [175, 55], B: [175, 245], C: [300, 150], D: [425, 55], E: [425, 245], Web: [548, 150] };
    var links = [['You', 'A', 2], ['You', 'B', 4], ['A', 'B', 3], ['A', 'C', 3], ['A', 'D', 7], ['B', 'C', 2], ['B', 'E', 6], ['C', 'D', 2], ['C', 'E', 3], ['D', 'E', 1], ['D', 'Web', 5], ['E', 'Web', 3]];
    function el(name, at, into) { var e = document.createElementNS(NS, name); for (var k in at) e.setAttribute(k, at[k]); return (into || svg).appendChild(e); }
    links = links.map(function (l) {
      var a = spots[l[0]], b = spots[l[1]], g = el('g', { role: 'button', tabindex: 0 }), at = { x1: a[0], y1: a[1], x2: b[0], y2: b[1] };
      el('line', at, g); el('line', at, g).setAttribute('class', 'hit'); el('text', { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 + 5, 'class': 'cost' }, g).textContent = l[2];
      var link = { a: l[0], b: l[1], w: l[2], cut: false, g: g }; function flip() { link.cut = !link.cut; solve(); }
      g.addEventListener('click', flip); g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } }); return link;
    });
    for (var n in spots) { el('circle', { cx: spots[n][0], cy: spots[n][1], r: n.length > 1 ? 29 : 22, 'class': 'node' }); el('text', { x: spots[n][0], y: spots[n][1] + 5 }).textContent = n; }
    var ball = el('circle', { id: 'ball', r: 9, cx: 0, cy: 0 }), path = [], along = 0;
    function solve() {
      var dist = {}, from = {}, left = Object.keys(spots); left.forEach(function (k) { dist[k] = Infinity; }); dist.You = 0;
      while (left.length) { left.sort(function (x, y) { return dist[x] - dist[y]; }); var u = left.shift(); links.forEach(function (l) { if (l.cut) return; var v = l.a === u ? l.b : l.b === u ? l.a : null; if (v && dist[u] + l.w < dist[v]) { dist[v] = dist[u] + l.w; from[v] = u; } }); }
      path = []; if (dist.Web < Infinity) for (var k = 'Web'; k; k = from[k]) path.unshift(k);
      links.forEach(function (l) { var i = path.indexOf(l.a), j = path.indexOf(l.b), used = !l.cut && i >= 0 && j >= 0 && Math.abs(i - j) === 1; l.g.setAttribute('class', l.cut ? 'cut' : used ? 'path' : ''); l.g.setAttribute('aria-label', (l.cut ? 'Restore' : 'Cut') + ' link ' + l.a + ' to ' + l.b + ', cost ' + l.w); });
      along = 0; ball.style.display = path.length ? '' : 'none'; $('route').textContent = path.length ? 'Cheapest path: ' + path.join(' to ') + ', total cost ' + dist.Web : 'No path left. Restore a link to get through.';
    }
    $('fix').addEventListener('click', function () { links.forEach(function (l) { l.cut = false; }); solve(); }); solve();
    return { tick: function (dt) {
      if (!path.length) return; along = (along + dt * (site.still ? 0 : 0.8)) % path.length; var k = Math.max(0, Math.min(path.length - 2, Math.floor(along))), f = Math.min(1, along - k), a = spots[path[k]], b = spots[path[k + 1]];
      ball.setAttribute('transform', 'translate(' + (a[0] + (b[0] - a[0]) * f) + ' ' + (a[1] + (b[1] - a[1]) * f) + ')');
    } };
  },
  /* ---------- Privacy: a separate amount of noise for each model layer ---------- */
  noise: function () {
    var seed = 11; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; } function gauss() { return Math.sqrt(-2 * Math.log(rnd())) * Math.cos(6.28318 * rnd()); }
    var N = 30, rows = [0, 1, 2].map(function () { var r = { v: [], z: [] }; for (var i = 0; i < N; i++) { r.v.push(34 + rnd() * 32); r.z.push(gauss()); } return r; }), dp = $('dp').getContext('2d');
    function mean(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
    function draw() {
      dp.clearRect(0, 0, 1200, 560);
      rows.forEach(function (r, k) {
        var s = $('n' + k).value * 0.2, base = 180 + k * 185, m0 = mean(r.v), noisy = r.v.map(function (v, i) { return v + r.z[i] * s; }), m = mean(noisy);
        noisy.forEach(function (v, i) { var h = Math.max(2, Math.min(100, v)) * 1.6; dp.globalAlpha = 0.9; dp.fillStyle = '#4f7df3'; dp.fillRect(i * 40 + 4, base - h, 30, h); if (s) { dp.globalAlpha = 0.85; dp.fillStyle = '#e7eef8'; dp.fillRect(i * 40, base - r.v[i] * 1.6 - 2, 38, 4); } });
        dp.globalAlpha = 1; dp.fillStyle = '#38bdf8'; dp.fillRect(0, base - m * 1.6 - 4, 1200, 7); $('o' + k).textContent = 'moved ' + Math.abs(m - m0).toFixed(1);
      });
    }
    [0, 1, 2].forEach(function (k) { $('n' + k).addEventListener('input', draw); }); draw();
  },
  /* ---------- Streaming: orders keyed to partitions, workers that can stop ---------- */
  queue: function () {
    var kc = $('kafka').getContext('2d'), workers = [true, true, true], orders = [], made = 0, done = 0, clock = [0, 0, 0], turn = [0, 0, 0], shown = '';
    function owner(p) { for (var i = 0; i < 3; i++) if (workers[(p + i) % 3]) return (p + i) % 3; return -1; }
    function order(delay) { orders.push({ p: (made * 7 + (made % 5)) % 3, x: -60 - (delay || 0), id: ++made }); }
    $('one').addEventListener('click', function () { order(); }); $('rush').addEventListener('click', function () { for (var i = 0; i < 24; i++) order(i * 45); });
    all('[data-k]').forEach(function (b) { b.addEventListener('click', function () { var i = +b.dataset.k; workers[i] = !workers[i]; b.setAttribute('aria-pressed', workers[i]); b.textContent = 'Worker ' + (i + 1) + (workers[i] ? ' on' : ' off'); }); });
    function shape(x, y, w, h) { kc.beginPath(); if (kc.roundRect) kc.roundRect(x, y, w, h, 12); else kc.rect(x, y, w, h); }
    for (var i = 0; i < 5; i++) order(i * 90);
    return { tick: function (dt) {
      var y = [90, 240, 390], lanes = [[], [], []]; kc.clearRect(0, 0, 1200, 480); kc.font = '600 26px Inter, Arial'; kc.textBaseline = 'middle'; kc.textAlign = 'center'; orders.forEach(function (o) { lanes[o.p].push(o); });
      lanes.forEach(function (q, p) {
        kc.fillStyle = '#16234a'; shape(150, y[p] - 42, 760, 84); kc.fill(); var w = owner(p);
        if (w >= 0) { kc.strokeStyle = '#38bdf8'; kc.lineWidth = 4; kc.beginPath(); kc.moveTo(912, y[p]); kc.bezierCurveTo(970, y[p], 970, y[w], 1028, y[w]); kc.stroke(); }
        q.forEach(function (o, i) { o.x = Math.min(850 - i * 62, o.x + dt * (site.still ? 2400 : 620)); if (o.x < -40) return; kc.fillStyle = '#a78bfa'; shape(o.x - 26, y[p] - 26, 52, 52); kc.fill(); kc.fillStyle = '#0b1026'; kc.fillText(o.id, o.x, y[p] + 2); });
      });
      for (var w = 0; w < 3; w++) {
        kc.globalAlpha = workers[w] ? 1 : 0.4; kc.strokeStyle = '#38bdf8'; kc.lineWidth = 3; kc.fillStyle = '#0f1a38'; shape(1030, y[w] - 42, 156, 84); kc.fill(); kc.stroke(); kc.fillStyle = '#e7eef8'; kc.fillText(workers[w] ? 'Worker ' + (w + 1) : 'Off', 1108, y[w] + 2); kc.globalAlpha = 1; clock[w] += dt;
        if (workers[w] && clock[w] > 0.7) for (var t = 0; t < 3; t++) { var p = (turn[w] + t) % 3, first = lanes[p][0]; if (owner(p) === w && first && first.x > 840) { orders.splice(orders.indexOf(first), 1); done++; clock[w] = 0; turn[w] = p + 1; break; } }
      }
      kc.fillStyle = '#9aa8bd'; kc.fillText('Orders', 66, 240); var s = 'Placed ' + made + ', delivered ' + done + ', waiting ' + (made - done) + (workers.indexOf(true) < 0 ? '. Every worker is off, so the orders wait safely.' : ''); if (s !== shown) { shown = s; $('kout').textContent = s; }
    } };
  },
  /* ---------- Signal: letters to bits to Manchester code ---------- */
  signal: function () {
    var c = $('wave').getContext('2d'), sig = $('sig');
    function draw() {
      var bits = '', t = (sig.value || 'hello').slice(0, 4), i, step = 1200 / 32, hi = 130, lo = 230, x = 0; for (i = 0; i < t.length; i++) bits += ('0000000' + (t.charCodeAt(i) & 255).toString(2)).slice(-8);
      c.clearRect(0, 0, 1200, 300); c.fillStyle = '#e7eef8'; c.textAlign = 'center'; c.font = '600 36px Inter, Arial'; for (i = 0; i < t.length; i++) c.fillText(t[i], (i * 8 + 4) * step, 34);
      c.font = '500 24px Inter, Arial'; c.fillStyle = '#9aa8bd'; for (i = 0; i < bits.length; i++) c.fillText(bits[i], (i + 0.5) * step, 84);
      c.strokeStyle = '#38bdf8'; c.lineWidth = 6; c.lineJoin = 'round'; c.beginPath();
      for (i = 0; i < bits.length; i++) { var a = bits[i] === '1' ? lo : hi, b = bits[i] === '1' ? hi : lo; if (i) c.lineTo(x, a); else c.moveTo(x, a); c.lineTo(x + step / 2, a); c.lineTo(x + step / 2, b); c.lineTo(x + step, b); x += step; } c.stroke();
    }
    sig.addEventListener('input', draw); draw();
  }
  };
  /* ---------- Small parts shared by the larger tools ---------- */
  function h(sel, at) {
    var m = sel.split('.'), e = document.createElement(m[0] || 'div'), kids = [].slice.call(arguments, 2); if (m[1]) e.className = m.slice(1).join(' ');
    for (var k in at || {}) { var v = at[k]; if (v === undefined || v === false || v === null) continue; if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else if (k === 'value' || k === 'checked') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
    (function add(a) { a.forEach(function (c) { if (Array.isArray(c)) add(c); else if (c !== undefined && c !== null && c !== false) e.append(c); }); })(kids); return e;
  }
  function icon(n) { var s = h('span.ic', { html: '<svg class="i" aria-hidden="true"><use href="#i-' + n + '"/></svg>' }); return s.firstChild; }
  function btn(t, on, cls, ic) { return h('button.' + (cls || 'btn'), { type: 'button', onclick: on }, ic && icon(ic), h('span', {}, t)); }
  function seg(labels, pick, on, label) {
    var e = h('div.who', { role: 'group', 'aria-label': label || 'Choose one' }), bs = labels.map(function (t, i) { return h('button', { type: 'button', 'aria-pressed': String(i === pick), onclick: function () { press(bs, i); on(i); } }, t); });
    e.style.gridTemplateColumns = 'repeat(' + labels.length + ',minmax(0,1fr))'; e.append.apply(e, bs); e.set = function (i) { press(bs, i); }; return e;
  }
  function slide(label, lo, hi, val, on, step) { var o = h('output', {}, ''), i = h('input', { type: 'range', min: lo, max: hi, step: step || 1, value: val, 'aria-label': label, oninput: function () { o.textContent = on(+i.value); } }); o.textContent = on(+i.value, true); var e = h('div.slide', {}, h('span', {}, label), i, o); e.input = i; return e; }
  function sw(label, on, fn) { var b = h('button.tog', { type: 'button', role: 'switch', 'aria-checked': String(on), onclick: function () { on = !on; b.setAttribute('aria-checked', String(on)); fn(on); } }, h('i'), label); return b; }
  /* colours for code: comments, text, keywords and numbers */
  var words = { py: /(#[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\b(def|return|if|elif|else|for|while|in|not|and|or|import|from|as|class|try|except|finally|raise|with|lambda|pass|break|continue|yield|True|False|None|is|global|print|len|range)\b|\b(\d+(?:\.\d+)?)\b/g,
    sql: /(--[^\n]*)|('(?:''|[^'\n])*')|\b(select|from|where|and|or|not|in|like|between|order|by|group|having|join|left|right|inner|outer|on|as|asc|desc|limit|offset|distinct|union|all|insert|into|values|update|set|delete|create|table|is|null|case|when|then|else|end|with|over|partition|exists|count|sum|avg|min|max|round|coalesce)\b|\b(\d+(?:\.\d+)?)\b/gi,
    java: /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\b(public|private|protected|static|final|abstract|class|interface|extends|implements|new|return|if|else|for|while|do|switch|case|break|continue|try|catch|finally|throw|throws|void|int|long|double|float|boolean|char|String|true|false|null|this|super|import|package|const|let|var|function|def|in|while)\b|\b(\d+(?:\.\d+)?)\b/g,
    html: /(&lt;!--[\s\S]*?--&gt;)|("[^"\n]*")|(&lt;\/?[a-zA-Z!][\w-]*|\/?&gt;)|(\s[a-zA-Z-]+(?==))/g, css: /(\/\*[\s\S]*?\*\/)|("[^"\n]*"|'[^'\n]*')|([a-z-]+(?=\s*:[^:]))|(#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|%|fr|s|vw|vh|deg)?)/g,
    uml: /(\/\/[^\n]*)|("[^"\n]*")|\b(class|abstract|interface|extends|implements)\b|(\s--\s|\so--\s|\s\*--\s)/g };
  function colour(t, lang) { t = t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); return words[lang] ? t.replace(words[lang], function (m, a, b, c, d) { return '<b class="c' + (a ? 1 : b ? 2 : c ? 3 : 4) + '">' + m + '</b>'; }) : t; }
  /* a small code editor: numbers, colours, Tab to indent, and Escape then Tab to leave */
  function editor(o) {
    var ln = h('div.ln', { 'aria-hidden': 'true' }), pre = h('pre', { 'aria-hidden': 'true' }), free = false, ta = h('textarea', { spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', 'aria-label': o.label, wrap: 'off' }), e = h('div.ed', {}, pre, ta, ln);
    function draw() { var t = ta.value, n = t.split('\n').length, s = ''; for (var i = 1; i <= n; i++) s += i + '\n'; ln.textContent = s; pre.innerHTML = (e.lines ? e.lines(t) : colour(t, o.lang)) + '\n'; move(); }
    function move() { pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; ln.style.transform = 'translateY(' + -ta.scrollTop + 'px)'; }
    function put(t) { var a = ta.selectionStart; ta.setRangeText(t, a, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
    ta.addEventListener('input', function () { draw(); if (o.on) o.on(ta.value); }); ta.addEventListener('scroll', move); ta.addEventListener('blur', function () { free = false; });
    ta.addEventListener('keydown', function (k) {
      if (k.key === 'Escape' && !free) { free = true; k.preventDefault(); k.stopPropagation(); return; }
      if ((k.ctrlKey || k.metaKey) && k.key === 'Enter' && o.run) { k.preventDefault(); return o.run(); }
      if (k.key === 'Tab' && !free && !k.shiftKey) { k.preventDefault(); put(o.lang === 'py' || o.lang === 'java' ? '    ' : '  '); }
      if (k.key === 'Enter' && !k.ctrlKey && !k.metaKey) { var line = ta.value.slice(0, ta.selectionStart).split('\n').pop(), pad = /^\s*/.exec(line)[0]; if (o.lang === 'py' && /:\s*$/.test(line)) pad += '    '; if (pad) { k.preventDefault(); put('\n' + pad); } }
      if (k.key !== 'Tab' && k.key !== 'Escape') free = false;
    });
    e.get = function () { return ta.value; }; e.set = function (t) { ta.value = t; ta.scrollTop = 0; draw(); }; e.draw = draw; e.input = ta; e.set(o.text || ''); return e;
  }
  site.ui = {
    h: h, icon: icon, btn: btn, seg: seg, slide: slide, sw: sw, editor: editor, colour: colour, shuffle: shuffle, box: box,
    room: function (name, cls) { var r = h('div.kit' + (cls ? '.' + cls : ''), { 'data-kit': name }); box.appendChild(r); return r; },
    load: function (k, other) { try { var v = JSON.parse(localStorage.getItem(k)); return v === null ? other : v; } catch (e) { return other; } }, save: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    file: function (name, text, type) { var a = h('a', { download: name }); a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' })); box.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }
  };
  site.tool = open;
  var link = /[?&]tool=(\w+)/.exec(location.search), nth = /[?&]n=(\w+)/.exec(location.search); if (link && names[link[1]]) setTimeout(function () { open(link[1], nth ? nth[1] : undefined); }, 500);
})();
