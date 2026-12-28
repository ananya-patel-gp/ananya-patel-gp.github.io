/* Runs a student's Python away from the page, so that the page never stops. Skulpt 1.2.0, MIT License, see licences.txt */
importScripts('py-core.js', 'py-lib.js');
onmessage = function (e) {
  var m = e.data, out = '', mark = '\u0002', cut = '\u0003';
  Sk.configure({ output: function (t) { if (out.length < 60000) out += t; }, read: function (f) { if (!Sk.builtinFiles || Sk.builtinFiles.files[f] === undefined) throw 'File not found: ' + f; return Sk.builtinFiles.files[f]; }, __future__: Sk.python3, execLimit: 5000, inputfun: function () { throw 'There is no keyboard here. Put the value in your code instead of using input().'; } });
  var tests = (m.tests || []).map(function (t) { return '(' + JSON.stringify(t[0]) + ', lambda: ' + t[0] + ', ' + t[1] + ')'; }), code = m.code + '\n';
  if (tests.length) code += '\nprint()\nfor _t, _f, _e in [' + tests.join(', ') + ']:\n    try:\n        _r = _f()\n        print("' + mark + '" + ("1" if _r == _e and (_r is None) == (_e is None) else "0") + "' + cut + '" + _t + "' + cut + '" + repr(_r) + "' + cut + '" + repr(_e))\n    except Exception as _x:\n        print("' + mark + '0' + cut + '" + _t + "' + cut + 'an error: " + str(_x) + "' + cut + '" + repr(_e))\n';
  function done(err) {
    var res = [], text = out.split('\n').filter(function (l) { if (l[0] !== mark) return true; var p = l.slice(1).split(cut); res.push([p[0] === '1', p[1], p[2], p[3]]); return false; }).join('\n').replace(/\s+$/, ''), n = m.code.split('\n').length, say = '';
    if (err) { say = String(err).replace(/ on line (\d+)$/, function (a, l) { return +l > n ? '' : ' (line ' + l + ')'; }); say = say.replace(/^ExternalError: /, '').replace(/^NotImplementedError: (\w+) is not yet implemented in Skulpt/, 'The module $1 is not available here'); if (/TimeLimit/.test(say)) say = 'It ran for too long and was stopped. Look for a loop that never ends.'; if (/bad input|SyntaxError/.test(say)) { var l = /line (\d+)/.exec(String(err)); say = 'Python could not read this' + (l && +l[1] <= n ? ' near line ' + l[1] : '') + '. Check for a missing colon, bracket or quote.'; } }
    postMessage({ id: m.id, text: text, error: say, results: err || !tests.length ? null : res });
  }
  Sk.misceval.asyncToPromise(function () { return Sk.importMainWithBody('<stdin>', false, code, true); }).then(function () { done(); }, function (x) { done(x.toString()); });
};
