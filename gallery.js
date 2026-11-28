/* Mathematical Gallery: interactive figures. */
(function () {
  'use strict';
  var NAVY = '#17385c', INK = '#0b1f3a', GOLD = '#a6863f', RED = '#b23a48', BLUE = '#2b5ea7', MUTED = '#5b6672';
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  function $(id) { return document.getElementById(id); }
  function setup(id, w, h) {
    var cv = $(id);
    if (!cv || !cv.getContext) { return null; }
    cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR);
    var ctx = cv.getContext('2d');
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    return {
      cv: cv, ctx: ctx, w: w, h: h,
      pos: function (e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * w / r.width, (e.clientY - r.top) * h / r.height]; }
    };
  }
  function gauss() { var u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function onVisible(el, fn) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fn(); }
    });
    io.observe(el);
  }
  function mul3(A, B) {
    var M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (var i = 0; i < 3; i++) { for (var j = 0; j < 3; j++) { M[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j]; } }
    return M;
  }
  function ap3(A, v) { return [A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2], A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2], A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2]]; }
  function rot3(ax, t) {
    var x = ax[0], y = ax[1], z = ax[2], c = Math.cos(t), s = Math.sin(t), k = 1 - c;
    return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]];
  }
  function num(x, d) { return (x < 0 ? '−' : '') + Math.abs(x).toFixed(d); }
  function hsl2rgb(h, s, l) {
    function f(n) { var k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }
    return [255 * f(0), 255 * f(8), 255 * f(4)];
  }
  function button(id, fn) { var b = $(id); if (b) { b.addEventListener('click', fn); } }

  /* ================= Holonomic memories ================= */
  (function () {
    var S = setup('holo-canvas', 320, 320), P = setup('holo-plot', 340, 150);
    if (!S || !P) { return; }
    var ctx = S.ctx, pc = P.ctx, C = 160, Rb = 130;
    var R = mul3(rot3([1, 0, 0], -0.35), rot3([0, 1, 0], 0.55));
    var beta = 2, N = 4, K = 240, SHOW = 120, traj = [], t = 0, series = [], r0 = [0, 0, 1], running = true, lam = 4, dt = 0.003, TMAX = 3;
    var Yr, Yi, tr, ti, ur, ui;
    var Nin = $('holo-N'), Nv = $('holo-Nv'), runB = $('holo-run'), rateEl = $('holo-rate'), fitEl = $('holo-fit'), noteEl = $('holo-note');
    var c0 = newState();
    function newState() {
      var a = [gauss(), gauss(), gauss(), gauss()], n = Math.hypot(a[0], a[1], a[2], a[3]);
      return [a[0] / n, a[1] / n, a[2] / n, a[3] / n];
    }
    function mlev() { return beta === 4 ? 1 : 2; }
    function dim() { return beta === 4 ? 2 * N : N; }
    function bloch(pr, pi) {
      return [2 * (pr[0] * pr[1] + pi[0] * pi[1]), 2 * (pr[0] * pi[1] - pi[0] * pr[1]), pr[0] * pr[0] + pi[0] * pi[0] - pr[1] * pr[1] - pi[1] * pi[1]];
    }
    function reset() {
      var D = dim();
      lam = beta * (N - mlev()); dt = 0.012 / lam; t = 0; series = [[0, 1]];
      Yr = new Float64Array(D * D); Yi = new Float64Array(D * D);
      tr = new Float64Array(D); ti = new Float64Array(D); ur = new Float64Array(D); ui = new Float64Array(D);
      r0 = bloch([c0[0], c0[2]], [c0[1], c0[3]]);
      traj = [];
      for (var k = 0; k < K; k++) {
        var T = { Fr: new Float64Array(2 * D), Fi: new Float64Array(2 * D), pr: new Float64Array(D), pi: new Float64Array(D), r: r0.slice() };
        T.Fr[0] = 1; T.Fr[D + 1] = 1;
        T.pr[0] = c0[0]; T.pi[0] = c0[1]; T.pr[1] = c0[2]; T.pi[1] = c0[3];
        traj.push(T);
      }
      Nv.textContent = N;
      var m = mlev();
      rateEl.innerHTML = 'Law: &beta;(<em>N</em> &minus; <em>m</em>) = ' + beta + '&middot;(' + N + ' &minus; ' + m + ') = <strong>' + lam + '</strong>';
      fitEl.textContent = 'Measured rate: …';
      noteEl.innerHTML = (beta === 1 ? 'A real symmetric matrix (time reversal, integer spin) rotated by Brownian motion in SO(<em>N</em>); the level has multiplicity <em>m</em> = 2 and the qubit lives on its complexification. ' :
        beta === 2 ? 'A complex Hermitian matrix rotated by Brownian motion in SU(<em>N</em>); the level has multiplicity <em>m</em> = 2. ' :
        'A quaternionic Hermitian matrix (half-integer spin) rotated by Brownian motion in Sp(<em>N</em>); the level is one Kramers pair, <em>m</em> = 1, already a qubit. ') +
        'Each dot is one run: the stored state follows the Wilczek&ndash;Zee transport and the dot is its Bloch vector read in the initial level, inside the ball because part of the state has left that level. ' +
        'The mean (gold arrow) contracts exactly as <em>e</em><sup>&minus;&beta;(<em>N</em>&minus;<em>m</em>)<em>t</em></sup>, at every time and whatever the energies; the gold ring marks the law.';
    }
    function genY(D, s) {
      Yr.fill(0); Yi.fill(0);
      var i, j, a, b, c, d;
      if (beta === 1) {
        for (i = 0; i < D; i++) { for (j = i + 1; j < D; j++) { a = s * gauss(); Yr[i * D + j] = a; Yr[j * D + i] = -a; } }
      } else if (beta === 2) {
        for (i = 0; i < D; i++) {
          Yi[i * D + i] = Math.SQRT2 * s * gauss();
          for (j = i + 1; j < D; j++) { a = s * gauss(); b = s * gauss(); Yr[i * D + j] = a; Yi[i * D + j] = b; Yr[j * D + i] = -a; Yi[j * D + i] = b; }
        }
      } else {
        var n = D / 2;
        var put = function (I, J, Mr, Mi) { // block at (I,J) and -M^dagger at (J,I)
          for (var p = 0; p < 2; p++) {
            for (var q = 0; q < 2; q++) {
              Yr[(2 * I + p) * D + 2 * J + q] = Mr[p][q]; Yi[(2 * I + p) * D + 2 * J + q] = Mi[p][q];
              if (I !== J) { Yr[(2 * J + q) * D + 2 * I + p] = -Mr[p][q]; Yi[(2 * J + q) * D + 2 * I + p] = Mi[p][q]; }
            }
          }
        };
        for (i = 0; i < n; i++) {
          b = Math.SQRT2 * s * gauss(); c = Math.SQRT2 * s * gauss(); d = Math.SQRT2 * s * gauss();
          put(i, i, [[0, c], [-c, 0]], [[b, d], [d, -b]]);
          for (j = i + 1; j < n; j++) {
            a = s * gauss(); b = s * gauss(); c = s * gauss(); d = s * gauss();
            put(i, j, [[a, c], [-c, a]], [[b, d], [d, -b]]);
          }
        }
      }
    }
    function matvec(D, xr, xi, yr, yi) {
      for (var i = 0; i < D; i++) {
        var sr = 0, si = 0, o = i * D;
        for (var j = 0; j < D; j++) { var a = Yr[o + j], b = Yi[o + j]; if (a === 0 && b === 0) { continue; } sr += a * xr[j] - b * xi[j]; si += a * xi[j] + b * xr[j]; }
        yr[i] = sr; yi[i] = si;
      }
    }
    function applyE(D, xr, xi) {
      matvec(D, xr, xi, tr, ti); matvec(D, tr, ti, ur, ui);
      for (var i = 0; i < D; i++) { xr[i] += tr[i] + 0.5 * ur[i]; xi[i] += ti[i] + 0.5 * ui[i]; }
    }
    function step() {
      var D = dim(), s = Math.sqrt(dt);
      for (var k = 0; k < K; k++) {
        var T = traj[k];
        genY(D, s);
        var f0r = T.Fr.subarray(0, D), f0i = T.Fi.subarray(0, D), f1r = T.Fr.subarray(D, 2 * D), f1i = T.Fi.subarray(D, 2 * D);
        applyE(D, f0r, f0i); applyE(D, f1r, f1i);
        var i, n0 = 0;
        for (i = 0; i < D; i++) { n0 += f0r[i] * f0r[i] + f0i[i] * f0i[i]; }
        n0 = 1 / Math.sqrt(n0);
        for (i = 0; i < D; i++) { f0r[i] *= n0; f0i[i] *= n0; }
        var gr = 0, gi = 0;
        for (i = 0; i < D; i++) { gr += f0r[i] * f1r[i] + f0i[i] * f1i[i]; gi += f0r[i] * f1i[i] - f0i[i] * f1r[i]; }
        var n1 = 0;
        for (i = 0; i < D; i++) { f1r[i] -= gr * f0r[i] - gi * f0i[i]; f1i[i] -= gr * f0i[i] + gi * f0r[i]; n1 += f1r[i] * f1r[i] + f1i[i] * f1i[i]; }
        n1 = 1 / Math.sqrt(n1);
        for (i = 0; i < D; i++) { f1r[i] *= n1; f1i[i] *= n1; }
        var a0r = 0, a0i = 0, a1r = 0, a1i = 0;
        for (i = 0; i < D; i++) {
          a0r += f0r[i] * T.pr[i] + f0i[i] * T.pi[i]; a0i += f0r[i] * T.pi[i] - f0i[i] * T.pr[i];
          a1r += f1r[i] * T.pr[i] + f1i[i] * T.pi[i]; a1i += f1r[i] * T.pi[i] - f1i[i] * T.pr[i];
        }
        var np = 0;
        for (i = 0; i < D; i++) {
          T.pr[i] = a0r * f0r[i] - a0i * f0i[i] + a1r * f1r[i] - a1i * f1i[i];
          T.pi[i] = a0r * f0i[i] + a0i * f0r[i] + a1r * f1i[i] + a1i * f1r[i];
          np += T.pr[i] * T.pr[i] + T.pi[i] * T.pi[i];
        }
        np = 1 / Math.sqrt(np);
        for (i = 0; i < D; i++) { T.pr[i] *= np; T.pi[i] *= np; }
        T.r = bloch(T.pr, T.pi);
      }
      t += dt;
    }
    function mean() {
      var m = [0, 0, 0];
      traj.forEach(function (T) { m[0] += T.r[0]; m[1] += T.r[1]; m[2] += T.r[2]; });
      return [m[0] / K, m[1] / K, m[2] / K];
    }
    function proj(v) { var w = ap3(R, v); return [C + Rb * w[0], C - Rb * w[1], w[2]]; }
    function greatCircle(n, col) {
      var u = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
      var d = u[0] * n[0] + u[1] * n[1] + u[2] * n[2];
      u = [u[0] - d * n[0], u[1] - d * n[1], u[2] - d * n[2]];
      var l = Math.hypot(u[0], u[1], u[2]); u = [u[0] / l, u[1] / l, u[2] / l];
      var v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
      var prev = null;
      for (var k = 0; k <= 96; k++) {
        var th = 2 * Math.PI * k / 96, p = proj([Math.cos(th) * u[0] + Math.sin(th) * v[0], Math.cos(th) * u[1] + Math.sin(th) * v[1], Math.cos(th) * u[2] + Math.sin(th) * v[2]]);
        if (prev) {
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(p[0], p[1]);
          ctx.strokeStyle = col; ctx.globalAlpha = p[2] > 0 ? 0.75 : 0.22; ctx.lineWidth = p[2] > 0 ? 1.1 : 0.8; ctx.stroke();
        }
        prev = p;
      }
      ctx.globalAlpha = 1;
    }
    function arrow(v, col, w, dash) {
      var p = proj(v);
      ctx.beginPath(); ctx.moveTo(C, C); ctx.lineTo(p[0], p[1]);
      ctx.setLineDash(dash || []); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); ctx.setLineDash([]);
      var dx = p[0] - C, dy = p[1] - C, L = Math.hypot(dx, dy);
      if (L > 8) {
        var ux = dx / L, uy = dy / L;
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] - 9 * ux + 4.5 * uy, p[1] - 9 * uy - 4.5 * ux); ctx.lineTo(p[0] - 9 * ux - 4.5 * uy, p[1] - 9 * uy + 4.5 * ux); ctx.closePath();
        ctx.fillStyle = col; ctx.fill();
      }
    }
    function drawBall() {
      ctx.clearRect(0, 0, 320, 320);
      var g = ctx.createRadialGradient(C - 45, C - 50, 8, C, C, Rb);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.65, '#edf1f6'); g.addColorStop(1, '#d4dde9');
      ctx.beginPath(); ctx.arc(C, C, Rb, 0, 2 * Math.PI); ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = 1; ctx.strokeStyle = '#b9c6d6'; ctx.stroke();
      greatCircle([0, 0, 1], '#9fb0c4'); greatCircle([1, 0, 0], '#c3cedb'); greatCircle([0, 1, 0], '#c3cedb');
      ctx.font = 'italic 12px Georgia, serif'; ctx.fillStyle = INK;
      var pz = proj([0, 0, 1.12]), mz = proj([0, 0, -1.12]);
      ctx.fillText('|0⟩', pz[0] - 8, pz[1] + 4); ctx.fillText('|1⟩', mz[0] - 8, mz[1] + 4);
      var pts = traj.slice(0, SHOW).map(function (T) { return proj(T.r); }).sort(function (a, b) { return a[2] - b[2]; });
      pts.forEach(function (p) {
        ctx.beginPath(); ctx.arc(p[0], p[1], 2.4 + 0.9 * p[2], 0, 2 * Math.PI);
        ctx.fillStyle = BLUE; ctx.globalAlpha = 0.35 + 0.3 * (p[2] + 1) / 2; ctx.fill();
      });
      ctx.globalAlpha = 1;
      arrow(r0, NAVY, 1.4, [4, 3]);
      var e = Math.exp(-lam * t), law = proj([r0[0] * e, r0[1] * e, r0[2] * e]);
      ctx.beginPath(); ctx.arc(law[0], law[1], 7, 0, 2 * Math.PI); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.stroke();
      arrow(mean(), GOLD, 2.6);
    }
    function drawPlot() {
      var w = 340, h = 150, L = 40, Rr = 10, Tt = 10, B = 26, ymin = -3.5;
      pc.clearRect(0, 0, w, h);
      function X(x) { return L + x / TMAX * (w - L - Rr); }
      function Y(y) { return Tt + (0 - y) / (0 - ymin) * (h - Tt - B); }
      pc.strokeStyle = '#dde2e8'; pc.lineWidth = 1; pc.font = '10px sans-serif'; pc.fillStyle = MUTED;
      for (var k = 0; k >= ymin; k--) { pc.beginPath(); pc.moveTo(L, Y(k)); pc.lineTo(w - Rr, Y(k)); pc.stroke(); pc.fillText(k === 0 ? '1' : 'e' + (k === -1 ? '⁻¹' : k === -2 ? '⁻²' : '⁻³'), 8, Y(k) + 3); }
      for (var x = 0; x <= TMAX; x++) { pc.fillText(String(x), X(x) - 3, h - B + 13); }
      pc.fillText('β(N − m) t', w / 2 - 22, h - 3);
      pc.beginPath(); pc.moveTo(X(0), Y(0)); pc.lineTo(X(TMAX), Y(-TMAX)); pc.strokeStyle = GOLD; pc.lineWidth = 1.8; pc.stroke();
      pc.fillStyle = NAVY;
      var sx = 0, sy = 0, sxx = 0, sxy = 0, n = 0;
      series.forEach(function (p) {
        if (p[1] > Math.exp(ymin)) {
          var ly = Math.log(p[1]);
          pc.beginPath(); pc.arc(X(p[0]), Y(ly), 2, 0, 2 * Math.PI); pc.fill();
          if (p[1] > 0.12 && p[0] > 0) { sx += p[0]; sy += ly; sxx += p[0] * p[0]; sxy += p[0] * ly; n++; }
        }
      });
      if (n > 5) {
        var slope = (n * sxy - sx * sy) / (n * sxx - sx * sx);
        fitEl.textContent = 'Measured from ' + K + ' runs: ' + (-slope * lam).toFixed(2);
      }
      pc.fillStyle = MUTED; pc.fillText('mean ⟨r, r₀⟩ (log scale)', L + 6, Tt + 10);
    }
    var pend = false;
    function render() { if (pend) { return; } pend = true; requestAnimationFrame(function () { pend = false; drawBall(); drawPlot(); }); }
    var live = false;
    function loop() {
      if (running && lam * t < TMAX) {
        for (var k = 0; k < 3; k++) {
          step();
          if (Math.round(t / dt) % 3 === 0) { var m = mean(); series.push([lam * t, m[0] * r0[0] + m[1] * r0[1] + m[2] * r0[2]]); }
        }
        drawBall(); drawPlot();
      }
      requestAnimationFrame(loop);
    }
    var drag = null;
    S.cv.addEventListener('pointerdown', function (e) { drag = S.pos(e); S.cv.setPointerCapture(e.pointerId); });
    S.cv.addEventListener('pointermove', function (e) {
      if (!drag) { return; }
      var p = S.pos(e), dx = p[0] - drag[0], dy = p[1] - drag[1]; drag = p;
      R = mul3(rot3([0, 1, 0], dx * 0.01), mul3(rot3([1, 0, 0], dy * 0.01), R)); render();
    });
    S.cv.addEventListener('pointerup', function () { drag = null; });
    S.cv.addEventListener('keydown', function (e) {
      var a = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
      if (!a) { return; }
      e.preventDefault(); R = mul3(rot3([0, 1, 0], a[0] * 0.01), mul3(rot3([1, 0, 0], a[1] * 0.01), R)); render();
    });
    document.querySelectorAll('input[name="holo-beta"]').forEach(function (el) {
      el.addEventListener('change', function () {
        beta = +el.value;
        if (beta === 4) { Nin.min = 2; Nin.max = 5; } else { Nin.min = 3; Nin.max = beta === 1 ? 8 : 7; }
        N = Math.max(+Nin.min, Math.min(+Nin.max, +Nin.value)); Nin.value = N;
        reset(); render();
      });
    });
    Nin.addEventListener('input', function () { N = +Nin.value; reset(); render(); });
    button('holo-run', function () { running = !running; runB.textContent = running ? 'Pause' : 'Run'; });
    button('holo-reset', function () { c0 = newState(); reset(); running = true; runB.textContent = 'Pause'; render(); });
    reset(); render();
    onVisible(S.cv, function () { if (!live) { live = true; loop(); } });
  })();

  /* ================= Elliptic curve ================= */
  (function () {
    var S = setup('ell-canvas', 300, 250);
    if (!S) { return; }
    var ctx = S.ctx, W = 300, H = 250, X0 = -2.6, X1 = 3.0, Y0 = -3.4, Y1 = 3.4;
    var aIn = $('ell-a'), bIn = $('ell-b'), read = $('ell-read');
    var a = -1, b = 0, curves = [], P = null, Q = null;
    function sx(x) { return (x - X0) / (X1 - X0) * W; }
    function sy(y) { return (Y1 - y) / (Y1 - Y0) * H; }
    function f(x) { return x * x * x + a * x + b; }
    function root(lo, hi) { for (var k = 0; k < 60; k++) { var m = (lo + hi) / 2; if ((f(lo) < 0) === (f(m) < 0)) { lo = m; } else { hi = m; } } return (lo + hi) / 2; }
    function build() {
      curves = [];
      var xs = [], n = 2000, lo = X0 - 1, hi = X1 + 0.3, k;
      for (k = 0; k <= n; k++) { xs.push(lo + (hi - lo) * k / n); }
      var runs = [], start = null;
      for (k = 0; k <= n; k++) {
        var pos = f(xs[k]) >= 0;
        if (pos && start === null) { start = k === 0 ? xs[0] : root(xs[k - 1], xs[k]); }
        if (!pos && start !== null) { runs.push([start, root(xs[k - 1], xs[k]), true]); start = null; }
      }
      if (start !== null) { runs.push([start, hi, false]); }
      runs.forEach(function (r) {
        var up = [], m = 500;
        for (var j = 0; j <= m; j++) {
          var s = j / m, x = r[2] ? r[0] + (r[1] - r[0]) * (1 - Math.cos(Math.PI * s)) / 2 : r[0] + (r[1] - r[0]) * s * s;
          up.push([x, Math.sqrt(Math.max(0, f(x)))]);
        }
        var pts = up.concat(up.slice().reverse().map(function (p) { return [p[0], -p[1]]; }));
        curves.push({ pts: pts, closed: r[2] });
      });
    }
    function snap(x, y) {
      var best = null, bd = Infinity;
      curves.forEach(function (c) { c.pts.forEach(function (p) { var d = Math.pow(sx(p[0]) - sx(x), 2) + Math.pow(sy(p[1]) - sy(y), 2); if (d < bd) { bd = d; best = p; } }); });
      return best ? [best[0], best[1]] : null;
    }
    function add(p, q) {
      if (!p) { return q; } if (!q) { return p; }
      var l;
      if (Math.abs(p[0] - q[0]) < 1e-9) {
        if (Math.abs(p[1] + q[1]) < 1e-9) { return null; }
        l = (3 * p[0] * p[0] + a) / (2 * p[1]);
      } else { l = (q[1] - p[1]) / (q[0] - p[0]); }
      var x3 = l * l - p[0] - q[0];
      return [x3, l * (p[0] - x3) - p[1]];
    }
    function dot(p, col, r, hollow) {
      ctx.beginPath(); ctx.arc(sx(p[0]), sy(p[1]), r, 0, 2 * Math.PI);
      if (hollow) { ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = col; ctx.stroke(); } else { ctx.fillStyle = col; ctx.fill(); }
    }
    function label(p, s, col) {
      var x = sx(p[0]) + 8, y = sy(p[1]) - 7;
      ctx.font = 'italic 13px Georgia, serif'; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y);
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#fbfcfd'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#e6eaf0'; ctx.lineWidth = 1;
      for (var gx = Math.ceil(X0); gx <= X1; gx++) { ctx.beginPath(); ctx.moveTo(sx(gx), 0); ctx.lineTo(sx(gx), H); ctx.stroke(); }
      for (var gy = Math.ceil(Y0); gy <= Y1; gy++) { ctx.beginPath(); ctx.moveTo(0, sy(gy)); ctx.lineTo(W, sy(gy)); ctx.stroke(); }
      ctx.strokeStyle = '#b9c4d1'; ctx.beginPath(); ctx.moveTo(sx(0), 0); ctx.lineTo(sx(0), H); ctx.moveTo(0, sy(0)); ctx.lineTo(W, sy(0)); ctx.stroke();
      curves.forEach(function (c) {
        ctx.beginPath(); c.pts.forEach(function (p, i) { ctx[i ? 'lineTo' : 'moveTo'](sx(p[0]), sy(p[1])); });
        if (c.closed) { ctx.closePath(); ctx.fillStyle = 'rgba(23,56,92,0.07)'; ctx.fill(); }
        ctx.strokeStyle = NAVY; ctx.lineWidth = 2.4; ctx.stroke();
      });
      var Dsc = -16 * (4 * a * a * a + 27 * b * b), txt = '<em>y</em>² = <em>x</em>³ ' + (a < 0 ? '− ' : '+ ') + Math.abs(a).toFixed(2) + '<em>x</em> ' + (b < 0 ? '− ' : '+ ') + Math.abs(b).toFixed(2) + ' &middot; &Delta; = ' + num(Dsc, 2);
      if (Math.abs(Dsc) < 1e-6) { read.innerHTML = txt + ' &middot; singular: a node or a cusp, not an elliptic curve'; }
      if (P && Q) {
        var S3 = add(P, Q);
        if (S3) {
          var l = Math.abs(P[0] - Q[0]) < 1e-9 ? (3 * P[0] * P[0] + a) / (2 * P[1]) : (Q[1] - P[1]) / (Q[0] - P[0]);
          ctx.beginPath(); ctx.moveTo(sx(X0), sy(P[1] + l * (X0 - P[0]))); ctx.lineTo(sx(X1), sy(P[1] + l * (X1 - P[0])));
          ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.stroke();
          var third = [S3[0], -S3[1]];
          ctx.beginPath(); ctx.moveTo(sx(third[0]), sy(third[1])); ctx.lineTo(sx(S3[0]), sy(S3[1]));
          ctx.setLineDash([4, 3]); ctx.strokeStyle = RED; ctx.lineWidth = 1.3; ctx.stroke(); ctx.setLineDash([]);
          dot(third, GOLD, 4.5, true); label(third, '−(P+Q)', GOLD);
          dot(S3, RED, 5.5); label(S3, 'P+Q', RED);
          if (Math.abs(Dsc) >= 1e-6) { read.innerHTML = txt + '<br><em>P</em> + <em>Q</em> = (' + num(S3[0], 3) + ', ' + num(S3[1], 3) + ')' + (Math.abs(P[0] - Q[0]) < 1e-9 ? ' (tangent: 2<em>P</em>)' : ''); }
        } else {
          ctx.beginPath(); ctx.moveTo(sx(P[0]), 0); ctx.lineTo(sx(P[0]), H); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.stroke();
          if (Math.abs(Dsc) >= 1e-6) { read.innerHTML = txt + '<br><em>Q</em> = &minus;<em>P</em>: the line is vertical and <em>P</em> + <em>Q</em> = <em>O</em>, the point at infinity'; }
        }
      }
      if (P) { dot(P, INK, 5.5); label(P, 'P', INK); }
      if (Q) { dot(Q, INK, 5.5); label(Q, 'Q', INK); }
    }
    function resnap() { if (P) { P = snap(P[0], P[1]); } if (Q) { Q = snap(Q[0], Q[1]); } }
    var target = null;
    S.cv.addEventListener('pointerdown', function (e) {
      var p = S.pos(e), x = X0 + p[0] / W * (X1 - X0), y = Y1 - p[1] / H * (Y1 - Y0);
      var dP = P ? Math.hypot(sx(P[0]) - p[0], sy(P[1]) - p[1]) : Infinity, dQ = Q ? Math.hypot(sx(Q[0]) - p[0], sy(Q[1]) - p[1]) : Infinity;
      target = dP <= dQ ? 'P' : 'Q';
      var s = snap(x, y); if (target === 'P') { P = s; } else { Q = s; }
      S.cv.setPointerCapture(e.pointerId); draw();
    });
    S.cv.addEventListener('pointermove', function (e) {
      if (!target) { return; }
      var p = S.pos(e), s = snap(X0 + p[0] / W * (X1 - X0), Y1 - p[1] / H * (Y1 - Y0));
      if (target === 'P') { P = s; } else { Q = s; } draw();
    });
    S.cv.addEventListener('pointerup', function () { target = null; });
    function params() { a = +aIn.value; b = +bIn.value; build(); resnap(); draw(); }
    aIn.addEventListener('input', params); bIn.addEventListener('input', params);
    build(); P = snap(-0.8, 0.54); Q = snap(1.6, 1.58); draw();
  })();

  /* ================= Riemann zeta ================= */
  (function () {
    var S = setup('zeta-canvas', 300, 300);
    if (!S) { return; }
    var ctx = S.ctx, W = 300, H = 300, read = $('zeta-read');
    var view0 = { cx: 0.5, cy: 17, w: 15, h: 42 }, view = { cx: view0.cx, cy: view0.cy, w: view0.w, h: view0.h };
    var NT = 72, dk = [], LN = [];
    (function () {
      var n = NT, term = 1 / n, sum = term; dk.push(n * sum);
      for (var i = 1; i <= n; i++) { term *= (n + i - 1) * (n - i + 1) * 4 / ((2 * i - 1) * (2 * i)); sum += term; dk.push(n * sum); }
      for (var k = 0; k <= n; k++) { LN.push(Math.log(k + 1)); }
    })();
    function eta(s, t) {
      var sr = 0, si = 0, dn = dk[NT];
      for (var k = 0; k < NT; k++) {
        var m = Math.exp(-s * LN[k]) * (dk[k] - dn) * (k % 2 ? -1 : 1), ang = -t * LN[k];
        sr += m * Math.cos(ang); si += m * Math.sin(ang);
      }
      return [-sr / dn, -si / dn];
    }
    function cmul(a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; }
    function cdiv(a, b) { var d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }
    function clog(a) { return [Math.log(Math.hypot(a[0], a[1])), Math.atan2(a[1], a[0])]; }
    var LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    function lgamma(z) { // Re z >= 0.5
      var x = [LG[0], 0], zz = [z[0] - 1, z[1]];
      for (var i = 1; i < 9; i++) { var q = cdiv([LG[i], 0], [zz[0] + i, zz[1]]); x[0] += q[0]; x[1] += q[1]; }
      var tt = [zz[0] + 7.5, zz[1]], lt = clog(tt), lx = clog(x);
      var a = cmul([zz[0] + 0.5, zz[1]], lt);
      return [0.5 * Math.log(2 * Math.PI) + a[0] - tt[0] + lx[0], a[1] - tt[1] + lx[1]];
    }
    function zetaR(s, t) { // s >= 0.5
      var e = eta(s, t), m = Math.exp((1 - s) * Math.LN2), d = [1 - m * Math.cos(-t * Math.LN2), -m * Math.sin(-t * Math.LN2)];
      return cdiv(e, d);
    }
    function zeta(s, t) {
      if (s >= 0.5) { return zetaR(s, t); }
      var z1 = zetaR(1 - s, -t), lg = lgamma([1 - s, -t]);
      var L = [s * Math.LN2 + (s - 1) * Math.log(Math.PI) + lg[0], t * Math.LN2 + t * Math.log(Math.PI) + lg[1]];
      var ex = Math.exp(L[0]), pre = [ex * Math.cos(L[1]), ex * Math.sin(L[1])];
      var x = Math.PI * s / 2, y = Math.PI * t / 2, sn = [Math.sin(x) * Math.cosh(y), Math.cos(x) * Math.sinh(y)];
      return cmul(cmul(pre, sn), z1);
    }
    var img = document.createElement('canvas'); img.width = W; img.height = H;
    var ictx = img.getContext('2d'), data = ictx.createImageData(W, H), job = 0, imgView = null;
    function color(z) {
      var m = Math.hypot(z[0], z[1]);
      if (!isFinite(m) || m > 1e8) { return [255, 255, 255]; }
      var h = (Math.atan2(z[1], z[0]) / (2 * Math.PI) + 1) % 1, lm = Math.log(m) / Math.LN2, fr = lm - Math.floor(lm);
      var l = 0.34 + 0.30 * Math.atan(Math.log(m + 1e-300) / 2) / Math.PI * 2 * 0.5 + 0.17 + 0.12 * fr;
      return hsl2rgb(h, 0.68, Math.max(0.12, Math.min(0.9, l)));
    }
    function sOf(px, py, v) { return [v.cx + (px - W / 2) * v.w / W, v.cy - (py - H / 2) * v.h / H]; }
    function renderImage() {
      var my = ++job, v = { cx: view.cx, cy: view.cy, w: view.w, h: view.h };
      var row = 0, coarse = 4;
      function chunk() {
        if (my !== job) { return; }
        var t0 = performance.now();
        if (coarse) {
          for (var y = 0; y < H; y += coarse) {
            for (var x = 0; x < W; x += coarse) {
              var s = sOf(x + coarse / 2, y + coarse / 2, v), c = color(zeta(s[0], s[1]));
              for (var dy = 0; dy < coarse && y + dy < H; dy++) { for (var dx = 0; dx < coarse && x + dx < W; dx++) { var o = 4 * ((y + dy) * W + x + dx); data.data[o] = c[0]; data.data[o + 1] = c[1]; data.data[o + 2] = c[2]; data.data[o + 3] = 255; } }
            }
          }
          coarse = 0; ictx.putImageData(data, 0, 0); imgView = v; draw(); requestAnimationFrame(chunk); return;
        }
        while (row < H && performance.now() - t0 < 14) {
          for (var x2 = 0; x2 < W; x2++) {
            var s2 = sOf(x2 + 0.5, row + 0.5, v), c2 = color(zeta(s2[0], s2[1])), o2 = 4 * (row * W + x2);
            data.data[o2] = c2[0]; data.data[o2 + 1] = c2[1]; data.data[o2 + 2] = c2[2]; data.data[o2 + 3] = 255;
          }
          row++;
        }
        ictx.putImageData(data, 0, 0); draw();
        if (row < H) { requestAnimationFrame(chunk); }
      }
      chunk();
    }
    var ZEROS = [14.134725, 21.022040, 25.010858, 30.424876, 32.935062, 37.586178, 40.918719, 43.327073, 48.005151, 49.773832, 52.970321, 56.446248];
    var hover = null, drag = null, shift = [0, 0];
    function px(s, t) { return [W / 2 + (s - view.cx) * W / view.w, H / 2 - (t - view.cy) * H / view.h]; }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      if (imgView) {
        var kx = imgView.w / view.w, ky = imgView.h / view.h, o = px(imgView.cx, imgView.cy);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(img, o[0] - W * kx / 2 + shift[0], o[1] - H * ky / 2 + shift[1], W * kx, H * ky);
      }
      ctx.save(); ctx.translate(shift[0], shift[1]);
      var a = px(0.5, 0), b = px(0, 0);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.2; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(a[0], 0); ctx.lineTo(a[0], H); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.moveTo(0, b[1]); ctx.lineTo(W, b[1]); ctx.moveTo(b[0], 0); ctx.lineTo(b[0], H); ctx.stroke();
      ZEROS.forEach(function (g) { [g, -g].forEach(function (y) { var p = px(0.5, y); ctx.beginPath(); ctx.arc(p[0], p[1], 3.2, 0, 2 * Math.PI); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); }); });
      for (var n = 2; n <= 40; n += 2) { var q = px(-n, 0); ctx.beginPath(); ctx.arc(q[0], q[1], 2.6, 0, 2 * Math.PI); ctx.fillStyle = '#fff'; ctx.fill(); }
      var pole = px(1, 0); ctx.font = 'bold 11px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText('pole', pole[0] + 5, pole[1] - 4);
      ctx.restore();
      if (hover) {
        ctx.beginPath(); ctx.arc(hover[0], hover[1], 5, 0, 2 * Math.PI); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
      }
    }
    function readAt(p) {
      var s = sOf(p[0], p[1], view), z = zeta(s[0], s[1]);
      read.innerHTML = '<em>s</em> = ' + num(s[0], 3) + (s[1] < 0 ? ' − ' : ' + ') + Math.abs(s[1]).toFixed(3) + '<em>i</em> &middot; &zeta;(<em>s</em>) = ' + num(z[0], 4) + (z[1] < 0 ? ' − ' : ' + ') + Math.abs(z[1]).toFixed(4) + '<em>i</em>';
    }
    S.cv.addEventListener('pointerdown', function (e) { drag = S.pos(e); shift = [0, 0]; S.cv.setPointerCapture(e.pointerId); });
    S.cv.addEventListener('pointermove', function (e) {
      var p = S.pos(e);
      if (drag) { shift = [p[0] - drag[0], p[1] - drag[1]]; draw(); return; }
      hover = p; readAt(p); draw();
    });
    S.cv.addEventListener('pointerup', function () {
      if (drag && (Math.abs(shift[0]) + Math.abs(shift[1]) > 2)) {
        view.cx -= shift[0] * view.w / W; view.cy += shift[1] * view.h / H;
        view.cy = Math.max(-60, Math.min(60, view.cy));
        shift = [0, 0]; renderImage();
      }
      drag = null;
    });
    S.cv.addEventListener('pointerleave', function () { hover = null; draw(); });
    function zoom(f) { var h2 = Math.max(0.5, Math.min(90, view.h * f)); view.w *= h2 / view.h; view.h = h2; renderImage(); }
    button('zeta-in', function () { zoom(0.5); });
    button('zeta-out', function () { zoom(2); });
    button('zeta-reset', function () { view = { cx: view0.cx, cy: view0.cy, w: view0.w, h: view0.h }; renderImage(); });
    read.innerHTML = 'White circles: the zeros on the critical line Re <em>s</em> = &frac12; (dashed) and the trivial zeros &minus;2, &minus;4, &hellip;';
    onVisible(S.cv, renderImage);
  })();

  /* ================= GUE eigenvalue repulsion ================= */
  (function () {
    var S = setup('gue-canvas', 300, 210);
    if (!S) { return; }
    var ctx = S.ctx, read = $('gue-read'), beta = 2, raw = [], pairs = [], NB = 64, grid = new Float64Array(NB * NB), live = false;
    var SUR = { 1: [Math.PI / 2, 1, Math.PI / 4], 2: [32 / (Math.PI * Math.PI), 2, 4 / Math.PI], 4: [Math.pow(2, 18) / (729 * Math.pow(Math.PI, 3)), 4, 64 / (9 * Math.PI)] };
    function sample(n) {
      for (var k = 0; k < n; k++) {
        var a = gauss(), d = gauss(), b2 = 0;
        for (var j = 0; j < beta; j++) { var g = gauss() * Math.SQRT1_2; b2 += g * g; }
        var m = (a + d) / 2, r = Math.sqrt((a - d) * (a - d) / 4 + b2), l1 = m - r, l2 = m + r;
        raw.push(2 * r);
        [[l1, l2], [l2, l1]].forEach(function (p) {
          var i = Math.floor((p[0] + 4) / 8 * NB), j2 = Math.floor((p[1] + 4) / 8 * NB);
          if (i >= 0 && i < NB && j2 >= 0 && j2 < NB) { grid[j2 * NB + i]++; }
        });
      }
    }
    function draw() {
      ctx.clearRect(0, 0, 300, 210);
      var L = 8, T = 8, sz = 172, cell = sz / NB, mx = 0, i;
      for (i = 0; i < grid.length; i++) { mx = Math.max(mx, grid[i]); }
      ctx.fillStyle = '#f7f9fb'; ctx.fillRect(L, T, sz, sz);
      for (var y = 0; y < NB; y++) {
        for (var x = 0; x < NB; x++) {
          var v = grid[y * NB + x]; if (!v) { continue; }
          var u = Math.log(1 + v) / Math.log(1 + mx);
          ctx.fillStyle = 'rgba(23,56,92,' + (0.08 + 0.9 * u).toFixed(3) + ')';
          ctx.fillRect(L + x * cell, T + sz - (y + 1) * cell, cell + 0.4, cell + 0.4);
        }
      }
      ctx.strokeStyle = GOLD; ctx.lineWidth = 1.4; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(L, T + sz); ctx.lineTo(L + sz, T); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = '#c3cedb'; ctx.lineWidth = 1; ctx.strokeRect(L, T, sz, sz);
      ctx.fillStyle = MUTED; ctx.font = 'italic 11px Georgia, serif'; ctx.fillText('λ₁', L + sz / 2, T + sz + 14); ctx.fillText('λ₂', 0, T + 10);
      // spacing histogram
      var X0 = 196, Wd = 100, Y0 = T + sz, Hh = 150, nb = 24, smax = 3, h = new Float64Array(nb), mean = 0;
      raw.forEach(function (s) { mean += s; }); mean = raw.length ? mean / raw.length : 1;
      raw.forEach(function (s) { var k = Math.floor(s / mean / smax * nb); if (k < nb) { h[k]++; } });
      var dens = raw.length * smax / nb, top = 1.25;
      ctx.fillStyle = 'rgba(43,94,167,0.35)';
      for (i = 0; i < nb; i++) { var hv = h[i] / dens; ctx.fillRect(X0 + i * Wd / nb, Y0 - hv / top * Hh, Wd / nb - 0.6, hv / top * Hh); }
      var c = SUR[beta];
      ctx.beginPath();
      for (i = 0; i <= 80; i++) { var s = smax * i / 80, p = c[0] * Math.pow(s, c[1]) * Math.exp(-c[2] * s * s); ctx[i ? 'lineTo' : 'moveTo'](X0 + s / smax * Wd, Y0 - p / top * Hh); }
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath();
      for (i = 0; i <= 80; i++) { var s2 = smax * i / 80; ctx[i ? 'lineTo' : 'moveTo'](X0 + s2 / smax * Wd, Y0 - Math.exp(-s2) / top * Hh); }
      ctx.strokeStyle = MUTED; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = '#c3cedb'; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X0 + Wd, Y0); ctx.stroke();
      ctx.fillStyle = MUTED; ctx.font = '10px sans-serif'; ctx.fillText('spacing s', X0 + 28, Y0 + 14);
      ctx.fillText('0', X0 - 2, Y0 + 12); ctx.fillText('3', X0 + Wd - 4, Y0 + 12);
      read.innerHTML = (beta === 1 ? 'GOE' : beta === 2 ? 'GUE' : 'GSE') + ', &beta; = ' + beta + ' &middot; ' + raw.length + ' matrices. Left: the eigenvalue pairs avoid the diagonal; right: the spacing follows <em>p</em>(<em>s</em>) &prop; <em>s</em><sup>&beta;</sup><em>e</em><sup>&minus;<em>c</em><em>s</em>²</sup> (gold), exact for 2&times;2, not the Poisson law <em>e</em><sup>&minus;<em>s</em></sup> (dashed) of independent levels.';
    }
    function clear() { raw = []; grid.fill(0); }
    function loop() { if (raw.length < 40000) { sample(400); draw(); } requestAnimationFrame(loop); }
    document.querySelectorAll('input[name="gue-beta"]').forEach(function (el) { el.addEventListener('change', function () { beta = +el.value; clear(); draw(); }); });
    button('gue-reset', function () { clear(); draw(); });
    draw();
    onVisible(S.cv, function () { if (!live) { live = true; loop(); } });
  })();

  /* ================= Chordal SLE ================= */
  (function () {
    var S = setup('sle-canvas', 300, 210);
    if (!S) { return; }
    var ctx = S.ctx, kIn = $('sle-k'), kv = $('sle-kv'), read = $('sle-read'), pts = [], shown = 0, anim = 0;
    function csqrtUp(re, im) {
      var r = Math.hypot(re, im), a = Math.sqrt(Math.max(0, (r + re) / 2)), b = Math.sqrt(Math.max(0, (r - re) / 2));
      if (im < 0) { b = -b; }
      if (b < 0 || (b === 0 && a < 0)) { a = -a; b = -b; }
      return [a, b];
    }
    function compute() {
      var kappa = +kIn.value, n = 1100, T = 1, dt = T / n, sq = 2 * Math.sqrt(dt), U = new Float64Array(n + 1), B = 0;
      for (var k = 1; k <= n; k++) { B += gauss() * Math.sqrt(dt); U[k] = Math.sqrt(kappa) * B; }
      pts = [[0, 0]];
      for (var m = 1; m <= n; m++) {
        var zr = U[m], zi = sq;
        for (var j = m - 1; j >= 1; j--) {
          var dr = zr - U[j], di = zi, w = csqrtUp(dr * dr - di * di - 4 * dt, 2 * dr * di);
          zr = U[j] + w[0]; zi = w[1];
        }
        pts.push([zr, zi]);
      }
      shown = 0; describe(kappa);
    }
    function describe(k) {
      var name = '';
      [[2, 'loop-erased random walk'], [8 / 3, 'self-avoiding walk (conjectured)'], [3, 'Ising interfaces'], [4, 'level lines of the Gaussian free field'], [6, 'percolation interfaces'], [8, 'uniform spanning tree Peano curve']].forEach(function (p) { if (Math.abs(k - p[0]) < 0.05) { name = ' &middot; the scaling limit of ' + p[1]; } });
      read.innerHTML = '&kappa; = ' + k.toFixed(2) + ': ' + (k <= 4 ? 'a simple curve' : k < 8 ? 'a curve touching itself and the boundary, swallowing regions' : 'a space-filling curve') +
        ', of dimension ' + Math.min(2, 1 + k / 8).toFixed(3) + name + '.';
    }
    function draw() {
      ctx.clearRect(0, 0, 300, 210);
      var minx = -0.5, maxx = 0.5, maxy = 0.5, i;
      for (i = 0; i < pts.length; i++) { minx = Math.min(minx, pts[i][0]); maxx = Math.max(maxx, pts[i][0]); maxy = Math.max(maxy, pts[i][1]); }
      var half = Math.max(-minx, maxx), sc = Math.min(140 / half, 186 / maxy), cx = 150, by = 200;
      ctx.fillStyle = '#fbfcfd'; ctx.fillRect(0, 0, 300, 210);
      ctx.strokeStyle = '#b9c4d1'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, by); ctx.lineTo(300, by); ctx.stroke();
      ctx.fillStyle = 'rgba(23,56,92,0.04)'; ctx.fillRect(0, 0, 300, by);
      var n = Math.min(shown, pts.length - 1);
      for (i = 1; i <= n; i++) {
        var u = i / (pts.length - 1);
        ctx.beginPath(); ctx.moveTo(cx + pts[i - 1][0] * sc, by - pts[i - 1][1] * sc); ctx.lineTo(cx + pts[i][0] * sc, by - pts[i][1] * sc);
        ctx.strokeStyle = 'rgb(' + Math.round(23 + u * (166 - 23)) + ',' + Math.round(56 + u * (134 - 56)) + ',' + Math.round(92 + u * (63 - 92)) + ')';
        ctx.lineWidth = 1.3; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(cx, by, 3, 0, 2 * Math.PI); ctx.fillStyle = INK; ctx.fill();
    }
    function play() {
      cancelAnimationFrame(anim);
      (function stepA() { shown += 30; draw(); if (shown < pts.length) { anim = requestAnimationFrame(stepA); } })();
    }
    kIn.addEventListener('input', function () { kv.textContent = (+kIn.value).toFixed(1); describe(+kIn.value); });
    kIn.addEventListener('change', function () { compute(); play(); });
    button('sle-new', function () { compute(); play(); });
    kv.textContent = (+kIn.value).toFixed(1);
    compute(); shown = pts.length; draw();
    onVisible(S.cv, function () { shown = 0; play(); });
  })();

  /* ================= Stable lamination ================= */
  (function () {
    var S = setup('lam-canvas', 280, 280);
    if (!S) { return; }
    var ctx = S.ctx, aIn = $('lam-a'), av = $('lam-av'), read = $('lam-read'), tree = null;
    function sampler(alpha) {
      var Kmax = 6000, p = new Float64Array(Kmax + 1), k;
      if (alpha >= 1.995) { for (k = 0; k <= Kmax; k++) { p[k] = Math.pow(0.5, k + 1); } }
      else {
        var z = 0, z1 = 0;
        for (k = 1; k <= Kmax; k++) { z += Math.pow(k, -alpha); z1 += Math.pow(k, -1 - alpha); }
        for (k = 1; k <= Kmax; k++) { p[k] = Math.pow(k, -1 - alpha) / z; }
        p[0] = 1 - z1 / z;
      }
      var cdf = new Float64Array(Kmax + 1), acc = 0;
      for (k = 0; k <= Kmax; k++) { acc += p[k]; cdf[k] = acc; }
      return function () {
        var u = Math.random() * acc, lo = 0, hi = Kmax;
        while (lo < hi) { var m = (lo + hi) >> 1; if (cdf[m] < u) { lo = m + 1; } else { hi = m; } }
        return lo;
      };
    }
    function generate() {
      var alpha = +aIn.value, draw1 = sampler(alpha), nmin = 900, nmax = 7000, xi;
      for (var tries = 0; tries < 20000; tries++) {
        var seq = [], s = 1;
        while (s > 0 && seq.length <= nmax) { xi = draw1(); seq.push(xi); s += xi - 1; }
        if (s === 0 && seq.length >= nmin) {
          var n = seq.length, children = [], stack = [0], rem = seq.slice();
          for (var i = 0; i < n; i++) { children.push([]); }
          for (var v = 1; v < n; v++) {
            var par = stack[stack.length - 1];
            children[par].push(v); rem[par]--;
            if (rem[par] === 0) { stack.pop(); }
            if (seq[v] > 0) { stack.push(v); }
          }
          tree = { n: n, children: children }; return;
        }
      }
    }
    function draw() {
      var c = ctx, C = 140, R = 128;
      c.clearRect(0, 0, 280, 280);
      var g = c.createRadialGradient(C, C, 10, C, C, R);
      g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#eef2f7');
      c.beginPath(); c.arc(C, C, R, 0, 2 * Math.PI); c.fillStyle = g; c.fill();
      if (!tree) { return; }
      var n = tree.n, big = 0, bigU = -1;
      function pt(i) { var th = -Math.PI / 2 + 2 * Math.PI * i / n; return [C + R * Math.cos(th), C + R * Math.sin(th)]; }
      tree.children.forEach(function (ch, u) { if (ch.length > big) { big = ch.length; bigU = u; } });
      tree.children.forEach(function (ch, u) {
        if (ch.length < 2) { return; }
        c.beginPath();
        ch.forEach(function (v, j) { var p = pt(v); c[j ? 'lineTo' : 'moveTo'](p[0], p[1]); });
        c.closePath();
        if (u === bigU) { c.fillStyle = 'rgba(166,134,63,0.45)'; c.fill(); }
        else if (ch.length > 2) { var tt = Math.min(1, Math.log(ch.length) / Math.log(big + 1)); c.fillStyle = 'hsla(' + Math.round(212 - 170 * tt) + ',45%,' + Math.round(62 - 14 * tt) + '%,' + (0.18 + 0.4 * tt).toFixed(2) + ')'; c.fill(); }
        c.strokeStyle = u === bigU ? GOLD : 'rgba(23,56,92,0.75)'; c.lineWidth = u === bigU ? 1.4 : 0.7; c.stroke();
      });
      c.beginPath(); c.arc(C, C, R, 0, 2 * Math.PI); c.strokeStyle = NAVY; c.lineWidth = 1.6; c.stroke();
      read.innerHTML = '&alpha; = ' + (+aIn.value).toFixed(2) + ' &middot; a tree with ' + n + ' vertices; its largest face (gold) has ' + big + ' sides. ' +
        (+aIn.value >= 1.995 ? 'With finite variance the faces stay small and the limit is Aldous&rsquo;s Brownian triangulation.' : 'For &alpha; &lt; 2 the vertices of huge degree give macroscopic faces, and the limit is the &alpha;-stable lamination.');
    }
    function regen() { generate(); draw(); }
    aIn.addEventListener('input', function () { av.textContent = (+aIn.value).toFixed(2); });
    aIn.addEventListener('change', regen);
    button('lam-new', regen);
    av.textContent = (+aIn.value).toFixed(2);
    onVisible(S.cv, regen);
  })();

  /* ================= Critical percolation ================= */
  (function () {
    var S = setup('perc-canvas', 300, 176);
    if (!S) { return; }
    var ctx = S.ctx, pIn = $('perc-p'), pv = $('perc-pv'), read = $('perc-read');
    var L = 30, u = new Float64Array(L * L), flip = new Uint8Array(L * L);
    var size = Math.min(292 / (Math.sqrt(3) * (1.5 * L + 0.5)), 224 / (1.5 * L + 0.5));
    var ox = size * Math.sqrt(3) * 0.5 + 3, oy = size + 3;
    var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
    function center(q, r) { return [ox + size * Math.sqrt(3) * (q + r / 2), oy + size * 1.5 * r]; }
    function black(q, r) {
      if (q < 0 || r < 0) { return (q < 0 && r < L) || (r < 0 && q < L) ? true : null; }
      if (q >= L || r >= L) { return false; }
      var i = r * L + q; return (u[i] < +pIn.value) !== !!flip[i];
    }
    function resample() { for (var i = 0; i < L * L; i++) { u[i] = Math.random(); flip[i] = 0; } }
    function hex(c) {
      ctx.beginPath();
      for (var k = 0; k < 6; k++) { var a = Math.PI / 180 * (60 * k - 30); ctx[k ? 'lineTo' : 'moveTo'](c[0] + size * Math.cos(a), c[1] + size * Math.sin(a)); }
      ctx.closePath();
    }
    function draw() {
      ctx.clearRect(0, 0, 300, 176);
      var q, r, inB = new Uint8Array((L + 2) * (L + 2)), inW = new Uint8Array((L + 2) * (L + 2));
      function id(q2, r2) { return (r2 + 1) * (L + 2) + q2 + 1; }
      function inside(q2, r2) { return q2 >= -1 && r2 >= -1 && q2 <= L && r2 <= L; }
      function flood(col, mark) {
        var st = [];
        for (var k = -1; k <= L; k++) {
          [[-1, k], [k, -1], [L, k], [k, L]].forEach(function (c) { if (black(c[0], c[1]) === col && (c[0] < 0 || c[1] < 0 || c[0] >= L || c[1] >= L)) { if (!mark[id(c[0], c[1])]) { mark[id(c[0], c[1])] = 1; st.push(c); } } });
        }
        while (st.length) {
          var c = st.pop();
          DIRS.forEach(function (d) {
            var a = c[0] + d[0], b = c[1] + d[1];
            if (!inside(a, b) || mark[id(a, b)] || black(a, b) !== col) { return; }
            mark[id(a, b)] = 1; st.push([a, b]);
          });
        }
      }
      flood(true, inB); flood(false, inW);
      for (r = 0; r < L; r++) {
        for (q = 0; q < L; q++) {
          var c = center(q, r), bl = black(q, r);
          hex(c);
          ctx.fillStyle = bl ? (inB[id(q, r)] ? '#17385c' : '#4a6687') : (inW[id(q, r)] ? '#f4f6f9' : '#dfe5ec');
          ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.4; ctx.stroke();
        }
      }
      var len = 0;
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.beginPath();
      for (r = -1; r <= L; r++) {
        for (q = -1; q <= L; q++) {
          if (!inB[id(q, r)]) { continue; }
          for (var k2 = 0; k2 < 6; k2++) {
            var a = q + DIRS[k2][0], b = r + DIRS[k2][1];
            if (!inside(a, b) || !inW[id(a, b)]) { continue; }
            if ((q < 0 || r < 0 || q >= L || r >= L) && (a < 0 || b < 0 || a >= L || b >= L)) { continue; }
            var c1 = center(q, r), c2 = center(a, b), mx = (c1[0] + c2[0]) / 2, my = (c1[1] + c2[1]) / 2, dx = c2[0] - c1[0], dy = c2[1] - c1[1], dl = Math.hypot(dx, dy);
            var px2 = -dy / dl * size / 2, py2 = dx / dl * size / 2;
            ctx.moveTo(mx - px2, my - py2); ctx.lineTo(mx + px2, my + py2); len++;
          }
        }
      }
      ctx.stroke(); ctx.lineCap = 'butt';
      read.innerHTML = '<em>p</em> = ' + (+pIn.value).toFixed(2) + ' &middot; the gold interface separates the dark cluster of the left and top sides from the light cluster of the right and bottom sides (' + len + ' edges). At <em>p</em> = &frac12; it converges to SLE<sub>6</sub>, of dimension 7/4. Click a cell to flip it.';
    }
    S.cv.addEventListener('click', function (e) {
      var p = S.pos(e), best = -1, bd = Infinity;
      for (var r = 0; r < L; r++) { for (var q = 0; q < L; q++) { var c = center(q, r), d = Math.hypot(c[0] - p[0], c[1] - p[1]); if (d < bd) { bd = d; best = r * L + q; } } }
      if (bd < size * 1.1) { flip[best] ^= 1; draw(); }
    });
    pIn.addEventListener('input', function () { pv.textContent = (+pIn.value).toFixed(2); draw(); });
    button('perc-new', function () { resample(); draw(); });
    pv.textContent = (+pIn.value).toFixed(2);
    resample(); draw();
  })();

  /* ================= Random planar maps ================= */
  (function () {
    var S = setup('maps-canvas', 600, 330);
    if (!S) { return; }
    var ctx = S.ctx, nIn = $('maps-n'), nv = $('maps-nv'), read = $('maps-read'), percB = $('maps-perc');
    var nbr = [], pos = [], col = [], perc = true, n = 0;
    function build() {
      n = +nIn.value;
      var tris = [], E = new Map(), deg = new Int32Array(n), BIG = 4096;
      function key(a, b) { return a * BIG + b; }
      function addT(t) { var i = tris.length; tris.push(t); E.set(key(t[0], t[1]), i); E.set(key(t[1], t[2]), i); E.set(key(t[2], t[0]), i); return i; }
      function delT(i) { var t = tris[i]; E.delete(key(t[0], t[1])); E.delete(key(t[1], t[2])); E.delete(key(t[2], t[0])); tris[i] = null; }
      function setT(i, t) { tris[i] = t; E.set(key(t[0], t[1]), i); E.set(key(t[1], t[2]), i); E.set(key(t[2], t[0]), i); }
      addT([0, 1, 2]); deg[0] = deg[1] = deg[2] = 2;
      for (var v = 3; v < n; v++) {
        var i = Math.floor(Math.random() * tris.length), t = tris[i];
        delT(i); setT(i, [t[0], t[1], v]); addT([t[1], t[2], v]); addT([t[2], t[0], v]);
        deg[t[0]]++; deg[t[1]]++; deg[t[2]]++; deg[v] = 3;
      }
      for (var f = 0; f < 40 * n; f++) {
        var i1 = Math.floor(Math.random() * tris.length), T1 = tris[i1], s = Math.floor(Math.random() * 3);
        var a = T1[s], b = T1[(s + 1) % 3], c = T1[(s + 2) % 3], i2 = E.get(key(b, a));
        if (i2 === undefined) { continue; }
        var T2 = tris[i2], d = T2[0] + T2[1] + T2[2] - a - b;
        if (c === d || deg[a] <= 3 || deg[b] <= 3 || E.has(key(c, d)) || E.has(key(d, c))) { continue; }
        delT(i1); delT(i2); setT(i1, [a, d, c]); setT(i2, [d, b, c]);
        deg[a]--; deg[b]--; deg[c]++; deg[d]++;
      }
      nbr = []; for (var k = 0; k < n; k++) { nbr.push([]); }
      tris.forEach(function (t) { [[0, 1], [1, 2], [2, 0]].forEach(function (e) { var x = t[e[0]], y = t[e[1]]; if (nbr[x].indexOf(y) < 0) { nbr[x].push(y); nbr[y].push(x); } }); });
      pos = [];
      var C = [300, 200], R0 = 190;
      for (k = 0; k < n; k++) { pos.push([C[0] + (Math.random() - 0.5), C[1] + (Math.random() - 0.5)]); }
      for (k = 0; k < 3; k++) { var th = -Math.PI / 2 + 2 * Math.PI * k / 3; pos[k] = [C[0] + 1.75 * R0 * Math.cos(th), C[1] + R0 * Math.sin(th)]; }
      for (var it = 0; it < 900; it++) {
        for (k = 3; k < n; k++) {
          var sx = 0, sy = 0, nb = nbr[k];
          for (var j = 0; j < nb.length; j++) { sx += pos[nb[j]][0]; sy += pos[nb[j]][1]; }
          pos[k][0] = sx / nb.length; pos[k][1] = sy / nb.length;
        }
      }
      spring();
      col = []; for (k = 0; k < n; k++) { col.push(Math.random() < 0.5 ? 1 : 0); }
    }
    function spring() {
      var k0 = Math.sqrt(560 * 300 / n), temp = 40, it, i, j;
      var dx = new Float64Array(n), dy = new Float64Array(n);
      for (i = 0; i < n; i++) { pos[i][0] += (Math.random() - 0.5) * 2; pos[i][1] += (Math.random() - 0.5) * 2; }
      for (it = 0; it < 260; it++) {
        dx.fill(0); dy.fill(0);
        for (i = 0; i < n; i++) {
          for (j = i + 1; j < n; j++) {
            var ex = pos[i][0] - pos[j][0], ey = pos[i][1] - pos[j][1], d2 = ex * ex + ey * ey + 0.01, f = k0 * k0 / d2;
            dx[i] += ex * f; dy[i] += ey * f; dx[j] -= ex * f; dy[j] -= ey * f;
          }
        }
        for (i = 0; i < n; i++) {
          nbr[i].forEach(function (y) {
            if (y < i) { return; }
            var ex = pos[i][0] - pos[y][0], ey = pos[i][1] - pos[y][1], d = Math.sqrt(ex * ex + ey * ey) + 1e-9, f = d / k0;
            dx[i] -= ex * f; dy[i] -= ey * f; dx[y] += ex * f; dy[y] += ey * f;
          });
        }
        for (i = 0; i < n; i++) {
          var dl = Math.sqrt(dx[i] * dx[i] + dy[i] * dy[i]) + 1e-9, st = Math.min(dl, temp);
          pos[i][0] += dx[i] / dl * st; pos[i][1] += dy[i] / dl * st;
        }
        temp = Math.max(0.5, temp * 0.985);
      }
      var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      pos.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
      var sc = Math.min(570 / (x1 - x0), 300 / (y1 - y0));
      pos.forEach(function (q) { q[0] = 300 + (q[0] - (x0 + x1) / 2) * sc; q[1] = 165 + (q[1] - (y0 + y1) / 2) * sc; });
    }
    function draw() {
      ctx.clearRect(0, 0, 600, 330);
      var comp = new Int32Array(n).fill(-1), sizes = [], best = -1, k;
      if (perc) {
        for (k = 0; k < n; k++) {
          if (!col[k] || comp[k] >= 0) { continue; }
          var id = sizes.length, st = [k], cnt = 0; comp[k] = id;
          while (st.length) { var x = st.pop(); cnt++; nbr[x].forEach(function (y) { if (col[y] && comp[y] < 0) { comp[y] = id; st.push(y); } }); }
          sizes.push(cnt);
        }
        sizes.forEach(function (s, i) { if (best < 0 || s > sizes[best]) { best = i; } });
      }
      ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(23,56,92,0.45)'; ctx.beginPath();
      for (k = 0; k < n; k++) { nbr[k].forEach(function (y) { if (y > k) { ctx.moveTo(pos[k][0], pos[k][1]); ctx.lineTo(pos[y][0], pos[y][1]); } }); }
      ctx.stroke();
      if (perc && best >= 0) {
        ctx.lineWidth = 2; ctx.strokeStyle = GOLD; ctx.beginPath();
        for (k = 0; k < n; k++) { if (comp[k] !== best) { continue; } nbr[k].forEach(function (y) { if (y > k && comp[y] === best) { ctx.moveTo(pos[k][0], pos[k][1]); ctx.lineTo(pos[y][0], pos[y][1]); } }); }
        ctx.stroke();
      }
      for (k = 0; k < n; k++) {
        ctx.beginPath(); ctx.arc(pos[k][0], pos[k][1], perc ? 1.9 : 1.4, 0, 2 * Math.PI);
        ctx.fillStyle = !perc ? NAVY : comp[k] === best && best >= 0 ? GOLD : col[k] ? NAVY : '#ffffff';
        ctx.fill();
        if (perc && !col[k]) { ctx.lineWidth = 0.6; ctx.strokeStyle = NAVY; ctx.stroke(); }
      }
      read.innerHTML = 'A triangulation of the sphere with ' + n + ' vertices, made random by ' + (40 * n) + ' edge flips (the flip chain converges to the uniform triangulation) and drawn by a spring embedding. ' +
        (perc && best >= 0 ? 'Site percolation at <em>p</em> = &frac12;, the critical point on random triangulations: the largest black cluster (gold) has ' + sizes[best] + ' vertices.' : '');
    }
    nIn.addEventListener('input', function () { nv.textContent = nIn.value; });
    nIn.addEventListener('change', function () { build(); draw(); });
    button('maps-new', function () { build(); draw(); });
    button('maps-perc', function () { perc = !perc; percB.textContent = perc ? 'Hide percolation' : 'Show percolation'; draw(); });
    button('maps-recolor', function () { for (var k = 0; k < n; k++) { col[k] = Math.random() < 0.5 ? 1 : 0; } draw(); });
    nv.textContent = nIn.value;
    onVisible(S.cv, function () { build(); draw(); });
  })();

  /* ================= Reproducible principal components (stabPCA) ================= */
  (function () {
    var S = setup('pca-canvas', 600, 250);
    if (!S) { return; }
    var ctx = S.ctx, nIn = $('pca-n'), nv = $('pca-nv'), gIn = $('pca-g'), gv = $('pca-gv'), read = $('pca-read');
    var p = 60, NMAX = 2000, KM = 8, G = null, perm = null;
    function spikes() { var g = +gIn.value, l = new Float64Array(p).fill(1); l[0] = 10; l[1] = 6; l[2] = 4; l[3] = 4 - g; l[4] = 2.6; return l; }
    function fresh() {
      G = new Float64Array(NMAX * p);
      for (var i = 0; i < G.length; i++) { G[i] = gauss(); }
      perm = [];
      for (i = 0; i < NMAX; i++) { perm.push(i); }
      for (i = NMAX - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
    }
    function cov(rows, l) {
      var C = new Float64Array(p * p), mu = new Float64Array(p), m = rows.length, i, a, b, sl = new Float64Array(p);
      for (a = 0; a < p; a++) { sl[a] = Math.sqrt(l[a]); }
      rows.forEach(function (r) { for (var a2 = 0; a2 < p; a2++) { mu[a2] += G[r * p + a2] * sl[a2]; } });
      for (a = 0; a < p; a++) { mu[a] /= m; }
      var x = new Float64Array(p);
      for (i = 0; i < m; i++) {
        var r = rows[i];
        for (a = 0; a < p; a++) { x[a] = G[r * p + a] * sl[a] - mu[a]; }
        for (a = 0; a < p; a++) { var xa = x[a]; if (xa === 0) { continue; } for (b = a; b < p; b++) { C[a * p + b] += xa * x[b]; } }
      }
      for (a = 0; a < p; a++) { for (b = a; b < p; b++) { C[a * p + b] /= (m - 1); C[b * p + a] = C[a * p + b]; } }
      return C;
    }
    function eig(A) {
      var n = p, V = new Float64Array(n * n), k, q, r;
      for (k = 0; k < n; k++) { V[k * n + k] = 1; }
      for (var sweep = 0; sweep < 14; sweep++) {
        var off = 0;
        for (r = 0; r < n; r++) { for (q = r + 1; q < n; q++) { off += A[r * n + q] * A[r * n + q]; } }
        if (off < 1e-20) { break; }
        for (r = 0; r < n - 1; r++) {
          for (q = r + 1; q < n; q++) {
            var apq = A[r * n + q];
            if (Math.abs(apq) < 1e-15) { continue; }
            var th = (A[q * n + q] - A[r * n + r]) / (2 * apq), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
            for (k = 0; k < n; k++) { var akp = A[k * n + r], akq = A[k * n + q]; A[k * n + r] = c * akp - s * akq; A[k * n + q] = s * akp + c * akq; }
            for (k = 0; k < n; k++) { var apk = A[r * n + k], aqk = A[q * n + k]; A[r * n + k] = c * apk - s * aqk; A[q * n + k] = s * apk + c * aqk; }
            for (k = 0; k < n; k++) { var vkp = V[k * n + r], vkq = V[k * n + q]; V[k * n + r] = c * vkp - s * vkq; V[k * n + q] = s * vkp + c * vkq; }
          }
        }
      }
      var idx = []; for (k = 0; k < n; k++) { idx.push(k); }
      idx.sort(function (a, b) { return A[b * n + b] - A[a * n + a]; });
      return { val: idx.map(function (i) { return A[i * n + i]; }), vec: idx.map(function (i) { var v = new Float64Array(n); for (var j = 0; j < n; j++) { v[j] = V[j * n + i]; } return v; }) };
    }
    function analyse() {
      var n = +nIn.value, l = spikes(), all = perm.slice(0, n), h1 = all.slice(0, n >> 1), h2 = all.slice(n >> 1, 2 * (n >> 1));
      var E = eig(cov(all, l)), E1 = eig(cov(h1, l)), E2 = eig(cov(h2, l)), lam = E.val, m = n / 2;
      var edge = Math.pow(1 + Math.sqrt(p / n), 2), sig = lam.filter(function (x) { return x > edge; }).length;
      var A = [], obs = [], mix = [];
      for (var k = 0; k < KM; k++) {
        var s = 0;
        for (var j = 0; j < p; j++) { if (j !== k) { s += lam[k] * lam[j] / (m * Math.pow(lam[k] - lam[j], 2)); } }
        A.push(s);
        var d = 0; for (j = 0; j < p; j++) { d += E1.vec[k][j] * E2.vec[k][j]; }
        obs.push(Math.abs(d));
        if (k > 0) { mix.push(lam[k - 1] * lam[k] / (m * Math.pow(lam[k - 1] - lam[k], 2)) > 0.1); }
      }
      return { n: n, lam: lam, edge: edge, sig: sig, A: A, obs: obs, mix: mix, pop: l };
    }
    function draw(R) {
      ctx.clearRect(0, 0, 600, 250);
      var L = 34, B = 222, T = 18, Wd = 210, top = 12, k;
      ctx.font = '10px sans-serif'; ctx.fillStyle = MUTED;
      for (k = 0; k <= 12; k += 4) { var yy = B - k / top * (B - T); ctx.strokeStyle = '#e6eaf0'; ctx.beginPath(); ctx.moveTo(L, yy); ctx.lineTo(L + Wd, yy); ctx.stroke(); ctx.fillText(String(k), L - 18, yy + 3); }
      var bw = Wd / 12;
      for (k = 0; k < 12; k++) {
        var v = Math.min(top, R.lam[k]), y = B - v / top * (B - T);
        ctx.fillStyle = R.lam[k] > R.edge ? NAVY : '#c3cedb'; ctx.fillRect(L + k * bw + 2, y, bw - 4, B - y);
        var py = B - Math.min(top, R.pop[k]) / top * (B - T);
        ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(L + k * bw + 1, py); ctx.lineTo(L + (k + 1) * bw - 1, py); ctx.stroke();
      }
      var ey = B - R.edge / top * (B - T);
      ctx.strokeStyle = RED; ctx.setLineDash([5, 3]); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(L, ey); ctx.lineTo(L + Wd, ey); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = RED; ctx.fillText('Marchenko–Pastur edge', L + Wd - 118, ey - 4);
      ctx.fillStyle = MUTED; ctx.fillText('sample eigenvalues (bars), population (gold)', L, B + 16);
      // overlaps
      var X0 = 320, W2 = 260, cw = W2 / KM;
      function oy(o) { return B - o * (B - T); }
      [0, 0.5, 0.9, 1].forEach(function (o) { ctx.strokeStyle = o === 0.9 ? GOLD : '#e6eaf0'; ctx.setLineDash(o === 0.9 ? [4, 3] : []); ctx.beginPath(); ctx.moveTo(X0, oy(o)); ctx.lineTo(X0 + W2, oy(o)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = MUTED; ctx.fillText(String(o), X0 - 22, oy(o) + 3); });
      for (k = 1; k < KM; k++) {
        if (R.mix[k - 1]) { ctx.fillStyle = 'rgba(178,58,72,0.10)'; ctx.fillRect(X0 + (k - 1) * cw + 3, T, 2 * cw - 6, B - T); }
      }
      for (k = 0; k < KM; k++) {
        var cx = X0 + (k + 0.5) * cw, pr = Math.max(0, 1 - R.A[k]);
        ctx.beginPath(); ctx.arc(cx, oy(pr), 6, 0, 2 * Math.PI); ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, oy(R.obs[k]), 3.6, 0, 2 * Math.PI); ctx.fillStyle = NAVY; ctx.fill();
        ctx.fillStyle = k < R.sig ? INK : MUTED; ctx.font = (k < R.sig ? 'bold ' : '') + '10px sans-serif'; ctx.fillText(String(k + 1), cx - 3, B + 13);
      }
      ctx.font = '10px sans-serif'; ctx.fillStyle = MUTED; ctx.fillText('split-half overlap: predicted (gold ring), observed (dot)', X0 - 10, T - 6);
      var rep = 0; for (k = 0; k < Math.min(R.sig, KM); k++) { var mixed = (k > 0 && R.mix[k - 1]) || (k < KM - 1 && R.mix[k]); if (1 - R.A[k] >= 0.9 && !mixed) { rep++; } }
      read.innerHTML = '<em>n</em> = ' + R.n + ' observations of <em>p</em> = ' + p + ' variables: <strong>' + R.sig + '</strong> components lie above the Marchenko&ndash;Pastur edge, and <strong>' + rep + '</strong> of them are predicted to be reproducible (overlap &ge; 0.9 between two halves of the sample). ' +
        (R.mix.some(function (x) { return x; }) ? 'Shaded pairs mix: their eigenvalues are too close for <em>n</em>, so each eigenvector changes from one half to the other, while the plane they span is stable. ' : '') +
        'The prediction uses only the spectrum: 1 &minus; &Sigma;<sub><em>l</em>&ne;<em>k</em></sub> &lambda;<sub><em>k</em></sub>&lambda;<sub><em>l</em></sub> / (<em>m</em>(&lambda;<sub><em>k</em></sub> &minus; &lambda;<sub><em>l</em></sub>)&sup2;), <em>m</em> = <em>n</em>/2.';
    }
    var pend = 0;
    function update() { clearTimeout(pend); pend = setTimeout(function () { draw(analyse()); }, 30); }
    nIn.addEventListener('input', function () { nv.textContent = nIn.value; update(); });
    gIn.addEventListener('input', function () { gv.textContent = (+gIn.value).toFixed(2); update(); });
    button('pca-new', function () { fresh(); update(); });
    nv.textContent = nIn.value; gv.textContent = (+gIn.value).toFixed(2);
    onVisible(S.cv, function () { fresh(); update(); });
  })();
})();
