/* Eigenvalues and PCA; time series. */
(function () {
  'use strict';
  var NAVY = '#1f4e9c', INK = '#0b1f3a', GOLD = '#e8a317', RED = '#e0475b', GREEN = '#20a36b', BLUE = '#3b82f6', VIOLET = '#8b5cf6', TEAL = '#0ea5a4', MUTED = '#5b6672';
  var PAL = ['#3b82f6', '#e0475b', '#20a36b', '#e8a317', '#8b5cf6', '#0ea5a4', '#f97316', '#ec4899', '#64748b'];
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  function $(id) { return document.getElementById(id); }
  function setup(id, w, h) { var cv = $(id); if (!cv || !cv.getContext) { return null; } cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR); var ctx = cv.getContext('2d'); ctx.setTransform(DPR, 0, 0, DPR, 0, 0); return { cv: cv, ctx: ctx, w: w, h: h, pos: function (e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * w / r.width, (e.clientY - r.top) * h / r.height]; } }; }
  function button(id, fn) { var b = $(id); if (b) { b.addEventListener('click', fn); } }
  function fm(x, d) { if (!isFinite(x)) { return '\\infty'; } var p = Math.pow(10, d === undefined ? 3 : d), r = Math.round(x * p) / p; if (r === 0) { r = 0; } return String(r); }
  function gauss() { var u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function paper(ctx, W, H) { var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f1f5ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  function arrow(ctx, x0, y0, x1, y1, col, w) { var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy); if (L < 1) { return; } var ux = dx / L, uy = dy / L, h = Math.min(12, L * 0.5); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = w || 2.5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - ux * h * 0.8, y1 - uy * h * 0.8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - ux * h + uy * h * 0.45, y1 - uy * h - ux * h * 0.45); ctx.lineTo(x1 - ux * h - uy * h * 0.45, y1 - uy * h + ux * h * 0.45); ctx.closePath(); ctx.fill(); }
  function label(ctx, t, x, y, col, font) { ctx.font = font || 'italic bold 13px Georgia, serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y); }
  function onVisible(el, fn) { if (!el) { return; } if (!('IntersectionObserver' in window)) { fn(); return; } var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fn(); } }); io.observe(el); }
  function whenPlotly(fn) { if (window.Plotly) { fn(); } else { setTimeout(function () { whenPlotly(fn); }, 120); } }
  var LAYOUT = { font: { family: 'Segoe UI, sans-serif', size: 12, color: '#1c2530' }, paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: '#f8faff', margin: { l: 56, r: 18, t: 36, b: 46 }, legend: { orientation: 'h', y: -0.22 } };
  function plot(id, tr, extra) { whenPlotly(function () { var o = JSON.parse(JSON.stringify(LAYOUT)); Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; }); window.Plotly.react($(id), tr, o, { responsive: true, displaylogo: false }); }); }

  /* ================= Eigenvalues in the plane ================= */
  (function () {
    var S = setup('eig-canvas', 420, 420); if (!S) { return; }
    var ins = ['a', 'b', 'c', 'd'].map(function (k) { return $('eig-' + k); }), read = $('eig-read'), th = 0.7, pw = [];
    function draw() {
      var a = +ins[0].value, b = +ins[1].value, c = +ins[2].value, d = +ins[3].value, ctx = S.ctx, C = 210, s = 52;
      ins.forEach(function (el) { $(el.id + 'v').textContent = (+el.value).toFixed(1); });
      paper(ctx, 420, 420);
      ctx.strokeStyle = '#e3e9f5'; for (var g = -4; g <= 4; g++) { ctx.beginPath(); ctx.moveTo(C + g * s, 0); ctx.lineTo(C + g * s, 420); ctx.moveTo(0, C - g * s); ctx.lineTo(420, C - g * s); ctx.stroke(); }
      ctx.strokeStyle = '#94a3b8'; ctx.beginPath(); ctx.moveTo(0, C); ctx.lineTo(420, C); ctx.moveTo(C, 0); ctx.lineTo(C, 420); ctx.stroke();
      // unit circle and its image
      ctx.beginPath(); ctx.arc(C, C, s, 0, 2 * Math.PI); ctx.strokeStyle = 'rgba(31,78,156,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.beginPath(); for (var k = 0; k <= 120; k++) { var t = 2 * Math.PI * k / 120, x = Math.cos(t), y = Math.sin(t), X = a * x + b * y, Y = c * x + d * y; ctx[k ? 'lineTo' : 'moveTo'](C + X * s, C - Y * s); } ctx.closePath(); ctx.fillStyle = 'rgba(139,92,246,0.10)'; ctx.fill(); ctx.strokeStyle = VIOLET; ctx.lineWidth = 2; ctx.stroke();
      var T = a + d, D = a * d - b * c, disc = T * T - 4 * D, eig = [];
      if (disc >= 0) {
        [(T + Math.sqrt(disc)) / 2, (T - Math.sqrt(disc)) / 2].forEach(function (l, i) {
          var v = Math.abs(b) > 1e-9 ? [b, l - a] : Math.abs(c) > 1e-9 ? [l - d, c] : (i === 0 ? [1, 0] : [0, 1]), n = Math.hypot(v[0], v[1]); v = [v[0] / n, v[1] / n]; eig.push([l, v]);
          ctx.strokeStyle = i ? 'rgba(32,163,107,0.6)' : 'rgba(232,163,23,0.75)'; ctx.setLineDash([7, 5]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(C - 5 * s * v[0], C + 5 * s * v[1]); ctx.lineTo(C + 5 * s * v[0], C - 5 * s * v[1]); ctx.stroke(); ctx.setLineDash([]);
        });
      }
      var v0 = [Math.cos(th), Math.sin(th)], Av = [a * v0[0] + b * v0[1], c * v0[0] + d * v0[1]], cross = v0[0] * Av[1] - v0[1] * Av[0], par = Math.abs(cross) < 0.04 * Math.hypot(Av[0], Av[1]);
      arrow(ctx, C, C, C + v0[0] * s, C - v0[1] * s, NAVY, 3); arrow(ctx, C, C, C + Av[0] * s, C - Av[1] * s, par ? GOLD : RED, 3.4);
      ctx.beginPath(); ctx.arc(C + v0[0] * s, C - v0[1] * s, 7, 0, 2 * Math.PI); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = NAVY; ctx.lineWidth = 2; ctx.stroke();
      label(ctx, 'v', C + v0[0] * s + 8, C - v0[1] * s - 6, NAVY); label(ctx, 'Av', C + Av[0] * s + 8, C - Av[1] * s - 6, par ? GOLD : RED);
      pw.forEach(function (p, i) { ctx.beginPath(); ctx.arc(C + p[0] * s, C - p[1] * s, 3.5, 0, 2 * Math.PI); ctx.fillStyle = 'rgba(14,165,164,' + (0.3 + 0.7 * i / pw.length) + ')'; ctx.fill(); });
      read.innerHTML = '\\(A=\\begin{pmatrix}' + fm(a, 1) + '&' + fm(b, 1) + '\\\\' + fm(c, 1) + '&' + fm(d, 1) + '\\end{pmatrix}\\). An eigenvector is a direction that \\(A\\) only stretches: \\(Av=\\lambda v\\). Drag \\(v\\) around the circle: \\(Av\\) turns gold when it is parallel to \\(v\\). ' +
        'The eigenvalues are the roots of \\(\\det(A-\\lambda I)=\\lambda^2-(\\operatorname{tr}A)\\lambda+\\det A=\\lambda^2-' + fm(T, 2) + '\\lambda+' + fm(D, 2) + '\\): ' +
        (disc >= 0 ? '\\(\\lambda_1=' + fm(eig[0][0]) + ',\\ \\lambda_2=' + fm(eig[1][0]) + '\\), with eigenlines dashed. ' : '\\(\\lambda=' + fm(T / 2) + '\\pm' + fm(Math.sqrt(-disc) / 2) + 'i\\): complex, so no real direction is preserved and \\(A\\) rotates every vector. ') +
        'The unit circle goes to the violet ellipse, of area \\(\\pi|\\det A|=\\pi|\\lambda_1\\lambda_2|\\). ' + (pw.length ? 'Power iteration \\(v_{k+1}=Av_k/\\|Av_k\\|\\) (teal) converges to the eigenvector of the eigenvalue of largest modulus, at the rate \\(|\\lambda_2/\\lambda_1|^k\\).' : '');
    }
    var drag = false;
    function setv(e) { var p = S.pos(e); th = Math.atan2(210 - p[1], p[0] - 210); draw(); }
    S.cv.addEventListener('pointerdown', function (e) { drag = true; S.cv.setPointerCapture(e.pointerId); pw = []; setv(e); });
    S.cv.addEventListener('pointermove', function (e) { if (drag) { setv(e); } });
    S.cv.addEventListener('pointerup', function () { drag = false; });
    ins.forEach(function (el) { el.addEventListener('input', function () { pw = []; draw(); }); });
    button('eig-power', function () {
      var a = +ins[0].value, b = +ins[1].value, c = +ins[2].value, d = +ins[3].value, v = [Math.cos(th), Math.sin(th)], k = 0; pw = [];
      (function st() { var w = [a * v[0] + b * v[1], c * v[0] + d * v[1]], n = Math.hypot(w[0], w[1]) || 1; v = [w[0] / n, w[1] / n]; pw.push(v); th = Math.atan2(v[1], v[0]); draw(); if (++k < 25) { setTimeout(st, 140); } })();
    });
    var PRE = { 'eig-sym': [2, 1, 1, 2], 'eig-shear': [1, 1, 0, 1], 'eig-rot': [0, -1, 1, 0], 'eig-proj': [1, 0, 0, 0] };
    Object.keys(PRE).forEach(function (id) { button(id, function () { PRE[id].forEach(function (v, i) { ins[i].value = v; }); pw = []; draw(); }); });
    draw();
  })();

  /* ================= PCA ================= */
  (function () {
    var S = setup('pca2-canvas', 420, 420); if (!S) { return; }
    var rIn = $('pca2-r'), rat = $('pca2-s'), read = $('pca2-read'), pts = [], proj = true;
    function gen() { var r = +rIn.value, sr = +rat.value; pts = []; for (var i = 0; i < 140; i++) { var z1 = gauss(), z2 = gauss(), x = z1, y = r * z1 + Math.sqrt(1 - r * r) * z2; pts.push([sr * x, y]); } draw(); }
    function draw() {
      var ctx = S.ctx, C = 210, s = 55, n = pts.length;
      $('pca2-rv').textContent = (+rIn.value).toFixed(2); $('pca2-sv').textContent = (+rat.value).toFixed(2);
      paper(ctx, 420, 420);
      ctx.strokeStyle = '#e3e9f5'; for (var g = -4; g <= 4; g++) { ctx.beginPath(); ctx.moveTo(C + g * s, 0); ctx.lineTo(C + g * s, 420); ctx.moveTo(0, C - g * s); ctx.lineTo(420, C - g * s); ctx.stroke(); }
      var mx = 0, my = 0; pts.forEach(function (p) { mx += p[0]; my += p[1]; }); mx /= n; my /= n;
      var sxx = 0, syy = 0, sxy = 0; pts.forEach(function (p) { sxx += (p[0] - mx) * (p[0] - mx); syy += (p[1] - my) * (p[1] - my); sxy += (p[0] - mx) * (p[1] - my); }); sxx /= n - 1; syy /= n - 1; sxy /= n - 1;
      var T = sxx + syy, D = sxx * syy - sxy * sxy, l1 = T / 2 + Math.sqrt(T * T / 4 - D), l2 = T / 2 - Math.sqrt(T * T / 4 - D);
      var v1 = Math.abs(sxy) > 1e-12 ? [sxy, l1 - sxx] : (sxx >= syy ? [1, 0] : [0, 1]), nn = Math.hypot(v1[0], v1[1]); v1 = [v1[0] / nn, v1[1] / nn]; var v2 = [-v1[1], v1[0]];
      // ellipse of 2 sd
      ctx.beginPath(); for (var k = 0; k <= 100; k++) { var t = 2 * Math.PI * k / 100, u = 2 * Math.sqrt(l1) * Math.cos(t), w = 2 * Math.sqrt(l2) * Math.sin(t); ctx[k ? 'lineTo' : 'moveTo'](C + (mx + u * v1[0] + w * v2[0]) * s, C - (my + u * v1[1] + w * v2[1]) * s); }
      ctx.fillStyle = 'rgba(139,92,246,0.08)'; ctx.fill(); ctx.strokeStyle = 'rgba(139,92,246,0.5)'; ctx.stroke();
      pts.forEach(function (p) {
        var dx = p[0] - mx, dy = p[1] - my, t1 = dx * v1[0] + dy * v1[1], qx = mx + t1 * v1[0], qy = my + t1 * v1[1];
        if (proj) { ctx.strokeStyle = 'rgba(224,71,91,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(C + p[0] * s, C - p[1] * s); ctx.lineTo(C + qx * s, C - qy * s); ctx.stroke(); ctx.beginPath(); ctx.arc(C + qx * s, C - qy * s, 2.4, 0, 2 * Math.PI); ctx.fillStyle = GOLD; ctx.fill(); }
        var gr = ctx.createRadialGradient(C + p[0] * s - 1.5, C - p[1] * s - 1.5, 0.5, C + p[0] * s, C - p[1] * s, 5); gr.addColorStop(0, '#bfdbfe'); gr.addColorStop(1, BLUE);
        ctx.beginPath(); ctx.arc(C + p[0] * s, C - p[1] * s, 4.2, 0, 2 * Math.PI); ctx.fillStyle = gr; ctx.fill();
      });
      arrow(ctx, C + mx * s, C - my * s, C + (mx + 2 * Math.sqrt(l1) * v1[0]) * s, C - (my + 2 * Math.sqrt(l1) * v1[1]) * s, RED, 3.4);
      arrow(ctx, C + mx * s, C - my * s, C + (mx + 2 * Math.sqrt(l2) * v2[0]) * s, C - (my + 2 * Math.sqrt(l2) * v2[1]) * s, GREEN, 3.4);
      label(ctx, 'PC1', C + (mx + 2.1 * Math.sqrt(l1) * v1[0]) * s + 4, C - (my + 2.1 * Math.sqrt(l1) * v1[1]) * s, RED); label(ctx, 'PC2', C + (mx + 2.1 * Math.sqrt(l2) * v2[0]) * s + 4, C - (my + 2.1 * Math.sqrt(l2) * v2[1]) * s, GREEN);
      read.innerHTML = 'Principal components are the eigenvectors of the sample covariance \\(S=\\frac{1}{n-1}\\sum_i(x_i-\\bar x)(x_i-\\bar x)^\\top=\\begin{pmatrix}' + fm(sxx, 2) + '&' + fm(sxy, 2) + '\\\\' + fm(sxy, 2) + '&' + fm(syy, 2) + '\\end{pmatrix}\\), with eigenvalues \\(\\lambda_1=' + fm(l1, 3) + '\\ge\\lambda_2=' + fm(l2, 3) + '\\). ' +
        'PC1 is the direction of largest variance: it maximizes \\(u^\\top Su\\) over unit vectors, and the projections onto it (gold) keep a share \\(\\lambda_1/(\\lambda_1+\\lambda_2)=' + fm(100 * l1 / (l1 + l2), 1) + '\\%\\) of the total variance. Equivalently, PC1 is the line that minimizes the sum of squared perpendicular distances (red), unlike the regression line, which minimizes vertical distances. Drag points to move them.';
    }
    var drag = -1;
    S.cv.addEventListener('pointerdown', function (e) { var p = S.pos(e), bd = 10; drag = -1; pts.forEach(function (q, i) { var d = Math.hypot(210 + q[0] * 55 - p[0], 210 - q[1] * 55 - p[1]); if (d < bd) { bd = d; drag = i; } }); if (drag >= 0) { S.cv.setPointerCapture(e.pointerId); } });
    S.cv.addEventListener('pointermove', function (e) { if (drag < 0) { return; } var p = S.pos(e); pts[drag] = [(p[0] - 210) / 55, (210 - p[1]) / 55]; draw(); });
    S.cv.addEventListener('pointerup', function () { drag = -1; });
    [rIn, rat].forEach(function (el) { el.addEventListener('input', gen); }); button('pca2-new', gen); button('pca2-proj', function () { proj = !proj; draw(); });
    gen();
  })();

  /* ================= PCA of market returns (real data) ================= */
  (function () {
    var root = $('pcam-scree'); if (!root) { return; }
    var read = $('pcam-read');
    function jac(A, n) { var V = []; for (var i = 0; i < n; i++) { V.push([]); for (var j = 0; j < n; j++) { V[i].push(i === j ? 1 : 0); } } for (var sw = 0; sw < 20; sw++) { for (var p = 0; p < n - 1; p++) { for (var q = p + 1; q < n; q++) { var apq = A[p][q]; if (Math.abs(apq) < 1e-14) { continue; } var th = (A[q][q] - A[p][p]) / (2 * apq), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c, k; for (k = 0; k < n; k++) { var a1 = A[k][p], a2 = A[k][q]; A[k][p] = c * a1 - s * a2; A[k][q] = s * a1 + c * a2; } for (k = 0; k < n; k++) { var b1 = A[p][k], b2 = A[q][k]; A[p][k] = c * b1 - s * b2; A[q][k] = s * b1 + c * b2; } for (k = 0; k < n; k++) { var v1 = V[k][p], v2 = V[k][q]; V[k][p] = c * v1 - s * v2; V[k][q] = s * v1 + c * v2; } } } } var vals = A.map(function (r, i) { return r[i]; }), idx = vals.map(function (_, i) { return i; }).sort(function (x, y) { return vals[y] - vals[x]; }); return { vals: idx.map(function (i) { return vals[i]; }), vecs: idx.map(function (i) { return V.map(function (r) { return r[i]; }); }) }; }
    onVisible(root, function () {
      fetch('data/markets_weekly.json').then(function (r) { return r.json(); }).then(function (D) {
        var keys = Object.keys(D.series), T = D.dates.length, rows = [];
        for (var t = 1; t < T; t++) { var ok = keys.every(function (k) { return D.series[k][t] && D.series[k][t - 1]; }); if (ok) { rows.push(keys.map(function (k) { return Math.log(D.series[k][t] / D.series[k][t - 1]); })); } }
        var n = keys.length, m = rows.length, mu = keys.map(function (_, j) { return rows.reduce(function (a, r) { return a + r[j]; }, 0) / m; }), sd = keys.map(function (_, j) { return Math.sqrt(rows.reduce(function (a, r) { return a + Math.pow(r[j] - mu[j], 2); }, 0) / (m - 1)); });
        var Cm = keys.map(function (_, i) { return keys.map(function (_, j) { return rows.reduce(function (a, r) { return a + (r[i] - mu[i]) * (r[j] - mu[j]); }, 0) / ((m - 1) * sd[i] * sd[j]); }); });
        var E = jac(Cm.map(function (r) { return r.slice(); }), n), tot = E.vals.reduce(function (a, b) { return a + b; }, 0), cum = 0;
        plot('pcam-scree', [{ x: E.vals.map(function (_, i) { return 'PC' + (i + 1); }), y: E.vals.map(function (v) { return v / tot; }), type: 'bar', marker: { color: E.vals.map(function (_, i) { return PAL[i % PAL.length]; }) }, name: 'share of variance' }, { x: E.vals.map(function (_, i) { return 'PC' + (i + 1); }), y: E.vals.map(function (v) { cum += v / tot; return cum; }), mode: 'lines+markers', name: 'cumulative', line: { color: INK, width: 2.5 } }], { title: { text: 'Scree plot of the correlation matrix of ' + n + ' stock indices', font: { size: 13 } }, yaxis: { tickformat: '.0%' }, height: 330 });
        var sgn = E.vecs[0].reduce(function (a, b) { return a + b; }, 0) < 0 ? -1 : 1;
        plot('pcam-load', [{ x: keys.map(function (k) { return k.replace(/_/g, ' '); }), y: E.vecs[0].map(function (v) { return sgn * v; }), type: 'bar', name: 'PC1', marker: { color: RED } }, { x: keys.map(function (k) { return k.replace(/_/g, ' '); }), y: E.vecs[1], type: 'bar', name: 'PC2', marker: { color: GREEN } }], { title: { text: 'Loadings of the first two components', font: { size: 13 } }, barmode: 'group', height: 330 });
        read.innerHTML = 'Weekly log returns of ' + n + ' stock indices on ' + m + ' common weeks, standardized, so PCA diagonalizes the correlation matrix \\(R=V\\Lambda V^\\top\\). The first component explains \\(' + fm(100 * E.vals[0] / tot, 1) + '\\%\\) of the variance and loads with the same sign on every market: a global market factor. The second separates regions. With \\(n\\) variables, the eigenvalues add up to \\(\\operatorname{tr}R=n\\).';
        if (window.GalTable) { window.GalTable('pcam-table', ['index'].concat(E.vals.slice(0, 4).map(function (_, i) { return 'PC' + (i + 1) + ' loading'; })), keys.map(function (k, i) { return [k].concat(E.vecs.slice(0, 4).map(function (v) { return v[i]; })); }), 'pca_loadings.csv', 3); }
      });
    });
  })();

  /* ================= Time series: ARMA ================= */
  function acf(x, L) { var n = x.length, m = x.reduce(function (a, b) { return a + b; }, 0) / n, c0 = x.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0), out = []; for (var k = 1; k <= L; k++) { var s = 0; for (var t = k; t < n; t++) { s += (x[t] - m) * (x[t - k] - m); } out.push(s / c0); } return out; }
  function pacf(r) { var L = r.length, out = [], phi = []; for (var k = 1; k <= L; k++) { var num = r[k - 1], den = 1; for (var j = 1; j < k; j++) { num -= phi[j - 1] * r[k - j - 1]; den -= phi[j - 1] * r[j - 1]; } var pk = num / den, nphi = []; for (j = 1; j < k; j++) { nphi.push(phi[j - 1] - pk * phi[k - j - 1]); } nphi.push(pk); phi = nphi; out.push(pk); } return out; }
  (function () {
    var root = $('arma-series'); if (!root) { return; }
    var ins = ['p1', 'p2', 't1', 'n'].map(function (k) { return $('arma-' + k); }), read = $('arma-read'), eps = [];
    function gen() { eps = []; for (var i = 0; i < 1200; i++) { eps.push(gauss()); } draw(); }
    function draw() {
      var p1 = +ins[0].value, p2 = +ins[1].value, t1 = +ins[2].value, n = +ins[3].value;
      ins.forEach(function (el) { $(el.id + 'v').textContent = (+el.value).toFixed(el.id === 'arma-n' ? 0 : 2); });
      var x = [0, 0], burn = 200;
      for (var t = 2; t < n + burn; t++) { x.push(p1 * x[t - 1] + p2 * x[t - 2] + eps[t % 1200] + t1 * eps[(t - 1) % 1200]); if (Math.abs(x[t]) > 1e6) { x[t] = NaN; } }
      x = x.slice(burn);
      var stat = (p1 + p2 < 1) && (p2 - p1 < 1) && (Math.abs(p2) < 1);
      var r = acf(x.filter(isFinite), 24), pr = pacf(r), band = 1.96 / Math.sqrt(n), lags = r.map(function (_, i) { return i + 1; });
      plot('arma-series', [{ y: x, mode: 'lines', line: { color: stat ? '#3b82f6' : '#e0475b', width: 1.6 }, name: 'X_t' }], { title: { text: stat ? 'A stationary ARMA(2,1) path' : 'Outside the stationarity triangle: the path explodes', font: { size: 13 } }, height: 280, showlegend: false });
      var bands = function (id, vals, title, col) { plot(id, [{ x: lags, y: vals, type: 'bar', marker: { color: vals.map(function (v) { return Math.abs(v) > band ? col : 'rgba(100,116,139,0.55)'; }) }, name: title }, { x: [0.5, 24.5], y: [band, band], mode: 'lines', line: { color: GOLD, dash: 'dash' }, name: '±1.96/√n' }, { x: [0.5, 24.5], y: [-band, -band], mode: 'lines', line: { color: GOLD, dash: 'dash' }, showlegend: false }], { title: { text: title, font: { size: 13 } }, yaxis: { range: [-1, 1] }, height: 260, showlegend: false }); };
      bands('arma-acf', r, 'Autocorrelation function', BLUE); bands('arma-pacf', pr, 'Partial autocorrelation function', VIOLET);
      read.innerHTML = '\\(X_t=' + fm(p1, 2) + 'X_{t-1}' + (p2 < 0 ? '' : '+') + fm(p2, 2) + 'X_{t-2}+\\varepsilon_t' + (t1 < 0 ? '' : '+') + fm(t1, 2) + '\\varepsilon_{t-1}\\), with \\(\\varepsilon_t\\) white noise. The AR part is stationary exactly when the roots of \\(1-\\phi_1z-\\phi_2z^2\\) lie outside the unit circle, the triangle \\(\\phi_1+\\phi_2<1,\\ \\phi_2-\\phi_1<1,\\ |\\phi_2|<1\\) (' + (stat ? 'inside' : '<strong style="color:#e0475b">outside</strong>') + '). ' +
        'Identification: an AR(\\(p\\)) has a PACF that cuts off after lag \\(p\\) and an ACF that decays; an MA(\\(q\\)) has an ACF that cuts off after lag \\(q\\). Bars beyond \\(\\pm1.96/\\sqrt n\\) are significant at 5%.';
    }
    ins.forEach(function (el) { el.addEventListener('input', draw); }); button('arma-new', gen);
    var PRE = { 'arma-ar1': [0.8, 0, 0], 'arma-ar2': [1.2, -0.6, 0], 'arma-ma1': [0, 0, 0.8], 'arma-rw': [1, 0, 0] };
    Object.keys(PRE).forEach(function (id) { button(id, function () { PRE[id].forEach(function (v, i) { ins[i].value = v; }); draw(); }); });
    onVisible(root, gen);
  })();

  /* ================= Time series: real returns, volatility clustering, forecasting ================= */
  (function () {
    var root = $('tsr-price'); if (!root) { return; }
    var sel = $('tsr-market'), hIn = $('tsr-h'), read = $('tsr-read'), D = null;
    function draw() {
      var k = sel.value, s = D.series[k], dates = [], lp = [], r = [], rd = [];
      s.forEach(function (v, t) { if (v) { dates.push(D.dates[t]); lp.push(Math.log(v)); } });
      for (var t = 1; t < lp.length; t++) { r.push(lp[t] - lp[t - 1]); rd.push(dates[t]); }
      var lam = 0.94, v = r.slice(0, 20).reduce(function (a, b) { return a + b * b; }, 0) / 20, ew = [];
      r.forEach(function (x) { ew.push(Math.sqrt(52 * v)); v = lam * v + (1 - lam) * x * x; });
      plot('tsr-price', [{ x: dates, y: lp.map(Math.exp), mode: 'lines', line: { color: NAVY, width: 1.8 }, name: 'close' }], { title: { text: k.replace(/_/g, ' ') + ': weekly close (log scale)', font: { size: 13 } }, yaxis: { type: 'log' }, height: 280, showlegend: false });
      plot('tsr-ret', [{ x: rd, y: r, mode: 'lines', line: { color: 'rgba(224,71,91,0.8)', width: 1 }, name: 'r_t', yaxis: 'y' }, { x: rd, y: ew, mode: 'lines', line: { color: GOLD, width: 2.2 }, name: 'EWMA volatility (λ = 0.94), annualized', yaxis: 'y2' }],
        { title: { text: 'Returns and their volatility: calm and stormy periods', font: { size: 13 } }, yaxis: { tickformat: '.0%', title: 'weekly return' }, yaxis2: { overlaying: 'y', side: 'right', tickformat: '.0%', title: 'volatility' }, height: 300 });
      var r1 = acf(r, 20), r2 = acf(r.map(function (x) { return x * x; }), 20), band = 1.96 / Math.sqrt(r.length), lags = r1.map(function (_, i) { return i + 1; });
      plot('tsr-acf', [{ x: lags, y: r1, type: 'bar', name: 'ACF of r_t', marker: { color: BLUE } }, { x: lags, y: r2, type: 'bar', name: 'ACF of r_t²', marker: { color: RED } }, { x: [0.5, 20.5], y: [band, band], mode: 'lines', line: { color: GOLD, dash: 'dash' }, name: '±1.96/√n' }, { x: [0.5, 20.5], y: [-band, -band], mode: 'lines', line: { color: GOLD, dash: 'dash' }, showlegend: false }], { title: { text: 'Returns are nearly uncorrelated; their squares are not', font: { size: 13 } }, barmode: 'group', height: 280 });
      // AR(1) on the log price with drift: forecast with intervals
      var h = +hIn.value, n = lp.length, last = lp.slice(-260), mu = r.slice(-260).reduce(function (a, b) { return a + b; }, 0) / 260, sd = Math.sqrt(r.slice(-260).reduce(function (a, b) { return a + (b - mu) * (b - mu); }, 0) / 259);
      $('tsr-hv').textContent = h;
      var fx = [], fy = [], up = [], dn = [], L0 = lp[n - 1];
      for (var j = 0; j <= h; j++) { fx.push('h+' + j); fy.push(Math.exp(L0 + mu * j)); up.push(Math.exp(L0 + mu * j + 1.96 * sd * Math.sqrt(j))); dn.push(Math.exp(L0 + mu * j - 1.96 * sd * Math.sqrt(j))); }
      var hx = dates.slice(-104), hy = lp.slice(-104).map(Math.exp), lastDate = new Date(dates[dates.length - 1]), fdates = fy.map(function (_, j) { var d = new Date(lastDate.getTime() + 7 * 864e5 * j); return d.toISOString().slice(0, 10); });
      plot('tsr-fc', [{ x: hx, y: hy, mode: 'lines', name: 'last two years', line: { color: NAVY, width: 2 } }, { x: fdates.concat(fdates.slice().reverse()), y: up.concat(dn.slice().reverse()), fill: 'toself', fillcolor: 'rgba(139,92,246,0.18)', line: { color: 'rgba(0,0,0,0)' }, name: '95% interval' }, { x: fdates, y: fy, mode: 'lines', name: 'forecast', line: { color: VIOLET, width: 2.5, dash: 'dash' } }], { title: { text: 'Random walk with drift: forecast and widening interval', font: { size: 13 } }, height: 300 });
      read.innerHTML = 'Weekly closes \\(P_t\\) of ' + k.replace(/_/g, ' ') + '. The log price behaves like a random walk with drift, \\(\\log P_t=\\log P_{t-1}+\\mu+\\varepsilon_t\\): the returns \\(r_t\\) show almost no autocorrelation (an efficient market leaves little to forecast), but \\(r_t^2\\) is strongly autocorrelated: <em>volatility clustering</em>, the fact behind ARCH and GARCH models. ' +
        'The EWMA estimate \\(\\sigma_t^2=\\lambda\\sigma_{t-1}^2+(1-\\lambda)r_{t-1}^2\\) (RiskMetrics) follows it. The \\(h\\)-step forecast of \\(\\log P\\) is \\(\\log P_T+h\\hat\\mu\\), with standard error \\(\\hat\\sigma\\sqrt h\\): uncertainty grows like the square root of the horizon. Data: Yahoo Finance.';
      if (window.GalTable) { window.GalTable('tsr-table', ['week', 'close', 'log return', 'EWMA volatility'], rd.map(function (d, i) { return [d, Math.exp(lp[i + 1]), r[i], ew[i]]; }), 'weekly_' + k + '.csv', 4); }
    }
    sel.addEventListener('change', draw); hIn.addEventListener('input', draw);
    onVisible(root, function () { fetch('data/markets_weekly.json').then(function (r) { return r.json(); }).then(function (j) { D = j; sel.innerHTML = Object.keys(D.series).map(function (k) { return '<option value="' + k + '"' + (k === 'Mexico_IPC' ? ' selected' : '') + '>' + k.replace(/_/g, ' ') + '</option>'; }).join(''); draw(); }); });
  })();
})();
