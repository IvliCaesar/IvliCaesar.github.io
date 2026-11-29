/* Calculus: Riemann sums, area between curves, cost and revenue, derivatives, Newton, optimization. */
(function () {
  'use strict';
  var NAVY = '#1f4e9c', INK = '#0b1f3a', GOLD = '#e8a317', RED = '#e0475b', GREEN = '#20a36b', BLUE = '#3b82f6', VIOLET = '#8b5cf6', TEAL = '#0ea5a4', MUTED = '#5b6672';
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  function $(id) { return document.getElementById(id); }
  function setup(id, w, h) { var cv = $(id); if (!cv || !cv.getContext) { return null; } cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR); var ctx = cv.getContext('2d'); ctx.setTransform(DPR, 0, 0, DPR, 0, 0); return { cv: cv, ctx: ctx, w: w, h: h, pos: function (e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * w / r.width, (e.clientY - r.top) * h / r.height]; } }; }
  function button(id, fn) { var b = $(id); if (b) { b.addEventListener('click', fn); } }
  function fm(x, d) { if (!isFinite(x)) { return '\\infty'; } var p = Math.pow(10, d === undefined ? 4 : d), r = Math.round(x * p) / p; if (r === 0) { r = 0; } return String(r); }
  function compile(src) {
    var s = String(src).toLowerCase().replace(/\s+/g, '');
    if (!/^[0-9x+\-*/^().,a-z]*$/.test(s)) { return null; }
    var words = s.match(/[a-z]+/g) || [], ok = { x: 1, sin: 1, cos: 1, tan: 1, exp: 1, log: 1, sqrt: 1, abs: 1, pi: 1, e: 1, atan: 1 };
    for (var i = 0; i < words.length; i++) { if (!ok[words[i]]) { return null; } }
    s = s.replace(/\^/g, '**').replace(/\b(sin|cos|tan|exp|log|sqrt|abs|atan)\b/g, 'Math.$1').replace(/\bpi\b/g, 'Math.PI').replace(/\be\b/g, 'Math.E');
    try { var f = new Function('x', 'return ' + s + ';'); f(0.3); return f; } catch (err) { return null; }
  }
  // a small plotting frame
  function Frame(S, x0, x1, y0, y1, pad) {
    var p = pad || [42, 14, 16, 30], W = S.w, H = S.h, ctx = S.ctx;
    var F = { x0: x0, x1: x1, y0: y0, y1: y1, X: function (x) { return p[0] + (x - F.x0) / (F.x1 - F.x0) * (W - p[0] - p[1]); }, Y: function (y) { return p[2] + (F.y1 - y) / (F.y1 - F.y0) * (H - p[2] - p[3]); },
      ix: function (px) { return F.x0 + (px - p[0]) / (W - p[0] - p[1]) * (F.x1 - F.x0); } };
    F.bg = function () {
      var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f1f5ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#e3e9f5'; ctx.lineWidth = 1; ctx.fillStyle = MUTED; ctx.font = '10px sans-serif';
      var sx = nice((F.x1 - F.x0) / 8), sy = nice((F.y1 - F.y0) / 6), v;
      for (v = Math.ceil(F.x0 / sx) * sx; v <= F.x1 + 1e-9; v += sx) { ctx.beginPath(); ctx.moveTo(F.X(v), p[2]); ctx.lineTo(F.X(v), H - p[3]); ctx.stroke(); ctx.fillText(lab(v), F.X(v) - 8, H - p[3] + 13); }
      for (v = Math.ceil(F.y0 / sy) * sy; v <= F.y1 + 1e-9; v += sy) { ctx.beginPath(); ctx.moveTo(p[0], F.Y(v)); ctx.lineTo(W - p[1], F.Y(v)); ctx.stroke(); ctx.fillText(lab(v), 4, F.Y(v) + 3); }
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.3;
      if (F.y0 < 0 && F.y1 > 0) { ctx.beginPath(); ctx.moveTo(p[0], F.Y(0)); ctx.lineTo(W - p[1], F.Y(0)); ctx.stroke(); }
      if (F.x0 < 0 && F.x1 > 0) { ctx.beginPath(); ctx.moveTo(F.X(0), p[2]); ctx.lineTo(F.X(0), H - p[3]); ctx.stroke(); }
    };
    F.curve = function (f, col, w, dash, a, b) {
      a = a === undefined ? F.x0 : a; b = b === undefined ? F.x1 : b;
      ctx.beginPath(); var first = true;
      for (var i = 0; i <= 600; i++) { var x = a + (b - a) * i / 600, y = f(x); if (!isFinite(y) || y > F.y1 + 5 * (F.y1 - F.y0) || y < F.y0 - 5 * (F.y1 - F.y0)) { first = true; continue; } ctx[first ? 'moveTo' : 'lineTo'](F.X(x), F.Y(y)); first = false; }
      ctx.strokeStyle = col; ctx.lineWidth = w || 2.6; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
    };
    F.dot = function (x, y, col, r) { ctx.beginPath(); ctx.arc(F.X(x), F.Y(y), r || 5, 0, 2 * Math.PI); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); };
    F.label = function (t, x, y, col, font) { ctx.font = font || 'bold 12px sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y); };
    F.ctx = ctx;
    return F;
  }
  function nice(x) { var e = Math.pow(10, Math.floor(Math.log10(x))), m = x / e; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e; }
  function lab(v) { var r = Math.round(v * 1000) / 1000; return String(r === 0 ? 0 : r); }
  function simpson(f, a, b, n) { n = n || 2000; var h = (b - a) / n, s = f(a) + f(b); for (var i = 1; i < n; i++) { s += (i % 2 ? 4 : 2) * f(a + i * h); } return s * h / 3; }
  var FUN = {
    sin: [function (x) { return Math.sin(x); }, '\\sin x', function (x) { return -Math.cos(x); }],
    cos: [function (x) { return Math.cos(x); }, '\\cos x', function (x) { return Math.sin(x); }],
    sq: [function (x) { return x * x; }, 'x^2', function (x) { return x * x * x / 3; }],
    cub: [function (x) { return x * x * x - 3 * x; }, 'x^3-3x', function (x) { return x * x * x * x / 4 - 1.5 * x * x; }],
    exp: [function (x) { return Math.exp(x); }, 'e^x', function (x) { return Math.exp(x); }],
    sqrt: [function (x) { return Math.sqrt(x); }, '\\sqrt x', function (x) { return 2 / 3 * Math.pow(x, 1.5); }],
    inv: [function (x) { return 1 / x; }, '1/x', function (x) { return Math.log(x); }],
    sinc: [function (x) { return Math.sin(3 * x) + Math.cos(x); }, '\\sin 3x+\\cos x', function (x) { return -Math.cos(3 * x) / 3 + Math.sin(x); }]
  };

  /* ================= Riemann sums ================= */
  (function () {
    var S = setup('rie-canvas', 640, 380); if (!S) { return; }
    var sel = $('rie-f'), cust = $('rie-custom'), aIn = $('rie-a'), bIn = $('rie-b'), nIn = $('rie-n'), read = $('rie-read'), meth = 'left';
    function getf() { if (sel.value === 'custom') { var g = compile(cust.value); return g ? [g, cust.value.replace(/\*/g, ''), null] : null; } return FUN[sel.value]; }
    function draw() {
      var a = +aIn.value, b = +bIn.value, n = +nIn.value, F0 = getf();
      $('rie-av').textContent = a.toFixed(2); $('rie-bv').textContent = b.toFixed(2); $('rie-nv').textContent = n;
      if (b <= a) { b = a + 0.1; }
      if (!F0) { read.innerHTML = 'Could not read the function.'; return; }
      var f = F0[0], lo = Infinity, hi = -Infinity, i;
      for (i = 0; i <= 400; i++) { var y = f(a + (b - a) * i / 400); if (isFinite(y)) { lo = Math.min(lo, y); hi = Math.max(hi, y); } }
      lo = Math.min(0, lo); hi = Math.max(0, hi); var pad = 0.12 * (hi - lo || 1);
      var Fr = Frame(S, a - 0.08 * (b - a), b + 0.08 * (b - a), lo - pad, hi + pad), ctx = Fr.ctx;
      Fr.bg();
      var h = (b - a) / n, sum = 0;
      for (i = 0; i < n; i++) {
        var xl = a + i * h, xr = xl + h, yv;
        if (meth === 'left') { yv = f(xl); } else if (meth === 'right') { yv = f(xr); } else if (meth === 'mid') { yv = f(xl + h / 2); }
        else if (meth === 'upper' || meth === 'lower') { var mx = -Infinity, mn = Infinity; for (var k = 0; k <= 20; k++) { var v = f(xl + h * k / 20); mx = Math.max(mx, v); mn = Math.min(mn, v); } yv = meth === 'upper' ? mx : mn; }
        if (meth === 'trap') {
          var y1 = f(xl), y2 = f(xr); sum += h * (y1 + y2) / 2;
          ctx.beginPath(); ctx.moveTo(Fr.X(xl), Fr.Y(0)); ctx.lineTo(Fr.X(xl), Fr.Y(y1)); ctx.lineTo(Fr.X(xr), Fr.Y(y2)); ctx.lineTo(Fr.X(xr), Fr.Y(0)); ctx.closePath();
          ctx.fillStyle = (y1 + y2) >= 0 ? 'rgba(59,130,246,0.30)' : 'rgba(224,71,91,0.30)'; ctx.fill(); ctx.strokeStyle = 'rgba(31,78,156,0.6)'; ctx.lineWidth = 1; ctx.stroke();
          continue;
        }
        if (meth === 'simpson') {
          var ym = f(xl + h / 2), yl = f(xl), yr = f(xr); sum += h / 6 * (yl + 4 * ym + yr);
          ctx.beginPath(); ctx.moveTo(Fr.X(xl), Fr.Y(0));
          for (var k2 = 0; k2 <= 20; k2++) { var t = k2 / 20, xx = xl + t * h, pp = yl * (1 - t) * (1 - 2 * t) + 4 * ym * t * (1 - t) + yr * t * (2 * t - 1); ctx.lineTo(Fr.X(xx), Fr.Y(pp)); }
          ctx.lineTo(Fr.X(xr), Fr.Y(0)); ctx.closePath(); ctx.fillStyle = 'rgba(139,92,246,0.28)'; ctx.fill(); ctx.strokeStyle = 'rgba(139,92,246,0.7)'; ctx.lineWidth = 1; ctx.stroke();
          continue;
        }
        sum += h * yv;
        var grd = ctx.createLinearGradient(0, Fr.Y(Math.max(0, yv)), 0, Fr.Y(Math.min(0, yv)));
        if (yv >= 0) { grd.addColorStop(0, 'rgba(59,130,246,0.55)'); grd.addColorStop(1, 'rgba(14,165,164,0.25)'); } else { grd.addColorStop(0, 'rgba(224,71,91,0.25)'); grd.addColorStop(1, 'rgba(224,71,91,0.55)'); }
        ctx.fillStyle = grd; ctx.fillRect(Fr.X(xl), Fr.Y(Math.max(0, yv)), Fr.X(xr) - Fr.X(xl), Math.abs(Fr.Y(yv) - Fr.Y(0)));
        ctx.strokeStyle = 'rgba(31,78,156,0.55)'; ctx.lineWidth = 1; ctx.strokeRect(Fr.X(xl), Fr.Y(Math.max(0, yv)), Fr.X(xr) - Fr.X(xl), Math.abs(Fr.Y(yv) - Fr.Y(0)));
        if (meth !== 'upper' && meth !== 'lower') { var xs = meth === 'left' ? xl : meth === 'right' ? xr : xl + h / 2; Fr.dot(xs, yv, GOLD, 3.2); }
      }
      Fr.curve(f, NAVY, 2.8);
      var exact = F0[2] ? F0[2](b) - F0[2](a) : simpson(f, a, b, 4000), err = sum - exact;
      Fr.label(F0[1].replace(/\\/g, ''), Fr.X(a) + 6, 30, NAVY);
      var names = { left: 'left endpoints', right: 'right endpoints', mid: 'midpoints', trap: 'the trapezoidal rule', simpson: 'Simpson&rsquo;s rule', upper: 'the upper sum', lower: 'the lower sum' };
      var order = { left: 'n^{-1}', right: 'n^{-1}', mid: 'n^{-2}', trap: 'n^{-2}', simpson: 'n^{-4}', upper: 'n^{-1}', lower: 'n^{-1}' };
      read.innerHTML = 'With \\(n=' + n + '\\) subintervals of width \\(\\Delta x=\\frac{b-a}{n}\\) and ' + names[meth] + ', the sum is \\(S_n=' + fm(sum) + '\\), against \\(\\int_{' + fm(a, 2) + '}^{' + fm(b, 2) + '}' + F0[1] + '\\,dx=' + fm(exact) + '\\)' + (F0[2] ? ' (by the fundamental theorem, \\(F(b)-F(a)\\))' : '') + '; error \\(' + fm(err, 6) + '\\), which shrinks like \\(' + order[meth] + '\\). ' +
        (sel.value === 'sin' || sel.value === 'cos' ? 'For the sine and the cosine the areas below the axis count negative: \\(\\int_0^{2\\pi}\\sin x\\,dx=0\\) although the area is \\(4\\). ' : '') +
        'A function is Riemann integrable when the upper and lower sums squeeze to the same number; continuous functions on \\([a,b]\\) always are.';
    }
    [sel, cust].forEach(function (el) { el.addEventListener('input', function () { cust.disabled = sel.value !== 'custom'; draw(); }); });
    sel.addEventListener('change', function () { cust.disabled = sel.value !== 'custom'; if (sel.value === 'sin' || sel.value === 'cos') { aIn.value = 0; bIn.value = 6.28; } else if (sel.value === 'inv' || sel.value === 'sqrt') { aIn.value = 0.5; bIn.value = 4; } draw(); });
    [aIn, bIn, nIn].forEach(function (el) { el.addEventListener('input', draw); });
    document.querySelectorAll('input[name="rie-m"]').forEach(function (el) { el.addEventListener('change', function () { meth = el.value; draw(); }); });
    button('rie-play', function () { var k = 1; (function st() { nIn.value = k; draw(); k = Math.ceil(k * 1.25); if (k <= 200) { setTimeout(st, 120); } })(); });
    draw();
  })();

  /* ================= Area between curves ================= */
  (function () {
    var S = setup('abc-canvas', 640, 360); if (!S) { return; }
    var sel = $('abc-pair'), aIn = $('abc-a'), bIn = $('abc-b'), read = $('abc-read');
    var PAIRS = {
      sc: [function (x) { return Math.sin(x); }, function (x) { return Math.cos(x); }, '\\sin x', '\\cos x', 0, 6.28],
      px: [function (x) { return x; }, function (x) { return x * x; }, 'x', 'x^2', -0.5, 1.5],
      pq: [function (x) { return 4 - x * x; }, function (x) { return x + 2; }, '4-x^2', 'x+2', -3, 2],
      ce: [function (x) { return Math.exp(x); }, function (x) { return 1 + x + x * x / 2; }, 'e^x', '1+x+\\tfrac{x^2}{2}', -2, 1.5],
      cu: [function (x) { return x * x * x; }, function (x) { return 4 * x; }, 'x^3', '4x', -2.5, 2.5]
    };
    function draw() {
      var P = PAIRS[sel.value], f = P[0], g = P[1], a = +aIn.value, b = +bIn.value, i;
      $('abc-av').textContent = a.toFixed(2); $('abc-bv').textContent = b.toFixed(2);
      if (b <= a) { b = a + 0.05; }
      var lo = Infinity, hi = -Infinity;
      for (i = 0; i <= 300; i++) { var x = P[4] + (P[5] - P[4]) * i / 300; [f(x), g(x)].forEach(function (v) { lo = Math.min(lo, v); hi = Math.max(hi, v); }); }
      var Fr = Frame(S, P[4], P[5], lo - 0.1 * (hi - lo), hi + 0.1 * (hi - lo)), ctx = Fr.ctx; Fr.bg();
      var n = 400, h = (b - a) / n, area = 0, net = 0, roots = [];
      for (i = 0; i < n; i++) {
        var x1 = a + i * h, x2 = x1 + h, d1 = f(x1) - g(x1), d2 = f(x2) - g(x2);
        ctx.beginPath(); ctx.moveTo(Fr.X(x1), Fr.Y(f(x1))); ctx.lineTo(Fr.X(x2), Fr.Y(f(x2))); ctx.lineTo(Fr.X(x2), Fr.Y(g(x2))); ctx.lineTo(Fr.X(x1), Fr.Y(g(x1))); ctx.closePath();
        ctx.fillStyle = d1 + d2 >= 0 ? 'rgba(59,130,246,0.32)' : 'rgba(224,71,91,0.32)'; ctx.fill();
        if (d1 * d2 < 0) { var lo2 = x1, hi2 = x2; for (var k = 0; k < 40; k++) { var m = (lo2 + hi2) / 2; if ((f(lo2) - g(lo2)) * (f(m) - g(m)) <= 0) { hi2 = m; } else { lo2 = m; } } roots.push((lo2 + hi2) / 2); }
      }
      area = simpson(function (x) { return Math.abs(f(x) - g(x)); }, a, b, 4000); net = simpson(function (x) { return f(x) - g(x); }, a, b, 4000);
      Fr.curve(f, BLUE, 2.8); Fr.curve(g, RED, 2.8);
      roots.forEach(function (r) { Fr.dot(r, f(r), GOLD, 6); });
      [a, b].forEach(function (x) { ctx.strokeStyle = 'rgba(11,31,58,0.35)'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(Fr.X(x), Fr.Y(Fr.y0)); ctx.lineTo(Fr.X(x), Fr.Y(Fr.y1)); ctx.stroke(); ctx.setLineDash([]); });
      Fr.label('f(x) = ' + P[2].replace(/\\tfrac\{x\^2\}\{2\}/, 'x²/2').replace(/\\/g, ''), 50, 30, BLUE); Fr.label('g(x) = ' + P[3].replace(/\\tfrac\{x\^2\}\{2\}/, 'x²/2').replace(/\\/g, ''), 50, 48, RED);
      read.innerHTML = 'The area between \\(f(x)=' + P[2] + '\\) and \\(g(x)=' + P[3] + '\\) on \\([' + fm(a, 2) + ',' + fm(b, 2) + ']\\) is \\(\\int_a^b|f(x)-g(x)|\\,dx=' + fm(area) + '\\): blue where \\(f>g\\), red where \\(g>f\\). ' +
        'Without the absolute value the integral \\(\\int_a^b(f-g)\\,dx=' + fm(net) + '\\) subtracts the red part. To compute the area by hand, find the crossings ' + (roots.length ? '(gold: \\(x\\approx' + roots.map(function (r) { return fm(r, 4); }).join(',\\ ') + '\\))' : '(none in this interval)') + ' and integrate \\(f-g\\) or \\(g-f\\) on each piece.';
    }
    sel.addEventListener('change', function () { var P = PAIRS[sel.value]; aIn.min = P[4]; aIn.max = P[5]; bIn.min = P[4]; bIn.max = P[5]; aIn.value = P[4]; bIn.value = P[5]; draw(); });
    [aIn, bIn].forEach(function (el) { el.addEventListener('input', draw); });
    sel.dispatchEvent(new Event('change'));
  })();

  /* ================= Costs and revenues ================= */
  (function () {
    var S = setup('cost-canvas', 640, 420); if (!S) { return; }
    var ins = {}; ['F', 'v', 'c', 'a', 'b'].forEach(function (k) { ins[k] = $('cost-' + k); });
    var read = $('cost-read'), comp = $('cost-comp');
    function draw() {
      var F = +ins.F.value, v = +ins.v.value, c = +ins.c.value, a = +ins.a.value, b = +ins.b.value, pc = comp.checked;
      Object.keys(ins).forEach(function (k) { $('cost-' + k + 'v').textContent = (+ins[k].value).toFixed(k === 'c' || k === 'b' ? 3 : 0); });
      ins.b.disabled = pc;
      var Cf = function (q) { return F + v * q + c * q * q; }, Rf = pc ? function (q) { return a * q; } : function (q) { return (a - b * q) * q; };
      var MC = function (q) { return v + 2 * c * q; }, MR = pc ? function () { return a; } : function (q) { return a - 2 * b * q; }, AC = function (q) { return Cf(q) / q; };
      var qmax = pc ? Math.max(20, (a - v) / (2 * c) * 1.6) : Math.min(a / b, Math.max(20, (a - v) / (2 * (b + c)) * 2.2));
      var qs = (a - v) / (2 * ((pc ? 0 : b) + c)), prof = Rf(qs) - Cf(qs), qac = Math.sqrt(F / c);
      // break-even: R - C = 0
      var A2 = -(pc ? 0 : b) - c, B2 = a - v, C2 = -F, disc = B2 * B2 - 4 * A2 * C2, be = disc >= 0 ? [(-B2 + Math.sqrt(disc)) / (2 * A2), (-B2 - Math.sqrt(disc)) / (2 * A2)].filter(function (q) { return q > 0; }).sort(function (x, y) { return x - y; }) : [];
      var top = 0; for (var i = 0; i <= 100; i++) { var q = qmax * i / 100; top = Math.max(top, Cf(q), Rf(q)); }
      var ctx = S.ctx, W = 640;
      // top panel: totals
      var S1 = { ctx: ctx, w: W, h: 260 };
      var Fr = Frame(S1, 0, qmax, Math.min(0, Rf(qmax) - Cf(qmax), prof < 0 ? prof * 1.3 : 0) - 0.05 * top, top * 1.08); Fr.bg();
      // profit region
      if (be.length === 2) { ctx.beginPath(); for (var k = 0; k <= 80; k++) { var qq = be[0] + (be[1] - be[0]) * k / 80; ctx[k ? 'lineTo' : 'moveTo'](Fr.X(qq), Fr.Y(Rf(qq))); } for (k = 80; k >= 0; k--) { var q2 = be[0] + (be[1] - be[0]) * k / 80; ctx.lineTo(Fr.X(q2), Fr.Y(Cf(q2))); } ctx.closePath(); ctx.fillStyle = 'rgba(32,163,107,0.20)'; ctx.fill(); }
      Fr.curve(Cf, RED, 2.8); Fr.curve(Rf, BLUE, 2.8); Fr.curve(function (q) { return Rf(q) - Cf(q); }, GREEN, 2.4, [6, 4]);
      be.forEach(function (q) { Fr.dot(q, Cf(q), GOLD, 6); });
      if (qs > 0 && qs < qmax) { Fr.dot(qs, Rf(qs) - Cf(qs), GREEN, 6); }
      Fr.label('cost C(q)', 50, 28, RED); Fr.label('revenue R(q)', 140, 28, BLUE); Fr.label('profit π = R − C', 250, 28, GREEN);
      // bottom panel: marginals
      ctx.save(); ctx.translate(0, 260);
      var S2 = { ctx: ctx, w: W, h: 160 }, mtop = Math.max(MC(qmax), pc ? a : a, AC(qac) * 2) * 1.1;
      var Fr2 = Frame(S2, 0, qmax, Math.min(0, MR(qmax)), mtop, [42, 14, 10, 24]); Fr2.bg();
      Fr2.curve(MC, RED, 2.4); Fr2.curve(MR, BLUE, 2.4); Fr2.curve(AC, VIOLET, 2.2, [5, 4], qmax / 200);
      if (qs > 0 && qs < qmax) { Fr2.dot(qs, MC(qs), GREEN, 6); }
      if (qac < qmax) { Fr2.dot(qac, AC(qac), VIOLET, 5); }
      Fr2.label('MC', 50, 22, RED, 'bold 11px sans-serif'); Fr2.label('MR', 80, 22, BLUE, 'bold 11px sans-serif'); Fr2.label('average cost', 110, 22, VIOLET, 'bold 11px sans-serif');
      ctx.restore();
      read.innerHTML = 'Cost \\(C(q)=' + F + '+' + v + 'q+' + c + 'q^2\\) (fixed cost plus variable cost), revenue ' + (pc ? '\\(R(q)=pq\\) at the market price \\(p=' + a + '\\)' : '\\(R(q)=p(q)\\,q\\) with the demand \\(p(q)=' + a + '-' + b + 'q\\)') + ', profit \\(\\pi=R-C\\). ' +
        'The profit is largest where its derivative vanishes: \\(\\pi\'(q)=0\\iff R\'(q)=C\'(q)\\), marginal revenue equals marginal cost, at \\(q^*=' + fm(qs, 2) + '\\) with \\(\\pi(q^*)=' + fm(prof, 1) + '\\); \\(\\pi\'\'=R\'\'-C\'\'<0\\) confirms a maximum. ' +
        (be.length ? 'Break-even points (gold), where \\(R=C\\): \\(q\\approx' + be.map(function (q) { return fm(q, 2); }).join(',\\ ') + '\\). ' : '<strong style="color:#e0475b">Revenue never covers cost: no break-even point.</strong> ') +
        'Average cost \\(C(q)/q\\) is minimal at \\(q=\\sqrt{F/c}=' + fm(qac, 2) + '\\), exactly where it meets the marginal cost.';
    }
    Object.keys(ins).forEach(function (k) { ins[k].addEventListener('input', draw); }); comp.addEventListener('change', draw);
    draw();
  })();

  /* ================= The derivative ================= */
  (function () {
    var S = setup('der-canvas', 640, 360); if (!S) { return; }
    var sel = $('der-f'), hIn = $('der-h'), read = $('der-read'), x0 = 1;
    function draw() {
      var Fn = FUN[sel.value], f = Fn[0], h = Math.pow(10, +hIn.value), i;
      $('der-hv').textContent = h.toPrecision(3);
      var a = -3, b = 3; if (sel.value === 'sqrt' || sel.value === 'inv') { a = 0.1; b = 4; } if (sel.value === 'sin' || sel.value === 'cos' || sel.value === 'sinc') { a = -1; b = 6.5; }
      var lo = Infinity, hi = -Infinity; for (i = 0; i <= 300; i++) { var y = f(a + (b - a) * i / 300); if (isFinite(y)) { lo = Math.min(lo, y); hi = Math.max(hi, y); } }
      hi = Math.min(hi, 25);
      var Fr = Frame(S, a, b, lo - 0.15 * (hi - lo), hi + 0.15 * (hi - lo)); Fr.bg();
      var d = (f(x0 + 1e-6) - f(x0 - 1e-6)) / 2e-6, sec = (f(x0 + h) - f(x0)) / h;
      Fr.curve(function (x) { return (f(x + 1e-5) - f(x - 1e-5)) / 2e-5; }, 'rgba(139,92,246,0.55)', 2, [6, 4]);
      Fr.curve(f, NAVY, 3);
      Fr.curve(function (x) { return f(x0) + sec * (x - x0); }, GOLD, 2.2);
      Fr.curve(function (x) { return f(x0) + d * (x - x0); }, RED, 2.2);
      Fr.dot(x0, f(x0), RED, 6); if (x0 + h < b) { Fr.dot(x0 + h, f(x0 + h), GOLD, 5); }
      Fr.label('f', 50, 28, NAVY); Fr.label('secant', 70, 28, GOLD); Fr.label('tangent', 130, 28, RED); Fr.label("f′ (dashed)", 200, 28, VIOLET);
      read.innerHTML = 'The slope of the secant through \\((x_0,f(x_0))\\) and \\((x_0+h,f(x_0+h))\\) is \\(\\frac{f(x_0+h)-f(x_0)}{h}=' + fm(sec) + '\\); as \\(h\\to0\\) it tends to the derivative \\(f\'(x_0)=' + fm(d) + '\\), the slope of the tangent line \\(y=f(x_0)+f\'(x_0)(x-x_0)\\), the best linear approximation of \\(f\\) near \\(x_0=' + fm(x0, 2) + '\\). ' +
        'The error of the secant slope is \\(O(h)\\) (here \\(' + fm(sec - d, 6) + '\\)). The dashed curve is the derivative function \\(f\'\\): ' + (sel.value === 'sin' ? '\\((\\sin x)\'=\\cos x\\).' : sel.value === 'cos' ? '\\((\\cos x)\'=-\\sin x\\).' : sel.value === 'exp' ? '\\((e^x)\'=e^x\\), the only function equal to its derivative up to a constant factor.' : 'it vanishes exactly at the maxima and minima of \\(f\\). ') + ' Click to move \\(x_0\\).';
    }
    S.cv.addEventListener('click', function (e) { var p = S.pos(e), a = -3, b = 3; if (sel.value === 'sqrt' || sel.value === 'inv') { a = 0.1; b = 4; } if (sel.value === 'sin' || sel.value === 'cos' || sel.value === 'sinc') { a = -1; b = 6.5; } x0 = a + (p[0] - 42) / (640 - 56) * (b - a); draw(); });
    sel.addEventListener('change', function () { x0 = sel.value === 'inv' || sel.value === 'sqrt' ? 1.5 : 1; draw(); }); hIn.addEventListener('input', draw);
    draw();
  })();

  /* ================= Newton's method ================= */
  (function () {
    var S = setup('newt-canvas', 640, 360); if (!S) { return; }
    var sel = $('newt-f'), read = $('newt-read'), x0 = 1.6;
    var NF = { sq: [function (x) { return x * x - 2; }, function (x) { return 2 * x; }, 'x^2-2', -0.5, 3], cx: [function (x) { return Math.cos(x) - x; }, function (x) { return -Math.sin(x) - 1; }, '\\cos x-x', -1, 2.5], cyc: [function (x) { return x * x * x - 2 * x + 2; }, function (x) { return 3 * x * x - 2; }, 'x^3-2x+2', -2.5, 1.8], ex: [function (x) { return Math.exp(x) - 3; }, function (x) { return Math.exp(x); }, 'e^x-3', -1, 2.5] };
    function draw() {
      var P = NF[sel.value], f = P[0], df = P[1], a = P[3], b = P[4], lo = Infinity, hi = -Infinity, i;
      for (i = 0; i <= 300; i++) { var y = f(a + (b - a) * i / 300); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      var Fr = Frame(S, a, b, lo - 0.1 * (hi - lo), hi + 0.1 * (hi - lo)), ctx = Fr.ctx; Fr.bg();
      Fr.curve(f, NAVY, 3);
      var x = x0, seq = [x];
      for (i = 0; i < 7; i++) {
        var fx = f(x), d = df(x); if (!d) { break; } var xn = x - fx / d;
        ctx.strokeStyle = 'rgba(232,163,23,0.85)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(Fr.X(x), Fr.Y(0)); ctx.lineTo(Fr.X(x), Fr.Y(fx)); ctx.lineTo(Fr.X(xn), Fr.Y(0)); ctx.stroke();
        Fr.dot(x, fx, i ? GOLD : RED, 4.5); x = xn; seq.push(x); if (Math.abs(x) > 1e6) { break; }
      }
      Fr.dot(x, 0, GREEN, 5);
      read.innerHTML = 'Newton&rsquo;s method replaces \\(f(x)=' + P[2] + '\\) by its tangent at \\(x_k\\) and solves the tangent: \\(x_{k+1}=x_k-\\frac{f(x_k)}{f\'(x_k)}\\). From \\(x_0=' + fm(x0, 3) + '\\): ' + seq.map(function (v) { return fm(v, 10); }).slice(0, 7).join(', ') + '. ' +
        'Near a simple root the number of correct digits roughly doubles at each step (quadratic convergence: \\(|e_{k+1}|\\approx\\frac{|f\'\'|}{2|f\'|}e_k^2\\)). ' + (sel.value === 'cyc' ? 'From \\(x_0=0\\) this cubic sends Newton into the cycle \\(0\\to1\\to0\\): the method needs a good start. ' : '') + 'Click to choose \\(x_0\\).';
    }
    S.cv.addEventListener('click', function (e) { var P = NF[sel.value], p = S.pos(e); x0 = P[3] + (p[0] - 42) / (640 - 56) * (P[4] - P[3]); draw(); });
    sel.addEventListener('change', function () { x0 = sel.value === 'cyc' ? 0 : sel.value === 'cx' ? 2 : 1.6; draw(); });
    draw();
  })();

  /* ================= Optimization: the open box ================= */
  (function () {
    var S = setup('box-canvas', 640, 340); if (!S) { return; }
    var xIn = $('box-x'), LIn = $('box-L'), WIn = $('box-W'), read = $('box-read');
    function draw() {
      var L = +LIn.value, Wd = +WIn.value, x = Math.min(+xIn.value, Math.min(L, Wd) / 2 - 0.01);
      xIn.max = Math.min(L, Wd) / 2; $('box-xv').textContent = x.toFixed(2); $('box-Lv').textContent = L; $('box-Wv').textContent = Wd;
      var V = function (t) { return t * (L - 2 * t) * (Wd - 2 * t); }, xs = ((L + Wd) - Math.sqrt(L * L - L * Wd + Wd * Wd)) / 6, ctx = S.ctx;
      var g = ctx.createLinearGradient(0, 0, 0, 340); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f1f5ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, 640, 340);
      // sheet with corners cut
      var sc = 220 / Math.max(L, Wd), ox = 20, oy = 40;
      ctx.fillStyle = 'rgba(59,130,246,0.18)'; ctx.fillRect(ox, oy, L * sc, Wd * sc); ctx.strokeStyle = NAVY; ctx.strokeRect(ox, oy, L * sc, Wd * sc);
      [[0, 0], [L - x, 0], [0, Wd - x], [L - x, Wd - x]].forEach(function (c) { ctx.fillStyle = 'rgba(224,71,91,0.55)'; ctx.fillRect(ox + c[0] * sc, oy + c[1] * sc, x * sc, x * sc); });
      ctx.setLineDash([4, 3]); ctx.strokeStyle = 'rgba(11,31,58,0.5)'; ctx.strokeRect(ox + x * sc, oy + x * sc, (L - 2 * x) * sc, (Wd - 2 * x) * sc); ctx.setLineDash([]);
      ctx.font = 'bold 12px sans-serif'; ctx.fillStyle = INK; ctx.fillText('cut squares of side x and fold', ox, oy - 14);
      // the box in oblique projection
      var bx = 60, by = 300, l = (L - 2 * x) * sc * 0.75, w = (Wd - 2 * x) * sc * 0.45, hh = x * sc * 0.9, dx = w * 0.7, dy = -w * 0.5;
      function P(u, v, z) { return [bx + u + v * 0.7, by + v * -0.5 - z]; }
      var faces = [[[0, 0, 0], [l, 0, 0], [l, w, 0], [0, w, 0], '#bfdbfe'], [[0, w, 0], [l, w, 0], [l, w, hh], [0, w, hh], '#93c5fd'], [[l, 0, 0], [l, w, 0], [l, w, hh], [l, 0, hh], '#60a5fa'], [[0, 0, 0], [l, 0, 0], [l, 0, hh], [0, 0, hh], 'rgba(59,130,246,0.55)']];
      faces.forEach(function (fc) { ctx.beginPath(); fc.slice(0, 4).forEach(function (q, i) { var pt = P(q[0], q[1], q[2]); ctx[i ? 'lineTo' : 'moveTo'](pt[0], pt[1]); }); ctx.closePath(); ctx.fillStyle = fc[4]; ctx.fill(); ctx.strokeStyle = NAVY; ctx.lineWidth = 1.2; ctx.stroke(); });
      // V(x) graph
      var S2 = { ctx: ctx, w: 640, h: 340 }, vmax = V(xs) * 1.15;
      var Fr = Frame(S2, 0, Math.min(L, Wd) / 2, 0, vmax, [330, 14, 20, 30]);
      ctx.save(); ctx.beginPath(); ctx.rect(300, 0, 340, 340); ctx.clip();
      var gg = ctx.createLinearGradient(0, 0, 0, 340); gg.addColorStop(0, '#ffffff'); gg.addColorStop(1, '#f1f5ff'); ctx.fillStyle = gg; ctx.fillRect(300, 0, 340, 340);
      ctx.strokeStyle = '#e3e9f5'; for (var k = 0; k <= 5; k++) { ctx.beginPath(); ctx.moveTo(330, Fr.Y(vmax * k / 5)); ctx.lineTo(626, Fr.Y(vmax * k / 5)); ctx.stroke(); }
      Fr.curve(V, NAVY, 3); Fr.dot(xs, V(xs), GOLD, 7); Fr.dot(x, V(x), RED, 6);
      ctx.restore();
      Fr.label('V(x)', 340, 20, NAVY);
      read.innerHTML = 'From an \\(' + L + '\\times' + Wd + '\\) sheet, cut squares of side \\(x\\) and fold: \\(V(x)=x(' + L + '-2x)(' + Wd + '-2x)\\) on \\(0<x<' + fm(Math.min(L, Wd) / 2, 2) + '\\). Now \\(V=' + fm(V(x), 2) + '\\). ' +
        'Setting \\(V\'(x)=12x^2-4(L+W)x+LW=0\\) gives \\(x^*=\\frac{(L+W)-\\sqrt{L^2-LW+W^2}}{6}=' + fm(xs, 3) + '\\), with maximal volume \\(V(x^*)=' + fm(V(xs), 2) + '\\) (gold); the other root lies outside the interval, and \\(V(0)=V(\\min(L,W)/2)=0\\), so it is the absolute maximum on the interval: the closed-interval method of differential calculus.';
    }
    [xIn, LIn, WIn].forEach(function (el) { el.addEventListener('input', draw); });
    draw();
  })();
})();
