/* QuickBasket on this page: a working copy of the grocery app, made for this site. The shop, the carts, the prices, the forecast and the
   delivery all run here in the browser. The other shoppers are automatic. */
(function () {
  'use strict';
  var doc = document, root = doc.getElementById('qb'); if (!root) return;
  var still = doc.documentElement.classList.contains('still');
  function ic(n) { return '<svg class="i" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
  function el(q, e) { return (e || root).querySelector(q); }
  function rs(v) { return '₹' + (Math.round(v * 100) / 100).toLocaleString('en-IN'); }
  function any(l) { return l[Math.floor(Math.random() * l.length)]; }

  /* ---------- the shop: name, size, price, group, stock at opening, how popular */
  var P = {}, L = [['milk', 'Toned Milk', '1 litre', 54, 'Dairy & Eggs', 9, 10], ['banana', 'Banana (Robusta)', '1 kg', 45, 'Fruits', 14, 6], ['tomato', 'Local Tomato', '1 kg', 40, 'Vegetables', 16, 7], ['bread', 'White Bread', '400 g', 40, 'Bakery', 8, 7], ['eggs', 'Eggs', 'Pack of 6', 48, 'Dairy & Eggs', 11, 6], ['onion', 'Red Onion', '1 kg', 45, 'Vegetables', 18, 5],
    ['apple', 'Shimla Apple', '1 kg', 120, 'Fruits', 12, 3], ['curd', 'Fresh Curd', '500 g', 25, 'Dairy & Eggs', 10, 5], ['paneer', 'Paneer', '200 g', 95, 'Dairy & Eggs', 9, 3], ['carrot', 'Carrot', '500 g', 50, 'Vegetables', 13, 3], ['orange', 'Nagpur Orange', '1 kg', 80, 'Fruits', 12, 3], ['juice', 'Orange Juice', '1 litre', 120, 'Beverages', 10, 2],
    ['butter', 'Salted Butter', '100 g', 58, 'Dairy & Eggs', 12, 3], ['cookies', 'Choco Chip Cookies', '150 g', 40, 'Snacks', 15, 4], ['capsicum', 'Red Capsicum', '250 g', 60, 'Vegetables', 9, 2], ['papaya', 'Papaya', '1 piece', 55, 'Fruits', 8, 2], ['choco', 'Dark Chocolate', '100 g', 85, 'Snacks', 14, 3], ['cucumber', 'Cucumber', '500 g', 30, 'Vegetables', 12, 3],
    ['water', 'Drinking Water', '1 litre', 20, 'Beverages', 24, 4], ['cabbage', 'Cabbage', '1 piece', 35, 'Vegetables', 9, 2], ['strawberry', 'Strawberry', '200 g', 99, 'Fruits', 7, 2], ['garlic', 'Garlic', '200 g', 45, 'Vegetables', 11, 2], ['ginger', 'Ginger', '200 g', 30, 'Vegetables', 12, 2], ['brinjal', 'Long Brinjal', '500 g', 40, 'Vegetables', 10, 2]];
  var CATS = ['All', 'Fruits', 'Vegetables', 'Dairy & Eggs', 'Snacks', 'Beverages', 'Bakery'];
  /* streets of Davanagere on the map, from the store to the door, and the way round a jam on Shamanur Road */
  var WAY = [[267, 228], [300, 221], [313, 218], [333, 300], [343, 340], [350, 373], [400, 358], [450, 347], [500, 333], [525, 327], [560, 317], [560, 367], [571, 420], [570, 453], [566, 473], [572, 491], [633, 490], [683, 489]], TURN = 2;
  var ROUND = [[313, 218], [333, 210], [367, 202], [433, 185], [487, 173], [497, 203], [517, 280], [525, 323], [547, 403], [565, 473], [572, 491], [633, 490], [683, 489]], MAP = [880, 660];

  var on = true, jam = false, minute, sales, orders, fails, no, feed, cart, shown, people, screen, ride, cat = 'All', q = '', sale = null, tick = 0, last = 0, live = false, spawn = 0, dirty = true;
  function open() {
    L.forEach(function (r) { P[r[0]] = { id: r[0], name: r[1], unit: r[2], base: r[3], price: r[3], cat: r[4], stock: r[5], full: r[5], love: r[6], held: 0, adds: [], empty: 0 }; });
    minute = 18 * 60 + 40; sales = 0; orders = 0; fails = 0; no = 1041; feed = []; cart = {}; people = []; ride = null; sale = null; spawn = 0; look();
  }
  /* what the customer's phone last heard: always up to date with event streaming, and as old as the last refresh without it */
  function look() { shown = {}; L.forEach(function (r) { var p = P[r[0]]; shown[r[0]] = { stock: p.stock, price: p.price }; }); }
  function clock(m) { m = Math.floor(m) % 1440; var h = Math.floor(m / 60), k = h % 12 || 12; return k + ':' + ('0' + m % 60).slice(-2) + (h < 12 ? ' AM' : ' PM'); }
  function say(kind, text) { feed.unshift([kind, text, clock(minute)]); if (feed.length > 40) feed.pop(); dirty = true; }

  /* ---------- stock, prices and carts */
  function prices(p) {
    if (!on) return;
    if (p.stock < 5 && p.price === p.base) { p.price = Math.round(p.base * 1.1); say('price', p.name + ' is running low. Price now ' + rs(p.price)); }
    else if (p.stock >= 5 && p.price !== p.base) { p.price = p.base; say('price', p.name + ' is back in stock. Price back to ' + rs(p.base)); }
  }
  function take(p, who, c) {
    if (on) { if (p.stock < 1) return false; p.stock--; p.held++; } c[p.id] = (c[p.id] || 0) + 1; p.adds.push(minute);
    if (on) { say('cart', who + ' added ' + p.name + '. ' + (p.stock ? p.stock + ' left' : 'That was the last one')); prices(p); } dirty = true; return true;
  }
  function leave(p, who, c) { if (!c[p.id]) return; if (--c[p.id] < 1) delete c[p.id]; if (on) { p.stock++; p.held--; say('cart', who + ' put ' + p.name + ' back. ' + p.stock + ' left'); prices(p); } dirty = true; }
  function total(c) { var t = 0; Object.keys(c).forEach(function (k) { t += P[k].price * c[k]; }); return t; }
  function pay(c, who) {
    var ids = Object.keys(c), short = !on && ids.filter(function (k) { return P[k].stock < c[k]; })[0];
    if (short) { fails++; say('fail', who + ' could not pay. ' + P[short].name + ' had just sold out'); return { no: P[short] }; }
    var t = total(c), n = 0; ids.forEach(function (k) { n += c[k]; if (on) P[k].held -= c[k]; else P[k].stock -= c[k]; }); t += t < 99 ? 25 : 0; orders++; sales += t; no++;
    say('order', 'Order ' + no + ' is paid, ' + rs(t) + ' for ' + n + (n > 1 ? ' items' : ' item')); return { id: no, sum: t, n: n };
  }
  /* minutes until a product runs out, from how often it went into carts in the last ten minutes */
  function left(p) { p.adds = p.adds.filter(function (m) { return m > minute - 10; }); if (p.stock < 1) return 0; return p.adds.length > 1 ? Math.max(1, Math.ceil(p.stock / (p.adds.length / 10))) : 999; }

  /* ---------- the other shoppers */
  var names = ['Kavya', 'Rahul', 'Priya', 'Arjun', 'Sneha', 'Vikram', 'Divya', 'Kiran', 'Meghana', 'Naveen', 'Pooja', 'Suresh', 'Anjali', 'Harish', 'Lakshmi', 'Manoj'];
  function love() { var s = 0, r; L.forEach(function (x) { s += x[6]; }); r = Math.random() * s; for (var i = 0; i < L.length; i++) { r -= L[i][6]; if (r <= 0) return P[L[i][0]]; } return P.milk; }
  function crowd(dt) {
    spawn -= dt; if (spawn <= 0 && people.length < 6) { spawn = 1.5 + Math.random() * 1.6; people.push({ who: any(names), c: {}, want: 1 + Math.floor(Math.random() * 3), next: 0.4 }); }
    people = people.filter(function (s) {
      s.next -= dt; if (s.next > 0) return true; s.next = 1.1 + Math.random() * 1.7;
      if (s.want-- > 0) { take(love(), s.who, s.c); return true; }
      if (!Object.keys(s.c).length) return false; if (Math.random() < 0.14) { Object.keys(s.c).forEach(function (k) { while (s.c[k]) leave(P[k], s.who, s.c); }); return false; } pay(s.c, s.who); return false;
    });
    L.forEach(function (r) { var p = P[r[0]]; if (p.stock < 1 && !(sale && p.id === 'milk')) { p.empty += dt; if (p.empty > 16) fill(p, true); } else p.empty = 0; });
  }
  function fill(p, van) { p.empty = 0; p.stock += 20; say('stock', van ? 'The van brought 20 more of ' + p.name : 'You added 20 of ' + p.name); prices(p); if (!on) dirty = true; }

  /* ---------- thirty people want the last six bottles of milk */
  function flash() {
    if (sale && !sale.done) return; var p = P.milk; people = []; p.held = cart.milk && on ? cart.milk : 0; p.stock = 6; p.adds = []; if (on) prices(p); else look();
    sale = { t: 0, done: false, who: [] }; for (var i = 0; i < 30; i++) sale.who.push({ in: 0.5 + Math.random() * 2.6, out: 4.2 + Math.random() * 2.6, s: '', c: {} });
    say('order', 'Flash sale: 6 bottles of milk, 30 shoppers'); el('.qb-sale').hidden = false; el('.qb-sale').scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); dirty = true;
  }
  function selling(dt) {
    var s = sale, p = P.milk; s.t += dt; s.who.forEach(function (w, i) {
      if (!w.s && s.t >= w.in) w.s = take(p, 'Shopper ' + (i + 1), w.c) ? 'cart' : 'told';
      else if (w.s === 'cart' && s.t >= w.out) w.s = pay(w.c, 'Shopper ' + (i + 1)).no ? 'fail' : 'paid';
    }); if (s.t > 7) { s.done = true; spawn = 2; } dirty = true;
  }

  /* ---------- the ride */
  function lengths(w) { var d = [0]; for (var i = 1; i < w.length; i++) d.push(d[i - 1] + Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1])); return d; }
  function where(w, d, s) { for (var i = 1; i < w.length; i++) if (s <= d[i]) { var k = (s - d[i - 1]) / (d[i] - d[i - 1]); return [w[i - 1][0] + (w[i][0] - w[i - 1][0]) * k, w[i - 1][1] + (w[i][1] - w[i - 1][1]) * k]; } return w[w.length - 1]; }
  function start(order) { ride = { order: order, w: WAY, d: lengths(WAY), s: 0, pack: 3.2, stage: 0, at: WAY[0], told: false, round: false }; if (jam) turn(); }
  function turn() {
    var r = ride; if (!r || r.round || r.stage > 2) return; var d = r.d, jamAt = d[6]; if (r.s > jamAt) return;
    if (!on) { if (!r.told) { r.told = true; say('ride', 'Order ' + r.order.id + ' is stuck on Shamanur Road'); } return; }
    r.round = true; var w = r.s <= d[TURN] ? WAY.slice(0, TURN).concat(ROUND) : null, s = r.s;
    if (!w) { var back = [r.at]; for (var i = WAY.length - 1; i >= TURN; i--) if (d[i] < r.s) back.push(WAY[i]); w = back.concat(ROUND.slice(1)); s = 0; }
    r.w = w; r.d = lengths(w); r.s = s; say('ride', 'Jam on Shamanur Road. Order ' + r.order.id + ' goes round by Church Road'); draw(true);
  }
  function riding(dt) {
    var r = ride; if (!r || r.stage === 3) return;
    if (r.pack > 0) { r.pack -= dt; if (r.pack <= 0) { r.stage = 2; say('ride', 'Order ' + r.order.id + ' has left the store'); } else if (r.pack < 1.8 && r.stage < 1) { r.stage = 1; dirty = true; } return; }
    var v = 34; if (jam && !r.round && r.s > r.d[5] && r.s < r.d[9]) v = 5; r.s += v * dt; r.at = where(r.w, r.d, r.s);
    if (r.s >= r.d[r.d.length - 1]) { r.stage = 3; say('ride', 'Order ' + r.order.id + ' is delivered'); } dirty = true;
  }
  function eta() { var r = ride, rest = r.d[r.d.length - 1] - r.s, m = rest / 34 * 0.42 + Math.max(0, r.pack) * 0.4; if (jam && !r.round && r.s < r.d[9]) m += (r.d[9] - Math.max(r.s, r.d[5])) / 5 * 0.12; return Math.max(1, Math.ceil(m)); }

  /* ---------- what is on the page */
  root.innerHTML = '<div class="qb-tabs who3 pair" role="group" aria-label="Which screen"><button type="button" aria-pressed="true">Customer’s phone</button><button type="button" aria-pressed="false">Owner’s screen</button></div>' +
    '<div class="qb-stage"><div class="qb-phone"><div class="qb-scr"><div class="qb-bar"><b></b><i></i><span>' + ic('signal') + ic('wifi') + ic('battery-three-quarters') + '</span></div>' +
    '<section class="qb-home"><div class="qb-h"><div><strong>Quick<em>Basket</em></strong><small>' + ic('location-dot') + 'Davanagere, in 10 minutes</small></div><button type="button" class="qb-ref" hidden>Refresh</button></div><label class="qb-q">' + ic('magnifying-glass') + '<input type="search" placeholder="Search for milk, bananas, bread" aria-label="Search the shop" autocomplete="off"></label>' +
    '<div class="qb-cats">' + CATS.map(function (c, i) { return '<button type="button" aria-pressed="' + !i + '">' + c.replace('&', '&amp;') + '</button>'; }).join('') + '</div><div class="qb-grid"></div><p class="qb-none" hidden>Nothing found. Try “milk” or “tomato”.</p></section>' +
    '<section class="qb-cart" hidden><div class="qb-h2"><button type="button" class="qb-back" aria-label="Back to the shop">' + ic('arrow-left') + '</button><strong>Your cart</strong></div><div class="qb-lines"></div><dl class="qb-bill"></dl><p class="qb-pay">' + ic('money-bill-wave') + 'Cash on delivery</p><button type="button" class="qb-go">Place order</button></section>' +
    '<section class="qb-track" hidden><div class="qb-map"><div class="qb-land"></div></div><div class="qb-sheet"><p class="qb-eta"></p><ol></ol><p class="qb-sum"></p><button type="button" class="qb-more">Shop again</button></div></section>' +
    '<button type="button" class="qb-pill" hidden></button><p class="qb-toast" role="status" hidden></p></div></div>' +
    '<div class="qb-desk"><div class="qb-top"><strong>Quick<em>Basket</em></strong><span>Owner’s screen</span><time></time></div>' +
    '<div class="qb-ctl"><button type="button" class="qb-tog" data-t="on" role="switch" aria-checked="true"><i></i>Event streaming</button><button type="button" class="qb-tog" data-t="jam" role="switch" aria-checked="false"><i></i>Traffic jam</button><button type="button" class="qb-flash">' + ic('bolt') + 'Run a flash sale</button></div>' +
    '<ul class="qb-kpi"><li><span>Orders</span><b></b></li><li><span>Sales</span><b></b></li><li><span>Held in carts</span><b></b></li><li><span>Failed at payment</span><b></b></li></ul>' +
    '<div class="qb-sale" hidden><p class="qb-st"></p><ul></ul><p class="qb-key"><span class="cart">In a cart</span><span class="paid">Paid</span><span class="told">Told it is sold out</span><span class="fail">Failed at payment</span></p><button type="button" aria-label="Close the flash sale">' + ic('xmark') + '</button></div>' +
    '<div class="qb-cols"><div class="qb-stock"><h4>Stock <small>First to run out at the top</small></h4><div class="qb-tab" tabindex="0" role="region" aria-label="Stock of every product"><table><thead><tr><th>Product</th><th>Stock</th><th>Held</th><th>Lasts</th><th><span class="sr">Add stock</span></th></tr></thead><tbody></tbody></table></div></div>' +
    '<div class="qb-side"><div class="qb-feed"><h4>Live events</h4><ul aria-live="off"></ul></div><div class="qb-fleet"><h4>Delivery <small></small></h4><div class="qb-map2"><div class="qb-land"></div></div></div></div></div></div></div>';
  var grid = el('.qb-grid'), body = el('tbody'), pill = el('.qb-pill'), lands = [].slice.call(root.querySelectorAll('.qb-land')), refs = {}, rows = {};
  L.forEach(function (r) {
    var d = doc.createElement('article'); d.innerHTML = '<div class="qb-pic"><img src="film-g-' + r[0] + '.webp" width="300" height="300" alt="" loading="lazy" decoding="async"><span class="qb-tag" hidden></span></div><p class="qb-nm">' + r[1] + '</p><p>' + r[2] + '</p><div class="qb-buy"><span><b></b><s hidden></s></span><button type="button" class="qb-add" aria-label="Add ' + r[1] + '">ADD</button><span class="qb-step" hidden><button type="button" data-m="-1" aria-label="One less">−</button><b></b><button type="button" data-m="1" aria-label="One more">+</button></span></div>';
    grid.appendChild(d); refs[r[0]] = { d: d, tag: el('.qb-tag', d), price: el('.qb-buy b', d), was: el('.qb-buy s', d), add: el('.qb-add', d), step: el('.qb-step', d), n: el('.qb-step b', d) };
    el('.qb-add', d).addEventListener('click', function () { mine(r[0], 1); }); [].forEach.call(d.querySelectorAll('[data-m]'), function (b) { b.addEventListener('click', function () { mine(r[0], +b.dataset.m); }); });
    var t = doc.createElement('tr'); t.innerHTML = '<th><img src="film-g-' + r[0] + '.webp" width="300" height="300" alt="" loading="lazy" decoding="async"><span>' + r[1] + '<small></small></span></th><td class="qb-lv"><b></b><i><s></s></i></td><td></td><td></td><td><button type="button" aria-label="Add 20 of ' + r[1] + '">+20</button></td>';
    body.appendChild(t); rows[r[0]] = { t: t, small: el('small', t), n: el('.qb-lv b', t), bar: el('s', t), held: t.children[2], out: t.children[3] }; el('button', t).addEventListener('click', function () { fill(P[r[0]]); paint(); });
  });
  lands.forEach(function (m) { m.innerHTML = '<svg viewBox="0 0 880 660" aria-hidden="true"><path class="r0"/><path class="r1"/><path class="jam" d="M400 358 450 347 500 333 525 327"/></svg><span class="pin2 st">' + ic('store') + '</span><span class="pin2 hm">' + ic('house') + '</span><span class="pin2 rd">' + ic('motorcycle') + '</span>'; });
  function pin(m, k, p) { var e = el(k, m); e.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px) translate(-50%,-50%) scale(var(--k))'; }
  function line(w) { return 'M' + w.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' '); }
  function draw(whole) {
    var r = ride; root.classList.toggle('jammed', jam); lands.forEach(function (m, i) {
      if (whole) { pin(m, '.st', WAY[0]); pin(m, '.hm', WAY[WAY.length - 1]); el('.r0', m).setAttribute('d', r ? line(r.w) : ''); }
      el('.rd', m).hidden = !r; el('.r1', m).setAttribute('d', ''); if (r) { pin(m, '.rd', r.at); var w = []; r.w.forEach(function (p, k) { if (r.d[k] < r.s) w.push(p); }); w.push(r.at); el('.r1', m).setAttribute('d', line(w)); }
      var box = m.parentNode, W = box.clientWidth, H = box.clientHeight, k = i ? Math.max(0.42, Math.min(W / 480, H / 372)) : Math.max(1, W / 380), c = i || !r ? [475, 338] : r.stage === 3 ? WAY[WAY.length - 1] : r.at, x = Math.max(W - MAP[0] * k, Math.min(0, W / 2 - c[0] * k)), y = Math.max(H - MAP[1] * k, Math.min(0, H / 2 - c[1] * k)); m.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + k.toFixed(3) + ')'; m.style.setProperty('--k', 1 / k);
    });
  }

  /* ---------- the customer */
  function toast(t, bad) { var o = el('.qb-toast'); clearTimeout(o.w); o.textContent = t; o.className = 'qb-toast' + (bad ? ' bad' : ''); o.hidden = true; void o.offsetWidth; o.hidden = false; o.w = setTimeout(function () { o.hidden = true; }, 3400); }
  function mine(id, by) {
    var p = P[id]; if (by > 0) { if (!take(p, 'You', cart)) toast(p.name + ' has just sold out', true); } else leave(p, 'You', cart);
    if (screen === 'cart' && !Object.keys(cart).length) show('home'); else paint();
  }
  function show(s) { screen = s; ['home', 'cart', 'track'].forEach(function (k) { el('.qb-' + k).hidden = k !== s; }); if (s === 'track') draw(true); dirty = true; paint(); }
  function find() { var n = 0, k = q.trim().toLowerCase(); L.forEach(function (r) { var ok = (cat === 'All' || cat === r[4]) && (!k || (r[1] + ' ' + r[4]).toLowerCase().indexOf(k) >= 0); refs[r[0]].d.hidden = !ok; if (ok) n++; }); el('.qb-none').hidden = n > 0; }
  el('.qb-q input').addEventListener('input', function () { q = this.value; if (q && cat !== 'All') pickCat('All'); find(); });
  function pickCat(c) { cat = c; [].forEach.call(root.querySelectorAll('.qb-cats button'), function (b, i) { b.setAttribute('aria-pressed', CATS[i] === c); }); find(); el('.qb-scr').scrollTop = 0; }
  [].forEach.call(root.querySelectorAll('.qb-cats button'), function (b, i) { b.addEventListener('click', function () { pickCat(CATS[i]); }); });
  pill.addEventListener('click', function () { show('cart'); }); el('.qb-back').addEventListener('click', function () { show('home'); }); el('.qb-more').addEventListener('click', function () { show('home'); });
  el('.qb-ref').addEventListener('click', function () { look(); toast('Stock and prices are up to date'); paint(); });
  el('.qb-go').addEventListener('click', function () { var r = pay(cart, 'You'); if (r.no) { toast('Order failed. Someone else bought the last ' + r.no.name, true); delete cart[r.no.id]; look(); if (!Object.keys(cart).length) show('home'); else paint(); return; } cart = {}; start(r); show('track'); });
  el('.qb-lines').addEventListener('click', function (e) { var b = e.target.closest('[data-id]'); if (b) mine(b.dataset.id, +b.dataset.m); });

  /* ---------- the owner */
  [].forEach.call(root.querySelectorAll('.qb-tog'), function (b) { b.addEventListener('click', function () {
    if (b.dataset.t === 'jam') { jam = !jam; b.setAttribute('aria-checked', jam); if (jam) { say('ride', 'Traffic jam on Shamanur Road'); turn(); } else say('ride', 'Shamanur Road is clear again'); draw(true); return paint(); }
    on = !on; b.setAttribute('aria-checked', on); root.classList.toggle('qb-off', !on); open(); el('.qb-sale').hidden = true; el('.qb-ref').hidden = on; show('home'); draw(true);
    say(on ? 'stock' : 'fail', on ? 'Event streaming is on. Every change reaches everyone at once' : 'Event streaming is off. The shop hears about a sale only when someone pays'); toast(on ? 'The shop has opened again, with live stock' : 'The shop has opened again, without live stock'); paint();
  }); });
  el('.qb-flash').addEventListener('click', flash); el('.qb-sale button').addEventListener('click', function () { if (sale) sale.done = true; el('.qb-sale').hidden = true; });
  [].forEach.call(root.querySelectorAll('.qb-tabs button'), function (b, i, l) { b.addEventListener('click', function () { [].forEach.call(l, function (x) { x.setAttribute('aria-pressed', x === b); }); root.classList.toggle('desk', i === 1); draw(true); }); });

  function put(e, t) { if (e.textContent !== t) e.textContent = t; }
  function paint() {
    dirty = false; if (on) look(); var n = 0, held = 0, t = 0;
    L.forEach(function (r) {
      var p = P[r[0]], s = shown[r[0]], f = refs[r[0]], c = cart[r[0]] || 0, w = rows[r[0]], up = s.price > p.base, none = s.stock < 1 && !c, m = left(p); n += c; held += p.held; t += p.price * c;
      put(f.price, rs(s.price)); f.was.hidden = !up; put(f.was, rs(p.base)); f.tag.hidden = !(none || up || s.stock < 5); put(f.tag, none ? 'Sold out' : s.stock < 5 ? 'Only ' + s.stock + ' left' : ''); f.tag.className = 'qb-tag' + (none ? ' out' : ''); f.d.classList.toggle('gone', none);
      f.add.hidden = c > 0; f.add.disabled = none; f.step.hidden = !c; put(f.n, String(c));
      put(w.n, String(p.stock)); w.bar.style.transform = 'scaleX(' + Math.min(1, p.stock / 24) + ')'; w.t.className = p.stock < 1 ? 'zero' : p.stock < 5 ? m < 999 ? 'low soon' : 'low' : ''; put(w.held, p.held ? String(p.held) : ''); put(w.out, p.stock < 1 ? 'Sold out' : m < 999 ? m + ' min' : 'Long'); put(w.small, rs(p.price)); w.left = m; w.small.className = p.price > p.base ? 'hi' : '';
    });
    pill.hidden = !(n && screen === 'home'); if (n) pill.innerHTML = '<span>' + n + (n > 1 ? ' items' : ' item') + '<b>' + rs(t) + '</b></span><span>View cart' + ic('arrow-right') + '</span>';
    if (screen === 'cart') {
      el('.qb-lines').innerHTML = Object.keys(cart).map(function (k) { var p = P[k]; return '<div><img src="film-g-' + k + '.webp" width="300" height="300" alt=""><span>' + p.name + '<small>' + p.unit + '</small></span><span class="qb-step"><button type="button" data-id="' + k + '" data-m="-1" aria-label="One less ' + p.name + '">−</button><b>' + cart[k] + '</b><button type="button" data-id="' + k + '" data-m="1" aria-label="One more ' + p.name + '">+</button></span><b>' + rs(p.price * cart[k]) + '</b></div>'; }).join('');
      el('.qb-bill').innerHTML = '<div><dt>Items</dt><dd>' + rs(t) + '</dd></div><div><dt>Delivery' + (t < 99 ? '<small>Free from ₹99</small>' : '') + '</dt><dd>' + (t < 99 ? rs(25) : 'Free') + '</dd></div><div class="all"><dt>To pay</dt><dd>' + rs(t + (t < 99 ? 25 : 0)) + '</dd></div>';
    }
    if (screen === 'track' && ride) {
      var g = ride.stage; put(el('.qb-eta'), g === 3 ? 'Delivered' : 'Arriving in ' + eta() + ' min'); el('.qb-sheet ol').innerHTML = [['Order placed', 'clock'], ['Packed', 'box'], [ride.round ? 'On the way, round the jam' : jam && !on && g === 2 ? 'Stuck in traffic' : 'On the way', 'motorcycle'], ['Delivered', 'house']].map(function (x, i) { return '<li class="' + (i < g || g === 3 ? 'ok' : i === g ? 'now' : '') + '">' + ic(i < g || g === 3 ? 'check' : x[1]) + x[0] + '</li>'; }).join(''); put(el('.qb-sum'), 'Order ' + ride.order.id + ', ' + ride.order.n + (ride.order.n > 1 ? ' items' : ' item') + ', ' + rs(ride.order.sum));
    }
    var k = el('.qb-kpi').children; put(k[0].lastChild, String(orders)); put(k[1].lastChild, rs(sales)); put(k[2].lastChild, String(held)); put(k[3].lastChild, String(fails)); k[3].className = fails ? 'bad' : '';
    el('.qb-feed ul').innerHTML = feed.slice(0, 14).map(function (f) { return '<li class="' + f[0] + '"><time>' + f[2] + '</time><span>' + f[1] + '</span></li>'; }).join('');
    put(el('.qb-fleet small'), !ride ? 'Place an order to see the ride' : ride.stage === 3 ? 'Order ' + ride.order.id + ' delivered' : 'Order ' + ride.order.id + ', ' + eta() + ' min');
    if (sale) {
      var c = { cart: 0, paid: 0, told: 0, fail: 0 }; sale.who.forEach(function (w) { if (w.s) c[w.s]++; }); var u = el('.qb-sale ul'); if (u.children.length !== 30) u.innerHTML = Array(31).join('<li>' + ic('user') + '</li>'); sale.who.forEach(function (w, i) { u.children[i].className = w.s; });
      put(el('.qb-st'), !sale.done ? 'Six bottles of milk are left, and 30 people want one.' : on ? c.paid + ' bottles, ' + c.paid + ' orders. The other ' + c.told + ' people were told before they paid.' : 'All 30 had milk in the cart. ' + c.paid + ' got it, and ' + c.fail + ' were turned away while paying.');
    }
  }
  /* the table is put in order now and then, but not while someone points at it */
  function sort() { if (el('.qb-tab').matches(':hover') || el('.qb-tab').contains(doc.activeElement)) return; L.map(function (r) { return r[0]; }).sort(function (a, b) { return (P[a].stock < 1 ? 0 : rows[a].left * 100 + P[a].stock) - (P[b].stock < 1 ? 0 : rows[b].left * 100 + P[b].stock); }).forEach(function (k, i) { if (body.children[i] !== rows[k].t) body.insertBefore(rows[k].t, body.children[i]); }); }

  /* ---------- one clock for everything: about half a minute in the shop for each second here */
  var beat = 0, order = 0;
  function step(now) {
    tick = 0; if (!live) return; var dt = Math.min(0.1, (now - last) / 1000); last = now; minute += dt * 0.42; if (sale && !sale.done) selling(dt); else crowd(dt); riding(dt); if (ride && ride.stage > 1 && ride.stage < 3) draw(false);
    beat += dt; order += dt; if (dirty && beat > 0.12) { beat = 0; paint(); } if (order > 4) { order = 0; sort(); } var c = clock(minute); if (step.c !== c) { step.c = c; put(el('.qb-top time'), c); put(el('.qb-bar b'), c.replace(/ [AP]M/, '')); } tick = requestAnimationFrame(step);
  }
  function wake(v) { live = v && !doc.hidden && !doc.querySelector('dialog[open]'); if (live && !tick) { last = performance.now(); tick = requestAnimationFrame(step); } }
  var near = false; new IntersectionObserver(function (es) { near = es[0].isIntersecting; wake(near); }, { rootMargin: '40px' }).observe(root); doc.addEventListener('visibilitychange', function () { wake(near); }); doc.addEventListener('close', function () { setTimeout(function () { wake(near); }, 50); }, true); addEventListener('resize', function () { draw(true); });
  open(); say('stock', 'The shop is open. 24 products are ready'); for (var w = 0; w < 520; w++) { minute += 0.021; crowd(0.05); } /* the shop has been open for eleven minutes when you arrive */ show('home'); draw(true); sort(); root.classList.add('ready'); window.quickbasket = { step: function (s) { for (var i = 0; i < s * 20; i++) { minute += 0.021; if (sale && !sale.done) selling(0.05); else crowd(0.05); riding(0.05); } paint(); draw(true); }, state: function () { return { on: on, orders: orders, fails: fails, sales: sales, P: P, ride: ride, sale: sale, cart: cart }; } };
})();
