/* Gallery for Students: inferential statistics, interactive. */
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
  function npdf(x) { return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI); }
  function erf(x) { var s = x < 0 ? -1 : 1; x = Math.abs(x); var t = 1 / (1 + 0.3275911 * x), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return s * y; }
  function ncdf(x) { return 0.5 * (1 + erf(x / Math.SQRT2)); }
  function ninv(p) {
    var a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.3577518672690, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572],
      c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416], q, r;
    if (p < 0.02425) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > 1 - 0.02425) { return -ninv(1 - p); }
    q = p - 0.5; r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  var LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  function lgamma(z) { z -= 1; var x = LG[0]; for (var i = 1; i < 9; i++) { x += LG[i] / (z + i); } var t = z + 7.5; return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x); }
  function tpdf(x, v) { return Math.exp(lgamma((v + 1) / 2) - lgamma(v / 2) - 0.5 * Math.log(v * Math.PI) - (v + 1) / 2 * Math.log(1 + x * x / v)); }
  function tcdf(x, v) { var n = 400, h = Math.abs(x) / n, s = tpdf(0, v) + tpdf(Math.abs(x), v); for (var i = 1; i < n; i++) { s += (i % 2 ? 4 : 2) * tpdf(i * h, v); } var I = s * h / 3; return x >= 0 ? 0.5 + I : 0.5 - I; }
  function tinv(p, v) { var lo = 0, hi = 60; for (var i = 0; i < 60; i++) { var m = (lo + hi) / 2; if (tcdf(m, v) < p) { lo = m; } else { hi = m; } } return (lo + hi) / 2; }
  function mean(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
  function sdv(a) { var m = mean(a); return Math.sqrt(a.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / (a.length - 1)); }
  function quant(sorted, q) { var h = (sorted.length - 1) * q, i = Math.floor(h); return sorted[i] + (h - i) * ((sorted[Math.min(i + 1, sorted.length - 1)]) - sorted[i]); }
  function curve(ctx, f, x0, x1, X, Y, col, w, fill) {
    ctx.beginPath(); var n = 240;
    for (var i = 0; i <= n; i++) { var x = x0 + (x1 - x0) * i / n; ctx[i ? 'lineTo' : 'moveTo'](X(x), Y(f(x))); }
    if (fill) { ctx.lineTo(X(x1), Y(0)); ctx.lineTo(X(x0), Y(0)); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
    else { ctx.strokeStyle = col; ctx.lineWidth = w || 2; ctx.stroke(); }
  }

  /* ================= Descriptive statistics ================= */
  (function () {
    var S = setup('desc-canvas', 640, 300);
    if (!S) { return; }
    var ctx = S.ctx, read = $('desc-read'), data = [], lo = 0, hi = 100, X0 = 30, X1 = 610, DOTY = 205;
    function X(v) { return X0 + (v - lo) / (hi - lo) * (X1 - X0); }
    function V(px) { return lo + (px - X0) / (X1 - X0) * (hi - lo); }
    function sample(kind) {
      data = [];
      for (var i = 0; i < 30; i++) {
        var v = kind === 'skew' ? 22 + 14 * Math.exp(0.55 * gauss()) : 50 + 12 * gauss();
        data.push(Math.max(lo + 1, Math.min(hi - 1, v)));
      }
      if (kind === 'outlier') { data[0] = 95; }
      draw();
    }
    function draw() {
      var W = 640, H = 300, s = data.slice().sort(function (a, b) { return a - b; }), n = s.length;
      paper(ctx, W, H);
      ctx.strokeStyle = '#e8edf3'; ctx.lineWidth = 1;
      for (var g = 0; g <= 100; g += 10) { ctx.beginPath(); ctx.moveTo(X(g), 20); ctx.lineTo(X(g), DOTY + 40); ctx.stroke(); ctx.fillStyle = MUTED; ctx.font = '10px sans-serif'; ctx.fillText(String(g), X(g) - 6, H - 6); }
      if (n < 2) { read.innerHTML = 'Click to add at least two points.'; return; }
      var m = mean(s), med = quant(s, 0.5), q1 = quant(s, 0.25), q3 = quant(s, 0.75), sd = sdv(s), iqr = q3 - q1;
      // histogram
      var bins = 20, cnt = new Array(bins).fill(0), mx = 1;
      s.forEach(function (v) { cnt[Math.min(bins - 1, Math.floor((v - lo) / (hi - lo) * bins))]++; });
      cnt.forEach(function (c) { mx = Math.max(mx, c); });
      var bw = (X1 - X0) / bins, hb = 95, base = 120;
      cnt.forEach(function (c, i) { if (!c) { return; } var h = c / mx * hb, gr = ctx.createLinearGradient(0, base - h, 0, base); gr.addColorStop(0, '#4f75a8'); gr.addColorStop(1, 'rgba(79,117,168,0.35)'); ctx.fillStyle = gr; ctx.fillRect(X0 + i * bw + 1, base - h, bw - 2, h); });
      // normal curve with same mean and SD
      ctx.beginPath();
      for (var px = X0; px <= X1; px += 2) { var v = V(px), y = base - npdf((v - m) / sd) / sd * n * (hi - lo) / bins / mx * hb; ctx[px === X0 ? 'moveTo' : 'lineTo'](px, Math.max(18, y)); }
      ctx.strokeStyle = 'rgba(166,134,63,0.7)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);
      // mean ± sd band
      ctx.fillStyle = 'rgba(166,134,63,0.10)'; ctx.fillRect(X(m - sd), 128, X(m + sd) - X(m - sd), 26);
      label(ctx, 'mean ± 1 SD', X(m + sd) + 4, 145, GOLD);
      // boxplot
      var by = 170;
      ctx.strokeStyle = NAVY; ctx.lineWidth = 1.5;
      var wl = s.filter(function (v) { return v >= q1 - 1.5 * iqr; })[0], wh = s.filter(function (v) { return v <= q3 + 1.5 * iqr; }).slice(-1)[0];
      ctx.beginPath(); ctx.moveTo(X(wl), by); ctx.lineTo(X(q1), by); ctx.moveTo(X(q3), by); ctx.lineTo(X(wh), by); ctx.moveTo(X(wl), by - 7); ctx.lineTo(X(wl), by + 7); ctx.moveTo(X(wh), by - 7); ctx.lineTo(X(wh), by + 7); ctx.stroke();
      ctx.fillStyle = 'rgba(23,56,92,0.12)'; ctx.fillRect(X(q1), by - 12, X(q3) - X(q1), 24); ctx.strokeRect(X(q1), by - 12, X(q3) - X(q1), 24);
      ctx.strokeStyle = NAVY; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(med), by - 12); ctx.lineTo(X(med), by + 12); ctx.stroke();
      // dots
      data.forEach(function (v, i) {
        var out = v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr, stack = data.slice(0, i).filter(function (w) { return Math.abs(X(w) - X(v)) < 9; }).length;
        var g2 = ctx.createRadialGradient(X(v) - 2, DOTY - stack * 9 - 2, 1, X(v), DOTY - stack * 9, 6);
        g2.addColorStop(0, out ? '#f0a3ab' : '#a9c3ea'); g2.addColorStop(1, out ? RED : BLUE);
        ctx.beginPath(); ctx.arc(X(v), DOTY + 22 - stack * 9, 5, 0, 2 * Math.PI); ctx.fillStyle = g2; ctx.fill();
      });
      // mean and median markers
      ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(X(m), DOTY + 32); ctx.lineTo(X(m) - 7, DOTY + 44); ctx.lineTo(X(m) + 7, DOTY + 44); ctx.closePath(); ctx.fill();
      label(ctx, 'mean ' + fm(m, 1), X(m) + 9, DOTY + 44, GOLD); label(ctx, 'median ' + fm(med, 1), X(med) + 6, by - 16, NAVY);
      var sk = s.reduce(function (a, x) { return a + Math.pow((x - m) / sd, 3); }, 0) / n;
      read.innerHTML = '<div class="stat-grid">' +
        [['n', n], ['mean', fm(m, 2)], ['median', fm(med, 2)], ['SD', fm(sd, 2)], ['variance', fm(sd * sd, 1)], ['Q1', fm(q1, 2)], ['Q3', fm(q3, 2)], ['IQR', fm(iqr, 2)], ['min', fm(s[0], 1)], ['max', fm(s[n - 1], 1)], ['skewness', fm(sk, 2)]]
          .map(function (r) { return '<span><em>' + r[0] + '</em> ' + r[1] + '</span>'; }).join('') + '</div>' +
        'Drag a point far to the right: the mean and the SD follow it, the median and the IQR barely move. Red points lie beyond 1.5 IQR from the box, the usual rule for outliers.';
    }
    var drag = -1, moved = false;
    S.cv.addEventListener('pointerdown', function (e) {
      var p = S.pos(e), best = -1, bd = 12;
      data.forEach(function (v, i) { var d = Math.abs(X(v) - p[0]); if (d < bd && p[1] > DOTY - 60) { bd = d; best = i; } });
      drag = best; moved = false; S.cv.setPointerCapture(e.pointerId);
      if (best < 0 && p[1] > 130 && p[0] > X0 && p[0] < X1) { data.push(V(p[0])); draw(); }
    });
    S.cv.addEventListener('pointermove', function (e) { if (drag < 0) { return; } moved = true; data[drag] = Math.max(lo, Math.min(hi, V(S.pos(e)[0]))); draw(); });
    S.cv.addEventListener('pointerup', function () { drag = -1; });
    S.cv.addEventListener('dblclick', function (e) { var p = S.pos(e), best = -1, bd = 10; data.forEach(function (v, i) { var d = Math.abs(X(v) - p[0]); if (d < bd) { bd = d; best = i; } }); if (best >= 0 && data.length > 2) { data.splice(best, 1); draw(); } });
    button('desc-normal', function () { sample('normal'); }); button('desc-skew', function () { sample('skew'); }); button('desc-out', function () { sample('outlier'); });
    sample('normal');
  })();

  /* ================= Sampling distribution of the mean ================= */
  (function () {
    var S = setup('clt-canvas', 640, 330);
    if (!S) { return; }
    var ctx = S.ctx, nIn = $('clt-n'), read = $('clt-read'), kind = 'expo', means = [], last = [];
    var POP = {
      unif: { f: function (x) { return x >= 0 && x <= 10 ? 0.1 : 0; }, r: function () { return 10 * Math.random(); }, mu: 5, sd: 10 / Math.sqrt(12) },
      expo: { f: function (x) { return x >= 0 ? Math.exp(-x / 2.5) / 2.5 : 0; }, r: function () { return -2.5 * Math.log(1 - Math.random()); }, mu: 2.5, sd: 2.5 },
      bimod: { f: function (x) { return 0.5 * npdf((x - 2.5) / 0.9) / 0.9 + 0.5 * npdf((x - 7.5) / 0.9) / 0.9; }, r: function () { return (Math.random() < 0.5 ? 2.5 : 7.5) + 0.9 * gauss(); }, mu: 5, sd: Math.sqrt(0.81 + 6.25) },
      skew: { f: function (x) { return x > 0 ? Math.exp(-Math.pow(Math.log(x) - 1, 2) / (2 * 0.36)) / (x * 0.6 * Math.sqrt(2 * Math.PI)) : 0; }, r: function () { return Math.exp(1 + 0.6 * gauss()); }, mu: Math.exp(1 + 0.18), sd: Math.sqrt((Math.exp(0.36) - 1) * Math.exp(2 + 0.36)) }
    };
    var lo = 0, hi = 10;
    function X(v) { return 40 + (v - lo) / (hi - lo) * 560; }
    function draw() {
      var W = 640, H = 330, P = POP[kind], n = +nIn.value, se = P.sd / Math.sqrt(n);
      $('clt-nv').textContent = n;
      paper(ctx, W, H);
      // population
      var pm = 0; for (var x = lo; x <= hi; x += 0.02) { pm = Math.max(pm, P.f(x)); }
      curve(ctx, P.f, lo, hi, X, function (y) { return 100 - y / pm * 78; }, null, 0, 'rgba(23,56,92,0.14)');
      curve(ctx, P.f, lo, hi, X, function (y) { return 100 - y / pm * 78; }, NAVY, 1.6);
      ctx.strokeStyle = GOLD; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(P.mu), 14); ctx.lineTo(X(P.mu), 312); ctx.stroke(); ctx.setLineDash([]);
      label(ctx, 'population, μ = ' + fm(P.mu, 2) + ', σ = ' + fm(P.sd, 2), 44, 16, NAVY);
      // last sample
      last.forEach(function (v) { if (v < lo || v > hi) { return; } ctx.beginPath(); ctx.arc(X(v), 120, 3.4, 0, 2 * Math.PI); ctx.fillStyle = 'rgba(43,94,167,0.7)'; ctx.fill(); });
      if (last.length) { var lm = mean(last); ctx.beginPath(); ctx.moveTo(X(lm), 112); ctx.lineTo(X(lm), 136); ctx.strokeStyle = RED; ctx.lineWidth = 2.5; ctx.stroke(); label(ctx, 'x̄', X(lm) + 4, 112, RED, 'italic 13px Georgia, serif'); }
      label(ctx, 'last sample (n = ' + n + ')', 44, 140, MUTED);
      // histogram of means
      var bins = 70, cnt = new Array(bins).fill(0), base = 312, hh = 150;
      means.forEach(function (v) { var k = Math.floor((v - lo) / (hi - lo) * bins); if (k >= 0 && k < bins) { cnt[k]++; } });
      var dens = means.length * (hi - lo) / bins, peak = 1 / (se * Math.sqrt(2 * Math.PI)), mx = peak;
      cnt.forEach(function (c) { mx = Math.max(mx, c / (dens || 1)); });
      var bw = 560 / bins;
      cnt.forEach(function (c, k) { if (!c) { return; } var h = c / dens / mx * hh, gr = ctx.createLinearGradient(0, base - h, 0, base); gr.addColorStop(0, '#b23a48'); gr.addColorStop(1, 'rgba(178,58,72,0.35)'); ctx.fillStyle = gr; ctx.fillRect(X(lo) + k * bw + 0.5, base - h, bw - 1, h); });
      curve(ctx, function (v) { return npdf((v - P.mu) / se) / se; }, lo, hi, X, function (y) { return base - y / mx * hh; }, GOLD, 2.2);
      ctx.strokeStyle = '#aab7c6'; ctx.beginPath(); ctx.moveTo(40, base); ctx.lineTo(600, base); ctx.stroke();
      label(ctx, means.length + ' sample means; gold: normal with mean μ and SE = σ/√n', 44, base - hh - 6, INK);
      var obs = means.length > 2 ? sdv(means) : NaN;
      read.innerHTML = 'However the population looks, the mean of <em>n</em> independent draws has expected value &mu; and standard error &sigma;/&radic;<em>n</em> = <strong>' + fm(se, 3) + '</strong>' + (means.length > 2 ? ' (observed: ' + fm(obs, 3) + ')' : '') + ', and for large <em>n</em> its distribution is close to normal: the central limit theorem. Try the skewed populations with <em>n</em> = 1, 5, 30.';
    }
    function draws(m) { var P = POP[kind], n = +nIn.value; for (var j = 0; j < m; j++) { last = []; for (var i = 0; i < n; i++) { last.push(P.r()); } means.push(mean(last)); } draw(); }
    button('clt-1', function () { draws(1); }); button('clt-1000', function () { draws(1000); }); button('clt-clear', function () { means = []; last = []; draw(); });
    nIn.addEventListener('input', function () { means = []; last = []; draws(500); });
    document.querySelectorAll('input[name="clt-pop"]').forEach(function (el) { el.addEventListener('change', function () { kind = el.value; means = []; last = []; draws(500); }); });
    draws(1000);
  })();

  /* ================= Confidence intervals ================= */
  (function () {
    var S = setup('ci-canvas', 640, 330);
    if (!S) { return; }
    var ctx = S.ctx, lvIn = $('ci-level'), nIn = $('ci-n'), read = $('ci-read'), ivs = [], hit = 0, tot = 0, mu = 50, sigma = 10, anim = 0;
    function X(v) { return 40 + (v - 30) / 40 * 560; }
    function one() {
      var n = +nIn.value, lv = +lvIn.value / 100, xs = []; for (var i = 0; i < n; i++) { xs.push(mu + sigma * gauss()); }
      var m = mean(xs), s = sdv(xs), t = tinv(1 - (1 - lv) / 2, n - 1), half = t * s / Math.sqrt(n), ok = m - half <= mu && mu <= m + half;
      ivs.push([m - half, m + half, m, ok]); if (ivs.length > 100) { ivs.shift(); } tot++; if (ok) { hit++; }
    }
    function draw() {
      var W = 640, H = 330, lv = +lvIn.value / 100, n = +nIn.value;
      $('ci-levelv').textContent = lvIn.value + '%'; $('ci-nv').textContent = n;
      paper(ctx, W, H);
      ctx.strokeStyle = '#e8edf3'; for (var g = 30; g <= 70; g += 5) { ctx.beginPath(); ctx.moveTo(X(g), 10); ctx.lineTo(X(g), H - 22); ctx.stroke(); ctx.fillStyle = MUTED; ctx.font = '10px sans-serif'; ctx.fillText(String(g), X(g) - 6, H - 8); }
      ivs.forEach(function (iv, i) {
        var y = 14 + i * 2.9, col = iv[3] ? 'rgba(23,56,92,0.75)' : RED;
        ctx.strokeStyle = col; ctx.lineWidth = iv[3] ? 1.4 : 2; ctx.beginPath(); ctx.moveTo(X(iv[0]), y); ctx.lineTo(X(iv[1]), y); ctx.stroke();
        ctx.beginPath(); ctx.arc(X(iv[2]), y, 1.6, 0, 2 * Math.PI); ctx.fillStyle = col; ctx.fill();
      });
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(X(mu), 6); ctx.lineTo(X(mu), H - 20); ctx.stroke();
      label(ctx, 'μ = 50', X(mu) + 5, 12, GOLD, 'bold 12px sans-serif');
      var miss = ivs.filter(function (iv) { return !iv[3]; }).length, t = tinv(1 - (1 - lv) / 2, n - 1);
      read.innerHTML = 'Each line is one sample of size ' + n + ' from a normal population with &mu; = 50, &sigma; = 10, and its interval <em>x̄</em> &plusmn; <em>t</em>* <em>s</em>/&radic;<em>n</em>, with <em>t</em>* = ' + fm(t, 3) + '. ' +
        'Of the last ' + ivs.length + ', <strong style="color:' + RED + '">' + miss + '</strong> miss &mu;; over all ' + tot + ' samples the coverage is <strong>' + (tot ? fm(100 * hit / tot, 1) : '—') + '%</strong>, close to ' + lvIn.value + '%. ' +
        'The confidence is in the method: a given interval either contains &mu; or not. Higher confidence means wider intervals; larger <em>n</em> means narrower ones.';
    }
    function run(k) { cancelAnimationFrame(anim); var i = 0; (function step() { for (var j = 0; j < 3 && i < k; j++, i++) { one(); } draw(); if (i < k) { anim = requestAnimationFrame(step); } })(); }
    function reset() { ivs = []; hit = 0; tot = 0; draw(); }
    button('ci-100', function () { run(100); }); button('ci-1', function () { run(1); }); button('ci-reset', reset);
    lvIn.addEventListener('input', reset); nIn.addEventListener('input', reset);
    reset(); run(100);
  })();

  /* ================= Hypothesis test and power ================= */
  (function () {
    var S = setup('test-canvas', 640, 300);
    if (!S) { return; }
    var ctx = S.ctx, dIn = $('test-d'), nIn = $('test-n'), aIn = $('test-a'), read = $('test-read'), tail = 'two', xbar = null;
    var mu0 = 100, sigma = 15;
    function draw() {
      var W = 640, H = 300, mu1 = mu0 + +dIn.value, n = +nIn.value, a = +aIn.value, se = sigma / Math.sqrt(n);
      $('test-dv').textContent = (+dIn.value).toFixed(1); $('test-nv').textContent = n; $('test-av').textContent = a.toFixed(3);
      var lo = mu0 - 4.5 * se, hi = Math.max(mu0 + 4.5 * se, mu1 + 3.5 * se);
      function X(v) { return 30 + (v - lo) / (hi - lo) * 580; }
      var pk = 1 / (se * Math.sqrt(2 * Math.PI));
      function Y(y) { return 250 - y / pk * 200; }
      paper(ctx, W, H);
      var f0 = function (v) { return npdf((v - mu0) / se) / se; }, f1 = function (v) { return npdf((v - mu1) / se) / se; };
      var zc = tail === 'two' ? ninv(1 - a / 2) : ninv(1 - a), cR = mu0 + zc * se, cL = mu0 - zc * se;
      // beta (H1 mass in the acceptance region) and power
      var accL = tail === 'two' ? cL : lo;
      curve(ctx, f1, Math.max(lo, accL), Math.min(hi, cR), X, Y, null, 0, 'rgba(166,134,63,0.30)');
      curve(ctx, f1, cR, hi, X, Y, null, 0, 'rgba(46,125,91,0.22)');
      if (tail === 'two') { curve(ctx, f1, lo, cL, X, Y, null, 0, 'rgba(46,125,91,0.22)'); }
      // alpha
      curve(ctx, f0, cR, hi, X, Y, null, 0, 'rgba(178,58,72,0.55)');
      if (tail === 'two') { curve(ctx, f0, lo, cL, X, Y, null, 0, 'rgba(178,58,72,0.55)'); }
      curve(ctx, f0, lo, hi, X, Y, NAVY, 2.2); curve(ctx, f1, lo, hi, X, Y, GOLD, 2.2);
      ctx.strokeStyle = '#aab7c6'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(20, 250); ctx.lineTo(620, 250); ctx.stroke();
      [cR].concat(tail === 'two' ? [cL] : []).forEach(function (c) { ctx.strokeStyle = RED; ctx.setLineDash([5, 3]); ctx.beginPath(); ctx.moveTo(X(c), 30); ctx.lineTo(X(c), 252); ctx.stroke(); ctx.setLineDash([]); });
      label(ctx, 'H₀: μ = ' + mu0, X(mu0), 24, NAVY, 'bold 12px sans-serif', 'center');
      if (Math.abs(mu1 - mu0) > 0.01) { label(ctx, 'true μ = ' + fm(mu1, 1), X(mu1), 40, GOLD, 'bold 12px sans-serif', 'center'); }
      ctx.fillStyle = MUTED; ctx.font = '10px sans-serif';
      for (var k = -4; k <= 4; k++) { var v = mu0 + k * se; if (v > lo && v < hi) { ctx.fillText(fm(v, 1), X(v) - 12, 266); } }
      ctx.fillText('sample mean x̄', 290, 282);
      var power = tail === 'two' ? 1 - ncdf((cR - mu1) / se) + ncdf((cL - mu1) / se) : 1 - ncdf((cR - mu1) / se);
      var txt = '';
      if (xbar !== null) {
        var z = (xbar - mu0) / se, p = tail === 'two' ? 2 * (1 - ncdf(Math.abs(z))) : 1 - ncdf(z), rej = p < a;
        ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X(xbar), 60); ctx.lineTo(X(xbar), 252); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(X(xbar), 54); ctx.lineTo(X(xbar) - 6, 44); ctx.lineTo(X(xbar) + 6, 44); ctx.closePath(); ctx.fillStyle = INK; ctx.fill();
        label(ctx, 'x̄ = ' + fm(xbar, 2), X(xbar) + 8, 70, INK, 'bold 12px sans-serif');
        txt = '<div class="frames-sum">Sample: <em>x̄</em> = ' + fm(xbar, 2) + ', <em>z</em> = (<em>x̄</em> &minus; ' + mu0 + ')/(&sigma;/&radic;<em>n</em>) = ' + fm(z, 2) + ', p-value = <strong>' + fm(p, 4) + '</strong> &rArr; ' +
          (rej ? '<strong style="color:' + RED + '">reject H₀</strong> at level ' + a.toFixed(3) : '<strong style="color:' + NAVY + '">do not reject H₀</strong>') + '.</div>';
      }
      read.innerHTML = 'Under H₀ the mean of <em>n</em> = ' + n + ' observations (&sigma; = 15) is normal around ' + mu0 + ' (navy). The red tails have area &alpha; = ' + a.toFixed(3) + ': the probability of a type I error. ' +
        'Under the true mean (gold), the gold area is &beta;, the probability of a type II error, and the green area is the power 1 &minus; &beta; = <strong>' + fm(power, 3) + '</strong>. More data or a larger effect separates the curves; a smaller &alpha; costs power.' + txt;
    }
    function draws() { var n = +nIn.value, mu1 = mu0 + +dIn.value, s = 0; for (var i = 0; i < n; i++) { s += mu1 + sigma * gauss(); } xbar = s / n; draw(); }
    [dIn, nIn, aIn].forEach(function (el) { el.addEventListener('input', function () { xbar = null; draw(); }); });
    document.querySelectorAll('input[name="test-tail"]').forEach(function (el) { el.addEventListener('change', function () { tail = el.value; draw(); }); });
    button('test-sample', draws);
    draw();
  })();

  /* ================= Student's t ================= */
  (function () {
    var S = setup('t-canvas', 300, 230);
    if (!S) { return; }
    var ctx = S.ctx, vIn = $('t-v'), read = $('t-read');
    function draw() {
      var v = +vIn.value, W = 300, H = 230, tc = tinv(0.975, v);
      $('t-vv').textContent = v;
      function X(x) { return 20 + (x + 5) / 10 * 260; }
      function Y(y) { return 190 - y / 0.42 * 160; }
      paper(ctx, W, H);
      curve(ctx, function (x) { return tpdf(x, v); }, tc, 5, X, Y, null, 0, 'rgba(178,58,72,0.35)');
      curve(ctx, function (x) { return tpdf(x, v); }, -5, -tc, X, Y, null, 0, 'rgba(178,58,72,0.35)');
      curve(ctx, npdf, -5, 5, X, Y, '#8a96a3', 1.6);
      curve(ctx, function (x) { return tpdf(x, v); }, -5, 5, X, Y, NAVY, 2.4);
      ctx.strokeStyle = '#aab7c6'; ctx.beginPath(); ctx.moveTo(10, 190); ctx.lineTo(290, 190); ctx.stroke();
      [-tc, tc].forEach(function (c) { ctx.strokeStyle = RED; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(c), 40); ctx.lineTo(X(c), 192); ctx.stroke(); ctx.setLineDash([]); });
      [-1.96, 1.96].forEach(function (c) { ctx.strokeStyle = '#8a96a3'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(X(c), 60); ctx.lineTo(X(c), 192); ctx.stroke(); ctx.setLineDash([]); });
      ctx.fillStyle = MUTED; ctx.font = '10px sans-serif'; for (var k = -4; k <= 4; k += 2) { ctx.fillText(String(k), X(k) - 3, 204); }
      label(ctx, 't with ' + v + ' df', 24, 22, NAVY, 'bold 12px sans-serif'); label(ctx, 'normal', 24, 38, '#7b8794');
      read.innerHTML = 'With <em>s</em> in place of &sigma; the statistic (<em>x̄</em> &minus; &mu;)/(<em>s</em>/&radic;<em>n</em>) has Student&rsquo;s <em>t</em> distribution with <em>n</em> &minus; 1 degrees of freedom: heavier tails, so the 95% critical value is <strong>' + fm(tc, 3) + '</strong> instead of 1.960. As the degrees of freedom grow, <em>t</em> approaches the normal.';
    }
    vIn.addEventListener('input', draw); draw();
  })();

  /* ================= Least squares ================= */
  (function () {
    var S = setup('reg-canvas', 300, 260);
    if (!S) { return; }
    var ctx = S.ctx, rIn = $('reg-r'), read = $('reg-read'), pts = [];
    function X(x) { return 24 + x / 10 * 262; }
    function Y(y) { return 236 - y / 10 * 222; }
    function gen() {
      var r = +rIn.value; pts = [];
      for (var i = 0; i < 18; i++) { var a = gauss(), b = r * a + Math.sqrt(1 - r * r) * gauss(); pts.push([Math.max(0.3, Math.min(9.7, 5 + 1.7 * a)), Math.max(0.3, Math.min(9.7, 5 + 1.7 * b))]); }
      draw();
    }
    function draw() {
      var W = 300, H = 260, n = pts.length;
      $('reg-rv').textContent = (+rIn.value).toFixed(2);
      paper(ctx, W, H);
      ctx.strokeStyle = '#e8edf3'; for (var g = 0; g <= 10; g += 2) { ctx.beginPath(); ctx.moveTo(X(g), Y(0)); ctx.lineTo(X(g), Y(10)); ctx.moveTo(X(0), Y(g)); ctx.lineTo(X(10), Y(g)); ctx.stroke(); }
      var mx = mean(pts.map(function (p) { return p[0]; })), my = mean(pts.map(function (p) { return p[1]; }));
      var sxy = 0, sxx = 0, syy = 0; pts.forEach(function (p) { sxy += (p[0] - mx) * (p[1] - my); sxx += (p[0] - mx) * (p[0] - mx); syy += (p[1] - my) * (p[1] - my); });
      var b = sxy / sxx, a = my - b * mx, r = sxy / Math.sqrt(sxx * syy);
      pts.forEach(function (p) { var yh = a + b * p[0]; ctx.strokeStyle = 'rgba(178,58,72,0.6)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(X(p[0]), Y(p[1])); ctx.lineTo(X(p[0]), Y(yh)); ctx.stroke(); });
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(X(0), Y(a)); ctx.lineTo(X(10), Y(a + 10 * b)); ctx.stroke();
      ctx.beginPath(); ctx.arc(X(mx), Y(my), 5, 0, 2 * Math.PI); ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
      pts.forEach(function (p) { var gr = ctx.createRadialGradient(X(p[0]) - 2, Y(p[1]) - 2, 1, X(p[0]), Y(p[1]), 6); gr.addColorStop(0, '#a9c3ea'); gr.addColorStop(1, BLUE); ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), 5, 0, 2 * Math.PI); ctx.fillStyle = gr; ctx.fill(); });
      read.innerHTML = 'ŷ = ' + fm(a, 2) + (b < 0 ? ' − ' : ' + ') + fm(Math.abs(b), 2) + '<em>x</em> &middot; <em>r</em> = ' + fm(r, 3) + ', <em>R</em>&sup2; = ' + fm(r * r, 3) + '. The line minimises the sum of the squared red residuals and passes through (<em>x̄</em>, <em>ȳ</em>) (gold ring). Drag a point to see its leverage.';
    }
    var drag = -1;
    S.cv.addEventListener('pointerdown', function (e) { var p = S.pos(e), bd = 12; drag = -1; pts.forEach(function (q, i) { var d = Math.hypot(X(q[0]) - p[0], Y(q[1]) - p[1]); if (d < bd) { bd = d; drag = i; } }); if (drag >= 0) { S.cv.setPointerCapture(e.pointerId); } });
    S.cv.addEventListener('pointermove', function (e) { if (drag < 0) { return; } var p = S.pos(e); pts[drag] = [Math.max(0, Math.min(10, (p[0] - 24) / 262 * 10)), Math.max(0, Math.min(10, (236 - p[1]) / 222 * 10))]; draw(); });
    S.cv.addEventListener('pointerup', function () { drag = -1; });
    rIn.addEventListener('input', gen); button('reg-new', gen);
    gen();
  })();

  /* ================= The distribution of p-values ================= */
  (function () {
    var S = setup('pv-canvas', 300, 230);
    if (!S) { return; }
    var ctx = S.ctx, dIn = $('pv-d'), read = $('pv-read'), ps = [];
    function run(k) {
      var d = +dIn.value, n = 25;
      for (var j = 0; j < k; j++) { var s = 0; for (var i = 0; i < n; i++) { s += d + gauss(); } var z = s / Math.sqrt(n); ps.push(2 * (1 - ncdf(Math.abs(z)))); }
      draw();
    }
    function draw() {
      var W = 300, H = 230, bins = 20, cnt = new Array(bins).fill(0), mx = 1;
      $('pv-dv').textContent = (+dIn.value).toFixed(2);
      ps.forEach(function (p) { cnt[Math.min(bins - 1, Math.floor(p * bins))]++; }); cnt.forEach(function (c) { mx = Math.max(mx, c); });
      paper(ctx, W, H);
      var X0 = 24, Y0 = 196, Wd = 262, Hh = 160, bw = Wd / bins;
      cnt.forEach(function (c, k) { var h = c / mx * Hh; ctx.fillStyle = k === 0 ? RED : 'rgba(43,94,167,0.55)'; ctx.fillRect(X0 + k * bw + 1, Y0 - h, bw - 2, h); });
      if (ps.length) { var y = Y0 - ps.length / bins / mx * Hh; ctx.strokeStyle = GOLD; ctx.setLineDash([5, 3]); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(X0, y); ctx.lineTo(X0 + Wd, y); ctx.stroke(); ctx.setLineDash([]); }
      ctx.strokeStyle = '#aab7c6'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X0 + Wd, Y0); ctx.stroke();
      ctx.fillStyle = MUTED; ctx.font = '10px sans-serif'; ctx.fillText('0', X0 - 3, Y0 + 12); ctx.fillText('0.05', X0 + bw + 3, Y0 + 12); ctx.fillText('1', X0 + Wd - 3, Y0 + 12); ctx.fillText('p-value', X0 + Wd / 2 - 16, Y0 + 26);
      var sig = ps.filter(function (p) { return p < 0.05; }).length;
      read.innerHTML = ps.length + ' tests of H₀: &mu; = 0 with <em>n</em> = 25 and true effect &delta; = ' + (+dIn.value).toFixed(2) + '. Significant at 5%: <strong>' + (ps.length ? fm(100 * sig / ps.length, 1) : '—') + '%</strong>. ' +
        (+dIn.value === 0 ? 'When H₀ is true the p-values are uniform (gold line): 5% of the tests are &ldquo;significant&rdquo; by chance alone.' : 'With a real effect the p-values pile up near 0; the red bar is the power.');
    }
    button('pv-1000', function () { run(1000); }); button('pv-reset', function () { ps = []; draw(); });
    dIn.addEventListener('input', function () { ps = []; draw(); });
    run(1000);
  })();
})();
