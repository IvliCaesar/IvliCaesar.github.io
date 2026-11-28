/* Gallery for Students: linear algebra, interactive. */
(function () {
  'use strict';
  var NAVY = '#1f4e9c', INK = '#0b1f3a', GOLD = '#e8a317', RED = '#e0475b', GREEN = '#20a36b', BLUE = '#3b82f6', MUTED = '#5b6672';
  var COLS = [RED, BLUE, GREEN];
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  function $(id) { return document.getElementById(id); }
  function setup(id, w, h) {
    var cv = $(id);
    if (!cv || !cv.getContext) { return null; }
    cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR);
    var ctx = cv.getContext('2d');
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    return { cv: cv, ctx: ctx, w: w, h: h, pos: function (e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * w / r.width, (e.clientY - r.top) * h / r.height]; } };
  }
  function button(id, fn) { var b = $(id); if (b) { b.addEventListener('click', fn); } }
  function tm(x, d) { var v = fm(x, d); return v.charAt(0) === '−' ? ' − ' + v.slice(1) : ' + ' + v; }
  function fm(x, d) { var p = Math.pow(10, d === undefined ? 2 : d), r = Math.round(x * p) / p; if (r === 0) { r = 0; } return (r < 0 ? '−' : '') + Math.abs(r); }
  function mul3(A, B) { var M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (var i = 0; i < 3; i++) { for (var j = 0; j < 3; j++) { M[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j]; } } return M; }
  function ap3(A, v) { return [A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2], A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2], A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2]]; }
  function rot3(ax, t) { var x = ax[0], y = ax[1], z = ax[2], c = Math.cos(t), s = Math.sin(t), k = 1 - c; return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sc3(c, a) { return [c * a[0], c * a[1], c * a[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { return Math.sqrt(dot(a, a)); }
  function det3(c1, c2, c3) { return dot(c1, cross(c2, c3)); }

  function arrow(ctx, x0, y0, x1, y1, col, w, head) {
    var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), h = head || 10;
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = w || 2.4; ctx.lineCap = 'round';
    if (L < 1) { return; }
    var ux = dx / L, uy = dy / L, hb = Math.min(h, L * 0.6);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - ux * hb * 0.8, y1 - uy * hb * 0.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - ux * hb + uy * hb * 0.45, y1 - uy * hb - ux * hb * 0.45); ctx.lineTo(x1 - ux * hb - uy * hb * 0.45, y1 - uy * hb + ux * hb * 0.45); ctx.closePath(); ctx.fill();
    ctx.lineCap = 'butt';
  }
  function label(ctx, txt, x, y, col, font) {
    ctx.font = font || 'italic 14px Georgia, serif'; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineJoin = 'round';
    ctx.strokeText(txt, x, y); ctx.fillStyle = col; ctx.fillText(txt, x, y);
  }
  function paper(ctx, W, H) {
    var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f1f5ff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  function grid2(ctx, W, H, O, s, ticks) {
    var k, x0 = Math.floor(-O[0] / s), x1 = Math.ceil((W - O[0]) / s), y0 = Math.floor(-(H - O[1]) / s), y1 = Math.ceil(O[1] / s);
    ctx.lineWidth = 1; ctx.strokeStyle = '#e8edf3';
    for (k = x0; k <= x1; k++) { ctx.beginPath(); ctx.moveTo(O[0] + k * s, 0); ctx.lineTo(O[0] + k * s, H); ctx.stroke(); }
    for (k = y0; k <= y1; k++) { ctx.beginPath(); ctx.moveTo(0, O[1] - k * s); ctx.lineTo(W, O[1] - k * s); ctx.stroke(); }
    ctx.strokeStyle = '#aab7c6'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, O[1]); ctx.lineTo(W, O[1]); ctx.moveTo(O[0], 0); ctx.lineTo(O[0], H); ctx.stroke();
    if (ticks) {
      ctx.fillStyle = '#8a96a3'; ctx.font = '10px sans-serif';
      for (k = x0; k <= x1; k++) { if (k) { ctx.fillText(String(k), O[0] + k * s - 3, O[1] + 12); } }
      for (k = y0; k <= y1; k++) { if (k) { ctx.fillText(String(k), O[0] + 4, O[1] - k * s + 3); } }
    }
  }
  function onVisible(el, fn) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fn(); } });
    io.observe(el);
  }
  /* 3D view with z up, drag to rotate, gentle spin until touched */
  function view3(S, scale, draw, spin) {
    var st = { R: mul3(rot3([1, 0, 0], -Math.PI / 2 + 0.42), rot3([0, 0, 1], -0.72)), touched: false };
    st.proj = function (v) { var w = ap3(st.R, v); return [S.w / 2 + scale * w[0], S.h / 2 - scale * w[1], w[2]]; };
    var drag = null;
    S.cv.addEventListener('pointerdown', function (e) { st.touched = true; drag = S.pos(e); S.cv.setPointerCapture(e.pointerId); });
    S.cv.addEventListener('pointermove', function (e) {
      if (!drag) { return; }
      var p = S.pos(e), dx = p[0] - drag[0], dy = p[1] - drag[1]; drag = p;
      st.R = mul3(rot3([0, 1, 0], dx * 0.011), mul3(rot3([1, 0, 0], dy * 0.011), st.R)); draw();
    });
    S.cv.addEventListener('pointerup', function () { drag = null; });
    if (spin !== false) {
      var idle = function () {
        if (st.touched) { return; }
        if (S.cv.offsetParent !== null) { st.R = mul3(st.R, rot3([0, 0, 1], 0.0035)); draw(); }
        requestAnimationFrame(idle);
      };
      requestAnimationFrame(idle);
    }
    return st;
  }
  function axes3(ctx, st, L) {
    var o = st.proj([0, 0, 0]);
    [[L, 0, 0, 'x'], [0, L, 0, 'y'], [0, 0, L, 'z']].forEach(function (a) {
      var p = st.proj([a[0], a[1], a[2]]), q = st.proj([-a[0] * 0.6, -a[1] * 0.6, -a[2] * 0.6]);
      ctx.strokeStyle = '#c3cedb'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(o[0], o[1]); ctx.stroke();
      arrow(ctx, o[0], o[1], p[0], p[1], '#9aa8b8', 1.3, 7);
      label(ctx, a[3], p[0] + 4, p[1] - 4, '#7b8794', 'italic 12px Georgia, serif');
    });
  }
  function matHTML(cols, colors, fmt) {
    var n = cols[0].length, h = '<span class="mtx" style="--c:' + cols.length + '">';
    for (var i = 0; i < n; i++) { for (var j = 0; j < cols.length; j++) { h += '<span style="color:' + (colors ? colors[j] : INK) + '">' + (fmt ? fmt(cols[j][i]) : fm(cols[j][i])) + '</span>'; } }
    return h + '</span>';
  }

  /* ================= The determinant in the plane ================= */
  (function () {
    var S = setup('det2-canvas', 380, 380);
    if (!S) { return; }
    var ctx = S.ctx, W = 380, H = 380, O = [190, 190], s = 46;
    var a1 = [2, 0.5], a2 = [0.6, 1.6], t = 1, tIn = $('det2-t'), read = $('det2-read'), note = $('det2-note');
    var F = [[0.22, 0.12], [0.36, 0.12], [0.36, 0.44], [0.62, 0.44], [0.62, 0.57], [0.36, 0.57], [0.36, 0.74], [0.74, 0.74], [0.74, 0.88], [0.22, 0.88]];
    function cols() { return [[(1 - t) + t * a1[0], t * a1[1]], [t * a2[0], (1 - t) + t * a2[1]]]; }
    function P(v) { return [O[0] + v[0] * s, O[1] - v[1] * s]; }
    function A(c, v) { return [c[0][0] * v[0] + c[1][0] * v[1], c[0][1] * v[0] + c[1][1] * v[1]]; }
    function draw() {
      var c = cols(), d = c[0][0] * c[1][1] - c[1][0] * c[0][1], k, q;
      paper(ctx, W, H); grid2(ctx, W, H, O, s, true);
      // image of the integer grid
      ctx.lineWidth = 1;
      for (k = -8; k <= 8; k++) {
        ctx.strokeStyle = k === 0 ? 'rgba(23,56,92,0.45)' : 'rgba(23,56,92,0.13)';
        var p1 = P(A(c, [k, -8])), p2 = P(A(c, [k, 8])), p3 = P(A(c, [-8, k])), p4 = P(A(c, [8, k]));
        ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.moveTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]); ctx.stroke();
      }
      // unit square
      ctx.setLineDash([4, 4]); ctx.strokeStyle = '#8a96a3'; ctx.lineWidth = 1.2;
      q = [P([0, 0]), P([1, 0]), P([1, 1]), P([0, 1])];
      ctx.beginPath(); q.forEach(function (p, i) { ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
      // parallelogram
      var pos = d >= 0, flat = Math.abs(d) < 0.03;
      q = [P([0, 0]), P(c[0]), P([c[0][0] + c[1][0], c[0][1] + c[1][1]]), P(c[1])];
      var g = ctx.createLinearGradient(q[0][0], q[0][1], q[2][0], q[2][1]);
      if (pos) { g.addColorStop(0, 'rgba(166,134,63,0.45)'); g.addColorStop(1, 'rgba(203,178,125,0.25)'); } else { g.addColorStop(0, 'rgba(178,58,72,0.40)'); g.addColorStop(1, 'rgba(178,58,72,0.18)'); }
      ctx.beginPath(); q.forEach(function (p, i) { ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); ctx.closePath();
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = pos ? GOLD : RED; ctx.lineWidth = 2; ctx.stroke();
      // the letter F, carried along
      ctx.beginPath(); F.forEach(function (v, i) { var p = P(A(c, v)); ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); ctx.closePath();
      ctx.fillStyle = 'rgba(11,31,58,0.78)'; ctx.fill();
      // orientation arc
      var th1 = Math.atan2(c[0][1], c[0][0]), del = Math.atan2(d, c[0][0] * c[1][0] + c[0][1] * c[1][1]);
      if (!flat) {
        ctx.beginPath();
        for (k = 0; k <= 30; k++) { var th = th1 + del * k / 30, x = O[0] + 30 * Math.cos(th), y = O[1] - 30 * Math.sin(th); ctx[k ? 'lineTo' : 'moveTo'](x, y); }
        ctx.strokeStyle = pos ? GOLD : RED; ctx.lineWidth = 1.8; ctx.stroke();
        var te = th1 + del, ex = O[0] + 30 * Math.cos(te), ey = O[1] - 30 * Math.sin(te), sg = del > 0 ? 1 : -1;
        arrow(ctx, ex + 6 * Math.sin(te) * sg, ey + 6 * Math.cos(te) * sg, ex, ey, pos ? GOLD : RED, 1.8, 7);
      }
      var e1 = P(c[0]), e2 = P(c[1]);
      arrow(ctx, O[0], O[1], e1[0], e1[1], RED, 3, 12); arrow(ctx, O[0], O[1], e2[0], e2[1], BLUE, 3, 12);
      [e1, e2].forEach(function (p, i) { ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, 2 * Math.PI); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = i ? BLUE : RED; ctx.stroke(); });
      label(ctx, 'Ae₁', e1[0] + 9, e1[1] + 4, RED); label(ctx, 'Ae₂', e2[0] + 9, e2[1] - 6, BLUE);
      if (flat) { label(ctx, 'det = 0: the plane collapses onto a line', 14, 22, RED, 'bold 13px sans-serif'); }
      read.innerHTML = '<div class="det-row"><em>A</em> = ' + matHTML(c, [RED, BLUE]) + '</div>' +
        '<div>det <em>A</em> = <em>ad</em> &minus; <em>bc</em> = ' + fm(c[0][0]) + '&middot;' + fm(c[1][1]) + ' &minus; ' + fm(c[1][0]) + '&middot;' + fm(c[0][1]) + ' = <strong style="color:' + (pos ? GOLD : RED) + '">' + fm(d) + '</strong></div>' +
        '<div class="frames-sum">' + (flat ? 'Area 0: the columns are parallel, <em>A</em> is not invertible.' : 'Area of the image of the unit square = |det <em>A</em>| = ' + fm(Math.abs(d)) + '; orientation ' + (pos ? 'preserved' : '<span style="color:' + RED + '">reversed</span> (the F is mirrored)') + '.') + '</div>';
    }
    note.innerHTML = 'The columns of <em>A</em> are the images of the basis vectors <em>e</em>₁ and <em>e</em>₂, so <em>A</em> carries the unit square to the parallelogram they span and every grid square to a copy of it. The determinant is the signed area of that parallelogram: the factor by which <em>A</em> multiplies every area, with a minus sign when <em>A</em> flips the plane over. Drag the two tips; move the slider to watch the identity turn into <em>A</em>.';
    var drag = null;
    S.cv.addEventListener('pointerdown', function (e) {
      var p = S.pos(e), c = cols(), q1 = P(c[0]), q2 = P(c[1]);
      var d1 = Math.hypot(p[0] - q1[0], p[1] - q1[1]), d2 = Math.hypot(p[0] - q2[0], p[1] - q2[1]);
      if (Math.min(d1, d2) > 26) { return; }
      drag = d1 <= d2 ? 1 : 2; t = 1; tIn.value = 100; S.cv.setPointerCapture(e.pointerId);
    });
    S.cv.addEventListener('pointermove', function (e) {
      var p = S.pos(e), c = cols(), q1 = P(c[0]), q2 = P(c[1]);
      S.cv.style.cursor = (drag || Math.min(Math.hypot(p[0] - q1[0], p[1] - q1[1]), Math.hypot(p[0] - q2[0], p[1] - q2[1])) < 26) ? 'grab' : 'default';
      if (!drag) { return; }
      var v = [Math.round((p[0] - O[0]) / s * 10) / 10, Math.round((O[1] - p[1]) / s * 10) / 10];
      if (drag === 1) { a1 = v; } else { a2 = v; }
      draw();
    });
    S.cv.addEventListener('pointerup', function () { drag = null; });
    tIn.addEventListener('input', function () { t = +tIn.value / 100; draw(); });
    var PRE = {
      'det2-rot': [[Math.cos(0.6), Math.sin(0.6)], [-Math.sin(0.6), Math.cos(0.6)]],
      'det2-shear': [[1, 0], [1.5, 1]],
      'det2-refl': [[1, 0], [0, -1]],
      'det2-scale': [[2, 0], [0, 1.5]],
      'det2-sing': [[2, 1], [1, 0.5]]
    };
    Object.keys(PRE).forEach(function (id) { button(id, function () { a1 = PRE[id][0].slice(); a2 = PRE[id][1].slice(); play(); }); });
    var anim = 0;
    function play() {
      cancelAnimationFrame(anim); t = 0;
      (function st() { t = Math.min(1, t + 0.02); tIn.value = Math.round(t * 100); draw(); if (t < 1) { anim = requestAnimationFrame(st); } })();
    }
    button('det2-play', play);
    draw();
  })();

  /* ================= The determinant in space ================= */
  (function () {
    var S = setup('det3-canvas', 380, 380);
    if (!S) { return; }
    var ctx = S.ctx, read = $('det3-read'), sIn = $('det3-s'), inputs = [], st;
    for (var i = 0; i < 3; i++) { inputs.push([]); for (var j = 0; j < 3; j++) { inputs[i].push($('det3-' + i + j)); } }
    function cols() {
      var c = [0, 1, 2].map(function (j) { return [0, 1, 2].map(function (i) { return +inputs[i][j].value || 0; }); });
      var s = +sIn.value / 100, n = cross(c[0], c[1]), nn = dot(n, n);
      if (nn > 1e-9 && s > 0) { var pr = add(c[2], sc3(-dot(c[2], n) / nn, n)); c[2] = add(sc3(1 - s, c[2]), sc3(s, pr)); }
      return c;
    }
    function draw() {
      var c = cols(), d = det3(c[0], c[1], c[2]), W = 380, H = 380;
      paper(ctx, W, H);
      axes3(ctx, st, 2.4);
      // unit cube
      var cube = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]], E = [[0, 1], [0, 2], [0, 3]];
      ctx.setLineDash([3, 4]); ctx.strokeStyle = '#9aa8b8'; ctx.lineWidth = 1;
      [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1]].forEach(function (a) {
        [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach(function (e) {
          var b = add(a, e); if (b[0] > 1 || b[1] > 1 || b[2] > 1) { return; }
          var p = st.proj(a), q = st.proj(b); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
        });
      });
      ctx.setLineDash([]);
      // parallelepiped faces
      var V = function (x, y, z) { return add(add(sc3(x, c[0]), sc3(y, c[1])), sc3(z, c[2])); };
      var faces = [[[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
        [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]], [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]];
      var pf = faces.map(function (f) { var pts = f.map(function (u) { return st.proj(V(u[0], u[1], u[2])); }); return { pts: pts, z: pts.reduce(function (a, p) { return a + p[2]; }, 0) }; });
      pf.sort(function (a, b) { return a.z - b.z; });
      var pos = d >= 0;
      pf.forEach(function (f, k) {
        ctx.beginPath(); f.pts.forEach(function (p, i2) { ctx[i2 ? 'lineTo' : 'moveTo'](p[0], p[1]); }); ctx.closePath();
        var shade = 0.12 + 0.05 * k;
        ctx.fillStyle = pos ? 'rgba(166,134,63,' + shade + ')' : 'rgba(178,58,72,' + shade + ')'; ctx.fill();
        ctx.strokeStyle = pos ? 'rgba(122,98,46,0.85)' : 'rgba(140,40,52,0.85)'; ctx.lineWidth = 1.2; ctx.stroke();
      });
      var o = st.proj([0, 0, 0]);
      c.forEach(function (v, k) { var p = st.proj(v); arrow(ctx, o[0], o[1], p[0], p[1], COLS[k], 3, 11); label(ctx, 'Ae' + '₁₂₃'[k], p[0] + 7, p[1] - 5, COLS[k]); });
      var m = function (i, j) { return c[j][i]; };
      var c1 = m(1, 1) * m(2, 2) - m(1, 2) * m(2, 1), c2 = m(1, 0) * m(2, 2) - m(1, 2) * m(2, 0), c3 = m(1, 0) * m(2, 1) - m(1, 1) * m(2, 0);
      var flat = Math.abs(d) < 0.02;
      read.innerHTML = '<div>det <em>A</em> = ' + fm(m(0, 0)) + '&middot;(' + fm(c1) + ') &minus; ' + fm(m(0, 1)) + '&middot;(' + fm(c2) + ') + ' + fm(m(0, 2)) + '&middot;(' + fm(c3) + ') = <strong style="color:' + (pos ? GOLD : RED) + '">' + fm(d) + '</strong></div>' +
        '<div class="frames-sum">' + (flat ? 'Volume 0: the three columns lie in a plane, so they are linearly dependent and <em>A</em> is not invertible.' : 'Volume of the image of the unit cube = |det <em>A</em>| = ' + fm(Math.abs(d)) + '; the columns form a ' + (pos ? 'right' : '<span style="color:' + RED + '">left</span>') + '-handed system.') + '</div>';
    }
    st = view3(S, 62, draw);
    inputs.forEach(function (r) { r.forEach(function (el) { el.addEventListener('input', draw); }); });
    sIn.addEventListener('input', draw);
    function set(M) { for (var i2 = 0; i2 < 3; i2++) { for (var j2 = 0; j2 < 3; j2++) { inputs[i2][j2].value = M[i2][j2]; } } sIn.value = 0; draw(); }
    button('det3-id', function () { set([[1, 0, 0], [0, 1, 0], [0, 0, 1]]); });
    button('det3-shear', function () { set([[1, 1, 0.5], [0, 1, 0.5], [0, 0, 1]]); });
    button('det3-swap', function () { set([[0, 1, 0], [1, 0, 0], [0, 0, 1]]); });
    button('det3-rand', function () { set([0, 1, 2].map(function () { return [0, 1, 2].map(function () { return Math.round((Math.random() * 4 - 2) * 2) / 2; }); })); });
    draw();
  })();

  /* ================= Testing linear independence ================= */
  (function () {
    var S = setup('ind-canvas', 380, 380);
    if (!S) { return; }
    var ctx = S.ctx, inputs = [], k = 3, st, steps = $('ind-steps'), verdict = $('ind-verdict');
    for (var i = 0; i < 3; i++) { inputs.push([]); for (var j = 0; j < 3; j++) { inputs[i].push($('ind-' + i + j)); } }
    function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
    function Fr(n, d) { if (d === undefined) { d = 1; } if (d < 0) { n = -n; d = -d; } var g = gcd(n, d); return { n: n / g, d: d / g }; }
    function fsub(a, b) { return Fr(a.n * b.d - b.n * a.d, a.d * b.d); }
    function fmul(a, b) { return Fr(a.n * b.n, a.d * b.d); }
    function fdiv(a, b) { return Fr(a.n * b.d, a.d * b.n); }
    function fstr(a) { return (a.n < 0 ? '−' : '') + (a.d === 1 ? Math.abs(a.n) : Math.abs(a.n) + '/' + a.d); }
    function vecs() { var out = []; for (var j2 = 0; j2 < k; j2++) { out.push([0, 1, 2].map(function (i2) { return Math.round(+inputs[i2][j2].value || 0); })); } return out; }
    function rref(V) {
      var M = [0, 1, 2].map(function (i2) { return V.map(function (v) { return Fr(v[i2]); }); }), out = [], r = 0, piv = [];
      function snap(op) { out.push({ op: op, M: M.map(function (row) { return row.slice(); }), piv: piv.slice() }); }
      snap('Write the vectors as the columns of a matrix');
      for (var c = 0; c < k && r < 3; c++) {
        var p = -1; for (var i2 = r; i2 < 3; i2++) { if (M[i2][c].n !== 0) { p = i2; break; } }
        if (p < 0) { continue; }
        if (p !== r) { var tmp = M[p]; M[p] = M[r]; M[r] = tmp; snap('R' + '₁₂₃'[r] + ' ↔ R' + '₁₂₃'[p]); }
        var pv = M[r][c];
        if (!(pv.n === 1 && pv.d === 1)) { M[r] = M[r].map(function (x) { return fdiv(x, pv); }); snap('R' + '₁₂₃'[r] + ' ← (1/' + fstr(pv).replace('−', '−') + ') R' + '₁₂₃'[r]); }
        piv.push([r, c]);
        for (i2 = 0; i2 < 3; i2++) {
          if (i2 === r || M[i2][c].n === 0) { continue; }
          var f = M[i2][c];
          M[i2] = M[i2].map(function (x, jj) { return fsub(x, fmul(f, M[r][jj])); });
          snap('R' + '₁₂₃'[i2] + ' ← R' + '₁₂₃'[i2] + (f.n > 0 ? ' − ' : ' + ') + (f.n === f.d || -f.n === f.d ? '' : fstr(Fr(Math.abs(f.n), f.d))) + 'R' + '₁₂₃'[r]);
        }
        r++;
      }
      if (out.length) { out[out.length - 1].piv = piv.slice(); }
      return { steps: out, M: M, piv: piv, rank: r };
    }
    function relation(res) {
      var pc = res.piv.map(function (p) { return p[1]; }), free = -1;
      for (var c = 0; c < k; c++) { if (pc.indexOf(c) < 0) { free = c; break; } }
      if (free < 0) { return null; }
      var x = []; for (c = 0; c < k; c++) { x.push(Fr(0)); }
      x[free] = Fr(1);
      res.piv.forEach(function (p) { x[p[1]] = Fr(-res.M[p[0]][free].n, res.M[p[0]][free].d); });
      var L = x.reduce(function (a, f) { return a * f.d / gcd(a, f.d); }, 1), ints = x.map(function (f) { return f.n * L / f.d; });
      var g = ints.reduce(function (a, b) { return gcd(a, b); }, 0) || 1;
      ints = ints.map(function (v) { return v / g; });
      if (ints[free] < 0) { ints = ints.map(function (v) { return -v; }); }
      return ints;
    }
    function mstr(M, piv) {
      var isP = {}; piv.forEach(function (p) { isP[p[0] + ',' + p[1]] = 1; });
      var h = '<span class="mtx" style="--c:' + k + '">';
      for (var i2 = 0; i2 < 3; i2++) { for (var j2 = 0; j2 < k; j2++) { h += '<span' + (isP[i2 + ',' + j2] ? ' class="pivot"' : '') + '>' + fstr(M[i2][j2]) + '</span>'; } }
      return h + '</span>';
    }
    var res = null, V = null;
    function analyse() {
      V = vecs(); res = rref(V);
      steps.innerHTML = res.steps.map(function (s2, n) { return '<div class="rr-step"><span class="rr-op">' + (n ? s2.op : s2.op) + '</span>' + mstr(s2.M, s2.piv) + '</div>'; }).join('');
      var rel = relation(res), names = ['v₁', 'v₂', 'v₃'];
      if (res.rank === k) {
        verdict.innerHTML = '<strong style="color:' + GREEN + '">Linearly independent.</strong> Every column has a pivot (rank ' + res.rank + ' = ' + k + '), so <em>c</em>₁v₁ + &hellip; = 0 forces every <em>c</em> = 0. ' + (k === 3 ? 'Three independent vectors in &#8477;&sup3; form a basis: they span the whole space.' : 'They span a plane through the origin.');
      } else {
        var terms = []; rel.forEach(function (c, i2) { if (!c) { return; } var a = Math.abs(c); terms.push((terms.length ? (c < 0 ? ' − ' : ' + ') : (c < 0 ? '−' : '')) + (a === 1 ? '' : a) + names[i2]); });
        verdict.innerHTML = '<strong style="color:' + RED + '">Linearly dependent.</strong> Rank ' + res.rank + ' &lt; ' + k + ': a column without a pivot gives a free variable, and with it a nontrivial relation <span class="rel">' + terms.join('') + ' = 0</span>. The vectors span ' + (res.rank === 0 ? 'only the origin' : res.rank === 1 ? 'a line' : 'a plane') + '.';
      }
      draw();
    }
    function draw() {
      if (!V) { return; }
      var W = 380, H = 380, mx = 1;
      V.forEach(function (v) { mx = Math.max(mx, Math.abs(v[0]), Math.abs(v[1]), Math.abs(v[2])); });
      var sc = 2.6 / mx, U = V.map(function (v) { return sc3(sc, v); });
      paper(ctx, W, H); axes3(ctx, st, 3);
      // span
      var basis = []; U.forEach(function (u) {
        var w = u.slice(); basis.forEach(function (b) { w = add(w, sc3(-dot(w, b), b)); });
        if (norm(w) > 1e-6 * (1 + norm(u))) { basis.push(sc3(1 / norm(w), w)); }
      });
      if (basis.length === 1) {
        var p = st.proj(sc3(3.4, basis[0])), q = st.proj(sc3(-3.4, basis[0]));
        ctx.strokeStyle = 'rgba(166,134,63,0.7)'; ctx.lineWidth = 3; ctx.setLineDash([8, 5]); ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); ctx.setLineDash([]);
      } else if (basis.length === 2) {
        var R2 = 3, cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (a) { return st.proj(add(sc3(a[0] * R2, basis[0]), sc3(a[1] * R2, basis[1]))); });
        ctx.beginPath(); cs.forEach(function (pp, i2) { ctx[i2 ? 'lineTo' : 'moveTo'](pp[0], pp[1]); }); ctx.closePath();
        ctx.fillStyle = 'rgba(166,134,63,0.16)'; ctx.fill(); ctx.strokeStyle = 'rgba(166,134,63,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.strokeStyle = 'rgba(166,134,63,0.28)'; ctx.lineWidth = 0.8;
        for (var g = -R2 + 1; g < R2; g++) {
          var a1 = st.proj(add(sc3(g, basis[0]), sc3(-R2, basis[1]))), a2 = st.proj(add(sc3(g, basis[0]), sc3(R2, basis[1])));
          var b1 = st.proj(add(sc3(-R2, basis[0]), sc3(g, basis[1]))), b2 = st.proj(add(sc3(R2, basis[0]), sc3(g, basis[1])));
          ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); ctx.moveTo(b1[0], b1[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke();
        }
      } else if (basis.length === 3) {
        var o2 = st.proj([0, 0, 0]), gr = ctx.createRadialGradient(o2[0], o2[1], 10, o2[0], o2[1], 170);
        gr.addColorStop(0, 'rgba(46,125,91,0.16)'); gr.addColorStop(1, 'rgba(46,125,91,0)');
        ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      }
      var o = st.proj([0, 0, 0]);
      U.forEach(function (u, i2) { var pp = st.proj(u); arrow(ctx, o[0], o[1], pp[0], pp[1], COLS[i2], 3, 11); label(ctx, 'v' + '₁₂₃'[i2], pp[0] + 7, pp[1] - 5, COLS[i2]); });
      ctx.beginPath(); ctx.arc(o[0], o[1], 3, 0, 2 * Math.PI); ctx.fillStyle = INK; ctx.fill();
    }
    st = view3(S, 52, draw);
    inputs.forEach(function (r) { r.forEach(function (el) { el.addEventListener('input', analyse); }); });
    document.querySelectorAll('input[name="ind-k"]').forEach(function (el) {
      el.addEventListener('change', function () { k = +el.value; [0, 1, 2].forEach(function (i2) { inputs[i2][2].disabled = k < 3; }); analyse(); });
    });
    function set(M) { for (var i2 = 0; i2 < 3; i2++) { for (var j2 = 0; j2 < 3; j2++) { inputs[i2][j2].value = M[j2][i2]; } } analyse(); }
    button('ind-p1', function () { set([[1, 0, 2], [2, 1, 0], [0, 3, 1]]); });
    button('ind-p2', function () { set([[1, 2, 0], [0, 1, 1], [1, 3, 1]]); });
    button('ind-p3', function () { set([[1, -1, 2], [-2, 2, -4], [0, 1, 1]]); });
    button('ind-p4', function () { set([[1, 2, 3], [4, 5, 6], [7, 8, 9]]); });
    analyse();
  })();

  /* ================= R^2: addition and scaling ================= */
  (function () {
    var S = setup('r2-canvas', 300, 260);
    if (!S) { return; }
    var ctx = S.ctx, W = 300, H = 260, O = [110, 160], s = 34, u = [2.2, 0.8], v = [0.6, 2], cIn = $('r2-c'), read = $('r2-read');
    function P(a) { return [O[0] + a[0] * s, O[1] - a[1] * s]; }
    function draw() {
      var c = +cIn.value, w = [u[0] + v[0], u[1] + v[1]], cu = [c * u[0], c * u[1]];
      paper(ctx, W, H); grid2(ctx, W, H, O, s, false);
      var q = [P([0, 0]), P(u), P(w), P(v)];
      ctx.beginPath(); q.forEach(function (p, i) { ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); ctx.closePath();
      ctx.fillStyle = 'rgba(166,134,63,0.12)'; ctx.fill();
      ctx.setLineDash([4, 4]); ctx.strokeStyle = '#9aa8b8'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(q[1][0], q[1][1]); ctx.lineTo(q[2][0], q[2][1]); ctx.lineTo(q[3][0], q[3][1]); ctx.stroke(); ctx.setLineDash([]);
      var lp = P([-10 * u[0], -10 * u[1]]), lq = P([10 * u[0], 10 * u[1]]);
      ctx.strokeStyle = 'rgba(46,125,91,0.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(lp[0], lp[1]); ctx.lineTo(lq[0], lq[1]); ctx.stroke();
      var pc = P(cu); arrow(ctx, O[0], O[1], pc[0], pc[1], GREEN, 4.5, 12);
      var pw = P(w); arrow(ctx, O[0], O[1], pw[0], pw[1], GOLD, 3, 12);
      var pu = P(u), pv = P(v); arrow(ctx, O[0], O[1], pu[0], pu[1], RED, 2.6, 11); arrow(ctx, O[0], O[1], pv[0], pv[1], BLUE, 2.6, 11);
      [pu, pv].forEach(function (p, i) { ctx.beginPath(); ctx.arc(p[0], p[1], 5.5, 0, 2 * Math.PI); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = i ? BLUE : RED; ctx.stroke(); });
      label(ctx, 'u', pu[0] + 8, pu[1] + 4, RED); label(ctx, 'v', pv[0] - 14, pv[1] - 6, BLUE); label(ctx, 'u + v', pw[0] + 6, pw[1] - 6, GOLD); label(ctx, fm(c, 1) + 'u', pc[0] + 6, pc[1] + 14, GREEN);
      read.innerHTML = '<em>u</em> = (' + fm(u[0], 1) + ', ' + fm(u[1], 1) + '), <em>v</em> = (' + fm(v[0], 1) + ', ' + fm(v[1], 1) + '), <em>u</em> + <em>v</em> = (' + fm(w[0], 1) + ', ' + fm(w[1], 1) + ') by the parallelogram rule; ' + fm(c, 1) + '<em>u</em> stays on the line through <em>u</em>. These two operations, and their eight axioms, are what makes a vector space.';
    }
    var drag = null;
    S.cv.addEventListener('pointerdown', function (e) {
      var p = S.pos(e), a = P(u), b = P(v), da = Math.hypot(p[0] - a[0], p[1] - a[1]), db = Math.hypot(p[0] - b[0], p[1] - b[1]);
      if (Math.min(da, db) < 24) { drag = da <= db ? 'u' : 'v'; S.cv.setPointerCapture(e.pointerId); }
    });
    S.cv.addEventListener('pointermove', function (e) {
      if (!drag) { return; }
      var p = S.pos(e), x = [Math.round((p[0] - O[0]) / s * 10) / 10, Math.round((O[1] - p[1]) / s * 10) / 10];
      if (drag === 'u') { u = x; } else { v = x; } draw();
    });
    S.cv.addEventListener('pointerup', function () { drag = null; });
    cIn.addEventListener('input', draw);
    draw();
  })();

  /* ================= Subspaces of R^3 ================= */
  (function () {
    var S = setup('sub-canvas', 300, 260);
    if (!S) { return; }
    var ctx = S.ctx, read = $('sub-read'), dIn = $('sub-d'), mode = 'plane', st, pq;
    var n = [0.3, 0.4, 1], nl = norm(n); n = sc3(1 / nl, n);
    var e1 = [1, 0, -n[0] / n[2]]; e1 = sc3(1 / norm(e1), e1); var e2 = cross(n, e1), dirL = [0.8, 0.5, 0.35]; dirL = sc3(1 / norm(dirL), dirL);
    function pick() {
      var a = Math.random() * 2 - 1, b = Math.random() * 2 - 1, c = Math.random() * 2 - 1, d2 = Math.random() * 2 - 1, sh = mode === 'affine' ? sc3(+dIn.value, n) : [0, 0, 0];
      if (mode === 'line') { return [sc3(a * 1.2, dirL), sc3(c * 1.2, dirL)]; }
      return [add(sh, add(sc3(a, e1), sc3(b, e2))), add(sh, add(sc3(c, e1), sc3(d2, e2)))];
    }
    function inSet(x) {
      if (mode === 'line') { return norm(cross(x, dirL)) < 1e-9; }
      return Math.abs(dot(x, n) - (mode === 'affine' ? +dIn.value : 0)) < 1e-9;
    }
    function draw() {
      var W = 300, H = 260;
      paper(ctx, W, H); axes3(ctx, st, 1.8);
      var sh = mode === 'affine' ? sc3(+dIn.value, n) : [0, 0, 0];
      if (mode === 'line') {
        var a = st.proj(sc3(2.6, dirL)), b = st.proj(sc3(-2.6, dirL));
        ctx.strokeStyle = 'rgba(23,56,92,0.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      } else {
        var R2 = 1.8, cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (z) { return st.proj(add(sh, add(sc3(z[0] * R2, e1), sc3(z[1] * R2, e2)))); });
        ctx.beginPath(); cs.forEach(function (p, i) { ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); ctx.closePath();
        ctx.fillStyle = mode === 'affine' ? 'rgba(178,58,72,0.10)' : 'rgba(23,56,92,0.10)'; ctx.fill(); ctx.strokeStyle = 'rgba(23,56,92,0.4)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.strokeStyle = 'rgba(23,56,92,0.15)';
        for (var g = -1; g <= 1; g += 0.5) {
          var p1 = st.proj(add(sh, add(sc3(g * R2, e1), sc3(-R2, e2)))), p2 = st.proj(add(sh, add(sc3(g * R2, e1), sc3(R2, e2))));
          var p3 = st.proj(add(sh, add(sc3(-R2, e1), sc3(g * R2, e2)))), p4 = st.proj(add(sh, add(sc3(R2, e1), sc3(g * R2, e2))));
          ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.moveTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]); ctx.stroke();
        }
      }
      var o = st.proj([0, 0, 0]), s2 = add(pq[0], pq[1]), ok = inSet(s2), has0 = mode !== 'affine' || Math.abs(+dIn.value) < 1e-9;
      var pp = st.proj(pq[0]), qq = st.proj(pq[1]), ss = st.proj(s2);
      arrow(ctx, o[0], o[1], pp[0], pp[1], RED, 2.4, 9); arrow(ctx, o[0], o[1], qq[0], qq[1], BLUE, 2.4, 9);
      ctx.setLineDash([3, 3]); ctx.strokeStyle = '#9aa8b8'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(pp[0], pp[1]); ctx.lineTo(ss[0], ss[1]); ctx.lineTo(qq[0], qq[1]); ctx.stroke(); ctx.setLineDash([]);
      arrow(ctx, o[0], o[1], ss[0], ss[1], ok ? GREEN : RED, 3, 10);
      ctx.beginPath(); ctx.arc(ss[0], ss[1], 5, 0, 2 * Math.PI); ctx.fillStyle = ok ? GREEN : '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = ok ? GREEN : RED; ctx.stroke();
      label(ctx, 'p', pp[0] + 6, pp[1] - 4, RED); label(ctx, 'q', qq[0] + 6, qq[1] - 4, BLUE); label(ctx, 'p + q', ss[0] + 7, ss[1] - 5, ok ? GREEN : RED);
      ctx.beginPath(); ctx.arc(o[0], o[1], 3.5, 0, 2 * Math.PI); ctx.fillStyle = has0 ? GREEN : RED; ctx.fill();
      read.innerHTML = 'Contains 0: <strong style="color:' + (has0 ? GREEN : RED) + '">' + (has0 ? 'yes' : 'no') + '</strong> &middot; <em>p</em> + <em>q</em> in the set: <strong style="color:' + (ok ? GREEN : RED) + '">' + (ok ? 'yes' : 'no') + '</strong>. ' +
        (has0 && ok ? (mode === 'line' ? 'A line through the origin is a subspace of dimension 1.' : 'A plane through the origin is a subspace of dimension 2.') : 'A plane that misses the origin is not a subspace: sums and multiples leave it.');
    }
    st = view3(S, 52, draw);
    document.querySelectorAll('input[name="sub-mode"]').forEach(function (el) {
      el.addEventListener('change', function () { mode = el.value; dIn.disabled = mode !== 'affine'; if (mode === 'affine' && Math.abs(+dIn.value) < 0.05) { dIn.value = 0.8; } pq = pick(); draw(); });
    });
    dIn.addEventListener('input', function () { pq = pick(); draw(); });
    button('sub-new', function () { pq = pick(); draw(); });
    dIn.disabled = true; pq = pick(); draw();
  })();

  /* ================= Polynomials of degree at most 2 ================= */
  (function () {
    var S = setup('poly-canvas', 300, 240);
    if (!S) { return; }
    var ctx = S.ctx, W = 300, H = 240, O = [150, 130], s = 48, ins = ['poly-a', 'poly-b', 'poly-c'].map($), read = $('poly-read'), shifted = false;
    function curve(f, col, w, dash) {
      ctx.beginPath(); var first = true;
      for (var px = 0; px <= W; px += 2) { var x = (px - O[0]) / s, y = f(x), py = O[1] - y * s; if (py < -50 || py > H + 50) { first = true; continue; } ctx[first ? 'moveTo' : 'lineTo'](px, py); first = false; }
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
    }
    function draw() {
      var a = +ins[0].value, b = +ins[1].value, c = +ins[2].value;
      paper(ctx, W, H); grid2(ctx, W, H, O, s, true);
      var co, basis, names;
      if (!shifted) { co = [a, b, c]; basis = [function () { return 1; }, function (x) { return x; }, function (x) { return x * x; }]; names = ['1', 'x', 'x²']; }
      else { co = [a + b + c, b + 2 * c, c]; basis = [function () { return 1; }, function (x) { return x - 1; }, function (x) { return (x - 1) * (x - 1); }]; names = ['1', '(x − 1)', '(x − 1)²']; }
      [RED, BLUE, GREEN].forEach(function (col, i) { curve(function (x) { return co[i] * basis[i](x); }, col, 1.4, [5, 4]); });
      curve(function (x) { return a + b * x + c * x * x; }, NAVY, 3.2);
      read.innerHTML = '<em>p</em>(<em>x</em>) = ' + fm(a, 1) + tm(b, 1) + '<em>x</em>' + tm(c, 1) + '<em>x</em>² &middot; coordinates in the basis {' + names.join(', ') + '}: <strong>(' + co.map(function (z) { return fm(z, 2); }).join(', ') + ')</strong>. ' +
        'The space has dimension 3: a polynomial is a vector, its coefficients are coordinates, and changing the basis changes the coordinates, not the vector (dashed: the three pieces).';
    }
    ins.forEach(function (el) { el.addEventListener('input', draw); });
    button('poly-basis', function () { shifted = !shifted; $('poly-basis').textContent = shifted ? 'Basis 1, x, x²' : 'Basis 1, x − 1, (x − 1)²'; draw(); });
    draw();
  })();

  /* ================= Solutions of y'' + y = 0 ================= */
  (function () {
    var S = setup('ode-canvas', 300, 240);
    if (!S) { return; }
    var ctx = S.ctx, W = 300, H = 240, A = $('ode-A'), B = $('ode-B'), read = $('ode-read');
    function draw() {
      var a = +A.value, b = +B.value, X0 = 12, Y0 = 140, sx = (W - 24) / (4 * Math.PI), sy = 30;
      paper(ctx, W, H);
      ctx.strokeStyle = '#e8edf3'; ctx.lineWidth = 1;
      for (var k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(X0, Y0 - k * sy); ctx.lineTo(X0 + 4 * Math.PI * sx, Y0 - k * sy); ctx.stroke(); }
      ctx.strokeStyle = '#aab7c6'; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X0 + 4 * Math.PI * sx, Y0); ctx.stroke();
      function plot(f, col, w, dash) {
        ctx.beginPath(); for (var i = 0; i <= 200; i++) { var x = 4 * Math.PI * i / 200, px = X0 + x * sx, py = Y0 - f(x) * sy; ctx[i ? 'lineTo' : 'moveTo'](px, py); }
        ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
      }
      plot(function (x) { return a * Math.cos(x); }, RED, 1.3, [5, 4]); plot(function (x) { return b * Math.sin(x); }, BLUE, 1.3, [5, 4]);
      plot(function (x) { return a * Math.cos(x) + b * Math.sin(x); }, NAVY, 3);
      // phase inset
      var cx = W - 38, cy = 36, r = 11;
      ctx.fillStyle = 'rgba(238,242,247,0.9)'; ctx.fillRect(cx - 32, cy - 32, 64, 64); ctx.strokeStyle = '#c3cedb'; ctx.strokeRect(cx - 32, cy - 32, 64, 64);
      ctx.strokeStyle = '#c3cedb'; ctx.beginPath(); ctx.moveTo(cx - 30, cy); ctx.lineTo(cx + 30, cy); ctx.moveTo(cx, cy - 30); ctx.lineTo(cx, cy + 30); ctx.stroke();
      var R = Math.hypot(a, b);
      ctx.beginPath(); ctx.arc(cx, cy, R * r, 0, 2 * Math.PI); ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
      arrow(ctx, cx, cy, cx + a * r, cy - b * r, NAVY, 2, 7);
      ctx.fillStyle = MUTED; ctx.font = '9px sans-serif'; ctx.fillText('(A, B)', cx - 30, cy + 44);
      ctx.font = '10px sans-serif'; ctx.fillText('0', X0 - 2, Y0 + 13); ctx.fillText('2π', X0 + 2 * Math.PI * sx - 6, Y0 + 13); ctx.fillText('4π', X0 + 4 * Math.PI * sx - 8, Y0 + 13);
      var phi = Math.atan2(b, a);
      read.innerHTML = '<em>y</em> = ' + fm(a, 1) + ' cos <em>x</em>' + tm(b, 1) + ' sin <em>x</em> = ' + fm(R, 2) + ' cos(<em>x</em>' + tm(-phi, 2) + '). Every solution of <em>y</em>&Prime; + <em>y</em> = 0 is such a combination: the solutions form a vector space of dimension 2 with basis {cos, sin}, and (<em>A</em>, <em>B</em>) = (<em>y</em>(0), <em>y</em>&prime;(0)) are its coordinates.';
    }
    A.addEventListener('input', draw); B.addEventListener('input', draw);
    draw();
  })();

  /* ================= The vector space F_2^3 ================= */
  (function () {
    var S = setup('f2-canvas', 300, 260);
    if (!S) { return; }
    var ctx = S.ctx, read = $('f2-read'), gens = [1, 2];
    var O = [62, 205], ex = [124, 0], ey = [64, -50], ez = [0, -124];
    function P(v) { var x = v & 1, y = (v >> 1) & 1, z = (v >> 2) & 1; return [O[0] + x * ex[0] + y * ey[0] + z * ez[0], O[1] + x * ex[1] + y * ey[1] + z * ez[1]]; }
    function bits(v) { return '(' + (v & 1) + ', ' + ((v >> 1) & 1) + ', ' + ((v >> 2) & 1) + ')'; }
    function span() { var s = [0]; gens.forEach(function (g) { s = s.concat(s.map(function (x) { return x ^ g; })); }); return s.filter(function (x, i) { return s.indexOf(x) === i; }); }
    function draw() {
      var W = 300, H = 260, sp = span(), d = Math.round(Math.log(sp.length) / Math.LN2);
      paper(ctx, W, H);
      ctx.strokeStyle = '#c3cedb'; ctx.lineWidth = 1.2;
      for (var v = 0; v < 8; v++) { [1, 2, 4].forEach(function (b) { if (!(v & b)) { var p = P(v), q = P(v | b); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); } }); }
      if (sp.length === 4) {
        var pts = sp.map(P), cx = pts.reduce(function (a, p) { return a + p[0]; }, 0) / 4, cy = pts.reduce(function (a, p) { return a + p[1]; }, 0) / 4;
        pts.sort(function (a, b) { return Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx); });
        ctx.beginPath(); pts.forEach(function (p, i) { ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); ctx.closePath();
        ctx.fillStyle = 'rgba(166,134,63,0.22)'; ctx.fill(); ctx.strokeStyle = 'rgba(166,134,63,0.8)'; ctx.lineWidth = 1.6; ctx.stroke();
      } else if (sp.length === 2) {
        var a = P(sp[0]), b = P(sp[1]); ctx.strokeStyle = 'rgba(166,134,63,0.85)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      } else if (sp.length === 8) {
        ctx.fillStyle = 'rgba(166,134,63,0.10)'; ctx.beginPath(); [0, 1, 3, 7, 6, 4].forEach(function (v2, i) { var p = P(v2); ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); ctx.closePath(); ctx.fill();
      }
      for (v = 0; v < 8; v++) {
        var p = P(v), inS = sp.indexOf(v) >= 0, isG = gens.indexOf(v) >= 0;
        ctx.save(); if (inS) { ctx.shadowColor = 'rgba(166,134,63,0.7)'; ctx.shadowBlur = 10; }
        ctx.beginPath(); ctx.arc(p[0], p[1], isG ? 9 : 7, 0, 2 * Math.PI); ctx.fillStyle = inS ? GOLD : '#ffffff'; ctx.fill(); ctx.restore();
        ctx.lineWidth = isG ? 2.6 : 1.4; ctx.strokeStyle = isG ? INK : '#8a96a3'; ctx.stroke();
        label(ctx, bits(v).replace(/[(), ]/g, ''), p[0] + 10, p[1] + (v & 4 ? -8 : 16), inS ? INK : MUTED, '11px sans-serif');
      }
      read.innerHTML = 'Click points to choose generators. Their span (gold) is a subspace of dimension ' + d + ' with 2<sup>' + d + '</sup> = ' + sp.length + ' vectors: {' + sp.slice().sort(function (x, y) { return x - y; }).map(bits).join(', ') + '}. ' +
        'Over &#120125;<sub>2</sub> = {0, 1}, with 1 + 1 = 0, the space has 8 vectors, 7 lines and 7 planes through 0; lines and planes form the Fano plane.';
    }
    S.cv.addEventListener('click', function (e) {
      var p = S.pos(e), best = -1, bd = 18;
      for (var v = 1; v < 8; v++) { var q = P(v), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = v; } }
      if (best < 0) { return; }
      var i = gens.indexOf(best); if (i >= 0) { gens.splice(i, 1); } else { gens.push(best); }
      draw();
    });
    button('f2-clear', function () { gens = []; draw(); });
    draw();
  })();

  /* ================= Fourier series: functions as vectors ================= */
  (function () {
    var S = setup('four-canvas', 300, 240);
    if (!S) { return; }
    var ctx = S.ctx, W = 300, H = 240, nIn = $('four-n'), nv = $('four-nv'), read = $('four-read'), kind = 'square';
    function target(x) {
      var y = ((x + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      if (kind === 'square') { return y >= 0 ? 1 : -1; }
      if (kind === 'saw') { return y / Math.PI; }
      return 1 - 2 * Math.abs(y) / Math.PI;
    }
    function coef(k) {
      if (kind === 'square') { return k % 2 ? [0, 4 / (Math.PI * k)] : [0, 0]; }
      if (kind === 'saw') { return [0, 2 * (k % 2 ? 1 : -1) / (Math.PI * k)]; }
      return k % 2 ? [8 / (Math.PI * Math.PI * k * k), 0] : [0, 0];
    }
    function draw() {
      var N = +nIn.value, X0 = 10, Y0 = 120, sx = (W - 20) / (4 * Math.PI), sy = 70;
      nv.textContent = N; paper(ctx, W, H);
      ctx.strokeStyle = '#e8edf3'; ctx.lineWidth = 1;
      [-1, 1].forEach(function (k) { ctx.beginPath(); ctx.moveTo(X0, Y0 - k * sy); ctx.lineTo(W - 10, Y0 - k * sy); ctx.stroke(); });
      ctx.strokeStyle = '#aab7c6'; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(W - 10, Y0); ctx.stroke();
      function plot(f, col, w, dash) {
        ctx.beginPath(); for (var i = 0; i <= 600; i++) { var x = -2 * Math.PI + 4 * Math.PI * i / 600, px = X0 + (x + 2 * Math.PI) * sx; ctx[i ? 'lineTo' : 'moveTo'](px, Y0 - f(x) * sy); }
        ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
      }
      plot(target, '#9aa8b8', 1.4, [4, 4]);
      var C = []; for (var k = 1; k <= N; k++) { C.push(coef(k)); }
      var c0 = kind === 'tri' ? 0 : 0;
      var last = N; while (last > 1 && !C[last - 1][0] && !C[last - 1][1]) { last--; }
      plot(function (x) { var c = C[last - 1]; return c[0] * Math.cos(last * x) + c[1] * Math.sin(last * x); }, GOLD, 1.4);
      plot(function (x) { var s = c0; for (var k2 = 1; k2 <= N; k2++) { var c = C[k2 - 1]; if (c[0]) { s += c[0] * Math.cos(k2 * x); } if (c[1]) { s += c[1] * Math.sin(k2 * x); } } return s; }, NAVY, 2.4);
      var shown = C.slice(0, 6).map(function (c, i) { return (c[0] || c[1]) ? fm(c[0] || c[1], 3) : '0'; });
      read.innerHTML = 'Partial sum with ' + N + ' harmonics (navy), the last one (gold), the target (dashed). Coordinates in the orthogonal basis {' + (kind === 'tri' ? 'cos <em>kx</em>' : 'sin <em>kx</em>') + '}: (' + shown.join(', ') + (N > 6 ? ', &hellip;' : '') + '). ' +
        'Functions are vectors too, and the inner product &int;<em>fg</em> gives the coefficients by projection.' + (kind === 'square' ? ' Near the jumps the overshoot stays at about 9% however many terms are added: the Gibbs phenomenon.' : '');
    }
    nIn.addEventListener('input', draw);
    document.querySelectorAll('input[name="four-kind"]').forEach(function (el) { el.addEventListener('change', function () { kind = el.value; draw(); }); });
    draw();
  })();
})();
