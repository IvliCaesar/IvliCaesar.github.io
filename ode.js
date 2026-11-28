/* Gallery for Students: differential equations, isoclines and phase planes. */
(function () {
  'use strict';
  var NAVY = '#1f4e9c', INK = '#0b1f3a', GOLD = '#e8a317', RED = '#e0475b', GREEN = '#20a36b', BLUE = '#3b82f6', MUTED = '#5b6672';
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  function $(id) { return document.getElementById(id); }
  function setup(id, w, h) {
    var cv = $(id);
    if (!cv || !cv.getContext) { return null; }
    cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR);
    var ctx = cv.getContext('2d'); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    return { cv: cv, ctx: ctx, w: w, h: h, pos: function (e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * w / r.width, (e.clientY - r.top) * h / r.height]; } };
  }
  function button(id, fn) { var b = $(id); if (b) { b.addEventListener('click', fn); } }
  function fm(x, d) { var p = Math.pow(10, d === undefined ? 2 : d), r = Math.round(x * p) / p; if (r === 0) { r = 0; } return String(r); }
  function paper(ctx, W, H) { var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f1f5ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  function label(ctx, txt, x, y, col, font) { ctx.font = font || '11px sans-serif'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.strokeText(txt, x, y); ctx.fillStyle = col; ctx.fillText(txt, x, y); }
  function compile(src) {
    var s = String(src).toLowerCase().replace(/\s+/g, '');
    if (!/^[0-9xy+\-*/^().,a-z]*$/.test(s)) { return null; }
    var words = s.match(/[a-z]+/g) || [], ok = { x: 1, y: 1, sin: 1, cos: 1, tan: 1, exp: 1, log: 1, sqrt: 1, abs: 1, pi: 1, e: 1, atan: 1, sinh: 1, cosh: 1 };
    for (var i = 0; i < words.length; i++) { if (!ok[words[i]]) { return null; } }
    s = s.replace(/\^/g, '**').replace(/\b(sin|cos|tan|exp|log|sqrt|abs|atan|sinh|cosh)\b/g, 'Math.$1').replace(/\bpi\b/g, 'Math.PI').replace(/\be\b/g, 'Math.E');
    try { var f = new Function('x', 'y', 'return ' + s + ';'); f(0.3, 0.7); return f; } catch (err) { return null; }
  }
  function contour(ctx, g, X0, X1, Y0, Y1, W, H, nx, ny) {
    var dx = (X1 - X0) / nx, dy = (Y1 - Y0) / ny, v = [], i, j;
    for (j = 0; j <= ny; j++) { v.push([]); for (i = 0; i <= nx; i++) { v[j].push(g(X0 + i * dx, Y1 - j * dy)); } }
    function px(i2) { return i2 / nx * W; } function py(j2) { return j2 / ny * H; }
    ctx.beginPath();
    for (j = 0; j < ny; j++) {
      for (i = 0; i < nx; i++) {
        var a = v[j][i], b = v[j][i + 1], c = v[j + 1][i + 1], d = v[j + 1][i];
        if (![a, b, c, d].every(isFinite) || Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)) > 60) { continue; }
        var pts = [];
        if ((a > 0) !== (b > 0)) { pts.push([px(i + a / (a - b)), py(j)]); }
        if ((b > 0) !== (c > 0)) { pts.push([px(i + 1), py(j + b / (b - c))]); }
        if ((d > 0) !== (c > 0)) { pts.push([px(i + d / (d - c)), py(j + 1)]); }
        if ((a > 0) !== (d > 0)) { pts.push([px(i), py(j + a / (a - d))]); }
        if (pts.length >= 2) { ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]); }
        if (pts.length === 4) { ctx.moveTo(pts[2][0], pts[2][1]); ctx.lineTo(pts[3][0], pts[3][1]); }
      }
    }
    ctx.stroke();
  }

  /* ================= Isoclines ================= */
  (function () {
    var S = setup('iso-canvas', 560, 420);
    if (!S) { return; }
    var ctx = S.ctx, sel = $('iso-eq'), custom = $('iso-custom'), cIn = $('iso-c'), read = $('iso-read'), field = $('iso-field');
    var EQ = { a: ['x - y', 'y\'=x-y'], b: ['x^2 + y^2 - 1', 'y\'=x^2+y^2-1'], c: ['y*(1 - y)', 'y\'=y(1-y)'], d: ['-x/y', 'y\'=-x/y'], e: ['x*y', 'y\'=xy'], f: ['sin(x) - y/2', 'y\'=\\sin x-\\tfrac y2'], g: ['y^2 - x', 'y\'=y^2-x'] };
    var f = compile(EQ.a[0]), tex = EQ.a[1], sols = [];
    var X0 = -4, X1 = 4, Y0 = -3, Y1 = 3, W = 560, H = 420;
    function sx(x) { return (x - X0) / (X1 - X0) * W; } function sy(y) { return (Y1 - y) / (Y1 - Y0) * H; }
    function colC(c) { var t = (Math.atan(c) / (Math.PI / 2) + 1) / 2; return 'hsl(' + Math.round(220 - 200 * t) + ',55%,' + Math.round(42 + 6 * Math.abs(t - 0.5)) + '%)'; }
    function seg(x, y, m, len, col, w) { var d = Math.sqrt(1 + m * m), ux = 1 / d, uy = m / d, kx = W / (X1 - X0), ky = H / (Y1 - Y0); var L = len / Math.hypot(ux * kx, uy * ky); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(sx(x - ux * L), sy(y - uy * L)); ctx.lineTo(sx(x + ux * L), sy(y + uy * L)); ctx.stroke(); }
    function rk(x, y, h) { var k1 = f(x, y), k2 = f(x + h / 2, y + h / 2 * k1), k3 = f(x + h / 2, y + h / 2 * k2), k4 = f(x + h, y + h * k3); return y + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); }
    function solve(x, y) { var out = [], dir, k; [1, -1].forEach(function (s) { var pts = [], xx = x, yy = y; for (k = 0; k < 1600; k++) { var ny = rk(xx, yy, 0.01 * s); if (!isFinite(ny) || Math.abs(ny) > 20 || Math.abs(ny - yy) > 1) { break; } xx += 0.01 * s; yy = ny; pts.push([xx, yy]); if (xx < X0 - 0.2 || xx > X1 + 0.2) { break; } } out.push(pts); }); return out[1].reverse().concat([[x, y]]).concat(out[0]); }
    function draw() {
      var c0 = +cIn.value, cs = [-3, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 3], i, j;
      $('iso-cv').textContent = c0.toFixed(2);
      paper(ctx, W, H);
      ctx.strokeStyle = '#e8edf3'; ctx.lineWidth = 1;
      for (i = Math.ceil(X0); i <= X1; i++) { ctx.beginPath(); ctx.moveTo(sx(i), 0); ctx.lineTo(sx(i), H); ctx.stroke(); }
      for (j = Math.ceil(Y0); j <= Y1; j++) { ctx.beginPath(); ctx.moveTo(0, sy(j)); ctx.lineTo(W, sy(j)); ctx.stroke(); }
      ctx.strokeStyle = '#aab7c6'; ctx.beginPath(); ctx.moveTo(sx(0), 0); ctx.lineTo(sx(0), H); ctx.moveTo(0, sy(0)); ctx.lineTo(W, sy(0)); ctx.stroke();
      if (!f) { label(ctx, 'Could not read the expression.', 20, 30, RED, 'bold 13px sans-serif'); return; }
      if (field.checked) { for (i = 0; i <= 28; i++) { for (j = 0; j <= 21; j++) { var x = X0 + (i + 0.5) * (X1 - X0) / 29, y = Y0 + (j + 0.5) * (Y1 - Y0) / 22, m = f(x, y); if (isFinite(m)) { seg(x, y, m, 6, 'rgba(91,102,114,0.45)', 1); } } } }
      // family of isoclines with their slope marks
      cs.forEach(function (c) {
        ctx.strokeStyle = colC(c); ctx.globalAlpha = 0.45; ctx.lineWidth = 1.4;
        contour(ctx, function (x2, y2) { return f(x2, y2) - c; }, X0, X1, Y0, Y1, W, H, 140, 105); ctx.globalAlpha = 1;
      });
      // the chosen isocline, with slope marks on it
      ctx.strokeStyle = colC(c0); ctx.lineWidth = 3; contour(ctx, function (x2, y2) { return f(x2, y2) - c0; }, X0, X1, Y0, Y1, W, H, 180, 135);
      for (i = 0; i <= 70; i++) { for (j = 0; j <= 52; j++) { var xx = X0 + i * (X1 - X0) / 70, yy = Y0 + j * (Y1 - Y0) / 52, v = f(xx, yy) - c0; if (Math.abs(v) < 0.05 * (1 + Math.abs(c0)) && (i + j) % 2 === 0) { seg(xx, yy, c0, 9, INK, 1.8); } } }
      sols.forEach(function (s) { var pts = solve(s[0], s[1]); ctx.beginPath(); pts.forEach(function (p, k) { ctx[k ? 'lineTo' : 'moveTo'](sx(p[0]), sy(p[1])); }); ctx.strokeStyle = GOLD; ctx.lineWidth = 2.6; ctx.stroke(); ctx.beginPath(); ctx.arc(sx(s[0]), sy(s[1]), 4, 0, 2 * Math.PI); ctx.fillStyle = GOLD; ctx.fill(); });
      // legend of slopes
      cs.forEach(function (c, k) { ctx.fillStyle = colC(c); ctx.fillRect(10 + k * 30, H - 16, 26, 6); ctx.fillStyle = MUTED; ctx.font = '9px sans-serif'; ctx.fillText(String(c), 14 + k * 30, H - 20); });
      read.innerHTML = 'For \\(' + tex + '\\) the <em>isocline</em> of slope \\(c\\) is the curve \\(f(x,y)=c\\): every solution crosses it with slope \\(c\\). Drawing a family of isoclines with their short segments (the method before computers) sketches the solutions; ' +
        'the thick curve is \\(f(x,y)=' + c0.toFixed(2) + '\\). The isocline \\(c=0\\) is where solutions have horizontal tangents, their maxima and minima. Click to draw the solution through a point (gold, Runge&ndash;Kutta).';
    }
    S.cv.addEventListener('click', function (e) { var p = S.pos(e); sols.push([X0 + p[0] / W * (X1 - X0), Y1 - p[1] / H * (Y1 - Y0)]); if (sols.length > 12) { sols.shift(); } draw(); });
    sel.addEventListener('change', function () { if (sel.value === 'custom') { custom.disabled = false; f = compile(custom.value); tex = 'y\'=' + custom.value.replace(/\*/g, ''); } else { custom.disabled = true; f = compile(EQ[sel.value][0]); tex = EQ[sel.value][1]; } sols = []; draw(); });
    custom.addEventListener('input', function () { if (sel.value === 'custom') { f = compile(custom.value); tex = 'y\'=' + custom.value.replace(/\*/g, ''); sols = []; draw(); } });
    cIn.addEventListener('input', draw); field.addEventListener('change', draw);
    button('iso-clear', function () { sols = []; draw(); });
    sols = [[-3, 2], [-3, -1], [0, -2.5]]; draw();
  })();

  /* ================= Phase plane ================= */
  (function () {
    var S = setup('phase-canvas', 420, 420);
    if (!S) { return; }
    var ctx = S.ctx, sel = $('phase-sys'), read = $('phase-read'), ins = ['phase-a', 'phase-b', 'phase-c', 'phase-d'].map($), trajs = [];
    var W = 420, H = 420, L = 3.2;
    function sx(x) { return W / 2 + x / L * (W / 2); } function sy(y) { return H / 2 - y / L * (H / 2); }
    function F(x, y) {
      var s = sel.value;
      if (s === 'lin') { var a = +ins[0].value, b = +ins[1].value, c = +ins[2].value, d = +ins[3].value; return [a * x + b * y, c * x + d * y]; }
      if (s === 'pend') { return [y, -Math.sin(2 * x) * 1.2 - 0.15 * y]; }
      if (s === 'lv') { return [x * (1.2 - y) * 0.9 - 0 * x, y * (x - 1) * 0.9]; }
      return [y, 1.2 * (1 - x * x) * y - x];
    }
    function rk(p, h) { var k1 = F(p[0], p[1]), k2 = F(p[0] + h / 2 * k1[0], p[1] + h / 2 * k1[1]), k3 = F(p[0] + h / 2 * k2[0], p[1] + h / 2 * k2[1]), k4 = F(p[0] + h * k3[0], p[1] + h * k3[1]); return [p[0] + h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), p[1] + h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])]; }
    function draw() {
      var s = sel.value, i, j;
      ins.forEach(function (el) { el.disabled = s !== 'lin'; $(el.id + 'v').textContent = (+el.value).toFixed(1); });
      paper(ctx, W, H);
      ctx.strokeStyle = '#e8edf3'; for (i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(sx(i), 0); ctx.lineTo(sx(i), H); ctx.moveTo(0, sy(i)); ctx.lineTo(W, sy(i)); ctx.stroke(); }
      ctx.strokeStyle = '#aab7c6'; ctx.beginPath(); ctx.moveTo(sx(0), 0); ctx.lineTo(sx(0), H); ctx.moveTo(0, sy(0)); ctx.lineTo(W, sy(0)); ctx.stroke();
      for (i = 0; i <= 20; i++) { for (j = 0; j <= 20; j++) { var x = -L + (i + 0.5) * 2 * L / 21, y = -L + (j + 0.5) * 2 * L / 21, v = F(x, y), n = Math.hypot(v[0], v[1]); if (!n) { continue; } var ux = v[0] / n * 0.09, uy = v[1] / n * 0.09; ctx.strokeStyle = 'rgba(91,102,114,0.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx(x - ux), sy(y - uy)); ctx.lineTo(sx(x + ux), sy(y + uy)); ctx.stroke(); ctx.beginPath(); ctx.arc(sx(x + ux), sy(y + uy), 1.3, 0, 2 * Math.PI); ctx.fillStyle = 'rgba(91,102,114,0.6)'; ctx.fill(); } }
      ctx.lineWidth = 2.2; ctx.strokeStyle = RED; contour(ctx, function (x2, y2) { return F(x2, y2)[0]; }, -L, L, -L, L, W, H, 140, 140);
      ctx.strokeStyle = BLUE; contour(ctx, function (x2, y2) { return F(x2, y2)[1]; }, -L, L, -L, L, W, H, 140, 140);
      trajs.forEach(function (p0) {
        [1, -1].forEach(function (sg) {
          var p = p0.slice(); ctx.beginPath(); ctx.moveTo(sx(p[0]), sy(p[1]));
          for (var k = 0; k < 1500; k++) { p = rk(p, 0.012 * sg); if (Math.abs(p[0]) > 6 || Math.abs(p[1]) > 6) { break; } ctx.lineTo(sx(p[0]), sy(p[1])); }
          ctx.strokeStyle = sg > 0 ? GOLD : 'rgba(166,134,63,0.35)'; ctx.lineWidth = sg > 0 ? 2.4 : 1.4; ctx.stroke();
        });
        ctx.beginPath(); ctx.arc(sx(p0[0]), sy(p0[1]), 4, 0, 2 * Math.PI); ctx.fillStyle = GOLD; ctx.fill();
      });
      label(ctx, 'x\' = 0', 10, 18, RED, 'bold 12px sans-serif'); label(ctx, 'y\' = 0', 70, 18, BLUE, 'bold 12px sans-serif');
      var txt;
      if (s === 'lin') {
        var a = +ins[0].value, b = +ins[1].value, c = +ins[2].value, d = +ins[3].value, T = a + d, D = a * d - b * c, disc = T * T - 4 * D, kind;
        if (Math.abs(D) < 1e-9) { kind = 'degenerate (a line of equilibria)'; } else if (D < 0) { kind = 'a saddle'; } else if (disc < 0) { kind = Math.abs(T) < 1e-9 ? 'a centre' : T < 0 ? 'a stable spiral' : 'an unstable spiral'; } else { kind = T < 0 ? 'a stable node' : 'an unstable node'; }
        // eigenvectors for real eigenvalues
        if (disc >= 0 && Math.abs(D) > 1e-9) { [(T + Math.sqrt(disc)) / 2, (T - Math.sqrt(disc)) / 2].forEach(function (l) { var v = Math.abs(b) > 1e-9 ? [b, l - a] : Math.abs(c) > 1e-9 ? [l - d, c] : (Math.abs(l - a) < 1e-9 ? [1, 0] : [0, 1]), n = Math.hypot(v[0], v[1]); v = [v[0] / n, v[1] / n]; ctx.strokeStyle = 'rgba(46,125,91,0.8)'; ctx.setLineDash([6, 4]); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(sx(-4 * v[0]), sy(-4 * v[1])); ctx.lineTo(sx(4 * v[0]), sy(4 * v[1])); ctx.stroke(); ctx.setLineDash([]); }); }
        txt = '\\(\\begin{pmatrix}x\\\\y\\end{pmatrix}\'=\\begin{pmatrix}' + fm(a, 1) + '&' + fm(b, 1) + '\\\\' + fm(c, 1) + '&' + fm(d, 1) + '\\end{pmatrix}\\begin{pmatrix}x\\\\y\\end{pmatrix}\\), with \\(\\operatorname{tr}A=' + fm(T) + '\\), \\(\\det A=' + fm(D) + '\\), \\(\\Delta=(\\operatorname{tr}A)^2-4\\det A=' + fm(disc) + '\\): the origin is <strong>' + kind + '</strong>. Real eigenvalues give invariant lines (green, dashed).';
      } else if (s === 'pend') { txt = 'Damped pendulum \\(x\'=y,\\ y\'=-k\\sin x-\\gamma y\\): equilibria where the two nullclines cross; the bottom ones are stable spirals, the top ones saddles.'; }
      else if (s === 'lv') { txt = 'Lotka&ndash;Volterra \\(x\'=x(a-y),\\ y\'=y(x-1)\\), prey \\(x\\) and predators \\(y\\): closed orbits around the equilibrium \\((1,a)\\), where the nullclines cross.'; }
      else { txt = 'Van der Pol \\(x\'=y,\\ y\'=\\mu(1-x^2)y-x\\): every orbit except the origin tends to a single closed orbit, a limit cycle.'; }
      read.innerHTML = 'The nullclines are the isoclines of the system: on the red curve \\(x\'=0\\) the flow is vertical, on the blue curve \\(y\'=0\\) it is horizontal, and equilibria sit where they cross. ' + txt + ' Click to start a trajectory.';
    }
    S.cv.addEventListener('click', function (e) { var p = S.pos(e); trajs.push([(p[0] - W / 2) / (W / 2) * L, -(p[1] - H / 2) / (H / 2) * L]); if (trajs.length > 14) { trajs.shift(); } draw(); });
    ins.forEach(function (el) { el.addEventListener('input', draw); });
    sel.addEventListener('change', function () { trajs = sel.value === 'lv' ? [[0.5, 0.6], [1.5, 1.2], [0.3, 1.8]] : [[2, 1], [-2, -1], [1, -2], [-1, 2.5]]; draw(); });
    var PRE = { 'phase-saddle': [1, 0.5, 1, -1], 'phase-spiral': [-0.3, -1.5, 1.5, -0.3], 'phase-centre': [0, -1, 1, 0], 'phase-node': [-1.5, 0.3, 0.2, -0.6] };
    Object.keys(PRE).forEach(function (id) { button(id, function () { sel.value = 'lin'; ins.forEach(function (el, i) { el.value = PRE[id][i]; }); trajs = [[2, 1], [-2, -1], [1, -2], [-1, 2.5], [2.5, -2.5], [-2.5, 2.5]]; draw(); }); });
    button('phase-clear', function () { trajs = []; draw(); });
    trajs = [[2, 1], [-2, -1], [1, -2], [-1, 2.5], [2.5, -2.5]]; draw();
  })();
})();
