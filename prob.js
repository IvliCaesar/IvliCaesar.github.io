/* Gallery for Students: probability, interactive. */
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
  function onVisible(el, fn) { if (!('IntersectionObserver' in window)) { fn(); return; } var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fn(); } }); io.observe(el); }
  function button(id, fn) { var b = $(id); if (b) { b.addEventListener('click', fn); } }
  function fm(x, d) { var p = Math.pow(10, d === undefined ? 3 : d), r = Math.round(x * p) / p; if (r === 0) { r = 0; } return (r < 0 ? '−' : '') + Math.abs(r); }
  function pct(x, d) { return fm(100 * x, d === undefined ? 1 : d) + '%'; }
  function paper(ctx, W, H) { var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f4f7fb'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  function label(ctx, txt, x, y, col, font) { ctx.font = font || '11px sans-serif'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.strokeText(txt, x, y); ctx.fillStyle = col; ctx.fillText(txt, x, y); }
  function ball(ctx, x, y, r, col) {
    var g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.15, x, y, r);
    g.addColorStop(0, col === RED ? '#f0a3ab' : col === BLUE ? '#a9c3ea' : col === GOLD ? '#f1dfae' : '#ffffff'); g.addColorStop(1, col);
    ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fillStyle = g; ctx.fill();
  }
  var LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  function lgamma(z) {
    if (z < 0.5) { return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * z))) - lgamma(1 - z); }
    z -= 1; var x = LG[0]; for (var i = 1; i < 9; i++) { x += LG[i] / (z + i); }
    var t = z + 7.5; return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }
  function lchoose(n, k) { return lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1); }
  function npdf(x, m, s) { return Math.exp(-0.5 * Math.pow((x - m) / s, 2)) / (s * Math.sqrt(2 * Math.PI)); }
  function axisBars(ctx, X0, Y0, Wd, Hh, counts, theo, colBar) {
    var n = counts.length, tot = counts.reduce(function (a, b) { return a + b; }, 0), mx = 0, k;
    for (k = 0; k < n; k++) { mx = Math.max(mx, tot ? counts[k] / tot : 0, theo ? theo[k] : 0); }
    mx = mx || 1; var bw = Wd / n;
    ctx.strokeStyle = '#c3cedb'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X0 + Wd, Y0); ctx.stroke();
    for (k = 0; k < n; k++) {
      var h = tot ? counts[k] / tot / mx * Hh : 0;
      var g = ctx.createLinearGradient(0, Y0 - h, 0, Y0); g.addColorStop(0, colBar || '#5b7fae'); g.addColorStop(1, 'rgba(43,94,167,0.35)');
      ctx.fillStyle = g; ctx.fillRect(X0 + k * bw + 1, Y0 - h, bw - 2, h);
    }
    if (theo) {
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.beginPath();
      for (k = 0; k < n; k++) { var y = Y0 - theo[k] / mx * Hh, x = X0 + (k + 0.5) * bw; ctx[k ? 'lineTo' : 'moveTo'](x, y); }
      ctx.stroke();
      for (k = 0; k < n; k++) { ctx.beginPath(); ctx.arc(X0 + (k + 0.5) * bw, Y0 - theo[k] / mx * Hh, 2.6, 0, 2 * Math.PI); ctx.fillStyle = GOLD; ctx.fill(); }
    }
  }

  /* ================= Urns ================= */
  (function () {
    var S = setup('urn-canvas', 360, 330), P = setup('urn-plot', 360, 190);
    if (!S || !P) { return; }
    var ctx = S.ctx, pc = P.ctx, rIn = $('urn-r'), bIn = $('urn-b'), nIn = $('urn-n'), read = $('urn-read');
    var mode = 'with', jar = [], drawn = [], hist = [], anim = null, runs = 0;
    var JX = 95, JY = 120, JW = 170, JH = 195, BR = 10.5;
    function reset() {
      var r = +rIn.value, b = +bIn.value; jar = [];
      for (var i = 0; i < r; i++) { jar.push(RED); } for (i = 0; i < b; i++) { jar.push(BLUE); }
      for (i = jar.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = jar[i]; jar[i] = jar[j]; jar[j] = t; }
      drawn = []; anim = null;
      $('urn-rv').textContent = r; $('urn-bv').textContent = b; $('urn-nv').textContent = nIn.value;
      var N = +nIn.value; if (mode === 'without' && N > r + b) { nIn.value = r + b; }
      hist = new Array(+nIn.value + 1).fill(0); runs = 0;
      draw(); plot();
    }
    function slot(i) { var per = Math.floor((JW - 10) / (2 * BR + 1)), row = Math.floor(i / per), col = i % per, off = row % 2 ? BR : 0; return [JX + 10 + BR + col * (2 * BR + 1) + off * 0.5, JY + JH - 10 - BR - row * (2 * BR - 1.5)]; }
    function tray(i) { return [18 + (i % 20) * 17, 26 + Math.floor(i / 20) * 17]; }
    function draw() {
      paper(ctx, 360, 330);
      // jar
      var g = ctx.createLinearGradient(JX, 0, JX + JW, 0); g.addColorStop(0, 'rgba(200,214,230,0.55)'); g.addColorStop(0.5, 'rgba(255,255,255,0.25)'); g.addColorStop(1, 'rgba(200,214,230,0.55)');
      ctx.beginPath(); ctx.moveTo(JX + 18, JY - 22); ctx.lineTo(JX + JW - 18, JY - 22); ctx.quadraticCurveTo(JX + JW - 6, JY - 10, JX + JW, JY + 14);
      ctx.lineTo(JX + JW, JY + JH - 16); ctx.quadraticCurveTo(JX + JW, JY + JH, JX + JW - 16, JY + JH); ctx.lineTo(JX + 16, JY + JH); ctx.quadraticCurveTo(JX, JY + JH, JX, JY + JH - 16);
      ctx.lineTo(JX, JY + 14); ctx.quadraticCurveTo(JX + 6, JY - 10, JX + 18, JY - 22); ctx.closePath();
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#8ea1b7'; ctx.lineWidth = 2; ctx.stroke();
      jar.forEach(function (c, i) { if (anim && anim.idx === i) { return; } var p = slot(i); ball(ctx, p[0], p[1], BR, c); });
      label(ctx, 'drawn:', 14, 12, MUTED);
      drawn.forEach(function (c, i) { var p = tray(i); ball(ctx, p[0], p[1], 7, c); });
      if (anim) { ball(ctx, anim.x, anim.y, BR, anim.c); }
      var r = jar.filter(function (c) { return c === RED; }).length, b = jar.length - r;
      label(ctx, 'in the urn: ' + r + ' red, ' + b + ' blue', JX + 6, JY + JH + 14, INK, '12px sans-serif');
      var nr = drawn.filter(function (c) { return c === RED; }).length;
      read.innerHTML = 'Drawn so far: ' + drawn.length + ' balls, ' + nr + ' red. Probability that the next ball is red: <strong>' + r + '/' + (r + b) + ' = ' + fm(r / Math.max(1, r + b), 3) + '</strong>. ' +
        (mode === 'with' ? 'With replacement the urn never changes: the draws are independent and the number of reds is binomial.' :
          mode === 'without' ? 'Without replacement every draw changes the urn: the draws are dependent and the number of reds is hypergeometric.' :
            'In Pólya&rsquo;s urn each ball drawn goes back with a second ball of its colour: the rich get richer. Starting from one red and one blue, the proportion of reds after <em>n</em> draws is uniformly distributed.');
    }
    function pmf() {
      var r = +rIn.value, b = +bIn.value, N = +nIn.value, out = [];
      for (var k = 0; k <= N; k++) {
        var lp;
        if (mode === 'with') { var p = r / (r + b); lp = lchoose(N, k) + k * Math.log(p) + (N - k) * Math.log(1 - p); }
        else if (mode === 'without') { lp = (k > r || N - k > b) ? -Infinity : lchoose(r, k) + lchoose(b, N - k) - lchoose(r + b, N); }
        else { lp = lchoose(N, k) + lgamma(k + r) + lgamma(N - k + b) - lgamma(N + r + b) - (lgamma(r) + lgamma(b) - lgamma(r + b)); }
        out.push(Math.exp(lp));
      }
      return out;
    }
    function plot() {
      var W = 360, H = 190;
      paper(pc, W, H);
      axisBars(pc, 30, H - 28, W - 50, H - 60, hist, pmf());
      pc.fillStyle = MUTED; pc.font = '10px sans-serif';
      var N = hist.length - 1, bw = (W - 50) / (N + 1);
      for (var k = 0; k <= N; k += Math.max(1, Math.ceil(N / 10))) { pc.fillText(String(k), 30 + (k + 0.5) * bw - 3, H - 15); }
      pc.fillText('number of red balls in ' + N + ' draws', W / 2 - 70, H - 2);
      label(pc, runs + ' urns simulated (bars) · theory (gold)', 34, 14, INK);
    }
    function drawOne(done) {
      var N = +nIn.value; if (drawn.length >= N || !jar.length) { if (done) { done(); } return; }
      var idx = Math.floor(Math.random() * jar.length), c = jar[idx], from = slot(idx), to = tray(drawn.length), k = 0;
      anim = { idx: idx, c: c, x: from[0], y: from[1] };
      (function step() {
        k++; var t = k / 22, e = t * t * (3 - 2 * t);
        anim.x = from[0] + (to[0] - from[0]) * e; anim.y = from[1] + (to[1] - from[1]) * e - Math.sin(Math.PI * e) * 40;
        draw();
        if (k < 22) { requestAnimationFrame(step); return; }
        anim = null; drawn.push(c);
        if (mode === 'without') { jar.splice(idx, 1); }
        else if (mode === 'polya') { jar.push(c); }
        draw(); if (done) { done(); }
      })();
    }
    function simulate(times) {
      var r = +rIn.value, b = +bIn.value, N = +nIn.value;
      for (var t = 0; t < times; t++) {
        var R = r, B = b, k = 0;
        for (var i = 0; i < N; i++) { var red = Math.random() < R / (R + B); if (red) { k++; } if (mode === 'without') { if (red) { R--; } else { B--; } } else if (mode === 'polya') { if (red) { R++; } else { B++; } } }
        hist[k]++;
      }
      runs += times; plot();
    }
    button('urn-one', function () { if (!anim) { drawOne(); } });
    button('urn-all', function () { if (anim) { return; } (function next() { if (drawn.length < +nIn.value && jar.length) { drawOne(next); } else { var k = drawn.filter(function (c) { return c === RED; }).length; hist[k]++; runs++; plot(); } })(); });
    button('urn-sim', function () { simulate(500); });
    button('urn-reset', reset);
    [rIn, bIn, nIn].forEach(function (el) { el.addEventListener('input', reset); });
    document.querySelectorAll('input[name="urn-mode"]').forEach(function (el) { el.addEventListener('change', function () { mode = el.value; if (mode === 'polya') { rIn.value = 1; bIn.value = 1; } reset(); }); });
    reset(); simulate(500);
  })();

  /* ================= Galton board ================= */
  (function () {
    var S = setup('galton-canvas', 300, 330);
    if (!S) { return; }
    var ctx = S.ctx, nIn = $('galton-n'), pIn = $('galton-p'), read = $('galton-read'), balls = [], counts = [], running = false;
    function geo() { var n = +nIn.value, top = 22, dy = 150 / n, dx = Math.min(22, 260 / (n + 1)); return { n: n, top: top, dy: dy, dx: dx, cx: 150, by: top + n * dy + 14 }; }
    function reset() { counts = new Array(+nIn.value + 1).fill(0); balls = []; $('galton-nv').textContent = nIn.value; $('galton-pv').textContent = (+pIn.value).toFixed(2); draw(); }
    function drop(k) { var n = +nIn.value, p = +pIn.value; for (var i = 0; i < k; i++) { var path = []; for (var j = 0; j < n; j++) { path.push(Math.random() < p ? 1 : 0); } balls.push({ path: path, t: -i * 0.35 }); } if (!running) { running = true; loop(); } }
    function pos(b, G) {
      var t = Math.max(0, b.t), j = Math.floor(t), f = t - j, x = 0;
      for (var i = 0; i < Math.min(j, G.n); i++) { x += b.path[i] ? 0.5 : -0.5; }
      if (j >= G.n) { return [G.cx + x * G.dx, G.by + (t - G.n) * 30]; }
      var nx = x + (b.path[j] ? 0.5 : -0.5);
      return [G.cx + (x + (nx - x) * f) * G.dx, G.top + (j + f) * G.dy - Math.sin(Math.PI * f) * G.dy * 0.35];
    }
    function draw() {
      var G = geo(), W = 300, H = 330, n = G.n, p = +pIn.value;
      paper(ctx, W, H);
      for (var j = 0; j < n; j++) { for (var i = 0; i <= j; i++) { var x = G.cx + (i - j / 2) * G.dx, y = G.top + (j + 0.5) * G.dy; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 2 * Math.PI); ctx.fillStyle = '#8ea1b7'; ctx.fill(); } }
      var tot = counts.reduce(function (a, b) { return a + b; }, 0), base = H - 26, hH = base - G.by - 10, mx = 0, k, theo = [];
      for (k = 0; k <= n; k++) { theo.push(Math.exp(lchoose(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p))); mx = Math.max(mx, theo[k], tot ? counts[k] / tot : 0); }
      for (k = 0; k <= n; k++) {
        var bx = G.cx + (k - n / 2) * G.dx, h = tot ? counts[k] / tot / mx * hH : 0;
        ctx.strokeStyle = '#d5dde7'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx - G.dx / 2, G.by); ctx.lineTo(bx - G.dx / 2, base); ctx.stroke();
        var g = ctx.createLinearGradient(0, base - h, 0, base); g.addColorStop(0, '#2b5ea7'); g.addColorStop(1, 'rgba(43,94,167,0.4)');
        ctx.fillStyle = g; ctx.fillRect(bx - G.dx / 2 + 1, base - h, G.dx - 2, h);
      }
      var m = n * p, sd = Math.sqrt(n * p * (1 - p));
      ctx.beginPath();
      for (var xx = -0.5; xx <= n + 0.5; xx += 0.05) { var y2 = base - npdf(xx, m, Math.max(sd, 1e-3)) / mx * hH, px = G.cx + (xx - n / 2) * G.dx; ctx[xx === -0.5 ? 'moveTo' : 'lineTo'](px, Math.max(G.by, y2)); }
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#aab7c6'; ctx.beginPath(); ctx.moveTo(10, base); ctx.lineTo(W - 10, base); ctx.stroke();
      balls.forEach(function (b) { if (b.t < 0) { return; } var q = pos(b, G); ball(ctx, q[0], q[1], 4.2, RED); });
      read.innerHTML = tot + ' balls. Each peg sends a ball right with probability <em>p</em> = ' + p.toFixed(2) + ', so the bin is Binomial(' + n + ', ' + p.toFixed(2) + '), mean ' + fm(m, 2) + ', SD ' + fm(sd, 2) + '. The gold curve is the normal density with the same mean and SD: the central limit theorem, first seen by de Moivre.';
    }
    function loop() {
      var G = geo(), alive = false;
      balls.forEach(function (b) { b.t += 0.22; if (b.t < G.n + 0.6) { alive = true; } else if (!b.done) { b.done = true; counts[b.path.reduce(function (a, c) { return a + c; }, 0)]++; } });
      balls = balls.filter(function (b) { return !b.done; });
      draw();
      if (alive || balls.length) { requestAnimationFrame(loop); } else { running = false; }
    }
    button('galton-1', function () { drop(1); });
    button('galton-100', function () { drop(100); });
    button('galton-clear', reset);
    nIn.addEventListener('input', reset); pIn.addEventListener('input', reset);
    reset(); onVisible(S.cv, function () { drop(60); });
  })();

  /* ================= Birthday problem ================= */
  (function () {
    var S = setup('bday-canvas', 300, 300);
    if (!S) { return; }
    var ctx = S.ctx, nIn = $('bday-n'), read = $('bday-read'), days = [];
    function prob(n) { var q = 1; for (var k = 0; k < n; k++) { q *= (365 - k) / 365; } return 1 - q; }
    function room() { days = []; for (var i = 0; i < +nIn.value; i++) { days.push(Math.floor(Math.random() * 365)); } draw(); }
    function draw() {
      var W = 300, H = 300, n = +nIn.value, C = [150, 118], R = 92;
      paper(ctx, W, H);
      var MONTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], NAMES = 'JFMAMJJASOND', acc = 0;
      MONTHS.forEach(function (m, i) {
        var a0 = -Math.PI / 2 + 2 * Math.PI * acc / 365, a1 = -Math.PI / 2 + 2 * Math.PI * (acc + m) / 365;
        ctx.beginPath(); ctx.arc(C[0], C[1], R, a0, a1); ctx.strokeStyle = i % 2 ? '#c9d4e1' : '#e3e9f0'; ctx.lineWidth = 16; ctx.stroke();
        var am = (a0 + a1) / 2; ctx.fillStyle = MUTED; ctx.font = '9px sans-serif'; ctx.fillText(NAMES[i], C[0] + (R + 16) * Math.cos(am) - 3, C[1] + (R + 16) * Math.sin(am) + 3);
        acc += m;
      });
      var cnt = {}; days.forEach(function (d) { cnt[d] = (cnt[d] || 0) + 1; });
      var shared = Object.keys(cnt).filter(function (d) { return cnt[d] > 1; });
      days.forEach(function (d, i) {
        var a = -Math.PI / 2 + 2 * Math.PI * (d + 0.5) / 365, stack = days.slice(0, i).filter(function (e) { return e === d; }).length, rr = R - 14 - stack * 9;
        ball(ctx, C[0] + rr * Math.cos(a), C[1] + rr * Math.sin(a), cnt[d] > 1 ? 5 : 3.6, cnt[d] > 1 ? GOLD : NAVY);
      });
      ctx.fillStyle = INK; ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText(n + ' people', C[0], C[1] - 4);
      ctx.font = '12px sans-serif'; ctx.fillStyle = shared.length ? GOLD : MUTED; ctx.fillText(shared.length ? shared.length + ' shared birthday' + (shared.length > 1 ? 's' : '') : 'no match', C[0], C[1] + 16); ctx.textAlign = 'left';
      // curve
      var X0 = 30, Y0 = H - 18, Wd = W - 44, Hh = 58;
      ctx.strokeStyle = '#e3e9f0'; ctx.lineWidth = 1; [0, 0.5, 1].forEach(function (v) { ctx.beginPath(); ctx.moveTo(X0, Y0 - v * Hh); ctx.lineTo(X0 + Wd, Y0 - v * Hh); ctx.stroke(); });
      ctx.beginPath(); for (var k = 0; k <= 80; k++) { ctx[k ? 'lineTo' : 'moveTo'](X0 + k / 80 * Wd, Y0 - prob(k) * Hh); } ctx.strokeStyle = NAVY; ctx.lineWidth = 2; ctx.stroke();
      var px = X0 + n / 80 * Wd, py = Y0 - prob(n) * Hh; ctx.beginPath(); ctx.arc(px, py, 4.5, 0, 2 * Math.PI); ctx.fillStyle = GOLD; ctx.fill();
      ctx.setLineDash([3, 3]); ctx.strokeStyle = RED; ctx.beginPath(); ctx.moveTo(X0 + 23 / 80 * Wd, Y0); ctx.lineTo(X0 + 23 / 80 * Wd, Y0 - Hh); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = MUTED; ctx.font = '9px sans-serif'; ctx.fillText('1', X0 - 10, Y0 - Hh + 3); ctx.fillText('½', X0 - 10, Y0 - Hh / 2 + 3); ctx.fillText('23', X0 + 23 / 80 * Wd - 5, Y0 + 11); ctx.fillText('80', X0 + Wd - 8, Y0 + 11);
      read.innerHTML = 'P(at least two share a birthday) = 1 &minus; (365&middot;364&middot;&middot;&middot;(365&minus;' + (n - 1) + '))/365<sup>' + n + '</sup> = <strong>' + pct(prob(n)) + '</strong>. With 23 people it is already above &frac12;: there are 253 pairs, and each pair is a chance.';
    }
    nIn.addEventListener('input', function () { $('bday-nv').textContent = nIn.value; room(); });
    button('bday-new', room);
    $('bday-nv').textContent = nIn.value; room();
  })();

  /* ================= Monty Hall ================= */
  (function () {
    var S = setup('monty-canvas', 300, 250);
    if (!S) { return; }
    var ctx = S.ctx, read = $('monty-read'), st = {}, stats = { stay: [0, 0], swap: [0, 0] };
    function newGame() { st = { car: Math.floor(Math.random() * 3), pick: null, open: null, final: null }; draw(); }
    function doorX(i) { return 22 + i * 94; }
    function draw() {
      var W = 300, H = 250;
      paper(ctx, W, H);
      for (var i = 0; i < 3; i++) {
        var x = doorX(i), y = 22, w = 74, h = 120, opened = st.open === i || st.final !== null;
        ctx.fillStyle = '#e8edf3'; ctx.fillRect(x - 4, y - 4, w + 8, h + 6);
        if (opened) {
          ctx.fillStyle = '#fbfaf5'; ctx.fillRect(x, y, w, h);
          ctx.font = '38px serif'; ctx.textAlign = 'center'; ctx.fillText(i === st.car ? '🚗' : '🐐', x + w / 2, y + 78); ctx.textAlign = 'left';
        } else {
          var g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#2a4f7c'); g.addColorStop(1, '#17385c');
          ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
          ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.strokeRect(x + 8, y + 8, w - 16, h / 2 - 12); ctx.strokeRect(x + 8, y + h / 2 + 4, w - 16, h / 2 - 12);
          ctx.beginPath(); ctx.arc(x + w - 12, y + h / 2, 3.5, 0, 2 * Math.PI); ctx.fillStyle = GOLD; ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 18px Georgia, serif'; ctx.fillText(String(i + 1), x + w / 2 - 5, y + 24);
        }
        if (st.pick === i || st.final === i) { ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.strokeRect(x - 3, y - 3, w + 6, h + 4); }
      }
      // tallies
      var y0 = 178;
      [['stay', 'Stay', NAVY], ['swap', 'Switch', GOLD]].forEach(function (r, k) {
        var s = stats[r[0]], f = s[1] ? s[0] / s[1] : 0, y = y0 + k * 30;
        ctx.fillStyle = INK; ctx.font = '12px sans-serif'; ctx.fillText(r[1], 10, y + 12);
        ctx.fillStyle = '#e8edf3'; ctx.fillRect(64, y, 170, 16);
        ctx.fillStyle = r[2]; ctx.fillRect(64, y, 170 * f, 16);
        ctx.strokeStyle = RED; ctx.setLineDash([3, 2]); ctx.beginPath(); var tx = 64 + 170 * (k ? 2 / 3 : 1 / 3); ctx.moveTo(tx, y - 3); ctx.lineTo(tx, y + 19); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = MUTED; ctx.font = '11px sans-serif'; ctx.fillText(s[1] ? pct(f) + ' of ' + s[1] : '—', 240, y + 12);
      });
      var msg;
      if (st.pick === null) { msg = 'Pick a door. Behind one is a car, behind the other two are goats.'; }
      else if (st.final === null) { msg = 'You picked door ' + (st.pick + 1) + '. The host, who knows where the car is, opens door ' + (st.open + 1) + ': a goat. Click your door to stay, or the other closed door to switch.'; }
      else { msg = (st.final === st.car ? '<strong style="color:' + GREEN + '">You win the car!</strong> ' : '<strong style="color:' + RED + '">A goat.</strong> ') + 'Click to play again. Switching wins exactly when your first pick was wrong, which happens with probability 2/3.'; }
      read.innerHTML = msg;
    }
    S.cv.addEventListener('click', function (e) {
      var p = S.pos(e), d = -1;
      for (var i = 0; i < 3; i++) { if (p[0] >= doorX(i) && p[0] <= doorX(i) + 74 && p[1] >= 22 && p[1] <= 142) { d = i; } }
      if (st.final !== null) { newGame(); return; }
      if (d < 0) { return; }
      if (st.pick === null) {
        st.pick = d; var goats = [0, 1, 2].filter(function (j) { return j !== d && j !== st.car; }); st.open = goats[Math.floor(Math.random() * goats.length)];
      } else if (d !== st.open) {
        st.final = d; var key = d === st.pick ? 'stay' : 'swap'; stats[key][1]++; if (d === st.car) { stats[key][0]++; }
      }
      draw();
    });
    button('monty-auto', function () {
      for (var t = 0; t < 1000; t++) {
        var car = Math.floor(Math.random() * 3), pick = Math.floor(Math.random() * 3), key = t % 2 ? 'swap' : 'stay';
        stats[key][1]++; if ((key === 'stay') === (pick === car)) { stats[key][0]++; }
      }
      draw();
    });
    button('monty-reset', function () { stats = { stay: [0, 0], swap: [0, 0] }; newGame(); });
    newGame();
  })();

  /* ================= Buffon's needle ================= */
  (function () {
    var S = setup('buffon-canvas', 300, 240);
    if (!S) { return; }
    var ctx = S.ctx, lIn = $('buffon-l'), read = $('buffon-read'), needles = [], d = 40;
    function drop(k) {
      var l = +lIn.value * d;
      for (var i = 0; i < k; i++) {
        var x = 10 + Math.random() * 280, y = Math.random() * 240, th = Math.random() * Math.PI, dx = l / 2 * Math.cos(th), dy = l / 2 * Math.sin(th);
        var y1 = y - dy, y2 = y + dy, hit = Math.floor(y1 / d) !== Math.floor(y2 / d);
        needles.push([x - dx, y1, x + dx, y2, hit]);
      }
      draw();
    }
    function draw() {
      var W = 300, H = 240;
      ctx.fillStyle = '#fbf7ee'; ctx.fillRect(0, 0, W, H);
      for (var y = 0; y <= H; y += d) { ctx.fillStyle = 'rgba(166,134,63,0.08)'; if ((y / d) % 2) { ctx.fillRect(0, y, W, d); } ctx.strokeStyle = '#b89a5a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      var show = needles.slice(-600);
      show.forEach(function (n) { ctx.strokeStyle = n[4] ? RED : 'rgba(23,56,92,0.55)'; ctx.lineWidth = n[4] ? 1.6 : 1.1; ctx.beginPath(); ctx.moveTo(n[0], n[1]); ctx.lineTo(n[2], n[3]); ctx.stroke(); });
      var hits = needles.filter(function (n) { return n[4]; }).length, r = +lIn.value, N = needles.length;
      $('buffon-lv').textContent = r.toFixed(2);
      read.innerHTML = N + ' needles, ' + hits + ' cross a line (red). A needle of length <em>l</em> &le; <em>d</em> crosses with probability 2<em>l</em>/(&pi;<em>d</em>) = ' + fm(2 * r / Math.PI, 3) + ', so &pi; &asymp; 2<em>lN</em>/(<em>d</em>&middot;hits) = <strong>' + (hits ? fm(2 * r * N / hits, 4) : '—') + '</strong>.';
    }
    button('buffon-1', function () { drop(1); }); button('buffon-100', function () { drop(100); }); button('buffon-1000', function () { drop(1000); });
    button('buffon-clear', function () { needles = []; draw(); });
    lIn.addEventListener('input', function () { needles = []; drop(200); });
    drop(200);
  })();

  /* ================= Bayes and a medical test ================= */
  (function () {
    var S = setup('bayes-canvas', 300, 250);
    if (!S) { return; }
    var ctx = S.ctx, prevIn = $('bayes-prev'), senIn = $('bayes-sen'), speIn = $('bayes-spe'), read = $('bayes-read'), perm = [];
    for (var i = 0; i < 1000; i++) { perm.push(Math.random()); }
    function draw() {
      var W = 300, H = 250, prev = +prevIn.value / 100, sen = +senIn.value / 100, spe = +speIn.value / 100;
      $('bayes-prevv').textContent = (+prevIn.value).toFixed(1) + '%'; $('bayes-senv').textContent = senIn.value + '%'; $('bayes-spev').textContent = speIn.value + '%';
      paper(ctx, W, H);
      var sick = Math.round(1000 * prev), TP = Math.round(sick * sen), FN = sick - TP, healthy = 1000 - sick, FP = Math.round(healthy * (1 - spe)), TN = healthy - FP;
      var cls = [];
      for (var k = 0; k < TP; k++) { cls.push(0); } for (k = 0; k < FN; k++) { cls.push(1); } for (k = 0; k < FP; k++) { cls.push(2); } for (k = 0; k < TN; k++) { cls.push(3); }
      var cols = 40, sz = 7, gx = 10, gy = 10;
      for (k = 0; k < 1000; k++) {
        var c = cls[k], x = gx + (k % cols) * sz, y = gy + Math.floor(k / cols) * sz;
        ctx.beginPath(); ctx.arc(x + sz / 2, y + sz / 2, 2.8, 0, 2 * Math.PI);
        if (c === 0) { ctx.fillStyle = RED; ctx.fill(); } else if (c === 1) { ctx.strokeStyle = RED; ctx.lineWidth = 1; ctx.stroke(); } else if (c === 2) { ctx.fillStyle = GOLD; ctx.fill(); } else { ctx.fillStyle = '#cfd9e6'; ctx.fill(); }
      }
      var post = TP + FP ? TP / (TP + FP) : 0, ex = prev * sen / (prev * sen + (1 - prev) * (1 - spe));
      var ly = gy + 25 * sz + 16;
      [[RED, 'sick, test +', TP, true], [RED, 'sick, test −', FN, false], [GOLD, 'healthy, test +', FP, true], ['#cfd9e6', 'healthy, test −', TN, true]].forEach(function (r, j) {
        var x = 12 + (j % 2) * 150, y = ly + Math.floor(j / 2) * 16;
        ctx.beginPath(); ctx.arc(x + 4, y - 4, 4, 0, 2 * Math.PI); if (r[3]) { ctx.fillStyle = r[0]; ctx.fill(); } else { ctx.strokeStyle = r[0]; ctx.stroke(); }
        ctx.fillStyle = INK; ctx.font = '11px sans-serif'; ctx.fillText(r[1] + ': ' + r[2], x + 13, y);
      });
      read.innerHTML = 'Among 1000 people, ' + (TP + FP) + ' test positive and only ' + TP + ' of them are sick. Bayes&rsquo; theorem: P(sick | +) = P(+ | sick)P(sick) / P(+) = <strong>' + pct(ex) + '</strong>. With a rare disease most positives are false positives, even with a good test.';
    }
    [prevIn, senIn, speIn].forEach(function (el) { el.addEventListener('input', draw); });
    draw();
  })();

  /* ================= Gambler's ruin ================= */
  (function () {
    var S = setup('ruin-canvas', 300, 250);
    if (!S) { return; }
    var ctx = S.ctx, pIn = $('ruin-p'), kIn = $('ruin-k'), NIn = $('ruin-N'), read = $('ruin-read'), paths = [], wins = 0, total = 0;
    function theory() { var p = +pIn.value, k = +kIn.value, N = +NIn.value, q = 1 - p; if (Math.abs(p - 0.5) < 1e-9) { return k / N; } var r = q / p; return (1 - Math.pow(r, k)) / (1 - Math.pow(r, N)); }
    function run(m) {
      var p = +pIn.value, k = +kIn.value, N = +NIn.value;
      for (var j = 0; j < m; j++) {
        var x = k, path = [x];
        while (x > 0 && x < N && path.length < 4000) { x += Math.random() < p ? 1 : -1; path.push(x); }
        if (x >= N) { wins++; } total++;
        paths.push(path); if (paths.length > 40) { paths.shift(); }
      }
      draw();
    }
    function reset() {
      if (+kIn.value >= +NIn.value) { kIn.value = +NIn.value - 1; }
      kIn.max = +NIn.value - 1;
      $('ruin-pv').textContent = (+pIn.value).toFixed(2); $('ruin-kv').textContent = kIn.value; $('ruin-Nv').textContent = NIn.value;
      paths = []; wins = 0; total = 0; draw();
    }
    function draw() {
      var W = 300, H = 250, N = +NIn.value, X0 = 26, Y0 = 210, Hh = 186, L = 10;
      paths.forEach(function (pp) { L = Math.max(L, pp.length); });
      paper(ctx, W, H);
      ctx.fillStyle = 'rgba(46,125,91,0.08)'; ctx.fillRect(X0, Y0 - Hh - 4, W - X0 - 8, 8); ctx.fillStyle = 'rgba(178,58,72,0.08)'; ctx.fillRect(X0, Y0 - 4, W - X0 - 8, 8);
      ctx.strokeStyle = GREEN; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X0, Y0 - Hh); ctx.lineTo(W - 8, Y0 - Hh); ctx.stroke();
      ctx.strokeStyle = RED; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(W - 8, Y0); ctx.stroke();
      ctx.fillStyle = MUTED; ctx.font = '10px sans-serif'; ctx.fillText(String(N), 6, Y0 - Hh + 4); ctx.fillText('0', 12, Y0 + 4); ctx.fillText(String(+kIn.value), 6, Y0 - (+kIn.value) / N * Hh + 4);
      paths.forEach(function (pp, i) {
        var win = pp[pp.length - 1] >= N;
        ctx.beginPath(); pp.forEach(function (v, t) { ctx[t ? 'lineTo' : 'moveTo'](X0 + t / L * (W - X0 - 10), Y0 - v / N * Hh); });
        ctx.strokeStyle = win ? 'rgba(46,125,91,' + (0.25 + 0.6 * i / paths.length) + ')' : 'rgba(178,58,72,' + (0.25 + 0.6 * i / paths.length) + ')'; ctx.lineWidth = 1.2; ctx.stroke();
      });
      ctx.fillStyle = MUTED; ctx.fillText('time', W - 34, Y0 + 16);
      read.innerHTML = 'A gambler with ' + kIn.value + ' coins bets 1 coin per round, winning with probability <em>p</em>, until reaching ' + N + ' or going broke. Reached the goal: ' + wins + ' of ' + total + (total ? ' (' + pct(wins / total) + ')' : '') + '; theory: <strong>' + pct(theory()) + '</strong>' +
        (Math.abs(+pIn.value - 0.5) < 1e-9 ? ' = <em>k</em>/<em>N</em> for a fair game.' : ' = (1 &minus; (<em>q</em>/<em>p</em>)<sup><em>k</em></sup>)/(1 &minus; (<em>q</em>/<em>p</em>)<sup><em>N</em></sup>). A small house edge is enough to ruin the gambler almost surely.');
    }
    button('ruin-1', function () { run(1); }); button('ruin-100', function () { run(100); });
    [pIn, kIn, NIn].forEach(function (el) { el.addEventListener('input', function () { reset(); run(20); }); });
    reset(); run(20);
  })();
})();
