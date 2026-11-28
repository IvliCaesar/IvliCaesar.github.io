/* Wavelets, One Field Five Readings, Rubik's cube, Gauss-Jordan, Cramer, regression lab, stochastic calculus. */
(function () {
  'use strict';
  var NAVY = '#1f4e9c', INK = '#0b1f3a', GOLD = '#e8a317', RED = '#e0475b', GREEN = '#20a36b', BLUE = '#3b82f6', VIOLET = '#8b5cf6', TEAL = '#0ea5a4', MUTED = '#5b6672';
  var PAL = [BLUE, RED, GREEN, GOLD, VIOLET, TEAL];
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
  function fm(x, d) { if (!isFinite(x)) { return '\\infty'; } var p = Math.pow(10, d === undefined ? 3 : d), r = Math.round(x * p) / p; if (r === 0) { r = 0; } return String(r); }
  function paper(ctx, W, H) { var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f1f5ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  function label(ctx, txt, x, y, col, font, align) { ctx.font = font || '11px sans-serif'; ctx.textAlign = align || 'left'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.strokeText(txt, x, y); ctx.fillStyle = col; ctx.fillText(txt, x, y); ctx.textAlign = 'left'; }
  function gauss() { var u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function onVisible(el, fn) { if (!('IntersectionObserver' in window)) { fn(); return; } var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fn(); } }); io.observe(el); }
  function erf(x) { var s = x < 0 ? -1 : 1; x = Math.abs(x); var t = 1 / (1 + 0.3275911 * x), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return s * y; }
  function ncdf(x) { return 0.5 * (1 + erf(x / Math.SQRT2)); }
  var LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  function lgamma(z) { z -= 1; var x = LG[0]; for (var i = 1; i < 9; i++) { x += LG[i] / (z + i); } var t = z + 7.5; return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x); }
  function tpdf(x, v) { return Math.exp(lgamma((v + 1) / 2) - lgamma(v / 2) - 0.5 * Math.log(v * Math.PI) - (v + 1) / 2 * Math.log(1 + x * x / v)); }
  function tcdf(x, v) { var n = 300, h = Math.abs(x) / n, s = tpdf(0, v) + tpdf(Math.abs(x), v); for (var i = 1; i < n; i++) { s += (i % 2 ? 4 : 2) * tpdf(i * h, v); } var I = s * h / 3; return x >= 0 ? 0.5 + I : 0.5 - I; }
  function tinv(p, v) { var lo = 0, hi = 60; for (var i = 0; i < 60; i++) { var m = (lo + hi) / 2; if (tcdf(m, v) < p) { lo = m; } else { hi = m; } } return (lo + hi) / 2; }

  /* ================= Wavelet denoising ================= */
  (function () {
    var S = setup('wav-canvas', 680, 470);
    if (!S) { return; }
    var ctx = S.ctx, sigIn = $('wav-sig'), fIn = $('wav-filter'), nIn = $('wav-noise'), kIn = $('wav-k'), read = $('wav-read'), mode = 'hard';
    var N = 512, truth = [], noisy = [];
    var FILT = {
      haar: [Math.SQRT1_2, Math.SQRT1_2],
      db2: [0.48296291314469025, 0.836516303737469, 0.22414386804185735, -0.12940952255092145],
      db4: [0.23037781330885523, 0.7148465705525415, 0.6308807679295904, -0.02798376941698385, -0.18703481171888114, 0.030841381835986965, 0.032883011666982945, -0.010597401784997278]
    };
    function signal(kind) {
      var out = [], i, t, s;
      var tj = [0.1, 0.13, 0.15, 0.23, 0.25, 0.40, 0.44, 0.65, 0.76, 0.78, 0.81];
      var hb = [4, -5, 3, -4, 5, -4.2, 2.1, 4.3, -3.1, 2.1, -4.2], hp = [4, 5, 3, 4, 5, 4.2, 2.1, 4.3, 3.1, 5.1, 4.2], wj = [0.005, 0.005, 0.006, 0.01, 0.01, 0.03, 0.01, 0.01, 0.005, 0.008, 0.005];
      for (i = 0; i < N; i++) {
        t = i / N;
        if (kind === 'doppler') { s = Math.sqrt(t * (1 - t)) * Math.sin(2 * Math.PI * 1.05 / (t + 0.05)); }
        else if (kind === 'heavisine') { s = 4 * Math.sin(4 * Math.PI * t) - Math.sign(t - 0.3) - Math.sign(0.72 - t); }
        else if (kind === 'blocks') { s = 0; for (var j = 0; j < 11; j++) { s += hb[j] * (1 + Math.sign(t - tj[j])) / 2; } }
        else { s = 0; for (var k = 0; k < 11; k++) { s += hp[k] / (1 + Math.pow(Math.abs((t - tj[k]) / wj[k]), 4)); } }
        out.push(s);
      }
      var m = out.reduce(function (a, b) { return a + b; }, 0) / N, v = out.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / N, sc = 7 / Math.sqrt(v);
      return out.map(function (x) { return (x - m) * sc; });
    }
    function dwt(x, h, levels) {
      var L = h.length, g = h.map(function (_, k) { return (k % 2 ? -1 : 1) * h[L - 1 - k]; }), a = x.slice(), det = [];
      for (var l = 0; l < levels; l++) {
        var n = a.length, na = [], nd = [];
        for (var k = 0; k < n / 2; k++) { var s1 = 0, s2 = 0; for (var i = 0; i < L; i++) { var v = a[(2 * k + i) % n]; s1 += h[i] * v; s2 += g[i] * v; } na.push(s1); nd.push(s2); }
        det.unshift(nd); a = na;
      }
      return { a: a, d: det };
    }
    function idwt(c, h) {
      var L = h.length, g = h.map(function (_, k) { return (k % 2 ? -1 : 1) * h[L - 1 - k]; }), a = c.a.slice();
      c.d.forEach(function (d) {
        var n = a.length * 2, out = new Array(n).fill(0);
        for (var k = 0; k < a.length; k++) { for (var i = 0; i < L; i++) { out[(2 * k + i) % n] += h[i] * a[k] + g[i] * d[k]; } }
        a = out;
      });
      return a;
    }
    function newNoise() { var s = +nIn.value; noisy = truth.map(function (x) { return x + s * gauss(); }); }
    function draw() {
      var h = FILT[fIn.value], levels = 6, c = dwt(noisy, h, levels), fine = c.d[c.d.length - 1].map(Math.abs).sort(function (a, b) { return a - b; });
      var sig = fine[Math.floor(fine.length / 2)] / 0.6745, lam = +kIn.value * sig * Math.sqrt(2 * Math.log(N)), kept = 0, tot = 0;
      var cd = { a: c.a.slice(), d: c.d.map(function (d) { return d.map(function (v) { tot++; if (Math.abs(v) <= lam) { return 0; } kept++; return mode === 'soft' ? Math.sign(v) * (Math.abs(v) - lam) : v; }); }) };
      var rec = idwt(cd, h), mseN = 0, mseD = 0;
      for (var i = 0; i < N; i++) { mseN += Math.pow(noisy[i] - truth[i], 2); mseD += Math.pow(rec[i] - truth[i], 2); }
      mseN /= N; mseD /= N;
      var W = 680, H = 470;
      paper(ctx, W, H);
      var X0 = 20, Wd = 640, mn = -16, mx = 16;
      truth.concat(noisy).forEach(function (v) { mn = Math.min(mn, v); mx = Math.max(mx, v); });
      function X(i2) { return X0 + i2 / (N - 1) * Wd; }
      function Y(v) { return 18 + (mx - v) / (mx - mn) * 200; }
      ctx.fillStyle = 'rgba(139,92,246,0.06)'; ctx.fillRect(X0, 14, Wd, 208);
      noisy.forEach(function (v, i2) { ctx.beginPath(); ctx.arc(X(i2), Y(v), 1.3, 0, 2 * Math.PI); ctx.fillStyle = 'rgba(91,102,114,0.45)'; ctx.fill(); });
      ctx.beginPath(); truth.forEach(function (v, i2) { ctx[i2 ? 'lineTo' : 'moveTo'](X(i2), Y(v)); }); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.setLineDash([5, 3]); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); rec.forEach(function (v, i2) { ctx[i2 ? 'lineTo' : 'moveTo'](X(i2), Y(v)); }); ctx.strokeStyle = BLUE; ctx.lineWidth = 2.2; ctx.stroke();
      label(ctx, 'noisy data (grey) · true signal (gold, dashed) · wavelet estimate (blue)', X0 + 4, 12, INK, 'bold 11px sans-serif');
      // coefficient bands
      var top = 236, bandH = 30;
      c.d.forEach(function (d, l) {
        var y0 = top + l * (bandH + 4), mxa = 1e-9; d.forEach(function (v) { mxa = Math.max(mxa, Math.abs(v)); });
        var col = PAL[l % PAL.length];
        ctx.fillStyle = 'rgba(241,245,255,0.9)'; ctx.fillRect(X0, y0, Wd, bandH);
        var thr = lam / mxa * (bandH / 2 - 1);
        ctx.fillStyle = 'rgba(224,71,91,0.10)'; ctx.fillRect(X0, y0 + bandH / 2 - thr, Wd, 2 * thr);
        d.forEach(function (v, k) {
          var x = X0 + (k + 0.5) / d.length * Wd, hh = v / mxa * (bandH / 2 - 1);
          ctx.strokeStyle = Math.abs(v) > lam ? col : 'rgba(150,160,175,0.5)'; ctx.lineWidth = Math.max(1, Wd / d.length * 0.6);
          ctx.beginPath(); ctx.moveTo(x, y0 + bandH / 2); ctx.lineTo(x, y0 + bandH / 2 - hh); ctx.stroke();
        });
        label(ctx, 'level ' + (l + 1) + ' (' + d.length + ')', X0 + 3, y0 + 10, col, 'bold 10px sans-serif');
      });
      read.innerHTML = 'Donoho and Johnstone&rsquo;s wavelet shrinkage: take the orthogonal wavelet transform of the data, keep the coefficients above the threshold \\(\\lambda=k\\,\\hat\\sigma\\sqrt{2\\log n}\\) (here \\(\\hat\\sigma=\\operatorname{MAD}/0.6745=' + fm(sig, 2) + '\\), \\(\\lambda=' + fm(lam, 2) + '\\)), ' +
        (mode === 'soft' ? 'shrink them by \\(\\lambda\\) (soft thresholding, \\(\\eta(w)=\\operatorname{sign}(w)(|w|-\\lambda)_+\\))' : 'and leave them unchanged (hard thresholding)') + ', and invert. ' +
        'Kept ' + kept + ' of ' + tot + ' detail coefficients; mean squared error ' + fm(mseN, 2) + ' for the raw data against <strong>' + fm(mseD, 3) + '</strong> for the estimate. ' +
        (mseD > 0.8 * mseN ? '<strong style="color:#e0475b">The universal threshold is conservative: with soft shrinkage it also shrinks the large coefficients and oversmooths the oscillations; try hard thresholding or a smaller multiplier.</strong> ' : '') + (fIn.value === 'haar' ? 'The Haar wavelet is a step, perfect for Blocks.' : 'Daubechies&rsquo; wavelets have ' + (fIn.value === 'db2' ? '2' : '4') + ' vanishing moments and compact support: smooth pieces of the signal give near-zero coefficients, so only the edges and bumps survive.');
    }
    function regen() { truth = signal(sigIn.value); newNoise(); draw(); }
    sigIn.addEventListener('change', regen); fIn.addEventListener('change', draw);
    nIn.addEventListener('input', function () { $('wav-noisev').textContent = (+nIn.value).toFixed(1); newNoise(); draw(); });
    kIn.addEventListener('input', function () { $('wav-kv').textContent = (+kIn.value).toFixed(2); draw(); });
    document.querySelectorAll('input[name="wav-mode"]').forEach(function (el) { el.addEventListener('change', function () { mode = el.value; draw(); }); });
    button('wav-new', function () { newNoise(); draw(); });
    $('wav-noisev').textContent = (+nIn.value).toFixed(1); $('wav-kv').textContent = (+kIn.value).toFixed(2);
    regen();
  })();

  /* ================= One Field, Five Readings ================= */
  (function () {
    var S = setup('ofr-canvas', 420, 420);
    if (!S) { return; }
    var ctx = S.ctx, sel = $('ofr-creature'), read = $('ofr-read'), ins = {};
    ['k', 'm', 'a', 'b', 'phi', 'H', 'eta'].forEach(function (k) { ins[k] = $('ofr-' + k); });
    var C = {
      clover: { k: 3, m: 2, a: 0.22, b: 0.12, phi: 0.35, lam: 6, beta: 14, c: [[0, -0.35, 0.55], [-0.55, 0.15, 0.30], [0.55, 0.15, 0.30], [-0.35, 0.55, -0.22], [0.35, 0.55, -0.22]], eps: 0.05, f0: 2.6, J: 5, H: 0.8, cB: 1, cI: 0.55, cM: 0.85, eta: 0.10, pal: ['#F6F3EC', '#E3A438', '#6B8F71', '#2F5233', '#3A2B22'] },
      starfish: { k: 5, m: 9, a: 0.30, b: 0.16, phi: 0.55, lam: 7.5, beta: 16, c: [[0, -0.30, 0.35], [-0.30, 0.20, -0.55], [0.30, 0.20, -0.55]], eps: 0.04, f0: 3.2, J: 6, H: 0.6, cB: 1.05, cI: 0.5, cM: 0.9, eta: 0.13, pal: ['#E3A438', '#8C2F2E', '#3A2B22', '#12241A'] },
      daisy: { k: 8, m: 3, a: 0.09, b: 0.05, phi: 0.20, lam: 11, beta: 22, c: [[0, 0.10, 0.34], [-0.16, -0.18, 0.16], [0.16, -0.18, 0.16]], eps: 0.05, f0: 2, J: 4, H: 0.88, cB: 0.95, cI: 0.55, cM: 0.55, eta: 0.05, pal: ['#F5F0E6', '#E8E0CC', '#C9C2A8', '#8B8570', '#1A1A1A'] },
      jellyfish: { k: 4, m: 6, a: 0.07, b: 0.05, phi: 0.30, lam: 9, beta: 19, c: [[0, 0.55, 0.85], [-0.10, -0.10, -0.10], [0.15, -0.35, -0.08]], eps: 0.02, f0: 3.4, J: 6, H: 0.45, aspect: 0.72, cB: 0.9, cI: 0.6, cM: 0.65, eta: 0.10, pal: ['#0A0A0F', '#1C1C24', '#3A3A45', '#F4F1E8', '#C9A227'] },
      cat: { k: 3, m: 2, a: 0.16, b: 0.10, phi: 0.40, lam: 7, beta: 15, c: [[0, 0.30, 0.55], [-0.10, 0.32, 0.55], [-0.55, -0.30, 0.16], [-0.25, -0.38, 0.16], [0.05, -0.38, 0.16], [0.35, -0.35, 0.16], [0.60, -0.25, 0.16]], eps: 0.05, f0: 2.8, J: 5, H: 0.78, aspect: 1.55, cB: 1, cI: 0.55, cM: 0.6, eta: 0.08, pal: ['#F5E6A8', '#E8A23D', '#B8622A', '#5C3A1E', '#2B1810'] }
    };
    var cur = null, seed = 7;
    function hx(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
    function hash(j, x, y) { var h = (j * 374761393 + x * 668265263 + y * 2147483647 + seed * 1274126177) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; h = h ^ (h >>> 16); return ((h >>> 0) / 4294967296) * 2 - 1; }
    function load() { cur = JSON.parse(JSON.stringify(C[sel.value])); Object.keys(ins).forEach(function (k) { ins[k].value = cur[k]; $('ofr-' + k + 'v').textContent = (+cur[k]).toFixed(k === 'k' || k === 'm' ? 0 : 2); }); draw(); }
    function draw() {
      Object.keys(ins).forEach(function (k) { cur[k] = +ins[k].value; $('ofr-' + k + 'v').textContent = (+ins[k].value).toFixed(k === 'k' || k === 'm' ? 0 : 2); });
      var P = cur, R = 210, ext = 2.2, img = ctx.createImageData(R, R), vals = new Float32Array(R * R), mn = Infinity, mx = -Infinity, i, j;
      var asp = P.aspect || 1;
      for (j = 0; j < R; j++) {
        for (i = 0; i < R; i++) {
          var x = -ext + 2 * ext * (i + 0.5) / R, y = ext - 2 * ext * (j + 0.5) / R, xr = x / asp, rho = Math.hypot(xr, y), th = Math.atan2(y, xr);
          var r = 1 + P.a * Math.sin(P.k * th) + P.b * Math.sin(P.m * th + P.phi);
          var B = Math.exp(-P.lam * Math.abs(rho - r)), I = 1 / (1 + Math.exp(P.beta * (rho - r)));
          var M = 0; P.c.forEach(function (c) { M += c[2] / ((xr - c[0]) * (xr - c[0]) + (y - c[1]) * (y - c[1]) + P.eps); });
          var T = 0; for (var o = 0; o <= P.J; o++) { var sc = P.f0 * Math.pow(2, o), kx = Math.floor(sc * xr), ky = Math.floor(sc * y); var px = ((sc * xr) % 1 + 1) % 1 < 0.5 ? 1 : -1, py = ((sc * y) % 1 + 1) % 1 < 0.5 ? 1 : -1; T += Math.pow(2, -o * P.H) * hash(o, kx, ky) * px * py; }
          T /= Math.sqrt(P.J + 1);
          var v = P.cB * B + P.cI * I + P.cM * Math.tanh(M) + P.eta * T; vals[j * R + i] = v; mn = Math.min(mn, v); mx = Math.max(mx, v);
        }
      }
      var pal = P.pal.map(hx);
      for (i = 0; i < R * R; i++) {
        var u = Math.max(0, Math.min(1, (vals[i] - mn) / (mx - mn || 1))), f = u * (pal.length - 1), q = Math.max(0, Math.min(pal.length - 2, Math.floor(f))), t = f - q;
        img.data[4 * i] = pal[q][0] + (pal[q + 1][0] - pal[q][0]) * t; img.data[4 * i + 1] = pal[q][1] + (pal[q + 1][1] - pal[q][1]) * t; img.data[4 * i + 2] = pal[q][2] + (pal[q + 1][2] - pal[q][2]) * t; img.data[4 * i + 3] = 255;
      }
      var off = document.createElement('canvas'); off.width = R; off.height = R; off.getContext('2d').putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true; ctx.drawImage(off, 0, 0, 420, 420);
      // contour r(theta)
      ctx.beginPath(); for (var s2 = 0; s2 <= 360; s2++) { var th2 = 2 * Math.PI * s2 / 360, r2 = 1 + P.a * Math.sin(P.k * th2) + P.b * Math.sin(P.m * th2 + P.phi), xx = r2 * Math.cos(th2) * asp, yy = r2 * Math.sin(th2); ctx[s2 ? 'lineTo' : 'moveTo'](210 + xx / ext * 210, 210 - yy / ext * 210); }
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
      var k = P.k, conv = 1 / (k * k + 1), m = P.m, phij = [], sym = false, dist = Infinity;
      for (var jj = 0; jj < 2 * k; jj++) { var pj = Math.PI / 2 - (2 * jj + 1) * m * Math.PI / (2 * k); var d = Math.abs(Math.sin(P.phi - pj)); dist = Math.min(dist, 2 * P.b * d); }
      read.innerHTML = 'The field \\(\\Phi=c_BB+c_II+c_M\\tanh M+\\eta T\\): the contour \\(r(\\theta)=1+a\\sin k\\theta+b\\sin(m\\theta+\\phi)\\) (white, dashed) sets the boundary \\(B\\) and the sigmoid interior \\(I\\), the metaball wells \\(M=\\sum_i\\alpha_i/((x-x_i)^2+(y-y_i)^2+\\varepsilon)\\) give mass and hollows, and the Haar texture \\(T=\\frac1Z\\sum_j2^{-jH}c_j\\,\\psi(f_02^jx)\\psi(f_02^jy)\\) gives fur or moss. ' +
        'With \\(k=' + k + '\\), the single-harmonic contour \\(1+a\\sin k\\theta\\) is convex exactly when \\(a\\le1/(k^2+1)=' + fm(conv, 3) + '\\) (here \\(a=' + fm(P.a, 2) + '\\): ' + (P.a <= conv ? 'convex' : 'with \\(2k=' + 2 * k + '\\) inflections') + '); the two-harmonic contour is at distance \\(' + fm(dist, 3) + '\\) from mirror symmetry.';
    }
    sel.addEventListener('change', load);
    Object.keys(ins).forEach(function (k) { ins[k].addEventListener('input', draw); });
    button('ofr-seed', function () { seed = Math.floor(Math.random() * 1e6); draw(); });
    onVisible(S.cv, load);
  })();

  /* ================= Rubik's cube ================= */
  (function () {
    var S = setup('rub-canvas', 420, 420);
    if (!S) { return; }
    var ctx = S.ctx, read = $('rub-read'), seqIn = $('rub-seq');
    var COL = { U: '#ffffff', D: '#ffd500', F: '#16a34a', B: '#2563eb', R: '#dc2626', L: '#f97316' };
    var NORM = { U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1], R: [1, 0, 0], L: [-1, 0, 0] };
    var st = [], anim = null, queue = [], R3 = null;
    function rot(ax, t) { var x = ax[0], y = ax[1], z = ax[2], c = Math.cos(t), s = Math.sin(t), k = 1 - c; return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]]; }
    function ap(M, v) { return [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]]; }
    function mul(A, B) { var M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (var i = 0; i < 3; i++) { for (var j = 0; j < 3; j++) { M[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j]; } } return M; }
    function fresh() {
      var out = [];
      Object.keys(NORM).forEach(function (f) {
        var n = NORM[f];
        for (var a = -1; a <= 1; a++) { for (var b = -1; b <= 1; b++) {
          var p = n.slice(), free = [0, 1, 2].filter(function (i) { return n[i] === 0; });
          p[free[0]] = a; p[free[1]] = b; out.push({ p: p, n: n.slice(), c: COL[f], id: out.length });
        } }
      });
      return out;
    }
    function reset() { st = fresh(); }
    var MOVES = { U: [1, 1], D: [1, -1], R: [0, 1], L: [0, -1], F: [2, 1], B: [2, -1] };
    function moveSpec(m) { var f = m[0], prime = m.indexOf("'") > 0, two = m.indexOf('2') > 0, ax = MOVES[f][0], layer = MOVES[f][1], axis = [0, 0, 0]; axis[ax] = 1; var ang = -Math.PI / 2 * layer * (prime ? -1 : 1); return { ax: ax, layer: layer, axis: axis, ang: ang, times: two ? 2 : 1 }; }
    function applyMove(state, m) {
      var sp = moveSpec(m);
      for (var t = 0; t < sp.times; t++) {
        var M = rot(sp.axis, sp.ang);
        state.forEach(function (s) { if (s.p[sp.ax] === sp.layer) { s.p = ap(M, s.p).map(Math.round); s.n = ap(M, s.n).map(Math.round); } });
      }
    }
    function parse(str) { return (str.match(/[UDLRFB](2|'|’)?/g) || []).map(function (x) { return x.replace('’', "'"); }); }
    function order(seq) {
      if (!seq.length) { return 1; }
      var s0 = fresh(), w = fresh();
      for (var k = 1; k <= 2000; k++) {
        seq.forEach(function (m) { applyMove(w, m); });
        var same = w.every(function (s) { var o = s0[s.id]; return o.p[0] === s.p[0] && o.p[1] === s.p[1] && o.p[2] === s.p[2] && o.n[0] === s.n[0] && o.n[1] === s.n[1] && o.n[2] === s.n[2]; });
        if (same) { return k; }
      }
      return '>2000';
    }
    function draw() {
      var W = 420, C = 210, sc = 62;
      paper(ctx, W, W);
      var g = ctx.createRadialGradient(C, C + 40, 20, C, C + 40, 220); g.addColorStop(0, 'rgba(59,130,246,0.10)'); g.addColorStop(1, 'rgba(59,130,246,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, W);
      var faces = [];
      st.forEach(function (s) {
        var p = s.p, n = s.n, M = null;
        if (anim) { var sp = anim.sp; if (p[sp.ax] === sp.layer) { M = rot(sp.axis, sp.ang * anim.t); } }
        var free = [0, 1, 2].filter(function (i) { return n[i] === 0; }), u = [0, 0, 0], v = [0, 0, 0]; u[free[0]] = 1; v[free[1]] = 1;
        [[0.5, 0.5, '#111318'], [0.43, 0.43, s.c]].forEach(function (q, layer) {
          var cen = [p[0] + n[0] * (0.5 + layer * 0.002), p[1] + n[1] * (0.5 + layer * 0.002), p[2] + n[2] * (0.5 + layer * 0.002)];
          var pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (k) { var w = [cen[0] + q[0] * (k[0] * u[0] + k[1] * v[0]), cen[1] + q[0] * (k[0] * u[1] + k[1] * v[1]), cen[2] + q[0] * (k[0] * u[2] + k[1] * v[2])]; if (M) { w = ap(M, w); } return ap(R3, w); });
          var nn = ap(R3, M ? ap(M, n) : n);
          if (nn[2] <= 0.01) { return; }
          faces.push({ pts: pts, z: pts.reduce(function (a, b) { return a + b[2]; }, 0) / 4 + layer * 0.001, col: q[2], light: 0.55 + 0.45 * nn[2] });
        });
      });
      faces.sort(function (a, b) { return a.z - b.z; });
      faces.forEach(function (f) {
        ctx.beginPath(); f.pts.forEach(function (q, i) { ctx[i ? 'lineTo' : 'moveTo'](C + q[0] * sc, C - q[1] * sc); }); ctx.closePath();
        ctx.fillStyle = f.col; ctx.fill();
        if (f.col !== '#111318') { ctx.fillStyle = 'rgba(0,0,0,' + (0.35 * (1 - f.light)).toFixed(3) + ')'; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 0.8; ctx.stroke(); }
      });
    }
    function step() {
      if (anim) { anim.t += 0.09; if (anim.t >= 1) { applyMove(st, anim.m); anim = null; } draw(); requestAnimationFrame(step); return; }
      if (queue.length) { var m = queue.shift(), sp = moveSpec(m); anim = { m: m, sp: { ax: sp.ax, layer: sp.layer, axis: sp.axis, ang: sp.ang * sp.times }, t: 0 }; requestAnimationFrame(step); }
    }
    function push(ms, fast) { if (fast) { ms.forEach(function (m) { applyMove(st, m); }); draw(); return; } var idle = !anim && !queue.length; queue = queue.concat(ms); if (idle) { step(); } }
    R3 = mul(rot([1, 0, 0], 0.55), rot([0, 1, 0], -0.65));
    var drag = null;
    S.cv.addEventListener('pointerdown', function (e) { drag = S.pos(e); S.cv.setPointerCapture(e.pointerId); });
    S.cv.addEventListener('pointermove', function (e) { if (!drag) { return; } var p = S.pos(e), dx = p[0] - drag[0], dy = p[1] - drag[1]; drag = p; R3 = mul(rot([0, 1, 0], dx * 0.01), mul(rot([1, 0, 0], dy * 0.01), R3)); draw(); });
    S.cv.addEventListener('pointerup', function () { drag = null; });
    document.querySelectorAll('.rub-move').forEach(function (b) { b.addEventListener('click', function () { push([b.dataset.m]); }); });
    button('rub-scramble', function () { var fs = 'UDLRFB', out = [], last = ''; for (var i = 0; i < 20; i++) { var f; do { f = fs[Math.floor(Math.random() * 6)]; } while (f === last); last = f; out.push(f + ['', "'", '2'][Math.floor(Math.random() * 3)]); } push(out, true); read.innerHTML = 'Scramble: ' + out.join(' '); });
    button('rub-reset', function () { queue = []; anim = null; reset(); draw(); });
    button('rub-run', function () { push(parse(seqIn.value)); });
    button('rub-order', function () {
      var seq = parse(seqIn.value), o = order(seq);
      read.innerHTML = 'The sequence \\(' + (seq.join('\\,') || 'e') + '\\) has <strong>order ' + o + '</strong>: repeating it ' + o + ' times returns the cube to the start. The order of an element divides no fixed number, but it is the least common multiple of the cycle lengths of its permutation of the stickers, twisted by orientations; \\(RU\\) has order 105 and the commutator \\(RUR^{-1}U^{-1}\\) has order 6. The group has \\(|G|=\\frac{8!\\,3^7\\,12!\\,2^{11}}{2}=2^{27}3^{14}5^3\\,7^2\\,11=43\\,252\\,003\\,274\\,489\\,856\\,000\\) elements, and every position can be solved in at most 20 face turns.';
    });
    reset(); draw();
    read.innerHTML = 'Drag to turn the cube; the buttons turn a face a quarter turn clockwise (\\(X\\)) or counterclockwise (\\(X\'\\)). The moves generate the Rubik group \\(G\\), a subgroup of \\(S_{48}\\) acting on the stickers that are not centres.';
  })();

  /* ================= Fractions for Gauss-Jordan ================= */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function Fr(n, d) { if (d === undefined) { d = 1; } if (d < 0) { n = -n; d = -d; } var g = gcd(n, d); return { n: n / g, d: d / g }; }
  function fsub(a, b) { return Fr(a.n * b.d - b.n * a.d, a.d * b.d); }
  function fmul(a, b) { return Fr(a.n * b.n, a.d * b.d); }
  function fdiv(a, b) { return Fr(a.n * b.d, a.d * b.n); }
  function ftex(a) { return a.d === 1 ? String(a.n) : (a.n < 0 ? '-' : '') + '\\tfrac{' + Math.abs(a.n) + '}{' + a.d + '}'; }
  function sub(i) { return '₁₂₃₄'[i]; }

  /* ================= Gauss-Jordan ================= */
  (function () {
    var box = $('gj-steps'), read = $('gj-read'), stepIn = $('gj-step');
    if (!box) { return; }
    var ins = [], mode = 'solve', steps = [];
    for (var i = 0; i < 3; i++) { ins.push([]); for (var j = 0; j < 4; j++) { ins[i].push($('gj-' + i + j)); } }
    function run() {
      var A = ins.map(function (r) { return r.map(function (el) { return Fr(Math.round(+el.value || 0)); }); }), M, nc;
      if (mode === 'inv') { M = A.map(function (r, i2) { return r.slice(0, 3).concat([0, 1, 2].map(function (j2) { return Fr(i2 === j2 ? 1 : 0); })); }); nc = 3; } else { M = A; nc = 3; }
      steps = [{ op: 'start', M: M.map(function (r) { return r.slice(); }), piv: null, rows: [] }];
      var r = 0, pivs = [];
      for (var c = 0; c < nc && r < 3; c++) {
        var p = -1; for (var i2 = r; i2 < 3; i2++) { if (M[i2][c].n !== 0) { p = i2; break; } }
        if (p < 0) { continue; }
        if (p !== r) { var t = M[p]; M[p] = M[r]; M[r] = t; steps.push({ op: 'R_{' + (r + 1) + '}\\leftrightarrow R_{' + (p + 1) + '}', M: M.map(function (x) { return x.slice(); }), piv: [r, c], rows: [r, p] }); }
        var pv = M[r][c];
        if (!(pv.n === 1 && pv.d === 1)) { M[r] = M[r].map(function (x) { return fdiv(x, pv); }); steps.push({ op: 'R_{' + (r + 1) + '}\\leftarrow ' + ftex(fdiv(Fr(1), pv)) + '\\,R_{' + (r + 1) + '}', M: M.map(function (x) { return x.slice(); }), piv: [r, c], rows: [r] }); }
        for (i2 = 0; i2 < 3; i2++) {
          if (i2 === r || M[i2][c].n === 0) { continue; }
          var f = M[i2][c];
          M[i2] = M[i2].map(function (x, jj) { return fsub(x, fmul(f, M[r][jj])); });
          steps.push({ op: 'R_{' + (i2 + 1) + '}\\leftarrow R_{' + (i2 + 1) + '}' + (f.n > 0 ? '-' : '+') + (Math.abs(f.n) === f.d ? '' : ftex(Fr(Math.abs(f.n), f.d))) + 'R_{' + (r + 1) + '}', M: M.map(function (x) { return x.slice(); }), piv: [r, c], rows: [i2] });
        }
        pivs.push([r, c]); r++;
      }
      steps.forEach(function (s) { s.pivs = pivs.filter(function () { return true; }); });
      stepIn.max = steps.length - 1; stepIn.value = steps.length - 1;
      var verdict;
      if (mode === 'inv') {
        verdict = r === 3 ? 'The left block became \\(I\\), so \\(A\\) is invertible and the right block is \\(A^{-1}=' + texMat(M.map(function (row) { return row.slice(3); })) + '\\).' : '<strong style="color:#e0475b">Only ' + r + ' pivots: \\(A\\) is singular, \\(\\det A=0\\), and has no inverse.</strong>';
      } else {
        var bad = M.some(function (row) { return row.slice(0, 3).every(function (x) { return x.n === 0; }) && row[3].n !== 0; });
        if (bad) { verdict = '<strong style="color:#e0475b">A row reads \\(0=c\\) with \\(c\\ne0\\): the system is inconsistent, no solution.</strong>'; }
        else if (r === 3) { verdict = 'Unique solution \\(x_1=' + ftex(M[0][3]) + ',\\ x_2=' + ftex(M[1][3]) + ',\\ x_3=' + ftex(M[2][3]) + '\\).'; }
        else { verdict = 'Rank ' + r + ' &lt; 3: the free variables give infinitely many solutions, a ' + (3 - r === 1 ? 'line' : 'plane') + ' of them.'; }
      }
      read.innerHTML = verdict;
      show();
    }
    function texMat(rows) { return '\\begin{pmatrix}' + rows.map(function (r) { return r.map(ftex).join('&'); }).join('\\\\') + '\\end{pmatrix}'; }
    function show() {
      var k = +stepIn.value, s = steps[k], cols = s.M[0].length, sep = mode === 'inv' ? 3 : 3;
      $('gj-stepv').textContent = k + ' / ' + (steps.length - 1);
      var h = '<div class="gj-op">' + (k === 0 ? 'The augmented matrix' + (mode === 'inv' ? ' \\([A\\,|\\,I]\\)' : ' \\([A\\,|\\,b]\\)') : 'Step ' + k + ': \\(' + s.op + '\\)') + '</div><table class="gj-mat"><tbody>';
      s.M.forEach(function (row, i2) {
        h += '<tr' + (s.rows.indexOf(i2) >= 0 ? ' class="gj-changed"' : '') + '>';
        row.forEach(function (x, j2) { var isP = s.piv && s.piv[0] === i2 && s.piv[1] === j2; h += '<td class="' + (j2 === sep ? 'gj-sep ' : '') + (isP ? 'gj-piv' : '') + '">\\(' + ftex(x) + '\\)</td>'; });
        h += '</tr>';
      });
      box.innerHTML = h + '</tbody></table>';
    }
    ins.forEach(function (r) { r.forEach(function (el) { el.addEventListener('input', run); }); });
    stepIn.addEventListener('input', show);
    document.querySelectorAll('input[name="gj-mode"]').forEach(function (el) { el.addEventListener('change', function () { mode = el.value; ins.forEach(function (r) { r[3].disabled = mode === 'inv'; }); run(); }); });
    button('gj-prev', function () { stepIn.value = Math.max(0, +stepIn.value - 1); show(); });
    button('gj-next', function () { stepIn.value = Math.min(steps.length - 1, +stepIn.value + 1); show(); });
    var PRE = { 'gj-p1': [[2, 1, -1, 8], [-3, -1, 2, -11], [-2, 1, 2, -3]], 'gj-p2': [[1, 2, 3, 6], [2, 4, 6, 12], [1, 1, 1, 3]], 'gj-p3': [[1, 1, 1, 1], [1, 1, 1, 2], [0, 1, 2, 3]] };
    Object.keys(PRE).forEach(function (id) { button(id, function () { PRE[id].forEach(function (r, i2) { r.forEach(function (v, j2) { ins[i2][j2].value = v; }); }); run(); }); });
    run();
  })();

  /* ================= Cramer's rule ================= */
  (function () {
    var S = setup('cramer-canvas', 640, 300);
    if (!S) { return; }
    var ctx = S.ctx, read = $('cramer-read'), ids = ['a', 'b', 'c', 'd', 'e', 'f'], ins = {};
    ids.forEach(function (k) { ins[k] = $('cramer-' + k); });
    function draw() {
      var a = +ins.a.value, b = +ins.b.value, c = +ins.c.value, d = +ins.d.value, e = +ins.e.value, f = +ins.f.value;
      ids.forEach(function (k) { $('cramer-' + k + 'v').textContent = (+ins[k].value).toFixed(1); });
      var D = a * d - b * c, D1 = e * d - b * f, D2 = a * f - e * c, sing = Math.abs(D) < 1e-9, x = D1 / D, y = D2 / D;
      paper(ctx, 640, 300);
      // left: the two lines
      var O = [160, 150], s = 24;
      function P(u, v) { return [O[0] + u * s, O[1] - v * s]; }
      ctx.strokeStyle = '#e3e9f5'; for (var g = -6; g <= 6; g++) { var p1 = P(g, -6), p2 = P(g, 6), p3 = P(-6, g), p4 = P(6, g); ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.moveTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]); ctx.stroke(); }
      ctx.strokeStyle = '#aab7c6'; ctx.beginPath(); ctx.moveTo(O[0] - 150, O[1]); ctx.lineTo(O[0] + 150, O[1]); ctx.moveTo(O[0], 6); ctx.lineTo(O[0], 294); ctx.stroke();
      [[a, b, e, BLUE], [c, d, f, RED]].forEach(function (L) {
        ctx.strokeStyle = L[3]; ctx.lineWidth = 2.4; ctx.beginPath();
        if (Math.abs(L[1]) > 1e-9) { var q1 = P(-7, (L[2] - L[0] * -7) / L[1]), q2 = P(7, (L[2] - L[0] * 7) / L[1]); ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]); }
        else if (Math.abs(L[0]) > 1e-9) { var q3 = P(L[2] / L[0], -7), q4 = P(L[2] / L[0], 7); ctx.moveTo(q3[0], q3[1]); ctx.lineTo(q4[0], q4[1]); }
        ctx.stroke();
      });
      if (!sing && Math.abs(x) < 7 && Math.abs(y) < 7) { var q = P(x, y); ctx.beginPath(); ctx.arc(q[0], q[1], 6, 0, 2 * Math.PI); ctx.fillStyle = GOLD; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
      label(ctx, 'ax + by = e', 8, 16, BLUE, 'bold 11px sans-serif'); label(ctx, 'cx + dy = f', 8, 32, RED, 'bold 11px sans-serif');
      // right: column parallelograms
      var O2 = [470, 170], s2 = 16;
      function Q(u, v) { return [O2[0] + u * s2, O2[1] - v * s2]; }
      function para(u, v, col, lab) { var pts = [Q(0, 0), Q(u[0], u[1]), Q(u[0] + v[0], u[1] + v[1]), Q(v[0], v[1])]; ctx.beginPath(); pts.forEach(function (p, i) { ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = 'rgba(11,31,58,0.5)'; ctx.lineWidth = 1; ctx.stroke(); }
      ctx.strokeStyle = '#aab7c6'; ctx.beginPath(); ctx.moveTo(O2[0] - 160, O2[1]); ctx.lineTo(O2[0] + 160, O2[1]); ctx.moveTo(O2[0], 6); ctx.lineTo(O2[0], 294); ctx.stroke();
      para([a, c], [b, d], 'rgba(59,130,246,0.25)'); para([e, f], [b, d], 'rgba(232,163,23,0.30)');
      [[[a, c], BLUE, 'col₁'], [[b, d], RED, 'col₂'], [[e, f], GOLD, 'b']].forEach(function (v) { var p = Q(v[0][0], v[0][1]); ctx.strokeStyle = v[1]; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(O2[0], O2[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); label(ctx, v[2], p[0] + 4, p[1] - 4, v[1], 'bold 11px sans-serif'); });
      label(ctx, 'blue: area det A · gold: area det A₁ (b in place of col₁)', 330, 290, INK, '10px sans-serif');
      read.innerHTML = 'For \\(\\begin{cases}ax+by=e\\\\cx+dy=f\\end{cases}\\) Cramer&rsquo;s rule gives \\(x=\\dfrac{\\det A_1}{\\det A}=\\dfrac{\\begin{vmatrix}e&b\\\\f&d\\end{vmatrix}}{\\begin{vmatrix}a&b\\\\c&d\\end{vmatrix}}=\\dfrac{' + fm(D1, 2) + '}{' + fm(D, 2) + '}' + (sing ? '' : '=' + fm(x, 3)) + '\\), \\(y=\\dfrac{\\det A_2}{\\det A}=\\dfrac{' + fm(D2, 2) + '}{' + fm(D, 2) + '}' + (sing ? '' : '=' + fm(y, 3)) + '\\). ' +
        'Geometrically, \\(b=x\\,\\mathrm{col}_1+y\\,\\mathrm{col}_2\\), and replacing \\(\\mathrm{col}_1\\) by \\(b\\) multiplies the area of the column parallelogram by \\(x\\), because the \\(y\\,\\mathrm{col}_2\\) part is parallel to the other side. ' +
        (sing ? '<strong style="color:#e0475b">Here \\(\\det A=0\\): the lines are parallel (or equal) and the rule does not apply.</strong>' : '');
    }
    ids.forEach(function (k) { ins[k].addEventListener('input', draw); });
    draw();
  })();

  /* ================= Regression lab ================= */
  (function () {
    var S = setup('reglab-canvas', 640, 420), P2 = setup('reglab-dist', 300, 200);
    if (!S || !P2) { return; }
    var ctx = S.ctx, pc = P2.ctx, read = $('reglab-read'), bIn = $('reglab-b1'), sIn = $('reglab-s'), nIn = $('reglab-n'), het = $('reglab-het'), pts = [], slopes = [];
    function gen() {
      var n = +nIn.value, b1 = +bIn.value, s = +sIn.value; pts = [];
      for (var i = 0; i < n; i++) { var x = 0.5 + 9 * Math.random(), sd = het.checked ? s * x / 5 : s; pts.push([x, 2 + b1 * x + sd * gauss()]); }
      slopes = []; fit();
    }
    function ols(P) {
      var n = P.length, mx = 0, my = 0; P.forEach(function (p) { mx += p[0]; my += p[1]; }); mx /= n; my /= n;
      var sxx = 0, sxy = 0, syy = 0; P.forEach(function (p) { sxx += (p[0] - mx) * (p[0] - mx); sxy += (p[0] - mx) * (p[1] - my); syy += (p[1] - my) * (p[1] - my); });
      var b1 = sxy / sxx, b0 = my - b1 * mx, e = P.map(function (p) { return p[1] - b0 - b1 * p[0]; }), sse = e.reduce(function (a, v) { return a + v * v; }, 0);
      return { n: n, mx: mx, my: my, sxx: sxx, syy: syy, b0: b0, b1: b1, e: e, sse: sse, s2: sse / (n - 2) };
    }
    function fit() {
      var F = ols(pts), n = F.n, s = Math.sqrt(F.s2), se1 = s / Math.sqrt(F.sxx), se0 = s * Math.sqrt(1 / n + F.mx * F.mx / F.sxx), t1 = F.b1 / se1, tq = tinv(0.975, n - 2);
      var pv = 2 * (1 - tcdf(Math.abs(t1), n - 2)), R2 = 1 - F.sse / F.syy, Fst = (F.syy - F.sse) / F.s2;
      var h = pts.map(function (p) { return 1 / n + Math.pow(p[0] - F.mx, 2) / F.sxx; }), cook = pts.map(function (p, i) { return F.e[i] * F.e[i] / (2 * F.s2) * h[i] / Math.pow(1 - h[i], 2); });
      // Breusch-Pagan: regress e^2 on x
      var e2 = F.e.map(function (v) { return v * v; }), BP = ols(pts.map(function (p, i) { return [p[0], e2[i]]; })), bpR2 = 1 - BP.sse / BP.syy, bp = n * bpR2, bpp = Math.exp(-bp / 2);
      // Jarque-Bera
      var m2 = F.sse / n, m3 = F.e.reduce(function (a, v) { return a + v * v * v; }, 0) / n, m4 = F.e.reduce(function (a, v) { return a + v * v * v * v; }, 0) / n, sk = m3 / Math.pow(m2, 1.5), ku = m4 / (m2 * m2), jb = n / 6 * (sk * sk + Math.pow(ku - 3, 2) / 4), jbp = Math.exp(-jb / 2);
      var W = 640, H = 420, X0 = 40, Wd = 580, Y0 = 280, Hh = 260, ymin = Infinity, ymax = -Infinity;
      pts.forEach(function (p) { ymin = Math.min(ymin, p[1]); ymax = Math.max(ymax, p[1]); }); var pad = (ymax - ymin) * 0.15 + 1; ymin -= pad; ymax += pad;
      function X(x) { return X0 + x / 10 * Wd; } function Y(y) { return Y0 - (y - ymin) / (ymax - ymin) * Hh; }
      paper(ctx, W, H);
      ctx.strokeStyle = '#e3e9f5'; for (var g = 0; g <= 10; g++) { ctx.beginPath(); ctx.moveTo(X(g), Y0 - Hh); ctx.lineTo(X(g), Y0); ctx.stroke(); }
      // bands
      var bands = [[1, 'rgba(139,92,246,0.10)'], [0, 'rgba(59,130,246,0.22)']];
      bands.forEach(function (bd) {
        ctx.beginPath(); var k, x;
        for (k = 0; k <= 100; k++) { x = 10 * k / 100; ctx[k ? 'lineTo' : 'moveTo'](X(x), Y(F.b0 + F.b1 * x + tq * s * Math.sqrt(bd[0] + 1 / n + Math.pow(x - F.mx, 2) / F.sxx))); }
        for (k = 100; k >= 0; k--) { x = 10 * k / 100; ctx.lineTo(X(x), Y(F.b0 + F.b1 * x - tq * s * Math.sqrt(bd[0] + 1 / n + Math.pow(x - F.mx, 2) / F.sxx))); }
        ctx.closePath(); ctx.fillStyle = bd[1]; ctx.fill();
      });
      ctx.strokeStyle = BLUE; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(X(0), Y(F.b0)); ctx.lineTo(X(10), Y(F.b0 + 10 * F.b1)); ctx.stroke();
      var cmax = Math.max.apply(null, cook);
      pts.forEach(function (p, i) { var big = cook[i] > 4 / n; ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), 4 + 6 * cook[i] / (cmax || 1), 0, 2 * Math.PI); ctx.fillStyle = big ? 'rgba(224,71,91,0.85)' : 'rgba(32,163,107,0.8)'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke(); });
      label(ctx, 'confidence band for E[y|x] (blue) · prediction band (violet) · point size = Cook’s distance (red: > 4/n)', X0, 14, INK, '10px sans-serif');
      // residuals
      var R0 = 395, Rh = 45, emax = Math.max.apply(null, F.e.map(Math.abs)) || 1;
      ctx.strokeStyle = '#aab7c6'; ctx.beginPath(); ctx.moveTo(X0, R0); ctx.lineTo(X0 + Wd, R0); ctx.stroke();
      pts.forEach(function (p, i) { ctx.strokeStyle = 'rgba(224,71,91,0.6)'; ctx.beginPath(); ctx.moveTo(X(p[0]), R0); ctx.lineTo(X(p[0]), R0 - F.e[i] / emax * Rh); ctx.stroke(); ctx.beginPath(); ctx.arc(X(p[0]), R0 - F.e[i] / emax * Rh, 2.5, 0, 2 * Math.PI); ctx.fillStyle = RED; ctx.fill(); });
      label(ctx, 'residuals', X0, R0 - Rh - 2, RED, 'bold 10px sans-serif');
      // sampling distribution of slope
      paper(pc, 300, 200);
      if (slopes.length) {
        var b1 = +bIn.value, sd = (+sIn.value) / Math.sqrt(F.sxx), lo = b1 - 4.5 * sd, hi = b1 + 4.5 * sd, bins = 30, cnt = new Array(bins).fill(0);
        slopes.forEach(function (v) { var k2 = Math.floor((v - lo) / (hi - lo) * bins); if (k2 >= 0 && k2 < bins) { cnt[k2]++; } });
        var peak = 1 / (sd * Math.sqrt(2 * Math.PI)), dens = slopes.length * (hi - lo) / bins, mxv = peak; cnt.forEach(function (c2) { mxv = Math.max(mxv, c2 / dens); });
        cnt.forEach(function (c2, k2) { var hh = c2 / dens / mxv * 150; pc.fillStyle = 'rgba(32,163,107,0.6)'; pc.fillRect(10 + k2 * 280 / bins, 176 - hh, 280 / bins - 1, hh); });
        pc.beginPath(); for (var q = 0; q <= 120; q++) { var v = lo + (hi - lo) * q / 120; pc[q ? 'lineTo' : 'moveTo'](10 + (v - lo) / (hi - lo) * 280, 176 - Math.exp(-0.5 * Math.pow((v - b1) / sd, 2)) / (sd * Math.sqrt(2 * Math.PI)) / mxv * 150); } pc.strokeStyle = GOLD; pc.lineWidth = 2; pc.stroke();
        label(pc, slopes.length + ' samples of β̂₁ · gold: N(β₁, σ²/Sxx)', 10, 14, INK, '10px sans-serif');
      } else { label(pc, 'Press “Repeat 500 samples”', 60, 100, MUTED, '12px sans-serif'); }
      var dw = 0, ord = pts.map(function (p, i) { return [p[0], F.e[i]]; }).sort(function (a2, b2) { return a2[0] - b2[0]; }); for (var i3 = 1; i3 < ord.length; i3++) { dw += Math.pow(ord[i3][1] - ord[i3 - 1][1], 2); } dw /= F.sse;
      read.innerHTML = '\\(\\hat y=' + fm(F.b0, 3) + (F.b1 < 0 ? '' : '+') + fm(F.b1, 3) + 'x\\), with \\(\\hat\\beta_1=S_{xy}/S_{xx}\\), \\(\\operatorname{se}(\\hat\\beta_1)=s/\\sqrt{S_{xx}}=' + fm(se1, 3) + '\\), \\(\\operatorname{se}(\\hat\\beta_0)=' + fm(se0, 3) + '\\), \\(s^2=\\mathrm{SSE}/(n-2)=' + fm(F.s2, 3) + '\\). ' +
        'Test of \\(H_0:\\beta_1=0\\): \\(t=' + fm(t1, 2) + '\\) on \\(' + (n - 2) + '\\) degrees of freedom, p-value \\(' + fm(pv, 4) + '\\); equivalently \\(F=t^2=' + fm(Fst, 2) + '\\) in the ANOVA \\(\\mathrm{SST}=\\mathrm{SSR}+\\mathrm{SSE}\\), and \\(R^2=' + fm(R2, 3) + '\\). ' +
        'Diagnostics: Breusch&ndash;Pagan \\(nR^2_{e^2\\sim x}=' + fm(bp, 2) + '\\) (p \\(\\approx' + fm(bpp, 3) + '\\), ' + (bpp < 0.05 ? '<strong style="color:#e0475b">heteroskedastic</strong>' : 'no evidence of heteroskedasticity') + '), Jarque&ndash;Bera \\(' + fm(jb, 2) + '\\) (p \\(\\approx' + fm(jbp, 3) + '\\)), Durbin&ndash;Watson \\(' + fm(dw, 2) + '\\) in the order of \\(x\\). Drag a point to watch its leverage and Cook&rsquo;s distance.';
    }
    var drag = -1;
    S.cv.addEventListener('pointerdown', function (e) {
      var p = S.pos(e), F = ols(pts), ymin = Infinity, ymax = -Infinity; pts.forEach(function (q) { ymin = Math.min(ymin, q[1]); ymax = Math.max(ymax, q[1]); }); var pad = (ymax - ymin) * 0.15 + 1; ymin -= pad; ymax += pad;
      var best = -1, bd = 14; pts.forEach(function (q, i) { var d = Math.hypot(40 + q[0] / 10 * 580 - p[0], 280 - (q[1] - ymin) / (ymax - ymin) * 260 - p[1]); if (d < bd) { bd = d; best = i; } });
      if (best >= 0) { drag = { i: best, ymin: ymin, ymax: ymax }; S.cv.setPointerCapture(e.pointerId); }
    });
    S.cv.addEventListener('pointermove', function (e) { if (!drag || drag === -1) { return; } var p = S.pos(e); pts[drag.i] = [Math.max(0.1, Math.min(9.9, (p[0] - 40) / 580 * 10)), drag.ymin + (280 - p[1]) / 260 * (drag.ymax - drag.ymin)]; fit(); });
    S.cv.addEventListener('pointerup', function () { drag = -1; });
    [bIn, sIn, nIn].forEach(function (el) { el.addEventListener('input', function () { $(el.id + 'v').textContent = el.value; gen(); }); });
    het.addEventListener('change', gen);
    button('reglab-new', gen);
    button('reglab-rep', function () {
      var xs = pts.map(function (p) { return p[0]; }), b1 = +bIn.value, s = +sIn.value;
      for (var r = 0; r < 500; r++) { var P3 = xs.map(function (x) { var sd = het.checked ? s * x / 5 : s; return [x, 2 + b1 * x + sd * gauss()]; }); slopes.push(ols(P3).b1); }
      fit();
    });
    [bIn, sIn, nIn].forEach(function (el) { $(el.id + 'v').textContent = el.value; });
    gen();
  })();

  /* ================= Stochastic calculus ================= */
  function bm(n, T) { var w = [0], dt = T / n, s = Math.sqrt(dt); for (var i = 0; i < n; i++) { w.push(w[i] + s * gauss()); } return w; }
  (function () {
    var S = setup('bm-canvas', 640, 330);
    if (!S) { return; }
    var ctx = S.ctx, nIn = $('bm-n'), read = $('bm-read'), paths = [];
    function gen() { var n = +nIn.value; $('bm-nv').textContent = n; paths = []; for (var k = 0; k < 6; k++) { paths.push(bm(n, 1)); } draw(); }
    function draw() {
      var n = +nIn.value, W = 640, H = 330, X0 = 30, Wd = 290, Y0 = 165, sc = 60;
      paper(ctx, W, H);
      ctx.strokeStyle = '#e3e9f5'; for (var g = -2; g <= 2; g++) { ctx.beginPath(); ctx.moveTo(X0, Y0 - g * sc); ctx.lineTo(X0 + Wd, Y0 - g * sc); ctx.stroke(); }
      ctx.fillStyle = 'rgba(59,130,246,0.08)'; ctx.beginPath(); for (var k = 0; k <= 60; k++) { var t = k / 60; ctx[k ? 'lineTo' : 'moveTo'](X0 + t * Wd, Y0 - 2 * Math.sqrt(t) * sc); } for (k = 60; k >= 0; k--) { var t2 = k / 60; ctx.lineTo(X0 + t2 * Wd, Y0 + 2 * Math.sqrt(t2) * sc); } ctx.fill();
      paths.forEach(function (w, j) { ctx.beginPath(); w.forEach(function (v, i) { ctx[i ? 'lineTo' : 'moveTo'](X0 + i / n * Wd, Y0 - v * sc); }); ctx.strokeStyle = PAL[j]; ctx.lineWidth = 1.4; ctx.stroke(); });
      label(ctx, 'W_t, six paths · band ±2√t', X0, 14, INK, 'bold 11px sans-serif');
      // quadratic and total variation of path 0
      var C0 = 350, Cw = 270, w = paths[0], qv = [0], tv = [0];
      for (var i = 1; i <= n; i++) { var d = w[i] - w[i - 1]; qv.push(qv[i - 1] + d * d); tv.push(tv[i - 1] + Math.abs(d)); }
      var tvmax = Math.max(1, tv[n]);
      ctx.strokeStyle = '#e3e9f5'; [0, 0.5, 1].forEach(function (u) { ctx.beginPath(); ctx.moveTo(C0, 300 - u * 260); ctx.lineTo(C0 + Cw, 300 - u * 260); ctx.stroke(); });
      ctx.beginPath(); ctx.moveTo(C0, 300); ctx.lineTo(C0 + Cw, 40); ctx.strokeStyle = GOLD; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.6; ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); qv.forEach(function (v, i2) { ctx[i2 ? 'lineTo' : 'moveTo'](C0 + i2 / n * Cw, 300 - Math.min(1.1, v) * 260); }); ctx.strokeStyle = BLUE; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.beginPath(); tv.forEach(function (v, i2) { ctx[i2 ? 'lineTo' : 'moveTo'](C0 + i2 / n * Cw, 300 - v / tvmax * 260); }); ctx.strokeStyle = RED; ctx.lineWidth = 1.6; ctx.stroke();
      label(ctx, 'Σ(ΔW)² (blue) → t (gold)', C0, 14, BLUE, 'bold 11px sans-serif'); label(ctx, 'Σ|ΔW| (red, rescaled) = ' + tv[n].toFixed(1), C0, 30, RED, 'bold 11px sans-serif');
      read.innerHTML = 'A Brownian motion has independent Gaussian increments, \\(W_t-W_s\\sim N(0,t-s)\\), and continuous paths; here it is built from \\(' + n + '\\) increments (Donsker). Along a partition of \\([0,1]\\) with mesh \\(\\to0\\), the quadratic variation \\(\\sum(\\Delta W)^2\\) converges to \\(t\\) (now \\(' + fm(qv[n], 3) + '\\)), while the total variation \\(\\sum|\\Delta W|\\approx\\sqrt{2n/\\pi}\\) (now \\(' + fm(tv[n], 1) + '\\)) diverges: the paths are nowhere differentiable, and \\((dW)^2=dt\\) is the rule that makes Itô&rsquo;s calculus differ from Newton&rsquo;s.';
    }
    nIn.addEventListener('input', gen); button('bm-new', gen);
    gen();
  })();
  (function () {
    var S = setup('ito-canvas', 640, 300);
    if (!S) { return; }
    var ctx = S.ctx, nIn = $('ito-n'), read = $('ito-read'), w = [];
    function gen() { w = bm(4096, 1); draw(); }
    function draw() {
      var n = +nIn.value, step = 4096 / n, W = 640, H = 300, X0 = 30, Wd = 590, Y0 = 150, sc = 70, ito = [0], str = [0], k;
      for (k = 0; k < n; k++) { var a = w[k * step], b = w[(k + 1) * step], mid = w[k * step + step / 2]; ito.push(ito[k] + a * (b - a)); str.push(str[k] + (step >= 2 ? mid : (a + b) / 2) * (b - a)); }
      paper(ctx, W, H);
      ctx.strokeStyle = '#e3e9f5'; [-1, 0, 1].forEach(function (g) { ctx.beginPath(); ctx.moveTo(X0, Y0 - g * sc); ctx.lineTo(X0 + Wd, Y0 - g * sc); ctx.stroke(); });
      function curve(arr, m, col, wd, dash) { ctx.beginPath(); arr.forEach(function (v, i) { ctx[i ? 'lineTo' : 'moveTo'](X0 + i / m * Wd, Y0 - v * sc); }); ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]); }
      curve(w, 4096, 'rgba(91,102,114,0.45)', 1);
      curve(w.map(function (v, i) { return (v * v - i / 4096) / 2; }), 4096, BLUE, 1.6, [5, 4]);
      curve(w.map(function (v) { return v * v / 2; }), 4096, RED, 1.6, [5, 4]);
      curve(ito, n, BLUE, 2.6); curve(str, n, RED, 2.6);
      label(ctx, 'W_t (grey)', X0, 14, MUTED, 'bold 11px sans-serif'); label(ctx, 'Itô sums Σ W(tᵢ)ΔW → (W²−t)/2', X0 + 80, 14, BLUE, 'bold 11px sans-serif'); label(ctx, 'midpoint sums → W²/2 (Stratonovich)', X0 + 300, 14, RED, 'bold 11px sans-serif');
      var T = w[4096];
      read.innerHTML = 'The integral \\(\\int_0^tW\\,dW\\) depends on where the integrand is evaluated. Left points (Itô, the integrand does not see the future) give \\(\\int_0^tW_s\\,dW_s=\\tfrac12(W_t^2-t)\\), which is \\(' + fm((T * T - 1) / 2, 3) + '\\) at \\(t=1\\) against the sum \\(' + fm(ito[n], 3) + '\\); midpoints give the Stratonovich integral \\(\\tfrac12W_t^2=' + fm(T * T / 2, 3) + '\\) against \\(' + fm(str[n], 3) + '\\). ' +
        'The difference is half the quadratic variation. In general Itô&rsquo;s formula reads \\(df(W_t)=f\'(W_t)\\,dW_t+\\tfrac12f\'\'(W_t)\\,dt\\); with \\(f(x)=x^2/2\\) it is exactly this picture.';
    }
    nIn.addEventListener('input', draw); button('ito-new', gen);
    gen();
  })();
  (function () {
    var S = setup('gbm-canvas', 640, 300);
    if (!S) { return; }
    var ctx = S.ctx, read = $('gbm-read'), ins = {}; ['mu', 'sig', 'K', 'r'].forEach(function (k) { ins[k] = $('gbm-' + k); });
    var Z = [];
    function gen() { Z = []; for (var i = 0; i < 2000; i++) { Z.push(gauss()); } draw(); }
    function draw() {
      var mu = +ins.mu.value, s = +ins.sig.value, K = +ins.K.value, r = +ins.r.value, S0 = 100, T = 1;
      Object.keys(ins).forEach(function (k) { $('gbm-' + k + 'v').textContent = (+ins[k].value).toFixed(2); });
      var W = 640, H = 300, X0 = 30, Wd = 330, smin = 30, smax = 260;
      function Y(v) { return 280 - (v - smin) / (smax - smin) * 260; }
      paper(ctx, W, H);
      ctx.strokeStyle = 'rgba(224,71,91,0.6)'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X0, Y(K)); ctx.lineTo(X0 + Wd + 250, Y(K)); ctx.stroke(); ctx.setLineDash([]);
      for (var p = 0; p < 12; p++) { var x = S0, path = [x], dt = 1 / 100; for (var i = 0; i < 100; i++) { x *= Math.exp((mu - s * s / 2) * dt + s * Math.sqrt(dt) * gauss()); path.push(x); } ctx.beginPath(); path.forEach(function (v, i2) { ctx[i2 ? 'lineTo' : 'moveTo'](X0 + i2 / 100 * Wd, Y(v)); }); ctx.strokeStyle = PAL[p % 6]; ctx.globalAlpha = 0.85; ctx.lineWidth = 1.3; ctx.stroke(); ctx.globalAlpha = 1; }
      var ST = Z.map(function (z) { return S0 * Math.exp((mu - s * s / 2) * T + s * Math.sqrt(T) * z); }), bins = 40, cnt = new Array(bins).fill(0);
      ST.forEach(function (v) { var k = Math.floor((v - smin) / (smax - smin) * bins); if (k >= 0 && k < bins) { cnt[k]++; } });
      var mx = Math.max.apply(null, cnt), bh = 260 / bins;
      cnt.forEach(function (c, k) { var w2 = c / mx * 220, y = 280 - (k + 1) * bh; ctx.fillStyle = (smin + (k + 0.5) * (smax - smin) / bins) > K ? 'rgba(32,163,107,0.6)' : 'rgba(59,130,246,0.45)'; ctx.fillRect(X0 + Wd + 12, y + 0.5, w2, bh - 1); });
      var d1 = (Math.log(S0 / K) + (r + s * s / 2) * T) / (s * Math.sqrt(T)), d2 = d1 - s * Math.sqrt(T), bs = S0 * ncdf(d1) - K * Math.exp(-r * T) * ncdf(d2);
      var mc = Z.reduce(function (a, z) { return a + Math.max(0, S0 * Math.exp((r - s * s / 2) * T + s * Math.sqrt(T) * z) - K); }, 0) / Z.length * Math.exp(-r * T);
      label(ctx, 'S_t = S₀ exp((μ−σ²/2)t + σW_t)', X0, 14, INK, 'bold 11px sans-serif'); label(ctx, 'law of S_T (green: in the money)', X0 + Wd + 14, 14, GREEN, 'bold 11px sans-serif'); label(ctx, 'strike K', X0 + 2, Y(K) - 4, RED, '10px sans-serif');
      read.innerHTML = 'Geometric Brownian motion \\(dS_t=\\mu S_t\\,dt+\\sigma S_t\\,dW_t\\) is solved by Itô&rsquo;s formula applied to \\(\\log S_t\\): \\(S_T=S_0e^{(\\mu-\\sigma^2/2)T+\\sigma W_T}\\) is lognormal. The price of a call with strike \\(K\\) does not depend on \\(\\mu\\): under the risk-neutral measure the drift is \\(r\\), and ' +
        '\\[C=S_0\\Phi(d_1)-Ke^{-rT}\\Phi(d_2),\\quad d_{1,2}=\\frac{\\log(S_0/K)+(r\\pm\\sigma^2/2)T}{\\sigma\\sqrt T},\\]' +
        'which gives \\(C=' + fm(bs, 3) + '\\) here, against \\(' + fm(mc, 3) + '\\) by Monte Carlo over 2000 risk-neutral draws of \\(S_T\\). Change \\(\\mu\\): the paths move, the price does not.';
    }
    Object.keys(ins).forEach(function (k) { ins[k].addEventListener('input', draw); });
    button('gbm-new', gen);
    gen();
  })();
  (function () {
    var S = setup('gir-canvas', 640, 280);
    if (!S) { return; }
    var ctx = S.ctx, thIn = $('gir-th'), read = $('gir-read'), Z = [];
    function gen() { Z = []; for (var i = 0; i < 4000; i++) { Z.push(gauss()); } draw(); }
    function draw() {
      var th = +thIn.value, W = 640, H = 280; $('gir-thv').textContent = th.toFixed(2);
      var X = Z.map(function (z) { return z + th; }), wts = X.map(function (x) { return Math.exp(-th * x + th * th / 2); }), sw = wts.reduce(function (a, b) { return a + b; }, 0);
      var lo = -4.5, hi = 4.5 + Math.max(0, th), bins = 50, cP = new Array(bins).fill(0), cQ = new Array(bins).fill(0), bw = (hi - lo) / bins;
      X.forEach(function (x, i) { var k = Math.floor((x - lo) / bw); if (k >= 0 && k < bins) { cP[k] += 1 / X.length / bw; cQ[k] += wts[i] / sw / bw; } });
      paper(ctx, W, H);
      var X0 = 20, Wd = 600, Y0 = 250, Hh = 210, top = 0.45;
      function Xp(v) { return X0 + (v - lo) / (hi - lo) * Wd; }
      cP.forEach(function (c, k) { var h = Math.min(c / top, 1.1) * Hh; ctx.fillStyle = 'rgba(224,71,91,0.35)'; ctx.fillRect(Xp(lo + k * bw) + 0.5, Y0 - h, Wd / bins - 1, h); });
      cQ.forEach(function (c, k) { var h = Math.min(c / top, 1.1) * Hh; ctx.fillStyle = 'rgba(59,130,246,0.45)'; ctx.fillRect(Xp(lo + k * bw) + 2, Y0 - h, Wd / bins - 4, h); });
      ctx.beginPath(); for (var i = 0; i <= 200; i++) { var v = lo + (hi - lo) * i / 200; ctx[i ? 'lineTo' : 'moveTo'](Xp(v), Y0 - Math.exp(-v * v / 2) / Math.sqrt(2 * Math.PI) / top * Hh); } ctx.strokeStyle = GOLD; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.strokeStyle = '#aab7c6'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X0 + Wd, Y0); ctx.stroke();
      label(ctx, 'X₁ = W₁ + θ under P (red)', X0, 14, RED, 'bold 11px sans-serif'); label(ctx, 'the same draws reweighted by dQ/dP (blue)', X0 + 190, 14, BLUE, 'bold 11px sans-serif'); label(ctx, 'N(0,1) (gold)', X0 + 470, 14, GOLD, 'bold 11px sans-serif');
      read.innerHTML = 'Under \\(P\\) the process \\(X_t=W_t+\\theta t\\) is a Brownian motion with drift. Girsanov&rsquo;s theorem: with \\(\\frac{dQ}{dP}=\\exp\\bigl(-\\theta W_T-\\tfrac12\\theta^2T\\bigr)\\), the same process \\(X\\) is a Brownian motion without drift under \\(Q\\). ' +
        'The blue histogram reweights the red draws by the density and lands on \\(N(0,1)\\) for \\(\\theta=' + fm(th, 2) + '\\); as \\(|\\theta|\\) grows a few heavy weights carry the whole measure (effective sample ' + Math.round(Math.pow(sw, 2) / wts.reduce(function (a, b) { return a + b * b; }, 0)) + ' of 4000), the price of changing measure. This is how the risk-neutral drift \\(r\\) replaces \\(\\mu\\) in the figure above.';
    }
    thIn.addEventListener('input', draw); button('gir-new', gen);
    gen();
  })();
})();
