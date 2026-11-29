/* Poisson process, random walks, drawing with Daubechies wavelets, RGB channel design, map projections, von Thunen. */
(function () {
  'use strict';
  var NAVY = '#1f4e9c', INK = '#0b1f3a', GOLD = '#e8a317', RED = '#e0475b', GREEN = '#20a36b', BLUE = '#3b82f6', VIOLET = '#8b5cf6', TEAL = '#0ea5a4', MUTED = '#5b6672';
  var PAL = ['#3b82f6', '#e0475b', '#20a36b', '#e8a317', '#8b5cf6', '#0ea5a4', '#f97316', '#ec4899'];
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  function $(id) { return document.getElementById(id); }
  function setup(id, w, h) { var cv = $(id); if (!cv || !cv.getContext) { return null; } cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR); var ctx = cv.getContext('2d'); ctx.setTransform(DPR, 0, 0, DPR, 0, 0); return { cv: cv, ctx: ctx, w: w, h: h, pos: function (e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * w / r.width, (e.clientY - r.top) * h / r.height]; } }; }
  function button(id, fn) { var b = $(id); if (b) { b.addEventListener('click', fn); } }
  function fm(x, d) { if (!isFinite(x)) { return '\\infty'; } var p = Math.pow(10, d === undefined ? 3 : d), r = Math.round(x * p) / p; if (r === 0) { r = 0; } return String(r); }
  function gauss() { var u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function paper(ctx, W, H) { var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f1f5ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  function label(ctx, t, x, y, col, font) { ctx.font = font || 'bold 11px sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y); }
  function onVisible(el, fn) { if (!el) { return; } if (!('IntersectionObserver' in window)) { fn(); return; } var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fn(); } }); io.observe(el); }
  function lgam(n) { var s = 0; for (var i = 2; i <= n; i++) { s += Math.log(i); } return s; }

  /* ================= Poisson process ================= */
  (function () {
    var S = setup('pp-canvas', 640, 400); if (!S) { return; }
    var lIn = $('pp-l'), read = $('pp-read'), runs = [], counts = [], gaps = [], T = 10;
    function sim() { var l = +lIn.value, t = 0, arr = []; for (;;) { var g = -Math.log(1 - Math.random()) / l; t += g; if (t > T) { break; } arr.push(t); gaps.push(g); } counts.push(arr.length); return arr; }
    function more(k) { for (var i = 0; i < k; i++) { var a = sim(); if (runs.length < 8) { runs.push(a); } else { runs.shift(); runs.push(a); } } draw(); }
    function draw() {
      var l = +lIn.value, ctx = S.ctx; $('pp-lv').textContent = l.toFixed(1);
      paper(ctx, 640, 400);
      var X0 = 40, Wd = 360, Y0 = 250, top = Math.max(5, l * T * 1.6);
      function X(t) { return X0 + t / T * Wd; } function Y(n) { return Y0 - n / top * 220; }
      ctx.strokeStyle = '#e3e9f5'; for (var g = 0; g <= T; g++) { ctx.beginPath(); ctx.moveTo(X(g), 20); ctx.lineTo(X(g), Y0); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(232,163,23,0.9)'; ctx.setLineDash([6, 4]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(T), Y(l * T)); ctx.stroke(); ctx.setLineDash([]);
      runs.forEach(function (arr, k) {
        ctx.beginPath(); ctx.moveTo(X(0), Y(0)); var n = 0;
        arr.forEach(function (t) { ctx.lineTo(X(t), Y(n)); n++; ctx.lineTo(X(t), Y(n)); }); ctx.lineTo(X(T), Y(n));
        ctx.strokeStyle = PAL[k % PAL.length]; ctx.lineWidth = 2; ctx.stroke();
      });
      var lastA = runs[runs.length - 1] || [];
      lastA.forEach(function (t) { ctx.beginPath(); ctx.arc(X(t), Y0 + 22, 4, 0, 2 * Math.PI); ctx.fillStyle = PAL[(runs.length - 1) % PAL.length]; ctx.fill(); });
      ctx.strokeStyle = '#94a3b8'; ctx.beginPath(); ctx.moveTo(X0, Y0 + 22); ctx.lineTo(X0 + Wd, Y0 + 22); ctx.stroke();
      label(ctx, 'N(t) for eight runs · gold: λt', X0, 14, INK); label(ctx, 'arrivals of the last run', X0, Y0 + 44, MUTED);
      // histogram of N(T)
      var H0 = 430, Hw = 190, maxk = Math.ceil(l * T + 4 * Math.sqrt(l * T) + 3), cnt = new Array(maxk + 1).fill(0);
      counts.forEach(function (c) { if (c <= maxk) { cnt[c]++; } });
      var pm = cnt.map(function (_, k) { return Math.exp(-l * T + k * Math.log(l * T) - lgam(k)); }), mx = Math.max(Math.max.apply(null, pm), Math.max.apply(null, cnt) / (counts.length || 1)), bw = Hw / (maxk + 1);
      cnt.forEach(function (c, k) { var h = c / (counts.length || 1) / mx * 150; ctx.fillStyle = 'rgba(59,130,246,0.6)'; ctx.fillRect(H0 + k * bw, 180 - h, bw - 1, h); });
      ctx.beginPath(); pm.forEach(function (p, k) { ctx[k ? 'lineTo' : 'moveTo'](H0 + (k + 0.5) * bw, 180 - p / mx * 150); }); ctx.strokeStyle = GOLD; ctx.lineWidth = 2.2; ctx.stroke();
      label(ctx, 'N(' + T + '), ' + counts.length + ' runs · gold: Poisson(λT)', H0, 20, INK);
      // gaps
      var G0 = 430, gmx = 4 / l, gb = 25, gc = new Array(gb).fill(0); gaps.forEach(function (g2) { var k = Math.floor(g2 / gmx * gb); if (k < gb) { gc[k]++; } });
      var dens = gaps.length * gmx / gb, top2 = l; gc.forEach(function (c) { top2 = Math.max(top2, c / dens); });
      gc.forEach(function (c, k) { var h = c / dens / top2 * 140; ctx.fillStyle = 'rgba(224,71,91,0.55)'; ctx.fillRect(G0 + k * Hw / gb, 380 - h, Hw / gb - 1, h); });
      ctx.beginPath(); for (var i = 0; i <= 80; i++) { var x = gmx * i / 80; ctx[i ? 'lineTo' : 'moveTo'](G0 + x / gmx * Hw, 380 - l * Math.exp(-l * x) / top2 * 140); } ctx.strokeStyle = GOLD; ctx.lineWidth = 2.2; ctx.stroke();
      label(ctx, 'gaps between arrivals · gold: λe^(−λx)', G0, 225, INK);
      var mean = counts.reduce(function (a, b) { return a + b; }, 0) / (counts.length || 1);
      read.innerHTML = 'A Poisson process of intensity \\(\\lambda=' + fm(l, 1) + '\\): independent exponential gaps \\(\\tau_i\\sim\\mathrm{Exp}(\\lambda)\\), and \\(N(t)=\\#\\{n:\\tau_1+\\dots+\\tau_n\\le t\\}\\). Then \\(N(t)\\sim\\mathrm{Poisson}(\\lambda t)\\): \\(\\mathbb P(N(t)=k)=e^{-\\lambda t}\\frac{(\\lambda t)^k}{k!}\\), with mean and variance \\(\\lambda t=' + fm(l * T, 1) + '\\) (observed mean ' + fm(mean, 2) + '). ' +
        'The counts in disjoint intervals are independent, and given \\(N(T)=n\\) the arrival times are \\(n\\) uniform points sorted: arrivals that nobody coordinates.';
    }
    lIn.addEventListener('input', function () { runs = []; counts = []; gaps = []; more(300); });
    button('pp-1', function () { more(1); }); button('pp-500', function () { more(500); });
    more(300);
  })();

  /* ================= Random walks ================= */
  (function () {
    var S = setup('rw-canvas', 640, 400); if (!S) { return; }
    var pIn = $('rw-p'), nIn = $('rw-n'), read = $('rw-read'), paths = [], walk2 = [], last = [];
    function gen() {
      var p = +pIn.value, n = +nIn.value; paths = []; last = [];
      for (var k = 0; k < 400; k++) { var s = 0, path = [0], lz = 0; for (var i = 1; i <= n; i++) { s += Math.random() < p ? 1 : -1; if (k < 10) { path.push(s); } if (s === 0) { lz = i; } } if (k < 10) { paths.push(path); } last.push([s, lz / n]); }
      walk2 = [[0, 0]]; var x = 0, y = 0; for (var j = 0; j < 3000; j++) { var r = Math.floor(Math.random() * 4); if (r === 0) { x++; } else if (r === 1) { x--; } else if (r === 2) { y++; } else { y--; } walk2.push([x, y]); }
      draw();
    }
    function draw() {
      var p = +pIn.value, n = +nIn.value, ctx = S.ctx; $('rw-pv').textContent = p.toFixed(2); $('rw-nv').textContent = n;
      paper(ctx, 640, 400);
      var X0 = 30, Wd = 330, Y0 = 200, sc = 170 / (3 * Math.sqrt(n) + Math.abs(2 * p - 1) * n + 1);
      function X(i) { return X0 + i / n * Wd; } function Y(s) { return Y0 - s * sc; }
      ctx.fillStyle = 'rgba(59,130,246,0.08)'; ctx.beginPath(); for (var i = 0; i <= 60; i++) { var t = n * i / 60; ctx[i ? 'lineTo' : 'moveTo'](X(t), Y((2 * p - 1) * t + 2 * Math.sqrt(4 * p * (1 - p) * t))); } for (i = 60; i >= 0; i--) { var t2 = n * i / 60; ctx.lineTo(X(t2), Y((2 * p - 1) * t2 - 2 * Math.sqrt(4 * p * (1 - p) * t2))); } ctx.fill();
      ctx.strokeStyle = '#94a3b8'; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X0 + Wd, Y0); ctx.stroke();
      paths.forEach(function (pt, k) { ctx.beginPath(); pt.forEach(function (s, j) { ctx[j ? 'lineTo' : 'moveTo'](X(j), Y(s)); }); ctx.strokeStyle = PAL[k % PAL.length]; ctx.lineWidth = 1.3; ctx.globalAlpha = 0.85; ctx.stroke(); ctx.globalAlpha = 1; });
      label(ctx, 'S_n = X₁ + … + X_n, ten paths · band: mean ± 2 SD', X0, 14, INK);
      // 2D walk
      var bx = 400, by = 20, bw = 220, mxa = 1; walk2.forEach(function (q) { mxa = Math.max(mxa, Math.abs(q[0]), Math.abs(q[1])); }); var s2 = bw / 2 / mxa;
      ctx.fillStyle = 'rgba(241,245,255,1)'; ctx.fillRect(bx, by, bw, bw); ctx.strokeStyle = '#dbe3f0'; ctx.strokeRect(bx, by, bw, bw);
      for (var j = 1; j < walk2.length; j++) { var a = walk2[j - 1], b = walk2[j], u = j / walk2.length; ctx.strokeStyle = 'hsl(' + Math.round(220 - 200 * u) + ',70%,50%)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx + bw / 2 + a[0] * s2, by + bw / 2 - a[1] * s2); ctx.lineTo(bx + bw / 2 + b[0] * s2, by + bw / 2 - b[1] * s2); ctx.stroke(); }
      label(ctx, 'a walk on ℤ², 3000 steps (blue → red)', bx, by + bw + 14, INK);
      // arcsine law: last zero
      var H0 = 400, Hy = 380, bins = 20, c = new Array(bins).fill(0); last.forEach(function (q) { c[Math.min(bins - 1, Math.floor(q[1] * bins))]++; });
      var dens = last.length / bins, mx = 3; c.forEach(function (v) { mx = Math.max(mx, v / dens); });
      c.forEach(function (v, k) { var h = v / dens / mx * 100; ctx.fillStyle = 'rgba(139,92,246,0.55)'; ctx.fillRect(H0 + k * 220 / bins, Hy - h, 220 / bins - 1, h); });
      ctx.beginPath(); for (i = 1; i < 100; i++) { var x = i / 100; ctx[i > 1 ? 'lineTo' : 'moveTo'](H0 + x * 220, Hy - 1 / (Math.PI * Math.sqrt(x * (1 - x))) / mx * 100); } ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
      label(ctx, 'time of the last zero / n · gold: arcsine', H0, Hy - 108, INK);
      var m = last.reduce(function (a2, q) { return a2 + q[0]; }, 0) / last.length;
      read.innerHTML = 'A simple random walk \\(S_n=X_1+\\dots+X_n\\), \\(\\mathbb P(X_i=1)=p\\), has \\(\\mathbb E S_n=n(2p-1)\\) and \\(\\operatorname{Var}S_n=4np(1-p)\\); by the central limit theorem \\(S_n\\) is close to \\(N(n(2p-1),4np(1-p))\\) (observed mean ' + fm(m, 2) + ' over 400 walks). ' +
        'For \\(p=\\tfrac12\\) the walk returns to 0 infinitely often in dimensions 1 and 2 (Pólya) but not in 3, and the time of its last visit to 0 before \\(n\\) follows the arcsine law \\(\\frac{1}{\\pi\\sqrt{x(1-x)}}\\): the last tie is most likely near the start or the end, never in the middle.';
    }
    [pIn, nIn].forEach(function (el) { el.addEventListener('change', gen); el.addEventListener('input', function () { $('rw-pv').textContent = (+pIn.value).toFixed(2); $('rw-nv').textContent = nIn.value; }); });
    button('rw-new', gen);
    gen();
  })();

  /* ================= Draw, then Daubechies ================= */
  (function () {
    var S = setup('dw-draw', 256, 256), S2 = setup('dw-coef', 256, 256), S3 = setup('dw-rec', 256, 256); if (!S || !S2 || !S3) { return; }
    var N = 128, img = new Float64Array(N * N), fIn = $('dw-filter'), kIn = $('dw-keep'), nIn = $('dw-noise'), read = $('dw-read'), noise = new Float64Array(N * N);
    var FILT = { haar: [Math.SQRT1_2, Math.SQRT1_2], db2: [0.48296291314469025, 0.836516303737469, 0.22414386804185735, -0.12940952255092145], db4: [0.23037781330885523, 0.7148465705525415, 0.6308807679295904, -0.02798376941698385, -0.18703481171888114, 0.030841381835986965, 0.032883011666982945, -0.010597401784997278] };
    function seedPicture() { // a small default drawing: sun, house, hill
      for (var y = 0; y < N; y++) { for (var x = 0; x < N; x++) {
        var v = 0.12 + 0.25 * y / N;
        if (Math.hypot(x - 96, y - 30) < 14) { v = 0.95; }
        if (y > 70 && x > 24 && x < 70 && y < 112) { v = 0.75; }
        if (y > 46 && y <= 70 && Math.abs(x - 47) < (y - 46) * 1.0) { v = 0.55; }
        if (y > 88 && y < 112 && x > 40 && x < 54) { v = 0.25; }
        if (y > 100 + 8 * Math.sin(x / 12)) { v = 0.4 + 0.1 * Math.sin(x / 5); }
        img[y * N + x] = v;
      } }
    }
    function dwt1(a, h, n, stride, off) { var L = h.length, g = h.map(function (_, k) { return (k % 2 ? -1 : 1) * h[L - 1 - k]; }), out = new Float64Array(n); for (var k = 0; k < n / 2; k++) { var s1 = 0, s2 = 0; for (var i = 0; i < L; i++) { var v = a[off + ((2 * k + i) % n) * stride]; s1 += h[i] * v; s2 += g[i] * v; } out[k] = s1; out[n / 2 + k] = s2; } for (k = 0; k < n; k++) { a[off + k * stride] = out[k]; } }
    function idwt1(a, h, n, stride, off) { var L = h.length, g = h.map(function (_, k) { return (k % 2 ? -1 : 1) * h[L - 1 - k]; }), out = new Float64Array(n); for (var k = 0; k < n / 2; k++) { for (var i = 0; i < L; i++) { out[(2 * k + i) % n] += h[i] * a[off + k * stride] + g[i] * a[off + (n / 2 + k) * stride]; } } for (k = 0; k < n; k++) { a[off + k * stride] = out[k]; } }
    function dwt2(src, h, levels) { var a = Float64Array.from(src), n = N; for (var l = 0; l < levels; l++) { for (var r = 0; r < n; r++) { dwt1(a, h, n, 1, r * N); } for (var c = 0; c < n; c++) { dwt1(a, h, n, N, c); } n /= 2; } return a; }
    function idwt2(c0, h, levels) { var a = Float64Array.from(c0), n = N >> (levels - 1); for (var l = 0; l < levels; l++) { for (var c = 0; c < n; c++) { idwt1(a, h, n, N, c); } for (var r = 0; r < n; r++) { idwt1(a, h, n, 1, r * N); } n *= 2; } return a; }
    function show(Sx, arr, mode) {
      var im = Sx.ctx.createImageData(N, N), mx = 0, i;
      if (mode === 'coef') { for (i = 0; i < arr.length; i++) { mx = Math.max(mx, Math.abs(arr[i])); } }
      for (i = 0; i < N * N; i++) {
        var v;
        if (mode === 'coef') { var u = Math.pow(Math.abs(arr[i]) / (mx || 1), 0.35); var c = [Math.round(255 * Math.min(1, 1.6 * u)), Math.round(255 * Math.min(1, Math.max(0, 2 * u - 0.5))), Math.round(255 * Math.max(0, 1.2 - 2 * u) * (u > 0.02 ? 1 : 0.2))]; im.data[4 * i] = 20 + 0.9 * c[0] * (arr[i] > 0 ? 1 : 0.55); im.data[4 * i + 1] = 20 + 0.6 * c[1]; im.data[4 * i + 2] = 50 + 0.8 * c[2]; im.data[4 * i + 3] = 255; continue; }
        v = Math.max(0, Math.min(1, arr[i]));
        im.data[4 * i] = 255 * (0.10 + 0.85 * v); im.data[4 * i + 1] = 255 * (0.16 + 0.70 * v * v + 0.1 * v); im.data[4 * i + 2] = 255 * (0.32 + 0.45 * Math.sqrt(v)); im.data[4 * i + 3] = 255;
      }
      var off = document.createElement('canvas'); off.width = N; off.height = N; off.getContext('2d').putImageData(im, 0, 0);
      Sx.ctx.imageSmoothingEnabled = false; Sx.ctx.drawImage(off, 0, 0, 256, 256);
    }
    function run() {
      var h = FILT[fIn.value], keep = +kIn.value / 100, sig = +nIn.value, levels = 4, i;
      $('dw-keepv').textContent = (+kIn.value).toFixed(1) + '%'; $('dw-noisev').textContent = sig.toFixed(2);
      var src = new Float64Array(N * N); for (i = 0; i < N * N; i++) { src[i] = img[i] + sig * noise[i]; }
      var c = dwt2(src, h, levels), mags = Array.from(c).map(Math.abs).sort(function (a, b) { return b - a; }), k = Math.max(1, Math.round(keep * c.length)), thr = mags[k - 1];
      var cc = Float64Array.from(c), kept = 0; for (i = 0; i < cc.length; i++) { if (Math.abs(cc[i]) < thr) { cc[i] = 0; } else { kept++; } }
      var rec = idwt2(cc, h, levels), mse = 0, mseN = 0; for (i = 0; i < N * N; i++) { mse += Math.pow(rec[i] - img[i], 2); mseN += Math.pow(src[i] - img[i], 2); } mse /= N * N; mseN /= N * N;
      show(S, src); show(S2, c, 'coef'); show(S3, rec);
      var psnr = 10 * Math.log10(1 / mse);
      read.innerHTML = 'Draw on the left. The picture is a \\(128\\times128\\) array; the two-dimensional wavelet transform applies the filters of ' + (fIn.value === 'haar' ? 'Haar' : 'Daubechies (' + (fIn.value === 'db2' ? '4' : '8') + ' taps)') + ' to the rows and then to the columns, four times, and the middle panel shows the coefficients: a small coarse image in the corner and detail bands for horizontal, vertical and diagonal edges at each scale. ' +
        'Keeping only the largest \\(' + fm(100 * keep, 1) + '\\%\\) (' + kept + ' coefficients) and inverting gives the right panel, with peak signal-to-noise ratio \\(10\\log_{10}(1/\\mathrm{MSE})=' + fm(psnr, 1) + '\\) dB' + (sig > 0 ? ' (noise alone: ' + fm(10 * Math.log10(1 / mseN), 1) + ' dB, so thresholding also denoises)' : '') + '. ' +
        'Daubechies&rsquo; wavelets have compact support and vanishing moments \\(\\int x^k\\psi(x)\\,dx=0\\) for \\(k<p\\): smooth regions give tiny coefficients, edges give large ones, which is why a few percent of the coefficients rebuild a drawing, the principle of JPEG 2000.';
    }
    var drawing = false, brush = 4, val = 1;
    function paint(e) { var p = S.pos(e), cx = Math.floor(p[0] / 2), cy = Math.floor(p[1] / 2); for (var y = -brush; y <= brush; y++) { for (var x = -brush; x <= brush; x++) { if (x * x + y * y <= brush * brush) { var X = cx + x, Y = cy + y; if (X >= 0 && Y >= 0 && X < N && Y < N) { img[Y * N + X] = val; } } } } show(S, img); }
    S.cv.addEventListener('pointerdown', function (e) { drawing = true; S.cv.setPointerCapture(e.pointerId); paint(e); });
    S.cv.addEventListener('pointermove', function (e) { if (drawing) { paint(e); } });
    S.cv.addEventListener('pointerup', function () { drawing = false; run(); });
    document.querySelectorAll('input[name="dw-ink"]').forEach(function (el) { el.addEventListener('change', function () { val = +el.value; }); });
    [fIn, kIn, nIn].forEach(function (el) { el.addEventListener('input', run); });
    button('dw-clear', function () { img.fill(0.1); run(); }); button('dw-seed', function () { seedPicture(); run(); });
    for (var i = 0; i < N * N; i++) { noise[i] = gauss(); }
    seedPicture(); onVisible(S.cv, run);
  })();

  /* ================= Which channels should an RGB camera add? ================= */
  (function () {
    var S = setup('rgbd-canvas', 640, 380); if (!S) { return; }
    var camSel = $('rgbd-cam'), cIn = $('rgbd-c'), wIn = $('rgbd-w'), sIn = $('rgbd-sig'), pSel = $('rgbd-patch'), read = $('rgbd-read'), D = null, Sig = null, mu = null;
    var CCN = ['dark skin', 'light skin', 'blue sky', 'foliage', 'blue flower', 'bluish green', 'orange', 'purplish blue', 'moderate red', 'purple', 'yellow green', 'orange yellow', 'blue', 'green', 'red', 'yellow', 'magenta', 'cyan', 'white', 'neutral 8', 'neutral 6.5', 'neutral 5', 'neutral 3.5', 'black'];
    function chol(A) { var n = A.length, L = A.map(function () { return new Array(n).fill(0); }); for (var i = 0; i < n; i++) { for (var j = 0; j <= i; j++) { var s = A[i][j]; for (var k = 0; k < j; k++) { s -= L[i][k] * L[j][k]; } L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-14)) : s / L[j][j]; } } return L; }
    function logdet(A) { var L = chol(A), s = 0; for (var i = 0; i < L.length; i++) { s += 2 * Math.log(L[i][i]); } return s; }
    function solve(A, b) { var L = chol(A), n = b.length, y = new Array(n), x = new Array(n), i, k; for (i = 0; i < n; i++) { var s = b[i]; for (k = 0; k < i; k++) { s -= L[i][k] * y[k]; } y[i] = s / L[i][i]; } for (i = n - 1; i >= 0; i--) { var t = y[i]; for (k = i + 1; k < n; k++) { t -= L[k][i] * x[k]; } x[i] = t / L[i][i]; } return x; }
    function inv(A) { var n = A.length; return A.map(function (_, j) { var e = new Array(n).fill(0); e[j] = 1; return solve(A, e); }); }
    function gaussBand(c, w) { return D.wl.map(function (l) { return Math.exp(-0.5 * Math.pow((l - c) / w, 2)); }); }
    function prior() {
      var X = D.munsell, n = X.length, m = D.wl.length; mu = new Array(m).fill(0);
      X.forEach(function (x) { x.forEach(function (v, i) { mu[i] += v / n; }); });
      Sig = mu.map(function (_, i) { return mu.map(function (_, j) { var s = 0; X.forEach(function (x) { s += (x[i] - mu[i]) * (x[j] - mu[j]); }); return s / (n - 1) + (i === j ? 1e-5 : 0); }); });
    }
    function channels() { var c = D.cameras[camSel.value]; return ['red', 'green', 'blue'].map(function (k) { var v = c[k], mx = Math.max.apply(null, v); return v.map(function (x) { return x / mx; }); }); }
    function info(rows, s2) { var Si = inv(Sig), m = Sig.length, P = Si.map(function (r) { return r.slice(); }); rows.forEach(function (r) { for (var i = 0; i < m; i++) { for (var j = 0; j < m; j++) { P[i][j] += r[i] * r[j] / s2; } } }); return P; }
    function draw() {
      var rgb = channels(), c = +cIn.value, w = +wIn.value, s2 = Math.pow(+sIn.value, 2), add = gaussBand(c, w);
      $('rgbd-cv').textContent = c + ' nm'; $('rgbd-wv').textContent = w + ' nm'; $('rgbd-sigv').textContent = (+sIn.value).toFixed(3);
      var base = info(rgb, s2), ldb = logdet(base), withA = info(rgb.concat([add]), s2), lda = logdet(withA);
      var errB = inv(base).reduce(function (a, r, i) { return a + r[i]; }, 0), errA = inv(withA).reduce(function (a, r, i) { return a + r[i]; }, 0);
      var scan = [], best = null; for (var cc = 400; cc <= 720; cc += 10) { var g = logdet(info(rgb.concat([gaussBand(cc, w)]), s2)) - ldb; scan.push([cc, g]); if (!best || g > best[1]) { best = [cc, g]; } }
      if (!draw.done) { draw.done = true; if (best[0] !== c) { cIn.value = best[0]; return draw(); } }
      // reconstruction of a patch
      var x = D.cc[+pSel.value], m = D.wl.length;
      function recon(rows, P) { var y = rows.map(function (r) { return r.reduce(function (a, v, i) { return a + v * x[i]; }, 0); }); var b = Sig.map(function () { return 0; }); var Si = inv(Sig); var Smu = Si.map(function (r) { return r.reduce(function (a, v, j) { return a + v * mu[j]; }, 0); }); for (var i = 0; i < m; i++) { b[i] = Smu[i]; rows.forEach(function (r, k) { b[i] += r[i] * y[k] / s2; }); } return solve(P, b); }
      var xb = recon(rgb, base), xa = recon(rgb.concat([add]), withA);
      var ctx = S.ctx; paper(ctx, 640, 380);
      var X0 = 36, Wd = 270;
      function X(l) { return X0 + (l - 400) / 320 * Wd; }
      // sensitivities
      [[rgb[0], '#e0475b'], [rgb[1], '#20a36b'], [rgb[2], '#3b82f6'], [add, '#8b5cf6']].forEach(function (q, k) {
        ctx.beginPath(); q[0].forEach(function (v, i) { ctx[i ? 'lineTo' : 'moveTo'](X(D.wl[i]), 170 - v * 140); });
        if (k === 3) { ctx.lineTo(X(720), 170); ctx.lineTo(X(400), 170); ctx.closePath(); ctx.fillStyle = 'rgba(139,92,246,0.2)'; ctx.fill(); }
        ctx.strokeStyle = q[1]; ctx.lineWidth = k === 3 ? 2.8 : 2.2; ctx.stroke();
      });
      var grad = ctx.createLinearGradient(X(400), 0, X(720), 0); ['#7c3aed', '#2563eb', '#06b6d4', '#16a34a', '#eab308', '#f97316', '#dc2626'].forEach(function (col, i) { grad.addColorStop(i / 6, col); }); ctx.fillStyle = grad; ctx.fillRect(X(400), 174, Wd, 6);
      label(ctx, camSel.value + ': R, G, B + added channel (violet)', X0, 18, INK);
      // gain curve
      var gm = Math.max.apply(null, scan.map(function (q) { return q[1]; }));
      ctx.beginPath(); scan.forEach(function (q, i) { ctx[i ? 'lineTo' : 'moveTo'](X(q[0]), 350 - q[1] / gm * 130); }); ctx.strokeStyle = TEAL; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.beginPath(); ctx.arc(X(best[0]), 350 - best[1] / gm * 130, 6, 0, 2 * Math.PI); ctx.fillStyle = GOLD; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(X(c), 350 - (lda - ldb) / gm * 130, 5, 0, 2 * Math.PI); ctx.fillStyle = VIOLET; ctx.fill();
      ctx.strokeStyle = '#94a3b8'; ctx.beginPath(); ctx.moveTo(X0, 350); ctx.lineTo(X0 + Wd, 350); ctx.stroke();
      label(ctx, 'D-optimal gain log det(I_new)/det(I_RGB) by centre', X0, 205, TEAL);
      ctx.fillStyle = MUTED; ctx.font = '10px sans-serif'; [400, 500, 600, 700].forEach(function (l) { ctx.fillText(l + '', X(l) - 8, 366); });
      // reconstruction panel
      var R0 = 340, Rw = 280;
      function XR(l) { return R0 + (l - 400) / 320 * Rw; } function YR(v) { return 340 - v * 300; }
      ctx.strokeStyle = '#e3e9f5'; [0, 0.25, 0.5, 0.75, 1].forEach(function (v) { ctx.beginPath(); ctx.moveTo(R0, YR(v)); ctx.lineTo(R0 + Rw, YR(v)); ctx.stroke(); });
      [[x, INK, 3, []], [xb, RED, 2.2, [6, 4]], [xa, VIOLET, 2.4, []]].forEach(function (q) { ctx.beginPath(); q[0].forEach(function (v, i) { ctx[i ? 'lineTo' : 'moveTo'](XR(D.wl[i]), YR(Math.max(-0.05, Math.min(1.05, v)))); }); ctx.strokeStyle = q[1]; ctx.lineWidth = q[2]; ctx.setLineDash(q[3]); ctx.stroke(); ctx.setLineDash([]); });
      label(ctx, 'ColorChecker “' + CCN[+pSel.value] + '”: true (black), from RGB (red), with the new channel (violet)', R0 - 10, 18, INK, '10px sans-serif');
      var eB = 0, eA = 0; x.forEach(function (v, i) { eB += Math.pow(v - xb[i], 2); eA += Math.pow(v - xa[i], 2); });
      read.innerHTML = 'A reflectance spectrum \\(x\\in\\mathbb R^{33}\\) (400&ndash;720 nm) is seen through the channels as \\(y=Sx+\\varepsilon\\), \\(\\varepsilon\\sim N(0,\\sigma^2I)\\), with a prior \\(x\\sim N(\\mu,\\Sigma)\\) learned from Munsell chips. Each channel adds a positive semidefinite term to the information, \\(\\mathcal I=\\Sigma^{-1}+\\sigma^{-2}\\sum_k s_ks_k^\\top\\), and the best linear estimate has error \\(\\operatorname{tr}\\mathcal I^{-1}\\): ' + fm(errB, 4) + ' with RGB, ' + fm(errA, 4) + ' with the added band. ' +
        'The D-optimal channel maximizes \\(\\log\\det\\mathcal I\\): for this camera the best Gaussian band of width ' + w + ' nm is centred at <strong>' + best[0] + ' nm</strong> (gold), where the camera&rsquo;s own channels are weakest. The squared reconstruction error of this patch drops from ' + fm(eB, 4) + ' to ' + fm(eA, 4) + '. ' +
        'Camera sensitivities: Jiang, Liu, Gu and S&uuml;sstrunk (2013).';
    }
    onVisible(S.cv, function () {
      fetch('data/rgb.json').then(function (r) { return r.json(); }).then(function (j) {
        D = j; prior();
        camSel.innerHTML = Object.keys(D.cameras).map(function (k) { return '<option' + (k.indexOf('Canon 5D') === 0 ? ' selected' : '') + '>' + k + '</option>'; }).join('');
        pSel.innerHTML = CCN.map(function (n, i) { return '<option value="' + i + '"' + (i === 4 ? ' selected' : '') + '>' + n + '</option>'; }).join('');
        draw();
      });
    });
    [camSel, cIn, wIn, sIn, pSel].forEach(function (el) { el.addEventListener('input', function () { if (D) { draw(); } }); });
  })();

  /* ================= Map projections and Tissot's indicatrix ================= */
  (function () {
    var S = setup('map-canvas', 640, 400); if (!S) { return; }
    var sel = $('map-proj'), rot = $('map-rot'), read = $('map-read'), land = null;
    var R2D = 180 / Math.PI, D2R = Math.PI / 180;
    function project(lon, lat, kind, l0) {
      var la = lat * D2R, lo = ((lon - l0 + 540) % 360 - 180) * D2R;
      if (kind === 'merc') { var y = Math.log(Math.tan(Math.PI / 4 + Math.max(-1.45, Math.min(1.45, la)) / 2)); return [lo, y, true]; }
      if (kind === 'eqarea') { return [lo, Math.sin(la), true]; }
      if (kind === 'plate') { return [lo, la, true]; }
      if (kind === 'moll') { var th = la; for (var i = 0; i < 12; i++) { th -= (2 * th + Math.sin(2 * th) - Math.PI * Math.sin(la)) / (2 + 2 * Math.cos(2 * th) + 1e-12); } return [2 * Math.SQRT2 / Math.PI * lo * Math.cos(th), Math.SQRT2 * Math.sin(th), true]; }
      var c = Math.cos(la) * Math.cos(lo); return [Math.cos(la) * Math.sin(lo), Math.sin(la), c >= 0];
    }
    function frame(kind) { return { merc: [Math.PI, 2.6], eqarea: [Math.PI, 1.05], plate: [Math.PI, Math.PI / 2], moll: [2 * Math.SQRT2, Math.SQRT2], ortho: [1, 1] }[kind]; }
    function draw() {
      var kind = sel.value, l0 = +rot.value, ctx = S.ctx, W = 640, H = 400, fr = frame(kind), s = Math.min((W - 40) / (2 * fr[0]), (H - 40) / (2 * fr[1])), cx = W / 2, cy = H / 2;
      $('map-rotv').textContent = l0 + '°';
      var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1f3a'); g.addColorStop(1, '#1f4e9c'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      function P(lon, lat) { var p = project(lon, lat, kind, l0); return [cx + p[0] * s, cy - p[1] * s, p[2]]; }
      // ocean outline
      ctx.beginPath(); var first = true;
      if (kind === 'ortho') { ctx.arc(cx, cy, s, 0, 2 * Math.PI); } else { for (var t = -90; t <= 90; t += 2) { var a = P(l0 - 180 + 1e-6, t); ctx[first ? 'moveTo' : 'lineTo'](a[0], a[1]); first = false; } for (t = 90; t >= -90; t -= 2) { var b = P(l0 + 180 - 1e-6, t); ctx.lineTo(b[0], b[1]); } ctx.closePath(); }
      var og = ctx.createRadialGradient(cx, cy, 10, cx, cy, s * 1.6); og.addColorStop(0, '#cfe8ff'); og.addColorStop(1, '#8ec5f2'); ctx.fillStyle = og; ctx.fill();
      // land
      if (land) {
        ctx.fillStyle = '#f4e3b5'; ctx.strokeStyle = 'rgba(120,90,40,0.55)'; ctx.lineWidth = 0.7;
        land.forEach(function (ring) {
          ctx.beginPath(); var pen = false, prev = null;
          ring.forEach(function (q) { var p = P(q[0], q[1]); var jump = prev && Math.abs(p[0] - prev[0]) > W / 3; if (!p[2] || jump) { pen = false; } if (p[2]) { ctx[pen ? 'lineTo' : 'moveTo'](p[0], p[1]); pen = true; } prev = p; });
          ctx.fill(); ctx.stroke();
        });
      }
      // graticule
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.7;
      for (var lon = -180; lon <= 180; lon += 30) { ctx.beginPath(); var pen2 = false; for (var lat = -85; lat <= 85; lat += 2) { var p = P(lon, lat); if (p[2]) { ctx[pen2 ? 'lineTo' : 'moveTo'](p[0], p[1]); pen2 = true; } else { pen2 = false; } } ctx.stroke(); }
      for (lat = -60; lat <= 60; lat += 30) { ctx.beginPath(); var pen3 = false, pr = null; for (lon = -180; lon <= 180; lon += 2) { var q = P(lon, lat); if (q[2] && !(pr && Math.abs(q[0] - pr[0]) > W / 3)) { ctx[pen3 ? 'lineTo' : 'moveTo'](q[0], q[1]); pen3 = true; } else { pen3 = q[2]; if (q[2]) { ctx.moveTo(q[0], q[1]); } } pr = q; } ctx.stroke(); }
      // Tissot circles: small circles of 5 degrees on the sphere
      for (lat = -60; lat <= 60; lat += 30) { for (lon = -150; lon <= 180; lon += 30) {
        ctx.beginPath(); var ok = true, pts = [];
        for (var k = 0; k <= 36; k++) { var ang = 2 * Math.PI * k / 36, la2 = lat + 5 * Math.sin(ang), lo2 = lon + 5 * Math.cos(ang) / Math.cos(lat * D2R), pp = P(lo2, la2); if (!pp[2]) { ok = false; } pts.push(pp); }
        if (!ok) { continue; }
        if (pts.some(function (pq, i) { return i && Math.abs(pq[0] - pts[i - 1][0]) > W / 4; })) { continue; }
        pts.forEach(function (pq, i) { ctx[i ? 'lineTo' : 'moveTo'](pq[0], pq[1]); }); ctx.closePath();
        ctx.fillStyle = 'rgba(224,71,91,0.55)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 0.8; ctx.stroke();
      } }
      var texts = {
        merc: 'Mercator: \\(x=\\lambda,\\ y=\\ln\\tan\\bigl(\\frac\\pi4+\\frac\\varphi2\\bigr)\\). It is <em>conformal</em>: angles are preserved, so the Tissot ellipses stay circles, but their area grows like \\(\\sec^2\\varphi\\): Greenland looks as large as Africa, which is fourteen times larger.',
        eqarea: 'Lambert cylindrical equal-area: \\(x=\\lambda,\\ y=\\sin\\varphi\\). Every Tissot ellipse has the same area, but they flatten toward the poles: equal area forbids equal angles.',
        plate: 'Plate carrée: \\(x=\\lambda,\\ y=\\varphi\\). Neither conformal nor equal-area; distances along meridians are true.',
        moll: 'Mollweide: equal-area, with \\(2\\theta+\\sin2\\theta=\\pi\\sin\\varphi\\), \\(x=\\frac{2\\sqrt2}{\\pi}\\lambda\\cos\\theta,\\ y=\\sqrt2\\sin\\theta\\): the whole Earth in an ellipse, for thematic maps of density.',
        ortho: 'Orthographic: the globe seen from infinitely far, \\(x=\\cos\\varphi\\sin(\\lambda-\\lambda_0),\\ y=\\sin\\varphi\\). Drag the slider to turn it.'
      };
      read.innerHTML = texts[kind] + ' Gauss&rsquo;s Theorema Egregium forbids a map of the sphere that preserves distances, because the sphere has curvature \\(1/R^2\\) and the plane has 0: every projection chooses what to sacrifice, and Tissot&rsquo;s red ellipses, images of equal small circles, show the choice. Coastlines: Natural Earth.';
    }
    function decode(topo) {
      var tr = topo.transform, arcs = topo.arcs.map(function (arc) { var x = 0, y = 0; return arc.map(function (p) { x += p[0]; y += p[1]; return [x * tr.scale[0] + tr.translate[0], y * tr.scale[1] + tr.translate[1]]; }); });
      function ring(idx) { var out = []; idx.forEach(function (i) { var a = i >= 0 ? arcs[i] : arcs[~i].slice().reverse(); a.forEach(function (p, k) { if (k || !out.length) { out.push(p); } }); }); return out; }
      var rings = [], obj = topo.objects.land;
      (obj.geometries || [obj]).forEach(function (g) { var polys = g.type === 'Polygon' ? [g.arcs] : g.arcs; polys.forEach(function (poly) { poly.forEach(function (r) { rings.push(ring(r)); }); }); });
      return rings;
    }
    sel.addEventListener('change', draw); rot.addEventListener('input', draw);
    onVisible(S.cv, function () { draw(); fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json').then(function (r) { return r.json(); }).then(function (t) { land = decode(t); draw(); }).catch(function () {}); });
  })();

  /* ================= Von Thunen: bid rents and land use ================= */
  (function () {
    var S = setup('vt-canvas', 640, 360); if (!S) { return; }
    var ins = ['p1', 't1', 'p2', 't2', 'p3', 't3'].map(function (k) { return $('vt-' + k); }), read = $('vt-read');
    var NAMES = ['market gardening', 'forestry', 'grain'], COLS = ['#20a36b', '#8b5a2b', '#e8a317'];
    function draw() {
      var v = ins.map(function (el) { $(el.id + 'v').textContent = (+el.value).toFixed(1); return +el.value; });
      var crops = [[v[0], v[1]], [v[2], v[3]], [v[4], v[5]]], dmax = Math.max.apply(null, crops.map(function (c) { return c[0] / c[1]; })) * 1.1;
      var ctx = S.ctx; paper(ctx, 640, 360);
      // bid-rent lines
      var X0 = 40, Wd = 260, Y0 = 320, rmax = Math.max.apply(null, crops.map(function (c) { return c[0]; })) * 1.1;
      function X(d) { return X0 + d / dmax * Wd; } function Y(r) { return Y0 - r / rmax * 280; }
      ctx.strokeStyle = '#e3e9f5'; for (var g = 0; g <= 5; g++) { ctx.beginPath(); ctx.moveTo(X0, Y(rmax * g / 5)); ctx.lineTo(X0 + Wd, Y(rmax * g / 5)); ctx.stroke(); }
      var zones = [], d, best;
      for (var i = 0; i <= 400; i++) { d = dmax * i / 400; best = -1; var bv = 0; crops.forEach(function (c, k) { var r = c[0] - c[1] * d; if (r > bv) { bv = r; best = k; } }); zones.push(best); if (best >= 0) { ctx.fillStyle = COLS[best]; ctx.globalAlpha = 0.25; ctx.fillRect(X(d), Y(bv), Wd / 400 + 0.5, Y0 - Y(bv)); ctx.globalAlpha = 1; } }
      crops.forEach(function (c, k) { ctx.beginPath(); ctx.moveTo(X(0), Y(c[0])); ctx.lineTo(X(c[0] / c[1]), Y(0)); ctx.strokeStyle = COLS[k]; ctx.lineWidth = 2.6; ctx.stroke(); });
      ctx.strokeStyle = '#94a3b8'; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X0 + Wd, Y0); ctx.stroke();
      label(ctx, 'bid rent r_i(d) = p_i − t_i d', X0, 16, INK); label(ctx, 'distance to the market', X0 + 120, 344, MUTED);
      // rings
      var cx = 480, cy = 180, Rr = 150;
      for (i = 400; i >= 0; i--) { var z = zones[i]; ctx.beginPath(); ctx.arc(cx, cy, Rr * i / 400, 0, 2 * Math.PI); ctx.fillStyle = z >= 0 ? COLS[z] : '#e5e7eb'; ctx.fill(); }
      ctx.beginPath(); ctx.arc(cx, cy, 8, 0, 2 * Math.PI); ctx.fillStyle = RED; ctx.fill(); label(ctx, 'market', cx + 10, cy + 4, INK);
      NAMES.forEach(function (n, k) { ctx.fillStyle = COLS[k]; ctx.fillRect(360, 20 + 16 * k, 12, 10); label(ctx, n, 378, 29 + 16 * k, INK); });
      var order = []; zones.forEach(function (z) { if (z >= 0 && order.indexOf(z) < 0) { order.push(z); } });
      read.innerHTML = 'Von Th&uuml;nen&rsquo;s isolated state: a single market, a uniform plain, and for each use \\(i\\) a net return \\(p_i\\) at the market and a transport cost \\(t_i\\) per unit of distance, so a farmer at distance \\(d\\) can pay the rent \\(r_i(d)=p_i-t_id\\). Land goes to the highest bidder, \\(r(d)=\\max_i r_i(d)\\), and the upper envelope of the bid-rent lines cuts the plain into rings: here, from the centre outwards, ' + order.map(function (k) { return NAMES[k]; }).join(', then ') + '. ' +
        'Uses with steep bid-rent lines (high \\(t_i\\): perishable or heavy goods) win near the market; the same logic, with commuting costs, gives the decline of urban land prices with distance in the Alonso&ndash;Muth&ndash;Mills model.';
    }
    ins.forEach(function (el) { el.addEventListener('input', draw); });
    draw();
  })();
})();
