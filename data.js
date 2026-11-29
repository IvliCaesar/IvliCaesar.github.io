/* Data figures with real prices: portfolios and CAPM, covariance cleaning, markets and tails. Plotly + downloadable tables. */
(function () {
  'use strict';
  var C = { navy: '#1f4e9c', gold: '#e8a317', red: '#e0475b', green: '#20a36b', blue: '#3b82f6', violet: '#8b5cf6', teal: '#0ea5a4', ink: '#0b1f3a' };
  var PAL = ['#3b82f6', '#e0475b', '#20a36b', '#e8a317', '#8b5cf6', '#0ea5a4', '#f97316', '#ec4899', '#64748b', '#84cc16', '#06b6d4', '#a855f7'];
  function $(id) { return document.getElementById(id); }
  function fm(x, d) { if (!isFinite(x)) { return '\\infty'; } var p = Math.pow(10, d === undefined ? 3 : d), r = Math.round(x * p) / p; if (r === 0) { r = 0; } return String(r); }
  function onVisible(el, fn) { if (!el) { return; } if (!('IntersectionObserver' in window)) { fn(); return; } var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fn(); } }); io.observe(el); }
  function whenPlotly(fn) { if (window.Plotly) { fn(); } else { setTimeout(function () { whenPlotly(fn); }, 120); } }
  var LAYOUT = { font: { family: 'Segoe UI, sans-serif', size: 12, color: '#1c2530' }, paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: '#f8faff', margin: { l: 56, r: 18, t: 36, b: 46 }, hoverlabel: { bgcolor: '#0b1f3a', font: { color: '#fff' } }, legend: { orientation: 'h', y: -0.2 } };
  var CONF = { responsive: true, displaylogo: false, toImageButtonOptions: { format: 'png', scale: 2 } };
  function lay(extra) { var o = JSON.parse(JSON.stringify(LAYOUT)); Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; }); return o; }
  function plot(id, traces, extra) { whenPlotly(function () { window.Plotly.react($(id), traces, lay(extra), CONF); }); }

  /* ---------- interactive, downloadable table ---------- */
  function table(id, columns, rows, filename, digits) {
    var box = $(id); if (!box) { return; }
    var state = { sort: -1, dir: 1, q: '', page: 0 }, per = 15;
    function cell(v) { return typeof v === 'number' ? (isFinite(v) ? v.toFixed(digits === undefined ? 4 : digits) : '') : (v === null || v === undefined ? '' : String(v)); }
    function csv() {
      var lines = [columns.join(',')].concat(rows.map(function (r) { return r.map(function (v) { var s = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(','); }));
      var blob = new Blob([lines.join('\n')], { type: 'text/csv' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    }
    function render() {
      var rs = rows.filter(function (r) { return !state.q || r.join(' ').toLowerCase().indexOf(state.q) >= 0; });
      if (state.sort >= 0) { var k = state.sort; rs = rs.slice().sort(function (a, b) { var x = a[k], y = b[k]; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * state.dir; }); }
      var pages = Math.max(1, Math.ceil(rs.length / per)); state.page = Math.min(state.page, pages - 1);
      var h = '<div class="dt-bar"><input type="search" placeholder="Filter…" value="' + state.q + '" class="dt-q" aria-label="Filter rows" /> <span class="dt-n">' + rs.length + ' rows</span> <button type="button" class="dt-dl">Download CSV</button></div><div class="dt-wrap"><table class="dt"><thead><tr>';
      columns.forEach(function (c, i) { h += '<th data-i="' + i + '">' + c + (state.sort === i ? (state.dir > 0 ? ' ▲' : ' ▼') : '') + '</th>'; });
      h += '</tr></thead><tbody>';
      rs.slice(state.page * per, state.page * per + per).forEach(function (r) { h += '<tr>' + r.map(function (v) { return '<td' + (typeof v === 'number' ? ' class="num"' : '') + '>' + cell(v) + '</td>'; }).join('') + '</tr>'; });
      h += '</tbody></table></div><div class="dt-pg"><button type="button" class="dt-prev">‹</button> page ' + (state.page + 1) + ' / ' + pages + ' <button type="button" class="dt-next">›</button></div>';
      box.innerHTML = h;
      box.querySelector('.dt-q').addEventListener('input', function (e) { state.q = e.target.value.toLowerCase(); state.page = 0; var pos = e.target.selectionStart; render(); var q = box.querySelector('.dt-q'); q.focus(); q.setSelectionRange(pos, pos); });
      box.querySelector('.dt-dl').addEventListener('click', csv);
      box.querySelectorAll('th').forEach(function (th) { th.addEventListener('click', function () { var i = +th.dataset.i; if (state.sort === i) { state.dir = -state.dir; } else { state.sort = i; state.dir = 1; } render(); }); });
      box.querySelector('.dt-prev').addEventListener('click', function () { state.page = Math.max(0, state.page - 1); render(); });
      box.querySelector('.dt-next').addEventListener('click', function () { state.page++; render(); });
    }
    render();
  }
  window.GalTable = table;

  /* ---------- linear algebra helpers ---------- */
  function inv(A) {
    var n = A.length, M = A.map(function (r, i) { return r.concat(r.map(function (_, j) { return i === j ? 1 : 0; })); });
    for (var c = 0; c < n; c++) {
      var p = c; for (var r = c + 1; r < n; r++) { if (Math.abs(M[r][c]) > Math.abs(M[p][c])) { p = r; } }
      var t = M[p]; M[p] = M[c]; M[c] = t; var pv = M[c][c];
      for (var j = 0; j < 2 * n; j++) { M[c][j] /= pv; }
      for (r = 0; r < n; r++) { if (r === c) { continue; } var f = M[r][c]; if (!f) { continue; } for (j = 0; j < 2 * n; j++) { M[r][j] -= f * M[c][j]; } }
    }
    return M.map(function (r) { return r.slice(n); });
  }
  function mv(A, v) { return A.map(function (r) { return r.reduce(function (s, a, j) { return s + a * v[j]; }, 0); }); }
  function dot(a, b) { return a.reduce(function (s, x, i) { return s + x * b[i]; }, 0); }
  function jacobi(A, n, sweeps) {
    var V = new Float64Array(n * n), i, k, r, q; for (i = 0; i < n; i++) { V[i * n + i] = 1; }
    for (var sw = 0; sw < (sweeps || 8); sw++) {
      for (r = 0; r < n - 1; r++) { for (q = r + 1; q < n; q++) {
        var apq = A[r * n + q]; if (Math.abs(apq) < 1e-12) { continue; }
        var th = (A[q * n + q] - A[r * n + r]) / (2 * apq), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (k = 0; k < n; k++) { var a1 = A[k * n + r], a2 = A[k * n + q]; A[k * n + r] = c * a1 - s * a2; A[k * n + q] = s * a1 + c * a2; }
        for (k = 0; k < n; k++) { var b1 = A[r * n + k], b2 = A[q * n + k]; A[r * n + k] = c * b1 - s * b2; A[q * n + k] = s * b1 + c * b2; }
        for (k = 0; k < n; k++) { var v1 = V[k * n + r], v2 = V[k * n + q]; V[k * n + r] = c * v1 - s * v2; V[k * n + q] = s * v1 + c * v2; }
      } }
    }
    var vals = []; for (i = 0; i < n; i++) { vals.push(A[i * n + i]); }
    return { vals: vals, V: V };
  }

  /* ================= Portfolios, Markowitz, Sharpe, CAPM ================= */
  (function () {
    var root = $('pf-frontier'); if (!root) { return; }
    var sel = $('pf-data'), rfIn = $('pf-rf'), stockSel = $('pf-stock'), read = $('pf-read'), D = {}, cur = null;
    function load(key, cb) {
      if (D[key]) { cb(D[key]); return; }
      fetch('data/prices_' + key + '.json').then(function (r) { return r.json(); }).then(function (j) { D[key] = j; cb(j); });
    }
    function prep(j, key) {
      var market = key === 'mx' ? '^MXX' : '^GSPC', names = Object.keys(j.series).filter(function (k) { return k !== market && k !== '^IRX'; }), T = j.dates.length;
      var R = names.map(function (k) { var s = j.series[k], out = []; for (var t = 1; t < T; t++) { out.push(s[t] / s[t - 1] - 1); } return out; });
      var mk = j.series[market], RM = []; for (var t = 1; t < T; t++) { RM.push(mk[t] / mk[t - 1] - 1); }
      var rfm = j.series['^IRX'] ? j.series['^IRX'].slice(1).map(function (y) { return y / 100 / 12; }) : null;
      var mu = R.map(function (r) { return 12 * r.reduce(function (a, b) { return a + b; }, 0) / r.length; }), n = names.length, m = R[0].length;
      var S = names.map(function (_, a) { return names.map(function (_, b) { var ma = mu[a] / 12, mb = mu[b] / 12, s = 0; for (var t = 0; t < m; t++) { s += (R[a][t] - ma) * (R[b][t] - mb); } return 12 * s / (m - 1); }); });
      return { names: names, R: R, RM: RM, rfm: rfm, mu: mu, S: S, dates: j.dates.slice(1), market: market, j: j };
    }
    function draw() {
      if (!cur) { return; }
      var rf = +rfIn.value / 100, n = cur.names.length, mu = cur.mu, S = cur.S, Si = inv(S), one = mu.map(function () { return 1; });
      $('pf-rfv').textContent = (+rfIn.value).toFixed(1) + '%';
      var A = dot(one, mv(Si, one)), B = dot(one, mv(Si, mu)), Cc = dot(mu, mv(Si, mu)), Dd = A * Cc - B * B;
      var fx = [], fy = []; for (var k = 0; k <= 120; k++) { var mm = B / A - 0.15 + 0.6 * k / 120; fx.push(Math.sqrt((A * mm * mm - 2 * B * mm + Cc) / Dd)); fy.push(mm); }
      var wmv = mv(Si, one).map(function (x) { return x / A; }), ex = mu.map(function (x) { return x - rf; }), wt = mv(Si, ex), st = wt.reduce(function (a, b) { return a + b; }, 0); wt = wt.map(function (x) { return x / st; });
      function stats(w) { var r = dot(w, mu), v = dot(w, mv(S, w)); return [Math.sqrt(v), r, (r - rf) / Math.sqrt(v)]; }
      var smv = stats(wmv), stg = stats(wt), tanOK = st > 0 && stg[2] > 0;
      var cx = [], cy = [], cc = [], bestW = null, bestS = -Infinity;
      for (var p = 0; p < 4000; p++) { var w = cur.names.map(function () { return Math.pow(-Math.log(Math.random()), 2.5); }), sw = w.reduce(function (a, b) { return a + b; }, 0); w = w.map(function (x) { return x / sw; }); var s2 = stats(w); cx.push(s2[0]); cy.push(s2[1]); cc.push(s2[2]); if (s2[2] > bestS) { bestS = s2[2]; bestW = w; } }
      var slo = stats(bestW);
      var sig = cur.names.map(function (_, i) { return Math.sqrt(S[i][i]); });
      var xmax = Math.max.apply(null, sig) * 1.15, ymin = Math.min(0, Math.min.apply(null, mu)) - 0.05, ymax = Math.max.apply(null, mu) + 0.08;
      var cmlx = [0, xmax], cmly = cmlx.map(function (x) { return rf + slo[2] * x; });
      var tr = [
        { x: cx, y: cy, mode: 'markers', type: 'scatter', name: 'long-only portfolios', marker: { size: 4, color: cc, colorscale: 'Viridis', showscale: true, colorbar: { title: 'Sharpe', thickness: 12 }, opacity: 0.55 }, hovertemplate: 'σ %{x:.1%}<br>μ %{y:.1%}<br>Sharpe %{marker.color:.2f}<extra></extra>' },
        { x: fx, y: fy, mode: 'lines', name: 'efficient frontier (short sales)', line: { color: C.navy, width: 3 } },
        { x: cmlx, y: cmly, mode: 'lines', name: 'capital market line', line: { color: C.gold, width: 2.5, dash: 'dash' } },
        { x: sig, y: mu, mode: 'markers+text', name: 'stocks', text: cur.names.map(function (s3) { return s3.replace('.MX', ''); }), textposition: 'top center', marker: { size: 11, color: PAL, line: { color: '#fff', width: 1.5 } }, hovertemplate: '%{text}<br>σ %{x:.1%}<br>μ %{y:.1%}<extra></extra>' },
        { x: [smv[0]], y: [smv[1]], mode: 'markers', name: 'minimum variance', marker: { size: 16, symbol: 'diamond', color: C.teal, line: { color: '#fff', width: 2 } } },
        { x: [slo[0]], y: [slo[1]], mode: 'markers', name: 'max Sharpe, long only', marker: { size: 18, symbol: 'star', color: C.red, line: { color: '#fff', width: 2 } } }
      ];
      if (tanOK && stg[0] < xmax) { tr.push({ x: [stg[0]], y: [stg[1]], mode: 'markers', name: 'tangency with short sales', marker: { size: 14, symbol: 'star-open', color: C.violet, line: { width: 2 } } }); }
      plot('pf-frontier', tr, { title: { text: 'Markowitz: risk against return (annualized)', font: { size: 14 } }, xaxis: { title: 'volatility σ', tickformat: '.0%', range: [0, xmax] }, yaxis: { title: 'expected return μ', tickformat: '.0%', range: [ymin, ymax] }, height: 460 });
      plot('pf-weights', [
        { x: cur.names.map(function (s3) { return s3.replace('.MX', ''); }), y: wmv, type: 'bar', name: 'minimum variance (short sales allowed)', marker: { color: C.teal } },
        { x: cur.names.map(function (s3) { return s3.replace('.MX', ''); }), y: bestW, type: 'bar', name: 'max Sharpe, long only', marker: { color: C.red } }
      ], { title: { text: 'Weights', font: { size: 14 } }, barmode: 'group', yaxis: { tickformat: '.0%' }, height: 300 });
      // CAPM for the chosen stock
      var i = Math.max(0, cur.names.indexOf(stockSel.value)), y = cur.R[i], x = cur.RM, m = x.length, rfm = cur.rfm || x.map(function () { return rf / 12; });
      var ex1 = y.map(function (v, t) { return v - rfm[t]; }), exm = x.map(function (v, t) { return v - rfm[t]; });
      var mx = exm.reduce(function (a, b) { return a + b; }, 0) / m, my = ex1.reduce(function (a, b) { return a + b; }, 0) / m, sxy = 0, sxx = 0, syy = 0;
      for (var t = 0; t < m; t++) { sxy += (exm[t] - mx) * (ex1[t] - my); sxx += (exm[t] - mx) * (exm[t] - mx); syy += (ex1[t] - my) * (ex1[t] - my); }
      var beta = sxy / sxx, alpha = my - beta * mx, r2 = sxy * sxy / (sxx * syy);
      plot('pf-capm', [
        { x: exm, y: ex1, mode: 'markers', name: 'months', text: cur.dates, marker: { size: 7, color: C.blue, opacity: 0.65 }, hovertemplate: '%{text}<br>market %{x:.1%}<br>stock %{y:.1%}<extra></extra>' },
        { x: [Math.min.apply(null, exm), Math.max.apply(null, exm)], y: [alpha + beta * Math.min.apply(null, exm), alpha + beta * Math.max.apply(null, exm)], mode: 'lines', name: 'β = ' + beta.toFixed(2), line: { color: C.red, width: 3 } }
      ], { title: { text: 'CAPM: excess returns of ' + cur.names[i].replace('.MX', '') + ' on the market', font: { size: 14 } }, xaxis: { title: 'market excess return', tickformat: '.0%' }, yaxis: { title: 'stock excess return', tickformat: '.0%' }, height: 360 });
      var betas = cur.names.map(function (_, k2) { var yy = cur.R[k2].map(function (v, t2) { return v - rfm[t2]; }), my2 = yy.reduce(function (a, b) { return a + b; }, 0) / m, s1 = 0; for (var t2 = 0; t2 < m; t2++) { s1 += (exm[t2] - mx) * (yy[t2] - my2); } return s1 / sxx; });
      var EM = 12 * mx + rf;
      plot('pf-sml', [
        { x: [0, Math.max(2, Math.max.apply(null, betas) * 1.1)], y: [rf, rf + Math.max(2, Math.max.apply(null, betas) * 1.1) * (EM - rf)], mode: 'lines', name: 'security market line', line: { color: C.gold, width: 3 } },
        { x: betas, y: mu, mode: 'markers+text', text: cur.names.map(function (s) { return s.replace('.MX', ''); }), textposition: 'top center', name: 'stocks', marker: { size: 11, color: PAL } }
      ], { title: { text: 'Security market line: E[R] = r_f + β (E[R_M] − r_f)', font: { size: 14 } }, xaxis: { title: 'β' }, yaxis: { title: 'average return', tickformat: '.0%' }, height: 360 });
      read.innerHTML = 'Monthly returns ' + cur.dates[0] + ' to ' + cur.dates[cur.dates.length - 1] + ', annualized: \\(\\mu=12\\bar r\\), \\(\\Sigma=12\\,\\widehat{\\operatorname{Cov}}\\). With short sales the frontier is the hyperbola \\(\\sigma^2(m)=\\frac{Am^2-2Bm+C}{AC-B^2}\\), \\(A=\\mathbf 1^\\top\\Sigma^{-1}\\mathbf 1,\\ B=\\mathbf 1^\\top\\Sigma^{-1}\\mu,\\ C=\\mu^\\top\\Sigma^{-1}\\mu\\); ' +
        'the minimum-variance portfolio is \\(w=\\Sigma^{-1}\\mathbf 1/A\\) (\\(\\sigma=' + fm(100 * smv[0], 1) + '\\%\\)). Among long-only portfolios the Sharpe ratio \\(\\frac{\\mu_p-r_f}{\\sigma_p}\\) is largest at the red star (' + fm(slo[2], 2) + '); with short sales the tangency portfolio is \\(w\\propto\\Sigma^{-1}(\\mu-r_f\\mathbf 1)\\)' + (tanOK ? ', with Sharpe ratio ' + fm(stg[2], 2) + '. ' : ', but when \\(r_f\\) exceeds the return \\(B/A\\) of the minimum-variance portfolio it falls on the lower branch of the hyperbola and no tangency portfolio exists. ') +
        'The CAPM regression \\(R_i-r_f=\\alpha_i+\\beta_i(R_M-r_f)+\\varepsilon_i\\) gives \\(\\beta=' + fm(beta, 2) + '\\), \\(\\alpha=' + fm(100 * 12 * alpha, 2) + '\\%\\) a year, \\(R^2=' + fm(r2, 2) + '\\): a share \\(R^2\\) of the risk is market risk, the rest diversifies away. Prices: Yahoo Finance, adjusted closes.';
      // tables
      var rows = cur.dates.map(function (d, t) { return [d].concat(cur.names.map(function (_, k3) { return cur.R[k3][t]; })).concat([cur.RM[t]]); });
      table('pf-table', ['month'].concat(cur.names).concat([cur.market]), rows, 'monthly_returns_' + sel.value + '.csv', 4);
      var srows = cur.names.map(function (nm, k4) { var sd = Math.sqrt(S[k4][k4]); return [nm, mu[k4], sd, (mu[k4] - rf) / sd, betas[k4], wmv[k4], bestW[k4]]; });
      table('pf-stats', ['stock', 'mean (annual)', 'volatility', 'Sharpe', 'beta', 'w min-var', 'w max-Sharpe long-only'], srows, 'portfolio_stats_' + sel.value + '.csv', 3);
    }
    function change() {
      load(sel.value, function (j) {
        cur = prep(j, sel.value);
        stockSel.innerHTML = cur.names.map(function (s) { return '<option>' + s + '</option>'; }).join('');
        draw();
      });
    }
    sel.addEventListener('change', change); rfIn.addEventListener('input', draw); stockSel.addEventListener('change', draw);
    onVisible(root, change);
  })();

  /* ================= Covariance cleaning and the minimum-variance portfolio ================= */
  (function () {
    var root = $('cl-spec'); if (!root) { return; }
    var TIn = $('cl-T'), aIn = $('cl-a'), read = $('cl-read'), D = null, job = 0;
    function corr(R, t0, T) {
      var N = R[0].length, mu = new Float64Array(N), sd = new Float64Array(N), i, j, t;
      for (t = t0; t < t0 + T; t++) { for (i = 0; i < N; i++) { mu[i] += R[t][i]; } }
      for (i = 0; i < N; i++) { mu[i] /= T; }
      var Cm = new Float64Array(N * N);
      for (t = t0; t < t0 + T; t++) { var r = R[t]; for (i = 0; i < N; i++) { var xi = r[i] - mu[i]; for (j = i; j < N; j++) { Cm[i * N + j] += xi * (r[j] - mu[j]); } } }
      for (i = 0; i < N; i++) { sd[i] = Math.sqrt(Cm[i * N + i] / (T - 1)); }
      for (i = 0; i < N; i++) { for (j = i; j < N; j++) { var v = Cm[i * N + j] / (T - 1) / (sd[i] * sd[j]); Cm[i * N + j] = v; Cm[j * N + i] = v; } }
      return { C: Cm, sd: sd, N: N };
    }
    function minvar(E, sd, N, mode, T, alpha) {
      var q = N / T, lp = Math.pow(1 + Math.sqrt(q), 2), lam = E.vals.slice(), k, i;
      if (mode === 'clip') { var noise = [], s = 0; lam.forEach(function (l) { if (l < lp) { noise.push(l); s += l; } }); var avg = noise.length ? s / noise.length : 1; lam = lam.map(function (l) { return l < lp ? avg : l; }); }
      if (mode === 'shrink') { lam = lam.map(function (l) { return (1 - alpha) * l + alpha; }); }
      // w ∝ D^{-1} C^{-1} D^{-1} 1
      var u = []; for (i = 0; i < N; i++) { u.push(1 / sd[i]); }
      var z = new Float64Array(N);
      for (k = 0; k < N; k++) { var c = 0; for (i = 0; i < N; i++) { c += E.V[i * N + k] * u[i]; } c /= lam[k]; for (i = 0; i < N; i++) { z[i] += c * E.V[i * N + k]; } }
      var w = [], sw = 0; for (i = 0; i < N; i++) { w.push(z[i] / sd[i]); sw += w[i]; }
      w = w.map(function (x) { return x / sw; });
      var pred = 0; for (k = 0; k < N; k++) { var pr = 0; for (i = 0; i < N; i++) { pr += E.V[i * N + k] * w[i] * sd[i]; } pred += pr * pr * lam[k]; }
      return { w: w, pred: pred };
    }
    function run() {
      if (!D) { return; }
      var my = ++job, T = +TIn.value, alpha = +aIn.value, R = D.R, N = D.tickers.length, step = 8;
      $('cl-Tv').textContent = T; $('cl-av').textContent = alpha.toFixed(2);
      var last = corr(R, R.length - T, T), E0 = jacobi(Float64Array.from(last.C), N, 8), q = N / T, lp = Math.pow(1 + Math.sqrt(q), 2), lm = Math.pow(1 - Math.sqrt(q), 2);
      var mp = [], xs = []; for (var k = 0; k <= 200; k++) { var x = lm + (lp - lm) * k / 200; xs.push(x); mp.push(Math.sqrt(Math.max(0, (lp - x) * (x - lm))) / (2 * Math.PI * q * x)); }
      var above = E0.vals.filter(function (l) { return l > lp; }).length;
      plot('cl-spec', [
        { x: E0.vals.filter(function (l) { return l < 6; }), type: 'histogram', histnorm: 'probability density', nbinsx: 40, name: 'eigenvalues of the sample correlation', marker: { color: 'rgba(59,130,246,0.65)', line: { color: '#fff', width: 1 } } },
        { x: xs, y: mp, mode: 'lines', name: 'Marchenko–Pastur', line: { color: C.gold, width: 3 } }
      ], { title: { text: N + ' stocks, last ' + T + ' weeks: ' + above + ' eigenvalues above λ₊ = ' + lp.toFixed(2) + ' (largest ' + Math.max.apply(null, E0.vals).toFixed(1) + ', off the chart)', font: { size: 13 } }, xaxis: { title: 'eigenvalue' }, yaxis: { title: 'density' }, height: 340, bargap: 0.05 });
      // rolling out-of-sample test
      var t0 = 0, res = { raw: [], clip: [], shrink: [], eq: [] }, pred = { raw: [], clip: [], shrink: [] };
      function chunk() {
        if (my !== job) { return; }
        var start = performance.now();
        while (t0 + T + step <= R.length && performance.now() - start < 40) {
          var cr = corr(R, t0, T), E = jacobi(Float64Array.from(cr.C), N, 6);
          ['raw', 'clip', 'shrink'].forEach(function (mode) {
            var mvw = minvar(E, cr.sd, N, mode, T, alpha); pred[mode].push(mvw.pred);
            for (var t = t0 + T; t < t0 + T + step; t++) { res[mode].push(dot(mvw.w, R[t])); }
          });
          for (var t3 = t0 + T; t3 < t0 + T + step; t3++) { res.eq.push(R[t3].reduce(function (a, b) { return a + b; }, 0) / N); }
          t0 += step;
        }
        if (t0 + T + step <= R.length) { read.innerHTML = 'Running the out-of-sample test… ' + Math.round(100 * t0 / (R.length - T)) + '%'; setTimeout(chunk, 0); return; }
        function vol(a) { var m = a.reduce(function (x, y) { return x + y; }, 0) / a.length; return Math.sqrt(52 * a.reduce(function (x, y) { return x + (y - m) * (y - m); }, 0) / (a.length - 1)); }
        function pv(a) { return Math.sqrt(52 * a.reduce(function (x, y) { return x + y; }, 0) / a.length); }
        var names = ['sample covariance', 'eigenvalue clipping', 'linear shrinkage', 'equal weights'], real = [vol(res.raw), vol(res.clip), vol(res.shrink), vol(res.eq)], pr = [pv(pred.raw), pv(pred.clip), pv(pred.shrink), null];
        plot('cl-oos', [
          { x: names, y: pr, type: 'bar', name: 'predicted in sample', marker: { color: 'rgba(139,92,246,0.75)' }, text: pr.map(function (v) { return v ? (100 * v).toFixed(1) + '%' : ''; }), textposition: 'outside' },
          { x: names, y: real, type: 'bar', name: 'realized out of sample', marker: { color: [C.red, C.green, C.teal, '#64748b'] }, text: real.map(function (v) { return (100 * v).toFixed(1) + '%'; }), textposition: 'outside' }
        ], { title: { text: 'Minimum-variance portfolio: predicted against realized volatility', font: { size: 13 } }, barmode: 'group', yaxis: { tickformat: '.0%', title: 'annualized volatility' }, height: 340 });
        read.innerHTML = 'Weekly log returns of ' + N + ' large U.S. stocks (' + D.dates[0] + ' to ' + D.dates[D.dates.length - 1] + ', Yahoo Finance). With \\(N\\) assets and \\(T\\) weeks, a correlation matrix of pure noise has its eigenvalues in \\([\\lambda_-,\\lambda_+]=[(1-\\sqrt q)^2,(1+\\sqrt q)^2]\\), \\(q=N/T=' + fm(q, 2) + '\\), with the Marchenko&ndash;Pastur density \\(\\frac{\\sqrt{(\\lambda_+-\\lambda)(\\lambda-\\lambda_-)}}{2\\pi q\\lambda}\\) (gold): only the ' + above + ' eigenvalues above \\(\\lambda_+\\) carry structure. ' +
          '<em>Clipping</em> replaces the others by their mean, keeping the trace; <em>linear shrinkage</em> uses \\((1-\\alpha)C+\\alpha I\\). Rebalancing every ' + step + ' weeks with the weights \\(w\\propto\\Sigma^{-1}\\mathbf 1\\), the sample covariance promises ' + (100 * pr[0]).toFixed(1) + '% and delivers ' + (100 * real[0]).toFixed(1) + '%: the optimizer loads on the noisy small eigenvalues. Cleaning brings the promise and the outcome together.';
      }
      chunk();
    }
    TIn.addEventListener('change', run); aIn.addEventListener('change', run);
    TIn.addEventListener('input', function () { $('cl-Tv').textContent = TIn.value; }); aIn.addEventListener('input', function () { $('cl-av').textContent = (+aIn.value).toFixed(2); });
    onVisible(root, function () { fetch('data/sp_weekly.json').then(function (r) { return r.json(); }).then(function (j) { D = j; run(); }); });
  })();

  /* ================= Markets: risk and tails ================= */
  (function () {
    var root = $('mk-prices'); if (!root) { return; }
    var sel = $('mk-market'), read = $('mk-read'), D = null, M = null;
    var GROUP = { Mexico_IPC: 'Emerging', China_SSE: 'Emerging', South_Korea_KOSPI: 'Emerging', Brazil_Bovespa: 'Emerging', Argentina_Merval: 'Emerging', United_States_DJI: 'Developed', Singapore_STI: 'Developed', Japan_Nikkei225: 'Developed', Hong_Kong_HSI: 'Developed' };
    function rets(k) { var s = D.series[k], out = [], dt = []; for (var t = 1; t < s.length; t++) { if (s[t] && s[t - 1]) { out.push(Math.log(s[t] / s[t - 1])); dt.push(D.dates[t]); } } return { r: out, d: dt }; }
    function draw() {
      var keys = Object.keys(D.series), k = sel.value, traces = [], vtr = [];
      keys.forEach(function (key, i) {
        var s = D.series[key], b = null, x = [], y = [];
        s.forEach(function (v, t) { if (v) { if (b === null) { b = v; } x.push(D.dates[t]); y.push(100 * v / b); } });
        traces.push({ x: x, y: y, mode: 'lines', name: key.replace(/_/g, ' '), line: { width: key === k ? 3.2 : 1.3, color: PAL[i % PAL.length], dash: GROUP[key] === 'Emerging' ? 'solid' : 'dot' }, opacity: key === k ? 1 : 0.55 });
        var rr = rets(key), w = 52, xs = [], ys = [];
        for (var t = w; t < rr.r.length; t += 2) { var seg = rr.r.slice(t - w, t), m = seg.reduce(function (a, c) { return a + c; }, 0) / w, v = seg.reduce(function (a, c) { return a + (c - m) * (c - m); }, 0) / (w - 1); xs.push(rr.d[t]); ys.push(Math.sqrt(52 * v)); }
        vtr.push({ x: xs, y: ys, mode: 'lines', name: key.replace(/_/g, ' '), line: { width: key === k ? 3 : 1.1, color: PAL[i % PAL.length] }, opacity: key === k ? 1 : 0.45 });
      });
      plot('mk-prices', traces, { title: { text: 'Weekly closes, first observation = 100 (log scale; solid: emerging, dotted: developed)', font: { size: 13 } }, yaxis: { type: 'log' }, height: 380 });
      plot('mk-vol', vtr, { title: { text: 'Rolling 52-week volatility, annualized', font: { size: 13 } }, yaxis: { tickformat: '.0%' }, height: 340, showlegend: false });
      var rr = rets(k), r = rr.r, n = r.length, m = r.reduce(function (a, c) { return a + c; }, 0) / n, sd = Math.sqrt(r.reduce(function (a, c) { return a + (c - m) * (c - m); }, 0) / (n - 1));
      var ku = r.reduce(function (a, c) { return a + Math.pow((c - m) / sd, 4); }, 0) / n - 3, sk = r.reduce(function (a, c) { return a + Math.pow((c - m) / sd, 3); }, 0) / n;
      var srt = r.slice().sort(function (a, b) { return a - b; }), var99 = -srt[Math.floor(0.01 * n)], g99 = -(m - 2.3263 * sd);
      var xs2 = [], ys2 = []; for (var i = 0; i <= 200; i++) { var x = m - 6 * sd + 12 * sd * i / 200; xs2.push(x); ys2.push(Math.exp(-0.5 * Math.pow((x - m) / sd, 2)) / (sd * Math.sqrt(2 * Math.PI))); }
      plot('mk-hist', [
        { x: r, type: 'histogram', histnorm: 'probability density', nbinsx: 80, name: 'weekly log returns', marker: { color: 'rgba(224,71,91,0.6)' } },
        { x: xs2, y: ys2, mode: 'lines', name: 'normal, same mean and SD', line: { color: C.navy, width: 2.5 } },
        { x: [-var99, -var99], y: [0, Math.max.apply(null, ys2)], mode: 'lines', name: 'historical VaR 99%', line: { color: C.gold, width: 2.5, dash: 'dash' } },
        { x: [-g99, -g99], y: [0, Math.max.apply(null, ys2) * 0.8], mode: 'lines', name: 'Gaussian VaR 99%', line: { color: C.violet, width: 2.5, dash: 'dot' } }
      ], { title: { text: k.replace(/_/g, ' ') + ': ' + n + ' weekly returns', font: { size: 13 } }, xaxis: { tickformat: '.0%' }, yaxis: { type: 'log', title: 'density (log scale)' }, height: 360 });
      read.innerHTML = 'Weekly log returns \\(r_t=\\log(P_t/P_{t-1})\\). For ' + k.replace(/_/g, ' ') + ': annualized volatility \\(\\sigma\\sqrt{52}=' + fm(100 * sd * Math.sqrt(52), 1) + '\\%\\), skewness \\(' + fm(sk, 2) + '\\), excess kurtosis \\(\\mathbb E[(r-\\mu)^4]/\\sigma^4-3=' + fm(ku, 2) + '\\) (0 for a normal). ' +
        'On the log scale the normal density is a parabola and the data are not: the tails are heavier, so the historical 99% value at risk, the loss exceeded one week in a hundred, is \\(' + fm(100 * var99, 2) + '\\%\\) against \\(' + fm(100 * g99, 2) + '\\%\\) for the Gaussian \\(-(\\mu-2.326\\,\\sigma)\\). Volatility comes in clusters (second panel), the reason why a single \\(\\sigma\\) underprices crises. Data: Yahoo Finance index closes.';
    }
    sel.addEventListener('change', draw);
    onVisible(root, function () {
      Promise.all([fetch('data/markets_weekly.json').then(function (r) { return r.json(); }), fetch('data/markets_metrics.json').then(function (r) { return r.json(); })]).then(function (a) {
        D = a[0]; M = a[1];
        sel.innerHTML = Object.keys(D.series).map(function (k) { return '<option value="' + k + '"' + (k === 'Mexico_IPC' ? ' selected' : '') + '>' + k.replace(/_/g, ' ') + '</option>'; }).join('');
        draw();
        table('mk-table', M.columns.map(function (c) { return c.replace(/_/g, ' '); }), M.rows, 'market_metrics.csv', 3);
        var rows = D.dates.map(function (d, t) { return [d].concat(Object.keys(D.series).map(function (k) { return D.series[k][t]; })); });
        table('mk-data', ['week'].concat(Object.keys(D.series)), rows, 'weekly_closes.csv', 2);
      });
    });
  })();
})();
