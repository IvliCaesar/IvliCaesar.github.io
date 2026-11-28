/* Research figures: Gumbel cover times, gene panels, Hi-C spectra. */
(function () {
  'use strict';
  var NAVY = '#17385c', INK = '#0b1f3a', GOLD = '#a6863f', RED = '#b23a48', GREEN = '#2e7d5b', BLUE = '#2b5ea7', MUTED = '#5b6672';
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
  function fm(x, d) { var p = Math.pow(10, d === undefined ? 2 : d), r = Math.round(x * p) / p; if (r === 0) { r = 0; } return (r < 0 ? '−' : '') + Math.abs(r).toFixed(d === undefined ? 2 : d); }
  function paper(ctx, W, H) { var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f4f7fb'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  function label(ctx, txt, x, y, col, font, align) { ctx.font = font || '11px sans-serif'; ctx.textAlign = align || 'left'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.strokeText(txt, x, y); ctx.fillStyle = col; ctx.fillText(txt, x, y); ctx.textAlign = 'left'; }
  function gauss() { var u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function onVisible(el, fn) { if (!('IntersectionObserver' in window)) { fn(); return; } var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fn(); } }); io.observe(el); }
  function hist(ctx, vals, lo, hi, bins, X0, Y0, W, H, dens, col) {
    var c = new Array(bins).fill(0), n = 0;
    vals.forEach(function (v) { var k = Math.floor((v - lo) / (hi - lo) * bins); if (k >= 0 && k < bins) { c[k]++; } n++; });
    var bw = W / bins, mx = 0, k, d = [];
    for (k = 0; k < bins; k++) { d.push(c[k] / (n * (hi - lo) / bins)); }
    var top = 0; for (k = 0; k < bins; k++) { top = Math.max(top, d[k]); }
    var x0 = lo; for (k = 0; k <= 200; k++) { var x = lo + (hi - lo) * k / 200; top = Math.max(top, dens(x)); }
    top *= 1.08;
    for (k = 0; k < bins; k++) {
      var h = d[k] / top * H, g = ctx.createLinearGradient(0, Y0 - h, 0, Y0); g.addColorStop(0, col || '#4f75a8'); g.addColorStop(1, 'rgba(79,117,168,0.3)');
      ctx.fillStyle = g; ctx.fillRect(X0 + k * bw + 0.5, Y0 - h, bw - 1, h);
    }
    ctx.beginPath(); for (k = 0; k <= 300; k++) { var xx = lo + (hi - lo) * k / 300; ctx[k ? 'lineTo' : 'moveTo'](X0 + (xx - lo) / (hi - lo) * W, Y0 - dens(xx) / top * H); }
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.strokeStyle = '#aab7c6'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X0 + W, Y0); ctx.stroke();
    return top;
  }

  /* ================= Gumbel fluctuations of cover times ================= */
  (function () {
    var S = setup('gum-canvas', 340, 340), P = setup('gum-plot', 360, 220);
    if (!S || !P) { return; }
    var ctx = S.ctx, pc = P.ctx, read = $('gum-read'), data = null, which = 'n16', view = 'cov';
    var n = 10, beta = 2, eps = 0.16, th = [], hit = [], t = 0, cover = null, live = [], running = false;
    var lam = (n * n - 1) * eps / (24 * Math.PI);
    function start() {
      th = []; for (var i = 0; i < n; i++) { th.push(2 * Math.PI * (i + 0.5) / n + 0.15 * gauss() / n); }
      th.sort(function (a, b) { return a - b; });
      for (var k = 0; k < 400; k++) { step(0.002, false); }
      hit = new Array(n).fill(false); t = 0; cover = null;
    }
    function gaps() { var g = []; for (var j = 0; j < n - 1; j++) { g.push(th[j + 1] - th[j]); } g.push(th[0] + 2 * Math.PI - th[n - 1]); return g; }
    function step(dtmax, track) {
      var g = gaps(), gmin = Math.min.apply(null, g), dt = Math.min(dtmax, 0.03 * gmin * gmin * beta * n / 4), sig = Math.sqrt(2 / (beta * n));
      var dr = new Array(n).fill(0), j, k;
      for (j = 0; j < n; j++) { for (k = j + 1; k < n; k++) { var c = 1 / Math.tan(0.5 * (th[j] - th[k])); dr[j] += c; dr[k] -= c; } }
      var nw = th.map(function (x, i) { return x + dr[i] * 0.5 / n * dt + sig * Math.sqrt(dt) * gauss(); });
      for (j = 0; j < n - 1; j++) { if (nw[j + 1] - nw[j] <= 0) { return; } }
      if (nw[0] + 2 * Math.PI - nw[n - 1] <= 0) { return; }
      th = nw; t += dt;
      if (track) { var g2 = gaps(); for (j = 0; j < n; j++) { if (!hit[j] && g2[j] <= eps) { hit[j] = true; } } if (!cover && hit.every(function (h) { return h; })) { cover = t; live.push(lam * t - Math.log(n)); } }
    }
    function drawCircle() {
      var W = 340, C = 170, R = 128;
      paper(ctx, W, W);
      var g = ctx.createRadialGradient(C, C, 20, C, C, R + 20); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e9eef5');
      ctx.beginPath(); ctx.arc(C, C, R + 18, 0, 2 * Math.PI); ctx.fillStyle = g; ctx.fill();
      var gp = gaps();
      for (var j = 0; j < n; j++) {
        var a0 = th[j], a1 = th[j] + gp[j];
        ctx.beginPath(); ctx.arc(C, C, R, -a0, -a1, true);
        ctx.strokeStyle = hit[j] ? GOLD : 'rgba(23,56,92,0.35)'; ctx.lineWidth = hit[j] ? 7 : 4; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineCap = 'butt';
        if (gp[j] < 2.2 * eps) { ctx.beginPath(); ctx.arc(C, C, R + 12, -a0, -a1, true); ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.stroke(); }
      }
      th.forEach(function (a) {
        var x = C + R * Math.cos(a), y = C - R * Math.sin(a), gg = ctx.createRadialGradient(x - 2, y - 2, 1, x, y, 7);
        gg.addColorStop(0, '#a9c3ea'); gg.addColorStop(1, NAVY); ctx.beginPath(); ctx.arc(x, y, 6.5, 0, 2 * Math.PI); ctx.fillStyle = gg; ctx.fill();
      });
      var nh = hit.filter(function (h) { return h; }).length;
      ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.font = 'bold 22px Georgia, serif'; ctx.fillText(nh + ' / ' + n, C, C - 4);
      ctx.font = '12px sans-serif'; ctx.fillStyle = MUTED; ctx.fillText('spacings covered', C, C + 14);
      ctx.fillText('t = ' + t.toFixed(2), C, C + 32);
      if (cover) { ctx.fillStyle = GOLD; ctx.font = 'bold 13px sans-serif'; ctx.fillText('cover time ' + cover.toFixed(2), C, C + 52); }
      ctx.textAlign = 'left';
    }
    function gumbel(x) { return Math.exp(-x - Math.exp(-x)); }
    function plot() {
      var W = 360, H = 220;
      paper(pc, W, H);
      if (!data) { return; }
      var vals = view === 'cov' ? data[which].g : data[which].i;
      if (view === 'cov') { hist(pc, vals, -3, 6, 36, 24, H - 26, W - 40, H - 50, gumbel); }
      else { hist(pc, vals, 0, 5, 30, 24, H - 26, W - 40, H - 50, function (x) { return Math.exp(-x); }); }
      pc.fillStyle = MUTED; pc.font = '10px sans-serif';
      if (view === 'cov') { [-2, 0, 2, 4, 6].forEach(function (x) { pc.fillText(String(x), 24 + (x + 3) / 9 * (W - 40) - 3, H - 12); }); pc.fillText('λₙ τ_cov − log n', W / 2 - 34, H - 1); }
      else { [0, 1, 2, 3, 4, 5].forEach(function (x) { pc.fillText(String(x), 24 + x / 5 * (W - 40) - 3, H - 12); }); pc.fillText('λₙ τᵢ', W / 2 - 10, H - 1); }
      label(pc, vals.length + (view === 'cov' ? ' simulated cover times' : ' simulated hitting times') + ' · gold: ' + (view === 'cov' ? 'Gumbel e^(−x−e^(−x))' : 'exponential e^(−x)'), 28, 14, INK);
      var m = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
      read.innerHTML = 'Circular Dyson Brownian motion at \\(\\beta=2\\): \\(d\\theta_j=\\sqrt{2/(\\beta n)}\\,dB_j+\\frac{1}{2n}\\sum_{k\\ne j}\\cot\\frac{\\theta_j-\\theta_k}{2}\\,dt\\). ' +
        'Each spacing turns gold the first time it falls below \\(\\varepsilon\\). When near-collisions are rarer than the relaxation of the spectrum, the hitting times become a Poisson process and ' +
        '\\[\\mathbb P\\Bigl(\\tfrac{(n^2-1)\\varepsilon}{24\\pi}\\,\\tau_{\\mathrm{cov}}-\\log n\\le x\\Bigr)\\longrightarrow e^{-e^{-x}}.\\]' +
        'The histogram shows the simulations of the paper (' + (which === 'n16' ? '\\(n=16\\), \\(n\\varepsilon=0.03\\)' : '\\(n=64\\), \\(n\\varepsilon=0.25\\)') + ', mean ' + fm(m, 2) + '); the rate comes from the flux of a Bessel process of dimension \\(\\beta+1\\) and an exact identity for the circular ensemble, with no fitted parameter.';
    }
    function loop() {
      if (running) {
        for (var k = 0; k < 40; k++) { step(0.004, true); }
        drawCircle();
        if (cover && t > cover + 1.5) { start(); }
      }
      requestAnimationFrame(loop);
    }
    button('gum-run', function () { running = !running; $('gum-run').textContent = running ? 'Pause' : 'Run'; });
    button('gum-new', function () { start(); drawCircle(); });
    document.querySelectorAll('input[name="gum-data"]').forEach(function (el) { el.addEventListener('change', function () { which = el.value; plot(); }); });
    document.querySelectorAll('input[name="gum-view"]').forEach(function (el) { el.addEventListener('change', function () { view = el.value; plot(); }); });
    start(); drawCircle(); plot();
    onVisible(S.cv, function () {
      fetch('gumbel-data.json').then(function (r) { return r.json(); }).then(function (d) { data = d; plot(); }).catch(function () {});
      running = true; loop();
    });
  })();

  /* ================= Gene panels ================= */
  (function () {
    var S = setup('panel-canvas', 300, 300), P = setup('panel-plot', 360, 230);
    if (!S || !P) { return; }
    var ctx = S.ctx, pc = P.ctx, kIn = $('panel-K'), sIn = $('panel-s'), mIn = $('panel-m'), nIn = $('panel-n'), read = $('panel-read');
    var G = 160, K, lamb, M, D, order, curve, rcurve, floor;
    function solveSym(A, k) { // inverse of a small SPD matrix by Gauss-Jordan
      var n = k, I = [], i, j, r;
      var B = A.map(function (row, i2) { return row.concat(row.map(function (_, j2) { return i2 === j2 ? 1 : 0; })); });
      for (i = 0; i < n; i++) {
        var p = B[i][i];
        for (j = 0; j < 2 * n; j++) { B[i][j] /= p; }
        for (r = 0; r < n; r++) { if (r === i) { continue; } var f = B[r][i]; for (j = 0; j < 2 * n; j++) { B[r][j] -= f * B[i][j]; } }
      }
      for (i = 0; i < n; i++) { I.push(B[i].slice(n)); }
      return I;
    }
    function det(A) { var n = A.length, B = A.map(function (r) { return r.slice(); }), d = 1; for (var i = 0; i < n; i++) { var p = B[i][i]; d *= p; for (var r = i + 1; r < n; r++) { var f = B[r][i] / p; for (var j = i; j < n; j++) { B[r][j] -= f * B[i][j]; } } } return d; }
    function model() {
      K = +kIn.value; var s2 = Math.pow(+sIn.value, 2);
      lamb = []; for (var k = 0; k < K; k++) { lamb.push(3 / (k + 1)); }
      M = []; D = [];
      for (var g = 0; g < G; g++) { var sc = 0.25 + Math.random() * 0.9; M.push(lamb.map(function () { return sc * gauss(); })); D.push(s2 * (0.4 + 1.2 * Math.random())); }
      // greedy panel by information
      var A = lamb.map(function (l, i) { return lamb.map(function (_, j) { return i === j ? 1 / l : 0; }); });
      var used = new Array(G).fill(false); order = []; curve = []; floor = [];
      for (var m = 0; m < 60; m++) {
        var Pm = solveSym(A, K), best = -1, bv = -1;
        for (g = 0; g < G; g++) { if (used[g]) { continue; } var v = 0; for (var i = 0; i < K; i++) { for (var j = 0; j < K; j++) { v += M[g][i] * Pm[i][j] * M[g][j]; } } v /= D[g]; if (v > bv) { bv = v; best = g; } }
        used[best] = true; order.push(best);
        for (i = 0; i < K; i++) { for (j = 0; j < K; j++) { A[i][j] += M[best][i] * M[best][j] / D[best]; } }
        var Pn = solveSym(A, K), tr = 0; for (i = 0; i < K; i++) { tr += Pn[i][i]; }
        curve.push(tr); floor.push(K * Math.pow(det(Pn), 1 / K));
      }
      // a random panel
      var perm = []; for (g = 0; g < G; g++) { perm.push(g); } for (g = G - 1; g > 0; g--) { var q = Math.floor(Math.random() * (g + 1)), t = perm[g]; perm[g] = perm[q]; perm[q] = t; }
      A = lamb.map(function (l, i) { return lamb.map(function (_, j) { return i === j ? 1 / l : 0; }); }); rcurve = [];
      for (m = 0; m < 60; m++) { var b = perm[m]; for (i = 0; i < K; i++) { for (j = 0; j < K; j++) { A[i][j] += M[b][i] * M[b][j] / D[b]; } } var Pr = solveSym(A, K), tr2 = 0; for (i = 0; i < K; i++) { tr2 += Pr[i][i]; } rcurve.push(tr2); }
      draw();
    }
    function draw() {
      var W = 300, m = +mIn.value, n = +nIn.value, trL = lamb.reduce(function (a, b) { return a + b; }, 0);
      $('panel-Kv').textContent = K; $('panel-sv').textContent = (+sIn.value).toFixed(2); $('panel-mv').textContent = m; $('panel-nv').textContent = n;
      paper(ctx, W, W);
      var mx = 0; M.forEach(function (r) { mx = Math.max(mx, Math.abs(r[0]), Math.abs(r[1] || 0)); });
      ctx.strokeStyle = '#e3e9f0'; ctx.beginPath(); ctx.moveTo(150, 10); ctx.lineTo(150, 290); ctx.moveTo(10, 150); ctx.lineTo(290, 150); ctx.stroke();
      var sel = {}; order.slice(0, m).forEach(function (g, i) { sel[g] = i + 1; });
      M.forEach(function (r, g) {
        var x = 150 + r[0] / mx * 130, y = 150 - (r[1] || 0) / mx * 130, on = sel[g];
        ctx.beginPath(); ctx.arc(x, y, on ? 5.5 : 3, 0, 2 * Math.PI);
        ctx.fillStyle = on ? GOLD : 'rgba(43,94,167,' + (0.25 + 0.5 * Math.min(1, 0.5 / D[g])).toFixed(2) + ')'; ctx.fill();
        if (on && on <= 12) { label(ctx, String(on), x + 6, y - 5, INK, '10px sans-serif'); }
      });
      label(ctx, 'genes by their loadings on the first two latent factors', 10, 292, MUTED, '10px sans-serif');
      var Wp = 360, Hp = 230, X0 = 34, Y0 = Hp - 26, Wd = Wp - 46, Hh = Hp - 48;
      paper(pc, Wp, Hp);
      function X(mm) { return X0 + (mm - 1) / 59 * Wd; }
      function Y(v) { return Y0 - Math.min(1, v / trL) * Hh; }
      pc.strokeStyle = '#e8edf3'; [0, 0.25, 0.5, 0.75, 1].forEach(function (v) { pc.beginPath(); pc.moveTo(X0, Y0 - v * Hh); pc.lineTo(X0 + Wd, Y0 - v * Hh); pc.stroke(); pc.fillStyle = MUTED; pc.font = '10px sans-serif'; pc.fillText(String(v), 6, Y0 - v * Hh + 3); });
      [[rcurve, '#9aa8b8', 1.6, []], [curve, NAVY, 2.6, []], [floor, GOLD, 2, [5, 4]]].forEach(function (c) {
        pc.beginPath(); c[0].forEach(function (v, i) { pc[i ? 'lineTo' : 'moveTo'](X(i + 1), Y(v)); }); pc.strokeStyle = c[1]; pc.lineWidth = c[2]; pc.setLineDash(c[3]); pc.stroke(); pc.setLineDash([]);
      });
      pc.beginPath(); pc.arc(X(m), Y(curve[m - 1]), 5, 0, 2 * Math.PI); pc.fillStyle = NAVY; pc.fill();
      pc.fillStyle = MUTED; pc.fillText('panel size m', X0 + Wd / 2 - 30, Hp - 6); [1, 20, 40, 60].forEach(function (v) { pc.fillText(String(v), X(v) - 4, Y0 + 13); });
      label(pc, 'relative error  tr P_S / tr Λ', X0 + 4, 14, INK);
      label(pc, 'greedy panel', X0 + Wd - 110, 30, NAVY); label(pc, 'its information floor', X0 + Wd - 110, 44, GOLD); label(pc, 'random panel', X0 + Wd - 110, 58, '#7b8794');
      var R = curve[m - 1], fl = floor[m - 1], ratio = (n - m) * (n - m - 1) / (n * (n - 1));
      read.innerHTML = 'Latent linear-Gaussian model: tumour state \\(\\alpha\\sim N(0,\\Lambda)\\) with \\(K=' + K + '\\) factors and gene expression \\(z_S=M_S\\alpha+\\varepsilon\\). ' +
        'The best linear estimator from a panel \\(S\\) has exact error \\(R(S)=\\operatorname{tr}P_S\\), \\(P_S=(\\Lambda^{-1}+M_S^{\\top}D_S^{-1}M_S)^{-1}\\), and no panel with the same information can do better than the floor \\(K(\\det P_S)^{1/K}\\): ' +
        'for the ' + m + '-gene panel, \\(R=' + fm(R / trL, 3) + '\\,\\operatorname{tr}\\Lambda\\) against a floor of \\(' + fm(fl / trL, 3) + '\\,\\operatorname{tr}\\Lambda\\). ' +
        'Fitted on a pilot of \\(n=' + n + '\\) tumours, the error looks smaller than it is by the factor \\(\\frac{(n-m)(n-m-1)}{n(n-1)}=' + fm(ratio, 3) + '\\approx 1-\\frac{2m}{n}\\), whatever the tumour biology: ' +
        (ratio < 0.5 ? '<strong style="color:#b23a48">this pilot is too small for the panel.</strong>' : 'the pilot is large enough.');
    }
    kIn.addEventListener('change', model); sIn.addEventListener('change', model);
    kIn.addEventListener('input', function () { $('panel-Kv').textContent = kIn.value; }); sIn.addEventListener('input', function () { $('panel-sv').textContent = (+sIn.value).toFixed(2); });
    mIn.addEventListener('input', draw); nIn.addEventListener('input', function () { if (+nIn.value <= +mIn.value + 2) { nIn.value = +mIn.value + 3; } draw(); });
    button('panel-new', model);
    model();
  })();

  /* ================= Hi-C: structure against noise ================= */
  (function () {
    var S = setup('hic-canvas', 300, 300), P = setup('hic-plot', 360, 230);
    if (!S || !P) { return; }
    var ctx = S.ctx, pc = P.ctx, dIn = $('hic-d'), read = $('hic-read'), N = 120, comp = [], bias = [], Rm = null, ev = null, vec = null, mapImg = null;
    function newGenome() {
      comp = []; var s = 1, i;
      for (i = 0; i < N; i++) { if (Math.random() < 0.09) { s = -s; } comp.push(s * (0.6 + 0.4 * Math.random())); }
      bias = []; for (i = 0; i < N; i++) { bias.push(Math.exp(0.35 * gauss())); }
      sample();
    }
    function pois(mu) { if (mu > 40) { return Math.max(0, Math.round(mu + Math.sqrt(mu) * gauss())); } var L = Math.exp(-mu), k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; }
    function jacobi(A, n) {
      var V = new Float64Array(n * n), i, j, k, r, q; for (i = 0; i < n; i++) { V[i * n + i] = 1; }
      for (var sw = 0; sw < 9; sw++) {
        for (r = 0; r < n - 1; r++) {
          for (q = r + 1; q < n; q++) {
            var apq = A[r * n + q]; if (Math.abs(apq) < 1e-10) { continue; }
            var th = (A[q * n + q] - A[r * n + r]) / (2 * apq), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
            for (k = 0; k < n; k++) { var a1 = A[k * n + r], a2 = A[k * n + q]; A[k * n + r] = c * a1 - s * a2; A[k * n + q] = s * a1 + c * a2; }
            for (k = 0; k < n; k++) { var b1 = A[r * n + k], b2 = A[q * n + k]; A[r * n + k] = c * b1 - s * b2; A[q * n + k] = s * b1 + c * b2; }
            for (k = 0; k < n; k++) { var v1 = V[k * n + r], v2 = V[k * n + q]; V[k * n + r] = c * v1 - s * v2; V[k * n + q] = s * v1 + c * v2; }
          }
        }
      }
      var vals = []; for (i = 0; i < n; i++) { vals.push(A[i * n + i]); }
      var top = 0; for (i = 1; i < n; i++) { if (vals[i] > vals[top]) { top = i; } }
      var v = []; for (i = 0; i < n; i++) { v.push(V[i * n + top]); }
      return { vals: vals, vec: v, top: vals[top] };
    }
    function sample() {
      var depth = Math.pow(10, +dIn.value), i, j, a = 0.35;
      var f = function (d) { return Math.pow(d + 1, -1.05); }, tot = 0;
      for (i = 0; i < N; i++) { for (j = i + 1; j < N; j++) { tot += bias[i] * bias[j] * f(j - i); } }
      var c0 = depth / tot, Y = [], R = new Float64Array(N * N);
      mapImg = document.createElement('canvas'); mapImg.width = N; mapImg.height = N;
      var mc = mapImg.getContext('2d'), im = mc.createImageData(N, N), mxl = 0, L = new Float64Array(N * N);
      for (i = 0; i < N; i++) {
        for (j = i + 1; j < N; j++) {
          var mu0 = c0 * bias[i] * bias[j] * f(j - i), mu = mu0 * Math.max(0, 1 + a * comp[i] * comp[j]), y = pois(mu);
          var r = (y - mu0) / Math.sqrt(mu0); R[i * N + j] = r; R[j * N + i] = r;
          var lv = Math.log(1 + y); L[i * N + j] = lv; L[j * N + i] = lv; mxl = Math.max(mxl, lv);
        }
      }
      for (i = 0; i < N; i++) {
        for (j = 0; j < N; j++) {
          var o = 4 * (i * N + j), u;
          if (j >= i) { u = L[i * N + j] / (mxl || 1); im.data[o] = 255 - 70 * u; im.data[o + 1] = 255 - 190 * u; im.data[o + 2] = 255 - 175 * u; }
          else { var rr = Math.max(-1, Math.min(1, R[i * N + j] / 3)); im.data[o] = rr > 0 ? 255 - 77 * rr : 255 + 200 * rr; im.data[o + 1] = rr > 0 ? 255 - 197 * rr : 255 + 160 * rr; im.data[o + 2] = rr > 0 ? 255 - 183 * rr : 255 + 88 * rr; }
          im.data[o + 3] = 255;
        }
      }
      mc.putImageData(im, 0, 0);
      var E = jacobi(R, N); ev = E.vals; vec = E.vec; Rm = depth;
      draw();
    }
    function corr(a, b) { var n = a.length, ma = 0, mb = 0, i; for (i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n; var sab = 0, saa = 0, sbb = 0; for (i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) * (a[i] - ma); sbb += (b[i] - mb) * (b[i] - mb); } return sab / Math.sqrt(saa * sbb); }
    function draw() {
      var W = 300;
      paper(ctx, W, W);
      ctx.imageSmoothingEnabled = false; ctx.drawImage(mapImg, 20, 20, 240, 240);
      ctx.strokeStyle = '#c3cedb'; ctx.strokeRect(20, 20, 240, 240);
      // tracks: truth and recovered
      var rc = corr(vec, comp), sg = rc < 0 ? -1 : 1, mv = 0; vec.forEach(function (v) { mv = Math.max(mv, Math.abs(v)); });
      for (var i = 0; i < N; i++) {
        var x = 20 + i * 2, h1 = comp[i] * 14, h2 = sg * vec[i] / mv * 14;
        ctx.fillStyle = comp[i] > 0 ? RED : BLUE; ctx.fillRect(x, 277 - Math.max(0, h1), 2, Math.abs(h1));
        ctx.fillStyle = h2 > 0 ? 'rgba(166,134,63,0.9)' : 'rgba(23,56,92,0.8)'; ctx.fillRect(266 + 0, 20 + i * 2, Math.abs(h2), 2);
      }
      label(ctx, 'true compartments', 22, 298, MUTED, '10px sans-serif');
      label(ctx, 'counts (upper) · Pearson residuals (lower)', 22, 13, MUTED, '10px sans-serif');
      // spectrum
      var Wp = 360, Hp = 230, X0 = 20, Y0 = Hp - 30, Wd = Wp - 40, Hh = Hp - 60, edge = 2 * Math.sqrt(N), lo = -edge * 1.25, top = Math.max(edge * 1.25, Math.max.apply(null, ev) * 1.08);
      paper(pc, Wp, Hp);
      var bins = 50, cnt = new Array(bins).fill(0); ev.forEach(function (v) { var k = Math.floor((v - lo) / (top - lo) * bins); if (k >= 0 && k < bins) { cnt[k]++; } });
      var mx = Math.max.apply(null, cnt), bw = Wd / bins;
      cnt.forEach(function (c, k) { var h = c / mx * Hh * 0.75; pc.fillStyle = 'rgba(79,117,168,0.65)'; pc.fillRect(X0 + k * bw + 0.5, Y0 - h, bw - 1, h); });
      pc.beginPath(); for (var k2 = 0; k2 <= 200; k2++) { var x = -edge + 2 * edge * k2 / 200, d = Math.sqrt(Math.max(0, edge * edge - x * x)) / (Math.PI * edge * edge / 2) * N * (top - lo) / bins; pc[k2 ? 'lineTo' : 'moveTo'](X0 + (x - lo) / (top - lo) * Wd, Y0 - d / mx * Hh * 0.75); }
      pc.strokeStyle = GOLD; pc.lineWidth = 2; pc.stroke();
      var lt = Math.max.apply(null, ev), lx = X0 + (lt - lo) / (top - lo) * Wd;
      pc.strokeStyle = RED; pc.lineWidth = 2.5; pc.beginPath(); pc.moveTo(lx, Y0); pc.lineTo(lx, Y0 - Hh * 0.9); pc.stroke();
      label(pc, 'leading eigenvalue ' + lt.toFixed(1), Math.min(lx - 4, Wp - 10), Y0 - Hh * 0.9 - 4, RED, 'bold 11px sans-serif', 'right');
      var ex = X0 + (edge - lo) / (top - lo) * Wd; pc.setLineDash([4, 3]); pc.strokeStyle = GOLD; pc.beginPath(); pc.moveTo(ex, Y0 + 4); pc.lineTo(ex, Y0 - Hh); pc.stroke(); pc.setLineDash([]);
      label(pc, 'edge 2√N', ex + 3, Y0 - Hh + 10, GOLD);
      pc.strokeStyle = '#aab7c6'; pc.beginPath(); pc.moveTo(X0, Y0); pc.lineTo(X0 + Wd, Y0); pc.stroke();
      label(pc, 'eigenvalues of the residual matrix · gold: semicircle of pure noise', X0, 14, INK);
      var dep = Math.pow(10, +dIn.value);
      $('hic-dv').textContent = dep >= 1e6 ? (dep / 1e6).toFixed(1) + ' M' : Math.round(dep / 1e3) + ' k';
      read.innerHTML = 'A Hi-C library is a Poisson sample of read pairs. Against the bias&ndash;distance expectation \\(\\mu_{ij}=c\\,b_ib_j f(|i-j|)\\), the Pearson residuals \\(r_{ij}=(y_{ij}-\\mu_{ij})/\\sqrt{\\mu_{ij}}\\) have unit noise at every depth, so pure noise fills a semicircle of radius \\(2\\sqrt N\\): a parameter-free random-matrix null. ' +
        'Structure grows like \\(\\sqrt{\\text{depth}}\\) and leaves the semicircle as an outlier (red), whose eigenvector is the compartment track (gold bars beside the map). ' +
        'With ' + $('hic-dv').textContent + ' contacts the recovered track has correlation <strong>' + fm(Math.abs(rc), 3) + '</strong> with the truth' + (lt < edge * 1.05 ? ' &mdash; <strong style="color:#b23a48">below the edge it is noise</strong>.' : '.');
    }
    dIn.addEventListener('change', sample); dIn.addEventListener('input', function () { var dep = Math.pow(10, +dIn.value); $('hic-dv').textContent = dep >= 1e6 ? (dep / 1e6).toFixed(1) + ' M' : Math.round(dep / 1e3) + ' k'; });
    button('hic-new', newGenome); button('hic-resample', sample);
    onVisible(S.cv, newGenome);
  })();
})();
