/* Runs a student's SQL on SQLite, away from the page. sql.js 1.17.0, MIT License, see licences.txt */
importScripts('sql-core.js');
var SQL = null, db = null, up = initSqlJs({ locateFile: function () { return 'sql-core.wasm'; } }).then(function (s) { SQL = s; });
function fresh(seed) { var d = new SQL.Database(); d.run(seed); return d; }
function flat(r, order) { var l = r.values.map(function (v) { return v.map(function (x) { return x === null ? 'NULL' : typeof x === 'number' ? String(Math.round(x * 100) / 100) : String(x); }).join('\u0001'); }); return order ? l : l.sort(); }
function judge(got, want, order) {
  if (!got) return 'It ran, but no rows came back. The task needs some.'; if (got.columns.length !== want.columns.length) return 'The task needs ' + want.columns.length + (want.columns.length === 1 ? ' column' : ' columns') + ', and this shows ' + got.columns.length + '.';
  if (got.values.length !== want.values.length) return 'The task needs ' + want.values.length + (want.values.length === 1 ? ' row' : ' rows') + ', and this shows ' + got.values.length + '.';
  var a = flat(got), b = flat(want); if (a.join('\u0002') !== b.join('\u0002')) return 'Close. The size is right, but some values are different. Check the columns and their order.'; if (order && flat(got, 1).join('\u0002') !== flat(want, 1).join('\u0002')) return 'The rows are right, but they are not in the order the task asks for.'; return 'yes';
}
onmessage = function (e) {
  var m = e.data; up.then(function () {
    try {
      if (!db) db = fresh(m.seed); var ask = /^\s*(--[^\n]*\n\s*)*(select|with)\b/i.test(m.sql), before = db.exec('select total_changes()')[0].values[0][0], res = db.exec(m.sql), after = db.exec('select total_changes()')[0].values[0][0], v = '';
      if (m.want && ask) { var d = fresh(m.seed), mine = d.exec(m.sql), right = d.exec(m.want); v = judge(mine[mine.length - 1], right[0], m.order); d.close(); }
      postMessage({ id: m.id, res: res.map(function (r) { return { columns: r.columns, values: r.values.slice(0, 101).concat(new Array(Math.max(0, Math.min(r.values.length, 5000) - 101)).fill([])) }; }), verdict: v, changed: after - before });
    } catch (x) { var t = String(x.message || x); postMessage({ id: m.id, error: /incomplete input/.test(t) ? 'The query stops too early. Is something missing at the end?' : 'SQLite says: ' + t + '.' }); }
  }, function () { postMessage({ id: m.id, error: 'The database did not load. Check your connection and try again.' }); });
};
